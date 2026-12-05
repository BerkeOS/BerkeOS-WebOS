
        const GalaxyWallpaper = {
            SEED: 0x8E4C5EED,
            MAX_POINTS: 1000000,
            OUTER_START: 200000,
            SCATTER_START: Infinity,
            GARG_DEFAULT_POINTS: 60000,
            MIN_POINTS: 1000,
            DEFAULT_POINTS: 4000,
            ARMS: 4,
            DPR_CAP: 1.5,
            FOV: 50 * Math.PI / 180,
            DIST: 3.3,
            BASE_PITCH: 0.95,
            AUTO_YAW_SPEED: 0.035,
            GYRO_JUMP_DEG: 25,
            GYRO_SAT_DEG: 18,
            GYRO_BASELINE_TAU: 10,
            INPUT_SMOOTH: 5,
            GYRO_STALE_MS: 1500,
            GLOW_N: 28,
            interactive: true,
            FOLLOW_DEFAULT: 100,
            FOLLOW_MIN: 0,
            FOLLOW_MAX: 300,
            follow: 100,
            POSE_DEFAULT: { on: false, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0, spin: true },
            pose: { on: false, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0, spin: true },
            BH_DEFAULT: { on: true, size: 100 },
            BH_RS: 0.11,
            bh: { on: true, size: 100 },
            TYPES: ['gargantua', 'spiral', 'barred', 'elliptical', 'ring', 'vortex', 'collision', 'irregular'],
            type: 'gargantua',
            gargOK: false,
            _gScale: 0.65,
            _gAdapt: 0, _gSlowAccum: 0, _gSlowFrames: 0,
            COLOR_PRESETS: {
                default: { hue: 0,    sat: 100, bright: 100, mono: false, tint: '#8cb4ff' },
                aurora:  { hue: -120, sat: 110, bright: 100, mono: false, tint: '#8cb4ff' },
                sunset:  { hue: 80,   sat: 105, bright: 100, mono: false, tint: '#8cb4ff' },
                fire:    { hue: 0,    sat: 100, bright: 105, mono: true,  tint: '#ff5a1f' },
                ice:     { hue: 0,    sat: 100, bright: 105, mono: true,  tint: '#6ec8ff' },
                emerald: { hue: 0,    sat: 100, bright: 105, mono: true,  tint: '#2dff9a' },
                violet:  { hue: 0,    sat: 100, bright: 110, mono: true,  tint: '#a45bff' },
                gold:    { hue: 0,    sat: 100, bright: 105, mono: true,  tint: '#ffcc4d' }
            },
            color: { hue: 0, sat: 100, bright: 100, mono: false, tint: '#8cb4ff' },

            canvas: null,
            gl: null,
            prog: null,
            buf: null,
            loc: null,
            count: 0,
            _running: false,
            _raf: null,
            _lost: false,
            _last: 0,
            _frames: 0,
            _fpsEma: 0,
            _adapted: 0,
            _slowAccum: 0,
            _slowFrames: 0,
            _yaw: 0,
            _time: 0,
            _wired: false,
            _dragging: false,
            _gyroSeen: false,
            _gyroAt: 0,
            _permAsked: false,
            _raw: null,
            _last_raw: null,
            _base: null,
            _rej: 0,
            _target: { x: 0, y: 0 },
            _cur: { x: 0, y: 0 },
            _mv: new Float32Array(16),
            _proj: new Float32Array(16),
            _mq: null,
            _data: null,

            _rng: function (seed) {
                let a = seed >>> 0;
                return function () {
                    a = (a + 0x6D2B79F5) >>> 0;
                    let t = a;
                    t = Math.imul(t ^ (t >>> 15), t | 1);
                    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
                    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
                };
            },

            generate: function (count, seed, st) {
                const st0 = st || {}, i0 = st0.i || 0;
                const rng = st0.rng || (st0.rng = this._rng(seed === undefined ? this.SEED : seed));
                const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
                const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
                const WARM = [1.0, 0.88, 0.70], PINK = [1.0, 0.42, 0.74], BLUE = [0.32, 0.55, 1.0], WHITE = [0.8, 0.88, 1.0];
                const R = 1.65, TWIST = 2.6, K = 3.4;
                const logR = (r0) => r0 + (R - r0) * (Math.exp(K * rng()) - 1) / (Math.exp(K) - 1);
                const out = new Float32Array(count * 7);
                for (let k = 0; k < count; k++) {
                    const i = i0 + k;
                    const t = rng();
                    let x, y, z, col, size, bright;
                    if (i >= this.SCATTER_START) {
                        const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sn = Math.sqrt(1 - u * u);
                        const rr = 0.7 + 2.9 * Math.cbrt(rng());
                        x = sn * Math.cos(th) * rr; y = u * rr; z = sn * Math.sin(th) * rr;
                        col = mix(WHITE, rng() < 0.5 ? BLUE : WARM, rng() * 0.5);
                        size = 0.005 + rng() * 0.008; bright = 0.25 + rng() * 0.35;
                    } else if (i >= this.OUTER_START) {
                        const tm0 = rng();
                        if (t < 0.55) {
                            const arm = Math.floor(rng() * this.ARMS);
                            const r = R * (0.22 + 0.78 * Math.sqrt(rng()));
                            const ang = arm * (Math.PI * 2 / this.ARMS) + r * TWIST + gauss() * (0.22 + 0.2 * r);
                            x = Math.cos(ang) * r + gauss() * 0.06;
                            z = Math.sin(ang) * r + gauss() * 0.06;
                            y = gauss() * 0.04 * (1 - 0.4 * r / R);
                            const tm = r / R;
                            col = tm < 0.5 ? mix(PINK, BLUE, tm / 0.5 * 0.6) : mix(mix(PINK, BLUE, 0.6), BLUE, (tm - 0.5) / 0.5);
                            if (tm0 < 0.2) col = mix(col, WHITE, 0.6);
                            size = 0.006 + rng() * rng() * 0.010;
                            bright = 0.30 + rng() * 0.25;
                        } else if (t < 0.85) {
                            const r = R * (0.30 + 0.80 * Math.sqrt(rng()));
                            const ang = rng() * Math.PI * 2;
                            x = Math.cos(ang) * r + gauss() * 0.05;
                            z = Math.sin(ang) * r + gauss() * 0.05;
                            y = gauss() * 0.06 * (1 - 0.3 * Math.min(1, r / R));
                            col = mix(mix(PINK, BLUE, 0.5 + 0.5 * Math.min(1, r / R)), WHITE, 0.35);
                            size = 0.005 + rng() * rng() * 0.009;
                            bright = 0.22 + rng() * 0.22;
                        } else {
                            const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sn = Math.sqrt(1 - u * u);
                            const rr = 0.9 + rng() * 1.6;
                            x = sn * Math.cos(th) * rr; y = u * rr * 0.55; z = sn * Math.sin(th) * rr;
                            col = mix(WHITE, BLUE, rng() * 0.6);
                            size = 0.006 + rng() * 0.008;
                            bright = 0.18 + rng() * 0.2;
                        }
                    } else if (t < 0.24) {
                        const r = Math.abs(gauss()) * 0.11;
                        const th = rng() * Math.PI * 2;
                        x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 0.05;
                        col = mix(WARM, WHITE, rng() * 0.6);
                        size = 0.010 + rng() * 0.012;
                        bright = 0.65 + rng() * 0.35;
                    } else if (t < 0.80) {
                        const arm = Math.floor(rng() * this.ARMS);
                        const r = logR(0.06);
                        const ang = arm * (Math.PI * 2 / this.ARMS) + r * TWIST + gauss() * (0.17 + 0.16 * r);
                        x = Math.cos(ang) * r + gauss() * 0.045;
                        z = Math.sin(ang) * r + gauss() * 0.045;
                        y = gauss() * 0.035 * (1 - 0.5 * r / R);
                        const tm = r / R;
                        col = tm < 0.35 ? mix(WARM, PINK, tm / 0.35) : mix(PINK, BLUE, (tm - 0.35) / 0.65);
                        if (rng() < 0.18) col = mix(col, WHITE, 0.6);
                        size = 0.009 + rng() * rng() * 0.016;
                        bright = 0.70 + rng() * 0.30;
                    } else if (t < 0.94) {
                        const r = logR(0.10) * (0.85 + 0.25 * rng());
                        const ang = rng() * Math.PI * 2;
                        x = Math.cos(ang) * r + gauss() * 0.04;
                        z = Math.sin(ang) * r + gauss() * 0.04;
                        y = gauss() * 0.05 * (1 - 0.4 * r / R);
                        const tm = Math.min(1, r / R);
                        col = mix(mix(WARM, PINK, 0.4), BLUE, tm);
                        col = mix(col, WHITE, 0.35);
                        size = 0.007 + rng() * rng() * 0.012;
                        bright = 0.35 + rng() * 0.35;
                    } else {
                        const u = rng() * 2 - 1, th = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u);
                        const rr = 2.2 + rng() * 3.5;
                        x = s * Math.cos(th) * rr; y = u * rr; z = s * Math.sin(th) * rr;
                        col = mix(WHITE, BLUE, rng() * 0.5);
                        size = 0.012 + rng() * 0.012;
                        bright = 0.35 + rng() * 0.4;
                    }
                    const o = k * 7;
                    out[o] = x; out[o + 1] = y; out[o + 2] = z;
                    out[o + 3] = col[0] * bright; out[o + 4] = col[1] * bright; out[o + 5] = col[2] * bright;
                    out[o + 6] = size;
                }
                st0.i = i0 + count;
                return out;
            },

            generateType: function (type, count, seed, st) {
                if (!type || type === 'spiral' || this.TYPES.indexOf(type) < 0) return this.generate(count, seed, st);
                return this.generateVariant(type, count, seed, st);
            },
            generateVariant: function (type, count, seed, st) {
                const st0 = st || {}, i0 = st0.i || 0;
                const rng = st0.rng || (st0.rng = this._rng(((seed === undefined ? this.SEED : seed) ^ (this.TYPES.indexOf(type) * 0x9E3779B1)) >>> 0));
                const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
                const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
                const WARM = [1.0, 0.88, 0.70], PINK = [1.0, 0.42, 0.74], BLUE = [0.32, 0.55, 1.0], WHITE = [0.8, 0.88, 1.0], ORANGE = [1.0, 0.62, 0.32];
                const R = 1.65, K = 3.4, PI = Math.PI;
                const logR = (r0, r1) => r0 + (r1 - r0) * (Math.exp(K * rng()) - 1) / (Math.exp(K) - 1);
                const rad = (r0, r1, outer) => outer ? r0 + (r1 - r0) * Math.sqrt(rng()) : logR(r0, r1);
                const armCol = (r, rmax) => { const tm = Math.min(1, r / rmax); return tm < 0.35 ? mix(WARM, PINK, tm / 0.35) : mix(PINK, BLUE, (tm - 0.35) / 0.65); };
                let clumps = null, cw = null;
                if (type === 'irregular' && st0.clumps) { clumps = st0.clumps; cw = st0.cw; }
                else if (type === 'irregular') {
                    clumps = []; let acc = 0; cw = [];
                    const cols = [PINK, BLUE, WARM, WHITE, mix(PINK, BLUE, 0.5)];
                    for (let c = 0; c < 16; c++) {
                        const rr = 1.15 * Math.sqrt(rng()), th = rng() * 2 * PI;
                        clumps.push({ x: Math.cos(th) * rr, y: gauss() * 0.12, z: Math.sin(th) * rr, s: 0.07 + rng() * 0.22, col: cols[Math.floor(rng() * cols.length)] });
                        acc += 0.3 + rng(); cw.push(acc);
                    }
                    cw = cw.map(v => v / acc);
                    st0.clumps = clumps; st0.cw = cw;
                }
                const out = new Float32Array(count * 7);
                for (let k = 0; k < count; k++) {
                    const i = i0 + k;
                    const outer = i >= this.OUTER_START;
                    const t = rng();
                    let x = 0, y = 0, z = 0, col = WHITE, size = 0.01, bright = 0.5;
                    if (i >= this.SCATTER_START) {
                        const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sn = Math.sqrt(1 - u * u);
                        const rr = 0.7 + 2.9 * Math.cbrt(rng());
                        x = sn * Math.cos(th) * rr; y = u * rr; z = sn * Math.sin(th) * rr;
                        col = mix(WHITE, rng() < 0.5 ? BLUE : WARM, rng() * 0.5);
                        size = 0.005 + rng() * 0.008; bright = 0.25 + rng() * 0.35;
                    } else if (t > 0.94) {
                        const u = rng() * 2 - 1, th = rng() * PI * 2, sn = Math.sqrt(1 - u * u), rr = 2.2 + rng() * 3.5;
                        x = sn * Math.cos(th) * rr; y = u * rr; z = sn * Math.sin(th) * rr;
                        col = mix(WHITE, BLUE, rng() * 0.5); size = 0.012 + rng() * 0.012; bright = 0.35 + rng() * 0.4;
                    } else {
                        let u = t / 0.94;
                        if (outer) {
                            if (type === 'barred') u = 0.38 + u * 0.62;
                            else if (type === 'vortex') u = 0.22 + u * 0.78;
                            else if (type === 'ring') u = 0.14 + u * 0.86;
                        }
                        if (type === 'barred') {
                            if (u < 0.18) {
                                const r = Math.abs(gauss()) * 0.12, th = rng() * PI * 2;
                                x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 0.05;
                                col = mix(WARM, WHITE, rng() * 0.6); size = 0.010 + rng() * 0.012; bright = 0.65 + rng() * 0.35;
                            } else if (u < 0.38) {
                                x = (rng() * 2 - 1) * (outer ? 0.75 : 0.62) + gauss() * 0.03; z = gauss() * (outer ? 0.09 : 0.065); y = gauss() * 0.035;
                                col = mix(WARM, ORANGE, rng() * 0.6); if (rng() < 0.2) col = mix(col, WHITE, 0.5);
                                size = 0.009 + rng() * rng() * 0.015; bright = 0.6 + rng() * 0.35;
                            } else if (u < 0.86) {
                                const arm = Math.floor(rng() * 2), r = rad(0.55, R, outer);
                                const ang = arm * PI + (r - 0.55) * 2.4 + gauss() * (0.15 + 0.15 * r);
                                x = Math.cos(ang) * r + gauss() * 0.045; z = Math.sin(ang) * r + gauss() * 0.045; y = gauss() * 0.035 * (1 - 0.5 * r / R);
                                col = armCol(r, R); if (rng() < 0.18) col = mix(col, WHITE, 0.6);
                                size = 0.009 + rng() * rng() * 0.016; bright = 0.70 + rng() * 0.30;
                            } else {
                                const r = rad(0.1, R, outer), ang = rng() * PI * 2;
                                x = Math.cos(ang) * r + gauss() * 0.04; z = Math.sin(ang) * r + gauss() * 0.04; y = gauss() * 0.05;
                                col = mix(armCol(r, R), WHITE, 0.35); size = 0.007 + rng() * rng() * 0.012; bright = 0.35 + rng() * 0.35;
                            }
                        } else if (type === 'elliptical') {
                            const dz = rng() * 2 - 1, th = rng() * PI * 2, sn = Math.sqrt(1 - dz * dz);
                            const r = outer ? 0.55 + 1.05 * Math.sqrt(rng()) : 1.55 * Math.pow(rng(), 2.2);
                            x = sn * Math.cos(th) * r; z = sn * Math.sin(th) * r * 0.85; y = dz * r * 0.62;
                            col = mix(mix(WARM, ORANGE, rng() * 0.75), WHITE, rng() * 0.18);
                            size = 0.008 + rng() * rng() * 0.014; bright = (0.45 + rng() * 0.4) * (1 - 0.35 * Math.min(1, r / R));
                        } else if (type === 'ring') {
                            if (u < 0.14) {
                                const r = Math.abs(gauss()) * 0.10, th = rng() * PI * 2;
                                x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 0.05;
                                col = mix(WARM, WHITE, rng() * 0.5); size = 0.010 + rng() * 0.010; bright = 0.6 + rng() * 0.35;
                            } else if (u < 0.74) {
                                const r = 1.0 + gauss() * (outer ? 0.22 : 0.095), ang = rng() * PI * 2;
                                x = Math.cos(ang) * r; z = Math.sin(ang) * r; y = gauss() * 0.03;
                                col = rng() < 0.22 ? mix(PINK, WHITE, rng() * 0.4) : mix(BLUE, WHITE, rng() * 0.55);
                                size = 0.008 + rng() * rng() * 0.016; bright = 0.65 + rng() * 0.35;
                            } else {
                                const r = rad(0.12, R, outer), ang = rng() * PI * 2;
                                x = Math.cos(ang) * r + gauss() * 0.03; z = Math.sin(ang) * r + gauss() * 0.03; y = gauss() * 0.04;
                                col = mix(armCol(r, R), WHITE, 0.3); size = 0.006 + rng() * rng() * 0.010; bright = 0.25 + rng() * 0.25;
                            }
                        } else if (type === 'vortex') {
                            if (u < 0.22) {
                                const r = Math.abs(gauss()) * 0.09, th = rng() * PI * 2;
                                x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 0.04;
                                col = mix(WARM, WHITE, rng() * 0.6); size = 0.010 + rng() * 0.012; bright = 0.7 + rng() * 0.3;
                            } else if (u < 0.84) {
                                const arm = Math.floor(rng() * 2), r = rad(0.08, R, outer);
                                const ang = arm * PI + r * 4.6 + gauss() * (0.06 + 0.07 * r);
                                x = Math.cos(ang) * r + gauss() * 0.028; z = Math.sin(ang) * r + gauss() * 0.028; y = gauss() * 0.025 * (1 - 0.5 * r / R);
                                col = armCol(r, R); if (rng() < 0.22) col = mix(col, WHITE, 0.6);
                                size = 0.008 + rng() * rng() * 0.016; bright = 0.7 + rng() * 0.3;
                            } else {
                                const r = rad(0.1, R, outer), ang = rng() * PI * 2;
                                x = Math.cos(ang) * r + gauss() * 0.04; z = Math.sin(ang) * r + gauss() * 0.04; y = gauss() * 0.04;
                                col = mix(armCol(r, R), WHITE, 0.35); size = 0.007 + rng() * rng() * 0.011; bright = 0.3 + rng() * 0.3;
                            }
                        } else if (type === 'collision') {
                            if (u < 0.09) {
                                const f = rng(), cx = -0.75 + f * 1.55;
                                x = cx + gauss() * 0.10; z = gauss() * 0.10 + 0.22 * Math.sin(PI * f); y = gauss() * 0.05 + 0.10 * Math.sin(PI * f);
                                col = mix(PINK, WHITE, rng() * 0.6); size = 0.006 + rng() * rng() * 0.010; bright = 0.3 + rng() * 0.3;
                            } else {
                                const which = rng() < 0.55 ? 0 : 1, DR = 1.0;
                                let dx, dy, dz;
                                if (!outer && rng() < 0.22) {
                                    const r = Math.abs(gauss()) * 0.09, th = rng() * PI * 2;
                                    dx = Math.cos(th) * r; dz = Math.sin(th) * r; dy = gauss() * 0.04;
                                    col = mix(WARM, WHITE, rng() * 0.6); size = 0.010 + rng() * 0.010; bright = 0.65 + rng() * 0.35;
                                } else {
                                    const arm = Math.floor(rng() * 3), r = rad(0.05, DR, outer);
                                    const ang = arm * (PI * 2 / 3) + r * 2.8 + gauss() * (0.18 + 0.16 * r);
                                    dx = Math.cos(ang) * r + gauss() * 0.04; dz = Math.sin(ang) * r + gauss() * 0.04; dy = gauss() * 0.03;
                                    col = which ? mix(WARM, BLUE, Math.min(1, r / DR)) : armCol(r, DR);
                                    if (rng() < 0.18) col = mix(col, WHITE, 0.6);
                                    size = 0.008 + rng() * rng() * 0.015; bright = 0.6 + rng() * 0.3;
                                }
                                const tilt = which ? -0.9 : 0.5, c = Math.cos(tilt), sn = Math.sin(tilt);
                                if (which) { const nx = dx * c - dy * sn, ny = dx * sn + dy * c; dx = nx; dy = ny; }
                                else { const ny = dy * c - dz * sn, nz = dy * sn + dz * c; dy = ny; dz = nz; }
                                x = dx + (which ? 0.8 : -0.75); y = dy + (which ? -0.05 : 0.05); z = dz + (which ? -0.15 : 0.10);
                            }
                        } else {
                            if (u < 0.80) {
                                let q = rng(), c = 0; while (c < cw.length - 1 && q > cw[c]) c++;
                                const cl = clumps[c], sg = cl.s * (outer ? 1.5 : 1);
                                x = cl.x + gauss() * sg; y = cl.y + gauss() * sg * 0.45; z = cl.z + gauss() * sg;
                                col = mix(cl.col, WHITE, rng() * 0.35); size = 0.007 + rng() * rng() * 0.016; bright = 0.5 + rng() * 0.45;
                            } else {
                                const r = rad(0.1, R, outer), ang = rng() * PI * 2;
                                x = Math.cos(ang) * r + gauss() * 0.06; z = Math.sin(ang) * r + gauss() * 0.06; y = gauss() * 0.07;
                                col = mix(armCol(r, R), WHITE, 0.4); size = 0.006 + rng() * rng() * 0.010; bright = 0.25 + rng() * 0.3;
                            }
                        }
                        if (outer) bright *= 0.7;
                    }
                    const o = k * 7;
                    out[o] = x; out[o + 1] = y; out[o + 2] = z;
                    out[o + 3] = col[0] * bright; out[o + 4] = col[1] * bright; out[o + 5] = col[2] * bright;
                    out[o + 6] = size;
                }
                st0.i = i0 + count;
                return out;
            },

            generateBlackHole: function () {
                const rng = this._rng(0xB1AC401E);
                const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
                const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
                const HOT = [1.0, 0.90, 0.68], YEL = [1.0, 0.68, 0.30], ORG = [1.0, 0.38, 0.10], RED = [0.50, 0.09, 0.04];
                const temp = (t) => t < 0.33 ? mix(HOT, YEL, t / 0.33) : t < 0.7 ? mix(YEL, ORG, (t - 0.33) / 0.37) : mix(ORG, RED, Math.min(1, (t - 0.7) / 0.3));
                const N0 = 16000, N2 = 7000, N1 = 2600, N4 = 1800;
                const total = N0 + N2 + N1 + N4 + 4;
                const out = new Float32Array(total * 8);
                let o = 0;
                const put = (ax, ay, az, kind, col, br, size) => {
                    out[o++] = ax; out[o++] = ay; out[o++] = az; out[o++] = kind;
                    out[o++] = col[0] * br; out[o++] = col[1] * br; out[o++] = col[2] * br; out[o++] = size;
                };
                const R0 = 1.45, R1 = 6.0;
                for (let i = 0; i < N0; i++) {
                    const r = R0 + (R1 - R0) * Math.pow(rng(), 1.7);
                    const t = (r - R0) / (R1 - R0);
                    const flare = 0.022 * r * (0.4 + t);
                    const col = temp(Math.pow(t, 0.8));
                    const br = (0.13 + 0.80 * Math.pow(1 - t, 1.5)) * (0.7 + 0.6 * rng());
                    put(r, rng() * Math.PI * 2, gauss() * flare, 0, col, br, 0.0055 + rng() * rng() * 0.008);
                }
                for (let i = 0; i < N2; i++) {
                    const top = rng() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
                    const ph = rng() < 0.82 ? top + gauss() * 0.85 : rng() * Math.PI * 2;
                    const rr = 1.07 + Math.abs(gauss()) * 0.24 + 0.55 * Math.pow(rng(), 3.2);
                    const t = Math.min(1, (rr - 1.0) / 1.2);
                    put(rr, ph, 0, 2, temp(t * 0.7), 0.30 + 0.8 * (1 - t) * rng(), 0.0055 + rng() * rng() * 0.008);
                }
                for (let i = 0; i < N1; i++) {
                    put(1.03 + gauss() * 0.016, rng() * Math.PI * 2, 0, 1, [1.0, 0.94, 0.82], 0.55 + 0.6 * rng(), 0.0045 + rng() * 0.004);
                }
                for (let i = 0; i < N4; i++) {
                    put(i % 2 ? 1 : -1, rng(), 0.6 + rng() * 0.8, 4, mix([0.55, 0.75, 1.0], [0.9, 0.95, 1.0], rng()), 0.55, 0.005 + rng() * 0.006);
                }
                [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(c => put(c[0], c[1], 0, 3, [0, 0, 0], 0, 1));
                this._bhCounts = { disk: N0, mid: N2 + N1 + N4, occ: N0 + N2 + N1 + N4 };
                return out;
            },

            generateGlow: function () {
                const n = this.GLOW_N, out = new Float32Array(n * 7);
                for (let i = 0; i < n; i++) {
                    const f = i / (n - 1);
                    const size = 0.07 + f * f * 0.42;
                    const b = 0.050 * (1 - 0.6 * f);
                    const o = i * 7;
                    out[o] = 0; out[o + 1] = 0; out[o + 2] = 0;
                    out[o + 3] = 1.0 * b; out[o + 4] = 0.80 * b; out[o + 5] = 0.62 * b + 0.015 * f;
                    out[o + 6] = size;
                }
                return out;
            },

            _perspective: function (out, fovy, aspect, near, far) {
                const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
                out.fill(0);
                out[0] = f / aspect; out[5] = f; out[10] = (far + near) * nf; out[11] = -1; out[14] = 2 * far * near * nf;
                return out;
            },
            _lookAt: function (out, ex, ey, ez) {
                let zx = ex, zy = ey, zz = ez;
                let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
                let xx = zz, xy = 0, xz = -zx;
                l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
                const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
                out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
                out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
                out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
                out[12] = -(xx * ex + xy * ey + xz * ez);
                out[13] = -(yx * ex + yy * ey + yz * ez);
                out[14] = -(zx * ex + zy * ey + zz * ez);
                out[15] = 1;
                return out;
            },
            _mul: function (out, a, b) {
                const r = new Float32Array(16);
                for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) {
                    r[c * 4 + rr] = a[rr] * b[c * 4] + a[4 + rr] * b[c * 4 + 1] + a[8 + rr] * b[c * 4 + 2] + a[12 + rr] * b[c * 4 + 3];
                }
                out.set(r);
                return out;
            },
            _rotZ: function (a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
            _rotX: function (a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },

            start: function () {
                if (this._running) { this._schedule(); return true; }
                try {
                    if (!this._createCanvas()) { this.destroy(); return false; }
                } catch (e) {
                    this.destroy();
                    return false;
                }
                this._running = true;
                this._bind();
                this._schedule();
                return true;
            },

            isRunning: function () { return this._running; },

            _createCanvas: function () {
                const bg = document.getElementById('bg-container');
                const c = document.createElement('canvas');
                c.id = 'galaxy-wallpaper-canvas';
                c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;';
                const gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false })
                        || c.getContext('experimental-webgl', { alpha: false, antialias: false, depth: false, stencil: false });
                if (!gl) return false;
                if (bg && bg.parentNode) bg.parentNode.insertBefore(c, bg.nextSibling);
                else document.body.prepend(c);
                this.canvas = c;
                this.gl = gl;
                if (!this._setupGL()) return false;
                this._resize();
                return true;
            },

            _setupGL: function () {
                const gl = this.gl;
                const vs =
                    'attribute vec3 a_pos; attribute vec3 a_col; attribute float a_size;' +
                    'uniform mat4 u_mv; uniform mat4 u_p; uniform float u_k; uniform float u_time; uniform float u_twinkle; uniform float u_maxpx;' +
                    'uniform float u_hue; uniform float u_sat; uniform float u_bright; uniform float u_mono; uniform vec3 u_tint;' +
                    'uniform float u_dim; uniform float u_dimr;' +
                    'varying vec3 v_col;' +
                    'void main(){' +
                    '  vec4 vp = u_mv * vec4(a_pos,1.0);' +
                    '  gl_Position = u_p * vp;' +
                    '  float z = max(0.2, -vp.z);' +
                    '  float tw = 1.0 + u_twinkle * 0.25 * sin(u_time * 1.6 + dot(a_pos, vec3(12.9898, 78.233, 37.719)) * 10.0);' +
                    '  gl_PointSize = clamp(a_size * u_k / z * tw, 1.0, u_maxpx);' +
                    '  vec3 c = a_col;' +
                    '  float l0 = dot(a_col, vec3(0.299, 0.587, 0.114));' +
                    '  float cs = cos(u_hue), sn = sin(u_hue);' +
                    '  vec3 k = vec3(0.57735);' +
                    '  c = c * cs + cross(k, c) * sn + k * dot(k, c) * (1.0 - cs);' +
                    '  float l = dot(c, vec3(0.299, 0.587, 0.114));' +
                    '  c = mix(vec3(l), c, u_sat);' +
                    '  c = mix(c, u_tint * (l0 * 1.7), u_mono);' +
                    '  float dimf = 1.0 - u_dim * (1.0 - smoothstep(u_dimr * 0.35, u_dimr * 1.25, length(a_pos)));' +
                    '  v_col = max(c, vec3(0.0)) * u_bright * tw * dimf;' +
                    '}';
                const fs =
                    'precision mediump float; varying vec3 v_col;' +
                    'void main(){' +
                    '  float d = length(gl_PointCoord - vec2(0.5)) * 2.0;' +
                    '  if (d > 1.0) discard;' +
                    '  float a = (1.0 - d); a *= a;' +
                    '  gl_FragColor = vec4(v_col, a);' +
                    '}';
                const mk = (type, src) => {
                    const s = gl.createShader(type);
                    gl.shaderSource(s, src); gl.compileShader(s);
                    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
                    return s;
                };
                const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
                if (!v || !f) return false;
                const p = gl.createProgram();
                gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
                gl.deleteShader(v); gl.deleteShader(f);
                if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return false; }
                this.prog = p;
                this.loc = {
                    pos: gl.getAttribLocation(p, 'a_pos'), col: gl.getAttribLocation(p, 'a_col'), size: gl.getAttribLocation(p, 'a_size'),
                    mv: gl.getUniformLocation(p, 'u_mv'), proj: gl.getUniformLocation(p, 'u_p'), k: gl.getUniformLocation(p, 'u_k'),
                    time: gl.getUniformLocation(p, 'u_time'), twinkle: gl.getUniformLocation(p, 'u_twinkle'), maxpx: gl.getUniformLocation(p, 'u_maxpx'),
                    hue: gl.getUniformLocation(p, 'u_hue'), sat: gl.getUniformLocation(p, 'u_sat'), bright: gl.getUniformLocation(p, 'u_bright'),
                    mono: gl.getUniformLocation(p, 'u_mono'), tint: gl.getUniformLocation(p, 'u_tint'),
                    dim: gl.getUniformLocation(p, 'u_dim'), dimr: gl.getUniformLocation(p, 'u_dimr')
                };
                this.type = this._loadType();
                this.gargOK = (this.type === 'gargantua') && this._setupGargantua();
                if (this.type === 'gargantua' && !this.gargOK) this.type = 'spiral';
                try { document.documentElement.classList.toggle('gargantua-active', !!this.gargOK); } catch (e) {}
                if (this.gargOK) { this.bhProg = null; this.bhBuf = null; this._bhCounts = null; this.bh = this._loadBH(); }
                else this._setupBH();
                this.interactive = this._loadInteractive();
                this.follow = this._loadFollow();
                this.pose = this._loadPose();
                this.color = this._loadColor();
                if (!this.gargOK) this.buf = gl.createBuffer();
                if (!this.count) this.count = this._loadCount();
                if (!this._userCount) this.count = this.gargOK ? this.GARG_DEFAULT_POINTS : this.DEFAULT_POINTS;
                if (!this.gargOK) this._initLazy();
                gl.disable(gl.DEPTH_TEST);
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
                gl.clearColor(0.008, 0.012, 0.03, 1);
                return true;
            },

            LAZY_CHUNK: 25000,
            _genState: null, _genN: 0,
            _initLazy: function () {
                const gl = this.gl;
                if (!gl || !this.buf) return;
                this._genState = {}; this._genN = 0;
                gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
                gl.bufferData(gl.ARRAY_BUFFER, (this.MAX_POINTS + this.GLOW_N) * 28, gl.STATIC_DRAW);
                gl.bufferSubData(gl.ARRAY_BUFFER, this.MAX_POINTS * 28, this.generateGlow());
                this._genStep(Math.min(this.LAZY_CHUNK, Math.max(this.count | 0, 1)));
            },
            _genStep: function (n) {
                const gl = this.gl;
                const target = Math.min(this.count | 0, this.MAX_POINTS);
                if (!gl || !this.buf || !this._genState || this._genN >= target) return false;
                n = Math.min(n || this.LAZY_CHUNK, target - this._genN);
                const data = this.generateType(this.type, n, undefined, this._genState);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
                gl.bufferSubData(gl.ARRAY_BUFFER, this._genN * 28, data);
                this._genN += n;
                return true;
            },

            _setupBH: function () {
                const gl = this.gl;
                this.bhProg = null; this.bhBuf = null;
                const vs =
                    'attribute vec4 a_a; attribute vec4 a_c;' +
                    'uniform mat4 u_mv; uniform mat4 u_p; uniform float u_k; uniform float u_time; uniform float u_maxpx; uniform float u_rs; uniform float u_side;' +
                    'uniform float u_hue; uniform float u_sat; uniform float u_bright; uniform float u_mono; uniform vec3 u_tint;' +
                    'varying vec3 v_col; varying float v_kind; varying vec2 v_uv;' +
                    'void main(){' +
                    '  float kind = a_a.w; v_kind = kind; v_uv = vec2(0.0);' +
                    '  vec3 c = (u_mv * vec4(0.0,0.0,0.0,1.0)).xyz;' +
                    '  vec3 vp; vec3 col = a_c.rgb; float sz = a_c.w * (u_rs / 0.11); float lum = 1.0;' +
                    '  float side = (u_mv[1][1] > 0.0) ? 1.0 : -1.0;' +
                    '  if (kind < 0.5) {' +
                    '    float r = a_a.x; float om = 1.15 / pow(r, 1.5); float ang = a_a.y + u_time * om;' +
                    '    vp = (u_mv * vec4(vec3(cos(ang) * r, a_a.z, sin(ang) * r) * u_rs, 1.0)).xyz;' +
                    '    vec3 vel = (u_mv * vec4(-sin(ang), 0.0, cos(ang), 0.0)).xyz;' +
                    '    float b = dot(vel, normalize(-vp)) * clamp(0.62 / sqrt(r), 0.0, 0.6);' +
                    '    lum = clamp(pow(max(0.05, 1.0 + 2.2 * b), 2.2), 0.2, 3.2);' +
                    '    col *= vec3(1.0 + 0.5 * b, 1.0, 1.0 - 0.5 * b);' +
                    '    if ((u_side < 0.5 && vp.z > c.z) || (u_side > 0.5 && vp.z <= c.z)) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 1.0; v_col = vec3(0.0); return; }' +
                    '  } else if (kind < 2.5) {' +
                    '    float ph = a_a.y;' +
                    '    vp = c + vec3(cos(ph), sin(ph), 0.0) * a_a.x * u_rs;' +
                    '    lum = 1.0 + 0.55 * side * cos(ph);' +
                    '  } else if (kind < 3.5) {' +
                    '    vp = c + vec3(a_a.xy * u_rs, 0.0); v_uv = a_a.xy; lum = 0.0;' +
                    '  } else {' +
                    '    float tt = fract(a_a.y + u_time * 0.09);' +
                    '    float y = a_a.x * (1.45 + tt * 5.0) * u_rs; float rad = (0.10 + 0.35 * tt) * a_a.z * u_rs; float ang = a_a.y * 437.0;' +
                    '    vp = (u_mv * vec4(cos(ang) * rad, y, sin(ang) * rad, 1.0)).xyz;' +
                    '    lum = (1.0 - tt) * (1.0 - tt) * smoothstep(0.0, 0.06, tt) * 1.2;' +
                    '  }' +
                    '  gl_Position = u_p * vec4(vp, 1.0);' +
                    '  float z = max(0.2, -vp.z);' +
                    '  gl_PointSize = clamp(sz * u_k / z, 1.0, u_maxpx);' +
                    '  vec3 cc = col; float l0 = dot(col, vec3(0.299, 0.587, 0.114));' +
                    '  float cs = cos(u_hue), sn = sin(u_hue); vec3 k = vec3(0.57735);' +
                    '  cc = cc * cs + cross(k, cc) * sn + k * dot(k, cc) * (1.0 - cs);' +
                    '  float l = dot(cc, vec3(0.299, 0.587, 0.114));' +
                    '  cc = mix(vec3(l), cc, u_sat);' +
                    '  cc = mix(cc, u_tint * (l0 * 1.7), u_mono);' +
                    '  v_col = max(cc, vec3(0.0)) * u_bright * lum;' +
                    '}';
                const fs =
                    'precision mediump float; varying vec3 v_col; varying float v_kind; varying vec2 v_uv;' +
                    'void main(){' +
                    '  if (v_kind > 2.5 && v_kind < 3.5) {' +
                    '    float d = length(v_uv); float a = 1.0 - smoothstep(0.93, 1.0, d);' +
                    '    if (a <= 0.0) discard;' +
                    '    gl_FragColor = vec4(0.0, 0.0, 0.0, a); return;' +
                    '  }' +
                    '  float d = length(gl_PointCoord - vec2(0.5)) * 2.0;' +
                    '  if (d > 1.0) discard;' +
                    '  float a = (1.0 - d); a *= a;' +
                    '  gl_FragColor = vec4(v_col, a);' +
                    '}';
                const mk = (type, src) => {
                    const sh = gl.createShader(type);
                    gl.shaderSource(sh, src); gl.compileShader(sh);
                    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
                    return sh;
                };
                const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
                if (!v || !f) return false;
                const p = gl.createProgram();
                gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
                gl.deleteShader(v); gl.deleteShader(f);
                if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return false; }
                const U = (n) => gl.getUniformLocation(p, n);
                this.bhLoc = {
                    a: gl.getAttribLocation(p, 'a_a'), c: gl.getAttribLocation(p, 'a_c'),
                    mv: U('u_mv'), proj: U('u_p'), k: U('u_k'), time: U('u_time'), maxpx: U('u_maxpx'), rs: U('u_rs'), side: U('u_side'),
                    hue: U('u_hue'), sat: U('u_sat'), bright: U('u_bright'), mono: U('u_mono'), tint: U('u_tint')
                };
                if (!this._bhData) this._bhData = this.generateBlackHole();
                this.bhBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.bhBuf);
                gl.bufferData(gl.ARRAY_BUFFER, this._bhData, gl.STATIC_DRAW);
                this.bhProg = p;
                this.bh = this._loadBH();
                return true;
            },

            _bhKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_bh') : 'berkeos_galaxy_bh';
            },
            _cleanBH: function (b) {
                b = b || {};
                const n = Math.round(Number(b.size));
                return { on: b.on === undefined ? this.BH_DEFAULT.on : !!b.on, size: isFinite(n) ? Math.max(40, Math.min(250, n)) : this.BH_DEFAULT.size };
            },
            _loadBH: function () {
                try {
                    const v = localStorage.getItem(this._bhKey());
                    if (v) return this._cleanBH(JSON.parse(v));
                } catch (e) {}
                return this._cleanBH(this.BH_DEFAULT);
            },
            getBH: function () { return this.bh = this._loadBH(); },
            setBH: function (part) {
                this.bh = this._cleanBH(Object.assign({}, this.bh, part || {}));
                try { localStorage.setItem(this._bhKey(), JSON.stringify(this.bh)); } catch (e) {}
                return this.bh;
            },
            resetBH: function () {
                try { localStorage.removeItem(this._bhKey()); } catch (e) {}
                return this.bh = this._cleanBH(this.BH_DEFAULT);
            },

            _countKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_points') : 'berkeos_galaxy_points';
            },
            _clampCount: function (n) {
                n = Math.round(Number(n));
                if (!isFinite(n)) return this.DEFAULT_POINTS;
                return Math.max(this.MIN_POINTS, Math.min(this.MAX_POINTS, n));
            },
            _loadCount: function () {
                try {
                    const v = localStorage.getItem(this._countKey());
                    if (v !== null) { this._userCount = true; return this._clampCount(v); }
                } catch (e) {}
                this._userCount = false;
                return this.DEFAULT_POINTS;
            },
            setPointCount: function (n) {
                const c = this._clampCount(n);
                this.count = c;
                this._userCount = true;
                this._adapted = 3;
                try { localStorage.setItem(this._countKey(), String(c)); } catch (e) {}
                return c;
            },
            getPointCount: function () {
                return this.count || this._loadCount();
            },
            resetPointCount: function () {
                try { localStorage.removeItem(this._countKey()); } catch (e) {}
                this._userCount = false;
                this._adapted = 0; this._slowAccum = 0; this._slowFrames = 0;
                this.count = this.DEFAULT_POINTS;
                return this.count;
            },

            _resize: function () {
                if (!this.canvas) return;
                const dpr = this.gargOK ? Math.min(window.devicePixelRatio || 1, 1) * this._gScale : Math.min(window.devicePixelRatio || 1, this.DPR_CAP);
                const w = Math.max(1, Math.round(window.innerWidth * dpr));
                const h = Math.max(1, Math.round(window.innerHeight * dpr));
                if (this.canvas.width !== w) this.canvas.width = w;
                if (this.canvas.height !== h) this.canvas.height = h;
                this._dpr = dpr;
            },

            _bind: function () {
                if (this._bound) return;
                this._bound = true;
                this._h = {
                    resize: () => this._resize(),
                    vis: () => { if (!document.hidden) { this._last = 0; this._schedule(); } },
                    down: (e) => { if (e.type !== 'mousedown' || e.button === 0) this._dragging = true; },
                    up: () => { this._dragging = false; },
                    move: (e) => { if (this._dragging && e.type === 'mousemove' && e.buttons === 0) this._dragging = false; },
                    orient: (e) => this._onOrientation(e),
                    mouse: (e) => this._onMouse(e),
                    lost: (e) => { e.preventDefault(); this._lost = true; if (this._raf !== null) { cancelAnimationFrame(this._raf); this._raf = null; } },
                    restored: () => {
                        this._lost = false;
                        this.prog = null; this.buf = null;
                        if (this._setupGL()) { this._resize(); this._schedule(); }
                    }
                };
                const h = this._h;
                window.addEventListener('resize', h.resize);
                document.addEventListener('visibilitychange', h.vis);
                window.addEventListener('mousedown', h.down, true);
                window.addEventListener('touchstart', h.down, { capture: true, passive: true });
                window.addEventListener('mouseup', h.up, true);
                window.addEventListener('touchend', h.up, true);
                window.addEventListener('touchcancel', h.up, true);
                window.addEventListener('blur', h.up);
                window.addEventListener('pointerup', h.up, true);
                window.addEventListener('dragend', h.up, true);
                window.addEventListener('drop', h.up, true);
                window.addEventListener('mousemove', h.move, true);
                this.canvas.addEventListener('webglcontextlost', h.lost, false);
                this.canvas.addEventListener('webglcontextrestored', h.restored, false);
            },

            _unbind: function () {
                if (!this._bound) return;
                const h = this._h;
                window.removeEventListener('resize', h.resize);
                document.removeEventListener('visibilitychange', h.vis);
                window.removeEventListener('mousedown', h.down, true);
                window.removeEventListener('touchstart', h.down, true);
                window.removeEventListener('mouseup', h.up, true);
                window.removeEventListener('touchend', h.up, true);
                window.removeEventListener('touchcancel', h.up, true);
                window.removeEventListener('blur', h.up);
                window.removeEventListener('pointerup', h.up, true);
                window.removeEventListener('dragend', h.up, true);
                window.removeEventListener('drop', h.up, true);
                window.removeEventListener('mousemove', h.move, true);
                if (this.canvas) {
                    this.canvas.removeEventListener('webglcontextlost', h.lost, false);
                    this.canvas.removeEventListener('webglcontextrestored', h.restored, false);
                }
                this._unwireInput();
                this._bound = false;
                this._h = null;
            },

            _syncInput: function () {
                const en = !!(this.interactive || (typeof GyroParallax !== 'undefined' && GyroParallax.enabled));
                if (en && !this._wired) this._wireInput();
                else if (!en && this._wired) this._unwireInput();
            },

            _wireInput: function () {
                this._wired = true;
                window.addEventListener('deviceorientation', this._h.orient, true);
                window.addEventListener('pointermove', this._h.mouse, true);
                window.addEventListener('pointerdown', this._h.mouse, true);
                this._askPermissionOnGesture();
            },

            _followKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_follow') : 'berkeos_galaxy_follow';
            },
            _clampFollow: function (n) {
                n = Math.round(Number(n));
                if (!isFinite(n)) return this.FOLLOW_DEFAULT;
                return Math.max(this.FOLLOW_MIN, Math.min(this.FOLLOW_MAX, n));
            },
            _loadFollow: function () {
                try {
                    const v = localStorage.getItem(this._followKey());
                    if (v !== null) return this._clampFollow(v);
                } catch (e) {}
                return this.FOLLOW_DEFAULT;
            },
            getFollow: function () { return this.follow = this._loadFollow(); },
            setFollow: function (n) {
                const c = this._clampFollow(n);
                this.follow = c;
                try { localStorage.setItem(this._followKey(), String(c)); } catch (e) {}
                return c;
            },
            resetFollow: function () {
                try { localStorage.removeItem(this._followKey()); } catch (e) {}
                this.follow = this.FOLLOW_DEFAULT;
                return this.follow;
            },

            _poseKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_pose') : 'berkeos_galaxy_pose';
            },
            _cleanPose: function (o) {
                const D = this.POSE_DEFAULT, num = (v, lo, hi, d) => { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d; };
                o = (o && typeof o === 'object') ? o : {};
                return {
                    on: o.on === true,
                    x: num(o.x, -50, 50, D.x), y: num(o.y, -50, 50, D.y),
                    yaw: num(o.yaw, -180, 180, D.yaw), pitch: num(o.pitch, -60, 60, D.pitch), roll: num(o.roll, -180, 180, D.roll),
                    spin: o.spin !== false
                };
            },
            _loadPose: function () {
                try {
                    const v = localStorage.getItem(this._poseKey());
                    if (v) return this._cleanPose(JSON.parse(v));
                } catch (e) {}
                return this._cleanPose(this.POSE_DEFAULT);
            },
            getPose: function () { return this.pose = this._loadPose(); },
            setPose: function (part) {
                const next = this._cleanPose(Object.assign({}, this.pose, part || {}));
                this.pose = next;
                try { localStorage.setItem(this._poseKey(), JSON.stringify(next)); } catch (e) {}
                return next;
            },
            resetPose: function () {
                try { localStorage.removeItem(this._poseKey()); } catch (e) {}
                this.pose = this._cleanPose(this.POSE_DEFAULT);
                return this.pose;
            },
            _poseActive: function () { return !!(this.pose && this.pose.on); },
            syncPoseUI: function () {
                const P = this.pose, set = (id, v, suf) => {
                    const el = document.getElementById('gpose-' + id), val = document.getElementById('gpose-' + id + '-val');
                    if (el) el.value = v;
                    if (val) val.textContent = v + suf;
                };
                set('x', P.x, '%'); set('y', P.y, '%'); set('yaw', P.yaw, '°'); set('pitch', P.pitch, '°'); set('roll', P.roll, '°');
                const on = document.getElementById('gpose-on'), spin = document.getElementById('gpose-spin');
                if (on) on.checked = !!P.on;
                if (spin) spin.checked = !!P.spin;
            },

            _typeKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_type') : 'berkeos_galaxy_type';
            },
            _loadType: function () {
                try {
                    const v = localStorage.getItem(this._typeKey());
                    if (v && this.TYPES.indexOf(v) >= 0) return v;
                } catch (e) {}
                return 'gargantua';
            },
            getType: function () { return this.type = this._loadType(); },
            setType: function (name) {
                if (this.TYPES.indexOf(name) < 0) name = 'gargantua';
                const wasG = this.gargOK;
                this.type = name;
                try { localStorage.setItem(this._typeKey(), name); } catch (e) {}
                if (this._running && (wasG || name === 'gargantua')) {
                    this.destroy();
                    this.start();
                    return name;
                }
                if (this.gl && this.buf && !this._lost) { try { this._initLazy(); } catch (e) {} }
                return name;
            },

            _colorKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_color') : 'berkeos_galaxy_color';
            },
            _hexToRgb: function (h) {
                const m = /^#?([0-9a-f]{6})$/i.exec(String(h || ''));
                const n = m ? parseInt(m[1], 16) : 0x8cb4ff;
                return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
            },
            _cleanColor: function (c) {
                const d = this.COLOR_PRESETS.default, num = (v, lo, hi, def) => { v = Math.round(Number(v)); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
                c = c || {};
                return {
                    hue: num(c.hue, -180, 180, d.hue), sat: num(c.sat, 0, 200, d.sat), bright: num(c.bright, 20, 250, d.bright),
                    mono: !!c.mono, tint: /^#[0-9a-f]{6}$/i.test(c.tint || '') ? c.tint : d.tint
                };
            },
            _loadColor: function () {
                try {
                    const v = localStorage.getItem(this._colorKey());
                    if (v) return this._cleanColor(JSON.parse(v));
                } catch (e) {}
                return this._cleanColor(this.COLOR_PRESETS.default);
            },
            getColor: function () { return this.color = this._loadColor(); },
            setColor: function (part) {
                this.color = this._cleanColor(Object.assign({}, this.color, part || {}));
                try { localStorage.setItem(this._colorKey(), JSON.stringify(this.color)); } catch (e) {}
                return this.color;
            },
            applyPreset: function (name) {
                const p = this.COLOR_PRESETS[name];
                if (!p) return this.color;
                this.color = this._cleanColor(p);
                try { localStorage.setItem(this._colorKey(), JSON.stringify(this.color)); } catch (e) {}
                return this.color;
            },
            syncColorUI: function () {
                const C = this.color, $ = (id) => document.getElementById(id);
                const set = (id, v, u) => { const e = $('gcol-' + id), l = $('gcol-' + id + '-val'); if (e) e.value = v; if (l) l.textContent = v + u; };
                set('hue', C.hue, '°'); set('sat', C.sat, '%'); set('bright', C.bright, '%');
                if ($('gcol-mono')) $('gcol-mono').checked = C.mono;
                if ($('gcol-tint')) $('gcol-tint').value = C.tint;
                const sel = $('gcol-preset');
                if (sel) {
                    const same = (a, b) => a.hue === b.hue && a.sat === b.sat && a.bright === b.bright && a.mono === b.mono && (!a.mono || a.tint.toLowerCase() === b.tint.toLowerCase());
                    sel.value = Object.keys(this.COLOR_PRESETS).find(k => same(C, this._cleanColor(this.COLOR_PRESETS[k]))) || '';
                }
            },
            resetColor: function () {
                try { localStorage.removeItem(this._colorKey()); } catch (e) {}
                this.color = this._cleanColor(this.COLOR_PRESETS.default);
                return this.color;
            },

            _interKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_interactive') : 'berkeos_galaxy_interactive';
            },
            _loadInteractive: function () {
                try { return localStorage.getItem(this._interKey()) !== 'off'; } catch (e) { return true; }
            },
            isInteractive: function () { return this._loadInteractive(); },
            setInteractive: async function (on) {
                this.interactive = !!on;
                try { localStorage.setItem(this._interKey(), on ? 'on' : 'off'); } catch (e) {}
                if (on) await this._requestSensorPermission();
                else this._unwireInput();
                return this.interactive;
            },
            _requestSensorPermission: async function () {
                this._permAsked = true;
                if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
                    try { return (await DeviceOrientationEvent.requestPermission()) === 'granted'; } catch (e) { return false; }
                }
                return true;
            },
            _askPermissionOnGesture: function () {
                if (this._permAsked || typeof DeviceOrientationEvent === 'undefined' ||
                    typeof DeviceOrientationEvent.requestPermission !== 'function') return;
                const once = () => {
                    window.removeEventListener('touchend', once, true);
                    window.removeEventListener('click', once, true);
                    if (!this._permAsked) this._requestSensorPermission();
                };
                window.addEventListener('touchend', once, true);
                window.addEventListener('click', once, true);
            },

            _unwireInput: function () {
                if (this._h) {
                    window.removeEventListener('deviceorientation', this._h.orient, true);
                    window.removeEventListener('pointermove', this._h.mouse, true);
                    window.removeEventListener('pointerdown', this._h.mouse, true);
                }
                this._wired = false;
                this._gyroSeen = false;
                this._raw = null; this._last_raw = null; this._base = null; this._rej = 0;
                this._target.x = 0; this._target.y = 0;
            },

            _screenAngle: function () {
                try {
                    if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
                } catch (e) {}
                return typeof window.orientation === 'number' ? ((window.orientation % 360) + 360) % 360 : 0;
            },

            _onOrientation: function (e) {
                if (!this._wired || this._dragging) return;
                if (e.beta === null || e.gamma === null || e.beta === undefined || e.gamma === undefined) return;
                let x, y;
                switch (this._screenAngle()) {
                    case 90:  x = e.beta;   y = -e.gamma; break;
                    case 180: x = -e.gamma; y = -e.beta;  break;
                    case 270: x = -e.beta;  y = e.gamma;  break;
                    default:  x = e.gamma;  y = e.beta;
                }
                const lr = this._last_raw;
                if (lr && (Math.abs(x - lr.x) > this.GYRO_JUMP_DEG || Math.abs(y - lr.y) > this.GYRO_JUMP_DEG)) {
                    this._rej++;
                    this._last_raw = { x: x, y: y };
                    if (this._rej >= 6) { this._rej = 0; this._base = { x: x, y: y }; this._raw = { x: x, y: y }; this._gyroSeen = true; this._gyroAt = performance.now(); }
                    return;
                }
                this._rej = 0;
                this._last_raw = { x: x, y: y };
                this._raw = { x: x, y: y };
                this._gyroSeen = true;
                this._gyroAt = performance.now();
                if (!this._base) this._base = { x: x, y: y };
            },

            _onMouse: function (e) {
                if (!this._wired) return;
                if (this._gyroLive()) return;
                if (this._dragging && e.pointerType !== 'touch') return;
                const f = this.follow / 100;
                this._target.x = ((e.clientX / window.innerWidth) * 2 - 1) * f;
                this._target.y = ((e.clientY / window.innerHeight) * 2 - 1) * f;
            },

            _gyroLive: function () {
                return this._gyroSeen && (performance.now() - this._gyroAt) < this.GYRO_STALE_MS;
            },

            _reduceMotion: function () {
                if (document.documentElement.classList.contains('lite-reduce-motion')) return true;
                if (!this._mq && window.matchMedia) this._mq = window.matchMedia('(prefers-reduced-motion: reduce)');
                return !!(this._mq && this._mq.matches);
            },

            _schedule: function () {
                if (!this._running || this._lost || document.hidden || this._raf !== null) return;
                if (typeof LiveWallpaper !== 'undefined' && LiveWallpaper.pauseReason && LiveWallpaper.pauseReason()) {
                    if (!this._pz) this._pz = setTimeout(() => { this._pz = null; this._last = 0; this._schedule(); }, 500);
                    return;
                }
                this._raf = requestAnimationFrame((ts) => this._frame(ts));
            },

            _frame: function (ts) {
                this._raf = null;
                if (!this._running || this._lost || document.hidden) return;
                if (window.PerfGuard && PerfGuard.isSaver() && this._last && ts - this._last < 30) { this._schedule(); return; }
                const dt = this._last ? Math.min(0.1, Math.max(0.001, (ts - this._last) / 1000)) : 0.016;
                this._last = ts;
                this._update(dt);
                this._draw();
                this._adapt(dt);
                this._schedule();
            },

            _update: function (dt) {
                this._syncInput();
                const reduce = this._reduceMotion();
                if (this._wired && this._gyroLive() && this._raw && this._base) {
                    const k = 1 - Math.exp(-dt / this.GYRO_BASELINE_TAU);
                    this._base.x += (this._raw.x - this._base.x) * k;
                    this._base.y += (this._raw.y - this._base.y) * k;
                    this._target.x = Math.tanh((this._raw.x - this._base.x) / this.GYRO_SAT_DEG);
                    this._target.y = Math.tanh((this._raw.y - this._base.y) / this.GYRO_SAT_DEG);
                }
                const s = 1 - Math.exp(-dt * this.INPUT_SMOOTH);
                this._cur.x += (this._target.x - this._cur.x) * s;
                this._cur.y += (this._target.y - this._cur.y) * s;
                const frozen = this._poseActive() && !this.pose.spin;
                if (!reduce && !frozen) this._yaw += this.AUTO_YAW_SPEED * (this.gargOK ? 1.8 : 1) * dt;
                this._time += dt;
                this._reduced = reduce;
            },

            _updateMatrices: function () {
                const amp = this._reduced ? 0.4 : 1;
                const ix = this._cur.x * amp, iy = this._cur.y * amp;
                const fx = this._poseActive(), P = this.pose, DEG = Math.PI / 180;
                const yaw = (fx ? (P.spin ? this._yaw : 0) + P.yaw * DEG : this._yaw) + ix * 0.35;
                const pitch = Math.max(0.3, Math.min(1.45, this.BASE_PITCH + (fx ? P.pitch * DEG : 0) + iy * 0.22));
                const cp = Math.cos(pitch);
                this._lookAt(this._mv, this.DIST * cp * Math.sin(yaw), this.DIST * Math.sin(pitch), this.DIST * cp * Math.cos(yaw));
                this._mv[12] += ix * 0.25;
                this._mv[13] += -iy * 0.15;
                const model = this._mul(new Float32Array(16), this._rotZ(-ix * 0.2), this._rotX(iy * 0.1));
                this._mul(this._mv, this._mv, model);
                if (fx && P.roll) this._mul(this._mv, this._rotZ(-P.roll * DEG), this._mv);
                const aspect = this.canvas.width / this.canvas.height;
                this._perspective(this._proj, this.FOV, aspect, 0.1, 30);
                if (fx) { this._proj[8] = -P.x / 50; this._proj[9] = -P.y / 50; }
            },

            _draw: function () {
                const gl = this.gl;
                if (!gl || !this.prog || this._lost || (gl.isContextLost && gl.isContextLost())) return;
                if (this.gargOK) { this._drawGargantua(); return; }
                this._updateMatrices();
                gl.viewport(0, 0, this.canvas.width, this.canvas.height);
                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.useProgram(this.prog);
                const L = this.loc;
                gl.uniformMatrix4fv(L.mv, false, this._mv);
                gl.uniformMatrix4fv(L.proj, false, this._proj);
                gl.uniform1f(L.k, this.canvas.height / (2 * Math.tan(this.FOV / 2)));
                gl.uniform1f(L.time, this._time);
                gl.uniform1f(L.twinkle, this._reduced ? 0 : 1);
                gl.uniform1f(L.maxpx, 28 * (this._dpr || 1));
                const C = this.color, tc = this._hexToRgb(C.tint);
                gl.uniform1f(L.hue, C.hue * Math.PI / 180);
                gl.uniform1f(L.sat, C.sat / 100);
                gl.uniform1f(L.bright, C.bright / 100);
                gl.uniform1f(L.mono, C.mono ? 1 : 0);
                gl.uniform3f(L.tint, tc[0], tc[1], tc[2]);
                const bhShow = this.bh && this.bh.on && this.bhProg && this._bhCounts;
                gl.uniform1f(L.dim, bhShow ? 0.92 : 0);
                gl.uniform1f(L.dimr, bhShow ? this.BH_RS * this.bh.size / 100 * 6.5 : 1);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
                const STRIDE = 28;
                gl.enableVertexAttribArray(L.pos);  gl.vertexAttribPointer(L.pos, 3, gl.FLOAT, false, STRIDE, 0);
                gl.enableVertexAttribArray(L.col);  gl.vertexAttribPointer(L.col, 3, gl.FLOAT, false, STRIDE, 12);
                gl.enableVertexAttribArray(L.size); gl.vertexAttribPointer(L.size, 1, gl.FLOAT, false, STRIDE, 24);
                this._genStep();
                gl.drawArrays(gl.POINTS, 0, Math.min(this.count, this._genN));
                gl.uniform1f(L.maxpx, 420 * (this._dpr || 1));
                gl.uniform1f(L.twinkle, 0);
                const bhOn = this.bh && this.bh.on && this.bhProg && this._bhCounts;
                if (bhOn) gl.uniform1f(L.bright, C.bright / 100 * 0.7);
                gl.drawArrays(gl.POINTS, this.MAX_POINTS, this.GLOW_N);
                if (bhOn) { gl.uniform1f(L.bright, C.bright / 100); this._drawBH(C, tc); }
            },

            _drawBH: function (C, tc) {
                const gl = this.gl, B = this.bhLoc, N = this._bhCounts;
                gl.useProgram(this.bhProg);
                gl.uniformMatrix4fv(B.mv, false, this._mv);
                gl.uniformMatrix4fv(B.proj, false, this._proj);
                gl.uniform1f(B.k, this.canvas.height / (2 * Math.tan(this.FOV / 2)));
                gl.uniform1f(B.time, this._time);
                gl.uniform1f(B.maxpx, 28 * (this._dpr || 1));
                gl.uniform1f(B.rs, this.BH_RS * this.bh.size / 100);
                gl.uniform1f(B.hue, C.hue * Math.PI / 180);
                gl.uniform1f(B.sat, C.sat / 100);
                gl.uniform1f(B.bright, C.bright / 100);
                gl.uniform1f(B.mono, C.mono ? 1 : 0);
                gl.uniform3f(B.tint, tc[0], tc[1], tc[2]);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.bhBuf);
                gl.enableVertexAttribArray(B.a); gl.vertexAttribPointer(B.a, 4, gl.FLOAT, false, 32, 0);
                gl.enableVertexAttribArray(B.c); gl.vertexAttribPointer(B.c, 4, gl.FLOAT, false, 32, 16);
                gl.uniform1f(B.side, 0);
                gl.drawArrays(gl.POINTS, 0, N.disk);
                gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
                gl.drawArrays(gl.TRIANGLE_STRIP, N.occ, 4);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
                gl.uniform1f(B.side, 1);
                gl.drawArrays(gl.POINTS, 0, N.disk);
                gl.drawArrays(gl.POINTS, N.disk, N.mid);
                gl.disableVertexAttribArray(B.a); gl.disableVertexAttribArray(B.c);
            },


            GARG_FS: `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_cam;   // x: azimut, y: yükseliş, z: yalpa (roll)
uniform vec2 u_off;   // sabit poz: ekranda konum kayması (yükseklik birimi)
uniform float u_zoom;
uniform float u_bright;
uniform float u_hue;
uniform float u_sat;
uniform float u_mono;
uniform vec3 u_tint;

float h11(float p){ p = fract(p*0.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){
  p = fract(p*vec3(0.1031,0.1030,0.0973)); p += dot(p, p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
float n3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x), f.y), f.z);
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }

vec3 starLayer(vec3 d, float scale, float prob, float size, float gain){
  vec3 p = d*scale; vec3 g = floor(p); vec3 f = fract(p);
  float e = h13(g+11.7);
  if (e > prob) return vec3(0.0);
  vec3 o = 0.25 + 0.5*h33(g);
  float dist = length(f-o);
  float br = smoothstep(size, 0.0, dist);
  br *= br;
  float m = h13(g+3.3);
  vec3 tint = mix(vec3(1.0,0.78,0.6), vec3(0.7,0.82,1.0), h13(g+5.9));
  return tint * br * gain * (0.35 + 1.4*m*m);
}
vec3 background(vec3 d){
  vec3 c = vec3(0.0);
  c += starLayer(d, 48.0, 0.065, 0.20, 1.4);
  c += starLayer(d, 110.0, 0.085, 0.22, 1.15);
  c += starLayer(d, 230.0, 0.115, 0.26, 0.95);
  float hz = fbm(d*2.6);
  c += vec3(0.012,0.013,0.017) * smoothstep(0.4,0.8,hz);
  return c;
}

vec3 diskColor(float T){
  vec3 c = mix(vec3(0.30,0.11,0.05), vec3(1.0,0.46,0.15), smoothstep(0.08,0.50,T));
  c = mix(c, vec3(1.0,0.90,0.74), smoothstep(0.50,1.0,T));
  return c;
}

vec3 hueSat(vec3 c){
  float cs = cos(u_hue), sn = sin(u_hue); vec3 k = vec3(0.57735);
  c = c*cs + cross(k,c)*sn + k*dot(k,c)*(1.0-cs);
  float l = dot(c, vec3(0.299,0.587,0.114));
  return mix(vec3(l), c, u_sat);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*u_res) / u_res.y - u_off;
  float cr = cos(u_cam.z), sr = sin(u_cam.z);
  uv = vec2(cr*uv.x - sr*uv.y, sr*uv.x + cr*uv.y);
  const float D = 36.0;
  float el = u_cam.y;
  float az = u_cam.x;
  vec3 cam = D * vec3(cos(el)*sin(az), sin(el), cos(el)*cos(az));
  vec3 fw = normalize(-cam);
  vec3 rt = normalize(cross(fw, vec3(0.0,1.0,0.0)));
  vec3 up = cross(rt, fw);
  float th = 0.34 / u_zoom;
  vec3 dir = normalize(fw + (uv.x*rt + uv.y*up)*th*2.0);

  vec3 pos = cam, vel = dir;
  vec3 col = vec3(0.0);
  float T = 1.0;
  float ringAcc = 0.0;
  int nc = 0;
  bool escaped = false;
  const float RIN = 2.9, ROUT = 15.5;
  const float SPIN = -1.0;   // -1: sol taraf bize yaklaşır (parlak), sağ taraf uzaklaşır (sönük)

  for (int i = 0; i < 150; i++){
    float r2 = dot(pos,pos), r = sqrt(r2);
    if (r < 1.0){ T = 0.0; break; }
    if (r > 50.0 && dot(pos,vel) > 0.0){ escaped = true; break; }
    vec3 hv = cross(pos, vel); float h2 = dot(hv,hv);
    float dt = clamp(0.065*(r-0.85), 0.018, 1.6);
    vec3 acc = -1.5*h2*pos/(r2*r2*r);
    vec3 npos = pos + vel*dt;
    vec3 nvel = vel + acc*dt;

    // thin volumetric haze around the disk plane
    float rr0 = length(pos.xz);
    if (rr0 > RIN && rr0 < ROUT){
      float hgt = 0.075*rr0;
      float k = exp(-(pos.y*pos.y)/(hgt*hgt));
      float tt = pow(RIN/rr0, 0.75);
      float gas = 1.0;
      if (k > 0.04){
        float a0 = atan(pos.z, pos.x);
        float om0 = 3.2/pow(rr0, 1.5);
        float ps0 = a0 - SPIN*u_time*om0 + 1.8*log(rr0);
        gas = 0.35 + 1.3*n3(vec3(rr0*1.6, cos(ps0)*1.4, sin(ps0)*1.4 + pos.y*0.9));
      }
      col += T * diskColor(tt*0.9) * tt*tt * k * gas * dt * 0.075;
    }
    // Foton küresi (r = 1.5 rs): dar bant; ışık burada deliğin etrafında dolanır
    ringAcc += exp(-abs(r-1.5)*22.0) * dt;

    // equatorial plane crossing
    if (pos.y * npos.y < 0.0){
      float s = pos.y/(pos.y-npos.y);
      vec3 hp = mix(pos, npos, s);
      float rr = length(hp.xz);
      if (rr > RIN && rr < ROUT){
        float tt = pow(RIN/rr, 0.75);
        float a = atan(hp.z, hp.x);
        float om = 3.2/pow(rr, 1.5);
        float ang = a - SPIN*u_time*om;                 // diferansiyel dönüş: iç kısım daha hızlı
        float ps = ang + 1.8*log(rr/RIN);              // sarmal (spiral) kollar
        // 3B gürültü + alan bükme (domain warp): akan gaz/toz bulutu
        vec3 q = vec3(rr*3.0, cos(ps)*1.9, sin(ps)*1.9);
        vec3 wq = vec3(fbm(q + vec3(0.0,0.0,u_time*0.03)), fbm(q + vec3(5.2,1.3,2.8)), 0.0);
        float cloud = fbm(q + (wq - 0.5)*1.5 + vec3(0.0,0.0,u_time*0.05));
        float fil = 1.0 - abs(2.0*n3(vec3(rr*15.0, cos(ps)*3.6, sin(ps)*3.6) + vec3(0.0,0.0,u_time*0.07)) - 1.0);
        float streak = cloud;
        float dens = 0.14 + 1.45*smoothstep(0.22, 0.85, cloud) + 0.50*fil*fil;
        float inner = smoothstep(RIN, RIN+0.55, rr);
        float outer = 1.0 - smoothstep(ROUT*0.55, ROUT, rr);
        // Doppler kayması: dönüş yönündeki (yaklaşan) taraf parlak ve sarı-beyaz, uzaklaşan taraf sönük ve kırmızımsı
        vec3 vd = SPIN * normalize(vec3(-hp.z, 0.0, hp.x));
        vec3 toCam = -normalize(nvel);
        float beta = clamp(0.95/sqrt(rr), 0.0, 0.62);
        float dop = 1.0/(1.0 - beta*dot(vd, toCam));
        float beam = clamp(pow(dop, 3.2), 0.12, 6.0);
        // Önden geçen disk gölge dairesini doldurmasın: gölge tam yuvarlak ve simsiyah kalsın
        float sd = length(uv) * th * 2.0 / 0.0722;   // gölge dairesine göre ekran uzaklığı (1 = gölge kenarı)
        float inShadow = mix(0.06, 1.0, smoothstep(0.98, 1.45, sd));
        float fade = (nc == 0) ? inShadow : 1.0;   // yalnızca gölge dairesinin içi/yakını söner; ön-arka ayrımı yok
        float second = (nc == 0) ? 1.0 : 0.55;   // mercekli 2. görüntüler daha sönük
        float I = tt*tt*1.55 * dens * inner * outer * beam * fade * second;
        vec3 c = diskColor(clamp(tt*pow(dop, 1.3), 0.0, 1.0));
        col += T * c * I;
        T *= 1.0 - clamp(0.80*inner*outer*(0.45+0.55*streak)*fade, 0.0, 0.95);
        nc++;
        if (T < 0.02) break;
      }
    }
    pos = npos; vel = nvel;
  }
  if (escaped) {
    // Uzak alanda mercekleme yıldızları çizgiye çevirmesin: deliğe uzaklaştıkça bükülmeyi azalt
    float ang = length(uv) * th * 2.0;
    float w = 1.0 - smoothstep(0.10, 0.36, ang);
    vec3 bd = normalize(mix(dir, normalize(vel), w));
    col += T * background(bd);
  }
  // Foton halkası: ince ve çok parlak; doygunluk ile gölge kenarında keskin bir çizgi verir
  // Yalnızca kaçan ışınlar: deliğe düşenler gölgenin içini doldurmaz (siyah kalır)
  float ringI = escaped ? (1.0 - exp(-ringAcc*1.4)) : 0.0;
  col += vec3(1.0,0.92,0.78) * ringI * 0.9;

  col *= u_bright;
  float l0 = dot(col, vec3(0.299,0.587,0.114));
  col = hueSat(col);
  col = mix(col, u_tint*(l0*1.7), u_mono);
  col = 1.0 - exp(-col*1.25);
  col = pow(col, vec3(0.92));
  // Premultiplied alpha: arka plan (kaçan ışın) şeffaf kalır, çevre noktaları altta görünür;
  // olay ufku ve opak disk ise tamamen örter.
  float alphaOut = escaped ? clamp(1.0 - T, 0.0, 1.0) : 1.0;
  col += (h13(vec3(gl_FragCoord.xy, u_time))-0.5)/255.0 * alphaOut;
  gl_FragColor = vec4(col, alphaOut);
}
`,

            GARG_Q_DEFAULT: 65,
            _gqKey: function () {
                return (typeof wpKey === 'function') ? wpKey('galaxy_garg_quality') : 'berkeos_galaxy_garg_quality';
            },
            _loadGargQuality: function () {
                try {
                    const v = localStorage.getItem(this._gqKey());
                    if (v !== null && isFinite(Number(v))) return Math.max(10, Math.min(100, Math.round(Number(v))));
                } catch (e) {}
                return null;
            },
            setGargQuality: function (n) {
                n = Math.max(10, Math.min(100, Math.round(Number(n)) || this.GARG_Q_DEFAULT));
                try { localStorage.setItem(this._gqKey(), String(n)); } catch (e) {}
                this._gUserQ = true; this._gScale = n / 100; this._gAdapt = 3;
                if (this.gargOK && this.canvas) this._resize();
                return n;
            },
            getGargQuality: function () {
                const q = this._loadGargQuality();
                return q !== null ? q : Math.round(this._gScale * 100);
            },
            resetGargQuality: function () {
                try { localStorage.removeItem(this._gqKey()); } catch (e) {}
                this._gUserQ = false; this._gScale = this.GARG_Q_DEFAULT / 100;
                this._gAdapt = 0; this._gSlowAccum = 0; this._gSlowFrames = 0;
                if (this.gargOK && this.canvas) this._resize();
                return this.GARG_Q_DEFAULT;
            },

            generateSky: function (n, st) {
                const st0 = st || {};
                const rng = st0.rng || (st0.rng = this._rng(this.SEED ^ 0x5bd1e995));
                const out = new Float32Array(n * 7);
                for (let i = 0; i < n; i++) {
                    const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sn = Math.sqrt(1 - u * u);
                    const rr = 1.2 + 8.5 * Math.cbrt(rng());
                    const k = i * 7, m = rng(), q = rng();
                    out[k] = sn * Math.cos(th) * rr; out[k + 1] = u * rr; out[k + 2] = sn * Math.sin(th) * rr;
                    let r = 0.88, g = 0.92, b = 1.0;
                    if (m < 0.18) { r = 1.0; g = 0.78; b = 0.60; } else if (m < 0.45) { r = 0.62; g = 0.78; b = 1.0; }
                    const br = 0.35 + 0.65 * q * q;
                    out[k + 3] = r * br; out[k + 4] = g * br; out[k + 5] = b * br;
                    out[k + 6] = rr * (0.8 + 1.8 * rng() * rng()) / 1500;
                }
                return out;
            },
            _ensureSky: function (n) {
                const gl = this.gl;
                if (!gl || !this.gPtsBuf || this._skyN >= n) return;
                if (!this._skyState) {
                    this._skyState = {};
                    gl.bindBuffer(gl.ARRAY_BUFFER, this.gPtsBuf);
                    gl.bufferData(gl.ARRAY_BUFFER, this.MAX_POINTS * 28, gl.STATIC_DRAW);
                }
                const m = Math.min(this.LAZY_CHUNK, n - this._skyN);
                const data = this.generateSky(m, this._skyState);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.gPtsBuf);
                gl.bufferSubData(gl.ARRAY_BUFFER, this._skyN * 28, data);
                this._skyN += m;
            },

            _setupGargantua: function () {
                const gl = this.gl;
                this.gProg = null; this.gBuf = null; this.gPtsBuf = null; this._skyN = 0; this._skyState = null;
                const mk = (type, src) => {
                    const sh = gl.createShader(type);
                    gl.shaderSource(sh, src); gl.compileShader(sh);
                    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
                    return sh;
                };
                const v = mk(gl.VERTEX_SHADER, 'attribute vec2 a_p; void main(){ gl_Position = vec4(a_p, 0.0, 1.0); }');
                const f = mk(gl.FRAGMENT_SHADER, this.GARG_FS);
                if (!v || !f) return false;
                const p = gl.createProgram();
                gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
                gl.deleteShader(v); gl.deleteShader(f);
                if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return false; }
                const U = (n) => gl.getUniformLocation(p, n);
                this.gLoc = {
                    a: gl.getAttribLocation(p, 'a_p'), res: U('u_res'), time: U('u_time'), cam: U('u_cam'), off: U('u_off'), zoom: U('u_zoom'),
                    bright: U('u_bright'), hue: U('u_hue'), sat: U('u_sat'), mono: U('u_mono'), tint: U('u_tint')
                };
                this.gBuf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, this.gBuf);
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
                this.gPtsBuf = gl.createBuffer();
                this._gmv = new Float32Array(16); this._gproj = new Float32Array(16);
                const q = this._loadGargQuality();
                this._gUserQ = q !== null;
                this._gScale = q !== null ? q / 100 : this.GARG_Q_DEFAULT / 100;
                this.gProg = p;
                gl.clearColor(0, 0, 0, 1);
                return true;
            },

            _gargCam: function () {
                const amp = this._reduced ? 0.4 : 1;
                const fx = this._poseActive(), P = this.pose, DEG = Math.PI / 180;
                const sway = (this._reduced || (fx && !P.spin)) ? 0 : 1;
                return {
                    az: (fx ? (P.spin ? this._yaw : 0) + P.yaw * DEG : this._yaw) + this._cur.x * amp * 0.22,
                    el: 0.185 + (fx ? P.pitch * DEG : 0) + this._cur.y * amp * 0.09 + sway * 0.03 * Math.sin(this._time * 0.17),
                    roll: (fx ? P.roll * DEG : 0) + sway * 0.05 * Math.sin(this._time * 0.13)
                };
            },

            _drawGargantua: function () {
                const gl = this.gl, G = this.gLoc;
                if (!gl || !this.gProg || this._lost || (gl.isContextLost && gl.isContextLost())) return;
                const cam = this._gargCam();
                const C = this.color, tc = this._hexToRgb(C.tint);
                const size = (this.bh && this.bh.size) ? this.bh.size / 100 : 1;
                const zoom = Math.max(0.4, Math.min(2.5, size));
                const W = this.canvas.width, H = this.canvas.height;
                gl.viewport(0, 0, W, H);
                gl.clear(gl.COLOR_BUFFER_BIT);

                const n = Math.min(this.count | 0, this.MAX_POINTS);
                if (n > 0 && this.prog && this.loc) {
                    this._ensureSky(n);
                    const cx = Math.cos(cam.el) * Math.sin(cam.az), cy = Math.sin(cam.el), cz = Math.cos(cam.el) * Math.cos(cam.az);
                    this._lookAt(this._gmv, cx * 0.02, cy * 0.02, cz * 0.02);
                    const rz = this._rotZ(-cam.roll);
                    this._mul(this._gmv, rz, this._gmv);
                    const fovy = 2 * Math.atan(0.34 / zoom);
                    this._perspective(this._gproj, fovy, W / H, 0.1, 40);
                    if (this._poseActive()) { this._gproj[8] = -this.pose.x / 50; this._gproj[9] = -this.pose.y / 50; }
                    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
                    gl.useProgram(this.prog);
                    const L = this.loc;
                    gl.uniformMatrix4fv(L.mv, false, this._gmv);
                    gl.uniformMatrix4fv(L.proj, false, this._gproj);
                    gl.uniform1f(L.k, H / (2 * Math.tan(fovy / 2)));
                    gl.uniform1f(L.time, this._time);
                    gl.uniform1f(L.twinkle, this._reduced ? 0 : 1);
                    gl.uniform1f(L.maxpx, 28 * (this._dpr || 1));
                    gl.uniform1f(L.hue, C.hue * Math.PI / 180);
                    gl.uniform1f(L.sat, C.sat / 100);
                    gl.uniform1f(L.bright, C.bright / 100);
                    gl.uniform1f(L.mono, C.mono ? 1 : 0);
                    gl.uniform3f(L.tint, tc[0], tc[1], tc[2]);
                    gl.uniform1f(L.dim, 0);
                    gl.uniform1f(L.dimr, 1);
                    gl.bindBuffer(gl.ARRAY_BUFFER, this.gPtsBuf);
                    const STRIDE = 28;
                    gl.enableVertexAttribArray(L.pos);  gl.vertexAttribPointer(L.pos, 3, gl.FLOAT, false, STRIDE, 0);
                    gl.enableVertexAttribArray(L.col);  gl.vertexAttribPointer(L.col, 3, gl.FLOAT, false, STRIDE, 12);
                    gl.enableVertexAttribArray(L.size); gl.vertexAttribPointer(L.size, 1, gl.FLOAT, false, STRIDE, 24);
                    gl.drawArrays(gl.POINTS, 0, Math.min(n, this._skyN));
                    gl.disableVertexAttribArray(L.pos); gl.disableVertexAttribArray(L.col); gl.disableVertexAttribArray(L.size);
                }

                gl.useProgram(this.gProg);
                gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                gl.uniform2f(G.res, W, H);
                gl.uniform1f(G.time, this._reduced ? this._time * 0.15 : this._time);
                gl.uniform3f(G.cam, cam.az, cam.el, cam.roll);
                { const fx = this._poseActive(); gl.uniform2f(G.off, fx ? this.pose.x / 50 * (W / H) / 2 : 0, fx ? this.pose.y / 50 / 2 : 0); }
                gl.uniform1f(G.zoom, zoom);
                gl.uniform1f(G.bright, C.bright / 100);
                gl.uniform1f(G.hue, C.hue * Math.PI / 180);
                gl.uniform1f(G.sat, C.sat / 100);
                gl.uniform1f(G.mono, C.mono ? 1 : 0);
                gl.uniform3f(G.tint, tc[0], tc[1], tc[2]);
                gl.bindBuffer(gl.ARRAY_BUFFER, this.gBuf);
                gl.enableVertexAttribArray(G.a); gl.vertexAttribPointer(G.a, 2, gl.FLOAT, false, 0, 0);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                gl.disableVertexAttribArray(G.a);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            },

            _adaptG: function (dt) {
                if (this._gUserQ || this._frames <= 12 || this._gAdapt >= 3) return;
                if (this._skyN < Math.min(this.count | 0, this.MAX_POINTS)) { this._gSlowAccum = 0; this._gSlowFrames = 0; return; }
                this._gSlowAccum += dt; this._gSlowFrames++;
                if (this._gSlowFrames >= 40) {
                    const fps = this._gSlowFrames / this._gSlowAccum;
                    if (fps < 38 && this._gScale > 0.36) { this._gScale = Math.max(0.35, this._gScale * 0.8); this._gAdapt++; this._resize(); }
                    else this._gAdapt = 3;
                    this._gSlowAccum = 0; this._gSlowFrames = 0;
                }
            },

            _adapt: function (dt) {
                this._frames++;
                this._fpsEma = this._fpsEma ? this._fpsEma * 0.95 + (1 / dt) * 0.05 : 1 / dt;
                if (this.gargOK) { this._adaptG(dt); return; }
                if (this._genState && this._genN < Math.min(this.count | 0, this.MAX_POINTS)) { this._slowAccum = 0; this._slowFrames = 0; return; }
                if (this._userCount || this._frames <= 20 || this._adapted >= 3) return;
                this._slowAccum += dt; this._slowFrames++;
                if (this._slowFrames >= 60) {
                    const fps = this._slowFrames / this._slowAccum;
                    if (fps < 40 && this.count > 1500) {
                        this.count = Math.max(1500, Math.round(this.count * 0.65));
                        this._adapted++;
                    } else {
                        this._adapted = 3;
                    }
                    this._slowAccum = 0; this._slowFrames = 0;
                }
            },

            destroy: function () {
                this._running = false;
                if (this._raf !== null) { cancelAnimationFrame(this._raf); this._raf = null; }
                this._unbind();
                const gl = this.gl;
                if (gl) {
                    try {
                        if (this.buf) gl.deleteBuffer(this.buf);
                        if (this.prog) gl.deleteProgram(this.prog);
                        const ext = gl.getExtension && gl.getExtension('WEBGL_lose_context');
                        if (ext) ext.loseContext();
                    } catch (e) {}
                }
                if (this.canvas) this.canvas.remove();
                this.canvas = null; this.gl = null; this.prog = null; this.buf = null; this.loc = null;
                this.gProg = null; this.gBuf = null; this.gPtsBuf = null; this._skyN = 0; this._skyState = null; this._genState = null; this._genN = 0; this.gLoc = null; this.gargOK = false;
                try { document.documentElement.classList.remove('gargantua-active'); } catch (e) {}
                this._gAdapt = 0; this._gSlowAccum = 0; this._gSlowFrames = 0;
                this._lost = false; this._last = 0; this._dragging = false;
                this._cur.x = 0; this._cur.y = 0; this._target.x = 0; this._target.y = 0;
                this._frames = 0; this._adapted = 0; this._slowAccum = 0; this._slowFrames = 0; this._fpsEma = 0;
                if (!this._userCount) this.count = 0;
            },

            state: function () {
                return {
                    running: this._running, scheduled: this._raf !== null, wired: this._wired, gyroSeen: this._gyroSeen,
                    dragging: this._dragging, cur: { x: this._cur.x, y: this._cur.y }, target: { x: this._target.x, y: this._target.y },
                    yaw: this._yaw, pose: Object.assign({}, this.pose), poseActive: this._poseActive(), count: this.count, fps: this._fpsEma, mv: Array.from(this._mv),
                    canvasInDom: !!(this.canvas && document.body.contains(this.canvas))
                };
            },

            probeLitPixels: function () {
                if (!this.gl) return 0;
                this._updateMatrices();
                this._draw();
                const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
                const px = new Uint8Array(w * h * 4);
                gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
                let lit = 0;
                for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 120) lit++;
                return lit;
            }
        };

        window.GalaxyWallpaper = GalaxyWallpaper;
