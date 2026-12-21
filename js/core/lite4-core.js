const Lite4 = {
    _h: {},
    on: function (ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); },
    emit: function (ev, data) { (this._h[ev] || []).forEach(f => { try { f(data); } catch (e) { console.error('Lite4 olay hatası', ev, e); } }); },

    defineApp: function (d) {
        try {
            if (typeof BerkeDW !== 'undefined' && !BerkeDW.apps.find(a => a.id === d.id)) {
                BerkeDW.apps.push({ id: d.id, name: d.name, icon: d.icon, category: d.category || 'Araç', installed: true });
            }
        } catch (e) {}
        if (typeof LazyLoader !== 'undefined') LazyLoader.app(d.id, { scripts: d.scripts });
        const def = { id: d.id, scripts: d.scripts };
        this.apps.push(def);
    },
    apps: [],
    lazyRun: function (key, scripts, fn) {
        this._lz = this._lz || {};
        const d = (LazyLoader._byApp && LazyLoader._byApp[key]) || (this._lz[key] = this._lz[key] || { scripts });
        return LazyLoader.load(d).then(fn).catch(e => console.error('Lite4 lazy', key, e));
    },

    get: (k, d) => LiteStore.get('lite4_' + k, d),
    set: (k, v) => LiteStore.set('lite4_' + k, v),

    count: function (key, n) {
        const day = new Date().toISOString().slice(0, 10);
        const c = this.get('counters', {});
        c[day] = c[day] || {};
        c[day][key] = (c[day][key] || 0) + (n || 1);
        c.total = c.total || {};
        c.total[key] = (c.total[key] || 0) + (n || 1);
        this.set('counters', c);
        this.emit('count', { key, day });
    },

    timeline: {
        MAX: 2000,
        enabled: () => !!Lite4.get('timeline_on', false),
        setEnabled: function (on) { Lite4.set('timeline_on', !!on); },
        log: function (type, label, extra) {
            if (!this.enabled()) return;
            const list = Lite4.get('timeline', []);
            list.push(Object.assign({ t: Date.now(), type: type, label: String(label || '').slice(0, 200) }, extra || {}));
            if (list.length > this.MAX) list.splice(0, list.length - this.MAX);
            Lite4.set('timeline', list);
        },
        list: () => Lite4.get('timeline', []),
        clear: () => Lite4.set('timeline', [])
    },

    _targets: [],
    registerTarget: function (t) { this._targets = this._targets.filter(x => x.id !== t.id); this._targets.push(t); },
    share: function (payload) {
        if (!payload) return;
        const targets = this._targets.filter(t => !t.accepts || t.accepts.includes(payload.kind));
        const old = document.getElementById('l4-share'); if (old) old.remove();
        const ov = document.createElement('div'); ov.id = 'l4-share';
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font:14px system-ui,sans-serif';
        const preview = payload.kind === 'image' && payload.data ? `<img src="${payload.data}" style="max-width:100%;max-height:90px;border-radius:6px">` :
            `<div style="opacity:.7;font-size:12px;max-height:48px;overflow:hidden;word-break:break-all">${LiteUI.esc((payload.name ? payload.name + ' — ' : '') + String(payload.text || payload.url || '').slice(0, 140))}</div>`;
        ov.innerHTML = `<div style="background:#1e1f26;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:16px;width:min(420px,92vw);box-shadow:0 20px 60px rgba(0,0,0,.5)">
            <div style="font-weight:600;margin-bottom:8px">📤 ${tl('l.berke_remote.share')}</div>${preview}
            <div class="l4-sh-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px"></div>
            <div style="text-align:right;margin-top:12px"><button class="l4-sh-x" style="padding:6px 14px;border:0;border-radius:8px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer">${tl('l.airdrop.close')}</button></div></div>`;
        const grid = ov.querySelector('.l4-sh-grid');
        targets.forEach(t => {
            const b = document.createElement('button');
            b.style.cssText = 'padding:10px 4px;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;cursor:pointer;font-size:12px';
            b.innerHTML = `<div style="font-size:22px">${t.icon}</div>${LiteUI.esc(typeof t.label === 'function' ? t.label() : t.label)}`;
            b.onclick = async () => { ov.remove(); try { await t.run(payload); this.count('shares'); this.emit('share', { target: t.id }); } catch (e) { LiteUI.notify('📤', String(e && e.message || e), '⚠️'); } };
            grid.appendChild(b);
        });
        if (!targets.length) grid.innerHTML = '<div style="grid-column:1/4;opacity:.6">—</div>';
        ov.querySelector('.l4-sh-x').onclick = () => ov.remove();
        ov.addEventListener('mousedown', e => { if (e.target === ov) ov.remove(); });
        document.body.appendChild(ov);
    },
    _download: function (name, blobOrText, mime) {
        const b = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type: mime || 'text/plain' });
        const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = name || 'berkeos-share'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    },

    services: {
        builtin: [],
        _run: {},
        _workers: {},
        registerBuiltin: function (s) { this.builtin.push(s); },
        enabled: () => Lite4.get('services_on', {}),
        user: () => Lite4.get('user_services', []),
        saveUser: (l) => Lite4.set('user_services', l),
        isRunning: function (id) { return !!this._run[id]; },
        all: function () {
            return this.builtin.map(s => ({ id: s.id, name: s.name, icon: s.icon, desc: s.desc, kind: 'system' }))
                .concat(this.user().map(u => ({ id: u.id, name: u.name, icon: '🧩', desc: tl('l.lite4_core.user_service_worker'), kind: 'user' })));
        },
        start: function (id) {
            if (this._run[id]) return true;
            const b = this.builtin.find(s => s.id === id);
            if (b) { try { b.start(); } catch (e) { console.error(e); return false; } this._run[id] = { since: Date.now(), stop: () => b.stop && b.stop() }; this._emit(); return true; }
            const u = this.user().find(x => x.id === id);
            if (!u) return false;
            const pre = 'const notify=(t,m)=>postMessage({type:"notify",t:String(t),m:String(m)});const log=(...a)=>postMessage({type:"log",m:a.join(" ")});const openApp=(id)=>postMessage({type:"open",id:String(id)});\n';
            let url;
            try { url = URL.createObjectURL(new Blob([pre + u.code], { type: 'text/javascript' })); } catch (e) { return false; }
            let w;
            try { w = new Worker(url); } catch (e) { URL.revokeObjectURL(url); return false; }
            w.onmessage = (ev) => {
                const m = ev.data || {};
                if (m.type === 'notify') LiteUI.notify('🧩 ' + u.name, m.t + ': ' + m.m, '🧩');
                else if (m.type === 'log') { (Lite4._slog = Lite4._slog || {})[id] = ((Lite4._slog[id] || '') + m.m + '\n').slice(-4000); Lite4.emit('servicelog', { id }); }
                else if (m.type === 'open' && typeof openApp === 'function') openApp(m.id);
            };
            w.onerror = (e) => { (Lite4._slog = Lite4._slog || {})[id] = ((Lite4._slog[id] || '') + '❌ ' + e.message + '\n').slice(-4000); this.stop(id); };
            this._run[id] = { since: Date.now(), stop: () => { w.terminate(); URL.revokeObjectURL(url); } };
            this._emit(); return true;
        },
        stop: function (id) { const r = this._run[id]; if (!r) return; try { r.stop(); } catch (e) {} delete this._run[id]; this._emit(); },
        setAuto: function (id, on) { const e = this.enabled(); if (on) e[id] = true; else delete e[id]; Lite4.set('services_on', e); },
        autostart: function () { Object.keys(this.enabled()).forEach(id => this.start(id)); },
        _emit: () => Lite4.emit('services')
    },

    pinConf: function () { return Object.assign({ on: false, pack: 'lucide' }, this.get('pin', {})); },
    PIN_ICONS: {
        lucide: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
        tabler: '<path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4"/><path d="M9 15l-4.5 4.5"/><path d="M14.5 4l5.5 5.5"/>'
    },
    pinSvg: function (pack, filled, px) {
        const g = this.PIN_ICONS[pack] || this.PIN_ICONS.lucide;
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (px || 14) + '" height="' + (px || 14) + '" viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') + '" stroke="var(--app-icon-color, currentColor)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + g + '</svg>';
    },
    pin: function (appId) {
        if (!this.pinConf().on) return;
        const w = document.querySelector('#window-container .window[data-app="' + appId + '"]');
        if (!w) return;
        const on = w.dataset.pinned !== '1';
        if (on) {
            w._l4prev = { left: w.style.left, top: w.style.top };
            w.dataset.pinned = '1';
            const n = document.querySelectorAll('#window-container .window[data-pinned="1"]').length - 1;
            w.style.left = (window.innerWidth - Math.round(w.offsetWidth * 0.45) - 16) + 'px';
            w.style.top = (window.innerHeight - Math.round(w.offsetHeight * 0.45) - 70 - n * 40) + 'px';
            this.count('pins');
        } else {
            delete w.dataset.pinned;
            if (w._l4prev) { w.style.left = w._l4prev.left; w.style.top = w._l4prev.top; }
        }
        this._pinBtn(w);
    },
    _pinBtn: function (w) {
        const b = w.querySelector('.l4-pin'); if (!b) return;
        const on = w.dataset.pinned === '1';
        b.innerHTML = this.pinSvg(this.pinConf().pack, on, 14);
        b.style.opacity = on ? '1' : '.6';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
    },
    _decorate: function (w) {
        if (!w) return;
        if (!this.pinConf().on) { const o = w.querySelector('.l4-pin'); if (o) o.remove(); return; }
        if (w.querySelector('.l4-pin')) return;
        const c = w.querySelector('.window-controls'); if (!c) return;
        const b = document.createElement('button');
        b.className = 'l4-pin'; b.title = tl('l.lite4_core.pin_as_small_widget');
        b.addEventListener('mousedown', e => e.stopPropagation());
        b.addEventListener('click', e => { e.stopPropagation(); Lite4.pin(w.dataset.app); });
        c.insertBefore(b, c.firstChild);
        this._pinBtn(w);
    },
    pinApply: function () {
        document.querySelectorAll('#window-container .window').forEach(w => {
            if (!this.pinConf().on && w.dataset.pinned === '1') { delete w.dataset.pinned; if (w._l4prev) { w.style.left = w._l4prev.left; w.style.top = w._l4prev.top; } }
            this._decorate(w); if (this.pinConf().on) this._pinBtn(w);
        });
    },
    pinSettingsHtml: function () {
        const c = this.pinConf(), E = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        return '<div class="settings-section"><h4><span class="app-icon" style="width:16px;height:16px;display:inline-flex;vertical-align:-3px;">' + this.pinSvg(c.pack, false, 16) + '</span> ' + E(tl('l.lite4_core.window_pinning')) + '</h4>'
            + '<label style="display:flex;gap:8px;align-items:center;margin-top:12px;cursor:pointer"><input type="checkbox" id="l4-pin-on" ' + (c.on ? 'checked' : '') + '> ' + E(tl('l.lite4_core.show_a_pin_button_in_window_title_ba')) + '</label>'
            + '<div style="display:flex;gap:10px;align-items:center;margin-top:12px"><span>' + E(tl('l.lite4_core.icon_set')) + '</span>'
            + '<select id="l4-pin-pack" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff"><option value="lucide" ' + (c.pack === 'lucide' ? 'selected' : '') + '>Lucide</option><option value="tabler" ' + (c.pack === 'tabler' ? 'selected' : '') + '>Tabler</option></select>'
            + '<span id="l4-pin-prev" style="display:inline-flex;gap:8px;align-items:center">' + this.pinSvg(c.pack, false, 20) + this.pinSvg(c.pack, true, 20) + '</span></div>'
            + '<div style="opacity:.6;font-size:12px;margin-top:8px">' + E(tl('l.lite4_core.a_pinned_window_shrinks_into_an_alwa')) + '</div></div>';
    },
    pinWireSettings: function () {
        const on = document.getElementById('l4-pin-on'), pk = document.getElementById('l4-pin-pack'), pv = document.getElementById('l4-pin-prev');
        if (!on || !pk) return;
        const save = () => { Lite4.set('pin', { on: on.checked, pack: pk.value }); if (pv) pv.innerHTML = Lite4.pinSvg(pk.value, false, 20) + Lite4.pinSvg(pk.value, true, 20); Lite4.pinApply(); };
        on.onchange = save; pk.onchange = save;
    },

    a11y: {
        DEF: { contrast: false, filter: 'none', scale: 100, motion: false, focus: false, cursor: false, dyslexia: false, announce: false, underline: false },
        get: () => Object.assign({}, Lite4.a11y.DEF, Lite4.get('a11y', {})),
        set: function (k, v) { const s = this.get(); s[k] = v; Lite4.set('a11y', s); this.apply(); },
        apply: function () {
            const s = this.get(), r = document.documentElement;
            let st = document.getElementById('l4-a11y-css');
            if (!st) { st = document.createElement('style'); st.id = 'l4-a11y-css'; document.head.appendChild(st); }
            let css = '';
            if (s.contrast) css += '.window,.window *{border-color:#fff!important}.window{background:#000!important;color:#fff!important}.window a{color:#ff0!important}';
            if (s.scale !== 100) css += `.window-body,.start-menu,#taskbar{font-size:${s.scale}%!important}`;
            if (s.motion) css += '*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}';
            if (s.focus) css += '*:focus-visible{outline:3px solid #ffd400!important;outline-offset:2px!important}';
            if (s.cursor) css += 'html,body,*{cursor:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'40\' height=\'40\'><path d=\'M4 2l26 14-11 3 7 14-5 2-7-14-8 8z\' fill=\'white\' stroke=\'black\' stroke-width=\'2\'/></svg>") 4 2,auto!important}';
            if (s.dyslexia) css += '.window-body,.window-body *{font-family:"Comic Sans MS","Trebuchet MS",Verdana,sans-serif!important;letter-spacing:.04em;word-spacing:.12em;line-height:1.6!important}';
            if (s.underline) css += '.window a{text-decoration:underline!important}';
            st.textContent = css;
            const F = { protanopia: 'l4-f-pro', deuteranopia: 'l4-f-deu', tritanopia: 'l4-f-tri', grayscale: 'l4-f-gray', invert: 'l4-f-inv' };
            this._filters();
            const root = document.body || r;
            root.style.filter = F[s.filter] ? 'url(#' + F[s.filter] + ')' : '';
        },
        _filters: function () {
            if (document.getElementById('l4-svgf')) return;
            const d = document.createElement('div'); d.id = 'l4-svgf'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
            const m = (id, v) => `<filter id="${id}"><feColorMatrix type="matrix" values="${v}"/></filter>`;
            d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0">' +
                m('l4-f-pro', '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0') +
                m('l4-f-deu', '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0') +
                m('l4-f-tri', '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0') +
                m('l4-f-gray', '0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0') +
                m('l4-f-inv', '-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0') + '</svg>';
            (document.body || document.documentElement).appendChild(d);
        },
        speak: function (text, auto) {
            try { if ((auto && !this.get().announce) || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(String(text).slice(0, 300)); u.lang = (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
        }
    },

    _checkHandoff: function () {
        try {
            const p = new URLSearchParams(location.search).get('handoff');
            if (p && /^[a-zA-Z0-9_-]{6,64}$/.test(p)) { this._handoffCode = p; setTimeout(() => { if (typeof openApp === 'function') openApp('handoff'); }, 2500); }
        } catch (e) {}
    },

    _extendAutomation: function () {
        if (typeof Automation === 'undefined' || Automation._l4) return;
        Automation._l4 = true;
        const T = Automation.triggerTypes.bind(Automation), A = Automation.actionTypes.bind(Automation);
        Automation.triggerTypes = function () {
            const o = T();
            o.app_closed = { icon: '❎', label: tl('l.lite4_core.when_an_app_closes'), params: [{ k: 'app', t: 'app' }] };
            o.focus_start = { icon: '🎯', label: tl('l.lite4_core.when_focus_mode_starts'), params: [] };
            o.focus_end = { icon: '🏁', label: tl('l.lite4_core.when_focus_mode_ends'), params: [] };
            o.file_created = { icon: '📄', label: tl('l.lite4_core.when_a_file_is_created'), params: [{ k: 'ext', t: 'text', def: '' }] };
            o.room_entered = { icon: '🚪', label: tl('l.lite4_core.when_a_focus_room_is_entered'), params: [] };
            return o;
        };
        Automation.actionTypes = function () {
            const o = A();
            o.open_url = { icon: '🔗', label: tl('l.lite4_core.open_url_browser'), params: [{ k: 'url', t: 'text', def: 'https://' }] };
            o.pin_window = { icon: '📌', label: tl('l.lite4_core.pin_window'), params: [{ k: 'app', t: 'app' }] };
            o.enter_room = { icon: '🚪', label: tl('l.lite4_core.enter_focus_room'), params: [{ k: 'name', t: 'text', def: '' }] };
            o.start_service = { icon: '🧩', label: tl('l.lite4_core.start_stop_service'), params: [{ k: 'id', t: 'text', def: '' }, { k: 'state', t: 'select', def: 'on', opts: () => [['on', tl('l.lite4_core.start')], ['off', tl('l.berke_remote.stop')]] }] };
            o.speak = { icon: '🗣️', label: tl('l.lite4_core.speak_aloud'), params: [{ k: 'text', t: 'text', def: '' }] };
            return o;
        };
        const run = Automation.runAction.bind(Automation);
        Automation.runAction = async function (a) {
            const p = a.params || a.p || {};
            const type = a.type || a.t;
            try {
                if (type === 'open_url') { const u = String(p.url || ''); if (/^https?:\/\//i.test(u)) { if (typeof openApp === 'function') openApp('browser'); window.open(u, '_blank', 'noopener'); } return; }
                if (type === 'pin_window') { Lite4.pin(p.app); return; }
                if (type === 'enter_room') { Lite4.lazyRun('rooms', ['js/apps/lite4/rooms.js'], () => window.FocusRooms && FocusRooms.enter(p.name)); return; }
                if (type === 'start_service') { if (p.state === 'off') Lite4.services.stop(p.id); else Lite4.services.start(p.id); return; }
                if (type === 'speak') { Lite4.a11y.speak(p.text); return; }
            } catch (e) { console.error(e); }
            return run(a);
        };
    },



    p2p: {
        URL: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js', _p: null,
        allowed: function (id) { return !(typeof Firewall !== 'undefined' && Firewall.isBlocked(id || 'berkechat')); },
        load: function () {
            if (window.Peer) return Promise.resolve();
            if (this._p) return this._p;
            this._p = new Promise((res, rej) => {
                const sc = document.createElement('script'); sc.src = this.URL; sc.async = true;
                sc.onload = () => window.Peer ? res() : rej(new Error('Peer')); sc.onerror = () => { sc.remove(); rej(new Error(tl('l.lite4_core.could_not_download_peerjs_check_inte'))); };
                document.head.appendChild(sc); setTimeout(() => rej(new Error(tl('l.lite4_core.peerjs_load_timed_out'))), 20000);
            }).catch(e => { this._p = null; throw e; });
            return this._p;
        },
        cfg: () => ({ debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' },
            { urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun1.l.google.com:19302' },
            { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }], iceCandidatePoolSize: 10 } }),
        make: async function (id) { await this.load(); return id ? new window.Peer(id, this.cfg()) : new window.Peer(this.cfg()); },
        code: () => Array.from(crypto.getRandomValues(new Uint8Array(6))).map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('')
    },

    _style: function () {
        if (document.getElementById('l4-css')) return;
        const st = document.createElement('style'); st.id = 'l4-css';
        st.textContent = `
.l4{display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:12px;gap:10px;color:#eee;font:13px system-ui,sans-serif;overflow:auto}
.l4 *{box-sizing:border-box}
.l4 h3{margin:0;font-size:15px}.l4 .l4-mut{opacity:.65;font-size:12px}
.l4 button,.l4 select{padding:6px 12px;border:0;border-radius:8px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;font:inherit}
.l4 button:hover{background:rgba(255,255,255,.2)}.l4 button.pri{background:var(--accent-color,#00D4FF);color:#000;font-weight:600}
.l4 button.dng{background:rgba(255,80,80,.3)}
.l4 input,.l4 textarea,.l4 select{background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:7px 9px;font:inherit}
.l4 textarea{resize:vertical;width:100%;font-family:ui-monospace,Consolas,monospace}
.l4-card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px}
.l4-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.l4-grow{flex:1;min-width:0}
.l4-tabs{display:flex;gap:6px;flex-wrap:wrap}.l4-tabs button.on{background:var(--accent-color,#00D4FF);color:#000}
.window[data-pinned="1"]{z-index:99990!important;transform:scale(.45)!important;transform-origin:top left!important;box-shadow:0 8px 30px rgba(0,0,0,.6)!important}
.window .l4-pin{background:none;border:0;color:inherit;cursor:pointer;padding:0 8px;display:inline-flex;align-items:center}.window .l4-pin svg{display:block}
`;
        document.head.appendChild(st);
    },

    init: function () {
        this._style();
        if (typeof window.openApp === 'function' && !window.openApp._l4) {
            const o = window.openApp;
            const w = function (id) {
                const was = document.querySelector('#window-container .window[data-app="' + id + '"]');
                const r = o.apply(this, arguments);
                if (!was) { Lite4.emit('appopen', { id }); Lite4.timeline.log('open', id); Lite4.count('opens'); }
                return r;
            };
            w._l4 = true; window.openApp = w;
        }
        if (typeof window.showNotification === 'function' && !window.showNotification._l4s) {
            const sn = window.showNotification;
            const wn = function (title, message) {
                const r = sn.apply(this, arguments);
                try { if (Lite4.a11y.get().announce) Lite4.a11y.speak(String(title || '') + '. ' + String(message || ''), true); } catch (e) {}
                return r;
            };
            wn._l4s = true; window.showNotification = wn;
        }
        if (typeof window.closeWindow === 'function' && !window.closeWindow._l4) {
            const c = window.closeWindow;
            const w = function (win) {
                const id = win && win.dataset && win.dataset.app;
                const r = c.apply(this, arguments);
                if (id) { Lite4.emit('appclose', { id }); Lite4.timeline.log('close', id); if (typeof Automation !== 'undefined') try { Automation.fire('app_closed', p => p.app === id); } catch (e) {} }
                return r;
            };
            w._l4 = true; window.closeWindow = w;
        }
        try {
            if (typeof VirtualFS !== 'undefined' && !VirtualFS._l4) {
                VirtualFS._l4 = true;
                const cf = VirtualFS.createFile.bind(VirtualFS);
                VirtualFS.createFile = function (name, content) {
                    const r = cf(name, content);
                    if (r) { Lite4.timeline.log('file', name); Lite4.emit('filecreated', { name }); Lite4.count('files');
                        if (typeof Automation !== 'undefined') try { Automation.fire('file_created', p => !p.ext || String(name).toLowerCase().endsWith(String(p.ext).toLowerCase())); } catch (e) {} }
                    return r;
                };
            }
        } catch (e) {}
        try {
            if (typeof FocusMode !== 'undefined' && !FocusMode._l4) {
                FocusMode._l4 = true;
                const s = FocusMode.start.bind(FocusMode), e = FocusMode.stop.bind(FocusMode);
                FocusMode.start = function () { const r = s.apply(null, arguments); Lite4.timeline.log('focus', 'start'); if (typeof Automation !== 'undefined') try { Automation.fire('focus_start', () => true); } catch (x) {} return r; };
                FocusMode.stop = function (nat) { const r = e.apply(null, arguments); Lite4.timeline.log('focus', 'end'); Lite4.count('focus_done', nat ? 1 : 0); if (typeof Automation !== 'undefined') try { Automation.fire('focus_end', () => true); } catch (x) {} return r; };
            }
        } catch (e) {}
        const cont = document.getElementById('window-container');
        if (cont) {
            const dec = () => cont.querySelectorAll('.window').forEach(w => Lite4._decorate(w));
            new MutationObserver(dec).observe(cont, { childList: true });
            dec();
        }
        try {
            if (typeof AIContextMenu !== 'undefined' && AIContextMenu.fileItems && !AIContextMenu._l4) {
                AIContextMenu._l4 = true;
                const fi = AIContextMenu.fileItems.bind(AIContextMenu);
                AIContextMenu.fileItems = function (name) {
                    const list = fi(name) || [];
                    list.push({ label: '📤 ' + tl('l.lite4_core.share'), run: () => {
                        let node = null; try { node = DesktopFiles.dir().children[name]; } catch (e) {}
                        const c = node && typeof node.content === 'string' ? node.content : '';
                        const img = /^data:image\//.test(c);
                        Lite4.share({ kind: img ? 'image' : 'file', name, text: img ? '' : c, data: img ? c : '' });
                    } });
                    return list;
                };
            }
        } catch (e) {}
        document.addEventListener('focusin', (e) => {
            const t = e.target;
            try { if (t && t.matches && !t.closest('.l4-osk') && t.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]):not([type=color]), [contenteditable=""], [contenteditable="true"]')) Lite4.lastField = t; } catch (err) {}
        });
        document.addEventListener('keydown', (e) => {
            if ((e.key === 'F3' && !(window.ShortcutManager && ShortcutManager.isRebound('mission'))) || (e.ctrlKey && e.altKey && e.key === 'ArrowUp')) { e.preventDefault(); Lite4.mission(); }
            else if (e.ctrlKey && e.altKey && /^[kKdD]$/.test(e.key) && !(window.ShortcutManager && ShortcutManager.isRebound(/^[dD]$/.test(e.key) ? 'dictate' : 'osk'))) {
                e.preventDefault(); const dict = /^[dD]$/.test(e.key);
                Lite4.lazyRun('access', ['js/apps/lite4/access.js'], () => { try { dict ? AccessApp.dictate() : AccessApp.osk(); } catch (err) {} });
            }
            else if (e.ctrlKey && e.altKey && (e.key === 's' || e.key === 'S') && !(window.ShortcutManager && ShortcutManager.isRebound('share'))) {
                e.preventDefault(); const sel = String(window.getSelection && window.getSelection() || '').trim();
                Lite4.share(sel ? { kind: 'text', text: sel } : { kind: 'text', text: '' });
            }
        });
        this._defaultTargets();
        this._defaultServices();
        this._extendAutomation();
        this.a11y.apply();
        this._checkHandoff();
        setTimeout(() => this.services.autostart(), 2500);
    },
    mission: function () { this.lazyRun('mission', ['js/apps/lite4/mission.js'], () => window.MissionControl && MissionControl.toggle()); },

    _defaultTargets: function () {
        const R = (id, icon, label, accepts, run) => this.registerTarget({ id, icon, label, accepts, run });
        R('copy', '📋', () => tl('l.airdrop.copy'), ['text', 'url', 'file'], async p => { await navigator.clipboard.writeText(p.text || p.url || ''); LiteUI.notify('📋', tl('l.lite4_core.copied'), '📋', true); });
        R('download', '💾', () => tl('l.berkeoyun.download'), ['text', 'file', 'image'], p => {
            if (p.kind === 'image' && p.data) { const a = document.createElement('a'); a.href = p.data; a.download = p.name || 'image.png'; a.click(); }
            else Lite4._download(p.name || 'paylasim.txt', p.text || '');
        });
        R('berkeai', '🧠', () => tl('l.lite4_core.ask_berkeai'), ['text', 'file'], p => LiteUI.askAI(tl('l.lite4_core.summarize_explain_this') + String(p.text || '').slice(0, 12000)));
        R('airdrop', '📡', () => 'AirDrop', ['text', 'file', 'image'], () => { if (typeof AirDrop !== 'undefined') AirDrop.open(); });
        R('room', '🤝', () => tl('l.lite4_core.collab_room'), ['text', 'file'], p => { Lite4._pendingRoomText = p.text || ''; if (typeof openApp === 'function') openApp('collab'); });
        R('note', '📝', () => tl('l.lite4_core.new_note'), ['text', 'url'], p => {
            try { const name = 'Paylasilan-' + Date.now().toString(36) + '.txt'; VirtualFS.createFile(name, p.text || p.url || ''); LiteUI.notify('📝', name, '📝', true); } catch (e) { throw e; }
        });
        R('system', '📱', () => tl('l.lite4_core.system_share'), ['text', 'url'], async p => { if (navigator.share) await navigator.share({ text: p.text, url: p.url }); else throw new Error('Web Share yok'); });
    },

    _defaultServices: function () {
        const S = this.services;
        S.registerBuiltin({ id: 'sys.timeline', name: tl('l.lite4_core.timeline_recorder'), icon: '🕒', desc: tl('l.lite4_core.logs_app_file_events_locally'), start: () => Lite4.timeline.setEnabled(true), stop: () => Lite4.timeline.setEnabled(false) });
        let wi = null;
        S.registerBuiltin({ id: 'sys.breaks', name: tl('l.lite4_core.break_reminder_20_20_20'), icon: '👀', desc: tl('l.lite4_core.every_20_min_reminds_you_to_look_awa'),
            start: () => { wi = setInterval(() => LiteUI.notify('👀', tl('l.lite4_core.look_20_feet_away_for_20_seconds'), '👀'), 20 * 60 * 1000); },
            stop: () => { clearInterval(wi); wi = null; } });
        let wt = null;
        S.registerBuiltin({ id: 'sys.autosave', name: tl('l.lite4_core.session_auto_snapshot'), icon: '💾', desc: tl('l.lite4_core.every_5_min_snapshots_your_window_la'),
            start: () => { wt = setInterval(() => { try { const c = Workspaces.captureWorkspace(); if (c) Lite4.set('layout_snap', { t: Date.now(), c }); } catch (e) {} }, 5 * 60 * 1000); },
            stop: () => { clearInterval(wt); wt = null; } });
    }
};
window.Lite4 = Lite4;
window.MusicBridge = {
    amp: function () { return (window.Webamp && Webamp.audio) ? Webamp : null; },
    ampPlaying: function () { const w = this.amp(); return !!(w && w.audio.src && !w.audio.paused); },
    musicPlaying: function () { return typeof MusicState !== 'undefined' && !!MusicState.audioEl && !MusicState.audioEl.paused; },
    last: null,
    nowPlaying: function () {
        const w = this.amp(); if (!w) return null;
        const playing = this.ampPlaying();
        if (!playing && !(this.last === 'amp' && !this.musicPlaying())) return null;
        const t = w.list[w.idx];
        return t ? { title: w._title(t), sub: 'BerkeAmp', playing: playing } : null;
    },
    delegate: function (what) {
        const w = this.amp(); if (!w) return false;
        const musicEmpty = typeof MusicState === 'undefined' || !MusicState.playlist.length;
        if (!(this.ampPlaying() || (w.list.length && !this.musicPlaying() && (musicEmpty || this.last === 'amp')))) return false;
        if (what === 'toggle') w.act(w.audio.src ? 'pause' : 'play');
        else if (what === 'next') w.next();
        else if (what === 'prev') w.prev();
        else return false;
        setTimeout(() => { try { musicSyncWidget(); } catch (e) {} }, 60);
        return true;
    },
    note: function (msg, icon) { try { LiteUI.notify('🎧', msg, icon || '🎧', true); } catch (e) {} },
    _ensureAmp: async function () {
        if (this.amp()) return true;
        openApp('webamp');
        for (let i = 0; i < 40 && !this.amp(); i++) await new Promise(r => setTimeout(r, 200));
        return !!this.amp();
    },
    toAmp: async function (playNow) {
        if (typeof MusicState === 'undefined' || !MusicState.playlist.length) { this.note(tl('l.lite4_core.the_music_playlist_is_empty'), '⚠️'); return; }
        if (!(await this._ensureAmp())) return;
        const w = this.amp(), key = t => (t.dirPath || []).concat(t.name).join('/');
        const have = new Set(w.list.map(t => t.vfs).filter(Boolean)), first = w.list.length;
        let n = 0;
        MusicState.playlist.forEach(t => {
            if (typeof t.content !== 'string' || t.content.indexOf('data:') !== 0 || have.has(key(t))) return;
            w.list.push({ name: t.name, url: t.content, dur: null, vfs: key(t) }); n++;
        });
        w._renderList(); w._scanDurations(first);
        if (playNow) {
            const cur = MusicState.playlist[MusicState.index];
            let i = cur ? w.list.findIndex(x => x.vfs === key(cur)) : -1;
            if (i < 0) i = Math.min(first, w.list.length - 1);
            try { if (MusicState.audioEl) MusicState.audioEl.pause(); } catch (e) {}
            MusicState.playing = false;
            if (i >= 0) w.play(i);
        }
        this.note(n + ' ' + tl('l.lite4_core.tracks_sent_to_berkeamp'));
        Lite4.count('music_bridge');
    },
    toMusic: async function () {
        const w = this.amp();
        if (!w || !w.list.length) { this.note(tl('l.lite4_core.the_berkeamp_list_is_empty'), '⚠️'); return; }
        if (typeof musicAddTrack !== 'function') return;
        let n = 0, skipped = 0;
        for (const t of w.list.slice()) {
            try {
                if (t.vfs && String(t.url).indexOf('data:') === 0) {
                    const dirPath = t.vfs.split('/').slice(0, -1);
                    if (!MusicState.playlist.some(x => x.name === t.name && JSON.stringify(x.dirPath) === JSON.stringify(dirPath))) { musicAddTrack(t.name, dirPath, t.url, false); n++; }
                    continue;
                }
                const blob = await (await fetch(t.url)).blob();
                if (blob.size > 40 * 1024 * 1024) { skipped++; continue; }
                let data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
                if (data.indexOf('data:audio/') !== 0) data = 'data:audio/mpeg;base64,' + data.split(',')[1];
                const dir = VirtualFS.getCurrentDir(), nm = (dir && typeof archiveUniqueName === 'function') ? archiveUniqueName(dir, t.name) : t.name;
                if (VirtualFS.createFile(nm, data)) { musicAddTrack(nm, VirtualFS.currentPath.slice(), data, false); n++; }
            } catch (e) { skipped++; }
        }
        this.note(n + ' ' + tl('l.lite4_core.tracks_sent_to_berke_music') + (skipped ? ' (' + skipped + ' ' + tl('l.berkestudio.skipped') + ')' : '.'));
        Lite4.count('music_bridge');
    }
};
MusicBridge.watch = function (el, kind) {
    if (!el || el._l4w) return; el._l4w = true;
    const sync = () => setTimeout(() => { try { musicSyncWidget(); } catch (e) {} }, 60);
    el.addEventListener('play', () => {
        try {
            const B = MusicBridge, w = B.amp();
            B.last = kind;
            if (kind === 'music' && w && B.ampPlaying()) w.audio.pause();
            else if (kind === 'amp' && typeof MusicState !== 'undefined' && MusicState.audioEl && !MusicState.audioEl.paused) { MusicState.audioEl.pause(); MusicState.playing = false; try { renderMusic(); } catch (e) {} }
        } catch (e) {}
        sync();
    });
    el.addEventListener('pause', sync); el.addEventListener('ended', sync);
};


(function () {
    const A = (id, icon, key, file, cat) => Lite4.defineApp({ id, icon, name: tl(key), category: cat || 'Araç', scripts: ['js/apps/lite4/' + file + '.js'] });
    A('appgen', '🪄', 'l.lite4_core.ai_app_builder', 'appgen', 'Verimlilik');
    A('timeline', '🕒', 'l.lite4_core.timeline', 'timeline', 'Verimlilik');
    A('rooms', '🚪', 'l.lite4_core.focus_rooms', 'rooms', 'Verimlilik');
    A('quests', '🏅', 'l.lite4_core.quests_rewards', 'quests', 'Oyun');
    Lite4.defineApp({ id: 'collab', icon: '🤝', name: tl('l.collab.collab_room_p2p'), category: 'İnternet', scripts: ['js/apps/lite4/collab-folder.js', 'js/apps/lite4/collab.js'] });
    A('pyenv', '🐍', 'l.lite4_core.python_lab', 'pyenv', 'Araç');
    A('services', '🧩', 'l.lite4_core.service_manager', 'services', 'Sistem');
    A('handoff', '📲', 'l.lite4_core.handoff_cross_device', 'handoff', 'Sistem');
    A('smartfolders', '🗂️', 'l.lite4_core.smart_folders', 'smartfolders', 'Araç');
    A('access', '♿', 'l.lite4_core.accessibility_center', 'access', 'Sistem');
    A('updates', '⬆️', 'l.lite4_core.update_center', 'updates', 'Sistem');
})();

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => Lite4.init(), 0));
else Lite4.init();
