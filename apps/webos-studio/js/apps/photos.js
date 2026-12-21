(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;

  const openPhotos = args => {
    const win = Aga.wm.open({ appId: 'photos', titleKey: 'app.photos', tile: 'photos', w: 920, h: 620, minW: 560, minH: 400 });
    const scope = args.path ? fs.dirname(args.path) : '/Pictures';
    let images = [];
    let idx = -1;
    let zoom = 1;
    const grid = h('div', { class: 'ph-grid' });
    const head = h('div', { class: 'ph-head' });
    const viewer = h('div', { class: 'ph-view', hidden: true });
    const img = h('img', { class: 'ph-img', alt: '', draggable: 'false' });
    const cap = h('div', { class: 'ph-cap' });
    win.body.append(h('div', { class: 'ph' }, head, grid, viewer));

    const collect = () => {
      images = [];
      fs.walk(scope, (p, n) => { if (n.type === 'file' && fs.kindOf(p) === 'image' && !p.startsWith('/Trash')) images.push(p); });
      images.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    };

    const drawHead = () => {
      head.innerHTML = '';
      head.append(h('b', { text: fs.label(scope) }), h('span', { class: 'ph-count', text: t('photos.count', { n: images.length }) }), h('div', { class: 'ed-grow' }),
        h('button', { class: 'btn small', html: Aga.icon('upload', 14) + '<span>' + Aga.esc(t('photos.add')) + '</span>', onclick: async () => {
          const f = await Aga.pickFiles({ accept: 'image/*', multiple: true });
          if (!f.length) return;
          await fs.importFiles(f, scope);
          Aga.toast(t('files.imported', { n: f.length }));
        } }));
    };

    const drawGrid = () => {
      grid.innerHTML = '';
      if (!images.length) { grid.append(h('div', { class: 'empty' }, h('span', { html: Aga.icon('image', 40) }), h('p', { text: t('photos.empty') }))); return; }
      images.forEach((p, i) => grid.append(h('button', { class: 'ph-th', onclick: () => view(i) }, h('img', { src: fs.url(p), alt: '', loading: 'lazy' }))));
    };

    const applyZoom = () => { img.style.transform = 'scale(' + zoom + ')'; };

    const view = i => {
      if (!images.length) { close(); return; }
      idx = (i + images.length) % images.length;
      zoom = 1;
      const p = images[idx];
      img.src = fs.url(p);
      applyZoom();
      cap.textContent = fs.basename(p) + '  •  ' + (idx + 1) + ' / ' + images.length;
      viewer.hidden = false;
      viewer.focus();
    };

    const close = () => { viewer.hidden = true; idx = -1; img.removeAttribute('src'); };

    viewer.tabIndex = 0;
    viewer.append(
      h('div', { class: 'ph-vbar' }, cap, h('div', { class: 'ed-grow' }),
        h('button', { class: 'icon-btn', title: '-', html: Aga.icon('min', 18), onclick: () => { zoom = Math.max(0.25, zoom - 0.25); applyZoom(); } }),
        h('button', { class: 'icon-btn', title: '+', html: Aga.icon('plus', 18), onclick: () => { zoom = Math.min(5, zoom + 0.25); applyZoom(); } }),
        h('button', { class: 'icon-btn', title: t('photos.setWallpaper'), html: Aga.icon('image', 18), onclick: () => { if (idx >= 0) { Aga.settings.patch('wallpaper', { mode: 'vfs', value: images[idx] }); Aga.toast(t('files.wallpaperSet')); } } }),
        h('button', { class: 'icon-btn', title: t('files.delete'), html: Aga.icon('trash', 18), onclick: () => { if (idx >= 0) { fs.remove(images[idx]); } } }),
        h('button', { class: 'icon-btn', title: t('common.close'), html: Aga.icon('close', 18), onclick: close })),
      h('button', { class: 'ph-nav l', html: Aga.icon('chevLeft', 28), onclick: () => view(idx - 1) }),
      h('div', { class: 'ph-stage', onwheel: e => { e.preventDefault(); zoom = Aga.clamp(zoom + (e.deltaY < 0 ? 0.15 : -0.15), 0.25, 5); applyZoom(); } }, img),
      h('button', { class: 'ph-nav r', html: Aga.icon('chevRight', 28), onclick: () => view(idx + 1) }));
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') view(idx - 1);
      else if (e.key === 'ArrowRight') view(idx + 1);
      else if (e.key === 'Escape') close();
    });

    const refresh = Aga.debounce(() => {
      const cur = idx >= 0 ? images[idx] : null;
      collect();
      drawHead();
      drawGrid();
      if (cur) { const k = images.indexOf(cur); if (k >= 0) idx = k; else if (images.length) view(Math.min(idx, images.length - 1)); else close(); }
    }, 80);

    win.listen('fs', refresh);
    win.listen('lang', () => { drawHead(); drawGrid(); });
    collect();
    drawHead();
    drawGrid();
    if (args.path) { const i = images.indexOf(args.path); if (i >= 0) view(i); }
    return win;
  };

  Aga.registerApp({ id: 'photos', nameKey: 'app.photos', tile: 'photos', open: a => openPhotos(a) });
})();
