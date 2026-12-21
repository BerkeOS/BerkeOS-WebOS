const LiquidGlass = {
    KEY: 'berkeos_liquid_glass',
    DEFAULTS: { on: false, refract: 60, blur: 12, clarity: 55, specular: true, aberration: 40 },
    MAX_SCALE: 150,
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
        win:  { sel: '.window,#start-menu,#b2-start2,#b2-grid' },
        card: { sel: '.mw2,.widget-music-card,.widget-weather-card,.widget-clock-block,#context-menu,#explorer-context-menu,.notification,.volume-slider,#dock,#qa-panel,.b2-circle' },
        bar:  { sel: 'body:not(.taskbar-bar2):not(.taskbar-aurora) #taskbar,.b2-pill,#apple-dock,body.taskbar-bar2 .taskbar-tray,#a3-dock,#a3-island,body.taskbar-aurora .taskbar-tray,#tbctx' }
    },
    NS: 'http://www.w3.org/2000/svg',
    _els: null, _n: 0, _ro: null, _mo: null, _mb: null, _raf: 0, _tracked: [],

    _displacementMap: function (w, h, r) {
        const i = Math.max(3, Math.round(Math.min(w, h) * 0.08));
        const rx = Math.max(2, Math.min(r, h / 2) - i);
        const b = Math.max(3, Math.round(Math.min(w, h) * 0.14));
        const raw = `<svg xmlns="${this.NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
            `<defs><linearGradient id="Y" x1="0" x2="0" y1="7%" y2="93%"><stop offset="0%" stop-color="#0F0"/><stop offset="100%" stop-color="#000"/></linearGradient>` +
            `<linearGradient id="X" x1="5%" x2="95%" y1="0" y2="0"><stop offset="0%" stop-color="#F00"/><stop offset="100%" stop-color="#000"/></linearGradient></defs>` +
            `<rect width="${w}" height="${h}" fill="#808080"/>` +
            `<g filter="blur(2px)"><rect width="${w}" height="${h}" fill="#000080"/>` +
            `<rect width="${w}" height="${h}" fill="url(#Y)" style="mix-blend-mode:screen"/>` +
            `<rect width="${w}" height="${h}" fill="url(#X)" style="mix-blend-mode:screen"/>` +
            `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${rx}" ry="${rx}" fill="#808080" filter="blur(${b}px)"/></g></svg>`;
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(raw);
    },

    _channel: function (k, res, matrix) {
        return `<feDisplacementMap in="SourceGraphic" in2="displacementMap" scale="${k}" xChannelSelector="R" yChannelSelector="G"/>` +
            `<feColorMatrix type="matrix" result="${res}" values="${matrix}"/>`;
    },

    _container: function () {
        let svg = document.getElementById('lg-defs');
        if (!svg) {
            svg = document.createElementNS(this.NS, 'svg');
            svg.id = 'lg-defs';
            svg.setAttribute('width', '0');
            svg.setAttribute('height', '0');
            svg.setAttribute('aria-hidden', 'true');
            svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
            document.body.appendChild(svg);
        }
        return svg;
    },

    _kindOf: function (el) {
        for (const k in this.KINDS) if (el.matches(this.KINDS[k].sel)) return k;
        return null;
    },

    _covered: function (el) {
        if (!el.matches('.window')) return false;
        const area = el.offsetWidth * el.offsetHeight;
        if (!area) return false;
        let sum = 0;
        el.querySelectorAll('iframe,canvas,video,webview,embed,object').forEach(n => {
            const r = n.getBoundingClientRect();
            sum += r.width * r.height;
        });
        return sum / area > 0.35;
    },

    _build: function (el, force) {
        const rec = this._els && this._els.get(el);
        if (!rec || !el.isConnected) return;
        const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
        if (!w || !h) return;
        if (!force && Math.abs(w - rec.w) < 2 && Math.abs(h - rec.h) < 2) return;
        rec.w = w; rec.h = h;
        const seq = ++rec.seq;
        const c = this.current || this.DEFAULTS;
        const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2;
        const sc = Math.max(1, Math.round(Math.min(w, h, this.MAX_SCALE) * (c.refract / 100)));
        const step = ((c.aberration === undefined ? 40 : c.aberration) / 100) * 10;
        const blur = Math.max(0.5, c.blur * 0.35);
        const uri = this._displacementMap(w, h, r);
        const go = () => {
            if (rec.seq !== seq || !el.isConnected || this._els.get(el) !== rec) return;
            rec.filter.innerHTML =
                `<feImage x="0" y="0" width="${w}" height="${h}" href="${uri}" result="displacementMap"/>` +
                this._channel(sc, 'displacedR', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0') +
                this._channel(Math.max(0, sc - step / 2), 'displacedG', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0') +
                this._channel(Math.max(0, sc - step), 'displacedB', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0') +
                '<feBlend in="displacedR" in2="displacedG" mode="screen" result="rg"/>' +
                '<feBlend in="rg" in2="displacedB" mode="screen"/>';
            el.style.setProperty('--lg-bf', 'blur(0px)');
            void el.offsetWidth;
            el.style.setProperty('--lg-bf', `blur(0.5px) url(#${rec.id}) blur(${blur.toFixed(1)}px) saturate(1.6) brightness(1.08)`);
        };
        const img = new Image();
        img.src = uri;
        if (img.decode) img.decode().then(go, go); else img.onload = go;
    },

    _track: function (el) {
        const id = 'lg-f' + (++this._n);
        const filter = document.createElementNS(this.NS, 'filter');
        filter.setAttribute('id', id);
        filter.setAttribute('x', '0');
        filter.setAttribute('y', '0');
        filter.setAttribute('width', '100%');
        filter.setAttribute('height', '100%');
        filter.setAttribute('color-interpolation-filters', 'sRGB');
        this._container().appendChild(filter);
        this._els.set(el, { id, filter, kind: this._kindOf(el), w: 0, h: 0, seq: 0, t: 0 });
        this._tracked.push(el);
        el.setAttribute('data-lg', '1');
        this._ro.observe(el);
        this._build(el, true);
        setTimeout(() => { if (this._els && !this._raf) this._raf = requestAnimationFrame(() => this._scan()); }, 1500);
    },

    _release: function (el) {
        const rec = this._els && this._els.get(el);
        if (!rec) return;
        clearTimeout(rec.t);
        rec.seq++;
        if (rec.filter) rec.filter.remove();
        el.removeAttribute('data-lg');
        el.style.removeProperty('--lg-bf');
        this._els.delete(el);
        if (this._ro) this._ro.unobserve(el);
    },

    nudge: function (el) {
        const els = el ? [el] : Array.from(document.querySelectorAll('.window.active, #taskbar, #apple-dock'));
        els.forEach(e => { try { e.style.willChange = 'transform'; } catch (x) { } });
        requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => { try { e.style.willChange = ''; } catch (x) { } })));
    },

    _rebuild: function () {
        this._tracked.forEach(el => this._build(el, true));
    },

    _scan: function () {
        this._raf = 0;
        if (!this._els) return;
        this._tracked = this._tracked.filter(el => {
            if (!el.isConnected) { this._release(el); return false; }
            if (this._kindOf(el) && !this._covered(el)) return true;
            this._release(el);
            return false;
        });
        document.querySelectorAll(Object.values(this.KINDS).map(k => k.sel).join(',')).forEach(el => {
            if (!this._els.has(el) && !this._covered(el)) this._track(el);
        });
    },

    _start: function () {
        if (this._els) return;
        this._els = new WeakMap();
        this._tracked = [];
        const queue = () => { if (!this._raf) this._raf = requestAnimationFrame(() => this._scan()); };
        this._ro = new ResizeObserver(es => es.forEach(e => {
            const rec = this._els && this._els.get(e.target);
            if (!rec) return;
            clearTimeout(rec.t);
            rec.t = setTimeout(() => this._build(e.target, false), 90);
        }));
        this._mo = new MutationObserver(queue);
        this._mo.observe(document.body, { childList: true, subtree: true });
        this._mb = new MutationObserver(queue);
        this._mb.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        this._scan();
    },

    _stop: function () {
        if (!this._els) return;
        this._mo.disconnect();
        this._mb.disconnect();
        this._ro.disconnect();
        if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
        this._tracked.slice().forEach(el => this._release(el));
        const d = document.getElementById('lg-defs');
        if (d) d.remove();
        this._els = null;
        this._tracked = [];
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
            if (was) this._rebuild();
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
