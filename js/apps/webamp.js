
const Webamp = {
    BANDS: [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000],
    PRESETS: {
        flat:      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        rock:      [5, 3, -3, -5, -2, 2, 5, 7, 7, 7],
        pop:       [-1, 3, 5, 5, 3, 0, -1, -1, -1, -1],
        bass:      [8, 7, 5, 2, 0, 0, 0, 0, 0, 0],
        treble:    [0, 0, 0, 0, 0, 2, 4, 6, 8, 9],
        classical: [0, 0, 0, 0, 0, 0, -4, -4, -4, -6],
        vocal:     [-3, -2, 0, 3, 5, 5, 3, 1, 0, -2]
    },
    SKINS: { classic: ['#00e000', '#2d3149', '#181a29'], ocean: ['#3fd9ff', '#223a4d', '#0f1c28'], amber: ['#ffb300', '#4a3a24', '#221a0f'], pink: ['#ff6fb5', '#4a2a42', '#22121f'] },
    _K: 'webamp_cfg',

    host: null, audio: null, ctx: null, g: null,
    list: [], idx: -1, _raf: null, _seeking: false, _remain: false, _vizMode: 'bars',
    _peaks: [], _urls: [], _onKey: null,
    cfg: null,

    _defaults: function () {
        return { vol: 80, bal: 0, pre: 0, eqOn: true, eq: this.PRESETS.flat.slice(), shuffle: false, repeat: false, skin: 'classic', scale: 1.5, showEq: false, showPl: true };
    },
    _save: function () { LiteStore.set(this._K, this.cfg); },

    _t: function (s) { return LiteUI.esc(s); },
    _fmt: function (s) {
        if (!isFinite(s) || s < 0) s = 0;
        const m = Math.floor(s / 60), r = Math.floor(s % 60);
        return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    },
    _$: function (sel) { return this.host ? this.host.querySelector(sel) : null; },
    _title: function (tr) { return String(tr.name || '').replace(/\.[^.]+$/, ''); },

    render: function (body) {
        this.teardown();
        this.cfg = Object.assign(this._defaults(), LiteStore.get(this._K, {}));
        if (!Array.isArray(this.cfg.eq) || this.cfg.eq.length !== 10) this.cfg.eq = this.PRESETS.flat.slice();
        this.host = body;
        body.style.overflow = 'auto';
        const T = (k) => this._t(tl(k));
        body.innerHTML = `
        <div class="wa-root" tabindex="0">
          <div class="wa-stack">
            <div class="wa-win wa-main">
              <div class="wa-tb"><span class="wa-grip"></span><span class="wa-tbt">BERKEAMP</span><span class="wa-grip"></span>
                <button class="wa-tbtn" data-a="skin" title="${T('l.webamp.skin')}">◐</button>
                <button class="wa-tbtn" data-a="scale" title="${T('l.webamp.size')}">⤢</button></div>
              <div class="wa-top">
                <div class="wa-lcd">
                  <div class="wa-time" id="wa-time" title="${T('l.webamp.toggle_remaining')}">00:00</div>
                  <canvas id="wa-vis" width="76" height="16" title="${T('l.webamp.spectrum_scope')}"></canvas>
                </div>
                <div class="wa-info">
                  <div class="wa-marq"><span id="wa-title">${T('l.webamp.berkeamp_ready')}</span></div>
                  <div class="wa-meta"><span id="wa-kbps"></span><span id="wa-khz"></span><span id="wa-st" class="wa-on">STEREO</span></div>
                  <div class="wa-sl"><input type="range" id="wa-vol" min="0" max="100" title="${T('l.webamp.volume')}"><input type="range" id="wa-bal" min="-100" max="100" title="${T('l.webamp.balance')}"></div>
                </div>
              </div>
              <input type="range" id="wa-seek" min="0" max="1000" value="0">
              <div class="wa-ctl">
                <button data-a="prev" title="Z">⏮</button><button data-a="play" title="X">▶</button><button data-a="pause" title="C">⏸</button><button data-a="stop" title="V">⏹</button><button data-a="next" title="B">⏭</button><button data-a="open" title="${T('l.webamp.add_files')}">⏏</button>
                <span class="wa-sp"></span>
                <button data-a="shuffle" id="wa-shuf" class="wa-tg" title="${T('l.webamp.shuffle')}">SHUF</button><button data-a="repeat" id="wa-rep" class="wa-tg" title="${T('l.webamp.repeat')}">REP</button>
                <button data-a="eq" id="wa-beq" class="wa-tg">EQ</button><button data-a="pl" id="wa-bpl" class="wa-tg">PL</button>
              </div>
            </div>
            <div class="wa-win wa-eq" id="wa-eqwin">
              <div class="wa-tb"><span class="wa-grip"></span><span class="wa-tbt">EQUALIZER</span><span class="wa-grip"></span></div>
              <div class="wa-eqtop">
                <button class="wa-tg" id="wa-eqon" data-a="eqon">ON</button>
                <select id="wa-pre">${Object.keys(this.PRESETS).map(k => `<option value="${k}">${k}</option>`).join('')}<option value="">custom</option></select>
              </div>
              <div class="wa-bands">
                <div class="wa-band"><input type="range" class="wa-v" id="wa-pream" min="-12" max="12" step="0.5"><i>PRE</i></div>
                ${this.BANDS.map((f, i) => `<div class="wa-band"><input type="range" class="wa-v" data-b="${i}" min="-12" max="12" step="0.5"><i>${f >= 1000 ? (f / 1000) + 'K' : f}</i></div>`).join('')}
              </div>
            </div>
            <div class="wa-win wa-pl" id="wa-plwin">
              <div class="wa-tb"><span class="wa-grip"></span><span class="wa-tbt">PLAYLIST</span><span class="wa-grip"></span></div>
              <div class="wa-list" id="wa-list"></div>
              <div class="wa-plbar">
                <button data-a="open">+ ${T('l.webamp.file')}</button><button data-a="folder">+ ${T('l.webamp.folder')}</button><button data-a="vfs">+ BerkeOS</button><button data-a="tomusic" title="${T('l.webamp.send_list_to_berke_music')}">→ ${T('l.webamp.music')}</button>
                <span class="wa-sp"></span><button data-a="clear">${T('l.webamp.clear')}</button><span id="wa-tot" class="wa-tot"></span>
              </div>
            </div>
          </div>
          <input type="file" id="wa-f1" accept="audio/*,.mp3,.wav,.m4a,.flac,.aac,.ogg,.weba" multiple hidden>
          <input type="file" id="wa-f2" accept="audio/*" webkitdirectory multiple hidden>
          <div class="wa-drop">${T('l.webamp.drop_music_files_here')}</div>
        </div>`;
        const root = this._$('.wa-root');
        this.audio = new Audio();
        if (window.MusicBridge) MusicBridge.watch(this.audio, 'amp');
        this.audio.preload = 'auto';
        this._bind(root);
        this._applySkin();
        this._applyScale();
        this._syncUI();
        this._renderList();
        this._loop();
        try { LiteUI.notify; } catch (e) {}
    },

    _bind: function (root) {
        const a = this.audio, c = this.cfg;
        root.addEventListener('click', (e) => {
            const b = e.target.closest('[data-a]');
            if (b) this.act(b.dataset.a);
            if (e.target.id === 'wa-time') { this._remain = !this._remain; this._tick(); }
            if (e.target.id === 'wa-vis') { this._vizMode = this._vizMode === 'bars' ? 'scope' : 'bars'; }
            const row = e.target.closest('[data-i]');
            if (row && e.target.closest('.wa-x')) { this.remove(+row.dataset.i); }
        });
        root.addEventListener('dblclick', (e) => {
            const row = e.target.closest('.wa-row');
            if (row && !e.target.closest('.wa-x')) this.play(+row.dataset.i);
        });
        const vol = this._$('#wa-vol'), bal = this._$('#wa-bal'), seek = this._$('#wa-seek'), pre = this._$('#wa-pream');
        vol.value = c.vol; bal.value = c.bal; pre.value = c.pre;
        vol.oninput = () => { c.vol = +vol.value; a.volume = c.vol / 100; this._save(); };
        bal.oninput = () => { c.bal = +bal.value; this._applyBal(); this._save(); };
        bal.ondblclick = () => { bal.value = 0; bal.oninput(); };
        a.volume = c.vol / 100;
        seek.onmousedown = seek.ontouchstart = () => { this._seeking = true; };
        seek.oninput = () => { if (isFinite(a.duration)) { a.currentTime = a.duration * (+seek.value / 1000); this._tick(true); } };
        seek.onchange = seek.onmouseup = seek.ontouchend = () => { this._seeking = false; };
        root.querySelectorAll('.wa-v[data-b]').forEach(el => {
            el.value = c.eq[+el.dataset.b];
            el.oninput = () => { c.eq[+el.dataset.b] = +el.value; this._applyEq(); this._$('#wa-pre').value = ''; this._save(); };
        });
        pre.oninput = () => { c.pre = +pre.value; this._applyEq(); this._save(); };
        this._$('#wa-pre').onchange = (e) => {
            const p = this.PRESETS[e.target.value]; if (!p) return;
            c.eq = p.slice();
            root.querySelectorAll('.wa-v[data-b]').forEach(el => { el.value = c.eq[+el.dataset.b]; });
            this._applyEq(); this._save();
        };
        this._$('#wa-f1').onchange = (e) => { this.addFiles(e.target.files); e.target.value = ''; };
        this._$('#wa-f2').onchange = (e) => { this.addFiles(e.target.files); e.target.value = ''; };
        a.addEventListener('timeupdate', () => this._tick());
        a.addEventListener('loadedmetadata', () => { this._meta(); this._tick(); const t = this.list[this.idx]; if (t && isFinite(a.duration)) { t.dur = a.duration; this._renderList(); } });
        a.addEventListener('ended', () => this.next(true));
        a.addEventListener('play', () => { this._syncUI(); this._mediaSession(); });
        a.addEventListener('pause', () => this._syncUI());
        a.addEventListener('error', () => { const t = this.list[this.idx]; if (t) { LiteUI.notify('🎧', tl('l.webamp.cannot_play') + t.name, '⚠️', true); } });
        let dc = 0;
        const dz = this._$('.wa-drop');
        root.addEventListener('dragenter', (e) => { e.preventDefault(); dc++; dz.classList.add('on'); });
        root.addEventListener('dragleave', () => { dc = Math.max(0, dc - 1); if (!dc) dz.classList.remove('on'); });
        root.addEventListener('dragover', (e) => e.preventDefault());
        root.addEventListener('drop', (e) => { e.preventDefault(); dc = 0; dz.classList.remove('on'); if (e.dataTransfer && e.dataTransfer.files.length) this.addFiles(e.dataTransfer.files); });
        this._onKey = (e) => {
            if (!this.host || !this.host.isConnected) return;
            const win = this.host.closest('.window');
            if (!win || !win.classList.contains('active')) return;
            if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || '')) && e.target.type !== 'range') return;
            const k = e.key.toLowerCase();
            if (k === 'z') this.prev(); else if (k === 'x') this.act('play'); else if (k === 'c') this.act('pause'); else if (k === 'v') this.stop(); else if (k === 'b') this.next();
            else if (k === ' ') { e.preventDefault(); this.act(a.paused ? 'play' : 'pause'); }
            else if (k === 'arrowright' && e.target.type !== 'range') a.currentTime = Math.min(a.duration || 0, a.currentTime + 5);
            else if (k === 'arrowleft' && e.target.type !== 'range') a.currentTime = Math.max(0, a.currentTime - 5);
            else return;
        };
        document.addEventListener('keydown', this._onKey);
    },

    act: function (what) {
        const c = this.cfg, a = this.audio;
        switch (what) {
            case 'play': if (a.src && this.idx >= 0) { this._ensureGraph(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); a.play().catch(() => {}); } else if (this.list.length) this.play(0); else this._$('#wa-f1').click(); break;
            case 'pause': if (!a.paused) a.pause(); else if (a.src) a.play().catch(() => {}); break;
            case 'stop': this.stop(); break;
            case 'prev': this.prev(); break;
            case 'next': this.next(); break;
            case 'open': this._$('#wa-f1').click(); break;
            case 'folder': this._$('#wa-f2').click(); break;
            case 'vfs': this.addFromVfs(); break;
            case 'tomusic': if (window.MusicBridge) MusicBridge.toMusic(); break;
            case 'clear': this.clear(); break;
            case 'shuffle': c.shuffle = !c.shuffle; this._save(); this._syncUI(); break;
            case 'repeat': c.repeat = !c.repeat; this._save(); this._syncUI(); break;
            case 'eq': c.showEq = !c.showEq; this._save(); this._syncUI(); break;
            case 'pl': c.showPl = !c.showPl; this._save(); this._syncUI(); break;
            case 'eqon': c.eqOn = !c.eqOn; this._applyEq(); this._save(); this._syncUI(); break;
            case 'skin': { const k = Object.keys(this.SKINS); c.skin = k[(k.indexOf(c.skin) + 1) % k.length]; this._applySkin(); this._save(); break; }
            case 'scale': { const s = [1, 1.5, 2]; c.scale = s[(s.indexOf(c.scale) + 1) % s.length]; this._applyScale(); this._save(); break; }
        }
    },

    addFiles: function (files) {
        const ok = Array.from(files || []).filter(f => (f.type && f.type.indexOf('audio/') === 0) || /\.(mp3|wav|m4a|flac|aac|ogg|weba|opus)$/i.test(f.name));
        if (!ok.length) { LiteUI.notify('🎧', tl('l.webamp.no_audio_files_found'), '⚠️', true); return; }
        ok.sort((x, y) => (x.webkitRelativePath || x.name).localeCompare(y.webkitRelativePath || y.name, undefined, { numeric: true }));
        const first = this.list.length;
        ok.forEach(f => { const url = URL.createObjectURL(f); this._urls.push(url); this.list.push({ name: f.name, url, dur: null, size: f.size }); });
        this._renderList();
        this._scanDurations(first);
        if (this.idx < 0) this.play(first);
    },

    addFromVfs: function () {
        const found = [];
        const walk = (node, path) => {
            if (!node || !node.children || found.length >= 200) return;
            Object.keys(node.children).forEach(name => {
                const n = node.children[name];
                if (!n) return;
                if (n.type === 'file') {
                    if (typeof isAudioFile === 'function' && isAudioFile(name) && typeof n.content === 'string' && n.content.indexOf('data:') === 0) found.push({ name, url: n.content, dur: null, vfs: path.concat(name).join('/') });
                } else walk(n, path.concat(name));
            });
        };
        try { walk(VirtualFS.root, []); } catch (e) {}
        if (!found.length) { LiteUI.notify('🎧', tl('l.webamp.no_playable_audio_in_berkeos_files'), 'ℹ️', true); return; }
        const first = this.list.length;
        found.forEach(f => this.list.push(f));
        this._renderList(); this._scanDurations(first);
        if (this.idx < 0) this.play(first);
        LiteUI.notify('🎧', found.length + ' ' + tl('l.webamp.tracks_added'), '🎧', true);
    },

    _scanDurations: function (from) {
        this.list.slice(from).forEach(t => {
            if (t.dur != null) return;
            const m = new Audio(); m.preload = 'metadata'; m.src = t.url;
            m.onloadedmetadata = () => { if (isFinite(m.duration)) { t.dur = m.duration; this._renderList(); } m.src = ''; };
            m.onerror = () => { t.dur = 0; };
        });
    },

    play: function (i) {
        const t = this.list[i]; if (!t) return;
        this.idx = i;
        this._ensureGraph();
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        this.audio.src = t.url;
        this.audio.play().catch(() => {});
        const ti = this._$('#wa-title');
        if (ti) { ti.textContent = (i + 1) + '. ' + this._title(t) + (t.dur ? ' (' + this._fmt(t.dur) + ')' : '') + '  ***  '; this._marq(); }
        this._renderList();
    },
    stop: function () { const a = this.audio; a.pause(); try { a.currentTime = 0; } catch (e) {} this._tick(true); this._syncUI(); },
    prev: function () { if (!this.list.length) return; if (this.audio.currentTime > 3) { this.audio.currentTime = 0; return; } this.play((this.idx - 1 + this.list.length) % this.list.length); },
    next: function (auto) {
        const n = this.list.length; if (!n) return;
        let i;
        if (this.cfg.shuffle && n > 1) { do { i = Math.floor(Math.random() * n); } while (i === this.idx); }
        else { i = this.idx + 1; if (i >= n) { if (this.cfg.repeat || !auto) i = 0; else { this.stop(); return; } } }
        this.play(i);
    },
    remove: function (i) {
        const t = this.list[i]; if (!t) return;
        if (t.url && t.url.indexOf('blob:') === 0) { try { URL.revokeObjectURL(t.url); } catch (e) {} }
        this.list.splice(i, 1);
        if (i === this.idx) { this.audio.pause(); this.audio.removeAttribute('src'); this.idx = -1; const ti = this._$('#wa-title'); if (ti) ti.textContent = '—'; }
        else if (i < this.idx) this.idx--;
        this._renderList(); this._syncUI();
    },
    clear: function () {
        this.audio.pause(); this.audio.removeAttribute('src');
        this._urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} }); this._urls = [];
        this.list = []; this.idx = -1;
        const ti = this._$('#wa-title'); if (ti) ti.textContent = '—';
        this._renderList(); this._syncUI(); this._tick(true);
    },

    _ensureGraph: function () {
        if (this.g) return true;
        try {
            const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
            const ctx = new AC(); this.ctx = ctx;
            const src = ctx.createMediaElementSource(this.audio);
            const pre = ctx.createGain();
            const filters = this.BANDS.map((f, i) => { const b = ctx.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : (i === 9 ? 'highshelf' : 'peaking'); b.frequency.value = f; b.Q.value = 1.1; return b; });
            const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
            const an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = 0.7;
            let n = src; n.connect(pre); n = pre;
            filters.forEach(f => { n.connect(f); n = f; });
            if (pan) { n.connect(pan); n = pan; }
            n.connect(an); an.connect(ctx.destination);
            this.g = { src, pre, filters, pan, an, freq: new Uint8Array(an.frequencyBinCount), wave: new Uint8Array(an.fftSize) };
            this._applyEq(); this._applyBal();
            const khz = this._$('#wa-khz'); if (khz) khz.textContent = Math.round(ctx.sampleRate / 1000) + 'kHz';
            return true;
        } catch (e) { console.error('Webamp ses grafiği kurulamadı:', e); this.g = null; return false; }
    },
    _applyEq: function () {
        if (!this.g) return;
        const c = this.cfg, on = c.eqOn;
        this.g.filters.forEach((f, i) => { f.gain.value = on ? c.eq[i] : 0; });
        this.g.pre.gain.value = on ? Math.pow(10, c.pre / 20) : 1;
    },
    _applyBal: function () { if (this.g && this.g.pan) this.g.pan.pan.value = this.cfg.bal / 100; },

    _syncUI: function () {
        if (!this.host) return;
        const c = this.cfg, a = this.audio;
        const set = (id, on) => { const e = this._$(id); if (e) e.classList.toggle('wa-on', !!on); };
        set('#wa-shuf', c.shuffle); set('#wa-rep', c.repeat); set('#wa-beq', c.showEq); set('#wa-bpl', c.showPl); set('#wa-eqon', c.eqOn);
        const eq = this._$('#wa-eqwin'), pl = this._$('#wa-plwin');
        if (eq) eq.style.display = c.showEq ? '' : 'none';
        if (pl) pl.style.display = c.showPl ? '' : 'none';
        const root = this._$('.wa-root'); if (root) root.classList.toggle('wa-playing', !!(a && !a.paused));
    },
    _applySkin: function () {
        const s = this.SKINS[this.cfg.skin] || this.SKINS.classic, r = this._$('.wa-root'); if (!r) return;
        r.style.setProperty('--wa-hi', s[0]); r.style.setProperty('--wa-bg1', s[1]); r.style.setProperty('--wa-bg2', s[2]);
    },
    _applyScale: function () { const st = this._$('.wa-stack'); if (st) st.style.zoom = this.cfg.scale; },
    _marq: function () {
        const t = this._$('#wa-title'), box = this._$('.wa-marq'); if (!t || !box) return;
        t.classList.remove('wa-scroll');
        requestAnimationFrame(() => { if (t.scrollWidth > box.clientWidth) { t.style.setProperty('--wa-d', Math.max(8, t.scrollWidth / 28) + 's'); t.classList.add('wa-scroll'); } });
    },
    _meta: function () {
        const t = this.list[this.idx], k = this._$('#wa-kbps'); if (!k) return;
        if (t && t.size && this.audio.duration) k.textContent = '~' + Math.round(t.size * 8 / this.audio.duration / 1000) + 'kbps'; else k.textContent = '';
    },
    _tick: function (force) {
        if (!this.host) return;
        const a = this.audio, d = a.duration, cur = a.currentTime || 0;
        const tm = this._$('#wa-time'); if (tm) tm.textContent = (this._remain && isFinite(d) ? '-' + this._fmt(d - cur) : this._fmt(cur));
        const sk = this._$('#wa-seek'); if (sk && !this._seeking) sk.value = isFinite(d) && d > 0 ? Math.round(cur / d * 1000) : 0;
    },
    _renderList: function () {
        const box = this._$('#wa-list'); if (!box) return;
        const E = LiteUI.esc;
        box.innerHTML = this.list.length ? this.list.map((t, i) => `<div class="wa-row${i === this.idx ? ' cur' : ''}" data-i="${i}"><span class="wa-n">${i + 1}.</span><span class="wa-nm">${E(this._title(t))}</span><span class="wa-d">${t.dur ? this._fmt(t.dur) : ''}</span><span class="wa-x" title="${E(tl('l.berkestudio.remove_3'))}">×</span></div>`).join('')
            : `<div class="wa-empty">${E(tl('l.webamp.empty_add_files_with_or_drag_them_he'))}</div>`;
        const tot = this._$('#wa-tot'); if (tot) { const s = this.list.reduce((x, t) => x + (t.dur || 0), 0); tot.textContent = this.list.length ? this.list.length + ' · ' + this._fmt(s) : ''; }
        const cur = box.querySelector('.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    },

    _loop: function () {
        const cv = this._$('#wa-vis'); if (!cv) return;
        const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
        const hi = () => getComputedStyle(this._$('.wa-root')).getPropertyValue('--wa-hi').trim() || '#0f0';
        let col = hi(), n = 0;
        const draw = () => {
            this._raf = requestAnimationFrame(draw);
            if (document.hidden || !this.host || !this.host.isConnected) return;
            if (++n % 90 === 0) col = hi();
            ctx.clearRect(0, 0, W, H);
            const g = this.g, playing = g && !this.audio.paused;
            if (this._vizMode === 'scope') {
                ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
                if (playing) { g.an.getByteTimeDomainData(g.wave); for (let x = 0; x < W; x++) { const v = g.wave[Math.floor(x / W * g.wave.length)] / 255; const y = v * (H - 1); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
                else { ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); }
                ctx.stroke(); return;
            }
            const bars = 19;
            if (playing) g.an.getByteFrequencyData(g.freq);
            for (let b = 0; b < bars; b++) {
                let v = 0;
                if (playing) {
                    const lo = Math.floor(Math.pow(b / bars, 2) * 90) + 1, hiI = Math.max(lo + 1, Math.floor(Math.pow((b + 1) / bars, 2) * 90) + 1);
                    let m = 0; for (let k = lo; k < hiI && k < g.freq.length; k++) m = Math.max(m, g.freq[k]);
                    v = m / 255;
                }
                const h = Math.round(v * H);
                this._peaks[b] = Math.max(h, (this._peaks[b] || 0) - 0.4);
                const grad = ctx.createLinearGradient(0, H, 0, 0); grad.addColorStop(0, col); grad.addColorStop(0.7, '#e6e600'); grad.addColorStop(1, '#ff3b3b');
                ctx.fillStyle = grad; ctx.fillRect(b * 4, H - h, 3, h);
                ctx.fillStyle = '#d8d8d8'; ctx.fillRect(b * 4, Math.max(0, H - Math.round(this._peaks[b]) - 1), 3, 1);
            }
        };
        draw();
    },

    _mediaSession: function () {
        if (!('mediaSession' in navigator)) return;
        const t = this.list[this.idx], ms = navigator.mediaSession;
        try { if (t) ms.metadata = new MediaMetadata({ title: this._title(t), artist: 'BerkeAmp', album: 'BerkeOS' }); } catch (e) {}
        const set = (k, fn) => { try { ms.setActionHandler(k, fn); } catch (e) {} };
        set('play', () => this.act('play')); set('pause', () => this.act('pause')); set('previoustrack', () => this.prev()); set('nexttrack', () => this.next());
    },

    teardown: function () {
        if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
        if (this._onKey) { document.removeEventListener('keydown', this._onKey); this._onKey = null; }
        if (this.audio) { try { this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); } catch (e) {} }
        this._urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} }); this._urls = [];
        if (this.ctx) { try { this.ctx.close(); } catch (e) {} }
        if ('mediaSession' in navigator) { ['play', 'pause', 'previoustrack', 'nexttrack'].forEach(k => { try { navigator.mediaSession.setActionHandler(k, null); } catch (e) {} }); }
        this.audio = null; this.ctx = null; this.g = null; this.host = null; this.list = []; this.idx = -1; this._peaks = [];
    }
};
window.Webamp = Webamp;
LiteApps.register('webamp', { setup: (win, body) => Webamp.render(body), teardown: () => Webamp.teardown() });
