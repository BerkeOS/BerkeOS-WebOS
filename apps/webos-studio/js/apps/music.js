(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fmt = s => (isFinite(s) && s > 0 ? Math.floor(s / 60) + ':' + Aga.pad2(Math.floor(s % 60)) : '0:00');

  const openMusic = () => {
    const ex = Aga.wm.byApp('music')[0];
    if (ex) { ex.focus(); return ex; }
    const win = Aga.wm.open({ appId: 'music', titleKey: 'app.music', tile: 'music', w: 820, h: 540, minW: 560, minH: 420, singleton: true });
    const P = Aga.player;
    const left = h('div', { class: 'mu-now' });
    const list = h('div', { class: 'mu-list' });
    win.body.append(h('div', { class: 'mu' }, left, h('div', { class: 'mu-side' }, h('div', { class: 'mu-head' }, h('b', { text: t('music.playlist') }),
      h('button', { class: 'btn small', html: Aga.icon('upload', 14) + '<span>' + Aga.esc(t('music.add')) + '</span>', onclick: async () => {
        const f = await Aga.pickFiles({ accept: 'audio/*', multiple: true });
        if (!f.length) return;
        await Aga.fs.importFiles(f, '/Music');
        Aga.toast(t('files.imported', { n: f.length }));
      } })), list)));

    let built = null;
    const refs = {};

    const draw = () => {
      const S = P.state;
      if (!S.tracks.length) P.refresh();
      const tr = P.current();
      if (!tr) return;
      const total = P.total();
      const frac = total ? Aga.clamp(S.pos / total, 0, 1) : 0;
      if (built !== tr.id) {
        built = tr.id;
        left.innerHTML = '';
        refs.fill = h('i');
        refs.thumb = h('b');
        refs.pos = h('span');
        refs.tot = h('span');
        refs.play = h('button', { class: 'wm-play big', onclick: () => P.toggle() });
        refs.shuf = h('button', { class: 'wm-b', html: Aga.icon('shuffle', 20), onclick: () => P.toggleShuffle() });
        refs.rep = h('button', { class: 'wm-b', html: Aga.icon('repeat', 20), onclick: () => P.toggleRepeat() });
        refs.heart = h('button', { class: 'wm-heart', html: Aga.icon('heart', 24), onclick: () => P.toggleLike() });
        const bar = h('div', { class: 'wm-bar', onpointerdown: e => { const r = bar.getBoundingClientRect(); P.seek(Aga.clamp((e.clientX - r.left) / r.width, 0, 1)); } }, refs.fill, refs.thumb);
        const vol = h('input', { type: 'range', class: 'range', min: 0, max: 100, value: Math.round(S.volume * 100), oninput: e => P.setVolume(e.target.value / 100) });
        left.append(
          h('img', { class: 'mu-cover', src: tr.cover, alt: '' }),
          h('div', { class: 'mu-meta' }, h('div', { class: 'mu-title', text: tr.title }), h('div', { class: 'wm-artist', text: tr.artist }), refs.heart),
          h('div', { class: 'wm-prog' }, bar, h('div', { class: 'wm-times' }, refs.pos, refs.tot)),
          h('div', { class: 'wm-ctl' }, refs.shuf, h('button', { class: 'wm-b', html: Aga.icon('prev', 24), onclick: () => P.prev() }), refs.play, h('button', { class: 'wm-b', html: Aga.icon('next', 24), onclick: () => P.next() }), refs.rep),
          h('div', { class: 'mu-vol' }, h('span', { html: Aga.icon('volume', 18) }), vol));
      }
      refs.fill.style.width = frac * 100 + '%';
      refs.thumb.style.left = frac * 100 + '%';
      refs.pos.textContent = fmt(S.pos);
      refs.tot.textContent = fmt(total);
      refs.play.innerHTML = Aga.icon(S.playing ? 'pause' : 'play', 30);
      refs.shuf.classList.toggle('on', S.shuffle);
      refs.rep.classList.toggle('on', S.repeat);
      refs.heart.classList.toggle('on', !!S.liked[tr.id]);
      Aga.$$('.mu-row', list).forEach((r, i) => r.classList.toggle('on', i === S.index));
    };

    const drawList = () => {
      list.innerHTML = '';
      P.state.tracks.forEach((tr, i) => list.append(h('div', { class: 'mu-row' + (i === P.state.index ? ' on' : ''), ondblclick: () => P.play(i), onclick: () => P.play(i) },
        h('img', { src: tr.cover, alt: '' }), h('div', { class: 'mu-rt' }, h('b', { text: tr.title }), h('span', { text: tr.artist })), h('span', { class: 'mu-eq', html: Aga.icon('music', 16) }))));
    };

    win.listen('player', draw);
    win.listen('lang', () => { built = null; P.refresh(); drawList(); draw(); });
    win.listen('fs', Aga.debounce(() => { P.refresh(); drawList(); draw(); }, 100));
    P.refresh();
    drawList();
    draw();
    return win;
  };

  Aga.registerApp({ id: 'music', nameKey: 'app.music', tile: 'music', open: () => openMusic() });
})();
