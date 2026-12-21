(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;
  const COLORS = ['#5aa9ff', '#35d6e8', '#8b6cff', '#ff6fb1', '#3fe0a1', '#ffb347', '#ff6b6b'];

  const tplTitle = k => ({ blank: t('apps.tplBlank'), todo: t('apps.tplTodo'), clock: t('apps.tplClock') }[k]);
  const tplDesc = k => ({ blank: t('apps.tplBlankDesc'), todo: t('apps.tplTodoDesc'), clock: t('apps.tplClockDesc') }[k]);

  const openCustom = def => {
    const win = Aga.wm.open({ appId: def.id, title: def.name, iconHtml: Aga.customTile(def.name, def.color, 20), w: 900, h: 600, minW: 360, minH: 260 });
    win.customTitle = true;
    const frame = h('iframe', { class: 'ed-frame', sandbox: 'allow-scripts allow-forms allow-modals allow-popups' });
    win.body.append(frame);
    const load = () => {
      const p = fs.normalize(def.dir + '/' + def.entry);
      frame.srcdoc = fs.exists(p) ? Aga.preview.build(p, Aga.bridge.prepare(frame, def.dir)) : '<!doctype html><body style="font-family:system-ui;color:#fff;background:#10163f;display:grid;place-items:center;height:100vh;margin:0">' + Aga.esc(t('apps.missing', { p })) + '</body>';
    };
    win.listen('fs', Aga.debounce(e => { if (Aga.bridge.muted()) return; if (!e || !e.path || e.path === '/' || e.path.startsWith(def.dir)) load(); }, 400));
    load();
    return win;
  };

  Aga.syncCustomApps = () => {
    Object.keys(Aga.apps).forEach(k => { if (Aga.apps[k].custom) delete Aga.apps[k]; });
    Aga.settings.get('customApps').forEach(def => {
      Aga.registerApp({ id: def.id, name: def.name, color: def.color, custom: true, dir: def.dir, entry: def.entry, open: () => openCustom(def) });
    });
  };

  const addCustom = def => {
    const list = Aga.settings.get('customApps');
    Aga.settings.set('customApps', [...list, def], true);
    Aga.syncCustomApps();
    Aga.settings.set('desktop', [...Aga.settings.get('desktop'), def.id], true);
    Aga.settings.set('pinned', [...Aga.settings.get('pinned'), def.id]);
    Aga.shell.renderDesktop();
  };

  const removeCustom = id => {
    Aga.wm.byApp(id).forEach(w => w.close());
    Aga.settings.set('desktop', Aga.settings.get('desktop').filter(x => x !== id), true);
    Aga.settings.set('pinned', Aga.settings.get('pinned').filter(x => x !== id), true);
    Aga.settings.set('customApps', Aga.settings.get('customApps').filter(d => d.id !== id), true);
    Aga.syncCustomApps();
    Aga.shell.buildDock();
    Aga.shell.renderDesktop();
  };

  const createForm = onDone => {
    let color = COLORS[0];
    let dir = '/Projects';
    const name = h('input', { class: 'inp', placeholder: t('apps.namePh'), maxlength: 30 });
    const entry = h('input', { class: 'inp', value: 'index.html' });
    const dirBtn = h('button', { class: 'btn', onclick: async () => { const p = await Aga.pickDir(t('apps.chooseFolder'), dir); if (p) { dir = p; dirBtn.querySelector('span').textContent = p; } } }, h('span', { text: dir }));
    const sw = h('div', { class: 'st-swatches' }, COLORS.map(c => h('button', {
      class: 'st-sw' + (c === color ? ' on' : ''), style: 'background:' + c,
      onclick: e => { color = c; Aga.$$('.st-sw', sw).forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); }
    })));
    let m;
    m = Aga.modal(box => {
      box.classList.add('wide');
      box.append(
        h('div', { class: 'modal-title', text: t('apps.create') }),
        h('div', { class: 'modal-label', text: t('apps.name') }), name,
        h('div', { class: 'modal-label', text: t('apps.folder') }), dirBtn,
        h('div', { class: 'modal-label', text: t('apps.entry') }), entry,
        h('div', { class: 'modal-label', text: t('apps.color') }), sw,
        h('div', { class: 'modal-actions' },
          h('button', { class: 'btn', text: t('common.cancel'), onclick: () => m.close() }),
          h('button', { class: 'btn primary', text: t('apps.createBtn'), onclick: () => {
            const n = name.value.trim();
            if (!n) { Aga.toast(t('apps.nameReq'), 'info'); return; }
            if (!fs.exists(fs.normalize(dir + '/' + entry.value))) { Aga.toast(t('apps.entryMissing'), 'info'); return; }
            const def = { id: 'c_' + Aga.uid(), name: n, color, dir, entry: entry.value.trim() };
            addCustom(def);
            m.close();
            Aga.toast(t('apps.created', { name: n }));
            if (onDone) onDone(def);
          } })));
    });
    m.onBackdrop = () => m.close();
    name.focus();
  };

  const fromTemplate = async (kind, onDone) => {
    const n = await Aga.ask(t('apps.tplCreate'), tplTitle(kind), { label: t('apps.name') });
    if (!n || !n.trim()) return;
    const clean = n.trim().replace(/[\\/:*?"<>|]/g, '-');
    const dir = fs.createDir('/Projects', clean);
    const files = Aga.templates.build(kind, clean);
    Object.keys(files).forEach(f => fs.write(dir + '/' + f, files[f]));
    addCustom({ id: 'c_' + Aga.uid(), name: clean, color: COLORS[Math.floor(Math.random() * COLORS.length)], dir, entry: 'index.html' });
    Aga.toast(t('apps.created', { name: clean }));
    Aga.launch('editor', { dir });
    if (onDone) onDone();
  };

  const openApps = args => {
    const ex = Aga.wm.byApp('apps')[0];
    if (ex) { ex.focus(); if (args.tab && ex.data.setTab) ex.data.setTab(args.tab); return ex; }
    const win = Aga.wm.open({ appId: 'apps', titleKey: 'app.apps', tile: 'apps', w: 880, h: 600, minW: 560, minH: 400, singleton: true });
    let tab = args.tab || 'all';
    const tabs = h('div', { class: 'ap-tabs' });
    const body = h('div', { class: 'ap-body' });
    win.body.append(h('div', { class: 'ap' }, tabs, body));

    const appCard = a => {
      const pinned = Aga.settings.get('pinned').includes(a.id);
      const onDesk = Aga.settings.get('desktop').includes(a.id);
      return h('div', { class: 'ap-card' },
        h('div', { class: 'ap-ic', html: Aga.appTile(a.id, 56) }),
        h('b', { text: Aga.appName(a.id) }),
        h('div', { class: 'ap-acts' },
          h('button', { class: 'btn small primary', text: t('common.open'), onclick: () => Aga.launch(a.id) }),
          h('button', { class: 'icon-btn' + (pinned ? ' on' : ''), title: pinned ? t('dock.unpin') : t('dock.pin'), html: Aga.icon('pin', 16), onclick: () => { const p = Aga.settings.get('pinned'); Aga.settings.set('pinned', pinned ? p.filter(x => x !== a.id) : [...p, a.id]); draw(); } }),
          h('button', { class: 'icon-btn' + (onDesk ? ' on' : ''), title: onDesk ? t('desktop.removeIcon') : t('apps.addDesktop'), html: Aga.icon('desktop', 16), onclick: () => { const d = Aga.settings.get('desktop'); Aga.settings.set('desktop', onDesk ? d.filter(x => x !== a.id) : [...d, a.id]); draw(); } })));
    };

    const allTab = () => [h('div', { class: 'ap-grid' }, Aga.visibleApps().map(appCard))];

    const mineTab = () => {
      const mine = Aga.settings.get('customApps');
      return [
        h('div', { class: 'ap-bar' }, h('p', { class: 'st-hint', text: t('apps.mineDesc') }), h('button', { class: 'btn primary', html: Aga.icon('plus', 16) + '<span>' + Aga.esc(t('apps.create')) + '</span>', onclick: () => createForm(draw) })),
        mine.length ? h('div', { class: 'ap-list' }, mine.map(d => h('div', { class: 'ap-row' },
          h('span', { html: Aga.customTile(d.name, d.color, 44) }),
          h('div', { class: 'ap-info' }, h('b', { text: d.name }), h('span', { text: fs.normalize(d.dir + '/' + d.entry) })),
          h('button', { class: 'btn small primary', text: t('common.open'), onclick: () => Aga.launch(d.id) }),
          h('button', { class: 'btn small', text: t('apps.edit'), onclick: () => Aga.launch('editor', { dir: d.dir }) }),
          h('button', { class: 'icon-btn', title: t('files.delete'), html: Aga.icon('trash', 16), onclick: async () => { if (await Aga.confirm(t('apps.remove'), t('apps.removeText', { name: d.name }), { danger: true, ok: t('apps.remove') })) { removeCustom(d.id); draw(); } } }))))
          : h('div', { class: 'empty' }, h('span', { html: Aga.icon('layers', 40) }), h('p', { text: t('apps.noneMine') }))
      ];
    };

    const tplTab = () => [
      h('p', { class: 'st-hint', text: t('apps.tplIntro') }),
      h('div', { class: 'ap-grid tpl' }, Aga.templates.kinds.map(k => h('div', { class: 'ap-card tpl' },
        h('div', { class: 'ap-ic', html: Aga.icon(k === 'blank' ? 'file' : k === 'todo' ? 'check' : 'sun', 30) }),
        h('b', { text: tplTitle(k) }), h('span', { class: 'ap-desc', text: tplDesc(k) }),
        h('button', { class: 'btn small primary', text: t('apps.tplCreate'), onclick: () => fromTemplate(k, draw) }))))
    ];

    const draw = () => {
      tabs.innerHTML = '';
      [['all', 'apps.all'], ['mine', 'apps.mine'], ['tpl', 'apps.templates']].forEach(x => tabs.append(h('button', { class: 'ap-tab' + (tab === x[0] ? ' on' : ''), text: t(x[1]), onclick: () => { tab = x[0]; draw(); } })));
      body.innerHTML = '';
      body.append(...(tab === 'all' ? allTab() : tab === 'mine' ? mineTab() : tplTab()));
    };

    win.data.setTab = x => { tab = x; draw(); };
    win.listen('lang', draw);
    win.listen('settings', e => { if (e.key === 'customApps') draw(); });
    draw();
    return win;
  };

  Aga.registerApp({ id: 'apps', nameKey: 'app.apps', tile: 'apps', open: a => openApps(a) });
})();
