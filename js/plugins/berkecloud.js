
        const BerkeCloud = {
            META_KEY: 'berkeos_cloud_meta',
            SNAP_DB_KEY: 'cloud_snapshot',
            FAKE_QUOTA_MB: 5120,

            _busy: false,

            get accountName() {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : 'Berke';
            },

            _loadMeta: function() {
                try { return JSON.parse(localStorage.getItem(this.META_KEY) || 'null') || {}; }
                catch (e) { return {}; }
            },
            _saveMeta: function(meta) {
                localStorage.setItem(this.META_KEY, JSON.stringify(meta));
            },

            upload: async function(onProgress) {
                if (this._busy) return { ok: false, message: 'Zaten bir senkronizasyon sürüyor.' };
                if (typeof VirtualFS === 'undefined') return { ok: false, message: 'VirtualFS bulunamadı.' };
                this._busy = true;
                try {
                    const snapshot = {
                        account: this.accountName,
                        root: JSON.parse(JSON.stringify(VirtualFS.root)),
                        trash: JSON.parse(JSON.stringify(VirtualFS.trash || [])),
                        savedAt: new Date().toISOString(),
                        sizeBytes: this._estimateSize(VirtualFS.root)
                    };

                    await this._fakeProgress(onProgress, 'Değişiklikler taranıyor...', 0, 20);
                    await this._fakeProgress(onProgress, 'Dosyalar sıkıştırılıyor...', 20, 55);
                    await BerkeDB.set(this._cloudKey(), snapshot);
                    await this._fakeProgress(onProgress, 'BerkeCloud\'a gönderiliyor...', 55, 90);

                    const meta = this._loadMeta();
                    meta[this.accountName] = {
                        lastSync: snapshot.savedAt,
                        lastDirection: 'upload',
                        usedBytes: snapshot.sizeBytes
                    };
                    this._saveMeta(meta);

                    await this._fakeProgress(onProgress, 'Tamamlandı ✅', 90, 100);

                    if (typeof showNotification === 'function') {
                        showNotification('☁️ BerkeCloud', 'Dosyalarınız buluta yedeklendi.', '☁️');
                    }
                    return { ok: true, snapshot };
                } finally {
                    this._busy = false;
                }
            },

            download: async function(onProgress) {
                if (this._busy) return { ok: false, message: 'Zaten bir senkronizasyon sürüyor.' };
                const snapshot = await BerkeDB.get(this._cloudKey());
                if (!snapshot) return { ok: false, message: 'Buluta ait kayıt bulunamadı. Önce "Buluta Yükle" kullanın.' };
                this._busy = true;
                try {
                    await this._fakeProgress(onProgress, 'BerkeCloud\'a bağlanılıyor...', 0, 25);
                    await this._fakeProgress(onProgress, 'Dosya listesi alınıyor...', 25, 55);
                    await this._fakeProgress(onProgress, 'Dosyalar indiriliyor...', 55, 90);

                    VirtualFS.root = snapshot.root;
                    try { VirtualFS.ensureHome(); } catch (e) {}
                    VirtualFS.trash = snapshot.trash || [];
                    if (!VirtualFS.getCurrentDir()) {
                        VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü'];
                    }
                    await VirtualFS.save();
                    if (typeof renderDesktopIcons === 'function') renderDesktopIcons();
                    try { if (typeof Explorer !== 'undefined' && Explorer.refreshAll) Explorer.refreshAll(); } catch (e) {}

                    const meta = this._loadMeta();
                    meta[this.accountName] = {
                        lastSync: new Date().toISOString(),
                        lastDirection: 'download',
                        usedBytes: snapshot.sizeBytes
                    };
                    this._saveMeta(meta);

                    await this._fakeProgress(onProgress, 'Tamamlandı ✅', 90, 100);
                    if (typeof showNotification === 'function') {
                        showNotification('☁️ BerkeCloud', 'Dosyalarınız buluttan geri yüklendi.', '☁️');
                    }
                    return { ok: true, snapshot };
                } finally {
                    this._busy = false;
                }
            },

            exportSnapshotFile: async function() {
                const snapshot = await BerkeDB.get(this._cloudKey());
                if (!snapshot) return null;
                const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `berkecloud_${this.accountName}_${Date.now()}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
                return true;
            },

            importSnapshotFile: function(file) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = async (e) => {
                        try {
                            const snapshot = JSON.parse(e.target.result);
                            if (!snapshot || !snapshot.root) throw new Error('Geçersiz BerkeCloud dosyası.');
                            await BerkeDB.set(this._cloudKey(), snapshot);
                            const res = await this.download();
                            resolve(res);
                        } catch (err) { reject(err); }
                    };
                    reader.onerror = reject;
                    reader.readAsText(file);
                });
            },

            getStatus: function() {
                const meta = this._loadMeta()[this.accountName] || null;
                const usedMB = meta ? Math.round((meta.usedBytes || 0) / 1024 / 1024 * 10) / 10 : 0;
                return {
                    connected: !!meta,
                    lastSync: meta ? meta.lastSync : null,
                    lastDirection: meta ? meta.lastDirection : null,
                    usedMB,
                    quotaMB: this.FAKE_QUOTA_MB,
                    usedPct: Math.min(100, Math.round((usedMB / this.FAKE_QUOTA_MB) * 1000) / 10)
                };
            },

            _cloudKey: function() {
                return 'cloud_' + this.accountName + '_' + this.SNAP_DB_KEY;
            },

            _estimateSize: function(node) {
                try { return new Blob([JSON.stringify(node)]).size; } catch (e) { return 0; }
            },

            _fakeProgress: function(onProgress, label, from, to) {
                return new Promise((resolve) => {
                    let cur = from;
                    const step = () => {
                        cur += Math.max(1, (to - from) / 6);
                        if (cur >= to) {
                            if (onProgress) onProgress(to, label);
                            resolve();
                            return;
                        }
                        if (onProgress) onProgress(Math.round(cur), label);
                        setTimeout(step, 90 + Math.random() * 120);
                    };
                    step();
                });
            },

            initTrayIcon: function() {
                const grid = document.getElementById('tray-overflow-grid');
                if (!grid || document.getElementById('berkecloud-tray-icon')) return;
                const cell = document.createElement('div');
                cell.className = 'tray-overflow-cell';
                const el = document.createElement('span');
                el.className = 'tray-item';
                el.id = 'berkecloud-tray-icon';
                (function(el,n){el.setAttribute('data-icon',n);try{el.innerHTML=IconSettings.render(n,{size:16});}catch(e){}})(el,'cloud');
                cell.appendChild(el);
                const label = document.createElement('span');
                label.className = 'tray-overflow-label';
                label.textContent = 'BerkeCloud';
                cell.appendChild(label);
                cell.title = 'BerkeCloud';
                cell.onclick = () => { BerkeCloud.openPanel(); if (typeof toggleTrayOverflow === 'function') toggleTrayOverflow(null, true); };
                grid.appendChild(cell);
            },

            openPanel: function() {
                let overlay = document.getElementById('berkecloud-modal');
                if (!overlay) {
                    overlay = document.createElement('div');
                    overlay.id = 'berkecloud-modal';
                    overlay.className = 'ad-box-overlay';
                    document.body.appendChild(overlay);
                }
                overlay.classList.add('active');
                this._render(overlay);
            },

            _render: function(overlay, progressLabel, progressPct) {
                const s = this.getStatus();
                overlay.innerHTML = `
                    <div class="ad-box glass">
                        <div class="ad-header">
                            <div class="ad-title">☁️ BerkeCloud — ${Security.escapeHtml(this.accountName)}</div>
                            <button class="ad-close" onclick="document.getElementById('berkecloud-modal').classList.remove('active')">✕</button>
                        </div>
                        <div class="ad-body ad-body-col">
                            <div class="ad-status">
                                ${s.connected
                                    ? `Son senkron: ${new Date(s.lastSync).toLocaleString()} (${s.lastDirection === 'upload' ? 'yükleme' : 'indirme'})`
                                    : 'Henüz senkronize edilmedi.'}
                            </div>
                            <div class="ad-progress-wrap" style="margin:6px 0;">
                                <div class="ad-progress-bar" style="width:${s.usedPct}%;"></div>
                                <div class="ad-progress-pct">${s.usedMB} MB / ${(s.quotaMB / 1024).toFixed(0)} GB</div>
                            </div>
                            ${progressLabel ? `
                                <div class="ad-progress-wrap">
                                    <div class="ad-progress-bar" id="bc-progress-bar" style="width:${progressPct || 0}%;"></div>
                                    <div class="ad-progress-pct" id="bc-progress-pct">${progressLabel}</div>
                                </div>` : ''}
                            <button class="ad-copy-btn" onclick="BerkeCloud._runUI('upload')">⬆️ Buluta Yükle</button>
                            <button class="ad-copy-btn" onclick="BerkeCloud._runUI('download')">⬇️ Buluttan Geri Yükle</button>
                            <div class="ad-step-label" style="margin-top:10px;">Başka Cihaza Taşı</div>
                            <button class="ad-copy-btn" onclick="BerkeCloud.exportSnapshotFile()">📤 Yedeği Dışa Aktar (.json)</button>
                            <input type="file" id="bc-import-input" accept="application/json" style="display:none" onchange="BerkeCloud._onImportPicked(event)">
                            <button class="ad-copy-btn" onclick="document.getElementById('bc-import-input').click()">📥 Yedek İçe Aktar (.json)</button>
                        </div>
                    </div>
                `;
            },

            _runUI: async function(action) {
                const overlay = document.getElementById('berkecloud-modal');
                const onProgress = (pct, label) => {
                    const bar = document.getElementById('bc-progress-bar');
                    const txt = document.getElementById('bc-progress-pct');
                    if (!bar) { this._render(overlay, label, pct); return; }
                    bar.style.width = pct + '%';
                    if (txt) txt.textContent = label + ' (' + pct + '%)';
                };
                const res = action === 'upload' ? await this.upload(onProgress) : await this.download(onProgress);
                setTimeout(() => this._render(overlay), 400);
                if (!res.ok && typeof showNotification === 'function') {
                    showNotification('☁️ BerkeCloud', res.message || 'İşlem başarısız.', '⚠️');
                }
            },

            _onImportPicked: async function(ev) {
                const file = ev.target.files[0];
                if (!file) return;
                try {
                    await this.importSnapshotFile(file);
                    this.openPanel();
                } catch (e) {
                    if (typeof showNotification === 'function') showNotification('☁️ BerkeCloud', 'Geçersiz yedek dosyası.', '❌');
                }
            }
        };

        window.BerkeCloud = BerkeCloud;

        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => { try { BerkeCloud.initTrayIcon(); } catch (e) {} }, 500);
        });
