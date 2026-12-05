
const Personalization = {
    KEY_AUTO: 'berkeos_autotheme',
    KEY_CURSOR: 'berkeos_cursor_pack',
    KEY_CLICK: 'berkeos_click_pack',
    KEY_CLICK_VOL: 'berkeos_click_volume',
    PACK_FORMAT: 'berkeos-themepack',
    PACK_PREFIX: 'BOS1:',
    PACK_KEY_RE: /^berkeos_(theme|theme_custom|icon_size|window_theme|(taskbar|selbox|musicwidget|clockwidget|weatherwidget|startmenu)_[a-z0-9_]+)$/,

    SLOTS: ['morning', 'day', 'evening', 'night'],
    DEFAULT_AUTO: { enabled: false, map: { morning: 'BerkeAero', day: 'BerkeLight', evening: 'BerkeSunset', night: 'BerkeMidnight' } },
    _lastSlot: null,
    _timer: null,

    _get: function (k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
    _set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {  } },

    slotOf: function (date) {
        const h = (date || new Date()).getHours();
        if (h >= 6 && h < 12) return 'morning';
        if (h >= 12 && h < 18) return 'day';
        if (h >= 18 && h < 23) return 'evening';
        return 'night';
    },

    getAuto: function () {
        let cfg = null;
        try { cfg = JSON.parse(this._get(this.KEY_AUTO, 'null')); } catch (e) { cfg = null; }
        const d = this.DEFAULT_AUTO;
        const out = { enabled: !!(cfg && cfg.enabled), map: Object.assign({}, d.map, (cfg && cfg.map) || {}) };
        return out;
    },

    setAuto: function (cfg) {
        this._set(this.KEY_AUTO, JSON.stringify(cfg));
        this._lastSlot = null;
        this.tick();
    },

    tick: function () {
        const cfg = this.getAuto();
        if (!cfg.enabled) { this._lastSlot = null; return; }
        const slot = this.slotOf();
        if (slot === this._lastSlot) return;
        this._lastSlot = slot;
        const name = cfg.map[slot];
        try {
            if (typeof Themes !== 'undefined' && Themes[name] && typeof applyTheme === 'function') applyTheme(name);
        } catch (e) {  }
    },

    buildPack: function (name) {
        const keys = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (this.PACK_KEY_RE.test(k)) keys[k] = String(localStorage.getItem(k));
            }
        } catch (e) {  }
        return {
            format: this.PACK_FORMAT, v: 1,
            name: String(name || 'Tema Paketim').slice(0, 40),
            created: new Date().toISOString(),
            keys: keys,
            extras: {
                cursor: this._get(this.KEY_CURSOR, 'default'),
                click: this._get(this.KEY_CLICK, 'off'),
                auto: this.getAuto()
            }
        };
    },

    parsePack: function (text) {
        let s = String(text || '').trim();
        if (s.indexOf(this.PACK_PREFIX) === 0) {
            try { s = decodeURIComponent(escape(atob(s.slice(this.PACK_PREFIX.length)))); }
            catch (e) { throw new Error('bad-code'); }
        }
        let p;
        try { p = JSON.parse(s); } catch (e) { throw new Error('bad-json'); }
        if (!p || p.format !== this.PACK_FORMAT || typeof p.keys !== 'object' || !p.keys) throw new Error('bad-format');
        const keys = {};
        Object.keys(p.keys).forEach(k => {
            const v = p.keys[k];
            if (this.PACK_KEY_RE.test(k) && typeof v === 'string' && v.length <= 4000) keys[k] = v;
        });
        if (keys.berkeos_theme && !(typeof Themes !== 'undefined' && Themes[keys.berkeos_theme])) delete keys.berkeos_theme;
        const ex = p.extras || {};
        return {
            name: String(p.name || 'Tema Paketi').slice(0, 40),
            keys: keys,
            cursor: this.CURSORS[ex.cursor] ? ex.cursor : null,
            click: this.CLICKS[ex.click] ? ex.click : null,
            auto: ex.auto && ex.auto.map ? { enabled: !!ex.auto.enabled, map: ex.auto.map } : null
        };
    },

    toCode: function (pack) {
        return this.PACK_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(pack))));
    },

    applyPack: function (parsed) {
        Object.keys(parsed.keys).forEach(k => this._set(k, parsed.keys[k]));
        if (parsed.cursor) this._set(this.KEY_CURSOR, parsed.cursor);
        if (parsed.click) this._set(this.KEY_CLICK, parsed.click);
        if (parsed.auto) {
            const map = {};
            this.SLOTS.forEach(sl => {
                const n = parsed.auto.map[sl];
                map[sl] = (typeof Themes !== 'undefined' && Themes[n]) ? n : this.DEFAULT_AUTO.map[sl];
            });
            this._set(this.KEY_AUTO, JSON.stringify({ enabled: parsed.auto.enabled, map: map }));
        }
        setTimeout(() => location.reload(), 400);
    },

    CURSORS: {
        'default': { label: 'Varsayılan', fill: null },
        'neon': { label: 'Neon', fill: '#00D4FF', stroke: '#003344' },
        'pink': { label: 'Pembe', fill: '#FF6FAE', stroke: '#4A0F2A' },
        'lime': { label: 'Limon', fill: '#9BE564', stroke: '#1B3B0A' },
        'dark': { label: 'Koyu', fill: '#111111', stroke: '#FFFFFF' },
        'light': { label: 'Açık', fill: '#FFFFFF', stroke: '#000000' }
    },

    _cursorCss: function (id) {
        const c = this.CURSORS[id];
        if (!c || !c.fill) return '';
        const arrow = '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="M3 2 L3 20 L8 15.5 L11.5 23 L14.5 21.7 L11.2 14.3 L18 14 Z" fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="1.6" stroke-linejoin="round"/></svg>';
        const hand = '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="8" fill="' + c.fill + '" fill-opacity="0.85" stroke="' + c.stroke + '" stroke-width="2"/><circle cx="13" cy="13" r="2.2" fill="' + c.stroke + '"/></svg>';
        const url = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
        return 'html, body, #desktop, .window, .window-body { cursor: ' + url(arrow) + ' 3 2, default; }\n' +
            'a, button, [role="button"], [onclick], select, summary, input[type="range"], input[type="checkbox"], input[type="color"], .taskbar-item, .desktop-icon, .window-controls * { cursor: ' + url(hand) + ' 13 13, pointer; }';
    },

    applyCursor: function (id) {
        if (!this.CURSORS[id]) id = 'default';
        this._set(this.KEY_CURSOR, id);
        let st = document.getElementById('bos-cursor-style');
        const css = this._cursorCss(id);
        if (!css) { if (st) st.remove(); return; }
        if (!st) { st = document.createElement('style'); st.id = 'bos-cursor-style'; document.head.appendChild(st); }
        st.textContent = css;
    },

    CLICKS: {
        'off': { label: 'Kapalı' },
        'soft': { label: 'Yumuşak', play: function (ctx, out, t) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.06);
            g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
            o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.08);
        } },
        'mech': { label: 'Mekanik', play: function (ctx, out, t) {
            const len = Math.floor(ctx.sampleRate * 0.03), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
            const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = 0.9;
            s.connect(f); f.connect(g); g.connect(out); s.start(t);
        } },
        'bubble': { label: 'Baloncuk', play: function (ctx, out, t) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.09);
            g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
            o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.11);
        } },
        'retro': { label: 'Retro 8-bit', play: function (ctx, out, t) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'square'; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + 0.035);
            g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.09);
        } }
    },
    _ctx: null,
    _lastClick: 0,

    getClickVolume: function () {
        const v = parseFloat(this._get(this.KEY_CLICK_VOL, '0.5'));
        return isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5;
    },

    playClick: function (id) {
        const pack = this.CLICKS[id || this._get(this.KEY_CLICK, 'off')];
        if (!pack || !pack.play) return;
        try {
            if (!this._ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this._ctx = new AC(); }
            const ctx = this._ctx;
            if (ctx.state === 'suspended') ctx.resume();
            const master = ctx.createGain();
            master.gain.value = this.getClickVolume();
            master.connect(ctx.destination);
            pack.play(ctx, master, ctx.currentTime);
        } catch (e) {  }
    },

    setClick: function (id) {
        if (!this.CLICKS[id]) id = 'off';
        this._set(this.KEY_CLICK, id);
        this.playClick(id);
    },

    init: function () {
        this.applyCursor(this._get(this.KEY_CURSOR, 'default'));
        document.addEventListener('pointerdown', () => {
            const now = Date.now();
            if (now - this._lastClick < 40) return;
            this._lastClick = now;
            if (this._get(this.KEY_CLICK, 'off') !== 'off') this.playClick();
        }, true);
        setTimeout(() => this.tick(), 2500);
        this._timer = setInterval(() => this.tick(), 60000);
    }
};

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Personalization.init());
    else Personalization.init();
}
if (typeof module !== 'undefined' && module.exports) module.exports = Personalization;
