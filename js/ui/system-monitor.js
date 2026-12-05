
        const SystemMonitor = {
            cpu: 0, ram: 0, disk: 0, net: 0,
            cpuF: 0,
            HIST: 60,
            history: { cpu: [], ram: [], net: [], disk: [] },
            stats: {
                heapUsed: 0, heapTotal: 0, heapLimit: 0, memReal: false,
                busyMs: 0, lagMs: 0, frameMs: 0, fps: 0, longTasks: 0, longTaskTotal: 0,
                netBps: 0, netTotal: 0, netReq: 0, diskBps: 0, diskTotal: 0,
                storageUsed: 0, storageQuota: 0, nodes: 0
            },
            ioByApp: {},
            _t0: performance.now(), _last: performance.now(), _busy: 0, _frames: 0, _frameSum: 0, _lastF: 0,
            _netB: 0, _diskB: 0, _started: false, _fgAt: 0, _fg: 'kernel', _n: 0,

            fgApp: function() {
                const n = performance.now();
                if (n - this._fgAt > 400) {
                    this._fgAt = n;
                    const w = document.querySelector('#window-container .window.active:not(.minimized)');
                    this._fg = (w && w.dataset.app) || 'kernel';
                }
                return this._fg;
            },
            _io: function(kind, bytes) {
                if (!bytes || bytes < 0) return;
                const k = kind === 'disk' ? '_diskB' : '_netB';
                this[k] += bytes;
                const id = this.fgApp();
                const o = this.ioByApp[id] || (this.ioByApp[id] = { disk: 0, net: 0 });
                o[kind] += bytes;
                this.stats[kind === 'disk' ? 'diskTotal' : 'netTotal'] += bytes;
            },
            _size: function(v) {
                try {
                    if (v == null) return 0;
                    if (typeof v === 'string') return v.length;
                    if (v instanceof Blob) return v.size;
                    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) return v.byteLength;
                    return JSON.stringify(v).length;
                } catch (e) { return 256; }
            },

            _start: function() {
                if (this._started) return;
                this._started = true;
                const self = this;
                try {
                    new PerformanceObserver(list => {
                        list.getEntries().forEach(e => { self._busy += e.duration; self.stats.longTasks++; self.stats.longTaskTotal += e.duration; });
                    }).observe({ type: 'longtask', buffered: false });
                } catch (e) {}
                try {
                    new PerformanceObserver(list => {
                        list.getEntries().forEach(e => {
                            self.stats.netReq++;
                            self._io('net', e.transferSize || e.encodedBodySize || e.decodedBodySize || 0);
                        });
                    }).observe({ type: 'resource', buffered: false });
                } catch (e) {}
                try {
                    const sp = Storage.prototype, orig = sp.setItem;
                    sp.setItem = function(k, v) { try { self._io('disk', String(k).length + String(v).length); } catch (e) {} return orig.apply(this, arguments); };
                } catch (e) {}
                try {
                    const op = IDBObjectStore.prototype;
                    ['put', 'add'].forEach(m => {
                        const o = op[m];
                        op[m] = function(v) { try { self._io('disk', self._size(v)); } catch (e) {} return o.apply(this, arguments); };
                    });
                } catch (e) {}
                const loop = ts => {
                    if (self._lastF) { const d = ts - self._lastF; if (d < 1000) { self._frames++; self._frameSum += d; } }
                    self._lastF = ts; requestAnimationFrame(loop);
                };
                requestAnimationFrame(loop);
                this._refreshStorage();
            },

            _refreshStorage: function() {
                try {
                    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => {
                        this.stats.storageUsed = e.usage || 0; this.stats.storageQuota = e.quota || 0;
                    }).catch(() => {});
                } catch (e) {}
            },

            tick: function() {
                this._start();
                const now = performance.now(), dt = now - this._last, st = this.stats;
                if (this._n > 0 && dt < 600) return;
                this._last = now; this._n++;
                if (dt > 6000) {
                    this._busy = 0; this._frames = 0; this._frameSum = 0; this._netB = 0; this._diskB = 0; return;
                }
                const lag = this._n > 1 ? Math.max(0, dt - 2000) : 0;
                const busyFrac = Math.min(1, this._busy / dt);
                const avgFrame = this._frames ? this._frameSum / this._frames : 16.7;
                const frameLoad = this._frames ? Math.max(0, Math.min(1, (avgFrame - 17) / 33)) : 0;
                const lagFrac = Math.max(0, Math.min(1, lag / 300));
                const raw = 100 * Math.min(1, busyFrac + 0.5 * frameLoad + 0.5 * lagFrac);
                this.cpuF = this.cpuF * 0.4 + raw * 0.6;
                if (this.cpuF < 0.05) this.cpuF = 0;
                this.cpu = Math.round(this.cpuF);
                st.busyMs = this._busy; st.lagMs = lag; st.frameMs = avgFrame;
                st.fps = this._frames ? Math.round(this._frames * 1000 / dt) : 0;
                this._busy = 0; this._frames = 0; this._frameSum = 0;

                const pm = performance.memory;
                st.nodes = document.getElementsByTagName('*').length;
                if (pm) { st.memReal = true; st.heapUsed = pm.usedJSHeapSize; st.heapTotal = pm.totalJSHeapSize; st.heapLimit = pm.jsHeapSizeLimit; }
                else { st.memReal = false; st.heapUsed = st.nodes * 1500 + 6e6; st.heapTotal = st.heapUsed * 1.25; st.heapLimit = (navigator.deviceMemory || 4) * 5e8; }
                this.ram = Math.max(0, Math.min(100, Math.round(100 * st.heapUsed / (st.heapTotal || 1))));

                st.diskBps = this._diskB * 1000 / dt; st.netBps = this._netB * 1000 / dt;
                this._diskB = 0; this._netB = 0;
                this.disk = Math.max(0, Math.min(100, Math.round(100 * st.diskBps / 1e7)));
                const link = (navigator.connection && navigator.connection.downlink) ? navigator.connection.downlink : 10;
                this.net = Math.max(0, Math.min(100, Math.round(100 * (st.netBps * 8) / (link * 1e6))));
                if (this._n % 15 === 1) this._refreshStorage();

                const h = this.history;
                h.cpu.push(this.cpuF); h.ram.push(this.ram); h.net.push(this.net); h.disk.push(this.disk);
                ['cpu', 'ram', 'net', 'disk'].forEach(k => { while (h[k].length > this.HIST) h[k].shift(); });
                this.render();
            },

            render: function() {
                const widget = document.getElementById('sysmonitor-widget');
                if (widget) {
                    const cpuText = widget.querySelector('#sm-cpu-text');
                    const ramText = widget.querySelector('#sm-ram-text');
                    if (cpuText) cpuText.textContent = '%' + this.cpu;
                    if (ramText) ramText.textContent = '%' + this.ram;
                    drawTaskMgrSpark('sm-spark-cpu', this.history.cpu, '#00D4FF');
                    drawTaskMgrSpark('sm-spark-ram', this.history.ram, '#FFC107');
                }
                if (typeof renderTaskManager === 'function' && document.querySelector('.window[data-app="taskmgr"]')) renderTaskManager();
            }
        };

        function drawTaskMgrSpark(canvasId, data, color, opts) {
            opts = opts || {};
            const canvas = opts.el || document.getElementById(canvasId);
            if (!canvas || !data || !data.length) return;
            const dpr = window.devicePixelRatio || 1;
            const w = canvas.clientWidth || 260, h = canvas.clientHeight || 46;
            if (!w || !h) return;
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
            const ctx = canvas.getContext('2d');
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, w, h);
            const max = opts.max || 100, len = opts.len || (SystemMonitor.HIST || 60);
            if (opts.grid) {
                ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
                for (let i = 1; i < 10; i++) { const x = Math.round(w * i / 10) + .5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
                for (let i = 1; i < 4; i++) { const y = Math.round(h * i / 4) + .5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
            }
            const step = w / (len - 1), off = len - data.length;
            ctx.beginPath();
            data.forEach((v, i) => {
                const x = (i + off) * step, y = h - Math.min(1, v / max) * (h - 4) - 2;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
            if (opts.fill !== false) {
                ctx.lineTo((data.length - 1 + off) * step, h); ctx.lineTo(off * step, h); ctx.closePath();
                const grad = ctx.createLinearGradient(0, 0, 0, h);
                grad.addColorStop(0, color + '55'); grad.addColorStop(1, color + '08');
                ctx.fillStyle = grad; ctx.fill();
            }
        }

        function setupSystemMonitorWidget() {
            const container = document.getElementById('desktop-widgets');
            if (!container || document.getElementById('sysmonitor-widget')) return;
            const widget = document.createElement('div');
            widget.id = 'sysmonitor-widget';
            widget.className = 'widget-clock-block';
            widget.style.cssText = 'padding:10px 14px;min-width:160px;cursor:pointer;';
            widget.onclick = () => openApp('taskmgr');
            widget.innerHTML = `
                <div style="font-size:10.5px;color:#9aa4b2;margin-bottom:6px;">📊 ${t('sysmonitor.title', 'Sistem İzleme')}</div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2px;"><span style="font-size:10px;color:#ccc;">CPU</span><span id="sm-cpu-text" style="font-size:11px;font-weight:700;color:#00D4FF;">%0</span></div>
                <canvas id="sm-spark-cpu" style="width:100%;height:24px;display:block;margin-bottom:6px;"></canvas>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2px;"><span style="font-size:10px;color:#ccc;">RAM</span><span id="sm-ram-text" style="font-size:11px;font-weight:700;color:#FFC107;">%0</span></div>
                <canvas id="sm-spark-ram" style="width:100%;height:24px;display:block;"></canvas>
            `;
            container.appendChild(widget);
        }
