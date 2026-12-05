
const LazyLoader = {
    _scripts: {},
    _css: {},
    _byApp: {},

    loadScript: function (src) {
        if (this._scripts[src]) return this._scripts[src];
        this._scripts[src] = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = () => resolve();
            s.onerror = () => {
                delete LazyLoader._scripts[src];
                s.remove();
                reject(new Error('lazy load failed: ' + src));
            };
            document.head.appendChild(s);
        });
        return this._scripts[src];
    },

    loadCss: function (href) {
        if (this._css[href]) return this._css[href];
        this._css[href] = new Promise((resolve) => {
            const l = document.createElement('link');
            l.rel = 'stylesheet';
            l.href = href;
            l.onload = () => { if (typeof LazyCss !== 'undefined') LazyCss._onLoaded(href); resolve(); };
            l.onerror = () => { delete LazyLoader._css[href]; resolve(); };
            document.head.appendChild(l);
        });
        return this._css[href];
    },

    load: function (def) {
        if (def._p) return def._p;
        const css = Promise.all((def.css || []).map(h => this.loadCss(h)));
        let chain = Promise.resolve();
        (def.scripts || []).forEach(src => { chain = chain.then(() => this.loadScript(src)); });
        def._p = Promise.all([css, chain]).then(() => undefined);
        def._p.catch(() => { def._p = null; });
        return def._p;
    },

    ensure: function (appId) {
        const def = this._byApp[appId];
        return def ? this.load(def) : Promise.resolve();
    },

    _msg: function (key, fallback) {
        return (typeof t === 'function') ? t(key, fallback) : fallback;
    },

    app: function (id, def) {
        if (typeof LiteApps === 'undefined') return;
        const stub = {
            _lazyStub: true,
            setup: function (win, body) {
                if (body) {
                    body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:120px;opacity:.75;font-size:14px;">⏳ ' +
                        LazyLoader._msg('lazy.loading', 'Yükleniyor…') + '</div>';
                }
                LazyLoader.load(def).then(() => {
                    if (!document.body.contains(win)) return;
                    const real = LiteApps._reg[id];
                    if (!real || real === stub) throw new Error('lazy app not registered: ' + id);
                    if (body) body.innerHTML = '';
                    real.setup(win, body);
                }).catch((e) => {
                    console.error('Lazy uygulama yüklenemedi:', id, e);
                    if (body && document.body.contains(win)) {
                        body.innerHTML = '<div style="padding:16px;color:#ff9a9a;">' +
                            LazyLoader._msg('lazy.failed', 'Uygulama yüklenemedi.') + '</div>';
                    }
                });
            },
            teardown: function () {  }
        };
        LiteApps.register(id, stub);
        this._byApp[id] = def;
        if (def.init) {
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', def.init);
            else def.init();
        }
    },

    fns: function (names, def, opts) {
        opts = opts || {};
        if (opts.appId) this._byApp[opts.appId] = def;
        names.forEach((name) => {
            if (typeof window[name] === 'function' && !window[name]._lazyStub) return;
            const stub = function () {
                const args = arguments, self = this;
                const win = (opts.winArg && args[0] && args[0].nodeType === 1) ? args[0] : null;
                const body = win ? win.querySelector('.window-body') : null;
                if (body) {
                    body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:120px;opacity:.75;font-size:14px;">⏳ ' +
                        LazyLoader._msg('lazy.loading', 'Yükleniyor…') + '</div>';
                }
                return LazyLoader.load(def).then(() => {
                    if (win && !document.body.contains(win)) return;
                    const real = window[name];
                    if (typeof real !== 'function' || real === stub) throw new Error('lazy fn missing: ' + name);
                    return real.apply(self, args);
                }).catch((e) => {
                    console.error('Lazy modül yüklenemedi:', name, e);
                    if (body && document.body.contains(win)) {
                        body.innerHTML = '<div style="padding:16px;color:#ff9a9a;">' +
                            LazyLoader._msg('lazy.failed', 'Uygulama yüklenemedi.') + '</div>';
                    }
                });
            };
            stub._lazyStub = true;
            window[name] = stub;
        });
    }
};
window.LazyLoader = LazyLoader;
