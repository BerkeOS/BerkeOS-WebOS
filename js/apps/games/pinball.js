const Pinball = {
    host: null, cv: null, ctx: null, raf: null, last: 0, W: 400, H: 640,
    ball: null, score: 0, balls: 3, best: 0, state: 'ready', plunger: 0, keys: { l: false, r: false }, bumpers: [], lf: null, rf: null, msg: '',
    BEST: 'lite3_pinball_best',
    net: null, opp: null, _lastSent: '', _frame: 0,

    init: function () {
        this.best = +localStorage.getItem(this.BEST) || 0;
        this.bumpers = [{ x: 150, y: 190, r: 26, p: 100 }, { x: 250, y: 190, r: 26, p: 100 }, { x: 200, y: 270, r: 26, p: 150 }, { x: 110, y: 330, r: 18, p: 50 }, { x: 290, y: 330, r: 18, p: 50 }];
        this.lf = { px: 125, py: 560, len: 70, rest: 0.5, up: -0.5, a: 0.5, w: 0, side: 1 };
        this.rf = { px: 275, py: 560, len: 70, rest: Math.PI - 0.5, up: Math.PI + 0.5, a: Math.PI - 0.5, w: 0, side: -1 };
        this.score = 0; this.balls = 3; this.state = 'ready'; this.msg = ''; this.resetBall();
    },
    restart: function () {
        if (this.net && this.net.online) { this.net.restart(); return; }
        this.init();
    },
    _netSync: function () {
        if (!this.net || !this.net.online || !this.opp) return;
        const m = { t: 'p', score: this.score, over: this.state === 'over' };
        const key = m.score + '|' + m.over;
        if (key === this._lastSent) return;
        this._lastSent = key; this.net.send(m);
    },
    _result: function () {
        if (!this.opp || this.state !== 'over' || !this.opp.over) return '';
        if (this.score > this.opp.score) return '🏆 ' + tl('l.minesweeper.you_won_the_race');
        if (this.score < this.opp.score) return '😿 ' + tl('l.game2048.opponent_won');
        return '🤝 ' + tl('l.connect4.draw');
    },
    openOnline: function () {
        const body = this.host; if (!body) return;
        const win = body.closest('.window') || body;
        const go = () => {
            if (!this.net || this.net._gone || this.net.container !== win) {
                if (this.net) { try { this.net.destroy(); } catch (e) {} }
                this.net = GameP2P.attach('pinball', win, {
                    onStart: () => { this.init(); this.opp = { score: 0, over: false }; this._lastSent = ''; this._netSync(); },
                    onMsg: (m) => {
                        if (m.t !== 'p' || !this.opp) return;
                        const sc = Number(m.score);
                        if (!Number.isFinite(sc) || sc < 0 || sc > 1e9) return;
                        this.opp.score = sc; this.opp.over = !!m.over;
                    },
                    onEnd: () => { if (this.opp) this.opp.left = true; }
                });
            }
            this.net.open();
        };
        if (window.GameP2P) go();
        else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => {});
    },
    resetBall: function () { this.ball = { x: 372, y: 560, vx: 0, vy: 0, r: 8 }; this.plunger = 0; this.state = 'ready'; },

    segHit: function (b, x1, y1, x2, y2, bounce, vsx, vsy) {
        const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / l2));
        const cx = x1 + t * dx, cy = y1 + t * dy; let nx = b.x - cx, ny = b.y - cy, d = Math.hypot(nx, ny);
        if (d >= b.r || d === 0) return false;
        nx /= d; ny /= d; b.x = cx + nx * b.r; b.y = cy + ny * b.r;
        const rvx = b.vx - (vsx || 0), rvy = b.vy - (vsy || 0), vn = rvx * nx + rvy * ny;
        if (vn < 0) { b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny; }
        return true;
    },
    step: function (dt) {
        const b = this.ball; if (!b) return;
        [[this.lf, this.keys.l], [this.rf, this.keys.r]].forEach(([f, on]) => {
            const target = on ? f.up : f.rest, prev = f.a, speed = 0.55 * dt;
            f.a0 = prev; f.a1 = prev + Math.max(-speed, Math.min(speed, target - prev)); f.a = f.a1; f.w = (f.a1 - prev) / Math.max(dt, 0.001);
        });
        if (this.state === 'ready') { b.y = 560 - this.plunger * 40; b.x = 372; b.vx = 0; b.vy = 0; return; }
        const sub = Math.min(16, Math.max(8, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4)));
        for (let i = 0; i < sub; i++) {
            const h = dt / sub;
            b.vy += 0.32 * h; b.x += b.vx * h; b.y += b.vy * h;
            const sp = Math.hypot(b.vx, b.vy), lim = (b.x > 346 && b.y > 110) ? 24 : 16;
            if (sp > lim) { b.vx *= lim / sp; b.vy *= lim / sp; }
            if (b.x < 14 + b.r - 6) { b.x = 14 + b.r - 6; b.vx = Math.abs(b.vx) * 0.8; }
            if (b.x > 394 - b.r) { b.x = 394 - b.r; b.vx = -Math.abs(b.vx) * 0.8; }
            if (b.y < 14 + b.r) { b.y = 14 + b.r; b.vy = Math.abs(b.vy) * 0.8; }
            if (b.y > 120 && b.x > 346 - b.r && b.x < 358 + b.r && Math.abs(b.x - 352) < b.r + 4 && !(b.y < 120)) { b.x = b.x < 352 ? 352 - b.r - 4 : 352 + b.r + 4; b.vx *= -0.5; }
            this.segHit(b, 300, 14, 394, 90, 0.6);
            this.segHit(b, 14, 470, 125, 560, 0.5); this.segHit(b, 344, 470, 275, 560, 0.5);
            [this.lf, this.rf].forEach(f => {
                f.a = f.a0 + (f.a1 - f.a0) * (i + 1) / sub;
                const ex = f.px + Math.cos(f.a) * f.len, ey = f.py + Math.sin(f.a) * f.len;
                const vsx = -f.w * (ey - f.py) * 0.6, vsy = f.w * (ex - f.px) * 0.6;
                this.segHit(b, f.px, f.py, ex, ey, 0.45, vsx, vsy);
            });
            this.bumpers.forEach(bp => {
                const dx = b.x - bp.x, dy = b.y - bp.y, d = Math.hypot(dx, dy);
                if (d < bp.r + b.r) {
                    const nx = dx / d, ny = dy / d; b.x = bp.x + nx * (bp.r + b.r); b.y = bp.y + ny * (bp.r + b.r);
                    const vn = b.vx * nx + b.vy * ny; b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.vx += nx * 3; b.vy += ny * 3;
                    this.score += bp.p; bp.hit = 6;
                }
            });
        }
        if (b.x > 352 && b.y > 572 && b.vy >= 0) { this.resetBall(); return; }
        if (b.y > this.H + 20) { this.balls--; if (this.balls <= 0) { this.state = 'over'; if (this.score > this.best) { this.best = this.score; try { localStorage.setItem(this.BEST, this.best); } catch (e) {} } } else this.resetBall(); }
    },
    render2d: function () {
        const x = this.ctx, W = this.W, H = this.H, now = performance.now();
        x.setTransform(this.k, 0, 0, this.k, this.ox, 0);
        x.clearRect(-this.ox / this.k, 0, W + 2 * this.ox / this.k, H);
        const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1030'); bg.addColorStop(.55, '#0a0a22'); bg.addColorStop(1, '#14082a');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.save(); x.globalAlpha = .07; x.strokeStyle = '#6ad4ff'; x.lineWidth = 1;
        for (let gx = 20; gx < W; gx += 30) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
        for (let gy = 20; gy < H; gy += 30) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
        x.restore();
        const vg = x.createRadialGradient(W / 2, H * .45, 120, W / 2, H * .45, 460); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
        x.fillStyle = vg; x.fillRect(0, 0, W, H);
        const neon = (col, w, fn) => {
            x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
            x.shadowColor = col; x.shadowBlur = 18; x.strokeStyle = col; x.lineWidth = w + 3; x.globalAlpha = .35; fn(); x.stroke();
            x.shadowBlur = 8; x.globalAlpha = 1; x.lineWidth = w; fn(); x.stroke();
            x.shadowBlur = 0; x.strokeStyle = '#fff'; x.globalAlpha = .55; x.lineWidth = Math.max(1, w / 3); fn(); x.stroke();
            x.restore();
        };
        const hue = (now / 40) % 360;
        neon('#19e6ff', 4, () => { x.beginPath(); x.moveTo(14, 470); x.lineTo(14, 40); x.quadraticCurveTo(14, 14, 40, 14); x.lineTo(300, 14); x.lineTo(394, 90); x.lineTo(394, 600); });
        neon('#19e6ff', 4, () => { x.beginPath(); x.moveTo(14, 470); x.lineTo(125, 560); });
        neon('#19e6ff', 4, () => { x.beginPath(); x.moveTo(344, 470); x.lineTo(275, 560); });
        neon('#8a7bff', 3, () => { x.beginPath(); x.moveTo(352, 120); x.lineTo(352, 600); });
        const lg = x.createLinearGradient(352, 0, 394, 0); lg.addColorStop(0, 'rgba(138,123,255,.10)'); lg.addColorStop(1, 'rgba(138,123,255,.02)');
        x.fillStyle = lg; x.fillRect(354, 120, 38, 480);
        x.save(); x.fillStyle = '#8a7bff'; x.globalAlpha = .25 + .2 * Math.sin(now / 250);
        for (let ay = 200; ay < 520; ay += 70) { x.beginPath(); x.moveTo(373, ay); x.lineTo(363, ay + 14); x.lineTo(383, ay + 14); x.closePath(); x.fill(); }
        x.restore();
        const dg = x.createRadialGradient(200, H, 10, 200, H, 130); dg.addColorStop(0, 'rgba(255,60,90,.28)'); dg.addColorStop(1, 'rgba(255,60,90,0)');
        x.fillStyle = dg; x.fillRect(100, H - 130, 200, 130);
        this.bumpers.forEach((bp, i) => {
            const hit = bp.hit > 0; if (hit) bp.hit--;
            const pulse = 1 + (hit ? bp.hit / 6 * .18 : 0);
            const col = ['#ff3d8b', '#ff9a3d', '#b36bff'][i % 3];
            x.save(); x.translate(bp.x, bp.y); x.scale(pulse, pulse);
            x.shadowColor = hit ? '#fff' : col; x.shadowBlur = hit ? 34 : 20;
            x.strokeStyle = hit ? '#fff' : col; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, bp.r + 5, 0, 7); x.stroke();
            x.shadowBlur = 0;
            const g = x.createRadialGradient(-bp.r * .35, -bp.r * .4, 2, 0, 0, bp.r);
            g.addColorStop(0, hit ? '#ffffff' : '#ffd6e8'); g.addColorStop(.35, hit ? '#ffe79a' : col); g.addColorStop(1, '#1a0a2a');
            x.fillStyle = g; x.beginPath(); x.arc(0, 0, bp.r, 0, 7); x.fill();
            x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, bp.r * .55, 0, 7); x.stroke();
            x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '700 ' + Math.round(bp.r * .5) + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillText(String(bp.p), 0, 1); x.textBaseline = 'alphabetic';
            x.restore();
        });
        [this.lf, this.rf].forEach(f => {
            const ex = f.px + Math.cos(f.a) * f.len, ey = f.py + Math.sin(f.a) * f.len;
            const nx = -Math.sin(f.a), ny = Math.cos(f.a);
            const r0 = 9, r1 = 5;
            x.save(); x.shadowColor = '#ffb020'; x.shadowBlur = 16;
            const fg = x.createLinearGradient(f.px + nx * r0, f.py + ny * r0, f.px - nx * r0, f.py - ny * r0);
            fg.addColorStop(0, '#fff2b0'); fg.addColorStop(.5, '#ffb020'); fg.addColorStop(1, '#a45a00');
            x.fillStyle = fg; x.beginPath();
            x.moveTo(f.px + nx * r0, f.py + ny * r0); x.lineTo(ex + nx * r1, ey + ny * r1);
            x.arc(ex, ey, r1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, false);
            x.lineTo(f.px - nx * r0, f.py - ny * r0);
            x.arc(f.px, f.py, r0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, false);
            x.closePath(); x.fill(); x.restore();
            x.fillStyle = '#2a1600'; x.beginPath(); x.arc(f.px, f.py, 3.5, 0, 7); x.fill();
        });
        const py = 570 - this.plunger * 40;
        x.save(); x.strokeStyle = '#9aa7c7'; x.lineWidth = 2;
        x.beginPath(); const top = py + 14, bot = 598, n = 7;
        x.moveTo(364, top);
        for (let i = 1; i <= n; i++) x.lineTo(i % 2 ? 380 : 364, top + (bot - top) * i / n);
        x.stroke();
        const pg = x.createLinearGradient(0, py + 6, 0, py + 14); pg.addColorStop(0, '#dfe6ff'); pg.addColorStop(1, '#6b7599');
        x.fillStyle = pg; x.fillRect(362, py + 6, 20, 8);
        if (this.plunger > 0) { x.shadowColor = '#ffb020'; x.shadowBlur = 12; x.fillStyle = 'rgba(255,176,32,' + (.3 + this.plunger * .7) + ')'; x.fillRect(362, 604, 20 * this.plunger, 4); }
        x.restore();
        const b = this.ball;
        if (b) {
            const tr = this._trail = this._trail || [];
            tr.push({ x: b.x, y: b.y }); if (tr.length > 12) tr.shift();
            if (this.state === 'ready') tr.length = 0;
            tr.forEach((p, i) => { x.fillStyle = 'rgba(120,220,255,' + (i / tr.length * .28) + ')'; x.beginPath(); x.arc(p.x, p.y, b.r * (i / tr.length) * .9, 0, 7); x.fill(); });
            x.save(); x.shadowColor = '#bff'; x.shadowBlur = 14;
            const g = x.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
            g.addColorStop(0, '#fff'); g.addColorStop(.5, '#cfe3ff'); g.addColorStop(1, '#5a6d93');
            x.fillStyle = g; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill(); x.restore();
        }
        x.fillStyle = 'rgba(8,12,34,.72)'; x.fillRect(22, 22, 150, 38);
        x.strokeStyle = 'rgba(25,230,255,.5)'; x.lineWidth = 1; x.strokeRect(22.5, 22.5, 150, 38);
        x.fillStyle = '#7fe9ff'; x.font = '600 10px system-ui'; x.textAlign = 'left'; x.fillText(String(tl('l.game2048.score_2')).toUpperCase(), 30, 36);
        x.fillStyle = '#fff'; x.font = '700 20px system-ui'; x.fillText(String(this.score), 30, 55);
        x.fillStyle = 'rgba(8,12,34,.72)'; x.fillRect(218, 22, 168, 38);
        x.strokeStyle = 'rgba(25,230,255,.5)'; x.strokeRect(218.5, 22.5, 168, 38);
        x.fillStyle = '#ffd54f'; x.font = '600 10px system-ui'; x.textAlign = 'right'; x.fillText(String(tl('l.pinball.best')).toUpperCase() + '  ' + this.best, 378, 36);
        for (let i = 0; i < 3; i++) {
            const on = i < this.balls, cx = 244 + i * 20, cy = 50;
            x.fillStyle = on ? '#e8f2ff' : 'rgba(255,255,255,.15)';
            if (on) { x.save(); x.shadowColor = '#9fe'; x.shadowBlur = 8; }
            x.beginPath(); x.arc(cx - 20, cy, 6, 0, 7); x.fill(); if (on) x.restore();
        }
        if (this.net && (this.net.online || this.net.label())) {
            x.font = '600 13px system-ui'; x.fillStyle = '#7fe0ff'; x.textAlign = 'left';
            const online = this.net.online && this.opp;
            x.fillText(online ? tl('l.chess.opponent') + ' ' + this.opp.score + (this.opp.over ? ' ✔' : '') : (this.opp && this.opp.left ? tl('l.pinball.opponent_left') : this.net.label()), 24, 80);
        }
        x.textAlign = 'center';
        if (this.state === 'ready') {
            x.font = '600 14px system-ui'; x.fillStyle = 'rgba(255,255,255,' + (.6 + .3 * Math.sin(now / 300)) + ')';
            x.fillText(tl('l.pinball.hold_space_click_release_to_launch'), 190, 430);
        }
        if (this.state === 'over') {
            x.fillStyle = 'rgba(4,6,20,.78)'; x.fillRect(0, 220, W, 170);
            neon('#19e6ff', 2, () => { x.beginPath(); x.moveTo(0, 220); x.lineTo(W, 220); });
            neon('#ff3d8b', 2, () => { x.beginPath(); x.moveTo(0, 390); x.lineTo(W, 390); });
            x.fillStyle = '#fff'; x.font = '700 30px system-ui'; x.fillText(tl('l.game2048.game_over'), 200, 275);
            x.font = '600 18px system-ui'; x.fillStyle = '#ffd54f'; x.fillText(String(this.score), 200, 310);
            const rs = this._result(); if (rs) { x.font = '600 16px system-ui'; x.fillStyle = '#fff'; x.fillText(rs, 200, 340); }
        }
    },
    loop: function (ts) {
        this.raf = requestAnimationFrame((t) => this.loop(t));
        const dt = Math.min(2.2, (ts - this.last) / 16.67 || 1); this.last = ts;
        if (this.state === 'ready' && this.charging) this.plunger = Math.min(1, this.plunger + 0.03 * dt);
        this.step(dt); this.render2d();
        if (this.net && this.net.online && (++this._frame % 8 === 0 || this.state === 'over')) this._netSync();
    },
    launch: function () {
        if (this.state === 'over') { this.restart(); return; }
        if (this.state === 'ready') { const p = this.plunger; this.state = 'play'; this.ball.vy = -(19 + p * 3); this.ball.vx = 0; this.plunger = 0; }
        this.charging = false;
    },
    render: function (body) {
        this.host = body; this.init(); body.style.position = 'relative';
        body.innerHTML = '<div style="height:100%;background:#05070f;display:flex;justify-content:center"><canvas style="height:100%;max-width:100%;touch-action:none"></canvas></div><button class="pb-online" style="position:absolute;left:8px;bottom:8px;z-index:5;padding:4px 10px;border:0;border-radius:8px;cursor:pointer;background:rgba(0,212,255,.18);color:#7fe0ff;font:600 12px system-ui">🌐 Online</button>';
        const ob = body.querySelector('.pb-online'); ob.onclick = () => { ob.blur(); this.openOnline(); }; ob.addEventListener('pointerdown', (e) => e.stopPropagation());
        this.cv = body.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
        const fit = () => { const r = this.cv.parentElement.getBoundingClientRect(), d = window.devicePixelRatio || 1; this.cv.style.width = r.width + 'px'; this.cv.width = r.width * d; this.cv.height = r.height * d; this.k = Math.min(r.width * d / this.W, r.height * d / this.H); this.ox = (r.width * d - this.W * this.k) / 2; };
        this._ro = new ResizeObserver(fit); this._ro.observe(body); fit();
        this._kd = (e) => {
            const w = this.host && this.host.closest('.window'); if (!w || !w.classList.contains('active')) return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyZ') { this.keys.l = true; e.preventDefault(); }
            else if (e.code === 'ArrowRight' || e.code === 'Slash' || e.code === 'KeyM') { this.keys.r = true; e.preventDefault(); }
            else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') { e.preventDefault(); if (this.state === 'ready') this.charging = true; else if (this.state === 'over') this.restart(); }
        };
        this._ku = (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyZ') this.keys.l = false;
            else if (e.code === 'ArrowRight' || e.code === 'Slash' || e.code === 'KeyM') this.keys.r = false;
            else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') this.launch();
        };
        document.addEventListener('keydown', this._kd); document.addEventListener('keyup', this._ku);
        this._bl = () => { this.keys.l = this.keys.r = false; this._ptr = {}; };
        window.addEventListener('blur', this._bl);
        this.cv.addEventListener('pointerdown', (e) => {
            if (this.state === 'over') { this.restart(); return; }
            const r = this.cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
            if (this.state === 'ready') { this.charging = true; this._tpl = true; return; }
            const side = fx < 0.5 ? 'l' : 'r'; (this._ptr = this._ptr || {})[e.pointerId] = side; this.keys[side] = true;
            try { this.cv.setPointerCapture(e.pointerId); } catch (e2) {  }
        });
        const up = (e) => {
            if (this._ptr && e && this._ptr[e.pointerId]) { delete this._ptr[e.pointerId]; const v = Object.values(this._ptr); this.keys.l = v.includes('l'); this.keys.r = v.includes('r'); }
            else if (!this._tpl) this.keys.l = this.keys.r = false;
            if (this._tpl) { this._tpl = false; this.launch(); }
        };
        this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
        this.last = performance.now(); this.loop(this.last);
    },
    teardown: function () {
        cancelAnimationFrame(this.raf); this.raf = null; if (this._ro) this._ro.disconnect();
        document.removeEventListener('keydown', this._kd); document.removeEventListener('keyup', this._ku); window.removeEventListener('blur', this._bl);
        if (this.net) { try { this.net.destroy(); } catch (e) {} this.net = null; } this.opp = null; this.host = null;
    }
};
LiteApps.register('pinball', { setup: (win, body) => { body.style.overflow = 'hidden'; Pinball.render(body); }, teardown: () => Pinball.teardown() });
