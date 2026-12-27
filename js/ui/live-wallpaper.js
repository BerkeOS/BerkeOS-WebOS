
        const LiveWallpaper = {
            mode: localStorage.getItem(wpKey('wallpaper_mode')) || 'off',
            canvas: null,
            ctx: null,
            dimEl: null,
            particles: [],
            w: 0, h: 0, t: 0, d: 1, lvl: 0, bass: 0, beat: false, _bavg: 0,
            px: 0, py: 0, pAt: 0, pActive: false, _clicks: [],
            _sprites: new Map(),

            COLORS: {
                cyan: [190, 100], blue: [220, 90], violet: [270, 85], pink: [320, 90], red: [355, 90],
                orange: [28, 95], gold: [46, 95], green: [140, 85]
            },
            LIMITS: { speed: [0.25, 3], density: [20, 200], dim: [0, 90] },

            _num: function (name, def, lim) {
                let v = NaN;
                try { v = parseFloat(localStorage.getItem(wpKey(name))); } catch (e) {}
                return isNaN(v) ? def : Math.min(lim[1], Math.max(lim[0], v));
            },
            _save: function (name, v) { try { localStorage.setItem(wpKey(name), String(v)); } catch (e) {} },
            _pmOn: function () { try { return localStorage.getItem(wpKey('lw_permode')) === 'on'; } catch (e) { return false; } },
            setPerMode: function (on) { this._save('lw_permode', on ? 'on' : 'off'); this._after(); },
            _pmAll: function () { try { return JSON.parse(localStorage.getItem(wpKey('lw_pm')) || '{}') || {}; } catch (e) { return {}; } },
            _pmOwn: function () { return (this._pmOn() && this._mode()) ? (this._pmAll()[this.mode] || null) : null; },
            _pmPut: function (name, v) {
                const all = this._pmAll(); all[this.mode] = Object.assign(all[this.mode] || {}, { [name]: v });
                this._save('lw_pm', JSON.stringify(all));
            },
            _ad: 1,
            _dens: function () { return this.getDensity() / 100 * this._ad; },
            _after: function () { this._ad = 1; this.d = this._dens(); this._col = null; this.applyDim(); },

            getSpeed: function () {
                const o = this._pmOwn(); if (o && typeof o.speed === 'number') return Math.min(3, Math.max(0.25, o.speed));
                return this._num('lw_speed', 1, this.LIMITS.speed);
            },
            setSpeed: function (v) {
                v = Math.min(3, Math.max(0.25, +v || 1));
                if (this._pmOwn() || (this._pmOn() && this._mode())) this._pmPut('speed', v); else this._save('lw_speed', v);
                return v;
            },
            getDensity: function () {
                const o = this._pmOwn(); if (o && typeof o.density === 'number') return Math.round(Math.min(200, Math.max(20, o.density)));
                return Math.round(this._num('lw_density', 100, this.LIMITS.density));
            },
            setDensity: function (v) {
                v = Math.round(Math.min(200, Math.max(20, +v || 100)));
                if (this._pmOn() && this._mode()) this._pmPut('density', v); else this._save('lw_density', v);
                this._ad = 1; this.d = this._dens(); this._reinit(); return v;
            },
            getDim: function () {
                const o = this._pmOwn();
                if (o && 'dim' in o) return o.dim === null ? null : Math.min(90, Math.max(0, Math.round(+o.dim || 0)));
                let raw = null; try { raw = localStorage.getItem(wpKey('lw_dim')); } catch (e) {}
                if (raw === null || raw === '' || isNaN(parseFloat(raw))) return null;
                return Math.min(90, Math.max(0, Math.round(parseFloat(raw))));
            },
            setDim: function (v) {
                const pm = this._pmOn() && this._mode();
                if (v === null) { if (pm) this._pmPut('dim', null); else { try { localStorage.removeItem(wpKey('lw_dim')); } catch (e) {} } }
                else { v = Math.min(90, Math.max(0, Math.round(+v || 0))); if (pm) this._pmPut('dim', v); else this._save('lw_dim', v); }
                this.applyDim(); return this.getDim();
            },
            effectiveDim: function () {
                if (this.isOverlay()) return 0;
                const m = this._mode();
                const d = this.getDim();
                return d === null ? ((m && m.dim) || 0) : d / 100;
            },
            getColorId: function () {
                let v = 'auto';
                const o = this._pmOwn();
                if (o && typeof o.color === 'string') v = o.color; else { try { v = localStorage.getItem(wpKey('lw_color')) || 'auto'; } catch (e) {} }
                if (v === 'auto' || v === 'rainbow' || v === 'white' || this.COLORS[v] || /^#[0-9a-f]{6}$/i.test(v)) return v;
                return 'auto';
            },
            setColor: function (id) {
                if (this._pmOn() && this._mode()) this._pmPut('color', id); else this._save('lw_color', id);
                this._col = null; return this.getColorId();
            },
            _color: function () {
                if (this._col && this._col.id === this.getColorId()) return this._col;
                const id = this.getColorId(); let c = { id, hue: 190, sat: 100 };
                if (this.COLORS[id]) { c.hue = this.COLORS[id][0]; c.sat = this.COLORS[id][1]; }
                else if (/^#/.test(id)) {
                    const r = parseInt(id.substr(1, 2), 16) / 255, g = parseInt(id.substr(3, 2), 16) / 255, b = parseInt(id.substr(5, 2), 16) / 255;
                    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
                    let hh = 0;
                    if (dl) hh = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
                    c.id = id; c.hue = (Math.round(hh * 60) + 360) % 360;
                    const l = (mx + mn) / 2; c.sat = dl === 0 ? 0 : Math.round(dl / (1 - Math.abs(2 * l - 1)) * 100);
                    c.sat = Math.max(35, c.sat);
                }
                this._col = c; return c;
            },
            getAutoPause: function () {
                let o = {}; try { o = JSON.parse(localStorage.getItem(wpKey('lw_autopause')) || '{}') || {}; } catch (e) {}
                return { on: o.on === true, saver: o.saver !== false, motion: o.motion !== false, battery: o.battery !== false, games: o.games === true, media: o.media === true };
            },
            setAutoPause: function (patch) {
                const n = Object.assign(this.getAutoPause(), patch || {});
                this._save('lw_autopause', JSON.stringify(n)); this._pcAt = 0; return n;
            },
            resetLook: function () {
                if (this._pmOn() && this._mode()) {
                    const all = this._pmAll(); delete all[this.mode]; this._save('lw_pm', JSON.stringify(all));
                } else ['lw_speed', 'lw_density', 'lw_color', 'lw_dim'].forEach(k => { try { localStorage.removeItem(wpKey(k)); } catch (e) {} });
                this._after(); this._reinit();
            },

            isMusic: function () { try { return localStorage.getItem(wpKey('lw_music')) === 'on'; } catch (e) { return false; } },
            setMusic: function (on) { this._save('lw_music', on ? 'on' : 'off'); if (!on) { this.lvl = this.bass = 0; this.beat = false; } },
            getMusicGain: function () { const o = this._pmOwn(); if (o && typeof o.mg === 'number') return Math.min(2.5, Math.max(0.4, o.mg)); return this._num('lw_music_gain', 1, [0.4, 2.5]); },
            setMusicGain: function (v) { v = Math.min(2.5, Math.max(0.4, +v || 1)); if (this._pmOn() && this._mode()) this._pmPut('mg', v); else this._save('lw_music_gain', v); return v; },
            _audio: function (dt) {
                let an = null;
                try {
                    if (typeof MusicState !== 'undefined' && MusicState.analyser && MusicState.audioEl && !MusicState.audioEl.paused) an = MusicState.analyser;
                    else if (window.Webamp && Webamp.g && Webamp.g.an && Webamp.audio && !Webamp.audio.paused) an = Webamp.g.an;
                    if (!an && this._mic && this.isMic()) an = this._mic.an;
                } catch (e) { an = null; }
                let lv = 0, bs = 0;
                if (an) {
                    try {
                        if (!this._abuf || this._abuf.length !== an.frequencyBinCount) this._abuf = new Uint8Array(an.frequencyBinCount);
                        an.getByteFrequencyData(this._abuf);
                        const n = this._abuf.length, bn = Math.max(1, Math.round(n * 0.12)); let a = 0, b = 0;
                        for (let i = 0; i < n; i++) { a += this._abuf[i]; if (i < bn) b += this._abuf[i]; }
                        const g = this.getMusicGain();
                        lv = Math.min(1, (a / n / 255) * 1.8 * g); bs = Math.min(1, (b / bn / 255) * g);
                    } catch (e) {}
                }
                const k = 1 - Math.exp(-dt * (lv > this.lvl ? 14 : 5));
                this.lvl += (lv - this.lvl) * k; this.bass = bs;
                const now = performance.now();
                this.beat = !!(an && bs > this._bavg * 1.3 + 0.08 && bs > 0.3 && now - (this._lbeat || 0) > 220);
                if (this.beat) this._lbeat = now;
                this._bavg += (bs - this._bavg) * (1 - Math.exp(-dt * 1.5));
            },

            isOverlay: function () { try { return localStorage.getItem(wpKey('lw_overlay')) === 'on'; } catch (e) { return false; } },
            setOverlay: function (on) { this._save('lw_overlay', on ? 'on' : 'off'); this.applyDim(); },
            getOverlayOp: function () { return this._num('lw_overlay_op', 0.9, [0.2, 1]); },
            setOverlayOp: function (v) { v = Math.min(1, Math.max(0.2, +v || 0.9)); this._save('lw_overlay_op', v); this.applyDim(); return v; },

            isHideBg: function () { try { return localStorage.getItem(wpKey('lw_hidebg')) === 'on'; } catch (e) { return false; } },
            setHideBg: function (on) { this._save('lw_hidebg', on ? 'on' : 'off'); this.applyHideBg(); },
            applyHideBg: function () { document.documentElement.classList.toggle('lw-hide-bg', this.isHideBg() && this.mode !== 'off'); },

            GAME_APPS: ['guvercin', 'anka', 'lodos', 'fener', 'vektor', 'chess', 'frutiger', 'game2048', 'minesweeper', 'solitaire', 'pinball', 'xox', 'battleship', 'connect4', 'dama', 'tavla', 'rps', 'hangman', 'memory', 'reversi', 'uno', 'tombala', 'mafia', 'wordle', 'tetris', 'sudoku', 'yapboz', 'snake', 'tycoon', 'neonkapan', 'neonstorm', 'berkecraft'],
            MEDIA_APPS: ['screenrecorder', 'videoplayer', 'camera'],
            _appPause: function (c) {
                try {
                    const ws = document.querySelectorAll('#window-container .window');
                    for (let i = 0; i < ws.length; i++) {
                        const w = ws[i]; if (w.classList.contains('minimized') || w.classList.contains('closing')) continue;
                        const id = w.dataset.app;
                        if (c.games && this.GAME_APPS.indexOf(id) >= 0) return 'games';
                        if (c.media && this.MEDIA_APPS.indexOf(id) >= 0) return 'media';
                    }
                } catch (e) {}
                return '';
            },

            isAdaptive: function () { try { return localStorage.getItem(wpKey('lw_adaptive')) !== 'off'; } catch (e) { return true; } },
            setAdaptive: function (on) { this._save('lw_adaptive', on ? 'on' : 'off'); if (!on && this._ad !== 1) { this._ad = 1; this.d = this._dens(); this._reinit(); } },
            _adapt: function (ms) {
                if (!this.isAdaptive()) return;
                const now = performance.now();
                if (!this._adT0 || this._adMode !== this.mode) { this._adT0 = now; this._adMode = this.mode; this._adN = 0; this._adAvg = 0; return; }
                if (now - this._adT0 < 3000 || (this._adCool && now < this._adCool)) return;
                this._adAvg += (ms - this._adAvg) * 0.08; this._adN++;
                if (this._adN > 120 && this._adAvg > 10 && this._ad > 0.41) {
                    this._ad = Math.max(0.4, +(this._ad * 0.8).toFixed(3));
                    this.d = this._dens(); this._reinit();
                    this._adN = 0; this._adAvg = 0; this._adCool = now + 4000;
                    this._syncStatus();
                }
            },
            _syncStatus: function () { const st = document.getElementById('lw-status'); if (st) st.textContent = this.statusText(); },

            isMic: function () { try { return localStorage.getItem(wpKey('lw_mic')) === 'on'; } catch (e) { return false; } },
            micState: function () { return this._mic ? 'on' : (this._micDenied ? 'denied' : 'off'); },
            setMic: async function (on) {
                this._save('lw_mic', on ? 'on' : 'off'); this._micDenied = false;
                if (!on) { this._micStop(); return false; }
                return this._micStart();
            },
            _micStart: async function () {
                if (this._mic) return true;
                try {
                    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
                    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser();
                    an.fftSize = 256; an.smoothingTimeConstant = 0.7;
                    ac.createMediaStreamSource(stream).connect(an);
                    this._mic = { stream, ac, an };
                    return true;
                } catch (e) { this._micDenied = true; this._save('lw_mic', 'off'); return false; }
            },
            _micStop: function () {
                const m = this._mic; this._mic = null; if (!m) return;
                try { m.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
                try { m.ac.close(); } catch (e) {}
            },
            _micResume: function () {
                if (!this.isMic() || this._mic || !navigator.permissions || !navigator.permissions.query) return;
                navigator.permissions.query({ name: 'microphone' }).then(r => { if (r.state === 'granted') this._micStart(); }).catch(() => {});
            },

            BUILTIN: {
                night: { mode: 'stars', speed: 0.6, density: 100, color: 'auto', dim: null },
                focus: { mode: 'particles', speed: 0.5, density: 40, color: 'blue', dim: 60 },
                party: { mode: 'fireworks', speed: 1.3, density: 130, color: 'rainbow', dim: null, music: true }
            },
            getPresets: function () { try { const o = JSON.parse(localStorage.getItem(wpKey('lw_presets')) || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; } },
            snapshot: function () { return { mode: this.mode, speed: this.getSpeed(), density: this.getDensity(), color: this.getColorId(), dim: this.getDim(), music: this.isMusic() }; },
            savePreset: function (name) {
                name = String(name || '').replace(/[<>"'&]/g, '').trim().slice(0, 24); if (!name || name === '__proto__') return '';
                const all = this.getPresets(); if (Object.keys(all).length >= 12 && !all[name]) return '';
                all[name] = this.snapshot(); this._save('lw_presets', JSON.stringify(all)); return name;
            },
            deletePreset: function (name) { const all = this.getPresets(); delete all[name]; this._save('lw_presets', JSON.stringify(all)); },
            applyPreset: function (p) {
                if (!p || typeof p !== 'object') return false;
                const modes = ['off'].concat(this._modeList().map(m => m[0]));
                if (p.mode && modes.indexOf(p.mode) >= 0 && p.mode !== this.mode) { if (this.setMode(p.mode) === false) return false; }
                if (typeof p.speed === 'number') this.setSpeed(p.speed);
                if (typeof p.density === 'number') this.setDensity(p.density);
                if (typeof p.color === 'string') this.setColor(p.color);
                this.setDim(p.dim === null || p.dim === undefined ? null : p.dim);
                if (typeof p.music === 'boolean') this.setMusic(p.music);
                this._after(); this._reinit(); return true;
            },

            getSched: function () {
                let o = {}; try { o = JSON.parse(localStorage.getItem(wpKey('lw_sched')) || '{}') || {}; } catch (e) {}
                const h = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 23) ? v : d;
                return { on: !!o.on, day: o.day || 'sakura', night: o.night || 'stars', from: h(o.from, 19), to: h(o.to, 7) };
            },
            setSched: function (patch) {
                const n = Object.assign(this.getSched(), patch || {}); this._save('lw_sched', JSON.stringify(n));
                this._sl = null; this.schedTick(); return n;
            },
            isNight: function (hour, c) { return c.from > c.to ? (hour >= c.from || hour < c.to) : (hour >= c.from && hour < c.to); },
            schedTick: function () {
                const c = this.getSched(); if (!c.on) { this._sl = null; return; }
                const want = this.isNight(new Date().getHours(), c) ? c.night : c.day;
                if (this._sl === want) return;
                this._sl = want;
                if (want !== this.mode) this.setMode(want);
            },

            hsl: function (h, s, l, vary) {
                const c = this._color();
                if (c.id === 'auto') return [h, s, l];
                if (c.id === 'rainbow') return [(this.t * 40 + (vary || 0) * 3 + h * 0.3) % 360, Math.max(s, 75), l];
                if (c.id === 'white') return [0, 0, l];
                return [(c.hue + (vary || 0) + 360) % 360, Math.min(100, c.sat), l];
            },
            tint: function (h, s, l, a, vary) {
                const c = this.hsl(h, s, l, vary);
                return 'hsla(' + Math.round(c[0]) + ',' + Math.round(c[1]) + '%,' + Math.round(c[2]) + '%,' + a + ')';
            },
            sprite: function (h, s, l) {
                const key = Math.round(h / 6) + '|' + Math.round(s / 5) + '|' + Math.round(l / 4);
                let c = this._sprites.get(key);
                if (c) return c;
                if (this._sprites.size > 90) this._sprites.clear();
                c = document.createElement('canvas'); c.width = c.height = 64;
                const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
                const col = (a) => 'hsla(' + Math.round(h) + ',' + Math.round(s) + '%,' + Math.round(l) + '%,' + a + ')';
                g.addColorStop(0, col(1)); g.addColorStop(0.22, col(0.6)); g.addColorStop(0.55, col(0.16)); g.addColorStop(1, col(0));
                x.fillStyle = g; x.fillRect(0, 0, 64, 64);
                this._sprites.set(key, c); return c;
            },
            n: function (base) {
                const area = Math.min(1.5, Math.max(0.5, (this.w * this.h) / (1920 * 1080)));
                return Math.max(1, Math.round(base * this.d * area));
            },
            takeClick: function () { return this._clicks.length ? this._clicks.shift() : null; },

            _mode: function () { return (typeof LiveWallpaperModes !== 'undefined') ? LiveWallpaperModes.reg[this.mode] : null; },

            init: function() {
                if (window.__BERKE_EMBED) return;
                const desktop = document.getElementById('desktop');
                if (!desktop || document.getElementById('live-wallpaper-canvas')) return;
                this.canvas = document.createElement('canvas');
                this.canvas.id = 'live-wallpaper-canvas';
                this.canvas.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
                this.dimEl = document.createElement('div');
                this.dimEl.id = 'live-wallpaper-dim';
                this.dimEl.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;transition:opacity .4s;';
                desktop.prepend(this.canvas);
                desktop.prepend(this.dimEl);
                this.ctx = this.canvas.getContext('2d');
                this.d = this._dens();
                this.resize(true);
                this._micResume();
                setInterval(() => this.schedTick(), 60000);
                setTimeout(() => this.schedTick(), 1500);
                let rz = null;
                window.addEventListener('resize', () => { this.resize(false); clearTimeout(rz); rz = setTimeout(() => this._reinit(), 180); });
                window.addEventListener('pointermove', (e) => { this.px = e.clientX; this.py = e.clientY; this.pAt = performance.now(); });
                window.addEventListener('pointerdown', (e) => {
                    const m = this._mode();
                    if (!m || !m.interactive || e.button) return;
                    if (e.target && e.target.closest && e.target.closest('.window, .desktop-icon, #taskbar, .taskbar, #start-menu, [class*="widget"], button, input, select, textarea, a')) return;
                    if (this._clicks.length < 6) this._clicks.push({ x: e.clientX, y: e.clientY });
                }, { passive: true });
                this._reinit();
                this.applyAmbient();
                this.loop();
                if (this.mode === 'galaxy' && typeof GalaxyWallpaper !== 'undefined') GalaxyWallpaper.start();
                if (this.mode === 'hexells' && typeof HexellsWallpaper !== 'undefined') HexellsWallpaper.start();
            },

            resize: function(quiet) {
                if (!this.canvas) return;
                this.w = this.canvas.width = window.innerWidth;
                this.h = this.canvas.height = window.innerHeight;
            },

            _reinit: function () {
                const m = this._mode();
                this._clicks.length = 0;
                if (!m || !this.ctx) return;
                try { if (m.init) m.init(this); } catch (e) { console.error('LiveWallpaper init', this.mode, e); }
                this.applyDim();
                if (this.pauseReason()) this._warm(40);
            },
            _warm: function (frames) {
                const m = this._mode(); if (!m || !this.ctx) return;
                for (let i = 0; i < frames; i++) this._step(1 / 30, m);
            },

            setMode: function(mode) {
                if (mode !== 'hexells' && typeof HexellsWallpaper !== 'undefined') HexellsWallpaper.destroy();
                if (mode === 'hexells') {
                    if (typeof VideoWallpaper !== 'undefined' && VideoWallpaper.isActive()) VideoWallpaper.stop(true);
                    if (typeof HexellsWallpaper === 'undefined' || !HexellsWallpaper.start()) {
                        if (typeof LiteUI !== 'undefined') LiteUI.notify('⬢', tl('l.live_wallpaper.hexells_needs_webgl2_and_float_textu'), '⚠️', true);
                        return false;
                    }
                    if (typeof GalaxyWallpaper !== 'undefined') GalaxyWallpaper.destroy();
                } else if (mode === 'galaxy') {
                    if (typeof VideoWallpaper !== 'undefined' && VideoWallpaper.isActive()) VideoWallpaper.stop(true);
                    if (typeof GalaxyWallpaper === 'undefined' || !GalaxyWallpaper.start()) return false;
                } else if (typeof GalaxyWallpaper !== 'undefined') {
                    GalaxyWallpaper.destroy();
                }
                this.mode = mode;
                localStorage.setItem(wpKey('wallpaper_mode'), mode);
                this._after();
                this.particles = [];
                if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
                this._last = 0;
                this._reinit();
                this.applyAmbient();
                this.loop();
                return true;
            },

            needsLoop: function() { return !!this._mode(); },
            applyAmbient: function() {
                let on = false;
                try { on = localStorage.getItem('berkeos_bg_ambient') === 'on'; } catch (e) {}
                document.documentElement.classList.toggle('bg-ambient', on);
                if (this.canvas) { if (!this.needsLoop()) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
                this.applyDim();
            },
            applyDim: function () {
                this.applyHideBg();
                if (!this.dimEl) return;
                const m = this._mode(), v = m ? this.effectiveDim() : 0;
                this.dimEl.style.background = (m && m.sky)
                    ? 'linear-gradient(180deg,#040916 0%,#0a1630 55%,#101f3d 100%)'
                    : '#04070f';
                this.dimEl.style.opacity = String(v);
                if (this.canvas) this.canvas.style.opacity = (m && this.isOverlay()) ? String(this.getOverlayOp()) : '';
            },

            pauseReason: function () {
                const now = performance.now();
                if (this._pcAt && now - this._pcAt < 400) return this._pcVal;
                this._pcAt = now;
                let r = '';
                const c = this.getAutoPause();
                if (c.on) {
                    try {
                        if (c.saver && typeof PowerModes !== 'undefined' && PowerModes.current === 'saver') r = 'saver';
                        else if (c.motion && (document.documentElement.classList.contains('lite-reduce-motion') ||
                            (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches))) r = 'motion';
                        else if (c.battery && typeof hardware !== 'undefined' && hardware.battery && hardware.battery.real &&
                            !hardware.battery.charging && hardware.battery.level <= 15) r = 'battery';
                        else if (c.games || c.media) r = this._appPause(c);
                    } catch (e) {}
                }
                if (!r) {
                    try {
                        const pm = (typeof PowerModes !== 'undefined') ? PowerModes.current : '';
                        if (pm !== 'performance') {
                            const mx = document.querySelectorAll('.window[data-maximized="true"]');
                            for (let i = 0; i < mx.length; i++) {
                                const w = mx[i];
                                if (!w.classList.contains('minimized') && w.style.display !== 'none' && w.offsetParent !== null) { r = 'covered'; break; }
                            }
                        }
                    } catch (e) {}
                }
                return (this._pcVal = r);
            },
            statusText: function () {
                const r = this.pauseReason();
                if (this.mode === 'off') return t('settings.lw_status_off', 'Canlı duvar kağıdı kapalı.');
                if (!r) return t('settings.lw_status_run', 'Şu an çalışıyor.') + (this._ad < 1 ? ' ' + t('settings.lw_status_adapt', null, { n: Math.round(this.getDensity() * this._ad) }) : '');
                return t('settings.lw_status_paused', null, { reason: t('settings.lw_ap_reason_' + r, r) });
            },

            loop: function() {
                if (this._looping) return;
                if (!this.needsLoop()) return;
                this._looping = true;
                this._last = 0;
                const tick = (ts) => {
                    if (!this.needsLoop()) { this._looping = false; if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); return; }
                    if (document.hidden) { this._last = 0; requestAnimationFrame(tick); return; }
                    if (this.pauseReason()) {
                        this._last = 0;
                        setTimeout(() => requestAnimationFrame(tick), 500);
                        return;
                    }
                    const dt = this._last ? Math.min(0.05, Math.max(0.001, (ts - this._last) / 1000)) : 1 / 60;
                    this._last = ts;
                    const t0 = performance.now();
                    this.draw(dt);
                    this._adapt(performance.now() - t0);
                    requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            },

            _step: function (dt, m) {
                const ctx = this.ctx;
                if (this.isMusic()) this._audio(dt); else if (this.lvl) { this.lvl = 0; this.bass = 0; this.beat = false; }
                const sdt = dt * this.getSpeed() * (1 + this.lvl * 1.2);
                this.t += sdt;
                this.pActive = (performance.now() - this.pAt) < 4000 && this.pAt > 0;
                if (m.clear !== false) ctx.clearRect(0, 0, this.w, this.h);
                ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.lineCap = 'butt';
                m.draw(ctx, this, sdt);
                ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
            },

            draw: function(dt) {
                if (!this.ctx) return;
                const m = this._mode();
                if (!m) { this.ctx.clearRect(0, 0, this.w, this.h); return; }
                try { this._step(dt || 1 / 60, m); }
                catch (e) { console.error('LiveWallpaper draw', this.mode, e); this._fails = (this._fails || 0) + 1; if (this._fails > 5) { this.mode = 'off'; localStorage.setItem(wpKey('wallpaper_mode'), 'off'); } }
            }
        };

Object.assign(LiveWallpaper, {
    MODE_FALLBACK: {
        waves: 'Dalgalar', particles: 'Parçacıklar', snow: 'Kar Taneleri', matrix: 'Matrix', aurora: 'Aurora', stars: 'Yıldızlı Gökyüzü',
        rain: 'Yağmur', fireflies: 'Ateş Böcekleri', bubbles: 'Kabarcıklar', lava: 'Lav Lambası',
        synthwave: 'Synthwave', fireworks: 'Havai Fişek', sakura: 'Sakura', bats: 'Yarasalar', embers: 'Kor ve Yapraklar', warp: 'Yıldız Geçidi', constellation: 'Ağ',
        ripples: 'Su Halkaları', flowfield: 'Akış Alanı', plasma: 'Plazma', spirograph: 'Geometri', meteors: 'Meteor Yağmuru', neonrain: 'Neon Şehir', ocean: 'Gece Okyanusu', galaxy: '3D Galaksi', hexells: 'Hexells'
    },
    MODE_ICON: { galaxy: 'galaxy', hexells: 'hexagon' },
    COLOR_FALLBACK: { auto: 'Otomatik', cyan: 'Camgöbeği', blue: 'Mavi', violet: 'Mor', pink: 'Pembe', red: 'Kırmızı', orange: 'Turuncu', gold: 'Altın', green: 'Yeşil', white: 'Tek renk (beyaz)', rainbow: 'Gökkuşağı' },

    _esc: function (s) { return (typeof LiteUI !== 'undefined') ? LiteUI.esc(s) : String(s); },
    _modeList: function () {
        const own = (typeof LiveWallpaperModes !== 'undefined') ? LiveWallpaperModes.LIST : [];
        return own.map(m => [m.id, m.icon]).concat([['galaxy', 'galaxy'], ['hexells', 'hexagon']]);
    },
    modeLabel: function (id) { return t('settings.lw_m_' + id, this.MODE_FALLBACK[id] || id); },


    _thumbEnv: function () {
        const env = Object.create(this);
        Object.assign(env, { w: 640, h: 360, t: 0, d: 0.7, lvl: 0, bass: 0, beat: false, pActive: false, px: 0, py: 0, _clicks: [], takeClick: function () { return null; }, _col: null });
        env.tint = function (h, s, l, a, v) { return LiveWallpaper.tint.call(this, h, s, l, Math.min(1, a * 2.4 + 0.08), v); };
        return env;
    },
    _thumbMake: function (id, cv) {
        const reg = LiveWallpaperModes.reg[id]; if (!reg) return null;
        const ctx = cv.getContext('2d'), env = this._thumbEnv(), m = Object.create(reg), sc = cv.width / env.w;
        try { if (m.init) m.init(env); } catch (e) { return null; }
        const step = (dt) => {
            env.t += dt;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            if (m.clear !== false) ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.setTransform(sc, 0, 0, sc, 0, 0);
            ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.lineCap = 'butt';
            try { m.draw(ctx, env, dt); } catch (e) {}
            ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        };
        return step;
    },
    paintThumbs: function () {
        const list = Array.prototype.slice.call(document.querySelectorAll('#lw-section canvas[data-lw-thumb]:not([data-done])'));
        const still = !!(document.documentElement.classList.contains('lite-reduce-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
        list.forEach((cv, i) => setTimeout(() => {
            if (!cv.isConnected || cv.getAttribute('data-done')) return;
            cv.setAttribute('data-done', '1');
            const id = cv.getAttribute('data-lw-thumb'), step = this._thumbMake(id, cv); if (!step) return;
            for (let f = 0; f < 100; f++) step(1 / 30);
            if (still) return;
            const btn = cv.closest('button'); let raf = 0, last = 0;
            const tick = (ts) => { const dt = last ? Math.min(0.05, (ts - last) / 1000) : 1 / 60; last = ts; step(dt); raf = requestAnimationFrame(tick); };
            const go = () => { if (!raf && cv.isConnected) { last = 0; raf = requestAnimationFrame(tick); } };
            const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
            if (btn) { btn.addEventListener('mouseenter', go); btn.addEventListener('focus', go); btn.addEventListener('mouseleave', stop); btn.addEventListener('blur', stop); }
        }, 25 * i));
    },

    renderSettings: function () {
        const E = (s) => this._esc(s), ic = (n, sz) => IconSettings.render(n, { size: sz || 15 });
        const cur = this.mode, col = this.getColorId();
        const btn = (on) => 'display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:8px;cursor:pointer;font-size:12px;' +
            'background:' + (on ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)') + ';border:1px solid ' + (on ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)') + ';color:' + (on ? '#00D4FF' : '#aaa') + ';';
        const row = 'display:flex;justify-content:space-between;font-size:13px;color:#ccc;margin-top:14px;';
        const card = (on) => 'display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:5px;border-radius:9px;cursor:pointer;font-size:11.5px;text-align:center;' +
            'background:' + (on ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)') + ';border:1px solid ' + (on ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)') + ';color:' + (on ? '#00D4FF' : '#aaa') + ';';
        const thumb = 'display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:linear-gradient(135deg,#0b1224,#1a1f3a);';
        const modes = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin-top:10px;">' + [['off', 'off']].concat(this._modeList()).map(([id, icon]) => {
            const label = id === 'off' ? t('settings.live_wallpaper_off', 'Kapalı') : this.modeLabel(id);
            const has2d = id !== 'off' && typeof LiveWallpaperModes !== 'undefined' && !!LiveWallpaperModes.reg[id];
            const inner = has2d ? `<canvas data-lw-thumb="${id}" width="320" height="180" style="width:100%;height:100%;display:block;"></canvas>` : `<span style="opacity:.75;">${ic(icon, 22)}</span>`;
            return `<button type="button" data-lw-mode="${id}" onclick="LiveWallpaper.uiMode('${id}')" style="${card(cur === id)}"><span style="${thumb}${has2d && LiveWallpaperModes.reg[id].sky ? 'background:linear-gradient(180deg,#040916,#0a1630 60%,#101f3d);' : ''}">${inner}</span><span style="display:flex;align-items:center;justify-content:center;gap:5px;">${ic(icon, 13)}<span>${E(label)}</span></span></button>`;
        }).join('') + '</div>';
        const sw = (id, bg, title) => `<button type="button" data-lw-color="${id}" title="${E(title)}" aria-label="${E(title)}" onclick="LiveWallpaper.uiColor('${id}')" style="width:26px;height:26px;border-radius:50%;cursor:pointer;border:2px solid ${col === id ? '#fff' : 'rgba(255,255,255,0.15)'};background:${bg};padding:0;"></button>`;
        const names = (id) => t('settings.lw_c_' + id, this.COLOR_FALLBACK[id] || id);
        const swatches = [sw('auto', 'linear-gradient(135deg,#00d4ff,#a855f7 50%,#22c55e)', names('auto'))]
            .concat(Object.keys(this.COLORS).map(id => sw(id, `hsl(${this.COLORS[id][0]},${this.COLORS[id][1]}%,55%)`, names(id))))
            .concat([sw('white', '#e8eef7', names('white')), sw('rainbow', 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)', names('rainbow'))]).join('');
        const isHex = /^#/.test(col), dimV = this.getDim(), dimEff = Math.round(this.effectiveDim() * 100);
        const ap = this.getAutoPause();
        const sc = this.getSched();
        const pchip = 'display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:14px;font-size:12px;cursor:pointer;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:#ccc;';
        const presets = Object.keys(this.BUILTIN).map(k => `<button type="button" style="${pchip}" onclick="LiveWallpaper.uiPreset('b:${k}')">${E(t('settings.lw_pr_' + k, k))}</button>`).join('') +
            Object.keys(this.getPresets()).map(k => `<span style="${pchip}"><span style="cursor:pointer;" onclick="LiveWallpaper.uiPreset('u:' + decodeURIComponent('${encodeURIComponent(k)}'))">${E(k)}</span><span title="${E(t('common.delete', 'Sil'))}" style="cursor:pointer;opacity:.6;margin-left:4px;" onclick="LiveWallpaper.uiPresetDel(decodeURIComponent('${encodeURIComponent(k)}'))">×</span></span>`).join('');
        const sel = 'background:rgba(255,255,255,0.06);color:#ddd;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 8px;font-size:12px;';
        const opts = (v) => [['off', null]].slice(0, 0).concat(this._modeList()).map(([id]) => `<option value="${id}" ${id === v ? 'selected' : ''}>${E(this.modeLabel(id))}</option>`).join('');
        const hrs = (v) => Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === v ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
        const chk = (key, label, on, dis) => `<label style="display:flex;align-items:center;gap:8px;font-size:13px;color:${dis ? '#666' : '#ccc'};margin-top:8px;"><input type="checkbox" data-lw-ap="${key}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''} onchange="LiveWallpaper.uiAuto('${key}', this.checked)"> ${E(label)}</label>`;
        setTimeout(() => this.paintThumbs(), 40);
        return `<div class="settings-section" id="lw-section">
            <h4 data-keys="canlı live wallpaper duvar kağıdı animasyon animation müzik music mikrofon microphone preset ön tanım overlay bindir saat gece gündüz schedule performans fps oyun game aurora yağmur rain meteor okyanus ocean neon">${ic('wave', 16)} ${E(t('settings.live_wallpaper_h', 'Canlı Duvar Kağıdı'))}</h4>
            ${modes}
            <div id="lw-status" style="color:#888;font-size:11.5px;margin-top:10px;">${E(this.statusText())}</div>
            <div style="color:#888;font-size:11.5px;margin-top:6px;">${E(t('settings.live_wallpaper_galaxy_hint', '3D Galaksi: eğim/fare tepkisini aşağıdaki anahtardan açıp kapatabilirsin.'))}</div>

            <div style="${row}"><span>${ic('gauge')} ${E(t('settings.lw_speed', 'Hız'))}</span><span id="lw-speed-v" style="color:#00D4FF;">${this.getSpeed().toFixed(2).replace(/\.?0+$/, '')}×</span></div>
            <input type="range" min="0.25" max="3" step="0.05" value="${this.getSpeed()}" style="width:100%;" oninput="LiveWallpaper.uiSpeed(this.value)">
            <div style="${row}"><span>${ic('layers')} ${E(t('settings.lw_density', 'Yoğunluk'))}</span><span id="lw-density-v" style="color:#00D4FF;">${this.getDensity()}%</span></div>
            <input type="range" min="20" max="200" step="5" value="${this.getDensity()}" style="width:100%;" oninput="LiveWallpaper.uiDensity(this.value)">
            <div style="${row}"><span>${ic('stars')} ${E(t('settings.lw_dim', 'Arka plan karartma'))}</span><span id="lw-dim-v" style="color:#00D4FF;">${dimV === null ? E(t('settings.lw_dim_auto_v', 'Otomatik ({n}%)', {n: dimEff})) : dimV + '%'}</span></div>
            <input type="range" id="lw-dim-r" min="0" max="90" step="1" value="${dimV === null ? dimEff : dimV}" style="width:100%;" oninput="LiveWallpaper.uiDim(this.value)">
            <button type="button" class="btn-secondary" style="padding:5px 12px;font-size:11.5px;margin-top:4px;" onclick="LiveWallpaper.uiDimAuto()">${E(t('settings.lw_dim_auto', 'Otomatik'))}</button>

            <div style="${row}"><span>${ic('palette')} ${E(t('settings.lw_color', 'Renk'))}</span></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;">${swatches}
                <label title="${E(t('settings.lw_c_custom', 'Özel renk'))}" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#aaa;cursor:pointer;">
                    <input type="color" id="lw-color-in" value="${isHex ? col : '#00d4ff'}" style="width:30px;height:26px;padding:0;border:2px solid ${isHex ? '#fff' : 'rgba(255,255,255,0.15)'};border-radius:6px;background:none;cursor:pointer;" oninput="LiveWallpaper.uiColor(this.value)"> ${E(t('settings.lw_c_custom', 'Özel renk'))}
                </label></div>
            <div style="color:#888;font-size:11.5px;margin-top:8px;">${E(t('settings.lw_gl_note', 'Hız, yoğunluk, renk ve karartma 2B modlara uygulanır. 3D Galaksi ve Hexells kendi ayarlarını kullanır; yalnızca otomatik durdurma onlar için de geçerlidir.'))}</div>
            <div style="color:#888;font-size:11.5px;margin-top:6px;">${E(t('settings.lw_interact_note', 'Ateş böcekleri, kabarcıklar, havai fişek, yıldız geçidi, ağ ve su halkaları imlece/tıklamaya tepki verir.'))}</div>
            <button type="button" class="btn-secondary" style="padding:7px 14px;font-size:12px;margin-top:10px;" onclick="LiveWallpaper.resetLook(); switchSettingsTab('personalization');">${ic('refresh')} ${E(t('settings.lw_reset', 'Görünümü varsayılana döndür'))}</button>

            <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.07);">
                <div style="font-size:13px;color:#ddd;font-weight:600;">${ic('sparkles')} ${E(t('settings.lw_extra_h', 'Ek özellikler'))}</div>
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:8px;"><input type="checkbox" ${this.isMusic() ? 'checked' : ''} onchange="LiveWallpaper.uiMusic(this.checked)"> ${ic('music')} ${E(t('settings.lw_music', 'Müziğe tepki ver'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_music_desc', 'Müzik çalar veya Webamp çalarken animasyon sesin şiddetiyle hızlanır, vuruşta parlar (havai fişek, su halkası, yağmur çakması). Yalnızca 2B modlarda.'))}</div>
                ${this.isMusic() ? `<div style="margin-left:22px;"><div style="${row}"><span>${E(t('settings.lw_music_gain', 'Duyarlılık'))}</span><span id="lw-mgain-v" style="color:#00D4FF;">${this.getMusicGain().toFixed(1)}×</span></div>
                    <input type="range" min="0.4" max="2.5" step="0.1" value="${this.getMusicGain()}" style="width:100%;" oninput="LiveWallpaper.uiMusicGain(this.value)">
                    <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:#ccc;margin-top:10px;"><input type="checkbox" ${this.isMic() ? 'checked' : ''} onchange="LiveWallpaper.uiMic(this.checked)"> ${ic('mic')} ${E(t('settings.lw_mic', 'Mikrofonu da dinle'))}</label>
                    <div id="lw-mic-note" style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(this.micState() === 'denied' ? t('settings.lw_mic_denied', 'Mikrofon izni verilmedi.') : t('settings.lw_mic_desc', 'Çalar sessizken ortamdaki sesi (müzik, konuşma) kullanır. Ses kaydedilmez, yalnızca düzeyi ölçülür; tarayıcı izin ister.'))}</div></div>` : ''}
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${this._pmOn() ? 'checked' : ''} onchange="LiveWallpaper.uiPerMode(this.checked)"> ${ic('layers')} ${E(t('settings.lw_permode', 'Her mod için ayrı ayar'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_permode_desc', 'Açıkken hız, yoğunluk, renk ve karartma seçili moda özel saklanır; modlar arasında geçince her biri kendi ayarına döner.'))}</div>
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${this.isOverlay() ? 'checked' : ''} onchange="LiveWallpaper.uiOverlay(this.checked)"> ${ic('image')} ${E(t('settings.lw_overlay', 'Mevcut duvar kağıdının üstüne bindir'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_overlay_desc', 'Fotoğraf ya da renkli arka planını koruyup üstüne saydam bir animasyon çizer (ör. fotoğrafın üstünde kar). Karartma kapatılır.'))}</div>
                ${this.isOverlay() ? `<div style="margin-left:22px;"><div style="${row}"><span>${E(t('settings.lw_overlay_op', 'Animasyon saydamlığı'))}</span><span id="lw-ovop-v" style="color:#00D4FF;">${Math.round(this.getOverlayOp() * 100)}%</span></div>
                    <input type="range" min="0.2" max="1" step="0.05" value="${this.getOverlayOp()}" style="width:100%;" oninput="LiveWallpaper.uiOverlayOp(this.value)"></div>` : ''}
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${this.isHideBg() ? 'checked' : ''} onchange="LiveWallpaper.uiHideBg(this.checked)"> ${ic('image')} ${E(t('settings.lw_hidebg', 'Arka plan resmini gizle'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_hidebg_desc', 'Canlı duvar kağıdı açıkken fotoğraf, video ve arka plan efektlerini gizler; yalnızca animasyon görünür. Mod kapalıyken etkisi yoktur.'))}</div>
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${this.isAdaptive() ? 'checked' : ''} onchange="LiveWallpaper.uiAdaptive(this.checked)"> ${ic('gauge')} ${E(t('settings.lw_adaptive', 'Otomatik performans'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_adaptive_desc', 'Cihaz animasyonu yetiştiremezse yoğunluğu kendiliğinden düşürür (kayıtlı ayarın değişmez; mod değişince sıfırlanır).'))}</div>
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${sc.on ? 'checked' : ''} onchange="LiveWallpaper.uiSched({on:this.checked})"> ${ic('clock')} ${E(t('settings.lw_sched', 'Saate göre otomatik mod'))}</label>
                <div style="color:#888;font-size:11.5px;margin:3px 0 0 22px;line-height:1.5;">${E(t('settings.lw_sched_desc', 'Gündüz ve gece için farklı mod seç; yalnızca gündüz↔gece geçişinde değişir, arada elle seçtiğin mod bir sonraki geçişe kadar kalır.'))}</div>
                ${sc.on ? `<div style="margin:8px 0 0 22px;display:grid;grid-template-columns:auto 1fr;gap:8px 10px;align-items:center;font-size:12.5px;color:#aaa;">
                    <span>${E(t('settings.lw_sched_day', 'Gündüz modu'))}</span><select style="${sel}" onchange="LiveWallpaper.uiSched({day:this.value})">${opts(sc.day)}</select>
                    <span>${E(t('settings.lw_sched_night', 'Gece modu'))}</span><select style="${sel}" onchange="LiveWallpaper.uiSched({night:this.value})">${opts(sc.night)}</select>
                    <span>${E(t('settings.lw_sched_from', 'Gece başlangıcı'))}</span><select style="${sel}" onchange="LiveWallpaper.uiSched({from:+this.value})">${hrs(sc.from)}</select>
                    <span>${E(t('settings.lw_sched_to', 'Gece bitişi'))}</span><select style="${sel}" onchange="LiveWallpaper.uiSched({to:+this.value})">${hrs(sc.to)}</select></div>` : ''}
            </div>

            <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.07);">
                <div data-sl="1" style="font-size:13px;color:#ddd;font-weight:600;">${ic('bookmark')} ${E(t('settings.lw_pr_h', 'Ön tanımlar'))}</div>
                <div style="color:#888;font-size:11.5px;margin-top:4px;line-height:1.5;">${E(t('settings.lw_pr_desc', 'Mod, hız, yoğunluk, renk ve karartmayı tek tıkla uygula. Kendi ayarını adla kaydedebilirsin (en çok 12).'))}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">${presets}</div>
                <div style="display:flex;gap:6px;margin-top:8px;align-items:center;">
                    <input id="lw-preset-name" maxlength="24" placeholder="${E(t('settings.lw_pr_name', 'Ön tanım adı'))}" style="${sel}flex:1;min-width:0;" onkeydown="if(event.key==='Enter')LiveWallpaper.uiPresetSave()">
                    <button type="button" class="btn-secondary" style="padding:6px 12px;font-size:12px;" onclick="LiveWallpaper.uiPresetSave()">${ic('save', 14)} ${E(t('settings.lw_pr_save', 'Şu anki ayarı kaydet'))}</button>
                </div>
            </div>

            <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.07);">
                <div data-sl="1" style="font-size:13px;color:#ddd;font-weight:600;">${ic('pause')} ${E(t('settings.lw_ap_h', 'Otomatik durdur'))}</div>
                <div style="color:#888;font-size:11.5px;margin-top:4px;line-height:1.5;">${E(t('settings.lw_ap_desc', 'Seçili koşullardan biri oluşunca animasyon durur ve son kare ekranda kalır; koşul bitince kendiliğinden devam eder. Sekme gizliyken zaten durur.'))}</div>
                ${chk('on', t('settings.lw_ap_on', 'Koşullarda otomatik durdur'), ap.on, false)}
                <div style="margin-left:22px;">
                    ${chk('saver', t('settings.lw_ap_saver', 'Enerji Tasarrufu modunda'), ap.saver, !ap.on)}
                    ${chk('motion', t('settings.lw_ap_motion', '"Animasyonları azalt" açıkken (BerkeOS ya da sistem tercihi)'), ap.motion, !ap.on)}
                    ${chk('games', t('settings.lw_ap_games', 'Bir oyun penceresi açıkken'), ap.games, !ap.on)}
                    ${chk('media', t('settings.lw_ap_media', 'Ekran kaydı / video / kamera penceresi açıkken'), ap.media, !ap.on)}
                    ${chk('battery', t('settings.lw_ap_battery', 'Pil %15 ve altında, şarjda değilken (tarayıcı pil bilgisi veriyorsa)'), ap.battery, !ap.on)}
                </div>
            </div>
        </div>`;
    },

    _rerender: function () { const sec = document.getElementById('lw-section'); if (sec) sec.outerHTML = this.renderSettings(); },
    uiMode: function (id) {
        if (this.setMode(id) === false) return;
        if (this._pmOn()) this._rerender(); else this.syncUI();
    },
    uiMusic: function (on) { this.setMusic(on); this._rerender(); },
    uiMic: async function (on) { const ok = await this.setMic(on); this._rerender(); if (on && !ok && typeof LiteUI !== 'undefined') LiteUI.notify('🎤', t('settings.lw_mic_denied', 'Mikrofon izni verilmedi.'), '⚠️', true); },
    uiHideBg: function (on) { this.setHideBg(on); this._rerender(); },
    uiOverlay: function (on) { this.setOverlay(on); this._rerender(); },
    uiOverlayOp: function (v) { const x = this.setOverlayOp(v); const el = document.getElementById('lw-ovop-v'); if (el) el.textContent = Math.round(x * 100) + '%'; },
    uiAdaptive: function (on) { this.setAdaptive(on); this._syncStatus(); },
    uiPreset: function (key) {
        const p = key.indexOf('b:') === 0 ? this.BUILTIN[key.slice(2)] : this.getPresets()[key.slice(2)];
        if (Object.prototype.hasOwnProperty.call(key.indexOf('b:') === 0 ? this.BUILTIN : this.getPresets(), key.slice(2)) && this.applyPreset(p)) this._rerender();
    },
    uiPresetSave: function () {
        const inp = document.getElementById('lw-preset-name'); const n = this.savePreset(inp ? inp.value : '');
        if (!n && typeof LiteUI !== 'undefined') LiteUI.notify('🔖', t('settings.lw_pr_fail', 'Ad boş olamaz; en fazla 12 ön tanım saklanır.'), '⚠️', true);
        this._rerender();
    },
    uiPresetDel: function (name) { this.deletePreset(name); this._rerender(); },
    uiMusicGain: function (v) { const x = this.setMusicGain(v); const el = document.getElementById('lw-mgain-v'); if (el) el.textContent = x.toFixed(1) + '×'; },
    uiPerMode: function (on) { this.setPerMode(on); this._rerender(); },
    uiSched: function (patch) { this.setSched(patch); this._rerender(); },
    syncUI: function () {
        const sec = document.getElementById('lw-section'); if (!sec) return;
        sec.querySelectorAll('[data-lw-mode]').forEach(b => {
            const on = b.getAttribute('data-lw-mode') === this.mode;
            b.style.background = on ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)';
            b.style.borderColor = on ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)';
            b.style.color = on ? '#00D4FF' : '#aaa';
        });
        const st = document.getElementById('lw-status'); if (st) st.textContent = this.statusText();
        this.syncDimUI();
    },
    syncDimUI: function () {
        const v = this.getDim(), eff = Math.round(this.effectiveDim() * 100);
        const el = document.getElementById('lw-dim-v'), r = document.getElementById('lw-dim-r');
        if (el) el.textContent = v === null ? t('settings.lw_dim_auto_v', null, { n: eff }) : v + '%';
        if (r) r.value = v === null ? eff : v;
    },
    uiSpeed: function (v) { const x = this.setSpeed(v); const el = document.getElementById('lw-speed-v'); if (el) el.textContent = x.toFixed(2).replace(/\.?0+$/, '') + '×'; },
    uiDensity: function (v) { const x = this.setDensity(v); const el = document.getElementById('lw-density-v'); if (el) el.textContent = x + '%'; },
    uiDim: function (v) { this.setDim(v); const el = document.getElementById('lw-dim-v'); if (el) el.textContent = this.getDim() + '%'; },
    uiDimAuto: function () { this.setDim(null); this.syncDimUI(); },
    uiColor: function (id) {
        this.setColor(id);
        const col = this.getColorId(), sec = document.getElementById('lw-section'); if (!sec) return;
        sec.querySelectorAll('[data-lw-color]').forEach(b => { b.style.borderColor = b.getAttribute('data-lw-color') === col ? '#fff' : 'rgba(255,255,255,0.15)'; });
        const inp = document.getElementById('lw-color-in'); if (inp) inp.style.borderColor = /^#/.test(col) ? '#fff' : 'rgba(255,255,255,0.15)';
    },
    uiAuto: function (key, on) {
        this.setAutoPause({ [key]: !!on });
        if (key === 'on') document.querySelectorAll('#lw-section [data-lw-ap]').forEach(i => { if (i.getAttribute('data-lw-ap') !== 'on') { i.disabled = !on; i.parentElement.style.color = on ? '#ccc' : '#666'; } });
        this.syncUI();
    }
});
