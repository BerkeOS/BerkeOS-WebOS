
const ScreenSaver = {
    KEY_MIN: 'berkeos_screensaver_min',
    KEY_TYPE: 'berkeos_screensaver_type',
    OPTIONS: [0, 1, 2, 5, 10, 15, 30],
    TYPES: ['bubbles', 'starfield', 'clock', 'matrix', 'pipes', 'maze'],
    TYPE_LABELS: {
        bubbles:   ['ss.type_bubbles', 'Baloncuklar'],
        starfield: ['ss.type_starfield', 'Yıldız Alanı'],
        clock:     ['ss.type_clock', 'Zıplayan Saat'],
        matrix:    ['ss.type_matrix', 'Matrix Yağmuru'],
        pipes:     ['ss.type_pipes', '3D Borular'],
        maze:      ['ss.type_maze', 'Labirent']
    },

    _MATRIX_CHARS: 'ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789',

    _overlay: null, _raf: null, _clockTimer: null, _shownAt: 0, _startPt: null,
    _onDismiss: null, _timer: null,

    getMinutes: function() {
        const v = parseInt(localStorage.getItem(this.KEY_MIN), 10);
        return this.OPTIONS.includes(v) ? v : 0;
    },
    setMinutes: function(m) {
        const v = this.OPTIONS.includes(Number(m)) ? Number(m) : 0;
        try { localStorage.setItem(this.KEY_MIN, String(v)); } catch (e) {}
    },
    getType: function() {
        const v = localStorage.getItem(this.KEY_TYPE);
        return this.TYPES.includes(v) ? v : 'bubbles';
    },
    setType: function(v) {
        if (!this.TYPES.includes(v)) return;
        try { localStorage.setItem(this.KEY_TYPE, v); } catch (e) {}
    },

    isActive: function() { return !!this._overlay; },

    _palette: function() {
        const css = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
        const accent = /^#[0-9a-f]{3,8}$/i.test(css) ? css : '#00D4FF';
        const bg = localStorage.getItem('berkeos_taskbar_color') || '#0A1928';
        return { accent, bg: /^#[0-9a-f]{3,8}$/i.test(bg) ? bg : '#0A1928' };
    },

    _hexToRgb: function(hex) {
        let h = hex.replace('#', '');
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        const n = parseInt(h.slice(0, 6), 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    },

    show: function(opts) {
        if (this._overlay) return;
        opts = opts || {};
        const type = opts.type || this.getType();
        const pal = this._palette();
        const acc = this._hexToRgb(pal.accent), bg = this._hexToRgb(pal.bg);

        const overlay = document.createElement('div');
        overlay.id = 'screensaver-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#000;cursor:none;';
        const canvas = document.createElement('canvas');
        canvas.style.cssText = 'width:100%;height:100%;display:block;';
        overlay.appendChild(canvas);
        document.body.appendChild(overlay);
        this._overlay = overlay;
        this._shownAt = Date.now();
        this._startPt = null;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let W = 0, H = 0;
        const ctx = canvas.getContext('2d');
        const resize = () => {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        window.addEventListener('resize', resize);

        const rgba = (c, a) => `rgba(${c.r},${c.g},${c.b},${a})`;
        const drawBg = () => {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, rgba({ r: bg.r * 0.4, g: bg.g * 0.4, b: bg.b * 0.4 }, 1));
            g.addColorStop(1, '#000');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        };

        let items = [];
        const rnd = (a, b) => a + Math.random() * (b - a);
        if (type === 'bubbles') {
            const count = (typeof PowerModes !== 'undefined' && PowerModes.current === 'saver') ? 10 : 22;
            items = Array.from({ length: count }, () => ({
                x: rnd(0, W), y: rnd(0, H), r: rnd(30, 120),
                vx: rnd(-0.25, 0.25), vy: rnd(-0.6, -0.15), a: rnd(0.08, 0.22)
            }));
        } else if (type === 'starfield') {
            items = Array.from({ length: 260 }, () => ({ x: rnd(-1, 1), y: rnd(-1, 1), z: Math.random() }));
        } else if (type === 'matrix') {
            const fontSize = 16;
            const cols = Math.ceil(W / fontSize);
            items = Array.from({ length: cols }, () => ({ y: rnd(-40, 0), speed: rnd(0.5, 1.6) }));
            items._fontSize = fontSize;
        } else if (type === 'pipes') {
            items = { pipes: [], cell: 34, t: 0, clearAt: 0 };
        } else if (type === 'maze') {
            items = { cs: 0, cols: 0, rows: 0, grid: null, stack: null, phase: 'gen', path: null, pi: 0, wait: 0 };
        } else {
            items = [{ x: rnd(50, Math.max(60, W - 300)), y: rnd(50, Math.max(60, H - 200)), vx: 0.9, vy: 0.7, w: 0, h: 0 }];
        }

        let last = 0;
        const frameMs = (typeof PowerModes !== 'undefined' && PowerModes.current === 'saver') ? 1000 / 24 : 1000 / 45;
        const loop = (ts) => {
            this._raf = requestAnimationFrame(loop);
            if (document.hidden || ts - last < frameMs) return;
            const dt = Math.min(3, (ts - last) / 16.7 || 1);
            last = ts;

            if (type === 'bubbles') {
                drawBg();
                items.forEach(b => {
                    b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.y + b.r < 0) { b.y = H + b.r; b.x = rnd(0, W); }
                    if (b.x < -b.r) b.x = W + b.r; if (b.x > W + b.r) b.x = -b.r;
                    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
                    g.addColorStop(0, rgba(acc, b.a * 2)); g.addColorStop(1, rgba(acc, 0));
                    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                });
            } else if (type === 'starfield') {
                ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, W, H);
                const cx = W / 2, cy = H / 2;
                items.forEach(s => {
                    s.z -= 0.006 * dt;
                    if (s.z <= 0.02) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = 1; }
                    const px = cx + (s.x / s.z) * cx * 0.5, py = cy + (s.y / s.z) * cy * 0.5;
                    if (px < 0 || px > W || py < 0 || py > H) { s.z = 1; return; }
                    const size = (1 - s.z) * 2.6 + 0.3;
                    ctx.fillStyle = rgba(acc, Math.min(1, (1 - s.z) * 1.4 + 0.15));
                    ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
                });
            } else if (type === 'matrix') {
                ctx.fillStyle = 'rgba(0,0,0,0.10)';
                ctx.fillRect(0, 0, W, H);
                const fs = items._fontSize || 16;
                ctx.font = fs + 'px monospace';
                const chars = this._MATRIX_CHARS;
                items.forEach((col, i) => {
                    const x = i * fs;
                    ctx.fillStyle = 'rgba(255,255,255,0.9)';
                    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], x, col.y);
                    ctx.fillStyle = rgba(acc, 0.65);
                    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], x, col.y - fs);

                    col.y += fs * col.speed * dt * 0.6;
                    if (col.y > H && Math.random() > 0.975) {
                        col.y = rnd(-120, 0);
                        col.speed = rnd(0.5, 1.6);
                    }
                });
            } else if (type === 'pipes') {
                const S = items;
                const cs = S.cell, cx0 = W / 2, cy0 = H / 2;
                const proj = (x, y, z) => [cx0 + (x - y) * cs * 0.866, cy0 + (x + y) * cs * 0.5 - z * cs];
                if (!S.pipes.length || S.t > 900) {
                    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
                    S.t = 0;
                    S.pipes = Array.from({ length: 4 }, () => ({
                        x: Math.floor(rnd(-8, 8)), y: Math.floor(rnd(-8, 8)), z: Math.floor(rnd(-3, 4)),
                        dir: Math.floor(Math.random() * 6), hue: Math.floor(rnd(0, 360))
                    }));
                }
                const DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
                S.pipes.forEach(p => {
                    const turn = Math.random() < 0.28;
                    let d = p.dir;
                    if (turn) { do { d = Math.floor(Math.random() * 6); } while (d === p.dir || (d ^ 1) === p.dir); }
                    const [dx, dy, dz] = DIRS[d];
                    const nx = p.x + dx, ny = p.y + dy, nz = p.z + dz;
                    const [x1, y1] = proj(p.x, p.y, p.z), [x2, y2] = proj(nx, ny, nz);
                    if (Math.abs(nx) > 12 || Math.abs(ny) > 12 || Math.abs(nz) > 6 || x2 < 0 || x2 > W || y2 < 0 || y2 > H) {
                        p.dir = d ^ 1; return;
                    }
                    ctx.lineCap = 'round';
                    ctx.strokeStyle = `hsl(${p.hue},70%,28%)`; ctx.lineWidth = 11;
                    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.strokeStyle = `hsl(${p.hue},75%,55%)`; ctx.lineWidth = 7;
                    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.strokeStyle = `hsla(${p.hue},90%,85%,0.7)`; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(x1 - 1.5, y1 - 1.5); ctx.lineTo(x2 - 1.5, y2 - 1.5); ctx.stroke();
                    if (turn) { ctx.fillStyle = `hsl(${p.hue},75%,50%)`; ctx.beginPath(); ctx.arc(x1, y1, 6.5, 0, Math.PI * 2); ctx.fill(); }
                    p.x = nx; p.y = ny; p.z = nz; p.dir = d;
                });
                S.t++;
            } else if (type === 'maze') {
                const M = items;
                if (!M.grid) {
                    M.cs = Math.max(14, Math.round(Math.min(W, H) / 38));
                    M.cols = Math.floor(W / M.cs); M.rows = Math.floor(H / M.cs);
                    M.ox = Math.floor((W - M.cols * M.cs) / 2); M.oy = Math.floor((H - M.rows * M.cs) / 2);
                    M.grid = Array.from({ length: M.rows }, () => Array.from({ length: M.cols }, () => ({ w: [true, true, true, true], v: false })));
                    M.stack = [[0, 0]]; M.grid[0][0].v = true; M.phase = 'gen'; M.path = null; M.pi = 0; M.wait = 0;
                    drawBg();
                }
                const N = [[0,-1,0,2],[1,0,1,3],[0,1,2,0],[-1,0,3,1]];
                const drawCell = (c, r, col) => {
                    const x = M.ox + c * M.cs, y = M.oy + r * M.cs, g = M.grid[r][c];
                    if (col) { ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, M.cs - 4, M.cs - 4); }
                    ctx.strokeStyle = rgba(acc, 0.9); ctx.lineWidth = 2; ctx.beginPath();
                    if (g.w[0]) { ctx.moveTo(x, y); ctx.lineTo(x + M.cs, y); }
                    if (g.w[1]) { ctx.moveTo(x + M.cs, y); ctx.lineTo(x + M.cs, y + M.cs); }
                    if (g.w[2]) { ctx.moveTo(x, y + M.cs); ctx.lineTo(x + M.cs, y + M.cs); }
                    if (g.w[3]) { ctx.moveTo(x, y); ctx.lineTo(x, y + M.cs); }
                    ctx.stroke();
                };
                if (M.phase === 'gen') {
                    for (let k = 0; k < 6 && M.stack.length; k++) {
                        const [c, r] = M.stack[M.stack.length - 1];
                        const opts = N.filter(n => { const nc = c + n[0], nr = r + n[1]; return nc >= 0 && nr >= 0 && nc < M.cols && nr < M.rows && !M.grid[nr][nc].v; });
                        if (!opts.length) { M.stack.pop(); drawCell(c, r, rgba(acc, 0.12)); continue; }
                        const n = opts[Math.floor(Math.random() * opts.length)];
                        const nc = c + n[0], nr = r + n[1];
                        M.grid[r][c].w[n[2]] = false; M.grid[nr][nc].w[n[3]] = false; M.grid[nr][nc].v = true;
                        M.stack.push([nc, nr]);
                        ctx.fillStyle = '#000'; ctx.fillRect(M.ox + c * M.cs, M.oy + r * M.cs, M.cs, M.cs);
                        drawCell(c, r, rgba(acc, 0.35)); drawCell(nc, nr, rgba(acc, 0.8));
                    }
                    if (!M.stack.length) {
                        const prev = new Map(), q = [[0, 0]]; prev.set('0,0', null);
                        while (q.length) {
                            const [c, r] = q.shift();
                            if (c === M.cols - 1 && r === M.rows - 1) break;
                            N.forEach(n => {
                                if (M.grid[r][c].w[n[2]]) return;
                                const nc = c + n[0], nr = r + n[1], key = nc + ',' + nr;
                                if (!prev.has(key)) { prev.set(key, [c, r]); q.push([nc, nr]); }
                            });
                        }
                        const path = []; let cur = [M.cols - 1, M.rows - 1];
                        while (cur) { path.push(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
                        M.path = path.reverse(); M.pi = 0; M.phase = 'solve';
                    }
                } else if (M.phase === 'solve') {
                    for (let k = 0; k < 3 && M.pi < M.path.length; k++, M.pi++) {
                        const [c, r] = M.path[M.pi];
                        ctx.fillStyle = '#000'; ctx.fillRect(M.ox + c * M.cs, M.oy + r * M.cs, M.cs, M.cs);
                        drawCell(c, r, 'rgba(255,255,255,0.85)');
                    }
                    if (M.pi >= M.path.length) { M.phase = 'hold'; M.wait = 0; }
                } else {
                    if (++M.wait > 120) M.grid = null;
                }
            } else {
                drawBg();
                const c = items[0];
                const now = new Date();
                const locale = typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined;
                const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
                const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
                ctx.font = '200 96px system-ui, sans-serif';
                c.w = ctx.measureText(time).width;
                c.h = 130;
                c.x += c.vx * dt; c.y += c.vy * dt;
                if (c.x <= 10 || c.x + c.w >= W - 10) c.vx *= -1;
                if (c.y <= 10 || c.y + c.h >= H - 10) c.vy *= -1;
                ctx.fillStyle = '#fff'; ctx.textBaseline = 'top';
                ctx.shadowColor = rgba(acc, 0.7); ctx.shadowBlur = 24;
                ctx.fillText(time, c.x, c.y);
                ctx.shadowBlur = 0;
                ctx.font = '300 20px system-ui, sans-serif';
                ctx.fillStyle = 'rgba(255,255,255,0.7)';
                ctx.fillText(date, c.x + 4, c.y + 100);
            }
        };
        if (type === 'starfield' || type === 'matrix' || type === 'pipes') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
        this._raf = requestAnimationFrame(loop);

        const dismiss = () => this.hide();
        const onMove = (e) => {
            if (Date.now() - this._shownAt < 600) return;
            if (!this._startPt) { this._startPt = { x: e.clientX, y: e.clientY }; return; }
            if (Math.hypot(e.clientX - this._startPt.x, e.clientY - this._startPt.y) > 12) dismiss();
        };
        const onKey = (e) => { e.stopPropagation(); dismiss(); };
        this._onDismiss = { dismiss, onMove, onKey, resize };
        overlay.addEventListener('mousedown', dismiss);
        overlay.addEventListener('touchstart', dismiss, { passive: true });
        document.addEventListener('mousemove', onMove, true);
        document.addEventListener('keydown', onKey, true);
    },

    hide: function() {
        if (!this._overlay) return;
        cancelAnimationFrame(this._raf); this._raf = null;
        if (this._onDismiss) {
            document.removeEventListener('mousemove', this._onDismiss.onMove, true);
            document.removeEventListener('keydown', this._onDismiss.onKey, true);
            window.removeEventListener('resize', this._onDismiss.resize);
            this._onDismiss = null;
        }
        this._overlay.remove();
        this._overlay = null;
        if (typeof IdleLock !== 'undefined') IdleLock._touch();
    },

    _tick: function() {
        const min = this.getMinutes();
        if (!min || this._overlay) return;
        if (typeof IdleLock === 'undefined' || !IdleLock._desktopReady()) return;
        if (document.getElementById('lock-screen-overlay') || document.getElementById('switch-user-overlay')) return;
        if (IdleLock._busy()) return;
        if (Date.now() - IdleLock._last >= min * 60000) this.show();
    },

    start: function() {
        if (window.__BERKE_EMBED || this._timer) return;
        this._timer = setInterval(() => this._tick(), 5000);
    }
};

ScreenSaver.start();
