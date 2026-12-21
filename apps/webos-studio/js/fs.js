Aga.fs = (() => {
  const SYS = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'Projects', 'Trash'];
  const TEXT = new Set(['txt', 'md', 'markdown', 'html', 'htm', 'css', 'js', 'mjs', 'json', 'xml', 'svg', 'csv', 'ts', 'tsx', 'jsx', 'py', 'yml', 'yaml', 'ini', 'log', 'sh', 'bat', 'c', 'cpp', 'h', 'java', 'rs', 'go', 'php', 'sql', 'toml', 'rb', 'lua', 'vue']);
  const IMG = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif']);
  const AUD = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'opus']);
  const VID = new Set(['mp4', 'webm', 'mov', 'mkv', 'ogv']);
  const MIME = {
    html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
    txt: 'text/plain', md: 'text/markdown', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif', mp3: 'audio/mpeg',
    wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac', aac: 'audio/aac', opus: 'audio/ogg',
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', zip: 'application/zip', xml: 'application/xml', csv: 'text/csv'
  };
  let root = { type: 'dir', children: {}, mtime: Date.now() };
  let memoryOnly = false;
  let ready = null;
  const enc = new TextEncoder();

  const norm = p => {
    const out = [];
    String(p == null ? '/' : p).split('/').forEach(s => {
      if (!s || s === '.') return;
      if (s === '..') out.pop();
      else out.push(s);
    });
    return out;
  };
  const join = a => '/' + a.join('/');
  const normalize = p => join(norm(p));
  const resolve = (base, p) => (String(p).startsWith('/') ? normalize(p) : normalize(base + '/' + p));
  const dirname = p => { const a = norm(p); a.pop(); return join(a); };
  const basename = p => { const a = norm(p); return a.length ? a[a.length - 1] : ''; };
  const ext = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const get = p => {
    let n = root;
    for (const s of norm(p)) {
      if (!n || n.type !== 'dir') return null;
      n = n.children[s];
    }
    return n || null;
  };
  const exists = p => !!get(p);
  const isDir = p => { const n = get(p); return !!n && n.type === 'dir'; };
  const validName = n => !!n && !/[\\/:*?"<>|]/.test(n) && n !== '.' && n !== '..' && n.trim() === n && n.length < 200;
  const mimeOf = n => MIME[ext(n)] || 'application/octet-stream';
  const isText = n => TEXT.has(ext(n));
  const kindOf = n => {
    const e = ext(n);
    if (e === 'html' || e === 'htm') return 'html';
    if (e === 'css') return 'css';
    if (e === 'js' || e === 'mjs') return 'js';
    if (e === 'json') return 'json';
    if (e === 'md' || e === 'markdown') return 'md';
    if (e === 'txt' || e === 'log' || e === 'csv') return 'text';
    if (IMG.has(e)) return 'image';
    if (AUD.has(e)) return 'audio';
    if (VID.has(e)) return 'video';
    if (e === 'zip') return 'zip';
    if (TEXT.has(e)) return 'code';
    return 'other';
  };

  const idbOpen = () => new Promise((res, rej) => {
    const r = indexedDB.open('agaos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const kvGet = async k => {
    const db = await idbOpen();
    return new Promise((res, rej) => {
      const q = db.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
  };
  const kvSet = async (k, v) => {
    const db = await idbOpen();
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  };
  const persist = Aga.debounce(async () => {
    if (memoryOnly) return;
    try { await kvSet('vfs', root); } catch (e) { memoryOnly = true; }
  }, 500);
  const touch = path => {
    persist();
    Aga.bus.emit('fs', { path });
  };

  const decodeUrl = s => {
    const i = s.indexOf(',');
    const meta = s.slice(5, i);
    const body = s.slice(i + 1);
    if (/;base64/.test(meta)) {
      const bin = atob(body);
      const u = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
      return u;
    }
    return enc.encode(decodeURIComponent(body));
  };
  const toUrl = (u, mime) => {
    let bin = '';
    for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return 'data:' + mime + ';base64,' + btoa(bin);
  };
  const nodeBytes = n => (n.enc === 'dataurl' ? decodeUrl(n.content) : enc.encode(n.content));
  const nodeSize = n => {
    if (n.type === 'dir') return 0;
    if (n.enc === 'dataurl') {
      const i = n.content.indexOf(',');
      return Math.floor((n.content.length - i - 1) * 3 / 4);
    }
    let b = 0;
    const s = n.content;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b += c < 128 ? 1 : c < 2048 ? 2 : 3; }
    return b;
  };

  const mkdir = path => {
    let n = root;
    const parts = norm(path);
    for (const s of parts) {
      if (!n.children[s]) n.children[s] = { type: 'dir', children: {}, mtime: Date.now() };
      n = n.children[s];
      if (n.type !== 'dir') return false;
    }
    touch(normalize(path));
    return true;
  };

  const write = (path, content, o = {}) => {
    const a = norm(path);
    const name = a.pop();
    if (!name) return null;
    mkdir(join(a));
    const dir = get(join(a));
    if (!dir || dir.type !== 'dir') return null;
    const prev = dir.children[name];
    if (prev && prev.type === 'dir') return null;
    dir.children[name] = { type: 'file', content, enc: o.enc || 'text', mime: o.mime || mimeOf(name), mtime: Date.now() };
    const p = join([...a, name]);
    touch(p);
    return p;
  };

  const uniqueName = (dirPath, name) => {
    const dir = get(dirPath);
    if (!dir || !dir.children[name]) return name;
    const i = name.lastIndexOf('.');
    const base = i > 0 ? name.slice(0, i) : name;
    const e = i > 0 ? name.slice(i) : '';
    let k = 2;
    while (dir.children[base + ' (' + k + ')' + e]) k++;
    return base + ' (' + k + ')' + e;
  };

  const create = (dirPath, name, content) => {
    mkdir(dirPath);
    const n = uniqueName(dirPath, name);
    return write(normalize(dirPath + '/' + n), content || '');
  };
  const createDir = (dirPath, name) => {
    mkdir(dirPath);
    const n = uniqueName(dirPath, name);
    const p = normalize(dirPath + '/' + n);
    mkdir(p);
    return p;
  };

  const readText = p => { const n = get(p); return n && n.type === 'file' && n.enc === 'text' ? n.content : null; };
  const url = p => {
    const n = get(p);
    if (!n || n.type !== 'file') return '';
    if (n.enc === 'dataurl') return n.content;
    return 'data:' + (n.mime || 'text/plain') + ';charset=utf-8,' + encodeURIComponent(n.content);
  };
  const bytes = p => { const n = get(p); return n && n.type === 'file' ? nodeBytes(n) : null; };

  const list = dirPath => {
    const d = get(dirPath);
    if (!d || d.type !== 'dir') return [];
    const base = normalize(dirPath);
    const out = Object.keys(d.children).map(name => {
      const node = d.children[name];
      return { name, node, type: node.type, path: base === '/' ? '/' + name : base + '/' + name, kind: node.type === 'dir' ? 'dir' : kindOf(name) };
    });
    out.sort((x, y) => (x.type === y.type ? x.name.localeCompare(y.name, undefined, { numeric: true, sensitivity: 'base' }) : x.type === 'dir' ? -1 : 1));
    return out;
  };

  const walk = (path, cb) => {
    const n = get(path);
    if (!n) return;
    cb(normalize(path), n);
    if (n.type === 'dir') Object.keys(n.children).forEach(k => walk(normalize(path + '/' + k), cb));
  };

  const size = p => {
    let total = 0;
    walk(p, (q, n) => { if (n.type === 'file') total += nodeSize(n); });
    return total;
  };
  const search = (q, base, limit) => {
    q = q.toLowerCase();
    const out = [];
    walk(base || '/', (p, n) => {
      if (out.length >= (limit || 200) || p === '/') return;
      if (basename(p).toLowerCase().includes(q) && !p.startsWith('/Trash/')) out.push({ path: p, name: basename(p), node: n, type: n.type, kind: n.type === 'dir' ? 'dir' : kindOf(basename(p)) });
    });
    return out;
  };

  const isSystem = p => { const a = norm(p); return a.length === 1 && SYS.includes(a[0]); };

  const detach = path => {
    const a = norm(path);
    const name = a.pop();
    const dir = get(join(a));
    if (!dir || !dir.children[name]) return null;
    const node = dir.children[name];
    delete dir.children[name];
    return node;
  };

  const move = (src, destDir, newName) => {
    const s = normalize(src);
    const d = normalize(destDir);
    if (isSystem(s) || s === '/') return null;
    if (d === s || d.startsWith(s + '/')) return null;
    if (dirname(s) === d && !newName) return s;
    const name = newName || basename(s);
    mkdir(d);
    const finalName = uniqueName(d, name);
    const node = detach(s);
    if (!node) return null;
    get(d).children[finalName] = node;
    node.mtime = Date.now();
    const out = normalize(d + '/' + finalName);
    touch(s);
    touch(out);
    return out;
  };

  const rename = (path, newName) => {
    if (!validName(newName)) return null;
    const dir = dirname(path);
    const d = get(dir);
    if (!d || (d.children[newName] && newName !== basename(path))) return null;
    return move(path, dir, newName);
  };

  const copy = (src, destDir) => {
    const s = normalize(src);
    const node = get(s);
    if (!node) return null;
    const d = normalize(destDir);
    if (node.type === 'dir' && (d === s || d.startsWith(s + '/'))) return null;
    mkdir(d);
    const name = uniqueName(d, basename(s));
    get(d).children[name] = structuredClone(node);
    const out = normalize(d + '/' + name);
    touch(out);
    return out;
  };

  const remove = (path, permanent) => {
    const p = normalize(path);
    if (isSystem(p) || p === '/') return false;
    if (permanent || p.startsWith('/Trash/')) {
      detach(p);
      touch(p);
      return true;
    }
    const node = get(p);
    if (!node) return false;
    node.origin = p;
    const r = move(p, '/Trash');
    return !!r;
  };

  const emptyTrash = () => {
    const t = get('/Trash');
    if (t) t.children = {};
    touch('/Trash');
  };

  const label = p => {
    const a = norm(p);
    if (!a.length) return Aga.t('fs.root');
    if (a.length === 1 && SYS.includes(a[0])) return Aga.t('folder.' + a[0]);
    return a[a.length - 1];
  };

  const usage = () => size('/');
  const count = p => { const d = get(p); return d && d.type === 'dir' ? Object.keys(d.children).length : 0; };

  const gather = (path, prefix, out) => {
    const n = get(path);
    if (!n) return;
    if (n.type === 'dir') {
      if (prefix) out.push({ path: prefix, data: null, mtime: n.mtime });
      Object.keys(n.children).forEach(k => gather(normalize(path + '/' + k), prefix ? prefix + '/' + k : k, out));
    } else out.push({ path: prefix, data: nodeBytes(n), mtime: n.mtime });
  };

  const exportZip = paths => {
    const out = [];
    paths.forEach(p => {
      const np = normalize(p);
      if (np === '/') gather('/', '', out);
      else gather(np, basename(np), out);
    });
    return Aga.zip.create(out);
  };

  const putBytes = (path, data) => {
    const name = basename(path);
    if (isText(name)) {
      let s;
      try { s = new TextDecoder('utf-8', { fatal: true }).decode(data); } catch (e) { s = null; }
      if (s != null) return write(path, s);
    }
    return write(path, toUrl(data, mimeOf(name)), { enc: 'dataurl' });
  };

  const importZip = async (buf, destDir) => {
    const entries = await Aga.zip.read(buf);
    let n = 0;
    mkdir(destDir);
    for (const e of entries) {
      const rel = norm(e.path).join('/');
      if (!rel) continue;
      const target = normalize(destDir + '/' + rel);
      if (e.dir) mkdir(target);
      else { putBytes(target, e.data); n++; }
    }
    return n;
  };

  const importFile = async (file, dirPath) => {
    mkdir(dirPath);
    const name = uniqueName(dirPath, validName(file.name) ? file.name : 'file');
    const p = normalize(dirPath + '/' + name);
    if (isText(name)) return write(p, await Aga.readFile(file, 'text'));
    return write(p, await Aga.readFile(file, 'dataurl'), { enc: 'dataurl', mime: file.type || mimeOf(name) });
  };

  const importFiles = async (files, dirPath) => {
    const out = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name) && files.length === 1) {
        const ok = await Aga.confirm(Aga.t('files.extractTitle'), Aga.t('files.extractText', { name: f.name }), { ok: Aga.t('files.extract') });
        if (ok) { await importZip(await Aga.readFile(f, 'buffer'), dirPath); out.push(dirPath); continue; }
      }
      out.push(await importFile(f, dirPath));
    }
    return out;
  };

  const ensureSystem = () => {
    SYS.forEach(s => { if (!root.children[s] || root.children[s].type !== 'dir') root.children[s] = { type: 'dir', children: {}, mtime: Date.now() }; });
  };

  const seed = () => {
    ensureSystem();
    const tpl = Aga.templates.build('welcome', 'AgaDemo');
    Object.keys(tpl).forEach(f => write('/Projects/AgaDemo/' + f, tpl[f]));
    write('/Pictures/neon-planet.svg', Aga.wallpaper.svg('neon'));
    write('/Pictures/aurora.svg', Aga.wallpaper.svg('aurora'));
    write('/Pictures/sunset.svg', Aga.wallpaper.svg('sunset'));
    write('/Documents/Welcome.md', Aga.templates.readme());
  };

  const load = () => {
    if (ready) return ready;
    ready = (async () => {
      let data = null;
      try { data = await kvGet('vfs'); } catch (e) { memoryOnly = true; }
      if (data && data.type === 'dir') { root = data; ensureSystem(); }
      else { root = { type: 'dir', children: {}, mtime: Date.now() }; seed(); persist(); }
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
    })();
    return ready;
  };

  const wipe = async () => {
    root = { type: 'dir', children: {}, mtime: Date.now() };
    seed();
    if (!memoryOnly) { try { await kvSet('vfs', root); } catch (e) { } }
    Aga.bus.emit('fs', { path: '/' });
  };

  const replaceAll = async entriesBuf => {
    root = { type: 'dir', children: {}, mtime: Date.now() };
    ensureSystem();
    const n = await importZip(entriesBuf, '/');
    ensureSystem();
    persist();
    Aga.bus.emit('fs', { path: '/' });
    return n;
  };

  return {
    SYS, norm, normalize, resolve, dirname, basename, ext, get, exists, isDir, validName, mimeOf, isText, kindOf,
    mkdir, write, create, createDir, readText, url, bytes, list, walk, size, search, isSystem, move, rename, copy,
    remove, emptyTrash, label, usage, count, exportZip, importZip, importFile, importFiles, uniqueName, load, wipe,
    replaceAll, toUrl, nodeSize
  };
})();

Aga.preview = (() => {
  const fs = Aga.fs;
  const external = r => !r || /^(https?:|data:|blob:|\/\/|#|mailto:|javascript:|about:)/i.test(r);
  const find = (base, r) => {
    if (external(r)) return null;
    const p = fs.resolve(base, r.split(/[?#]/)[0]);
    const n = fs.get(p);
    return n && n.type === 'file' ? p : null;
  };
  const cssUrls = (css, base) => css.replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, q, u) => {
    const p = find(base, u.trim());
    return p ? 'url(' + fs.url(p) + ')' : m;
  });
  const build = (path, bridge) => {
    const src = fs.readText(path);
    if (src == null) return '';
    const base = fs.dirname(path);
    const doc = new DOMParser().parseFromString(src, 'text/html');
    doc.querySelectorAll('link[rel~="stylesheet"][href]').forEach(l => {
      const p = find(base, l.getAttribute('href'));
      const css = p ? fs.readText(p) : null;
      if (css == null) return;
      const s = doc.createElement('style');
      s.textContent = cssUrls(css, fs.dirname(p));
      l.replaceWith(s);
    });
    doc.querySelectorAll('script[src]').forEach(sc => {
      const p = find(base, sc.getAttribute('src'));
      const code = p ? fs.readText(p) : null;
      if (code == null) return;
      const n = doc.createElement('script');
      [...sc.attributes].forEach(a => { if (a.name !== 'src') n.setAttribute(a.name, a.value); });
      n.textContent = code.replace(/<\/script/gi, '<\\/script');
      sc.replaceWith(n);
    });
    doc.querySelectorAll('img[src],source[src],audio[src],video[src],video[poster],link[rel~="icon"][href]').forEach(el => {
      ['src', 'poster', 'href'].forEach(a => {
        const v = el.getAttribute(a);
        const p = v && find(base, v);
        if (p) el.setAttribute(a, fs.url(p));
      });
    });
    doc.querySelectorAll('style').forEach(s => { s.textContent = cssUrls(s.textContent, base); });
    if (bridge) {
      const b = doc.createElement('script');
      b.textContent = bridge;
      doc.head.insertBefore(b, doc.head.firstChild);
    }
    return '<!doctype html>' + doc.documentElement.outerHTML;
  };
  return { build };
})();
