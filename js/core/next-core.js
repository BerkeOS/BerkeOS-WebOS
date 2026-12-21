const Next = {
    LANGS: ['tr', 'en', 'de', 'fr'],
    _d: {},

    add: function (o) {
        Object.keys(o).forEach(k => {
            const v = o[k];
            if (!Array.isArray(v) || v.length !== 4 || v.some(s => typeof s !== 'string' || !s)) throw new Error('Next.add: 4 dil gerekli: ' + k);
            this._d[k] = v;
        });
    },

    t: function (k, vars) {
        const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr';
        const i = Math.max(0, this.LANGS.indexOf(lang));
        const e = this._d[k];
        let s = e ? (e[i] || e[1]) : k;
        if (vars) Object.keys(vars).forEach(x => { s = s.split('{' + x + '}').join(String(vars[x])); });
        return s;
    },

    fit: function (win, w, h) {
        try {
            if (!win || win.classList.contains('maximized')) return;
            if (win.offsetWidth < w) win.style.width = Math.min(w, window.innerWidth - 40) + 'px';
            if (win.offsetHeight < h) win.style.height = Math.min(h, window.innerHeight - 90) + 'px';
        } catch (e) { }
    },

    esc: function (s) { return LiteUI.esc(s); },
    head: function (icon, title, sub, right) {
        return '<div class="nx-head"><div class="nx-tile">' + icon + '</div><div class="nx-ht"><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (right ? '<div class="nx-hr">' + right + '</div>' : '') + '</div>';
    },
    empty: function (icon, title, text) {
        return '<div class="nx-empty"><div class="nx-glyph">' + icon + '</div><b>' + title + '</b>' + (text ? '<span>' + text + '</span>' : '') + '</div>';
    },
    get: function (k, d) { return LiteStore.get('next_' + k, d); },
    set: function (k, v) { return LiteStore.set('next_' + k, v); },
    notify: function (title, msg, icon) { try { LiteUI.notify(title, msg, icon || '✨'); } catch (e) { } },
    ai: function (prompt) { return Lite6.ai(prompt); },
    sleep: function (ms) { return new Promise(r => setTimeout(r, ms)); },

    download: function (name, text, type) {
        const url = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    },

    pickFile: function (accept, asText) {
        return new Promise(resolve => {
            const inp = document.createElement('input');
            inp.type = 'file'; if (accept) inp.accept = accept;
            inp.onchange = () => {
                const f = inp.files && inp.files[0];
                if (!f) return resolve(null);
                const r = new FileReader();
                r.onload = () => resolve({ name: f.name, data: String(r.result), size: f.size });
                r.onerror = () => resolve(null);
                if (asText) r.readAsText(f); else r.readAsDataURL(f);
            };
            inp.click();
        });
    },

    isTextName: function (name) { return /\.(txt|md|json|js|css|html|htm|csv|xml|yml|yaml|ini|log|py|c|cpp|h|java|sh|bat|svg)$/i.test(name || ''); },

    vfs: {
        home: function () { return ['Kullanıcılar', VirtualFS.homeName()]; },
        at: function (path, fn) {
            const prev = VirtualFS.currentPath, tr = VirtualFS.viewingTrash;
            try {
                VirtualFS.viewingTrash = false;
                VirtualFS.currentPath = path.slice();
                const d = VirtualFS.getCurrentDir();
                return fn(d && d.type === 'folder' ? d : null);
            } finally { VirtualFS.currentPath = prev; VirtualFS.viewingTrash = tr; }
        },
        ensure: function (path) {
            for (let i = 1; i <= path.length; i++) {
                const parent = path.slice(0, i - 1), name = path[i - 1];
                this.at(parent, d => { if (d && !d.children[name]) VirtualFS.createFolder(name); });
            }
            return this.at(path, d => !!d);
        },
        list: function (path) {
            return this.at(path, d => {
                if (!d) return null;
                return Object.keys(d.children).map(n => {
                    const c = d.children[n];
                    const isF = c.type === 'file';
                    return { name: n, type: isF ? 'file' : 'folder', size: isF ? String(c.content || '').length : 0, modified: c.modified || c.created || '' };
                }).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : (a.type === 'folder' ? -1 : 1)));
            });
        },
        read: function (path, name) {
            return this.at(path, d => {
                const c = d && d.children[name];
                return c && c.type === 'file' ? String(c.content || '') : null;
            });
        },
        write: function (path, name, content) {
            this.ensure(path);
            return this.at(path, d => {
                if (!d) return false;
                if (d.children[name]) return d.children[name].type === 'file' ? VirtualFS.writeFile(name, content) !== false : false;
                return VirtualFS.createFile(name, content) !== false;
            });
        },
        uniqueName: function (path, name) {
            return this.at(path, d => {
                if (!d || !d.children[name]) return name;
                const dot = name.lastIndexOf('.');
                const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
                let i = 2;
                while (d.children[base + ' (' + i + ')' + ext]) i++;
                return base + ' (' + i + ')' + ext;
            });
        }
    },

    patches: {
        IDX: 'next_patch_idx',
        urls: {},
        failed: {},
        off: function () {
            try { if (/[?&]nopatch=1/.test(location.search)) return true; } catch (e) { }
            return !!LiteStore.get('next_patch_off', false);
        },
        index: function () { const i = LiteStore.get(this.IDX, {}); return i && typeof i === 'object' ? i : {}; },
        has: function (src) { return !!this.index()[src]; },
        get: function (src) { return BerkeDB.get('next_patch:' + src); },
        save: async function (src, code, note) {
            await BerkeDB.set('next_patch:' + src, code);
            const idx = this.index();
            const prev = idx[src];
            idx[src] = { ts: Date.now(), n: ((prev && prev.n) || 0) + 1, len: code.length, notes: ((prev && prev.notes) || []).concat([{ ts: Date.now(), note: String(note || '').slice(0, 200) }]).slice(-20) };
            LiteStore.set(this.IDX, idx);
        },
        drop: async function (src) {
            const idx = this.index();
            delete idx[src];
            LiteStore.set(this.IDX, idx);
            try { await BerkeDB.delete('next_patch:' + src); } catch (e) { }
        },
        dropAll: async function () {
            const keys = Object.keys(this.index());
            for (const k of keys) await this.drop(k);
        },
        suspend: function (src, why) {
            const idx = this.index();
            if (!idx[src]) return;
            this.drop(src);
            Next.notify('🧬 ' + Next.t('app.aipatch'), Next.t('patch.auto_reverted', { f: src }) + (why ? ' · ' + why : ''), '🛟');
        },
        install: function () {
            if (typeof LazyLoader === 'undefined' || LazyLoader._nextPatched) return;
            LazyLoader._nextPatched = true;
            const self = this;
            const origScript = LazyLoader.loadScript;
            const origCss = LazyLoader.loadCss;

            window.addEventListener('error', e => {
                const src = e && e.filename ? self.urls[e.filename] : null;
                if (src) { self.failed[e.filename] = true; self.suspend(src, e.message); }
            });

            LazyLoader.loadScript = function (src) {
                if (this._scripts[src]) return this._scripts[src];
                if (self.off() || !self.has(src) || !/\.js$/.test(src)) return origScript.call(this, src);
                const fallback = () => origScript.call(LazyLoader, src);
                this._scripts[src] = new Promise((resolve, reject) => {
                    self.get(src).then(code => {
                        if (typeof code !== 'string' || !code) throw new Error('empty');
                        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
                        self.urls[url] = src;
                        const s = document.createElement('script');
                        s.src = url;
                        s.onload = () => {
                            if (!self.failed[url]) { resolve(); return; }
                            s.remove();
                            delete LazyLoader._scripts[src];
                            fallback().then(resolve, reject);
                        };
                        s.onerror = () => {
                            s.remove();
                            delete LazyLoader._scripts[src];
                            self.suspend(src, 'load');
                            fallback().then(resolve, reject);
                        };
                        document.head.appendChild(s);
                    }).catch(() => {
                        delete LazyLoader._scripts[src];
                        self.suspend(src, 'read');
                        fallback().then(resolve, reject);
                    });
                });
                return this._scripts[src];
            };

            LazyLoader.loadCss = function (href) {
                if (this._css[href]) return this._css[href];
                if (self.off() || !self.has(href) || !/\.css$/.test(href)) return origCss.call(this, href);
                this._css[href] = self.get(href).then(code => {
                    if (typeof code !== 'string' || !code) throw new Error('empty');
                    const st = document.createElement('style');
                    st.setAttribute('data-next-patch', href);
                    st.textContent = code;
                    document.head.appendChild(st);
                    if (typeof LazyCss !== 'undefined' && LazyCss._onLoaded) LazyCss._onLoaded(href);
                }).catch(() => {
                    delete LazyLoader._css[href];
                    self.suspend(href, 'read');
                    return origCss.call(LazyLoader, href);
                });
                return this._css[href];
            };
        }
    },

    style: function () {
        if (document.getElementById('nx-css')) return;
        const st = document.createElement('style');
        st.id = 'nx-css';
        st.textContent = `
.nx-list{display:flex;flex-direction:column;gap:6px}
.nx-item{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
.nx-item .nx-grow{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nx-badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;background:rgba(255,255,255,.14)}
.nx-badge.ok{background:rgba(60,200,120,.28)}.nx-badge.warn{background:rgba(255,190,60,.3)}.nx-badge.bad{background:rgba(255,80,80,.32)}
.nx-code{font:12px ui-monospace,Consolas,monospace;white-space:pre-wrap;word-break:break-all;background:rgba(0,0,0,.4);border-radius:8px;padding:8px;max-height:220px;overflow:auto}
.nx-del{background:rgba(255,80,80,.18);border-left:3px solid #ff6b6b}.nx-add{background:rgba(60,200,120,.18);border-left:3px solid #3cc878}
.nx-pre{font:12px ui-monospace,Consolas,monospace;white-space:pre-wrap;padding:6px 8px;border-radius:6px;margin:3px 0;word-break:break-all}
.nx-canvas{width:100%;height:220px;background:rgba(0,0,0,.45);border-radius:10px;display:block}
.nx-term{font:12px ui-monospace,Consolas,monospace;white-space:pre-wrap;background:rgba(0,0,0,.5);border-radius:10px;padding:8px;height:180px;overflow:auto;word-break:break-all}
.nx-hl{outline:3px solid #ffb300!important;outline-offset:2px!important;box-shadow:0 0 0 6px rgba(255,179,0,.35)!important}
.nx-banner{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147483000;background:#1c1f2a;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:8px 16px;font:13px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5);display:flex;gap:10px;align-items:center}
.nx-banner button{padding:4px 10px;border:0;border-radius:8px;background:rgba(255,255,255,.18);color:#fff;cursor:pointer;font:inherit}
.nx-lock{position:fixed;inset:0;z-index:2147482000;background:rgba(10,12,20,.82);color:#fff;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;font:16px system-ui,sans-serif;text-align:center;padding:24px}
`;
        document.head.appendChild(st);
    }
};
window.Next = Next;

Next.add({
    'app.aipatch': ['AI ile Değiştir', 'Modify with AI', 'Mit KI ändern', 'Modifier avec l’IA'],
    'app.mesh': ['Berke Mesh', 'Berke Mesh', 'Berke Mesh', 'Berke Mesh'],
    'app.agent': ['Ekran Ajanı ve Makro', 'Screen Agent & Macros', 'Bildschirm-Agent & Makros', 'Agent d’écran et macros'],
    'app.branches': ['OS Dalları', 'OS Branches', 'OS-Zweige', 'Branches de l’OS'],
    'app.classroom': ['Sınıf Modu', 'Classroom Mode', 'Klassenmodus', 'Mode classe'],
    'app.maker': ['Berke Maker', 'Berke Maker', 'Berke Maker', 'Berke Maker']
});

(function () {
    if (typeof Lite4 === 'undefined' || typeof Lite4.defineApp !== 'function') return;
    Next.style();
    Next.patches.install();
    const D = (id, icon, cat, file) => {
        const key = 'app.' + id.replace('screenagent', 'agent');
        Lite4.defineApp({ id, icon, name: Next.t(key), category: cat, scripts: ['js/apps/next/' + file + '.js'] });
        try {
            const e = BerkeDW.apps.find(a => a.id === id);
            if (e) Object.defineProperty(e, 'name', { get: () => Next.t(key), set: () => { }, enumerable: true, configurable: true });
        } catch (er) { }
    };
    D('mesh', '🕸️', 'İnternet', 'mesh');
    D('screenagent', '🤖', 'Verimlilik', 'screenagent');
    D('branches', '🌿', 'Sistem', 'branches');
    D('classroom', '🎓', 'Verimlilik', 'classroom');
    D('maker', '🔌', 'Araç', 'maker');
})();
