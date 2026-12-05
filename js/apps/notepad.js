
        const NotepadTabs = {
            tabs: [],
            activeId: null,
            nextId: 1,

            init: function() {
                if (this.tabs.length) return;
                this.newTab();
            },

            newTab: function(filename = null, folderPath = null, content = '') {
                const id = this.nextId++;
                this.tabs.push({ id, filename, folderPath: folderPath ? folderPath.slice() : null, content, dirty: false });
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
                if (this.activeId === id) {
                    this.activeId = this.tabs[Math.max(0, idx - 1)].id;
                }
                return 'closed';
            }
        };

        function notepadTabBarHtml() {
            NotepadTabs.init();
            const tabsHtml = NotepadTabs.tabs.map(t => `
                <div class="explorer-tab ${t.id === NotepadTabs.activeId ? 'active' : ''}" onclick="notepadSwitchTo(${t.id})">
                    <span class="et-label">${t.filename || window.t('editor.untitled_mod', 'Yeni *')}</span>
                    ${NotepadTabs.tabs.length > 1 ? `<span class="et-close" onclick="event.stopPropagation(); notepadCloseTab(${t.id})">✕</span>` : ''}
                </div>
            `).join('');
            return `<div class="explorer-tabbar">${tabsHtml}<div class="et-new" onclick="notepadNewTab()">+</div></div>`;
        }

        function notepadNewTab() {
            NotepadTabs.newTab();
            renderNotepad();
        }

        function notepadSwitchTo(id) {
            NotepadTabs.activeId = id;
            renderNotepad();
        }

        function notepadCloseTab(id) {
            const result = NotepadTabs.closeTab(id);
            if (result === 'closeWindow') {
                closeWindow(document.querySelector('.window[data-app="notepad"]'));
                return;
            }
            renderNotepad();
        }

        function notepadWriteBack(tab) {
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

        function notepadOpenFile(filename, folderPath, content) {
            openApp('notepad');
            setTimeout(() => {
                const existing = NotepadTabs.tabs.find(t => t.filename === filename && JSON.stringify(t.folderPath) === JSON.stringify(folderPath));
                if (existing) {
                    NotepadTabs.activeId = existing.id;
                } else {
                    NotepadTabs.newTab(filename, folderPath, content);
                }
                renderNotepad();
            }, 150);
        }

        function setupNotepad(win) {
            renderNotepad();
        }

        function renderNotepad() {
            const win = document.querySelector('.window[data-app="notepad"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            NotepadTabs.init();
            const tab = NotepadTabs.getActive();
            if (!tab) return;

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;">
                    ${notepadTabBarHtml()}
                    <div style="display:flex;flex-direction:column;flex:1;padding:12px;min-height:0;">
                        <textarea id="notepad-content" style="flex:1;background:rgba(0,0,0,0.3);border:none;border-radius:8px;color:#fff;padding:12px;font-size:14px;resize:none;outline:none;font-family:inherit;" 
                                  placeholder="${t('notepad.placeholder', 'Notunuzu yazın...')}">${(tab.content || '').replace(/</g, '&lt;')}</textarea>
                        <div style="display:flex;gap:8px;margin-top:8px;align-items:center;">
                            <button onclick="notepadSaveAs()" style="padding:6px 16px;background:rgba(0,212,255,0.2);border:1px solid rgba(0,212,255,0.2);border-radius:8px;color:#fff;cursor:pointer;">💾 ${tab.filename ? t('common.save', 'Kaydet') : t('codeeditor.save_as', 'Farklı Kaydet')}</button>
                            <span style="color:#666;font-size:12px;">${tab.filename ? ('📁 ' + (tab.folderPath || []).join('\\\\') + '\\\\' + tab.filename + ' — ' + t('notepad.autosaving', 'otomatik kaydediliyor')) : t('notepad.not_saved_yet', 'Henüz kaydedilmedi')}</span>
                        </div>
                    </div>
                </div>
            `;

            const textarea = document.getElementById('notepad-content');
            if (textarea) {
                textarea.oninput = () => {
                    const t = NotepadTabs.getActive();
                    if (!t) return;
                    t.content = textarea.value;
                    if (t.filename) notepadWriteBack(t);
                };
            }
        }

        function notepadSaveAs() {
            const tab = NotepadTabs.getActive();
            if (!tab) return;
            if (tab.filename) {
                notepadWriteBack(tab);
                showNotification('💾 Kaydedildi', tab.filename + ' kaydedildi.', '💾', true);
                return;
            }
            const name = prompt('Dosya adı (ör: not.txt):', 'not.txt');
            if (!name) return;
            tab.filename = name;
            tab.folderPath = VirtualFS.currentPath.slice();
            notepadWriteBack(tab);
            renderNotepad();
            showNotification('💾 Kaydedildi', name + ' kaydedildi.', '💾', true);
        }
