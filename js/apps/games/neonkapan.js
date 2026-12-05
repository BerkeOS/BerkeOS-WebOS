const NeonKapan = (function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const COL = ['#ff3b6b', '#2be37e', '#38a8ff', '#ffd23d'];
    const RGB = ['255,59,107', '43,227,126', '56,168,255', '255,210,61'];
    const CNAME = ['l.neonkapan.red', 'l.neonkapan.green', 'l.neonkapan.blue', 'l.neonkapan.yellow'];
    const SIDES = { 2: ['S', 'N'], 3: ['S', 'W', 'N'], 4: ['S', 'W', 'N', 'E'] };
    const KROT = { S: 0, E: 1, N: 2, W: 3 };
    const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    function sidePos(side, N) {
        const m = (N - 1) >> 1;
        return side === 'S' ? { r: N - 1, c: m } : side === 'N' ? { r: 0, c: m } : side === 'W' ? { r: m, c: 0 } : { r: m, c: N - 1 };
    }
    function isGoal(S, p, r, c) {
        if (S.mode === 'crown') return r === S.mid && c === S.mid;
        const sd = S.sides[p];
        return sd === 'S' ? r === 0 : sd === 'N' ? r === S.N - 1 : sd === 'W' ? c === S.N - 1 : c === 0;
    }
    const teamOf = (S, p) => S.teams ? p % 2 : p;
    function blocked(S, r, c, dr, dc) {
        const N = S.N, H = S.H, V = S.V;
        if (dr === 1) { const k = (r + 1) * N + c; return H[k] === 1 || H[k + 1] === 1; }
        if (dr === -1) { const k = r * N + c; return H[k] === 1 || H[k + 1] === 1; }
        if (dc === 1) { const k = r * N + c + 1; return V[k] === 1 || V[k + N] === 1; }
        const k = r * N + c; return V[k] === 1 || V[k + N] === 1;
    }
    function occ(S, r, c) { for (let q = 0; q < S.n; q++) if (S.pos[q].r === r && S.pos[q].c === c) return q; return -1; }
    function legalMoves(S, p) {
        const N = S.N, { r, c } = S.pos[p], out = [], seen = new Set();
        const inb = (a, b) => a >= 0 && a < N && b >= 0 && b < N;
        const add = (a, b) => { const k = a * N + b; if (!seen.has(k)) { seen.add(k); out.push({ r: a, c: b }); } };
        for (const [dr, dc] of DIRS) {
            const tr = r + dr, tc = c + dc;
            if (!inb(tr, tc) || blocked(S, r, c, dr, dc)) continue;
            if (occ(S, tr, tc) < 0) { add(tr, tc); continue; }
            const jr = tr + dr, jc = tc + dc;
            if (inb(jr, jc) && !blocked(S, tr, tc, dr, dc) && occ(S, jr, jc) < 0) { add(jr, jc); continue; }
            const per = dr === 0 ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
            for (const [pr, pc] of per) {
                const sr = tr + pr, sc = tc + pc;
                if (inb(sr, sc) && !blocked(S, tr, tc, pr, pc) && occ(S, sr, sc) < 0) add(sr, sc);
            }
        }
        return out;
    }
    function bfs(S, p, wantPath) {
        const N = S.N, NN = N * N, par = new Int16Array(NN).fill(-2), dd = new Int16Array(NN), q = new Int16Array(NN);
        const s = S.pos[p], si = s.r * N + s.c; let h = 0, t = 0;
        q[t++] = si; par[si] = -1;
        while (h < t) {
            const cur = q[h++], r = (cur / N) | 0, c = cur % N;
            if (isGoal(S, p, r, c)) {
                if (!wantPath) return dd[cur];
                const path = []; let x = cur;
                while (par[x] >= 0) { const pr = par[x], r0 = (pr / N) | 0, c0 = pr % N; path.push({ r: r0, c: c0, dr: ((x / N) | 0) - r0, dc: (x % N) - c0 }); x = pr; }
                return path.reverse();
            }
            for (let d = 0; d < 4; d++) {
                const dr = DIRS[d][0], dc = DIRS[d][1], nr = r + dr, nc = c + dc;
                if (nr < 0 || nc < 0 || nr >= N || nc >= N || blocked(S, r, c, dr, dc)) continue;
                const ni = nr * N + nc; if (par[ni] !== -2) continue;
                par[ni] = cur; dd[ni] = dd[cur] + 1; q[t++] = ni;
            }
        }
        return wantPath ? null : 99;
    }
    const dist = (S, p) => bfs(S, p, false);
    function wallCheck(S, o, i, j, p) {
        const N = S.N;
        if (!(i >= 1 && j >= 1 && i <= N - 1 && j <= N - 1)) return 'range';
        if (p != null && S.left[p] <= 0) return 'none';
        const A = o === 'H' ? S.H : S.V, B = o === 'H' ? S.V : S.H, k = i * N + j;
        if (B[k]) return 'cross';
        if (A[k]) return 'overlap';
        if (o === 'H') { if ((j > 1 && A[k - 1]) || (j < N - 1 && A[k + 1])) return 'overlap'; }
        else { if ((i > 1 && A[k - N]) || (i < N - 1 && A[k + N])) return 'overlap'; }
        A[k] = 1; let ok = true;
        for (let q = 0; q < S.n && ok; q++) if (dist(S, q) >= 99) ok = false;
        A[k] = 0;
        return ok ? '' : 'nopath';
    }
    function applyAct(S, p, a) {
        if (a.t === 'mv') { S.pos[p] = { r: a.r, c: a.c }; return; }
        (a.o === 'H' ? S.H : S.V)[a.i * S.N + a.j] = 1;
        S.left[p]--;
        if (S.wl) S.wl.push({ o: a.o, i: a.i, j: a.j, p });
    }
    function cloneLite(S) {
        return { N: S.N, mode: S.mode, n: S.n, sides: S.sides, teams: S.teams, mid: S.mid, pos: S.pos.slice(), left: S.left.slice(), H: S.H.slice(), V: S.V.slice(), turn: S.turn };
    }

    function evalFor(S, p) {
        const d = []; for (let q = 0; q < S.n; q++) d.push(dist(S, q));
        const tp = teamOf(S, p); let my = 99; const opp = {};
        for (let q = 0; q < S.n; q++) {
            const tq = teamOf(S, q);
            if (tq === tp) my = Math.min(my, d[q]); else opp[tq] = Math.min(opp[tq] == null ? 99 : opp[tq], d[q]);
        }
        const od = Object.keys(opp).map(k => opp[k]).sort((a, b) => a - b);
        if (my === 0) return 1000;
        if (od[0] === 0) return -1000;
        let sc = -1.15 * my;
        od.forEach((x, k) => { sc += (od.length === 1 ? 1 : (k === 0 ? 1.3 : 0.5)) * x; });
        return sc;
    }
    function candidates(S, p, withWalls) {
        const acts = legalMoves(S, p).map(m => ({ t: 'mv', r: m.r, c: m.c }));
        if (!withWalls || S.left[p] <= 0) return acts;
        const N = S.N, seen = new Set(), tp = teamOf(S, p);
        const tryWall = (o, i, j) => {
            const k = o + i + ',' + j; if (seen.has(k)) return; seen.add(k);
            if (i < 1 || j < 1 || i > N - 1 || j > N - 1) return;
            if (wallCheck(S, o, i, j, p) === '') acts.push({ t: 'wl', o, i, j });
        };
        for (let q = 0; q < S.n; q++) {
            if (teamOf(S, q) === tp) continue;
            const path = bfs(S, q, true); if (!path) continue;
            for (const st of path) {
                if (st.dr !== 0) { const i = st.dr === 1 ? st.r + 1 : st.r; tryWall('H', i, st.c); tryWall('H', i, st.c + 1); }
                else { const j = st.dc === 1 ? st.c + 1 : st.c; tryWall('V', st.r, j); tryWall('V', st.r + 1, j); }
            }
        }
        return acts;
    }
    function scoreAct(S, p, a) {
        const C = cloneLite(S); applyAct(C, p, a);
        return evalFor(C, p) - (a.t === 'wl' ? 0.3 : 0);
    }
    function chooseBot(S, p, lvl) {
        const acts = candidates(S, p, true); if (!acts.length) return null;
        const rnd = (a) => a[Math.floor(Math.random() * a.length)];
        const win = acts.find(a => a.t === 'mv' && isGoal(S, p, a.r, a.c)); if (win) return win;
        if (lvl <= 1 && Math.random() < 0.3) { const mv = acts.filter(a => a.t === 'mv'); return rnd(mv.length ? mv : acts); }
        const sc = acts.map(a => ({ a, s: scoreAct(S, p, a) + Math.random() * 0.01 })).sort((x, y) => y.s - x.s);
        if (lvl <= 1) return sc[Math.min(sc.length - 1, Math.floor(Math.random() * 3))].a;
        if (lvl === 2) return sc[0].a;
        let best = null, bs = -1e9;
        for (const x of sc.slice(0, 6)) {
            const C = cloneLite(S); applyAct(C, p, x.a);
            let v = evalFor(C, p) - (x.a.t === 'wl' ? 0.3 : 0);
            if (!(x.a.t === 'mv' && isGoal(C, p, x.a.r, x.a.c))) {
                let q = (p + 1) % S.n, guard = 0; while (teamOf(S, q) === teamOf(S, p) && guard++ < S.n) q = (q + 1) % S.n;
                const ra = candidates(C, q, true);
                if (ra.length) {
                    let rb = null, rs = -1e9;
                    for (const y of ra) { const s2 = scoreAct(C, q, y); if (s2 > rs) { rs = s2; rb = y; } }
                    applyAct(C, q, rb); v = evalFor(C, p) - (x.a.t === 'wl' ? 0.3 : 0);
                }
            }
            if (v > bs) { bs = v; best = x.a; }
        }
        return best || sc[0].a;
    }

    const Engine = { sidePos, isGoal, teamOf, blocked, occ, legalMoves, bfs, dist, wallCheck, applyAct, cloneLite, chooseBot, evalFor, candidates };

    const IC = {
        pawn: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3.3"/><path d="M6.5 20c0-3.7 2.4-6.2 5.5-6.2s5.5 2.5 5.5 6.2z"/></svg>',
        wall: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 12h18M9 6v6M15 12v6"/></svg>',
        flip: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
        ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.7M12 17h.01"/></svg>',
        snd: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
        mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
        pal: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1.2 1.4-2.2-.7-1.1.1-2.3 1.4-2.3H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>',
        menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
        cup: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 13v4M8.5 20h7M9.5 17h5"/></svg>',
        redo: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
        bot: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01M9 17.5h6"/><circle cx="12" cy="3.5" r="1"/></svg>'
    };
    const THEMES = [
        { id: 'neon', n: 'l.neonkapan.neon', sw: 'linear-gradient(135deg,#0b1224,#1b2a4d 60%,#00d4ff)' },
        { id: 'cyber', n: 'l.neonkapan.cyber', sw: 'linear-gradient(135deg,#1a0838,#3b1070 60%,#ff2bd6)' },
        { id: 'ocean', n: 'l.neonkapan.ocean', sw: 'linear-gradient(135deg,#04202c,#0a4a5c 60%,#2de2d0)' },
        { id: 'paper', n: 'l.neonkapan.paper', sw: 'linear-gradient(135deg,#f4f7fc,#cfd8ea 70%,#7c8db5)' }
    ];
    const UNIT = 44, PAD = 18;
    const px = (p) => PAD + p * UNIT - 2;
    let UID = 0;

    const CSS = `<style>
.nk-root{position:absolute;inset:0;container-type:size;display:flex;flex-direction:column;overflow:hidden;color:var(--tx);font:13px system-ui,'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;outline:none;background:var(--bg);
--tx:#e8f0ff;--sub:rgba(232,240,255,.62);--bg:radial-gradient(ellipse 90% 70% at 50% 8%,#14224a 0%,#0a1128 55%,#050813 100%);--board:#0b1224;--bd:rgba(0,212,255,.38);--cell:#1a2238;--cell2:#222c47;--cs:rgba(255,255,255,.04);--panel:rgba(255,255,255,.06);--panel2:rgba(255,255,255,.12);--acc:#00d4ff;--accx:#04202a;--glow:1}
.nk-root[data-th=cyber]{--bg:radial-gradient(ellipse 90% 70% at 50% 8%,#3a1070 0%,#190838 55%,#08031a 100%);--board:#12062b;--bd:rgba(255,43,214,.45);--cell:#251547;--cell2:#2f1c5a;--acc:#ff2bd6;--accx:#2a0524}
.nk-root[data-th=ocean]{--bg:radial-gradient(ellipse 90% 70% at 50% 8%,#0b5a6e 0%,#06303f 55%,#021118 100%);--board:#04202c;--bd:rgba(45,226,208,.42);--cell:#0f3a4a;--cell2:#14495b;--acc:#2de2d0;--accx:#03231f}
.nk-root[data-th=paper]{--tx:#1b2440;--sub:rgba(27,36,64,.62);--bg:radial-gradient(ellipse 90% 70% at 50% 8%,#ffffff 0%,#e9eef8 60%,#d7dff0 100%);--board:#f6f8fd;--bd:rgba(60,80,140,.35);--cell:#dde4f2;--cell2:#cfd8ea;--cs:rgba(0,0,0,.05);--panel:rgba(20,30,70,.06);--panel2:rgba(20,30,70,.12);--acc:#3b63e0;--accx:#fff;--glow:.45}
.nk-root svg{display:block}
.nk-root .ic{display:inline-flex;width:1.25em;height:1.25em}.nk-root .ic svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.nk-top{flex:none;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding:10px 10px 2px}
.nk-pl{display:flex;align-items:center;gap:7px;min-width:0;padding:4px 11px 4px 4px;border-radius:999px;border:1.5px solid rgba(var(--pg),.35);background:var(--panel);transition:box-shadow .2s,border-color .2s,background .2s}
.nk-pl.turn{border-color:rgb(var(--pg));background:rgba(var(--pg),.14);box-shadow:0 0 calc(16px*var(--glow)) rgba(var(--pg),.55)}
.nk-pl.out{opacity:.5}
.nk-av{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 13px system-ui;color:#fff;background:linear-gradient(135deg,hsl(var(--h),70%,52%),hsl(calc(var(--h) + 40),70%,36%));background-size:cover;background-position:center;border:2px solid rgb(var(--pg));position:relative}
.nk-av.bot::after{content:'';position:absolute;right:-3px;bottom:-3px;width:9px;height:9px;border-radius:50%;background:#fff;border:2px solid rgb(var(--pg))}
.nk-nm{max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.nk-nm small{opacity:.6;font-weight:600}
.nk-wc{display:flex;align-items:center;gap:3px;font-weight:800;color:rgb(var(--pg))}
.nk-wc .ic{width:1.05em;height:1.05em}
.nk-tm{font-size:10px;font-weight:800;padding:1px 5px;border-radius:6px;background:rgba(var(--pg),.25)}
.nk-ws{display:flex;align-items:center;gap:2px;font-size:11px;font-weight:700;opacity:.8}.nk-ws .ic{width:1em;height:1em}
@container (max-width:520px){.nk-nm{display:none}.nk-pl{padding-right:9px}}
.nk-bw{flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center;padding:6px 8px;touch-action:manipulation}
.nk-svg{width:100%;height:100%;max-width:100%;max-height:100%;touch-action:manipulation;cursor:pointer}
.nk-board{fill:var(--board);stroke:var(--bd);stroke-width:1.5;filter:drop-shadow(0 0 calc(10px*var(--glow)) var(--bd))}
.nk-c{fill:var(--cell);stroke:var(--cs);stroke-width:1}
.nk-c.alt{fill:var(--cell2)}
.nk-goal{pointer-events:none;stroke-width:1.3;opacity:.95}
.nk-wall{stroke-width:7;stroke-linecap:round;filter:drop-shadow(0 0 calc(5px*var(--glow)) var(--wc));pointer-events:none}
.nk-wall.nk-drop{animation:nkDrop .38s cubic-bezier(.2,.9,.3,1.3)}
@keyframes nkDrop{0%{opacity:0;stroke-width:16}60%{opacity:1;stroke-width:9}100%{stroke-width:7}}
.nk-ghost{stroke-width:7;stroke-linecap:round;pointer-events:none;opacity:.85}
.nk-ghost.bad{stroke:#ff4d4d!important;opacity:.8}
.nk-pawn{transition:transform .3s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.nk-pawn .ring{fill:none;stroke-width:2;opacity:0}
.nk-pawn.turn .ring{opacity:.9;animation:nkPulse 1.3s ease-in-out infinite}
@keyframes nkPulse{0%,100%{r:19;opacity:.9}50%{r:23;opacity:.25}}
.nk-hint{animation:nkHint 1.1s ease-in-out infinite}
@keyframes nkHint{0%,100%{opacity:.95;r:7}50%{opacity:.45;r:5.5}}
.nk-crown{pointer-events:none;animation:nkGlow 2.2s ease-in-out infinite}
@keyframes nkGlow{0%,100%{filter:drop-shadow(0 0 4px #ffd23d)}50%{filter:drop-shadow(0 0 10px #ffd23d)}}
.nk-noanim *{animation:none!important;transition:none!important}
.nk-bar{flex:none;display:flex;flex-direction:column;align-items:center;gap:7px;padding:4px 10px 10px}
.nk-st{min-height:19px;font-weight:600;text-align:center;line-height:1.3}
.nk-st b{font-weight:800}
.nk-st .bad{color:#ff7b7b}
.nk-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.nk-seg{display:flex;padding:3px;border-radius:12px;background:var(--panel);gap:3px}
.nk-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 12px;border:0;border-radius:9px;cursor:pointer;font:700 12.5px system-ui;color:var(--tx);background:transparent;transition:background .15s,transform .1s}
.nk-b:hover{background:var(--panel2)}.nk-b:active{transform:scale(.96)}
.nk-b.on{background:var(--acc);color:var(--accx)}
.nk-b[disabled]{opacity:.4;cursor:default}
.nk-b.sq{padding:7px 9px;background:var(--panel)}
.nk-b.pri{background:var(--acc);color:var(--accx)}
.nk-b.go{background:#22c55e;color:#04210f}
.nk-modal{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(3,6,16,.72);backdrop-filter:blur(4px);overflow:auto}
.nk-card{max-width:420px;width:100%;padding:18px 20px;border-radius:16px;background:#12182b;color:#e8f0ff;border:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 60px rgba(0,0,0,.5);text-align:left}
.nk-root[data-th=paper] .nk-card{background:#fff;color:#1b2440}
.nk-card h3{margin:0;font-size:17px}
.nk-card p{margin:0;line-height:1.5;opacity:.88}
.nk-win{align-items:center;text-align:center}
.nk-win .big{font-size:22px;font-weight:800}
.nk-win .ic.trophy{width:46px;height:46px;color:#ffd23d;filter:drop-shadow(0 0 10px rgba(255,210,61,.7))}
.nk-sc{display:flex;flex-direction:column;gap:4px;width:100%}
.nk-sc div{display:flex;justify-content:space-between;gap:10px;padding:5px 10px;border-radius:8px;background:rgba(255,255,255,.07)}
.nk-sc i{font-style:normal;color:var(--c);font-weight:800}
.nk-idle{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center}
.nk-idle .logo{font:900 28px system-ui;letter-spacing:.04em;background:linear-gradient(90deg,#ff3b6b,#ffd23d,#2be37e,#38a8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
</style>`;

    const MCSS = `.nm{display:flex;flex-direction:column;gap:7px;width:100%;text-align:left;font:13px system-ui,sans-serif;color:#fff}
.nm-r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 8px;border-radius:9px;background:rgba(255,255,255,.08)}
.nm-r small{display:block;opacity:.6;font-size:11px;font-weight:400}
.nm-seg{display:flex;gap:3px;flex-wrap:wrap;justify-content:flex-end}
.nm-seg button{padding:5px 9px;border:0;border-radius:7px;background:rgba(255,255,255,.14);color:#fff;font:600 12px system-ui;cursor:pointer}
.nm-seg button.on{background:#00D4FF;color:#04202a}
.nm.dis .nm-lock{opacity:.5;pointer-events:none}`;

    const NK = {
        room: null, host: null, E: null, v: null, root: null, svg: null, scores: [], round: 0, _bt: null, _reset: false,
        opts: { mode: 'classic', lvl: 2 }, ui: { th: 'neon', snd: true },
        vm: 'move', ghost: null, key: '', k: 0, wallEls: {}, pawnEls: [], uid: 0, lastSeq: -1, showRules: false, hover: null, _modeOpen: false,
        Engine,

        loadPrefs: function () {
            try {
                const u = LiteStore.get('nk_ui', null);
                if (u && typeof u === 'object') { if (THEMES.some(t => t.id === u.th)) this.ui.th = u.th; this.ui.snd = u.snd !== false; }
                const o = LiteStore.get('nk_opts', null);
                if (o && typeof o === 'object') {
                    if (['classic', 'crown', 'teams'].indexOf(o.mode) >= 0) this.opts.mode = o.mode;
                    if ([1, 2, 3].indexOf(o.lvl) >= 0) this.opts.lvl = o.lvl;
                }
            } catch (e) {  }
        },
        saveUi: function () { try { LiteStore.set('nk_ui', this.ui); } catch (e) {  } },
        saveOpts: function () { try { LiteStore.set('nk_opts', this.opts); } catch (e) {  } },

        start: function (players) {
            clearTimeout(this._bt);
            const n = players.length;
            let mode = this.opts.mode; if (mode === 'teams' && n !== 4) mode = 'classic';
            const crown = mode === 'crown', N = crown ? 11 : 9;
            const wl = (crown ? { 2: 12, 3: 9, 4: 7 } : { 2: 10, 3: 7, 4: 5 })[n] || 10;
            const sides = SIDES[n].slice();
            if (this.scores.length !== n || this._reset) { this.scores = new Array(n).fill(0); this._reset = false; this.round = 0; }
            this.round++;
            this.E = {
                N, mode, n, sides, teams: mode === 'teams', mid: (N - 1) >> 1, pos: sides.map(s => sidePos(s, N)), left: new Array(n).fill(wl),
                H: new Uint8Array(N * N), V: new Uint8Array(N * N), turn: (this.round - 1) % n, wl: [], players, over: false, winner: -1,
                seq: 0, last: null, round: this.round, lvl: this.opts.lvl
            };
            this.botTick();
        },
        advance: function () {
            const E = this.E;
            for (let t = 0; t < E.n; t++) {
                E.turn = (E.turn + 1) % E.n;
                if (E.left[E.turn] > 0 || legalMoves(E, E.turn).length) break;
            }
        },
        act: function (pid, d) {
            const E = this.E; if (!E || E.over || pid !== E.turn || !d || typeof d !== 'object') return;
            if (d.t === 'mv') {
                const r = d.r | 0, c = d.c | 0;
                if (!legalMoves(E, pid).some(m => m.r === r && m.c === c)) return;
                this.doAct(pid, { t: 'mv', r, c });
            } else if (d.t === 'wl') {
                const o = d.o === 'V' ? 'V' : 'H', i = d.i | 0, j = d.j | 0;
                if (wallCheck(E, o, i, j, pid)) return;
                this.doAct(pid, { t: 'wl', o, i, j });
            }
        },
        doAct: function (pid, a) {
            const E = this.E; applyAct(E, pid, a); E.seq++;
            E.last = a.t === 'mv' ? { p: pid, t: 'mv', r: a.r, c: a.c } : { p: pid, t: 'wl', o: a.o, i: a.i, j: a.j };
            if (a.t === 'mv' && isGoal(E, pid, a.r, a.c)) {
                E.over = true; E.winner = pid; E.last.win = true; clearTimeout(this._bt);
                for (let q = 0; q < E.n; q++) if (teamOf(E, q) === teamOf(E, pid)) this.scores[q] = (this.scores[q] || 0) + 1;
                return;
            }
            this.advance(); this.botTick();
        },
        botTick: function () {
            clearTimeout(this._bt);
            const E = this.E; if (!E || E.over) return;
            const p = E.players[E.turn]; if (!p || !p.bot) return;
            this._bt = setTimeout(() => {
                if (this.E !== E || E.over || !E.players[E.turn].bot) return;
                const pid = E.turn; let a = null;
                try { a = chooseBot(E, pid, E.lvl); } catch (e) { console.error(e); }
                if (a) this.doAct(pid, a); else { this.advance(); E.seq++; this.botTick(); }
                if (this.room) this.room.push();
            }, 650 + Math.random() * 600);
        },
        viewFor: function (pid) {
            const E = this.E; if (!E) return null;
            return {
                N: E.N, mode: E.mode, n: E.n, sides: E.sides, teams: E.teams, mid: E.mid, me: pid, round: E.round, seq: E.seq,
                pos: E.pos.map(q => [q.r, q.c]), left: E.left.slice(), walls: E.wl.map(w => [w.o === 'H' ? 0 : 1, w.i, w.j, w.p]),
                turn: E.turn, over: E.over, winner: E.winner, last: E.last, scores: this.scores.slice(),
                names: E.players.map(p => p.name), bots: E.players.map(p => !!p.bot)
            };
        },

        ensureRoom: function () {
            if (this.room && !this.room._gone) return;
            const win = this.host.closest('.window') || this.host;
            this.room = GameRoom.make('neonkapan', win, {
                title: 'NeonKapan', min: 2, max: 4, bots: true, soloBots: 1,
                extra: () => this.lobbyExtra(), extraBind: (el) => this.lobbyBind(el),
                hooks: {
                    start: (pl) => { this.start(pl); },
                    viewFor: (pid) => this.viewFor(pid),
                    act: (pid, d) => this.act(pid, d),
                    view: (v) => this.onView(v),
                    roster: () => { if (this.v) this.draw(); },
                    left: () => this.botTick(),
                    again: () => !!(this.E && this.E.over),
                    closed: () => { clearTimeout(this._bt); this.E = null; this.v = null; this.key = ''; this.scores = []; this._reset = true; this.draw(); if (this.room) this.room.openLobby(); },
                    destroy: () => { clearTimeout(this._bt); }
                }
            });
        },
        act2: function (d) { if (this.room) this.room.act(d); },

        lobbyExtra: function () {
            const o = this.opts, seg = (k, vals, cur) => `<div class="nm-seg" data-k="${k}">${vals.map(([v, t]) => `<button data-v="${v}" class="${cur === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
            const th = `<div class="nm-seg" data-k="th">${THEMES.map(t => `<button data-v="${t.id}" class="${this.ui.th === t.id ? 'on' : ''}">${esc(tl(t.n))}</button>`).join('')}</div>`;
            return `<style>${MCSS}</style><details ${this._modeOpen ? 'open' : ''} style="width:100%;text-align:left"><summary style="cursor:pointer;opacity:.9;font:600 13px system-ui">${esc(tl('l.neonkapan.game_mode_options'))}</summary>
                <div class="nm" style="margin-top:8px">
                    <div class="nm-r"><span>${esc(tl('l.neonkapan.mode'))}<small>${esc(tl('l.neonkapan.teams_needs_4_players'))}</small></span>${seg('mode', [['classic', esc(tl('l.neonkapan.classic'))], ['crown', esc(tl('l.neonkapan.crown_rush'))], ['teams', esc(tl('l.neonkapan.teams_2v2'))]], o.mode)}</div>
                    <div class="nm-r"><span>${esc(tl('l.neonkapan.bot_level'))}</span>${seg('lvl', [[1, esc(tl('l.neonkapan.easy'))], [2, esc(tl('l.neonkapan.medium'))], [3, esc(tl('l.neonkapan.hard'))]], o.lvl)}</div>
                    <div class="nm-r"><span>${esc(tl('l.neonkapan.board_theme'))}</span>${th}</div>
                </div></details>`;
        },
        lobbyBind: function (el) {
            el.querySelectorAll('.nm-seg').forEach(g => g.querySelectorAll('button').forEach(b => {
                b.onclick = () => {
                    const k = g.dataset.k;
                    if (k === 'th') { this.ui.th = b.dataset.v; this.saveUi(); if (this.root) this.root.dataset.th = this.ui.th; }
                    else { this.opts[k] = k === 'mode' ? b.dataset.v : +b.dataset.v; this.saveOpts(); }
                    g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
                };
            }));
            const d = el.querySelector('details'); if (d) d.ontoggle = () => { this._modeOpen = d.open; };
        },

        beep: function (kind) {
            if (!this.ui.snd) return;
            try {
                const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
                const ac = this._ac || (this._ac = new AC()); if (ac.state === 'suspended') ac.resume();
                const seq = kind === 'win' ? [[523, 0], [659, .12], [784, .24], [1047, .36]] : kind === 'wl' ? [[180, 0], [120, .06]] : [[420, 0], [560, .06]];
                const t0 = ac.currentTime;
                seq.forEach(([f, dt]) => {
                    const o = ac.createOscillator(), g = ac.createGain();
                    o.type = kind === 'wl' ? 'square' : 'sine'; o.frequency.value = f;
                    g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.12, t0 + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.16);
                    o.connect(g); g.connect(ac.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.18);
                });
            } catch (e) {  }
        },

        engineOf: function (v) {
            const N = v.N, S = {
                N, mode: v.mode, n: v.n, sides: v.sides, teams: v.teams, mid: v.mid, pos: v.pos.map(a => ({ r: a[0], c: a[1] })), left: v.left.slice(),
                H: new Uint8Array(N * N), V: new Uint8Array(N * N), turn: v.turn
            };
            v.walls.forEach(w => { (w[0] === 0 ? S.H : S.V)[w[1] * N + w[2]] = 1; });
            return S;
        },
        rotPt: function (y, x, k, N) { for (let t = 0; t < k; t++) { const ny = x, nx = N - y; y = ny; x = nx; } return [y, x]; },
        plain: function (v, i) { const nm = v.names[i] != null ? String(v.names[i]) : '?'; return v.bots[i] ? nm.replace(/^🤖\s*/, '') : nm; },
        hue: function (s) { let h = 7; for (const ch of String(s)) h = (h * 37 + ch.charCodeAt(0)) % 360; return h; },
        avHtml: function (v, i) {
            const r = this.room, pl = r && r.players && r.players[i], h = this.hue(v.names[i] || '?');
            const a = (!v.bots[i] && pl && pl.av) || '';
            if (a && typeof AvatarUtil !== 'undefined') {
                const u = AvatarUtil.safeUrl(a);
                if (u) return `<span class="nk-av" style="--h:${h};background-image:url('${u}')"></span>`;
                if (AvatarUtil.isEmoji(a)) return `<span class="nk-av" style="--h:${h}">${esc(a)}</span>`;
            }
            return `<span class="nk-av${v.bots[i] ? ' bot' : ''}" style="--h:${h}">${esc((Array.from(this.plain(v, i))[0] || '?').toUpperCase())}</span>`;
        },
        why: function (c) {
            return ({
                overlap: tl('l.neonkapan.overlaps_another_barricade'),
                cross: tl('l.neonkapan.barricades_cannot_cross'),
                nopath: tl('l.neonkapan.you_cannot_fully_block_a_players_path'),
                none: tl('l.neonkapan.no_barricades_left'),
                range: tl('l.neonkapan.outside_the_board')
            })[c] || '';
        },
        teamName: function (v, p) {
            if (!v.teams) return this.plain(v, p);
            const m = []; for (let q = 0; q < v.n; q++) if (q % 2 === p % 2) m.push(this.plain(v, q));
            return m.join(' & ');
        },

        onView: function (v) {
            const first = !this.v || this.v.round !== v.round;
            if (this.v && v.seq !== this.v.seq && v.last) this.beep(v.over ? 'win' : v.last.t === 'wl' ? 'wl' : 'mv');
            this.v = v; this.ghost = null; this.hover = null;
            if (first) this.vm = 'move';
            this.draw();
        },
        build: function (v) {
            const N = v.N, k = KROT[v.sides[v.me]] || 0, W = N * UNIT + 2 * PAD - 4, uid = ++UID;
            this.k = k; this.uid = uid; this.wallEls = {}; this.pawnEls = [];
            const rc = (r, c) => this.rotPt(r + .5, c + .5, k, N).map(x => x - .5);
            let cells = '', goals = '', defs = '';
            for (let p = 0; p < v.n; p++) defs += `<radialGradient id="nkg${uid}_${p}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${COL[p]}"/><stop offset="1" stop-color="${COL[p]}" stop-opacity=".55"/></radialGradient>`;
            for (let R = 0; R < N; R++) for (let C = 0; C < N; C++) cells += `<rect class="nk-c${(R + C) & 1 ? ' alt' : ''}" x="${PAD + C * UNIT}" y="${PAD + R * UNIT}" width="40" height="40" rx="9"/>`;
            const S0 = this.engineOf(v);
            if (v.mode === 'crown') {
                const [R, C] = rc(v.mid, v.mid), x = PAD + C * UNIT, y = PAD + R * UNIT;
                goals += `<rect class="nk-goal" x="${x}" y="${y}" width="40" height="40" rx="9" fill="rgba(255,210,61,.18)" stroke="#ffd23d"/>
                    <g class="nk-crown" transform="translate(${x + 20} ${y + 21}) scale(1.05)"><path d="M-12 8l-2-14 8 6 6-10 6 10 8-6-2 14z" fill="#ffd23d" stroke="#fff3b0" stroke-width="1.2" stroke-linejoin="round"/><path d="M-12 11h24" stroke="#ffd23d" stroke-width="2.4" stroke-linecap="round"/></g>`;
            } else {
                for (let p = 0; p < v.n; p++) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
                    if (!isGoal(S0, p, r, c)) continue;
                    const [R, C] = rc(r, c);
                    goals += `<rect class="nk-goal" x="${PAD + C * UNIT}" y="${PAD + R * UNIT}" width="40" height="40" rx="9" fill="rgba(${RGB[p]},.16)" stroke="${COL[p]}" stroke-opacity=".55"/>`;
                }
            }
            this.svg.setAttribute('viewBox', `0 0 ${W} ${W}`);
            this.svg.innerHTML = `<defs>${defs}</defs><rect class="nk-board" x="4" y="4" width="${W - 8}" height="${W - 8}" rx="18"/>${cells}${goals}<g class="nk-hints"></g><g class="nk-walls"></g><g class="nk-gh"></g><g class="nk-pawns"></g>`;
            const pg = this.svg.querySelector('.nk-pawns');
            for (let p = 0; p < v.n; p++) {
                const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('class', 'nk-pawn');
                g.innerHTML = `<circle class="ring" r="19" stroke="${COL[p]}"/><circle r="15" fill="url(#nkg${uid}_${p})" stroke="${COL[p]}" stroke-width="1.5" style="filter:drop-shadow(0 0 5px ${COL[p]})"/><circle r="6" cy="1" fill="${COL[p]}" opacity=".55"/><circle cx="-5" cy="-6" r="3" fill="#fff" opacity=".7"/>${p === v.me ? '<circle r="3" cy="1" fill="#fff"/>' : ''}`;
                pg.appendChild(g); this.pawnEls.push(g);
            }
        },
        wallLine: function (o, i, j, N, k) {
            const [Y, X] = this.rotPt(i, j, k, N), od = (k & 1) ? (o === 'H' ? 'V' : 'H') : o;
            return od === 'H' ? { x1: px(X - 1) + 6, x2: px(X + 1) - 6, y1: px(Y), y2: px(Y) } : { x1: px(X), x2: px(X), y1: px(Y - 1) + 6, y2: px(Y + 1) - 6 };
        },
        mkLine: function (cls, ln, color) {
            const e = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            e.setAttribute('class', cls); e.setAttribute('x1', ln.x1); e.setAttribute('x2', ln.x2); e.setAttribute('y1', ln.y1); e.setAttribute('y2', ln.y2);
            e.style.stroke = color; e.style.setProperty('--wc', color);
            return e;
        },
        draw: function () {
            const root = this.root; if (!root) return;
            const v = this.v;
            root.dataset.th = this.ui.th;
            root.classList.toggle('nk-noanim', false);
            if (!v) {
                root.innerHTML = `${CSS}<div class="nk-idle"><div class="logo">NEONKAPAN</div><div style="opacity:.75;max-width:320px;line-height:1.5">${esc(tl('l.neonkapan.reach_your_goal_first_and_stretch_rivals'))}</div>
                    <button class="nk-b pri nk-menu0">${IC.menu.replace('<svg', '<span class="ic"><svg') + '</span>'} ${esc(tl('l.neonkapan.game_menu'))}</button></div>`;
                const mb = root.querySelector('.nk-menu0'); if (mb) mb.onclick = () => { if (this.room) this.room.openLobby(); };
                this.svg = null; this.key = '';
                return;
            }
            const key = [v.N, v.mode, v.n, v.round, v.sides[v.me]].join('|');
            if (key !== this.key || !this.svg || !root.contains(this.svg)) {
                root.innerHTML = `${CSS}<div class="nk-top"></div><div class="nk-bw"><svg class="nk-svg" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="nk-bar"></div><div class="nk-ml"></div>`;
                this.svg = root.querySelector('.nk-svg'); this.key = key; this.build(v); this.wire();
            }
            const N = v.N, k = this.k, myTurn = !v.over && v.turn === v.me;
            v.pos.forEach((pp, p) => {
                const g = this.pawnEls[p]; if (!g) return;
                const [R, C] = this.rotPt(pp[0] + .5, pp[1] + .5, k, N);
                g.style.transform = `translate(${px(C)}px,${px(R)}px)`;
                g.classList.toggle('turn', !v.over && v.turn === p);
            });
            const wg = this.svg.querySelector('.nk-walls');
            v.walls.forEach(w => {
                const o = w[0] === 0 ? 'H' : 'V', id = o + w[1] + ',' + w[2];
                if (this.wallEls[id]) return;
                const e = this.mkLine('nk-wall' + (v.seq > 0 ? ' nk-drop' : ''), this.wallLine(o, w[1], w[2], N, k), COL[w[3]]);
                wg.appendChild(e); this.wallEls[id] = e;
            });
            const hg = this.svg.querySelector('.nk-hints'); hg.innerHTML = '';
            if (myTurn && this.vm === 'move') {
                const S = this.engineOf(v);
                legalMoves(S, v.me).forEach(m => {
                    const [R, C] = this.rotPt(m.r + .5, m.c + .5, k, N);
                    hg.insertAdjacentHTML('beforeend', `<circle class="nk-hint" cx="${px(C)}" cy="${px(R)}" r="7" fill="${COL[v.me]}"/>`);
                });
            }
            this.drawGhost();
            this.drawTop(); this.drawBar();
            const ml = root.querySelector('.nk-ml'); if (ml) ml.innerHTML = this.modalHtml();
            this.wireModal();
        },
        drawGhost: function () {
            if (!this.svg) return;
            const g = this.svg.querySelector('.nk-gh'); if (!g) return; g.innerHTML = '';
            const v = this.v, gh = this.ghost;
            if (!v || !gh || this.vm !== 'wall' || v.over || v.turn !== v.me) return;
            const e = this.mkLine('nk-ghost' + (gh.why ? ' bad' : ''), this.wallLine(gh.o, gh.i, gh.j, v.N, this.k), COL[v.me]);
            g.appendChild(e);
        },
        drawTop: function () {
            const v = this.v, top = this.root.querySelector('.nk-top'); if (!top) return;
            let h = '';
            for (let p = 0; p < v.n; p++) {
                const w = v.scores[p] || 0;
                h += `<div class="nk-pl${!v.over && v.turn === p ? ' turn' : ''}" style="--pg:${RGB[p]}" title="${esc(tl(CNAME[p]))}">${this.avHtml(v, p)}<span class="nk-nm">${esc(this.plain(v, p))}${p === v.me ? ` <small>(${esc(tl('l.neonkapan.you'))})</small>` : ''}</span>${v.teams ? `<span class="nk-tm">${p % 2 ? 'B' : 'A'}</span>` : ''}<b class="nk-wc"><span class="ic">${IC.wall}</span>${v.left[p]}</b>${w ? `<span class="nk-ws"><span class="ic">${IC.cup}</span>${w}</span>` : ''}</div>`;
            }
            top.innerHTML = h;
        },
        drawBar: function () {
            const v = this.v, bar = this.root.querySelector('.nk-bar'); if (!bar) return;
            const myTurn = !v.over && v.turn === v.me, gh = this.ghost, ic = (s) => `<span class="ic">${s}</span>`;
            let st;
            if (v.over) st = '';
            else if (myTurn) {
                if (this.vm === 'wall') st = gh ? (gh.why ? `<span class="bad">${esc(this.why(gh.why))}</span>` : esc(tl('l.neonkapan.confirm_or_tap_the_same_spot_again')))
                    : esc(tl('l.neonkapan.pick_where_to_place_the_barricade'));
                else st = esc(tl('l.neonkapan.your_turn_tap_a_square_to_move'));
            } else st = `<b style="color:${COL[v.turn]}">${esc(this.plain(v, v.turn))}</b>${v.bots[v.turn] ? ' ' + esc(tl('l.neonkapan.is_thinking')) : ' ' + esc(tl('l.neonkapan.is_playing'))}`;
            const noWall = v.left[v.me] <= 0;
            const ctrl = myTurn ? `<div class="nk-seg"><button class="nk-b${this.vm === 'move' ? ' on' : ''}" data-m="move">${ic(IC.pawn)}${esc(tl('l.neonkapan.move'))}</button><button class="nk-b${this.vm === 'wall' ? ' on' : ''}" data-m="wall" ${noWall ? 'disabled' : ''}>${ic(IC.wall)}${esc(tl('l.neonkapan.barricade'))} ${v.left[v.me]}</button></div>
                ${this.vm === 'wall' ? `<button class="nk-b sq nk-flip" title="${esc(tl('l.neonkapan.rotate_r'))}" ${gh ? '' : 'disabled'}>${ic(IC.flip)}</button><button class="nk-b go nk-ok" title="${esc(tl('l.neonkapan.confirm_enter'))}" ${gh && !gh.why ? '' : 'disabled'}>${ic(IC.ok)}</button>` : ''}` : '';
            const thI = THEMES.findIndex(t => t.id === this.ui.th);
            bar.innerHTML = `<div class="nk-st">${st}</div><div class="nk-row">${ctrl}<span class="nk-seg">
                <button class="nk-b sq nk-help" title="${esc(tl('l.neonkapan.rules'))}">${ic(IC.help)}</button>
                <button class="nk-b sq nk-snd" title="${esc(tl('l.neonkapan.sound'))}">${ic(this.ui.snd ? IC.snd : IC.mute)}</button>
                <button class="nk-b sq nk-th" title="${esc(tl('l.neonkapan.theme') + tl(THEMES[(thI + 1) % THEMES.length].n))}">${ic(IC.pal)}</button>
                <button class="nk-b sq nk-menu" title="${esc(tl('l.neonkapan.room_menu'))}">${ic(IC.menu)}</button></span></div>`;
            bar.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { if (b.disabled) return; this.vm = b.dataset.m; this.ghost = null; this.draw(); }; });
            const q = (s) => bar.querySelector(s);
            if (q('.nk-flip')) q('.nk-flip').onclick = () => this.flipGhost();
            if (q('.nk-ok')) q('.nk-ok').onclick = () => this.placeGhost();
            q('.nk-help').onclick = () => { this.showRules = true; this.draw(); };
            q('.nk-snd').onclick = () => { this.ui.snd = !this.ui.snd; this.saveUi(); this.draw(); if (this.ui.snd) this.beep('mv'); };
            q('.nk-th').onclick = () => { this.ui.th = THEMES[(thI + 1) % THEMES.length].id; this.saveUi(); this.draw(); };
            q('.nk-menu').onclick = () => { if (this.room) this.room.open(); };
        },
        modalHtml: function () {
            const v = this.v; if (!v) return '';
            if (this.showRules) {
                const items = [
                    tl('l.neonkapan.goal_be_first_to_bring_your_pawn_to_the'),
                    tl('l.neonkapan.on_your_turn_either_move_your_pawn_one_s'),
                    tl('l.neonkapan.a_barricade_is_2_squares_long_and_sits_b'),
                    tl('l.neonkapan.if_a_pawn_is_next_to_you_jump_over_it_if'),
                    tl('l.neonkapan.in_barricade_mode_pick_a_spot_click_or_t')
                ];
                return `<div class="nk-modal"><div class="nk-card"><h3>NeonKapan · ${esc(tl('l.neonkapan.rules'))}</h3>${items.map(t => `<p>• ${esc(t)}</p>`).join('')}<button class="nk-b pri nk-x">${esc(tl('l.neonkapan.got_it'))}</button></div></div>`;
            }
            if (v.over) {
                const won = v.teams ? (v.winner % 2 === v.me % 2) : v.winner === v.me, who = esc(this.teamName(v, v.winner));
                const t = won ? esc(tl('l.neonkapan.you_won')) : `${who} ${esc(tl('l.neonkapan.won'))}`;
                const sc = v.names.map((_, i) => `<div><span style="color:${COL[i]}">${esc(this.plain(v, i))}</span><i style="--c:${COL[i]}">${v.scores[i] || 0}</i></div>`).join('');
                return `<div class="nk-modal"><div class="nk-card nk-win"><span class="ic trophy">${IC.cup}</span><div class="big">${t}</div><div class="nk-sc">${sc}</div>
                    <div class="nk-row"><button class="nk-b pri nk-again"><span class="ic">${IC.redo}</span>${esc(tl('l.neonkapan.new_round'))}</button><button class="nk-b sq nk-menu2" style="background:var(--panel)">${esc(tl('l.neonkapan.menu'))}</button></div></div></div>`;
            }
            return '';
        },
        wireModal: function () {
            const m = this.root.querySelector('.nk-ml'); if (!m) return;
            const x = m.querySelector('.nk-x'); if (x) x.onclick = () => { this.showRules = false; this.draw(); };
            const a = m.querySelector('.nk-again'); if (a) a.onclick = () => { if (this.room) this.room.again(); };
            const mn = m.querySelector('.nk-menu2'); if (mn) mn.onclick = () => { if (this.room) this.room.open(); };
        },

        svgPoint: function (e) {
            const svg = this.svg; if (!svg) return null;
            const m = svg.getScreenCTM(); if (!m) return null;
            const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
            return pt.matrixTransform(m.inverse());
        },
        slotAt: function (e, forceO) {
            const v = this.v, p = this.svgPoint(e); if (!v || !p) return null;
            const N = v.N, gy = (p.y - PAD + 2) / UNIT, gx = (p.x - PAD + 2) / UNIT;
            if (gx < -0.2 || gy < -0.2 || gx > N + 0.2 || gy > N + 0.2) return null;
            const Y = Math.max(1, Math.min(N - 1, Math.round(gy))), X = Math.max(1, Math.min(N - 1, Math.round(gx)));
            const od = forceO || (Math.abs(gy - Y) <= Math.abs(gx - X) ? 'H' : 'V');
            return this.slotFrom(od, Y, X);
        },
        slotFrom: function (od, Y, X) {
            const v = this.v, N = v.N, k = this.k, [i, j] = this.rotPt(Y, X, (4 - k) % 4, N), o = (k & 1) ? (od === 'H' ? 'V' : 'H') : od;
            const S = this.engineOf(v), why = wallCheck(S, o, i, j, v.me);
            return { o, i, j, why };
        },
        cellAt: function (e) {
            const v = this.v, p = this.svgPoint(e); if (!v || !p) return null;
            const N = v.N, C = Math.floor((p.x - PAD) / UNIT), R = Math.floor((p.y - PAD) / UNIT);
            if (R < 0 || C < 0 || R >= N || C >= N) return null;
            const [r, c] = this.rotPt(R + .5, C + .5, (4 - this.k) % 4, N).map(x => Math.floor(x));
            return { r, c };
        },
        flipGhost: function () {
            const v = this.v, gh = this.ghost; if (!gh || !v) return;
            const k = this.k, [Y, X] = this.rotPt(gh.i, gh.j, k, v.N), curOd = (k & 1) ? (gh.o === 'H' ? 'V' : 'H') : gh.o;
            this.ghost = this.slotFrom(curOd === 'H' ? 'V' : 'H', Y, X); this.draw();
        },
        placeGhost: function () {
            const gh = this.ghost, v = this.v; if (!gh || gh.why || !v || v.over || v.turn !== v.me) return;
            this.ghost = null; this.act2({ t: 'wl', o: gh.o, i: gh.i, j: gh.j });
        },
        wire: function () {
            const svg = this.svg, root = this.root;
            svg.addEventListener('pointermove', (e) => {
                const v = this.v; if (!v || v.over || v.turn !== v.me || this.vm !== 'wall' || e.pointerType !== 'mouse') return;
                const s = this.slotAt(e); if (!s) return;
                if (!this.ghost || this.ghost.o !== s.o || this.ghost.i !== s.i || this.ghost.j !== s.j) { this.ghost = s; this.drawGhost(); this.drawBar(); }
            });
            svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && this.vm === 'wall' && this.ghost) { this.ghost = null; this.drawGhost(); this.drawBar(); } });
            svg.addEventListener('click', (e) => {
                const v = this.v; if (!v || v.over || v.turn !== v.me) return;
                root.focus({ preventScroll: true });
                const mouse = !e.pointerType || e.pointerType === 'mouse';
                if (this.vm === 'move') {
                    const c = this.cellAt(e); if (!c) return;
                    if (legalMoves(this.engineOf(v), v.me).some(m => m.r === c.r && m.c === c.c)) this.act2({ t: 'mv', r: c.r, c: c.c });
                    return;
                }
                const s = this.slotAt(e); if (!s) return;
                const same = this.ghost && this.ghost.o === s.o && this.ghost.i === s.i && this.ghost.j === s.j;
                this.ghost = s;
                if (s.why) { this.draw(); return; }
                if (mouse || same) this.placeGhost(); else this.draw();
            });
            root.tabIndex = 0;
            root.addEventListener('keydown', (e) => {
                const v = this.v; if (!v) return;
                const k = e.key.toLowerCase();
                if (k === 'w' && !v.over && v.turn === v.me && v.left[v.me] > 0) { this.vm = this.vm === 'wall' ? 'move' : 'wall'; this.ghost = null; this.draw(); }
                else if (k === 'r') this.flipGhost();
                else if (k === 'enter') this.placeGhost();
                else if (k === 'escape') { if (this.showRules) { this.showRules = false; } this.ghost = null; this.draw(); }
            });
        },

        render: function (body) {
            this.host = body; this.v = null; this.E = null; this.svg = null; this.key = ''; this.scores = []; this._reset = true; this.round = 0; this.ghost = null; this.vm = 'move'; this.showRules = false;
            this.loadPrefs();
            const root = document.createElement('div'); root.className = 'nk-root'; root.dataset.th = this.ui.th;
            body.innerHTML = ''; body.appendChild(root); this.root = root;
            this.ensureRoom(); this.draw();
            this.room.openLobby();
        },
        teardown: function () {
            clearTimeout(this._bt);
            if (this.room) { try { this.room.destroy(); } catch (e) {  } this.room = null; }
            try { if (this._ac) this._ac.close(); } catch (e) {  } this._ac = null;
            this.host = null; this.v = null; this.E = null; this.root = null; this.svg = null;
        }
    };
    return NK;
})();
if (typeof window !== 'undefined') window.NeonKapan = NeonKapan;
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('neonkapan', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; NeonKapan.render(body); }, teardown: () => NeonKapan.teardown() });
}
if (typeof module !== 'undefined' && module.exports) module.exports = NeonKapan;
