
        document.addEventListener('contextmenu', function(e) {
            const desktopEl = document.getElementById('desktop');
            const overDesktop = desktopEl && desktopEl.contains(e.target);

            if (!overDesktop) {
                const editable = e.target.closest('input, textarea, [contenteditable="true"]');
                if (!editable) e.preventDefault();
                document.getElementById('context-menu').classList.remove('active');
                return;
            }

            e.preventDefault();
            const menu = document.getElementById('context-menu');
            menu.classList.remove('flip-left');
            menu.querySelectorAll('.has-sub.open').forEach(el => el.classList.remove('open'));
            contextMarkViewSize();
            menu.style.visibility = 'hidden';
            menu.classList.add('active');
            const z = (parseFloat(menu.style.zoom) || 1);
            const mw = (menu.offsetWidth || 240) * z, mh = (menu.offsetHeight || 300) * z;
            menu.style.left = (Math.max(4, Math.min(e.clientX, window.innerWidth - mw - 8)) / z) + 'px';
            menu.style.top = (Math.max(4, Math.min(e.clientY, window.innerHeight - mh - 8)) / z) + 'px';
            if ((parseFloat(menu.style.left) * z) + mw + 200 * z > window.innerWidth) menu.classList.add('flip-left');
            menu.style.visibility = '';
        });

        document.addEventListener('click', function(e) {
            const menu = document.getElementById('context-menu');
            if (!menu.contains(e.target)) menu.classList.remove('active');
        });

        function contextAction(action) {
            document.getElementById('context-menu').classList.remove('active');
            switch (action) {
                case 'newFolder':
                    const name = prompt(t('explorer.folder_name_prompt', 'Klasör adı:'));
                    if (name) {
                        if (DesktopFiles.createFolder(name)) {
                            showNotification(t('context.folder_title', '📁 Klasör'), t('explorer.folder_created', null, {name}), '📁', true);
                            DesktopFiles.refresh();
                            if (document.querySelector('.window[data-app="explorer"]')) renderExplorer();
                        }
                    }
                    break;
                case 'newFile':
                    const fname = prompt(t('explorer.file_name_prompt', 'Dosya adı:'));
                    if (fname) {
                        if (DesktopFiles.createFile(fname, t('context.new_file_content', 'Yeni dosya'))) {
                            showNotification(t('context.file_title', '📄 Dosya'), t('explorer.file_created', null, {name: fname}), '📄', true);
                            DesktopFiles.refresh();
                            if (document.querySelector('.window[data-app="explorer"]')) renderExplorer();
                        }
                    }
                    break;
                case 'paste':
                    if (DesktopFiles.withDesktop(() => VirtualFS.pasteFromClipboard())) {
                        DesktopFiles.refresh();
                        showNotification(t('explorer.pasted', '📋 Yapıştırıldı'), t('context.file_pasted', 'Dosya yapıştırıldı.'), '📋', true);
                        if (document.querySelector('.window[data-app="explorer"]')) renderExplorer();
                    } else {
                        showNotification(t('common.error', '❌ Hata'), t('explorer.paste_failed', 'Yapıştırılamadı.'), '❌');
                    }
                    break;
                case 'refresh': {
                    const dk = document.getElementById('desktop');
                    if (dk) { dk.classList.remove('desk-refreshing'); void dk.offsetWidth; dk.classList.add('desk-refreshing'); setTimeout(() => dk.classList.remove('desk-refreshing'), 420); }
                    setTimeout(() => { try { if (typeof DesktopFiles !== 'undefined' && DesktopFiles.refresh) DesktopFiles.refresh(); } catch (e) {} }, 140);
                    break;
                }
                case 'theme':
                    const themes = Object.keys(Themes);
                    const current = BerkeOS.store.theme;
                    const idx = themes.indexOf(current);
                    const next = themes[(idx + 1) % themes.length];
                    applyTheme(next, true);
                    showNotification(t('context.theme_title', '🎨 Tema'), t('context.theme_applied', null, {name: next}), '🎨', true);
                    break;
                case 'sortName': case 'sortType': case 'sortDate': case 'alignGrid': {
                    const mode = { sortName: 'name', sortType: 'type', sortDate: 'date', alignGrid: 'grid' }[action];
                    if (typeof window.arrangeDesktopIcons === 'function') window.arrangeDesktopIcons(mode);
                    break;
                }
                case 'viewSmall': case 'viewMedium': case 'viewLarge': {
                    const size = { viewSmall: 32, viewMedium: 42, viewLarge: 64 }[action];
                    if (typeof applyDesktopAppearance === 'function') applyDesktopAppearance({ iconSize: size });
                    break;
                }
                case 'widgets':
                    if (window.WeatherWidgets && WeatherWidgets.openHub) WeatherWidgets.openHub();
                    break;
                case 'wallpaper':
                    if (typeof pickWallpaperPhoto === 'function') pickWallpaperPhoto(); else contextNextWallpaper();
                    break;
                case 'terminalHere': {
                    const termLocked = typeof ADVANCED_ONLY_APPS !== 'undefined' && ADVANCED_ONLY_APPS.includes('terminal')
                        && typeof isAdvancedMode === 'function' && !isAdvancedMode();
                    if (termLocked) { openApp('terminal'); break; }
                    try { VirtualFS.viewingTrash = false; VirtualFS.currentPath = DesktopFiles.path(); } catch (e) {}
                    openApp('terminal');
                    setTimeout(() => {
                        try {
                            if (typeof BerkeCMD !== 'undefined') {
                                BerkeCMD.currentDir = VirtualFS.getPathString();
                                if (BerkeCMD.updatePrompt) BerkeCMD.updatePrompt();
                            }
                        } catch (e) {}
                    }, 400);
                    break;
                }
                case 'personalize':
                    openApp('settings');
                    setTimeout(() => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); }, 60);
                    break;
                default:
                    showNotification(t('context.info_title', 'ℹ️ Bilgi'), t('context.action_done', null, {action}), 'ℹ️', true);
                    break;
            }
        }

        function contextToggleSub(ev, el) {
            ev.stopPropagation();
            const wasOpen = el.classList.contains('open');
            document.querySelectorAll('#context-menu .has-sub.open').forEach(x => x.classList.remove('open'));
            if (!wasOpen) el.classList.add('open');
        }

        function contextMarkViewSize() {
            const cur = parseInt(localStorage.getItem('berkeos_icon_size')) || 42;
            const sizes = [32, 42, 64];
            const near = sizes.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
            document.querySelectorAll('#context-menu [data-view-size]').forEach(el => {
                el.classList.toggle('checked', parseInt(el.dataset.viewSize) === near);
            });
        }

        function contextNextWallpaper() {
            const key = (typeof wpKey === 'function') ? wpKey('wallpaper_cycle') : 'berkeos_wallpaper_cycle';
            const list = [];
            try {
                if (typeof LiveWallpaper !== 'undefined' && LiveWallpaper._modeList) {
                    LiveWallpaper._modeList().forEach(m => list.push({ kind: 'live', id: m[0], name: LiveWallpaper.modeLabel(m[0]) }));
                }
            } catch (e) {}
            if (typeof AiWallpaperPalettes !== 'undefined') {
                AiWallpaperPalettes.forEach((p, i) => list.push({ kind: 'gradient', gradient: p.gradient, name: t('ctxcfg.wp_' + p.id) }));
            }
            if (!list.length) return;
            let idx = parseInt(localStorage.getItem(key));
            idx = Number.isFinite(idx) ? idx : -1;
            for (let tries = 0; tries < list.length; tries++) {
                idx = (idx + 1) % list.length;
                const w = list[idx];
                let ok = true;
                if (w.kind === 'live') {
                    ok = LiveWallpaper.setMode(w.id) !== false;
                } else {
                    if (typeof LiveWallpaper !== 'undefined' && LiveWallpaper.mode && LiveWallpaper.mode !== 'off') LiveWallpaper.setMode('off');
                    applySolidBackground(w.gradient);
                }
                if (ok) {
                    localStorage.setItem(key, idx);
                    showNotification(t('bg.title', '🖼️ Arka Plan'), t('context.wallpaper_n', null, { n: idx + 1, total: list.length, name: w.name }), '🖼️', true);
                    return;
                }
            }
        }

        function ctxIconHtml(it, size) {
            if (it && it.icon) return null;
            const nm = it && it.type === 'url' ? 'globe' : it && it.type === 'terminal' ? 'terminal' : 'star';
            return (typeof IconSettings !== 'undefined') ? IconSettings.render(nm, { size: size || 16 }) : '';
        }
        function ctxSetIcon(el, it, size) {
            const h = ctxIconHtml(it, size);
            if (h === null) el.textContent = it.icon; else el.innerHTML = h;
        }
        function ctxIc(name, size) { return (typeof IconSettings !== 'undefined') ? `<span style="display:inline-flex;vertical-align:-3px;margin-right:6px;">${IconSettings.render(name, { size: size || 16 })}</span>` : ''; }

        const CtxMenuCfg = {
            KEY: 'berkeos_ctx_cfg', CUSTOM_KEY: 'berkeos_ctx_custom',
            DEFAULTS: { scale: 90, color: '#000000', opacity: 30, blur: 28, radius: 9, hidden: ['installApp'] },
            BUILTIN: [
                ['newFolder', 'context.new_folder'],
                ['newFile', 'context.new_file'],
                ['installApp', 'context.install_app'],
                ['installGame', 'context.install_game'],
                ['paste', 'context.paste'],
                ['refresh', 'context.refresh'],
                ['arrange', 'context.arrange'],
                ['view', 'context.view'],
                ['widgets', 'context.widgets'],
                ['wallpaper', 'context.change_wallpaper'],
                ['terminalHere', 'context.open_terminal_here'],
                ['personalize', 'context.personalize']
            ],
            get: function () {
                let c = {};
                try { c = JSON.parse(localStorage.getItem(this.KEY) || '{}') || {}; } catch (e) {}
                const o = Object.assign({}, this.DEFAULTS, c);
                if (!Array.isArray(o.hidden)) o.hidden = [];
                try {
                    if (!localStorage.getItem('berkeos_ctx_installapp_off_v1')) {
                        localStorage.setItem('berkeos_ctx_installapp_off_v1', '1');
                        if (!o.hidden.includes('installApp')) {
                            o.hidden.push('installApp');
                            if (localStorage.getItem(this.KEY)) localStorage.setItem(this.KEY, JSON.stringify(Object.assign({}, c, { hidden: o.hidden })));
                        }
                    }
                } catch (e) {}
                return o;
            },
            set: function (patch) { localStorage.setItem(this.KEY, JSON.stringify(Object.assign(this.get(), patch))); this.apply(); },
            reset: function () { localStorage.removeItem(this.KEY); localStorage.removeItem(this.CUSTOM_KEY); this.apply(); },
            customs: function () {
                try { const a = JSON.parse(localStorage.getItem(this.CUSTOM_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
            },
            saveCustoms: function (a) { localStorage.setItem(this.CUSTOM_KEY, JSON.stringify(a)); this.apply(); },
            hexToRgb: function (h) {
                h = String(h || '#10121e').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
                const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
            },
            styleMenu: function (menu) {
                if (!menu) return;
                const c = this.get(), rgb = this.hexToRgb(c.color);
                const bg = `linear-gradient(165deg, rgba(255,255,255,0.06), rgba(255,255,255,0) 45%), rgba(${rgb[0]},${rgb[1]},${rgb[2]},${c.opacity / 100})`;
                const bf = `blur(${c.blur}px) saturate(1.6)`;
                menu.style.background = bg;
                menu.style.borderRadius = c.radius + 'px';
                menu.style.zoom = (c.scale / 100);
                if (menu.id === 'context-menu') {
                    menu.style.setProperty('--ctx-radius', c.radius + 'px'); menu.style.setProperty('--ctx-blur', bf); menu.style.setProperty('--ctx-bg', bg);
                    menu.style.backdropFilter = ''; menu.style.webkitBackdropFilter = '';
                } else { menu.style.backdropFilter = bf; menu.style.webkitBackdropFilter = bf; }
            },
            appendCustoms: function (menu, onRun) {
                if (!menu) return;
                const cs = this.customs(); if (!cs.length) return;
                const dv = document.createElement('div'); dv.className = 'divider'; dv.dataset.ctxCustom = '1'; menu.appendChild(dv);
                cs.forEach(it => {
                    const d = document.createElement('div'); d.className = 'item'; d.dataset.ctxCustom = '1';
                    const ic = document.createElement('span'); ic.className = 'icon'; ctxSetIcon(ic, it, 16);
                    const lb = document.createElement('span'); lb.className = 'lbl'; lb.textContent = it.name;
                    d.append(ic, lb);
                    d.addEventListener('click', () => { if (onRun) onRun(); this.run(it); });
                    menu.appendChild(d);
                });
            },
            apply: function () {
                const am = document.getElementById('app-context-menu'); if (am) this.styleMenu(am);
                const menu = document.getElementById('context-menu'); if (!menu) return;
                const c = this.get();
                this.styleMenu(menu);
                menu.querySelectorAll(':scope > [data-ctx]').forEach(el => { el.style.display = c.hidden.includes(el.dataset.ctx) ? 'none' : ''; });
                menu.querySelectorAll(':scope > [data-ctx-custom]').forEach(el => el.remove());
                const cs = this.customs();
                if (cs.length) {
                    const dv = document.createElement('div'); dv.className = 'divider'; dv.dataset.ctxCustom = '1'; menu.appendChild(dv);
                    cs.forEach(it => {
                        const d = document.createElement('div'); d.className = 'item'; d.dataset.ctxCustom = '1';
                        const ic = document.createElement('span'); ic.className = 'icon'; ctxSetIcon(ic, it, 16);
                        const lb = document.createElement('span'); lb.textContent = it.name;
                        d.append(ic, lb);
                        d.addEventListener('click', () => { menu.classList.remove('active'); this.run(it); });
                        menu.appendChild(d);
                    });
                }
                const kids = Array.from(menu.children).filter(el => el.style.display !== 'none');
                let prevDiv = true;
                kids.forEach(el => { if (el.classList.contains('divider')) { el.style.visibility = prevDiv ? 'hidden' : ''; el.style.height = prevDiv ? '0' : ''; el.style.margin = prevDiv ? '0' : ''; prevDiv = true; } else prevDiv = false; });
                for (let i = kids.length - 1; i >= 0 && kids[i].classList.contains('divider'); i--) { kids[i].style.visibility = 'hidden'; kids[i].style.height = '0'; kids[i].style.margin = '0'; }
            },
            run: function (it) {
                try {
                    if (it.type === 'app') { openApp(it.value); }
                    else if (it.type === 'url') {
                        const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(it.value) ? it.value : 'https://' + it.value);
                        if (u.protocol === 'http:' || u.protocol === 'https:') window.open(u.href, '_blank', 'noopener,noreferrer');
                    } else if (it.type === 'terminal') {
                        const locked = typeof ADVANCED_ONLY_APPS !== 'undefined' && ADVANCED_ONLY_APPS.includes('terminal') && typeof isAdvancedMode === 'function' && !isAdvancedMode();
                        openApp('terminal');
                        if (locked) return;
                        const go = (n) => { if (typeof BerkeCMD !== 'undefined' && document.getElementById('terminal-input')) BerkeCMD.execute(it.value); else if (n < 20) setTimeout(() => go(n + 1), 200); };
                        setTimeout(() => go(0), 200);
                    }
                } catch (e) { console.warn('ctx custom item', e); }
            }
        };
        window.CtxMenuCfg = CtxMenuCfg;
        document.addEventListener('DOMContentLoaded', () => CtxMenuCfg.apply());
        if (document.readyState !== 'loading') CtxMenuCfg.apply();

        function renderContextMenuSections() {
            const C = CtxMenuCfg, c = C.get(), E = (typeof Security !== 'undefined') ? Security.escapeHtml : (x => x);
            const row = (id, label, min, max, val, unit) => `<div style="margin-top:12px;"><label style="color:#ccc;font-size:13px;">${label} <b id="cx-${id}-v">${val}${unit}</b></label><input type="range" id="cx-${id}" min="${min}" max="${max}" value="${val}" style="width:100%;"></div>`;
            const apps = (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps.filter(a => a.installed !== false) : [];
            const appOpts = apps.map(a => `<option value="${E(a.id)}">${E(a.name)}</option>`).join('');
            const items = C.customs().map((it, i) => `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(255,255,255,0.04);border-radius:8px;margin-top:6px;min-width:0;max-width:100%;box-sizing:border-box;"><span style="display:inline-flex;">${it.icon ? E(it.icon) : ctxIconHtml(it, 16)}</span><b style="color:#fff;font-size:13px;">${E(it.name)}</b><span style="color:#888;font-size:12px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E({ app: t('ctxcfg.lbl_app'), url: 'URL', terminal: t('ctxcfg.type_terminal') }[it.type] || '')}: ${E(it.value)}</span><button class="btn-secondary" style="padding:4px 10px;" onclick="ctxCustomDel(${i})">${ctxIc('trash', 14).replace('margin-right:6px', 'margin-right:0')}</button></div>`).join('');
            const builtin = C.BUILTIN.map(b => `<label style="display:inline-flex;align-items:center;gap:6px;margin:4px 14px 4px 0;color:#ccc;font-size:13px;"><input type="checkbox" ${c.hidden.includes(b[0]) ? '' : 'checked'} onchange="ctxToggleBuiltin('${b[0]}', this.checked)"> ${E(t(b[1]))}</label>`).join('');
            return `
            <div class="settings-section" style="min-width:0;max-width:100%;overflow-x:hidden;"><h4>${ctxIc('mouse')}${t('ctxcfg.title', 'Sağ Tık Menüsü')}</h4>
                <div style="margin:4px 0 0;font-weight:600;color:#fff;font-size:14px;">${t('ctxcfg.title_appearance_short', 'Görünüm')}</div>
                ${row('scale', t('ctxcfg.size'), 80, 140, c.scale, '%')}
                ${row('opacity', t('ctxcfg.opacity'), 30, 100, c.opacity, '%')}
                ${row('blur', t('ctxcfg.blur'), 0, 60, c.blur, 'px')}
                ${row('radius', t('ctxcfg.radius'), 0, 28, c.radius, 'px')}
                <div style="margin-top:12px;display:flex;align-items:center;gap:10px;"><label style="color:#ccc;font-size:13px;">${t('ctxcfg.color')}</label><input type="color" id="cx-color" value="${E(c.color)}"></div>
                <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:14px;" onclick="CtxMenuCfg.reset(); switchSettingsTab('personalization');">${ctxIc('undo', 14)}${t('ctxcfg.reset')}</button>
                <div style="margin:18px 0 6px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);font-weight:600;color:#fff;font-size:14px;">${ctxIc('eye')}${t('ctxcfg.title_builtin_short', 'Yerleşik Öğeler')}</div><div style="margin-top:8px;">${builtin}</div>
                <div style="margin:18px 0 6px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);font-weight:600;color:#fff;font-size:14px;">${ctxIc('plus')}${t('ctxcfg.title_custom_short', 'Kendi Öğelerin')}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                    <input id="cx-new-icon" maxlength="4" placeholder="Emoji" style="width:54px;padding:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#fff;text-align:center;">
                    <input id="cx-new-name" maxlength="40" placeholder="${t('ctxcfg.item_name')}" style="flex:1;min-width:140px;padding:9px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#fff;">
                    <select id="cx-new-type" style="padding:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#fff;">
                        <option value="app">${t('ctxcfg.type_app')}</option>
                        <option value="url">${t('ctxcfg.type_url')}</option>
                        <option value="terminal">${t('ctxcfg.type_terminal')}</option>
                    </select>
                </div>
                <div style="margin-top:8px;display:flex;gap:8px;">
                    <select id="cx-new-app" style="flex:1;min-width:0;max-width:100%;padding:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#fff;">${appOpts}</select>
                    <input id="cx-new-val" placeholder="https://… / ls" style="flex:1;min-width:0;display:none;padding:9px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#fff;">
                    <button class="btn-primary" style="padding:9px 16px;" onclick="ctxCustomAdd()">${t('ctxcfg.add')}</button>
                </div>
                <div id="cx-list">${items || `<div style="color:#888;font-size:12px;margin-top:10px;">${t('ctxcfg.none_yet')}</div>`}</div>
            </div>`;
        }
        function wireContextMenuTab() {
            [['scale', '%'], ['opacity', '%'], ['blur', 'px'], ['radius', 'px']].forEach(([k, u]) => {
                const el = document.getElementById('cx-' + k); if (!el) return;
                el.addEventListener('input', () => { document.getElementById('cx-' + k + '-v').textContent = el.value + u; CtxMenuCfg.set({ [k]: parseInt(el.value) }); });
            });
            const col = document.getElementById('cx-color'); if (col) col.addEventListener('input', () => CtxMenuCfg.set({ color: col.value }));
            const ty = document.getElementById('cx-new-type');
            if (ty) ty.addEventListener('change', () => {
                const isApp = ty.value === 'app';
                document.getElementById('cx-new-app').style.display = isApp ? '' : 'none';
                const v = document.getElementById('cx-new-val'); v.style.display = isApp ? 'none' : '';
                v.placeholder = ty.value === 'url' ? 'https://example.com' : 'ls';
            });
        }
        function ctxToggleBuiltin(id, on) {
            const h = CtxMenuCfg.get().hidden.filter(x => x !== id); if (!on) h.push(id); CtxMenuCfg.set({ hidden: h });
        }
        function ctxCustomAdd() {
            const name = (document.getElementById('cx-new-name').value || '').trim();
            const type = document.getElementById('cx-new-type').value;
            const value = (type === 'app' ? document.getElementById('cx-new-app').value : document.getElementById('cx-new-val').value || '').trim();
            if (!name || !value) return;
            const icon = (document.getElementById('cx-new-icon').value || '').trim();
            const a = CtxMenuCfg.customs(); a.push({ name, type, value, icon }); CtxMenuCfg.saveCustoms(a);
            switchSettingsTab('personalization');
        }
        function ctxCustomDel(i) { const a = CtxMenuCfg.customs(); a.splice(i, 1); CtxMenuCfg.saveCustoms(a); switchSettingsTab('personalization'); }
