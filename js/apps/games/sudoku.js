(function () {
    'use strict';
    const AK = window.AK, L = AK.L;
    const SAVE_KEY = 'berkeos_sudoku_save', CFG_KEY = 'berkeos_sudoku_cfg', MAX_MISTAKES = 3, MAX_HINTS = 3;
    const TARGET = { easy: 42, medium: 35, hard: 30, expert: 25 };
    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>';

    const POP = new Uint8Array(512); for (let i = 1; i < 512; i++) POP[i] = POP[i >> 1] + (i & 1);
    const R = (i) => (i / 9) | 0, C = (i) => i % 9, B = (i) => (((R(i) / 3) | 0) * 3) + ((C(i) / 3) | 0);
    const UNITS = []; for (let i = 0; i < 9; i++) { const r = [], c = [], b = []; for (let j = 0; j < 9; j++) { r.push(i * 9 + j); c.push(j * 9 + i); b.push((((i / 3) | 0) * 3 + ((j / 3) | 0)) * 9 + (i % 3) * 3 + (j % 3)); } UNITS.push(r, c, b); }
    const PEERS = Array.from({ length: 81 }, (_, i) => { const s = new Set(); UNITS.forEach(u => { if (u.includes(i)) u.forEach(x => { if (x !== i) s.add(x); }); }); return Array.from(s); });
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function solve(grid, limit, rng) {
        const rows = new Int16Array(9), cols = new Int16Array(9), boxes = new Int16Array(9), g = Int8Array.from(grid);
        for (let i = 0; i < 81; i++) if (g[i]) { const b = 1 << (g[i] - 1); rows[R(i)] |= b; cols[C(i)] |= b; boxes[B(i)] |= b; }
        let count = 0, first = null, nodes = 0, bailed = false;
        function rec() {
            if (++nodes > 250000) { bailed = true; return true; }
            let bi = -1, bc = 10, bm = 0;
            for (let i = 0; i < 81; i++) {
                if (g[i]) continue; const m = ~(rows[R(i)] | cols[C(i)] | boxes[B(i)]) & 511, n = POP[m];
                if (n < bc) { bc = n; bi = i; bm = m; if (n < 2) break; }
            }
            if (bi < 0) { count++; if (!first) first = Int8Array.from(g); return count >= limit; }
            if (bc === 0) return false;
            const r = R(bi), c = C(bi), b = B(bi), ds = [];
            for (let d = 0; d < 9; d++) if (bm >> d & 1) ds.push(d);
            if (rng) shuffle(ds, rng);
            for (let k = 0; k < ds.length; k++) {
                const bit = 1 << ds[k]; g[bi] = ds[k] + 1; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
                const stop = rec(); g[bi] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit; if (stop) return true;
            }
            return false;
        }
        rec(); return { count: bailed ? 2 : count, sol: first };
    }
    function generate(diff, rng, budget) {
        const full = solve(new Int8Array(81), 1, rng).sol, p = Int8Array.from(full), target = TARGET[diff] || 35;
        const idx = []; for (let i = 0; i <= 40; i++) idx.push(i); shuffle(idx, rng);
        let clues = 81; const t0 = performance.now();
        for (const i of idx) {
            if (clues <= target || performance.now() - t0 > budget) break;
            const j = 80 - i, a = p[i], b = p[j]; p[i] = 0; p[j] = 0;
            if (solve(p, 2).count !== 1) { p[i] = a; p[j] = b; } else clues -= (i === j ? 1 : 2);
        }
        return { puzzle: p, sol: full };
    }
    const dailySeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

    function create(host) {
        AK.injectCss();
        const dn = { easy: L('Kolay', 'Easy', 'Leicht', 'Facile'), medium: L('Orta', 'Medium', 'Mittel', 'Moyen'), hard: L('Zor', 'Hard', 'Schwer', 'Difficile'), expert: L('Uzman', 'Expert', 'Experte', 'Expert') };
        host.innerHTML = `<style>
.sd-root{--a:#38bdf8;--b:#6366f1}
.sd-top{display:flex;align-items:center;gap:8px;padding:10px 12px 0;flex-wrap:wrap}
.sd-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:99px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);font-weight:700;font-size:12.5px;white-space:nowrap}
.sd-chip.bad{color:#fca5a5;border-color:rgba(248,113,113,.4)}
.sd-grow{flex:1}
.sd-main{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:18px;padding:10px 12px 12px;flex-direction:column}
.sd-root.wide .sd-main{flex-direction:row}
.sd-board{--bs:420px;width:var(--bs);height:var(--bs);flex:none;display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);border-radius:16px;overflow:hidden;background:rgba(8,12,28,.9);border:3px solid color-mix(in srgb,var(--a) 70%,#fff 0%);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 14px 50px rgba(0,0,0,.5),0 0 40px color-mix(in srgb,var(--a) 22%,transparent)}
.sd-c{position:relative;display:flex;align-items:center;justify-content:center;border:0;padding:0;margin:0;border-right:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.025);color:#7dd3fc;font:600 calc(var(--bs)/9*.56)/1 system-ui,sans-serif;cursor:pointer;transition:background .12s}
.sd-c.br{border-right:2px solid color-mix(in srgb,var(--a) 65%,transparent)}.sd-c.bb{border-bottom:2px solid color-mix(in srgb,var(--a) 65%,transparent)}
.sd-c.cc{border-right:0}.sd-c.cr{border-bottom:0}
.sd-c.g{color:#eaf2ff;font-weight:800}
.sd-c.peer{background:rgba(148,163,184,.13)}
.sd-c.same{background:rgba(250,204,21,.22)}
.sd-c.sel{background:color-mix(in srgb,var(--a) 42%,transparent);box-shadow:inset 0 0 0 2px var(--a)}
.sd-c.bad{color:#fca5a5;background:rgba(239,68,68,.25)}
.sd-c.flash{animation:sdFlash .7s ease}
.sd-c.wave{animation:sdWave .7s ease both}
.sd-n{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:100%;height:100%;padding:8%;font:700 calc(var(--bs)/9*.2)/1 system-ui,sans-serif;color:rgba(186,230,253,.85)}
.sd-n i{font-style:normal;display:flex;align-items:center;justify-content:center}
.sd-n i.hl{color:#fde047;font-weight:900}
.sd-side{display:flex;flex-direction:column;gap:10px;width:min(var(--bs,420px),100%);flex:none}
.sd-root.wide .sd-side{width:250px}
.sd-act{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.sd-ab{position:relative;height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.07);color:#dfeaff;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .12s,transform .1s}
.sd-ab:hover{background:rgba(255,255,255,.15)}.sd-ab:active{transform:scale(.93)}
.sd-ab.on{background:linear-gradient(135deg,var(--a),var(--b));border-color:transparent;color:#fff}
.sd-ab[disabled]{opacity:.35;pointer-events:none}
.sd-ab small{position:absolute;top:-5px;right:-3px;min-width:16px;height:16px;border-radius:8px;background:#f59e0b;color:#111;font:800 10px/16px system-ui;text-align:center}
.sd-pad{display:grid;grid-template-columns:repeat(9,1fr);gap:6px}
.sd-root.wide .sd-pad{grid-template-columns:repeat(3,1fr);gap:8px}
.sd-pb{height:50px;border-radius:13px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05));color:#fff;font:800 22px/1 system-ui;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .1s,background .12s}
.sd-root.wide .sd-pb{height:62px;font-size:26px}
.sd-pb:hover{background:color-mix(in srgb,var(--a) 35%,transparent)}.sd-pb:active{transform:scale(.93)}
.sd-pb small{font:600 9.5px/1 system-ui;opacity:.55}
.sd-pb.done{opacity:.22;pointer-events:none}
@keyframes sdFlash{0%{background:rgba(52,211,153,.7);transform:scale(1.07)}100%{transform:none}}
@keyframes sdWave{0%{transform:scale(1)}40%{transform:scale(1.18);background:rgba(250,204,21,.55);color:#fff}100%{transform:scale(1)}}
</style>
<div class="ak-root sd-root"><div class="sd-top">
    <span class="sd-chip sd-diff"></span><span class="sd-chip">${AK.ico('timer', 14)}<span class="sd-time">00:00</span></span><span class="sd-chip sd-mis">${AK.ico('heart', 14)}<span class="sd-mist">0/3</span></span>
    <span class="sd-grow"></span>
    <button class="ak-ib sd-snd" title="${AK.esc(L('Ses', 'Sound', 'Ton', 'Son'))}" style="position:static"></button><button class="ak-ib sd-menu" title="${AK.esc(L('Menü', 'Menu', 'Menü', 'Menu'))}" style="position:static">${AK.ico('grid', 16)}</button>
</div>
<div class="sd-main"><div class="sd-board"></div>
    <div class="sd-side"><div class="sd-act">
        <button class="sd-ab" data-a="undo" title="${AK.esc(L('Geri al (Z)', 'Undo (Z)', 'Rückgängig (Z)', 'Annuler (Z)'))}">${AK.ico('undo', 18)}</button>
        <button class="sd-ab" data-a="redo" title="${AK.esc(L('Yinele (Y)', 'Redo (Y)', 'Wiederholen (Y)', 'Rétablir (Y)'))}">${AK.ico('redo', 18)}</button>
        <button class="sd-ab" data-a="erase" title="${AK.esc(L('Sil', 'Erase', 'Löschen', 'Effacer'))}">${AK.ico('eraser', 18)}</button>
        <button class="sd-ab" data-a="notes" title="${AK.esc(L('Not modu (N)', 'Notes (N)', 'Notizen (N)', 'Notes (N)'))}">${AK.ico('pencil', 18)}</button>
        <button class="sd-ab" data-a="auto" title="${AK.esc(L('Otomatik not', 'Auto notes', 'Auto-Notizen', 'Notes auto'))}">${AK.ico('sparkles', 18)}</button>
        <button class="sd-ab" data-a="hint" title="${AK.esc(L('İpucu (H)', 'Hint (H)', 'Tipp (H)', 'Indice (H)'))}">${AK.ico('bulb', 18)}<small></small></button>
    </div><div class="sd-pad"></div></div></div></div>`;
        const root = host.querySelector('.sd-root'), board = root.querySelector('.sd-board'), pad = root.querySelector('.sd-pad'), main = root.querySelector('.sd-main');
        const eTime = root.querySelector('.sd-time'), eMist = root.querySelector('.sd-mist'), eMisChip = root.querySelector('.sd-mis'), eDiff = root.querySelector('.sd-diff');
        const bSnd = root.querySelector('.sd-snd');
        const paintSnd = () => { bSnd.innerHTML = AK.ico(AK.sound.on ? 'volume' : 'volumeX', 16); }; paintSnd();
        bSnd.onclick = () => { AK.sound.toggle(); paintSnd(); AK.sound.play('click'); };

        const cells = [];
        for (let i = 0; i < 81; i++) {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'sd-c' + (C(i) % 3 === 2 && C(i) < 8 ? ' br' : '') + (R(i) % 3 === 2 && R(i) < 8 ? ' bb' : '') + (C(i) === 8 ? ' cc' : '') + (R(i) === 8 ? ' cr' : '');
            b.addEventListener('pointerdown', (e) => { e.preventDefault(); select(i); });
            board.appendChild(b); cells.push(b);
        }
        const padBtns = [];
        for (let d = 1; d <= 9; d++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sd-pb'; b.innerHTML = d + '<small></small>'; b.onclick = () => input(d); pad.appendChild(b); padBtns.push(b); }

        let cfg = { diff: 'medium', limit: true };
        try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); if (c && TARGET[c.diff]) cfg = { diff: c.diff, limit: c.limit !== false }; } catch (e) {  }
        const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {  } };
        let S = null, sel = -1, noteMode = false, hist = [], redo = [], state = 'menu', timer = 0, dead = false, newRec = false, daily = false;
        const bestKey = (d) => 'sudoku_' + d;
        const bestTime = (d) => AK.best(bestKey(d));

        function snapshot() { return { v: Uint8Array.from(S.v), n: Uint16Array.from(S.n) }; }
        function restoreSnap(s) { S.v = Uint8Array.from(s.v); S.n = Uint16Array.from(s.n); }
        function persist() {
            if (!S || state !== 'play') return;
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify({ diff: S.diff, daily: S.daily, given: Array.from(S.given).join(''), sol: Array.from(S.sol).join(''), v: Array.from(S.v).join(''), n: Array.from(S.n), secs: S.secs, mistakes: S.mistakes, hints: S.hints, limit: S.limit }));
            } catch (e) {  }
        }
        const clearSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {  } };
        function loadSave() {
            try {
                const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
                if (!o || !TARGET[o.diff] || o.given.length !== 81 || o.sol.length !== 81 || o.v.length !== 81 || !Array.isArray(o.n) || o.n.length !== 81) return null;
                const arr = (s) => Uint8Array.from(s.split('').map(Number));
                return { diff: o.diff, daily: !!o.daily, given: arr(o.given), sol: arr(o.sol), v: arr(o.v), n: Uint16Array.from(o.n.map(x => x & 511)), secs: +o.secs || 0, mistakes: +o.mistakes || 0, hints: +o.hints || 0, limit: o.limit !== false };
            } catch (e) { return null; }
        }

        function newGame(diff, isDaily) {
            const p = isDaily ? generate('medium', mulberry(dailySeed()), Infinity) : generate(diff, Math.random, 700);
            S = { diff: isDaily ? 'medium' : diff, daily: isDaily, given: Uint8Array.from(p.puzzle), sol: Uint8Array.from(p.sol), v: Uint8Array.from(p.puzzle), n: new Uint16Array(81), secs: 0, mistakes: 0, hints: 0, limit: cfg.limit };
            begin();
        }
        function begin() { hist = []; redo = []; sel = -1; noteMode = false; newRec = false; state = 'play'; AK.closeOverlay(root); paint(); persist(); }
        const isWon = () => { for (let i = 0; i < 81; i++) if (S.v[i] !== S.sol[i]) return false; return true; };

        function select(i) { if (state !== 'play') return; sel = i; AK.sound.play('note'); paint(); }
        function peerNotes(i, d) { const bit = 1 << (d - 1); PEERS[i].forEach(p => { S.n[p] &= ~bit; }); }
        function flashUnits(i) {
            const done = new Set();
            UNITS.forEach(u => { if (u.includes(i) && u.every(x => S.v[x] === S.sol[x])) u.forEach(x => done.add(x)); });
            if (done.size) { AK.sound.play('unit'); done.forEach(x => { cells[x].classList.remove('flash'); void cells[x].offsetWidth; cells[x].classList.add('flash'); }); setTimeout(() => done.forEach(x => cells[x] && cells[x].classList.remove('flash')), 800); }
        }
        function input(d) {
            if (state !== 'play' || sel < 0) { if (state === 'play' && sel < 0) AK.sound.play('error'); return; }
            if (S.given[sel]) return;
            if (noteMode) {
                if (S.v[sel]) return;
                hist.push(snapshot()); redo = []; S.n[sel] ^= (1 << (d - 1)); AK.sound.play('note'); paint(); persist(); return;
            }
            if (S.v[sel] === d) return;
            hist.push(snapshot()); redo = [];
            S.v[sel] = d; S.n[sel] = 0;
            if (d !== S.sol[sel]) {
                S.mistakes++; AK.sound.play('error'); paint();
                if (S.limit && S.mistakes >= MAX_MISTAKES) return lose();
            } else {
                peerNotes(sel, d); AK.sound.play('place'); paint(); flashUnits(sel);
                if (isWon()) return win();
            }
            persist();
        }
        function erase() {
            if (state !== 'play' || sel < 0 || S.given[sel] || (!S.v[sel] && !S.n[sel])) return;
            hist.push(snapshot()); redo = []; S.v[sel] = 0; S.n[sel] = 0; AK.sound.play('note'); paint(); persist();
        }
        function undo() { if (state !== 'play' || !hist.length) return; redo.push(snapshot()); restoreSnap(hist.pop()); AK.sound.play('note'); paint(); persist(); }
        function doRedo() { if (state !== 'play' || !redo.length) return; hist.push(snapshot()); restoreSnap(redo.pop()); AK.sound.play('note'); paint(); persist(); }
        function hint() {
            if (state !== 'play' || S.hints >= MAX_HINTS) { if (state === 'play') AK.sound.play('error'); return; }
            let t = sel;
            if (t < 0 || S.given[t] || S.v[t] === S.sol[t]) {
                const c = []; for (let i = 0; i < 81; i++) if (S.v[i] !== S.sol[i]) c.push(i);
                if (!c.length) return; t = c[Math.floor(Math.random() * c.length)];
            }
            hist.push(snapshot()); redo = []; S.v[t] = S.sol[t]; S.n[t] = 0; S.hints++; sel = t; peerNotes(t, S.sol[t]);
            AK.sound.play('gold'); paint(); flashUnits(t);
            if (isWon()) return win();
            persist();
        }
        function autoNotes() {
            if (state !== 'play') return; hist.push(snapshot()); redo = [];
            for (let i = 0; i < 81; i++) {
                if (S.v[i]) { S.n[i] = 0; continue; }
                let m = 511; PEERS[i].forEach(p => { if (S.v[p]) m &= ~(1 << (S.v[p] - 1)); }); S.n[i] = m;
            }
            AK.sound.play('hold'); paint(); persist();
        }

        function win() {
            state = 'won'; clearSave(); AK.sound.play('win');
            const lower = true; newRec = AK.setBest(bestKey(S.diff), S.secs, lower);
            AK.report('sudoku', S.secs, true); AK.reportWin('sudoku');
            sel = -1; paint();
            cells.forEach((c, i) => { c.style.animationDelay = ((R(i) + C(i)) * 45) + 'ms'; c.classList.remove('flash'); c.classList.add('wave'); });
            setTimeout(() => {
                if (dead) return; cells.forEach(c => { c.classList.remove('wave'); c.style.animationDelay = ''; });
                AK.overlay(root, {
                    icon: ICON, title: L('Tebrikler!', 'Solved!', 'Gelöst!', 'Résolu !'), sub: dn[S.diff] + (S.daily ? ' · ' + L('Günlük', 'Daily', 'Täglich', 'Quotidien') : ''),
                    badge: newRec ? L('Yeni rekor!', 'New record!', 'Neuer Rekord!', 'Nouveau record !') : '',
                    stats: [[L('Süre', 'Time', 'Zeit', 'Temps'), AK.fmtTime(S.secs)], [L('En iyi', 'Best', 'Beste', 'Meilleur'), AK.fmtTime(bestTime(S.diff) || S.secs)], [L('Hata', 'Mistakes', 'Fehler', 'Erreurs'), S.mistakes], [L('İpucu', 'Hints', 'Tipps', 'Indices'), S.hints]],
                    buttons: [{ label: L('Yeni oyun', 'New game', 'Neues Spiel', 'Nouvelle partie'), icon: 'refresh', pri: true, fn: () => newGame(S.diff, false) }, { label: L('Menü', 'Menu', 'Menü', 'Menu'), fn: showMenu }]
                });
            }, 1500);
        }
        function lose() {
            state = 'lost'; clearSave(); AK.sound.play('over'); paint();
            AK.overlay(root, {
                icon: ICON, title: L('Oyun Bitti', 'Game Over', 'Spiel vorbei', 'Partie terminée'), sub: L('Çok fazla hata yaptın.', 'Too many mistakes.', 'Zu viele Fehler.', 'Trop d\'erreurs.'),
                stats: [[L('Süre', 'Time', 'Zeit', 'Temps'), AK.fmtTime(S.secs)], [L('Hata', 'Mistakes', 'Fehler', 'Erreurs'), S.mistakes + '/' + MAX_MISTAKES]],
                buttons: [{ label: L('Aynı bulmacayı tekrar dene', 'Retry this puzzle', 'Rätsel wiederholen', 'Réessayer ce puzzle'), icon: 'refresh', pri: true, fn: () => { S.v = Uint8Array.from(S.given); S.n = new Uint16Array(81); S.secs = 0; S.mistakes = 0; S.hints = 0; begin(); } },
                    { label: L('Yeni oyun', 'New game', 'Neues Spiel', 'Nouvelle partie'), fn: () => newGame(S.diff, false) }, { label: L('Menü', 'Menu', 'Menü', 'Menu'), fn: showMenu }]
            });
        }
        function showMenu() {
            const prevState = state, resumable = prevState === 'play' && !!S;
            if (resumable) persist();
            const sv = resumable ? null : loadSave();
            state = 'menu'; paint();
            const bt = (d) => { const b = bestTime(d); return b == null ? '—' : AK.fmtTime(b); };
            const buttons = [];
            if (resumable) buttons.push({ label: L('Devam et', 'Continue', 'Fortsetzen', 'Continuer'), icon: 'play', pri: true, fn: () => { state = 'play'; AK.closeOverlay(root); paint(); } });
            else if (sv) buttons.push({ label: L('Devam et', 'Continue', 'Fortsetzen', 'Continuer') + ' · ' + dn[sv.diff] + ' ' + AK.fmtTime(sv.secs), icon: 'play', pri: true, fn: () => { S = sv; begin(); } });
            buttons.push({ label: L('Yeni oyun', 'New game', 'Neues Spiel', 'Nouvelle partie'), icon: 'refresh', pri: !(resumable || sv), fn: () => newGame(cfg.diff, false) });
            buttons.push({ label: L('Günlük bulmaca', 'Daily puzzle', 'Tägliches Rätsel', 'Puzzle du jour'), icon: 'calendar', fn: () => newGame('medium', true) });
            const el = AK.overlay(root, {
                icon: ICON, title: 'SUDOKU', sub: L('Her satır, sütun ve kutuda 1-9 birer kez.', 'Fill every row, column and box with 1-9.', 'Jede Reihe, Spalte und Box mit 1-9 füllen.', 'Chaque ligne, colonne et bloc : 1 à 9.'),
                stats: [[L('En iyi süre', 'Best time', 'Beste Zeit', 'Meilleur temps'), bt(cfg.diff)]],
                extra: `<div class="ak-lbl">${AK.esc(L('Zorluk', 'Difficulty', 'Schwierigkeit', 'Difficulté'))}</div>` + AK.seg(Object.keys(TARGET).map(k => [k, dn[k]]), cfg.diff)
                    + `<div class="ak-lbl">${AK.esc(L('Hata sınırı', 'Mistake limit', 'Fehlerlimit', 'Limite d\'erreurs'))}</div>` + AK.seg([['1', L('3 hata', '3 mistakes', '3 Fehler', '3 erreurs')], ['0', L('Sınırsız', 'Unlimited', 'Unbegrenzt', 'Illimité')]], cfg.limit ? '1' : '0'),
                keys: [['1-9', L('Rakam yaz', 'Enter digit', 'Ziffer', 'Chiffre')], ['N', L('Not modu', 'Notes', 'Notizen', 'Notes')], ['Z / Y', L('Geri al / yinele', 'Undo / redo', 'Zurück / vor', 'Annuler / rétablir')], ['H', L('İpucu', 'Hint', 'Tipp', 'Indice')]],
                buttons
            });
            AK.bindSeg(el, (g, v) => {
                if (g === el.querySelectorAll('.ak-seg')[0]) { cfg.diff = v; const b = el.querySelector('.ak-stat b'); if (b) b.textContent = bt(v); } else cfg.limit = v === '1';
                saveCfg();
            });
        }

        function paint() {
            const sv = sel >= 0 && S ? S.v[sel] : 0, ps = sel >= 0 ? new Set(PEERS[sel]) : null;
            const counts = new Uint8Array(10);
            for (let i = 0; i < 81; i++) {
                const c = cells[i];
                if (!S) { c.className = c.className.replace(/ ?(g|peer|same|sel|bad)\b/g, ''); c.textContent = ''; continue; }
                const v = S.v[i], given = S.given[i];
                let cls = c.className.replace(/ ?\b(g|peer|same|sel|bad)\b/g, '');
                if (given) cls += ' g';
                if (v && !given && v !== S.sol[i]) cls += ' bad';
                if (i === sel) cls += ' sel'; else if (sv && v === sv) cls += ' same'; else if (ps && ps.has(i)) cls += ' peer';
                c.className = cls;
                if (v) { c.textContent = v; if (v === S.sol[i]) counts[v]++; }
                else if (S.n[i]) {
                    let h = '<div class="sd-n">'; for (let d = 1; d <= 9; d++) h += (S.n[i] >> (d - 1) & 1) ? `<i${sv === d ? ' class="hl"' : ''}>${d}</i>` : '<i></i>'; c.innerHTML = h + '</div>';
                } else c.textContent = '';
            }
            padBtns.forEach((b, k) => { const d = k + 1, left = 9 - counts[d]; b.classList.toggle('done', !!S && left <= 0); b.lastChild.textContent = S ? (left > 0 ? left : '') : ''; });
            eDiff.textContent = S ? dn[S.diff] + (S.daily ? ' · ' + L('Günlük', 'Daily', 'Täglich', 'Quotidien') : '') : '';
            eTime.textContent = AK.fmtTime(S ? S.secs : 0);
            eMist.textContent = S ? (S.limit ? S.mistakes + '/' + MAX_MISTAKES : String(S.mistakes)) : '0/3';
            eMisChip.classList.toggle('bad', !!S && S.limit && S.mistakes >= MAX_MISTAKES - 1);
            const A = (a) => root.querySelector('[data-a="' + a + '"]');
            A('undo').disabled = !hist.length; A('redo').disabled = !redo.length; A('notes').classList.toggle('on', noteMode);
            const hb = A('hint'); hb.disabled = !S || S.hints >= MAX_HINTS; hb.querySelector('small').textContent = S ? Math.max(0, MAX_HINTS - S.hints) : MAX_HINTS;
        }
        function fitSize() {
            const w = main.clientWidth, h = main.clientHeight; if (!w || !h) return;
            const wide = w >= h * 1.18 && w >= 640; root.classList.toggle('wide', wide);
            const side = root.querySelector('.sd-side'); let bs;
            if (wide) bs = Math.min(h - 6, w - 250 - 18 - 6); else { const sh = side.offsetHeight || 150; bs = Math.min(w - 6, h - sh - 18); }
            bs = Math.max(180, Math.floor(bs / 9) * 9); board.style.setProperty('--bs', bs + 'px'); side.style.setProperty('--bs', bs + 'px');
        }
        const ro = new ResizeObserver(fitSize); ro.observe(main); ro.observe(root);
        fitSize();

        root.querySelectorAll('.sd-ab').forEach(b => b.onclick = () => {
            const a = b.dataset.a;
            if (a === 'undo') undo(); else if (a === 'redo') doRedo(); else if (a === 'erase') erase(); else if (a === 'hint') hint(); else if (a === 'auto') autoNotes();
            else if (a === 'notes') { if (state === 'play') { noteMode = !noteMode; AK.sound.play('click'); paint(); } }
        });
        root.querySelector('.sd-menu').onclick = () => { if (state === 'play' || state === 'won' || state === 'lost') showMenu(); };
        const kd = (e) => {
            if (!AK.isActive(host) || e.ctrlKey && !'zZyY'.includes(e.key) || e.metaKey || e.altKey) return;
            if (state !== 'play') return;
            const k = e.key;
            if (/^[1-9]$/.test(k)) { input(+k); e.preventDefault(); return; }
            if (/^Numpad[1-9]$/.test(e.code)) { input(+e.code.slice(6)); e.preventDefault(); return; }
            if (k === 'Backspace' || k === 'Delete' || k === '0') { erase(); e.preventDefault(); return; }
            if (k === 'n' || k === 'N') { noteMode = !noteMode; paint(); return; }
            if (k === 'z' || k === 'Z') { undo(); e.preventDefault(); return; }
            if (k === 'y' || k === 'Y') { doRedo(); e.preventDefault(); return; }
            if (k === 'h' || k === 'H') { hint(); return; }
            if (k === 'Escape') { showMenu(); return; }
            const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
            if (mv) { e.preventDefault(); if (sel < 0) sel = 40; else sel = ((R(sel) + mv[1] + 9) % 9) * 9 + ((C(sel) + mv[0] + 9) % 9); AK.sound.play('note'); paint(); }
        };
        document.addEventListener('keydown', kd);
        timer = setInterval(() => { if (state === 'play' && S && !document.hidden && AK.isActive(host)) { S.secs++; eTime.textContent = AK.fmtTime(S.secs); if (S.secs % 5 === 0) persist(); } }, 1000);

        showMenu();
        return { destroy() { dead = true; clearInterval(timer); ro.disconnect(); document.removeEventListener('keydown', kd); try { persist(); } catch (e) {  } } };
    }

    let inst = null;
    LiteApps.register('sudoku', {
        setup: (win, body) => { body.style.overflow = 'hidden'; body.style.padding = '0'; if (inst) inst.destroy(); inst = create(body); },
        teardown: () => { if (inst) inst.destroy(); inst = null; }
    });
})();
