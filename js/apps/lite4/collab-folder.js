const SharedFolder = {
    active: false, isHost: false, code: '', name: '', syncing: false,
    me: '', myId: 'host',
    locks: {},
    users: {},
    mirror: {},
    held: {},
    _pending: {},
    _timer: null, _rt: null,
    MAXF: 8e6, MAXTOTAL: 6e7, TURN_MS: 30000,

    _bad: function (s) {
        return !s || s.length > 100 || s === '.' || s === '..' || /[\\\/:*?"<>|\u0000-\u001f]/.test(s) || s === '__proto__' || s === 'constructor' || s === 'prototype';
    },
    okRel: function (p) {
        if (typeof p !== 'string' || !p || p.length > 400) return false;
        const a = p.split('/');
        return a.length <= 12 && a.every(s => !this._bad(s));
    },
    _own: function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); },
    rootPath: function () { return ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü', this.name]; },
    rootNode: function (create) {
        let n = VirtualFS.root;
        for (const seg of this.rootPath()) {
            if (!n.children) return null;
            if (!this._own(n.children, seg)) {
                if (!create) return null;
                n.children[seg] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
            }
            n = n.children[seg];
        }
        if (create && n && n.type === 'folder') n.shared = this.code;
        return n;
    },
    getNode: function (rel) {
        let n = this.rootNode(false);
        if (!n) return null;
        if (!rel) return n;
        for (const seg of rel.split('/')) {
            if (!n.children || !this._own(n.children, seg)) return null;
            n = n.children[seg];
        }
        return n;
    },
    _dirs: function (parts) {
        let n = this.rootNode(true);
        for (const seg of parts) {
            if (!this._own(n.children, seg)) n.children[seg] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
            n = n.children[seg];
            if (n.type !== 'folder') return null;
        }
        return n;
    },
    sig: function (n) { return n.type === 'folder' ? 'd' : (n.modified || '') + '|' + ((n.content || '').length); },
    scan: function () {
        const out = {}, root = this.rootNode(false);
        if (!root) return null;
        const walk = (n, pre) => {
            Object.keys(n.children || {}).forEach(k => {
                const c = n.children[k], rel = pre ? pre + '/' + k : k;
                if (!c || this._bad(k)) return;
                if (c.type === 'folder') { out[rel] = { t: 'd', sig: 'd' }; walk(c, rel); }
                else if (c.type === 'file') out[rel] = { t: 'f', sig: this.sig(c), content: typeof c.content === 'string' ? c.content : '' };
            });
        };
        walk(root, '');
        return out;
    },
    relOf: function (folderPath, filename) {
        if (!this.active || !Array.isArray(folderPath)) return null;
        const root = this.rootPath();
        if (folderPath.length < root.length) return null;
        for (let i = 0; i < root.length; i++) if (folderPath[i] !== root[i]) return null;
        return folderPath.slice(root.length).concat(filename).join('/');
    },
    _split: function (rel) { const a = rel.split('/'); return { dir: a.slice(0, -1), name: a[a.length - 1] }; },
    _under: function (rel, p) { return rel === p || rel.indexOf(p + '/') === 0; },
    _notify: function (t, m, i) { try { showNotification(t, m, i || '📁', true); } catch (e) {} },
    _typing: function () {
        try {
            const a = document.activeElement;
            if (!a || a.tagName !== 'INPUT' || a.type === 'file' || a.type === 'checkbox' || a.type === 'radio') return false;
            return !!a.closest('.window[data-app="explorer"]');
        } catch (e) { return false; }
    },
    inShared: function (folderPath) { return this.active && this.relOf(folderPath, 'x') !== null; },
    nameTag: function () {
        if (!this._tag) this._tag = Math.random().toString(36).slice(2, 5);
        return this._tag;
    },
    _refreshUI: function () {
        clearTimeout(this._rt);
        this._rt = setTimeout(() => {
            if (this._typing()) { this._refreshUI(); return; }
            try { if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer(); } catch (e) {}
            try { if (typeof Collab !== 'undefined' && Collab.tab === 'folder' && Collab.host) Collab.pane(); } catch (e) {}
        }, 150);
    },

    _putLocal: function (rel, content, modified) {
        const { dir, name } = this._split(rel);
        const parent = this._dirs(dir);
        if (!parent) return false;
        const ex = this._own(parent.children, name) ? parent.children[name] : null;
        if (ex && ex.type === 'folder') return false;
        const now = modified || new Date().toISOString();
        if (ex) { ex.content = content; ex.size = VirtualFS.formatSize(content.length); ex.modified = now; }
        else parent.children[name] = { type: 'file', content, size: VirtualFS.formatSize(content.length), created: now, modified: now, permissions: 'rw-r--r--' };
        const n = parent.children[name];
        this.mirror[rel] = { t: 'f', sig: this.sig(n), content };
        VirtualFS.scheduleSave();
        try { if (typeof codeEditorSyncFromDisk === 'function') codeEditorSyncFromDisk(name, this.rootPath().concat(dir), content); } catch (e) {}
        this._refreshUI();
        return true;
    },
    _mkdirLocal: function (rel) {
        const parent = this._dirs(rel.split('/'));
        if (!parent) return false;
        this.mirror[rel] = { t: 'd', sig: 'd' };
        VirtualFS.scheduleSave(); this._refreshUI();
        return true;
    },
    _delLocal: function (rel) {
        const { dir, name } = this._split(rel);
        let p = this.rootNode(false);
        for (const s of dir) { if (!p || !p.children || !this._own(p.children, s)) { p = null; break; } p = p.children[s]; }
        if (p && p.children && this._own(p.children, name)) delete p.children[name];
        Object.keys(this.mirror).forEach(k => { if (this._under(k, rel)) delete this.mirror[k]; });
        Object.keys(this.locks).forEach(k => { if (this._under(k, rel)) delete this.locks[k]; });
        Object.keys(this.held).forEach(k => { if (this._under(k, rel)) delete this.held[k]; });
        VirtualFS.scheduleSave(); this._refreshUI();
    },

    _conns: function () { return (typeof Collab !== 'undefined' && Collab.conns) || []; },
    _send: function (c, m) { try { if (c && c.open) { const o = Object.assign({ t: 'sf' }, m); if (typeof Collab !== 'undefined' && Collab.tx) Collab.tx(c, o); else c.send(o); } } catch (e) {} },
    _toAll: function (m, except) { this._conns().forEach(c => { if (c !== except) this._send(c, m); }); },
    _toHost: function (m) { const c = this._conns()[0]; if (c) this._send(c, m); },
    _connOf: function (id) { return this._conns().find(c => c.peer === id) || null; },
    _nameOf: function (id) { return this.users[id] || '?'; },

    start: function (isHost, code, me) {
        this.stop(true);
        this.active = true; this.isHost = !!isHost; this.code = code; this.me = me || 'Berke';
        this.name = 'Ortak-' + String(code).toUpperCase();
        this.myId = isHost ? 'host' : ((typeof Collab !== 'undefined' && Collab.peer && Collab.peer.id) || '');
        this.users = {}; this.locks = {}; this.mirror = {}; this.held = {}; this._pending = {};
        if (isHost) {
            this.users.host = this.me;
            this.rootNode(true);
            this.mirror = this.scan() || {};
        } else { this.syncing = true; }
        clearInterval(this._timer);
        this._timer = setInterval(() => { try { this.tick(); } catch (e) {  } }, 1000);
        this._refreshUI();
    },
    stop: function (silent) {
        if (!this.active && !this._timer) return;
        clearInterval(this._timer); this._timer = null;
        try { const r = this.name && this.rootNode(false); if (r) delete r.shared; } catch (e) {}
        const was = this.active;
        this.active = false; this.syncing = false; this.locks = {}; this.held = {}; this.mirror = {}; this.users = {}; this._pending = {};
        if (was && !silent) this._notify('📁 ' + tl('l.collab_folder.shared_folder'), tl('l.collab_folder.the_folder_stays_on_this_device_as_a') + this.name);
        this._refreshUI();
    },
    onPeerOpen: function (c) {
        if (!this.active || !this.isHost) return;
        const snap = this.scan() || {};
        const keys = Object.keys(snap).sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1));
        this._send(c, { k: 'snapstart', name: this.name, code: this.code });
        let total = 0, skipped = 0;
        keys.forEach(rel => {
            const e = snap[rel];
            if (e.t === 'd') { this._send(c, { k: 'op', op: 'mkdir', p: rel }); return; }
            if (e.content.length > this.MAXF || total + e.content.length > this.MAXTOTAL) { skipped++; return; }
            total += e.content.length;
            this._send(c, { k: 'op', op: 'put', p: rel, content: e.content });
        });
        this._send(c, { k: 'snapend', locks: this.locks, users: this.users, skipped });
    },
    onHostOpen: function (c) {
        if (!this.active || this.isHost) return;
        this._send(c, { k: 'hello', name: this.me });
    },
    onPeerClose: function (c) {
        if (!this.active) return;
        if (!this.isHost) { this.stop(); return; }
        const id = c.peer;
        Object.keys(this.locks).forEach(p => {
            const lk = this.locks[p];
            lk.queue = lk.queue.filter(q => q.id !== id);
            if (lk.owner === id) this._release(p); else if (lk.offer && lk.offer.id === id) { lk.offer = null; this._offerNext(p); }
        });
        delete this.users[id];
        this._bcastLocks();
        this._refreshUI();
    },

    onMsg: function (c, m) {
        if (!this.active || !m || typeof m.k !== 'string') return;
        if (this.isHost) this._hostMsg(c, m); else this._guestMsg(c, m);
    },

    _hostMsg: function (c, m) {
        const from = { id: c.peer, name: String(this.users[c.peer] || '?') };
        if (m.k === 'hello') { this.users[c.peer] = String(m.name || '?').slice(0, 30); this._bcastLocks(); this._refreshUI(); return; }
        if (m.k === 'resync') { this.onPeerOpen(c); return; }
        this.hostReq(from, m, false, c);
    },
    _bcastLocks: function () { this._toAll({ k: 'locks', locks: this.locks, users: this.users }); },
    hostReq: function (from, m, applied, srcConn) {
        const p = m.p;
        if (!this.okRel(p)) return { ok: false };
        const reply = (r) => {
            if (from.id === 'host') return r;
            this._send(srcConn || this._connOf(from.id), Object.assign({ k: 'res', p }, r)); return r;
        };
        const lkOf = () => this.locks[p];
        const lockedByOther = (rel) => Object.keys(this.locks).some(k => this._under(k, rel) && this.locks[k].owner && this.locks[k].owner !== from.id);
        switch (m.k) {
            case 'lock': {
                const nd = this.getNode(p);
                if (!nd || nd.type !== 'file') return reply({ ok: false, reason: 'gone' });
                const lk = lkOf();
                if (lk && lk.owner && lk.owner !== from.id) return reply({ ok: false, reason: 'busy', name: lk.name });
                if (lk && lk.offer && lk.offer.id !== from.id && Date.now() < lk.offer.until) return reply({ ok: false, reason: 'turn', name: lk.offer.name });
                const queue = lk ? lk.queue.filter(q => q.id !== from.id) : [];
                this.locks[p] = { owner: from.id, name: from.name, queue, offer: null };
                this._bcastLocks(); this._refreshUI();
                return reply({ ok: true });
            }
            case 'wait': {
                const lk = lkOf();
                if (!lk) return reply({ ok: true, pos: 0 });
                if (!lk.queue.some(q => q.id === from.id)) lk.queue.push({ id: from.id, name: from.name });
                this._bcastLocks(); this._refreshUI();
                return reply({ ok: true, pos: lk.queue.findIndex(q => q.id === from.id) + 1, waiting: true });
            }
            case 'unwait': {
                const lk = lkOf();
                if (lk) { lk.queue = lk.queue.filter(q => q.id !== from.id); if (lk.offer && lk.offer.id === from.id) { lk.offer = null; this._offerNext(p); } this._gc(p); this._bcastLocks(); this._refreshUI(); }
                return reply({ ok: true });
            }
            case 'unlock': {
                const lk = lkOf();
                if (lk && lk.owner === from.id) this._release(p);
                this._bcastLocks(); this._refreshUI();
                return reply({ ok: true });
            }
            case 'put': {
                if (typeof m.content !== 'string' || m.content.length > this.MAXF) return { ok: false };
                const lk = lkOf();
                if (lk && lk.owner && lk.owner !== from.id) { this._revert(from, p, srcConn); return { ok: false, reason: 'busy' }; }
                if (!applied && !this._putLocal(p, m.content)) return { ok: false };
                const nd = this.getNode(p); if (nd) this.mirror[p] = { t: 'f', sig: this.sig(nd), content: m.content };
                this._toAll({ k: 'op', op: 'put', p, content: m.content }, srcConn);
                return { ok: true };
            }
            case 'mkdir': {
                if (!applied) this._mkdirLocal(p); else this.mirror[p] = { t: 'd', sig: 'd' };
                this._toAll({ k: 'op', op: 'mkdir', p }, srcConn);
                return { ok: true };
            }
            case 'del': {
                if (lockedByOther(p)) { this._revert(from, p, srcConn); return { ok: false, reason: 'busy' }; }
                this._delLocal(p);
                this._toAll({ k: 'op', op: 'del', p }, srcConn);
                this._bcastLocks();
                return { ok: true };
            }
        }
        return { ok: false };
    },
    _revert: function (from, p, srcConn) {
        const items = Object.keys(this.mirror).filter(k => this._under(k, p)).sort((a, b) => a.split('/').length - b.split('/').length);
        if (from.id === 'host') {
            items.forEach(k => { const e = this.mirror[k]; if (e.t === 'd') this._mkdirLocal(k); else this._putLocal(k, e.content); });
            this._notify('🔒', tl('l.collab_folder.another_user_is_using_this_file_your'));
        } else {
            const c = srcConn || this._connOf(from.id);
            items.forEach(k => { const e = this.mirror[k]; this._send(c, e.t === 'd' ? { k: 'op', op: 'mkdir', p: k } : { k: 'op', op: 'put', p: k, content: e.content }); });
        }
    },
    _gc: function (p) { const lk = this.locks[p]; if (lk && !lk.owner && !lk.offer && !lk.queue.length) delete this.locks[p]; },
    _release: function (p) {
        const lk = this.locks[p]; if (!lk) return;
        lk.owner = null; lk.name = ''; lk.offer = null;
        this._offerNext(p);
    },
    _offerNext: function (p) {
        const lk = this.locks[p]; if (!lk || lk.owner) return;
        const nx = lk.queue.shift();
        if (!nx) { lk.offer = null; this._gc(p); return; }
        lk.offer = { id: nx.id, name: nx.name, until: Date.now() + this.TURN_MS };
        if (nx.id === 'host') this._turn(p); else this._send(this._connOf(nx.id), { k: 'turn', p });
    },
    _expire: function () {
        Object.keys(this.locks).forEach(p => {
            const lk = this.locks[p];
            if (lk && lk.offer && Date.now() > lk.offer.until) { lk.offer = null; this._offerNext(p); this._bcastLocks(); }
        });
    },

    _guestMsg: function (c, m) {
        switch (m.k) {
            case 'snapstart': {
                if (typeof m.name === 'string' && m.name === this.name) {
                    const r = this.rootNode(true);
                    if (r) r.children = {};
                    this.mirror = {};
                }
                this.syncing = true; return;
            }
            case 'op': {
                if (!this.okRel(m.p)) return;
                if (m.op === 'put' && typeof m.content === 'string' && m.content.length <= this.MAXF) this._putLocal(m.p, m.content);
                else if (m.op === 'mkdir') this._mkdirLocal(m.p);
                else if (m.op === 'del') this._delLocal(m.p);
                return;
            }
            case 'snapend': {
                if (m.locks && typeof m.locks === 'object') this.locks = m.locks;
                if (m.users && typeof m.users === 'object') this.users = m.users;
                this.syncing = false;
                this.mirror = this.scan() || {};
                this.myId = (typeof Collab !== 'undefined' && Collab.peer && Collab.peer.id) || this.myId;
                if (m.skipped) this._notify('📁', tl('l.collab_folder.skipped_large_file_s_8_mb_not_synced', { skipped: m.skipped }));
                this._refreshUI(); return;
            }
            case 'locks': {
                if (m.locks && typeof m.locks === 'object') this.locks = m.locks;
                if (m.users && typeof m.users === 'object') this.users = m.users;
                this._refreshUI(); return;
            }
            case 'res': {
                const r = this._pending[m.p];
                if (r) { delete this._pending[m.p]; r(m); }
                return;
            }
            case 'turn': if (this.okRel(m.p)) this._turn(m.p); return;
        }
    },

    acquire: function (rel) {
        const pm = { k: 'lock', p: rel };
        if (this.isHost) return Promise.resolve(this.hostReq({ id: 'host', name: this.me }, pm, false, null));
        return new Promise(res => {
            this._pending[rel] = res;
            this._toHost(pm);
            setTimeout(() => { if (this._pending[rel] === res) { delete this._pending[rel]; res({ ok: false, reason: 'timeout' }); } }, 6000);
        });
    },
    _ask: function (m) {
        if (this.isHost) return Promise.resolve(this.hostReq({ id: 'host', name: this.me }, m, false, null));
        return new Promise(res => { this._pending[m.p] = res; this._toHost(m); setTimeout(() => { if (this._pending[m.p] === res) { delete this._pending[m.p]; res({ ok: false }); } }, 6000); });
    },
    intercept: function (filename, folderPath, cb) {
        const rel = this.relOf(folderPath, filename);
        if (rel === null || this.syncing) return false;
        if (this.held[rel]) { cb(); return true; }
        this.acquire(rel).then(r => {
            if (r && r.ok) { this.held[rel] = Date.now(); cb(); }
            else this._busy(rel, r || {});
        });
        return true;
    },
    explorerHook: function (filename, folderPath, file) {
        if (!this.active || this.relOf(folderPath, filename) === null) return false;
        const ext = (filename.split('.').pop() || '').toLowerCase();
        if (/^(png|jpe?g|gif|webp|svg|bmp|ico|mp4|webm|ogg|mov|mp3|wav|flac|m4a|ttf|otf|woff2?|pdf|zip)$/.test(ext)) return false;
        try { if (typeof MediaKind !== 'undefined' && ['image', 'video', 'audio'].includes(MediaKind.kindOf(filename, file.content))) return false; } catch (e) {}
        if (typeof codeEditorOpenFile !== 'function') return false;
        codeEditorOpenFile(filename, folderPath, file.content || '');
        return true;
    },
    fresh: function (filename, folderPath, fallback) {
        try { const n = this.getNode(this.relOf(folderPath, filename)); if (n && n.type === 'file') return n.content || ''; } catch (e) {}
        return fallback;
    },
    _turn: function (rel) {
        this._card('🔔 ' + tl('l.collab_folder.your_turn'),
            tl('l.collab_folder.rel_is_free_now_open_it_30_s', { rel }),
            [[tl('l.berke_dw.open'), () => this.openRel(rel)], [tl('l.collab_folder.skip'), () => this._ask({ k: 'unwait', p: rel })]], this.TURN_MS);
    },
    openRel: function (rel) {
        const { dir, name } = this._split(rel);
        const fp = this.rootPath().concat(dir);
        this.acquire(rel).then(r => {
            if (r && r.ok) { this.held[rel] = Date.now(); codeEditorOpenFileNow(name, fp, this.fresh(name, fp, '')); }
            else this._busy(rel, r || {});
        });
    },
    _busy: function (rel, r) {
        const who = r.name || '?';
        if (r.reason === 'gone') { this._notify('📁', tl('l.collab_folder.the_file_no_longer_exists'), '❌'); return; }
        if (r.reason === 'timeout') { this._notify('❌', tl('l.collab_folder.could_not_reach_the_host'), '❌'); return; }
        const msg = r.reason === 'turn'
            ? tl('l.collab_folder.waiting_for_the_next_person_in_line_who', { rel, who })
            : tl('l.collab_folder.rel_is_currently_used_by_who', { rel, who });
        this._card('🔒 ' + tl('l.collab_folder.file_in_use'), msg, [
            [tl('l.collab_folder.join_queue'), () => this._ask({ k: 'wait', p: rel }).then(x => this._notify('⏳', tl('l.collab_folder.you_re_in_line_v_i_ll_tell_you_when_it_s', { v: x.pos || 1 })))],
            [tl('l.collab_folder.view_read_only'), () => this._viewRO(rel)],
            [tl('l.airdrop.close'), () => { }]
        ]);
    },
    _viewRO: function (rel) {
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center';
        const box = document.createElement('div');
        box.style.cssText = 'width:min(760px,92vw);height:min(520px,80vh);background:#14171f;border:1px solid rgba(255,255,255,.12);border-radius:12px;display:flex;flex-direction:column;color:#ddd;font:13px system-ui';
        const head = document.createElement('div'); head.style.cssText = 'padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;gap:10px;align-items:center';
        const t = document.createElement('b'); t.textContent = '👁️ ' + rel + ' — ' + tl('l.collab_folder.read_only'); t.style.flex = '1';
        const x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'background:none;border:0;color:#aaa;font-size:16px;cursor:pointer';
        head.append(t, x);
        const pre = document.createElement('pre'); pre.style.cssText = 'flex:1;margin:0;padding:12px;overflow:auto;white-space:pre-wrap;word-break:break-word;font:12.5px ui-monospace,Consolas,monospace';
        const upd = () => { const e = this.mirror[rel]; pre.textContent = e ? e.content : ''; };
        upd(); const iv = setInterval(() => { if (!document.body.contains(ov)) clearInterval(iv); else upd(); }, 1000);
        x.onclick = () => ov.remove(); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        box.append(head, pre); ov.append(box); document.body.appendChild(ov);
    },
    _card: function (title, msg, buttons, autoMs) {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;right:18px;bottom:90px;z-index:2147483000;width:min(340px,90vw);background:#171a23;border:1px solid rgba(0,212,255,.35);border-radius:12px;padding:14px;color:#e8e8e8;font:13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.5)';
        const h = document.createElement('div'); h.style.cssText = 'font-weight:700;margin-bottom:6px'; h.textContent = title;
        const p = document.createElement('div'); p.style.cssText = 'color:#bbb;margin-bottom:12px;line-height:1.4'; p.textContent = msg;
        const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        buttons.forEach(([label, fn]) => {
            const b = document.createElement('button'); b.textContent = label;
            b.style.cssText = 'padding:6px 12px;border-radius:8px;border:1px solid rgba(0,212,255,.35);background:rgba(0,212,255,.12);color:#00D4FF;cursor:pointer;font-size:12.5px';
            b.onclick = () => { el.remove(); try { fn(); } catch (e) {} }; row.appendChild(b);
        });
        el.append(h, p, row); document.body.appendChild(el);
        if (autoMs) setTimeout(() => el.remove(), autoMs);
    },

    commit: function (filename, folderPath) {
        const rel = this.relOf(folderPath, filename);
        if (rel === null || !this.held[rel]) return;
        this._pushFile(rel);
    },
    _pushFile: function (rel) {
        const n = this.getNode(rel);
        if (!n || n.type !== 'file') return;
        const content = typeof n.content === 'string' ? n.content : '';
        if (this.mirror[rel] && this.mirror[rel].sig === this.sig(n)) return;
        if (content.length > this.MAXF) { this._notify('📁', tl('l.collab_folder.file_over_8_mb_not_synced'), '⚠️'); return; }
        const m = { k: 'put', p: rel, content };
        if (this.isHost) this.hostReq({ id: 'host', name: this.me }, m, true, null);
        else { this.mirror[rel] = { t: 'f', sig: this.sig(n), content }; this._toHost(m); }
    },
    _editorHas: function (rel) {
        try {
            if (!document.querySelector('.window[data-app="codeeditor"]') || typeof CodeEditorTabs === 'undefined') return false;
            const { dir, name } = this._split(rel), fp = JSON.stringify(this.rootPath().concat(dir));
            return CodeEditorTabs.tabs.some(t => t.filename === name && JSON.stringify(t.folderPath) === fp);
        } catch (e) { return false; }
    },

    tick: function () {
        if (!this.active) return;
        if (this.isHost) this._expire();
        if (this.syncing) return;
        if (!this.rootNode(false)) {
            this.rootNode(true);
            if (this.isHost) { Object.keys(this.mirror).sort((a, b) => a.split('/').length - b.split('/').length).forEach(k => { const e = this.mirror[k]; if (e.t === 'd') this._mkdirLocal(k); else this._putLocal(k, e.content); }); }
            else { this.syncing = true; this._toHost({ k: 'hello', name: this.me }); this._toHost({ k: 'resync' }); }
            return;
        }
        try {
            if (typeof CodeEditorTabs !== 'undefined') {
                const root = JSON.stringify(this.rootPath()).slice(0, -1);
                const orphan = CodeEditorTabs.tabs.filter(t => t.filename && t.folderPath && JSON.stringify(t.folderPath).indexOf(root) === 0 && !this.held[this.relOf(t.folderPath, t.filename)]);
                if (orphan.length) {
                    orphan.forEach(t => { const i = CodeEditorTabs.tabs.indexOf(t); if (i >= 0) CodeEditorTabs.tabs.splice(i, 1); });
                    if (!CodeEditorTabs.tabs.length) CodeEditorTabs.newTab();
                    else if (!CodeEditorTabs.tabs.some(t => t.id === CodeEditorTabs.activeId)) CodeEditorTabs.activeId = CodeEditorTabs.tabs[0].id;
                    if (document.querySelector('.window[data-app="codeeditor"]') && typeof renderCodeEditor === 'function') renderCodeEditor();
                }
            }
        } catch (e) {}
        Object.keys(this.held).forEach(rel => {
            if (Date.now() - this.held[rel] < 4000) return;
            if (this._editorHas(rel)) return;
            this._pushFile(rel);
            delete this.held[rel];
            this._ask({ k: 'unlock', p: rel });
            try {
                if (typeof CodeEditorTabs !== 'undefined' && !document.querySelector('.window[data-app="codeeditor"]')) {
                    const { dir, name } = this._split(rel), fp = JSON.stringify(this.rootPath().concat(dir));
                    CodeEditorTabs.tabs = CodeEditorTabs.tabs.filter(t => !(t.filename === name && JSON.stringify(t.folderPath) === fp));
                    if (!CodeEditorTabs.tabs.length) CodeEditorTabs.newTab();
                }
            } catch (e) {}
        });
        if (this._typing()) return;
        const cur = this.scan(); if (!cur) return;
        const changes = [];
        Object.keys(cur).sort((a, b) => a.split('/').length - b.split('/').length).forEach(rel => {
            const e = cur[rel], old = this.mirror[rel];
            if (old && old.sig === e.sig) return;
            if (e.t === 'f' && this.held[rel]) return;
            changes.push(e.t === 'd' ? { k: 'mkdir', p: rel } : { k: 'put', p: rel, content: e.content });
        });
        const gone = Object.keys(this.mirror).filter(rel => !cur[rel] && !this.held[rel]);
        const goneTop = gone.filter(rel => !gone.some(o => o !== rel && rel.indexOf(o + '/') === 0));
        goneTop.forEach(rel => changes.push({ k: 'del', p: rel }));
        changes.forEach(m => {
            if (m.k === 'put' && m.content.length > this.MAXF) { this.mirror[m.p] = { t: 'f', sig: cur[m.p].sig, content: '' }; return; }
            if (this.isHost) this.hostReq({ id: 'host', name: this.me }, m, true, null);
            else {
                if (m.k === 'del') this._delMirrorOnly(m.p);
                else this.mirror[m.p] = cur[m.p];
                this._toHost(m);
            }
        });
    },
    _delMirrorOnly: function (rel) { Object.keys(this.mirror).forEach(k => { if (this._under(k, rel)) delete this.mirror[k]; }); },

    download: function () {
        if (!this.active) return null;
        const root = this.rootNode(false); if (!root) return null;
        const home = VirtualFS.root.children['Kullanıcılar'].children[VirtualFS.homeName()];
        if (!home) return null;
        if (!home.children['İndirilenler']) home.children['İndirilenler'] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
        const dl = home.children['İndirilenler'];
        let nm = this.name + '-kopya', i = 2;
        while (this._own(dl.children, nm)) nm = this.name + '-kopya-' + (i++);
        const cp = JSON.parse(JSON.stringify(root)); delete cp.shared;
        dl.children[nm] = cp;
        VirtualFS.scheduleSave();
        this._notify('⬇️ ' + tl('l.collab_folder.downloaded'), 'İndirilenler/' + nm, '⬇️');
        this._refreshUI();
        return nm;
    },
    openInExplorer: function () {
        if (!this.active) return;
        VirtualFS.currentPath = this.rootPath();
        if (typeof openApp === 'function') openApp('explorer');
        setTimeout(() => { try { if (typeof renderExplorer === 'function') renderExplorer(); } catch (e) {} }, 300);
    },

    renderPane: function (p) {
        if (!this.active) { p.innerHTML = '<div class="l4-mut">' + tl('l.collab_folder.the_shared_folder_is_set_up_once_you') + '</div>'; return; }
        const esc = (s) => LiteUI.esc(String(s));
        const users = Object.keys(this.users).map(id => esc(this.users[id]) + (id === this.myId || (this.isHost && id === 'host') ? ' (' + tl('l.collab_folder.you') + ')' : '')).join(', ') || '—';
        const locks = Object.keys(this.locks).map(rel => {
            const lk = this.locks[rel];
            const st = lk.owner ? '🔒 ' + esc(lk.name) : (lk.offer ? '⏳ ' + esc(lk.offer.name) : '');
            const q = lk.queue && lk.queue.length ? ' · ' + tl('l.collab_folder.queue') + ': ' + lk.queue.map(x => esc(x.name)).join(', ') : '';
            return '<div class="l4-mut" style="margin:2px 0">' + esc(rel) + ' — ' + st + q + '</div>';
        }).join('') || '<div class="l4-mut">' + tl('l.collab_folder.no_locked_files_right_now') + '</div>';
        p.innerHTML = `<div class="l4-card"><b>📁 ${esc(this.name)}</b>
          <div class="l4-mut" style="margin:4px 0 8px">${tl('l.collab_folder.it_lives_on_your_desktop_create_fold')}</div>
          <div class="l4-row"><button class="pri sf-open">📂 ${tl('l.collab_folder.open_in_explorer')}</button><button class="sf-dl">⬇️ ${tl('l.collab_folder.download_copy')}</button></div></div>
          <div class="l4-card"><b>👥 ${tl('l.collab_folder.connected')}</b><div class="l4-mut">${users}</div></div>
          <div class="l4-card"><b>🔒 ${tl('l.collab_folder.locks')}</b>${locks}</div>`;
        p.querySelector('.sf-open').onclick = () => this.openInExplorer();
        p.querySelector('.sf-dl').onclick = () => this.download();
    }
};
window.SharedFolder = SharedFolder;
