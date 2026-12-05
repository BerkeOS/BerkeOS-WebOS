
const BerkeDosZip = {
    _t: null,
    crc32: function (b) {
        if (!this._t) { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } this._t = t; }
        let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = this._t[(c ^ b[i]) & 255] ^ (c >>> 8);
        return (c ^ 0xFFFFFFFF) >>> 0;
    },
    isZip: function (b) { return b && b.length > 22 && b[0] === 0x50 && b[1] === 0x4B; },
    list: function (b) {
        const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = -1;
        for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) { if (v.getUint32(i, true) === 0x06054b50) { p = i; break; } }
        if (p < 0) throw new Error('ZIP bitiş kaydı bulunamadı (bozuk ya da zip değil)');
        const count = v.getUint16(p + 10, true), cdOff = v.getUint32(p + 16, true);
        if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw new Error('ZIP64 desteklenmiyor');
        const dec = new TextDecoder('utf-8'); const entries = []; let q = cdOff;
        for (let i = 0; i < count; i++) {
            if (q + 46 > b.length || v.getUint32(q, true) !== 0x02014b50) throw new Error('ZIP merkezi dizini bozuk');
            const flags = v.getUint16(q + 8, true);
            const nl = v.getUint16(q + 28, true), el = v.getUint16(q + 30, true), cl = v.getUint16(q + 32, true), lho = v.getUint32(q + 42, true);
            if (flags & 1) throw new Error('Şifreli ZIP desteklenmiyor');
            entries.push({ name: dec.decode(b.subarray(q + 46, q + 46 + nl)).replace(/\\/g, '/'), lho, cdPos: q, cdLen: 46 + nl + el + cl });
            q += 46 + nl + el + cl;
        }
        return { entries, cdOff };
    },
    _new: function (name, data, off) {
        const nb = new TextEncoder().encode(name), crc = this.crc32(data);
        const loc = new Uint8Array(30 + nb.length), lv = new DataView(loc.buffer);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x800, true); lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true); lv.setUint16(12, 33, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
        lv.setUint16(26, nb.length, true); lv.setUint16(28, 0, true); loc.set(nb, 30);
        const cd = new Uint8Array(46 + nb.length), cv = new DataView(cd.buffer);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true); cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true); cv.setUint16(14, 33, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
        cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true); cd.set(nb, 46);
        return { chunk: this._cat([loc, data]), cd };
    },
    _cat: function (parts) { let n = 0; parts.forEach(p => { n += p.length; }); const o = new Uint8Array(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; },
    _assemble: function (raw, add) {
        const parts = [], cds = []; let off = 0;
        raw.forEach(r => { parts.push(r.chunk); const cd = r.cd.slice(); new DataView(cd.buffer).setUint32(42, off, true); cds.push(cd); off += r.chunk.length; });
        add.forEach(f => { const e = this._new(f.name, f.data, off); parts.push(e.chunk); cds.push(e.cd); off += e.chunk.length; });
        const cdBytes = this._cat(cds), end = new Uint8Array(22), ev = new DataView(end.buffer);
        if (cds.length > 65534) throw new Error('Çok fazla dosya');
        ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, cds.length, true); ev.setUint16(10, cds.length, true); ev.setUint32(12, cdBytes.length, true); ev.setUint32(16, off, true);
        return this._cat(parts.concat([cdBytes, end]));
    },
    make: function (files) { return this._assemble([], files); },
    addFile: function (b, name, data) {
        const info = this.list(b), ents = info.entries.slice().sort((a, c) => a.lho - c.lho);
        const raw = ents.map((e, i) => ({ chunk: b.subarray(e.lho, i + 1 < ents.length ? ents[i + 1].lho : info.cdOff), cd: b.subarray(e.cdPos, e.cdPos + e.cdLen) }));
        return this._assemble(raw, [{ name, data }]);
    }
};

const BerkeDOS = {
    CACHE: 'berkedos-v1',
    LIB_KEY: 'berke_dos_lib',
    CFG_KEY: 'berke_dos_cfg',
    DEFAULT_BASE: 'https://cdn.jsdelivr.net/npm/js-dos@8/dist/',
    EMU_FALLBACK: 'https://cdn.jsdelivr.net/npm/emulators@8/dist/',
    PROXY: 'https://api.allorigins.win/raw?url=',
    MAX_BYTES: 256 * 1048576,
    EXTS: ['exe', 'com', 'bat'],
    SKIP_RE: /(^|\/)(setup|install|instal|uninst\w*|config|setsound|sound|readme|help|dosbox\w*|pkunzip|unzip|cwsdpmi)\.(exe|com|bat)$/i,

    CATALOG: [
        { name: 'DOOM (Shareware)', desc: 'id Software, 1993 — 1. bölüm (Knee-Deep in the Dead) serbest dağıtılır. Ok tuşları + Ctrl ateş, Boşluk aç.', descEn: 'id Software, 1993 — episode 1 (Knee-Deep in the Dead) is freely distributable. Arrow keys + Ctrl to fire, Space to open.', url: 'https://cdn.dos.zone/custom/dos/doom.jsdos' },
        { name: 'Digger', desc: 'Klasik 1983 DOS oyunu — js-dos resmi örnek paketi. Hafif, hızlı açılır.', descEn: 'Classic 1983 DOS game — the official js-dos sample package. Lightweight and fast to start.', url: 'https://cdn.dos.zone/original/2X/9/9ed7eb9c2c441f56656692ed4dc7ab28f58503ce.jsdos' }
    ],
    installSug: function (i) { const g = this.CATALOG[i]; if (!g) return; const have = this.lib.find(x => x.url === g.url); if (have) this.play(have.id); else this.runUrl(g.url, true); },

    body: null, lib: [], cfg: null, playing: null, frame: null, urls: [], props: null, msg: '', pick: null, busy: false, _emu: null,

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    fmt: function (n) { return n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },
    _k: function (k) { return '/_berkedos/' + k; },

    load: function () {
        try { const l = JSON.parse(localStorage.getItem(this.LIB_KEY) || '[]'); this.lib = Array.isArray(l) ? l.filter(g => g && typeof g.id === 'string' && /^[a-z0-9]{6,20}$/.test(g.id)) : []; } catch (e) { this.lib = []; }
        let c = {}; try { c = JSON.parse(localStorage.getItem(this.CFG_KEY) || '{}') || {}; } catch (e) { c = {}; }
        const okBase = (u) => { try { return new URL(u).protocol === 'https:'; } catch (e) { return false; } };
        const base = (typeof c.base === 'string' && okBase(c.base)) ? c.base : this.DEFAULT_BASE;
        this.cfg = { base: base.endsWith('/') ? base : base + '/', speed: ['auto', 'max', '4000', '12000', '30000'].indexOf(c.speed) >= 0 ? c.speed : 'auto', proxy: c.proxy === true };
    },
    saveLib: function () { try { localStorage.setItem(this.LIB_KEY, JSON.stringify(this.lib)); } catch (e) {  } },
    saveCfg: function () { try { localStorage.setItem(this.CFG_KEY, JSON.stringify(this.cfg)); } catch (e) {  } },
    store: function () { return window.caches ? caches.open(this.CACHE) : Promise.reject(new Error('no-cache')); },
    putFile: async function (id, blob) { const c = await this.store(); await c.put(this._k('f/' + id), new Response(blob)); },
    getBytes: async function (id) { const c = await this.store(); const r = await c.match(this._k('f/' + id)); return r ? new Uint8Array(await r.arrayBuffer()) : null; },
    setMsg: function (m) { this.msg = m || ''; this.renderMsg(); },

    inspect: function (bytes, name) {
        const ext = ((/\.([a-z0-9]+)$/i.exec(name || '') || [])[1] || '').toLowerCase();
        if (BerkeDosZip.isZip(bytes)) {
            const info = BerkeDosZip.list(bytes);
            const names = info.entries.map(e => e.name);
            const ready = names.some(n => /^\.jsdos\/dosbox\.conf$/i.test(n)) || ext === 'jsdos' && names.some(n => /^\.jsdos\//i.test(n));
            const all = names.filter(n => !n.endsWith('/') && this.EXTS.indexOf(((/\.([a-z0-9]+)$/i.exec(n) || [])[1] || '').toLowerCase()) >= 0);
            let ex = all.filter(n => !this.SKIP_RE.test(n)); if (!ex.length) ex = all;
            ex.sort((a, b) => (a.split('/').length - b.split('/').length) || a.localeCompare(b));
            return { kind: 'zip', ready, exes: ex };
        }
        if (bytes[0] === 0x4D && bytes[1] === 0x5A) return { kind: 'bare', ready: false, exes: [ext === 'com' ? name : (ext === 'exe' ? name : name + '.exe')], mz: true };
        if (this.EXTS.indexOf(ext) >= 0) return { kind: 'bare', ready: false, exes: [name] };
        throw new Error(tl('l.berke_dos.unsupported_file_expected_exe_com_bat_zi'));
    },
    conf: function (path) {
        if (/[\r\n\0&|<>"%]/.test(path)) throw new Error(tl('l.berke_dos.unsupported_character_in_file_name'));
        const parts = path.split('/'), file = parts.pop(), dir = parts.join('\\');
        const cyc = this.cfg.speed;
        const run = /\.bat$/i.test(file) ? 'call ' + file : file;
        return ['[sdl]', 'autolock=false', '[dosbox]', 'machine=svga_s3', 'memsize=16', '[cpu]', 'core=auto', 'cycles=' + cyc,
            '[autoexec]', '@echo off', 'mount c .', 'c:'].concat(dir ? ['cd ' + dir] : []).concat([run]).join('\n') + '\n';
    },
    bundle: function (bytes, name, info, exe) {
        if (info.ready) return bytes;
        const conf = new TextEncoder().encode(this.conf(exe));
        if (info.kind === 'zip') return BerkeDosZip.addFile(bytes, '.jsdos/dosbox.conf', conf);
        return BerkeDosZip.make([{ name: exe, data: bytes }, { name: '.jsdos/dosbox.conf', data: conf }]);
    },

    nameFromUrl: function (u) { try { const s = decodeURIComponent(new URL(u).pathname.split('/').filter(Boolean).pop() || ''); return s.replace(/[^\w.\- ()\u00C0-\uFFFF]/g, '_').slice(0, 100) || 'game.zip'; } catch (e) { return 'game.zip'; } },
    fetchBytes: async function (url, prog) {
        const r = await fetch(url, { credentials: 'omit', cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const len = Number(r.headers.get('content-length')) || 0;
        if (len > this.MAX_BYTES) throw new Error(tl('l.berke_dos.file_is_over_256_mb'));
        if (!r.body || !r.body.getReader) { const ab = new Uint8Array(await r.arrayBuffer()); if (ab.length > this.MAX_BYTES) throw new Error('>256 MB'); return ab; }
        const rd = r.body.getReader(), chunks = []; let got = 0;
        for (;;) {
            const x = await rd.read(); if (x.done) break;
            got += x.value.length; if (got > this.MAX_BYTES) { try { rd.cancel(); } catch (e) {  } throw new Error(tl('l.berke_dos.file_is_over_256_mb')); }
            chunks.push(x.value); if (prog) prog(got, len);
        }
        return BerkeDosZip._cat(chunks);
    },
    runUrl: async function (url, autoRun) {
        url = String(url || '').trim();
        let u; try { u = new URL(url); if (u.protocol !== 'https:') throw new Error('p'); } catch (e) { this.setMsg(tl('l.berke_dos.address_must_start_with_https')); return; }
        if (/(^|\.)archive\.org$/i.test(u.hostname) && /^\/details\//.test(u.pathname)) { this.setMsg(tl('l.berke_dos.this_is_a_page_url_use_the_archive_org_d')); return; }
        if (this.busy) return; this.busy = true;
        const target = this.cfg.proxy ? this.PROXY + encodeURIComponent(url) : url;
        try {
            this.setMsg(tl('l.berke_dos.downloading'));
            const bytes = await this.fetchBytes(target, (g, t) => this.setMsg(tl('l.berke_dos.downloading_2') + this.fmt(g) + (t ? ' / ' + this.fmt(t) : '')));
            const id = await this.addBytes(bytes, this.nameFromUrl(url), url);
            this.busy = false;
            if (id && autoRun !== false) await this.play(id);
        } catch (e) {
            this.busy = false;
            const m = String(e && e.message || e);
            this.setMsg(/Failed to fetch|NetworkError|Load failed/i.test(m)
                ? tl('l.berke_dos.download_failed_this_address_may_be_bloc')
                : tl('l.berke_dos.download_failed') + m);
        }
    },

    addBytes: async function (bytes, name, srcUrl) {
        let info; try { info = this.inspect(bytes, name); } catch (e) { this.setMsg(String(e && e.message || e)); return null; }
        if (info.kind === 'bare' && info.mz && !/\.(exe|com)$/i.test(name)) name += '.exe';
        const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        try { await this.putFile(id, new Blob([bytes])); } catch (e) { this.setMsg(tl('l.berke_dos.could_not_store') + String(e && e.message || e)); return null; }
        this.lib.push({ id, name: String(name).slice(0, 120), size: bytes.length, url: srcUrl || '' });
        this.saveLib(); if (this.body) this.renderLib();
        return id;
    },
    addFiles: async function (files, autoRun) {
        let last = null;
        for (const f of Array.from(files || [])) {
            if (!f.size || f.size > this.MAX_BYTES) { this.setMsg(tl('l.berke_dos.empty_or_over_256_mb') + f.name); continue; }
            last = await this.addBytes(new Uint8Array(await f.arrayBuffer()), f.name, '');
        }
        if (last && autoRun) await this.play(last);
    },
    openVfs: async function (name, content) {
        try {
            let bytes;
            if (typeof content === 'string' && /^data:/i.test(content)) bytes = new Uint8Array(await (await fetch(content)).arrayBuffer());
            else if (typeof content === 'string') bytes = new TextEncoder().encode(content);
            else if (content instanceof Blob) bytes = new Uint8Array(await content.arrayBuffer());
            else throw new Error(tl('l.berke_dos.could_not_read_file_content'));
            const id = await this.addBytes(bytes, name || 'game.exe', ''); if (id) await this.play(id);
        } catch (e) { this.setMsg(String(e && e.message || e)); }
    },
    pickFiles: function () { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.exe,.com,.bat,.zip,.jsdos'; i.onchange = () => this.addFiles(i.files, true); i.click(); },
    removeGame: async function (id) {
        this.lib = this.lib.filter(g => g.id !== id); this.saveLib();
        try { const c = await this.store(); await c.delete(this._k('f/' + id)); } catch (e) {  }
        this.renderLib();
    },

    resolveEmu: async function () {
        if (this._emu && this._emuFor === this.cfg.base) return this._emu;
        const cands = [this.cfg.base + 'emulators/', this.EMU_FALLBACK];
        for (const c of cands) {
            try { const r = await fetch(c + 'wdosbox.js', { method: 'HEAD', cache: 'no-store' }); if (r.ok) { this._emu = c; this._emuFor = this.cfg.base; return c; } } catch (e) {  }
        }
        throw new Error(tl('l.berke_dos.engine_files_wdosbox_js_not_found_use_se'));
    },
    check: async function () {
        const out = this.body && this.body.querySelector('#bd-eng'); if (!out) return;
        const T = this.T.bind(this); const rows = [];
        const probe = async (u) => { try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); return r.ok ? '✅ ' : '❌ HTTP ' + r.status + ' '; } catch (e) { return '❌ ' + T('ulaşılamadı (CSP/ağ) ', 'unreachable (CSP/network) '); } };
        out.textContent = T('Denetleniyor…', 'Checking…');
        for (const f of ['js-dos.js', 'js-dos.css']) rows.push(await probe(this.cfg.base + f) + this.cfg.base + f);
        let emu = ''; for (const c of [this.cfg.base + 'emulators/', this.EMU_FALLBACK]) { const a = await probe(c + 'wdosbox.js'), b = await probe(c + 'wdosbox.wasm'); rows.push(a + c + 'wdosbox.js'); rows.push(b + c + 'wdosbox.wasm'); if (!emu && a[0] === '✅' && b[0] === '✅') emu = c; }
        this._emu = emu || null; this._emuFor = this.cfg.base;
        rows.push(emu ? '👉 ' + T('Kullanılacak motor klasörü: ', 'Engine folder in use: ') + emu : '⚠️ ' + T('Çalışan motor klasörü yok: Motor adresini düzeltmen gerekir.', 'No working engine folder: fix the engine address.'));
        out.innerHTML = rows.map(r => '<div>' + this.esc(r) + '</div>').join('');
    },
    saveBase: function (v) {
        v = String(v || '').trim();
        try { const u = new URL(v || this.DEFAULT_BASE); if (u.protocol !== 'https:') throw new Error('p'); v = u.href.replace(/[^/]*$/, ''); if (!v.endsWith('/')) v += '/'; } catch (e) { this.setMsg(tl('l.berke_dos.invalid_address_must_start_with_https')); return; }
        this.cfg.base = v; this._emu = null; this.saveCfg(); this.renderLib();
    },

    play: async function (id, exe) {
        const g = this.lib.find(x => x.id === id); if (!g || this.playing) return;
        try { if (typeof Firewall !== 'undefined' && Firewall.isBlocked('berkedos')) { this.setMsg(tl('l.berke_dos.blocked_by_the_firewall')); return; } } catch (e) {  }
        let bytes, info;
        try {
            bytes = await this.getBytes(id);
            if (!bytes) { this.setMsg(tl('l.berke_dos.file_is_missing_from_storage_remove_and')); return; }
            info = this.inspect(bytes, g.name);
        } catch (e) { this.setMsg(String(e && e.message || e)); return; }
        exe = exe || g.exe;
        if (!info.ready) {
            if (!exe || info.exes.indexOf(exe) < 0) {
                if (!info.exes.length) { this.setMsg(tl('l.berke_dos.no_exe_com_bat_found_in_the_zip')); return; }
                if (info.exes.length > 1) { this.pick = { id, exes: info.exes }; this.renderLib(); return; }
                exe = info.exes[0];
            }
            if (g.exe !== exe) { g.exe = exe; this.saveLib(); }
        }
        let pack;
        try { pack = this.bundle(bytes, g.name, info, exe); } catch (e) { this.setMsg(String(e && e.message || e)); return; }
        this.pick = null; this.playing = g; this.msg = '';
        const url = URL.createObjectURL(new Blob([pack], { type: 'application/zip' })); this.urls.push(url);
        this.renderPlayer();
        this.setMsg(tl('l.berke_dos.looking_for_the_engine'));
        let emu; try { emu = await this.resolveEmu(); } catch (e) { this.setMsg(String(e && e.message || e)); return; }
        if (!this.playing) return;
        const fr = this.body.querySelector('#bd-frame'); this.frame = fr;
        const msgFn = (ev) => {
            if (!fr.isConnected || ev.source !== fr.contentWindow) return;
            const m = ev.data || {};
            if (m.t === 'ready') {
                if (fr.dataset.started) return; fr.dataset.started = '1';
                try { fr.contentWindow.postMessage({ t: 'run', base: this.cfg.base, emu, bytes: pack }, '*'); }
                catch (e) { this.setMsg(String(e && e.message || e)); }
            } else if (m.t === 'started') { this.setMsg(''); }
            else if (m.t === 'error') { this.setMsg(tl('l.berke_dos.engine_error') + String(m.text || 'bilinmiyor')); }
        };
        this._msgFn = msgFn; window.addEventListener('message', msgFn);
        fr.src = 'games/dos-player.html';
    },
    stop: function () {
        this.props = null;
        if (this._msgFn) { try { window.removeEventListener('message', this._msgFn); } catch (e) {  } this._msgFn = null; }
        if (this.frame) { try { this.frame.src = 'about:blank'; this.frame.remove(); } catch (e) {  } }
        this.frame = null; this.playing = null;
        this.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {  } }); this.urls = [];
        if (this.body) this.renderLib();
    },
    fullscreen: function () { try { if (this.frame && this.frame.requestFullscreen) this.frame.requestFullscreen(); } catch (e) {  } },

    render: function (body) { this.body = body; this.load(); this.renderLib(); },
    renderMsg: function () { const m = this.body && this.body.querySelector('#bd-msg'); if (m) m.textContent = this.msg || ''; },
    renderPlayer: function () {
        const T = this.T.bind(this), E = this.esc.bind(this);
        this.body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%;color:#e6e9f5;font-size:13px">
            <div style="display:flex;gap:8px;align-items:center;padding:6px 10px;background:#12182b;border-bottom:1px solid rgba(255,255,255,.12)">
                <button class="lite-btn small danger" onclick="BerkeDOS.stop()">⏹ ${E(T('Kütüphane', 'Library'))}</button>
                <button class="lite-btn small" onclick="BerkeDOS.fullscreen()">⛶</button>
                <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">💾 ${E(this.playing.name)}${this.playing.exe ? ' → ' + E(this.playing.exe) : ''}</b>
                <span id="bd-msg" style="color:#ffb3b3;max-width:50%;font-size:12px"></span></div>
            <iframe id="bd-frame" sandbox="allow-scripts allow-pointer-lock" style="flex:1;border:0;width:100%;background:#000" allow="autoplay; gamepad; fullscreen; clipboard-write"></iframe></div>`;
    },
    renderLib: function () {
        if (!this.body || !this.body.isConnected) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        const rows = this.lib.map(g => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:7px 9px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.05)">
            <div style="flex:1;min-width:140px"><b>${E(g.name)}</b><div style="font-size:11.5px;opacity:.65">${E(this.fmt(g.size))}${g.exe ? ' · ' + E(g.exe) : ''}</div></div>
            <button class="lite-btn primary small" onclick="BerkeDOS.play('${g.id}')">▶ ${E(T('Oyna', 'Play'))}</button>
            ${g.exe ? `<button class="lite-btn small" title="${E(T('Başka program seç', 'Pick another program'))}" onclick="BerkeDOS.rechoose('${g.id}')">⚙</button>` : ''}
            <button class="lite-btn small danger" onclick="BerkeDOS.removeGame('${g.id}')">🗑</button></div>`).join('');
        const pick = this.pick ? `<div style="padding:10px;margin-bottom:10px;border-radius:10px;background:rgba(0,212,255,.1);border:1px solid rgba(0,212,255,.35)">
            <div style="font-weight:700;margin-bottom:6px">${E(T('Zip içinde birden çok program var — hangisi çalışsın?', 'Several programs in the zip — which one to run?'))}</div>
            ${this.pick.exes.map((x, i) => `<button class="lite-btn small" style="margin:2px 4px 2px 0" data-bd-exe="${i}">${E(x)}</button>`).join('')}</div>` : '';
        this.body.innerHTML = `<div id="bd-drop" style="height:100%;overflow:auto;box-sizing:border-box;padding:12px 14px;color:#e6e9f5;font-size:13px;line-height:1.45">
            <div style="font-weight:800;font-size:16px;margin-bottom:2px">💾 ${E(T('Berke DOS', 'Berke DOS'))}</div>
            <div style="opacity:.75;margin-bottom:10px">${E(T('DOS programı linkini yapıştır ya da .exe / .com / .bat / .zip / .jsdos dosyasını bırak: otomatik çalışır.', 'Paste a DOS program link or drop a .exe / .com / .bat / .zip / .jsdos file: it runs automatically.'))}</div>
            <div style="display:flex;gap:6px;margin-bottom:6px"><input id="bd-url" placeholder="https://…/oyun.zip" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                <button class="lite-btn primary" id="bd-go">▶ ${E(T('Yükle ve çalıştır', 'Load & run'))}</button></div>
            <label style="display:block;font-size:12px;opacity:.8;margin-bottom:8px"><input type="checkbox" id="bd-proxy" ${this.cfg.proxy ? 'checked' : ''}> ${E(T('CORS proxy kullan (3. taraf: api.allorigins.win — link ona gönderilir)', 'Use CORS proxy (3rd party: api.allorigins.win — the link is sent to it)'))}</label>
            <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap"><button class="lite-btn" onclick="BerkeDOS.pickFiles()">➕ ${E(T('Dosya seç', 'Pick file'))}</button></div>
            <div id="bd-msg" style="min-height:18px;color:#ffb3b3;margin-bottom:6px">${E(this.msg || '')}</div>
            ${pick}
            <div style="font-weight:700;margin:4px 0 6px">⭐ ${E(T('Önerilenler', 'Suggested'))}</div>
            ${this.CATALOG.map((g, i) => { const have = this.lib.some(x => x.url === g.url); return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 10px;margin-bottom:6px;border-radius:10px;background:rgba(0,212,255,.07);border:1px solid rgba(0,212,255,.25)">
                <div style="flex:1;min-width:160px"><b>${E(g.name)}</b><div style="font-size:11.5px;opacity:.7">${E(T(g.desc, g.descEn || g.desc))}</div></div>
                <button class="lite-btn primary small" data-bd-sug="${i}">${have ? '▶ ' + E(T('Oyna', 'Play')) : '⬇ ' + E(T('İndir ve oyna', 'Download & play'))}</button></div>`; }).join('')}
            <div style="font-weight:700;margin:12px 0 6px">💾 ${E(T('Kütüphanem', 'My library'))}</div>
            ${rows || `<div style="padding:22px;text-align:center;opacity:.6;border:2px dashed rgba(255,255,255,.2);border-radius:12px">${E(T('Henüz program yok — link yapıştır ya da dosyayı buraya bırak.', 'Nothing yet — paste a link or drop a file here.'))}</div>`}
            <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">${E(T('Ayarlar', 'Settings'))}</summary>
                <div style="margin-top:8px"><div style="margin-bottom:4px">${E(T('CPU hızı (cycles)', 'CPU speed (cycles)'))}</div>
                <select id="bd-speed" class="lite-select">${['auto', 'max', '4000', '12000', '30000'].map(s => `<option value="${s}" ${this.cfg.speed === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
                <div style="margin-top:10px"><div style="margin-bottom:4px">${E(T('Motor adresi (js-dos dist klasörü)', 'Engine address (js-dos dist folder)'))}</div>
                <div style="display:flex;gap:6px"><input id="bd-base" value="${E(this.cfg.base)}" style="flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                <button class="lite-btn" id="bd-save">${E(T('Kaydet', 'Save'))}</button></div>
                <button class="lite-btn small" style="margin-top:6px" onclick="BerkeDOS.check()">🔎 ${E(T('Motoru denetle', 'Check engine'))}</button>
                <div id="bd-eng" style="margin-top:6px;font-size:11.5px;opacity:.85;word-break:break-all"></div></div></details>
            <div style="margin-top:10px;font-size:12px;opacity:.65">${E(T('Yalnızca DOS programları çalışır (Windows .exe\'ler değil). Motor ilk çalıştırmada jsDelivr\'den iner. Programları yalnızca kullanma hakkın olanlardan getir.', 'Only DOS programs run (not Windows .exe). The engine downloads from jsDelivr on first run. Only use programs you have the right to use.'))}</div>
        </div>`;
        const q = (s) => this.body.querySelector(s);
        q('#bd-go').onclick = () => { this.cfg.proxy = q('#bd-proxy').checked; this.saveCfg(); this.runUrl(q('#bd-url').value, true); };
        q('#bd-url').onkeydown = (e) => { if (e.key === 'Enter') q('#bd-go').click(); };
        q('#bd-proxy').onchange = (e) => { this.cfg.proxy = e.target.checked; this.saveCfg(); };
        q('#bd-speed').onchange = (e) => { this.cfg.speed = e.target.value; this.saveCfg(); };
        q('#bd-save').onclick = () => this.saveBase(q('#bd-base').value);
        this.body.querySelectorAll('[data-bd-exe]').forEach(b => { b.onclick = () => { const p = this.pick; if (p) this.play(p.id, p.exes[Number(b.dataset.bdExe)]); }; });
        this.body.querySelectorAll('[data-bd-sug]').forEach(b => { b.onclick = () => this.installSug(Number(b.dataset.bdSug)); });
        const drop = q('#bd-drop');
        drop.ondragover = (e) => e.preventDefault();
        drop.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.addFiles(e.dataTransfer.files, true); };
    },
    rechoose: async function (id) {
        const g = this.lib.find(x => x.id === id); if (!g) return;
        try { const info = this.inspect(await this.getBytes(id), g.name); if (info.ready || !info.exes.length) return; delete g.exe; this.saveLib(); this.pick = { id, exes: info.exes }; this.renderLib(); } catch (e) { this.setMsg(String(e && e.message || e)); }
    },
    teardown: function () { this.stop(); this.body = null; }
};
window.BerkeDOS = BerkeDOS;
window.BerkeDosZip = BerkeDosZip;
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('berkedos', { setup: (win, body) => { BerkeDOS.msg = ''; BerkeDOS.render(body); }, teardown: () => BerkeDOS.teardown() });
}
