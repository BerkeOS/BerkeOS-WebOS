
const FileTags = {
    MAX_TAGS: 20, MAX_LEN: 32,

    normalize: function(raw) {
        return String(raw || '').replace(/^#+/, '').replace(/[^\p{L}\p{N}_\-. ]/gu, '').trim().replace(/\s+/g, '-').slice(0, this.MAX_LEN);
    },
    parseList: function(text) {
        const seen = new Set(), out = [];
        String(text || '').split(/[,;\n#]+/).forEach(x => { const t = this.normalize(x); if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); } });
        return out;
    },
    nodeAt: function(dirPath, name) {
        let n = VirtualFS.root;
        for (const s of (dirPath || [])) { n = n && n.children && n.children[s]; }
        return (n && n.children && n.children[name]) || null;
    },
    get: function(dirPath, name) { const n = this.nodeAt(dirPath, name); return (n && Array.isArray(n.tags)) ? n.tags : []; },
    set: function(dirPath, name, tags) {
        const n = this.nodeAt(dirPath, name);
        if (!n) return false;
        const clean = this.parseList(tags.join(',')).slice(0, this.MAX_TAGS);
        if (clean.length) n.tags = clean; else delete n.tags;
        return true;
    },
    all: function() {
        const counts = {};
        const walk = (node) => {
            if (!node || node.type !== 'folder' || !node.children) return;
            Object.values(node.children).forEach(c => {
                if (c && Array.isArray(c.tags)) c.tags.forEach(t => { counts[t] = (counts[t] || 0) + 1; });
                if (c && c.type === 'folder') walk(c);
            });
        };
        walk(VirtualFS.root);
        return counts;
    },
    search: function(query) {
        const wanted = String(query || '').split(/[\s,;#]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
        const results = [];
        const walk = (node, dirPath) => {
            if (!node || node.type !== 'folder' || !node.children) return;
            for (const [name, child] of Object.entries(node.children)) {
                if (child && Array.isArray(child.tags) && child.tags.length) {
                    const have = child.tags.map(t => t.toLowerCase());
                    if (wanted.every(w => have.some(h => h === w || h.startsWith(w)))) {
                        results.push({ name, type: child.type, dirPath: dirPath.slice(), pathString: 'C:\\BerkeOS\\' + dirPath.join('\\'), tags: child.tags });
                    }
                }
                if (child && child.type === 'folder') walk(child, dirPath.concat(name));
            }
        };
        walk(VirtualFS.root, []);
        return results.slice(0, 200);
    },
    color: function(tag) {
        let h = 0; for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) % 360;
        return `hsl(${h},70%,72%)`;
    }
};
window.FileTags = FileTags;

const LiteFiles = {
    TEXT_LIMIT: 12000,

    targets: function(filename) {
        try {
            ExplorerSelection.sync();
            if (filename && ExplorerSelection.names.size > 1 && ExplorerSelection.has(filename)) return Array.from(ExplorerSelection.names);
        } catch (e) {}
        return filename ? [filename] : [];
    },
    _menuClose: function() { const m = document.getElementById('explorer-context-menu'); if (m) m.classList.remove('active'); this._closeSub(); },
    _closeSub: function() { const s = document.getElementById('lite-ai-submenu'); if (s) { if (s._off) s._off(); s.remove(); } },

    contextItems: function(filename, type) {
        const enc = encodeURIComponent(filename);
        const ext = filename.split('.').pop().toLowerCase();
        const ARROW = '<svg class="sub-arrow" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
        const item = (act, icon, label, extra) => `<div class="item" onclick="LiteFiles.act('${act}', decodeURIComponent('${enc}'), event)"><span class="icon" data-icon="${icon}"></span> ${label}${extra || ''}</div>`;
        let h = '<div class="divider"></div>';
        h += item('tags', 'tag', tl('l.file_tags.tags_2'));
        h += item('ai', 'brain', tl('l.file_tags.ai_actions'), ARROW);
        h += item('drop', 'wifi', tl('l.file_tags.send_with_berkedrop'));
        if (type !== 'folder' && ['html', 'htm', 'svg', 'js', 'bko'].includes(ext)) h += item('sandbox', 'flask', tl('l.file_tags.open_in_sandbox'));
        return h;
    },
    chips: function(item) {
        try {
            const dir = VirtualFS.getCurrentDir();
            const n = dir && dir.children && dir.children[item.name];
            if (!n || !Array.isArray(n.tags) || !n.tags.length) return '';
            return '<span class="lite-tagrow">' + n.tags.slice(0, 4).map(t => `<span class="lite-tag" style="color:${FileTags.color(t)}" title="tag:${LiteUI.esc(t)}">#${LiteUI.esc(t)}</span>`).join('') + (n.tags.length > 4 ? `<span class="lite-tag">+${n.tags.length - 4}</span>` : '') + '</span>';
        } catch (e) { return ''; }
    },

    act: function(action, filename, ev) {
        if (action === 'ai') { this.showAIMenu(filename, ev); return; }
        this._menuClose();
        const names = this.targets(filename);
        switch (action) {
            case 'tags': this.tagDialog(names); break;
            case 'drop': {
                if (typeof AirDrop === 'undefined') break;
                AirDrop.open();
                setTimeout(() => names.forEach(n => { try { AirDrop.sendVfsItem(VirtualFS.currentPath.slice(), n); } catch (e) { console.warn(e); } }), 250);
                break;
            }
            case 'sandbox': if (typeof Sandbox !== 'undefined') Sandbox.openFromVfs(VirtualFS.currentPath.slice(), filename); break;
        }
    },

    tagDialog: function(names) {
        if (!names.length) return;
        const dirPath = VirtualFS.currentPath.slice();
        const current = new Set(names.length === 1 ? FileTags.get(dirPath, names[0]) : []);
        const known = Object.keys(FileTags.all());
        const ov = document.createElement('div');
        ov.className = 'lite-modal-ov';
        const draw = () => {
            ov.innerHTML = `<div class="lite-modal" style="width:min(440px,92vw)">
                <div class="lite-modal-title">🏷️ ${tl('l.file_tags.tags')} — ${names.length === 1 ? LiteUI.esc(names[0]) : names.length + ' ' + tl('l.file_tags.items')}</div>
                ${names.length > 1 ? `<div class="lite-modal-msg">${tl('l.file_tags.tags_you_add_are_added_to_all_select')}</div>` : ''}
                <div id="lt-cur">${[...current].map(t => `<span class="lite-tag big" style="color:${FileTags.color(t)}" data-rm="${LiteUI.esc(t)}">#${LiteUI.esc(t)} ✕</span>`).join('') || `<span class="lite-modal-msg">${tl('l.file_tags.no_tags')}</span>`}</div>
                <input class="lite-input" id="lt-in" placeholder="${tl('l.file_tags.add_tags_comma_separated_e_g_coding')}">
                <div id="lt-sug">${known.filter(k => !current.has(k)).slice(0, 12).map(t => `<span class="lite-tag big sug" style="color:${FileTags.color(t)}" data-add="${LiteUI.esc(t)}">+ #${LiteUI.esc(t)}</span>`).join('')}</div>
                <div class="lite-modal-btns"><button class="lite-btn" data-x="cancel">${tl('l.berkestudio.cancel')}</button><button class="lite-btn primary" data-x="ok">${tl('l.kanban.save')}</button></div></div>`;
            ov.querySelector('#lt-in').focus();
        };
        draw();
        const commit = () => {
            const typed = FileTags.parseList(ov.querySelector('#lt-in').value);
            typed.forEach(t => current.add(t));
            if (typeof VirtualFS._canWrite === 'function' && !VirtualFS._canWrite()) { LiteUI.notify('🏷️', tl('l.file_tags.no_write_permission_here'), '🔒', true); return; }
            names.forEach(n => {
                const merged = names.length === 1 ? [...current] : [...new Set([...FileTags.get(dirPath, n), ...current])];
                FileTags.set(dirPath, n, merged);
            });
            VirtualFS.scheduleSave && VirtualFS.scheduleSave();
            if (typeof renderExplorer === 'function' && document.querySelector('.window[data-app="explorer"]')) renderExplorer();
        };
        ov.addEventListener('click', e => {
            const rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]'), x = e.target.closest('[data-x]');
            if (rm) { current.delete(rm.dataset.rm); const v = ov.querySelector('#lt-in').value; draw(); ov.querySelector('#lt-in').value = v; }
            else if (add) { current.add(add.dataset.add); const v = ov.querySelector('#lt-in').value; draw(); ov.querySelector('#lt-in').value = v; }
            else if (x) { if (x.dataset.x === 'ok') commit(); ov.remove(); }
            else if (e.target === ov) ov.remove();
        });
        ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); if (e.key === 'Enter') { commit(); ov.remove(); } });
        document.body.appendChild(ov);
        ov.querySelector('#lt-in').focus();
    },

    aiActions: function() {
        return [
            ['summarize', 'fileText', tl('l.file_tags.summarize')],
            ['explain', 'bulb', tl('l.file_tags.explain')],
            ['analyze', 'flask', tl('l.file_tags.analyze_file')],
            ['bugs', 'bug', tl('l.file_tags.find_code_errors')],
            ['rename', 'edit', tl('l.file_tags.suggest_a_name')],
            ['categorize', 'folder', tl('l.file_tags.categorize')]
        ];
    },
    showAIMenu: function(filename, ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        this._closeSub();
        const row = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
        const enc = encodeURIComponent(filename);
        const m = document.createElement('div');
        m.id = 'lite-ai-submenu';
        m.innerHTML = this.aiActions().map(([id, ic, lb]) => `<div class="item" onclick="LiteFiles.runAI('${id}', decodeURIComponent('${enc}'))"><span class="icon" data-icon="${ic}"></span> ${lb}</div>`).join('');
        m.style.cssText = 'position:fixed;z-index:100001;left:0;top:0;visibility:hidden;';
        m.addEventListener('click', e => e.stopPropagation());
        document.body.appendChild(m);
        try { IconSettings.applyAll(m); } catch (e) {}

        const base = document.getElementById('explorer-context-menu');
        const br = base && base.classList.contains('active') ? base.getBoundingClientRect() : null;
        const cx = (ev && ev.clientX) || 200, cy = (ev && ev.clientY) || 200;
        const R = br || { left: cx, right: cx, top: cy };
        const w = m.offsetWidth, h = m.offsetHeight, pad = 8;
        let left = R.right + 4;
        if (left + w > window.innerWidth - pad) left = Math.max(pad, R.left - w - 4);
        let top = (row ? row.top - 6 : R.top);
        top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));
        m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.visibility = 'visible';

        const onDoc = (e) => {
            if (e.type === 'keydown') { if (e.key !== 'Escape') return; }
            else if (e.type !== 'resize' && m.contains(e.target)) return;
            LiteFiles._closeSub();
        };
        const evs = ['mousedown', 'contextmenu', 'keydown', 'wheel'];
        evs.forEach(t => document.addEventListener(t, onDoc, true));
        window.addEventListener('resize', onDoc);
        m._off = () => { evs.forEach(t => document.removeEventListener(t, onDoc, true)); window.removeEventListener('resize', onDoc); };
    },
    _readNode: function(dirPath, name) {
        const n = FileTags.nodeAt(dirPath, name);
        if (!n) return null;
        if (n.type === 'folder') return { folder: true, names: Object.keys(n.children || {}) };
        const c = n.content;
        if (typeof c !== 'string') return { binary: true };
        if (c.startsWith('data:') && !/^data:(text|application\/(json|javascript|xml))/.test(c)) return { binary: true };
        return { text: c.length > this.TEXT_LIMIT ? c.slice(0, this.TEXT_LIMIT) + '\n…[' + tl('l.file_tags.truncated') + ']' : c, truncated: c.length > this.TEXT_LIMIT };
    },
    buildPrompt: function(action, dirPath, names) {
        if (action === 'categorize') {
            let listing = '';
            names.forEach(nm => {
                const d = this._readNode(dirPath, nm);
                const ext = nm.includes('.') ? nm.split('.').pop() : '';
                if (d && d.folder) listing += `📁 ${nm} (${d.names.length} ${tl('l.file_tags.items')})\n`;
                else if (d && d.text) listing += `📄 ${nm}\n   ${d.text.slice(0, 160).replace(/\s+/g, ' ')}\n`;
                else listing += `📄 ${nm} (${ext || 'binary'})\n`;
            });
            return tl('l.file_tags.sort_the_following_files_into_meaningful', { listing });
        }
        const nm = names[0];
        const d = this._readNode(dirPath, nm);
        if (!d) return null;
        if (d.folder) {
            const list = d.names.join(', ') || '—';
            return tl('l.file_tags.contents_of_the_folder_nm_list_summarize', { nm, list });
        }
        if (d.binary) {
            if (action === 'rename') return tl('l.file_tags.suggest_5_better_names_for_the_file_nm_b', { nm });
            return { error: tl('l.file_tags.nm_is_a_binary_file_its_content_cannot_b', { nm }) };
        }
        const fence = '```';
        const body = `${fence}\n${d.text}\n${fence}`;
        const P = {
            summarize: tl('l.file_tags.summarize_the_file_nm_briefly_bullet_poi', { nm }),
            explain: tl('l.file_tags.explain_in_plain_language_what_the_file', { nm }),
            analyze: tl('l.file_tags.analyze_the_file_nm_its_purpose_structur', { nm }),
            bugs: tl('l.file_tags.find_possible_bugs_security_issues_and_b', { nm }),
            rename: tl('l.file_tags.looking_at_the_content_of_nm_suggest_5_m', { nm })
        };
        return (P[action] || P.summarize) + '\n\n' + body;
    },
    runAI: function(action, filename) {
        this._menuClose();
        const names = this.targets(filename);
        const dirPath = VirtualFS.currentPath.slice();
        if (action === 'rename' && names.length === 1 && window.Lite7 && Lite7.suggestName) {
            const n = FileTags.nodeAt(dirPath, names[0]);
            if (n && n.type !== 'folder') { Lite7.suggestName(names[0]); return; }
        }
        if (action === 'categorize' && names.length < 2) {
            const n = FileTags.nodeAt(dirPath, filename);
            if (n && n.type === 'folder') { const inner = Object.keys(n.children || {}); this._askPrompt('categorize', dirPath.concat(filename), inner); return; }
            const dir = VirtualFS.getCurrentDir();
            this._askPrompt('categorize', dirPath, Object.keys((dir && dir.children) || {}));
            return;
        }
        this._askPrompt(action, dirPath, names);
    },
    _askPrompt: function(action, dirPath, names) {
        const prompt = this.buildPrompt(action, dirPath, names);
        if (!prompt) return;
        if (typeof prompt === 'object' && prompt.error) { LiteUI.notify('🧠', prompt.error, '⚠️'); return; }
        if (!LiteUI.askAI(prompt)) LiteUI.notify('🧠', tl('l.file_tags.could_not_open_berkeai'), '⚠️');
    }
};
window.LiteFiles = LiteFiles;
