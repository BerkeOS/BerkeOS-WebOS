(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;

  const PLACES = [
    { path: '/Desktop', icon: 'desktop', color: '#59b2ff' },
    { path: '/Downloads', icon: 'download', color: '#34d9a0' },
    { path: '/Documents', icon: 'file', color: '#a6b9ff' },
    { path: '/Pictures', icon: 'image', color: '#59b2ff' },
    { path: '/Music', icon: 'music', color: '#ff74ae' },
    { path: '/Videos', icon: 'video', color: '#ab74ff' },
    { path: '/Projects', icon: 'code', color: '#ffb84d' }
  ];

  const HTML_TPL = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Page</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<script src="main.js"></script>\n</body>\n</html>\n';

  Aga.pasteInto = dir => {
    const c = Aga.clip;
    if (!c || !dir || dir === 'pc') return;
    let n = 0;
    c.paths.forEach(p => {
      if (!fs.exists(p)) return;
      if (c.mode === 'cut') { if (fs.move(p, dir)) n++; }
      else if (fs.copy(p, dir)) n++;
    });
    if (c.mode === 'cut') Aga.clip = null;
    Aga.toast(t('files.pasted', { n }));
  };

  const deletePaths = async paths => {
    const real = paths.filter(p => !fs.isSystem(p));
    if (!real.length) { Aga.toast(t('files.systemFolder'), 'info'); return; }
    const perm = real.some(p => p.startsWith('/Trash/'));
    if (perm) {
      const ok = await Aga.confirm(t('files.deleteForever'), t('files.deleteForeverText', { n: real.length }), { danger: true, ok: t('files.delete') });
      if (!ok) return;
    }
    real.forEach(p => fs.remove(p, perm));
    Aga.toast(perm ? t('files.deleted', { n: real.length }) : t('files.trashed', { n: real.length }), 'trash');
  };

  const download = async paths => {
    if (paths.length === 1 && fs.get(paths[0]).type === 'file') {
      const n = fs.get(paths[0]);
      Aga.download(new Blob([fs.bytes(paths[0])], { type: n.mime || 'application/octet-stream' }), fs.basename(paths[0]));
      return;
    }
    const name = paths.length === 1 ? fs.basename(paths[0]) : 'AgaOS-files';
    Aga.download(await fs.exportZip(paths), name + '.zip');
  };

  const openFiles = args => {
    const win = Aga.wm.open({ appId: 'files', titleKey: 'app.files', tile: 'files', w: 940, h: 620, minW: 600, minH: 400 });
    const st = { path: args.path || 'pc', hist: [], hi: -1, sel: new Set(), q: '', view: Aga.settings.get('filesView'), anchor: null, drive: null, entries: [] };
    const root = h('div', { class: 'fx', tabindex: '-1' });
    const side = h('div', { class: 'fx-side' });
    const content = h('div', { class: 'fx-content' });
    const status = h('div', { class: 'fx-status' });
    const addr = h('div', { class: 'fx-addr' });
    const search = h('input', { class: 'fx-search', autocomplete: 'off', oninput: e => { st.q = e.target.value; st.sel = new Set(); renderContent(); renderStatus(); } });
    const btnBack = h('button', { class: 'fx-nav', html: Aga.icon('back', 18), onclick: () => nav(-1) });
    const btnFwd = h('button', { class: 'fx-nav', html: Aga.icon('forward', 18), onclick: () => nav(1) });
    const btnUp = h('button', { class: 'fx-nav', html: Aga.icon('up', 18), onclick: () => up() });
    const cmd = h('div', { class: 'fx-cmd' });
    const searchBox = h('div', { class: 'fx-searchbox' }, search, h('span', { html: Aga.icon('search', 16) }));
    root.append(
      h('div', { class: 'fx-top' }, btnBack, btnFwd, btnUp, addr, searchBox),
      cmd,
      h('div', { class: 'fx-body' }, side, h('div', { class: 'fx-main' }, content)),
      status);
    win.body.append(root);

    const dirPath = () => (st.path === 'pc' ? null : st.path);
    const selPaths = () => [...st.sel].filter(p => fs.exists(p));
    const inTrash = () => st.path === '/Trash' || st.path.startsWith('/Trash/');

    const go = (path, push) => {
      if (path !== 'pc' && !fs.isDir(path)) path = 'pc';
      if (push !== false) {
        st.hist = st.hist.slice(0, st.hi + 1);
        st.hist.push(path);
        st.hi = st.hist.length - 1;
      }
      st.path = path;
      st.sel = new Set();
      st.q = '';
      search.value = '';
      render();
    };
    const nav = d => {
      const i = st.hi + d;
      if (i < 0 || i >= st.hist.length) return;
      st.hi = i;
      go(st.hist[i], false);
    };
    const up = () => {
      if (st.path === 'pc') return;
      const p = fs.dirname(st.path);
      go(p === '/' ? 'pc' : p);
    };

    const moveDrop = (e, target) => {
      const raw = e.dataTransfer.getData('application/x-aga');
      if (!raw) return false;
      e.preventDefault();
      e.stopPropagation();
      const paths = JSON.parse(raw);
      let n = 0;
      paths.forEach(p => { if (fs.move(p, target)) n++; });
      if (n) Aga.toast(t('files.moved', { n }));
      return true;
    };

    const bindDrop = (el, target) => {
      el.addEventListener('dragover', e => {
        if ([...e.dataTransfer.types].includes('application/x-aga')) { e.preventDefault(); el.classList.add('drop-hot'); }
      });
      el.addEventListener('dragleave', () => el.classList.remove('drop-hot'));
      el.addEventListener('drop', e => { el.classList.remove('drop-hot'); moveDrop(e, target); });
    };

    const renderSide = () => {
      side.innerHTML = '';
      const item = (path, label, icon, color) => {
        const active = st.path === path || (path !== 'pc' && st.path.startsWith(path + '/'));
        const el = h('button', { class: 'fx-place' + (active ? ' on' : ''), onclick: () => go(path) },
          h('span', { class: 'fx-pic', style: 'color:' + color, html: Aga.icon(icon, 18) }), h('span', { text: label }));
        if (path !== 'pc') bindDrop(el, path);
        return el;
      };
      side.append(item('pc', t('files.pc'), 'monitor', '#8fb4ff'));
      PLACES.forEach(p => side.append(item(p.path, t('folder.' + p.path.slice(1)), p.icon, p.color)));
      side.append(h('i', { class: 'fx-sep' }), item('/Trash', t('folder.Trash'), 'trash', '#9fb0e0'));
    };

    const renderAddr = () => {
      addr.innerHTML = '';
      addr.append(h('span', { class: 'fx-aic', html: st.path === 'pc' ? Aga.icon('monitor', 18) : Aga.icon('folder', 18) }));
      const seg = (label, path) => {
        const b = h('button', { class: 'fx-seg', text: label, onclick: () => go(path) });
        if (path !== 'pc') bindDrop(b, path);
        return b;
      };
      addr.append(seg(t('files.pc'), 'pc'));
      if (st.path !== 'pc') {
        let acc = '';
        fs.norm(st.path).forEach(s => {
          acc += '/' + s;
          addr.append(h('span', { class: 'fx-chev', html: Aga.icon('chevRight', 14) }), seg(fs.label(acc), acc));
        });
      }
      search.placeholder = t('files.searchIn', { where: st.path === 'pc' ? t('files.pc') : fs.label(st.path) });
      btnBack.disabled = st.hi <= 0;
      btnFwd.disabled = st.hi >= st.hist.length - 1;
      btnUp.disabled = st.path === 'pc';
    };

    const newFile = async kind => {
      const dir = dirPath();
      if (!dir) return;
      const defaults = { text: t('files.newFile') + '.txt', html: 'index.html', css: 'style.css', js: 'main.js' };
      const name = await Aga.ask(t('files.newFile'), defaults[kind], { label: t('files.nameLabel') });
      if (!name) return;
      if (!fs.validName(name)) { Aga.toast(t('files.badName'), 'info'); return; }
      const p = fs.create(dir, name, /\.html?$/i.test(name) ? HTML_TPL : '');
      st.sel = new Set([p]);
      renderContent();
      renderStatus();
    };

    const newFolder = async () => {
      const dir = dirPath();
      if (!dir) return;
      const name = await Aga.ask(t('files.newFolder'), t('files.newFolder'), { label: t('files.nameLabel') });
      if (!name) return;
      if (!fs.validName(name)) { Aga.toast(t('files.badName'), 'info'); return; }
      st.sel = new Set([fs.createDir(dir, name)]);
    };

    const renameSel = async () => {
      const p = selPaths()[0];
      if (!p || fs.isSystem(p)) return;
      const n = await Aga.ask(t('files.rename'), fs.basename(p));
      if (!n || n === fs.basename(p)) return;
      const r = fs.rename(p, n);
      if (!r) Aga.toast(t('files.badName'), 'info');
      else st.sel = new Set([r]);
    };

    const upload = async () => {
      const dir = dirPath();
      if (!dir) return;
      const files = await Aga.pickFiles({ multiple: true });
      if (!files.length) return;
      await fs.importFiles(files, dir);
      Aga.toast(t('files.imported', { n: files.length }));
    };

    const importZip = async () => {
      const dir = dirPath() || '/';
      const files = await Aga.pickFiles({ accept: '.zip,application/zip' });
      if (!files.length) return;
      try {
        const n = await fs.importZip(await Aga.readFile(files[0], 'buffer'), dir);
        Aga.toast(t('files.extracted', { n }));
      } catch (e) {
        Aga.toast(t('files.zipError'), 'info');
      }
    };

    const exportZip = async () => {
      const paths = selPaths();
      const list = paths.length ? paths : [dirPath() || '/'];
      const name = list.length === 1 ? (list[0] === '/' ? 'AgaOS-files' : fs.basename(list[0])) : 'AgaOS-files';
      Aga.download(await fs.exportZip(list), name + '.zip');
      Aga.toast(t('files.exported'), 'download');
    };

    const copySel = mode => {
      const p = selPaths();
      if (!p.length) return;
      Aga.clip = { mode, paths: p };
      Aga.toast(t(mode === 'cut' ? 'files.cutN' : 'files.copiedN', { n: p.length }), mode === 'cut' ? 'cut' : 'copy');
    };

    const duplicate = () => selPaths().forEach(p => fs.copy(p, fs.dirname(p)));

    const restore = () => {
      selPaths().forEach(p => {
        const n = fs.get(p);
        const o = n && n.origin;
        if (o) { delete n.origin; fs.move(p, fs.dirname(o), fs.basename(o)); }
        else fs.move(p, '/Documents');
      });
    };

    const menuBtn = (icon, title, fn, extra) => h('button', { class: 'fx-btn', title, html: Aga.icon(icon, 17) + (extra ? '<span>' + Aga.esc(extra) + '</span>' : ''), onclick: fn });

    const renderCmd = () => {
      cmd.innerHTML = '';
      const pc = st.path === 'pc';
      const hasSel = st.sel.size > 0;
      const newBtn = menuBtn('plus', t('files.new'), e => {
        const r = e.currentTarget.getBoundingClientRect();
        Aga.menu(r.left, r.bottom + 4, [
          { label: t('files.newFolder'), icon: 'folderPlus', action: newFolder },
          '-',
          { label: t('files.newText'), icon: 'file', action: () => newFile('text') },
          { label: t('files.newHtml'), icon: 'globe', action: () => newFile('html') },
          { label: t('files.newCss'), icon: 'palette', action: () => newFile('css') },
          { label: t('files.newJs'), icon: 'code', action: () => newFile('js') }
        ]);
      }, t('files.new'));
      newBtn.disabled = pc;
      const mk = (icon, title, fn, dis) => { const b = menuBtn(icon, title, fn); b.disabled = !!dis; return b; };
      cmd.append(
        newBtn,
        h('i', { class: 'fx-vsep' }),
        mk('upload', t('files.upload'), upload, pc),
        mk('zip', t('files.importZip'), importZip),
        mk('download', t('files.exportZip'), exportZip),
        h('i', { class: 'fx-vsep' }),
        mk('cut', t('files.cut'), () => copySel('cut'), !hasSel),
        mk('copy', t('files.copy'), () => copySel('copy'), !hasSel),
        mk('paste', t('files.paste'), () => Aga.pasteInto(dirPath()), pc || !Aga.clip),
        mk('edit', t('files.rename'), async () => { await renameSel(); }, st.sel.size !== 1),
        mk('trash', t('files.delete'), () => deletePaths(selPaths()), !hasSel),
        h('div', { class: 'fx-grow' }),
        inTrash() ? h('button', { class: 'btn small', text: t('files.emptyTrash'), onclick: async () => { if (await Aga.confirm(t('files.emptyTrash'), t('files.emptyTrashText'), { danger: true, ok: t('files.emptyTrash') })) fs.emptyTrash(); } }) : null,
        h('button', { class: 'fx-btn' + (st.view === 'grid' ? ' on' : ''), title: t('files.viewGrid'), html: Aga.icon('grid', 17), onclick: () => setView('grid') }),
        h('button', { class: 'fx-btn' + (st.view === 'list' ? ' on' : ''), title: t('files.viewList'), html: Aga.icon('list', 17), onclick: () => setView('list') }));
    };

    const setView = v => {
      st.view = v;
      Aga.settings.set('filesView', v, true);
      renderCmd();
      renderContent();
    };

    const thumb = (e, size) => {
      if (e.kind === 'image') return '<img class="fx-thumb" style="width:' + size + 'px;height:' + size + 'px" src="' + Aga.esc(fs.url(e.path)) + '" alt="" loading="lazy">';
      return Aga.fileIcon(e.kind, size);
    };

    const itemEl = e => {
      const isDir = e.type === 'dir';
      const base = { class: 'fx-item' + (st.sel.has(e.path) ? ' sel' : ''), dataset: { path: e.path, dir: isDir ? '1' : '' }, draggable: 'true' };
      if (st.view === 'list') {
        return h('div', Object.assign(base, { class: base.class + ' row' }),
          h('span', { class: 'fx-ric', html: thumb(e, 24) }),
          h('span', { class: 'fx-rname', text: st.q ? e.name : fs.label(e.path) }),
          h('span', { class: 'fx-rdate', text: new Date(e.node.mtime).toLocaleString(Aga.locale(), { dateStyle: 'short', timeStyle: 'short' }) }),
          h('span', { class: 'fx-rtype', text: t('kind.' + e.kind) }),
          h('span', { class: 'fx-rsize', text: isDir ? '' : Aga.fmtSize(fs.nodeSize(e.node)) }));
      }
      return h('div', base, h('div', { class: 'fx-gic', html: thumb(e, 56) }), h('div', { class: 'fx-gname', text: st.q ? e.name : fs.label(e.path), title: e.name }));
    };

    const renderPc = () => {
      const used = fs.usage();
      const q = st.drive ? st.drive.quota : 5 * 1024 * 1024 * 1024;
      const frac = Aga.clamp(used / q, 0.01, 1);
      content.append(
        h('div', { class: 'fx-h' }, h('span', { html: Aga.icon('chevDown', 14) }), h('span', { text: t('files.drives') })),
        h('div', { class: 'fx-drives' },
          h('button', { class: 'fx-drive', onclick: () => go('/') },
            h('span', { class: 'fx-dic', html: Aga.tile('computer', 54) }),
            h('span', { class: 'fx-dinfo' },
              h('b', { text: t('files.driveName') }),
              h('span', { class: 'fx-dbar' }, h('i', { style: 'width:' + frac * 100 + '%' })),
              h('i', { class: 'fx-dtext', text: t('files.driveFree', { free: Aga.fmtSize(Math.max(q - used, 0)), total: Aga.fmtSize(q) }) })))),
        h('div', { class: 'fx-h' }, h('span', { html: Aga.icon('chevDown', 14) }), h('span', { text: t('files.folders') })),
        h('div', { class: 'fx-folders' }, PLACES.map(p => {
          const el = h('div', { class: 'fx-folder', dataset: { path: p.path, dir: '1' }, ondblclick: () => go(p.path), onclick: () => go(p.path) },
            h('span', { html: Aga.fileIcon('dir', 44) }),
            h('span', { class: 'fx-finfo' }, h('b', { text: t('folder.' + p.path.slice(1)) }), h('i', { text: t('files.items', { n: fs.count(p.path) }) })));
          bindDrop(el, p.path);
          return el;
        })));
    };

    const renderContent = () => {
      content.innerHTML = '';
      content.classList.toggle('list', st.view === 'list' && !(st.path === 'pc' && !st.q));
      if (st.path === 'pc' && !st.q) { st.entries = []; renderPc(); return; }
      st.entries = st.q ? fs.search(st.q, st.path === 'pc' ? '/' : st.path, 300) : fs.list(st.path);
      if (!st.entries.length) {
        content.append(h('div', { class: 'empty' }, h('span', { html: Aga.icon(st.q ? 'search' : 'folder', 40) }), h('p', { text: st.q ? t('files.noResults') : t('files.emptyFolder') })));
        return;
      }
      if (st.view === 'list') {
        content.append(h('div', { class: 'fx-lhead' }, h('span', { class: 'fx-ric' }), h('span', { class: 'fx-rname', text: t('files.colName') }), h('span', { class: 'fx-rdate', text: t('files.colDate') }), h('span', { class: 'fx-rtype', text: t('files.colType') }), h('span', { class: 'fx-rsize', text: t('files.colSize') })));
      }
      content.append(h('div', { class: st.view === 'list' ? 'fx-list' : 'fx-grid' }, st.entries.map(itemEl)));
      Aga.$$('.fx-item[data-dir="1"]', content).forEach(el => bindDrop(el, el.dataset.path));
    };

    const renderStatus = () => {
      const n = st.path === 'pc' && !st.q ? PLACES.length : st.entries.length;
      let txt = t('files.items', { n });
      if (st.sel.size) {
        let size = 0;
        selPaths().forEach(p => { size += fs.size(p); });
        txt += '  •  ' + t('files.selected', { n: st.sel.size }) + (size ? ' (' + Aga.fmtSize(size) + ')' : '');
      }
      status.textContent = txt;
    };

    const updateSel = () => {
      Aga.$$('.fx-item', content).forEach(el => el.classList.toggle('sel', st.sel.has(el.dataset.path)));
      renderCmd();
      renderStatus();
    };

    const render = () => {
      renderSide();
      renderAddr();
      renderCmd();
      renderContent();
      renderStatus();
    };

    const openEntry = p => {
      if (fs.isDir(p)) go(p);
      else Aga.openPath(p);
    };

    const itemMenu = (ev, p) => {
      const paths = selPaths();
      const one = paths.length === 1;
      const node = fs.get(p);
      const isDir = node.type === 'dir';
      const kind = isDir ? 'dir' : fs.kindOf(p);
      if (inTrash()) {
        Aga.menu(ev.clientX, ev.clientY, [
          { label: t('files.restore'), icon: 'refresh', action: restore },
          { label: t('files.deleteForever'), icon: 'trash', danger: true, action: () => deletePaths(paths) }
        ]);
        return;
      }
      Aga.menu(ev.clientX, ev.clientY, [
        { label: t('common.open'), icon: 'external', disabled: !one, action: () => openEntry(p) },
        one && isDir ? { label: t('files.openEditorProject'), icon: 'code', action: () => Aga.launch('editor', { dir: p }) } : null,
        one && !isDir && fs.isText(p) && kind !== 'html' ? { label: t('files.openEditor'), icon: 'code', action: () => Aga.launch('editor', { path: p }) } : null,
        one && kind === 'html' ? { label: t('files.run'), icon: 'run', action: () => Aga.launch('browser', { path: p }) } : null,
        one && kind === 'image' ? { label: t('files.setWallpaper'), icon: 'image', action: () => { Aga.settings.patch('wallpaper', { mode: 'vfs', value: p }); Aga.toast(t('files.wallpaperSet')); } } : null,
        '-',
        { label: t('files.cut'), icon: 'cut', hint: 'Ctrl+X', action: () => copySel('cut') },
        { label: t('files.copy'), icon: 'copy', hint: 'Ctrl+C', action: () => copySel('copy') },
        { label: t('files.duplicate'), icon: 'layers', action: duplicate },
        { label: t('files.rename'), icon: 'edit', hint: 'F2', disabled: !one || fs.isSystem(p), action: renameSel },
        '-',
        { label: t('files.exportZip'), icon: 'zip', action: exportZip },
        { label: t('files.download'), icon: 'download', action: () => download(paths) },
        '-',
        { label: t('files.delete'), icon: 'trash', danger: true, hint: 'Del', action: () => deletePaths(paths) }
      ]);
    };

    const emptyMenu = ev => {
      const pc = st.path === 'pc';
      if (inTrash()) {
        Aga.menu(ev.clientX, ev.clientY, [{ label: t('files.emptyTrash'), icon: 'trash', danger: true, action: () => fs.emptyTrash() }]);
        return;
      }
      Aga.menu(ev.clientX, ev.clientY, [
        { label: t('files.newFolder'), icon: 'folderPlus', disabled: pc, action: newFolder },
        { label: t('files.newText'), icon: 'file', disabled: pc, action: () => newFile('text') },
        { label: t('files.newHtml'), icon: 'globe', disabled: pc, action: () => newFile('html') },
        { label: t('files.newCss'), icon: 'palette', disabled: pc, action: () => newFile('css') },
        { label: t('files.newJs'), icon: 'code', disabled: pc, action: () => newFile('js') },
        '-',
        { label: t('files.paste'), icon: 'paste', disabled: pc || !Aga.clip, action: () => Aga.pasteInto(dirPath()) },
        { label: t('files.upload'), icon: 'upload', disabled: pc, action: upload },
        { label: t('files.importZip'), icon: 'zip', action: importZip },
        { label: t('files.exportZip'), icon: 'download', action: exportZip },
        pc ? null : { label: t('files.openEditorProject'), icon: 'code', action: () => Aga.launch('editor', { dir: st.path }) },
        '-',
        { label: t('desktop.refresh'), icon: 'refresh', action: render }
      ]);
    };

    content.addEventListener('pointerdown', e => {
      root.focus({ preventScroll: true });
      const it = e.target.closest('.fx-item');
      if (!it) { if (!e.target.closest('.fx-folder,.fx-drive') && e.button === 0) { st.sel = new Set(); updateSel(); } return; }
      if (e.button !== 0 && st.sel.has(it.dataset.path)) return;
      const p = it.dataset.path;
      if (e.shiftKey && st.anchor) {
        const names = st.entries.map(x => x.path);
        const a = names.indexOf(st.anchor);
        const b = names.indexOf(p);
        if (a >= 0 && b >= 0) st.sel = new Set(names.slice(Math.min(a, b), Math.max(a, b) + 1));
      } else if (e.ctrlKey || e.metaKey) {
        if (st.sel.has(p)) st.sel.delete(p); else st.sel.add(p);
        st.anchor = p;
      } else if (!st.sel.has(p)) {
        st.sel = new Set([p]);
        st.anchor = p;
      }
      updateSel();
    });
    content.addEventListener('click', e => {
      const it = e.target.closest('.fx-item');
      if (it && !e.ctrlKey && !e.shiftKey && !e.metaKey && st.sel.size > 1 && st.sel.has(it.dataset.path)) {
        st.sel = new Set([it.dataset.path]);
        updateSel();
      }
    });
    content.addEventListener('dblclick', e => {
      const it = e.target.closest('.fx-item');
      if (it) openEntry(it.dataset.path);
    });
    content.addEventListener('contextmenu', e => {
      e.preventDefault();
      const it = e.target.closest('.fx-item');
      if (it) {
        if (!st.sel.has(it.dataset.path)) { st.sel = new Set([it.dataset.path]); updateSel(); }
        itemMenu(e, it.dataset.path);
      } else emptyMenu(e);
    });
    content.addEventListener('dragstart', e => {
      const it = e.target.closest('.fx-item');
      if (!it) return;
      if (!st.sel.has(it.dataset.path)) { st.sel = new Set([it.dataset.path]); updateSel(); }
      e.dataTransfer.setData('application/x-aga', JSON.stringify(selPaths()));
      e.dataTransfer.effectAllowed = 'move';
    });
    Aga.dropFiles(content, async files => {
      const dir = dirPath();
      if (!dir) return;
      await fs.importFiles(files, dir);
      Aga.toast(t('files.imported', { n: files.length }));
    });
    content.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('application/x-aga')) e.preventDefault(); });
    content.addEventListener('drop', e => { if (st.path !== 'pc') moveDrop(e, st.path); });

    root.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Delete') deletePaths(selPaths());
      else if (e.key === 'F2') renameSel();
      else if (e.key === 'F5') render();
      else if (e.key === 'Enter' && st.sel.size === 1) openEntry(selPaths()[0]);
      else if (e.key === 'Backspace' || (e.altKey && e.key === 'ArrowUp')) up();
      else if (e.altKey && e.key === 'ArrowLeft') nav(-1);
      else if (e.altKey && e.key === 'ArrowRight') nav(1);
      else if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); st.sel = new Set(st.entries.map(x => x.path)); updateSel(); }
      else if (mod && e.key.toLowerCase() === 'c') copySel('copy');
      else if (mod && e.key.toLowerCase() === 'x') copySel('cut');
      else if (mod && e.key.toLowerCase() === 'v') Aga.pasteInto(dirPath());
      else return;
      e.preventDefault();
    });

    const refresh = Aga.debounce(() => {
      if (st.path !== 'pc' && !fs.isDir(st.path)) { go('pc'); return; }
      st.sel = new Set(selPaths());
      render();
    }, 60);
    win.listen('fs', refresh);
    win.listen('lang', render);
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(r => { st.drive = { quota: Math.min(r.quota || 5e9, 64e9) }; if (st.path === 'pc') renderContent(); }).catch(() => { });
    }
    go(st.path);
    return win;
  };

  Aga.registerApp({ id: 'files', nameKey: 'app.files', tile: 'files', open: a => openFiles(a) });
  Aga.registerApp({ id: 'computer', nameKey: 'app.computer', tile: 'computer', hidden: true, open: () => openFiles({ path: 'pc' }) });
  Aga.registerApp({ id: 'trash', nameKey: 'app.trash', tile: 'trash', hidden: true, open: () => openFiles({ path: '/Trash' }) });
  Aga.registerApp({ id: 'projects', nameKey: 'app.projects', tile: 'projects', hidden: true, open: () => openFiles({ path: '/Projects' }) });
})();
