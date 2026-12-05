const BerkeFlash = {
    CACHE: 'berkeflash-v1',
    LIB_KEY: 'berke_flash_lib',
    CFG_KEY: 'berke_flash_cfg',
    DEFAULT_SRC: 'https://cdn.jsdelivr.net/npm/@ruffle-rs/ruffle/ruffle.js',
    MAX_BYTES: 200 * 1048576,

    body: null, lib: [], cfg: null, playing: null, frame: null, urls: [], msg: '',

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    fmt: function (n) { return n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },
    _k: function (id) { return '/_berkeflash/f/' + id; },
    uid: function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); },

    load: function () {
        try { const l = JSON.parse(localStorage.getItem(this.LIB_KEY) || '[]'); this.lib = Array.isArray(l) ? l.filter(g => g && typeof g.id === 'string' && /^[a-z0-9]{6,20}$/.test(g.id)) : []; } catch (e) { this.lib = []; }
        let c = {}; try { c = JSON.parse(localStorage.getItem(this.CFG_KEY) || '{}') || {}; } catch (e) { c = {}; }
        let src = this.DEFAULT_SRC; try { if (typeof c.src === 'string' && new URL(c.src).protocol === 'https:') src = c.src; } catch (e) {  }
        this.cfg = { src };
    },
    saveLib: function () { try { localStorage.setItem(this.LIB_KEY, JSON.stringify(this.lib)); } catch (e) {  } },
    saveCfg: function () { try { localStorage.setItem(this.CFG_KEY, JSON.stringify(this.cfg)); } catch (e) {  } },
    store: function () { return window.caches ? caches.open(this.CACHE) : Promise.reject(new Error('Cache Storage yok')); },
    putFile: async function (id, blob) { const c = await this.store(); await c.put(this._k(id), new Response(blob)); },
    getBlob: async function (id) { const c = await this.store(); const r = await c.match(this._k(id)); return r ? await r.blob() : null; },
    setMsg: function (m) { this.msg = m || ''; const el = this.body && this.body.querySelector('#bf-msg'); if (el) el.textContent = this.msg; },

    isSwf: function (b) {
        return b && b.length >= 4 && (b[0] === 0x46 || b[0] === 0x43 || b[0] === 0x5A) && b[1] === 0x57 && b[2] === 0x53;
    },
    addBlob: async function (blob, name) {
        if (!blob.size || blob.size > this.MAX_BYTES) { this.setMsg(this.T('Dosya boş ya da 200 MB üstü: ', 'Empty or over 200 MB: ') + name); return null; }
        const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
        if (!this.isSwf(head)) {
            let why = '';
            try {
                const t = await blob.slice(0, 300).text();
                if (/^version https:\/\/git-lfs/i.test(t)) why = this.T(' — Git LFS işaretçisi (gerçek dosya değil). GitHub sayfasında "Download raw file" ile indir.', ' — Git LFS pointer, not the real file. Use "Download raw file" on GitHub.');
                else if (/<\s*(!doctype|html|head|body)/i.test(t)) why = this.T(' — HTML sayfası inmiş (GitHub/site sayfası kaydedilmiş). Dosya sayfasında "Raw" / "Download raw file" düğmesiyle indir.', ' — an HTML page was saved instead. Use "Raw" / "Download raw file" on the file page.');
                else if (/^\s*(404|not found|\{)/i.test(t)) why = this.T(' — sunucu hata/metin döndürmüş: ', ' — server returned text: ') + t.slice(0, 60).replace(/[\r\n<>]+/g, ' ');
                else why = this.T(' — başlık baytları: ', ' — header bytes: ') + Array.from(head).map(x => x.toString(16).padStart(2, '0')).join(' ') + ' (' + blob.size + ' B)';
            } catch (e) {  }
            this.setMsg(this.T('Bu bir .swf (Flash) dosyası değil: ', 'Not a .swf (Flash) file: ') + name + why); return null;
        }
        const id = this.uid();
        try { await this.putFile(id, blob); } catch (e) { this.setMsg(this.T('Kaydedilemedi: ', 'Could not save: ') + (e && e.message || e)); return null; }
        this.lib.unshift({ id, name: String(name || 'oyun.swf').replace(/[\r\n<>]/g, '').slice(0, 120), size: blob.size, added: Date.now() }); this.saveLib();
        this.setMsg(''); this.renderLib(); return id;
    },
    addFiles: async function (files, autoRun) {
        let last = null;
        for (const f of Array.from(files || [])) { last = await this.addBlob(f, f.name) || last; }
        if (last && autoRun) this.play(last);
    },
    pickFiles: function () { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.swf,.spl'; i.onchange = () => this.addFiles(i.files, true); i.click(); },
    addUrl: async function (url) {
        let u; try { u = new URL(String(url || '').trim()); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('p'); } catch (e) { this.setMsg(this.T('Geçerli bir http(s) adresi yaz.', 'Enter a valid http(s) address.')); return; }
        const gh = u.hostname.replace(/^www\./, '');
        if (gh === 'github.com') {
            const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
            if (m) u = new URL('https://raw.githubusercontent.com/' + m[1] + '/' + m[2] + '/' + m[3]);
            else if (!/\.(swf|spl)$/i.test(u.pathname)) { this.setMsg(this.T('GitHub\'da dosyanın sayfasını aç (…/blob/…/oyun.swf) ve o adresi yapıştır.', 'Open the file page on GitHub (…/blob/…/game.swf) and paste that address.')); return; }
        } else if (gh === 'githubusercontent.com' || gh === 'raw.github.com') {
            if (u.pathname.length < 3) { this.setMsg(this.T('Adres eksik: tam dosya yolunu yapıştır (raw.githubusercontent.com/kullanıcı/repo/dal/oyun.swf).', 'Incomplete address: paste the full file path (raw.githubusercontent.com/user/repo/branch/game.swf).')); return; }
            u = new URL('https://raw.githubusercontent.com' + u.pathname + u.search);
        }
        this.setMsg(this.T('İndiriliyor…', 'Downloading…'));
        const name =decodeURIComponent((u.pathname.split('/').pop() || 'oyun.swf')) || 'oyun.swf';
        const tryFetch = async (addr) => { const r = await fetch(addr, { credentials: 'omit', cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.blob(); };
        let blob = null, err = null;
        try { blob = await tryFetch(u.href); } catch (e) { err = e; }
        if (!blob) {
            let base = 'http://localhost:3000'; try { base = (localStorage.getItem('berkeos_proxy_url') || base).replace(/\/+$/, ''); } catch (e) {  }
            try { blob = await tryFetch(base + '/p/' + u.href); } catch (e) {  }
        }
        if (!blob) { this.setMsg(this.T('İndirilemedi (sunucu izin vermiyor olabilir). Dosyayı indirip sürükle. ', 'Download failed (server may block it). Download the file and drop it here. ') + (err && err.message || '')); return; }
        const id = await this.addBlob(blob, /\.(swf|spl)$/i.test(name) ? name : name + '.swf'); if (id) this.play(id);
    },
    openVfs: async function (name, content) {
        try {
            let blob;
            if (typeof content === 'string' && /^data:/i.test(content)) blob = await (await fetch(content)).blob();
            else if (content instanceof Blob) blob = content;
            else throw new Error(this.T('Dosya içeriği okunamadı', 'Could not read file content'));
            const id = await this.addBlob(blob, name || 'oyun.swf'); if (id) this.play(id);
        } catch (e) { this.setMsg(String(e && e.message || e)); }
    },
    removeGame: async function (id) {
        this.lib = this.lib.filter(g => g.id !== id); this.saveLib();
        try { const c = await this.store(); await c.delete(this._k(id)); } catch (e) {  }
        this.renderLib();
    },

    play: async function (id) {
        const g = this.lib.find(x => x.id === id); if (!g) return;
        let blob; try { blob = await this.getBlob(id); } catch (e) { blob = null; }
        if (!blob) { this.setMsg(this.T('Dosya bulunamadı (önbellek temizlenmiş olabilir); yeniden ekle.', 'File not found (cache may have been cleared); add it again.')); return; }
        this.playing = g; this.msg = '';
        const url = URL.createObjectURL(blob); this.urls.push(url);
        this.renderPlayer(g);
        const fr = this.body.querySelector('#bf-frame'); this.frame = fr;
        fr.onload = () => {
            if (fr.dataset.started) return; fr.dataset.started = '1';
            try {
                const w = fr.contentWindow, d = w.document;
                w.RufflePlayer = w.RufflePlayer || {};
                w.addEventListener('unhandledrejection', (ev) => { this.setMsg(this.T('Motor hatası: ', 'Engine error: ') + String(ev && ev.reason && ev.reason.message || ev.reason || '?')); });
                const s = d.createElement('script'); s.src = this.cfg.src;
                s.onerror = () => this.setMsg(this.T('Ruffle yüklenemedi (internet / adres?): ', 'Ruffle failed to load (internet / address?): ') + this.cfg.src);
                s.onload = () => {
                    try {
                        if (!w.RufflePlayer || typeof w.RufflePlayer.newest !== 'function') throw new Error(this.T('Ruffle yüklendi ama API bulunamadı (sürüm?)', 'Ruffle loaded but API missing (version?)'));
                        const p = w.RufflePlayer.newest().createPlayer();
                        p.style.width = '100%'; p.style.height = '100%';
                        d.getElementById('d').appendChild(p);
                        const api = (typeof p.ruffle === 'function') ? p.ruffle() : p;
                        Promise.resolve(api.load({ url, allowScriptAccess: false, letterbox: 'on', unmuteOverlay: 'visible', autoplay: 'auto' }))
                            .then(() => this.setMsg('')).catch((e) => this.setMsg(this.T('Dosya açılamadı: ', 'Could not open file: ') + (e && e.message || e)));
                    } catch (e) { this.setMsg(String(e && e.message || e)); }
                };
                d.body.appendChild(s);
                this.setMsg(this.T('Motor indiriliyor… (ilk seferde birkaç saniye)', 'Downloading engine… (a few seconds the first time)'));
            } catch (e) { this.setMsg(String(e && e.message || e)); }
        };
        fr.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#d{width:100%;height:100%}</style></head><body><div id="d"></div></body></html>';
    },
    stop: function () {
        if (this.frame) { try { this.frame.srcdoc = ''; this.frame.remove(); } catch (e) {  } }
        this.frame = null; this.playing = null;
        this.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {  } }); this.urls = [];
        if (this.body) this.renderLib();
    },
    fullscreen: function () { try { if (this.frame && this.frame.requestFullscreen) this.frame.requestFullscreen(); } catch (e) {  } },
    savePath: function (v) {
        try { const u = new URL(String(v || '').trim() || this.DEFAULT_SRC); if (u.protocol !== 'https:') throw new Error('p'); this.cfg.src = u.href; this.saveCfg(); this.setMsg(this.T('Kaydedildi.', 'Saved.')); }
        catch (e) { this.setMsg(this.T('Adres https:// ile başlamalı.', 'Address must start with https://')); }
    },

    render: function (body) { this.body = body; this.load(); this.renderLib(); },
    renderPlayer: function (g) {
        const T = this.T.bind(this), E = this.esc.bind(this);
        this.body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%;color:#e6e9f5;font-size:13px">
            <div style="display:flex;gap:8px;align-items:center;padding:6px 10px;background:#12182b;border-bottom:1px solid rgba(255,255,255,.12)">
                <button class="lite-btn small danger" onclick="BerkeFlash.stop()">⏹ ${E(T('Kütüphane', 'Library'))}</button>
                <button class="lite-btn small" onclick="BerkeFlash.fullscreen()">⛶</button>
                <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">⚡ ${E(g.name)}</b>
                <span id="bf-msg" style="color:#ffd9a3;max-width:50%;font-size:12px"></span></div>
            <iframe id="bf-frame" style="flex:1;border:0;width:100%;background:#000" allow="autoplay; gamepad; fullscreen; clipboard-write"></iframe></div>`;
    },
    renderLib: function () {
        if (!this.body || !this.body.isConnected) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        const rows = this.lib.map(g => `<div style="display:flex;gap:6px;align-items:center;padding:7px 9px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.05)">
            <div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(g.name)}</b><div style="font-size:11.5px;opacity:.65">${E(this.fmt(g.size))}</div></div>
            <button class="lite-btn primary small" onclick="BerkeFlash.play('${g.id}')">▶ ${E(T('Oyna', 'Play'))}</button>
            <button class="lite-btn small danger" onclick="BerkeFlash.removeGame('${g.id}')">🗑</button></div>`).join('');
        this.body.innerHTML = `<div id="bf-drop" style="height:100%;overflow:auto;box-sizing:border-box;padding:14px;color:#e6e9f5;font-size:13px">
            <div style="font-size:17px;font-weight:700;margin-bottom:4px">⚡ Berke Flash</div>
            <div style="opacity:.75;margin-bottom:10px">${E(T('.swf dosyasını sürükle-bırak ya da link yapıştır. Flash motoru (Ruffle) BerkeOS ile gelmez; ilk "Oyna"da indirilir.', 'Drop a .swf file or paste a link. The Flash engine (Ruffle) doesn’t ship with BerkeOS; it is downloaded on first play.'))}</div>
            <div style="display:flex;gap:6px;margin-bottom:6px"><input id="bf-url" placeholder="https://…/oyun.swf" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                <button class="lite-btn primary" onclick="BerkeFlash.addUrl(document.getElementById('bf-url').value)">⬇ ${E(T('Ekle', 'Add'))}</button>
                <button class="lite-btn" onclick="BerkeFlash.pickFiles()">➕ ${E(T('Dosya', 'File'))}</button></div>
            <div id="bf-msg" style="min-height:18px;color:#ffd9a3;margin-bottom:6px">${E(this.msg || '')}</div>
            ${rows || `<div style="padding:22px;text-align:center;opacity:.6;border:2px dashed rgba(255,255,255,.2);border-radius:12px">${E(T('Henüz oyun yok — .swf dosyalarını buraya bırak.', 'No games yet — drop .swf files here.'))}</div>`}
            <div style="margin-top:12px"><div style="font-weight:700;margin-bottom:4px">${E(T('Motor adresi (Ruffle ruffle.js)', 'Engine address (Ruffle ruffle.js)'))}</div>
                <div style="display:flex;gap:6px"><input id="bf-path" value="${E(this.cfg.src)}" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                <button class="lite-btn" onclick="BerkeFlash.savePath(document.getElementById('bf-path').value)">${E(T('Kaydet', 'Save'))}</button></div></div>
            <div style="margin-top:10px;font-size:12px;opacity:.65">${E(T('Ruffle çoğu eski (AS1/AS2) oyunu çalıştırır; bazı AS3 oyunları hatalı olabilir. Oyun dosyalarını hakkın olan kaynaklardan getir.', 'Ruffle runs most older (AS1/AS2) games; some AS3 games may glitch. Only use files you have the right to use.'))}</div>
        </div>`;
        const drop = this.body.querySelector('#bf-drop');
        drop.ondragover = (e) => e.preventDefault();
        drop.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.addFiles(e.dataTransfer.files, true); };
    },
    teardown: function () { this.stop(); this.body = null; }
};
window.BerkeFlash = BerkeFlash;
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('berkeflash', { setup: (win, body) => { BerkeFlash.msg = ''; BerkeFlash.render(body); }, teardown: () => BerkeFlash.teardown() });
}
