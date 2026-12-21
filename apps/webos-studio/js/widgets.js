Aga.widgets = (() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  let root = null;
  let sysTimer = null;
  const hist = { cpu: [], ram: [], gpu: [] };
  const cur = { cpu: 18, ram: 64, gpu: 12 };
  let weather = null;
  const refs = {};

  const fmt = s => (isFinite(s) ? Math.floor(s / 60) + ':' + Aga.pad2(Math.floor(s % 60)) : '0:00');

  const musicCard = () => {
    const card = h('section', { class: 'wcard glass wmusic' });
    const draw = () => {
      const S = Aga.player.state;
      if (!S.tracks.length) Aga.player.refresh();
      const tr = Aga.player.current();
      if (!tr) return;
      const total = Aga.player.total();
      const frac = total ? Aga.clamp(S.pos / total, 0, 1) : 0;
      if (refs.mTitle && refs.mTrack === tr.id) {
        refs.mTitle.textContent = tr.title;
        refs.mFill.style.width = frac * 100 + '%';
        refs.mThumb.style.left = frac * 100 + '%';
        refs.mPos.textContent = fmt(S.pos);
        refs.mTot.textContent = fmt(total);
        refs.mPlay.innerHTML = Aga.icon(S.playing ? 'pause' : 'play', 26);
        refs.mShuf.classList.toggle('on', S.shuffle);
        refs.mRep.classList.toggle('on', S.repeat);
        refs.mHeart.classList.toggle('on', !!S.liked[tr.id]);
        return;
      }
      refs.mTrack = tr.id;
      card.innerHTML = '';
      refs.mTitle = h('div', { class: 'wm-title', text: tr.title });
      refs.mFill = h('i', { style: 'width:' + frac * 100 + '%' });
      refs.mThumb = h('b', { style: 'left:' + frac * 100 + '%' });
      refs.mPos = h('span', { text: fmt(S.pos) });
      refs.mTot = h('span', { text: fmt(total) });
      refs.mPlay = h('button', { class: 'wm-play', html: Aga.icon(S.playing ? 'pause' : 'play', 26), onclick: () => Aga.player.toggle() });
      refs.mShuf = h('button', { class: 'wm-b' + (S.shuffle ? ' on' : ''), html: Aga.icon('shuffle', 18), onclick: () => Aga.player.toggleShuffle() });
      refs.mRep = h('button', { class: 'wm-b' + (S.repeat ? ' on' : ''), html: Aga.icon('repeat', 18), onclick: () => Aga.player.toggleRepeat() });
      refs.mHeart = h('button', { class: 'wm-heart' + (S.liked[tr.id] ? ' on' : ''), html: Aga.icon('heart', 22), onclick: () => Aga.player.toggleLike() });
      const bar = h('div', { class: 'wm-bar', onpointerdown: e => {
        const r = bar.getBoundingClientRect();
        Aga.player.seek(Aga.clamp((e.clientX - r.left) / r.width, 0, 1));
      } }, refs.mFill, refs.mThumb);
      card.append(
        h('div', { class: 'wm-top' },
          h('img', { class: 'wm-cover', src: tr.cover, alt: '' }),
          h('div', { class: 'wm-meta' }, refs.mTitle, h('div', { class: 'wm-artist', text: tr.artist })),
          refs.mHeart),
        h('div', { class: 'wm-prog' }, bar, h('div', { class: 'wm-times' }, refs.mPos, refs.mTot)),
        h('div', { class: 'wm-ctl' },
          refs.mShuf,
          h('button', { class: 'wm-b', html: Aga.icon('prev', 22), onclick: () => Aga.player.prev() }),
          refs.mPlay,
          h('button', { class: 'wm-b', html: Aga.icon('next', 22), onclick: () => Aga.player.next() }),
          refs.mRep));
    };
    refs.mTrack = null;
    refs.mTitle = null;
    draw();
    if (refs.offPlayer) refs.offPlayer();
    if (refs.offLang) refs.offLang();
    refs.offPlayer = Aga.bus.on('player', draw);
    refs.offLang = Aga.bus.on('lang', () => { refs.mTrack = null; refs.mTitle = null; Aga.player.refresh(); draw(); });
    return card;
  };

  const path = (arr, w, hh) => {
    if (arr.length < 2) return '';
    const step = w / (arr.length - 1);
    return arr.map((v, i) => (i ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + (hh - (v / 100) * hh).toFixed(1)).join(' ');
  };

  const sysCard = () => {
    const card = h('section', { class: 'wcard glass wsys' });
    const row = (key, label, cls) => {
      const fill = h('i', { class: cls });
      const pct = h('span', { class: 'ws-pct' });
      refs[key + 'Fill'] = fill;
      refs[key + 'Pct'] = pct;
      return h('div', { class: 'ws-row' }, h('span', { class: 'ws-lb', text: label }), h('div', { class: 'ws-bar' }, fill), pct);
    };
    const svg = h('div', { class: 'ws-graph' });
    refs.graph = svg;
    card.append(
      h('div', { class: 'wc-head' }, h('span', { class: 'wc-ic', html: Aga.icon('cpu', 18) }), h('span', { text: t('widget.resources') }), h('span', { class: 'wc-go', html: Aga.icon('chevRight', 18) })),
      h('div', { class: 'ws-body' }, h('div', { class: 'ws-rows' }, row('cpu', 'CPU', 'c1'), row('ram', 'RAM', 'c2'), row('gpu', 'GPU', 'c3')), svg));
    return card;
  };

  const drawSys = () => {
    ['cpu', 'ram', 'gpu'].forEach(k => {
      if (!refs[k + 'Fill']) return;
      refs[k + 'Fill'].style.width = cur[k] + '%';
      refs[k + 'Pct'].textContent = Math.round(cur[k]) + '%';
    });
    if (refs.graph) {
      refs.graph.innerHTML = '<svg viewBox="0 0 120 70" preserveAspectRatio="none"><path d="' + path(hist.cpu, 120, 70) + '" stroke="#4aa8ff" fill="none" stroke-width="2"/><path d="' + path(hist.ram, 120, 70) + '" stroke="#a46bff" fill="none" stroke-width="2"/><path d="' + path(hist.gpu, 120, 70) + '" stroke="#3be0a6" fill="none" stroke-width="1.5" opacity=".7"/></svg>';
    }
  };

  const stepSys = () => {
    const wander = (v, lo, hi, amp) => Aga.clamp(v + (Math.random() - 0.5) * amp, lo, hi);
    const busy = Aga.wm.list().length;
    cur.cpu = wander(cur.cpu, 6 + busy * 2, 55 + busy * 3, 14);
    cur.ram = wander(cur.ram, 52, 78, 2.5);
    cur.gpu = wander(cur.gpu, 4, 34, 7);
    ['cpu', 'ram', 'gpu'].forEach(k => { hist[k].push(cur[k]); if (hist[k].length > 30) hist[k].shift(); });
    drawSys();
  };

  const kindOf = c => {
    if (c === 0) return 'clear';
    if (c <= 2) return 'partly';
    if (c === 3) return 'cloud';
    if (c === 45 || c === 48) return 'fog';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    if (c >= 95) return 'storm';
    return 'cloud';
  };

  const weatherCard = () => {
    const card = h('section', { class: 'wcard glass wweather' });
    refs.wCard = card;
    return card;
  };

  const drawWeather = () => {
    const card = refs.wCard;
    if (!card) return;
    const city = Aga.settings.get('city');
    const w = weather || { temp: 14, kind: 'partly', tmrMax: 16, tmrMin: 10, demo: true };
    card.innerHTML = '';
    card.append(
      h('div', { class: 'wc-head' },
        h('span', { class: 'wc-ic', html: Aga.icon('cloud', 18) }), h('span', { text: t('widget.weather') }),
        h('button', { class: 'wc-city', title: t('widget.changeCity'), html: Aga.icon('pin', 15) + '<span>' + Aga.esc(city.name) + '</span>', onclick: changeCity })),
      h('div', { class: 'ww-body' },
        h('div', { class: 'ww-ic', html: Aga.weatherIcon(w.kind, 64) }),
        h('div', { class: 'ww-main' }, h('div', { class: 'ww-temp', text: Math.round(w.temp) + '°C' }), h('div', { class: 'ww-cond', text: t('weather.' + w.kind) })),
        h('div', { class: 'ww-next' },
          h('div', { class: 'ww-nl', html: Aga.weatherIcon(w.kind, 20) + '<span>' + Aga.esc(t('widget.tomorrow')) + '</span>' }),
          h('div', { class: 'ww-nt', text: Math.round(w.tmrMax) + '°C / ' + Math.round(w.tmrMin) + '°C' }))));
  };

  const fetchWeather = async () => {
    const c = Aga.settings.get('city');
    try {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2';
      const r = await fetch(u);
      const j = await r.json();
      weather = { temp: j.current.temperature_2m, kind: kindOf(j.current.weather_code), tmrMax: j.daily.temperature_2m_max[1], tmrMin: j.daily.temperature_2m_min[1] };
    } catch (e) {
      weather = null;
    }
    drawWeather();
  };

  const changeCity = async () => {
    const name = await Aga.ask(t('widget.changeCity'), Aga.settings.get('city').name, { label: t('widget.cityHint') });
    if (!name || !name.trim()) return;
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(name.trim()) + '&count=1&language=' + Aga.lang);
      const j = await r.json();
      const g = j.results && j.results[0];
      if (!g) { Aga.toast(t('widget.cityNone'), 'info'); return; }
      Aga.settings.set('city', { name: g.name, lat: g.latitude, lon: g.longitude });
      fetchWeather();
    } catch (e) {
      Aga.toast(t('widget.offline'), 'info');
    }
  };

  const mount = el => {
    root = el;
    Aga.bus.on('lang', () => { drawWeather(); });
  };

  const render = () => {
    if (!root) return;
    const w = Aga.settings.get('widgets');
    root.innerHTML = '';
    clearInterval(sysTimer);
    ['cpuFill', 'ramFill', 'gpuFill', 'graph', 'wCard'].forEach(k => { refs[k] = null; });
    refs.mTrack = null;
    refs.mTitle = null;
    if (w.music) root.append(musicCard());
    if (w.system) {
      root.append(sysCard());
      stepSys();
      sysTimer = setInterval(stepSys, 1500);
    }
    if (w.weather) {
      root.append(weatherCard());
      drawWeather();
      fetchWeather();
    }
  };

  return { mount, render };
})();
