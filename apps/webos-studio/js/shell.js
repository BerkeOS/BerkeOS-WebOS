Aga.apps = {};
Aga.clip = null;

Aga.registerApp = d => { Aga.apps[d.id] = d; };
Aga.appName = id => { const a = Aga.apps[id]; return a ? (a.name || Aga.t(a.nameKey)) : id; };
Aga.appTile = (id, size) => {
  const a = Aga.apps[id];
  if (a && a.custom) return Aga.customTile(a.name, a.color, size);
  return Aga.tile(a ? a.tile : 'generic', size);
};
Aga.visibleApps = () => Object.values(Aga.apps).filter(a => !a.hidden);
Aga.launch = (id, args) => {
  const a = Aga.apps[id];
  return a ? a.open(args || {}) : null;
};

Aga.addRecent = p => {
  const r = [p, ...Aga.settings.get('recent').filter(x => x !== p)].slice(0, 8);
  Aga.settings.set('recent', r, true);
};

Aga.openPath = path => {
  const n = Aga.fs.get(path);
  if (!n) return null;
  if (n.type === 'dir') return Aga.launch('files', { path });
  const k = Aga.fs.kindOf(path);
  Aga.addRecent(path);
  if (k === 'image') return Aga.launch('photos', { path });
  if (k === 'audio') { Aga.launch('music'); Aga.player.playPath(path); return null; }
  if (k === 'video') return Aga.launch('browser', { url: Aga.fs.url(path), title: Aga.fs.basename(path) });
  if (k === 'zip') {
    const dir = Aga.fs.dirname(path);
    const name = Aga.fs.basename(path).replace(/\.zip$/i, '');
    Aga.confirm(Aga.t('files.extractTitle'), Aga.t('files.extractText', { name: Aga.fs.basename(path) }), { ok: Aga.t('files.extract') }).then(async ok => {
      if (!ok) return;
      const target = Aga.fs.createDir(dir, name);
      const c = await Aga.fs.importZip(Aga.fs.bytes(path).buffer.slice(0), target);
      Aga.toast(Aga.t('files.extracted', { n: c }));
    });
    return null;
  }
  if (k === 'other' && !Aga.fs.isText(path)) { Aga.toast(Aga.t('common.cantOpen'), 'info'); return null; }
  return Aga.launch('editor', { path });
};

Aga.setAccent = c => document.documentElement.style.setProperty('--accent', c);

Aga.shell = (() => {
  const h = Aga.h;
  const $ = Aga.$;
  const t = (k, v) => Aga.t(k, v);
  const CELL_W = 96;
  const CELL_H = 108;
  const PAD = 14;
  let selected = new Set();
  let placed = {};
  let launcherOpen = false;
  let quickOpen = false;
  let tip = null;

  const closePanels = () => {
    if (launcherOpen) toggleLauncher(false);
    if (quickOpen) toggleQuick(false);
  };

  const buildTopbar = () => {
    const bar = $('#topbar');
    bar.innerHTML = '';
    const logo = h('button', { class: 'tb-logo', html: Aga.logo(26) + '<span>AgaOS</span>', onclick: e => { e.stopPropagation(); toggleLauncher(); } });
    const active = h('span', { class: 'tb-active', id: 'tbActive' });
    const batTxt = h('span', { class: 'tb-bat', id: 'tbBat', hidden: true });
    const chev = h('button', { class: 'tb-btn', title: t('shell.toggleWidgets'), html: Aga.icon('chevUp', 18), onclick: () => Aga.settings.set('widgetsVisible', !Aga.settings.get('widgetsVisible')) });
    const sys = h('button', { class: 'tb-sys', onclick: e => { e.stopPropagation(); toggleQuick(); } },
      h('span', { id: 'tbWifi', html: Aga.icon('wifi', 18) }),
      h('span', { id: 'tbVol', html: Aga.icon('volume', 18) }),
      h('span', { html: Aga.icon('battery', 20) }), batTxt);
    const clock = h('button', { class: 'tb-clock', onclick: e => { e.stopPropagation(); toggleQuick(); } }, h('b', { id: 'tbTime' }), h('span', { id: 'tbDate' }));
    bar.append(logo, active, h('div', { class: 'tb-space' }), h('div', { class: 'tb-tray' }, chev, sys, clock));
    updateClock(true);
    updateStatus();
    updateActiveTitle();
  };

  let lastClock = '';
  const updateClock = force => {
    const d = new Date();
    const c24 = Aga.settings.get('clock24');
    const time = d.toLocaleTimeString(Aga.locale(), { hour: '2-digit', minute: '2-digit', hour12: !c24 });
    const date = d.toLocaleDateString(Aga.locale(), { day: 'numeric', month: 'numeric', year: 'numeric' });
    const key = time + date;
    if (!force && key === lastClock) return;
    lastClock = key;
    const a = $('#tbTime');
    const b = $('#tbDate');
    if (a) a.textContent = time;
    if (b) b.textContent = date;
  };

  const updateStatus = () => {
    const w = $('#tbWifi');
    if (w) w.style.opacity = navigator.onLine ? 1 : 0.35;
    const v = $('#tbVol');
    if (v) v.style.opacity = Aga.settings.get('volume') > 0 ? 1 : 0.35;
  };

  const updateActiveTitle = () => {
    const el = $('#tbActive');
    if (!el) return;
    const w = Aga.wm.active();
    el.textContent = w && !w.state.min ? w.titleEl.textContent : '';
  };

  const initBattery = () => {
    if (!navigator.getBattery) return;
    navigator.getBattery().then(b => {
      const u = () => {
        const el = $('#tbBat');
        if (!el) return;
        el.hidden = false;
        el.textContent = '%' + Math.round(b.level * 100);
      };
      u();
      b.addEventListener('levelchange', u);
    }).catch(() => { });
  };

  const toggleQuick = force => {
    const q = $('#quick');
    quickOpen = force == null ? !quickOpen : force;
    if (quickOpen) {
      if (launcherOpen) toggleLauncher(false);
      buildQuick();
    }
    q.classList.toggle('on', quickOpen);
  };

  const buildQuick = () => {
    const q = $('#quick');
    q.innerHTML = '';
    const vol = h('input', { type: 'range', min: 0, max: 100, value: Math.round(Aga.settings.get('volume') * 100), class: 'range', oninput: e => Aga.player.setVolume(e.target.value / 100) });
    const langs = h('div', { class: 'seg' }, Aga.langs.map(l => h('button', {
      class: 'seg-b' + (l.id === Aga.lang ? ' on' : ''), text: l.id.toUpperCase(), title: l.name,
      onclick: () => { Aga.setLang(l.id); buildQuick(); }
    })));
    const wset = Aga.settings.get('widgets');
    const chip = (key, label) => h('button', {
      class: 'chip' + (wset[key] ? ' on' : ''), text: label,
      onclick: () => { Aga.settings.patch('widgets', { [key]: !Aga.settings.get('widgets')[key] }); buildQuick(); }
    });
    q.append(
      h('div', { class: 'q-title', text: t('quick.title') }),
      h('div', { class: 'q-row' }, h('span', { class: 'q-ic', html: Aga.icon('volume', 18) }), vol),
      h('div', { class: 'q-label', text: t('quick.language') }), langs,
      h('div', { class: 'q-label', text: t('quick.widgets') }),
      h('div', { class: 'chips' }, chip('music', t('widget.music')), chip('system', t('widget.system')), chip('weather', t('widget.weather'))),
      h('div', { class: 'q-foot' },
        h('button', { class: 'btn', html: Aga.icon('settings', 16) + '<span>' + Aga.esc(t('app.settings')) + '</span>', onclick: () => { toggleQuick(false); Aga.launch('settings'); } }),
        h('button', { class: 'btn', html: Aga.icon('monitor', 16) + '<span>' + Aga.esc(t('quick.fullscreen')) + '</span>', onclick: () => { toggleQuick(false); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); } })));
  };

  const toggleLauncher = force => {
    const L = $('#launcher');
    launcherOpen = force == null ? !launcherOpen : force;
    if (launcherOpen) {
      if (quickOpen) toggleQuick(false);
      buildLauncher();
    }
    L.classList.toggle('on', launcherOpen);
    if (launcherOpen) setTimeout(() => { const i = $('.ln-search', L); if (i) i.focus(); }, 40);
  };

  const buildLauncher = () => {
    const L = $('#launcher');
    L.innerHTML = '';
    const results = h('div', { class: 'ln-body' });
    const search = h('input', { class: 'ln-search', placeholder: t('launcher.search'), autocomplete: 'off' });
    const first = { fn: null };
    const open = fn => { toggleLauncher(false); fn(); };
    const appBtn = a => h('button', { class: 'ln-app', onclick: () => open(() => Aga.launch(a.id)) },
      h('span', { class: 'ln-ic', html: Aga.appTile(a.id, 46) }), h('span', { class: 'ln-lb', text: Aga.appName(a.id) }));
    const fileRow = p => h('button', { class: 'ln-file', onclick: () => open(() => Aga.openPath(p)) },
      h('span', { html: Aga.fileIcon(Aga.fs.isDir(p) ? 'dir' : Aga.fs.kindOf(p), 28) }),
      h('span', { class: 'ln-fn' }, h('b', { text: Aga.fs.basename(p) }), h('i', { text: Aga.fs.dirname(p) })));
    const render = () => {
      results.innerHTML = '';
      const q = search.value.trim().toLowerCase();
      first.fn = null;
      if (!q) {
        const apps = Aga.visibleApps();
        results.append(h('div', { class: 'ln-h', text: t('launcher.apps') }), h('div', { class: 'ln-grid' }, apps.map(appBtn)));
        const rec = Aga.settings.get('recent').filter(p => Aga.fs.exists(p));
        if (rec.length) results.append(h('div', { class: 'ln-h', text: t('launcher.recent') }), h('div', { class: 'ln-files' }, rec.slice(0, 5).map(fileRow)));
        return;
      }
      const apps = Aga.visibleApps().filter(a => Aga.appName(a.id).toLowerCase().includes(q));
      const files = Aga.fs.search(q, '/', 8);
      if (apps.length) { results.append(h('div', { class: 'ln-h', text: t('launcher.apps') }), h('div', { class: 'ln-grid' }, apps.map(appBtn))); first.fn = () => Aga.launch(apps[0].id); }
      if (files.length) { results.append(h('div', { class: 'ln-h', text: t('launcher.files') }), h('div', { class: 'ln-files' }, files.map(f => fileRow(f.path)))); if (!first.fn) first.fn = () => Aga.openPath(files[0].path); }
      if (!apps.length && !files.length) results.append(h('div', { class: 'empty', text: t('launcher.none') }));
    };
    search.addEventListener('input', render);
    search.addEventListener('keydown', e => {
      if (e.key === 'Enter' && first.fn) { const f = first.fn; toggleLauncher(false); f(); }
      if (e.key === 'Escape') toggleLauncher(false);
    });
    render();
    L.append(
      h('div', { class: 'ln-top' }, h('span', { html: Aga.icon('search', 18) }), search),
      results,
      h('div', { class: 'ln-foot' },
        h('div', { class: 'ln-user' }, h('span', { class: 'ln-av', text: Aga.settings.get('userName').slice(0, 1).toUpperCase() }), h('span', { text: Aga.settings.get('userName') })),
        h('div', { class: 'ln-btns' },
          h('button', { class: 'icon-btn', title: t('app.settings'), html: Aga.icon('settings', 18), onclick: () => open(() => Aga.launch('settings')) }),
          h('button', { class: 'icon-btn', title: t('launcher.restart'), html: Aga.icon('power', 18), onclick: () => location.reload() }))));
  };

  const dockApps = () => {
    const pinned = Aga.settings.get('pinned').filter(id => Aga.apps[id]);
    const running = [...new Set(Aga.wm.list().map(w => w.appId))].filter(id => Aga.apps[id] && !pinned.includes(id) && id !== 'trash');
    return pinned.concat(running);
  };

  const showTip = (el, text) => {
    if (!tip) { tip = h('div', { class: 'dk-tip glass' }); document.getElementById('overlay').append(tip); }
    tip.textContent = text;
    tip.classList.add('on');
    const r = el.getBoundingClientRect();
    tip.style.left = r.left + r.width / 2 + 'px';
    tip.style.top = r.top - 14 + 'px';
  };
  const hideTip = () => { if (tip) tip.classList.remove('on'); };

  const dockClick = id => {
    const ws = Aga.wm.byApp(id);
    if (!ws.length) { Aga.launch(id); return; }
    const act = Aga.wm.active();
    if (act && act.appId === id && !act.state.min) {
      if (ws.length === 1) act.minimize();
      else {
        const others = ws.filter(w => w !== act).sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex);
        Aga.wm.focus(others[0]);
      }
      return;
    }
    const top = ws.sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0];
    Aga.wm.focus(top);
  };

  const dockItem = id => {
    const ws = Aga.wm.byApp(id);
    const act = Aga.wm.active();
    const el = h('button', {
      class: 'dk-item' + (ws.length ? ' run' : '') + (act && act.appId === id && !act.state.min ? ' act' : ''),
      dataset: { app: id },
      onclick: () => dockClick(id),
      onpointerenter: () => showTip(el, Aga.appName(id)),
      onpointerleave: hideTip,
      oncontextmenu: e => {
        e.preventDefault();
        const pinned = Aga.settings.get('pinned');
        const isPin = pinned.includes(id);
        Aga.menu(e.clientX, e.clientY, [
          { label: t('dock.newWindow'), icon: 'plus', action: () => Aga.launch(id) },
          ws.length ? { label: t('dock.closeAll'), icon: 'close', action: () => ws.forEach(w => w.close()) } : null,
          '-',
          { label: isPin ? t('dock.unpin') : t('dock.pin'), icon: 'pin', action: () => Aga.settings.set('pinned', isPin ? pinned.filter(x => x !== id) : [...pinned, id]) }
        ]);
      }
    }, h('span', { class: 'dk-ic', html: Aga.appTile(id, 64) }), h('i', { class: 'dk-dot' }));
    return el;
  };

  const buildDock = () => {
    const dock = $('#dock');
    dock.innerHTML = '';
    document.documentElement.style.setProperty('--dock-icon', Aga.settings.get('dockSize') + 'px');
    const start = h('button', {
      class: 'dk-item dk-start', onclick: e => { e.stopPropagation(); toggleLauncher(); },
      onpointerenter: () => showTip(start, t('launcher.title')), onpointerleave: hideTip
    }, h('span', { class: 'dk-ic', html: Aga.logo(64) }), h('i', { class: 'dk-dot' }));
    dock.append(start, h('i', { class: 'dk-sep' }));
    dockApps().forEach(id => dock.append(dockItem(id)));
    dock.append(h('i', { class: 'dk-sep' }), dockItem('trash'));
  };

  const magnify = e => {
    if (!Aga.settings.get('dockMagnify')) return;
    const dock = $('#dock');
    Aga.$$('.dk-item', dock).forEach(it => {
      const r = it.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const s = 1 + 0.42 * Math.exp(-Math.pow(d / 80, 2));
      it.style.setProperty('--s', s.toFixed(3));
    });
  };

  const resetMagnify = () => Aga.$$('#dock .dk-item').forEach(it => it.style.setProperty('--s', 1));

  const desktopItems = () => {
    const items = Aga.settings.get('desktop').filter(id => Aga.apps[id]).map(id => ({ id: 'app:' + id, app: id }));
    Aga.fs.list('/Desktop').forEach(f => items.push({ id: 'fs:' + f.path, path: f.path, kind: f.kind, node: f.node }));
    return items;
  };

  const gridSize = () => {
    const a = $('#desktop');
    return { rows: Math.max(1, Math.floor((a.clientHeight - PAD) / CELL_H)), cols: Math.max(1, Math.floor((a.clientWidth - PAD) / CELL_W)) };
  };

  const renderDesktop = () => {
    const area = $('#desktop');
    Aga.$$('.dicon', area).forEach(e => e.remove());
    const items = desktopItems();
    const { rows } = gridSize();
    const saved = Aga.settings.get('iconPos') || {};
    const taken = new Set();
    placed = {};
    items.forEach(it => {
      const p = saved[it.id];
      if (p) { placed[it.id] = p; taken.add(p[0] + ',' + p[1]); }
    });
    let c = 0;
    let r = 0;
    items.forEach(it => {
      if (placed[it.id]) return;
      while (taken.has(c + ',' + r)) { r++; if (r >= rows) { r = 0; c++; } }
      placed[it.id] = [c, r];
      taken.add(c + ',' + r);
      r++;
      if (r >= rows) { r = 0; c++; }
    });
    items.forEach(it => {
      const p = placed[it.id];
      let icon;
      let label;
      if (it.app) { icon = Aga.appTile(it.app, 52); label = Aga.appName(it.app); }
      else {
        icon = it.kind === 'image' ? '<img class="dthumb" src="' + Aga.fs.url(it.path) + '" alt="">' : Aga.fileIcon(it.kind, 52);
        label = Aga.fs.basename(it.path);
      }
      area.append(h('div', {
        class: 'dicon' + (selected.has(it.id) ? ' sel' : ''), dataset: { id: it.id },
        style: 'left:' + (PAD + p[0] * CELL_W) + 'px;top:' + (PAD + p[1] * CELL_H) + 'px'
      }, h('div', { class: 'dicon-ic', html: icon }), h('div', { class: 'dicon-lb', text: label })));
    });
  };

  const updateSel = () => Aga.$$('#desktop .dicon').forEach(e => e.classList.toggle('sel', selected.has(e.dataset.id)));

  const openItem = id => {
    if (id.startsWith('app:')) Aga.launch(id.slice(4));
    else Aga.openPath(id.slice(3));
  };

  const iconDrag = (e, ic) => {
    const area = $('#desktop');
    const id = ic.dataset.id;
    if (e.ctrlKey || e.metaKey) { if (selected.has(id)) selected.delete(id); else selected.add(id); }
    else if (!selected.has(id)) selected = new Set([id]);
    updateSel();
    const sx = e.clientX;
    const sy = e.clientY;
    const els = [...selected].map(i => Aga.$$('.dicon', area).find(x => x.dataset.id === i)).filter(Boolean);
    const origin = els.map(el => [el.offsetLeft, el.offsetTop]);
    let moved = false;
    const move = ev => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      els.forEach((el, i) => {
        el.classList.add('drag');
        el.style.left = origin[i][0] + dx + 'px';
        el.style.top = origin[i][1] + dy + 'px';
      });
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      if (!moved) return;
      const { rows, cols } = gridSize();
      const still = new Set(Object.keys(placed).filter(k => !selected.has(k)).map(k => placed[k][0] + ',' + placed[k][1]));
      els.forEach(el => {
        let c = Aga.clamp(Math.round((el.offsetLeft - PAD) / CELL_W), 0, cols - 1);
        let r = Aga.clamp(Math.round((el.offsetTop - PAD) / CELL_H), 0, rows - 1);
        let k = 0;
        while (still.has(c + ',' + r) && k < 400) {
          r++;
          if (r >= rows) { r = 0; c++; }
          k++;
        }
        still.add(c + ',' + r);
        placed[el.dataset.id] = [c, r];
      });
      Aga.settings.set('iconPos', Object.assign({}, placed), true);
      renderDesktop();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };

  const rubber = e => {
    const area = $('#desktop');
    closePanels();
    if (!(e.ctrlKey || e.metaKey)) { selected = new Set(); updateSel(); }
    const r0 = area.getBoundingClientRect();
    const sx = e.clientX - r0.left;
    const sy = e.clientY - r0.top;
    const base = new Set(selected);
    const box = h('div', { class: 'rubber' });
    area.append(box);
    const move = ev => {
      const x = ev.clientX - r0.left;
      const y = ev.clientY - r0.top;
      const l = Math.min(x, sx);
      const tp = Math.min(y, sy);
      const w = Math.abs(x - sx);
      const hh = Math.abs(y - sy);
      box.style.cssText = 'left:' + l + 'px;top:' + tp + 'px;width:' + w + 'px;height:' + hh + 'px';
      selected = new Set(base);
      Aga.$$('.dicon', area).forEach(ic => {
        if (ic.offsetLeft < l + w && ic.offsetLeft + ic.offsetWidth > l && ic.offsetTop < tp + hh && ic.offsetTop + ic.offsetHeight > tp) selected.add(ic.dataset.id);
      });
      updateSel();
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      box.remove();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };

  const iconMenu = (e, ic) => {
    const id = ic.dataset.id;
    if (!selected.has(id)) { selected = new Set([id]); updateSel(); }
    const isApp = id.startsWith('app:');
    const items = [{ label: t('common.open'), icon: 'external', action: () => openItem(id) }];
    if (isApp) {
      items.push('-', { label: t('desktop.removeIcon'), icon: 'close', action: () => Aga.settings.set('desktop', Aga.settings.get('desktop').filter(x => x !== id.slice(4))) });
    } else {
      const p = id.slice(3);
      items.push(
        { label: t('files.rename'), icon: 'edit', action: async () => { const n = await Aga.ask(t('files.rename'), Aga.fs.basename(p)); if (n && Aga.fs.validName(n)) Aga.fs.rename(p, n); } },
        { label: t('files.delete'), icon: 'trash', danger: true, action: () => { [...selected].filter(x => x.startsWith('fs:')).forEach(x => Aga.fs.remove(x.slice(3))); selected = new Set(); } });
    }
    Aga.menu(e.clientX, e.clientY, items);
  };

  const desktopMenu = e => {
    Aga.menu(e.clientX, e.clientY, [
      { label: t('files.newFolder'), icon: 'folderPlus', action: () => Aga.fs.createDir('/Desktop', t('files.newFolder')) },
      { label: t('files.newFile'), icon: 'filePlus', action: () => Aga.fs.create('/Desktop', t('files.newFile') + '.txt', '') },
      { label: t('files.paste'), icon: 'paste', disabled: !Aga.clip, action: () => Aga.pasteInto && Aga.pasteInto('/Desktop') },
      '-',
      { label: t('desktop.personalize'), icon: 'palette', action: () => Aga.launch('settings', { page: 'wallpaper' }) },
      { label: t('app.terminal'), icon: 'terminal', action: () => Aga.launch('terminal') },
      { label: t('app.files'), icon: 'folder', action: () => Aga.launch('files') },
      '-',
      { label: t('desktop.refresh'), icon: 'refresh', action: () => { renderDesktop(); } }
    ]);
  };

  const buildDesktop = () => {
    const area = $('#desktop');
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const ic = e.target.closest('.dicon');
      if (ic) { closePanels(); iconDrag(e, ic); }
      else if (e.target === area) rubber(e);
    });
    area.addEventListener('dblclick', e => {
      const ic = e.target.closest('.dicon');
      if (ic) openItem(ic.dataset.id);
    });
    area.addEventListener('contextmenu', e => {
      e.preventDefault();
      const ic = e.target.closest('.dicon');
      if (ic) iconMenu(e, ic);
      else desktopMenu(e);
    });
    Aga.dropFiles(area, async files => {
      await Aga.fs.importFiles(files, '/Desktop');
      Aga.toast(t('files.imported', { n: files.length }));
    });
    renderDesktop();
  };

  const applyWidgets = () => {
    document.body.classList.toggle('widgets-off', !Aga.settings.get('widgetsVisible'));
    if (Aga.widgets) Aga.widgets.render();
  };

  const bindGlobal = () => {
    document.addEventListener('pointerdown', e => {
      if (launcherOpen && !e.target.closest('#launcher') && !e.target.closest('.tb-logo') && !e.target.closest('.dk-start')) toggleLauncher(false);
      if (quickOpen && !e.target.closest('#quick') && !e.target.closest('.tb-sys') && !e.target.closest('.tb-clock')) toggleQuick(false);
    }, true);
    document.addEventListener('keydown', e => {
      if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); toggleLauncher(); }
      else if (e.ctrlKey && e.altKey && e.code === 'KeyT') { e.preventDefault(); Aga.launch('terminal'); }
      else if (e.key === 'Escape') closePanels();
    });
    document.addEventListener('contextmenu', e => {
      if (!e.target.closest('input,textarea,.cm-editor') && !e.defaultPrevented) e.preventDefault();
    });
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    window.addEventListener('resize', Aga.debounce(renderDesktop, 150));
    $('#dock').addEventListener('pointermove', magnify);
    $('#dock').addEventListener('pointerleave', resetMagnify);
    Aga.bus.on('wm', () => { buildDock(); updateActiveTitle(); });
    Aga.bus.on('fs', e => { if (!e || !e.path || e.path.startsWith('/Desktop') || e.path === '/') renderDesktop(); });
    Aga.bus.on('lang', () => {
      document.documentElement.lang = Aga.lang;
      buildTopbar();
      buildDock();
      renderDesktop();
      if (launcherOpen) buildLauncher();
      if (quickOpen) buildQuick();
    });
    Aga.bus.on('settings', e => {
      const k = e.key;
      if (k === 'wallpaper') Aga.wallpaper.apply();
      else if (k === 'accent') Aga.setAccent(Aga.settings.get('accent'));
      else if (k === 'dockSize' || k === 'pinned' || k === 'customApps') buildDock();
      else if (k === 'desktop' || k === 'iconPos') renderDesktop();
      else if (k === 'widgets' || k === 'widgetsVisible' || k === 'city') applyWidgets();
      else if (k === 'clock24') updateClock(true);
      else if (k === 'userName') { if (launcherOpen) buildLauncher(); }
      if (k === 'customApps') renderDesktop();
    });
    setInterval(() => updateClock(false), 1000);
  };

  const start = () => {
    document.documentElement.lang = Aga.lang;
    Aga.setAccent(Aga.settings.get('accent'));
    Aga.wallpaper.apply();
    buildTopbar();
    buildDock();
    buildDesktop();
    bindGlobal();
    initBattery();
    if (Aga.widgets) Aga.widgets.mount($('#widgets'));
    applyWidgets();
  };

  return { start, toggleLauncher, toggleQuick, renderDesktop, buildDock };
})();
