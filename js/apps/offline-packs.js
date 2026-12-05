const OfflinePacks = {
    CACHE: 'berkeos-offline-v1',
    META_KEY: 'berke_offline_meta',
    SRC_KEY: 'berke_offline_src',
    CDN: 'https://cdn.jsdelivr.net',
    SOURCES: ['cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'gcore.jsdelivr.net'],
    API: 'https://data.jsdelivr.com/v1/package',

    CATALOG: [
        { group: ['Motorlar ve Emülatörler', 'Engines and Emulators'], items: [
            { id: 'ruffle', name: 'Ruffle (Flash)', desc: ['Berke Flash — .swf oyunları', 'Berke Flash — .swf games'],
              type: 'npm', pkg: '@ruffle-rs/ruffle', range: 'latest', urlSpec: '@ruffle-rs/ruffle', pick: /^\/[^/]+\.(js|wasm|json)$/, skip: /\.map$|^\/package\.json$/ },
            { id: 'jsdos', name: 'js-dos (DOSBox)', desc: ['Berke DOS — DOS programları', 'Berke DOS — DOS programs'],
              type: 'npm', pkg: 'js-dos', range: '8', urlSpec: 'js-dos@8', pick: /^\/dist\/(js-dos\.(js|css)|emulators\/(emulators\.js|wdosbox\.(js|wasm)|wlibzip\.(js|wasm)))$/ },
            { id: 'v86', name: 'v86 + BIOS (BerkeLinux)', desc: ['BerkeLinux — motor, SeaBIOS ve VGA BIOS', 'BerkeLinux — engine, SeaBIOS and VGA BIOS'], type: 'berkelinux' }
        ] },
        { group: ['Kütüphaneler', 'Libraries'], items: [
            { id: 'pyodide', name: 'Pyodide (Python)', desc: ['Python çalıştırma motoru (çekirdek dosyalar)', 'Python runtime (core files)'],
              type: 'files', urls: ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map(f => 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' + f) },
            { id: 'tesseract', name: 'Tesseract OCR', desc: ['Görselden yazı okuma (motor; dil verisi hariç)', 'Image text recognition (engine; no language data)'],
              type: 'multi', parts: [
                { type: 'files', urls: ['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js', 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js'] },
                { type: 'npm', pkg: 'tesseract.js-core', range: '5.1.1', urlSpec: 'tesseract.js-core@5.1.1', pick: /^\/tesseract-core[^/]*\.(js|wasm)$/ }] },
            { id: 'archive', name: 'libarchive.js', desc: ['Arşiv açma (zip/rar/7z)', 'Archive extraction (zip/rar/7z)'],
              type: 'npm', pkg: 'libarchive.js', range: '2.0.2', urlSpec: 'libarchive.js@2.0.2', pick: /^\/dist\/[^/]+$/, skip: /\.map$/ },
            { id: 'p2p', name: 'PeerJS · JSZip · DOMPurify · jQuery', desc: ['P2P, zip, güvenli HTML, jQuery', 'P2P, zip, safe HTML, jQuery'],
              type: 'files', urls: ['peerjs@1.5.0/dist/peerjs.min.js', 'jszip@3.10.1/dist/jszip.min.js', 'dompurify@3.1.6/dist/purify.min.js', 'jquery@3.7.1/dist/jquery.min.js'].map(p => 'https://cdn.jsdelivr.net/npm/' + p) },
            { id: 'gamelibs', name: 'Oyun/grafik kütüphaneleri', desc: ['three, pixi, phaser, p5, matter, konva', 'three, pixi, phaser, p5, matter, konva'],
              type: 'files', urls: ['three@0.160.0/build/three.min.js', 'pixi.js@7.x/dist/pixi.min.js', 'phaser@3.70.0/dist/phaser.min.js', 'p5@1.9.0/lib/p5.min.js', 'matter-js@0.19.0/build/matter.min.js', 'konva@9/konva.min.js'].map(p => 'https://cdn.jsdelivr.net/npm/' + p) }
        ] }
    ],

    host: null, busy: false, sel: {}, status: {}, msg: '', src: 'cdn.jsdelivr.net',
    setupMode: false, progv: {},
    L4: function (tr, en, de, fr) { return (typeof window.L === 'function') ? window.L(tr, en, de, fr) : en; },
    setProg: function (id, f, state) {
        this.progv[id] = f;
        const h = this.host; if (!h) return;
        const el = h.querySelector('[data-pk="' + id + '"]'); if (!el) return;
        el.style.setProperty('--p', Math.round(Math.max(0, Math.min(1, f)) * 100));
        el.classList.toggle('dl', state === 'dl'); el.classList.toggle('done', state === 'done'); el.classList.toggle('err', state === 'err');
    },

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    fmt: function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },
    items: function () { const o = []; this.CATALOG.forEach(g => g.items.forEach(i => o.push(i))); return o; },
    meta: function () { try { const m = JSON.parse(localStorage.getItem(this.META_KEY) || '{}'); return (m && typeof m === 'object') ? m : {}; } catch (e) { return {}; } },
    saveMeta: function (m) { try { localStorage.setItem(this.META_KEY, JSON.stringify(m)); } catch (e) {  } },

    mirror: function (canonical) {
        return this.src === 'cdn.jsdelivr.net' ? canonical : canonical.replace('://cdn.jsdelivr.net/', '://' + this.src + '/');
    },
    apiJson: async function (url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); return await r.json(); },
    resolveUrls: async function (def) {
        const rv = await this.apiJson(this.API + '/resolve/npm/' + def.pkg + '@' + def.range);
        if (!rv || !rv.version) throw new Error(def.pkg + ': sürüm çözülemedi');
        const fl = await this.apiJson(this.API + '/npm/' + def.pkg + '@' + rv.version + '/flat');
        const files = (fl && fl.files || []).map(f => f.name).filter(n => def.pick.test(n) && !(def.skip && def.skip.test(n)));
        if (!files.length) throw new Error(def.pkg + ': dosya bulunamadı');
        return { version: rv.version, urls: files.map(n => this.CDN + '/npm/' + def.urlSpec + n) };
    },
    download1: async function (url, cache, onBytes) {
        const res = await fetch(this.mirror(url), { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status + ' · ' + url);
        const blob = await res.blob();
        await cache.put(url, new Response(blob, { status: 200, headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } }));
        onBytes(blob.size);
    },
    installItem: async function (def, setSt) {
        if (def.type === 'berkelinux') return this.installLinux(setSt);
        const parts = def.type === 'multi' ? def.parts : [def];
        this.setProg(def.id, 0.02, 'dl');
        let urls = [], ver = '';
        for (const p of parts) {
            if (p.type === 'npm') { setSt('⏳ ' + p.pkg + '…'); const r = await this.resolveUrls(p); urls = urls.concat(r.urls); ver = ver || r.version; }
            else urls = urls.concat(p.urls);
        }
        const cache = await caches.open(this.CACHE);
        let done = 0, bytes = 0, idx = 0;
        const worker = async () => {
            while (idx < urls.length) {
                const u = urls[idx++];
                await this.download1(u, cache, (n) => { bytes += n; });
                done++; setSt('⏳ ' + done + '/' + urls.length + ' · ' + this.fmt(bytes)); this.setProg(def.id, 0.05 + 0.95 * done / urls.length, 'dl');
            }
        };
        await Promise.all([worker(), worker(), worker()]);
        const m = this.meta(); m[def.id] = { n: urls.length, size: bytes, ver, at: Date.now(), urls, src: this.src }; this.saveMeta(m);
    },
    installLinux: async function (setSt) {
        this.setProg('v86', 0.02, 'dl');
        if (window.LazyLoader && LazyLoader.ensure) await LazyLoader.ensure('berkelinux');
        if (typeof BerkeLinux === 'undefined') throw new Error('BerkeLinux yüklenemedi');
        BerkeLinux.loadCfg();
        let size = 0, n = 0;
        for (const k of ['lib', 'wasm', 'bios', 'vga']) {
            setSt('⏳ v86: ' + k + '…'); this.setProg('v86', 0.05 + 0.95 * n / 4, 'dl');
            await BerkeLinux.download(k); await BerkeLinux.refreshMeta();
            const mm = BerkeLinux.meta[k]; if (!mm) throw new Error('v86 ' + k + ' indirilemedi (adres / güvenlik duvarı?)');
            size += mm.size || 0; n++;
        }
        const m = this.meta(); m.v86 = { n, size, ver: '', at: Date.now(), urls: [], linux: true }; this.saveMeta(m);
    },
    removeItem: async function (def) {
        const m = this.meta(), e = m[def.id];
        if (def.type === 'berkelinux') {
            if (window.LazyLoader && LazyLoader.ensure) await LazyLoader.ensure('berkelinux');
            if (typeof BerkeLinux !== 'undefined') { for (const k of ['lib', 'wasm', 'bios', 'vga']) { try { await BerkeLinux.remove(k); } catch (er) {  } } }
        } else if (e && e.urls) {
            const c = await caches.open(this.CACHE); for (const u of e.urls) { try { await c.delete(u); } catch (er) {  } }
        }
        delete m[def.id]; this.saveMeta(m);
    },

    run: async function (mode, ids) {
        if (this.busy) return;
        const defs = this.items().filter(d => ids ? ids.indexOf(d.id) >= 0 : this.sel[d.id]); if (!defs.length) { this.msg = this.T('Önce en az bir paket seç.', 'Select at least one pack first.'); this.paint(); return; }
        if (!window.caches) { this.msg = this.T('Bu tarayıcıda Cache Storage yok.', 'Cache Storage is unavailable.'); this.paint(); return; }
        try { if (typeof Firewall !== 'undefined' && mode === 'install' && Firewall.isBlocked && Firewall.isBlocked('browser')) { this.msg = this.T('Güvenlik duvarı ağ erişimini engelliyor.', 'The firewall blocks network access.'); this.paint(); return; } } catch (e) {  }
        this.busy = true; this.msg = ''; let ok = 0, fail = 0;
        for (const d of defs) {
            const setSt = (t) => { this.status[d.id] = t; const el = this.host && this.host.querySelector('[data-st="' + d.id + '"]'); if (el) { el.textContent = t; el.style.color = ''; } };
            try { if (mode === 'install') { await this.installItem(d, setSt); this.setProg(d.id, 1, 'done'); } else { await this.removeItem(d); this.setProg(d.id, 0, ''); } ok++; delete this.status[d.id]; }
            catch (e) { fail++; this.status[d.id] = '❌ ' + String(e && e.message || e).slice(0, 140); this.setProg(d.id, this.progv[d.id] || 0, 'err'); }
        }
        this.busy = false;
        this.msg = (mode === 'install' ? this.T('İndirme bitti', 'Download finished') : this.T('Silme bitti', 'Removal finished')) + ': ' + ok + ' ✅' + (fail ? ' · ' + fail + ' ❌' : '');
        this.paint();
    },
    setSrc: function (v) { if (this.SOURCES.indexOf(v) < 0) return; this.src = v; try { localStorage.setItem(this.SRC_KEY, v); } catch (e) {  } },
    toggle: function (id, on) { this.sel[id] = !!on; },
    selectAll: function (on) { this.items().forEach(d => { this.sel[d.id] = !!on; }); this.paint(); },
    paint: async function () {
        const h = this.host; if (!h || !h.isConnected) return;
        if (this.setupMode) return this.paintSetup();
        const T = this.T.bind(this), E = this.esc.bind(this), meta = this.meta();
        let usage = '';
        try { if (navigator.storage && navigator.storage.estimate) { const s = await navigator.storage.estimate(); usage = this.fmt(s.usage || 0) + ' / ' + this.fmt(s.quota || 0); } } catch (e) {  }
        const dis = this.busy ? 'disabled' : '';
        const rows = (g) => g.items.map(d => {
            const m = meta[d.id]; const st = this.status[d.id];
            const stTxt = st || (m ? '✅ ' + m.n + ' ' + T('dosya', 'files') + ' · ' + this.fmt(m.size) + (m.ver ? ' · v' + m.ver : '') : '—');
            return `<label style="display:flex;gap:10px;align-items:flex-start;padding:9px 10px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.05);cursor:pointer">
                <input type="checkbox" ${this.sel[d.id] ? 'checked' : ''} ${dis} onchange="OfflinePacks.toggle('${d.id}', this.checked)" style="margin-top:3px">
                <span style="flex:1;min-width:0"><b>${E(d.name)}</b><span style="display:block;font-size:12px;opacity:.7">${E(T(d.desc[0], d.desc[1]))}</span></span>
                <span data-st="${d.id}" style="font-size:12px;max-width:45%;text-align:right;word-break:break-word;${st && st.charAt(0) === '❌' ? 'color:#ffb3b3' : 'opacity:.85'}">${E(stTxt)}</span></label>`;
        }).join('');
        h.innerHTML = `<div class="settings-section">
            <h4>📦 ${E(T('Çevrimdışı Paketler', 'Offline Packs'))}</h4>
            <div style="color:#999;font-size:12px;margin-bottom:10px">${E(T('BerkeOS’un internetten yüklediği motor, BIOS ve kütüphaneleri seçip önceden indir; sonra internetsiz çalışırlar.', 'Pick the engines, BIOS files and libraries BerkeOS loads from the internet and download them ahead of time to use offline.'))}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
                <label style="font-size:13px">${E(T('İndirme kaynağı', 'Download source'))}
                    <select class="lite-select" ${dis} onchange="OfflinePacks.setSrc(this.value)" style="margin-left:6px">${this.SOURCES.map(s => `<option value="${s}" ${s === this.src ? 'selected' : ''}>${s}${s === 'cdn.jsdelivr.net' ? ' (' + E(T('varsayılan', 'default')) + ')' : ''}</option>`).join('')}</select></label>
                <span style="font-size:12px;opacity:.65">${usage ? E(T('Depolama: ', 'Storage: ') + usage) : ''}</span></div>
            ${this.CATALOG.map(g => `<div style="font-weight:700;margin:10px 0 6px">${E(T(g.group[0], g.group[1]))}</div>${rows(g)}`).join('')}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
                <button class="lite-btn" ${dis} onclick="OfflinePacks.selectAll(true)">${E(T('Hepsini seç', 'Select all'))}</button>
                <button class="lite-btn" ${dis} onclick="OfflinePacks.selectAll(false)">${E(T('Seçimi kaldır', 'Clear'))}</button>
                <button class="lite-btn primary" ${dis} onclick="OfflinePacks.run('install')">⬇ ${E(T('Seçilenleri yükle', 'Download selected'))}</button>
                <button class="lite-btn danger" ${dis} onclick="OfflinePacks.run('remove')">🗑 ${E(T('Seçilenleri sil', 'Remove selected'))}</button></div>
            <div style="min-height:18px;margin-top:8px;font-size:13px">${E(this.msg || '')}</div>
            <div style="margin-top:10px;font-size:12px;opacity:.65">${E(T('Dahil değil: EmulatorJS çekirdekleri (Berke Retro), yapay zekâ modelleri, Tesseract dil verileri ve Pyodide’ın isteğe bağlı paketleri; bunlar ilk kullanımda internetten iner. Yansıma kaynakları (fastly/gcore) yalnızca indirme içindir; dosyalar yine asıl adres altında saklanır.', 'Not included: EmulatorJS cores (Berke Retro), AI models, Tesseract language data and Pyodide optional packages; these still download on first use. Mirror sources (fastly/gcore) are for downloading only; files are stored under the original address.'))}</div>
        </div>`;
    },
    paintSetup: function () {
        const h = this.host; if (!h || !h.isConnected) return;
        const E = this.esc.bind(this), T = this.T.bind(this), L4 = this.L4.bind(this), meta = this.meta(), dis = this.busy ? ' disabled' : '';
        const arrow = '<svg class="pk-ic pk-dlic" viewBox="0 0 24 24"><path d="M12 5v10M7.5 11l4.5 4.5 4.5-4.5M6 19h12" class="halo"/><path d="M12 5v10M7.5 11l4.5 4.5 4.5-4.5M6 19h12" class="line"/></svg>';
        const check = '<svg class="pk-ic pk-okic" viewBox="0 0 24 24"><path d="M5.5 12.5l4.2 4.2L18.5 8" /></svg>';
        const bang = '<svg class="pk-ic pk-erric" viewBox="0 0 24 24"><path d="M12 6v7M12 17.2v.1" /></svg>';
        const rows = this.items().map(d => {
            const m = meta[d.id], sel = !!this.sel[d.id], st = this.status[d.id] || '';
            const state = (st.charAt(0) === '❌') ? 'err' : (m ? 'done' : (this.progv[d.id] > 0 && this.busy ? 'dl' : ''));
            const p = state === 'done' ? 100 : Math.round((this.progv[d.id] || 0) * 100);
            const sub = st.charAt(0) === '❌' ? E(st) : (m ? E(this.fmt(m.size) + ' · ' + L4('yüklü', 'installed', 'installiert', 'installé')) : E(T(d.desc[0], d.desc[1])));
            return '<div class="pk-row' + (sel ? ' sel' : '') + '" onclick="OfflinePacks.rowToggle(\'' + d.id + '\')">'
                + '<span class="pk-chk"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg></span>'
                + '<span class="pk-txt"><b>' + E(d.name) + '</b><small' + (st.charAt(0) === '❌' ? ' class="e"' : '') + '>' + sub + '</small></span>'
                + '<button type="button" class="pk-ring ' + state + '" data-pk="' + d.id + '" style="--p:' + p + '"' + dis + ' title="' + E(L4('İndir', 'Download', 'Herunterladen', 'Télécharger')) + '" onclick="event.stopPropagation();OfflinePacks.run(\'install\',[\'' + d.id + '\'])"><i class="pk-fill"></i>' + arrow + check + bang + '</button></div>';
        }).join('');
        const any = this.items().some(d => this.sel[d.id]);
        h.innerHTML = '<div class="pk-bar">'
            + '<button type="button" class="pk-btn"' + dis + ' onclick="OfflinePacks.selectAll(true)">' + E(L4('Hepsini seç', 'Select all', 'Alle auswählen', 'Tout sélectionner')) + '</button>'
            + '<button type="button" class="pk-btn"' + dis + ' onclick="OfflinePacks.selectAll(false)">' + E(L4('Seçimi kaldır', 'Clear', 'Auswahl aufheben', 'Désélectionner')) + '</button>'
            + '<button type="button" class="pk-btn pri"' + (this.busy || !any ? ' disabled' : '') + ' onclick="OfflinePacks.run(\'install\')">' + E(L4('Seçilenleri yükle', 'Install selected', 'Auswahl installieren', 'Installer la sélection')) + '</button>'
            + '<select class="pk-src"' + dis + ' onchange="OfflinePacks.setSrc(this.value)" title="' + E(L4('İndirme kaynağı', 'Download source', 'Downloadquelle', 'Source de téléchargement')) + '">' + this.SOURCES.map(x => '<option value="' + x + '"' + (x === this.src ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'
            + '<div class="pk-list">' + rows + '</div>'
            + '<div class="pk-msg">' + E(this.msg || '') + '</div>';
    },
    rowToggle: function (id) { if (this.busy) return; this.sel[id] = !this.sel[id]; this.paintSetup(); },
    embedSetup: function (host) {
        this.setupMode = true; this.host = host;
        try { const s = localStorage.getItem(this.SRC_KEY); if (this.SOURCES.indexOf(s) >= 0) this.src = s; } catch (e) {  }
        this.paintSetup();
    },
    embed: function (host) {
        this.setupMode = false;
        this.host = host;
        try { const s = localStorage.getItem(this.SRC_KEY); if (this.SOURCES.indexOf(s) >= 0) this.src = s; } catch (e) {  }
        this.paint();
    }
};
window.OfflinePacks = OfflinePacks;
