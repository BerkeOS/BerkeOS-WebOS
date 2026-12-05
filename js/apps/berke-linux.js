
const BerkeLinux = {
    CACHE: 'berkelinux-v1',
    CFG_KEY: 'berke_linux_cfg',
    ENGINE_CSP_HOSTS: 'jsDelivr, GitHub raw, HuggingFace, archive.org, i.copy.sh',

    FILES: [
        { key: 'lib',  tr: 'v86 motoru (JS)',   en: 'v86 engine (JS)',   url: 'https://cdn.jsdelivr.net/npm/v86/build/libv86.js',        mime: 'text/javascript' },
        { key: 'wasm', tr: 'v86 motoru (WASM)', en: 'v86 engine (WASM)', url: 'https://cdn.jsdelivr.net/npm/v86/build/v86.wasm',         mime: 'application/wasm' },
        { key: 'bios', tr: 'BIOS',              en: 'BIOS',              url: 'https://cdn.jsdelivr.net/gh/copy/v86/bios/seabios.bin',   mime: 'application/octet-stream' },
        { key: 'vga',  tr: 'VGA BIOS',          en: 'VGA BIOS',          url: 'https://cdn.jsdelivr.net/gh/copy/v86/bios/vgabios.bin',   mime: 'application/octet-stream' },
        { key: 'os',   tr: 'İşletim sistemi imajı (.iso / .img)', en: 'OS image (.iso / .img)', url: '', mime: 'application/octet-stream' }
    ],

    body: null, em: null, meta: {}, urls: [], cfg: null, busy: {}, running: false, msg: '',

    T: function (tr, en) { return (typeof window.L === 'function') ? window.L(tr, en, (window.WowT && WowT._dict[tr] ? WowT._dict[tr][1] : en), (window.WowT && WowT._dict[tr] ? WowT._dict[tr][0] : en)) : tr; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },
    MEM_OPTS: [128, 256, 512, 1024, 2048, 4096],
    fmt: function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; },
    _k: function (key) { return '/_berkelinux/' + key; },

    loadCfg: function () {
        let c = {};
        try { c = JSON.parse(localStorage.getItem(this.CFG_KEY) || '{}') || {}; } catch (e) { c = {}; }
        const urls = {}; this.FILES.forEach(f => { urls[f.key] = (c.urls && typeof c.urls[f.key] === 'string') ? c.urls[f.key] : f.url; });
        this.cfg = { urls, mem: this.MEM_OPTS.indexOf(c.mem) >= 0 ? c.mem : 256, kind: ['cdrom', 'hda', 'fda'].indexOf(c.kind) >= 0 ? c.kind : 'cdrom' };
    },
    saveCfg: function () { try { localStorage.setItem(this.CFG_KEY, JSON.stringify(this.cfg)); } catch (e) {  } },

    store: function () { return (window.caches ? caches.open(this.CACHE) : Promise.reject(new Error('no-cache'))); },
    refreshMeta: async function () {
        const meta = {};
        try {
            const c = await this.store();
            for (const f of this.FILES.concat([{ key: 'state' }])) {
                const r = await c.match(this._k(f.key));
                if (r) { meta[f.key] = { size: Number(r.headers.get('x-size')) || 0, sha: r.headers.get('x-sha256') || '', name: r.headers.get('x-name') || '' }; }
            }
        } catch (e) {  }
        this.meta = meta;
    },
    _sha: async function (blob) {
        if (blob.size > 150 * 1048576 || !(window.crypto && crypto.subtle)) return '';
        const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
        return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
    },
    put: async function (key, blob, mime, name) {
        const sha = await this._sha(blob);
        const c = await this.store();
        await c.put(this._k(key), new Response(blob, { headers: { 'content-type': mime || 'application/octet-stream', 'x-size': String(blob.size), 'x-sha256': sha, 'x-name': name || '' } }));
    },
    remove: async function (key) {
        if (this.running) return;
        try { const c = await this.store(); await c.delete(this._k(key)); } catch (e) {  }
        await this.refreshMeta(); this.renderRows();
    },
    blobUrl: async function (key) {
        const c = await this.store(); const r = await c.match(this._k(key));
        if (!r) throw new Error('missing:' + key);
        const u = URL.createObjectURL(await r.blob()); this.urls.push(u); return u;
    },

    download: async function (key) {
        const f = this.FILES.find(x => x.key === key); if (!f || this.busy[key]) return;
        const url = String(this.cfg.urls[key] || '').trim();
        if (!/^https:\/\//i.test(url)) { this.setRow(key, tl('l.berke_linux.enter_a_valid_https_address'), true); return; }
        try { if (typeof Firewall !== 'undefined' && Firewall.isBlocked('berkelinux')) { this.setRow(key, tl('l.berke_linux.blocked_by_the_firewall'), true); return; } } catch (e) {  }
        this.busy[key] = true; this.setRow(key, '⏳ …');
        try {
            let res;
            try { res = await fetch(url, { cache: 'no-store' }); }
            catch (e0) {
                let base = location.origin; try { base = (localStorage.getItem('berkeos_proxy_url') || (/^https?:/.test(base) ? base : 'http://localhost:3000')).replace(/\/+$/, ''); } catch (e) {  }
                this.setRow(key, '⏳ proxy…');
                try { res = await fetch(base + '/p/' + url, { cache: 'no-store' }); }
                catch (e1) { throw new Error('CORS engeli ve BerkeProxy kapalı (BASLAT.bat ile aç, localhost:3000 üzerinden gir)'); }
            }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const total = Number(res.headers.get('content-length')) || 0;
            const chunks = []; let got = 0, last = 0;
            const rd = res.body && res.body.getReader ? res.body.getReader() : null;
            if (rd) {
                for (;;) {
                    const { done, value } = await rd.read(); if (done) break;
                    chunks.push(value); got += value.length;
                    const now = Date.now(); if (now - last > 250) { last = now; this.setRow(key, '⏳ ' + this.fmt(got) + (total ? ' / ' + this.fmt(total) : '')); }
                }
            } else { const b = await res.blob(); chunks.push(b); got = b.size; }
            await this.put(key, new Blob(chunks), f.mime, url.split('/').pop().split('?')[0]);
        } catch (e) {
            const m = String(e && e.message || e);
            this.setRow(key, tl('l.berke_linux.download_failed') + m + tl('l.berke_linux.the_address_may_be_wrong_or_blocked_by_c'), true);
            this.busy[key] = false; return;
        }
        this.busy[key] = false; await this.refreshMeta(); this.renderRows();
    },
    pick: function (key) {
        const f = this.FILES.find(x => x.key === key); if (!f || this.busy[key]) return;
        const i = document.createElement('input'); i.type = 'file';
        i.onchange = async () => {
            const file = i.files && i.files[0]; if (!file) return;
            this.busy[key] = true; this.setRow(key, '⏳ …');
            try { await this.put(key, file, f.mime, file.name); }
            catch (e) { this.setRow(key, tl('l.berke_linux.could_not_store') + String(e && e.message || e), true); this.busy[key] = false; return; }
            this.busy[key] = false; await this.refreshMeta(); this.renderRows();
        };
        i.click();
    },

    loadEngine: function () {
        if (window.V86 || window.V86Starter) return Promise.resolve();
        return this.blobUrl('lib').then(u => new Promise((res, rej) => {
            const s = document.createElement('script'); s.src = u;
            s.onload = () => (window.V86 || window.V86Starter) ? res() : rej(new Error('V86 global yok'));
            s.onerror = () => rej(new Error('libv86.js yüklenemedi'));
            document.head.appendChild(s);
        }));
    },
    start: async function () {
        if (this.running) return;
        for (const k of ['lib', 'wasm', 'bios', 'vga', 'os']) if (!this.meta[k]) { this.msg = tl('l.berke_linux.download_pick_all_files_first'); this.renderMsg(); return; }
        this.msg = tl('l.berke_linux.starting'); this.renderMsg();
        try {
            await this.loadEngine();
            const Ctor = window.V86 || window.V86Starter;
            const [wasm, bios, vga, os] = await Promise.all(['wasm', 'bios', 'vga', 'os'].map(k => this.blobUrl(k)));
            const scr = this.body.querySelector('#bl-screen');
            scr.innerHTML = '<div style="white-space:pre;font:14px monospace;line-height:14px"></div><canvas style="display:none"></canvas>';
            const opts = {
                wasm_path: wasm, memory_size: this.cfg.mem * 1048576, vga_memory_size: 8 * 1048576,
                screen_container: scr, bios: { url: bios }, vga_bios: { url: vga },
                autostart: true, disable_keyboard: false
            };
            opts[this.cfg.kind] = { url: os };
            let em = null, usedMem = this.cfg.mem, lastErr = null;
            const tryList = this.MEM_OPTS.filter(m => m <= this.cfg.mem).reverse();
            for (const m of tryList) {
                try { opts.memory_size = m * 1048576; em = new Ctor(opts); usedMem = m; break; }
                catch (e) { lastErr = e; em = null; }
            }
            if (!em) throw lastErr || new Error('Bellek ayrılamadı');
            if (usedMem !== this.cfg.mem) { this.cfg.mem = usedMem; this.saveCfg(); }
            this.em = em; this.running = true;
            try { em.keyboard_set_status(document.activeElement === scr); } catch (e) {  }
            try { em.add_listener('emulator-ready', () => { this.msg = tl('l.berke_linux.running_click_the_screen_for_keyboard_in'); this.renderMsg(); }); } catch (e) {  }
            this.msg = tl('l.berke_linux.running_click_the_screen_for_keyboard_in');
            this.renderAll();
        } catch (e) {
            this.running = false; this.em = null;
            this.msg = tl('l.berke_linux.could_not_start') + String(e && e.message || e); this.renderAll();
        }
    },
    fullscreen: function () {
        const scr = this.body && this.body.querySelector('#bl-screen'); if (!scr) return;
        const req = scr.requestFullscreen || scr.webkitRequestFullscreen;
        if (req) { try { req.call(scr); scr.focus(); } catch (e) {  } }
    },
    stop: function () {
        if (this.em) { try { this.em.destroy(); } catch (e) {  } }
        this.em = null; this.running = false;
        const scr = this.body && this.body.querySelector('#bl-screen'); if (scr) scr.innerHTML = '';
        this.msg = tl('l.berke_linux.stopped'); this.renderAll();
    },
    saveState: async function () {
        if (!this.em) return;
        try {
            const buf = await new Promise((res, rej) => {
                try { const r = this.em.save_state((err, b) => err ? rej(err) : res(b)); if (r && typeof r.then === 'function') r.then(res, rej); } catch (e) { rej(e); }
            });
            await this.put('state', new Blob([buf]), 'application/octet-stream', 'state');
            await this.refreshMeta(); this.msg = tl('l.berke_linux.state_saved_size', { size: this.fmt(buf.byteLength) });
        } catch (e) { this.msg = tl('l.berke_linux.save_failed') + String(e && e.message || e); }
        this.renderAll();
    },
    restoreState: async function () {
        if (!this.em || !this.meta.state) return;
        try {
            const c = await this.store(); const r = await c.match(this._k('state'));
            await this.em.restore_state(await r.arrayBuffer());
            this.msg = tl('l.berke_linux.state_restored');
        } catch (e) { this.msg = tl('l.berke_linux.restore_failed_needs_the_same_image_memo') + String(e && e.message || e); }
        this.renderAll();
    },

    render: async function (body) {
        this.body = body; this.loadCfg(); await this.refreshMeta();
        if (!this.body || !this.body.isConnected) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        this.body.innerHTML = `<div style="height:100%;overflow:auto;box-sizing:border-box;padding:12px 14px;color:#e6e9f5;font-size:13px;line-height:1.45">
            <div style="font-weight:800;font-size:16px;margin-bottom:2px">🐧 ${E(T('BerkeLinux (v86)', 'BerkeLinux (v86)'))}</div>
            <div style="opacity:.75;margin-bottom:8px">${E(T('Tarayıcıda x86 sanal makine. Motor ve imaj BerkeOS ile gelmez; bir kez indirilir/seçilir, sonra internetsiz çalışır.', 'An x86 virtual machine in your browser. Engine and image don’t ship with BerkeOS; download/pick them once, then it works offline.'))}</div>
            <div style="margin-bottom:8px">
                <div style="font-size:12px;opacity:.65;margin-top:4px">${E(T('Windows 95/98 için kendi disk imajını (.img) "Dosya seç" ile ekle, tür "Disk", bellek 128–256 MB. Win9x imajı BerkeOS ile gelmez.', 'For Windows 95/98 add your own disk image (.img) via "Pick file", type "Disk", 128–256 MB. Win9x images don’t ship with BerkeOS.'))}</div></div>
            <div id="bl-rows"></div>
            <div style="margin:10px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <label>${E(T('Bellek', 'Memory'))} <select id="bl-mem" class="lite-select">${this.MEM_OPTS.map(m => `<option value="${m}" ${m === this.cfg.mem ? 'selected' : ''}>${m >= 1024 ? (m / 1024) + ' GB' : m + ' MB'}</option>`).join('')}</select></label>
                <label>${E(T('İmaj türü', 'Image type'))} <select id="bl-kind" class="lite-select"><option value="cdrom" ${this.cfg.kind === 'cdrom' ? 'selected' : ''}>CD-ROM (.iso)</option><option value="hda" ${this.cfg.kind === 'hda' ? 'selected' : ''}>${E(T('Disk (.img)', 'Disk (.img)'))}</option><option value="fda" ${this.cfg.kind === 'fda' ? 'selected' : ''}>${E(T('Disket (.img / .flp)', 'Floppy (.img / .flp)'))}</option></select></label>
            </div>
            <div id="bl-ctl" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"></div>
            <div id="bl-msg" style="min-height:18px;opacity:.85;margin-bottom:6px"></div>
            <div id="bl-screen" tabindex="0" style="background:#000;color:#ddd;border-radius:8px;overflow:auto;max-width:100%;min-height:240px;height:60vh"></div>
            <div style="margin-top:10px;font-size:12px;opacity:.65">${E(T('İzinli indirme adresleri: ' + this.ENGINE_CSP_HOSTS + '. Dosya paylaşımı (9p) bu sürümde yok. v86 yavaştır; hafif imajlar seç.', 'Allowed download hosts: ' + this.ENGINE_CSP_HOSTS + '. No file sharing (9p) in this version. v86 is slow; pick lightweight images.'))}</div>
        </div>`;
        const mem = this.body.querySelector('#bl-mem'), kind = this.body.querySelector('#bl-kind');
        mem.onchange = () => { this.cfg.mem = parseInt(mem.value, 10); this.saveCfg(); };
        kind.onchange = () => { this.cfg.kind = kind.value; this.saveCfg(); };
        if (!document.getElementById('bl-style')) {
            const st = document.createElement('style'); st.id = 'bl-style';
            st.textContent = '#bl-screen{cursor:none!important;display:flex;align-items:center;justify-content:center}' +
                '#bl-screen canvas{width:100%!important;height:auto!important;max-height:100%;object-fit:contain;image-rendering:auto}' +
                '#bl-screen>div{max-width:100%}' +
                '#bl-screen:fullscreen,#bl-screen:-webkit-full-screen{width:100vw!important;height:100vh!important;background:#000;border-radius:0}' +
                '#bl-screen:fullscreen canvas,#bl-screen:-webkit-full-screen canvas{width:100%!important;height:100%!important;object-fit:contain}';
            document.head.appendChild(st);
        }
        const scr = this.body.querySelector('#bl-screen');
        scr.addEventListener('focusin', () => { try { this.em && this.em.keyboard_set_status(true); } catch (e) {  } });
        scr.addEventListener('focusout', () => { try { this.em && this.em.keyboard_set_status(false); } catch (e) {  } });
        scr.addEventListener('mousedown', () => scr.focus());
        this.renderAll();
    },
    renderAll: function () { this.renderRows(); this.renderCtl(); this.renderMsg(); },
    renderMsg: function () { const m = this.body && this.body.querySelector('#bl-msg'); if (m) m.textContent = this.msg || ''; },
    setRow: function (key, text, isErr) {
        const el = this.body && this.body.querySelector('#bl-st-' + key); if (!el) return;
        el.textContent = text; el.style.color = isErr ? '#ffb3b3' : '';
    },
    renderRows: function () {
        const host = this.body && this.body.querySelector('#bl-rows'); if (!host) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        const dis = this.running ? 'disabled' : '';
        host.innerHTML = this.FILES.map(f => {
            const m = this.meta[f.key];
            const st = m ? `✅ ${E(this.fmt(m.size))}${m.sha ? ' · sha256 ' + E(m.sha.slice(0, 12)) + '…' : ''}${m.name ? ' · ' + E(m.name) : ''}` : E(T('yok', 'missing'));
            return `<div style="margin-bottom:8px;padding:8px;border-radius:10px;background:rgba(255,255,255,.05)">
                <div style="font-weight:700">${E(T(f.tr, f.en))} <span id="bl-st-${f.key}" style="font-weight:400;opacity:.85;margin-left:6px">${st}</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
                    <input data-k="${f.key}" class="bl-url" ${dis} placeholder="https://…" value="${E(this.cfg.urls[f.key])}" style="flex:1;min-width:160px;padding:5px 7px;border-radius:7px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff">
                    <button class="lite-btn small" ${dis} onclick="BerkeLinux.download('${f.key}')">⬇ ${E(T('İndir', 'Download'))}</button>
                    <button class="lite-btn small" ${dis} onclick="BerkeLinux.pick('${f.key}')">📂 ${E(T('Dosya seç', 'Pick file'))}</button>
                    ${m ? `<button class="lite-btn small danger" ${dis} onclick="BerkeLinux.remove('${f.key}')">🗑</button>` : ''}
                </div></div>`;
        }).join('');
        host.querySelectorAll('.bl-url').forEach(inp => { inp.onchange = () => { this.cfg.urls[inp.dataset.k] = inp.value.trim(); this.saveCfg(); }; });
    },
    renderCtl: function () {
        const host = this.body && this.body.querySelector('#bl-ctl'); if (!host) return;
        const T = this.T.bind(this), E = this.esc.bind(this);
        host.innerHTML = this.running
            ? `<button class="lite-btn" onclick="BerkeLinux.fullscreen()">⛶ ${E(T('Tam ekran', 'Fullscreen'))}</button>
               <button class="lite-btn danger" onclick="BerkeLinux.stop()">⏹ ${E(T('Durdur', 'Stop'))}</button>
               <button class="lite-btn" onclick="BerkeLinux.saveState()">💾 ${E(T('Durumu kaydet', 'Save state'))}</button>
               ${this.meta.state ? `<button class="lite-btn" onclick="BerkeLinux.restoreState()">↩ ${E(T('Durumu geri yükle', 'Restore state'))}</button>` : ''}`
            : `<button class="lite-btn primary" onclick="BerkeLinux.start()">▶ ${E(T('Başlat', 'Start'))}</button>`;
    },
    teardown: function () {
        if (this.em) { try { this.em.destroy(); } catch (e) {  } }
        this.em = null; this.running = false;
        this.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {  } }); this.urls = [];
        this.body = null;
    }
};
window.BerkeLinux = BerkeLinux;
LiteApps.register('berkelinux', { setup: (win, body) => { BerkeLinux.msg = ''; BerkeLinux.render(body); }, teardown: () => BerkeLinux.teardown() });
