(function () {
    'use strict';
    const AK = window.AK, L = AK.L;
    const COLS = 10, ROWS = 22, VIS = 20, CS = 30, W = 560, H = 640, BX = 130, BY = 20;
    const DAS = 0.16, ARR = 0.034, LOCK = 0.5, MAXRESET = 15;
    const COL = {
        I: ['#a5f3fc', '#0891b2'], O: ['#fef08a', '#ca8a04'], T: ['#e9d5ff', '#9333ea'], S: ['#bbf7d0', '#16a34a'],
        Z: ['#fecaca', '#dc2626'], J: ['#bfdbfe', '#2563eb'], L: ['#fed7aa', '#ea580c']
    };
    const MAT = {
        I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
        O: [[1, 1], [1, 1]],
        T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
        S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
        Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
        J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
        L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
    };
    const KJ = { '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
    const KI = { '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };

    const rotM = (m, dir) => {
        const n = m.length, o = m.map(r => r.slice());
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) o[r][c] = dir > 0 ? m[n - 1 - c][r] : m[c][n - 1 - r];
        return o;
    };
    const ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="6" height="6" rx="1.4"/><rect x="9" y="3" width="6" height="6" rx="1.4"/><rect x="9" y="9" width="6" height="6" rx="1.4"/><rect x="15" y="9" width="6" height="6" rx="1.4"/><rect x="3" y="15" width="6" height="6" rx="1.4" opacity=".55"/></svg>';

    function create(host) {
        AK.injectCss();
        host.innerHTML = `<div class="ak-root" style="--a:#22d3ee;--b:#8b5cf6">
            <div class="ak-stage"><canvas></canvas>
                <div class="ak-tools"><button class="ak-ib t-pause" title="${AK.esc(L('Duraklat', 'Pause', 'Pause', 'Pause'))}">${AK.ico('pause', 16)}</button><button class="ak-ib t-snd" title="${AK.esc(L('Ses', 'Sound', 'Ton', 'Son'))}"></button></div>
            </div>
            <div class="ak-touch">
                <button class="ak-tb" data-a="left">${AK.ico('left', 22)}</button><button class="ak-tb" data-a="down">${AK.ico('down', 22)}</button><button class="ak-tb" data-a="right">${AK.ico('right', 22)}</button>
                <button class="ak-tb" data-a="rotate">${AK.ico('rotateCw', 22)}</button><button class="ak-tb" data-a="drop">${AK.ico('chevronsDown', 22)}</button><button class="ak-tb" data-a="hold">${AK.ico('archive', 22)}</button>
            </div></div>`;
        const root = host.firstElementChild, stage = root.querySelector('.ak-stage'), cv = stage.querySelector('canvas');
        const ro = AK.fit(stage, cv, W, H, 6);
        const bSnd = root.querySelector('.t-snd'), bPause = root.querySelector('.t-pause');
        const paintSnd = () => { bSnd.innerHTML = AK.ico(AK.sound.on ? 'volume' : 'volumeX', 16); };
        paintSnd();
        bSnd.onclick = () => { AK.sound.toggle(); paintSnd(); AK.sound.play('click'); };

        let board, cur, queue = [], bag = [], holdK = null, canHold = true;
        let score = 0, lines = 0, level = 1, startLevel = 1, combo = -1, b2b = false, tspin = false, lastRot = false;
        let state = 'menu', acc = 0, lockT = 0, lockResets = 0, clearRows = [], clearT = 0, overT = 0, playT = 0, shake = 0;
        let parts = [], texts = [], newRec = false, lastT = 0, raf = 0, dead = false;
        let held = { left: false, right: false, down: false }, dir = 0, dasT = 0, arrT = 0;
        const bestScore = () => AK.best('tetris') || 0;

        const newBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        function refill() { const b = 'IOTSZJL'.split(''); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } bag = b; }
        function draw7() { if (!bag.length) refill(); return bag.pop(); }
        function make(k) { const m = MAT[k].map(r => r.slice()); return { k, m, r: 0, x: Math.floor((COLS - m.length) / 2), y: 1 }; }
        const gravity = (lv) => Math.max(0.018, Math.pow(0.8 - (lv - 1) * 0.007, lv - 1));

        function collide(m, x, y) {
            for (let r = 0; r < m.length; r++) for (let c = 0; c < m.length; c++) {
                if (!m[r][c]) continue;
                const bx = x + c, by = y + r;
                if (bx < 0 || bx >= COLS || by >= ROWS) return true;
                if (by >= 0 && board[by][bx]) return true;
            }
            return false;
        }
        const grounded = () => collide(cur.m, cur.x, cur.y + 1);
        function ghostY() { let y = cur.y; while (!collide(cur.m, cur.x, y + 1)) y++; return y; }
        function moved() { lastRot = false; tspin = false; if (grounded()) { if (lockResets < MAXRESET) { lockT = 0; lockResets++; } } else lockT = 0; }

        function move(dx) {
            if (state !== 'play' || collide(cur.m, cur.x + dx, cur.y)) return false;
            cur.x += dx; moved(); AK.sound.play('move'); return true;
        }
        function rotate(d) {
            if (state !== 'play' || cur.k === 'O') return;
            const from = cur.r, to = (from + d + 4) % 4, nm = rotM(cur.m, d);
            const kicks = (cur.k === 'I' ? KI : KJ)[from + '>' + to];
            for (let i = 0; i < kicks.length; i++) {
                const nx = cur.x + kicks[i][0], ny = cur.y - kicks[i][1];
                if (!collide(nm, nx, ny)) {
                    cur.m = nm; cur.x = nx; cur.y = ny; cur.r = to; moved(); lastRot = true;
                    if (cur.k === 'T') {
                        let n = 0;
                        [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(o => { const bx = cur.x + o[0], by = cur.y + o[1]; if (bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && board[by][bx])) n++; });
                        tspin = n >= 3;
                    }
                    AK.sound.play('rotate'); return;
                }
            }
        }
        function hardDrop() {
            if (state !== 'play') return;
            const gy = ghostY(), rows = gy - cur.y;
            for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) if (cur.m[r][c]) {
                for (let i = 0; i < 3; i++) parts.push({ x: BX + (cur.x + c + .5) * CS, y: BY + (cur.y + r - 1.5) * CS, vx: (Math.random() - .5) * 40, vy: 120 + Math.random() * 220, l: .28, m: .28, c: COL[cur.k][0], s: 2 });
            }
            if (rows > 0) tspin = false;
            cur.y = gy; score += rows * 2; shake = Math.min(1, .25 + rows * .04); AK.sound.play('drop'); lock();
        }
        function holdPiece() {
            if (state !== 'play' || !canHold) return;
            const k = cur.k; AK.sound.play('hold');
            if (holdK) { cur = make(holdK); } else { spawnNext(true); }
            holdK = k; canHold = false; acc = 0; lockT = 0; lockResets = 0;
            if (collide(cur.m, cur.x, cur.y)) gameOver();
        }
        function spawnNext(keepHold) {
            const k = queue.shift(); while (queue.length < 4) queue.push(draw7());
            cur = make(k); if (!keepHold) canHold = true; acc = 0; lockT = 0; lockResets = 0; lastRot = false; tspin = false;
            if (collide(cur.m, cur.x, cur.y)) gameOver();
        }
        function pop(t, color, size, y) { texts.push({ t, x: BX + CS * COLS / 2, y: y == null ? BY + 230 : y, l: 1.3, m: 1.3, c: color || '#fff', s: size || 22 }); }

        function lock() {
            let bottom = -1;
            for (let r = 0; r < cur.m.length; r++) for (let c = 0; c < cur.m.length; c++) if (cur.m[r][c]) {
                const by = cur.y + r; if (by < 0) continue; board[by][cur.x + c] = cur.k; if (by > bottom) bottom = by;
            }
            AK.sound.play('lock');
            const full = []; for (let r = 0; r < ROWS; r++) if (board[r].every(v => v)) full.push(r);
            const ts = cur.k === 'T' && lastRot && tspin;
            award(full.length, ts);
            if (full.length) {
                clearRows = full; clearT = .36; state = 'clearing';
                full.forEach(r => { for (let c = 0; c < COLS; c++) for (let i = 0; i < 2; i++) parts.push({ x: BX + (c + .5) * CS, y: BY + (r - 1.5) * CS, vx: (Math.random() - .5) * 320, vy: -80 - Math.random() * 260, l: .7, m: .7, c: COL[board[r][c]][0], s: 3 }); });
                cur = null;
            } else if (bottom < 2) { cur = null; gameOver(); } else spawnNext();
        }
        function award(n, ts) {
            let pts = 0, label = '', diff = false;
            if (ts) { pts = [400, 800, 1200, 1600][n]; label = ['T-SPIN', 'T-SPIN SINGLE', 'T-SPIN DOUBLE', 'T-SPIN TRIPLE'][n]; diff = n > 0; }
            else if (n) { pts = [0, 100, 300, 500, 800][n]; label = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS!'][n]; diff = n === 4; }
            pts *= level;
            if (n > 0) {
                if (diff && b2b) { pts = Math.floor(pts * 1.5); label = 'B2B ' + label; }
                b2b = diff; combo++;
                if (combo > 0) { pts += 50 * combo * level; }
                AK.sound.play('clear' + Math.min(4, n));
                pop(label, n === 4 || ts ? '#fde047' : '#fff', n === 4 ? 30 : 22);
                if (combo > 0) pop('COMBO x' + combo, '#67e8f9', 17, BY + 262);
                lines += n;
                const nl = startLevel + Math.floor(lines / 10);
                if (nl > level) { level = nl; AK.sound.play('level'); setTimeout(() => { if (!dead) pop('LEVEL ' + level, '#86efac', 24, BY + 150); }, 300); }
            } else { combo = -1; if (ts) { pop('T-SPIN', '#e9d5ff', 20); AK.sound.play('clear1'); } }
            score += pts;
        }
        function removeRows() {
            clearRows.sort((a, b) => a - b).forEach(r => { board.splice(r, 1); board.unshift(Array(COLS).fill(0)); });
            clearRows = [];
            if (board.every(r => r.every(v => !v))) { score += 3000 * level; pop('PERFECT CLEAR!', '#f0abfc', 24, BY + 190); AK.sound.play('clear4'); }
        }
        function gameOver() {
            if (state === 'over') return;
            state = 'over'; overT = .9; AK.sound.play('over'); held.left = held.right = held.down = false; dir = 0;
            newRec = score > 0 && AK.setBest('tetris', score);
            if (score > 0) AK.report('tetris', score);
        }

        function reset() {
            board = newBoard(); queue = []; bag = []; holdK = null; canHold = true;
            score = 0; lines = 0; level = startLevel; combo = -1; b2b = false; tspin = false; lastRot = false;
            parts = []; texts = []; clearRows = []; playT = 0; newRec = false; shake = 0; dir = 0;
            held.left = held.right = held.down = false;
            while (queue.length < 4) queue.push(draw7());
        }
        function start() { reset(); state = 'play'; AK.closeOverlay(root); spawnNext(); AK.sound.play('level'); }
        function pause() { if (state !== 'play') return; state = 'pause'; held.left = held.right = held.down = false; dir = 0; showPause(); }
        function resume() { if (state !== 'pause') return; state = 'play'; AK.closeOverlay(root); lastT = performance.now(); }
        function showMenu() {
            state = 'menu'; if (!board) reset();
            const el = AK.overlay(root, {
                icon: ICON, title: L('TETRİS', 'TETRIS', 'TETRIS', 'TETRIS'), sub: L('Satırları tamamla, yığını yüksek tutma.', 'Complete lines, keep the stack low.', 'Vervollständige Reihen, halte den Stapel niedrig.', 'Complète les lignes, garde la pile basse.'),
                stats: [[L('Rekor', 'Best', 'Rekord', 'Record'), AK.nf(bestScore())]],
                extra: `<div class="ak-lbl">${AK.esc(L('Başlangıç seviyesi', 'Starting level', 'Startlevel', 'Niveau de départ'))}</div>` + AK.seg([[1, '1'], [3, '3'], [5, '5'], [8, '8'], [10, '10']], startLevel),
                keys: [['← →', L('Hareket', 'Move', 'Bewegen', 'Bouger')], ['↑ X', L('Döndür', 'Rotate', 'Drehen', 'Tourner')], ['Z', L('Ters döndür', 'Rotate back', 'Zurück drehen', 'Tourner inv.')], ['↓', L('Yumuşak düşür', 'Soft drop', 'Sanft fallen', 'Chute douce')], ['Space', L('Sert düşür', 'Hard drop', 'Hart fallen', 'Chute dure')], ['C', L('Beklet', 'Hold', 'Halten', 'Garder')], ['P', L('Duraklat', 'Pause', 'Pause', 'Pause')]],
                buttons: [{ label: L('Başla', 'Play', 'Spielen', 'Jouer'), icon: 'play', pri: true, fn: start }]
            });
            AK.bindSeg(el, (g, v) => { startLevel = +v; });
        }
        function showPause() {
            AK.overlay(root, {
                icon: ICON, title: L('Duraklatıldı', 'Paused', 'Pausiert', 'En pause'),
                stats: [[L('Skor', 'Score', 'Punkte', 'Score'), AK.nf(score)], [L('Satır', 'Lines', 'Reihen', 'Lignes'), lines], [L('Seviye', 'Level', 'Level', 'Niveau'), level]],
                buttons: [{ label: L('Devam', 'Resume', 'Weiter', 'Reprendre'), icon: 'play', pri: true, fn: resume }, { label: L('Yeniden başlat', 'Restart', 'Neustart', 'Recommencer'), icon: 'refresh', fn: start }]
            });
        }
        function showOver() {
            AK.overlay(root, {
                icon: ICON, title: L('Oyun Bitti', 'Game Over', 'Spiel vorbei', 'Partie terminée'),
                badge: newRec ? L('Yeni rekor!', 'New record!', 'Neuer Rekord!', 'Nouveau record !') : '',
                stats: [[L('Skor', 'Score', 'Punkte', 'Score'), AK.nf(score)], [L('Rekor', 'Best', 'Rekord', 'Record'), AK.nf(bestScore())], [L('Satır', 'Lines', 'Reihen', 'Lignes'), lines], [L('Süre', 'Time', 'Zeit', 'Temps'), AK.fmtTime(playT)]],
                buttons: [{ label: L('Tekrar oyna', 'Play again', 'Nochmal', 'Rejouer'), icon: 'refresh', pri: true, fn: start }, { label: L('Menü', 'Menu', 'Menü', 'Menu'), fn: () => { reset(); cur = null; showMenu(); } }]
            });
        }

        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt * 4);
            for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
            for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.l -= dt; if (t.l <= 0) { texts.splice(i, 1); continue; } t.y -= 22 * dt; }
            if (state === 'clearing') { clearT -= dt; if (clearT <= 0) { removeRows(); state = 'play'; spawnNext(); } return; }
            if (state === 'over') { if (overT > 0) { overT -= dt; if (overT <= 0) showOver(); } return; }
            if (state !== 'play') return;
            playT += dt;
            if (dir) { dasT += dt; if (dasT >= 0) { arrT += dt; while (arrT >= ARR) { arrT -= ARR; if (!move(dir)) { arrT = 0; break; } } } }
            const gi = held.down ? Math.min(gravity(level), 0.04) : gravity(level);
            if (grounded()) { acc = 0; lockT += dt; if (lockT >= LOCK) lock(); }
            else {
                lockT = 0; acc += dt;
                while (acc >= gi && !collide(cur.m, cur.x, cur.y + 1)) { acc -= gi; cur.y++; tspin = false; lastRot = false; if (held.down) score += 1; }
            }
        }

        function cell(c, x, y, s, k, a) {
            const col = COL[k]; c.globalAlpha = a == null ? 1 : a;
            const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
            c.fillStyle = g; AK.rr(c, x + 1, y + 1, s - 2, s - 2, s * .2); c.fill();
            c.fillStyle = 'rgba(255,255,255,.3)'; AK.rr(c, x + s * .14, y + s * .12, s * .72, s * .3, s * .12); c.fill();
            c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; AK.rr(c, x + 1.5, y + 1.5, s - 3, s - 3, s * .2); c.stroke();
            c.globalAlpha = 1;
        }
        function mini(c, k, bx, by, bw, bh, s, a) {
            if (!k) return; const m = MAT[k]; let r0 = 9, r1 = -1, c0 = 9, c1 = -1;
            m.forEach((row, r) => row.forEach((v, cc) => { if (v) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, cc); c1 = Math.max(c1, cc); } }));
            const w = (c1 - c0 + 1) * s, h = (r1 - r0 + 1) * s, ox = bx + (bw - w) / 2, oy = by + (bh - h) / 2;
            m.forEach((row, r) => row.forEach((v, cc) => { if (v) cell(c, ox + (cc - c0) * s, oy + (r - r0) * s, s, k, a); }));
        }
        function panel(c, x, y, w, h, label) {
            c.fillStyle = 'rgba(10,14,32,.78)'; AK.rr(c, x, y, w, h, 14); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; c.stroke();
            if (label) { c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.fillText(label, x + w / 2, y + 17); }
        }
        function stat(c, x, y, w, label, val, color) {
            panel(c, x, y, w, 58);
            c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 10.5px system-ui'; c.textAlign = 'center'; c.fillText(label, x + w / 2, y + 17);
            c.fillStyle = color || '#fff'; c.font = '800 22px system-ui'; c.fillText(val, x + w / 2, y + 44);
        }
        function draw() {
            const c = cv.getContext('2d'), k = cv._k || 1; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
            c.save(); if (shake > 0) c.translate((Math.random() - .5) * shake * 7, (Math.random() - .5) * shake * 7);
            const bw = CS * COLS, bh = CS * VIS;
            c.save(); c.shadowColor = 'rgba(34,211,238,.55)'; c.shadowBlur = 26; c.fillStyle = 'rgba(7,10,24,.92)'; AK.rr(c, BX - 6, BY - 6, bw + 12, bh + 12, 16); c.fill(); c.restore();
            c.strokeStyle = 'rgba(34,211,238,.5)'; c.lineWidth = 2; AK.rr(c, BX - 6, BY - 6, bw + 12, bh + 12, 16); c.stroke();
            c.strokeStyle = 'rgba(255,255,255,.045)'; c.lineWidth = 1; c.beginPath();
            for (let i = 1; i < COLS; i++) { c.moveTo(BX + i * CS, BY); c.lineTo(BX + i * CS, BY + bh); }
            for (let i = 1; i < VIS; i++) { c.moveTo(BX, BY + i * CS); c.lineTo(BX + bw, BY + i * CS); }
            c.stroke();
            if (board) {
                for (let r = 2; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { const v = board[r][cc]; if (v) cell(c, BX + cc * CS, BY + (r - 2) * CS, CS, v); }
                if (state === 'clearing') {
                    const p = 1 - clearT / .36;
                    clearRows.forEach(r => { const y = BY + (r - 2) * CS, g = c.createLinearGradient(BX, 0, BX + bw, 0); const a = Math.max(0, 1 - p * .9); g.addColorStop(0, 'rgba(255,255,255,' + a * .5 + ')'); g.addColorStop(Math.min(1, p * 1.3), 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,' + a * .5 + ')'); c.fillStyle = g; c.fillRect(BX, y, bw, CS); });
                }
                if (cur && (state === 'play' || state === 'pause')) {
                    const gy = ghostY();
                    for (let r = 0; r < cur.m.length; r++) for (let cc = 0; cc < cur.m.length; cc++) if (cur.m[r][cc]) {
                        const y = gy + r - 2; if (y < 0) continue; const x = BX + (cur.x + cc) * CS;
                        c.fillStyle = COL[cur.k][1]; c.globalAlpha = .16; AK.rr(c, x + 1, BY + y * CS + 1, CS - 2, CS - 2, 6); c.fill();
                        c.globalAlpha = .65; c.strokeStyle = COL[cur.k][0]; c.lineWidth = 1.6; AK.rr(c, x + 2, BY + y * CS + 2, CS - 4, CS - 4, 5); c.stroke(); c.globalAlpha = 1;
                    }
                    const dim = lockT > 0 ? 1 - Math.min(.35, lockT / LOCK * .35) : 1;
                    for (let r = 0; r < cur.m.length; r++) for (let cc = 0; cc < cur.m.length; cc++) if (cur.m[r][cc]) {
                        const y = cur.y + r - 2; if (y < 0) continue; cell(c, BX + (cur.x + cc) * CS, BY + y * CS, CS, cur.k, dim);
                    }
                }
            }
            panel(c, 14, BY, 104, 98, 'HOLD'); mini(c, holdK, 14, BY + 20, 104, 76, 20, canHold ? 1 : .35);
            stat(c, 14, BY + 112, 104, L('SKOR', 'SCORE', 'PUNKTE', 'SCORE'), AK.nf(score), '#67e8f9');
            stat(c, 14, BY + 180, 104, L('SEVİYE', 'LEVEL', 'LEVEL', 'NIVEAU'), String(level));
            stat(c, 14, BY + 248, 104, L('SATIR', 'LINES', 'REIHEN', 'LIGNES'), String(lines));
            stat(c, 14, BY + 316, 104, L('SÜRE', 'TIME', 'ZEIT', 'TEMPS'), AK.fmtTime(playT));
            if (b2b) { c.fillStyle = '#fde047'; c.font = '800 11px system-ui'; c.textAlign = 'center'; c.fillText('BACK-TO-BACK', 66, BY + 398); }
            if (combo > 0) { c.fillStyle = '#67e8f9'; c.font = '800 13px system-ui'; c.textAlign = 'center'; c.fillText('COMBO x' + combo, 66, BY + 418); }
            panel(c, 442, BY, 104, 262, 'NEXT');
            for (let i = 0; i < 3; i++) mini(c, queue[i], 442, BY + 24 + i * 78, 104, 70, i === 0 ? 22 : 18, i === 0 ? 1 : .8);
            stat(c, 442, BY + 276, 104, L('REKOR', 'BEST', 'REKORD', 'RECORD'), AK.nf(Math.max(bestScore(), score)), '#fde047');
            parts.forEach(p => { c.globalAlpha = Math.max(0, p.l / p.m); c.fillStyle = p.c; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); });
            c.globalAlpha = 1;
            texts.forEach(t => { const a = Math.min(1, t.l / t.m * 2); c.globalAlpha = a; c.font = '900 ' + t.s + 'px system-ui'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(t.t, t.x, t.y); c.fillStyle = t.c; c.fillText(t.t, t.x, t.y); });
            c.globalAlpha = 1; c.restore();
        }

        function loop(now) {
            if (dead) return;
            raf = requestAnimationFrame(loop);
            const dt = Math.min(.05, (now - (lastT || now)) / 1000); lastT = now;
            if (state === 'play' && (document.hidden || !AK.isActive(host))) pause();
            update(dt); draw();
        }

        function press(a, on) {
            if (a === 'left' || a === 'right') {
                held[a] = on;
                const nd = held.left && held.right ? (a === 'left' ? -1 : 1) : held.left ? -1 : held.right ? 1 : 0;
                if (nd !== dir) { dir = nd; dasT = -DAS; arrT = 0; if (dir && on) move(dir); }
            } else if (a === 'down') held.down = on;
            else if (on) {
                if (a === 'rotate') rotate(1); else if (a === 'rotateCcw') rotate(-1);
                else if (a === 'drop') hardDrop(); else if (a === 'hold') holdPiece();
            }
        }
        const MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate', x: 'rotate', X: 'rotate', z: 'rotateCcw', Z: 'rotateCcw', ' ': 'drop', c: 'hold', C: 'hold', Shift: 'hold', a: 'left', A: 'left', d: 'right', D: 'right', s: 'down', S: 'down', w: 'rotate', W: 'rotate' };
        const kd = (e) => {
            if (!AK.isActive(host) || e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
            if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (state === 'play') { pause(); e.preventDefault(); } else if (state === 'pause') { resume(); e.preventDefault(); } return; }
            if (e.key === 'Enter' && (state === 'menu' || state === 'over') && !(t && t.tagName === 'BUTTON')) { start(); e.preventDefault(); return; }
            const a = MAP[e.key]; if (!a) return;
            if (state === 'play' || state === 'clearing') e.preventDefault();
            if (e.repeat) return;
            press(a, true);
        };
        const ku = (e) => { const a = MAP[e.key]; if (a === 'left' || a === 'right' || a === 'down') press(a, false); };
        const bl = () => { held.left = held.right = held.down = false; dir = 0; };
        document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('blur', bl);
        root.querySelectorAll('.ak-tb').forEach(b => {
            const a = b.dataset.a;
            b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {  } press(a, true); });
            const up = () => { if (a === 'left' || a === 'right' || a === 'down') press(a, false); };
            b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        });
        bPause.onclick = () => { if (state === 'play') pause(); else if (state === 'pause') resume(); };

        reset(); showMenu();
        raf = requestAnimationFrame(loop);
        return {
            destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('blur', bl); }
        };
    }

    let inst = null;
    LiteApps.register('tetris', {
        setup: (win, body) => { body.style.overflow = 'hidden'; body.style.padding = '0'; if (inst) inst.destroy(); inst = create(body); },
        teardown: () => { if (inst) inst.destroy(); inst = null; }
    });
})();
