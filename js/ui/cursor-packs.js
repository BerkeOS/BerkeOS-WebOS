
(function () {
    'use strict';

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const notify = (ic, msg) => { try { if (window.LiteUI && LiteUI.notify) LiteUI.notify(ic, msg, ic, true); } catch (e) {  } };

    const LS_KEY = 'berkeos_cursor_pack_v2';
    const DB_NAME = 'berkeos-cursor-packs', STORE = 'packs';
    const STYLE_ID = 'cursor-pack-style';
    const MAX_FILE = 2 * 1024 * 1024, MAX_TOTAL = 20 * 1024 * 1024, MAX_ENTRIES = 300;
    const SIZES = [24, 32, 48, 64];

    const ROLES = [
        { id: 'default',    kw: ['default', 'auto'],                            hot: [0.05, 0.05], label: 'l.cursor_packs.normal' },
        { id: 'link',       kw: ['pointer'],                                    hot: [0.33, 0.05], label: 'l.cursor_packs.link' },
        { id: 'text',       kw: ['text', 'vertical-text'],                      hot: [0.5, 0.5],   label: 'l.cursor_packs.text' },
        { id: 'wait',       kw: ['wait'],                                       hot: [0.5, 0.5],   label: 'l.cursor_packs.busy' },
        { id: 'progress',   kw: ['progress'],                                   hot: [0.05, 0.05], label: 'l.cursor_packs.working' },
        { id: 'help',       kw: ['help'],                                       hot: [0.05, 0.05], label: 'l.cursor_packs.help' },
        { id: 'move',       kw: ['move', 'all-scroll'],                         hot: [0.5, 0.5],   label: 'l.cursor_packs.move' },
        { id: 'crosshair',  kw: ['crosshair', 'cell'],                          hot: [0.5, 0.5],   label: 'l.cursor_packs.precision' },
        { id: 'notAllowed', kw: ['not-allowed', 'no-drop'],                     hot: [0.5, 0.5],   label: 'l.cursor_packs.unavailable' },
        { id: 'grab',       kw: ['grab'],                                       hot: [0.5, 0.5],   label: 'l.cursor_packs.grab' },
        { id: 'grabbing',   kw: ['grabbing'],                                   hot: [0.5, 0.5],   label: 'l.cursor_packs.grabbing' },
        { id: 'ewResize',   kw: ['ew-resize', 'col-resize', 'e-resize', 'w-resize'], hot: [0.5, 0.5], label: 'l.cursor_packs.horizontal_resize' },
        { id: 'nsResize',   kw: ['ns-resize', 'row-resize', 'n-resize', 's-resize'], hot: [0.5, 0.5], label: 'l.cursor_packs.vertical_resize' },
        { id: 'neswResize', kw: ['nesw-resize', 'ne-resize', 'sw-resize'],      hot: [0.5, 0.5],   label: 'l.cursor_packs.diagonal_resize_1' },
        { id: 'nwseResize', kw: ['nwse-resize', 'nw-resize', 'se-resize'],      hot: [0.5, 0.5],   label: 'l.cursor_packs.diagonal_resize_2' }
    ];
    const ROLE_BY_ID = {}; ROLES.forEach(r => { ROLE_BY_ID[r.id] = r; });
    const KW_TO_ROLE = {}; ROLES.forEach(r => r.kw.forEach(k => { KW_TO_ROLE[k] = r.id; }));
    const FALLBACK_KW = { default: 'default', link: 'pointer', text: 'text', wait: 'wait', progress: 'progress', help: 'help', move: 'move', crosshair: 'crosshair', notAllowed: 'not-allowed', grab: 'grab', grabbing: 'grabbing', ewResize: 'ew-resize', nsResize: 'ns-resize', neswResize: 'nesw-resize', nwseResize: 'nwse-resize' };

    const GUESS = [
        ['grabbing', /grabbing|closedhand|dragging/], ['grab', /grab|openhand|hand_?open/],
        ['notAllowed', /notallowed|unavailable|forbidden|nodrop|^no$|denied|block/],
        ['progress', /progress|working|appstarting|backgroundbusy/], ['wait', /busy|wait|loading|hourglass|spinner/],
        ['help', /help|question/], ['crosshair', /cross|precision|target/],
        ['move', /^move|allscroll|fleur|^drag$/], ['text', /text|ibeam|beam|caret/],
        ['nwseResize', /nwse|diagonal1|diag1|resize.?nw|resize.?se/], ['neswResize', /nesw|diagonal2|diag2|resize.?ne|resize.?sw/],
        ['nsResize', /nsresize|vertical|updown|resize.?ns|rowresize/], ['ewResize', /ewresize|horizontal|leftright|resize.?ew|colresize/],
        ['link', /link|hand|finger|pointer$|^pointer|pointing/],
        ['default', /arrow|normal|default|select|^cursor$|^pointer$|^main/]
    ];
    function guessRole(base) {
        const n = base.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '');
        if (n === 'pointer') return 'default';
        for (const [role, re] of GUESS) if (re.test(n)) return role;
        return null;
    }

    let dbP = null;
    function db() {
        if (dbP) return dbP;
        dbP = new Promise((res, rej) => {
            const rq = indexedDB.open(DB_NAME, 1);
            rq.onupgradeneeded = () => { rq.result.createObjectStore(STORE, { keyPath: 'id' }); };
            rq.onsuccess = () => res(rq.result);
            rq.onerror = () => rej(rq.error);
        });
        return dbP;
    }
    const tx = (mode, fn) => db().then(d => new Promise((res, rej) => {
        const t = d.transaction(STORE, mode); const st = t.objectStore(STORE); const rq = fn(st);
        t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error);
    }));
    const dbAll = () => tx('readonly', s => s.getAll()).then(r => r || []);
    const dbGet = (id) => tx('readonly', s => s.get(id));
    const dbPut = (p) => tx('readwrite', s => s.put(p));
    const dbDel = (id) => tx('readwrite', s => s.delete(id));

    const P = {
        default: '<path d="M4.04 4.69a.5.5 0 0 1 .65-.65l16 6.5a.5.5 0 0 1-.06.95l-6.13 1.58a2 2 0 0 0-1.43 1.44l-1.58 6.12a.5.5 0 0 1-.95.07z"/>',
        link: '<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
        text: '<path d="M17 22h-1a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h1"/><path d="M7 22h1a4 4 0 0 0 4-4v-1"/><path d="M7 2h1a4 4 0 0 1 4 4v1"/>',
        wait: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
        progress: '<path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
        move: '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/>',
        crosshair: '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
        notAllowed: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
        grab: '<rect x="6.2" y="4.5" width="3.3" height="10" rx="1.65"/><rect x="9.6" y="3" width="3.3" height="11" rx="1.65"/><rect x="13" y="4" width="3.3" height="10.5" rx="1.65"/><rect x="16.3" y="6.2" width="3" height="8.5" rx="1.5"/><rect x="3.4" y="11.5" width="3.2" height="8" rx="1.6" transform="rotate(-32 5 15.5)"/><rect x="6" y="10" width="13.3" height="11" rx="4.6"/>',
        grabbing: '<rect x="6" y="7" width="3.3" height="6.5" rx="1.65"/><rect x="9.4" y="6" width="3.3" height="7" rx="1.65"/><rect x="12.8" y="6.2" width="3.3" height="7" rx="1.65"/><rect x="16.1" y="7.4" width="3" height="6.2" rx="1.5"/><rect x="5" y="9.5" width="14.3" height="10.5" rx="4.6"/><rect x="3.6" y="12.5" width="3.2" height="7" rx="1.6" transform="rotate(-25 5.2 16)"/>',        ewResize: '<path d="m18 8 4 4-4 4"/><path d="m6 8-4 4 4 4"/><path d="M2 12h20"/>',
        ewResize: '<path d="m18 8 4 4-4 4"/><path d="m6 8-4 4 4 4"/><path d="M2 12h20"/>',
        nsResize: '<path d="m8 6 4-4 4 4"/><path d="m8 18 4 4 4-4"/><path d="M12 2v20"/>',
        neswResize: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/>',
        nwseResize: '<g transform="translate(24 0) scale(-1 1)"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/></g>'
    };
    const LINES = {
        grab: '<path d="M9.55 6.5V11.5M12.95 6V11.5M16.3 8V11.5"/>',
        grabbing: '<path d="M9.35 8.6V12.6M12.75 8.6V12.6M16.05 9.2V12.6"/>'
    };
    const HOT24 = { default: [4.5, 4.5], link: [8, 2.5], help: [2, 2], progress: [3, 3] };
    function svgPack(id, name, main, outline, fillArrow) {
        const files = {};
        ROLES.forEach(r => {
            const body = P[r.id];
            const fill = ((r.id === 'default' && fillArrow) || r.id === 'grab' || r.id === 'grabbing') ? main : 'none';
            const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">'
                + '<g fill="none" stroke="' + outline + '" stroke-width="4.4">' + body + '</g>'
                + '<g fill="' + fill + '" stroke="' + main + '" stroke-width="2">' + body + '</g>'
                + (LINES[r.id] ? '<g fill="none" stroke="' + outline + '" stroke-width="1.3">' + LINES[r.id] + '</g>' : '') + '</svg>';
            const h = HOT24[r.id];
            files[r.id] = { svg: svg, hx: h ? h[0] / 24 : r.hot[0], hy: h ? h[1] / 24 : r.hot[1] };
        });
        return { id: id, name: name, builtin: true, files: files };
    }
    const OL = '#1a1a1a';
    const DESIGNS = {
        christmas: { main: '#ff4d4d', outline: '#4a1208', hot: [4.5, 4.5], shape: (alt) => {
            const d = 'M4.5 4.5L13 13C15.2 15.2 18.4 14.4 19.2 17C20 19.8 17.4 21.4 15.4 20.2';
            return '<path d="' + d + '" fill="none" stroke="#3a0d0d" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>'
                + '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
                + '<path d="' + d + '" fill="none" stroke="' + (alt ? '#2fbf5b' : '#e5243b') + '" stroke-width="4" stroke-dasharray="2.1 2.1" stroke-dashoffset="0.4"/>';
        } },
        forest: { main: '#ffb454', outline: '#1c2a12', hot: [3.5, 3.5], shape: (alt) => {
            const d = 'M3.5 3.5C12 3 20.5 7.5 20.5 20.5C8.5 21 2.5 13.5 3.5 3.5Z';
            return '<path d="' + d + '" fill="' + (alt ? '#f0a43a' : '#6fcf5a') + '" stroke="#12240c" stroke-width="2" stroke-linejoin="round"/>'
                + '<path d="M3.5 3.5L16 16M9 9.5l4-1.2M12 12.5l1.2 4" fill="none" stroke="#12240c" stroke-width="1.3" stroke-linecap="round"/>';
        } },
        sakura: { main: '#ff8fc4', outline: '#3b0a45', hot: [4, 4], shape: (alt) => {
            const d = 'M4 4C11 2.5 20.5 8 20 14.5C19.7 18 16.5 20 14.2 18.6L12.6 20.6L11.6 17.8C6 15 3 9.5 4 4Z';
            return '<path d="' + d + '" fill="' + (alt ? '#ffd0e6' : '#ff9fcb') + '" stroke="#4a0f50" stroke-width="2" stroke-linejoin="round"/>'
                + '<path d="M5.5 5.5C10 8 14 11 17 16" fill="none" stroke="#e0508f" stroke-width="1.3" stroke-linecap="round"/>';
        } },
        halloween: { main: '#ff9a2e', outline: '#2a0a4a', hot: [4.5, 3.5], shape: (alt) => {
            const f = alt ? '#ffb347' : '#ff8a1f';
            return '<path d="M10 8.5C9 6.5 7.5 5 4.5 3.5" fill="none" stroke="#2a0a4a" stroke-width="4.2" stroke-linecap="round"/>'
                + '<path d="M10 8.5C9 6.5 7.5 5 4.5 3.5" fill="none" stroke="#5ab04a" stroke-width="2.2" stroke-linecap="round"/>'
                + '<ellipse cx="14" cy="15" rx="8.6" ry="7.3" fill="' + f + '" stroke="#2a0a4a" stroke-width="2"/>'
                + '<path d="M9.6 12.2l2.2 1.6-2.4.4zM18.4 12.2l-2.2 1.6 2.4.4zM10 17.4l1.4 1.2 1.2-1 1.4 1.2 1.2-1.2 1.4 1 1.2-1.2" fill="#2a0a4a" stroke="#2a0a4a" stroke-width="1.1" stroke-linejoin="round"/>';
        } },
        ember: { main: '#ff6a2a', outline: '#2b0a05', hot: [5.1, 4.2], shape: (alt) => {
            return '<g transform="rotate(-35 12 14)">'
                + '<path d="M12 2C13 6 19.2 9 19.2 15A7.2 7.2 0 0 1 4.8 15C4.8 12 6.8 10.4 7.9 8.2C8.8 10.2 9.9 10.4 10.6 9.6C10.2 6.4 11 4 12 2Z" fill="' + (alt ? '#ff8a3a' : '#ff5a1f') + '" stroke="#3a0d05" stroke-width="2" stroke-linejoin="round"/>'
                + '<path d="M12 10.5C12.6 13 15.4 14 15.4 16.8A3.4 3.4 0 0 1 8.6 16.8C8.6 15.2 10 14.4 10.6 13C11.2 13.6 11.8 13.4 12 10.5Z" fill="#ffd54a"/></g>';
        } }
    };
    function designPack(id, name, key) {
        const d = DESIGNS[key], pk = svgPack(id, name, d.main, d.outline, true);
        const mk = (alt) => '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' + d.shape(alt) + '</svg>';
        pk.files.default = { svg: mk(false), hx: d.hot[0] / 24, hy: d.hot[1] / 24 };
        pk.files.link = { svg: mk(true), hx: d.hot[0] / 24, hy: d.hot[1] / 24 };
        return pk;
    }
    const BUILTIN = [
        svgPack('builtin:night', tl('l.cursor_packs.night_white'), '#ffffff', '#111318', true),
        svgPack('builtin:day', tl('l.cursor_packs.day_black'), '#111318', '#ffffff', true),
        svgPack('builtin:neon', 'Neon', '#00d4ff', '#06122b', true),
        designPack('builtin:ed-christmas', tl('l.cursor_packs.ed_christmas'), 'christmas'),
        designPack('builtin:ed-forest', tl('l.cursor_packs.ed_forest'), 'forest'),
        designPack('builtin:ed-sakura', tl('l.cursor_packs.ed_sakura'), 'sakura'),
        designPack('builtin:ed-halloween', tl('l.cursor_packs.ed_halloween'), 'halloween'),
        designPack('builtin:ed-ember', tl('l.cursor_packs.ed_ember'), 'ember')
    ];

    function loadImg(src) {
        return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('decode')); i.src = src; });
    }
    function fileToImg(blob) {
        const u = URL.createObjectURL(blob);
        return loadImg(u).then(i => { setTimeout(() => URL.revokeObjectURL(u), 3000); return i; }, e => { URL.revokeObjectURL(u); throw e; });
    }
    function curInfo(buf) {
        try {
            const dv = new DataView(buf);
            if (dv.byteLength < 22 || dv.getUint16(0, true) !== 0 || dv.getUint16(2, true) !== 2) return null;
            return { w: dv.getUint8(6) || 256, h: dv.getUint8(7) || 256, x: dv.getUint16(10, true), y: dv.getUint16(12, true) };
        } catch (e) { return null; }
    }
    async function rasterize(file, size) {
        let img;
        if (file.svg) img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(file.svg));
        else img = await fileToImg(file.blob);
        const sw = img.naturalWidth || 24, sh = img.naturalHeight || 24;
        const sc = Math.min(size / sw, size / sh);
        const dw = Math.max(1, Math.round(sw * sc)), dh = Math.max(1, Math.round(sh * sc));
        const c = document.createElement('canvas'); c.width = dw; c.height = dh;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = !(sc >= 2 && !file.svg);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, dw, dh);
        const x = Math.min(dw - 1, Math.max(0, Math.round((file.hx == null ? 0 : file.hx) * dw)));
        const y = Math.min(dh - 1, Math.max(0, Math.round((file.hy == null ? 0 : file.hy) * dh)));
        return { url: c.toDataURL('image/png'), x: x, y: y };
    }

    async function inflateRaw(u8) {
        const ds = new DecompressionStream('deflate-raw');
        const out = new Blob([u8]).stream().pipeThrough(ds);
        return new Response(out).arrayBuffer();
    }
    async function unzip(buf) {
        const u8 = new Uint8Array(buf), dv = new DataView(buf);
        let e = u8.length - 22;
        while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
        if (e < 0) throw new Error('zip');
        const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
        const dec = new TextDecoder('utf-8'); const out = []; let total = 0;
        for (let i = 0; i < n && i < MAX_ENTRIES; i++) {
            if (dv.getUint32(p, true) !== 0x02014b50) break;
            const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true);
            const csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
            const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
            const lho = dv.getUint32(p + 42, true);
            const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
            p += 46 + nl + el + cl;
            if (name.endsWith('/') || (flags & 1) || /(^|\/)__MACOSX\//.test(name)) continue;
            if (usize > MAX_FILE) continue;
            total += usize; if (total > MAX_TOTAL) break;
            const ln = dv.getUint16(lho + 26, true), le = dv.getUint16(lho + 28, true);
            const start = lho + 30 + ln + le;
            const data = u8.subarray(start, start + csize);
            let bytes;
            try { bytes = method === 0 ? data.slice().buffer : method === 8 ? await inflateRaw(data) : null; } catch (er) { bytes = null; }
            if (bytes) out.push({ name: name, buf: bytes });
        }
        return out;
    }

    const MIME = { png: 'image/png', svg: 'image/svg+xml', gif: 'image/gif', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', cur: 'image/x-icon', ico: 'image/x-icon', apng: 'image/png' };
    const extOf = (n) => (n.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
    const baseOf = (n) => n.split('/').pop();

    async function importFiles(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return null;
        const entries = []; let meta = null, skippedAni = 0, zipName = '';
        for (const f of files) {
            const ext = extOf(f.name);
            if (ext === 'zip') {
                zipName = f.name.replace(/\.zip$/i, '');
                try { (await unzip(await f.arrayBuffer())).forEach(en => entries.push(en)); }
                catch (e) { notify('⚠️', tl('l.cursor_packs.could_not_read_zip') + f.name); }
            } else if (f.size <= MAX_FILE) entries.push({ name: f.name, buf: await f.arrayBuffer() });
        }
        const jsonEn = entries.find(en => baseOf(en.name).toLowerCase() === 'pack.json' || baseOf(en.name).toLowerCase() === 'cursors.json');
        if (jsonEn) { try { meta = JSON.parse(new TextDecoder().decode(jsonEn.buf)); } catch (e) { meta = null; } }
        const imgs = entries.filter(en => MIME[extOf(en.name)]);
        entries.forEach(en => { if (extOf(en.name) === 'ani') skippedAni++; });

        const assigned = {};
        if (meta && meta.cursors && typeof meta.cursors === 'object') {
            Object.keys(meta.cursors).forEach(role => {
                if (!ROLE_BY_ID[role]) return;
                const want = String(meta.cursors[role]).toLowerCase();
                const en = imgs.find(x => x.name.toLowerCase() === want || baseOf(x.name).toLowerCase() === baseOf(want));
                if (en) assigned[role] = en;
            });
        }
        imgs.forEach(en => { const r = guessRole(baseOf(en.name)); if (r && !assigned[r]) assigned[r] = en; });
        if (!Object.keys(assigned).length && imgs.length === 1) assigned.default = imgs[0];
        if (!Object.keys(assigned).length) {
            notify('⚠️', tl('l.cursor_packs.no_cursors_recognised_name_files_arrow_h'));
            return null;
        }

        const out = {}; let bad = 0;
        for (const role of Object.keys(assigned)) {
            const en = assigned[role], ext = extOf(en.name);
            const blob = new Blob([en.buf], { type: MIME[ext] });
            let img; try { img = await fileToImg(blob); } catch (e) { bad++; continue; }
            const w = img.naturalWidth || 32, h = img.naturalHeight || 32;
            let hx = null, hy = null;
            const mh = meta && meta.hotspots && meta.hotspots[role];
            if (Array.isArray(mh) && mh.length === 2) { hx = mh[0] / w; hy = mh[1] / h; }
            else if (ext === 'cur') { const ci = curInfo(en.buf); if (ci) { hx = ci.x / (ci.w || w); hy = ci.y / (ci.h || h); } }
            if (hx == null) { hx = ROLE_BY_ID[role].hot[0]; hy = ROLE_BY_ID[role].hot[1]; }
            out[role] = { blob: blob, hx: Math.min(1, Math.max(0, hx)), hy: Math.min(1, Math.max(0, hy)), w: w, h: h };
        }
        if (!Object.keys(out).length) { notify('⚠️', tl('l.cursor_packs.images_could_not_be_decoded')); return null; }

        const name = String((meta && meta.name) || zipName || (files.length === 1 ? files[0].name.replace(/\.[a-z0-9]+$/i, '') : tl('l.cursor_packs.custom_pack')) ).slice(0, 40);
        const pack = { id: 'u' + Date.now().toString(36), name: name, author: String((meta && meta.author) || '').slice(0, 40), created: Date.now(), files: out };
        await dbPut(pack);
        const n = Object.keys(out).length;
        notify('🖱️', tl('l.cursor_packs.name_imported_n_cursors', { name, n })
            + (n < ROLES.length ? ' · ' + tl('l.cursor_packs.missing_roles_keep_the_system_cursor_add') : '')
            + (skippedAni ? ' · ' + tl('l.cursor_packs.ani_skipped_unsupported') : '')
            + (bad ? ' · ' + bad + ' ' + tl('l.cursor_packs.failed') : ''));
        return pack;
    }

    const state = { active: '', size: 32 };
    let styleEl = null, curPack = null, curRoles = null, scanTimer = 0;
    function loadState() {
        try { const s = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); state.active = s.active || ''; state.size = SIZES.indexOf(s.size) >= 0 ? s.size : 32; } catch (e) {  }
    }
    function saveState() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {  } }

    async function getPack(id) {
        if (!id) return null;
        const b = BUILTIN.find(p => p.id === id); if (b) return b;
        return (await dbGet(id)) || null;
    }

    function scanRules(roles) {
        const out = [];
        const walk = (rules, wrap) => {
            for (let i = 0; i < rules.length; i++) {
                const r = rules[i];
                try {
                    if (r.type === 1) {
                        const c = r.style && r.style.getPropertyValue('cursor');
                        if (!c || /url\(/i.test(c)) continue;
                        const kw = c.trim().split(',').pop().trim().toLowerCase().replace(/\s*!important$/, '');
                        const role = KW_TO_ROLE[kw];
                        if (role && roles[role]) out.push(wrap(r.selectorText + '{cursor:var(--cp-' + role + ') !important}'));
                    } else if (r.type === 4) walk(r.cssRules, s => wrap('@media ' + (r.conditionText || r.media.mediaText) + '{' + s + '}'));
                    else if (r.type === 12) walk(r.cssRules, s => wrap('@supports ' + r.conditionText + '{' + s + '}'));
                } catch (e) {  }
            }
        };
        Array.prototype.forEach.call(document.styleSheets, (sh) => {
            if (sh.ownerNode && sh.ownerNode.id === STYLE_ID) return;
            let rules; try { rules = sh.cssRules; } catch (e) { return; }
            if (rules) walk(rules, s => s);
        });
        return out;
    }

    function buildCss() {
        if (!curRoles) return '';
        let vars = '', css = '';
        Object.keys(curRoles).forEach(r => {
            const v = curRoles[r];
            vars += '--cp-' + r + ':url("' + v.url + '") ' + v.x + ' ' + v.y + ',' + FALLBACK_KW[r] + ';';
        });
        css += ':root{' + vars + '}';
        css += scanRules(curRoles).join('\n');
        ROLES.forEach(r => {
            if (!curRoles[r.id]) return;
            r.kw.forEach(k => { css += '[style*="cursor:' + k + '"],[style*="cursor: ' + k + '"]{cursor:var(--cp-' + r.id + ') !important}'; });
        });
        return css;
    }

    function writeStyle() {
        syncHover();
        if (!curRoles) { if (styleEl) { styleEl.remove(); styleEl = null; } return; }
        if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = STYLE_ID; }
        styleEl.textContent = buildCss();
        document.head.appendChild(styleEl);
    }
    let hoverOn = false, hoverEl = null, hoverSave = null, hoverT = 0, hoverRaf = 0, hx = 0, hy = 0, hTarget = null;
    const TEXT_INPUT = /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/;
    function clearHover() {
        if (!hoverEl) return;
        try {
            const st = hoverEl.style;
            if (st.getPropertyValue('cursor') === hoverSave.val) {
                if (hoverSave.prev) st.setProperty('cursor', hoverSave.prev, hoverSave.pri); else st.removeProperty('cursor');
            }
        } catch (e) {  }
        hoverEl = null; hoverSave = null;
    }
    function isTextAt(el, x, y, cs) {
        const tag = el.tagName;
        if (tag === 'TEXTAREA' || el.isContentEditable) return true;
        if (tag === 'INPUT' && TEXT_INPUT.test((el.getAttribute('type') || 'text').toLowerCase())) return true;
        const us = cs.userSelect || cs.webkitUserSelect;
        if (us === 'none') return false;
        for (let n = el.firstChild; n; n = n.nextSibling) {
            if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            const rects = rg.getClientRects();
            for (let i = 0; i < rects.length; i++) { const q = rects[i]; if (x >= q.left && x <= q.right && y >= q.top && y <= q.bottom) return true; }
        }
        return false;
    }
    function resolveAt(x, y, el) {
        if (!curRoles || !el || el.nodeType !== 1 || !el.style) return;
        clearHover();
        const cs = getComputedStyle(el);
        const c = (cs.cursor || '').toLowerCase();
        if (c.indexOf('url(') >= 0) return;
        const kw = c.split(',').pop().trim();
        let role = KW_TO_ROLE[kw];
        if (!role && (kw === 'auto' || !kw)) role = isTextAt(el, x, y, cs) ? 'text' : 'default';
        if (!role || !curRoles[role]) return;
        const val = 'var(--cp-' + role + ')';
        hoverSave = { prev: el.style.getPropertyValue('cursor'), pri: el.style.getPropertyPriority('cursor'), val: val };
        el.style.setProperty('cursor', val, 'important');
        hoverEl = el; hoverT = performance.now();
    }
    function onHoverMove(e) {
        hx = e.clientX; hy = e.clientY; hTarget = e.target;
        if (hoverRaf) return;
        hoverRaf = requestAnimationFrame(() => {
            hoverRaf = 0;
            if (hTarget === hoverEl && performance.now() - hoverT < 70) return;
            try { resolveAt(hx, hy, hTarget); } catch (er) {  }
        });
    }
    function onHoverPress() { hoverT = 0; setTimeout(() => { try { resolveAt(hx, hy, hTarget); } catch (er) {  } }, 30); }
    function syncHover() {
        if (curRoles && !hoverOn) {
            hoverOn = true;
            document.addEventListener('mousemove', onHoverMove, { capture: true, passive: true });
            document.addEventListener('mousedown', onHoverPress, true);
            document.addEventListener('mouseup', onHoverPress, true);
        } else if (!curRoles && hoverOn) {
            hoverOn = false;
            document.removeEventListener('mousemove', onHoverMove, true);
            document.removeEventListener('mousedown', onHoverPress, true);
            document.removeEventListener('mouseup', onHoverPress, true);
            clearHover();
        }
    }

    function scheduleRescan() {
        if (!curRoles) return;
        clearTimeout(scanTimer); scanTimer = setTimeout(writeStyle, 350);
    }

    async function applyPack(pack) {
        if (!pack) { curPack = null; curRoles = null; writeStyle(); return; }
        const roles = {};
        for (const r of ROLES) {
            const f = pack.files[r.id]; if (!f) continue;
            try { roles[r.id] = await rasterize(f, state.size); } catch (e) {  }
        }
        if (!Object.keys(roles).length) { curPack = null; curRoles = null; writeStyle(); return; }
        curPack = pack; curRoles = roles; writeStyle();
    }

    async function use(id) {
        state.active = id || ''; saveState();
        await applyPack(await getPack(state.active));
        refreshUI();
    }
    async function setSize(px) {
        px = parseInt(px, 10); if (SIZES.indexOf(px) < 0) return;
        state.size = px; saveState();
        previewCache = {};
        await applyPack(await getPack(state.active));
        refreshUI();
    }
    async function setRole(packId, role, file) {
        if (!ROLE_BY_ID[role] || !file) return;
        const pack = await dbGet(packId); if (!pack) return;
        const ext = extOf(file.name);
        if (!MIME[ext] || file.size > MAX_FILE) { notify('⚠️', tl('l.cursor_packs.unsupported_or_too_large_file')); return; }
        const buf = await file.arrayBuffer();
        const blob = new Blob([buf], { type: MIME[ext] });
        let img; try { img = await fileToImg(blob); } catch (e) { notify('⚠️', tl('l.cursor_packs.image_could_not_be_decoded')); return; }
        const w = img.naturalWidth || 32, h = img.naturalHeight || 32;
        let hx = ROLE_BY_ID[role].hot[0], hy = ROLE_BY_ID[role].hot[1];
        if (ext === 'cur') { const ci = curInfo(buf); if (ci) { hx = ci.x / (ci.w || w); hy = ci.y / (ci.h || h); } }
        pack.files[role] = { blob: blob, hx: Math.min(1, Math.max(0, hx)), hy: Math.min(1, Math.max(0, hy)), w: w, h: h };
        await dbPut(pack); previewCache = {};
        if (state.active === packId) await applyPack(pack);
        refreshUI();
    }
    async function clearRole(packId, role) {
        const pack = await dbGet(packId); if (!pack || !pack.files[role]) return;
        delete pack.files[role];
        if (!Object.keys(pack.files).length) { await remove(packId); return; }
        await dbPut(pack); previewCache = {};
        if (state.active === packId) await applyPack(pack);
        refreshUI();
    }
    async function remove(id) {
        await dbDel(id);
        if (state.active === id) await use(''); else refreshUI();
    }
    async function reload() { loadState(); await applyPack(await getPack(state.active)); }

    let previewCache = {};
    async function previewOf(pack) {
        const key = pack.id + '@' + state.size; if (previewCache[key]) return previewCache[key];
        const res = [];
        for (const rid of ['default', 'link', 'text', 'wait']) {
            const f = pack.files[rid]; if (!f) continue;
            try { res.push((await rasterize(f, 28)).url); } catch (e) {  }
        }
        return (previewCache[key] = res);
    }

    async function rolePreview(pack, rid) {
        const key = pack.id + '#' + rid + '@24'; if (previewCache[key]) return previewCache[key];
        const f = pack.files[rid]; if (!f) return '';
        try { return (previewCache[key] = (await rasterize(f, 24)).url); } catch (e) { return ''; }
    }
    const openPacks = new Set();

    function settingsHtml() {
        let ic = '🖱️';
        try { if (window.IconSettings && IconSettings.render) ic = IconSettings.render('mouse', { size: 16 }); } catch (e) {  }
        return '<div class="settings-section" id="cp-section"><h4>' + ic + ' ' + tl('l.cursor_packs.cursor_pack') + '</h4>'
            + '<div id="cp-root" style="margin-top:10px;color:#888;font-size:12px;">…</div></div>';
    }

    async function rolesEditor(p) {
        const rows = [];
        for (const r of ROLES) {
            const has = !!p.files[r.id];
            const u = has ? await rolePreview(p, r.id) : '';
            rows.push('<div style="display:flex;align-items:center;gap:8px;padding:3px 0;">'
                + '<span style="width:30px;height:26px;display:inline-flex;align-items:center;justify-content:center;background:rgba(127,127,127,0.18);border-radius:6px;">' + (u ? '<img src="' + u + '" style="max-height:22px;max-width:26px;" alt="">' : '<span style="color:#666">–</span>') + '</span>'
                + '<span style="flex:1;font-size:11.5px;color:' + (has ? '#ddd' : '#888') + ';">' + esc(tl(r.label)) + '</span>'
                + '<button class="btn-secondary" data-cp-role="' + esc(p.id) + '|' + r.id + '" style="padding:3px 9px;font-size:11px;">' + (has ? tl('l.cursor_packs.replace') : tl('l.cursor_packs.add')) + '</button>'
                + (has ? '<button class="btn-secondary" data-cp-rolex="' + esc(p.id) + '|' + r.id + '" style="padding:3px 8px;font-size:11px;">✕</button>' : '')
                + '</div>');
        }
        const missing = ROLES.length - Object.keys(p.files).length;
        return '<details data-cp-d="' + esc(p.id) + '"' + (openPacks.has(p.id) ? ' open' : '') + ' style="margin-top:8px;"><summary style="cursor:pointer;color:#9db8ff;font-size:11.5px;">'
            + tl('l.cursor_packs.roles') + (missing ? ' · ' + missing + ' ' + tl('l.cursor_packs.missing_system_cursor_stays') : '')
            + '</summary><div style="margin-top:6px;">' + rows.join('') + '</div></details>';
    }

    let refreshBusy = false;
    async function refreshUI() {
        const root = document.getElementById('cp-root'); if (!root || refreshBusy) return;
        refreshBusy = true;
        try {
            const user = await dbAll().catch(() => []);
            user.sort((a, b) => (a.created || 0) - (b.created || 0));
            const all = BUILTIN.concat(user);
            const card = async (p) => {
                const active = state.active === p.id;
                const pv = await previewOf(p);
                const imgs = pv.map(u => '<img src="' + u + '" style="height:26px;width:auto;max-width:34px;object-fit:contain;image-rendering:auto;" alt="">').join('');
                const n = Object.keys(p.files).length;
                return '<div data-cp-id="' + esc(p.id) + '" style="flex:1 1 200px;max-width:260px;padding:12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid ' + (active ? 'var(--st-accent,#8b5cf6)' : 'rgba(255,255,255,0.06)') + ';">'
                    + '<div style="display:flex;gap:8px;align-items:center;min-height:30px;background:rgba(127,127,127,0.18);border-radius:8px;padding:4px 8px;">' + (imgs || '<span style="color:#888">–</span>') + '</div>'
                    + '<div style="margin-top:8px;color:#fff;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.name) + '</div>'
                    + '<div style="color:#888;font-size:11px;">' + (p.builtin ? tl('l.cursor_packs.built_in') : (p.author ? esc(p.author) + ' · ' : '') + tl('l.cursor_packs.imported')) + ' · ' + n + '/' + ROLES.length + ' ' + tl('l.cursor_packs.cursors') + '</div>'
                    + '<div style="display:flex;gap:6px;margin-top:8px;">'
                    + '<button class="' + (active ? 'btn-secondary' : 'btn-primary') + '" data-cp-use="' + esc(p.id) + '" style="padding:6px 12px;font-size:12px;"' + (active ? ' disabled' : '') + '>' + (active ? tl('l.cursor_packs.active') : tl('l.cursor_packs.apply')) + '</button>'
                    + (p.builtin ? '' : '<button class="btn-secondary" data-cp-del="' + esc(p.id) + '" style="padding:6px 12px;font-size:12px;">' + tl('l.cursor_packs.delete') + '</button>')
                    + '</div>'
                    + (p.builtin ? '' : await rolesEditor(p))
                    + '</div>';
            };
            const sysActive = !state.active;
            let html = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">'
                + '<label class="btn-primary" style="padding:8px 14px;font-size:12.5px;cursor:pointer;display:inline-block;">📦 ' + tl('l.cursor_packs.import_pack_zip_images')
                + '<input type="file" id="cp-file" multiple accept=".zip,.png,.svg,.gif,.webp,.jpg,.jpeg,.cur,.ico,.json,.ani" style="display:none"></label>'
                + '<label style="display:flex;align-items:center;gap:6px;color:#ccc;font-size:12.5px;">' + tl('l.cursor_packs.size')
                + ' <select id="cp-size" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;">'
                + SIZES.map(s => '<option value="' + s + '"' + (s === state.size ? ' selected' : '') + '>' + s + ' px</option>').join('') + '</select></label>'
                + '<button class="btn-secondary" data-cp-use="" style="padding:6px 12px;font-size:12px;"' + (sysActive ? ' disabled' : '') + '>' + (sysActive ? tl('l.cursor_packs.system_cursor') : tl('l.cursor_packs.use_system_cursor')) + '</button>'
                + '</div>'
                + '<details style="margin-top:10px;"><summary style="cursor:pointer;color:#9db8ff;font-size:12px;">' + tl('l.cursor_packs.how_to_make_a_pack') + '</summary>'
                + '<div style="margin-top:8px;color:#999;font-size:11.5px;line-height:1.6;">'
                + tl('l.cursor_packs.put_cursor_images_in_a_zip_png_svg_cur_g')
                + '</div></details>'
                + '<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px;">' + (await Promise.all(all.map(card))).join('') + '</div>';
            root.innerHTML = html;
            const fi = document.getElementById('cp-file');
            if (fi) fi.addEventListener('change', async () => {
                const pack = await importFiles(fi.files); fi.value = '';
                if (pack) { await use(pack.id); } else refreshUI();
            });
            root.querySelectorAll('details[data-cp-d]').forEach(d => d.addEventListener('toggle', () => { const id = d.getAttribute('data-cp-d'); if (d.open) openPacks.add(id); else openPacks.delete(id); }));
            const rf = document.createElement('input'); rf.type = 'file'; rf.accept = '.png,.svg,.gif,.webp,.jpg,.jpeg,.cur,.ico'; rf.style.display = 'none'; root.appendChild(rf);
            let pending = null;
            rf.addEventListener('change', () => { if (pending && rf.files[0]) setRole(pending[0], pending[1], rf.files[0]); rf.value = ''; });
            root.querySelectorAll('[data-cp-role]').forEach(b => b.addEventListener('click', () => { pending = b.getAttribute('data-cp-role').split('|'); rf.click(); }));
            root.querySelectorAll('[data-cp-rolex]').forEach(b => b.addEventListener('click', () => { const a = b.getAttribute('data-cp-rolex').split('|'); clearRole(a[0], a[1]); }));
            const sz = document.getElementById('cp-size'); if (sz) sz.addEventListener('change', () => setSize(sz.value));
            root.querySelectorAll('[data-cp-use]').forEach(b => b.addEventListener('click', () => use(b.getAttribute('data-cp-use'))));
            root.querySelectorAll('[data-cp-del]').forEach(b => b.addEventListener('click', () => {
                if (b._arm) { remove(b.getAttribute('data-cp-del')); return; }
                b._arm = true; b.textContent = tl('l.cursor_packs.sure');
                setTimeout(() => { if (b.isConnected) { b._arm = false; b.textContent = tl('l.cursor_packs.delete'); } }, 3000);
            }));
        } finally { refreshBusy = false; }
    }

    function wireSettings() { refreshUI(); }

    function init() {
        loadState();
        if (state.active) getPack(state.active).then(p => { if (p) applyPack(p); else { state.active = ''; saveState(); } }).catch(() => { });
        try {
            new MutationObserver((muts) => {
                for (const m of muts) for (const n of m.addedNodes) {
                    if (n.nodeType === 1 && (n.tagName === 'STYLE' || n.tagName === 'LINK') && n.id !== STYLE_ID) { scheduleRescan(); return; }
                }
            }).observe(document.head, { childList: true });
        } catch (e) {  }
        document.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'LINK') scheduleRescan(); }, true);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.CursorPacks = { settingsHtml: settingsHtml, wireSettings: wireSettings, use: use, setSize: setSize, remove: remove, importFiles: importFiles, setRole: setRole, clearRole: clearRole, reload: reload, roles: ROLES.map(r => r.id) };
})();
