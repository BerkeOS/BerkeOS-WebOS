const AppPackageManager = {
    APPS_FOLDER: 'Applications',
    DB_KEY: 'berkeos_installed_packages',
    PROTECTED_APP_IDS: ['explorer', 'terminal', 'notepad', 'settings', 'browser', 'dw', 'taskmgr', 'privacycenter', 'devcenter'],
    MAX_PACKAGE_BYTES: 8 * 1024 * 1024,

    installed: {},

    _loaded: false,
    load: async function() {
        if (this._loaded) return this.installed;
        try {
            const saved = await BerkeDB.get(this.DB_KEY);
            this.installed = (saved && typeof saved === 'object') ? saved : {};
        } catch (e) { this.installed = {}; }
        this._loaded = true;
        return this.installed;
    },
    save: async function() {
        try { await BerkeDB.set(this.DB_KEY, this.installed); } catch (e) {}
    },

    _ID_RE: /^[a-z0-9][a-z0-9_.\-]{2,63}$/i,
    validateAppId: function(id) {
        if (typeof id !== 'string' || !this._ID_RE.test(id)) return false;
        if (id.includes('..') || id.includes('/') || id.includes('\\')) return false;
        return true;
    },

    validateEntryPath: function(relPath) {
        if (typeof relPath !== 'string' || !relPath) return false;
        if (relPath.startsWith('/') || relPath.startsWith('\\')) return false;
        if (/^[a-zA-Z]:/.test(relPath)) return false;
        const parts = relPath.split(/[\\/]/);
        if (parts.some(p => p === '..' || p === '.')) return false;
        if (parts.some(p => !p || /[\x00-\x1f]/.test(p))) return false;
        return true;
    },

    validateManifest: function(manifest) {
        const errors = [];
        if (!manifest || typeof manifest !== 'object') return { ok: false, errors: ['manifest.json okunamadı veya geçersiz JSON.'] };
        if (!this.validateAppId(manifest.id)) errors.push(`Geçersiz uygulama ID: ${JSON.stringify(manifest.id)} (izin verilen: harf/rakam/._- , 3-64 karakter).`);
        if (!manifest.name || typeof manifest.name !== 'string' || !manifest.name.trim()) errors.push('manifest.name eksik.');
        if (!manifest.version || typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+/.test(manifest.version)) errors.push('manifest.version eksik veya "x.y.z" biçiminde değil.');
        if (!manifest.entry || typeof manifest.entry !== 'string' || !this.validateEntryPath(manifest.entry)) errors.push('manifest.entry eksik veya geçersiz bir yol.');
        if (manifest.icon && !this.validateEntryPath(manifest.icon)) errors.push('manifest.icon geçersiz bir yol.');
        if (manifest.permissions && !Array.isArray(manifest.permissions)) errors.push('manifest.permissions bir dizi olmalı.');
        if (manifest.fileTypes && !Array.isArray(manifest.fileTypes)) errors.push('manifest.fileTypes bir dizi olmalı.');
        if (manifest.urlSchemes && !Array.isArray(manifest.urlSchemes)) errors.push('manifest.urlSchemes bir dizi olmalı.');
        if (this.PROTECTED_APP_IDS.includes(manifest.id)) errors.push(`'${manifest.id}' korunan bir sistem uygulaması ID'si, paket kullanamaz.`);
        if (manifest.minimumOSVersion && typeof manifest.minimumOSVersion !== 'string') errors.push('manifest.minimumOSVersion bir metin olmalı.');
        return { ok: errors.length === 0, errors };
    },

    KNOWN_PERMISSION_KINDS: ['camera', 'microphone', 'screen', 'location'],

    parsePackage: async function(arrayBuffer) {
        if (typeof JSZip === 'undefined') return { ok: false, errors: ['JSZip yüklenemedi, .bko açılamıyor.'] };
        if (arrayBuffer.byteLength > this.MAX_PACKAGE_BYTES) {
            return { ok: false, errors: [`Paket çok büyük (${(arrayBuffer.byteLength / 1024 / 1024).toFixed(1)}MB). Üst sınır: ${this.MAX_PACKAGE_BYTES / 1024 / 1024}MB.`] };
        }
        let zip;
        try {
            zip = await JSZip.loadAsync(arrayBuffer);
        } catch (e) {
            return { ok: false, errors: ['Paket açılamadı — geçerli bir .bko/.zip değil.'] };
        }

        const manifestEntry = zip.file('manifest.json');
        if (!manifestEntry) return { ok: false, errors: ['manifest.json paket içinde bulunamadı.'] };

        let manifest;
        try {
            manifest = JSON.parse(await manifestEntry.async('string'));
        } catch (e) {
            return { ok: false, errors: ['manifest.json geçerli bir JSON değil.'] };
        }

        const manifestCheck = this.validateManifest(manifest);
        if (!manifestCheck.ok) return { ok: false, errors: manifestCheck.errors };

        const files = {};
        const pathErrors = [];
        const entries = Object.keys(zip.files).filter(p => !zip.files[p].dir);
        for (const relPath of entries) {
            if (relPath === 'manifest.json') continue;
            if (!this.validateEntryPath(relPath)) {
                pathErrors.push(`Güvensiz dosya yolu reddedildi: ${relPath}`);
                continue;
            }
            files[relPath] = zip.files[relPath];
        }
        if (pathErrors.length) return { ok: false, errors: pathErrors };

        if (!files[manifest.entry] && manifest.entry !== 'manifest.json') {
            return { ok: false, errors: [`Giriş noktası '${manifest.entry}' paket içinde bulunamadı.`] };
        }
        if (manifest.icon && !files[manifest.icon]) {
            return { ok: false, errors: [`İkon dosyası '${manifest.icon}' paket içinde bulunamadı.`] };
        }

        return { ok: true, manifest, zipFiles: files, errors: [] };
    },

    _withPath: async function(pathSegments, fn) {
        const saved = VirtualFS.currentPath.slice();
        try {
            VirtualFS.currentPath = [];
            for (const seg of pathSegments) {
                const dir = VirtualFS.getCurrentDir();
                if (!dir.children[seg]) {
                    if (!VirtualFS.createFolder(seg)) throw new Error(`Klasör oluşturulamadı: ${seg}`);
                } else if (dir.children[seg].type !== 'folder') {
                    throw new Error(`'${seg}' bir dosya, klasör değil.`);
                }
                VirtualFS.currentPath.push(seg);
            }
            return await fn();
        } finally {
            VirtualFS.currentPath = saved;
        }
    },

    _isTextFile: function(relPath) {
        return /\.(html?|js|css|json|txt|md|svg)$/i.test(relPath);
    },

    _writePackageFiles: async function(appId, zipFiles) {
        const base = [this.APPS_FOLDER, appId];
        for (const [relPath, zipObj] of Object.entries(zipFiles)) {
            const parts = relPath.split('/');
            const fileName = parts.pop();
            const folderParts = base.concat(parts);
            const content = this._isTextFile(relPath)
                ? await zipObj.async('string')
                : await zipObj.async('base64');
            await this._withPath(folderParts, () => {
                const dir = VirtualFS.getCurrentDir();
                VirtualFS.currentPath = folderParts.slice();
                if (dir.children[fileName]) {
                    return VirtualFS.writeFile(fileName, content);
                }
                return VirtualFS.createFile(fileName, content);
            });
        }
    },

    _removePackageFiles: async function(appId) {
        await this._withPath([this.APPS_FOLDER], () => {
            const dir = VirtualFS.getCurrentDir();
            if (dir.children[appId]) {
                VirtualFS.pushUndo && VirtualFS.pushUndo();
                delete dir.children[appId];
                VirtualFS.scheduleSave && VirtualFS.scheduleSave();
            }
        });
    },

    registerApp: function(manifest) {
        if (typeof BerkeDW !== 'undefined' && !BerkeDW.apps.find(a => a.id === manifest.id)) {
            BerkeDW.apps.push({
                id: manifest.id,
                name: Security.escapeHtml(manifest.name),
                icon: manifest._iconDataUrl || '📦',
                category: t('pkg.category', 'Paketler'),
                installed: true,
                isPackage: true
            });
        }
        if (typeof AppPermissions !== 'undefined' && Array.isArray(manifest.permissions)) {
            const kinds = manifest.permissions.filter(k => this.KNOWN_PERMISSION_KINDS.includes(k));
            if (kinds.length && typeof AppPermissions.registerDynamicApp === 'function') {
                AppPermissions.registerDynamicApp(manifest.id, manifest.name, manifest._iconDataUrl || '📦', kinds);
            }
        }
        if (typeof FileAssociations !== 'undefined' && Array.isArray(manifest.fileTypes)) {
            manifest.fileTypes.forEach(ext => {
                FileAssociations.registerCapability(String(ext).toLowerCase().replace(/^\./, ''), manifest.id, manifest.name);
            });
        }
    },

    unregisterApp: function(id) {
        if (typeof BerkeDW !== 'undefined') BerkeDW.apps = BerkeDW.apps.filter(a => a.id !== id);
        const icon = document.querySelector(`.desktop-icon[data-app="${id}"]`);
        if (icon) icon.remove();
        if (typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition(id);
        const win = document.querySelector(`.window[data-app="${id}"]`);
        if (win && typeof closeWindow === 'function') closeWindow(win);
        if (typeof AppPermissions !== 'undefined' && typeof AppPermissions.unregisterDynamicApp === 'function') {
            AppPermissions.unregisterDynamicApp(id);
        }
        if (typeof FileAssociations !== 'undefined' && typeof FileAssociations.unregisterAllForApp === 'function') {
            FileAssociations.unregisterAllForApp(id);
        }
    },

    installFromArrayBuffer: async function(arrayBuffer, opts) {
        opts = opts || {};
        await this.load();

        const parsed = await this.parsePackage(arrayBuffer);
        if (!parsed.ok) {
            return { ok: false, errors: parsed.errors };
        }
        const { manifest, zipFiles } = parsed;

        if (this.isInstalled(manifest.id) && !opts.isUpdate) {
            return { ok: false, errors: [`'${manifest.id}' zaten kurulu. Güncellemek için app update kullan.`] };
        }

        try {
            if (manifest.icon && zipFiles[manifest.icon]) {
                const b64 = await zipFiles[manifest.icon].async('base64');
                const ext = manifest.icon.split('.').pop().toLowerCase();
                const mime = ext === 'svg' ? 'image/svg+xml' : (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg' : 'image/png';
                manifest._iconDataUrl = `data:${mime};base64,${b64}`;
            }
        } catch (e) {  }

        if (!opts.skipApproval) {
            const approved = await this._askInstallApproval(manifest, opts.isUpdate);
            if (!approved) return { ok: false, errors: ['Kullanıcı kurulumu onaylamadı.'], cancelled: true };
        }

        let checkpointId = null;
        try {
            if (typeof BackupManager !== 'undefined') {
                const cp = await BackupManager.create(`Paket kurulumu öncesi: ${manifest.name}`, 'pre-action');
                checkpointId = cp && cp.id;
            }
        } catch (e) {  }

        try {
            await this._writePackageFiles(manifest.id, zipFiles);
            this.registerApp(manifest);
            this.installed[manifest.id] = {
                manifest,
                installedAt: new Date().toISOString(),
                files: Object.keys(zipFiles)
            };
            await this.save();
            if (typeof addAppDesktopIcon === 'function') {
                addAppDesktopIcon({ id: manifest.id, name: Security.escapeHtml(manifest.name), icon: manifest._iconDataUrl || '📦' });
            }
            if (typeof showNotification === 'function') {
                showNotification(
                    opts.isUpdate ? '⬆️ Güncellendi' : '✅ Kuruldu',
                    `${manifest.name} (${manifest.version}) ${opts.isUpdate ? 'güncellendi' : 'kuruldu'}.`,
                    opts.isUpdate ? '⬆️' : '✅', true
                );
            }
            if (typeof renderStartApps === 'function') renderStartApps();
            return { ok: true, manifest, checkpointId };
        } catch (e) {
            await this._removePackageFiles(manifest.id);
            this.unregisterApp(manifest.id);
            delete this.installed[manifest.id];
            await this.save();
            if (typeof showNotification === 'function') {
                showNotification('❌ Kurulum Başarısız', `${manifest.name}: ${e.message || e}`, '❌');
            }
            return { ok: false, errors: [String(e.message || e)], rolledBack: true };
        }
    },

    installFromFile: async function(file, opts) {
        const buf = await file.arrayBuffer();
        return this.installFromArrayBuffer(buf, opts);
    },

    updatePackage: async function(file) {
        return this.installFromFile(file, { isUpdate: true, skipApproval: false });
    },

    uninstallPackage: async function(id) {
        await this.load();
        if (!this.installed[id]) return { ok: false, errors: [`'${id}' kurulu değil.`] };
        if (this.PROTECTED_APP_IDS.includes(id)) return { ok: false, errors: [`'${id}' kaldırılamaz.`] };
        const manifest = this.installed[id].manifest;
        try {
            if (typeof BackupManager !== 'undefined') {
                await BackupManager.create(`Paket kaldırma öncesi: ${manifest.name}`, 'pre-action');
            }
        } catch (e) {}
        await this._removePackageFiles(id);
        this.unregisterApp(id);
        delete this.installed[id];
        await this.save();
        if (typeof showNotification === 'function') {
            showNotification('🗑️ Kaldırıldı', `${manifest.name} kaldırıldı.`, '🗑️', true);
        }
        return { ok: true };
    },

    getInstalledApps: async function() {
        await this.load();
        return Object.values(this.installed);
    },
    getAppInfo: function(id) {
        return this.installed[id] || null;
    },
    isInstalled: function(id) {
        return !!this.installed[id];
    },

    getAppForUrlScheme: function(scheme) {
        scheme = String(scheme || '').toLowerCase().replace(/:$/, '');
        for (const entry of Object.values(this.installed)) {
            if ((entry.manifest.urlSchemes || []).map(s => String(s).toLowerCase()).includes(scheme)) {
                return entry.manifest.id;
            }
        }
        return null;
    },

    restoreAll: async function() {
        await this.load();
        for (const entry of Object.values(this.installed)) {
            this.registerApp(entry.manifest);
            if (typeof addAppDesktopIcon === 'function') {
                addAppDesktopIcon({ id: entry.manifest.id, name: Security.escapeHtml(entry.manifest.name), icon: entry.manifest._iconDataUrl || '📦' });
            }
        }
    },

    getRunnableHtml: function(id) {
        const entry = this.installed[id];
        if (!entry) return null;
        const base = [this.APPS_FOLDER, id];
        const readEntryFile = (relPath) => {
            const parts = relPath.split('/');
            const fname = parts.pop();
            const saved = VirtualFS.currentPath.slice();
            try {
                VirtualFS.currentPath = base.concat(parts);
                return VirtualFS.readFile(fname);
            } finally {
                VirtualFS.currentPath = saved;
            }
        };
        let html = readEntryFile(entry.manifest.entry);
        if (html === null) return null;
        try {
            const js = readEntryFile('app.js');
            if (js !== null && !/<script[^>]*src=["']app\.js["']/.test(html)) {
                html += `\n<script>\n${js}\n<\/script>`;
            }
            const css = readEntryFile('app.css');
            if (css !== null && !/<link[^>]*href=["']app\.css["']/.test(html)) {
                html = `<style>\n${css}\n</style>\n` + html;
            }
        } catch (e) {  }
        return html;
    },

    _askInstallApproval: function(manifest, isUpdate) {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'gi-modal active';
            overlay.id = 'pkg-install-modal';
            const permsList = (Array.isArray(manifest.permissions) && manifest.permissions.length)
                ? manifest.permissions.map(p => `<span class="gi-lib-tag">${Security.escapeHtml(p)}</span>`).join(' ')
                : `<span class="gi-hint">${t('pkg.no_permissions', 'İzin istemiyor')}</span>`;
            const fileTypes = (Array.isArray(manifest.fileTypes) && manifest.fileTypes.length)
                ? manifest.fileTypes.map(f => Security.escapeHtml(f)).join(', ')
                : '-';
            overlay.innerHTML = `
                <div class="gi-box">
                    <div class="gi-header">📦 ${isUpdate ? t('pkg.update_title', 'Uygulamayı Güncelle') : t('pkg.install_title', 'Uygulama Kur')}<span class="gi-close" id="pkg-modal-close">✕</span></div>
                    <div class="gi-body">
                        <h3>${Security.escapeHtml(manifest.name)} <span class="gi-hint">v${Security.escapeHtml(manifest.version)}</span></h3>
                        ${manifest.author ? `<p class="gi-hint">${t('pkg.author', 'Geliştirici:')} ${Security.escapeHtml(manifest.author)}</p>` : ''}
                        ${manifest.description ? `<p class="gi-hint">${Security.escapeHtml(manifest.description)}</p>` : ''}
                        <label>${t('pkg.requested_perms', 'İstenen izinler')}</label>
                        <div>${permsList}</div>
                        <label>${t('pkg.file_types', 'Desteklenen dosya türleri')}</label>
                        <p class="gi-hint">${fileTypes}</p>
                        <p class="gi-hint" style="margin-top:12px;">⚠️ ${t('pkg.sandbox_notice', 'Bu uygulama korumalı (sandbox) bir alanda çalışır ve dosya sistemine/diğer uygulamalara doğrudan erişemez.')}</p>
                    </div>
                    <div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid rgba(255,255,255,0.08);">
                        <button class="btn-secondary" id="pkg-modal-cancel">${t('common.cancel', 'İptal')}</button>
                        <button class="btn-primary" id="pkg-modal-ok">${isUpdate ? t('pkg.update_btn', '⬆️ Güncelle') : t('pkg.install_btn', '✅ Kur')}</button>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            const cleanup = (result) => { overlay.remove(); resolve(result); };
            overlay.querySelector('#pkg-modal-ok').onclick = () => cleanup(true);
            overlay.querySelector('#pkg-modal-cancel').onclick = () => cleanup(false);
            overlay.querySelector('#pkg-modal-close').onclick = () => cleanup(false);
        });
    },

    promptInstallFromDisk: function() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.bko,.zip';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.onchange = async () => {
            const file = input.files && input.files[0];
            input.remove();
            if (!file) return;
            const result = await this.installFromFile(file);
            if (!result.ok && !result.cancelled && typeof showNotification === 'function') {
                showNotification('❌ Kurulum Hatası', (result.errors || []).join('\n') || 'Bilinmeyen hata.', '❌');
            }
        };
        input.click();
    }
};

if (typeof module !== 'undefined' && module.exports) module.exports = AppPackageManager;
