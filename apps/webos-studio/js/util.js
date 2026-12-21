window.Aga = { version: '1.0.0' };

Aga.bus = (() => {
  const m = new Map();
  return {
    on(e, f) {
      if (!m.has(e)) m.set(e, new Set());
      m.get(e).add(f);
      return () => m.get(e).delete(f);
    },
    emit(e, d) {
      const s = m.get(e);
      if (s) [...s].forEach(f => { try { f(d); } catch (x) { console.error(x); } });
    }
  };
})();

Aga.h = (tag, attrs, ...kids) => {
  const el = document.createElement(tag);
  const late = {};
  if (attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'value' || k === 'checked' || k === 'selected') late[k] = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  const add = c => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c.nodeType ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  for (const k in late) el[k] = late[k];
  return el;
};

Aga.$ = (s, r) => (r || document).querySelector(s);
Aga.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
Aga.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
Aga.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
Aga.pad2 = n => String(n).padStart(2, '0');
Aga.uid = () => Math.random().toString(36).slice(2, 9);

Aga.debounce = (fn, ms) => {
  let t = null;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

Aga.fmtSize = n => {
  if (n < 1024) return n + ' B';
  const u = ['KB', 'MB', 'GB', 'TB'];
  let i = -1;
  do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
  return n.toFixed(n < 10 ? 1 : 0) + ' ' + u[i];
};

Aga.download = (data, name, mime) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = Aga.h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

Aga.pickFiles = (opts = {}) => new Promise(res => {
  const inp = Aga.h('input', { type: 'file', accept: opts.accept || null, multiple: opts.multiple ? true : null, style: 'display:none' });
  document.body.append(inp);
  inp.addEventListener('change', () => { const f = [...inp.files]; inp.remove(); res(f); });
  inp.addEventListener('cancel', () => { inp.remove(); res([]); });
  inp.click();
});

Aga.readFile = (file, mode) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  if (mode === 'text') r.readAsText(file);
  else if (mode === 'buffer') r.readAsArrayBuffer(file);
  else r.readAsDataURL(file);
});

Aga.dropFiles = (el, cb) => {
  const has = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  el.addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); el.classList.add('drop-hot'); } });
  el.addEventListener('dragleave', e => { if (e.target === el) el.classList.remove('drop-hot'); });
  el.addEventListener('drop', e => {
    el.classList.remove('drop-hot');
    if (!has(e)) return;
    e.preventDefault();
    e.stopPropagation();
    cb([...e.dataTransfer.files]);
  });
};

Aga.toast = (text, icon) => {
  const box = document.getElementById('toasts');
  const el = Aga.h('div', { class: 'toast glass' }, Aga.h('span', { class: 'toast-ic', html: Aga.icon(icon || 'check', 18) }), Aga.h('span', { text }));
  box.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); }, 3200);
};

Aga._menu = null;

Aga.closeMenu = () => {
  if (Aga._menu) { Aga._menu.remove(); Aga._menu = null; }
};

Aga.menu = (x, y, items) => {
  Aga.closeMenu();
  const m = Aga.h('div', { class: 'ctx glass', role: 'menu' });
  items.forEach(it => {
    if (!it) return;
    if (it === '-' || it.sep) { m.append(Aga.h('div', { class: 'ctx-sep' })); return; }
    const row = Aga.h('div', { class: 'ctx-item' + (it.disabled ? ' disabled' : '') + (it.danger ? ' danger' : '') },
      Aga.h('span', { class: 'ctx-ic', html: it.icon ? Aga.icon(it.icon, 16) : '' }),
      Aga.h('span', { class: 'ctx-lb', text: it.label }),
      it.hint ? Aga.h('span', { class: 'ctx-hint', text: it.hint }) : null);
    row.addEventListener('click', e => {
      e.stopPropagation();
      if (it.disabled) return;
      Aga.closeMenu();
      if (it.action) it.action();
    });
    m.append(row);
  });
  document.getElementById('overlay').append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  Aga._menu = m;
};

document.addEventListener('pointerdown', e => {
  if (Aga._menu && !Aga._menu.contains(e.target)) Aga.closeMenu();
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') Aga.closeMenu(); });
window.addEventListener('blur', () => Aga.closeMenu());

Aga.modal = build => {
  const back = Aga.h('div', { class: 'modal-back' });
  const box = Aga.h('div', { class: 'modal glass' });
  back.append(box);
  const api = { el: box, close: () => back.remove() };
  build(box, api);
  back.addEventListener('pointerdown', e => { if (e.target === back && api.onBackdrop) api.onBackdrop(); });
  document.getElementById('overlay').append(back);
  return api;
};

Aga.ask = (title, value, opts = {}) => new Promise(res => {
  const input = Aga.h('input', { class: 'inp', value: value || '', placeholder: opts.placeholder || '' });
  let m;
  const done = v => { m.close(); res(v); };
  m = Aga.modal(box => {
    box.append(
      Aga.h('div', { class: 'modal-title', text: title }),
      opts.label ? Aga.h('div', { class: 'modal-label', text: opts.label }) : null,
      input,
      Aga.h('div', { class: 'modal-actions' },
        Aga.h('button', { class: 'btn', text: Aga.t('common.cancel'), onclick: () => done(null) }),
        Aga.h('button', { class: 'btn primary', text: opts.ok || Aga.t('common.ok'), onclick: () => done(input.value) })));
  });
  m.onBackdrop = () => done(null);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') done(input.value);
    if (e.key === 'Escape') done(null);
  });
  input.focus();
  input.select();
});

Aga.confirm = (title, text, opts = {}) => new Promise(res => {
  let m;
  const done = v => { m.close(); res(v); };
  m = Aga.modal(box => {
    box.append(
      Aga.h('div', { class: 'modal-title', text: title }),
      text ? Aga.h('div', { class: 'modal-text', text }) : null,
      Aga.h('div', { class: 'modal-actions' },
        Aga.h('button', { class: 'btn', text: Aga.t('common.cancel'), onclick: () => done(false) }),
        Aga.h('button', { class: 'btn ' + (opts.danger ? 'danger' : 'primary'), text: opts.ok || Aga.t('common.ok'), onclick: () => done(true) })));
  });
  m.onBackdrop = () => done(false);
});

Aga.pickDir = (title, start) => new Promise(res => {
  const dirs = [];
  const walk = (p, depth) => {
    dirs.push({ p, depth });
    Aga.fs.list(p).filter(e => e.type === 'dir' && p !== '/Trash' && e.path !== '/Trash').forEach(e => walk(e.path, depth + 1));
  };
  walk('/', 0);
  let sel = start || '/';
  let m;
  const list = Aga.h('div', { class: 'pd-list' });
  const draw = () => {
    list.innerHTML = '';
    dirs.forEach(d => {
      list.append(Aga.h('div', {
        class: 'pd-row' + (d.p === sel ? ' sel' : ''),
        style: 'padding-left:' + (10 + d.depth * 18) + 'px',
        onclick: () => { sel = d.p; draw(); },
        ondblclick: () => { m.close(); res(d.p); }
      }, Aga.h('span', { html: Aga.icon('folder', 16) }), Aga.h('span', { text: Aga.fs.label(d.p) })));
    });
  };
  draw();
  m = Aga.modal(box => {
    box.classList.add('wide');
    box.append(
      Aga.h('div', { class: 'modal-title', text: title }),
      list,
      Aga.h('div', { class: 'modal-actions' },
        Aga.h('button', { class: 'btn', text: Aga.t('common.cancel'), onclick: () => { m.close(); res(null); } }),
        Aga.h('button', { class: 'btn primary', text: Aga.t('common.select'), onclick: () => { m.close(); res(sel); } })));
  });
  m.onBackdrop = () => { m.close(); res(null); };
});
