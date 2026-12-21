(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;

  const startPage = () => {
    const links = [['Wikipedia', 'https://en.wikipedia.org'], ['OpenStreetMap', 'https://www.openstreetmap.org'], ['MDN', 'https://developer.mozilla.org'], ['Hacker News', 'https://news.ycombinator.com']];
    return '<!doctype html><meta charset="utf-8"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;color:#eaf0ff;background:radial-gradient(900px 500px at 80% 0,#5b2bc4,transparent 60%),linear-gradient(160deg,#070a2e,#101a6b)}main{text-align:center;padding:24px}h1{font-size:44px;margin:0 0 6px}p{color:#a9b8ea;margin:0 0 24px}.links{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}a{color:#fff;text-decoration:none;padding:12px 20px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(160,190,255,.3)}a:hover{background:rgba(255,255,255,.18)}</style><main><h1>' + Aga.esc(t('browser.startTitle')) + '</h1><p>' + Aga.esc(t('browser.startText')) + '</p><div class="links">' + links.map(l => '<a href="' + l[1] + '" target="_self">' + l[0] + '</a>').join('') + '</div></main>';
  };

  const openBrowser = args => {
    const win = Aga.wm.open({ appId: 'browser', titleKey: 'app.browser', tile: 'browser', w: 980, h: 640, minW: 520, minH: 360 });
    win.customTitle = true;
    const hist = [];
    let hi = -1;
    const frame = h('iframe', { class: 'br-frame', sandbox: 'allow-scripts allow-forms allow-popups allow-modals allow-same-origin' });
    const addr = h('input', { class: 'br-addr', spellcheck: 'false', placeholder: t('browser.placeholder') });
    const back = h('button', { class: 'fx-nav', html: Aga.icon('back', 18), onclick: () => step(-1) });
    const fwd = h('button', { class: 'fx-nav', html: Aga.icon('forward', 18), onclick: () => step(1) });
    const reload = h('button', { class: 'fx-nav', html: Aga.icon('refresh', 18), onclick: () => load(hist[hi], false) });
    const home = h('button', { class: 'fx-nav', html: Aga.icon('home', 18), onclick: () => load({ type: 'home' }, true) });
    const ext = h('button', { class: 'fx-nav', title: t('browser.openTab'), html: Aga.icon('external', 18), onclick: () => { const c = hist[hi]; if (c && c.type === 'url') window.open(c.value, '_blank', 'noopener'); } });
    const note = h('div', { class: 'br-note', hidden: true }, h('span', { text: t('browser.embedNote') }));
    win.body.append(h('div', { class: 'br' }, h('div', { class: 'br-bar' }, back, fwd, reload, home, addr, ext), note, frame));

    const norm = s => {
      s = s.trim();
      if (!s) return { type: 'home' };
      if (s.startsWith('/') && fs.exists(s)) return { type: 'vfs', value: s };
      if (/^(https?:|data:|blob:)/i.test(s)) return { type: 'url', value: s };
      if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s)) return { type: 'url', value: 'https://' + s };
      return { type: 'url', value: 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(s) };
    };

    const label = c => (c.type === 'home' ? '' : c.type === 'vfs' ? c.value : c.title || c.value);

    const load = (c, push) => {
      if (!c) return;
      if (push) { hist.splice(hi + 1); hist.push(c); hi = hist.length - 1; }
      note.hidden = true;
      frame.setAttribute('sandbox', c.type === 'url' ? 'allow-scripts allow-forms allow-popups allow-modals allow-same-origin' : 'allow-scripts allow-forms allow-popups allow-modals');
      if (c.type === 'home') frame.srcdoc = startPage();
      else if (c.type === 'vfs') { const k = fs.kindOf(c.value); frame.srcdoc = k === 'html' ? Aga.preview.build(c.value) : ''; if (k !== 'html') frame.src = fs.url(c.value); }
      else {
        frame.removeAttribute('srcdoc');
        frame.src = c.value;
        if (/^https?:/i.test(c.value)) setTimeout(() => { if (hist[hi] === c) note.hidden = false; }, 1800);
      }
      addr.value = label(c);
      win.setTitle((c.type === 'home' ? t('app.browser') : (c.title || fs.basename(label(c)) || label(c))) + ' — ' + t('app.browser'));
      back.disabled = hi <= 0;
      fwd.disabled = hi >= hist.length - 1;
    };

    const step = d => {
      const i = hi + d;
      if (i < 0 || i >= hist.length) return;
      hi = i;
      load(hist[hi], false);
    };

    frame.addEventListener('load', () => { note.hidden = true; });
    addr.addEventListener('keydown', e => { if (e.key === 'Enter') load(norm(addr.value), true); });
    win.listen('fs', Aga.debounce(() => { const c = hist[hi]; if (c && c.type === 'vfs') load(c, false); }, 400));
    win.listen('lang', () => { addr.placeholder = t('browser.placeholder'); const c = hist[hi]; if (c) load(c, false); });

    if (args.path) load({ type: 'vfs', value: args.path }, true);
    else if (args.url) load({ type: 'url', value: args.url, title: args.title }, true);
    else load({ type: 'home' }, true);
    return win;
  };

  Aga.registerApp({ id: 'browser', nameKey: 'app.browser', tile: 'browser', open: a => openBrowser(a) });
})();
