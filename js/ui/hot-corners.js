
const HotCorners = {
    KEY: 'berkeos_hot_corners',
    EDGE: 3,
    LEAVE: 60,
    cfg: { enabled: false, delay: 400, corners: { tl: 'taskview', tr: 'notifications', bl: 'none', br: 'desktop' } },
    _loaded: false,
    _cur: null, _timer: null, _armed: true, _glow: null,

    ACTIONS: [
        ['none',          () => tl('l.hot_corners.none')],
        ['taskview',      () => tl('l.hot_corners.task_view')],
        ['desktop',       () => tl('l.hot_corners.show_desktop')],
        ['start',         () => tl('l.hot_corners.start_menu')],
        ['notifications', () => tl('l.hot_corners.notification_center')],
        ['quick',         () => tl('l.hot_corners.quick_actions')],
        ['search',        () => tl('l.hot_corners.search_command_palette')],
        ['widgets',       () => tl('l.hot_corners.widget_board')],
        ['lock',          () => tl('l.hot_corners.lock_screen')],
        ['screensaver',   () => tl('l.hot_corners.screen_saver')]
    ],
    CORNERS: [
        ['tl', () => tl('l.hot_corners.top_left')],
        ['tr', () => tl('l.hot_corners.top_right')],
        ['bl', () => tl('l.hot_corners.bottom_left')],
        ['br', () => tl('l.hot_corners.bottom_right')]
    ],

    _load: function () {
        if (this._loaded) return;
        this._loaded = true;
        const d = LiteStore.get(this.KEY, null);
        if (!d || typeof d !== 'object') return;
        const valid = new Set(this.ACTIONS.map(a => a[0]));
        this.cfg.enabled = !!d.enabled;
        const dl = Number(d.delay);
        if (isFinite(dl)) this.cfg.delay = Math.max(150, Math.min(1500, Math.round(dl)));
        ['tl', 'tr', 'bl', 'br'].forEach(c => {
            const a = d.corners && d.corners[c];
            if (valid.has(a)) this.cfg.corners[c] = a;
        });
    },
    _save: function () { LiteStore.set(this.KEY, this.cfg); },

    set: function (patch) {
        this._load();
        if ('enabled' in patch) this.cfg.enabled = !!patch.enabled;
        if ('delay' in patch) this.cfg.delay = Math.max(150, Math.min(1500, Math.round(Number(patch.delay) || 400)));
        if (patch.corner && patch.action && this.ACTIONS.some(a => a[0] === patch.action)) this.cfg.corners[patch.corner] = patch.action;
        this._save();
        this._cancel();
    },

    _which: function (x, y) {
        const e = this.EDGE, W = window.innerWidth, H = window.innerHeight;
        const left = x <= e, right = x >= W - 1 - e, top = y <= e, bottom = y >= H - 1 - e;
        if (top && left) return 'tl';
        if (top && right) return 'tr';
        if (bottom && left) return 'bl';
        if (bottom && right) return 'br';
        return null;
    },
    _desktopActive: function () {
        const d = document.getElementById('desktop');
        return !!(d && d.classList.contains('active')) && !document.getElementById('lock-screen-overlay');
    },
    _onMove: function (ev) {
        this._load();
        if (!this.cfg.enabled) return;
        const c = this._which(ev.clientX, ev.clientY);
        if (!c) {
            this._cancel();
            if (!this._armed && this._lastCorner) {
                const p = this._lastCornerPt, dist = Math.hypot(ev.clientX - p.x, ev.clientY - p.y);
                if (dist >= this.LEAVE) this._armed = true;
            }
            return;
        }
        if (this.cfg.corners[c] === 'none') { this._cancel(); return; }
        if (ev.buttons) { this._cancel(); return; }
        if (!this._desktopActive()) { this._cancel(); return; }
        if (!this._armed) return;
        if (this._cur === c) return;
        this._cancel();
        this._cur = c;
        this._showGlow(c);
        this._timer = setTimeout(() => {
            this._timer = null;
            this._hideGlow();
            const cur = this._cur;
            this._cur = null;
            if (!cur || !this.cfg.enabled || !this._desktopActive()) return;
            this._armed = false;
            this._lastCorner = cur;
            this._lastCornerPt = { x: ev.clientX, y: ev.clientY };
            this.run(this.cfg.corners[cur]);
        }, this.cfg.delay);
    },
    _cancel: function () {
        clearTimeout(this._timer); this._timer = null; this._cur = null; this._hideGlow();
    },

    _showGlow: function (c) {
        if (!this._glow) {
            const g = document.createElement('div');
            g.id = 'hot-corner-glow';
            document.body.appendChild(g);
            this._glow = g;
        }
        const g = this._glow;
        g.className = 'hc-' + c;
        g.style.transitionDuration = this.cfg.delay + 'ms';
        void g.offsetWidth;
        g.classList.add('on');
    },
    _hideGlow: function () {
        if (this._glow) { this._glow.classList.remove('on'); this._glow.style.transitionDuration = '0ms'; }
    },

    run: function (action) {
        try {
            switch (action) {
                case 'taskview': if (typeof toggleTaskView === 'function') toggleTaskView(); break;
                case 'desktop': if (typeof showDesktop === 'function') showDesktop(); break;
                case 'start': if (typeof toggleStartMenu === 'function') toggleStartMenu(); break;
                case 'notifications': if (typeof showNotificationPanel === 'function') showNotificationPanel(); break;
                case 'quick': if (typeof QuickActions !== 'undefined') QuickActions.toggle(); break;
                case 'search': if (typeof CommandPalette !== 'undefined') CommandPalette.toggle(); break;
                case 'widgets': if (typeof WidgetBoard !== 'undefined') WidgetBoard.toggle(); break;
                case 'lock': if (typeof lockScreen === 'function') lockScreen(); break;
                case 'screensaver': if (typeof ScreenSaver !== 'undefined') ScreenSaver.show(); break;
            }
        } catch (e) { console.error('HotCorners eylem hatası:', action, e); }
    },

    openSettings: function () {
        this._load();
        if (document.getElementById('hc-settings')) return;
        const esc = LiteUI.esc;
        const ov = document.createElement('div');
        ov.id = 'hc-settings';
        ov.className = 'lite-modal-ov';
        const sel = (c) => `<select data-corner="${c}" style="flex:1;padding:6px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:7px;color:#fff;font-size:12.5px;">${this.ACTIONS.map(a => `<option value="${a[0]}" ${this.cfg.corners[c] === a[0] ? 'selected' : ''} style="color:#000">${esc(a[1]())}</option>`).join('')}</select>`;
        ov.innerHTML = `
            <div class="lite-modal" role="dialog" aria-modal="true" style="min-width:min(380px,92vw);">
                <div class="lite-modal-title">📐 ${tl('l.hot_corners.hot_corners')}</div>
                <label style="display:flex;align-items:center;gap:8px;margin:6px 0 12px;font-size:13px;cursor:pointer;">
                    <input type="checkbox" id="hc-enabled" ${this.cfg.enabled ? 'checked' : ''}> ${tl('l.hot_corners.enable_hot_corners')}
                </label>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${this.CORNERS.map(([c, n]) => `<div style="display:flex;align-items:center;gap:10px;font-size:12.5px;"><span style="width:78px;color:#aaa;">${esc(n())}</span>${sel(c)}</div>`).join('')}
                </div>
                <label style="display:flex;align-items:center;gap:10px;margin-top:14px;font-size:12.5px;color:#bbb;">
                    ${tl('l.hot_corners.dwell_time')}
                    <input type="range" id="hc-delay" min="150" max="1500" step="50" value="${this.cfg.delay}" style="flex:1;">
                    <b id="hc-delay-v" style="width:52px;text-align:right;">${this.cfg.delay} ms</b>
                </label>
                <div style="font-size:11px;color:#888;margin-top:10px;line-height:1.4;">${tl('l.hot_corners.move_the_pointer_into_a_screen_corne')}</div>
                <div class="lite-modal-btns"><button class="lite-btn primary" data-r="ok">${tl('l.hot_corners.close')}</button></div>
            </div>`;
        document.body.appendChild(ov);
        const close = () => ov.remove();
        ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-r]')) close(); });
        ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
        ov.querySelector('#hc-enabled').onchange = (e) => this.set({ enabled: e.target.checked });
        ov.querySelectorAll('select[data-corner]').forEach(s => { s.onchange = () => this.set({ corner: s.dataset.corner, action: s.value }); });
        const dl = ov.querySelector('#hc-delay'), dv = ov.querySelector('#hc-delay-v');
        dl.oninput = () => { dv.textContent = dl.value + ' ms'; };
        dl.onchange = () => this.set({ delay: dl.value });
        ov.querySelector('[data-r="ok"]').focus();
    },

    init: function () {
        if (this._inited) return;
        this._inited = true;
        this._load();
        document.addEventListener('mousemove', (e) => this._onMove(e), { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this._cancel());
        window.addEventListener('blur', () => this._cancel());
    }
};
window.HotCorners = HotCorners;

document.addEventListener('DOMContentLoaded', () => HotCorners.init());
