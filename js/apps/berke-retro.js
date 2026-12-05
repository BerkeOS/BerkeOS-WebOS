
const BerkeRetro = {
    CACHE: 'berkeretro-v1',
    LIB_KEY: 'berke_retro_lib',
    CFG_KEY: 'berke_retro_cfg',
    COIN_KEY: 'berke_retro_coin',
    DEFAULT_PATH: 'https://cdn.emulatorjs.org/stable/data/',
    MAX_ROM: 600 * 1048576,
    COIN_EVERY_S: 300,
    COIN_DAILY_MAX: 20,

    SYSTEMS: [
        ['nes', 'NES / Famicom', 'nes fds unf unif'], ['snes', 'SNES', 'sfc smc swc fig'],
        ['gb', 'Game Boy / Color', 'gb gbc'], ['gba', 'Game Boy Advance', 'gba'],
        ['n64', 'Nintendo 64', 'n64 z64 v64'], ['nds', 'Nintendo DS', 'nds'],
        ['segaMD', 'Sega Mega Drive / Genesis', 'md gen smd'], ['segaMS', 'Sega Master System', 'sms'], ['segaGG', 'Sega Game Gear', 'gg'],
        ['psx', 'PlayStation', 'cue pbp chd ecm'], ['atari2600', 'Atari 2600', 'a26'], ['atari7800', 'Atari 7800', 'a78'],
        ['lynx', 'Atari Lynx', 'lnx'], ['pce', 'PC Engine', 'pce'], ['ws', 'WonderSwan', 'ws wsc'], ['ngp', 'Neo Geo Pocket', 'ngp ngc'],
        ['dos', 'DOS (zip)', ''], ['arcade', 'Arcade (zip)', '']
    ],

    body: null, lib: [], cfg: null, hasBios: false, playing: null, frame: null, urls: [], _coinT: null, _sec: 0, msg: '',

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    fmt: function (n) { return n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },
    _k: function (k) { return '/_berkeretro/' + k; },
    guess: function (name) {
        const m = /\.([a-z0-9]+)$/i.exec(name || ''); const ext = m ? m[1].toLowerCase() : '';
        const s = ext && this.SYSTEMS.find(x => x[2].split(' ').indexOf(ext) >= 0);
        return s ? s[0] : '';
    },

    load: function () {
        try { const l = JSON.parse(localStorage.getItem(this.LIB_KEY) || '[]'); this.lib = Array.isArray(l) ? l.filter(g => g && typeof g.id === 'string' && /^[a-z0-9]{6,20}$/.test(g.id)) : []; } catch (e) { this.lib = []; }
        let c = {}; try { c = JSON.parse(localStorage.getItem(this.CFG_KEY) || '{}') || {}; } catch (e) { c = {}; }
        this.cfg = { path: typeof c.path === 'string' && c.path ? c.path : this.DEFAULT_PATH };
    },
    saveLib: function () { try { localStorage.setItem(this.LIB_KEY, JSON.stringify(this.lib)); } catch (e) {  } },
    saveCfg: function () { try { localStorage.setItem(this.CFG_KEY, JSON.stringify(this.cfg)); } catch (e) {  } },
    store: function () { return window.caches ? caches.open(this.CACHE) : Promise.reject(new Error('no-cache')); },
    putFile: async function (key, blob) { const c = await this.store(); await c.put(this._k(key), new Response(blob)); },
    getBlob: async function (key) { const c = await this.store(); const r = await c.match(this._k(key)); return r ? r.blob() : null; },

    addFiles: async function (files) {
        let skipped = 0;
        for (const f of Array.from(files || [])) {
            if (f.size > this.MAX_ROM || !f.size) { skipped++; continue; }
            const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
            try { await this.putFile('rom/' + id, f); }
            catch (e) { this.msg = tl('l.berke_retro.could_not_store_storage_may_be_full') + String(e && e.message || e); continue; }
            this.lib.push({ id, name: String(f.name).slice(0, 120), core: this.guess(f.name), size: f.size });
        }
        if (skipped) this.msg = tl('l.berke_retro.n_files_skipped_empty_or_over_600_mb', { n: skipped });
        this.saveLib(); this.renderLib();
    },
    pickGames: function () {
        const i = document.createElement('input'); i.type = 'file'; i.multiple = true;
        i.onchange = () => this.addFiles(i.files); i.click();
    },
    setCore: function (id, core) {
        const g = this.lib.find(x => x.id === id); if (!g) return;
        g.core = this.SYSTEMS.some(s => s[0] === core) ? core : ''; this.saveLib(); this.renderLib();
    },
    removeGame: async function (id) {
        this.lib = this.lib.filter(g => g.id !== id); this.saveLib();
        try { const c = await this.store(); await c.delete(this._k('rom/' + id)); } catch (e) {  }
        this.renderLib();
    },
    pickBios: function () {
        const i = document.createElement('input'); i.type = 'file';
        i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; try { await this.putFile('bios', f); this.hasBios = true; this.msg = tl('l.berke_retro.bios_stored_name', { name: f.name }); } catch (e) { this.msg = String(e && e.message || e); } this.renderLib(); };
        i.click();
    },
    removeBios: async function () { try { const c = await this.store(); await c.delete(this._k('bios')); } catch (e) {  } this.hasBios = false; this.renderLib(); },
    savePath: function (v) {
        v = String(v || '').trim();
        try { if (v) { const u = new URL(v); if (u.protocol !== 'https:') throw new Error('proto'); v = u.href.replace(/[^/]*$/, ''); if (!v.endsWith('/')) v += '/'; } else v = this.DEFAULT_PATH; }
        catch (e) { this.msg = tl('l.berke_retro.invalid_address_must_start_with_https'); this.renderLib(); return; }
        this.cfg.path = v; this.saveCfg(); this.renderLib();
    },

    play: async function (id) {
        const g = this.lib.find(x => x.id === id); if (!g || !g.core || this.playing) return;
        try { if (typeof Firewall !== 'undefined' && Firewall.isBlocked('berkeretro')) { this.msg = tl('l.berke_retro.blocked_by_the_firewall'); this.renderLib(); return; } } catch (e) {  }
        if (g.core === 'dos') {
            try {
                const blob = await this.getBlob('rom/' + id);
                if (!blob) { this.msg = tl('l.berke_retro.game_file_is_missing_from_storage_remove'); this.renderLib(); return; }
                const inst = window.LiteTabs && LiteTabs._inst && LiteTabs._inst['berkeretro'];
                if (inst) inst.select('dos');
                await LazyLoader.ensure('berkedos');
                for (let i = 0; i < 40 && !(window.BerkeDOS && BerkeDOS.body && BerkeDOS.body.querySelector('#bd-drop')); i++) await new Promise(r => setTimeout(r, 50));
                await BerkeDOS.openVfs(g.name, blob);
            } catch (e) { this.msg = String(e && e.message || e); try { this.renderLib(); } catch (x) {  } }
            return;
        }
        let romUrl, biosUrl = '';
        try {
            const blob = await this.getBlob('rom/' + id);
            if (!blob) { this.msg = tl('l.berke_retro.game_file_is_missing_from_storage_remove'); this.renderLib(); return; }
            romUrl = URL.createObjectURL(blob); this.urls.push(romUrl);
            if (this.hasBios) { const bb = await this.getBlob('bios'); if (bb) { biosUrl = URL.createObjectURL(bb); this.urls.push(biosUrl); } }
        } catch (e) { this.msg = String(e && e.message || e); this.renderLib(); return; }

        this.playing = g; this.msg = '';
        this.renderPlayer();
        const fr = this.body.querySelector('#br-frame'); this.frame = fr;
        fr.onload = () => {
            if (fr.dataset.started) return; fr.dataset.started = '1';
            try {
                const w = fr.contentWindow, d = w.document;
                w.EJS_player = '#game'; w.EJS_core = g.core; w.EJS_gameUrl = romUrl; w.EJS_gameName = g.name.replace(/\.[^.]+$/, '');
                w.EJS_pathtodata = this.cfg.path; w.EJS_startOnLoaded = true; w.EJS_color = '#00D4FF'; w.EJS_threads = !!window.crossOriginIsolated;
                if (biosUrl) w.EJS_biosUrl = biosUrl;
                const s = d.createElement('script'); s.src = this.cfg.path + 'loader.js';
                s.onerror = () => { this.msg = tl('l.berke_retro.engine_failed_to_load_address_csp_networ'); this.renderMsg(); };
                d.body.appendChild(s);
            } catch (e) { this.msg = String(e && e.message || e); this.renderMsg(); }
        };
        fr.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#game{width:100%;height:100%}</style></head><body><div id="game"></div></body></html>';
        this._sec = 0;
        this._coinT = setInterval(() => this._tickCoins(5), 5000);
    },
    _tickCoins: function (sec) {
        if (!this.playing || document.visibilityState !== 'visible') return;
        this._sec += sec;
        if (this._sec < this.COIN_EVERY_S) return;
        this._sec -= this.COIN_EVERY_S;
        const day = new Date().toISOString().slice(0, 10); let c;
        try { c = JSON.parse(localStorage.getItem(this.COIN_KEY) || '{}'); } catch (e) { c = {}; }
        if (c.day !== day) c = { day, n: 0 };
        if (c.n >= this.COIN_DAILY_MAX) return;
        c.n++; try { localStorage.setItem(this.COIN_KEY, JSON.stringify(c)); } catch (e) {  }
        try { if (typeof BerkeCoin !== 'undefined') BerkeCoin.add(1); } catch (e) {  }
    },
    stop: function () {
        if (this._coinT) { clearInterval(this._coinT); this._coinT = null; }
        if (this.frame) { try { this.frame.srcdoc = ''; this.frame.remove(); } catch (e) {  } }
        this.frame = null; this.playing = null;
        this.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {  } }); this.urls = [];
        if (this.body) this.renderLib();
    },

    render: async function (body) {
        this.body = body; this.load();
        try { this.hasBios = !!(await this.getBlob('bios')); } catch (e) { this.hasBios = false; }
        this.renderLib();
    },
    renderMsg: function () { const m = this.body && this.body.querySelector('#br-msg'); if (m) m.textContent = this.msg || ''; },
    renderPlayer: function () {
        const T = this.T.bind(this), E = this.esc.bind(this);
        this.body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%;color:#e6e9f5;font-size:13px">
            <div style="display:flex;gap:8px;align-items:center;padding:6px 10px;background:#12182b;border-bottom:1px solid rgba(255,255,255,.12)">
                <button class="lite-btn small danger" onclick="BerkeRetro.stop()">⏹ ${E(T('Kütüphane', 'Library'))}</button>
                <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🎮 ${E(this.playing.name)}</b>
                <span id="br-msg" style="color:#ffb3b3"></span></div>
            <iframe id="br-frame" style="flex:1;border:0;width:100%;background:#000" allow="autoplay; gamepad; fullscreen"></iframe></div>`;
    },
    renderLib: function () {
        if (!this.body || !this.body.isConnected) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        const rows = this.lib.map(g => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:7px 9px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.05)">
            <div style="flex:1;min-width:140px"><b>${E(g.name)}</b><div style="font-size:11.5px;opacity:.65">${E(this.fmt(g.size))}</div></div>
            <select class="lite-select" onchange="BerkeRetro.setCore('${g.id}', this.value)"><option value="">${E(T('— sistem seç —', '— pick system —'))}</option>${this.SYSTEMS.map(s => `<option value="${s[0]}" ${s[0] === g.core ? 'selected' : ''}>${E(s[1])}</option>`).join('')}</select>
            <button class="lite-btn primary small" ${g.core ? '' : 'disabled'} onclick="BerkeRetro.play('${g.id}')">▶ ${E(T('Oyna', 'Play'))}</button>
            <button class="lite-btn small danger" onclick="BerkeRetro.removeGame('${g.id}')">🗑</button></div>`).join('');
        this.body.innerHTML = `<div id="br-drop" style="height:100%;overflow:auto;box-sizing:border-box;padding:12px 14px;color:#e6e9f5;font-size:13px;line-height:1.45">
            <div style="font-weight:800;font-size:16px;margin-bottom:2px">🕹️ ${E(T('Retro Oyun Salonu', 'Retro Game Hall'))}</div>
            <div style="opacity:.75;margin-bottom:10px">${E(T('Kendi oyun dosyalarını (ROM / disk imajı) sürükle-bırak. Emülatör BerkeOS ile gelmez; ilk "Oyna"da indirilir.', 'Drag & drop your own game files (ROM / disk image). The emulator doesn’t ship with BerkeOS; it downloads on first play.'))}</div>
            <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap"><button class="lite-btn primary" onclick="BerkeRetro.pickGames()">➕ ${E(T('Oyun ekle', 'Add games'))}</button>
                <button class="lite-btn" onclick="BerkeRetro.pickBios()">💾 ${E(T('BIOS ekle (isteğe bağlı)', 'Add BIOS (optional)'))}</button>
                ${this.hasBios ? `<button class="lite-btn danger small" onclick="BerkeRetro.removeBios()">🗑 BIOS</button>` : ''}</div>
            <div id="br-msg" style="min-height:18px;color:#ffb3b3;margin-bottom:6px">${E(this.msg || '')}</div>
            ${rows || `<div style="padding:22px;text-align:center;opacity:.6;border:2px dashed rgba(255,255,255,.2);border-radius:12px">${E(T('Henüz oyun yok — dosyaları buraya bırak.', 'No games yet — drop files here.'))}</div>`}
            <div style="margin-top:12px"><div style="font-weight:700;margin-bottom:4px">${E(T('Motor adresi (EmulatorJS data klasörü)', 'Engine address (EmulatorJS data folder)'))}</div>
                <div style="display:flex;gap:6px"><input id="br-path" value="${E(this.cfg.path)}" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                <button class="lite-btn" onclick="BerkeRetro.savePath(document.getElementById('br-path').value)">${E(T('Kaydet', 'Save'))}</button></div></div>
            <div style="margin-top:10px;font-size:12px;opacity:.65">${E(T('Kayıt noktaları oyun içi EmulatorJS menüsünden (durum kaydet/yükle). Oynadığın süre için günde en fazla {n} BerkeCoin (5 dk = 1). Oyun dosyalarını yalnızca kullanma hakkın olanlardan getir.', 'Save points use the in-game EmulatorJS menu (save/load state). Play time earns up to {n} BerkeCoin per day (5 min = 1). Only add games you have the right to use.').replace('{n}', this.COIN_DAILY_MAX))}</div>
        </div>`;
        const drop = this.body.querySelector('#br-drop');
        drop.ondragover = (e) => e.preventDefault();
        drop.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.addFiles(e.dataTransfer.files); };
    },
    teardown: function () { this.stop(); this.body = null; }
};
window.BerkeRetro = BerkeRetro;
LiteApps.register('berkeretro', {
    setup: (win, body) => LiteTabs.mount(body, 'berkeretro', [
        { id: 'retro', label: '🕹️ ' + tl('l.berke_retro.retro_game_hall'),
          mount: (h) => { BerkeRetro.msg = ''; BerkeRetro.render(h); }, teardown: () => BerkeRetro.teardown() },
        { id: 'dos', label: '💾 Berke DOS',
          mount: (h) => {
              h.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;opacity:.75;">⏳</div>';
              LazyLoader.ensure('berkedos').then(() => { h.innerHTML = ''; BerkeDOS.msg = ''; BerkeDOS.render(h); })
                  .catch(() => { h.innerHTML = '<div style="padding:16px;color:#ff9a9a;">Berke DOS yüklenemedi.</div>'; });
          },
          teardown: () => { if (window.BerkeDOS && BerkeDOS.body) BerkeDOS.teardown(); } }
    ]),
    teardown: () => LiteTabs.teardown('berkeretro')
});
