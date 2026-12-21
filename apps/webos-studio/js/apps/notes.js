(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;
  const DIR = '/Documents/Notes';

  const openNotes = () => {
    const win = Aga.wm.open({ appId: 'notes', titleKey: 'app.notes', tile: 'notes', w: 780, h: 520, minW: 520, minH: 340 });
    fs.mkdir(DIR);
    let cur = null;
    const list = h('div', { class: 'nt-list' });
    const ta = h('textarea', { class: 'nt-ta', spellcheck: 'false', placeholder: t('notes.placeholder') });
    const title = h('div', { class: 'nt-title' });
    const stat = h('span', { class: 'nt-stat' });
    const notes = () => fs.list(DIR).filter(e => e.type === 'file' && fs.isText(e.name)).sort((a, b) => b.node.mtime - a.node.mtime);

    const save = Aga.debounce(() => {
      if (cur && fs.exists(cur)) { fs.write(cur, ta.value); stat.textContent = t('notes.saved'); }
    }, 500);

    const drawList = () => {
      list.innerHTML = '';
      const ns = notes();
      ns.forEach(e => {
        const body = (e.node.content || '').split('\n').find(l => l.trim()) || t('notes.empty');
        list.append(h('div', { class: 'nt-item' + (e.path === cur ? ' on' : ''), onclick: () => select(e.path) },
          h('b', { text: e.name.replace(/\.[^.]+$/, '') }), h('span', { text: body.slice(0, 60) }),
          h('i', { text: new Date(e.node.mtime).toLocaleDateString(Aga.locale()) })));
      });
      if (!ns.length) list.append(h('div', { class: 'empty small', text: t('notes.none') }));
    };

    const select = p => {
      cur = p;
      const s = fs.readText(p);
      ta.value = s == null ? '' : s;
      ta.disabled = false;
      title.textContent = fs.basename(p).replace(/\.[^.]+$/, '');
      stat.textContent = '';
      drawList();
      ta.focus();
    };

    const create = async () => {
      const n = await Aga.ask(t('notes.new'), t('notes.untitled'), { label: t('files.nameLabel') });
      if (!n) return;
      if (!fs.validName(n)) { Aga.toast(t('files.badName'), 'info'); return; }
      select(fs.create(DIR, /\.[a-z0-9]+$/i.test(n) ? n : n + '.txt', ''));
    };

    const rename = async () => {
      if (!cur) return;
      const old = fs.basename(cur);
      const n = await Aga.ask(t('files.rename'), old.replace(/\.[^.]+$/, ''));
      if (!n) return;
      const e = old.match(/\.[^.]+$/);
      const r = fs.rename(cur, n + (e ? e[0] : ''));
      if (r) select(r);
      else Aga.toast(t('files.badName'), 'info');
    };

    const remove = () => {
      if (!cur) return;
      fs.remove(cur);
      cur = null;
      const ns = notes();
      if (ns.length) select(ns[0].path);
      else { ta.value = ''; ta.disabled = true; title.textContent = ''; drawList(); }
    };

    ta.addEventListener('input', () => { stat.textContent = '…'; save(); });
    win.body.append(h('div', { class: 'nt' },
      h('div', { class: 'nt-side' },
        h('div', { class: 'nt-head' }, h('b', { text: t('app.notes') }), h('button', { class: 'icon-btn', title: t('notes.new'), html: Aga.icon('plus', 18), onclick: create })),
        list),
      h('div', { class: 'nt-main' },
        h('div', { class: 'nt-bar' }, title, stat,
          h('button', { class: 'icon-btn', title: t('files.rename'), html: Aga.icon('edit', 17), onclick: rename }),
          h('button', { class: 'icon-btn', title: t('files.delete'), html: Aga.icon('trash', 17), onclick: remove })),
        ta)));

    win.listen('fs', Aga.debounce(() => {
      if (cur && !fs.exists(cur)) { cur = null; const ns = notes(); if (ns.length) select(ns[0].path); }
      drawList();
    }, 80));
    win.listen('lang', () => { ta.placeholder = t('notes.placeholder'); drawList(); });

    const first = notes();
    if (first.length) select(first[0].path);
    else select(fs.create(DIR, t('notes.untitled') + '.txt', t('notes.firstText')));
    return win;
  };

  Aga.registerApp({ id: 'notes', nameKey: 'app.notes', tile: 'notes', open: () => openNotes() });
})();
