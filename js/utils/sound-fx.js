
        const SoundFX = {
            STORE_KEY: 'berkeos_disk_sound',
            enabled: localStorage.getItem('berkeos_disk_sound') !== 'off',
            _ctx: null,
            _lastPlay: 0,
            _minGapMs: 90,

            setEnabled: function(on) {
                this.enabled = on;
                if (on) localStorage.removeItem(this.STORE_KEY);
                else localStorage.setItem(this.STORE_KEY, 'off');
            },

            _getCtx: function() {
                if (this._ctx) return this._ctx;
                try {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    this._ctx = new AC();
                } catch (e) { this._ctx = null; }
                return this._ctx;
            },

            diskIO: function() {
                if (!this.enabled) return;
                const now = performance.now();
                if (now - this._lastPlay < this._minGapMs) return;
                this._lastPlay = now;

                const ctx = this._getCtx();
                if (!ctx) return;
                if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }

                try {
                    const dur = 0.045 + Math.random() * 0.03;
                    const sampleCount = Math.floor(ctx.sampleRate * dur);
                    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i = 0; i < sampleCount; i++) {
                        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 2);
                    }

                    const src = ctx.createBufferSource();
                    src.buffer = buffer;

                    const filter = ctx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.value = 1800 + Math.random() * 1400;
                    filter.Q.value = 3.2;

                    const gain = ctx.createGain();
                    gain.gain.value = 0.05;

                    src.connect(filter);
                    filter.connect(gain);
                    gain.connect(ctx.destination);
                    src.start();
                    src.stop(ctx.currentTime + dur);
                } catch (e) {  }
            }
        };

        window.SoundFX = SoundFX;
