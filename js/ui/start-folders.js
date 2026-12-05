(function () {
    const KEY = 'berkeos_start_folders', OPEN = 'berkeos_start_folders_open';
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const SF = {
        folders: [],
        open: {},
        load: function () {
            try { const f = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(f)) this.folders = f.filter(x => x && typeof x.id === 'string' && Array.isArray(x.apps)).map(x => ({ id: x.id, name: String(x.name || '').slice(0, 40), apps: x.apps.filter(a => typeof a === 'string') })); } catch (e) {}
            try { this.open = JSON.parse(localStorage.getItem(OPEN) || '{}') || {}; } catch (e) { this.open = {}; }
        },
        save: function () {
            try { localStorage.setItem(KEY, JSON.stringify(this.folders)); localStorage.setItem(OPEN, JSON.stringify(this.open)); } catch (e) {}
        },
        folderOf: function (appId) { return this.folders.find(f => f.apps.includes(appId)) || null; },
        _menuOpen: function () { const m = document.getElementById('start-menu'); return !!(m && m.classList.contains('active')); },
        _rerender: function (keepOpen) {
            const m = document.getElementById('start-menu');
            if (keepOpen && m) m.classList.add('active');
            const s = document.getElementById('start-search');
            if (typeof renderStartApps === 'function') renderStartApps(s ? s.value : '');
        },
        _ask: async function (title, value) {
            if (typeof LiteUI === 'undefined' || !LiteUI.ask) return null;
            const was = this._menuOpen();
            const v = await LiteUI.ask({ title, input: value || '', placeholder: tl('l.start_folders.folder_name') });
            if (was) { const m = document.getElementById('start-menu'); if (m) m.classList.add('active'); }
            const name = (v == null) ? null : String(v).trim().slice(0, 40);
            return name || null;
        },
        create: async function (appId) {
            const name = await this._ask(tl('l.start_folders.new_folder'), '');
            if (!name) return;
            const f = { id: 'sf_' + Date.now().toString(36), name, apps: [] };
            this.folders.push(f);
            if (appId) this.move(appId, f.id, true);
            this.open[f.id] = true;
            this.save(); this._rerender(true);
        },
        rename: async function (id) {
            const f = this.folders.find(x => x.id === id); if (!f) return;
            const name = await this._ask(tl('l.start_folders.rename_folder'), f.name);
            if (!name) return;
            f.name = name; this.save(); this._rerender(true);
        },
        remove: function (id) {
            this.folders = this.folders.filter(f => f.id !== id);
            delete this.open[id];
            this.save(); this._rerender(true);
        },
        move: function (appId, folderId, silent) {
            this.folders.forEach(f => { f.apps = f.apps.filter(a => a !== appId); });
            if (folderId) { const f = this.folders.find(x => x.id === folderId); if (f) f.apps.push(appId); }
            if (!silent) { this.save(); this._rerender(true); }
        },
        toggle: function (id) { this.open[id] = !this.open[id]; this.save(); this._rerender(true); },

        _closeMenu: function () { const o = document.getElementById('sf-ctx'); if (o) o.remove(); },
        showMenu: function (e, appId) {
            e.preventDefault(); e.stopPropagation();
            this._closeMenu();
            const host = document.getElementById('start-menu'); if (!host) return;
            const r = host.getBoundingClientRect();
            const m = document.createElement('div');
            m.id = 'sf-ctx';
            m.className = 'sf-ctx';
            const cur = this.folderOf(appId);
            const items = [];
            this.folders.forEach(f => { if (!cur || cur.id !== f.id) items.push({ label: '📁 ' + tl('l.start_folders.move_to') + f.name, fn: () => this.move(appId, f.id) }); });
            items.push({ label: '📁＋ ' + tl('l.start_folders.new_folder_2'), fn: () => this.create(appId) });
            if (cur) items.push({ label: '↩️ ' + tl('l.start_folders.remove_from_folder'), fn: () => this.move(appId, null) });
            items.forEach(it => {
                const d = document.createElement('div'); d.className = 'sf-ctx-item'; d.textContent = it.label;
                d.onclick = (ev) => { ev.stopPropagation(); this._closeMenu(); it.fn(); };
                m.appendChild(d);
            });
            m.style.left = Math.max(4, Math.min(e.clientX - r.left, r.width - 230)) + 'px';
            m.style.top = Math.max(4, Math.min(e.clientY - r.top, r.height - 40 * items.length)) + 'px';
            host.appendChild(m);
            const off = (ev) => { if (!m.contains(ev.target)) { this._closeMenu(); document.removeEventListener('mousedown', off, true); } };
            setTimeout(() => document.addEventListener('mousedown', off, true), 0);
        },

        decorate: function (filter) {
            const box = document.getElementById('start-app-list'); if (!box) return;
            const rows = Array.from(box.querySelectorAll('.app[data-app-id]'));
            rows.forEach(r => { r.oncontextmenu = (e) => this.showMenu(e, r.dataset.appId); });
            if (filter) return;
            const byId = {}; rows.forEach(r => { byId[r.dataset.appId] = r; });
            const frag = document.createDocumentFragment();
            const nw = document.createElement('div');
            nw.className = 'sf-new';
            nw.textContent = '📁＋ ' + tl('l.start_folders.new_folder');
            nw.onclick = () => this.create(null);
            frag.appendChild(nw);
            this.folders.forEach(f => {
                const present = f.apps.filter(a => byId[a]);
                const isOpen = !!this.open[f.id];
                const blk = document.createElement('div'); blk.className = 'sf-folder';
                const head = document.createElement('div'); head.className = 'sf-head';
                head.innerHTML = `<span class="sf-name">${isOpen ? '📂' : '📁'} ${esc(f.name)} <small>(${present.length})</small></span><span class="sf-act" data-a="ren" title="${esc(tl('l.start_folders.rename'))}">✎</span><span class="sf-act" data-a="del" title="${esc(tl('l.start_folders.delete_folder'))}">✕</span>`;
                head.onclick = (ev) => {
                    const a = ev.target.closest('[data-a]');
                    if (a) { ev.stopPropagation(); if (a.dataset.a === 'ren') this.rename(f.id); else this.remove(f.id); return; }
                    this.toggle(f.id);
                };
                blk.appendChild(head);
                if (isOpen) {
                    const body = document.createElement('div'); body.className = 'sf-body';
                    present.forEach(a => body.appendChild(byId[a]));
                    blk.appendChild(body);
                } else present.forEach(a => { if (byId[a].parentNode) byId[a].parentNode.removeChild(byId[a]); });
                frag.appendChild(blk);
            });
            box.insertBefore(frag, box.firstChild);
        }
    };
    window.StartFolders = SF;
    SF.load();

    const orig = window.renderStartApps;
    if (typeof orig === 'function') {
        window.renderStartApps = function (filter) {
            const r = orig.apply(this, arguments);
            try { SF.decorate(filter || ''); } catch (e) { console.error('Başlat klasörleri:', e); }
            return r;
        };
    }
})();
