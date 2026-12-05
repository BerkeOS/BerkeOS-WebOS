(function () {
    if (typeof renderExplorer !== 'function' || typeof VirtualFS === 'undefined') return;

    const notify = (a, b, c) => { if (typeof showNotification === 'function') showNotification(a, b, c || 'ℹ️'); };
    const LS_DUAL = 'berkeos_explorer_dual', LS_P2 = 'berkeos_explorer_pane2', LS_SMART = 'berkeos_smart_folders';
    const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

    const EXT = {
        image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'],
        video: ['mp4', 'webm', 'mov', 'mkv', 'ogv', 'avi', 'm4v'],
        audio: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'opus'],
        doc: ['txt', 'md', 'pdf', 'doc', 'docx', 'rtf', 'odt', 'csv', 'xls', 'xlsx', 'ppt', 'pptx', 'bdoc', 'bslide'],
        archive: ['zip', 'rar', '7z', 'tar', 'gz', 'iso'],
        code: ['js', 'ts', 'py', 'html', 'css', 'json', 'c', 'cpp', 'java', 'sh', 'xml', 'yml', 'yaml']
    };
    const ICON = { folder: '📁', image: '🖼️', video: '🎬', audio: '🎵', doc: '📄', archive: '🗜️', code: '💻', other: '📃' };
    const kindOf = (name, type) => {
        if (type === 'folder') return 'folder';
        const e = (String(name).split('.').pop() || '').toLowerCase();
        for (const k of Object.keys(EXT)) if (EXT[k].includes(e)) return k;
        return 'other';
    };
    const KIND_LABEL = () => ({
        any: tl('l.explorer_extras.everything'),
        file: tl('l.explorer_extras.files_only'),
        folder: tl('l.explorer_extras.folders'),
        image: tl('l.explorer_extras.images'),
        video: tl('l.explorer_extras.videos'),
        audio: tl('l.explorer_extras.audio'),
        doc: tl('l.explorer_extras.documents'),
        archive: tl('l.explorer_extras.archives'),
        code: tl('l.explorer_extras.code')
    });
    const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
    const BTN = 'padding:4px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;cursor:pointer;font-size:12px;';
    const SYSTEM_ROOTS = ['Windows', 'Sistem', 'Program Files'];

    const dirNode = (path) => {
        let n = VirtualFS.root;
        for (const s of path) { n = n && n.children && n.children[s]; if (!n || n.type !== 'folder') return null; }
        return n;
    };
    const pathStr = (arr) => 'C:\\BerkeOS\\' + arr.join('\\');
    const win = () => document.querySelector('.window[data-app="explorer"]');

    const EE = {
        mode: null,
        dual: !!lsGet(LS_DUAL, false),
        p2: { path: lsGet(LS_P2, null), sel: new Set() },
        smart: lsGet(LS_SMART, []),

        exitModes: function () { this.mode = null; },

        builtins: function () {
            const K = KIND_LABEL();
            return [
                { id: 'b_recent', name: '🕒 ' + tl('l.explorer_extras.changed_in_the_last_7_days'), kind: 'file', days: 7, builtin: true },
                { id: 'b_img', name: '🖼️ ' + K.image, kind: 'image', builtin: true },
                { id: 'b_vid', name: '🎬 ' + K.video, kind: 'video', builtin: true },
                { id: 'b_doc', name: '📄 ' + K.doc, kind: 'doc', builtin: true },
                { id: 'b_arc', name: '🗜️ ' + K.archive, kind: 'archive', builtin: true }
            ];
        },
        allSmart: function () { return this.builtins().concat(this.smart); },
        runQuery: function (def) {
            const q = String(def.q || '').toLowerCase().trim();
            const days = +def.days || 0;
            const cutoff = days ? Date.now() - days * 86400000 : 0;
            const kind = def.kind || 'any';
            let tagSet = null;
            if (def.tag && String(def.tag).trim()) {
                if (typeof FileTags === 'undefined') return [];
                tagSet = new Set(FileTags.search(def.tag).map(r => r.dirPath.join('/') + '/' + r.name));
            }
            const out = [];
            const walk = (node, dirPath) => {
                if (!node || node.type !== 'folder' || !node.children) return;
                for (const [name, child] of Object.entries(node.children)) {
                    if (!child) continue;
                    if (!dirPath.length && SYSTEM_ROOTS.includes(name)) continue;
                    let ok = true;
                    if (kind === 'file') ok = child.type === 'file';
                    else if (kind !== 'any') ok = kindOf(name, child.type) === kind;
                    if (ok && q && !name.toLowerCase().includes(q)) ok = false;
                    if (ok && cutoff) { const m = Date.parse(child.modified || child.created || ''); if (!(m >= cutoff)) ok = false; }
                    if (ok && tagSet && !tagSet.has(dirPath.join('/') + '/' + name)) ok = false;
                    if (ok) out.push({ name, type: child.type, dirPath: dirPath.slice(), pathString: pathStr(dirPath), size: child.size || '', modified: child.modified || child.created || '' });
                    if (child.type === 'folder') walk(child, dirPath.concat(name));
                }
            };
            walk(VirtualFS.root, []);
            out.sort((a, b) => String(b.modified).localeCompare(String(a.modified)));
            return out.slice(0, 500);
        },
        describe: function (def) {
            const K = KIND_LABEL(), parts = [];
            if (def.kind && def.kind !== 'any') parts.push(K[def.kind] || def.kind);
            if (def.q) parts.push('“' + def.q + '”');
            if (+def.days) parts.push(tl('l.explorer_extras.last') + def.days + tl('l.explorer_extras.days'));
            if (def.tag) parts.push('#' + def.tag);
            return parts.join(' · ') || K.any;
        },
        openSmart: function (id) {
            const def = this.allSmart().find(d => d.id === id);
            if (!def) return;
            const at = ExplorerTabs.getActive();
            this.mode = { type: 'smart', id, tabId: at ? at.id : null, results: this.runQuery(def), def };
            renderExplorer();
        },
        smartClick: function (i) {
            const r = this.mode && this.mode.results[i];
            if (!r) return;
            this.exitModes();
            if (r.type === 'folder') { VirtualFS.currentPath = r.dirPath.concat(r.name); renderExplorer(); }
            else { VirtualFS.currentPath = r.dirPath.slice(); renderExplorer(); setTimeout(() => explorerOpenFile(r.name), 0); }
        },
        deleteSmart: function (id) {
            this.smart = this.smart.filter(d => d.id !== id);
            lsSet(LS_SMART, this.smart);
            if (this.mode && this.mode.type === 'smart' && this.mode.id === id) this.exitModes();
            renderExplorer();
        },
        openEditor: function () {
            if (document.getElementById('ee-smart-editor')) return;
            const K = KIND_LABEL();
            const ov = el('div', 'position:fixed;inset:0;z-index:2147480000;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;');
            ov.id = 'ee-smart-editor';
            const box = el('div', 'width:min(360px,92vw);background:#1a2030;border:1px solid rgba(255,255,255,0.14);border-radius:12px;padding:16px;color:#fff;font:13px system-ui,sans-serif;display:flex;flex-direction:column;gap:8px;');
            box.appendChild(el('div', 'font-weight:600;font-size:14px;', '🧠 ' + tl('l.explorer_extras.new_smart_folder')));
            const inp = 'padding:7px 9px;border-radius:6px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,0,0,0.35);color:#fff;font-size:13px;width:100%;box-sizing:border-box;';
            const mk = (label, node) => { const w = el('label', 'display:flex;flex-direction:column;gap:3px;color:#aab;font-size:11.5px;', label); w.appendChild(node); box.appendChild(w); return node; };
            const name = mk(tl('l.explorer_extras.name'), el('input', inp)); name.placeholder = tl('l.explorer_extras.e_g_reports');
            const q = mk(tl('l.explorer_extras.name_contains_optional'), el('input', inp));
            const kind = mk(tl('l.explorer_extras.type'), el('select', inp));
            Object.keys(K).forEach(k => { const o = el('option', '', K[k]); o.value = k; kind.appendChild(o); });
            const days = mk(tl('l.explorer_extras.changed_in_last_n_days_empty_any'), el('input', inp)); days.type = 'number'; days.min = '1';
            const tag = mk(tl('l.explorer_extras.tag_optional'), el('input', inp));
            const row = el('div', 'display:flex;gap:8px;justify-content:flex-end;margin-top:6px;');
            const cancel = el('button', BTN, tl('l.explorer_extras.cancel'));
            const ok = el('button', BTN + 'background:var(--accent-color,#00D4FF);color:#000;border-color:transparent;', tl('l.explorer_extras.save'));
            row.appendChild(cancel); row.appendChild(ok); box.appendChild(row); ov.appendChild(box);
            const close = () => ov.remove();
            cancel.onclick = close;
            ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
            ok.onclick = () => {
                const nm = name.value.trim().slice(0, 40);
                if (!nm) { name.focus(); return; }
                const def = { id: 'sm_' + Date.now().toString(36), name: '🧠 ' + nm, q: q.value.trim(), kind: kind.value, days: days.value ? Math.max(1, Math.min(3650, +days.value)) : 0, tag: tag.value.trim() };
                this.smart.push(def); lsSet(LS_SMART, this.smart);
                close();
                this.openSmart(def.id);
            };
            document.body.appendChild(ov);
            name.focus();
        },

        mountZip: async function (filename, dataUrl) {
            try {
                const zip = await JSZip.loadAsync((dataUrl.split(',')[1] || ''), { base64: true });
                const entries = [];
                zip.forEach((relPath, file) => { if (relPath) entries.push({ path: relPath, isFolder: file.dir }); });
                entries.sort((a, b) => a.path.localeCompare(b.path));
                const at = ExplorerTabs.getActive();
                this.mode = { type: 'zip', name: filename, dirPath: VirtualFS.currentPath.slice(), tabId: at ? at.id : null, zip, entries, inner: [], openRoot: null };
                renderExplorer();
            } catch (e) {
                notify(tl('l.explorer_extras.zip'), tl('l.explorer_extras.could_not_read_the_archive_it_may_be_cor'), '⚠️');
                this._origOpen(filename);
            }
        },
        _zipSetState: function () {
            const m = this.mode;
            ArchiveManager.filename = m.name; ArchiveManager.dirPath = m.dirPath.slice(); ArchiveManager.entries = m.entries;
            ArchiveManager.zipRef = m.zip; ArchiveManager.kind = 'zip'; ArchiveManager.openRoot = m.openRoot; ArchiveManager.laFiles = null;
        },
        zipOpenEntry: function (path) {
            const m = this.mode; if (!m) return;
            const idx = m.entries.findIndex(e => e.path === path);
            if (idx < 0) return;
            this._zipSetState();
            archiveOpenEntry(idx);
            m.openRoot = ArchiveManager.openRoot;
        },
        zipExtractAll: function () { if (!this.mode) return; this._zipSetState(); archiveExtractAll(); },
        zipInArchiveManager: function () { const n = this.mode && this.mode.name; this.exitModes(); if (n) { renderExplorer(); this._origOpen(n); } },
        zipListing: function () {
            const m = this.mode, pre = m.inner.length ? m.inner.join('/') + '/' : '';
            const folders = new Map(), files = new Map();
            for (const e of m.entries) {
                if (!e.path.startsWith(pre) || e.path === pre) continue;
                const rest = e.path.slice(pre.length).replace(/\/$/, '');
                if (!rest) continue;
                const segs = rest.split('/');
                if (segs.length > 1 || e.isFolder) folders.set(segs[0], true);
                else {
                    const zf = m.zip.file(e.path);
                    const sz = zf && zf._data && typeof zf._data.uncompressedSize === 'number' ? VirtualFS.formatSize(zf._data.uncompressedSize) : '';
                    files.set(segs[0], { path: e.path, size: sz });
                }
            }
            return { folders: Array.from(folders.keys()).sort((a, b) => a.localeCompare(b)), files: Array.from(files.entries()).sort((a, b) => a[0].localeCompare(b[0])) };
        },
        zipUp: function () {
            const m = this.mode; if (!m) return false;
            if (m.inner.length) m.inner.pop(); else this.exitModes();
            renderExplorer();
            return true;
        },

        toggleDual: function () {
            this.dual = !this.dual; lsSet(LS_DUAL, this.dual);
            if (this.dual && (!Array.isArray(this.p2.path) || !dirNode(this.p2.path))) this.p2.path = VirtualFS.currentPath.slice();
            this.p2.sel.clear();
            renderExplorer();
        },
        _p2Path: function () {
            if (!Array.isArray(this.p2.path) || !dirNode(this.p2.path)) this.p2.path = VirtualFS.currentPath.slice();
            return this.p2.path;
        },
        _p2Go: function (path) { this.p2.path = path; this.p2.sel.clear(); lsSet(LS_P2, path); renderExplorer(); },
        _uniqueName: function (dir, name) {
            if (!dir.children[name]) return name;
            const dot = name.lastIndexOf('.');
            const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
            for (let i = 2; i < 1000; i++) { const n = base + ' (' + i + ')' + ext; if (!dir.children[n]) return n; }
            return name;
        },
        transfer: function (srcPath, names, dstDir, mode) {
            if (!dstDir || dstDir.type !== 'folder' || !names.length) return;
            if (!srcPath.length) { notify('⚠️', tl('l.explorer_extras.system_folders_in_the_root_can_t_be_tran')); return; }
            const srcDir = dirNode(srcPath);
            if (!srcDir) return;
            if (srcDir === dstDir) { notify('ℹ️', tl('l.explorer_extras.source_and_target_are_the_same_folder')); return; }
            const keep = VirtualFS.currentPath;
            let done = 0, failed = 0;
            VirtualFS.currentPath = srcPath.slice();
            try {
                VirtualFS.beginBatch();
                for (const name of names) {
                    if (!srcDir.children[name]) { failed++; continue; }
                    const target = this._uniqueName(dstDir, name);
                    const ok = mode === 'copy' ? VirtualFS.copyItem(name, target, dstDir) : VirtualFS.moveItem(name, target, dstDir);
                    if (ok) done++; else failed++;
                }
            } finally { VirtualFS.endBatch(); VirtualFS.currentPath = keep; }
            ExplorerSelection.clear(); this.p2.sel.clear();
            if (done) notify(mode === 'copy' ? tl('l.explorer_extras.copied') : tl('l.explorer_extras.moved'),
                done + tl('l.explorer_extras.item_s') + (failed ? ' · ' + failed + tl('l.explorer_extras.failed_folder_type_may_not_accept_it') : ''), '📦');
            else notify('⚠️', tl('l.explorer_extras.nothing_could_be_transferred_folder_type'));
            renderExplorer();
        },
        _fromLeft: function (mode) {
            ExplorerSelection.sync();
            const names = Array.from(ExplorerSelection.names);
            if (!names.length) { notify('ℹ️', tl('l.explorer_extras.ctrl_click_items_in_the_left_pane_first')); return; }
            this.transfer(VirtualFS.currentPath.slice(), names, dirNode(this._p2Path()), mode);
        },
        _fromRight: function (mode) {
            const names = Array.from(this.p2.sel);
            if (!names.length) { notify('ℹ️', tl('l.explorer_extras.ctrl_click_items_in_the_right_pane_first')); return; }
            this.transfer(this._p2Path().slice(), names, VirtualFS.getCurrentDir(), mode);
        },
        _openFromP2: function (name) {
            const keep = VirtualFS.currentPath;
            VirtualFS.currentPath = this._p2Path().slice();
            try { this._origOpen(name); } finally { VirtualFS.currentPath = keep; }
        },
        buildPane2: function () {
            const path = this._p2Path(), dir = dirNode(path);
            const pane = el('div', 'flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden;border-left:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.12);');
            pane.id = 'explorer-pane2';
            const head = el('div', 'display:flex;gap:6px;padding:6px 8px;align-items:center;border-bottom:1px solid rgba(255,255,255,0.05);');
            const up = el('button', BTN, '⬆'); up.title = tl('l.explorer_extras.up');
            up.onclick = () => { if (path.length) this._p2Go(path.slice(0, -1)); };
            const home = el('button', BTN, '⌂'); home.title = tl('l.explorer_extras.root');
            home.onclick = () => this._p2Go([]);
            const pth = el('div', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#9fb4c8;', pathStr(path));
            pth.title = pathStr(path);
            head.appendChild(up); head.appendChild(home); head.appendChild(pth);
            const bar = el('div', 'display:flex;gap:5px;flex-wrap:wrap;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,0.05);');
            const tb = (label, title, fn) => { const b = el('button', BTN, label); b.title = title; b.onclick = fn; bar.appendChild(b); };
            tb('⧉ ▶', tl('l.explorer_extras.copy_left_pane_selection_here'), () => this._fromLeft('copy'));
            tb('✂ ▶', tl('l.explorer_extras.move_left_pane_selection_here'), () => this._fromLeft('move'));
            tb('◀ ⧉', tl('l.explorer_extras.copy_this_pane_s_selection_to_the_left'), () => this._fromRight('copy'));
            tb('◀ ✂', tl('l.explorer_extras.move_this_pane_s_selection_to_the_left'), () => this._fromRight('move'));
            const list = el('div', 'flex:1;overflow-y:auto;padding:6px;');
            const entries = Object.entries(dir.children).map(([name, c]) => ({ name, type: c.type, size: c.size || '' }))
                .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : (a.type === 'folder' ? -1 : 1)));
            if (!entries.length) list.appendChild(el('div', 'color:#666;text-align:center;padding:30px;font-size:12px;', tl('l.explorer_extras.this_folder_is_empty')));
            entries.forEach(it => {
                const row = el('div', 'padding:5px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;justify-content:space-between;gap:8px;' + (this.p2.sel.has(it.name) ? 'background:rgba(0,212,255,0.18);' : ''));
                row.draggable = true;
                const left = el('div', 'display:flex;gap:8px;align-items:center;overflow:hidden;');
                left.appendChild(el('span', '', ICON[kindOf(it.name, it.type)] || '📃'));
                left.appendChild(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', it.name));
                row.appendChild(left);
                row.appendChild(el('span', 'color:#666;font-size:11px;flex:none;', it.type === 'folder' ? '' : String(it.size)));
                row.onmouseover = () => { if (!this.p2.sel.has(it.name)) row.style.background = 'rgba(255,255,255,0.04)'; };
                row.onmouseout = () => { if (!this.p2.sel.has(it.name)) row.style.background = 'transparent'; };
                row.onclick = (e) => {
                    if (e.ctrlKey || e.metaKey) { if (this.p2.sel.has(it.name)) this.p2.sel.delete(it.name); else this.p2.sel.add(it.name); renderExplorer(); return; }
                    this.p2.sel.clear();
                    if (it.type === 'folder') this._p2Go(path.concat(it.name)); else this._openFromP2(it.name);
                };
                row.addEventListener('dragstart', (e) => {
                    const names = (this.p2.sel.has(it.name) && this.p2.sel.size > 1) ? Array.from(this.p2.sel) : [it.name];
                    try { e.dataTransfer.setData('application/x-berkeos-pane2', JSON.stringify({ path: path.slice(), names })); e.dataTransfer.setData('text/plain', names.join(', ')); } catch (err) {}
                    e.dataTransfer.effectAllowed = 'copyMove';
                });
                list.appendChild(row);
            });
            list.addEventListener('dragover', (e) => { if ((e.dataTransfer.types || []).includes('application/x-berkeos-items')) { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = e.ctrlKey ? 'copy' : 'move'; } });
            list.addEventListener('drop', (e) => {
                if (!(e.dataTransfer.types || []).includes('application/x-berkeos-items')) return;
                e.preventDefault(); e.stopPropagation();
                let p; try { p = JSON.parse(e.dataTransfer.getData('application/x-berkeos-items')); } catch (err) { return; }
                this.transfer(VirtualFS.currentPath.slice(), p.names || [], dir, e.ctrlKey ? 'copy' : 'move');
            });
            pane.appendChild(head); pane.appendChild(bar); pane.appendChild(list);
            return pane;
        },

        afterRender: function () {
            const w = win(); if (!w) return;
            const drop = w.querySelector('#explorer-drop-target');
            if (!drop) return;
            const at = ExplorerTabs.getActive();
            if (this.mode) {
                const stale = (at ? at.id : null) !== this.mode.tabId ||
                    (this.mode.type === 'zip' && VirtualFS.currentPath.join('/') !== this.mode.dirPath.join('/'));
                if (stale) this.mode = null;
            }
            this.decorateToolbar(w);
            this.injectSidebar(drop);
            if (this.mode && this.mode.type === 'zip') this.renderZip(w, drop);
            else if (this.mode && this.mode.type === 'smart') this.renderSmart(w, drop);
            else if (this.dual) this.injectPane2(drop);
        },
        decorateToolbar: function (w) {
            const box = w.querySelector('#explorer-search-box');
            if (!box || !box.parentElement) return;
            const glassBar = box.closest('.exg-bar, .exg-homehead');
            if (glassBar) {
                if (glassBar.querySelector('#ee-dual-btn')) return;
                const g = el('button', '', '');
                g.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/></svg>';
                g.className = 'exg-ib' + (this.dual ? ' on' : '');
                g.id = 'ee-dual-btn';
                g.title = tl('l.explorer_extras.dual_pane');
                g.onclick = () => this.toggleDual();
                glassBar.insertBefore(g, box.closest('.exg-search') || null);
                return;
            }
            if (box.parentElement.querySelector('#ee-dual-btn')) return;
            const b = el('button', BTN + (this.dual ? 'background:rgba(0,212,255,0.2);color:#00D4FF;' : ''), '⫼');
            b.id = 'ee-dual-btn';
            b.title = tl('l.explorer_extras.dual_pane');
            b.onclick = () => this.toggleDual();
            box.parentElement.appendChild(b);
        },
        injectSidebar: function (drop) {
            const side = drop.previousElementSibling;
            if (!side || side.querySelector('#ee-smart-block')) return;
            const blk = el('div', 'border-top:1px solid rgba(255,255,255,0.04);margin-top:8px;');
            blk.id = 'ee-smart-block';
            blk.appendChild(el('div', 'color:#888;font-size:11px;padding:8px 8px 4px;text-transform:uppercase;letter-spacing:0.5px;', '🧠 ' + tl('l.explorer_extras.smart_folders')));
            this.allSmart().forEach(def => {
                const active = this.mode && this.mode.type === 'smart' && this.mode.id === def.id;
                const row = el('div', 'padding:5px 8px;border-radius:6px;cursor:pointer;color:' + (active ? '#00D4FF' : '#ccc') + ';font-size:13px;display:flex;align-items:center;gap:6px;' + (active ? 'background:rgba(0,212,255,0.12);' : ''));
                row.appendChild(el('span', 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', def.name));
                if (!def.builtin) {
                    const x = el('span', 'opacity:0.5;font-size:11px;', '✕'); x.title = tl('l.explorer_extras.delete');
                    x.onclick = (e) => { e.stopPropagation(); this.deleteSmart(def.id); };
                    row.appendChild(x);
                }
                row.onclick = () => this.openSmart(def.id);
                row.onmouseover = () => { if (!active) row.style.background = 'rgba(255,255,255,0.04)'; };
                row.onmouseout = () => { if (!active) row.style.background = 'transparent'; };
                blk.appendChild(row);
            });
            const add = el('div', 'padding:5px 8px;border-radius:6px;cursor:pointer;color:#9fb4c8;font-size:12.5px;', '＋ ' + tl('l.explorer_extras.new_smart_folder_2'));
            add.onclick = () => this.openEditor();
            blk.appendChild(add);
            side.appendChild(blk);
        },
        injectPane2: function (drop) {
            if (!drop.parentElement || drop.parentElement.querySelector('#explorer-pane2')) return;
            drop.style.flex = '1'; drop.style.minWidth = '0';
            drop.parentElement.insertBefore(this.buildPane2(), drop.nextSibling);
            if (!drop._eeDnd) {
                drop._eeDnd = true;
                drop.addEventListener('dragover', (e) => { if ((e.dataTransfer.types || []).includes('application/x-berkeos-pane2')) { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = e.ctrlKey ? 'copy' : 'move'; } }, true);
                drop.addEventListener('drop', (e) => {
                    if (!(e.dataTransfer.types || []).includes('application/x-berkeos-pane2')) return;
                    e.preventDefault(); e.stopPropagation();
                    let p; try { p = JSON.parse(e.dataTransfer.getData('application/x-berkeos-pane2')); } catch (err) { return; }
                    this.transfer(p.path || [], p.names || [], VirtualFS.getCurrentDir(), e.ctrlKey ? 'copy' : 'move');
                }, true);
            }
        },
        renderSmart: function (w, drop) {
            const m = this.mode;
            const pth = w.querySelector('#explorer-path'); if (pth) pth.value = m.def.name.replace(/^\S+\s/, '🧠 ');
            drop.innerHTML = '';
            drop.removeAttribute('oncontextmenu');
            drop.appendChild(el('div', 'color:#8a99a8;font-size:12px;padding:4px 8px 10px;', this.describe(m.def) + ' — ' + m.results.length + tl('l.explorer_extras.result_s') + (m.results.length >= 500 ? ' (500+)' : '')));
            if (!m.results.length) { drop.appendChild(el('div', 'color:#666;text-align:center;padding:40px;', tl('l.explorer_extras.no_results'))); return; }
            m.results.forEach((r, i) => {
                const row = el('div', 'padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;flex-direction:column;gap:2px;');
                const top = el('div', 'display:flex;gap:8px;align-items:center;justify-content:space-between;');
                const nm = el('div', 'display:flex;gap:8px;align-items:center;overflow:hidden;');
                nm.appendChild(el('span', '', ICON[kindOf(r.name, r.type)] || '📃'));
                nm.appendChild(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', r.name));
                top.appendChild(nm); top.appendChild(el('span', 'color:#666;font-size:11px;flex:none;', r.type === 'folder' ? '' : String(r.size)));
                row.appendChild(top);
                row.appendChild(el('div', 'color:#666;font-size:11px;padding-left:26px;', r.pathString));
                row.onmouseover = () => { row.style.background = 'rgba(255,255,255,0.04)'; };
                row.onmouseout = () => { row.style.background = 'transparent'; };
                row.onclick = () => this.smartClick(i);
                drop.appendChild(row);
            });
        },
        renderZip: function (w, drop) {
            const m = this.mode;
            const pth = w.querySelector('#explorer-path');
            if (pth) pth.value = pathStr(m.dirPath).replace(/\\*$/, '\\') + m.name + (m.inner.length ? '\\' + m.inner.join('\\') : '');
            drop.innerHTML = '';
            drop.removeAttribute('oncontextmenu');
            const bar = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:4px 8px 10px;');
            bar.appendChild(el('span', 'color:#9fb4c8;font-size:12.5px;flex:1;min-width:120px;', '🗜️ ' + m.name));
            const b1 = el('button', BTN, '📤 ' + tl('l.explorer_extras.extract_all')); b1.onclick = () => this.zipExtractAll();
            const b2 = el('button', BTN, '🗂️ ' + tl('l.explorer_extras.open_in_archive_manager')); b2.onclick = () => this.zipInArchiveManager();
            const b3 = el('button', BTN, '✖ ' + tl('l.explorer_extras.leave_zip')); b3.onclick = () => { this.exitModes(); renderExplorer(); };
            bar.appendChild(b1); bar.appendChild(b2); bar.appendChild(b3);
            drop.appendChild(bar);
            const mkRow = (icon, name, size, fn) => {
                const row = el('div', 'padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;justify-content:space-between;gap:8px;');
                const l = el('div', 'display:flex;gap:8px;align-items:center;overflow:hidden;');
                l.appendChild(el('span', '', icon)); l.appendChild(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', name));
                row.appendChild(l); row.appendChild(el('span', 'color:#666;font-size:11px;flex:none;', size || ''));
                row.onmouseover = () => { row.style.background = 'rgba(255,255,255,0.04)'; };
                row.onmouseout = () => { row.style.background = 'transparent'; };
                row.onclick = fn;
                drop.appendChild(row);
            };
            if (m.inner.length) mkRow('⬆', '..', '', () => this.zipUp());
            const ls = this.zipListing();
            ls.folders.forEach(f => mkRow('📁', f, '', () => { m.inner.push(f); renderExplorer(); }));
            ls.files.forEach(([name, info]) => mkRow(ICON[kindOf(name, 'file')] || '📃', name, info.size, () => this.zipOpenEntry(info.path)));
            if (!ls.folders.length && !ls.files.length) drop.appendChild(el('div', 'color:#666;text-align:center;padding:40px;', tl('l.explorer_extras.this_folder_is_empty')));
        }
    };
    window.ExplorerExtras = EE;

    const origRender = window.renderExplorer;
    window.renderExplorer = function () {
        const r = origRender.apply(this, arguments);
        try { EE.afterRender(); } catch (e) { console.error('Explorer ekleri:', e); }
        return r;
    };

    EE._origOpen = window.explorerOpenFile;
    window.explorerOpenFile = function (filename) {
        try {
            if (/\.zip$/i.test(filename) && typeof JSZip !== 'undefined' && typeof ArchiveManager !== 'undefined' &&
                !(typeof FileAssociations !== 'undefined' && FileAssociations.overrides && FileAssociations.overrides.zip)) {
                const dir = VirtualFS.getCurrentDir(), f = dir && dir.children && dir.children[filename];
                if (f && f.type === 'file' && /^data:[^,]*;base64,/.test(f.content || '')) { EE.mountZip(filename, f.content); return; }
            }
        } catch (e) {  }
        return EE._origOpen.apply(this, arguments);
    };

    ['explorerCd', 'explorerQuickAccess', 'explorerBack', 'explorerForward', 'explorerOpenTrash'].forEach(n => {
        const o = window[n];
        if (typeof o !== 'function') return;
        window[n] = function () { EE.exitModes(); return o.apply(this, arguments); };
    });
    const origUp = window.explorerUp;
    if (typeof origUp === 'function') {
        window.explorerUp = function () {
            if (EE.mode && EE.mode.type === 'zip') { EE.zipUp(); return; }
            EE.exitModes();
            return origUp.apply(this, arguments);
        };
    }
})();
