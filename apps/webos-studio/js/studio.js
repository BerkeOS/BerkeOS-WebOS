Aga.studio = (() => {
  const fs = Aga.fs;
  const SRC = '/Projects/AgaOS-Source';
  const embedded = /[?&]studio=1/.test(location.search) && window.parent !== window;

  const seed = force => {
    const pack = Aga.sourcePack;
    if (!pack) return false;
    if (fs.exists(SRC) && !force) return true;
    if (fs.exists(SRC)) fs.remove(SRC, true);
    Object.keys(pack).forEach(p => fs.write(SRC + '/' + p, pack[p]));
    return true;
  };

  const open = () => {
    if (!seed(false)) { Aga.toast(Aga.t('studio.noSource')); return null; }
    const win = Aga.launch('editor', { dir: SRC, preview: true });
    return win;
  };

  const reset = async () => {
    const ok = await Aga.confirm(Aga.t('studio.resetTitle'), Aga.t('studio.resetText'));
    if (!ok) return;
    Aga.wm.byApp('editor').forEach(w => w.close());
    seed(true);
    open();
  };

  const mime = name => ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf' }[String(name).split('.').pop().toLowerCase()] || 'application/octet-stream');

  const dataUrl = path => {
    const b = fs.bytes(path);
    if (!b) return null;
    let bin = '';
    for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return 'data:' + mime(path) + ';base64,' + btoa(bin);
  };

  const inlineEntry = (dir, entryRel) => {
    const entryPath = dir + '/' + entryRel;
    const src = fs.readText(entryPath);
    if (src == null) return null;
    const base = fs.dirname(entryPath);
    const local = r => !r || /^(https?:|data:|blob:|\/\/|#|mailto:|javascript:|about:)/i.test(r) ? null : fs.resolve(base, r.split(/[?#]/)[0]);
    const doc = new DOMParser().parseFromString(src, 'text/html');
    doc.querySelectorAll('meta[http-equiv="Content-Security-Policy"]').forEach(m => m.remove());
    doc.querySelectorAll('link[rel~="stylesheet"][href]').forEach(l => {
      const p = local(l.getAttribute('href'));
      const css = p && fs.exists(p) ? fs.readText(p) : null;
      if (css == null) return;
      const st = doc.createElement('style');
      st.textContent = css;
      l.replaceWith(st);
    });
    doc.querySelectorAll('script[src]').forEach(sc => {
      const p = local(sc.getAttribute('src'));
      const code = p && fs.exists(p) ? fs.readText(p) : null;
      if (code == null) return;
      const n = doc.createElement('script');
      Array.from(sc.attributes).forEach(a => { if (a.name !== 'src') n.setAttribute(a.name, a.value); });
      n.textContent = code.replace(/<\/script/gi, '<\\/script');
      sc.replaceWith(n);
    });
    doc.querySelectorAll('img[src],source[src],audio[src],video[src],video[poster]').forEach(el => {
      ['src', 'poster'].forEach(a => {
        const p = local(el.getAttribute(a));
        if (p && fs.exists(p)) { const u = dataUrl(p); if (u) el.setAttribute(a, u); }
      });
    });
    return '<!doctype html>' + doc.documentElement.outerHTML;
  };

  const slug = name => 'webos.' + (String(name).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-._]+|[-._]+$/g, '').slice(0, 48) || 'app');

  const pack = async dir => {
    const out = [];
    fs.walk(dir, (p, n) => { if (n.type === 'file') out.push(p); });
    if (!out.length) throw new Error(Aga.t('studio.empty'));
    const rel = p => p.slice(dir.length + 1);
    const names = out.map(rel);
    const entry = names.find(r => r === 'index.html') || names.find(r => /\.html?$/i.test(r));
    if (!entry) throw new Error(Aga.t('studio.noHtml'));
    const name = fs.basename(dir);
    const manifest = { id: slug(name), name, version: '1.0.0', entry, permissions: [] };
    const enc = new TextEncoder();
    const entries = [{ path: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)), mtime: Date.now() }];
    const bundled = inlineEntry(dir, entry);
    out.forEach(p => {
      const r = rel(p);
      const data = r === entry && bundled != null ? enc.encode(bundled) : fs.bytes(p);
      if (data) entries.push({ path: r, data, mtime: Date.now() });
    });
    return { name, buf: await Aga.zip.create(entries) };
  };

  const post = msg => { try { window.parent.postMessage(Object.assign({ aga: 'studio' }, msg), '*'); } catch (e) { } };

  const commands = {
    install: async () => {
      const dir = await Aga.pickDir(Aga.t('studio.pickProject'), fs.exists(SRC) ? SRC : '/Projects');
      if (!dir || dir === '/') return;
      try {
        const r = await pack(dir);
        const copy = await new Response(r.buf).arrayBuffer();
        window.parent.postMessage({ aga: 'studio', evt: 'bko', name: r.name, buf: copy }, '*', [copy]);
      } catch (e) { Aga.toast(String(e.message || e)); }
    },
    zip: async () => {
      const dir = await Aga.pickDir(Aga.t('studio.pickExport'), fs.exists(SRC) ? SRC : '/Projects');
      if (!dir) return;
      const data = await fs.exportZip([dir]);
      Aga.download(data, (dir === '/' ? 'AgaOS' : fs.basename(dir)) + '.zip', 'application/zip');
    },
    source: () => open(),
    reset: () => reset()
  };

  const start = () => {
    if (!embedded) return;
    window.addEventListener('message', e => {
      const d = e.data;
      if (e.source !== window.parent || !d || d.aga !== 'studio-cmd') return;
      const fn = Object.prototype.hasOwnProperty.call(commands, d.cmd) ? commands[d.cmd] : null;
      if (fn) fn();
    });
    post({ evt: 'ready' });
    if (seed(false) && !Aga.wm.list().length) setTimeout(() => open(), 400);
  };

  Aga.registerApp({ id: 'source', nameKey: 'app.source', tile: 'editor', open: () => open() });

  return { SRC, seed, open, reset, pack, start, embedded };
})();
