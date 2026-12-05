
        const GyroParallax = {
            STORE_KEY: 'berkeos_gyro_parallax',
            enabled: localStorage.getItem('berkeos_gyro_parallax') === 'on',
            active: false,
            usingGyro: false,

            lerpFactor: 0.08,
            targetX: 0, targetY: 0,
            curX: 0, curY: 0,
            baseBeta: null,
            baseGamma: null,
            raf: null,

            LAYER_BG_PX: 10,
            LAYER_ORB_PX: 26,
            LAYER_PARTICLES_PX: 42,

            init: function() {
                if (this.enabled) this.start(true);
            },

            isIOSPermissionAPI: function() {
                return typeof DeviceOrientationEvent !== 'undefined' &&
                       typeof DeviceOrientationEvent.requestPermission === 'function';
            },

            requestPermission: async function(silent) {
                if (this.isIOSPermissionAPI()) {
                    try {
                        const res = await DeviceOrientationEvent.requestPermission();
                        return res === 'granted';
                    } catch (e) {
                        return false;
                    }
                }
                return true;
            },

            setEnabled: async function(on) {
                this.enabled = on;
                if (on) localStorage.setItem(this.STORE_KEY, 'on');
                else localStorage.removeItem(this.STORE_KEY);
                if (on) {
                    await this.start(false);
                } else {
                    this.stop();
                }
            },

            start: async function(silent) {
                if (this.active || this._starting) return;
                this._starting = true;
                let granted;
                try { granted = await this.requestPermission(silent); }
                finally { this._starting = false; }
                if (!this.enabled) return;
                if (granted) {
                    window.addEventListener('deviceorientation', GyroParallax._onOrientation, true);
                } else if (!silent && typeof showNotification === 'function') {
                    showNotification(
                        t('gyro.title', '🧭 Jiroskop Parallax'),
                        t('gyro.denied', 'Jiroskop izni verilmedi — fare hareketiyle devam ediliyor.'),
                        '⚠️'
                    );
                }
                window.addEventListener('mousemove', GyroParallax._onMouse, true);
                this.active = true;
                this._loop();
            },

            stop: function() {
                window.removeEventListener('deviceorientation', GyroParallax._onOrientation, true);
                window.removeEventListener('mousemove', GyroParallax._onMouse, true);
                if (this.raf) cancelAnimationFrame(this.raf);
                this.raf = null;
                this.active = false;
                this.usingGyro = false;
                this.baseBeta = null;
                this.baseGamma = null;
                this._raw = null; this._lastRaw = null; this._rej = 0; this._t = 0;
                this.targetX = 0; this.targetY = 0;
                this.curX = 0; this.curY = 0;
                this._render(0, 0);
            },

            _onOrientation: function(e) {
                if (e.beta === null || e.gamma === null || e.beta === undefined || e.gamma === undefined) return;
                const G = GyroParallax;
                let ang = 0;
                try { ang = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (typeof window.orientation === 'number' ? ((window.orientation % 360) + 360) % 360 : 0); } catch (err) {}
                let gx, gy;
                switch (ang) {
                    case 90:  gx = e.beta;   gy = -e.gamma; break;
                    case 180: gx = -e.gamma; gy = -e.beta;  break;
                    case 270: gx = -e.beta;  gy = e.gamma;  break;
                    default:  gx = e.gamma;  gy = e.beta;
                }
                const lr = G._lastRaw;
                if (lr && (Math.abs(gx - lr.x) > 25 || Math.abs(gy - lr.y) > 25)) {
                    G._rej = (G._rej || 0) + 1;
                    G._lastRaw = { x: gx, y: gy };
                    if (G._rej >= 6) { G._rej = 0; G.baseGamma = gx; G.baseBeta = gy; G._raw = { x: gx, y: gy }; G.usingGyro = true; }
                    return;
                }
                G._rej = 0;
                G._lastRaw = { x: gx, y: gy };
                G._raw = { x: gx, y: gy };
                G.usingGyro = true; if (G.active && !G.raf) G.raf = requestAnimationFrame(G._loop);
                if (G.baseBeta === null) { G.baseGamma = gx; G.baseBeta = gy; }
            },

            _onMouse: function(e) {
                if (GyroParallax.usingGyro) return;
                const nx = (e.clientX / window.innerWidth) * 2 - 1;
                const ny = (e.clientY / window.innerHeight) * 2 - 1;
                GyroParallax.targetX = -nx;
                GyroParallax.targetY = -ny;
                if (GyroParallax.active && !GyroParallax.raf) GyroParallax.raf = requestAnimationFrame(GyroParallax._loop);
            },

            _loop: function() {
                const G = GyroParallax;
                const now = performance.now();
                const dt = G._t ? Math.min(0.1, Math.max(0.001, (now - G._t) / 1000)) : 0.016;
                G._t = now;
                if (G.usingGyro && G._raw && G.baseBeta !== null) {
                    const k = 1 - Math.exp(-dt / 10);
                    G.baseGamma += (G._raw.x - G.baseGamma) * k;
                    G.baseBeta  += (G._raw.y - G.baseBeta) * k;
                    G.targetX = -Math.tanh((G._raw.x - G.baseGamma) / 18);
                    G.targetY = -Math.tanh((G._raw.y - G.baseBeta) / 18);
                }
                const f = 1 - Math.pow(1 - G.lerpFactor, dt * 60);
                G.curX += (G.targetX - G.curX) * f;
                G.curY += (G.targetY - G.curY) * f;
                GyroParallax._render(GyroParallax.curX, GyroParallax.curY);
                if (!G.usingGyro && Math.abs(G.targetX - G.curX) < 0.0005 && Math.abs(G.targetY - G.curY) < 0.0005) {
                    G.raf = null; G._t = 0; return;
                }
                GyroParallax.raf = requestAnimationFrame(GyroParallax._loop);
            },

            _render: function(x, y) {
                const bg = document.getElementById('bg-container');
                if (bg) {
                    const px = (x * GyroParallax.LAYER_BG_PX).toFixed(1);
                    const py = (y * GyroParallax.LAYER_BG_PX).toFixed(1);
                    bg.style.backgroundPosition = `calc(50% + ${px}px) calc(50% + ${py}px)`;
                }
                const orbLayer = document.getElementById('orb-parallax-layer');
                if (orbLayer) {
                    const px = (x * GyroParallax.LAYER_ORB_PX).toFixed(1);
                    const py = (y * GyroParallax.LAYER_ORB_PX).toFixed(1);
                    orbLayer.style.transform = `translate3d(${px}px, ${py}px, 0)`;
                }
                const particles = document.getElementById('particles');
                if (particles) {
                    const px = (x * GyroParallax.LAYER_PARTICLES_PX).toFixed(1);
                    const py = (y * GyroParallax.LAYER_PARTICLES_PX).toFixed(1);
                    particles.style.transform = `translate3d(${px}px, ${py}px, 0)`;
                }
            }
        };

        function clampNum(v, min, max) {
            return Math.max(min, Math.min(max, v));
        }

        window.GyroParallax = GyroParallax;
