
const BerkePublish = {
    PEER_LIB_URL: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js',
    MAX_FILE: 25 * 1024 * 1024,
    MAX_FILES: 2000,
    MAX_VISITORS: 15,
    MAX_REQ_PER_SEC: 120,
    GW_KEY: 'berke_pub_gateway',
    ID_KEY: 'berke_pub_id',

    body: null,
    files: new Map(),
    skipped: { hidden: 0, big: 0, over: 0 },
    peer: null, id: '', live: false, state: 'idle', err: '',
    conns: new Set(),
    stats: { req: 0, bytes: 0 },
    _tick: null, _libP: null, _idRetry: 0,

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    fmt: function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },

    MIME: {
        html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
        js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8',
        txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8', svg: 'image/svg+xml', map: 'application/json',
        png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon',
        woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
        mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm',
        pdf: 'application/pdf', wasm: 'application/wasm', webmanifest: 'application/manifest+json'
    },
    mimeOf: function (path) { const m = /\.([a-z0-9]+)$/i.exec(path); return (m && this.MIME[m[1].toLowerCase()]) || 'application/octet-stream'; },

    _add: function (items) {
        let list = items.filter(it => it && it.file && it.path);
        if (list.length > 1 || (list.length === 1 && list[0].path.indexOf('/') > 0)) {
            const first = list[0].path.split('/')[0];
            if (list.every(it => it.path.indexOf('/') > 0 && it.path.split('/')[0] === first)) list = list.map(it => ({ path: it.path.slice(first.length + 1), file: it.file }));
        }
        for (const it of list) {
            const p = it.path.replace(/\\/g, '/').replace(/^\/+/, '');
            const segs = p.split('/');
            if (!p || segs.some(s => s === '..' || s === '.' || s.charAt(0) === '.' || s === 'node_modules')) { this.skipped.hidden++; continue; }
            if (it.file.size > this.MAX_FILE) { this.skipped.big++; continue; }
            if (!this.files.has(p) && this.files.size >= this.MAX_FILES) { this.skipped.over++; continue; }
            this.files.set(p, it.file);
        }
        this.render();
    },
    clearFiles: function () {
        if (this.live) return;
        this.files = new Map(); this.skipped = { hidden: 0, big: 0, over: 0 }; this.render();
    },
    pickFolder: function () {
        if (this.live) return;
        const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true;
        i.onchange = () => this._add(Array.from(i.files).map(f => ({ path: f.webkitRelativePath || f.name, file: f })));
        i.click();
    },
    pickFiles: function () {
        if (this.live) return;
        const i = document.createElement('input'); i.type = 'file'; i.multiple = true;
        i.onchange = () => this._add(Array.from(i.files).map(f => ({ path: f.name, file: f })));
        i.click();
    },
    _readEntry: function (entry, prefix, out) {
        return new Promise((resolve) => {
            try {
                if (entry.isFile) { entry.file(f => { out.push({ path: prefix + entry.name, file: f }); resolve(); }, () => resolve()); }
                else if (entry.isDirectory) {
                    const reader = entry.createReader();
                    const step = () => reader.readEntries(async (ents) => {
                        if (!ents.length) return resolve();
                        for (const e of ents) await this._readEntry(e, prefix + entry.name + '/', out);
                        step();
                    }, () => resolve());
                    step();
                } else resolve();
            } catch (e) { resolve(); }
        });
    },
    onDrop: async function (ev) {
        ev.preventDefault();
        if (this.live) return;
        const out = [];
        const items = ev.dataTransfer && ev.dataTransfer.items ? Array.from(ev.dataTransfer.items) : [];
        const entries = items.map(it => (it.webkitGetAsEntry ? it.webkitGetAsEntry() : null)).filter(Boolean);
        if (entries.length) { for (const e of entries) await this._readEntry(e, '', out); }
        else if (ev.dataTransfer) Array.from(ev.dataTransfer.files).forEach(f => out.push({ path: f.name, file: f }));
        this._add(out);
    },

    gateway: function () { try { return localStorage.getItem(this.GW_KEY) || ''; } catch (e) { return ''; } },
    saveGateway: function (v) {
        v = String(v || '').trim();
        if (!v) { try { localStorage.removeItem(this.GW_KEY); } catch (e) {  } this.render(); return; }
        try {
            const u = new URL(v);
            if (u.protocol !== 'https:' && !(u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) throw new Error('proto');
            u.hash = '';
            localStorage.setItem(this.GW_KEY, u.href);
        } catch (e) { this.err = tl('l.berke_publish.invalid_address_enter_the_https_address'); }
        this.render();
    },
    _newId: function () {
        const a = new Uint8Array(16); crypto.getRandomValues(a);
        return 'bp-' + Array.from(a, b => 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(b % 36)).join('');
    },
    _getId: function (fresh) {
        let id = '';
        try { id = fresh ? '' : (localStorage.getItem(this.ID_KEY) || ''); } catch (e) {  }
        if (!/^bp-[a-z0-9]{16}$/.test(id)) { id = this._newId(); try { localStorage.setItem(this.ID_KEY, id); } catch (e) {  } }
        return id;
    },
    newLink: function () { if (this.live) return; try { localStorage.removeItem(this.ID_KEY); } catch (e) {  } this.id = ''; this.render(); },
    link: function () { const g = this.gateway(); return (g && this.id) ? g + '#' + this.id : ''; },

    peerConfig: function () {
        return { debug: 0, config: { iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
            { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
        ], iceCandidatePoolSize: 4 } };
    },
    loadPeerLib: function () {
        if (window.Peer) return Promise.resolve();
        if (this._libP) return this._libP;
        this._libP = new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = this.PEER_LIB_URL; sc.async = true;
            sc.onload = () => window.Peer ? resolve() : reject(new Error('Peer'));
            sc.onerror = () => reject(new Error('load'));
            document.head.appendChild(sc);
            setTimeout(() => reject(new Error('timeout')), 20000);
        }).catch(e => { this._libP = null; throw e; });
        return this._libP;
    },
    start: async function () {
        if (this.live || this.state === 'connecting' || !this.files.size) return;
        if (!this.gateway()) { this.err = tl('l.berke_publish.enter_the_visitor_page_address_first'); this.render(); return; }
        try { if (typeof Firewall !== 'undefined' && Firewall.isBlocked('berkepublish')) { this.err = tl('l.berke_publish.the_firewall_blocks_network_access_for_t'); this.render(); return; } } catch (e) {  }
        this.err = ''; this.state = 'connecting'; this.stats = { req: 0, bytes: 0 }; this.render();
        try { await this.loadPeerLib(); }
        catch (e) { this.state = 'idle'; this.err = tl('l.berke_publish.could_not_load_peerjs_network_csp'); this.render(); return; }
        const id = this._getId(false);
        let peer;
        try { peer = new window.Peer(id, this.peerConfig()); }
        catch (e) { this.state = 'idle'; this.err = String(e && e.message || e); this.render(); return; }
        this.peer = peer;
        peer.on('open', () => { if (this.peer !== peer) return; this.id = id; this.live = true; this.state = 'live'; this._idRetry = 0; this._startTick(); this.render(); });
        peer.on('connection', (c) => this.onConn(c));
        peer.on('disconnected', () => { if (!peer.destroyed && this.peer === peer) { try { peer.reconnect(); } catch (e) {  } } });
        peer.on('error', (er) => {
            if (this.peer !== peer) return;
            if (er && er.type === 'unavailable-id' && this._idRetry++ < 2) {
                try { localStorage.removeItem(this.ID_KEY); } catch (e) {  }
                this._teardownPeer(); this.state = 'idle'; this.start(); return;
            }
            if (!this.live) { this._teardownPeer(); this.state = 'idle'; this.err = tl('l.berke_publish.could_not_reach_the_signaling_server') + (er && er.type || '?'); this.render(); }
        });
    },
    _teardownPeer: function () {
        this.conns.forEach(c => { try { c.close(); } catch (e) {  } });
        this.conns.clear();
        if (this.peer) { try { this.peer.destroy(); } catch (e) {  } }
        this.peer = null; this.live = false;
        if (this._tick) { clearInterval(this._tick); this._tick = null; }
    },
    stop: function () { this._teardownPeer(); this.state = 'idle'; this.render(); },

    onConn: function (conn) {
        if (this.conns.size >= this.MAX_VISITORS) {
            conn.on('open', () => { try { conn.send({ t: 'busy' }); } catch (e) {  } setTimeout(() => { try { conn.close(); } catch (e) {  } }, 500); });
            return;
        }
        this.conns.add(conn);
        const bucket = { n: 0, t: Date.now() };
        conn.on('data', (m) => this.onData(conn, m, bucket));
        const gone = () => { this.conns.delete(conn); };
        conn.on('close', gone); conn.on('error', gone);
    },
    onData: async function (conn, m, bucket) {
        if (!m || typeof m !== 'object' || m.t !== 'get' || typeof m.id !== 'number' || !isFinite(m.id) || typeof m.path !== 'string' || m.path.length > 500) return;
        const now = Date.now();
        if (now - bucket.t > 1000) { bucket.t = now; bucket.n = 0; }
        if (++bucket.n > this.MAX_REQ_PER_SEC) return;
        const reply = (o) => { try { conn.send(Object.assign({ t: 'res', id: m.id }, o)); } catch (e) {  } };
        const found = this.resolve(m.path);
        if (!found) return reply({ status: 404 });
        try {
            const buf = await found.file.arrayBuffer();
            this.stats.req++; this.stats.bytes += buf.byteLength;
            reply({ status: 200, mime: this.mimeOf(found.path), body: buf });
        } catch (e) { reply({ status: 500 }); }
    },
    resolve: function (raw) {
        let p;
        try { p = decodeURIComponent(String(raw).split('#')[0].split('?')[0]); } catch (e) { return null; }
        p = p.replace(/\\/g, '/').replace(/^\/+/, '');
        if (p.split('/').some(s => s === '..')) return null;
        if (!p || p.endsWith('/')) p += 'index.html';
        if (this.files.has(p)) return { path: p, file: this.files.get(p) };
        if (!/\.[a-z0-9]+$/i.test(p) && this.files.has('index.html')) return { path: 'index.html', file: this.files.get('index.html') };
        return null;
    },

    render: function (body) {
        if (body) this.body = body;
        const b = this.body; if (!b || !b.isConnected) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        let total = 0; this.files.forEach(f => { total += f.size; });
        const hasIndex = this.files.has('index.html');
        const gw = this.gateway();
        const sameOrigin = gw && (() => { try { return new URL(gw).origin === location.origin; } catch (e) { return false; } })();
        const live = this.live, link = this.link();
        const skipTxt = [];
        if (this.skipped.hidden) skipTxt.push(T(this.skipped.hidden + ' gizli/node_modules dosyası atlandı', this.skipped.hidden + ' hidden/node_modules files skipped'));
        if (this.skipped.big) skipTxt.push(T(this.skipped.big + ' dosya 25 MB üstü olduğu için atlandı', this.skipped.big + ' files over 25 MB skipped'));
        if (this.skipped.over) skipTxt.push(T(this.skipped.over + ' dosya 2000 dosya sınırı yüzünden atlandı', this.skipped.over + ' files over the 2000-file limit skipped'));

        b.innerHTML = `<div style="padding:14px 16px;height:100%;overflow:auto;box-sizing:border-box;color:#e6e9f5;font-size:13px;line-height:1.45">
            <div style="font-weight:800;font-size:16px;margin-bottom:4px">📡 ${E(T('Tek tıkla P2P yayın', 'One-click P2P publish'))}</div>
            <div style="opacity:.75;margin-bottom:12px">${E(T('Klasörü seç, bağlantıyı paylaş. Sekmen açıkken ziyaretçiler siteyi doğrudan senden alır; dosyalar bir sunucuya yüklenmez.', 'Pick a folder and share the link. While your tab is open, visitors get the site straight from you; nothing is uploaded to a server.'))}</div>

            <div id="bp-drop" style="border:2px dashed rgba(255,255,255,.22);border-radius:12px;padding:16px;text-align:center;${live ? 'opacity:.6' : ''}">
                <div style="margin-bottom:8px">${this.files.size
                    ? `<b>${this.files.size}</b> ${E(T('dosya', 'files'))} · ${E(this.fmt(total))} · ${hasIndex ? '✅ index.html' : '⚠️ ' + E(T('index.html yok (ana sayfa açılmaz)', 'no index.html (home page will 404)'))}`
                    : E(T('Klasörü ya da dosyaları buraya sürükle', 'Drop a folder or files here'))}</div>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
                    <button class="lite-btn" ${live ? 'disabled' : ''} onclick="BerkePublish.pickFolder()">📁 ${E(T('Klasör seç', 'Pick folder'))}</button>
                    <button class="lite-btn" ${live ? 'disabled' : ''} onclick="BerkePublish.pickFiles()">📄 ${E(T('Dosya seç', 'Pick files'))}</button>
                    ${this.files.size ? `<button class="lite-btn" ${live ? 'disabled' : ''} onclick="BerkePublish.clearFiles()">🗑️ ${E(T('Temizle', 'Clear'))}</button>` : ''}
                </div>
                ${skipTxt.length ? `<div style="margin-top:8px;font-size:12px;opacity:.7">${E(skipTxt.join(' · '))}</div>` : ''}
            </div>

            <div style="margin-top:12px">
                <div style="font-weight:700;margin-bottom:4px">${E(T('Ziyaretçi sayfası adresi', 'Visitor page address'))}</div>
                <div style="display:flex;gap:6px">
                    <input id="bp-gw" class="lite-input" ${live ? 'disabled' : ''} placeholder="https://kullanici.github.io/berke-p2p/viewer.html" value="${E(gw)}" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                    <button class="lite-btn" ${live ? 'disabled' : ''} onclick="BerkePublish.saveGateway(document.getElementById('bp-gw').value)">${E(T('Kaydet', 'Save'))}</button>
                </div>
                <div style="font-size:12px;opacity:.7;margin-top:4px">${E(T('p2p-gateway klasörünü (viewer.html + p2p-sw.js) HTTPS destekleyen statik bir yere koy, örn. GitHub Pages.', 'Host the p2p-gateway folder (viewer.html + p2p-sw.js) on any HTTPS static host, e.g. GitHub Pages.'))}</div>
                ${sameOrigin ? `<div style="margin-top:6px;padding:8px;border-radius:8px;background:rgba(255,90,90,.15);color:#ffb3b3">⚠️ ${E(T('Bu adres BerkeOS ile aynı kaynakta: yayınlanan sitelerin JS kodu BerkeOS verilerine erişebilir. Ayrı bir adres kullan.', 'This address shares BerkeOS’s origin: published sites’ JS could reach BerkeOS data. Use a separate address.'))}</div>` : ''}
            </div>

            ${this.err ? `<div style="margin-top:10px;padding:8px;border-radius:8px;background:rgba(255,90,90,.15);color:#ffb3b3">${E(this.err)}</div>` : ''}

            <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                ${live
                    ? `<button class="lite-btn danger" onclick="BerkePublish.stop()">⏹ ${E(T('Yayını durdur', 'Stop publishing'))}</button>`
                    : `<button class="lite-btn primary" ${(!this.files.size || this.state === 'connecting') ? 'disabled' : ''} onclick="BerkePublish.start()">${this.state === 'connecting' ? '⏳ ' + E(T('Bağlanıyor…', 'Connecting…')) : '🚀 ' + E(T('Yayınla', 'Publish'))}</button>
                       <button class="lite-btn" onclick="BerkePublish.newLink()">${E(T('Yeni bağlantı', 'New link'))}</button>`}
            </div>

            ${live && link ? `<div style="margin-top:14px;padding:12px;border-radius:12px;background:rgba(61,220,132,.1);border:1px solid rgba(61,220,132,.35)">
                <div style="font-weight:700;margin-bottom:6px">🟢 ${E(T('Yayındasın', 'You are live'))}</div>
                <div style="display:flex;gap:6px"><input id="bp-link" readonly value="${E(link)}" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.3);color:#fff" onclick="this.select()">
                <button class="lite-btn primary" onclick="BerkePublish.copy(this)">${E(T('Kopyala', 'Copy'))}</button></div>
                <div style="display:flex;gap:14px;align-items:center;margin-top:10px;flex-wrap:wrap">
                    <canvas id="bp-qr"></canvas>
                    <div style="font-size:12.5px;line-height:1.7">👥 ${E(T('Bağlı ziyaretçi', 'Connected visitors'))}: <b id="bp-v">0</b><br>📨 ${E(T('Sunulan dosya', 'Files served'))}: <b id="bp-r">0</b><br>📦 ${E(T('Aktarılan', 'Transferred'))}: <b id="bp-b">0 B</b></div>
                </div>
            </div>` : ''}

            <div style="margin-top:14px;font-size:12px;opacity:.7">
                • ${E(T('Sekmen/BerkeOS açık kalmalı; pencereyi kapatırsan yayın durur.', 'Keep this tab/BerkeOS open; closing the window stops publishing.'))}<br>
                • ${E(T('Bağlantıyı bilen herkes seçtiğin dosyaları görebilir. Gizli dosyalar (. ile başlayanlar) otomatik atlanır.', 'Anyone with the link can see the files you picked. Dot-files are skipped automatically.'))}<br>
                • ${E(T('Eşzamanlı en fazla ' + this.MAX_VISITORS + ' ziyaretçi.', 'At most ' + this.MAX_VISITORS + ' concurrent visitors.'))}
            </div>
        </div>`;

        const drop = b.querySelector('#bp-drop');
        if (drop) { drop.ondragover = (e) => e.preventDefault(); drop.ondrop = (e) => this.onDrop(e); }
        if (live && link) {
            const cv = b.querySelector('#bp-qr');
            try { QRCode.draw(cv, link, { ecc: 'L', scale: 4, margin: 2 }); } catch (e) { if (cv) cv.style.display = 'none'; }
            this._update();
        }
    },
    _update: function () {
        const b = this.body; if (!b) return;
        const set = (id, v) => { const el = b.querySelector(id); if (el) el.textContent = v; };
        set('#bp-v', String(this.conns.size)); set('#bp-r', String(this.stats.req)); set('#bp-b', this.fmt(this.stats.bytes));
    },
    _startTick: function () { if (this._tick) clearInterval(this._tick); this._tick = setInterval(() => this._update(), 1000); },
    copy: function (btn) {
        const v = (this.body && this.body.querySelector('#bp-link') || {}).value || '';
        const done = () => { if (btn) { const o = btn.textContent; btn.textContent = '✓'; setTimeout(() => { btn.textContent = o; }, 1200); } };
        try { navigator.clipboard.writeText(v).then(done, () => { const i = this.body.querySelector('#bp-link'); if (i) i.select(); }); }
        catch (e) { const i = this.body.querySelector('#bp-link'); if (i) i.select(); }
    },
    teardown: function () { this._teardownPeer(); this.state = 'idle'; this.body = null; }
};
window.BerkePublish = BerkePublish;
LiteApps.register('berkepublish', {
    setup: (win, body) => LiteTabs.mount(body, 'berkepublish', [
        { id: 'publish', label: '📡 ' + tl('l.berke_publish.p2p_publish'),
          mount: (h) => { BerkePublish.err = ''; BerkePublish.render(h); }, teardown: () => BerkePublish.teardown() },
        { id: 'drop', label: '📶 BerkeDrop',
          mount: (h) => { if (typeof AirDrop !== 'undefined') AirDrop.mountEmbedded(h); else h.textContent = 'BerkeDrop yüklenemedi.'; },
          teardown: () => { const el = document.getElementById('airdrop-modal'); if (el) el.remove(); } }
    ]),
    teardown: () => LiteTabs.teardown('berkepublish')
});
