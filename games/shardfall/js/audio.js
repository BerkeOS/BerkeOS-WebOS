(function () {
  'use strict';
  const VK = window.VK;
  const A = VK.Audio = {
    ctx: null, master: null, noise: null, vol: 0.7, active: 0, lx: 0, ly: 0, lz: 0, lyaw: 0, last: {},
    init() {
      if (this.ctx) return;
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C({ latencyHint: 'interactive' });
        this.master = this.ctx.createGain(); this.master.gain.value = this.vol;
        const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
        this.master.connect(comp); comp.connect(this.ctx.destination);
        const n = this.ctx.sampleRate * 1.2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
      } catch (e) { this.ctx = null; }
    },
    resume() { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
    setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
    listener(x, y, z, yaw) { this.lx = x; this.ly = y; this.lz = z; this.lyaw = yaw; },
    _out(pos, vol) {
      const c = this.ctx, g = c.createGain(); let gain = vol;
      if (pos) {
        const dx = pos[0] - this.lx, dy = pos[1] - this.ly, dz = pos[2] - this.lz, d = Math.hypot(dx, dy, dz);
        gain *= 1 / (1 + d * d / 260); if (gain < 0.01) return null;
        const pan = d > 0.5 ? (dx * Math.cos(this.lyaw) - dz * Math.sin(this.lyaw)) / d : 0;
        g.gain.value = gain; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.85; g.connect(p); p.connect(this.master); } else g.connect(this.master);
      } else { g.gain.value = gain; g.connect(this.master); }
      return g;
    },
    _noise(out, t, dur, type, f0, f1, vol, q) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7;
      f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    _tone(out, t, dur, type, f0, f1, vol) {
      const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    },
    play(name, pos, vol, pitch) {
      if (!this.ctx || this.vol <= 0 || this.active > 28) return; const t0 = this.ctx.currentTime;
      if (this.last[name] && t0 - this.last[name] < 0.025 && name !== 'shot_smg') return; this.last[name] = t0;
      const out = this._out(pos, (vol == null ? 1 : vol)); if (!out) return; const t = t0 + 0.005; pitch = pitch || 1; this.active++;
      setTimeout(() => { this.active = Math.max(0, this.active - 1); }, 450);
      switch (name) {
        case 'shot_pistol': this._noise(out, t, 0.11, 'bandpass', 2200 * pitch, 700, 0.9, 0.9); this._tone(out, t, 0.12, 'sine', 220 * pitch, 60, 0.9); this._tone(out, t, 0.05, 'square', 900, 300, 0.08); break;
        case 'shot_smg': this._noise(out, t, 0.07, 'bandpass', 2800 * pitch, 900, 0.8, 0.8); this._tone(out, t, 0.08, 'sine', 190 * pitch, 70, 0.7); break;
        case 'shot_rifle': this._noise(out, t, 0.14, 'lowpass', 3800 * pitch, 500, 1.0, 0.6); this._tone(out, t, 0.14, 'sine', 150 * pitch, 45, 1.0); this._tone(out, t, 0.06, 'sawtooth', 600, 200, 0.12); break;
        case 'shot_shotgun': this._noise(out, t, 0.35, 'lowpass', 2600, 250, 1.3, 0.5); this._tone(out, t, 0.25, 'sine', 120, 35, 1.3); this._noise(out, t + 0.012, 0.2, 'bandpass', 1400, 500, 0.5, 0.7); break;
        case 'shot_sniper': this._noise(out, t, 0.5, 'lowpass', 4200, 180, 1.4, 0.5); this._tone(out, t, 0.3, 'sine', 95, 28, 1.5); this._noise(out, t + 0.16, 0.5, 'lowpass', 900, 150, 0.35, 0.4); break;
        case 'reload_out': this._noise(out, t, 0.05, 'bandpass', 1800, 900, 0.5, 4); this._tone(out, t, 0.04, 'square', 420, 250, 0.08); break;
        case 'reload_in': this._noise(out, t, 0.06, 'bandpass', 1200, 600, 0.7, 4); this._tone(out, t, 0.06, 'square', 300, 160, 0.14); break;
        case 'reload_done': this._noise(out, t, 0.05, 'bandpass', 2400, 1500, 0.6, 5); this._tone(out, t, 0.05, 'square', 620, 380, 0.1); break;
        case 'pump': this._noise(out, t, 0.07, 'bandpass', 900, 500, 0.7, 3); this._tone(out, t + 0.09, 0.07, 'square', 260, 140, 0.15); break;
        case 'empty': this._tone(out, t, 0.04, 'square', 1500, 900, 0.1); this._noise(out, t, 0.03, 'highpass', 3000, 0, 0.2); break;
        case 'step': this._noise(out, t, 0.06, 'lowpass', 500 * pitch, 150, 0.35, 0.8); break;
        case 'land': this._noise(out, t, 0.12, 'lowpass', 400, 100, 0.7, 0.8); this._tone(out, t, 0.1, 'sine', 90, 40, 0.5); break;
        case 'jump': this._noise(out, t, 0.08, 'lowpass', 700, 300, 0.25, 0.8); break;
        case 'hit': this._tone(out, t, 0.05, 'sine', 1900, 1500, 0.22); break;
        case 'headshot': this._tone(out, t, 0.06, 'sine', 2600, 2100, 0.28); this._tone(out, t + 0.05, 0.1, 'sine', 3300, 2800, 0.22); break;
        case 'kill': this._tone(out, t, 0.12, 'triangle', 520, 520, 0.2); this._tone(out, t + 0.09, 0.2, 'triangle', 780, 780, 0.22); break;
        case 'hurt': this._noise(out, t, 0.18, 'lowpass', 900, 200, 0.8, 0.8); this._tone(out, t, 0.2, 'sine', 120, 50, 0.5); break;
        case 'death': this._tone(out, t, 0.7, 'sawtooth', 220, 40, 0.25); this._noise(out, t, 0.5, 'lowpass', 1200, 100, 0.5, 0.6); break;
        case 'boom': this._noise(out, t, 1.0, 'lowpass', 3000, 60, 2.0, 0.5); this._tone(out, t, 0.7, 'sine', 90, 24, 2.0); this._noise(out, t + 0.08, 0.7, 'bandpass', 500, 120, 0.7, 0.6); break;
        case 'gren_bounce': this._tone(out, t, 0.05, 'triangle', 700, 400, 0.15); this._noise(out, t, 0.04, 'bandpass', 2000, 1000, 0.15, 2); break;
        case 'gren_throw': this._noise(out, t, 0.18, 'bandpass', 600, 1800, 0.4, 1.5); break;
        case 'beep': this._tone(out, t, 0.08, 'square', 1800, 1800, 0.07); break;
        case 'pickup': this._tone(out, t, 0.09, 'sine', 660, 660, 0.2); this._tone(out, t + 0.07, 0.09, 'sine', 880, 880, 0.2); this._tone(out, t + 0.14, 0.16, 'sine', 1320, 1320, 0.2); break;
        case 'spawn': this._tone(out, t, 0.35, 'sine', 300, 900, 0.18); this._noise(out, t, 0.3, 'highpass', 2000, 6000, 0.1, 1); break;
        case 'click': this._tone(out, t, 0.04, 'square', 900, 700, 0.07); break;
        case 'horn': this._tone(out, t, 0.7, 'sawtooth', 110, 105, 0.22); this._tone(out, t, 0.7, 'sawtooth', 165, 160, 0.16); break;
        case 'countdown': this._tone(out, t, 0.14, 'sine', 880, 880, 0.2); break;
        case 'go': this._tone(out, t, 0.3, 'sine', 1320, 1320, 0.22); this._tone(out, t, 0.3, 'triangle', 660, 660, 0.15); break;
        case 'zoom': this._noise(out, t, 0.12, 'bandpass', 800, 2400, 0.25, 2); break;
        case 'swap': this._noise(out, t, 0.08, 'bandpass', 1000, 400, 0.4, 2); this._tone(out, t + 0.05, 0.05, 'square', 500, 300, 0.08); break;
      }
    }
  };
})();
