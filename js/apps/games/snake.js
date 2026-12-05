(function () {
    'use strict';
    const AK = window.AK, L = AK.L;
    const COLS = 24, ROWS = 18, CS = 30, BX = 12, BY = 66, W = COLS * CS + BX * 2, H = BY + ROWS * CS + 12;
    const CFG_KEY = 'berkeos_snake_cfg';
    const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const BASE = { slow: .17, normal: .125, fast: .09 };
    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 4.5H8.5a3.5 3.5 0 0 0 0 7h7a3.5 3.5 0 0 1 0 7H5.5"/><circle cx="19" cy="4.5" r="1.1" fill="currentColor"/></svg>';

    function create(host) {
        AK.injectCss();
        host.innerHTML = `<div class="ak-root" style="--a:#34d399;--b:#0ea5e9">
            <div class="ak-stage"><canvas></canvas>
                <div class="ak-tools"><button class="ak-ib s-pause" title="${AK.esc(L('Duraklat', 'Pause', 'Pause', 'Pause'))}">${AK.ico('pause', 16)}</button><button class="ak-ib s-snd" title="${AK.esc(L('Ses', 'Sound', 'Ton', 'Son'))}"></button></div>
            </div>
            <div class="ak-touch">
                <button class="ak-tb" data-d="left">${AK.ico('left', 22)}</button><button class="ak-tb" data-d="up">${AK.ico('up', 22)}</button>
                <button class="ak-tb" data-d="down">${AK.ico('down', 22)}</button><button class="ak-tb" data-d="right">${AK.ico('right', 22)}</button>
            </div></div>`;
        const root = host.firstElementChild, stage = root.querySelector('.ak-stage'), cv = stage.querySelector('canvas');
        const ro = AK.fit(stage, cv, W, H, 6);
        const bSnd = root.querySelector('.s-snd'), bPause = root.querySelector('.s-pause');
        const paintSnd = () => { bSnd.innerHTML = AK.ico(AK.sound.on ? 'volume' : 'volumeX', 16); };
        paintSnd();
        bSnd.onclick = () => { AK.sound.toggle(); paintSnd(); AK.sound.play('click'); };

        let cfg = { mode: 'classic', speed: 'normal' };
        try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); if (c && c.mode && c.speed) cfg = c; } catch (e) {  }
        if (!['classic', 'wrap', 'maze'].includes(cfg.mode)) cfg.mode = 'classic';
        if (!BASE[cfg.speed]) cfg.speed = 'normal';
        const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {  } };
        const bestKey = () => 'snake_' + cfg.mode + '_' + cfg.speed;
        const bestVal = () => AK.best(bestKey()) || 0;

        let segs = [], prv = [], dir = DIRS.right, queue = [], food = null, gold = null, goldT = 0, obst = [], obstSet = new Set();
        let grow = 0, score = 0, eaten = 0, level = 1, acc = 0, state = 'menu', time = 0, dieT = 0, shake = 0, flash = 0, playT = 0;
        let parts = [], texts = [], newRec = false, lastT = 0, raf = 0, dead = false, swipe = null, headFlash = 0;
        const key = (x, y) => x + ',' + y;
        const interval = () => Math.max(cfg.speed === 'fast' ? .045 : .055, BASE[cfg.speed] - (level - 1) * .0065);

        function occupied(x, y) {
            if (obstSet.has(key(x, y))) return true;
            for (let i = 0; i < segs.length; i++) if (segs[i].x === x && segs[i].y === y) return true;
            if (food && food.x === x && food.y === y) return true;
            if (gold && gold.x === x && gold.y === y) return true;
            return false;
        }
        function freeCell() {
            for (let n = 0; n < 400; n++) { const x = Math.floor(Math.random() * COLS), y = Math.floor(Math.random() * ROWS); if (!occupied(x, y)) return { x, y }; }
            for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!occupied(x, y)) return { x, y };
            return null;
        }
        function genObstacles() {
            obst = []; obstSet = new Set();
            const blocked = new Set(), mark = (x, y) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) blocked.add(key(x + dx, y + dy)); };
            for (let x = 1; x <= 10; x++) for (let y = ROWS / 2 - 3; y <= ROWS / 2 + 2; y++) blocked.add(key(x, y));
            let tries = 0, made = 0;
            while (made < 13 && tries++ < 300) {
                const horiz = Math.random() < .5, len = 1 + Math.floor(Math.random() * 3), x0 = 2 + Math.floor(Math.random() * (COLS - 4)), y0 = 2 + Math.floor(Math.random() * (ROWS - 4));
                const cells = []; let ok = true;
                for (let i = 0; i < len; i++) { const x = x0 + (horiz ? i : 0), y = y0 + (horiz ? 0 : i); if (x >= COLS - 1 || y >= ROWS - 1 || blocked.has(key(x, y))) { ok = false; break; } cells.push({ x, y }); }
                if (!ok) continue;
                cells.forEach(c => { obst.push(c); obstSet.add(key(c.x, c.y)); mark(c.x, c.y); }); made++;
            }
        }
        function reset() {
            const my = Math.floor(ROWS / 2);
            segs = [{ x: 7, y: my }, { x: 6, y: my }, { x: 5, y: my }, { x: 4, y: my }]; prv = segs.map(s => ({ x: s.x, y: s.y }));
            dir = DIRS.right; queue = []; grow = 0; score = 0; eaten = 0; level = 1; acc = 0; gold = null; goldT = 0; food = null;
            parts = []; texts = []; dieT = 0; shake = 0; flash = 0; playT = 0; newRec = false; headFlash = 0;
            if (cfg.mode === 'maze') genObstacles(); else { obst = []; obstSet = new Set(); }
            food = freeCell();
        }
        const px = (x) => BX + x * CS, py = (y) => BY + y * CS;
        function burst(x, y, color, n) {
            for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 190; parts.push({ x: px(x) + CS / 2, y: py(y) + CS / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .55, m: .55, c: color, s: 2 + Math.random() * 3 }); }
        }
        function pop(t, x, y, color) { texts.push({ t, x: px(x) + CS / 2, y: py(y), l: .9, m: .9, c: color || '#fff' }); }

        function die() {
            state = 'dying'; dieT = .85; shake = 1; flash = 1; AK.sound.play('die');
            burst(segs[0].x, segs[0].y, '#f87171', 24); burst(segs[0].x, segs[0].y, '#fbbf24', 12);
            newRec = score > 0 && AK.setBest(bestKey(), score);
            if (score > 0) AK.report('snake', score);
        }
        function step() {
            while (queue.length) { const nd = queue.shift(); if (!(nd.x === -dir.x && nd.y === -dir.y)) { dir = nd; break; } }
            const h = segs[0]; let nx = h.x + dir.x, ny = h.y + dir.y;
            if (cfg.mode === 'wrap') { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
            else if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return die();
            const eatF = food && food.x === nx && food.y === ny, eatG = gold && gold.x === nx && gold.y === ny;
            const grows = grow > 0 || eatF || eatG;
            if (obstSet.has(key(nx, ny))) return die();
            const lim = grows ? segs.length : segs.length - 1;
            for (let i = 0; i < lim; i++) if (segs[i].x === nx && segs[i].y === ny) return die();
            const old = segs.map(s => ({ x: s.x, y: s.y }));
            segs.unshift({ x: nx, y: ny });
            if (eatF) {
                eaten++; const pts = 10 + (level - 1) * 2; score += pts; grow += 0; food = null; AK.sound.play('eat'); headFlash = .18;
                burst(nx, ny, '#fb7185', 10); pop('+' + pts, nx, ny, '#fda4af');
                const nl = 1 + Math.floor(eaten / 5); if (nl > level) { level = nl; pop('LEVEL ' + level, Math.min(COLS - 3, Math.max(2, nx)), Math.max(1, ny - 1), '#86efac'); }
                food = freeCell();
                if (eaten % 5 === 0 && !gold) { gold = freeCell(); goldT = 9; }
            }
            if (eatG) { score += 50; grow += 2; gold = null; goldT = 0; AK.sound.play('gold'); burst(nx, ny, '#fde047', 22); pop('+50', nx, ny, '#fde047'); headFlash = .3; }
            let grew = false;
            if (grow > 0 || eatF || eatG) { if (grow > 0) grow--; grew = true; } else segs.pop();
            prv = old; if (grew) prv.push({ x: old[old.length - 1].x, y: old[old.length - 1].y });
            if (!food && !gold && segs.length >= COLS * ROWS - 1) {  die(); }
        }

        function start() { reset(); state = 'ready'; AK.closeOverlay(root); AK.sound.play('click'); }
        function pause() { if (state !== 'play' && state !== 'ready') return; if (state === 'ready') return; state = 'pause'; showPause(); }
        function resume() { if (state !== 'pause') return; state = 'play'; AK.closeOverlay(root); lastT = performance.now(); }
        const modeName = (m) => ({ classic: L('Klasik', 'Classic', 'Klassisch', 'Classique'), wrap: L('Sınırsız', 'Endless', 'Endlos', 'Sans limite'), maze: L('Engelli', 'Obstacles', 'Hindernisse', 'Obstacles') }[m]);
        function showMenu() {
            state = 'menu'; reset();
            const el = AK.overlay(root, {
                icon: ICON, title: L('YILAN', 'SNAKE', 'SNAKE', 'SNAKE'), sub: L('Elmaları ye, uzat, kendine çarpma.', 'Eat apples, grow, don\'t hit yourself.', 'Iss Äpfel, wachse, triff dich nicht selbst.', 'Mange des pommes, grandis, évite-toi.'),
                stats: [[L('Rekor', 'Best', 'Rekord', 'Record'), AK.nf(bestVal())]],
                extra: `<div class="ak-lbl">${AK.esc(L('Mod', 'Mode', 'Modus', 'Mode'))}</div>` + AK.seg([['classic', modeName('classic')], ['wrap', modeName('wrap')], ['maze', modeName('maze')]], cfg.mode)
                    + `<div class="ak-lbl">${AK.esc(L('Hız', 'Speed', 'Tempo', 'Vitesse'))}</div>` + AK.seg([['slow', L('Yavaş', 'Slow', 'Langsam', 'Lent')], ['normal', 'Normal'], ['fast', L('Hızlı', 'Fast', 'Schnell', 'Rapide')]], cfg.speed),
                keys: [['← ↑ ↓ →', L('Yön', 'Steer', 'Lenken', 'Direction')], ['WASD', L('Yön', 'Steer', 'Lenken', 'Direction')], ['P', L('Duraklat', 'Pause', 'Pause', 'Pause')], ['R', L('Yeniden', 'Restart', 'Neustart', 'Recommencer')]],
                buttons: [{ label: L('Başla', 'Play', 'Spielen', 'Jouer'), icon: 'play', pri: true, fn: start }]
            });
            AK.bindSeg(el, (g, v) => {
                const first = g === el.querySelectorAll('.ak-seg')[0];
                if (first) cfg.mode = v; else cfg.speed = v;
                saveCfg(); reset(); const b = el.querySelector('.ak-stat b'); if (b) b.textContent = AK.nf(bestVal());
            });
        }
        function showPause() {
            AK.overlay(root, {
                icon: ICON, title: L('Duraklatıldı', 'Paused', 'Pausiert', 'En pause'),
                stats: [[L('Skor', 'Score', 'Punkte', 'Score'), AK.nf(score)], [L('Uzunluk', 'Length', 'Länge', 'Longueur'), segs.length], [L('Seviye', 'Level', 'Level', 'Niveau'), level]],
                buttons: [{ label: L('Devam', 'Resume', 'Weiter', 'Reprendre'), icon: 'play', pri: true, fn: resume }, { label: L('Yeniden başlat', 'Restart', 'Neustart', 'Recommencer'), icon: 'refresh', fn: start }, { label: L('Menü', 'Menu', 'Menü', 'Menu'), fn: showMenu }]
            });
        }
        function showOver() {
            state = 'over';
            AK.overlay(root, {
                icon: ICON, title: L('Oyun Bitti', 'Game Over', 'Spiel vorbei', 'Partie terminée'),
                sub: modeName(cfg.mode),
                badge: newRec ? L('Yeni rekor!', 'New record!', 'Neuer Rekord!', 'Nouveau record !') : '',
                stats: [[L('Skor', 'Score', 'Punkte', 'Score'), AK.nf(score)], [L('Rekor', 'Best', 'Rekord', 'Record'), AK.nf(bestVal())], [L('Uzunluk', 'Length', 'Länge', 'Longueur'), segs.length], [L('Süre', 'Time', 'Zeit', 'Temps'), AK.fmtTime(playT)]],
                buttons: [{ label: L('Tekrar oyna', 'Play again', 'Nochmal', 'Rejouer'), icon: 'refresh', pri: true, fn: start }, { label: L('Menü', 'Menu', 'Menü', 'Menu'), fn: showMenu }]
            });
        }

        function update(dt) {
            time += dt; if (shake > 0) shake = Math.max(0, shake - dt * 3); if (flash > 0) flash = Math.max(0, flash - dt * 2.2); if (headFlash > 0) headFlash -= dt;
            for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; }
            for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.l -= dt; if (t.l <= 0) { texts.splice(i, 1); continue; } t.y -= 34 * dt; }
            if (state === 'dying') { dieT -= dt; if (dieT <= 0) showOver(); return; }
            if (state !== 'play') return;
            playT += dt;
            if (gold) { goldT -= dt; if (goldT <= 0) gold = null; }
            acc += dt; const iv = interval();
            while (acc >= iv && state === 'play') { acc -= iv; step(); }
        }

        function star(c, cx, cy, R, r) {
            c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } c.closePath();
        }
        function draw() {
            const c = cv.getContext('2d'), k = cv._k || 1; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
            c.save(); if (shake > 0) c.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10);
            const bw = COLS * CS, bh = ROWS * CS;
            c.fillStyle = 'rgba(10,16,34,.8)'; AK.rr(c, BX, 8, bw, 48, 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.1)'; c.stroke();
            c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 10.5px system-ui'; c.fillText(L('SKOR', 'SCORE', 'PUNKTE', 'SCORE'), BX + 16, 26);
            c.fillStyle = '#6ee7b7'; c.font = '800 24px system-ui'; c.fillText(AK.nf(score), BX + 16, 49);
            c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 10.5px system-ui'; c.fillText(L('SEVİYE ', 'LEVEL ', 'LEVEL ', 'NIVEAU ') + level + '  ·  ' + L('UZUNLUK ', 'LENGTH ', 'LÄNGE ', 'LONGUEUR ') + segs.length, BX + bw / 2, 26);
            const pr = (eaten % 5) / 5; c.fillStyle = 'rgba(255,255,255,.1)'; AK.rr(c, BX + bw / 2 - 90, 36, 180, 10, 5); c.fill();
            if (pr > 0) { const g = c.createLinearGradient(BX + bw / 2 - 90, 0, BX + bw / 2 + 90, 0); g.addColorStop(0, '#34d399'); g.addColorStop(1, '#22d3ee'); c.fillStyle = g; AK.rr(c, BX + bw / 2 - 90, 36, 180 * pr, 10, 5); c.fill(); }
            c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 10.5px system-ui'; c.fillText(L('REKOR', 'BEST', 'REKORD', 'RECORD'), BX + bw - 100, 26);
            c.fillStyle = '#fde047'; c.font = '800 20px system-ui'; c.fillText(AK.nf(Math.max(bestVal(), score)), BX + bw - 100, 48);
            c.save(); c.shadowColor = 'rgba(52,211,153,.5)'; c.shadowBlur = 24; c.fillStyle = '#0a1224'; AK.rr(c, BX, BY, bw, bh, 14); c.fill(); c.restore();
            c.save(); AK.rr(c, BX, BY, bw, bh, 14); c.clip();
            for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { c.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.028)' : 'rgba(255,255,255,.008)'; c.fillRect(px(x), py(y), CS, CS); }
            if (cfg.mode === 'wrap') { c.strokeStyle = 'rgba(56,189,248,.25)'; c.setLineDash([6, 8]); c.lineWidth = 2; c.strokeRect(BX + 1, BY + 1, bw - 2, bh - 2); c.setLineDash([]); }
            obst.forEach(o => {
                const x = px(o.x), y = py(o.y), g = c.createLinearGradient(x, y, x, y + CS); g.addColorStop(0, '#64748b'); g.addColorStop(1, '#334155');
                c.fillStyle = g; AK.rr(c, x + 2, y + 2, CS - 4, CS - 4, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; AK.rr(c, x + 5, y + 4, CS - 10, 6, 3); c.fill();
                c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; AK.rr(c, x + 2.5, y + 2.5, CS - 5, CS - 5, 7); c.stroke();
            });
            if (food) {
                const cx = px(food.x) + CS / 2, cy = py(food.y) + CS / 2 + 1, pu = 1 + Math.sin(time * 5) * .06, R = CS * .4 * pu;
                c.save(); c.shadowColor = 'rgba(251,113,133,.8)'; c.shadowBlur = 16;
                const g = c.createRadialGradient(cx - R * .35, cy - R * .4, 1, cx, cy, R * 1.1); g.addColorStop(0, '#fecdd3'); g.addColorStop(.35, '#fb7185'); g.addColorStop(1, '#be123c');
                c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fill(); c.restore();
                c.strokeStyle = '#78350f'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy - R * .8); c.lineTo(cx + 2, cy - R * 1.3); c.stroke();
                c.fillStyle = '#4ade80'; c.beginPath(); c.ellipse(cx + 6, cy - R * 1.05, 5, 2.6, -.5, 0, 6.283); c.fill();
            }
            if (gold) {
                const cx = px(gold.x) + CS / 2, cy = py(gold.y) + CS / 2, pu = 1 + Math.sin(time * 9) * .1, blink = goldT < 3 && Math.floor(time * 8) % 2;
                if (!blink) {
                    c.save(); c.shadowColor = 'rgba(253,224,71,.95)'; c.shadowBlur = 22; const g = c.createRadialGradient(cx, cy, 1, cx, cy, CS * .5); g.addColorStop(0, '#fef9c3'); g.addColorStop(1, '#f59e0b');
                    c.fillStyle = g; star(c, cx, cy, CS * .46 * pu, CS * .22 * pu); c.fill(); c.restore();
                    c.strokeStyle = 'rgba(253,224,71,.8)'; c.lineWidth = 2.2; c.beginPath(); c.arc(cx, cy, CS * .56, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, goldT / 9)); c.stroke();
                }
            }
            const t = state === 'play' ? Math.min(1, acc / interval()) : 0;
            const pts = segs.map((s, i) => {
                const p = prv[i] || s;
                if (Math.abs(p.x - s.x) > 1.5 || Math.abs(p.y - s.y) > 1.5) return { x: px(s.x) + CS / 2, y: py(s.y) + CS / 2 };
                return { x: px(p.x + (s.x - p.x) * t) + CS / 2, y: py(p.y + (s.y - p.y) * t) + CS / 2 };
            });
            if (pts.length) {
                const hd = pts[0], tl = pts[pts.length - 1], dying = state === 'dying' || state === 'over';
                const c0 = dying ? '#fca5a5' : '#6ee7b7', c1 = dying ? '#7f1d1d' : '#0f766e';
                const path = () => { c.beginPath(); for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i], q = pts[i + 1]; if (!q || Math.hypot(p.x - q.x, p.y - q.y) > CS * 1.5) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y); } };
                c.lineCap = 'round'; c.lineJoin = 'round';
                const g = c.createLinearGradient(hd.x, hd.y, tl.x + .01, tl.y + .01); g.addColorStop(0, c0); g.addColorStop(1, c1);
                c.save(); c.shadowColor = dying ? 'rgba(248,113,113,.7)' : 'rgba(52,211,153,.65)'; c.shadowBlur = 16; path(); c.strokeStyle = g; c.lineWidth = CS * .76; c.stroke(); c.restore();
                path(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = CS * .22; c.setLineDash([CS * .3, CS * .5]); c.stroke(); c.setLineDash([]);
                const ang = Math.atan2(dir.y, dir.x), R = CS * (.46 + (headFlash > 0 ? .06 : 0));
                c.save(); c.translate(hd.x, hd.y); c.rotate(ang);
                const hg = c.createRadialGradient(-R * .2, -R * .3, 1, 0, 0, R * 1.2); hg.addColorStop(0, dying ? '#fee2e2' : '#d1fae5'); hg.addColorStop(1, dying ? '#b91c1c' : '#10b981');
                c.fillStyle = hg; c.beginPath(); c.ellipse(1, 0, R * 1.05, R * .9, 0, 0, 6.283); c.fill();
                if (!dying && Math.floor(time * 1.6) % 3 === 0 && (time * 1.6) % 1 < .25) { c.strokeStyle = '#f43f5e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(R * 1, 0); c.lineTo(R * 1.55, 0); c.lineTo(R * 1.8, -4); c.moveTo(R * 1.55, 0); c.lineTo(R * 1.8, 4); c.stroke(); }
                [-1, 1].forEach(sd => {
                    c.fillStyle = '#fff'; c.beginPath(); c.arc(R * .35, sd * R * .46, R * .26, 0, 6.283); c.fill();
                    if (dying) { c.strokeStyle = '#111827'; c.lineWidth = 1.8; c.beginPath(); const ex = R * .35, ey = sd * R * .46, d = R * .14; c.moveTo(ex - d, ey - d); c.lineTo(ex + d, ey + d); c.moveTo(ex + d, ey - d); c.lineTo(ex - d, ey + d); c.stroke(); }
                    else { c.fillStyle = '#0f172a'; c.beginPath(); c.arc(R * .43, sd * R * .46, R * .13, 0, 6.283); c.fill(); }
                });
                c.restore();
            }
            c.restore();
            if (state === 'ready') {
                const a = .6 + Math.sin(time * 4) * .4; c.globalAlpha = a; c.fillStyle = '#fff'; c.font = '800 17px system-ui'; c.textAlign = 'center';
                c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)'; const msg = L('Başlamak için bir yön tuşuna bas', 'Press an arrow key to start', 'Pfeiltaste zum Starten', 'Appuie sur une flèche pour démarrer');
                c.strokeText(msg, BX + bw / 2, BY + bh - 24); c.fillText(msg, BX + bw / 2, BY + bh - 24); c.globalAlpha = 1;
            }
            if (flash > 0) { c.fillStyle = 'rgba(248,113,113,' + flash * .35 + ')'; AK.rr(c, BX, BY, bw, bh, 14); c.fill(); }
            c.restore();
            parts.forEach(p => { c.globalAlpha = Math.max(0, p.l / p.m); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); });
            c.globalAlpha = 1;
            texts.forEach(tx => { c.globalAlpha = Math.min(1, tx.l / tx.m * 2); c.font = '900 16px system-ui'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.65)'; c.strokeText(tx.t, tx.x, tx.y); c.fillStyle = tx.c; c.fillText(tx.t, tx.x, tx.y); });
            c.globalAlpha = 1;
        }

        function loop(now) {
            if (dead) return; raf = requestAnimationFrame(loop);
            const dt = Math.min(.05, (now - (lastT || now)) / 1000); lastT = now;
            if (state === 'play' && (document.hidden || !AK.isActive(host))) pause();
            update(dt); draw();
        }

        function steer(name) {
            const d = DIRS[name]; if (!d) return;
            if (state === 'ready') { if (d.x === -dir.x && d.y === -dir.y) return; dir = d; state = 'play'; lastT = performance.now(); acc = interval() * .6; return; }
            if (state !== 'play') return;
            const last = queue.length ? queue[queue.length - 1] : dir;
            if ((d.x === last.x && d.y === last.y) || (d.x === -last.x && d.y === -last.y)) return;
            if (queue.length < 3) queue.push(d);
        }
        const MAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right' };
        const kd = (e) => {
            if (!AK.isActive(host) || e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
            if (e.key === 'p' || e.key === 'P' || e.key === 'Escape' || (e.key === ' ' && (state === 'play' || state === 'pause'))) {
                if (state === 'play') { pause(); e.preventDefault(); } else if (state === 'pause') { resume(); e.preventDefault(); } return;
            }
            if ((e.key === 'r' || e.key === 'R') && (state === 'play' || state === 'pause' || state === 'ready' || state === 'over')) { start(); e.preventDefault(); return; }
            if (e.key === 'Enter' && (state === 'menu' || state === 'over') && !(t && t.tagName === 'BUTTON')) { start(); e.preventDefault(); return; }
            const m = MAP[e.key]; if (m && (state === 'play' || state === 'ready')) { e.preventDefault(); steer(m); }
        };
        document.addEventListener('keydown', kd);
        cv.addEventListener('pointerdown', (e) => { swipe = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {  } });
        cv.addEventListener('pointermove', (e) => {
            if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
            steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); swipe = { x: e.clientX, y: e.clientY };
        });
        const endSw = () => { swipe = null; }; cv.addEventListener('pointerup', endSw); cv.addEventListener('pointercancel', endSw);
        root.querySelectorAll('.ak-tb').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); steer(b.dataset.d); }));
        bPause.onclick = () => { if (state === 'play') pause(); else if (state === 'pause') resume(); };

        showMenu();
        raf = requestAnimationFrame(loop);
        return { destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', kd); } };
    }

    let inst = null;
    LiteApps.register('snake', {
        setup: (win, body) => { body.style.overflow = 'hidden'; body.style.padding = '0'; if (inst) inst.destroy(); inst = create(body); },
        teardown: () => { if (inst) inst.destroy(); inst = null; }
    });
})();
