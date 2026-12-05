(function () {
    'use strict';

    function h(tag, attrs, kids) {
        const e = document.createElement(tag);
        if (attrs) for (const k in attrs) {
            const v = attrs[k]; if (v == null || v === false) continue;
            if (k === 'text') e.textContent = v;
            else if (k === 'class') e.className = v;
            else e.setAttribute(k, v === true ? '' : v);
        }
        (kids || []).forEach(c => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }
    function safeLink(u) { return /^(https?:\/\/|mailto:)/i.test(u.trim()) ? u.trim() : null; }
    function safeImg(u) { return /^(https:\/\/|data:image\/(png|jpe?g|gif|webp|bmp);base64,|blob:)/i.test(u.trim()) ? u.trim() : null; }

    const INLINE = /(\\[\\`*_{}\[\]()#+\-.!~|>])|(`+)([^`]|[^`][\s\S]*?[^`])\2(?!`)|(!\[([^\]\n]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\))|(\[([^\]\n]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\))|(\*\*|(?<!\w)__)(?=\S)([\s\S]*?\S)\12|(~~)(?=\S)([\s\S]*?\S)\14|(\*|(?<!\w)_)(?=\S)([\s\S]*?\S)\16|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

    function inline(text, parent) {
        let last = 0, m;
        const re = new RegExp(INLINE.source, 'g');
        while ((m = re.exec(text)) !== null) {
            if (m.index > last) parent.append(text.slice(last, m.index));
            const und = (m[12] === '__') ? 2 : (m[16] === '_') ? 1 : 0;
            if (und && /\w/.test(text.charAt(m.index + m[0].length))) {
                parent.append(text.slice(m.index, m.index + und));
                last = m.index + und; re.lastIndex = last; continue;
            }
            if (m[1]) parent.append(m[1].slice(1));
            else if (m[2]) parent.append(h('code', { text: m[3].trim() }));
            else if (m[4]) {
                const src = safeImg(m[6]);
                parent.append(src ? h('img', { src: src, alt: m[5], title: m[7] || null, loading: 'lazy' }) : (m[5] || ''));
            } else if (m[8]) {
                const href = safeLink(m[10]);
                const a = href ? h('a', { href: href, target: '_blank', rel: 'noopener noreferrer', title: m[11] || null }) : h('span');
                inline(m[9], a); parent.append(a);
            } else if (m[12]) { const e = h('strong'); inline(m[13], e); parent.append(e); }
            else if (m[14]) { const e = h('del'); inline(m[15], e); parent.append(e); }
            else if (m[16]) { const e = h('em'); inline(m[17], e); parent.append(e); }
            else if (m[18]) parent.append(h('a', { href: m[18], target: '_blank', rel: 'noopener noreferrer', text: m[18] }));
            last = m.index + m[0].length;
        }
        if (last < text.length) parent.append(text.slice(last));
    }
    const RE_FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
    const RE_HEAD = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
    const RE_HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
    const RE_QUOTE = /^\s{0,3}>\s?(.*)$/;
    const RE_LI = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
    const RE_TSEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
    const isBlockStart = l => RE_FENCE.test(l) || RE_HEAD.test(l) || RE_HR.test(l) || RE_QUOTE.test(l) || RE_LI.test(l);

    function indentOf(s) { return s.replace(/\t/g, '    ').length; }

    function renderBlocks(lines, host, baseLine, depth) {
        let i = 0;
        while (i < lines.length) {
            const line = lines[i];
            if (!line.trim()) { i++; continue; }
            if (depth > 12) { host.append(h('p', { text: line })); i++; continue; }

            let m = RE_FENCE.exec(line);
            if (m) {
                const fence = m[1], buf = []; i++;
                while (i < lines.length && !(lines[i].trim().startsWith(fence) && /^\s*[`~]+\s*$/.test(lines[i]))) { buf.push(lines[i]); i++; }
                if (i < lines.length) i++;
                const code = h('code', { text: buf.join('\n') });
                const pre = h('pre', { 'data-lang': m[2] || null }, [code]);
                host.append(pre); continue;
            }
            if ((m = RE_HEAD.exec(line))) {
                const e = h('h' + m[1].length); inline(m[2], e); host.append(e); i++; continue;
            }
            if (RE_HR.test(line)) { host.append(h('hr')); i++; continue; }

            if (RE_QUOTE.test(line)) {
                const buf = [], start = i;
                while (i < lines.length && RE_QUOTE.test(lines[i])) { buf.push(RE_QUOTE.exec(lines[i])[1]); i++; }
                const bq = h('blockquote'); renderBlocks(buf, bq, baseLine + start, depth + 1); host.append(bq); continue;
            }

            if (line.includes('|') && i + 1 < lines.length && RE_TSEP.test(lines[i + 1]) && lines[i + 1].includes('-') && lines[i + 1].includes('|')) {
                const split = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(s => s.trim().replace(/\\\|/g, '|'));
                const head = split(line);
                const al = split(lines[i + 1]).map(s => /^:-+:$/.test(s) ? 'center' : /^-+:$/.test(s) ? 'right' : /^:-+$/.test(s) ? 'left' : null);
                i += 2;
                const tb = h('tbody');
                while (i < lines.length && lines[i].trim() && lines[i].includes('|') && !RE_HEAD.test(lines[i])) {
                    const tr = h('tr');
                    split(lines[i]).forEach((c, ci) => { const td = h('td', { style: al[ci] ? 'text-align:' + al[ci] : null }); inline(c, td); tr.append(td); });
                    tb.append(tr); i++;
                }
                const th = h('tr'); head.forEach((c, ci) => { const e = h('th', { style: al[ci] ? 'text-align:' + al[ci] : null }); inline(c, e); th.append(e); });
                host.append(h('div', { class: 'md-tbl' }, [h('table', null, [h('thead', null, [th]), tb])]));
                continue;
            }

            if (RE_LI.test(line)) {
                const stack = [];
                let rootEl = null;
                while (i < lines.length) {
                    const mm = RE_LI.exec(lines[i]);
                    if (!mm) {
                        if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && stack.length && !isBlockStart(lines[i].trim())) {
                            const lastLi = stack[stack.length - 1].el.lastElementChild;
                            if (lastLi) { lastLi.append(h('br')); inline(lines[i].trim(), lastLi); i++; continue; }
                        }
                        break;
                    }
                    const ind = indentOf(mm[1]);
                    const ordered = /\d/.test(mm[2]);
                    while (stack.length && ind < stack[stack.length - 1].indent) stack.pop();
                    let top = stack[stack.length - 1];
                    if (top && ind === top.indent && ordered !== top.ordered) {
                        if (stack.length === 1) break;
                        stack.pop(); top = stack[stack.length - 1];
                    }
                    if (!top || ind > top.indent) {
                        const listEl = h(ordered ? 'ol' : 'ul');
                        if (top) {
                            const parentLi = top.el.lastElementChild;
                            (parentLi || top.el).append(listEl);
                        } else rootEl = listEl;
                        top = { indent: ind, el: listEl, ordered: ordered };
                        stack.push(top);
                    }
                    const li = h('li');
                    let content = mm[3];
                    const tk = /^\[( |x|X)\]\s+(.*)$/.exec(content);
                    if (tk) {
                        const cb = h('input', { type: 'checkbox', 'data-line': String(baseLine + i) });
                        if (tk[1] !== ' ') cb.checked = true;
                        li.className = 'md-task'; li.append(cb, ' ');
                        content = tk[2];
                    }
                    inline(content, li);
                    top.el.append(li);
                    i++;
                }
                host.append(rootEl); continue;
            }

            const buf = [line]; i++;
            while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i]) &&
                !(lines[i].includes('|') && i + 1 < lines.length && RE_TSEP.test(lines[i + 1]))) { buf.push(lines[i]); i++; }
            const p = h('p');
            buf.forEach((l, idx) => { if (idx) p.append(h('br')); inline(l.replace(/\s+$/, ''), p); });
            host.append(p);
        }
    }

    function renderMarkdown(src, host) {
        host.textContent = '';
        const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
        renderBlocks(lines, host, 0, 0);
    }

    const CSS = `
    .mdx{display:flex;flex-direction:column;height:100%;color:#e8eaf0;font-size:13px;}
    .mdx-bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);}
    .mdx-bar button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:6px;padding:4px 9px;font-size:12.5px;cursor:pointer;min-width:30px;}
    .mdx-bar button:hover{background:rgba(255,255,255,.16);}
    .mdx-bar button.on{background:rgba(0,212,255,.25);border-color:rgba(0,212,255,.5);}
    .mdx-bar .sp{flex:1;}
    .mdx-bar .nm{font-size:12px;opacity:.75;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .mdx-main{flex:1;display:flex;min-height:0;}
    .mdx-main.edit .mdx-prev{display:none;} .mdx-main.view .mdx-ed{display:none;}
    .mdx-ed{flex:1;min-width:0;width:50%;resize:none;border:0;outline:0;padding:14px;background:rgba(0,0,0,.25);color:#e8eaf0;font:13px/1.55 Consolas,'Courier New',monospace;tab-size:4;}
    .mdx-main.split .mdx-ed{border-right:1px solid rgba(255,255,255,.1);}
    .mdx-prev{flex:1;min-width:0;width:50%;overflow:auto;padding:14px 20px;line-height:1.65;font-size:14px;word-wrap:break-word;}
    .mdx-prev h1,.mdx-prev h2{border-bottom:1px solid rgba(255,255,255,.15);padding-bottom:.25em;}
    .mdx-prev h1{font-size:1.9em;margin:.4em 0 .6em;} .mdx-prev h2{font-size:1.5em;margin:1em 0 .5em;} .mdx-prev h3{font-size:1.25em;margin:1em 0 .4em;}
    .mdx-prev h4,.mdx-prev h5,.mdx-prev h6{margin:1em 0 .4em;}
    .mdx-prev p{margin:.6em 0;} .mdx-prev ul,.mdx-prev ol{padding-left:1.6em;margin:.5em 0;}
    .mdx-prev li.md-task{list-style:none;margin-left:-1.3em;} .mdx-prev li.md-task input{margin-right:4px;cursor:pointer;}
    .mdx-prev a{color:#5ac8fa;} .mdx-prev hr{border:0;border-top:1px solid rgba(255,255,255,.2);margin:1.2em 0;}
    .mdx-prev code{background:rgba(255,255,255,.1);padding:1px 5px;border-radius:4px;font-family:Consolas,'Courier New',monospace;font-size:.9em;}
    .mdx-prev pre{background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.1);padding:12px;border-radius:8px;overflow:auto;position:relative;}
    .mdx-prev pre code{background:none;padding:0;} .mdx-prev pre[data-lang]::before{content:attr(data-lang);position:absolute;top:3px;right:8px;font-size:11px;opacity:.5;}
    .mdx-prev blockquote{margin:.6em 0;padding:.1em 1em;border-left:4px solid rgba(0,212,255,.5);background:rgba(255,255,255,.04);}
    .mdx-prev img{max-width:100%;border-radius:6px;} .mdx-prev .md-tbl{overflow:auto;}
    .mdx-prev table{border-collapse:collapse;margin:.6em 0;} .mdx-prev th,.mdx-prev td{border:1px solid rgba(255,255,255,.2);padding:5px 10px;} .mdx-prev th{background:rgba(255,255,255,.08);}
    .mdx-stat{padding:3px 10px;font-size:11.5px;opacity:.7;border-top:1px solid rgba(255,255,255,.1);display:flex;gap:14px;}
    @media (max-width:640px){.mdx-main.split{flex-direction:column;}.mdx-ed,.mdx-prev{width:100%;}}`;
    function ensureCss() {
        if (document.getElementById('mdx-css')) return;
        const s = document.createElement('style'); s.id = 'mdx-css'; s.textContent = CSS; document.head.appendChild(s);
    }

    const DRAFT_KEY = 'markdown_draft';
    const MarkdownApp = {
        body: null, name: null, folderPath: null, text: '', saved: '', mode: 'split', _t: null,
        ed: null, prev: null,

        render: function (body) {
            ensureCss();
            this.body = body;
            body.textContent = '';
            const root = h('div', { class: 'mdx' });
            const bar = h('div', { class: 'mdx-bar' });
            const btn = (label, title, fn, cls) => {
                const b = h('button', { type: 'button', title: title, text: label, class: cls || null });
                b.addEventListener('click', fn); bar.append(b); return b;
            };
            btn('📄', tl('l.markdown_editor.new'), () => this.newDoc());
            btn('📂', tl('l.markdown_editor.open'), () => this.openDialog());
            btn('💾', tl('l.markdown_editor.save_ctrl_s'), () => this.save());
            bar.append(h('span', { text: '│', style: 'opacity:.3' }));
            btn('B', tl('l.markdown_editor.bold_ctrl_b'), () => this.wrap('**', '**', tl('l.markdown_editor.bold_2')));
            btn('I', tl('l.markdown_editor.italic_ctrl_i'), () => this.wrap('*', '*', tl('l.markdown_editor.italic_2')));
            btn('S', tl('l.markdown_editor.strikethrough'), () => this.wrap('~~', '~~', tl('l.markdown_editor.text')));
            btn('H', tl('l.markdown_editor.heading'), () => this.linePrefix('## '));
            btn('“”', tl('l.markdown_editor.quote'), () => this.linePrefix('> '));
            btn('•', tl('l.markdown_editor.list'), () => this.linePrefix('- '));
            btn('☑', tl('l.markdown_editor.task_list'), () => this.linePrefix('- [ ] '));
            btn('</>', tl('l.markdown_editor.code'), () => this.wrap('`', '`', 'code'));
            btn('🔗', tl('l.markdown_editor.link_2'), () => this.link());
            bar.append(h('span', { class: 'sp' }));
            this.nameEl = h('span', { class: 'nm' }); bar.append(this.nameEl);
            this.btnEdit = btn('✎', tl('l.markdown_editor.edit_only'), () => this.setMode('edit'));
            this.btnSplit = btn('◫', tl('l.markdown_editor.split'), () => this.setMode('split'));
            this.btnView = btn('👁', tl('l.markdown_editor.preview_only'), () => this.setMode('view'));
            btn('⬇ .md', tl('l.markdown_editor.download_md'), () => this.exportMd());
            btn('⬇ .html', tl('l.markdown_editor.download_html'), () => this.exportHtml());

            this.main = h('div', { class: 'mdx-main split' });
            this.ed = h('textarea', { class: 'mdx-ed', spellcheck: 'false', placeholder: tl('l.markdown_editor.title_start_writing_markdown') });
            this.prev = h('div', { class: 'mdx-prev' });
            this.main.append(this.ed, this.prev);
            this.stat = h('div', { class: 'mdx-stat' });
            root.append(bar, this.main, this.stat);
            body.append(root);

            this.ed.addEventListener('input', () => { this.text = this.ed.value; this._schedule(); });
            this.ed.addEventListener('keydown', e => this._key(e));
            this.ed.addEventListener('scroll', () => {
                const a = this.ed, p = this.prev, r = a.scrollTop / Math.max(1, a.scrollHeight - a.clientHeight);
                p.scrollTop = r * (p.scrollHeight - p.clientHeight);
            });
            this.prev.addEventListener('change', e => {
                const cb = e.target;
                if (!(cb && cb.matches && cb.matches('input[type=checkbox][data-line]'))) return;
                const lines = this.text.split('\n'), n = parseInt(cb.getAttribute('data-line'), 10);
                if (lines[n] !== undefined) {
                    lines[n] = lines[n].replace(/\[( |x|X)\]/, cb.checked ? '[x]' : '[ ]');
                    this.text = lines.join('\n'); this.ed.value = this.text; this._schedule(true);
                }
            });

            if (!this.name) {
                const d = LiteStore.get(DRAFT_KEY, null);
                this.text = (d && typeof d.text === 'string') ? d.text : '';
            }
            this.saved = this.name ? this.saved : '';
            this.ed.value = this.text;
            this.setMode(this.mode);
            this.update();
        },

        setMode: function (m) {
            this.mode = m; if (!this.main) return;
            this.main.className = 'mdx-main ' + m;
            this.btnEdit.classList.toggle('on', m === 'edit');
            this.btnSplit.classList.toggle('on', m === 'split');
            this.btnView.classList.toggle('on', m === 'view');
            if (m !== 'edit') this.update();
        },

        _schedule: function (now) {
            clearTimeout(this._t);
            const go = () => { this.update(); if (!this.name) LiteStore.set(DRAFT_KEY, { text: this.text }); else this._autosave(); };
            if (now) go(); else this._t = setTimeout(go, 120);
        },
        _autosave: function () {
            if (this.name && this.folderPath) this._writeBack();
        },

        update: function () {
            if (!this.prev) return;
            if (this.mode !== 'edit') {
                const top = this.prev.scrollTop;
                renderMarkdown(this.text, this.prev);
                this.prev.scrollTop = top;
            }
            const words = (this.text.trim().match(/\S+/g) || []).length;
            this.stat.textContent = '';
            this.stat.append(h('span', { text: words + ' ' + tl('l.markdown_editor.words') }),
                h('span', { text: this.text.length + ' ' + tl('l.markdown_editor.chars') }),
                h('span', { text: this.text.split('\n').length + ' ' + tl('l.markdown_editor.lines') }));
            this.nameEl.textContent = (this.name || tl('l.markdown_editor.untitled')) + (this.text !== this.saved && !this.name ? ' •' : '');
        },

        wrap: function (a, b, ph) {
            const ed = this.ed, s = ed.selectionStart, e = ed.selectionEnd, sel = ed.value.slice(s, e) || ph;
            ed.setRangeText(a + sel + b, s, e, 'end');
            ed.setSelectionRange(s + a.length, s + a.length + sel.length);
            ed.focus(); this.text = ed.value; this._schedule(true);
        },
        linePrefix: function (p) {
            const ed = this.ed, v = ed.value;
            const s = v.lastIndexOf('\n', ed.selectionStart - 1) + 1;
            let e = v.indexOf('\n', ed.selectionEnd); if (e < 0) e = v.length;
            const block = v.slice(s, e).split('\n').map(l => l.startsWith(p) ? l.slice(p.length) : p + l).join('\n');
            ed.setRangeText(block, s, e, 'select');
            ed.focus(); this.text = ed.value; this._schedule(true);
        },
        link: function () {
            const ed = this.ed, s = ed.selectionStart, e = ed.selectionEnd, sel = ed.value.slice(s, e) || tl('l.markdown_editor.link');
            const ins = '[' + sel + '](https://)';
            ed.setRangeText(ins, s, e, 'end');
            ed.setSelectionRange(s + sel.length + 3, s + sel.length + 11);
            ed.focus(); this.text = ed.value; this._schedule(true);
        },
        _key: function (e) {
            const ctrl = e.ctrlKey || e.metaKey;
            if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); this.save(); return; }
            if (ctrl && e.key.toLowerCase() === 'b') { e.preventDefault(); this.wrap('**', '**', tl('l.markdown_editor.bold')); return; }
            if (ctrl && e.key.toLowerCase() === 'i') { e.preventDefault(); this.wrap('*', '*', tl('l.markdown_editor.italic')); return; }
            if (e.key === 'Tab') {
                e.preventDefault();
                const ed = this.ed; ed.setRangeText('    ', ed.selectionStart, ed.selectionEnd, 'end');
                this.text = ed.value; this._schedule();
            } else if (e.key === 'Enter' && !e.shiftKey && !ctrl) {
                const ed = this.ed, v = ed.value, pos = ed.selectionStart;
                const ls = v.lastIndexOf('\n', pos - 1) + 1, cur = v.slice(ls, pos);
                const m = /^(\s*)([-*+]|\d+\.)\s+(\[[ xX]\]\s+)?(.*)$/.exec(cur);
                if (m && ed.selectionStart === ed.selectionEnd) {
                    e.preventDefault();
                    if (!m[4]) { ed.setRangeText('', ls, pos, 'end'); }
                    else {
                        const next = /\d/.test(m[2]) ? (parseInt(m[2], 10) + 1) + '.' : m[2];
                        ed.setRangeText('\n' + m[1] + next + ' ' + (m[3] ? '[ ] ' : ''), pos, pos, 'end');
                    }
                    this.text = ed.value; this._schedule();
                }
            }
        },

        load: function (name, folderPath, content) {
            this.name = name || null; this.folderPath = folderPath ? folderPath.slice() : null;
            this.text = typeof content === 'string' ? content : '';
            this.saved = this.text;
            if (this.ed) { this.ed.value = this.text; this.update(); }
        },
        newDoc: function () {
            this.name = null; this.folderPath = null; this.text = ''; this.saved = '';
            LiteStore.set(DRAFT_KEY, { text: '' });
            if (this.ed) { this.ed.value = ''; this.update(); this.ed.focus(); }
        },
        openDialog: function () {
            const inp = document.createElement('input');
            inp.type = 'file'; inp.accept = '.md,.markdown,.txt,text/markdown,text/plain';
            inp.onchange = () => {
                const f = inp.files[0]; if (!f) return;
                if (f.size > 5 * 1024 * 1024) { LiteUI.notify('Markdown', tl('l.markdown_editor.file_too_large_max_5_mb'), '⚠️'); return; }
                const r = new FileReader();
                r.onload = () => { this.load(f.name, null, String(r.result)); };
                r.readAsText(f);
            };
            inp.click();
        },
        _writeBack: function () {
            let node = VirtualFS.root;
            for (const part of this.folderPath) {
                if (!node.children || !node.children[part]) return false;
                node = node.children[part];
            }
            if (!node.children) return false;
            if (!node.children[this.name]) node.children[this.name] = { type: 'file', content: '', size: '0 B', created: new Date().toISOString(), permissions: 'rw-r--r--' };
            else if (node.children[this.name].type !== 'file') return false;
            node.children[this.name].content = this.text;
            node.children[this.name].size = VirtualFS.formatSize(this.text.length);
            node.children[this.name].modified = new Date().toISOString();
            VirtualFS.scheduleSave();
            this.saved = this.text;
            return true;
        },
        save: async function () {
            if (!this.name || !this.folderPath) {
                const nm = await LiteUI.ask({ title: tl('l.markdown_editor.save_as'), input: this.name || 'belge.md', okLabel: tl('l.markdown_editor.save') });
                if (!nm) return;
                let clean = (typeof Security !== 'undefined' && Security.sanitizeName) ? Security.sanitizeName(nm) : nm.replace(/[\\/<>:"|?*]/g, '');
                if (!clean) return;
                if (!/\.(md|markdown|txt)$/i.test(clean)) clean += '.md';
                this.name = clean; this.folderPath = VirtualFS.currentPath.slice();
            }
            if (this._writeBack()) {
                LiteStore.set(DRAFT_KEY, { text: '' });
                LiteUI.notify('💾 ' + tl('l.markdown_editor.saved'), this.name, '💾', true);
                this.update();
            } else {
                LiteUI.notify('Markdown', tl('l.markdown_editor.could_not_save_folder_missing_or_rea'), '⚠️');
            }
        },
        _download: function (name, mime, data) {
            const url = URL.createObjectURL(new Blob([data], { type: mime }));
            const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        },
        _base: function () { return (this.name || 'belge').replace(/\.[^.]+$/, ''); },
        exportMd: function () { this._download(this._base() + '.md', 'text/markdown;charset=utf-8', this.text); },
        exportHtml: function () {
            const box = document.createElement('div'); renderMarkdown(this.text, box);
            box.querySelectorAll('input[type=checkbox]').forEach(c => c.setAttribute('disabled', ''));
            const title = LiteUI.esc(this._base());
            const css = 'body{font:16px/1.65 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 18px;color:#222}pre{background:#f4f4f6;padding:12px;border-radius:8px;overflow:auto}code{background:#f0f0f3;padding:1px 5px;border-radius:4px}pre code{background:none;padding:0}blockquote{margin:0;padding:.1em 1em;border-left:4px solid #09c;background:#f7fbfd}table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:5px 10px}img{max-width:100%}li.md-task{list-style:none}';
            const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><style>' + css + '</style></head><body>' + box.innerHTML + '</body></html>';
            this._download(this._base() + '.html', 'text/html;charset=utf-8', html);
        },

        teardown: function () {
            clearTimeout(this._t);
            if (!this.name) LiteStore.set(DRAFT_KEY, { text: this.text });
            this.body = this.ed = this.prev = this.main = null;
        }
    };

    window.MarkdownApp = MarkdownApp;
    window.MarkdownRender = renderMarkdown;

    LiteApps.register('markdown', {
        setup: (win, body) => MarkdownApp.render(body),
        teardown: () => MarkdownApp.teardown()
    });

    window.mdOpenFile = function (filename, pathSegments, content) {
        const apply = () => MarkdownApp.load(filename, pathSegments, content);
        const existing = LiteApps.body('markdown');
        openApp('markdown');
        if (existing) { apply(); return; }
        let tries = 0;
        const go = () => {
            if (MarkdownApp.ed) { apply(); return; }
            if (++tries < 60) setTimeout(go, 50);
        };
        go();
    };
})();
