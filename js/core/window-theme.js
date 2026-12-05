
const WindowTheme = {
    STORAGE_KEY: 'berkeos_window_theme',

    DEFAULTS: {
        colorHex: '#141428',
        opacity: 92,
        blur: 30,
        radius: 40
    },

    current: null,

    hexToRgb: function(hex) {
        const clean = (hex || '').replace('#', '');
        const full = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean.padEnd(6, '0');
        const r = parseInt(full.substring(0, 2), 16) || 0;
        const g = parseInt(full.substring(2, 4), 16) || 0;
        const b = parseInt(full.substring(4, 6), 16) || 0;
        return `${r}, ${g}, ${b}`;
    },

    apply: function(theme) {
        const root = document.documentElement;
        root.style.setProperty('--window-bg-color', this.hexToRgb(theme.colorHex));
        root.style.setProperty('--window-opacity', Math.max(0.1, Math.min(1, theme.opacity / 100)));
        root.style.setProperty('--window-blur', theme.blur + 'px');
        const r = (theme.radius !== undefined) ? theme.radius : this.DEFAULTS.radius;
        const px = 2 + (Math.max(0, Math.min(100, r)) / 100) * 26;
        root.style.setProperty('--window-corner-radius', px.toFixed(1) + 'px');
        this.current = theme;
    },

    save: function(theme) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(theme));
        } catch (e) {}
    },

    update: function(partial) {
        const theme = { ...(this.current || this.DEFAULTS), ...partial };
        this.apply(theme);
        this.save(theme);
        return theme;
    },

    init: function() {
        let theme = this.DEFAULTS;
        try {
            const saved = localStorage.getItem(this.STORAGE_KEY);
            if (saved) theme = { ...this.DEFAULTS, ...JSON.parse(saved) };
        } catch (e) {}
        this.apply(theme);
        this.setupResetShortcut();
    },

    reset: function(silent) {
        try { localStorage.removeItem(this.STORAGE_KEY); } catch (e) {}
        this.apply(this.DEFAULTS);
        if (!silent && typeof showNotification === 'function') {
            showNotification(
                t('windowtheme.reset_title', '🪟 Pencere Teması'),
                t('windowtheme.reset_desc', 'Pencere rengi, saydamlık ve blur varsayılana döndürüldü.'),
                '↺', true
            );
        }
    },

    setupResetShortcut: function() {
        document.addEventListener('keydown', (e) => {
            const key = e.code === 'KeyT' || e.key === 't' || e.key === 'T';
            if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && key) {
            if (window.ShortcutManager && ShortcutManager.isRebound('windowtheme')) return;
                e.preventDefault();
                this.reset();
            }
        });
    }
};

window.WindowTheme = WindowTheme;


const CloseAnim = {
    STORAGE_KEY: 'berkeos_close_anim',
    DEFAULT: 'classic',
    LIST: {
        classic:  ['Klasik',            300, 'ease',                          'windowClose'],
        fade:     ['Solma',             180, 'ease-out',                      'wc-fade'],
        zoom:     ['Yakınlaş-Sön',      160, 'cubic-bezier(.4,0,1,1)',        'wc-zoom'],
        shrink:   ['Büzül',             280, 'cubic-bezier(.5,0,.75,0)',      'wc-shrink'],
        dock:     ['Dock’a Süzül',      380, 'cubic-bezier(.5,0,.8,.4)',      'wc-dock'],
        slide:    ['Aşağı Kay',         220, 'ease-in',                       'wc-slide'],
        fall:     ['Düş',               420, 'cubic-bezier(.55,0,1,.45)',     'wc-fall'],
        flip:     ['Çevir',             320, 'ease-in',                       'wc-flip'],
        tv:       ['Eski TV',           380, 'ease-in',                       'wc-tv'],
        dissolve: ['Çözül',             280, 'ease-out',                      'wc-dissolve'],
        pop:      ['Pop',               320, 'ease-in-out',                   'wc-pop'],
        spin:     ['Savrul',            300, 'ease-in',                       'wc-spin'],
        glass:    ['Cam Kırılması',     930, 'linear', null, 'fx'],
        melt:     ['Erime',             940, 'linear', null, 'fx'],
        blinds:   ['Şeritler',          760, 'linear', null, 'fx'],
        tiles:    ['Piksel Silme',      680, 'linear', null, 'fx'],
        hex:      ['Petek',             700, 'linear', null, 'fx'],
        burn:     ['Yanıp Kül Ol',      960, 'linear', null, 'fx'],
        matrix:   ['Dijital Yağmur',   1020, 'linear', null, 'fx'],
        portal:   ['Girdap',            720, 'linear', null, 'fx'],
        glitch:   ['Glitch',            660, 'linear', null, 'fx'],
        rgb:      ['RGB Kayması',       620, 'linear', null, 'fx'],
        dust:     ['Toz Ol',            970, 'linear', null, 'fx'],
        wisps:    ['Ruh Dumanı',       1070, 'linear', null, 'fx'],
        energy:   ['Enerji Dalgası',    780, 'linear', null, 'fx'],
        random:   ['Rastgele',          0,   'linear', null, 'rnd'],
        none:     ['Animasyonsuz',      0,   'linear',                        null]
    },
    isFx: function (id) { const d = this.LIST[id]; return !!(d && d[4] === 'fx'); },
    get: function () {
        try {
            const v = localStorage.getItem(this.STORAGE_KEY);
            if (v && this.LIST[v]) return v;
        } catch (e) {}
        return this.DEFAULT;
    },
    set: function (id) {
        if (!this.LIST[id]) id = this.DEFAULT;
        try { localStorage.setItem(this.STORAGE_KEY, id); } catch (e) {}
        return id;
    },
    label: function (id) {
        const d = this.LIST[id]; if (!d) return id;
        return (typeof t === 'function') ? t('settings.close_anim_' + id, d[0]) : d[0];
    },
    _eff: function (id, forPreview) {
        try { if (id !== 'none' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return 'fade'; } catch (e) {}
        if (id === 'random') {
            const ks = Object.keys(this.LIST).filter(k => k !== 'none' && k !== 'random');
            id = ks[Math.floor(Math.random() * ks.length)];
        }
        try { if (!forPreview && this.isFx(id) && document.documentElement.classList.contains('power-saver')) return 'zoom'; } catch (e) {}
        return id;
    },
    _target: function (win) {
        let dx = 0, dy = Math.round(window.innerHeight * 0.45);
        try {
            const app = win.dataset.app;
            const el = document.querySelector('#apple-dock [data-app="' + app + '"], .taskbar-app[data-app="' + app + '"], [data-dock-app="' + app + '"]');
            const wr = win.getBoundingClientRect();
            if (el) {
                const r = el.getBoundingClientRect();
                if (r.width > 0) { dx = Math.round(r.left + r.width / 2 - (wr.left + wr.width / 2)); dy = Math.round(r.top + r.height / 2 - (wr.top + wr.height / 2)); return { dx: dx, dy: dy }; }
            }
            dx = Math.round(window.innerWidth / 2 - (wr.left + wr.width / 2));
            dy = Math.round(window.innerHeight - 40 - (wr.top + wr.height / 2));
        } catch (e) {}
        return { dx: dx, dy: dy };
    },
    play: function (win) {
        let id = this._eff(this.get());
        if (this.isFx(id)) {
            let ms = 0;
            try { ms = window.CloseFX ? CloseFX.run(id, win) : 0; } catch (e) { ms = 0; }
            if (ms) return ms;
            id = 'dissolve';
        }
        const d = this.LIST[id] || this.LIST[this.DEFAULT];
        if (!d[3]) return 0;
        if (id === 'dock') { const tg = this._target(win); win.style.setProperty('--cx', tg.dx + 'px'); win.style.setProperty('--cy', tg.dy + 'px'); }
        win.style.animation = d[3] + ' ' + d[1] + 'ms ' + d[2] + ' forwards';
        return d[1];
    },
    preview: function (box, id) {
        if (!box) return;
        id = this._eff(id || this.get(), true);
        const d = this.LIST[id]; if (!d) return;
        clearTimeout(box._cat);
        box.style.animation = 'none'; box.style.opacity = ''; box.style.visibility = ''; void box.offsetWidth;
        let ms = d[1];
        if (d[4] === 'fx') {
            let ok = 0;
            try { ok = window.CloseFX ? CloseFX.run(id, box, { restore: true }) : 0; } catch (e) { ok = 0; }
            if (ok) { ms = ok; box._cat = setTimeout(() => { box.style.animation = 'none'; }, ms + 200); return; }
            id = 'dissolve';
        }
        const dd = this.LIST[id];
        if (!dd[3]) { box.style.opacity = '0'; }
        else {
            box.style.setProperty('--cx', '0px'); box.style.setProperty('--cy', '60px');
            box.style.animation = dd[3] + ' ' + Math.max(dd[1], 1) + 'ms ' + dd[2] + ' forwards';
        }
        box._cat = setTimeout(() => { box.style.animation = 'none'; box.style.opacity = ''; }, Math.max(dd[1], 200) + 450);
    }
};
window.CloseAnim = CloseAnim;
