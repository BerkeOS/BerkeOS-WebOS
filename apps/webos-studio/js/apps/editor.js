(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;

  const projectRoot = p => {
    const a = fs.norm(p);
    if (a[0] === 'Projects' && a.length >= 3) return '/Projects/' + a[1];
    return fs.dirname(p);
  };

  const langExt = path => {
    const CM = window.CM6;
    if (!CM) return null;
    const e = fs.ext(path);
    try {
      if (e === 'js' || e === 'mjs') return CM.javascript();
      if (e === 'jsx') return CM.javascript({ jsx: true });
      if (e === 'ts') return CM.javascript({ typescript: true });
      if (e === 'tsx') return CM.javascript({ jsx: true, typescript: true });
      if (e === 'json') return CM.json();
      if (e === 'css') return CM.css();
      if (e === 'html' || e === 'htm') return CM.html();
      if (e === 'py') return CM.python();
      const map = { svg: 'xml', xml: 'xml', md: 'markdown', markdown: 'markdown', yml: 'yaml', yaml: 'yaml', sql: 'sql', php: 'php', java: 'java', go: 'go', rs: 'rust', c: 'cpp', cpp: 'cpp', h: 'cpp' };
      const f = CM.langs && CM.langs[map[e]];
      return f ? f() : null;
    } catch (x) {
      return null;
    }
  };

  const openEditor = args => {
    let dir = args.dir || (args.path ? projectRoot(args.path) : '/Projects');
    if (!fs.isDir(dir)) dir = '/Projects';
    const win = Aga.wm.open({ appId: 'editor', titleKey: 'app.editor', tile: 'editor', w: 1080, h: 680, minW: 700, minH: 440 });
    win.customTitle = true;
    const CM = window.CM6 && window.CM6.EditorView ? window.CM6 : null;
    const st = { tabs: [], cur: null, view: null, ta: null, preview: false, wrap: false, open: new Set([dir]), selDir: dir, target: null };

    const tools = h('div', { class: 'ed-tools' });
    const tree = h('div', { class: 'ed-tree' });
    const treeHead = h('div', { class: 'ed-sh' });
    const tabsEl = h('div', { class: 'ed-tabs' });
    const host = h('div', { class: 'ed-host' });
    const empty = h('div', { class: 'ed-empty' }, h('span', { html: Aga.icon('code', 44) }), h('p', { text: t('editor.empty') }));
    const status = h('div', { class: 'ed-status' });
    const frame = h('iframe', { class: 'ed-frame', sandbox: 'allow-scripts allow-forms allow-modals allow-popups' });
    const pheadTitle = h('span', { class: 'ed-ptitle' });
    const pane = h('div', { class: 'ed-pane' },
      h('div', { class: 'ed-ph' }, h('span', { html: Aga.icon('globe', 16) }), pheadTitle,
        h('button', { class: 'icon-btn', title: t('editor.refresh'), html: Aga.icon('refresh', 16), onclick: () => refreshPreview() }),
        h('button', { class: 'icon-btn', title: t('editor.openWindow'), html: Aga.icon('external', 16), onclick: () => { if (st.target) Aga.launch('browser', { path: st.target }); } }),
        h('button', { class: 'icon-btn', title: t('common.close'), html: Aga.icon('close', 16), onclick: () => togglePreview(false) })),
      frame);
    const center = h('div', { class: 'ed-center' }, tabsEl, h('div', { class: 'ed-hostwrap' }, host, empty), status);
    const root = h('div', { class: 'ed' }, tools, h('div', { class: 'ed-body' }, h('div', { class: 'ed-side' }, treeHead, tree), center, pane));
    win.body.append(root);

    if (CM) {
      st.view = new CM.EditorView({ state: CM.EditorState.create({ doc: '', extensions: [CM.basicSetup, CM.oneDark] }), parent: host });
    } else {
      st.ta = h('textarea', { class: 'ed-ta', spellcheck: 'false', oninput: () => { if (st.cur && !st.cur.dirty) { st.cur.dirty = true; renderTabs(); } } });
      host.append(st.ta);
    }

    const getText = tab => {
      if (tab === st.cur) return CM ? st.view.state.doc.toString() : st.ta.value;
      return CM && tab.state ? tab.state.doc.toString() : tab.text;
    };

    const makeState = tab => {
      const ext = [CM.basicSetup, CM.oneDark];
      const l = langExt(tab.path);
      if (l) ext.push(l);
      if (st.wrap) ext.push(CM.EditorView.lineWrapping);
      ext.push(CM.EditorView.updateListener.of(u => {
        if (u.docChanged && st.cur === tab && !tab.dirty) { tab.dirty = true; renderTabs(); }
        if (st.cur === tab && (u.docChanged || u.selectionSet)) renderStatus(u.state);
      }));
      return CM.EditorState.create({ doc: tab.text, extensions: ext });
    };

    const updateTitle = () => {
      const c = st.cur;
      win.setTitle(c ? fs.basename(c.path) + (c.dirty ? ' •' : '') + ' — ' + t('app.editor') : t('app.editor'));
    };

    const renderStatus = state => {
      status.innerHTML = '';
      const c = st.cur;
      if (!c) { status.append(h('span', { text: fs.label(dir) })); return; }
      let pos = '';
      if (CM) {
        const s = state || st.view.state;
        const line = s.doc.lineAt(s.selection.main.head);
        pos = t('editor.lineCol', { l: line.number, c: s.selection.main.head - line.from + 1 });
      }
      status.append(
        h('span', { class: 'ed-spath', text: c.path }), h('span', { class: 'ed-grow' }),
        h('span', { text: pos }), h('span', { text: (fs.ext(c.path) || 'txt').toUpperCase() }), h('span', { text: 'UTF-8' }),
        h('span', { class: 'ed-state' + (c.dirty ? ' dirty' : ''), text: c.dirty ? t('editor.unsaved') : t('editor.saved') }));
    };

    const renderTabs = () => {
      tabsEl.innerHTML = '';
      st.tabs.forEach(tab => {
        tabsEl.append(h('div', { class: 'ed-tab' + (tab === st.cur ? ' on' : ''), title: tab.path, onpointerdown: e => { if (!e.target.closest('.ed-x') && e.button === 0) show(tab); }, onauxclick: e => { if (e.button === 1) closeTab(tab); } },
          h('span', { html: Aga.fileIcon(fs.kindOf(tab.path), 16) }),
          h('span', { class: 'ed-tn', text: fs.basename(tab.path) }),
          tab.dirty ? h('i', { class: 'ed-dot' }) : null,
          h('button', { class: 'ed-x', html: Aga.icon('close', 12), onclick: () => closeTab(tab) })));
      });
      empty.style.display = st.cur ? 'none' : 'flex';
      host.style.visibility = st.cur ? 'visible' : 'hidden';
      updateTitle();
      renderStatus();
    };

    const show = tab => {
      if (st.cur && st.cur !== tab) {
        if (CM) st.cur.state = st.view.state;
        else st.cur.text = st.ta.value;
      }
      st.cur = tab;
      if (CM) {
        if (!tab.state) tab.state = makeState(tab);
        st.view.setState(tab.state);
        st.view.focus();
      } else {
        st.ta.value = tab.text;
        st.ta.focus();
      }
      renderTabs();
      renderTree();
    };

    const openTab = path => {
      const ex = st.tabs.find(x => x.path === path);
      if (ex) { show(ex); return; }
      const text = fs.readText(path);
      if (text == null) { Aga.toast(t('editor.binary'), 'info'); return; }
      const tab = { path, text, state: null, dirty: false };
      st.tabs.push(tab);
      Aga.addRecent(path);
      show(tab);
    };

    const save = tab => {
      if (!tab) return;
      const text = getText(tab);
      fs.write(tab.path, text);
      tab.text = text;
      tab.dirty = false;
      renderTabs();
      if (st.preview) refreshPreview();
    };

    const saveAll = () => { st.tabs.filter(x => x.dirty).forEach(save); };

    const closeTab = async tab => {
      if (tab.dirty) {
        const ok = await Aga.confirm(t('editor.unsavedTitle'), t('editor.unsavedText', { name: fs.basename(tab.path) }), { danger: true, ok: t('editor.discard') });
        if (!ok) return;
      }
      const i = st.tabs.indexOf(tab);
      st.tabs.splice(i, 1);
      if (st.cur === tab) {
        st.cur = null;
        if (st.tabs.length) show(st.tabs[Math.min(i, st.tabs.length - 1)]);
        else {
          if (CM) st.view.setState(CM.EditorState.create({ doc: '', extensions: [CM.basicSetup, CM.oneDark] }));
          else st.ta.value = '';
          renderTabs();
          renderTree();
        }
      } else renderTabs();
    };

    const findTarget = () => {
      if (st.cur && fs.kindOf(st.cur.path) === 'html') return st.cur.path;
      if (fs.exists(dir + '/index.html')) return dir + '/index.html';
      let f = null;
      fs.walk(dir, (p, n) => { if (!f && n.type === 'file' && fs.kindOf(p) === 'html') f = p; });
      return f;
    };

    function refreshPreview() {
      const target = findTarget();
      st.target = target;
      if (!target) { pheadTitle.textContent = t('editor.noHtml'); frame.srcdoc = ''; return; }
      pheadTitle.textContent = target;
      frame.srcdoc = Aga.preview.build(target, Aga.bridge.prepare(frame, dir));
    }

    function togglePreview(on) {
      st.preview = on == null ? !st.preview : on;
      root.classList.toggle('with-preview', st.preview);
      renderTools();
      if (st.preview) {
        saveAll();
        refreshPreview();
      }
    }

    const askName = async (title, def) => {
      const n = await Aga.ask(title, def, { label: t('files.nameLabel') });
      if (!n) return null;
      if (!fs.validName(n)) { Aga.toast(t('files.badName'), 'info'); return null; }
      return n;
    };

    const newFile = async inDir => {
      const base = inDir || st.selDir || dir;
      const n = await askName(t('files.newFile'), 'untitled.js');
      if (!n) return;
      const p = fs.create(base, n, /\.html?$/i.test(n) ? '<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title></title>\n</head>\n<body>\n\n</body>\n</html>\n' : '');
      st.open.add(base);
      renderTree();
      openTab(p);
    };

    const newFolder = async inDir => {
      const base = inDir || st.selDir || dir;
      const n = await askName(t('files.newFolder'), t('files.newFolder'));
      if (!n) return;
      st.open.add(base);
      st.open.add(fs.createDir(base, n));
      renderTree();
    };

    const renameItem = async p => {
      const n = await askName(t('files.rename'), fs.basename(p));
      if (!n || n === fs.basename(p)) return;
      const r = fs.rename(p, n);
      if (!r) { Aga.toast(t('files.badName'), 'info'); return; }
      st.tabs.forEach(tab => { if (tab.path === p) tab.path = r; else if (tab.path.startsWith(p + '/')) tab.path = r + tab.path.slice(p.length); });
      renderTabs();
    };

    const deleteItem = async p => {
      fs.remove(p);
      for (const tab of [...st.tabs]) {
        if (tab.path === p || tab.path.startsWith(p + '/')) { tab.dirty = false; await closeTab(tab); }
      }
      Aga.toast(t('files.trashed', { n: 1 }), 'trash');
    };

    const exportProject = async () => {
      Aga.download(await fs.exportZip([dir]), fs.basename(dir) + '.zip');
      Aga.toast(t('files.exported'), 'download');
    };

    const rowMenu = (e, p, isDir) => {
      e.preventDefault();
      const base = isDir ? p : fs.dirname(p);
      Aga.menu(e.clientX, e.clientY, [
        { label: t('editor.newFileHere'), icon: 'filePlus', action: () => newFile(base) },
        { label: t('editor.newFolderHere'), icon: 'folderPlus', action: () => newFolder(base) },
        '-',
        !isDir && fs.kindOf(p) === 'html' ? { label: t('files.run'), icon: 'run', action: () => Aga.launch('browser', { path: p }) } : null,
        { label: t('files.rename'), icon: 'edit', disabled: p === dir, action: () => renameItem(p) },
        { label: t('files.delete'), icon: 'trash', danger: true, disabled: p === dir, action: () => deleteItem(p) }
      ]);
    };

    const row = (p, depth, isDir) => {
      const name = fs.basename(p);
      const open = st.open.has(p);
      const active = st.cur && st.cur.path === p;
      const el = h('div', {
        class: 'ed-row' + (active ? ' on' : '') + (isDir && st.selDir === p ? ' seldir' : ''), style: 'padding-left:' + (10 + depth * 14) + 'px',
        onclick: () => {
          if (isDir) { st.selDir = p; if (open) st.open.delete(p); else st.open.add(p); renderTree(); }
          else { st.selDir = fs.dirname(p); openTab(p); }
        },
        oncontextmenu: e => rowMenu(e, p, isDir)
      },
      h('span', { class: 'ed-chev' + (isDir ? (open ? ' open' : '') : ' none'), html: Aga.icon('chevRight', 12) }),
      h('span', { html: Aga.fileIcon(isDir ? 'dir' : fs.kindOf(p), 18) }),
      h('span', { class: 'ed-rn', text: name }));
      return el;
    };

    const walkTree = (p, depth, out) => {
      fs.list(p).forEach(e => {
        out.push(row(e.path, depth, e.type === 'dir'));
        if (e.type === 'dir' && st.open.has(e.path)) walkTree(e.path, depth + 1, out);
      });
    };

    function renderTree() {
      treeHead.innerHTML = '';
      treeHead.append(
        h('span', { class: 'ed-proj', title: dir, text: fs.label(dir) }),
        h('button', { class: 'icon-btn', title: t('editor.newFileHere'), html: Aga.icon('filePlus', 16), onclick: () => newFile() }),
        h('button', { class: 'icon-btn', title: t('editor.newFolderHere'), html: Aga.icon('folderPlus', 16), onclick: () => newFolder() }));
      tree.innerHTML = '';
      const out = [];
      walkTree(dir, 0, out);
      if (!out.length) tree.append(h('div', { class: 'ed-none', text: t('files.emptyFolder') }));
      else tree.append(...out);
    }

    const tb = (icon, title, fn, label, on) => h('button', { class: 'ed-tb' + (on ? ' on' : ''), title, html: Aga.icon(icon, 17) + (label ? '<span>' + Aga.esc(label) + '</span>' : ''), onclick: fn });

    function renderTools() {
      tools.innerHTML = '';
      tools.append(
        tb('save', t('editor.save') + ' (Ctrl+S)', () => save(st.cur), t('editor.save')),
        tb('run', t('editor.run') + ' (F5)', () => togglePreview(), t('editor.run'), st.preview),
        h('i', { class: 'fx-vsep' }),
        tb('filePlus', t('editor.newFileHere'), () => newFile()),
        tb('folderPlus', t('editor.newFolderHere'), () => newFolder()),
        tb('folder', t('editor.openFolder'), async () => { const p = await Aga.pickDir(t('editor.openFolder'), dir); if (p) { dir = p; st.selDir = p; st.open = new Set([p]); renderTree(); renderStatus(); } }),
        h('i', { class: 'fx-vsep' }),
        tb('layers', t('editor.wrap'), () => {
          st.wrap = !st.wrap;
          if (CM) {
            st.tabs.forEach(tab => { tab.text = getText(tab); tab.state = null; });
            if (st.cur) { st.cur.state = makeState(st.cur); st.view.setState(st.cur.state); }
          }
          renderTools();
        }, null, st.wrap),
        h('div', { class: 'ed-grow' }),
        tb('zip', t('editor.exportProject'), exportProject, t('editor.exportProject')));
    }

    win.el.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (e.shiftKey) saveAll(); else save(st.cur); }
      else if (e.key === 'F5') { e.preventDefault(); togglePreview(); }
    });

    win.canClose = async () => {
      if (!st.tabs.some(x => x.dirty)) return true;
      return Aga.confirm(t('editor.unsavedTitle'), t('editor.closeUnsaved'), { danger: true, ok: t('editor.discard') });
    };

    const external = Aga.debounce(() => {
      renderTree();
      let reload = false;
      st.tabs.forEach(tab => {
        if (!fs.exists(tab.path) || tab.dirty) return;
        const cur = fs.readText(tab.path);
        if (cur != null && cur !== getText(tab)) {
          tab.text = cur;
          tab.state = null;
          if (tab === st.cur) reload = true;
        }
      });
      if (reload) { const c = st.cur; st.cur = null; show(c); }
    }, 80);
    win.listen('fs', external);
    win.listen('lang', () => {
      empty.querySelector('p').textContent = t('editor.empty');
      renderTools();
      renderTree();
      renderTabs();
    });

    renderTools();
    renderTree();
    renderTabs();
    if (args.path) openTab(args.path);
    else {
      const first = fs.exists(dir + '/index.html') ? dir + '/index.html' : null;
      if (first) openTab(first);
    }
    if (args.preview) { togglePreview(true); if (win.toggleMax) win.toggleMax(); }
    return win;
  };

  Aga.registerApp({ id: 'editor', nameKey: 'app.editor', tile: 'editor', open: a => openEditor(a) });
})();
