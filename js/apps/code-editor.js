
        let ceView = null;

        function codeEditorHasCM6() {
            return typeof window.CM6 !== 'undefined' && window.CM6 && window.CM6.EditorView;
        }

        function codeEditorDestroyView() {
            if (ceView) {
                try { ceView.destroy(); } catch (e) {}
                ceView = null;
            }
        }

        function escapeHtml(s) {
            return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        function highlightCode(code, lang) {
            const configs = {
                js: { pattern: /(\/\/.*$)|(".*?"|'.*?'|`.*?`)|\b(function|const|let|var|if|else|for|while|return|class|new|this|import|export|default|async|await|try|catch|typeof|null|undefined|true|false)\b|\b(\d+\.?\d*)\b/gm, classes: ['cm', 'str', 'kw', 'num'] },
                python: { pattern: /(#.*$)|(".*?"|'.*?')|\b(def|class|if|elif|else|for|while|return|import|from|as|try|except|with|lambda|None|True|False|and|or|not|in|is)\b|\b(\d+\.?\d*)\b/gm, classes: ['cm', 'str', 'kw', 'num'] },
                json: { pattern: /("(?:\\.|[^"\\])*")\s*:|:\s*("(?:\\.|[^"\\])*")|\b(true|false|null)\b|\b(-?\d+\.?\d*)\b/g, classes: ['key', 'str', 'kw', 'num'] },
                css: { pattern: /(\/\*[\s\S]*?\*\/)|([.#][a-zA-Z0-9_-]+)|(\b[a-z-]+(?=\s*:))|("[^"]*"|'[^']*')/g, classes: ['cm', 'key', 'kw', 'str'] },
                html: { pattern: /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z0-9]+)|("[^"]*")/g, classes: ['cm', 'tag', 'str'] }
            };
            const cfg = configs[lang];
            const isHtml = lang === 'html';
            const src = isHtml ? escapeHtml(code) : code;
            if (!cfg) return escapeHtml(code);
            let result = '';
            let lastIndex = 0;
            let m;
            cfg.pattern.lastIndex = 0;
            while ((m = cfg.pattern.exec(src)) !== null) {
                const plain = isHtml ? src.slice(lastIndex, m.index) : escapeHtml(src.slice(lastIndex, m.index));
                result += plain;
                const groupIdx = m.slice(1).findIndex(g => g !== undefined);
                const cls = cfg.classes[groupIdx] || 'kw';
                const matched = isHtml ? m[0] : escapeHtml(m[0]);
                result += `<span class="tok-${cls}">${matched}</span>`;
                lastIndex = m.index + m[0].length;
                if (m[0].length === 0) cfg.pattern.lastIndex++;
            }
            result += isHtml ? src.slice(lastIndex) : escapeHtml(src.slice(lastIndex));
            return result;
        }

        const CE_LANGS = [
            { id: 'js', name: 'JavaScript', ext: ['js', 'mjs', 'cjs'] },
            { id: 'jsx', name: 'JSX', ext: ['jsx'] },
            { id: 'ts', name: 'TypeScript', ext: ['ts', 'mts', 'cts'] },
            { id: 'tsx', name: 'TSX', ext: ['tsx'] },
            { id: 'html', name: 'HTML', ext: ['html', 'htm'] },
            { id: 'css', name: 'CSS', ext: ['css'] },
            { id: 'less', name: 'Less', ext: ['less'] },
            { id: 'sass', name: 'Sass/SCSS', ext: ['sass', 'scss'] },
            { id: 'vue', name: 'Vue', ext: ['vue'] },
            { id: 'json', name: 'JSON', ext: ['json', 'jsonc', 'webmanifest'] },
            { id: 'markdown', name: 'Markdown', ext: ['md', 'markdown'] },
            { id: 'xml', name: 'XML', ext: ['xml', 'svg', 'xsd', 'xsl', 'plist'] },
            { id: 'yaml', name: 'YAML', ext: ['yml', 'yaml'] },
            { id: 'toml', name: 'TOML', ext: ['toml'] },
            { id: 'properties', name: 'Properties/INI', ext: ['properties', 'ini', 'cfg', 'conf', 'env'] },
            { id: 'sql', name: 'SQL', ext: ['sql'] },
            { id: 'python', name: 'Python', ext: ['py', 'pyw', 'pyi'] },
            { id: 'java', name: 'Java', ext: ['java'] },
            { id: 'kotlin', name: 'Kotlin', ext: ['kt', 'kts'] },
            { id: 'scala', name: 'Scala', ext: ['scala', 'sc'] },
            { id: 'groovy', name: 'Groovy', ext: ['groovy', 'gradle'] },
            { id: 'c', name: 'C', ext: ['c', 'h'] },
            { id: 'cpp', name: 'C++', ext: ['cpp', 'cc', 'cxx', 'hpp', 'hh', 'hxx'] },
            { id: 'csharp', name: 'C#', ext: ['cs'] },
            { id: 'objc', name: 'Objective-C', ext: ['m', 'mm'] },
            { id: 'rust', name: 'Rust', ext: ['rs'] },
            { id: 'go', name: 'Go', ext: ['go'] },
            { id: 'php', name: 'PHP', ext: ['php', 'phtml'] },
            { id: 'ruby', name: 'Ruby', ext: ['rb', 'rake', 'gemspec'] },
            { id: 'perl', name: 'Perl', ext: ['pl', 'pm'] },
            { id: 'lua', name: 'Lua', ext: ['lua'] },
            { id: 'swift', name: 'Swift', ext: ['swift'] },
            { id: 'dart', name: 'Dart', ext: ['dart'] },
            { id: 'r', name: 'R', ext: ['r'] },
            { id: 'julia', name: 'Julia', ext: ['jl'] },
            { id: 'haskell', name: 'Haskell', ext: ['hs'] },
            { id: 'ocaml', name: 'OCaml', ext: ['ml', 'mli'] },
            { id: 'fsharp', name: 'F#', ext: ['fs', 'fsx'] },
            { id: 'erlang', name: 'Erlang', ext: ['erl', 'hrl'] },
            { id: 'clojure', name: 'Clojure', ext: ['clj', 'cljs', 'cljc', 'edn'] },
            { id: 'lisp', name: 'Common Lisp', ext: ['lisp', 'cl', 'el'] },
            { id: 'scheme', name: 'Scheme', ext: ['scm', 'ss', 'rkt'] },
            { id: 'coffeescript', name: 'CoffeeScript', ext: ['coffee'] },
            { id: 'vb', name: 'Visual Basic', ext: ['vb', 'bas'] },
            { id: 'wast', name: 'WebAssembly (WAT)', ext: ['wat', 'wast'] },
            { id: 'shell', name: 'Shell/Bash', ext: ['sh', 'bash', 'zsh'] },
            { id: 'powershell', name: 'PowerShell', ext: ['ps1', 'psm1'] },
            { id: 'dockerfile', name: 'Dockerfile', ext: ['dockerfile'] },
            { id: 'nginx', name: 'Nginx', ext: ['nginx'] },
            { id: 'cmake', name: 'CMake', ext: ['cmake'] },
            { id: 'protobuf', name: 'Protobuf', ext: ['proto'] },
            { id: 'diff', name: 'Diff/Patch', ext: ['diff', 'patch'] },
            { id: 'latex', name: 'LaTeX', ext: ['tex', 'sty'] }
        ];
        const CE_LANG_BY_EXT = {};
        CE_LANGS.forEach(l => l.ext.forEach(e => { CE_LANG_BY_EXT[e] = l.id; }));
        const CE_LANG_BY_FILENAME = { 'dockerfile': 'dockerfile', 'nginx.conf': 'nginx', 'cmakelists.txt': 'cmake', 'gemfile': 'ruby', 'rakefile': 'ruby', '.bashrc': 'shell', '.zshrc': 'shell', '.env': 'properties' };

        function codeEditorLangExtension(CM6, id) {
            try {
                if (CM6.langs && typeof CM6.langs[id] === 'function') return CM6.langs[id]();
                const legacy = {
                    js: () => CM6.javascript(),
                    jsx: () => CM6.javascript({ jsx: true }),
                    ts: () => CM6.javascript({ typescript: true }),
                    tsx: () => CM6.javascript({ jsx: true, typescript: true }),
                    python: () => CM6.python(), json: () => CM6.json(),
                    html: () => CM6.html(), css: () => CM6.css()
                };
                if (legacy[id]) return legacy[id]();
            } catch (e) { console.warn('Dil modu yüklenemedi:', id, e); }
            return [];
        }

        const CodeEditorTabs = {
            tabs: [],
            activeId: null,
            nextId: 1,

            init: function() {
                if (this.tabs.length) return;
                this.newTab();
            },

            langFromFilename: function(name) {
                const base = (name || '').toLowerCase();
                if (CE_LANG_BY_FILENAME[base]) return CE_LANG_BY_FILENAME[base];
                const ext = base.includes('.') ? base.split('.').pop() : base;
                return CE_LANG_BY_EXT[ext] || 'plain';
            },

            newTab: function(filename = null, folderPath = null, content = '') {
                const id = this.nextId++;
                this.tabs.push({ id, filename, folderPath: folderPath ? folderPath.slice() : null, content, lang: this.langFromFilename(filename) || 'js' });
                this.activeId = id;
                return id;
            },

            getActive: function() {
                return this.tabs.find(t => t.id === this.activeId);
            },

            closeTab: function(id) {
                const idx = this.tabs.findIndex(t => t.id === id);
                if (idx === -1) return 'noop';
                if (this.tabs.length === 1) return 'closeWindow';
                this.tabs.splice(idx, 1);
                if (this.activeId === id) this.activeId = this.tabs[Math.max(0, idx - 1)].id;
                return 'closed';
            }
        };

        function codeEditorTabBarHtml() {
            CodeEditorTabs.init();
            const tabsHtml = CodeEditorTabs.tabs.map(t => `
                <div class="explorer-tab ${t.id === CodeEditorTabs.activeId ? 'active' : ''}" onclick="codeEditorSwitchTo(${t.id})">
                    <span class="et-label">${t.filename || window.t('editor.untitled_mod', 'Yeni *')}</span>
                    ${CodeEditorTabs.tabs.length > 1 ? `<span class="et-close" onclick="event.stopPropagation(); codeEditorCloseTab(${t.id})">✕</span>` : ''}
                </div>
            `).join('');
            return `<div class="explorer-tabbar">${tabsHtml}<div class="et-new" onclick="codeEditorNewTab()">+</div></div>`;
        }

        function codeEditorNewTab() { CodeEditorTabs.newTab(); renderCodeEditor(); }
        function codeEditorSwitchTo(id) { CodeEditorTabs.activeId = id; renderCodeEditor(); }
        function codeEditorCloseTab(id) {
            const result = CodeEditorTabs.closeTab(id);
            if (result === 'closeWindow') {
                closeWindow(document.querySelector('.window[data-app="codeeditor"]'));
                return;
            }
            renderCodeEditor();
        }

        function codeEditorWriteBack(tab) {
            if (!tab.filename || !tab.folderPath) return;
            let node = VirtualFS.root;
            for (const part of tab.folderPath) {
                if (!node.children || !node.children[part]) return;
                node = node.children[part];
            }
            if (!node.children) return;
            if (!node.children[tab.filename]) {
                node.children[tab.filename] = { type: 'file', content: '', size: '0 B', created: new Date().toISOString(), permissions: 'rw-r--r--' };
            }
            node.children[tab.filename].content = tab.content;
            node.children[tab.filename].size = VirtualFS.formatSize(tab.content.length);
            node.children[tab.filename].modified = new Date().toISOString();
            VirtualFS.scheduleSave();
        }

        function codeEditorOpenFile(filename, folderPath, content) {
            if (typeof SharedFolder !== 'undefined' && SharedFolder.intercept(filename, folderPath, () => codeEditorOpenFileNow(filename, folderPath, SharedFolder.fresh(filename, folderPath, content)))) return;
            codeEditorOpenFileNow(filename, folderPath, content);
        }

        function codeEditorOpenFileNow(filename, folderPath, content) {
            openApp('codeeditor');
            setTimeout(() => {
                const existing = CodeEditorTabs.tabs.find(t => t.filename === filename && JSON.stringify(t.folderPath) === JSON.stringify(folderPath));
                if (existing) {
                    CodeEditorTabs.activeId = existing.id;
                } else {
                    const id = CodeEditorTabs.nextId++;
                    CodeEditorTabs.tabs.push({ id, filename, folderPath: folderPath.slice(), content, lang: CodeEditorTabs.langFromFilename(filename) });
                    CodeEditorTabs.activeId = id;
                }
                renderCodeEditor();
            }, 150);
        }

        function codeEditorSyncFromDisk(filename, folderPath, content) {
            const tab = CodeEditorTabs.tabs.find(t => t.filename === filename && JSON.stringify(t.folderPath) === JSON.stringify(folderPath));
            if (!tab) return false;
            tab.content = content;
            if (tab.id === CodeEditorTabs.activeId && ceView) {
                try {
                    ceView.dispatch({ changes: { from: 0, to: ceView.state.doc.length, insert: content } });
                } catch (e) {
                    renderCodeEditor();
                }
            } else if (tab.id === CodeEditorTabs.activeId) {
                renderCodeEditor();
            }
            return true;
        }

        function codeEditorGetContext() {
            const win = document.querySelector('.window[data-app="codeeditor"]');
            const tab = CodeEditorTabs.getActive();
            if (!tab) return null;
            let selection = '', cursor = null;
            if (ceView) {
                try {
                    const sel = ceView.state.selection.main;
                    selection = ceView.state.sliceDoc(sel.from, sel.to);
                    cursor = sel.head;
                } catch (e) {}
            } else {
                const textarea = document.getElementById('ce-input');
                if (textarea) {
                    selection = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
                    cursor = textarea.selectionStart;
                }
            }
            return {
                windowOpen: !!win,
                filename: tab.filename,
                folderPath: tab.folderPath,
                lang: tab.lang,
                content: tab.content,
                selection,
                cursor,
                openTabs: CodeEditorTabs.tabs.map(t => t.filename || '(kaydedilmemiş)'),
                activeTab: tab.id,
                modified: !tab.filename
            };
        }


        function _ceRequireTab() {
            const tab = CodeEditorTabs.getActive();
            if (!tab) return { ok: false, message: '❌ Code Editor açık ama içinde sekme yok.' };
            return { ok: true, tab };
        }

        function codeEditorGetSelection() {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (ceView) {
                try {
                    const sel = ceView.state.selection.main;
                    return { ok: true, from: sel.from, to: sel.to, text: ceView.state.sliceDoc(sel.from, sel.to) };
                } catch (e) {
                    return { ok: false, message: '❌ Seçim okunamadı: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            return { ok: true, from: textarea.selectionStart, to: textarea.selectionEnd, text: textarea.value.slice(textarea.selectionStart, textarea.selectionEnd) };
        }

        function codeEditorGetCursor() {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (ceView) {
                try {
                    return { ok: true, cursor: ceView.state.selection.main.head };
                } catch (e) {
                    return { ok: false, message: '❌ İmleç okunamadı: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            return { ok: true, cursor: textarea.selectionStart };
        }

        function codeEditorSetContent(text) {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (ceView) {
                try {
                    ceView.dispatch({ changes: { from: 0, to: ceView.state.doc.length, insert: text } });
                    return { ok: true, message: '✅ İçerik değiştirildi.' };
                } catch (e) {
                    return { ok: false, message: '❌ İçerik değiştirilemedi: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            textarea.value = text;
            textarea.dispatchEvent(new Event('input'));
            return { ok: true, message: '✅ İçerik değiştirildi.' };
        }

        function codeEditorInsertText(text) {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (ceView) {
                try {
                    const pos = ceView.state.selection.main.head;
                    ceView.dispatch({ changes: { from: pos, to: pos, insert: text }, selection: { anchor: pos + text.length } });
                    return { ok: true, message: `✅ İmleç konumuna (${pos}) metin eklendi.`, at: pos };
                } catch (e) {
                    return { ok: false, message: '❌ Eklenemedi: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            const pos = textarea.selectionStart;
            textarea.value = textarea.value.slice(0, pos) + text + textarea.value.slice(pos);
            textarea.selectionStart = textarea.selectionEnd = pos + text.length;
            textarea.dispatchEvent(new Event('input'));
            return { ok: true, message: `✅ İmleç konumuna (${pos}) metin eklendi.`, at: pos };
        }

        function codeEditorReplaceSelection(text) {
            const sel = codeEditorGetSelection();
            if (!sel.ok) return sel;
            if (sel.from === sel.to) {
                return { ok: false, message: '❌ Editörde seçili bir metin yok. Önce bir aralık seçilmeli (veya replace_editor_range/insert_editor_text kullan).' };
            }
            return codeEditorReplaceRange(sel.from, sel.to, text);
        }

        function codeEditorReplaceRange(from, to, text) {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            const docLength = ceView ? ceView.state.doc.length : (document.getElementById('ce-input') ? document.getElementById('ce-input').value.length : req.tab.content.length);
            if (typeof from !== 'number' || typeof to !== 'number' || from < 0 || to < from || to > docLength) {
                return { ok: false, message: `❌ Geçersiz aralık: from=${from}, to=${to} (belge uzunluğu: ${docLength}).` };
            }
            if (ceView) {
                try {
                    ceView.dispatch({ changes: { from, to, insert: text } });
                    return { ok: true, message: `✅ [${from}, ${to}) aralığı değiştirildi.`, from, to };
                } catch (e) {
                    return { ok: false, message: '❌ Değiştirilemedi: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            textarea.value = textarea.value.slice(0, from) + text + textarea.value.slice(to);
            textarea.selectionStart = textarea.selectionEnd = from + text.length;
            textarea.dispatchEvent(new Event('input'));
            return { ok: true, message: `✅ [${from}, ${to}) aralığı değiştirildi.`, from, to };
        }

        function codeEditorApplyPatch(changes) {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (!Array.isArray(changes) || changes.length === 0) {
                return { ok: false, message: '❌ changes boş veya dizi değil.' };
            }
            const docLength = ceView ? ceView.state.doc.length : req.tab.content.length;
            for (const c of changes) {
                if (typeof c.from !== 'number' || typeof c.to !== 'number' || c.from < 0 || c.to < c.from || c.to > docLength) {
                    return { ok: false, message: `❌ Geçersiz değişiklik aralığı: from=${c.from}, to=${c.to} (belge uzunluğu: ${docLength}).` };
                }
            }
            const sorted = [...changes].sort((a, b) => a.from - b.from);
            for (let i = 1; i < sorted.length; i++) {
                if (sorted[i].from < sorted[i - 1].to) {
                    return { ok: false, message: `❌ Çakışan değişiklik aralıkları: [${sorted[i - 1].from},${sorted[i - 1].to}) ve [${sorted[i].from},${sorted[i].to}).` };
                }
            }
            if (ceView) {
                try {
                    ceView.dispatch({ changes: changes.map(c => ({ from: c.from, to: c.to, insert: c.text || '' })) });
                    return { ok: true, message: `✅ ${changes.length} değişiklik tek işlemde uygulandı.` };
                } catch (e) {
                    return { ok: false, message: '❌ Patch uygulanamadı: ' + e.message };
                }
            }
            const textarea = document.getElementById('ce-input');
            if (!textarea) return { ok: false, message: '❌ Editör bu anda ekranda görünmüyor (pencereyi aç).' };
            let value = textarea.value;
            const desc = [...changes].sort((a, b) => b.from - a.from);
            for (const c of desc) value = value.slice(0, c.from) + (c.text || '') + value.slice(c.to);
            textarea.value = value;
            textarea.dispatchEvent(new Event('input'));
            return { ok: true, message: `✅ ${changes.length} değişiklik tek işlemde uygulandı.` };
        }

        function codeEditorSave() {
            const req = _ceRequireTab();
            if (!req.ok) return req;
            if (!req.tab.filename) {
                return { ok: false, message: '❌ Bu sekmenin henüz bir dosya adı yok — önce "Farklı Kaydet" ile bir isim verilmeli.' };
            }
            codeEditorWriteBack(req.tab);
            if (typeof SharedFolder !== 'undefined') SharedFolder.commit(req.tab.filename, req.tab.folderPath);
            return { ok: true, message: `✅ '${req.tab.filename}' kaydedildi.` };
        }

        function codeEditorFocus() {
            const win = document.querySelector('.window[data-app="codeeditor"]');
            if (!win) return { ok: false, message: '❌ Code Editor açık değil.' };
            if (ceView) { try { ceView.focus(); } catch (e) {} }
            else { const ta = document.getElementById('ce-input'); if (ta) ta.focus(); }
            return { ok: true, message: '✅ Editöre odaklanıldı.' };
        }

        function setupCodeEditor(win) {
            const body = win.querySelector('.window-body');
            const loading = '<div style="display:flex;align-items:center;justify-content:center;height:100%;opacity:.75;">⏳</div>';
            const embed = (appId) => '<div data-embed-app="' + appId + '" style="height:100%;"><div class="window-body" style="height:100%;overflow:hidden;"></div></div>';
            const tabs = [
                { id: 'editor', label: '💻 ' + tl('l.code_editor.editor'),
                  mount: (h) => { h.dataset.cePane = '1'; renderCodeEditor(); },
                  teardown: () => { try { codeEditorDestroyView(); } catch (e) {} } },
                { id: 'preview', label: '👁️ ' + tl('l.code_editor.live_preview'),
                  mount: (h) => { h.innerHTML = embed('livepreview'); setupLivePreview(h.firstElementChild); },
                  teardown: () => { const w = document.querySelector('[data-embed-app="livepreview"]'); if (w && w._livePreviewCleanup) w._livePreviewCleanup(); } },
                { id: 'devtools', label: '🧰 ' + tl('l.code_editor.dev_tools'),
                  mount: (h) => { h.innerHTML = loading; LazyLoader.ensure('devtools').then(() => { h.innerHTML = ''; DevTools.render(h); }); },
                  teardown: () => { if (window.DevTools) DevTools.teardown(); } },
                { id: 'sandbox', label: '🧪 Sandbox',
                  mount: (h) => { h.innerHTML = loading; LazyLoader.ensure('sandbox').then(() => { h.innerHTML = embed('sandbox'); Sandbox.render(h.querySelector('.window-body')); if (Sandbox.src) Sandbox.run(); }); },
                  teardown: () => { const d = LiteApps._reg.sandbox; if (d && d.teardown && window.Sandbox) d.teardown(); } }
            ];
            const adv = (typeof isAdvancedMode === 'function') ? isAdvancedMode() : true;
            LiteTabs.mount(body, 'codeeditor', adv ? tabs : tabs.slice(1));
        }
        LiteApps.register('codeeditor', { teardown: () => LiteTabs.teardown('codeeditor') });

        function codeEditorToolbarHtml(tab, langNames) {
            const canRun = typeof LIVE_PREVIEW_LANGS !== 'undefined' && LIVE_PREVIEW_LANGS.includes(tab.lang);
            return `
                <div style="display:flex;gap:8px;padding:6px 10px;background:rgba(0,0,0,0.3);align-items:center;">
                    <select id="ce-lang" onchange="CodeEditorTabs.getActive().lang=this.value; renderCodeEditor();" style="padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;font-size:11.5px;">
                        ${Object.keys(langNames).map(l => `<option value="${l}" ${tab.lang === l ? 'selected' : ''}>${langNames[l]}</option>`).join('')}
                    </select>
                    <button onclick="codeEditorSaveAs()" style="padding:4px 12px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">💾 ${tab.filename ? t('common.save', 'Kaydet') : t('codeeditor.save_as', 'Farklı Kaydet')}</button>
                    ${canRun ? `<button onclick="codeEditorRunPreview()" title="${t('codeeditor.run_title', 'Canlı Önizleme penceresinde çalıştır')}" style="padding:4px 14px;background:rgba(76,217,123,0.18);border:1px solid rgba(76,217,123,0.35);border-radius:6px;color:#4CD97B;cursor:pointer;font-size:11.5px;font-weight:600;">▶ ${t('codeeditor.run', 'Çalıştır')}</button>` : ''}
                    <span style="width:1px;height:18px;background:rgba(255,255,255,0.08);"></span>
                    <button onclick="codeEditorAskAI('explain')" title="Seçili sekmedeki kodu BerkeAI'ye açıklat" style="padding:4px 10px;background:rgba(0,212,255,0.12);border:1px solid rgba(0,212,255,0.25);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">🧠 Açıkla</button>
                    <button onclick="codeEditorAskAI('fix')" title="BerkeAI'den hata/bug düzeltmesini iste" style="padding:4px 10px;background:rgba(0,212,255,0.12);border:1px solid rgba(0,212,255,0.25);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">🔧 Düzelt</button>
                    <button onclick="codeEditorAskAI('test')" title="BerkeAI'den test kodu iste" style="padding:4px 10px;background:rgba(0,212,255,0.12);border:1px solid rgba(0,212,255,0.25);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">🧪 Test</button>
                    <span style="color:#666;font-size:10.5px;">${tab.filename ? tab.filename : t('codeeditor.unsaved', 'Kaydedilmedi')} — ${t('codeeditor.autosaving', 'otomatik kaydediliyor')}</span>
                    ${codeEditorHasCM6() ? '<span style="margin-left:auto;color:#4CAF50;font-size:10px;" title="Gerçek CodeMirror 6 motoru">● CM6</span>' : '<span style="margin-left:auto;color:#888;font-size:10px;" title="CodeMirror 6 vendor dosyası yok — basit moda geçildi">● Basit Mod</span>'}
                </div>
            `;
        }

        function renderCodeEditor() {
            const win = document.querySelector('.window[data-app="codeeditor"]');
            if (!win) return;

            codeEditorDestroyView();

            const body = win.querySelector('[data-ce-pane]') || win.querySelector('.window-body');
            const _lt = (typeof LiteTabs !== 'undefined') ? LiteTabs._inst.codeeditor : null;
            if (_lt && _lt.cur !== 'editor' && win.querySelector('[data-ce-pane]')) _lt.select('editor');
            CodeEditorTabs.init();
            const tab = CodeEditorTabs.getActive();
            if (!tab) return;

            const langNames = {};
            CE_LANGS.forEach(l => { langNames[l.id] = l.name; });
            langNames.plain = t('codeeditor.plain_text', 'Düz Metin');

            if (codeEditorHasCM6()) {
                renderCodeEditorCM6(win, body, tab, langNames);
            } else {
                renderCodeEditorFallback(win, body, tab, langNames);
            }
        }

        function renderCodeEditorCM6(win, body, tab, langNames) {
            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:#282c34;">
                    ${codeEditorTabBarHtml()}
                    ${codeEditorToolbarHtml(tab, langNames)}
                    <div id="ce-cm6-host" style="flex:1;overflow:hidden;min-height:0;"></div>
                </div>
            `;

            const host = document.getElementById('ce-cm6-host');
            if (!host) return;

            const CM6 = window.CM6;
            const langExt = tab.lang === 'plain' ? [] : codeEditorLangExtension(CM6, tab.lang);

            const extensions = [
                CM6.basicSetup,
                CM6.oneDark,
                langExt,
                CM6.EditorView.lineWrapping,
                CM6.EditorView.theme({
                    '&': { height: '100%', fontSize: '13px' },
                    '.cm-scroller': { overflow: 'auto', fontFamily: "'Courier New', monospace" }
                }),
                CM6.EditorView.domEventHandlers({
                    keydown(e, view) {
                        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                            e.preventDefault();
                            codeEditorSaveAs();
                            return true;
                        }
                        if (e.key === 'Tab') {
                            e.preventDefault();
                            view.dispatch(view.state.replaceSelection('    '));
                            return true;
                        }
                        return false;
                    }
                }),
                CM6.EditorView.updateListener.of(update => {
                    if (update.selectionSet || update.docChanged) {
                        const st = CodeEditorTabs.getActive();
                        if (st) { const m = update.state.selection.main; st.sel = { anchor: m.anchor, head: m.head }; }
                    }
                    if (!update.docChanged) return;
                    const activeTab = CodeEditorTabs.getActive();
                    if (!activeTab) return;
                    activeTab.content = update.state.doc.toString();
                    if (activeTab.filename) codeEditorWriteBack(activeTab);
                })
            ];

            try {
                const stateCfg = { doc: tab.content, extensions };
                if (tab.sel && typeof tab.sel.anchor === 'number') {
                    const len = tab.content.length;
                    stateCfg.selection = { anchor: Math.min(tab.sel.anchor, len), head: Math.min(tab.sel.head, len) };
                }
                const state = CM6.EditorState.create(stateCfg);
                ceView = new CM6.EditorView({ state, parent: host });
                ceView.focus();
            } catch (e) {
                console.error('CM6 başlatılamadı, basit moda düşülüyor:', e);
                renderCodeEditorFallback(win, body, tab, langNames);
            }
        }

        function renderCodeEditorFallback(win, body, tab, langNames) {
            const lineCount = Math.max(1, tab.content.split('\n').length);
            const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:#1e1e1e;">
                    ${codeEditorTabBarHtml()}
                    ${codeEditorToolbarHtml(tab, langNames)}
                    <div style="flex:1;display:flex;position:relative;overflow:hidden;font-family:'Courier New',monospace;font-size:13px;line-height:20px;">
                        <div id="ce-gutter" style="width:44px;flex-shrink:0;background:#252526;color:#6e7681;text-align:right;padding:10px 8px 10px 0;overflow:hidden;user-select:none;white-space:pre;">${lineNumbers}</div>
                        <div style="flex:1;position:relative;overflow:hidden;" id="ce-scroll-wrap">
                            <pre id="ce-highlight" style="margin:0;padding:10px 12px;color:#d4d4d4;white-space:pre;position:absolute;inset:0;overflow:hidden;pointer-events:none;">${highlightCode(tab.content, tab.lang)}</pre>
                            <textarea id="ce-input" spellcheck="false" style="position:absolute;inset:0;margin:0;padding:10px 12px;background:transparent;color:transparent;caret-color:#fff;border:none;outline:none;resize:none;white-space:pre;overflow:auto;width:100%;height:100%;font-family:inherit;font-size:inherit;line-height:inherit;">${escapeHtml(tab.content)}</textarea>
                        </div>
                    </div>
                </div>
            `;

            const textarea = document.getElementById('ce-input');
            const highlight = document.getElementById('ce-highlight');
            const gutter = document.getElementById('ce-gutter');
            if (!textarea) return;

            textarea.addEventListener('input', () => {
                const t = CodeEditorTabs.getActive();
                if (!t) return;
                t.content = textarea.value;
                highlight.innerHTML = highlightCode(t.content, t.lang);
                gutter.textContent = Array.from({ length: Math.max(1, t.content.split('\n').length) }, (_, i) => i + 1).join('\n');
                if (t.filename) codeEditorWriteBack(t);
            });
            textarea.addEventListener('scroll', () => {
                highlight.scrollTop = textarea.scrollTop;
                highlight.scrollLeft = textarea.scrollLeft;
                gutter.scrollTop = textarea.scrollTop;
            });
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    e.preventDefault();
                    const start = textarea.selectionStart, end = textarea.selectionEnd;
                    textarea.value = textarea.value.slice(0, start) + '    ' + textarea.value.slice(end);
                    textarea.selectionStart = textarea.selectionEnd = start + 4;
                    textarea.dispatchEvent(new Event('input'));
                }
            });
        }

        function codeEditorSaveAs() {
            const tab = CodeEditorTabs.getActive();
            if (!tab) return;
            if (tab.filename) {
                codeEditorWriteBack(tab);
                if (typeof SharedFolder !== 'undefined') SharedFolder.commit(tab.filename, tab.folderPath);
                showNotification('💾 Kaydedildi', tab.filename + ' kaydedildi.', '💾', true);
                return;
            }
            const langDef = CE_LANGS.find(l => l.id === tab.lang);
            const name = prompt('Dosya adı:', 'kod.' + (langDef ? langDef.ext[0] : 'txt'));
            if (!name) return;
            tab.filename = name;
            tab.folderPath = VirtualFS.currentPath.slice();
            tab.lang = CodeEditorTabs.langFromFilename(name);
            codeEditorWriteBack(tab);
            renderCodeEditor();
            showNotification('💾 Kaydedildi', name + ' kaydedildi.', '💾', true);
        }

        function codeEditorPanelHost() {
            const win = document.querySelector('.window[data-app="codeeditor"]');
            return win || null;
        }

        function codeEditorClosePanel() {
            const panel = document.getElementById('ce-ai-panel');
            if (panel) panel.remove();
        }

        function codeEditorExtractCodeBlock(text) {
            const m = /```[a-zA-Z0-9]*\n?([\s\S]*?)```/.exec(text || '');
            return m ? m[1].replace(/\n$/, '') : null;
        }

        function codeEditorShowAIPanel(text, action, tab) {
            const win = codeEditorPanelHost();
            if (!win) return;
            codeEditorClosePanel();

            const titles = { explain: '🧠 Açıklama', fix: '🔧 Düzeltme Önerisi', test: '🧪 Test Önerisi' };
            const panel = document.createElement('div');
            panel.id = 'ce-ai-panel';

            const formatted = Security.escapeHtml(text)
                .replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g, (m, code) => `<div class="code-block">${code.trim()}</div>`)
                .replace(/\n/g, '<br>');

            const extracted = action === 'fix' ? codeEditorExtractCodeBlock(text) : null;

            panel.innerHTML = `
                <div class="ce-ai-head">
                    <span>${titles[action] || '🧠 BerkeAI'}</span>
                    <span class="close" onclick="codeEditorClosePanel()">✕</span>
                </div>
                <div class="ce-ai-body">${formatted}</div>
                ${extracted ? `<div class="ce-ai-foot"><button id="ce-ai-apply-fix">✅ Kodu Değiştir</button></div>` : ''}
            `;
            win.appendChild(panel);

            if (extracted) {
                document.getElementById('ce-ai-apply-fix').onclick = () => {
                    const activeTab = CodeEditorTabs.getActive();
                    if (!activeTab) return;
                    activeTab.content = extracted;
                    if (activeTab.filename) codeEditorWriteBack(activeTab);
                    renderCodeEditor();
                    showNotification('✅ Uygulandı', 'BerkeAI\'nin önerdiği kod editöre yazıldı.', '✅', true);
                    codeEditorClosePanel();
                };
            }
        }

        async function codeEditorAskAI(action) {
            const tab = CodeEditorTabs.getActive();
            if (!tab || !tab.content || !tab.content.trim()) {
                showNotification('❌ Boş', 'Önce editöre birkaç satır kod yaz.', '❌');
                return;
            }
            if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                showNotification('🛡️ Engellendi', 'Güvenlik Duvarı ayarlarından BerkeAI için ağ erişimi kapalı.', '🛡️');
                return;
            }
            if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                showNotification(t('ai.key_needed_title', 'API Anahtarı Gerekli'), t('ai.key_missing_msg', 'Ayarlar > API Anahtarı bölümünden anahtarınızı ekleyin.'), '');
                return;
            }

            const langLabel = tab.lang === 'plain' ? '' : tab.lang;
            const prompts = {
                explain: `Aşağıdaki${langLabel ? ' ' + langLabel : ''} kodu kısa ve net şekilde açıkla (ne işe yarıyor, dikkat edilmesi gereken noktalar):\n\n\`\`\`${langLabel}\n${tab.content}\n\`\`\``,
                fix: `Aşağıdaki${langLabel ? ' ' + langLabel : ''} kodda hata/bug varsa bul ve DÜZELTİLMİŞ TAM kodu tek bir \`\`\` kod bloğu içinde ver, kod bloğundan sonra ne değiştirdiğini 1-2 cümleyle özetle:\n\n\`\`\`${langLabel}\n${tab.content}\n\`\`\``,
                test: `Aşağıdaki${langLabel ? ' ' + langLabel : ''} kod için birkaç temel test senaryosu yaz, test kodunu \`\`\` bloğu içinde ver:\n\n\`\`\`${langLabel}\n${tab.content}\n\`\`\``
            };
            const prompt = prompts[action];
            if (!prompt) return;

            codeEditorShowAIPanel('⏳ BerkeAI kodu inceliyor...', null);

            try {
                const result = await BerkeAI.ask(prompt, { source: 'code-editor', filename: tab.filename || '(kaydedilmedi)' });
                if (result.success) {
                    codeEditorShowAIPanel(result.reply || '(boş cevap)', action, tab);
                } else {
                    codeEditorShowAIPanel(`❌ ${result.title}\n${result.message}`, null);
                }
            } catch (e) {
                codeEditorShowAIPanel(`❌ Hata: ${e.message}`, null);
            }
        }
