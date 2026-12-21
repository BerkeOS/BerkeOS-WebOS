(function () {
    'use strict';
    const AK = window.AK, L = AK.L, esc = AK.esc;
    const CFG_KEY = 'berkeos_yapboz_cfg';
    const COLORS = ['#ef6a63', '#f2a33a', '#5aa9e6', '#6bbf8a', '#b084e0', '#e58fb3', '#4cc3b5', '#c98a5b'];
    const WIKI_RE = /^https:\/\/upload\.wikimedia\.org\//;
    const LOGO = '<svg viewBox="0 0 48 48"><defs><linearGradient id="ybg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef6a63"/><stop offset="1" stop-color="#f2a33a"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#ybg)"/><path d="M13 13H21C21 8 29 8 29 13H36V21C41 21 41 29 36 29V36H13V29C18 29 18 21 13 21Z" fill="#fff"/><circle cx="24" cy="25" r="3" fill="#ef6a63"/></svg>';
    const ic = (p) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
    const ICONS = {
        eye: ic('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
        fit: ic('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>'),
        plus: ic('<path d="M12 5v14M5 12h14"/>'),
        minus: ic('<path d="M5 12h14"/>'),
        edges: ic('<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1" stroke-dasharray="2 2"/>'),
        bulb: ic('<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>'),
        menu: ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')
    };

    const CSS = `<style id="yb-css">
.yb-root{position:absolute;inset:0;container-type:size;display:flex;gap:12px;padding:12px;box-sizing:border-box;background:radial-gradient(120% 90% at 20% 0%,#f8f0e2 0%,#ecdcc2 55%,#dcc5a0 100%);color:#43372b;font-family:system-ui,'Segoe UI',sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none}
.yb-root *{box-sizing:border-box}
.yb-side{width:232px;flex:none;display:flex;flex-direction:column;gap:10px;min-height:0}
.yb-card{background:rgba(255,252,246,.94);border-radius:16px;box-shadow:0 6px 18px rgba(80,55,20,.16);padding:10px 12px}
.yb-brand{display:flex;align-items:center;gap:10px}
.yb-brand svg{width:40px;height:40px;flex:none}
.yb-brand b{display:block;font-size:15px}
.yb-brand small{color:#8c7b66;font-size:11.5px}
.yb-stats{display:flex;align-items:center;justify-content:space-between;gap:8px}
.yb-ring{width:44px;height:44px;flex:none;transform:rotate(-90deg)}
.yb-ring circle{fill:none;stroke-width:4}
.yb-ring .bg{stroke:rgba(90,60,20,.14)}
.yb-ring .fg{stroke:#ef6a63;stroke-linecap:round;stroke-dasharray:94.25;stroke-dashoffset:94.25;transition:stroke-dashoffset .35s}
.yb-sv{font-weight:800;font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}
.yb-sl{font-size:9.5px;letter-spacing:.08em;color:#9a8a73;text-transform:uppercase}
.yb-pl{flex:1;min-height:0;overflow:auto;scrollbar-width:thin}
.yb-prow{display:flex;align-items:center;gap:8px;padding:6px;border-radius:12px;margin-top:4px;background:rgba(120,90,40,.06)}
.yb-prow.me{background:rgba(239,106,99,.14)}
.yb-av{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;font-weight:800;font-size:12px;background-size:cover;background-position:center}
.yb-prow b{flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.yb-prow span{font-weight:800;font-variant-numeric:tabular-nums;font-size:13px}
.yb-cap{font-size:11px;color:#8c7b66;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.yb-stage{flex:1;min-width:0;position:relative;border-radius:18px;overflow:hidden;background:radial-gradient(90% 80% at 50% 40%,#e9e2d2 0%,#d8cfba 100%);box-shadow:inset 0 0 0 1px rgba(90,60,20,.14),0 8px 24px rgba(80,55,20,.2)}
.yb-stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
.yb-bar{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:2px;padding:5px;border-radius:999px;background:rgba(255,252,246,.95);box-shadow:0 6px 18px rgba(80,55,20,.22)}
.yb-bar button{width:36px;height:36px;border-radius:50%;border:0;background:transparent;color:#43372b;cursor:pointer;display:grid;place-items:center;padding:0}
.yb-bar button:hover{background:rgba(120,90,40,.12)}
.yb-bar button.on{background:#ef6a63;color:#fff}
.yb-wait{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;color:#6b5a45;pointer-events:none}
.yb-ov{position:absolute;inset:0;background:rgba(60,40,15,.42);backdrop-filter:blur(3px);display:grid;place-items:center;padding:14px;z-index:5;overflow:auto}
.yb-ov.hide{display:none}
.yb-dlg{width:min(440px,100%);background:#fffaf0;border-radius:20px;box-shadow:0 18px 50px rgba(40,25,5,.4);padding:20px;color:#43372b}
.yb-dlg h2{margin:0 0 4px;font-size:21px}
.yb-dlg p{margin:0 0 6px;color:#8c7b66;font-size:13px}
.yb-dlg label{display:block;margin:14px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9a8a73;font-weight:700}
.yb-seg{display:flex;gap:4px;background:rgba(120,90,40,.12);padding:4px;border-radius:12px}
.yb-seg button{flex:1;padding:8px 6px;border:0;border-radius:9px;background:transparent;color:#43372b;font:600 13px system-ui,sans-serif;cursor:pointer}
.yb-seg button.on{background:#ef6a63;color:#fff;box-shadow:0 3px 10px rgba(239,106,99,.4)}
.yb-dlg input[type=range]{width:100%;accent-color:#ef6a63}
.yb-file{display:block;width:100%;margin-top:8px;padding:9px;border-radius:10px;border:1px dashed rgba(120,90,40,.5);background:transparent;color:#43372b;font:600 13px system-ui,sans-serif;cursor:pointer}
.yb-modes{display:grid;gap:8px;margin-top:16px}
.yb-mode{display:flex;align-items:center;gap:10px;text-align:left;padding:12px 14px;border:0;border-radius:14px;font:700 14px system-ui,sans-serif;cursor:pointer;color:#fff;background:linear-gradient(135deg,#ef6a63,#f2a33a)}
.yb-mode.alt{background:linear-gradient(135deg,#5aa9e6,#6c7be0)}
.yb-mode.alt2{background:linear-gradient(135deg,#6bbf8a,#3fa7a0)}
.yb-mode small{display:block;font-weight:500;opacity:.9;font-size:11.5px}
.yb-mode:hover{filter:brightness(1.06)}
.yb-msg{color:#d6453d;min-height:18px;font-size:13px;margin-top:8px}
.yb-x{float:right;border:0;background:transparent;font-size:20px;cursor:pointer;color:#8c7b66}
.yb-rank .yb-prow{font-size:15px}
.yb-end{display:flex;gap:8px;margin-top:14px}
.yb-end button{flex:1;padding:11px;border:0;border-radius:12px;font:700 14px system-ui,sans-serif;cursor:pointer;color:#fff;background:linear-gradient(135deg,#ef6a63,#f2a33a)}
.yb-end button.alt{background:rgba(120,90,40,.2);color:#43372b}
@container (max-width:760px){.yb-root{flex-direction:column;gap:8px;padding:8px}.yb-side{width:auto;flex-direction:row;flex-wrap:wrap}.yb-side .yb-brand{display:none}.yb-pl,.yb-cap{display:none}.yb-stats{flex:1}}
</style>`;

    function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
    function loadImg(src, cors) {
        return new Promise((res, rej) => {
            const i = new Image();
            if (cors) i.crossOrigin = 'anonymous';
            i.onload = () => res(i);
            i.onerror = () => rej(new Error('img'));
            i.src = src;
        });
    }
    function toBase(img, w, h) {
        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
        let cw = w, ch = h;
        if (!w) { const k = Math.min(1200 / iw, 800 / ih); cw = Math.max(2, Math.round(iw * k)); ch = Math.max(2, Math.round(ih * k)); }
        const c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        c.getContext('2d').drawImage(img, 0, 0, cw, ch);
        return c;
    }
    function wikiLang() { const l = AK.lang(); return ['tr', 'en', 'de', 'fr'].indexOf(l) >= 0 ? l : 'en'; }
    async function wikiImage() {
        for (let k = 0; k < 10; k++) {
            try {
                const r = await fetch('https://' + wikiLang() + '.wikipedia.org/api/rest_v1/page/random/summary');
                if (!r.ok) continue;
                const j = await r.json(), o = j.originalimage, th = j.thumbnail;
                if (!o || !th || o.width < 700 || o.height < 500 || /\.svg/i.test(o.source)) continue;
                const url = th.source.replace(/\/\d+px-/, '/' + Math.min(1200, o.width) + 'px-');
                if (!WIKI_RE.test(url)) continue;
                const img = await loadImg(url, true).catch(() => null);
                if (img && img.naturalWidth >= 600) return { img, url, title: String(j.title || '').slice(0, 80) };
            } catch (e) {  }
        }
        throw new Error('wiki');
    }
    function artCanvas(seed) {
        const R = rng(seed), c = document.createElement('canvas');
        c.width = 1200; c.height = 800;
        const x = c.getContext('2d'), h = [222, 200, 262, 18][(R() * 4) | 0];
        const g = x.createLinearGradient(0, 0, 0, 800);
        g.addColorStop(0, 'hsl(' + h + ',70%,12%)'); g.addColorStop(.6, 'hsl(' + h + ',62%,26%)'); g.addColorStop(1, 'hsl(' + h + ',55%,18%)');
        x.fillStyle = g; x.fillRect(0, 0, 1200, 800);
        const pal = [[h, 70, 30], [h, 65, 42], [h + 20, 60, 55], [h - 15, 55, 22], [48, 90, 62], [h + 40, 50, 70]];
        x.lineCap = 'round';
        for (let i = 0; i < 4200; i++) {
            let px = R() * 1200, py = R() * 800;
            if (py > 600 && R() < .7) py = R() * 600;
            const a = Math.sin(px * .006 + py * .004) * 2.2 + Math.cos(py * .008 - px * .002) * 1.6, len = 12 + R() * 22;
            const p = pal[(R() * (py < 500 ? 6 : 4)) | 0];
            x.strokeStyle = 'hsla(' + p[0] + ',' + p[1] + '%,' + (p[2] + R() * 14 - 7) + '%,.85)';
            x.lineWidth = 3 + R() * 4;
            x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * len * .6 + Math.sin(a) * 6, py + Math.sin(a) * len * .6 - Math.cos(a) * 6, px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke();
        }
        const mx = 820 + R() * 200, my = 130 + R() * 60;
        for (let r = 150; r > 20; r -= 14) { x.strokeStyle = 'hsla(48,95%,' + (55 + (150 - r) / 4) + '%,' + (.15 + (150 - r) / 260) + ')'; x.lineWidth = 9; x.beginPath(); x.arc(mx, my, r, 0, 7); x.stroke(); }
        x.fillStyle = 'hsl(50,100%,78%)'; x.beginPath(); x.arc(mx, my, 44, 0, 7); x.fill();
        x.fillStyle = 'hsl(' + h + ',40%,8%)';
        x.beginPath(); x.moveTo(0, 800); x.lineTo(0, 640);
        for (let px = 0; px <= 1200; px += 20) x.lineTo(px, 650 + Math.sin(px * .01 + h) * 26 + Math.sin(px * .031) * 12);
        x.lineTo(1200, 800); x.closePath(); x.fill();
        const tx = 150 + R() * 200;
        x.beginPath(); x.moveTo(tx - 34, 800); x.bezierCurveTo(tx - 60, 560, tx - 10, 380, tx, 190); x.bezierCurveTo(tx + 14, 380, tx + 64, 560, tx + 34, 800); x.closePath(); x.fill();
        for (let i = 0; i < 18; i++) {
            const hx = 480 + R() * 650, hy = 650 + R() * 90, hw = 24 + R() * 22;
            x.fillStyle = 'hsl(' + h + ',40%,7%)'; x.fillRect(hx, hy, hw, hw * .8);
            x.fillStyle = 'hsl(45,95%,62%)'; x.fillRect(hx + hw * .3, hy + hw * .2, hw * .22, hw * .26);
        }
        return c;
    }

    function seg(p, x0, y0, x1, y1, s) {
        if (!s) { p.lineTo(x1, y1); return; }
        const ux = x1 - x0, uy = y1 - y0, nx = uy * s, ny = -ux * s;
        const q = (u, v) => [x0 + ux * u + nx * v, y0 + uy * u + ny * v];
        const l = (u, v) => { const a = q(u, v); p.lineTo(a[0], a[1]); };
        const b = (a1, a2, b1, b2, c1, c2) => { const A = q(a1, a2), B = q(b1, b2), C = q(c1, c2); p.bezierCurveTo(A[0], A[1], B[0], B[1], C[0], C[1]); };
        l(.35, 0);
        b(.36, .06, .30, .12, .32, .20);
        b(.34, .30, .46, .32, .50, .32);
        b(.54, .32, .66, .30, .68, .20);
        b(.70, .12, .64, .06, .65, 0);
        p.lineTo(x1, y1);
    }
    function makePath(pad, pw, ph, tp, rt, bt, lf) {
        const p = new Path2D(), a = pad, b = pad + pw, c = pad, d = pad + ph;
        p.moveTo(a, c);
        seg(p, a, c, b, c, tp); seg(p, b, c, b, d, rt); seg(p, b, d, a, d, bt); seg(p, a, d, a, c, lf);
        p.closePath();
        return p;
    }
    function geom(n, bw, bh) {
        const cols = Math.max(2, Math.round(Math.sqrt(n * bw / bh))), rows = Math.max(2, Math.round(n / cols));
        return { cols, rows, n: cols * rows };
    }
    function buildPieces(base, cols, rows, seed) {
        const bw = base.width, bh = base.height, pw = bw / cols, ph = bh / rows, pad = Math.ceil(.36 * Math.max(pw, ph));
        const R = rng(seed), hs = [], vs = [], list = [];
        for (let r = 0; r <= rows; r++) { hs[r] = []; for (let c = 0; c < cols; c++) hs[r][c] = (r === 0 || r === rows) ? 0 : (R() < .5 ? 1 : -1); }
        for (let r = 0; r < rows; r++) { vs[r] = []; for (let c = 0; c <= cols; c++) vs[r][c] = (c === 0 || c === cols) ? 0 : (R() < .5 ? 1 : -1); }
        const cw = Math.ceil(pw + 2 * pad), ch = Math.ceil(ph + 2 * pad);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const path = makePath(pad, pw, ph, r > 0 ? -hs[r][c] : 0, c < cols - 1 ? vs[r][c + 1] : 0, r < rows - 1 ? hs[r + 1][c] : 0, c > 0 ? -vs[r][c] : 0);
            const pc = document.createElement('canvas');
            pc.width = cw; pc.height = ch;
            const x = pc.getContext('2d');
            x.save(); x.clip(path);
            x.drawImage(base, pad - c * pw, pad - r * ph);
            const sh = x.createLinearGradient(0, 0, cw, ch);
            sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
            x.fillStyle = sh; x.fillRect(0, 0, cw, ch);
            x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.34)'; x.save(); x.translate(1, 1); x.stroke(path); x.restore();
            x.strokeStyle = 'rgba(0,0,0,.28)'; x.save(); x.translate(-1, -1); x.stroke(path); x.restore();
            x.restore();
            x.lineWidth = 1; x.strokeStyle = 'rgba(30,20,10,.55)'; x.stroke(path);
            list.push({ id: r * cols + c, c, r, x: 0, y: 0, tx: c * pw, ty: r * ph, placed: false, by: -1, cv: pc, path, edge: c === 0 || r === 0 || c === cols - 1 || r === rows - 1, pop: 0 });
        }
        return { bw, bh, pw, ph, pad, cols, rows, list };
    }
    function scatterPos(n, bw, bh, pw, ph, seed) {
        const R = rng(seed ^ 0x9e3779b9), out = [];
        for (let i = 0; i < n; i++) {
            let x = 0, y = 0;
            for (let k = 0; k < 60; k++) {
                x = -.3 * bw + R() * (1.6 * bw - pw); y = -.3 * bh + R() * (1.6 * bh - ph);
                if (x + pw < -4 || x > bw + 4 || y + ph < -4 || y > bh + 4) break;
            }
            out.push([x, y]);
        }
        return out;
    }

    function create(body) {
        AK.injectCss && AK.injectCss();
        const win = body.closest('.window') || body;
        if (!document.getElementById('yb-css')) document.head.insertAdjacentHTML('beforeend', CSS);
        let cfg = { src: 'wiki', n: 60 };
        try { Object.assign(cfg, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) {  }
        cfg.up = null;
        if (['wiki', 'upload', 'art'].indexOf(cfg.src) < 0) cfg.src = 'wiki';
        cfg.n = Math.max(12, Math.min(300, Number(cfg.n) || 60));

        let room = null, E = null, C = null, dead = false, dirty = false, botT = null, clockT = null, buildTok = 0, bKey = '', lastV = null, mode = 'solo';
        let W = 0, H = 0, DPR = 1, pan = null, pinch = null;
        const view = { s: 1, ox: 0, oy: 0 };
        const ptr = new Map();
        const sc = document.createElement('canvas').getContext('2d');

        body.style.padding = '0'; body.style.overflow = 'hidden'; body.style.position = 'relative';
        body.innerHTML = `<div class="yb-root">
            <div class="yb-side">
                <div class="yb-card yb-brand">${LOGO}<div><b>${esc(L('Yapboz', 'Jigsaw', 'Puzzle', 'Puzzle'))}</b><small class="yb-sub"></small></div></div>
                <div class="yb-card yb-stats">
                    <svg class="yb-ring" viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15"/><circle class="fg" cx="18" cy="18" r="15"/></svg>
                    <div><div class="yb-sv yb-cnt">0 / 0</div><div class="yb-sl">${esc(L('Yerleşti', 'Placed', 'Platziert', 'Placées'))}</div></div>
                    <div><div class="yb-sv yb-tm">00:00</div><div class="yb-sl">${esc(L('Süre', 'Time', 'Zeit', 'Temps'))}</div></div>
                </div>
                <div class="yb-card yb-pl"><div class="yb-sl">${esc(L('Oyuncular', 'Players', 'Spieler', 'Joueurs'))}</div><div class="yb-plist"></div></div>
                <div class="yb-cap"></div>
            </div>
            <div class="yb-stage">
                <canvas class="yb-cv"></canvas>
                <div class="yb-wait"></div>
                <div class="yb-bar">
                    <button data-a="prev" title="${esc(L('Önizleme', 'Preview', 'Vorschau', 'Aperçu'))}">${ICONS.eye}</button>
                    <button data-a="edges" title="${esc(L('Sadece kenarlar', 'Edges only', 'Nur Ränder', 'Bords seulement'))}">${ICONS.edges}</button>
                    <button data-a="hint" title="${esc(L('İpucu', 'Hint', 'Hinweis', 'Indice'))}">${ICONS.bulb}</button>
                    <button data-a="out" title="−">${ICONS.minus}</button>
                    <button data-a="in" title="+">${ICONS.plus}</button>
                    <button data-a="fit" title="${esc(L('Ortala', 'Fit', 'Einpassen', 'Ajuster'))}">${ICONS.fit}</button>
                    <button data-a="menu" title="${esc(L('Menü', 'Menu', 'Menü', 'Menu'))}">${ICONS.menu}</button>
                </div>
                <div class="yb-ov yb-setup"></div>
                <div class="yb-ov yb-end-ov hide"></div>
            </div>
        </div>`;
        const $ = (s) => body.querySelector(s);
        const cv = $('.yb-cv'), cx = cv.getContext('2d'), stage = $('.yb-stage');

        function mark() { if (!dirty && !dead) { dirty = true; requestAnimationFrame(draw); } }
        function fmt(ms) { return AK.fmtTime(Math.max(0, Math.floor(ms / 1000))); }
        function diffName(n) { return n <= 30 ? L('Kolay', 'Easy', 'Leicht', 'Facile') : n <= 80 ? L('Orta', 'Medium', 'Mittel', 'Moyen') : n <= 160 ? L('Zor', 'Hard', 'Schwer', 'Difficile') : L('Uzman', 'Expert', 'Experte', 'Expert'); }

        function stopBots() { if (botT) { clearInterval(botT); botT = null; } }
        function putPiece(e, id, pid) {
            e.placed[id] = pid; e.sc[pid] = (e.sc[pid] || 0) + 1; delete e.mv[id]; e.left--;
            if (e.left <= 0) { e.over = true; e.tEnd = Date.now(); stopBots(); }
        }
        function botTick() {
            const e = E;
            if (!e || !e.ready || e.over || !room || !room.isHost || room.state !== 'playing') return;
            let did = false;
            room.players.forEach(p => {
                if (!p.bot || p.left || Math.random() > .1 + (p.id % 3) * .035) return;
                const free = [];
                for (let i = 0; i < e.n; i++) if (e.placed[i] < 0) free.push(i);
                if (!free.length) return;
                putPiece(e, free[(Math.random() * free.length) | 0], p.id); did = true;
            });
            if (did) room.push();
        }
        async function prepare(e) {
            let ref, base, cap = '';
            try {
                if (cfg.src === 'wiki') { const w = await wikiImage(); ref = { k: 'w', url: w.url }; cap = w.title; base = toBase(w.img); }
                else if (cfg.src === 'upload' && cfg.up) { ref = { k: 'u' }; base = cfg.up; }
                else { ref = { k: 'a', seed: e.seed }; base = artCanvas(e.seed); }
            } catch (err) { ref = { k: 'a', seed: e.seed }; base = artCanvas(e.seed); e.warn = 1; }
            if (E !== e || dead) return;
            const g = geom(e.want, base.width, base.height);
            e.cols = g.cols; e.rows = g.rows; e.n = g.n; e.left = g.n; e.bw = base.width; e.bh = base.height;
            e.placed = new Array(g.n).fill(-1); e.ref = ref; e.cap = cap; e.t0 = Date.now(); e.ready = true;
            room.push();
            stopBots(); botT = setInterval(botTick, 1100);
        }
        function hostStart(players) {
            stopBots();
            const seed = (Math.random() * 1e9) | 0;
            const e = { seed, want: cfg.n, ready: false, over: false, mv: {}, sc: players.map(() => 0), warn: 0 };
            E = e; C = null; lastV = null;
            prepare(e);
        }
        function viewFor(pid) {
            const e = E;
            if (!e || !e.ready) return { ready: false, me: pid };
            const mv = [];
            for (const k in e.mv) mv.push(+k, e.mv[k][0], e.mv[k][1]);
            return { ready: true, me: pid, seed: e.seed, cols: e.cols, rows: e.rows, bw: e.bw, bh: e.bh, ref: e.ref, cap: e.cap, pl: e.placed.map(x => x < 0 ? '.' : String(x)).join(''), mv, sc: e.sc.slice(), over: e.over, el: (e.over ? e.tEnd : Date.now()) - e.t0, warn: e.warn };
        }
        function hostAct(pid, d) {
            const e = E;
            if (!e || !e.ready || e.over || !d || d.t !== 'd') return;
            const id = d.id, x = Number(d.x), y = Number(d.y);
            if (!Number.isInteger(id) || id < 0 || id >= e.n || e.placed[id] >= 0 || !Number.isFinite(x) || !Number.isFinite(y)) return;
            const px = Math.max(-.7 * e.bw, Math.min(1.7 * e.bw, x)), py = Math.max(-.7 * e.bh, Math.min(1.7 * e.bh, y));
            const pw = e.bw / e.cols, ph = e.bh / e.rows, tx = (id % e.cols) * pw, ty = ((id / e.cols) | 0) * ph;
            if (Math.hypot(px - tx, py - ty) < Math.max(14, Math.min(pw, ph) * .32)) putPiece(e, id, pid);
            else e.mv[id] = [Math.round(px), Math.round(py)];
        }

        function mkRoom(kind) {
            if (room) { try { room.destroy(); } catch (e) {  } room = null; }
            E = null; C = null; lastV = null; bKey = ''; mode = kind;
            const title = '🧩 ' + L('Yapboz', 'Jigsaw', 'Puzzle', 'Puzzle');
            room = GameRoom.make('yapboz', win, {
                title, min: kind === 'solo' ? 1 : 2, max: kind === 'solo' ? 1 : 8, bots: kind !== 'solo', soloAlone: kind === 'solo', soloBots: 3,
                hooks: {
                    start: (pl) => hostStart(pl),
                    viewFor: (pid) => viewFor(pid),
                    act: (pid, d) => hostAct(pid, d),
                    view: (v) => applyView(v),
                    roster: () => renderPlayers(),
                    again: () => !!(E && E.over),
                    closed: () => { stopBots(); E = null; C = null; lastV = null; renderAll(); if (room) room.openLobby(); },
                    destroy: () => stopBots()
                }
            });
        }

        async function buildClient(v, token) {
            let base;
            if (v.ref && v.ref.k === 'u') base = cfg.up;
            else if (v.ref && v.ref.k === 'a') base = artCanvas(Number(v.ref.seed) || 1);
            else if (v.ref && v.ref.k === 'w' && typeof v.ref.url === 'string' && WIKI_RE.test(v.ref.url)) base = toBase(await loadImg(v.ref.url, true), v.bw, v.bh);
            if (!base || token !== buildTok || dead) return;
            const g = buildPieces(base, v.cols, v.rows, v.seed);
            const def = scatterPos(g.list.length, g.bw, g.bh, g.pw, g.ph, v.seed);
            g.list.forEach(p => { p.x = def[p.id][0]; p.y = def[p.id][1]; });
            C = { key: v.seed + '|' + v.cols + 'x' + v.rows, base, g, pieces: g.list.slice(), byId: g.list, def, drag: null, tags: [], pend: {}, preview: false, edges: false, hint: null, over: false, count: 0, sc: [], me: v.me, el: 0, recv: Date.now(), seed: v.seed };
            applyView(lastV);
            fit();
        }
        function applyView(v) {
            if (dead || !v) return;
            lastV = v;
            $('.yb-wait').textContent = '';
            if (!v.ready) { C = null; $('.yb-wait').textContent = L('Hazırlanıyor…', 'Getting ready…', 'Wird vorbereitet…', 'Préparation…'); renderAll(); mark(); return; }
            const key = v.seed + '|' + v.cols + 'x' + v.rows;
            if (!C || C.key !== key) {
                if (bKey === key) return;
                C = null; bKey = key; buildTok++;
                $('.yb-wait').textContent = L('Hazırlanıyor…', 'Getting ready…', 'Wird vorbereitet…', 'Préparation…');
                buildClient(v, buildTok).catch(() => { if (!dead) $('.yb-wait').textContent = L('Resim yüklenemedi.', 'Could not load the picture.', 'Bild konnte nicht geladen werden.', "Impossible de charger l'image."); }).then(() => { if (bKey === key) bKey = ''; });
                renderAll(); return;
            }
            const now = performance.now();
            const mvm = {};
            if (Array.isArray(v.mv)) for (let i = 0; i + 2 < v.mv.length; i += 3) mvm[v.mv[i]] = [v.mv[i + 1], v.mv[i + 2]];
            let cnt = 0;
            const names = room ? room.players : [];
            for (const p of C.byId) {
                const ch = typeof v.pl === 'string' ? v.pl[p.id] : '.';
                if (ch && ch !== '.') {
                    cnt++;
                    if (!p.placed) {
                        p.placed = true; p.by = +ch; p.x = p.tx; p.y = p.ty; p.pop = now;
                        if (p.by === v.me) AK.sound.play('place');
                        else { const pl = names[p.by]; C.tags.push({ x: p.tx + C.g.pw / 2, y: p.ty + C.g.ph / 2, n: pl ? pl.name : '?', col: COLORS[p.by % 8], t: now }); AK.sound.play('note'); }
                    }
                } else if (!(C.drag && C.drag.p === p) && !(C.pend[p.id] && now - C.pend[p.id] < 900)) {
                    const pos = mvm[p.id] || C.def[p.id];
                    if (Math.abs(p.x - pos[0]) > .5 || Math.abs(p.y - pos[1]) > .5) {
                        p.x = pos[0]; p.y = pos[1];
                        if (mvm[p.id]) { const i = C.pieces.indexOf(p); if (i >= 0) { C.pieces.splice(i, 1); C.pieces.push(p); } }
                    }
                }
            }
            C.count = cnt; C.sc = v.sc || []; C.me = v.me; C.el = v.el || 0; C.recv = Date.now(); C.warn = v.warn; C.cap = v.cap || '';
            if (v.warn && !C.warned) { C.warned = true; $('.yb-wait').textContent = ''; }
            if (v.over && !C.over) { C.over = true; AK.sound.play('win'); AK.report('yapboz', Math.round(C.el / 1000), true); showEnd(); }
            renderAll(); mark();
        }

        function renderPlayers() {
            const box = $('.yb-plist'); if (!box) return;
            box.textContent = '';
            const pl = room ? room.players : [];
            const sc = (C && C.sc) || [];
            const rows = pl.map(p => ({ p, s: sc[p.id] || 0 })).sort((a, b) => b.s - a.s);
            rows.forEach(({ p, s }) => {
                const row = document.createElement('div'); row.className = 'yb-prow' + (C && p.id === C.me ? ' me' : '');
                const av = document.createElement('div'); av.className = 'yb-av'; av.style.background = COLORS[p.id % 8];
                const a = p.av || '';
                if (typeof a === 'string' && a.indexOf('data:image/') === 0) av.style.backgroundImage = 'url("' + a.replace(/"/g, '') + '")'; else av.textContent = (String(p.name).replace(/^🤖\s*/, '')[0] || '?').toUpperCase();
                const nm = document.createElement('b'); nm.textContent = p.name;
                const sv = document.createElement('span'); sv.textContent = String(s);
                row.append(av, nm, sv); box.appendChild(row);
            });
        }
        function renderHud() {
            const total = C ? C.byId.length : 0, cnt = C ? C.count : 0;
            $('.yb-cnt').textContent = cnt + ' / ' + total;
            $('.yb-ring .fg').style.strokeDashoffset = String(94.25 * (1 - (total ? cnt / total : 0)));
            $('.yb-sub').textContent = total ? total + ' ' + L('parça', 'pieces', 'Teile', 'pièces') + ' · ' + diffName(total) : '';
            $('.yb-cap').textContent = C && C.cap ? L('Resim', 'Picture', 'Bild', 'Image') + ': ' + C.cap : '';
            body.querySelectorAll('.yb-bar button').forEach(b => { const a = b.dataset.a; if (a === 'prev') b.classList.toggle('on', !!(C && C.preview)); if (a === 'edges') b.classList.toggle('on', !!(C && C.edges)); });
        }
        function renderAll() { renderPlayers(); renderHud(); }
        function tickClock() {
            if (!C) { $('.yb-tm').textContent = '00:00'; return; }
            $('.yb-tm').textContent = fmt(C.over ? C.el : C.el + (Date.now() - C.recv));
        }

        function showEnd() {
            const ov = $('.yb-end-ov');
            const pl = room ? room.players : [];
            const rows = pl.map(p => ({ p, s: (C.sc[p.id] || 0) })).sort((a, b) => b.s - a.s);
            ov.innerHTML = `<div class="yb-dlg"><h2>🏆 ${esc(L('Yapboz tamamlandı!', 'Puzzle complete!', 'Puzzle geschafft!', 'Puzzle terminé !'))}</h2>
                <p>${esc(L('Süre', 'Time', 'Zeit', 'Temps'))}: <b>${fmt(C.el)}</b></p>
                <div class="yb-rank">${rows.map((r, i) => `<div class="yb-prow${r.p.id === C.me ? ' me' : ''}"><div class="yb-av" style="background:${COLORS[r.p.id % 8]}">${i === 0 ? '👑' : esc((String(r.p.name).replace(/^🤖\s*/, '')[0] || '?').toUpperCase())}</div><b>${esc(r.p.name)}</b><span>${r.s}</span></div>`).join('')}</div>
                <div class="yb-end"><button class="yb-again">${esc(L('Tekrar oyna', 'Play again', 'Nochmal', 'Rejouer'))}</button><button class="alt yb-tomenu">${esc(L('Menü', 'Menu', 'Menü', 'Menu'))}</button></div></div>`;
            ov.classList.remove('hide');
            ov.querySelector('.yb-again').onclick = () => { ov.classList.add('hide'); if (room) room.again(); };
            ov.querySelector('.yb-tomenu').onclick = () => { ov.classList.add('hide'); openSetup(); };
            if (AK.reportWin && mode !== 'online') AK.reportWin('yapboz');
        }

        function openSetup() {
            const ov = $('.yb-setup');
            ov.innerHTML = `<div class="yb-dlg">
                ${C || E ? '<button class="yb-x" aria-label="Close">×</button>' : ''}
                <h2>${esc(L('Yapboz', 'Jigsaw', 'Puzzle', 'Puzzle'))}</h2>
                <p>${esc(L('Tek başına oyna ya da arkadaşlarınla birlikte yap.', 'Play alone or build it together with friends.', 'Allein spielen oder gemeinsam mit Freunden.', 'Jouez seul ou ensemble entre amis.'))}</p>
                <label>${esc(L('Resim', 'Picture', 'Bild', 'Image'))}</label>
                <div class="yb-seg" data-k="src"><button data-v="wiki">Wikipedia</button><button data-v="upload">${esc(L('Fotoğrafım', 'My photo', 'Mein Foto', 'Ma photo'))}</button><button data-v="art">${esc(L('Sanat', 'Art', 'Kunst', 'Art'))}</button></div>
                <button class="yb-file" style="display:none"></button><input type="file" accept="image/*" style="display:none">
                <label>${esc(L('Parça sayısı', 'Pieces', 'Teile', 'Pièces'))}: <b class="yb-pn"></b></label>
                <input type="range" min="12" max="300" step="4" class="yb-rg">
                <div class="yb-modes">
                    <button class="yb-mode" data-m="solo"><span>🙋</span><div>${esc(L('Tek başıma', 'Solo', 'Allein', 'Solo'))}<small>${esc(L('Kendi hızında yap', 'At your own pace', 'In deinem Tempo', 'À votre rythme'))}</small></div></button>
                    <button class="yb-mode alt" data-m="race"><span>🤖</span><div>${esc(L('Botlarla yarış', 'Race with bots', 'Gegen Bots', 'Course contre bots'))}<small>${esc(L('Kim daha çok parça yerleştirecek?', 'Who places more pieces?', 'Wer setzt mehr Teile?', 'Qui place le plus de pièces ?'))}</small></div></button>
                    <button class="yb-mode alt2" data-m="online"><span>🌐</span><div>${esc(L('Online oda (arkadaşlarla)', 'Online room (friends)', 'Online-Raum (Freunde)', 'Salon en ligne (amis)'))}<small>${esc(L('Oda kur ya da kodla katıl', 'Create a room or join with a code', 'Raum erstellen oder per Code beitreten', 'Créez un salon ou rejoignez avec un code'))}</small></div></button>
                </div>
                <div class="yb-msg"></div></div>`;
            ov.classList.remove('hide');
            const syncUI = () => {
                ov.querySelectorAll('.yb-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === cfg.src));
                const fb = ov.querySelector('.yb-file');
                fb.style.display = cfg.src === 'upload' ? 'block' : 'none';
                fb.textContent = cfg.up ? '✔ ' + (cfg.upName || '') : L('Fotoğraf seç', 'Choose a photo', 'Foto wählen', 'Choisir une photo');
                ov.querySelector('.yb-pn').textContent = cfg.n + ' · ' + diffName(cfg.n);
            };
            const rg = ov.querySelector('.yb-rg'); rg.value = cfg.n;
            rg.oninput = () => { cfg.n = Number(rg.value); syncUI(); };
            ov.querySelector('.yb-seg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; cfg.src = b.dataset.v; syncUI(); };
            const fi = ov.querySelector('input[type=file]');
            ov.querySelector('.yb-file').onclick = () => fi.click();
            fi.onchange = async () => {
                const f = fi.files && fi.files[0]; if (!f) return;
                const url = URL.createObjectURL(f);
                try { cfg.up = toBase(await loadImg(url, false)); cfg.upName = f.name.slice(0, 40); } catch (e) { cfg.up = null; ov.querySelector('.yb-msg').textContent = L('Resim okunamadı.', 'Could not read the picture.', 'Bild nicht lesbar.', "Image illisible."); }
                URL.revokeObjectURL(url); syncUI();
            };
            const x = ov.querySelector('.yb-x'); if (x) x.onclick = () => ov.classList.add('hide');
            ov.querySelectorAll('.yb-mode').forEach(b => b.onclick = () => launch(b.dataset.m, ov));
            syncUI();
        }
        function launch(kind, ov) {
            const msg = ov.querySelector('.yb-msg');
            if (cfg.src === 'upload' && !cfg.up) { msg.textContent = L('Önce bir fotoğraf seç.', 'Choose a photo first.', 'Wähle zuerst ein Foto.', "Choisissez d'abord une photo."); return; }
            if (cfg.src === 'upload' && kind === 'online') { msg.textContent = L('Online odada kendi fotoğrafın paylaşılamaz; Wikipedia ya da Sanat seç.', 'Your own photo cannot be shared online; pick Wikipedia or Art.', 'Eigene Fotos können online nicht geteilt werden; wähle Wikipedia oder Kunst.', 'Votre photo ne peut pas être partagée en ligne ; choisissez Wikipedia ou Art.'); return; }
            try { localStorage.setItem(CFG_KEY, JSON.stringify({ src: cfg.src, n: cfg.n })); } catch (e) {  }
            ov.classList.add('hide');
            $('.yb-end-ov').classList.add('hide');
            mkRoom(kind);
            renderAll(); mark();
            if (kind === 'solo') room.startLocal(0); else if (kind === 'race') room.startLocal(3); else room.openLobby();
        }

        function resize() {
            DPR = Math.min(window.devicePixelRatio || 1, 2);
            const r = stage.getBoundingClientRect();
            W = Math.max(50, r.width); H = Math.max(50, r.height);
            cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
            if (C && !C.fitted) fit(); else mark();
        }
        function fit() {
            if (!C) { mark(); return; }
            const g = C.g, s = Math.max(.05, Math.min(W / (g.bw * 1.62), (H - 64) / (g.bh * 1.62)));
            view.s = s; view.ox = (W - g.bw * s) / 2; view.oy = (H - 52 - g.bh * s) / 2; C.fitted = true; mark();
        }
        function zoomAt(x, y, f) {
            const ns = Math.min(5, Math.max(.1, view.s * f));
            view.ox = x - (x - view.ox) * ns / view.s; view.oy = y - (y - view.oy) * ns / view.s; view.s = ns; mark();
        }

        function draw() {
            dirty = false;
            if (dead) return;
            cx.setTransform(1, 0, 0, 1, 0, 0);
            cx.clearRect(0, 0, cv.width, cv.height);
            if (!C) return;
            const g = C.g, s = view.s, now = performance.now(), pad = g.pad;
            cx.setTransform(DPR * s, 0, 0, DPR * s, DPR * view.ox, DPR * view.oy);
            cx.save();
            cx.shadowColor = 'rgba(70,45,10,.35)'; cx.shadowBlur = 24; cx.shadowOffsetY = 8;
            cx.fillStyle = '#f7f1e3';
            AK.rr(cx, -14, -14, g.bw + 28, g.bh + 28, 14); cx.fill();
            cx.restore();
            cx.fillStyle = '#e9e1cd'; cx.fillRect(0, 0, g.bw, g.bh);
            cx.globalAlpha = C.preview ? .7 : .13; cx.drawImage(C.base, 0, 0); cx.globalAlpha = 1;
            cx.lineWidth = 1.5 / s; cx.strokeStyle = 'rgba(90,60,20,.3)'; cx.strokeRect(0, 0, g.bw, g.bh);
            for (const p of C.byId) {
                if (!p.placed) continue;
                cx.drawImage(p.cv, p.x - pad, p.y - pad);
                const dt = now - p.pop;
                if (dt < 450) { cx.save(); cx.globalAlpha = 1 - dt / 450; cx.translate(p.x - pad, p.y - pad); cx.strokeStyle = '#fff'; cx.lineWidth = 5 / s; cx.stroke(p.path); cx.restore(); mark(); }
            }
            cx.shadowColor = 'rgba(30,18,4,.45)';
            for (const p of C.pieces) {
                if (p.placed) continue;
                const held = C.drag && C.drag.p === p;
                cx.shadowBlur = held ? 22 : 7; cx.shadowOffsetY = held ? 10 : 2;
                cx.globalAlpha = (C.edges && !p.edge) ? .16 : 1;
                cx.drawImage(p.cv, p.x - pad, p.y - pad);
            }
            cx.globalAlpha = 1; cx.shadowBlur = 0; cx.shadowOffsetY = 0;
            if (C.hint) {
                const h = C.hint, p = C.byId[h.id], dt = now - h.t;
                if (dt > 4000 || p.placed) C.hint = null;
                else {
                    const a = .5 + .5 * Math.sin(dt / 160);
                    cx.lineWidth = 4 / s; cx.strokeStyle = 'rgba(239,106,99,' + (.35 + .6 * a) + ')';
                    cx.save(); cx.translate(p.tx - pad, p.ty - pad); cx.stroke(p.path); cx.restore();
                    cx.save(); cx.translate(p.x - pad, p.y - pad); cx.stroke(p.path); cx.restore();
                    mark();
                }
            }
            C.tags = C.tags.filter(t => now - t.t < 1800);
            for (const t of C.tags) {
                const a = Math.min(1, (1800 - (now - t.t)) / 500), fs = 12 / s;
                cx.globalAlpha = a; cx.font = '700 ' + fs + 'px system-ui,sans-serif';
                const w = cx.measureText(t.n).width + fs * 1.4;
                cx.fillStyle = t.col; AK.rr(cx, t.x - w / 2, t.y - fs * 2.2, w, fs * 1.7, fs * .85); cx.fill();
                cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t.n, t.x, t.y - fs * 1.35);
            }
            cx.globalAlpha = 1;
            if (C.tags.length) mark();
        }

        function toW(x, y) { const r = stage.getBoundingClientRect(); return { x: (x - r.left - view.ox) / view.s, y: (y - r.top - view.oy) / view.s }; }
        function hit(wx, wy) {
            for (let i = C.pieces.length - 1; i >= 0; i--) {
                const p = C.pieces[i];
                if (p.placed || (C.edges && !p.edge)) continue;
                if (sc.isPointInPath(p.path, wx - p.x + C.g.pad, wy - p.y + C.g.pad)) return i;
            }
            return -1;
        }
        const pd = () => { const a = [...ptr.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
        const pm = () => { const a = [...ptr.values()], r = stage.getBoundingClientRect(); return { x: (a[0].x + a[1].x) / 2 - r.left, y: (a[0].y + a[1].y) / 2 - r.top }; };
        cv.addEventListener('pointerdown', (e) => {
            cv.setPointerCapture(e.pointerId);
            ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (!C || C.over) return;
            if (ptr.size === 2) { C.drag = null; pan = null; pinch = pd(); mark(); return; }
            const w = toW(e.clientX, e.clientY), i = hit(w.x, w.y);
            if (i >= 0) {
                const p = C.pieces.splice(i, 1)[0]; C.pieces.push(p);
                C.drag = { p, dx: w.x - p.x, dy: w.y - p.y }; cv.style.cursor = 'grabbing';
            } else pan = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy };
            mark();
        });
        cv.addEventListener('pointermove', (e) => {
            if (!ptr.has(e.pointerId)) return;
            ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (!C) return;
            if (ptr.size === 2 && pinch) { const d = pd(), m = pm(); zoomAt(m.x, m.y, d / pinch); pinch = d; return; }
            if (C.drag) { const w = toW(e.clientX, e.clientY); C.drag.p.x = w.x - C.drag.dx; C.drag.p.y = w.y - C.drag.dy; mark(); }
            else if (pan) { view.ox = pan.ox + e.clientX - pan.x; view.oy = pan.oy + e.clientY - pan.y; mark(); }
        });
        function up(e) {
            ptr.delete(e.pointerId);
            if (ptr.size < 2) pinch = null;
            cv.style.cursor = 'grab';
            if (C && C.drag) {
                const p = C.drag.p; C.drag = null;
                C.pend[p.id] = performance.now();
                if (room) room.act({ t: 'd', id: p.id, x: Math.round(p.x), y: Math.round(p.y) });
                mark();
            }
            pan = null;
        }
        cv.addEventListener('pointerup', up);
        cv.addEventListener('pointercancel', up);
        cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });

        function doHint() {
            if (!C || C.over) return;
            const free = C.byId.filter(p => !p.placed);
            if (!free.length) return;
            C.hint = { id: free[(Math.random() * free.length) | 0].id, t: performance.now() }; mark();
        }
        body.querySelector('.yb-bar').onclick = (e) => {
            const b = e.target.closest('button'); if (!b) return;
            const a = b.dataset.a, r = { x: W / 2, y: H / 2 };
            if (a === 'menu') openSetup();
            else if (a === 'fit') fit();
            else if (a === 'in') zoomAt(r.x, r.y, 1.25);
            else if (a === 'out') zoomAt(r.x, r.y, .8);
            else if (!C) return;
            else if (a === 'prev') { C.preview = !C.preview; renderHud(); mark(); }
            else if (a === 'edges') { C.edges = !C.edges; renderHud(); mark(); }
            else if (a === 'hint') doHint();
        };
        const kd = (e) => {
            if (!AK.isActive(body) || e.ctrlKey || e.metaKey || e.altKey || !C) return;
            const k = e.key.toLowerCase();
            if (k === 'p') { C.preview = !C.preview; renderHud(); mark(); }
            else if (k === 'e') { C.edges = !C.edges; renderHud(); mark(); }
            else if (k === 'h') doHint();
            else if (k === 'f') fit();
        };
        document.addEventListener('keydown', kd);
        const ro = new ResizeObserver(resize); ro.observe(stage);
        clockT = setInterval(tickClock, 500);
        resize(); renderAll(); openSetup();

        return {
            destroy() {
                dead = true; stopBots(); clearInterval(clockT); ro.disconnect();
                document.removeEventListener('keydown', kd);
                if (room) { try { room.destroy(); } catch (e) {  } room = null; }
            }
        };
    }

    let inst = null;
    LiteApps.register('yapboz', {
        setup: (win, body) => { if (inst) inst.destroy(); inst = create(body); },
        teardown: () => { if (inst) inst.destroy(); inst = null; }
    });
})();
