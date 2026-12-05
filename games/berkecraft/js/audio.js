(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  let ctx = null, master = null, noiseBuf = null;
  const A = { volume: 0.8 };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = A.volume; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { return false; }
  }
  A.unlock = ensure;
  A.setVolume = v => { A.volume = v; if (master) master.gain.value = v; };

  function burst(dur, freq, q, vol, type, sweepTo) {
    if (!ensure() || A.volume <= 0) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
  function tone(freq, to, dur, vol, wave) {
    if (!ensure() || A.volume <= 0) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave || 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  const MAT = {
    stone: [900, 1.2, 'bandpass'], grass: [1500, 0.7, 'bandpass'], wood: [520, 1.6, 'bandpass'], sand: [2600, 0.6, 'bandpass'],
    gravel: [1200, 0.8, 'bandpass'], glass: [4200, 3, 'highpass'], cloth: [700, 0.5, 'lowpass']
  };
  A.block = function (mat, kind) {
    const m = MAT[mat] || MAT.stone;
    if (kind === 'step') burst(0.07, m[0] * 0.8, m[1], 0.12, m[2]);
    else if (kind === 'hit') burst(0.06, m[0], m[1], 0.16, m[2]);
    else if (kind === 'place') burst(0.1, m[0] * 1.2, m[1], 0.32, m[2]);
    else { burst(0.16, m[0] * 1.1, m[1], 0.42, m[2]); if (mat === 'glass') tone(2400, 900, 0.12, 0.08, 'triangle'); }
  };
  A.pickup = function () { tone(500, 1100, 0.11, 0.12, 'sine'); };
  A.click = function () { tone(700, 420, 0.05, 0.08, 'square'); };
  A.hurt = function () { tone(220, 90, 0.22, 0.25, 'sawtooth'); burst(0.12, 400, 1, 0.2, 'lowpass'); };
  A.eat = function () { for (let i = 0; i < 3; i++) setTimeout(() => burst(0.07, 1800, 1.4, 0.2, 'bandpass'), i * 110); };
  A.death = function () { tone(260, 40, 0.8, 0.28, 'sawtooth'); };
  A.splash = function () { burst(0.3, 1800, 0.6, 0.25, 'lowpass', 400); };
  A.craft = function () { tone(420, 840, 0.1, 0.1, 'triangle'); setTimeout(() => tone(630, 1260, 0.12, 0.1, 'triangle'), 80); };
  BC.Audio = A;
})();
