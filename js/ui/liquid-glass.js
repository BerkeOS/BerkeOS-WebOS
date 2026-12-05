const LiquidGlass = {
    KEY: 'berkeos_liquid_glass',
    DEFAULTS: { on: false, refract: 60, blur: 12, clarity: 55, specular: true, aberration: 40 },
    PAD: 48,
    EXPERIMENTAL_REFRACT: true,
    current: null,

    supportsRefraction: function () {
        try {
            const ua = navigator.userAgent || '';
            if (/iPhone|iPad|iPod/.test(ua)) return false;
            if (!/Chrome|Chromium|Edg\//.test(ua)) return false;
            return !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(1px)'));
        } catch (e) { return false; }
    },

    KINDS: {
        win:  { bevel: 34, sel: '.window,#start-menu,#b2-start2,#b2-grid' },
        card: { bevel: 26, sel: '.mw2,.widget-music-card,.widget-weather-card,.widget-clock-block,#context-menu,#explorer-context-menu,.notification,.volume-slider,#dock,#qa-panel,.b2-circle' },
        bar:  { bevel: 16, sel: 'body:not(.taskbar-bar2):not(.taskbar-aurora) #taskbar,.b2-pill,#apple-dock,body.taskbar-bar2 .taskbar-tray,#a3-dock,#a3-island,body.taskbar-aurora .taskbar-tray,#tbctx' }
    },
    _els: null, _n: 0, _ro: null, _mo: null, _raf: 0, _mapCache: {},

    _makeMap: function (w, h, bevelPx, padPx) {
        padPx = padPx || 0;
        const key = w + 'x' + h + 'b' + bevelPx + 'p' + padPx;
        if (this._mapCache[key]) return this._mapCache[key];
        const W = w + 2 * padPx, H = h + 2 * padPx;
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(W, H);
        const f = (d, b) => { const t = Math.min(1, Math.max(0, 1 - d / b)); return t * t; };
        for (let y = 0; y < H; y++) {
            const vy = y - padPx + 0.5;
            for (let x = 0; x < W; x++) {
                const vx = x - padPx + 0.5;
                const dx = f(vx, bevelPx) - f(w - vx, bevelPx);
                const dy = f(vy, bevelPx) - f(h - vy, bevelPx);
                const i = (y * W + x) * 4;
                img.data[i]     = Math.max(0, Math.min(255, 128 + 127 * dx));
                img.data[i + 1] = Math.max(0, Math.min(255, 128 + 127 * dy));
                img.data[i + 2] = 128;
                img.data[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        const url = c.toDataURL('image/png');
        const keys = Object.keys(this._mapCache);
        if (keys.length > 40) delete this._mapCache[keys[0]];
        this._mapCache[key] = url;
        return url;
    },

    _ensureSVG: function () {
        let svg = document.getElementById('lg-defs');
        if (!svg) {
            svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.id = 'lg-defs';
            svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
            svg.setAttribute('aria-hidden', 'true');
            svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
            svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'defs'));
            document.body.appendChild(svg);
        }
        return svg.firstChild;
    },

    _filterHTML: function (id, w, h, href) {
        const ch = (n, m) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="28" xChannelSelector="R" yChannelSelector="G" class="lg-d${n}" result="d${n}"/>` +
            `<feColorMatrix in="d${n}" type="matrix" values="${m}" result="c${n}"/>`;
        return `<filter id="${id}" color-interpolation-filters="sRGB">` +
            `<feImage href="${href}" preserveAspectRatio="none" result="m"/>` +
            ch('r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0') +
            ch('g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0') +
            ch('b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0') +
            `<feBlend in="cr" in2="cg" mode="screen" result="rg"/>` +
            `<feBlend in="rg" in2="cb" mode="screen"/></filter>`;
    },

    _whenReady: function (href, cb) {
        let done = false;
        const go = () => { if (done) return; done = true; requestAnimationFrame(() => requestAnimationFrame(cb)); };
        const im = new Image();
        im.onload = go; im.onerror = go;
        im.src = href;
        if (im.decode) im.decode().then(go, go);
        setTimeout(go, 500);
    },

    nudge: function (el) {
        const els = el ? [el] : Array.from(document.querySelectorAll('.window.active, #taskbar, #apple-dock'));
        els.forEach(e => { try { e.style.willChange = 'transform'; } catch (x) {} });
        requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => { try { e.style.willChange = ''; } catch (x) {} })));
    },

    _kindOf: function (el) {
        for (const k in this.KINDS) if (el.matches(this.KINDS[k].sel)) return k;
        return null;
    },

    _ensureLayers: function (el, rec) {
        if (rec.layer && rec.layer.parentNode === el && rec.rim && rec.rim.parentNode === el) return;
        if (rec.layer) rec.layer.remove();
        if (rec.rim) rec.rim.remove();
        if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; rec.madeRelative = true; }
        const layer = document.createElement('span'); layer.className = 'lg-layer'; layer.setAttribute('aria-hidden', 'true');
        const rim = document.createElement('span'); rim.className = 'lg-rim'; rim.setAttribute('aria-hidden', 'true');
        el.insertBefore(layer, el.firstChild); el.appendChild(rim);
        rec.layer = layer; rec.rim = rim;
    },

    _fit: function (el) {
        const rec = this._els.get(el); if (!rec) return;
        const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
        if (w < 8 || h < 8) return;
        this._ensureLayers(el, rec);
        const kind = this.KINDS[rec.kind], PAD = this.PAD;
        const k = Math.min(1, 192 / Math.max(w, h));
        const mw = Math.max(8, Math.round(w * k)), mh = Math.max(8, Math.round(h * k)), mp = Math.round(PAD * k);
        const bevel = Math.max(3, Math.min(kind.bevel * k, Math.min(mw, mh) / 2));
        const mapKey = mw + 'x' + mh + 'p' + mp + 'b' + Math.round(bevel);
        const defs = this._ensureSVG();
        let f = rec.filter;
        if (!f) {
            const t = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            t.innerHTML = this._filterHTML(rec.id, w, h, this._makeMap(mw, mh, bevel, mp));
            f = rec.filter = t.firstChild; defs.appendChild(f);
            this._applyScale(f);
            rec.ready = false;
            const fid = rec.id, href = t.firstChild.querySelector('feImage').getAttribute('href');
            this._whenReady(href, () => {
                if (rec.filter !== f || rec.id !== fid || !el.isConnected) return;
                rec.ready = true;
                el.style.setProperty('--lg-u', 'url(#' + fid + ')');
            });
        } else if (rec.key !== mapKey) {
            clearTimeout(rec.t);
            rec.t = setTimeout(() => {
                const r2 = this._els && this._els.get(el); if (!r2 || !el.isConnected) return;
                if (r2.filter) r2.filter.remove();
                el.style.removeProperty('--lg-u'); r2.ready = false;
                r2.filter = null; r2.key = null; r2.id = 'lg-f' + (++this._n);
                this._fit(el);
                this.nudge(el);
            }, 120);
            return;
        }
        rec.w = w; rec.h = h; rec.key = mapKey;
        const cs = getComputedStyle(el);
        const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(w, h) / 2);
        el.style.setProperty('--lg-pad', PAD + 'px');
        el.style.setProperty('--lg-r', r + 'px');
        if (rec.ready) el.style.setProperty('--lg-u', 'url(#' + rec.id + ')');
    },

    _applyScale: function (root) {
        const c = this.current || this.DEFAULTS;
        const s = (c.refract / 100) * 46;
        const a = ((c.aberration === undefined ? 40 : c.aberration) / 100) * 0.3;
        const set = (n, k) => (root || document).querySelectorAll('.lg-d' + n).forEach(e => e.setAttribute('scale', (s * k).toFixed(1)));
        set('r', 1 + a); set('g', 1); set('b', 1 - a);
    },

    _rebuild: function () {
        this._tracked.forEach(el => {
            const rec = this._els.get(el); if (!rec) return;
            if (rec.filter) rec.filter.remove();
            el.style.removeProperty('--lg-u'); rec.ready = false;
            rec.filter = null; rec.id = 'lg-f' + (++this._n);
            this._fit(el);
        });
    },

    _release: function (el) {
        const rec = this._els && this._els.get(el); if (!rec) return;
        if (rec.layer) rec.layer.remove();
        if (rec.rim) rec.rim.remove();
        if (rec.filter) rec.filter.remove();
        if (rec.madeRelative) el.style.position = '';
        ['--lg-u', '--lg-pad', '--lg-r'].forEach(v => el.style.removeProperty(v));
        this._els.delete(el); this._ro.unobserve(el);
    },

    _scan: function () {
        this._raf = 0;
        if (!this._els) return;
        this._tracked = this._tracked.filter(el => {
            if (!el.isConnected) return true;
            if (this._kindOf(el)) return true;
            this._release(el);
            return false;
        });
        this._tracked.forEach(el => {
            const rec = this._els.get(el);
            if (rec && rec.layer && el.isConnected && (rec.layer.parentNode !== el || rec.rim.parentNode !== el)) this._fit(el);
        });
        document.querySelectorAll(Object.values(this.KINDS).map(k => k.sel).join(',')).forEach(el => {
            if (this._els.has(el)) return;
            this._els.set(el, { id: 'lg-f' + (++this._n), kind: this._kindOf(el) });
            this._tracked.push(el);
            this._ro.observe(el);
            this._fit(el);
        });
        this._tracked = this._tracked.filter(el => {
            if (el.isConnected) return true;
            const rec = this._els.get(el);
            if (rec && rec.filter) rec.filter.remove();
            this._els.delete(el); this._ro.unobserve(el);
            return false;
        });
    },

    _start: function () {
        if (this._els) return;
        this._els = new WeakMap(); this._tracked = [];
        this._ro = new ResizeObserver(es => es.forEach(e => this._fit(e.target)));
        this._mo = new MutationObserver(() => { if (!this._raf) this._raf = requestAnimationFrame(() => this._scan()); });
        this._mo.observe(document.body, { childList: true, subtree: true });
        this._mb = new MutationObserver(() => { if (!this._raf) this._raf = requestAnimationFrame(() => this._scan()); });
        this._mb.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        this._scan();
    },

    _stop: function () {
        if (!this._els) return;
        this._mo.disconnect(); this._ro.disconnect(); if (this._mb) { this._mb.disconnect(); this._mb = null; }
        this._tracked.forEach(el => {
            const rec = this._els.get(el);
            if (rec) {
                if (rec.layer) rec.layer.remove();
                if (rec.rim) rec.rim.remove();
                if (rec.madeRelative) el.style.position = '';
            }
            ['--lg-u', '--lg-pad', '--lg-r'].forEach(v => el.style.removeProperty(v));
        });
        const d = document.getElementById('lg-defs'); if (d) d.remove();
        this._els = null; this._tracked = [];
    },

    apply: function (cfg) {
        const root = document.documentElement;
        const refract = this.supportsRefraction();
        const wantR = !!cfg.on && this.EXPERIMENTAL_REFRACT && refract && cfg.refract > 0;
        root.classList.toggle('lg-on', !!cfg.on);
        root.classList.toggle('lg-refract', wantR);
        root.classList.toggle('lg-nospec', !cfg.specular);
        this.current = cfg;
        if (wantR) {
            const was = !!this._els;
            this._start();
            if (was) this._rebuild(); else this._applyScale();
        } else { this._stop(); }
        if (cfg.on) {
            root.style.setProperty('--lg-blur', cfg.blur + 'px');
            root.style.setProperty('--lg-fr', ((cfg.aberration === undefined ? 40 : cfg.aberration) / 100).toFixed(2));
            root.style.setProperty('--lg-tint', (0.75 - cfg.clarity * 0.0055).toFixed(3));
        }
    },

    save: function (cfg) { try { localStorage.setItem(this.KEY, JSON.stringify(cfg)); } catch (e) {} },

    update: function (partial) {
        const cfg = { ...this.DEFAULTS, ...(this.current || {}), ...partial };
        this.apply(cfg);
        this.save(cfg);
        return cfg;
    },

    reset: function () {
        this.apply({ ...this.DEFAULTS });
        try { localStorage.removeItem(this.KEY); } catch (e) {}
    },

    init: function () {
        let cfg = { ...this.DEFAULTS };
        try {
            const s = localStorage.getItem(this.KEY);
            if (s) cfg = { ...cfg, ...JSON.parse(s) };
        } catch (e) {}
        this.apply(cfg);
    }
};
window.LiquidGlass = LiquidGlass;
