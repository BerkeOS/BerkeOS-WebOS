const FileAssociations = {
    DB_KEY: 'berkeos_file_associations',
    overrides: {},
    capabilities: {},

    _loaded: false,
    load: async function() {
        if (this._loaded) return;
        try {
            const saved = await BerkeDB.get(this.DB_KEY);
            this.overrides = (saved && typeof saved === 'object') ? saved : {};
        } catch (e) { this.overrides = {}; }
        this._loaded = true;
    },
    save: async function() {
        try { await BerkeDB.set(this.DB_KEY, this.overrides); } catch (e) {}
    },

    DEFAULT_APPS: {
        notepad:        { name: 'Not Defteri',            icon: '📝', opener: 'notepadOpenFile',       exts: ['txt', 'log'] },
        markdown:       { name: 'Markdown Editörü',        icon: '🗒️', opener: 'mdOpenFile',            exts: ['md', 'markdown'] },
        codeeditor:      { name: 'Kod Editörü',            icon: '🛠️', opener: 'codeEditorOpenFile',     exts: ['js', 'py', 'json', 'css'] },
        browser:        { name: 'BerkeBrowser',           icon: '🌐', opener: 'browserOpenFile',       exts: ['html', 'htm'] },
        photoviewer:    { name: 'Fotoğraf Görüntüleyici', icon: '🖼️', opener: 'photoViewerOpenFile',   exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif', 'ico'] },
        videoplayer:    { name: 'Video Oynatıcı',          icon: '🎬', opener: 'videoPlayerOpenFile',   exts: ['mp4', 'webm', 'ogg', 'mov'] },
        archivemanager: { name: 'Arşiv Yöneticisi',        icon: '🗂️', opener: 'archiveOpenFile',       exts: ['zip', 'rar', '7z', 'tar', 'gz', 'iso'] },
        documenteditor: { name: 'Belge Düzenleyici',       icon: '📄', opener: 'documentEditorOpenFile', exts: ['bdoc', 'docx'] },
        music:          { name: 'Müzik Çalar',             icon: '🎵', opener: 'musicOpenFile',         exts: ['mp3', 'wav', 'm4a', 'flac', 'aac', 'weba'] },
        fontviewer:     { name: 'Font Görüntüleyici',      icon: '🔤', opener: 'fontOpenFile',          exts: ['ttf', 'otf', 'woff', 'woff2'] },
        pdfreader:      { name: 'PDF Okuyucu',             icon: '📕', opener: 'pdfOpenFile',           exts: ['pdf'] },
        spreadsheet: { name: 'E-Tablo', icon: '📊', opener: 'spreadsheetOpenFile', exts: ['xlsx'] },
        presentation: { name: 'Sunum', icon: '📽️', opener: 'presentationOpenFile', exts: ['bslide'] }
    },

    EXTRA_CAPABLE: {
        txt: ['codeeditor'], md: ['notepad', 'codeeditor'], markdown: ['notepad', 'codeeditor'],
        png: ['paint'], jpg: ['paint'], jpeg: ['paint'], gif: ['paint'], webp: ['paint'],
        json: ['notepad'], css: ['notepad'], html: ['codeeditor', 'notepad'], htm: ['codeeditor', 'notepad']
    },

    _appName: function(appId, def) {
        return t('appname.' + appId, (def && def.name) || appId);
    },

    _defaultAppForExt: function(ext) {
        ext = String(ext || '').toLowerCase().replace(/^\./, '');
        for (const [appId, def] of Object.entries(this.DEFAULT_APPS)) {
            if (def.exts.includes(ext)) return appId;
        }
        return null;
    },

    registerAssociation: function(ext, appId) {
        ext = String(ext || '').toLowerCase().replace(/^\./, '');
        if (!ext || !appId) return false;
        this.overrides[ext] = appId;
        this.save();
        return true;
    },
    unregisterAssociation: function(ext) {
        ext = String(ext || '').toLowerCase().replace(/^\./, '');
        if (!this.overrides[ext]) return false;
        delete this.overrides[ext];
        this.save();
        return true;
    },
    setDefaultApp: function(ext, appId) { return this.registerAssociation(ext, appId); },
    clearDefaultApp: function(ext) { return this.unregisterAssociation(ext); },

    getAssociatedApp: function(ext) {
        ext = String(ext || '').toLowerCase().replace(/^\./, '');
        return this.overrides[ext] || this._defaultAppForExt(ext) || null;
    },

    getAvailableAppsForFile: function(filename) {
        const ext = String(filename || '').split('.').pop().toLowerCase();
        const result = [];
        const seen = new Set();
        const add = (appId, name, icon) => {
            if (seen.has(appId)) return;
            seen.add(appId);
            result.push({ appId, name, icon });
        };
        const defId = this._defaultAppForExt(ext);
        if (defId) add(defId, this._appName(defId, this.DEFAULT_APPS[defId]), this.DEFAULT_APPS[defId].icon);
        (this.EXTRA_CAPABLE[ext] || []).forEach(appId => {
            const def = this.DEFAULT_APPS[appId];
            add(appId, def ? this._appName(appId, def) : appId, def ? def.icon : '📦');
        });
        Object.entries(this.capabilities).forEach(([appId, cap]) => {
            if (cap.extensions.has(ext)) add(appId, cap.name, '📦');
        });
        return result;
    },

    registerCapability: function(ext, appId, appName) {
        ext = String(ext || '').toLowerCase().replace(/^\./, '');
        if (!ext || !appId) return;
        if (!this.capabilities[appId]) this.capabilities[appId] = { name: appName || appId, extensions: new Set() };
        this.capabilities[appId].extensions.add(ext);
    },
    unregisterAllForApp: function(appId) {
        delete this.capabilities[appId];
        let changed = false;
        for (const ext of Object.keys(this.overrides)) {
            if (this.overrides[ext] === appId) { delete this.overrides[ext]; changed = true; }
        }
        if (changed) this.save();
    },

    openFileWith: function(filename, appId, content, pathSegments) {
        const def = this.DEFAULT_APPS[appId];
        if (def && typeof window[def.opener] === 'function') {
            window[def.opener](filename, pathSegments, content);
            return true;
        }
        if (appId === 'paint' && typeof paintOpenFile === 'function') {
            paintOpenFile(filename, pathSegments, content);
            return true;
        }
        if (appId === 'berkedos' && typeof openApp === 'function') {
            openApp('berkedos');
            const go = (n) => { if (window.BerkeDOS && BerkeDOS.body) BerkeDOS.openVfs(filename, content); else if (n > 0) setTimeout(() => go(n - 1), 250); };
            go(24);
            return true;
        }
        if (appId === 'berkeflash' && typeof openApp === 'function') {
            openApp('berkeflash');
            const goF = (n) => { if (window.BerkeFlash && BerkeFlash.body) BerkeFlash.openVfs(filename, content); else if (n > 0) setTimeout(() => goF(n - 1), 250); };
            goF(24);
            return true;
        }
        if (this.capabilities[appId] && typeof openApp === 'function') {
            openApp(appId);
            if (typeof showNotification === 'function') {
                showNotification('📦 ' + t('common.open', 'Aç'), `${filename} → ${this.capabilities[appId].name}`, '📦', true);
            }
            return true;
        }
        return false;
    },

    showOpenWithDialog: function(filename, content, pathSegments) {
        const apps = this.getAvailableAppsForFile(filename);
        const overlay = document.createElement('div');
        overlay.className = 'gi-modal active';
        overlay.id = 'openwith-modal';
        const rows = apps.length
            ? apps.map(a => `
                <div class="perm-row" style="cursor:pointer;" data-openwith-app="${Security.escapeHtml(a.appId)}">
                    <div class="perm-row-main">
                        <span class="perm-kind">${a.icon} ${Security.escapeHtml(a.name)}</span>
                    </div>
                    <button class="btn-secondary" style="font-size:11px;padding:4px 8px;" data-openwith-default="${Security.escapeHtml(a.appId)}">${t('assoc.set_default', 'Varsayılan yap')}</button>
                </div>`).join('')
            : `<p class="gi-hint">${t('assoc.no_apps', 'Bu dosya türünü açabilecek bilinen bir uygulama yok.')}</p>`;
        overlay.innerHTML = `
            <div class="gi-box">
                <div class="gi-header">📂 ${t('assoc.open_with', 'Birlikte Aç')} — ${Security.escapeHtml(filename)}<span class="gi-close" id="openwith-close">✕</span></div>
                <div class="gi-body">${rows}</div>
            </div>`;
        document.body.appendChild(overlay);
        const close = () => overlay.remove();
        overlay.querySelector('#openwith-close').onclick = close;
        overlay.querySelectorAll('[data-openwith-app]').forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.target.closest('[data-openwith-default]')) return;
                this.openFileWith(filename, row.dataset.openwithApp, content, pathSegments);
                close();
            });
        });
        overlay.querySelectorAll('[data-openwith-default]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const ext = filename.split('.').pop().toLowerCase();
                this.setDefaultApp(ext, btn.dataset.openwithDefault);
                if (typeof showNotification === 'function') {
                    showNotification('⭐ ' + t('assoc.default_set', 'Varsayılan ayarlandı'), `.${ext} → ${btn.dataset.openwithDefault}`, '⭐', true);
                }
                this.openFileWith(filename, btn.dataset.openwithDefault, content, pathSegments);
                close();
            });
        });
    }
};

if (typeof module !== 'undefined' && module.exports) module.exports = FileAssociations;
