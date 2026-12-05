
const LiveActivity = {
    KEY: 'berkeos_live_activities',
    cfg: { enabled: true, music: true },
    items: new Map(),
    root: null, pill: null, list: null, menu: null,
    expanded: false,
    _timer: null, _focusTotal: 0, _rows: new Map(), _primId: null, _inited: false,

    _load: function () {
        try {
            const raw = (typeof LiteStore !== 'undefined') ? LiteStore.get(this.KEY, null) : null;
            if (raw && typeof raw === 'object') {
                if (typeof raw.enabled === 'boolean') this.cfg.enabled = raw.enabled;
                if (typeof raw.music === 'boolean') this.cfg.music = raw.music;
            }
        } catch (e) {  }
    },
    _save: function () {
        try { if (typeof LiteStore !== 'undefined') LiteStore.set(this.KEY, this.cfg); } catch (e) {  }
    },
    _t: function (k, v) { return (typeof tl === 'function') ? tl('l.live_activity.' + k, v) : k; },
    setEnabled: function (on) {
        this.cfg.enabled = !!on; this._save();
        if (!on) { this.expanded = false; this._hideMenu(); }
        this._poll(); this._render();
        try { if (typeof LiteUI !== 'undefined') LiteUI.notify('🏝️', this._t(on ? 'on_msg' : 'off_msg'), '🏝️', false); } catch (e) {  }
    },
    toggle: function () { this.setEnabled(!this.cfg.enabled); },

    start: function (id, o) {
        o = o || {};
        const it = this.items.get(id) || { id, t0: Date.now() };
        Object.assign(it, { icon: '•', title: '', sub: '', progress: null, prio: 50, pulse: false, onClick: null, action: null }, o);
        this.items.set(id, it); this._render(); return it;
    },
    update: function (id, patch) {
        const it = this.items.get(id); if (!it) return null;
        Object.assign(it, patch || {}); this._render(); return it;
    },
    end: function (id) { if (this.items.delete(id)) this._render(); },

    _fmt: function (sec) {
        sec = Math.max(0, Math.round(sec));
        const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
        const p = n => String(n).padStart(2, '0');
        return h ? h + ':' + p(m) + ':' + p(s) : p(m) + ':' + p(s);
    },
    _put: function (seen, id, o) {
        seen.add(id);
        const it = this.items.get(id);
        if (it && it.auto) Object.assign(it, o);
        else { this.items.set(id, Object.assign({ id, t0: Date.now(), auto: true, icon: '•', title: '', sub: '', progress: null, prio: 50, pulse: false, onClick: null, action: null }, o)); }
    },
    _sources: function (seen) {
        const T = k => this._t(k);
        try {
            if (typeof FocusMode !== 'undefined') {
                const r = FocusMode.remainingMs();
                if (r != null) {
                    this._focusTotal = Math.max(this._focusTotal, r);
                    this._put(seen, 'src-focus', { icon: '🎯', title: T('focus'), sub: this._fmt(r / 1000), progress: 1 - r / this._focusTotal, prio: 60,
                        onClick: () => { try { openApp('clock'); } catch (e) {  } },
                        action: { label: T('end'), fn: () => { try { FocusMode.stop(); } catch (e) {  } } } });
                } else this._focusTotal = 0;
            }
        } catch (e) {  }
        try {
            if (typeof ClockApp !== 'undefined' && ClockApp.timerRunning && ClockApp.timerRemainingSec > 0) {
                const tot = ClockApp.timerTotalSec || ClockApp.timerRemainingSec;
                this._put(seen, 'src-timer', { icon: '⏳', title: T('timer'), sub: this._fmt(ClockApp.timerRemainingSec), progress: 1 - ClockApp.timerRemainingSec / tot, prio: 70,
                    onClick: () => { try { openApp('clock'); } catch (e) {  } } });
            }
        } catch (e) {  }
        try {
            if (typeof ScreenRecorderApp !== 'undefined' && ScreenRecorderApp.recording) {
                const el = (Date.now() - (ScreenRecorderApp.recordStartTs || Date.now())) / 1000;
                this._put(seen, 'src-rec', { icon: '●', pulse: true, tint: '#ff4d4f', title: T('recording'), sub: this._fmt(el), progress: null, prio: 90,
                    onClick: () => { try { openApp('screenrecorder'); } catch (e) {  } },
                    action: (typeof screenRecStop === 'function') ? { label: T('stop'), fn: () => { try { screenRecStop(); } catch (e) {  } } } : null });
            }
        } catch (e) {  }
        try {
            if (window.AirDrop && AirDrop.transfers) {
                Object.values(AirDrop.transfers).forEach(tr => {
                    if (!tr || (tr.status !== 'sending' && tr.status !== 'receiving')) return;
                    const done = tr.dir === 'out' ? (tr.sent || 0) : (tr.received || 0);
                    const p = tr.total ? Math.min(1, done / tr.total) : 0;
                    this._put(seen, 'src-tx-' + tr.tid, { icon: tr.dir === 'out' ? '📤' : '📥', title: T(tr.dir === 'out' ? 'sending' : 'receiving'),
                        sub: Math.round(p * 100) + '% · ' + String(tr.name || '').slice(0, 28), progress: p, prio: 80,
                        onClick: () => { try { openApp('airdrop'); } catch (e) {  } } });
                });
            }
        } catch (e) {  }
        try {
            if (this.cfg.music) {
                let title = '', sub = '', app = 'music', on = false;
                const amp = window.MusicBridge && MusicBridge.nowPlaying();
                if (amp && amp.playing) { on = true; title = amp.title; sub = amp.sub; app = 'webamp'; }
                else if (typeof MusicState !== 'undefined' && MusicState.audioEl && !MusicState.audioEl.paused) {
                    const tr = MusicState.playlist[MusicState.index];
                    on = true; title = (tr && tr.name) ? String(tr.name).replace(/\.[a-z0-9]{2,5}$/i, '') : T('music'); sub = T('music');
                }
                if (on) this._put(seen, 'src-music', { icon: '🎵', pulse: true, title: String(title).slice(0, 40), sub, progress: null, prio: 10,
                    onClick: () => { try { openApp(app); } catch (e) {  } } });
            }
        } catch (e) {  }
    },
    _poll: function () {
        if (!this.cfg.enabled) { if (this.items.size) { this.items.clear(); } return; }
        const seen = new Set();
        this._sources(seen);
        this.items.forEach((it, id) => { if (it.auto && !seen.has(id)) this.items.delete(id); });
        this._render();
    },

    _css: function () {
        if (document.getElementById('la-style')) return;
        const st = document.createElement('style'); st.id = 'la-style';
        st.textContent = `
#live-activity{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99990;display:flex;flex-direction:column;align-items:center;pointer-events:none;font-family:inherit;opacity:0;transition:opacity .25s ease}
#live-activity.on{opacity:1}
#live-activity .la-pill,#live-activity .la-list{pointer-events:auto;color:#fff;background:rgba(14,16,24,.8);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.13);box-shadow:0 8px 28px rgba(0,0,0,.38)}
#live-activity .la-pill{position:relative;display:flex;align-items:center;gap:8px;min-width:150px;max-width:min(360px,92vw);padding:6px 14px 8px 10px;border-radius:999px;cursor:pointer;overflow:hidden;transform-origin:top center;animation:la-pop .32s cubic-bezier(.2,1.3,.4,1);transition:transform .15s ease}
#live-activity .la-pill:hover{transform:scale(1.04)}
#live-activity .la-ic{flex:none;width:22px;height:22px;display:grid;place-items:center;font-size:15px;line-height:1}
#live-activity .la-ic.pulse{animation:la-pulse 1.1s ease-in-out infinite}
#live-activity .la-tx{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
#live-activity .la-tt{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#live-activity .la-sb{font-size:11px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
#live-activity .la-n{flex:none;font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:rgba(255,255,255,.18)}
#live-activity .la-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.1)}
#live-activity .la-bar>i{display:block;height:100%;width:0;background:var(--la-c,#3be7ff);transition:width .5s linear}
#live-activity .la-list{margin-top:8px;width:min(340px,92vw);border-radius:22px;padding:6px;display:none;flex-direction:column;gap:2px;animation:la-pop .25s ease}
#live-activity.open .la-list{display:flex}
#live-activity .la-row{position:relative;display:flex;align-items:center;gap:10px;padding:8px 10px 10px;border-radius:16px;cursor:pointer;overflow:hidden}
#live-activity .la-row:hover{background:rgba(255,255,255,.08)}
#live-activity .la-act{flex:none;font-size:11px;font-weight:600;color:#fff;background:rgba(255,255,255,.16);border:0;border-radius:999px;padding:4px 10px;cursor:pointer}
#live-activity .la-act:hover{background:rgba(255,255,255,.28)}
#live-activity .la-menu{position:absolute;top:100%;margin-top:6px;pointer-events:auto;min-width:190px;padding:5px;border-radius:14px;background:rgba(14,16,24,.94);border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 28px rgba(0,0,0,.45);display:none;flex-direction:column}
#live-activity .la-menu.show{display:flex}
#live-activity .la-menu button{all:unset;cursor:pointer;color:#fff;font-size:12px;padding:8px 10px;border-radius:9px}
#live-activity .la-menu button:hover{background:rgba(255,255,255,.12)}
@keyframes la-pop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes la-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}
@media (prefers-reduced-motion:reduce){#live-activity *{animation:none!important;transition:none!important}}`;
        document.head.appendChild(st);
    },
    _build: function () {
        if (this.root) return;
        this._css();
        const root = document.createElement('div'); root.id = 'live-activity'; root.setAttribute('role', 'status'); root.setAttribute('aria-live', 'polite');
        const pill = document.createElement('div'); pill.className = 'la-pill'; pill.tabIndex = 0;
        pill.innerHTML = '<span class="la-ic"></span><span class="la-tx"><span class="la-tt"></span><span class="la-sb"></span></span><span class="la-n" hidden></span><span class="la-bar"><i></i></span>';
        const list = document.createElement('div'); list.className = 'la-list';
        const menu = document.createElement('div'); menu.className = 'la-menu';
        root.append(pill, list, menu); document.body.appendChild(root);
        this.root = root; this.pill = pill; this.list = list; this.menu = menu;
        pill.addEventListener('click', () => {
            if (this.items.size > 1) { this.expanded = !this.expanded; this._render(); }
            else { const it = this._primary(); if (it && it.onClick) it.onClick(); }
        });
        pill.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pill.click(); } });
        pill.addEventListener('contextmenu', e => { e.preventDefault(); this._showMenu(); });
        document.addEventListener('click', e => { if (!root.contains(e.target)) { if (this.expanded) { this.expanded = false; this._render(); } this._hideMenu(); } });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (this.expanded) { this.expanded = false; this._render(); } this._hideMenu(); } });
        window.addEventListener('resize', () => this._place());
        document.addEventListener('fullscreenchange', () => this._render());
    },
    _showMenu: function () {
        const m = this.menu; m.textContent = '';
        const mk = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', e => { e.stopPropagation(); this._hideMenu(); fn(); }); m.appendChild(b); };
        mk(this._t(this.cfg.music ? 'hide_music' : 'show_music'), () => { this.cfg.music = !this.cfg.music; this._save(); this._poll(); });
        mk(this._t('off'), () => this.setEnabled(false));
        m.classList.add('show');
    },
    _hideMenu: function () { if (this.menu) this.menu.classList.remove('show'); },
    _primary: function () {
        let best = null;
        this.items.forEach(it => { if (!best || (it.prio || 0) > (best.prio || 0) || ((it.prio || 0) === (best.prio || 0) && it.t0 > best.t0)) best = it; });
        return best;
    },
    _place: function () {
        if (!this.root) return;
        const mb = document.getElementById('berke-menubar');
        let top = 10;
        if (mb && mb.offsetHeight && getComputedStyle(mb).display !== 'none') top = Math.round(mb.getBoundingClientRect().bottom) + 6;
        this.root.style.top = top + 'px';
    },
    _setBar: function (barEl, host, it) {
        const bar = barEl.parentNode; const p = it.progress;
        bar.style.display = (p == null) ? 'none' : '';
        barEl.style.width = (p == null ? 0 : Math.max(0, Math.min(1, p)) * 100) + '%';
        host.style.setProperty('--la-c', it.tint || '#3be7ff');
    },
    _icon: function (el, it) {
        el.textContent = it.icon || '•'; el.classList.toggle('pulse', !!it.pulse);
        el.style.color = it.tint || ''; el.style.fontSize = (it.icon === '●') ? '20px' : '';
    },
    _render: function () {
        if (!this.cfg.enabled || !this.items.size || document.fullscreenElement) {
            if (this.root) { this.root.classList.remove('on', 'open'); this.expanded = false; this._hideMenu(); }
            if (this.root && !this.items.size) this._rows.clear(), this.list.textContent = '';
            return;
        }
        this._build(); this._place();
        const prim = this._primary();
        if (this.items.size <= 1) this.expanded = false;
        this.root.classList.add('on'); this.root.classList.toggle('open', this.expanded);
        const p = this.pill;
        this._icon(p.querySelector('.la-ic'), prim);
        p.querySelector('.la-tt').textContent = prim.title || '';
        p.querySelector('.la-sb').textContent = prim.sub || '';
        const n = p.querySelector('.la-n'); n.hidden = this.items.size < 2; n.textContent = this._t('more', { n: this.items.size - 1 });
        this._setBar(p.querySelector('.la-bar>i'), p, prim);
        this._primId = prim.id;
        if (!this.expanded) return;
        const ids = Array.from(this.items.keys());
        Array.from(this._rows.keys()).forEach(id => { if (!this.items.has(id)) { this._rows.get(id).el.remove(); this._rows.delete(id); } });
        ids.sort((a, b) => (this.items.get(b).prio || 0) - (this.items.get(a).prio || 0));
        ids.forEach(id => {
            const it = this.items.get(id); let r = this._rows.get(id);
            if (!r) {
                const el = document.createElement('div'); el.className = 'la-row';
                el.innerHTML = '<span class="la-ic"></span><span class="la-tx"><span class="la-tt"></span><span class="la-sb"></span></span><button class="la-act" hidden></button><span class="la-bar"><i></i></span>';
                const act = el.querySelector('.la-act');
                el.addEventListener('click', () => { const cur = this.items.get(id); if (cur && cur.onClick) { this.expanded = false; this._render(); cur.onClick(); } });
                act.addEventListener('click', e => { e.stopPropagation(); const cur = this.items.get(id); if (cur && cur.action && cur.action.fn) cur.action.fn(); });
                r = { el, act }; this._rows.set(id, r);
            }
            this._icon(r.el.querySelector('.la-ic'), it);
            r.el.querySelector('.la-tt').textContent = it.title || '';
            r.el.querySelector('.la-sb').textContent = it.sub || '';
            r.act.hidden = !(it.action && it.action.label); r.act.textContent = it.action ? it.action.label : '';
            this._setBar(r.el.querySelector('.la-bar>i'), r.el, it);
            this.list.appendChild(r.el);
        });
    },

    init: function () {
        if (this._inited) return; this._inited = true;
        this._load();
        this._timer = setInterval(() => { try { this._poll(); } catch (e) { console.error('[live-activity]', e); } }, 1000);
        setTimeout(() => this._poll(), 600);
    }
};
window.LiveActivity = LiveActivity;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => LiveActivity.init()); else LiveActivity.init();
