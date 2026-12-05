
(function () {
    const LS = () => (typeof LiteStore !== 'undefined' ? LiteStore : { get: (k, d) => d, set: () => {} });
    const desktopReady = () => { const d = document.getElementById('desktop'); return !!(d && d.classList.contains('active')); };
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const notify = (a, b, c) => { if (typeof showNotification === 'function') showNotification(a, b, c || 'ℹ️'); };

    const RunDialog = {
        HIST: 'lite3_run_history',
        el: null,
        hist: function () { return LS().get(this.HIST, []) || []; },
        remember: function (cmd) {
            const h = this.hist().filter(x => x !== cmd); h.unshift(cmd); LS().set(this.HIST, h.slice(0, 12));
        },
        resolve: function (raw) {
            const q = raw.trim(); if (!q) return null;
            const ql = q.toLowerCase();
            const apps = (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps : [];
            const byId = apps.find(a => a.id.toLowerCase() === ql);
            if (byId) return { kind: 'app', id: byId.id, label: byId.name };
            const byName = apps.find(a => String(a.name).toLowerCase() === ql) || apps.find(a => String(a.name).toLowerCase().startsWith(ql));
            if (byName) return { kind: 'app', id: byName.id, label: byName.name };
            const alias = { cmd: 'terminal', calc: 'calculator', notepad: 'notepad', paint: 'paint', explorer: 'explorer', files: 'explorer', mspaint: 'paint', taskmgr: 'taskmgr', control: 'settings' };
            if (alias[ql]) return { kind: 'app', id: alias[ql], label: alias[ql] };
            if (/^https?:\/\//i.test(q) || /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(q)) {
                return { kind: 'url', url: /^https?:/i.test(q) ? q : 'https://' + q, label: q };
            }
            return { kind: 'none' };
        },
        run: function (raw) {
            const r = this.resolve(raw);
            if (!r) return;
            if (r.kind === 'none') { this._msg(tl('l.lite3_shell.not_found') + raw); return; }
            this.remember(raw.trim());
            this.close();
            if (r.kind === 'app') { openApp(r.id); return; }
            if (r.kind === 'url') {
                openApp('browser');
                setTimeout(() => {
                    try { if (typeof BrowserApp !== 'undefined' && BrowserApp.navigate) BrowserApp.navigate(r.url); else window.open(r.url, '_blank', 'noopener'); }
                    catch (e) { window.open(r.url, '_blank', 'noopener'); }
                }, 500);
            }
        },
        _msg: function (m) { const n = this.el && this.el.querySelector('.rd-msg'); if (n) n.textContent = m; },
        open: function () {
            if (!desktopReady() || this.el) return;
            const ov = document.createElement('div');
            ov.id = 'lite3-run';
            ov.style.cssText = 'position:fixed;left:16px;bottom:64px;z-index:2147480000;width:380px;max-width:calc(100vw - 32px);background:rgba(24,28,38,.96);color:#eee;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:14px;box-shadow:0 10px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif;';
            ov.innerHTML = `<div style="font-weight:600;margin-bottom:6px">▶ ${esc(tl('l.lite3_shell.run'))}</div>
                <div style="opacity:.7;margin-bottom:8px">${esc(tl('l.lite3_shell.type_an_app_name_id_or_web_address'))}</div>
                <input class="rd-in" list="rd-list" autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;outline:none">
                <datalist id="rd-list"></datalist>
                <div class="rd-msg" style="min-height:16px;margin-top:6px;color:#ff9a9a"></div>
                <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
                    <button class="rd-cancel" style="padding:6px 12px;border-radius:8px;border:0;background:rgba(255,255,255,.12);color:#fff;cursor:pointer">${esc(tl('l.lite3_shell.cancel'))}</button>
                    <button class="rd-ok" style="padding:6px 14px;border-radius:8px;border:0;background:var(--accent-color,#00D4FF);color:#000;cursor:pointer">OK</button>
                </div>`;
            document.body.appendChild(ov);
            this.el = ov;
            const dl = ov.querySelector('#rd-list');
            const opts = new Set(this.hist());
            ((typeof BerkeDW !== 'undefined' && BerkeDW.apps) || []).forEach(a => { opts.add(a.id); });
            dl.innerHTML = [...opts].map(o => `<option value="${esc(o)}"></option>`).join('');
            const inp = ov.querySelector('.rd-in');
            inp.focus();
            inp.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Enter') this.run(inp.value);
                else if (e.key === 'Escape') this.close();
            });
            ov.querySelector('.rd-ok').onclick = () => this.run(inp.value);
            ov.querySelector('.rd-cancel').onclick = () => this.close();
            this._out = (ev) => { if (this.el && !this.el.contains(ev.target)) this.close(); };
            setTimeout(() => document.addEventListener('mousedown', this._out, true), 0);
        },
        close: function () {
            if (!this.el) return;
            document.removeEventListener('mousedown', this._out, true);
            this.el.remove(); this.el = null;
        },
        toggle: function () { this.el ? this.close() : this.open(); }
    };
    window.RunDialog = RunDialog;

    const ShortcutManager = {
        KEY: 'lite3_shortcuts',
        ACTIONS: {
            run:        { label: () => tl('l.lite3_shell.run'), def: 'Alt+F2', fn: () => RunDialog.toggle() },
            whiteboard: { label: () => tl('l.lite3_shell.whiteboard'), def: 'Alt+B', fn: () => openApp('whiteboard') },
            weather:    { label: () => tl('l.lite3_shell.weather'), def: 'Alt+H', fn: () => openApp('weather') },
            devtools:   { label: () => tl('l.lite3_shell.dev_tools'), def: 'Alt+D', fn: () => openApp('devtools') },
            palette:    { label: () => tl('l.lite3_shell.command_palette'), def: 'Ctrl+Space', native: true, fn: () => { if (typeof CommandPalette !== 'undefined') CommandPalette.toggle(); } },
            quickactions: { label: () => tl('l.lite3_shell.quick_actions'), def: 'Alt+Q', native: true, fn: () => { if (typeof QuickActions !== 'undefined') QuickActions.toggle(); } },
            widgets:    { label: () => tl('l.lite3_shell.widget_board'), def: 'Alt+W', native: true, fn: () => { if (typeof WidgetBoard !== 'undefined') WidgetBoard.toggle(); } }
        },
        isRebound: function (id) { const a = this.ACTIONS[id]; return !!a && this.comboOf(id) !== a.def; },
        _conf: null,
        conf: function () {
            if (!this._conf) {
                const s = LS().get(this.KEY, null) || {};
                this._conf = { actions: s.actions || {}, custom: Array.isArray(s.custom) ? s.custom : [] };
            }
            return this._conf;
        },
        save: function () { LS().set(this.KEY, this._conf); },
        comboOf: function (id) { const c = this.conf().actions[id]; return c === undefined ? this.ACTIONS[id].def : c; },
        fromEvent: function (e) {
            const k = e.key;
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(k)) return '';
            const parts = [];
            if (e.ctrlKey) parts.push('Ctrl'); if (e.altKey) parts.push('Alt'); if (e.shiftKey) parts.push('Shift'); if (e.metaKey) parts.push('Meta');
            let key = k.length === 1 ? k.toUpperCase() : k;
            if (key === ' ') key = 'Space';
            parts.push(key);
            return parts.join('+');
        },
        handle: function (e) {
            if (!desktopReady()) return;
            if (document.getElementById('lock-screen-overlay') || (typeof ScreenSaver !== 'undefined' && ScreenSaver.isActive())) return;
            if (this._capturing) return;
            const combo = this.fromEvent(e);
            if (!combo || !combo.includes('+') && !/^F\d+$/.test(combo)) return;
            if ((e.metaKey && e.key.toLowerCase() === 'r') || (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'r')) { e.preventDefault(); RunDialog.toggle(); return; }
            for (const id of Object.keys(this.ACTIONS)) {
                const a = this.ACTIONS[id];
                if (a.native && !this.isRebound(id)) continue;
                if (this.comboOf(id) && this.comboOf(id) === combo) { e.preventDefault(); a.fn(); return; }
            }
            for (const c of this.conf().custom) {
                if (c.combo === combo) { e.preventDefault(); const r = RunDialog.resolve(c.target); if (r && r.kind === 'app') openApp(r.id); else if (r && r.kind === 'url') { RunDialog.run(c.target); } return; }
            }
        },
        init: function () { document.addEventListener('keydown', (e) => this.handle(e)); }
    };
    window.ShortcutManager = ShortcutManager;
    ShortcutManager.init();

    const AccentFromWallpaper = {
        KEY: 'lite3_accent_wp',
        enabled: function () { return !!LS().get(this.KEY, false); },
        setEnabled: function (v) { LS().set(this.KEY, !!v); if (v) this.apply(); },
        _url: function () {
            try { const k = (typeof wpKey === 'function') ? wpKey('wallpaper_url') : 'wallpaper_url'; return localStorage.getItem(k) || ''; } catch (e) { return ''; }
        },
        extract: function (img) {
            const c = document.createElement('canvas'); c.width = c.height = 48;
            const x = c.getContext('2d', { willReadFrequently: true });
            x.drawImage(img, 0, 0, 48, 48);
            const d = x.getImageData(0, 0, 48, 48).data;
            const bins = new Array(12).fill(0).map(() => ({ w: 0, r: 0, g: 0, b: 0 }));
            for (let i = 0; i < d.length; i += 4) {
                const r = d[i], g = d[i + 1], b = d[i + 2];
                const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
                const sat = mx === 0 ? 0 : (mx - mn) / mx;
                if (sat < 0.25 || l < 0.15 || l > 0.9) continue;
                let h;
                if (mx === mn) h = 0; else if (mx === r) h = ((g - b) / (mx - mn) + 6) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
                const bi = Math.floor(h * 2) % 12, w = sat * (1 - Math.abs(l - 0.55));
                const bn = bins[bi]; bn.w += w; bn.r += r * w; bn.g += g * w; bn.b += b * w;
            }
            let best = bins[0]; bins.forEach(b => { if (b.w > best.w) best = b; });
            if (best.w <= 0) return null;
            let r = best.r / best.w, g = best.g / best.w, b = best.b / best.w;
            const mx = Math.max(r, g, b); if (mx < 150) { const k = 150 / mx; r = Math.min(255, r * k); g = Math.min(255, g * k); b = Math.min(255, b * k); }
            return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
        },
        apply: function () {
            const url = this._url();
            if (!url) { notify('🎨', tl('l.lite3_shell.no_wallpaper_image_found_solid_live_wall')); return Promise.resolve(false); }
            return new Promise((resolve) => {
                const img = new Image(); img.crossOrigin = 'anonymous';
                img.onload = () => {
                    try {
                        const col = this.extract(img);
                        if (!col) { resolve(false); return; }
                        document.documentElement.style.setProperty('--accent-color', col);
                        LS().set('lite3_accent_value', col);
                        resolve(col);
                    } catch (e) { notify('🎨', tl('l.lite3_shell.could_not_read_the_image_colors_blocked')); resolve(false); }
                };
                img.onerror = () => resolve(false);
                img.src = url;
            });
        },
        init: function () { if (this.enabled()) setTimeout(() => this.apply(), 3000); }
    };
    window.AccentFromWallpaper = AccentFromWallpaper;


    const AppBadge = {
        set: function (n) {
            try {
                if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
                else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
            } catch (e) {  }
        }
    };
    window.AppBadge = AppBadge;
    setInterval(() => {
        try {
            const nc = window.NotificationCenter || window.Notifications;
            const n = nc && (typeof nc.unreadCount === 'function' ? nc.unreadCount() : nc.unread);
            if (typeof n === 'number' && n !== AppBadge._last) { AppBadge._last = n; AppBadge.set(n); }
        } catch (e) {}
    }, 4000);

    const PwaIntake = {
        run: function () {
            try {
                const p = new URLSearchParams(location.search);
                const parts = ['share_title', 'share_text', 'share_url'].map(k => p.get(k)).filter(Boolean);
                if (parts.length) {
                    const text = parts.join('\n');
                    LS().set('lite3_shared_text', { text, at: Date.now() });
                    openApp('notepad');
                    setTimeout(() => {
                        const ta = document.querySelector('.window[data-app="notepad"] textarea');
                        if (ta) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); }
                    }, 700);
                    history.replaceState(null, '', location.pathname);
                }
            } catch (e) {}
            if ('launchQueue' in window) {
                window.launchQueue.setConsumer(async (params) => {
                    if (!params.files || !params.files.length) return;
                    for (const h of params.files) {
                        try {
                            const f = await h.getFile();
                            if (/^image\//.test(f.type) && typeof photoViewerOpenFile === 'function') { openApp('photoviewer'); }
                            else if (/pdf$/.test(f.type)) { openApp('pdfreader'); }
                            else if (/^text\//.test(f.type) || /\.(txt|md|json|js|css|html)$/i.test(f.name)) {
                                const txt = await f.text(); openApp('notepad');
                                setTimeout(() => { const ta = document.querySelector('.window[data-app="notepad"] textarea'); if (ta) { ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); } }, 700);
                            }
                        } catch (e) {}
                    }
                });
            }
        }
    };
    window.PwaIntake = PwaIntake;

    window.addEventListener('load', () => {
        AccentFromWallpaper.init();
        setTimeout(() => { if (desktopReady()) PwaIntake.run(); }, 4000);
    });
})();
