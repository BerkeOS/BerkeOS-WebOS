
        const VirtualDesktops = {
            desktops: [{ id: 1, name: t('vdesktop.desktop_n', null, {n: 1}) }],
            activeId: 1,
            nextId: 2,
            windowDesktopMap: {},
            wallpapers: {},
            dockPins: {},

            init: function() {
                try {
                    const saved = JSON.parse(localStorage.getItem('berkeos_desktops') || 'null');
                    if (saved && saved.desktops && saved.desktops.length) {
                        this.desktops = saved.desktops;
                        this.nextId = saved.nextId || (this.desktops.length + 1);
                    }
                } catch (e) {}
                try {
                    const x = JSON.parse(localStorage.getItem('berkeos_vd_extra') || 'null');
                    if (x && typeof x === 'object') {
                        this.wallpapers = x.wp && typeof x.wp === 'object' ? x.wp : {};
                        this.dockPins = x.pins && typeof x.pins === 'object' ? x.pins : {};
                    }
                } catch (e) {}
                setTimeout(() => {
                    if (this.wallpapers[this.activeId]) this.applyWallpaperForActive();
                    if (this.dockPins[this.activeId]) this.applyDockPins();
                }, 600);
            },

            _saveExtra: function() {
                try { localStorage.setItem('berkeos_vd_extra', JSON.stringify({ wp: this.wallpapers, pins: this.dockPins })); }
                catch (e) { if (typeof showNotification === 'function') showNotification('⚠️', 'Depolama dolu: masaüstü ayarı kaydedilemedi.', '⚠️'); }
            },

            _globalWallpaper: function() {
                return { url: localStorage.getItem(wpKey('wallpaper_url')), solid: localStorage.getItem(wpKey('wallpaper_solid')) };
            },
            applyWallpaperForActive: function() {
                const bg = document.getElementById('bg-container');
                if (!bg) return;
                const pin = this.wallpapers[this.activeId];
                const src = pin || this._globalWallpaper();
                if (typeof VideoWallpaper !== 'undefined' && VideoWallpaper.setHidden) VideoWallpaper.setHidden(!!pin);
                if (src.url && Security.isSafeWallpaperSource(src.url)) applyWallpaperImage(src.url, false);
                else if (src.solid) applySolidBackground(src.solid, false);
                else { bg.style.background = ''; bg.style.backgroundImage = ''; }
            },
            capturePin: function(obj) {
                if (!this.wallpapers[this.activeId]) return false;
                this.wallpapers[this.activeId] = obj;
                this._saveExtra();
                renderVirtualDesktopBar();
                return true;
            },
            togglePinWallpaper: function(id) {
                if (id !== this.activeId) this.switchTo(id);
                if (this.wallpapers[id]) {
                    delete this.wallpapers[id];
                    this._saveExtra();
                    this.applyWallpaperForActive();
                } else {
                    const g = this._globalWallpaper();
                    const obj = g.url ? { url: g.url } : (g.solid ? { solid: g.solid } : null);
                    if (!obj) {
                        if (typeof showNotification === 'function') showNotification('🖼️', tl('l.virtual_desktops.pick_a_photo_or_solid_color_wallpaper_fi'), '🖼️');
                        return;
                    }
                    this.wallpapers[id] = obj;
                    this._saveExtra();
                    this.applyWallpaperForActive();
                }
                renderVirtualDesktopBar();
            },

            applyDockPins: function() {
                const own = this.dockPins[this.activeId];
                try { if (typeof AppleDock !== 'undefined' && AppleDock.setPins) AppleDock.setPins(own ? own.apple : null); } catch (e) {}
                try { if (typeof Win11Taskbar !== 'undefined' && Win11Taskbar.setPins) Win11Taskbar.setPins(own ? own.w11 : null); } catch (e) {}
            },
            capturePins: function(kind, arr) {
                const own = this.dockPins[this.activeId];
                if (!own) return false;
                own[kind] = arr.slice();
                this._saveExtra();
                return true;
            },
            togglePinDock: function(id) {
                if (id !== this.activeId) this.switchTo(id);
                if (this.dockPins[id]) {
                    delete this.dockPins[id];
                } else {
                    this.dockPins[id] = {
                        apple: (typeof AppleDock !== 'undefined' && AppleDock.getPins) ? AppleDock.getPins() : [],
                        w11: (typeof Win11Taskbar !== 'undefined' && Win11Taskbar.getPins) ? Win11Taskbar.getPins() : []
                    };
                }
                this._saveExtra();
                this.applyDockPins();
                renderVirtualDesktopBar();
            },

            persist: function() {
                localStorage.setItem('berkeos_desktops', JSON.stringify({ desktops: this.desktops, nextId: this.nextId }));
            },

            add: function() {
                const d = { id: this.nextId++, name: t('vdesktop.desktop_n', null, {n: this.desktops.length + 1}) };
                this.desktops.push(d);
                this.persist();
                this.switchTo(d.id);
            },

            remove: function(id) {
                if (this.desktops.length <= 1) return;
                const idx = this.desktops.findIndex(d => d.id === id);
                if (idx === -1) return;
                Object.keys(this.windowDesktopMap).forEach(appId => {
                    if (this.windowDesktopMap[appId] === id) {
                        this.windowDesktopMap[appId] = this.desktops[0].id;
                    }
                });
                this.desktops.splice(idx, 1);
                delete this.wallpapers[id];
                delete this.dockPins[id];
                this._saveExtra();
                if (this.activeId === id) {
                    this.activeId = this.desktops[0].id;
                    this.applyWallpaperForActive();
                    this.applyDockPins();
                }
                this.persist();
                this.applyVisibility();
                renderVirtualDesktopBar();
            },

            registerWindow: function(appId) {
                if (!this.windowDesktopMap[appId]) {
                    this.windowDesktopMap[appId] = this.activeId;
                }
            },

            ownerOf: function(appId) {
                return this.windowDesktopMap[appId] || this.desktops[0].id;
            },

            applyVisibility: function() {
                document.querySelectorAll('.window').forEach(w => {
                    const owner = this.ownerOf(w.dataset.app);
                    if (owner !== this.activeId) {
                        if (w.style.display !== 'none') {
                            w._vdWasVisible = true;
                            w.style.display = 'none';
                        }
                    } else {
                        if (w._vdWasVisible) {
                            w.style.display = 'flex';
                            w._vdWasVisible = false;
                        }
                    }
                });
            },

            moveApp: function(appId, id) {
                if (!this.desktops.some(d => d.id === id)) return;
                this.windowDesktopMap[appId] = id;
                this.applyVisibility();
                renderVirtualDesktopBar();
            },

            openPolicy: function() {
                try { return localStorage.getItem('berkeos_vd_open_policy') === 'switch' ? 'switch' : 'bring'; } catch (e) { return 'bring'; }
            },

            switchTo: function(id) {
                if (id === this.activeId) return;
                const old = this.activeId;
                this.activeId = id;
                this.applyVisibility();
                if (this.wallpapers[old] || this.wallpapers[id]) this.applyWallpaperForActive();
                if (this.dockPins[old] || this.dockPins[id]) this.applyDockPins();
                renderVirtualDesktopBar();
            }
        };

        function currentWallpaperCss(deskId) {
            const pin = (typeof VirtualDesktops !== 'undefined' && deskId != null) ? VirtualDesktops.wallpapers[deskId] : null;
            if (pin && pin.url) return `linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0) 55%), url('${pin.url}') center/cover no-repeat`;
            if (pin && pin.solid) return pin.solid;
            if (typeof VideoWallpaper !== 'undefined' && VideoWallpaper.isActive && VideoWallpaper.isActive() && !VideoWallpaper._hidden) {
                const snap = VideoWallpaper.snapshot(320, 180);
                if (snap) return `linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0) 55%), url('${snap}') center/cover no-repeat`;
            }
            const url = localStorage.getItem(wpKey('wallpaper_url'));
            if (url) {
                return `linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0) 55%), url('${url}') center/cover no-repeat`;
            }
            const solid = localStorage.getItem(wpKey('wallpaper_solid'));
            if (solid) return solid;
            return 'linear-gradient(160deg,#0a1526,#0d2438,#0a3a4a)';
        }

        function renderVirtualDesktopBar() {
            const btnHost = document.getElementById('taskbar-desktops');
            const flyout = document.getElementById('vd-flyout');
            if (!btnHost || !flyout) return;

            btnHost.innerHTML = `<span class="vd-taskview-btn ${flyout.classList.contains('active') ? 'active' : ''}"
                onclick="toggleTaskView(event)" title="${t('vdesktop.task_view', 'Görev Görünümü')}">🗗</span>`;

            initVdDnD(flyout);
            const _vdWins = Array.from(document.querySelectorAll('#window-container .window'));
            const _vdEsc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
            const _vdChips = (dId) => {
                const mine = _vdWins.filter(w => VirtualDesktops.ownerOf(w.dataset.app) === dId);
                const show = mine.slice(0, 8).map(w => {
                    const id = w.dataset.app; let app = null;
                    try { app = BerkeDW.apps.find(x => x.id === id); } catch (e) {  }
                    const nm = app ? app.name : id;
                    let ic = '';
                    try { ic = (typeof appIconHtml === 'function') ? appIconHtml(id, app ? app.icon : '🗔', 16) : (app ? app.icon : '🗔'); } catch (e) { ic = '🗔'; }
                    return `<span class="vd-chip" draggable="true" data-app="${_vdEsc(id)}" title="${_vdEsc(nm)}">${ic}</span>`;
                }).join('');
                return `<div class="vd-chips" title="${_vdEsc(t('vdesktop.drag_hint', 'Pencere simgesini sürükleyip başka masaüstüne bırak'))}">${show}${mine.length > 8 ? `<span class="vd-chip vd-more">+${mine.length - 8}</span>` : ''}</div>`;
            };
            flyout.innerHTML = VirtualDesktops.desktops.map((d, i) => {
                const thumbBg = currentWallpaperCss(d.id);
                const wpOn = !!VirtualDesktops.wallpapers[d.id], pinOn = !!VirtualDesktops.dockPins[d.id];
                const tool = 'cursor:pointer;padding:1px 5px;border-radius:5px;font-size:12px;';
                return `
                <div class="vd-card ${d.id === VirtualDesktops.activeId ? 'active' : ''}" onclick="VirtualDesktops.switchTo(${d.id}); toggleTaskView(null, true);">
                    <div class="vd-thumb" style="background:${thumbBg};">
                        <span class="vd-thumb-icon">🖥️ ${d.name}</span>
                        ${_vdChips(d.id)}
                        ${VirtualDesktops.desktops.length > 1 ? `<span class="vd-close" onclick="event.stopPropagation(); VirtualDesktops.remove(${d.id});" title="${t('vdesktop.close_this', 'Bu masaüstünü kapat')}">✕</span>` : ''}
                    </div>
                    <span class="vd-label">${d.name}</span>
                    <span class="vd-tools" style="display:flex;gap:4px;justify-content:center;margin-top:3px;">
                        <span onclick="event.stopPropagation(); VirtualDesktops.togglePinWallpaper(${d.id});" style="${tool}background:${wpOn ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.08)'};" title="${tl('l.virtual_desktops.own_wallpaper_for_this_desktop')}${wpOn ? ' ✓' : ''}">🖼️</span>
                        <span onclick="event.stopPropagation(); VirtualDesktops.togglePinDock(${d.id});" style="${tool}background:${pinOn ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.08)'};" title="${tl('l.virtual_desktops.own_dock_pins_for_this_desktop')}${pinOn ? ' ✓' : ''}">📌</span>
                    </span>
                </div>
            `; }).join('') + `
                <div class="vd-add-card" onclick="VirtualDesktops.add(); toggleTaskView(null, true);" title="${t('vdesktop.add_new', 'Yeni masaüstü ekle')}">+</div>
            `;
        }

        function initVdDnD(flyout) {
            if (flyout._vdDnd) return; flyout._vdDnd = true;
            const cardOf = (e) => e.target.closest && e.target.closest('.vd-card');
            const clear = () => flyout.querySelectorAll('.vd-drop').forEach(x => x.classList.remove('vd-drop'));
            flyout.addEventListener('dragstart', (e) => {
                const c = e.target.closest && e.target.closest('.vd-chip'); if (!c || !c.dataset.app) return;
                window.__vdDrag = c.dataset.app;
                try { e.dataTransfer.setData('text/plain', c.dataset.app); e.dataTransfer.effectAllowed = 'move'; } catch (x) {  }
            });
            flyout.addEventListener('dragover', (e) => { const cd = cardOf(e); if (window.__vdDrag && cd) { e.preventDefault(); clear(); cd.classList.add('vd-drop'); } });
            flyout.addEventListener('dragleave', (e) => { if (!flyout.contains(e.relatedTarget)) clear(); });
            flyout.addEventListener('dragend', () => { window.__vdDrag = null; clear(); });
            flyout.addEventListener('drop', (e) => {
                const cd = cardOf(e); const app = window.__vdDrag; window.__vdDrag = null; clear();
                if (!cd || !app) return;
                e.preventDefault(); e.stopPropagation();
                const idx = Array.from(flyout.querySelectorAll('.vd-card')).indexOf(cd);
                const d = VirtualDesktops.desktops[idx];
                if (d) VirtualDesktops.moveApp(app, d.id);
            });
            flyout.addEventListener('click', (e) => {
                const c = e.target.closest && e.target.closest('.vd-chip'); if (!c || !c.dataset.app) return;
                e.stopPropagation();
                const app = c.dataset.app, owner = VirtualDesktops.ownerOf(app);
                VirtualDesktops.switchTo(owner);
                const w = document.querySelector('.window[data-app="' + app.replace(/["\\]/g, '') + '"]');
                if (w) { if (w.style.display === 'none') w.style.display = 'flex'; try { if (typeof bringToFront === 'function') bringToFront(w); } catch (x) {  } }
                toggleTaskView(null, true);
            }, true);
        }

        function toggleTaskView(e, forceClose) {
            if (e) e.stopPropagation();
            const flyout = document.getElementById('vd-flyout');
            if (!flyout) return;
            if (forceClose) {
                flyout.classList.remove('active');
            } else {
                flyout.classList.toggle('active');
            }
            renderVirtualDesktopBar();
        }

        document.addEventListener('click', (e) => {
            const flyout = document.getElementById('vd-flyout');
            if (flyout && flyout.classList.contains('active') && !flyout.contains(e.target) && !e.target.closest('.vd-taskview-btn')) {
                flyout.classList.remove('active');
                renderVirtualDesktopBar();
            }
        });
