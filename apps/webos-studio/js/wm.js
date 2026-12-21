Aga.wm = (() => {
  const wins = new Map();
  let seq = 0;
  let zTop = 100;
  let activeWin = null;
  let cascade = 0;
  const TOP = 46;
  const DOCK = 100;

  const layer = () => document.getElementById('windows');
  const emit = () => Aga.bus.emit('wm', { active: activeWin ? activeWin.id : null });
  const geom = win => {
    const s = win.state;
    const st = win.el.style;
    st.left = s.x + 'px';
    st.top = s.y + 'px';
    st.width = s.w + 'px';
    st.height = s.h + 'px';
  };
  const visible = () => [...wins.values()].filter(w => !w.state.min);

  const focus = win => {
    if (!win || win.closed) return;
    if (win.state.min) restore(win);
    zTop++;
    win.el.style.zIndex = zTop;
    activeWin = win;
    wins.forEach(w => w.el.classList.toggle('active', w === win));
    emit();
  };

  const focusTop = () => {
    const v = visible().sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex);
    if (v.length) focus(v[0]);
    else { activeWin = null; wins.forEach(w => w.el.classList.remove('active')); emit(); }
  };

  const minimize = win => {
    if (win.state.min) return;
    win.state.min = true;
    win.el.classList.add('min');
    if (activeWin === win) focusTop();
    else emit();
  };

  function restore(win) {
    if (!win.state.min) return;
    win.state.min = false;
    win.el.classList.remove('min');
    emit();
  }

  const toggleMax = win => {
    const s = win.state;
    if (s.max) {
      s.max = false;
      win.el.classList.remove('max');
    } else {
      if (!s.snapped) s.prev = { x: s.x, y: s.y, w: s.w, h: s.h };
      s.snapped = false;
      s.max = true;
      win.el.classList.add('max');
    }
    win.maxBtn.innerHTML = Aga.icon(s.max ? 'restore' : 'max', 16);
    geom(win);
    Aga.bus.emit('wm-resize', { id: win.id });
  };

  const close = async win => {
    if (win.closed) return;
    if (win.canClose && !(await win.canClose())) return;
    win.closed = true;
    win.el.classList.add('closing');
    win.offs.forEach(f => f());
    win.closers.forEach(f => { try { f(); } catch (e) { console.error(e); } });
    wins.delete(win.id);
    setTimeout(() => win.el.remove(), 170);
    if (activeWin === win) focusTop();
    else emit();
  };

  const showSnap = mode => {
    const el = document.getElementById('snap');
    if (!mode) { el.classList.remove('on'); return; }
    const w = innerWidth;
    const h = innerHeight - TOP - DOCK;
    const r = mode === 'max' ? [0, TOP, w, h] : mode === 'left' ? [0, TOP, w / 2, h] : [w / 2, TOP, w / 2, h];
    el.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px';
    el.classList.add('on');
  };

  const startDrag = (win, e) => {
    if (e.button !== 0 || e.target.closest('.win-btns')) return;
    const s = win.state;
    let sx = e.clientX;
    let sy = e.clientY;
    let ox = s.x;
    let oy = s.y;
    let moved = false;
    let mode = null;
    const move = ev => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      if (!moved) { moved = true; document.body.classList.add('dragging'); }
      if (s.max || s.snapped) {
        const ratio = ev.clientX / innerWidth;
        const p = s.prev || { w: 860, h: 560 };
        s.max = false;
        s.snapped = false;
        win.el.classList.remove('max');
        win.maxBtn.innerHTML = Aga.icon('max', 16);
        s.w = p.w;
        s.h = p.h;
        ox = ev.clientX - ratio * s.w;
        oy = ev.clientY - 18;
        sx = ev.clientX;
        sy = ev.clientY;
      }
      s.x = Aga.clamp(ox + ev.clientX - sx, -s.w + 140, innerWidth - 140);
      s.y = Aga.clamp(oy + ev.clientY - sy, TOP - 6, innerHeight - 50);
      geom(win);
      mode = ev.clientY <= 3 ? 'max' : ev.clientX <= 3 ? 'left' : ev.clientX >= innerWidth - 4 ? 'right' : null;
      showSnap(mode);
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      document.body.classList.remove('dragging');
      showSnap(null);
      if (!moved || !mode) return;
      s.prev = { x: s.x, y: s.y, w: s.w, h: s.h };
      if (mode === 'max') {
        s.max = true;
        win.el.classList.add('max');
        win.maxBtn.innerHTML = Aga.icon('restore', 16);
      } else {
        s.snapped = true;
        s.w = innerWidth / 2;
        s.h = innerHeight - TOP - DOCK;
        s.x = mode === 'left' ? 0 : innerWidth / 2;
        s.y = TOP;
      }
      geom(win);
      Aga.bus.emit('wm-resize', { id: win.id });
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };

  const startResize = (win, e, d) => {
    const s = win.state;
    if (s.max) return;
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX;
    const sy = e.clientY;
    const o = { x: s.x, y: s.y, w: s.w, h: s.h };
    const mw = win.minW || 360;
    const mh = win.minH || 240;
    s.snapped = false;
    document.body.classList.add('dragging');
    const move = ev => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      let x = o.x;
      let y = o.y;
      let ww = o.w;
      let hh = o.h;
      if (d.includes('e')) ww = Math.max(mw, o.w + dx);
      if (d.includes('s')) hh = Math.max(mh, o.h + dy);
      if (d.includes('w')) { ww = Math.max(mw, o.w - dx); x = o.x + (o.w - ww); }
      if (d.includes('n')) {
        hh = Math.max(mh, o.h - dy);
        y = o.y + (o.h - hh);
        if (y < TOP) { hh -= TOP - y; y = TOP; }
      }
      s.x = x; s.y = y; s.w = ww; s.h = hh;
      geom(win);
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      document.body.classList.remove('dragging');
      Aga.bus.emit('wm-resize', { id: win.id });
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };

  const open = o => {
    if (o.singleton) {
      const ex = [...wins.values()].find(x => x.appId === o.appId);
      if (ex) { restore(ex); focus(ex); return ex; }
    }
    const id = ++seq;
    const w0 = Math.min(o.w || 860, innerWidth - 24);
    const h0 = Math.min(o.h || 560, innerHeight - TOP - 24);
    const off = (cascade++ % 7) * 30;
    const x0 = o.x != null ? o.x : Math.max(12, Math.min((innerWidth - w0) / 2 - 90 + off, innerWidth - w0 - 12));
    const y0 = o.y != null ? o.y : Math.max(TOP + 10, Math.min((innerHeight - h0) / 3 + off, innerHeight - h0 - 14));
    const titleEl = Aga.h('span', { class: 'win-tt' });
    const iconEl = Aga.h('span', { class: 'win-ic', html: o.iconHtml || Aga.tile(o.tile || 'generic', 20) });
    const minBtn = Aga.h('button', { class: 'wb', html: Aga.icon('min', 16) });
    const maxBtn = Aga.h('button', { class: 'wb', html: Aga.icon('max', 16) });
    const closeBtn = Aga.h('button', { class: 'wb wb-close', html: Aga.icon('close', 16) });
    const bar = Aga.h('div', { class: 'win-bar' }, iconEl, titleEl, Aga.h('div', { class: 'win-btns' }, minBtn, maxBtn, closeBtn));
    const body = Aga.h('div', { class: 'win-body' });
    const el = Aga.h('div', { class: 'win glass', dataset: { app: o.appId || '' } }, bar, body,
      ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => Aga.h('i', { class: 'rs rs-' + d, dataset: { d } })));
    const win = {
      id, appId: o.appId, el, body, maxBtn, titleEl, iconEl, minW: o.minW, minH: o.minH, closed: false,
      state: { x: x0, y: y0, w: w0, h: h0, max: false, min: false, snapped: false, prev: null },
      offs: [], closers: [], data: {}
    };
    win.setTitle = t => { titleEl.textContent = t; };
    win.listen = (evt, fn) => { win.offs.push(Aga.bus.on(evt, fn)); };
    win.onClose = fn => { win.closers.push(fn); };
    win.focus = () => focus(win);
    win.close = () => close(win);
    win.minimize = () => minimize(win);
    win.toggleMax = () => toggleMax(win);
    if (o.titleKey) {
      win.setTitle(Aga.t(o.titleKey));
      win.listen('lang', () => { if (!win.customTitle) win.setTitle(Aga.t(o.titleKey)); });
    } else if (o.title) win.setTitle(o.title);
    minBtn.addEventListener('click', () => minimize(win));
    maxBtn.addEventListener('click', () => toggleMax(win));
    closeBtn.addEventListener('click', () => close(win));
    bar.addEventListener('dblclick', e => { if (!e.target.closest('.win-btns')) toggleMax(win); });
    bar.addEventListener('pointerdown', e => startDrag(win, e));
    el.addEventListener('pointerdown', e => {
      const hnd = e.target.closest('.rs');
      if (hnd) startResize(win, e, hnd.dataset.d);
      focus(win);
    }, true);
    wins.set(id, win);
    geom(win);
    layer().append(el);
    focus(win);
    return win;
  };

  return {
    open, focus, close, minimize, restore, toggleMax, focusTop,
    list: () => [...wins.values()],
    byApp: id => [...wins.values()].filter(w => w.appId === id),
    active: () => activeWin,
    TOP, DOCK
  };
})();
