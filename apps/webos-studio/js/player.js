Aga.player = (() => {
  const GEN = [
    { id: 'g1', title: 'Neon Horizon', artist: 'AgaOS Synth', bpm: 84, root: 57, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], hue: 210, dur: 214 },
    { id: 'g2', title: 'Aqua Drift', artist: 'AgaOS Synth', bpm: 72, root: 50, chords: [[0, 3, 7], [-4, 0, 4], [-9, -5, -2], [-2, 2, 5]], hue: 175, dur: 188 },
    { id: 'g3', title: 'Orbit Lights', artist: 'AgaOS Synth', bpm: 96, root: 52, chords: [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-5, -1, 2]], hue: 280, dur: 232 }
  ];
  const S = { tracks: [], index: 0, playing: false, shuffle: false, repeat: false, pos: 0, volume: Aga.settings.get('volume'), liked: {} };
  let ctx = null;
  let master = null;
  let delay = null;
  let timer = null;
  let nextBeat = 0;
  let beatNo = 0;
  let startedAt = 0;
  let audio = null;
  let tick = null;

  const cover = hue => {
    const a = 'hsl(' + hue + ',85%,62%)';
    const b = 'hsl(' + ((hue + 70) % 360) + ',80%,38%)';
    const c = 'hsl(' + ((hue + 140) % 360) + ',70%,18%)';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset=".6" stop-color="' + b + '"/><stop offset="1" stop-color="' + a + '"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c8"/><stop offset="1" stop-color="' + a + '"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="62" r="24" fill="url(#s)"/><rect y="70" width="120" height="50" fill="' + c + '" opacity=".75"/><g stroke="#fff" stroke-opacity=".35"><path d="M20 82h80M30 92h60M40 102h40"/></g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  const buildTracks = () => {
    const gen = GEN.map(g => Object.assign({ kind: 'gen', cover: cover(g.hue) }, g));
    const files = [];
    Aga.fs.walk('/Music', (p, n) => {
      if (n.type === 'file' && Aga.fs.kindOf(p) === 'audio') {
        files.push({ id: 'f:' + p, kind: 'file', path: p, title: Aga.fs.basename(p).replace(/\.[^.]+$/, ''), artist: Aga.t('music.local'), cover: cover(Math.abs(p.length * 37) % 360), dur: 0 });
      }
    });
    const cur = S.tracks[S.index];
    S.tracks = gen.concat(files);
    const k = cur ? S.tracks.findIndex(t => t.id === cur.id) : 0;
    S.index = k < 0 ? 0 : k;
  };

  const ensureCtx = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = S.volume;
    delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(master);
    master.connect(ctx.destination);
  };

  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  const note = (freq, when, dur, type, vol, attack, filt) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    let out = o;
    if (filt) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filt;
      o.connect(f);
      out = f;
    }
    out.connect(g);
    g.connect(master);
    g.connect(delay);
    o.start(when);
    o.stop(when + dur + 0.1);
  };

  const schedule = () => {
    const tr = S.tracks[S.index];
    if (!tr || tr.kind !== 'gen') return;
    const spb = 60 / tr.bpm;
    while (nextBeat < ctx.currentTime + 0.6) {
      const bar = Math.floor(beatNo / 4) % tr.chords.length;
      const beat = beatNo % 4;
      const chord = tr.chords[bar];
      if (beat === 0) {
        chord.forEach(c => {
          note(midi(tr.root + c), nextBeat, spb * 4.2, 'sawtooth', 0.028, spb * 1.2, 900);
          note(midi(tr.root + c + 12), nextBeat, spb * 4.2, 'triangle', 0.02, spb * 1.4, 1400);
        });
        note(midi(tr.root + chord[0] - 24), nextBeat, spb * 3.6, 'sine', 0.16, 0.05);
      }
      const arp = chord[(beatNo * 2) % chord.length] + 24;
      note(midi(tr.root + arp), nextBeat, spb * 0.9, 'triangle', 0.07, 0.01, 3200);
      note(midi(tr.root + chord[(beatNo * 2 + 1) % chord.length] + 31), nextBeat + spb / 2, spb * 0.6, 'sine', 0.04, 0.01);
      nextBeat += spb;
      beatNo++;
    }
  };

  const emit = () => Aga.bus.emit('player', S);

  const stopEngines = () => {
    clearInterval(timer);
    timer = null;
    if (audio) { audio.pause(); audio.src = ''; audio = null; }
  };

  const total = () => { const t = S.tracks[S.index]; return t ? (t.kind === 'file' && audio && isFinite(audio.duration) ? audio.duration : t.dur) : 0; };

  const startTick = () => {
    clearInterval(tick);
    tick = setInterval(() => {
      if (!S.playing) return;
      const t = S.tracks[S.index];
      if (t.kind === 'gen') S.pos = ctx.currentTime - startedAt;
      else if (audio) S.pos = audio.currentTime;
      if (total() && S.pos >= total() - 0.05) next(true);
      else emit();
    }, 500);
  };

  const play = async idx => {
    if (!S.tracks.length) buildTracks();
    if (idx != null) S.index = Aga.clamp(idx, 0, S.tracks.length - 1);
    const t = S.tracks[S.index];
    stopEngines();
    S.pos = 0;
    if (t.kind === 'gen') {
      ensureCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      beatNo = 0;
      nextBeat = ctx.currentTime + 0.1;
      startedAt = ctx.currentTime;
      timer = setInterval(schedule, 120);
      schedule();
    } else {
      audio = new Audio(Aga.fs.url(t.path));
      audio.volume = S.volume;
      audio.addEventListener('loadedmetadata', emit);
      try { await audio.play(); } catch (e) { S.playing = false; emit(); return; }
    }
    S.playing = true;
    startTick();
    emit();
  };

  const pause = () => {
    if (!S.playing) return;
    const t = S.tracks[S.index];
    if (t.kind === 'gen') {
      clearInterval(timer);
      timer = null;
      if (ctx) ctx.suspend();
    } else if (audio) audio.pause();
    S.playing = false;
    emit();
  };

  const resume = async () => {
    const t = S.tracks[S.index];
    if (t.kind === 'gen' && ctx && ctx.state === 'suspended') {
      await ctx.resume();
      nextBeat = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 120);
      S.playing = true;
      emit();
    } else if (t.kind === 'file' && audio) {
      await audio.play();
      S.playing = true;
      emit();
    } else play();
  };

  const toggle = () => {
    if (!S.tracks.length) buildTracks();
    if (S.playing) pause();
    else if (ctx && ctx.state === 'suspended' && S.tracks[S.index].kind === 'gen' && startedAt) resume();
    else if (audio && S.tracks[S.index].kind === 'file') resume();
    else play();
  };

  function next(auto) {
    if (!S.tracks.length) return;
    if (auto && S.repeat) { play(S.index); return; }
    let i = S.index + 1;
    if (S.shuffle) i = Math.floor(Math.random() * S.tracks.length);
    play(i % S.tracks.length);
  }

  const prev = () => {
    if (S.pos > 4) { play(S.index); return; }
    play((S.index - 1 + S.tracks.length) % S.tracks.length);
  };

  const seek = f => {
    const t = S.tracks[S.index];
    const d = total();
    if (!t || !d) return;
    if (t.kind === 'file' && audio) audio.currentTime = f * d;
    else if (t.kind === 'gen' && ctx) startedAt = ctx.currentTime - f * d;
    S.pos = f * d;
    emit();
  };

  const setVolume = v => {
    S.volume = Aga.clamp(v, 0, 1);
    if (master) master.gain.value = S.volume;
    if (audio) audio.volume = S.volume;
    Aga.settings.set('volume', S.volume, true);
    emit();
  };

  Aga.bus.on('fs', e => { if (e && e.path && e.path.startsWith('/Music')) { buildTracks(); emit(); } });

  return {
    state: S, play, pause, toggle, next: () => next(false), prev, seek, setVolume, total,
    refresh: () => { buildTracks(); emit(); },
    current: () => S.tracks[S.index],
    toggleShuffle: () => { S.shuffle = !S.shuffle; emit(); },
    toggleRepeat: () => { S.repeat = !S.repeat; emit(); },
    toggleLike: () => { const t = S.tracks[S.index]; if (t) S.liked[t.id] = !S.liked[t.id]; emit(); },
    playPath: p => { buildTracks(); const i = S.tracks.findIndex(t => t.path === p); if (i >= 0) play(i); }
  };
})();
