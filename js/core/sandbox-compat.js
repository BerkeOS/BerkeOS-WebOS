function __berkeSandboxShim() {

  function memStorage() {
    var d = Object.create(null);
    var api = {
      getItem: function (k) { k = String(k); return k in d ? d[k] : null; },
      setItem: function (k, v) { d[String(k)] = String(v); },
      removeItem: function (k) { delete d[String(k)]; },
      clear: function () { d = Object.create(null); },
      key: function (i) { return Object.keys(d)[i] === undefined ? null : Object.keys(d)[i]; }
    };
    return new Proxy(api, {
      get: function (t, p) {
        if (p === 'length') return Object.keys(d).length;
        if (p in t) return t[p];
        return typeof p === 'string' && p in d ? d[p] : undefined;
      },
      set: function (t, p, v) { d[String(p)] = String(v); return true; },
      deleteProperty: function (t, p) { delete d[String(p)]; return true; },
      has: function (t, p) { return p in t || p in d; },
      ownKeys: function () { return Object.keys(d); },
      getOwnPropertyDescriptor: function (t, p) {
        return p in d ? { value: d[p], writable: true, enumerable: true, configurable: true } : undefined;
      }
    });
  }
  ['localStorage', 'sessionStorage'].forEach(function (name) {
    var ok = true;
    try { var s = window[name]; s.setItem('__t', '1'); s.removeItem('__t'); } catch (e) { ok = false; }
    if (!ok) {
      try { Object.defineProperty(window, name, { value: memStorage(), configurable: true }); }
      catch (e) { try { window[name] = memStorage(); } catch (e2) {} }
    }
  });

  try { void document.cookie; } catch (e) {
    var ck = '';
    try { Object.defineProperty(document, 'cookie', { get: function () { return ck; }, set: function (v) { ck = String(v).split(';')[0]; }, configurable: true }); } catch (e2) {}
  }

  var idbOk = true;
  try { if (!window.indexedDB) idbOk = false; else window.indexedDB.open('__t'); } catch (e) { idbOk = false; }
  if (!idbOk) {
    var dbs = {};
    var later = function (fn) { setTimeout(fn, 0); };
    var req = function () { return { result: undefined, error: null, onsuccess: null, onerror: null }; };
    var fire = function (r, val) { r.result = val; later(function () { r.onsuccess && r.onsuccess({ target: r }); }); };
    var clone = function (v) { try { return structuredClone(v); } catch (e) { return v; } };
    var makeStore = function (rec) {
      return {
        add: function (item) { var r = req(); item = clone(item); if (item.id == null) item.id = rec.seq++; else if (typeof item.id === 'number' && item.id >= rec.seq) rec.seq = item.id + 1; rec.rows.set(item.id, item); fire(r, item.id); return r; },
        put: function (item) { var r = req(); item = clone(item); if (item.id == null) item.id = rec.seq++; rec.rows.set(item.id, item); fire(r, item.id); return r; },
        get: function (id) { var r = req(); fire(r, clone(rec.rows.get(id))); return r; },
        delete: function (id) { var r = req(); rec.rows.delete(id); fire(r, undefined); return r; },
        getAll: function () { var r = req(); fire(r, Array.from(rec.rows.values()).map(clone)); return r; },
        clear: function () { var r = req(); rec.rows.clear(); fire(r, undefined); return r; },
        count: function () { var r = req(); fire(r, rec.rows.size); return r; }
      };
    };
    var fakeIDB = {
      open: function (name) {
        var r = { result: null, error: null, onsuccess: null, onerror: null, onupgradeneeded: null, transaction: null };
        later(function () {
          var db = dbs[name], fresh = !db;
          if (fresh) db = dbs[name] = { stores: {} };
          var handle = {
            objectStoreNames: { contains: function (n) { return n in db.stores; } },
            createObjectStore: function (n) { db.stores[n] = { rows: new Map(), seq: 1 }; return makeStore(db.stores[n]); },
            transaction: function (names) {
              names = [].concat(names);
              var tx = { oncomplete: null, onerror: null, objectStore: function (n) { return makeStore(db.stores[n]); } };
              later(function () { later(function () { tx.oncomplete && tx.oncomplete({ target: tx }); }); });
              return tx;
            },
            close: function () {}, onversionchange: null
          };
          r.result = handle;
          if (fresh) { r.transaction = { objectStore: function (n) { return makeStore(db.stores[n]); } }; r.onupgradeneeded && r.onupgradeneeded({ target: r }); }
          r.onsuccess && r.onsuccess({ target: r });
        });
        return r;
      },
      deleteDatabase: function (name) { var r = { onsuccess: null, onerror: null, onblocked: null }; delete dbs[name]; later(function () { r.onsuccess && r.onsuccess({ target: r }); }); return r; }
    };
    try { Object.defineProperty(window, 'indexedDB', { value: fakeIDB, configurable: true }); } catch (e) { try { window.indexedDB = fakeIDB; } catch (e2) {} }
  }

  var embedded = false;
  try { embedded = window.self !== window.top; } catch (e) { embedded = true; }
  if (embedded) {
    var toast = function (msg) {
      try {
        var t = document.createElement('div');
        t.textContent = String(msg);
        t.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);max-width:80vw;background:#222;color:#fff;padding:10px 16px;border-radius:8px;z-index:2147483647;font:14px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4)';
        (document.body || document.documentElement).appendChild(t);
        setTimeout(function () { t.remove(); }, 3500);
      } catch (e) {}
    };
    window.alert = function (m) { toast(m); };
    var nc = window.confirm, np = window.prompt;
    window.confirm = function (m) { try { var r = nc.call(window, m); return r; } catch (e) { return true; } };
    window.prompt = function (m, d) { try { var r = np.call(window, m, d); return r === undefined ? (d == null ? '' : d) : r; } catch (e) { return d == null ? '' : d; } };
  }

  try { void navigator.serviceWorker; } catch (e) {
    try { Object.defineProperty(navigator, 'serviceWorker', { value: { register: function () { return Promise.reject(new Error('unavailable')); }, getRegistrations: function () { return Promise.resolve([]); } }, configurable: true }); } catch (e2) {}
  }
  window.addEventListener('unhandledrejection', function (e) { try { e.preventDefault(); } catch (x) {} });

}
__berkeSandboxShim();
window.BerkeSandboxShim = {
    source: '(' + __berkeSandboxShim.toString() + ')();',
    inject: function (html) {
        if (typeof html !== 'string' || html.indexOf('data-berke-shim') !== -1) return html;
        var tag = '<script data-berke-shim>' + this.source.replace(/<\/script/gi, '<\\/script') + '<\/script>';
        if (/<head[^>]*>/i.test(html)) return html.replace(/<head([^>]*)>/i, function (m) { return m + tag; });
        if (/<html[^>]*>/i.test(html)) return html.replace(/<html([^>]*)>/i, function (m) { return m + '<head>' + tag + '</head>'; });
        return tag + html;
    }
};
