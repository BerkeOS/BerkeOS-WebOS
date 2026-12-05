
        const TabSync = {
            _channel: null,
            _tabId: null,
            _peers: new Map(),
            _suppressVfsBroadcast: false,
            _suppressWallpaperBroadcast: false,
            _heartbeatTimer: null,
            _peerCleanupTimer: null,

            get supported() {
                return typeof BroadcastChannel !== 'undefined';
            },

            init: function() {
                if (window.__BERKE_EMBED) return;
                if (!this.supported) return;

                const prefix = (typeof SystemUsers !== 'undefined') ? SystemUsers.prefix() : 'default_';
                this._channel = new BroadcastChannel('berkeos-sync-' + prefix);
                this._tabId = 'tab_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

                this._channel.onmessage = (ev) => this._handleMessage(ev.data);

                this._hookVFS();
                this._hookWallpaper();
                this._hookNotifications();
                this._hookClipboardHistory();

                this._send({ kind: 'hello', tabId: this._tabId });

                this._heartbeatTimer = setInterval(() => {
                    this._send({ kind: 'ping', tabId: this._tabId });
                }, 4000);

                this._peerCleanupTimer = setInterval(() => {
                    const now = Date.now();
                    let changed = false;
                    for (const [id, lastSeen] of this._peers) {
                        if (now - lastSeen > 9000) { this._peers.delete(id); changed = true; }
                    }
                    if (changed) this._updateTrayIcon();
                }, 3000);

                window.addEventListener('beforeunload', () => {
                    this._send({ kind: 'bye', tabId: this._tabId });
                });

                this._updateTrayIcon();
            },

            _send: function(payload) {
                if (!this._channel) return;
                try { this._channel.postMessage(payload); } catch (e) {  }
            },

            _handleMessage: function(data) {
                if (!data || data.tabId === this._tabId) return;

                switch (data.kind) {
                    case 'hello':
                        this._peers.set(data.tabId, Date.now());
                        this._send({ kind: 'ping', tabId: this._tabId });
                        this._updateTrayIcon();
                        break;
                    case 'ping':
                        this._peers.set(data.tabId, Date.now());
                        this._updateTrayIcon();
                        break;
                    case 'bye':
                        this._peers.delete(data.tabId);
                        this._updateTrayIcon();
                        break;
                    case 'vfs':
                        this._applyRemoteVFS(data);
                        break;
                    case 'wallpaper':
                        this._applyRemoteWallpaper(data);
                        break;
                    case 'notification':
                        this._applyRemoteNotification(data);
                        break;
                    case 'clipboard-history':
                        this._applyRemoteClipboardHistory(data);
                        break;
                }
            },

            _hookVFS: function() {
                if (typeof VirtualFS === 'undefined') return;
                const originalSave = VirtualFS.save.bind(VirtualFS);
                VirtualFS.save = async (...args) => {
                    const result = await originalSave(...args);
                    if (!this._suppressVfsBroadcast) {
                        this._send({
                            kind: 'vfs',
                            tabId: this._tabId,
                            root: VirtualFS.root,
                            trash: VirtualFS.trash
                        });
                    }
                    return result;
                };
            },

            _applyRemoteVFS: function(data) {
                if (typeof VirtualFS === 'undefined') return;
                this._suppressVfsBroadcast = true;
                try {
                    VirtualFS.root = data.root;
                    VirtualFS.trash = data.trash;
                    if (!VirtualFS.getCurrentDir()) {
                        VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü'];
                    }
                    VirtualFS.scheduleSave();
                } finally {
                    setTimeout(() => { this._suppressVfsBroadcast = false; }, 500);
                }
                this._refreshOpenFileViews();
                if (typeof showNotification === 'function') {
                    showNotification(
                        t ? t('tabsync.fs_updated_title', '🔗 Senkronize edildi') : '🔗 Senkronize edildi',
                        t ? t('tabsync.fs_updated_desc', 'Başka bir sekmede dosya değişikliği yapıldı.') : 'Başka bir sekmede dosya değişikliği yapıldı.',
                        '🔗', true
                    );
                }
            },

            _refreshOpenFileViews: function() {
                try { if (typeof renderDesktopIcons === 'function') renderDesktopIcons(); } catch (e) {}
                try { if (typeof Explorer !== 'undefined' && typeof Explorer.refreshAll === 'function') Explorer.refreshAll(); } catch (e) {}
                try {
                    document.querySelectorAll('[data-app="explorer"]').forEach(winEl => {
                        const refreshBtn = winEl.querySelector('[data-action="refresh"]');
                        if (refreshBtn) refreshBtn.click();
                    });
                } catch (e) {}
            },

            _hookWallpaper: function() {
                if (typeof applyWallpaperImage === 'function') {
                    const orig = applyWallpaperImage;
                    window.applyWallpaperImage = (url, persist = true) => {
                        const ok = orig(url, persist);
                        if (ok && !this._suppressWallpaperBroadcast) {
                            this._send({ kind: 'wallpaper', tabId: this._tabId, mode: 'image', url });
                        }
                        return ok;
                    };
                }
                if (typeof applySolidBackground === 'function') {
                    const origSolid = applySolidBackground;
                    window.applySolidBackground = (cssBackground, persist = true) => {
                        const ok = origSolid(cssBackground, persist);
                        if (!this._suppressWallpaperBroadcast) {
                            this._send({ kind: 'wallpaper', tabId: this._tabId, mode: 'solid', css: cssBackground });
                        }
                        return ok;
                    };
                }
            },

            _applyRemoteWallpaper: function(data) {
                this._suppressWallpaperBroadcast = true;
                try {
                    if (data.mode === 'image' && typeof applyWallpaperImage === 'function') {
                        applyWallpaperImage(data.url, true);
                    } else if (data.mode === 'solid' && typeof applySolidBackground === 'function') {
                        applySolidBackground(data.css, true);
                    }
                } finally {
                    this._suppressWallpaperBroadcast = false;
                }
            },

            _hookNotifications: function() {
                if (typeof showNotification !== 'function') return;
                const orig = showNotification;
                window.showNotification = (title, message, icon = '📢', silent = false, options = {}) => {
                    const result = orig(title, message, icon, silent, options);
                    if (!options || !options._fromTabSync) {
                        this._send({ kind: 'notification', tabId: this._tabId, title, message, icon });
                    }
                    return result;
                };
            },

            _applyRemoteNotification: function(data) {
                if (typeof showNotification === 'function') {
                    showNotification(data.title, data.message, data.icon || '🔗', true, { _fromTabSync: true });
                }
            },

            _hookClipboardHistory: function() {
                if (typeof ClipboardHistory === 'undefined' || typeof ClipboardHistory.add !== 'function') return;
                const orig = ClipboardHistory.add.bind(ClipboardHistory);
                ClipboardHistory.add = (item) => {
                    const result = orig(item);
                    this._send({ kind: 'clipboard-history', tabId: this._tabId, item });
                    return result;
                };
            },

            _applyRemoteClipboardHistory: function(data) {
                if (typeof ClipboardHistory === 'undefined' || typeof ClipboardHistory._addSilent !== 'function') {
                    if (typeof ClipboardHistory !== 'undefined' && typeof ClipboardHistory.add === 'function') {
                        ClipboardHistory.add(data.item);
                    }
                    return;
                }
                ClipboardHistory._addSilent(data.item);
            },

            _updateTrayIcon: function() {
                let el = document.getElementById('tabsync-tray-icon');
                const grid = document.getElementById('tray-overflow-grid');
                if (!el && grid) {
                    const cell = document.createElement('div');
                    cell.className = 'tray-overflow-cell';
                    cell.id = 'tabsync-tray-cell';
                    el = document.createElement('span');
                    el.className = 'tray-item';
                    el.id = 'tabsync-tray-icon';
                    cell.appendChild(el);
                    const label = document.createElement('span');
                    label.className = 'tray-overflow-label';
                    label.textContent = t('tray.tabsync', 'Sekme Senkronu');
                    cell.appendChild(label);
                    cell.onclick = () => { if (typeof toggleTrayOverflow === 'function') toggleTrayOverflow(null, true); };
                    grid.appendChild(cell);
                }
                if (!el) return;
                const count = this._peers.size;
                if (count > 0) {
                    el.style.display = 'inline-flex';
                    (function(el,n){el.setAttribute('data-icon',n);try{el.innerHTML=IconSettings.render(n,{size:16});}catch(e){}})(el,'link');
                    el.title = t('tray.tabsync_on', '{n} sekme senkronize ({m} diğer sekme bağlı)', { n: count + 1, m: count });
                    el.style.opacity = '1';
                } else {
                    el.style.display = 'inline-flex';
                    (function(el,n){el.setAttribute('data-icon',n);try{el.innerHTML=IconSettings.render(n,{size:16});}catch(e){}})(el,'link');
                    el.title = t('tray.tabsync_off', 'Başka sekme bağlı değil');
                    el.style.opacity = '0.35';
                }
            }
        };

        window.TabSync = TabSync;
