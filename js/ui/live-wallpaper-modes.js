const LiveWallpaperModes = (function () {
    const TAU = Math.PI * 2;
    const R = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const reg = {};
    const LIST = [];
    function add(id, icon, mode) { mode.id = id; reg[id] = mode; LIST.push({ id, icon }); }

    function hslRgb(h, s, l) {
        h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
        if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
        const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
        return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
    }

    add('waves', 'wave', {
        draw(ctx, E) {
            const n = clamp(Math.round(3 * E.d), 1, 9), t = E.t;
            ctx.lineWidth = 1.5;
            for (let i = 0; i < n; i++) {
                ctx.strokeStyle = E.tint(190, 100, 50, Math.max(0.04, 0.12 - i * 0.02) + (E.lvl || 0) * 0.15, i * 8);
                ctx.beginPath();
                for (let x = 0; x <= E.w + 12; x += 12) {
                    const y = E.h * 0.72 + Math.sin(x * 0.01 + t + i) * (18 + i * 12) * (1 + (E.lvl || 0) * 2.2);
                    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
        }
    });

    function dots(snow) {
        return {
            init(E) {
                this.p = [];
                for (let i = 0, n = E.n(snow ? 70 : 50); i < n; i++) {
                    this.p.push({ x: R(0, E.w), y: R(0, E.h), r: R(1, 3.5), s: R(0.3, 1.1) * 60, drift: R(-0.3, 0.3) * 60, ph: R(0, TAU) });
                }
            },
            draw(ctx, E, dt) {
                ctx.fillStyle = snow ? E.tint(0, 0, 100, 0.75) : E.tint(190, 100, 50, 0.45);
                for (const p of this.p) {
                    p.y += p.s * dt;
                    p.x += (p.drift + (snow ? Math.sin(E.t * 0.9 + p.ph) * 14 : 0)) * dt;
                    if (p.y > E.h + 5) { p.y = -5; p.x = R(0, E.w); }
                    if (p.x < -5) p.x = E.w + 5; else if (p.x > E.w + 5) p.x = -5;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
                }
            }
        };
    }
    add('particles', 'sparkles', dots(false));
    add('snow', 'snowflake', dots(true));

    add('matrix', 'matrix', {
        size: 14, trail: 14,
        init(E) {
            const cols = Math.ceil(E.w / this.size);
            this.head = Array.from({ length: cols }, () => R(-40, 0));
            this.spd = Array.from({ length: cols }, () => R(18, 38));
            this.last = new Array(cols).fill(-999);
            this.chars = Array.from({ length: cols }, () => []);
        },
        draw(ctx, E, dt) {
            const sz = this.size, rows = E.h / sz;
            ctx.font = sz + 'px monospace';
            const head = E.tint(140, 100, 82, 0.95), body = (a) => E.tint(140, 100, 50, a);
            for (let i = 0; i < this.head.length; i++) {
                this.head[i] += this.spd[i] * dt;
                const row = Math.floor(this.head[i]);
                if (row !== this.last[i]) {
                    this.last[i] = row;
                    const c = this.chars[i];
                    c.unshift(String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96)));
                    if (c.length > this.trail) c.length = this.trail;
                }
                const c = this.chars[i];
                for (let k = 0; k < c.length; k++) {
                    const y = (row - k) * sz;
                    if (y < -sz || y > E.h + sz) continue;
                    ctx.fillStyle = k === 0 ? head : body(0.75 * (1 - k / this.trail));
                    ctx.fillText(c[k], i * sz, y);
                }
                if (row - this.trail > rows && Math.random() < 0.025 * 60 * dt * E.d) { this.head[i] = R(-12, 0); this.chars[i].length = 0; this.last[i] = -999; }
            }
        }
    });

    add('aurora', 'aurora', {
        dim: 0.55, sky: true,
        init(E) {
            this.bands = [{ h: 150, off: 0, v: 0 }, { h: 172, off: 1.7, v: 12 }, { h: 285, off: 3.1, v: 40 }, { h: 205, off: 4.4, v: 22 }];
            this.stars = Array.from({ length: E.n(100) }, () => ({ x: R(0, E.w), y: R(0, E.h * 0.75), r: R(0.4, 1.3), p: R(0, TAU) }));
        },
        draw(ctx, E) {
            const w = E.w, h = E.h, t = E.t;
            for (const s of this.stars) {
                ctx.fillStyle = E.tint(215, 25, 95, 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.p)));
                ctx.fillRect(s.x, s.y, s.r, s.r);
            }
            ctx.globalCompositeOperation = 'lighter';
            const step = Math.max(6, Math.round(w / 200));
            this.bands.forEach((b, i) => {
                const base = h * (0.26 + i * 0.055);
                const top = (x) => base + Math.sin(x * 0.004 + t * 0.25 + b.off) * h * 0.07 + Math.sin(x * 0.011 - t * 0.4 + b.off * 2) * h * 0.03;
                const hgt = (x) => h * 0.24 * (1 + (E.lvl || 0) * 0.5) * (0.55 + 0.45 * Math.sin(x * 0.006 + t * 0.3 + b.off * 1.3));
                const g = ctx.createLinearGradient(0, base - h * 0.12, 0, base + h * 0.36);
                g.addColorStop(0, E.tint(b.h, 90, 58, 0, b.v));
                g.addColorStop(0.28, E.tint(b.h, 90, 58, 0.34, b.v));
                g.addColorStop(1, E.tint(b.h + 30, 90, 50, 0, b.v));
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, top(0));
                for (let x = step; x <= w + step; x += step) ctx.lineTo(x, top(x));
                for (let x = w + step; x >= 0; x -= step) ctx.lineTo(x, top(x) + hgt(x));
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = E.tint(b.h, 85, 62, 0.07, b.v);
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (let x = 0; x <= w; x += 5) {
                    const y0 = top(x), len = hgt(x) * (0.5 + 0.5 * Math.sin(x * 0.07 + t * 1.2 + b.off));
                    ctx.moveTo(x, y0); ctx.lineTo(x, y0 + len);
                }
                ctx.stroke();
            });
        }
    });

    add('stars', 'stars', {
        dim: 0.62, sky: true,
        init(E) {
            this.px = E.w * 0.5; this.py = E.h * 1.05;
            const maxR = Math.hypot(E.w * 0.5, E.h * 1.05);
            this.s = Array.from({ length: E.n(1000) }, () => ({
                a: R(0, TAU), r: Math.sqrt(Math.random()) * maxR, z: Math.random() < 0.07 ? R(1.8, 2.6) : R(0.9, 1.9),
                tw: R(0, TAU), ts: R(0.6, 3), warm: Math.random() < 0.22
            }));
            this.shoot = []; this.next = R(1, 3);
        },
        draw(ctx, E, dt) {
            const w = E.w, h = E.h, t = E.t, rot = t * 0.012;
            ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(-0.5);
            const mg = ctx.createLinearGradient(0, -h * 0.28, 0, h * 0.28);
            mg.addColorStop(0, E.tint(230, 40, 70, 0)); mg.addColorStop(0.5, E.tint(230, 40, 75, 0.07)); mg.addColorStop(1, E.tint(230, 40, 70, 0));
            ctx.fillStyle = mg; ctx.fillRect(-w, -h * 0.28, w * 2, h * 0.56); ctx.restore();
            for (const s of this.s) {
                const x = this.px + Math.cos(s.a + rot) * s.r, y = this.py + Math.sin(s.a + rot) * s.r;
                if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
                const al = Math.min(1, 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(s.tw + t * s.ts)) + (E.lvl || 0) * 0.35);
                ctx.fillStyle = s.warm ? E.tint(38, 70, 90, al, 18) : E.tint(215, 28, 94, al);
                if (s.z > 1.5) {
                    const [hh, ss, ll] = E.hsl(s.warm ? 38 : 215, s.warm ? 70 : 40, 85, s.warm ? 18 : 0);
                    ctx.globalAlpha = al * 0.6; const sp = E.sprite(hh, ss, ll), z = 22 * s.z;
                    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sp, x - z / 2, y - z / 2, z, z);
                    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
                }
                ctx.fillRect(x - s.z * 0.5, y - s.z * 0.5, s.z, s.z);
            }
            this.next -= dt;
            if (this.next <= 0) {
                const dir = Math.random() < 0.5 ? -1 : 1;
                this.shoot.push({ x: R(w * 0.15, w * 0.9), y: R(0, h * 0.4), vx: dir * R(500, 900), vy: R(220, 420), age: 0, max: R(0.7, 1.2) });
                this.next = R(2, 7) / clamp(E.d, 0.3, 3);
            }
            ctx.lineCap = 'round';
            for (let i = this.shoot.length - 1; i >= 0; i--) {
                const s = this.shoot[i]; s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
                const k = s.age / s.max; if (k >= 1) { this.shoot.splice(i, 1); continue; }
                const al = Math.sin(k * Math.PI), len = 0.12, tx = s.x - s.vx * len, ty = s.y - s.vy * len;
                const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
                g.addColorStop(0, E.tint(200, 30, 98, al)); g.addColorStop(1, E.tint(210, 60, 80, 0));
                ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
            }
        }
    });

    add('rain', 'rain', {
        dim: 0.4, sky: true,
        init(E) {
            this.d = Array.from({ length: E.n(240) }, () => this.mk(E, true));
            this.sp = []; this.flash = 0; this.bolt = null; this.nextBolt = R(6, 14);
        },
        mk(E, first) {
            const z = R(0.35, 1);
            return { x: R(-120, E.w + 120), y: first ? R(-E.h, E.h) : -R(0, 220), z, gy: R(E.h * 0.55, E.h - 3) };
        },
        draw(ctx, E, dt) {
            const w = E.w, h = E.h, wind = -0.2;
            const buckets = [[], [], []];
            for (const d of this.d) {
                const v = 650 + 800 * d.z;
                d.y += v * dt; d.x += v * wind * dt;
                if (d.y >= d.gy) {
                    if (this.sp.length < 160) this.sp.push({ x: d.x, y: d.gy, r: 0, z: d.z });
                    Object.assign(d, this.mk(E, false));
                    continue;
                }
                buckets[d.z < 0.6 ? 0 : d.z < 0.82 ? 1 : 2].push(d);
            }
            const al = [0.22, 0.34, 0.5];
            ctx.lineCap = 'round';
            buckets.forEach((arr, bi) => {
                if (!arr.length) return;
                ctx.strokeStyle = E.tint(205, 45, 82, al[bi]); ctx.lineWidth = 0.8 + bi * 0.45;
                ctx.beginPath();
                for (const d of arr) { const L = 10 + 20 * d.z; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - wind * L * 1.2, d.y - L); }
                ctx.stroke();
            });
            ctx.lineWidth = 1;
            for (let i = this.sp.length - 1; i >= 0; i--) {
                const s = this.sp[i]; s.r += (30 + 40 * s.z) * dt;
                const m = 7 + 12 * s.z; if (s.r > m) { this.sp.splice(i, 1); continue; }
                ctx.strokeStyle = E.tint(205, 45, 85, 0.42 * (1 - s.r / m));
                ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.35, 0, 0, TAU); ctx.stroke();
            }
            this.nextBolt -= dt;
            if (E.beat && E.bass > 0.6 && Math.random() < 0.18) this.nextBolt = 0;
            if (this.nextBolt <= 0) {
                this.nextBolt = R(10, 26); this.flash = 1;
                const pts = []; let x = R(w * 0.1, w * 0.9), y = 0;
                while (y < h * R(0.45, 0.7)) { pts.push([x, y]); x += R(-40, 40); y += R(18, 44); }
                this.bolt = pts;
            }
            if (this.flash > 0.01) {
                ctx.fillStyle = 'rgba(210,225,255,' + (this.flash * 0.2).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
                if (this.bolt) {
                    ctx.strokeStyle = 'rgba(235,242,255,' + this.flash.toFixed(3) + ')'; ctx.lineWidth = 2.2; ctx.beginPath();
                    this.bolt.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
                }
                this.flash *= Math.exp(-dt * 4.5);
            }
        }
    });

    add('fireflies', 'firefly', {
        dim: 0.5, sky: true, interactive: true,
        init(E) {
            this.f = Array.from({ length: E.n(48) }, () => ({ x: R(0, E.w), y: R(E.h * 0.15, E.h), a: R(0, TAU), v: R(16, 40), ph: R(0, TAU), sp: R(0.8, 2.2), sz: R(0.7, 1.4) }));
        },
        draw(ctx, E, dt) {
            const t = E.t; ctx.globalCompositeOperation = 'lighter';
            const [h, s, l] = E.hsl(62, 95, 62, 0), sp = E.sprite(h, s, l);
            for (const f of this.f) {
                f.a += (Math.sin(t * 0.7 + f.ph) + Math.sin(t * 1.3 + f.ph * 2)) * 1.1 * dt;
                if (E.pActive) {
                    const dx = E.px - f.x, dy = E.py - f.y, dist = Math.hypot(dx, dy);
                    if (dist < 220 && dist > 4) {
                        let da = Math.atan2(dy, dx) - f.a; da = Math.atan2(Math.sin(da), Math.cos(da));
                        f.a += da * 1.8 * dt;
                    }
                }
                f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
                if (f.x < -20) f.x = E.w + 20; else if (f.x > E.w + 20) f.x = -20;
                if (f.y < -20) f.y = E.h + 20; else if (f.y > E.h + 20) f.y = -20;
                const k = 0.5 + 0.5 * Math.sin(t * f.sp + f.ph), fl = k * k;
                const z = 46 * f.sz * (0.6 + 0.4 * fl) * (1 + (E.lvl || 0) * 0.9);
                ctx.globalAlpha = 0.25 + 0.75 * fl; ctx.drawImage(sp, f.x - z / 2, f.y - z / 2, z, z);
                ctx.globalAlpha = 0.5 + 0.5 * fl; ctx.fillStyle = E.tint(60, 100, 88, 1);
                ctx.fillRect(f.x - 1, f.y - 1, 2, 2);
            }
            ctx.globalAlpha = 1;
        }
    });

    add('bubbles', 'bubbles', {
        dim: 0.28, interactive: true,
        init(E) {
            this.b = Array.from({ length: E.n(38) }, () => this.mk(E, true));
        },
        mk(E, first) {
            const r = R(5, 36);
            return { x: R(0, E.w), y: first ? R(0, E.h) : E.h + r + R(0, 120), r, vy: R(24, 64) * (r < 14 ? 1.5 : 1), ph: R(0, TAU) };
        },
        draw(ctx, E, dt) {
            const t = E.t, edge = E.tint(190, 80, 85, 0.38), fill = E.tint(190, 80, 80, 0.06), hi = E.tint(190, 40, 98, 0.55);
            ctx.lineWidth = 1.3;
            for (const b of this.b) {
                b.y -= b.vy * dt; b.x += Math.sin(t * 0.9 + b.ph) * 14 * dt;
                if (E.pActive) {
                    const dx = b.x - E.px, dy = b.y - E.py, d = Math.hypot(dx, dy), lim = b.r + 90;
                    if (d < lim && d > 1) { const f = (1 - d / lim) * 140 * dt; b.x += dx / d * f; b.y += dy / d * f; }
                }
                if (b.y < -b.r * 2) Object.assign(b, this.mk(E, false));
                ctx.globalAlpha = clamp(b.y / (E.h * 0.15), 0.25, 1);
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU);
                ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.stroke();
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.72, Math.PI * 1.1, Math.PI * 1.45);
                ctx.strokeStyle = hi; ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
    });

    add('lava', 'lava', {
        dim: 0.62,
        init(E) {
            const m = Math.min(E.w, E.h);
            this.b = Array.from({ length: E.n(7) }, (_, i) => ({ x: R(0, E.w), y: R(0, E.h), r: R(0.13, 0.24) * m, vx: R(-26, 26), vy: R(-22, 22), ph: R(0, TAU), i }));
        },
        draw(ctx, E, dt) {
            const t = E.t; ctx.globalCompositeOperation = 'lighter';
            for (const b of this.b) {
                b.x += (b.vx + Math.sin(t * 0.3 + b.ph) * 18) * dt; b.y += (b.vy + Math.cos(t * 0.25 + b.ph) * 18) * dt;
                if (b.x < 0 || b.x > E.w) b.vx = -b.vx; if (b.y < 0 || b.y > E.h) b.vy = -b.vy;
                b.x = clamp(b.x, -b.r * 0.4, E.w + b.r * 0.4); b.y = clamp(b.y, -b.r * 0.4, E.h + b.r * 0.4);
                const r = b.r * (1 + 0.12 * Math.sin(t * 0.8 + b.ph) + (E.lvl || 0) * 0.45);
                const [h, s, l] = E.hsl(345 + b.i * 28, 95, 52, b.i * 12 - 30);
                ctx.globalAlpha = 0.6; const sp = E.sprite(h, s, l);
                ctx.drawImage(sp, b.x - r * 1.6, b.y - r * 1.6, r * 3.2, r * 3.2);
            }
            ctx.globalAlpha = 1;
        }
    });

    add('synthwave', 'synthwave', {
        init(E) {
            const n = 40; this.m1 = []; this.m2 = [];
            for (let i = 0; i <= n; i++) {
                const k = i / n;
                this.m1.push(R(0.4, 1) * (0.35 + 0.65 * Math.abs(Math.sin(k * 7))));
                this.m2.push(R(0.3, 1) * (0.3 + 0.7 * Math.abs(Math.sin(k * 11 + 1))));
            }
        },
        draw(ctx, E) {
            const w = E.w, h = E.h, t = E.t, hor = h * 0.58, cx = w / 2;
            let g = ctx.createLinearGradient(0, 0, 0, hor);
            g.addColorStop(0, E.tint(262, 75, 8, 1, -20)); g.addColorStop(0.55, E.tint(285, 75, 20, 1, 0)); g.addColorStop(1, E.tint(325, 85, 40, 1, 20));
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, hor);
            const r = Math.min(w, h) * 0.2 * (1 + (E.lvl || 0) * 0.14), sy = hor - r * 0.45;
            ctx.save(); ctx.beginPath(); ctx.arc(cx, sy, r, 0, TAU); ctx.clip();
            g = ctx.createLinearGradient(0, sy - r, 0, sy + r);
            g.addColorStop(0, E.tint(48, 100, 62, 1, 10)); g.addColorStop(0.5, E.tint(330, 95, 58, 1, 0)); g.addColorStop(1, E.tint(300, 90, 48, 1, -10));
            ctx.fillStyle = g; ctx.fillRect(cx - r, sy - r, r * 2, r * 2);
            const bands = 9, gapC = E.tint(285, 75, 16, 1, 0);
            ctx.fillStyle = gapC;
            for (let j = 0; j < bands; j++) {
                const k = (j + (t * 0.18) % 1) / bands, y = sy - r + r * 2 * (0.42 + 0.58 * k), th = r * 0.02 + r * 0.1 * k;
                if (y < hor + 2) ctx.fillRect(cx - r, y, r * 2, th);
            }
            ctx.restore();
            const drawM = (arr, amp, col, edge) => {
                ctx.beginPath(); ctx.moveTo(0, hor);
                arr.forEach((v, i) => ctx.lineTo(w * i / (arr.length - 1), hor - v * amp));
                ctx.lineTo(w, hor); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
                ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.stroke();
            };
            drawM(this.m2, h * 0.11, E.tint(275, 70, 9, 1), E.tint(300, 95, 55, 0.7, 0));
            drawM(this.m1, h * 0.075, E.tint(270, 70, 6, 1), E.tint(190, 100, 55, 0.8, 90));
            g = ctx.createLinearGradient(0, hor, 0, h);
            g.addColorStop(0, E.tint(285, 80, 14, 1)); g.addColorStop(1, E.tint(270, 80, 4, 1));
            ctx.fillStyle = g; ctx.fillRect(0, hor, w, h - hor);
            ctx.lineCap = 'butt';
            for (let pass = 0; pass < 2; pass++) {
                ctx.lineWidth = pass ? 1.2 : 4; ctx.strokeStyle = E.tint(300, 100, pass ? 70 : 50, pass ? 0.9 : 0.16, 0);
                ctx.beginPath();
                for (let i = -14; i <= 14; i++) { ctx.moveTo(cx, hor); ctx.lineTo(cx + i * w * 0.115, h + 2); }
                const N = 15, off = (t * 0.45) % 1;
                for (let k = 0; k < N; k++) {
                    const p = (k + off) / N, y = hor + (h - hor) * Math.pow(p, 2.4);
                    ctx.moveTo(0, y); ctx.lineTo(w, y);
                }
                ctx.stroke();
            }
        }
    });

    add('fireworks', 'fireworks', {
        dim: 0.58, sky: true, interactive: true,
        init(E) { this.r = []; this.p = []; this.next = 0.4; },
        launch(E, tx, ty) {
            this.r.push({ x: tx != null ? tx : R(E.w * 0.12, E.w * 0.88), y: E.h + 6, ty: ty != null ? ty : R(E.h * 0.14, E.h * 0.46), v: R(0.8, 1.1) * E.h * 0.9, hue: R(0, 360), tr: [] });
        },
        boom(E, x, y, hue) {
            if (this.p.length > 1500) return;
            const n = Math.round(R(70, 120) * clamp(E.d, 0.4, 1.6)), kind = Math.random(), col2 = (hue + R(40, 160)) % 360;
            for (let i = 0; i < n; i++) {
                const a = (i / n) * TAU + R(-0.05, 0.05);
                let sp = kind < 0.4 ? R(40, 280) : kind < 0.75 ? 250 : (i % 2 ? 140 : 280);
                sp *= R(0.9, 1.05);
                const hh = kind > 0.75 && i % 2 ? col2 : hue + R(-10, 10);
                this.p.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, max: R(1.1, 2), col: E.tint(hh, 100, 62, 1, R(-20, 20)) });
            }
        },
        draw(ctx, E, dt) {
            ctx.globalCompositeOperation = 'lighter';
            this.next -= dt;
            if (this.next <= 0 && this.r.length < 4) { this.launch(E); this.next = R(0.6, 1.6) / clamp(E.d, 0.3, 3); }
            if (E.beat && this.r.length < 5) this.launch(E);
            let c; while ((c = E.takeClick())) this.boom(E, c.x, c.y, R(0, 360));
            for (let i = this.r.length - 1; i >= 0; i--) {
                const k = this.r[i]; k.y -= k.v * dt; k.v *= Math.exp(-dt * 0.55);
                k.tr.push(k.x, k.y); if (k.tr.length > 18) k.tr.splice(0, 2);
                ctx.strokeStyle = E.tint(45, 80, 78, 0.8); ctx.lineWidth = 2; ctx.beginPath();
                for (let j = 0; j < k.tr.length; j += 2) (j ? ctx.lineTo(k.tr[j], k.tr[j + 1]) : ctx.moveTo(k.tr[j], k.tr[j + 1]));
                ctx.stroke();
                if (k.y <= k.ty || k.v < 40) { this.boom(E, k.x, k.y, k.hue); this.r.splice(i, 1); }
            }
            const drag = Math.pow(0.5, dt * 1.6);
            for (let i = this.p.length - 1; i >= 0; i--) {
                const p = this.p[i]; p.age += dt;
                if (p.age >= p.max) { this.p.splice(i, 1); continue; }
                p.vx *= drag; p.vy = p.vy * drag + 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                const k = 1 - p.age / p.max; ctx.globalAlpha = k * k; ctx.fillStyle = p.col;
                const s = 1.4 + 1.8 * k; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
            }
            ctx.globalAlpha = 1;
        }
    });

    add('sakura', 'sakura', {
        init(E) {
            this.p = Array.from({ length: E.n(42) }, () => ({ x: R(0, E.w), y: R(-E.h, E.h), s: R(34, 75), z: R(7, 14), rot: R(0, TAU), rs: R(-1.4, 1.4), ph: R(0, TAU), sw: R(18, 50) }));
        },
        draw(ctx, E, dt) {
            const t = E.t, c1 = E.tint(340, 78, 86, 0.85), c2 = E.tint(335, 70, 94, 0.9);
            for (const p of this.p) {
                p.y += p.s * dt; p.x += (Math.sin(t * 0.7 + p.ph) * p.sw + 16) * dt; p.rot += p.rs * dt;
                if (p.y > E.h + 20) { p.y = -20; p.x = R(-40, E.w); }
                if (p.x > E.w + 30) p.x = -30;
                const flip = 0.25 + 0.75 * Math.abs(Math.cos(t * 1.4 + p.ph)), z = p.z;
                ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(flip, 1);
                ctx.beginPath(); ctx.moveTo(0, -z);
                ctx.bezierCurveTo(z * 0.95, -z * 0.7, z * 0.85, z * 0.55, 0, z);
                ctx.bezierCurveTo(-z * 0.85, z * 0.55, -z * 0.95, -z * 0.7, 0, -z);
                ctx.fillStyle = c1; ctx.fill();
                ctx.beginPath(); ctx.moveTo(0, -z * 0.5); ctx.quadraticCurveTo(z * 0.3, 0, 0, z * 0.7); ctx.strokeStyle = c2; ctx.lineWidth = 1; ctx.stroke();
                ctx.restore();
            }
        }
    });

    add('bats', 'bat', {
        dim: 0,
        init(E) {
            this.b = Array.from({ length: E.n(9) }, () => ({ x: R(-100, E.w), y: R(30, E.h * 0.65), s: R(9, 20), v: R(50, 130), ph: R(0, TAU), fr: R(7, 12), wob: R(14, 40) }));
        },
        draw(ctx, E, dt) {
            const t = E.t; ctx.fillStyle = E.tint(270, 45, 9, 0.92);
            for (const b of this.b) {
                b.x += b.v * dt; b.ph += dt * b.fr;
                const y = b.y + Math.sin(t * 0.9 + b.x * 0.01) * b.wob;
                if (b.x > E.w + 80) { b.x = -80; b.y = R(30, E.h * 0.65); }
                const f = Math.sin(b.ph) * 0.65, s = b.s;
                ctx.save(); ctx.translate(b.x, y);
                ctx.beginPath(); ctx.moveTo(0, -s * 0.15);
                ctx.quadraticCurveTo(-s * 0.6, -s * (0.9 + f), -s * 1.9, -s * 0.2 + f * s * 0.4);
                ctx.quadraticCurveTo(-s * 1.4, s * 0.1, -s * 1.1, s * 0.45);
                ctx.quadraticCurveTo(-s * 0.7, s * 0.1, -s * 0.35, s * 0.45);
                ctx.quadraticCurveTo(-s * 0.1, s * 0.2, 0, s * 0.6);
                ctx.quadraticCurveTo(s * 0.1, s * 0.2, s * 0.35, s * 0.45);
                ctx.quadraticCurveTo(s * 0.7, s * 0.1, s * 1.1, s * 0.45);
                ctx.quadraticCurveTo(s * 1.4, s * 0.1, s * 1.9, -s * 0.2 + f * s * 0.4);
                ctx.quadraticCurveTo(s * 0.6, -s * (0.9 + f), 0, -s * 0.15);
                ctx.closePath(); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-s * 0.22, -s * 0.2); ctx.lineTo(-s * 0.15, -s * 0.55); ctx.lineTo(0, -s * 0.28); ctx.lineTo(s * 0.15, -s * 0.55); ctx.lineTo(s * 0.22, -s * 0.2); ctx.fill();
                ctx.restore();
            }
        }
    });

    add('embers', 'ember', {
        dim: 0,
        init(E) {
            this.e = Array.from({ length: E.n(70) }, () => this.mkE(E, true));
            this.l = Array.from({ length: E.n(16) }, () => ({ x: R(0, E.w), y: R(-E.h, E.h), s: R(8, 15), v: R(34, 70), ph: R(0, TAU), r: R(0, TAU), rs: R(-1.8, 1.8), c: Math.random() < 0.5 ? 0 : 1 }));
        },
        mkE(E, first) { return { x: R(0, E.w), y: first ? R(0, E.h) : E.h + 10, s: R(1.2, 3.4), v: R(40, 120), ph: R(0, TAU), a: R(0.5, 1) }; },
        draw(ctx, E, dt) {
            const t = E.t;
            ctx.globalCompositeOperation = 'lighter';
            const [h, s, l] = E.hsl(22, 100, 56, 0), sp = E.sprite(h, s, l);
            for (let i = 0; i < this.e.length; i++) {
                const p = this.e[i]; p.y -= p.v * dt; p.x += Math.sin(t * 1.4 + p.ph) * 22 * dt; p.a -= dt * 0.12;
                if (p.y < -10 || p.a <= 0) { this.e[i] = this.mkE(E, false); continue; }
                const z = 14 * p.s; ctx.globalAlpha = Math.max(0, p.a) * 0.9; ctx.drawImage(sp, p.x - z / 2, p.y - z / 2, z, z);
            }
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
            for (const p of this.l) {
                p.y += p.v * dt; p.x += Math.sin(t * 0.8 + p.ph) * 38 * dt; p.r += p.rs * dt;
                if (p.y > E.h + 24) { p.y = -24; p.x = R(0, E.w); }
                ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 1.6 + p.ph)));
                ctx.fillStyle = p.c ? E.tint(8, 85, 42, 0.92) : E.tint(22, 90, 52, 0.92); ctx.beginPath();
                for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? p.s * 0.45 : p.s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
                ctx.closePath(); ctx.fill(); ctx.restore();
            }
        }
    });

    add('warp', 'warp', {
        dim: 0.72, sky: true, interactive: true,
        init(E) { this.s = Array.from({ length: E.n(300) }, () => ({ x: R(-1, 1), y: R(-1, 1), z: R(0.05, 1) })); this.ox = 0; this.oy = 0; },
        draw(ctx, E, dt) {
            const w = E.w, h = E.h;
            const tx = E.pActive ? (E.px - w / 2) * 0.18 : 0, ty = E.pActive ? (E.py - h / 2) * 0.18 : 0;
            this.ox += (tx - this.ox) * Math.min(1, dt * 3); this.oy += (ty - this.oy) * Math.min(1, dt * 3);
            const cx = w / 2 + this.ox, cy = h / 2 + this.oy, sc = Math.max(w, h) * 0.5, v = 0.42 * (1 + (E.lvl || 0) * 2);
            ctx.lineCap = 'round';
            for (const s of this.s) {
                const pz = s.z; s.z -= v * dt;
                if (s.z <= 0.02) { s.x = R(-1, 1); s.y = R(-1, 1); s.z = 1; continue; }
                const x = cx + s.x / s.z * sc * 0.5, y = cy + s.y / s.z * sc * 0.5;
                if (x < -50 || x > w + 50 || y < -50 || y > h + 50) { s.x = R(-1, 1); s.y = R(-1, 1); s.z = 1; continue; }
                const bz = s.z + v * 0.045, px = cx + s.x / bz * sc * 0.5, py = cy + s.y / bz * sc * 0.5;
                const k = 1 - s.z;
                ctx.strokeStyle = E.tint(210 + k * 20, 45, 70 + 28 * k, clamp(k * 1.3, 0.05, 1), k * 30);
                ctx.lineWidth = 0.6 + 2.2 * k; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
            }
        }
    });

    add('constellation', 'network', {
        interactive: true,
        init(E) { this.n = Array.from({ length: E.n(72) }, () => ({ x: R(0, E.w), y: R(0, E.h), vx: R(-22, 22), vy: R(-22, 22) })); },
        draw(ctx, E, dt) {
            const link = clamp(E.w / 11, 110, 175) * (1 + (E.lvl || 0) * 0.4), n = this.n;
            for (const a of n) {
                a.x += a.vx * dt; a.y += a.vy * dt;
                if (a.x < 0 || a.x > E.w) a.vx = -a.vx; if (a.y < 0 || a.y > E.h) a.vy = -a.vy;
            }
            const pts = E.pActive ? n.concat([{ x: E.px, y: E.py, big: true }]) : n;
            const bk = [[], [], [], []];
            for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
                const a = pts[i], b = pts[j], lim = (a.big || b.big) ? link * 1.5 : link, dx = a.x - b.x, dy = a.y - b.y;
                if (Math.abs(dx) > lim || Math.abs(dy) > lim) continue;
                const d = Math.hypot(dx, dy); if (d >= lim) continue;
                bk[Math.min(3, Math.floor((1 - d / lim) * 4))].push(a.x, a.y, b.x, b.y);
            }
            ctx.lineWidth = 1;
            bk.forEach((arr, bi) => {
                if (!arr.length) return;
                ctx.strokeStyle = E.tint(190, 70, 68, 0.08 + bi * 0.1); ctx.beginPath();
                for (let k = 0; k < arr.length; k += 4) { ctx.moveTo(arr[k], arr[k + 1]); ctx.lineTo(arr[k + 2], arr[k + 3]); }
                ctx.stroke();
            });
            ctx.fillStyle = E.tint(190, 80, 78, 0.85);
            for (const a of n) { ctx.beginPath(); ctx.arc(a.x, a.y, 1.9, 0, TAU); ctx.fill(); }
        }
    });

    add('ripples', 'ripple', {
        dim: 0.36, interactive: true,
        init(E) { this.r = []; this.next = 0.2; this.lx = -999; this.ly = -999; this.lt = 0; },
        spawn(E, x, y, big) { if (this.r.length < 60) this.r.push({ x, y, r: 0, max: big ? R(220, 340) : R(90, 190), sp: big ? R(130, 170) : R(70, 110) }); },
        draw(ctx, E, dt) {
            this.next -= dt;
            if (this.next <= 0) { this.spawn(E, R(0, E.w), R(0, E.h), false); this.next = R(0.35, 1.1) / clamp(E.d, 0.3, 3); }
            if (E.pActive && E.t - this.lt > 0.18 && Math.hypot(E.px - this.lx, E.py - this.ly) > 46) { this.spawn(E, E.px, E.py, false); this.lx = E.px; this.ly = E.py; this.lt = E.t; }
            if (E.beat) this.spawn(E, R(0, E.w), R(0, E.h), true);
            let c; while ((c = E.takeClick())) this.spawn(E, c.x, c.y, true);
            ctx.lineWidth = 1.6;
            for (let i = this.r.length - 1; i >= 0; i--) {
                const q = this.r[i]; q.r += q.sp * dt; if (q.r > q.max) { this.r.splice(i, 1); continue; }
                const k = 1 - q.r / q.max;
                [0, 16, 32].forEach((o, ri) => {
                    const rr = q.r - o; if (rr <= 0) return;
                    ctx.strokeStyle = E.tint(195, 70, 76, k * [0.55, 0.32, 0.16][ri]);
                    ctx.beginPath(); ctx.ellipse(q.x, q.y, rr, rr * 0.58, 0, 0, TAU); ctx.stroke();
                });
            }
        }
    });

    add('flowfield', 'flow', {
        clear: false,
        init(E) {
            this.p = Array.from({ length: E.n(650) }, () => ({ x: R(0, E.w), y: R(0, E.h), age: R(0, 6) }));
        },
        draw(ctx, E, dt) {
            const w = E.w, h = E.h, t = E.t;
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0,0,0,' + clamp(dt * 2.4, 0.01, 1).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            const B = 6, segs = Array.from({ length: B }, () => []);
            for (const p of this.p) {
                const a = (Math.sin(p.x * 0.0042 + t * 0.3) + Math.cos(p.y * 0.0047 - t * 0.22) + Math.sin((p.x + p.y) * 0.003 + t * 0.15)) * 1.7;
                const nx = p.x + Math.cos(a) * 85 * dt * (1 + (E.lvl || 0)), ny = p.y + Math.sin(a) * 85 * dt * (1 + (E.lvl || 0));
                const bi = Math.floor((((a % TAU) + TAU) % TAU) / TAU * B);
                segs[bi].push(p.x, p.y, nx, ny);
                p.x = nx; p.y = ny; p.age += dt;
                if (p.age > 7 || nx < -5 || nx > w + 5 || ny < -5 || ny > h + 5) { p.x = R(0, w); p.y = R(0, h); p.age = 0; }
            }
            ctx.lineWidth = 1.5; ctx.lineCap = 'round';
            segs.forEach((arr, bi) => {
                if (!arr.length) return;
                ctx.strokeStyle = E.tint(180 + bi * 28, 85, 62, 0.8, bi * 14 - 35); ctx.beginPath();
                for (let k = 0; k < arr.length; k += 4) { ctx.moveTo(arr[k], arr[k + 1]); ctx.lineTo(arr[k + 2], arr[k + 3]); }
                ctx.stroke();
            });
        }
    });

    add('plasma', 'plasma', {
        init(E) {
            const cw = clamp(Math.round(100 * E.d) + 50, 70, 260), ch = Math.max(40, Math.round(cw * E.h / E.w));
            this.cw = cw; this.ch = ch; this.c = document.createElement('canvas'); this.c.width = cw; this.c.height = ch;
            this.x = this.c.getContext('2d'); this.img = this.x.createImageData(cw, ch);
        },
        draw(ctx, E) {
            const t = E.t * 0.55, cw = this.cw, ch = this.ch, d = this.img.data;
            const [bh, bs] = E.hsl(255, 85, 50, 0), lut = [];
            for (let i = 0; i < 256; i++) lut.push(hslRgb(bh + (i / 255) * 110, bs, 28 + 30 * Math.sin((i / 255) * Math.PI)));
            const mx = cw * 0.5 + Math.sin(t * 0.7) * cw * 0.3, my = ch * 0.5 + Math.cos(t * 0.5) * ch * 0.3;
            for (let y = 0, o = 0; y < ch; y++) for (let x = 0; x < cw; x++, o += 4) {
                const v = Math.sin(x * 0.09 + t) + Math.sin(y * 0.12 - t * 1.3) + Math.sin((x + y) * 0.055 + t * 0.7) + Math.sin(Math.hypot(x - mx, y - my) * 0.13 - t * 1.1);
                const c = lut[clamp(Math.round((v + 4) / 8 * 255), 0, 255)];
                d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 235;
            }
            this.x.putImageData(this.img, 0, 0);
            ctx.imageSmoothingEnabled = true; ctx.drawImage(this.c, 0, 0, E.w, E.h);
        }
    });

    add('spirograph', 'spiral', {
        dim: 0.45,
        init() { this.cfg = [[7, 20], [5, 13], [3, 11]]; },
        draw(ctx, E) {
            const t = E.t, cx = E.w / 2, cy = E.h / 2, base = Math.min(E.w, E.h) * 0.4 * (1 + (E.lvl || 0) * 0.25);
            ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1.3 + (E.lvl || 0) * 2; ctx.lineJoin = 'round';
            this.cfg.forEach(([p, q], k) => {
                const Rr = base * (1 - k * 0.14), r = Rr * p / q, dd = r * (0.75 + 0.3 * Math.sin(t * 0.22 + k * 1.7));
                const rot = t * 0.13 * (k % 2 ? -1 : 1), ratio = (Rr - r) / r, steps = 1100, maxT = TAU * p;
                ctx.strokeStyle = E.tint(190 + k * 55, 90, 62, 0.55, k * 40 - 30); ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const th = maxT * i / steps;
                    const x = (Rr - r) * Math.cos(th) + dd * Math.cos(ratio * th), y = (Rr - r) * Math.sin(th) - dd * Math.sin(ratio * th);
                    const rx = x * Math.cos(rot) - y * Math.sin(rot), ry = x * Math.sin(rot) + y * Math.cos(rot);
                    if (i) ctx.lineTo(cx + rx, cy + ry); else ctx.moveTo(cx + rx, cy + ry);
                }
                ctx.stroke();
            });
        }
    });


    add('meteors', 'meteor', {
        dim: 0.45, sky: true,
        init(E) {
            this.bg = Array.from({ length: E.n(110) }, () => ({ x: R(0, E.w), y: R(0, E.h), r: R(0.4, 1.3), ph: R(0, TAU), s: R(0.6, 2) }));
            this.m = []; this.next = 0.4;
        },
        spawn(E, big) {
            const ang = R(0.5, 0.95), sp = R(520, 1000) * (big ? 1.25 : 1);
            this.m.push({ x: R(-E.w * 0.1, E.w * 1.0), y: -30, vx: Math.cos(ang) * -sp, vy: Math.sin(ang) * sp, len: R(110, 260) * (big ? 1.4 : 1), life: 0, hue: R(190, 230) });
        },
        draw(ctx, E, dt) {
            for (const s of this.bg) {
                const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(E.t * s.s + s.ph));
                ctx.fillStyle = E.tint(210, 40, 90, a); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
            }
            this.next -= dt;
            if (this.next <= 0) { this.spawn(E, false); this.next = R(0.25, 1.1) / Math.max(0.3, E.d) / (1 + (E.lvl || 0) * 2); }
            if (E.beat) this.spawn(E, true);
            const c = E.takeClick(); if (c) { this.spawn(E, true); this.m[this.m.length - 1].x = c.x + 200; this.m[this.m.length - 1].y = c.y - 200; }
            ctx.lineCap = 'round';
            for (let i = this.m.length - 1; i >= 0; i--) {
                const m = this.m[i]; m.x += m.vx * dt; m.y += m.vy * dt; m.life += dt;
                if (m.y > E.h + 60 || m.x < -300) { this.m.splice(i, 1); continue; }
                const n = Math.hypot(m.vx, m.vy), tx = m.x - m.vx / n * m.len, ty = m.y - m.vy / n * m.len;
                const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
                g.addColorStop(0, E.tint(m.hue, 90, 92, 0.95, 0)); g.addColorStop(0.25, E.tint(m.hue, 90, 70, 0.4, 0)); g.addColorStop(1, E.tint(m.hue, 90, 60, 0, 0));
                ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
                ctx.drawImage(E.sprite(...E.hsl(m.hue, 90, 85)), m.x - 14, m.y - 14, 28, 28);
            }
        },
        interactive: true
    });

    add('neonrain', 'city', {
        dim: 0.5, sky: true,
        init(E) {
            this.b = []; let x = -10;
            while (x < E.w) { const w = R(40, 110), h = R(E.h * 0.18, E.h * 0.62); this.b.push({ x, w, h, hue: [320, 190, 270, 28][Math.floor(R(0, 4))], win: Math.random() }); x += w + R(2, 14); }
            this.d = Array.from({ length: E.n(170) }, () => ({ x: R(0, E.w), y: R(-E.h, E.h), z: R(0.4, 1) }));
            this.pud = [];
        },
        draw(ctx, E, dt) {
            const w = E.w, h = E.h, gy = h * 0.88, boost = 1 + (E.lvl || 0) * 0.8;
            for (const b of this.b) {
                ctx.fillStyle = E.tint(b.hue, 40, 8, 0.85, 0); ctx.fillRect(b.x, gy - b.h, b.w, b.h);
                ctx.fillStyle = E.tint(b.hue, 100, 60, 0.7 * boost > 1 ? 1 : 0.7 * boost, 0); ctx.fillRect(b.x, gy - b.h, b.w, 2);
                for (let wy = gy - b.h + 10; wy < gy - 8; wy += 14) for (let wx = b.x + 6; wx < b.x + b.w - 6; wx += 12) {
                    const k = Math.sin(wx * 12.9898 + wy * 78.233 + b.win * 43758) * 43758.5453; const f = k - Math.floor(k);
                    if (f > 0.62) { ctx.fillStyle = E.tint(b.hue + 20, 90, 70, 0.14 + 0.2 * f * boost * 0.5, 0); ctx.fillRect(wx, wy, 5, 7); }
                }
                const gr = ctx.createLinearGradient(0, gy, 0, h); gr.addColorStop(0, E.tint(b.hue, 100, 55, 0.22, 0)); gr.addColorStop(1, E.tint(b.hue, 100, 55, 0, 0));
                ctx.fillStyle = gr; ctx.fillRect(b.x, gy, b.w, h - gy);
            }
            ctx.lineCap = 'round'; ctx.strokeStyle = E.tint(200, 60, 85, 0.3); ctx.lineWidth = 1; ctx.beginPath();
            for (const d of this.d) {
                const v = 700 + 700 * d.z; d.y += v * dt; d.x -= v * 0.08 * dt;
                if (d.y > gy + (h - gy) * d.z) { if (this.pud.length < 80) this.pud.push({ x: d.x, y: gy + (h - gy) * d.z, r: 0 }); d.y = -R(0, 200); d.x = R(0, w + 100); }
                const L = 10 + 18 * d.z; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + L * 0.08, d.y - L);
            }
            ctx.stroke();
            for (let i = this.pud.length - 1; i >= 0; i--) {
                const p = this.pud[i]; p.r += 40 * dt; if (p.r > 16) { this.pud.splice(i, 1); continue; }
                ctx.strokeStyle = E.tint(190, 90, 75, 0.35 * (1 - p.r / 16)); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.3, 0, 0, TAU); ctx.stroke();
            }
        }
    });

    add('ocean', 'ocean', {
        dim: 0.35, sky: true,
        init(E) { this.st = Array.from({ length: E.n(90) }, () => ({ x: R(0, E.w), y: R(0, E.h * 0.45), r: R(0.4, 1.2), ph: R(0, TAU) })); },
        draw(ctx, E) {
            const w = E.w, h = E.h, hz = h * 0.5, t = E.t, lv = E.lvl || 0;
            for (const s of this.st) { ctx.fillStyle = E.tint(210, 40, 92, 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.ph))); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
            const mx = w * 0.72, my = h * 0.2;
            ctx.drawImage(E.sprite(...E.hsl(50, 40, 90)), mx - 90, my - 90, 180, 180);
            ctx.fillStyle = E.tint(50, 30, 94, 0.9); ctx.beginPath(); ctx.arc(mx, my, 20, 0, TAU); ctx.fill();
            const rows = 14;
            for (let r = 0; r < rows; r++) {
                const k = r / (rows - 1), y0 = hz + Math.pow(k, 1.7) * (h - hz), amp = 2 + k * 14 * (1 + lv * 1.5);
                ctx.beginPath(); ctx.moveTo(0, h);
                for (let x = 0; x <= w + 16; x += 16) ctx.lineTo(x, y0 + Math.sin(x * (0.012 - k * 0.004) + t * (0.8 + k) + r) * amp);
                ctx.lineTo(w + 16, h); ctx.closePath();
                ctx.fillStyle = E.tint(215 - k * 12, 70, 10 + k * 8, 0.55 + 0.1 * k, 0); ctx.fill();
                ctx.strokeStyle = E.tint(200, 70, 70, 0.04 + 0.1 * k); ctx.lineWidth = 1; ctx.stroke();
            }
            for (let i = 0; i < 16; i++) {
                const k = i / 15, y = hz + 6 + Math.pow(k, 1.4) * (h - hz - 10), wd = 8 + k * 120 + Math.sin(t * 2 + i) * (6 + k * 18);
                ctx.fillStyle = E.tint(50, 40, 85, 0.1 + 0.2 * (1 - k)); ctx.fillRect(mx - wd / 2 + Math.sin(t + i) * 6, y, wd, 2);
            }
        }
    });

    return { reg, LIST, hslRgb, ids: () => LIST.map((m) => m.id) };
})();
if (typeof window !== 'undefined') window.LiveWallpaperModes = LiveWallpaperModes;
