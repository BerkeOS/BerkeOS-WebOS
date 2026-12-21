(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;
  const ACCENTS = ['#5aa9ff', '#35d6e8', '#8b6cff', '#ff6fb1', '#3fe0a1', '#ffb347', '#ff6b6b'];
  const PAGES = [
    { id: 'wallpaper', icon: 'image', key: 'set.wallpaper' },
    { id: 'appearance', icon: 'palette', key: 'set.appearance' },
    { id: 'language', icon: 'translate', key: 'set.language' },
    { id: 'account', icon: 'user', key: 'set.account' },
    { id: 'system', icon: 'hdd', key: 'set.system' },
    { id: 'about', icon: 'info', key: 'set.about' }
  ];

  const row = (label, desc, ctrl) => h('div', { class: 'st-row' }, h('div', { class: 'st-info' }, h('b', { text: label }), desc ? h('span', { text: desc }) : null), h('div', { class: 'st-ctl' }, ctrl));
  const toggle = (val, fn) => h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: !!val, onchange: e => fn(e.target.checked) }), h('i'));
  const slider = (min, max, val, step, fn, fmt) => {
    const out = h('span', { class: 'st-val', text: fmt(val) });
    const inp = h('input', { type: 'range', class: 'range', min, max, step, value: val, oninput: e => { out.textContent = fmt(+e.target.value); fn(+e.target.value); } });
    return h('div', { class: 'st-slider' }, inp, out);
  };
  const card = (title, ...kids) => h('section', { class: 'st-card' }, title ? h('h3', { text: title }) : null, ...kids);

  const openSettings = args => {
    const ex = Aga.wm.byApp('settings')[0];
    if (ex) { ex.focus(); if (args.page && ex.data.setPage) ex.data.setPage(args.page); return ex; }
    const win = Aga.wm.open({ appId: 'settings', titleKey: 'app.settings', tile: 'settings', w: 900, h: 620, minW: 640, minH: 440, singleton: true });
    let page = args.page || 'wallpaper';
    const side = h('div', { class: 'st-side' });
    const main = h('div', { class: 'st-main' });
    win.body.append(h('div', { class: 'st' }, side, main));

    const wallpaperPage = () => {
      const wp = Aga.settings.get('wallpaper');
      const prev = h('div', { class: 'st-prev', style: 'background-image:url("' + Aga.wallpaper.resolve(wp).replace(/"/g, '%22') + '")' });
      const url = h('input', { class: 'inp', placeholder: 'https://example.com/wallpaper.jpg', value: wp.mode === 'url' ? wp.value : '' });
      const thumb = (src, on, fn) => h('button', { class: 'st-thumb' + (on ? ' on' : ''), style: 'background-image:url("' + src.replace(/"/g, '%22') + '")', onclick: fn });
      const gens = Aga.wallpaper.names.map(n => thumb(Aga.wallpaper.uri(n), wp.mode === 'generated' && wp.value === n, () => { Aga.settings.patch('wallpaper', { mode: 'generated', value: n }); draw(); }));
      const onl = Aga.wallpaper.online.map(u => thumb(u, wp.mode === 'url' && wp.value === u, () => { Aga.settings.patch('wallpaper', { mode: 'url', value: u }); draw(); }));
      const imgs = [];
      fs.walk('/Pictures', (p, n) => { if (n.type === 'file' && fs.kindOf(p) === 'image' && imgs.length < 12) imgs.push(p); });
      const mine = imgs.map(p => thumb(fs.url(p), wp.mode === 'vfs' && wp.value === p, () => { Aga.settings.patch('wallpaper', { mode: 'vfs', value: p }); draw(); }));
      return [
        card(null, prev,
          h('div', { class: 'st-urlrow' }, url,
            h('button', { class: 'btn primary', text: t('common.apply'), onclick: () => { const v = url.value.trim(); if (!/^https?:\/\//i.test(v)) { Aga.toast(t('set.urlInvalid'), 'info'); return; } Aga.settings.patch('wallpaper', { mode: 'url', value: v }); draw(); } }),
            h('button', { class: 'btn', text: t('common.reset'), onclick: () => { Aga.settings.patch('wallpaper', { mode: 'generated', value: 'neon' }); draw(); } })),
          h('div', { class: 'st-hint', text: t('set.urlHint') })),
        card(t('set.presets'), h('div', { class: 'st-thumbs' }, gens)),
        card(t('set.online'), h('div', { class: 'st-thumbs' }, onl)),
        card(t('set.mine'),
          h('div', { class: 'st-thumbs' }, mine),
          h('button', { class: 'btn', html: Aga.icon('upload', 16) + '<span>' + Aga.esc(t('set.uploadImage')) + '</span>', onclick: async () => {
            const f = await Aga.pickFiles({ accept: 'image/*' });
            if (!f.length) return;
            const p = await fs.importFile(f[0], '/Pictures');
            Aga.settings.patch('wallpaper', { mode: 'vfs', value: p });
            draw();
          } })),
        card(null,
          row(t('set.dim'), null, slider(0, 70, Math.round(wp.dim * 100), 1, v => Aga.settings.patch('wallpaper', { dim: v / 100 }), v => v + '%')),
          row(t('set.blur'), null, slider(0, 20, wp.blur, 1, v => Aga.settings.patch('wallpaper', { blur: v }), v => v + 'px')))
      ];
    };

    const appearancePage = () => {
      const wset = Aga.settings.get('widgets');
      return [
        card(t('set.accent'), h('div', { class: 'st-swatches' }, ACCENTS.map(c => h('button', {
          class: 'st-sw' + (Aga.settings.get('accent') === c ? ' on' : ''), style: 'background:' + c,
          onclick: () => { Aga.settings.set('accent', c); draw(); }
        })))),
        card(t('set.customCode'),
          row(t('set.customCodeBtn'), t('set.customCodeDesc'), h('button', { class: 'btn small', text: t('set.customCodeBtn'), onclick: () => Aga.theme.open() }))),
        card(t('set.dock'),
          row(t('set.dockSize'), null, slider(40, 72, Aga.settings.get('dockSize'), 1, v => Aga.settings.set('dockSize', v), v => v + 'px')),
          row(t('set.magnify'), t('set.magnifyDesc'), toggle(Aga.settings.get('dockMagnify'), v => Aga.settings.set('dockMagnify', v)))),
        card(t('set.widgets'),
          row(t('set.showWidgets'), null, toggle(Aga.settings.get('widgetsVisible'), v => Aga.settings.set('widgetsVisible', v))),
          row(t('widget.music'), null, toggle(wset.music, v => Aga.settings.patch('widgets', { music: v }))),
          row(t('widget.system'), t('set.simulated'), toggle(wset.system, v => Aga.settings.patch('widgets', { system: v }))),
          row(t('widget.weather'), Aga.settings.get('city').name, toggle(wset.weather, v => Aga.settings.patch('widgets', { weather: v })))),
        card(t('set.clock'), row(t('set.clock24'), null, toggle(Aga.settings.get('clock24'), v => Aga.settings.set('clock24', v))))
      ];
    };

    const languagePage = () => [card(t('set.language'), h('div', { class: 'st-langs' }, Aga.langs.map(l => h('button', {
      class: 'st-lang' + (l.id === Aga.lang ? ' on' : ''), onclick: () => Aga.setLang(l.id)
    }, h('b', { text: l.name }), h('span', { text: l.id.toUpperCase() }), l.id === Aga.lang ? h('i', { html: Aga.icon('check', 16) }) : null))))];

    const accountPage = () => [card(t('set.account'),
      h('div', { class: 'st-account' }, h('span', { class: 'ln-av big', text: Aga.settings.get('userName').slice(0, 1).toUpperCase() }),
        h('div', {}, h('div', { class: 'st-hint', text: t('set.userName') }),
          h('input', { class: 'inp', value: Aga.settings.get('userName'), maxlength: 24, onchange: e => { const v = e.target.value.trim(); if (v) { Aga.settings.set('userName', v); draw(); } } }))))];

    const systemPage = () => {
      const used = fs.usage();
      const drive = h('div', { class: 'st-usage' }, h('b', { text: Aga.fmtSize(used) }), h('span', { text: t('set.usedByFiles') }));
      return [
        card(t('set.storage'), drive,
          h('div', { class: 'st-btns' },
            h('button', { class: 'btn', html: Aga.icon('download', 16) + '<span>' + Aga.esc(t('set.exportAll')) + '</span>', onclick: async () => { Aga.download(await fs.exportZip(['/']), 'AgaOS-backup.zip'); Aga.toast(t('files.exported'), 'download'); } }),
            h('button', { class: 'btn', html: Aga.icon('upload', 16) + '<span>' + Aga.esc(t('set.importAll')) + '</span>', onclick: async () => {
              const f = await Aga.pickFiles({ accept: '.zip,application/zip' });
              if (!f.length) return;
              if (!await Aga.confirm(t('set.importAll'), t('set.importAllText'), { danger: true, ok: t('set.importAll') })) return;
              try { const n = await fs.replaceAll(await Aga.readFile(f[0], 'buffer')); Aga.toast(t('files.extracted', { n })); draw(); } catch (e) { Aga.toast(t('files.zipError'), 'info'); }
            } }))),
        card(t('set.danger'),
          row(t('set.reset'), t('set.resetDesc'), h('button', { class: 'btn danger', text: t('set.reset'), onclick: async () => {
            if (!await Aga.confirm(t('set.reset'), t('set.resetText'), { danger: true, ok: t('set.reset') })) return;
            await fs.wipe();
            Aga.settings.reset();
            location.reload();
          } })))
      ];
    };

    const aboutPage = () => {
      const keys = [['Ctrl + Space', t('about.launcher')], ['Ctrl + Alt + T', t('about.terminal')], ['Ctrl + S', t('about.save')], ['F5', t('about.run')], ['F2', t('about.rename')], ['Del', t('about.delete')]];
      return [
        card(null, h('div', { class: 'st-about' }, h('span', { html: Aga.logo(72) }), h('div', {}, h('h2', { text: 'AgaOS' }), h('p', { text: t('about.version', { v: Aga.version }) }), h('p', { class: 'st-hint', text: t('about.tagline') })))),
        card(t('about.shortcuts'), h('div', { class: 'st-keys' }, keys.map(k => h('div', {}, h('kbd', { text: k[0] }), h('span', { text: k[1] }))))),
        card(null, h('p', { class: 'st-hint', text: t('about.note') }))
      ];
    };

    const BUILD = { wallpaper: wallpaperPage, appearance: appearancePage, language: languagePage, account: accountPage, system: systemPage, about: aboutPage };

    const draw = () => {
      side.innerHTML = '';
      PAGES.forEach(p => side.append(h('button', { class: 'st-nav' + (p.id === page ? ' on' : ''), onclick: () => { page = p.id; draw(); } }, h('span', { html: Aga.icon(p.icon, 18) }), h('span', { text: t(p.key) }))));
      main.innerHTML = '';
      main.append(h('h2', { class: 'st-title', text: t(PAGES.find(p => p.id === page).key) }), ...BUILD[page]());
    };

    win.data.setPage = p => { if (BUILD[p]) { page = p; draw(); } };
    win.listen('lang', draw);
    draw();
    return win;
  };

  Aga.registerApp({ id: 'settings', nameKey: 'app.settings', tile: 'settings', open: a => openSettings(a) });
})();
