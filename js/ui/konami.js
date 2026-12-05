
        const Konami = {
            SEQUENCE: ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'],
            SEEN_KEY: 'berkeos_konami_seen',
            _progress: 0,

            init: function() {
                document.addEventListener('keydown', (e) => this._onKey(e), true);
            },

            _onKey: function(e) {
                const tag = (e.target && e.target.tagName) || '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) {
                    this._progress = 0;
                    return;
                }
                const expected = this.SEQUENCE[this._progress];
                const key = (e.key.length === 1) ? e.key.toLowerCase() : e.key;
                if (key === expected) {
                    this._progress++;
                    if (this._progress === this.SEQUENCE.length) {
                        this._progress = 0;
                        this.trigger();
                    }
                } else {
                    this._progress = (key === this.SEQUENCE[0]) ? 1 : 0;
                }
            },

            trigger: function() {
                this._confettiBurst();
                this._rainbowPulse();
                if (typeof Achievements !== 'undefined') Achievements.unlock('konami');
                const firstTime = localStorage.getItem(this.SEEN_KEY) !== 'true';
                try { localStorage.setItem(this.SEEN_KEY, 'true'); } catch (e) {}
                if (typeof showNotification === 'function') {
                    showNotification(
                        '🎮 ' + t('konami.title', 'Konami Kodu!'),
                        firstTime
                            ? t('konami.msg_first', 'Gizli bir başarım buldun: "Eski Kafa Oyuncu" 🏆')
                            : t('konami.msg_again', 'Yine mi? Klasikleri seviyorsun anlaşılan 😄'),
                        '🕹️', true
                    );
                }
            },

            _confettiBurst: function() {
                const canvas = document.createElement('canvas');
                canvas.style.cssText = 'position:fixed;inset:0;z-index:999999;pointer-events:none;';
                document.body.appendChild(canvas);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const W = window.innerWidth, H = window.innerHeight;
                canvas.width = W * dpr; canvas.height = H * dpr;
                canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
                const ctx = canvas.getContext('2d');
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

                const colors = ['#00D4FF', '#FF4757', '#FFD700', '#4CD97B', '#B388FF', '#FF8A65'];
                const pieces = Array.from({ length: 140 }, () => ({
                    x: Math.random() * W,
                    y: -20 - Math.random() * H * 0.5,
                    w: 6 + Math.random() * 6,
                    h: 8 + Math.random() * 10,
                    vy: 2.2 + Math.random() * 3.2,
                    vx: (Math.random() - 0.5) * 2.2,
                    rot: Math.random() * Math.PI * 2,
                    vr: (Math.random() - 0.5) * 0.25,
                    color: colors[Math.floor(Math.random() * colors.length)]
                }));

                const start = performance.now();
                const DURATION = 2600;
                function frame(ts) {
                    const elapsed = ts - start;
                    ctx.clearRect(0, 0, W, H);
                    const fadeOut = elapsed > DURATION - 500 ? Math.max(0, (DURATION - elapsed) / 500) : 1;
                    pieces.forEach(p => {
                        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
                        ctx.save();
                        ctx.globalAlpha = fadeOut;
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot);
                        ctx.fillStyle = p.color;
                        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                        ctx.restore();
                    });
                    if (elapsed < DURATION) {
                        requestAnimationFrame(frame);
                    } else {
                        canvas.remove();
                    }
                }
                requestAnimationFrame(frame);
            },

            _rainbowPulse: function() {
                const bg = document.getElementById('bg-container');
                if (!bg) return;
                bg.classList.add('konami-rainbow');
                setTimeout(() => bg.classList.remove('konami-rainbow'), 1800);
            }
        };

        Konami.init();
