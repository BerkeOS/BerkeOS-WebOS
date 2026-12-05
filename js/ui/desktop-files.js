const DesktopFiles = {
    sig: '',
    timer: null,
    menu: null,

    path: function () { return ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü']; },

    dir: function () {
        try {
            const d = VirtualFS.root.children['Kullanıcılar'].children[VirtualFS.homeName()].children['Masaüstü'];
            return (d && d.type === 'folder') ? d : null;
        } catch (e) { return null; }
    },

    withDesktop: function (fn) {
        const prev = VirtualFS.currentPath, prevTrash = VirtualFS.viewingTrash;
        VirtualFS.currentPath = this.path(); VirtualFS.viewingTrash = false;
        try { return fn(); } finally { VirtualFS.currentPath = prev; VirtualFS.viewingTrash = prevTrash; }
    },

    createFolder: function (name) { return this.withDesktop(() => VirtualFS.createFolder(name)); },
    createFile: function (name, content) { return this.withDesktop(() => VirtualFS.createFile(name, content)); },

    iconFor: function (name, node) {
        if (node.type === 'folder') return null;
        const ext = (name.split('.').pop() || '').toLowerCase();
        const map = {
            txt: '📄', md: '📝', log: '📄', js: '📜', py: '🐍', html: '🌐', htm: '🌐', css: '🎨', json: '🧾', csv: '📊',
            png: '🖼️', jpg: '🖼️', jpeg: '🖼️', gif: '🖼️', webp: '🖼️', svg: '🖼️', mp3: '🎵', wav: '🎵', ogg: '🎵',
            mp4: '🎬', webm: '🎬', zip: '🗜️', pdf: '📕'
        };
        return map[ext] || '📄';
    },

    signature: function () {
        const d = this.dir(); if (!d) return '';
        return Object.keys(d.children).sort().map(k => k + ':' + d.children[k].type).join('|') + '#' + VirtualFS.homeName() + '#' + ((VirtualFS.trash && VirtualFS.trash.length) || 0);
    },

    refresh: function () {
        const container = document.getElementById('desktop-icons');
        const d = this.dir();
        if (!container || !d) return;
        this.sig = this.signature();
        this.updateBin();
        const names = Object.keys(d.children);
        const want = new Set(names.map(n => 'vfs:' + n));
        container.querySelectorAll('.desktop-icon[data-vfs]').forEach(el => {
            if (!want.has(el.dataset.app)) el.remove();
        });
        names.forEach(name => {
            const id = 'vfs:' + name;
            const existing = Array.from(container.querySelectorAll('.desktop-icon[data-vfs]')).find(el => el.dataset.app === id);
            const node = d.children[name];
            if (existing) {
                return;
            }
            const div = document.createElement('div');
            div.className = 'desktop-icon';
            div.dataset.app = id;
            div.dataset.vfs = name;
            div.title = name;
            const glyph = this.iconFor(name, node);
            let ic;
            if (glyph === null) { ic = document.createElement('img'); ic.className = 'icon'; ic.src = 'assets/icons/folder.webp'; ic.alt = ''; ic.draggable = false; }
            else { ic = document.createElement('span'); ic.className = 'icon'; if (window.BerkeFileIcons) { ic.innerHTML = BerkeFileIcons.svg(name); ic.style.display = 'flex'; ic.style.alignItems = 'center'; ic.style.justifyContent = 'center'; } else ic.textContent = glyph; }
            const lb = document.createElement('span'); lb.className = 'label'; lb.textContent = name;
            div.append(ic, lb);
            div.addEventListener('dblclick', (e) => { e.preventDefault(); this.open(name); });
            container.appendChild(div);
            if (typeof window.placeNewDesktopIcon === 'function') window.placeNewDesktopIcon(div);
        });
    },

    queueRefresh: function () {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.refresh(), 80);
    },

    open: function (name) {
        const d = this.dir(); const node = d && d.children[name];
        if (!node) return;
        if (node.type === 'folder') {
            VirtualFS.viewingTrash = false;
            VirtualFS.currentPath = this.path().concat(name);
            if (document.querySelector('.window[data-app="explorer"]')) {
                try { if (typeof ExplorerTabs !== 'undefined') ExplorerTabs.syncToActive(); } catch (e) {}
                if (typeof renderExplorer === 'function') renderExplorer();
                openApp('explorer');
            } else openApp('explorer');
            return;
        }
        this.withDesktop(() => { if (typeof explorerOpenFile === 'function') explorerOpenFile(name); });
    },

    trash: function (name) { return this.trashMany([name]); },

    trashMany: function (names) {
        let n = 0, last = '';
        names.forEach(name => {
            if (this.withDesktop(() => VirtualFS.moveToTrash(name))) {
                n++; last = name;
                if (typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition('vfs:' + name);
            }
        });
        if (n) {
            if (typeof showNotification === 'function') showNotification('🗑️ ' + t('desktop.recyclebin', 'Çöp Kutusu'), n === 1 ? last : t('desktop.n_trashed', null, { n }), '🗑️', false, (window.GlobalUndo ? { actions: [window.GlobalUndo.notifAction()] } : {}));
            if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer();
            this.refresh();
        }
        return n > 0;
    },

    moveInto: function (names, targetDir, label) {
        if (!targetDir || targetDir.type !== 'folder') return false;
        const d = this.dir(); let moved = 0, skipped = 0;
        names.forEach(name => {
            const node = d && d.children[name];
            if (!node || node === targetDir) { skipped++; return; }
            if (targetDir.children && targetDir.children[name]) { skipped++; return; }
            if (node.type === 'folder' && this._contains(node, targetDir)) { skipped++; return; }
            const ok = this.withDesktop(() => VirtualFS.moveItem(name, name, targetDir));
            if (ok) {
                moved++;
                if (typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition('vfs:' + name);
            } else skipped++;
        });
        if (moved && typeof showNotification === 'function') {
            showNotification(t('explorer.moved_title', '📦 Taşındı'),
                t('explorer.moved_to_msg', '{count} öğe "{dest}" içine taşındı.', { count: moved, dest: label || '' }), '📦', true);
        } else if (!moved && skipped && typeof showNotification === 'function') {
            showNotification('⚠️ ' + t('explorer.move_skip_title', 'Taşınamadı'), t('explorer.move_name_conflict', 'Hedefte aynı isimde bir öğe zaten var.'), '⚠️');
        }
        if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer();
        this.refresh();
        return moved > 0;
    },
    _contains: function (folder, probe) {
        if (folder === probe) return true;
        return Object.values(folder.children || {}).some(c => c.type === 'folder' && this._contains(c, probe));
    },

    moveToExplorer: function (names, folderName) {
        const cur = VirtualFS.getCurrentDir();
        if (!cur) return false;
        let target = cur, label = (VirtualFS.getPathString && VirtualFS.getPathString()) || '';
        if (folderName && cur.children[folderName] && cur.children[folderName].type === 'folder') { target = cur.children[folderName]; label = folderName; }
        if (target === this.dir()) return false;
        return this.moveInto(names, target, label);
    },

    moveToPath: function (names, pathArr, label) {
        let node = VirtualFS.root;
        for (const p of (pathArr || [])) { node = node && node.children && node.children[p]; }
        if (!node || node.type !== 'folder' || node === this.dir()) return false;
        return this.moveInto(names, node, label);
    },
    moveToQuick: function (names, key) {
        return this.moveToPath(names, ['Kullanıcılar', VirtualFS.homeName(), key], (typeof explorerFolderLabel === 'function') ? explorerFolderLabel(key) : key);
    },

    updateBin: function () {
        const img = document.querySelector('.desktop-icon[data-app="recyclebin"] img');
        if (!img) return;
        let full = false;
        try { full = !!(VirtualFS.trash && VirtualFS.trash.length > 0); } catch (e) {}
        const src = 'assets/icons/apps/' + (full ? 'recyclebin-full' : 'recyclebin-empty') + '.webp';
        if (!img.getAttribute('src') || img.getAttribute('src').indexOf(src) < 0) img.setAttribute('src', src);
    },

    closeMenu: function () { if (this.menu) { this.menu.remove(); this.menu = null; } },

    showMenu: function (name, x, y) {
        this.closeMenu();
        const m = document.createElement('div');
        m.className = 'app-ctx-menu desktop-file-menu';
        m.style.zIndex = '99999';
        m.addEventListener('contextmenu', ev => ev.preventDefault());
        const item = (label, fn, iconName, danger) => {
            const b = document.createElement('div');
            b.className = 'item' + (danger ? ' danger' : '');
            const ic = document.createElement('span'); ic.className = 'icon';
            try { if (iconName && typeof AppMenu !== 'undefined') ic.innerHTML = AppMenu.icon(iconName, 16); } catch (e) {}
            const lb = document.createElement('span'); lb.className = 'lbl'; lb.textContent = label;
            b.append(ic, lb);
            b.onclick = () => { this.closeMenu(); fn(); };
            m.appendChild(b);
        };
        item(t('desktop.file_open', 'Aç'), () => this.open(name), 'open');
        try {
            const _n = this.dir() && this.dir().children[name];
            if (_n && _n.type !== 'folder' && typeof AIContextMenu !== 'undefined') AIContextMenu.fileItems(name).forEach(it => item(it.label, it.run));
        } catch (e) {  }
        item(t('desktop.file_trash', 'Çöp Kutusuna Taşı'), () => this.trash(name), 'trash', true);
        document.body.appendChild(m);
        if (window.CtxMenuCfg) { try { CtxMenuCfg.styleMenu(m); } catch (e) {} }
        m.style.left = Math.min(x, window.innerWidth - m.offsetWidth - 8) + 'px';
        m.style.top = Math.min(y, window.innerHeight - m.offsetHeight - 8) + 'px';
        this.menu = m;
    },

    init: function () {
        const container = document.getElementById('desktop-icons');
        if (!container || this._inited) return;
        this._inited = true;
        container.addEventListener('contextmenu', (e) => {
            const ic = e.target.closest('.desktop-icon[data-vfs]');
            if (!ic) return;
            e.preventDefault(); e.stopPropagation();
            const cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('active');
            this.showMenu(ic.dataset.vfs, e.clientX, e.clientY);
        });
        document.addEventListener('click', () => this.closeMenu());
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Delete') return;
            const tg = e.target;
            if (tg && tg.closest && tg.closest('input, textarea, select, [contenteditable="true"]')) return;
            if (tg && tg !== document.body && !(tg.closest && tg.closest('#desktop'))) return;
            const names = Array.from(document.querySelectorAll('.desktop-icon.selected[data-vfs]')).map(el => el.dataset.vfs);
            if (names.length) { e.preventDefault(); this.trashMany(names); }
        });
        const orig = VirtualFS.scheduleSave;
        VirtualFS.scheduleSave = function () { const r = orig.apply(this, arguments); DesktopFiles.queueRefresh(); return r; };
        setInterval(() => { if (document.hidden) return; if (this.signature() !== this.sig) this.refresh(); }, 2500);
        this.refresh();
    }
};
window.DesktopFiles = DesktopFiles;
window.addEventListener('load', () => { setTimeout(() => { try { DesktopFiles.init(); } catch (e) {} }, 800); });
