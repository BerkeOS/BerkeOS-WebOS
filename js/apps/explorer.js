
        let explorerHistory = [];
        let explorerHistoryIndex = -1;

        const ExplorerSelection = {
            names: new Set(),
            anchor: null,
            forPath: null,
            sync: function() {
                const key = VirtualFS.getPathString();
                if (this.forPath !== key) {
                    this.names.clear();
                    this.anchor = null;
                    this.forPath = key;
                }
            },
            clear: function() {
                this.names.clear();
                this.anchor = null;
            },
            has: function(name) {
                return this.names.has(name);
            }
        };


        const ExplorerTabs = {
            tabs: [],
            activeId: null,
            nextId: 1,

            init: function() {
                if (this.tabs.length) return;
                this.newTab(VirtualFS.currentPath.slice(), VirtualFS.viewingTrash, true);
            },

            newTab: function(path, viewingTrash, activate = true) {
                const id = this.nextId++;
                const tab = { id, path: path.slice(), viewingTrash: !!viewingTrash };
                this.tabs.push(tab);
                if (activate) this.activeId = id;
                return tab;
            },

            getActive: function() {
                return this.tabs.find(t => t.id === this.activeId);
            },

            syncToActive: function() {
                const t = this.getActive();
                if (t) {
                    t.path = VirtualFS.currentPath.slice();
                    t.viewingTrash = VirtualFS.viewingTrash;
                }
            },

            syncFromActive: function() {
                const t = this.getActive();
                if (t) {
                    VirtualFS.currentPath = t.path.slice();
                    VirtualFS.viewingTrash = t.viewingTrash;
                }
            },

            switchTo: function(id) {
                this.syncToActive();
                this.activeId = id;
                this.syncFromActive();
                explorerHistory = [VirtualFS.getPathString()];
                explorerHistoryIndex = 0;
                renderExplorer();
            },

            closeTab: function(id) {
                const idx = this.tabs.findIndex(t => t.id === id);
                if (idx === -1) return 'noop';
                if (this.tabs.length === 1) return 'closeWindow';
                this.tabs.splice(idx, 1);
                if (this.activeId === id) {
                    this.activeId = this.tabs[Math.max(0, idx - 1)].id;
                    this.syncFromActive();
                }
                return 'closed';
            }
        };

        function explorerTabLabel(tab) {
            if (tab.id === ExplorerTabs.activeId) {
                if (VirtualFS.viewingTrash) return t('explorer.trash', '🗑️ Çöp Kutusu');
                if (!VirtualFS.currentPath.length) return t('explorer.this_pc', '💻 Bilgisayarım');
                return VirtualFS.currentPath[VirtualFS.currentPath.length - 1];
            }
            if (tab.viewingTrash) return t('explorer.trash', '🗑️ Çöp Kutusu');
            if (!tab.path.length) return t('explorer.this_pc', '💻 Bilgisayarım');
            return tab.path[tab.path.length - 1];
        }

        function explorerTabBarHtml() {
            ExplorerTabs.init();
            const tabsHtml = ExplorerTabs.tabs.map(t => `
                <div class="explorer-tab ${t.id === ExplorerTabs.activeId ? 'active' : ''}" onclick="ExplorerTabs.switchTo(${t.id})"
                     ondragover="explorerTabDragOver(event, ${t.id})" ondragleave="explorerTabDragLeave(event)" ondrop="explorerTabDrop(event, ${t.id})">
                    <span class="et-label">${explorerTabLabel(t)}</span>
                    ${ExplorerTabs.tabs.length > 1 ? `<span class="et-close" onclick="event.stopPropagation(); explorerCloseTab(${t.id})">✕</span>` : ''}
                </div>
            `).join('');
            return `<div class="explorer-tabbar">${tabsHtml}<div class="et-new" onclick="explorerNewTab()">+</div></div>`;
        }

        function explorerNewTab() {
            ExplorerTabs.syncToActive();
            ExplorerTabs.newTab([], false, true);
            ExplorerTabs.syncFromActive();
            explorerHistory = [VirtualFS.getPathString()];
            explorerHistoryIndex = 0;
            renderExplorer();
        }

        function explorerCloseTab(id) {
            const result = ExplorerTabs.closeTab(id);
            if (result === 'closeWindow') {
                closeWindow(document.querySelector('.window[data-app="explorer"]'));
                return;
            }
            explorerHistory = [VirtualFS.getPathString()];
            explorerHistoryIndex = 0;
            renderExplorer();
        }

        let ExplorerRealState = { active: false, mountName: null, handleStack: [], nameStack: [] };

        function explorerRealFsSidebarHtml() {
            if (typeof RealFS === 'undefined' || !RealFS.supported) return '';
            const esc = Security.escapeHtml;
            return `
                <div style="color:#888;font-size:11px;padding:8px 8px 4px;text-transform:uppercase;letter-spacing:0.5px;border-top:1px solid rgba(255,255,255,0.04);margin-top:8px;">${t('explorer.real_folders', '🖴 Bağlı Gerçek Klasörler')}</div>
                ${RealFS.mounts.map(m => `
                    <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:6px;"
                         onmouseover="this.style.background='rgba(255,255,255,0.04)'"
                         onmouseout="this.style.background='transparent'">
                        <span style="display:flex;align-items:center;gap:8px;overflow:hidden;" onclick="explorerOpenRealMount('${Security.jsArg(m.name)}')">
                            <span>🖴</span> <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</span>
                        </span>
                        <span onclick="event.stopPropagation();explorerRealUnmount('${Security.jsArg(m.name)}')" title="${t('explorer.real_unmount', 'Bağlantıyı kaldır')}" style="color:#666;padding:0 2px;">✕</span>
                    </div>
                `).join('')}
                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#00D4FF;font-size:12.5px;display:flex;align-items:center;gap:8px;"
                     onmouseover="this.style.background='rgba(0,212,255,0.08)'"
                     onmouseout="this.style.background='transparent'"
                     onclick="explorerRealMountNew()">
                    <span>➕</span> ${t('explorer.real_mount_new', 'Gerçek Klasör Bağla')}
                </div>
            `;
        }

        async function explorerRealMountNew() {
            if (typeof RealFS === 'undefined' || !RealFS.supported) {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_unsupported', 'Bu tarayıcı gerçek klasör bağlamayı desteklemiyor (Chrome/Edge gerekir).'), '❌');
                return;
            }
            const result = await RealFS.mountNew();
            if (result.ok) {
                showNotification(t('explorer.real_mounted_title', '🖴 Klasör Bağlandı'), t('explorer.real_mounted_msg', '"{name}" artık Explorer\'da erişilebilir.', { name: result.name }), '🖴', true);
                renderExplorer();
            } else if (result.reason !== 'cancelled') {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_mount_failed', 'Klasör bağlanamadı.'), '❌');
            }
        }

        async function explorerRealUnmount(name) {
            const ok = await osDialog({
                icon: '🖴',
                title: t('explorer.real_unmount_confirm', 'Bağlantı kaldırılsın mı?'),
                message: t('explorer.real_unmount_desc', 'Bu, sadece BerkeOS ile bağlantıyı keser — gerçek klasördeki hiçbir dosyaya dokunulmaz.'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('explorer.real_unmount', 'Bağlantıyı kaldır'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;
            if (ExplorerRealState.active && ExplorerRealState.mountName === name) explorerRealBackToVfs();
            await RealFS.unmount(name);
            renderExplorer();
        }

        async function explorerOpenRealMount(name) {
            const mount = RealFS.getMount(name);
            if (!mount) return;
            const granted = await RealFS.ensurePermission(mount.handle);
            if (!granted) {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_permission_denied', 'Bu klasöre erişim izni verilmedi.'), '❌');
                return;
            }
            ExplorerRealState = { active: true, mountName: name, handleStack: [mount.handle], nameStack: [name] };
            renderExplorer();
        }

        function explorerRealBackToVfs() {
            ExplorerRealState = { active: false, mountName: null, handleStack: [], nameStack: [] };
            renderExplorer();
        }

        async function explorerRealCd(entry) {
            if (entry.kind !== 'directory') return;
            const handle = entry.handle || (window.REAL_ENTRY_HANDLES && REAL_ENTRY_HANDLES[entry.name]);
            if (!handle) return;
            ExplorerRealState.handleStack.push(handle);
            ExplorerRealState.nameStack.push(entry.name);
            renderExplorer();
        }

        function explorerRealUp() {
            if (ExplorerRealState.handleStack.length <= 1) return;
            ExplorerRealState.handleStack.pop();
            ExplorerRealState.nameStack.pop();
            renderExplorer();
        }

        function explorerRealCurrentHandle() {
            return ExplorerRealState.handleStack[ExplorerRealState.handleStack.length - 1];
        }

        function explorerRealTextEditorOverlay(entry, content) {
            const esc = Security.escapeHtml;
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:99999;display:flex;align-items:center;justify-content:center;';
            overlay.innerHTML = `
                <div style="width:min(720px,90vw);height:min(560px,80vh);background:#1a1f2b;border:1px solid rgba(255,255,255,0.08);border-radius:10px;display:flex;flex-direction:column;overflow:hidden;">
                    <div style="padding:10px 14px;font-size:13px;color:#fff;background:rgba(0,0,0,0.2);display:flex;justify-content:space-between;align-items:center;">
                        <span>${IconSettings.render('file',{size:14})} ${esc(entry.name)} <span style="color:#666;font-size:11px;">— ${esc(ExplorerRealState.mountName)}${ExplorerRealState.nameStack.slice(1).map(n=>'/'+esc(n)).join('')}</span></span>
                        <span style="cursor:pointer;color:#888;" id="real-editor-close">✕</span>
                    </div>
                    <textarea id="real-editor-textarea" spellcheck="false" style="flex:1;background:#11151d;color:#ddd;border:none;outline:none;padding:12px;font-family:'JetBrains Mono',monospace;font-size:13px;resize:none;">${esc(content)}</textarea>
                    <div style="padding:8px 12px;display:flex;justify-content:flex-end;gap:8px;background:rgba(0,0,0,0.2);">
                        <button id="real-editor-cancel" style="padding:6px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;cursor:pointer;">${t('common.cancel', 'Vazgeç')}</button>
                        <button id="real-editor-save" style="padding:6px 14px;background:rgba(0,212,255,0.18);border:1px solid rgba(0,212,255,0.3);border-radius:6px;color:#00D4FF;cursor:pointer;">💾 ${t('common.save', 'Kaydet')}</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            const close = () => overlay.remove();
            overlay.querySelector('#real-editor-close').onclick = close;
            overlay.querySelector('#real-editor-cancel').onclick = close;
            overlay.querySelector('#real-editor-save').onclick = async () => {
                const val = overlay.querySelector('#real-editor-textarea').value;
                try {
                    await RealFS.writeTextFile(explorerRealCurrentHandle(), entry.name, val);
                    showNotification(t('explorer.real_saved_title', '💾 Kaydedildi'), t('explorer.real_saved_msg', '"{name}" gerçek diske yazıldı.', { name: entry.name }), '💾', true);
                    close();
                } catch (e) {
                    console.error('BerkeOS: gerçek dosya kaydetme hatası', e);
                    showNotification(t('common.error', '❌ Hata'), t('explorer.real_save_failed', 'Kaydedilemedi.'), '❌');
                }
            };
        }

        const REAL_TEXT_EXTENSIONS = ['txt','md','json','js','ts','css','html','htm','xml','csv','log','yml','yaml','ini','conf','sh','py','c','cpp','h','java','ts','tsx','jsx'];

        async function explorerRealOpenEntry(entry) {
            if (entry.kind === 'directory') return explorerRealCd(entry);
            const handle = entry.handle || (window.REAL_ENTRY_HANDLES && REAL_ENTRY_HANDLES[entry.name]);
            if (!handle) return;
            const ext = entry.name.split('.').pop().toLowerCase();
            if (!REAL_TEXT_EXTENSIONS.includes(ext)) {
                showNotification(t('explorer.real_binary_title', 'ℹ️ Metin Dışı Dosya'), t('explorer.real_binary_msg', 'Bu dosya türü tarayıcı içinde önizlenemiyor/düzenlenemiyor. Yanındaki ⬇️ ile bilgisayarına indirebilirsin.'), 'ℹ️');
                return;
            }
            try {
                const content = await RealFS.readTextFile(handle);
                explorerRealTextEditorOverlay({ name: entry.name, handle }, content);
            } catch (e) {
                console.error('BerkeOS: gerçek dosya okuma hatası', e);
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_read_failed', 'Dosya okunamadı.'), '❌');
            }
        }

        async function explorerRealDownloadEntry(entry) {
            if (entry.kind !== 'file') return;
            const file = await entry.handle.getFile();
            const url = URL.createObjectURL(file);
            const a = document.createElement('a');
            a.href = url; a.download = entry.name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        }

        async function explorerRealNewFolder() {
            const name = prompt(t('explorer.new_folder_prompt', 'Yeni klasör adı:'), t('explorer.new_folder_default', 'Yeni Klasör'));
            if (!name) return;
            try {
                await RealFS.createFolder(explorerRealCurrentHandle(), name);
                renderExplorer();
            } catch (e) {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_create_failed', 'Klasör oluşturulamadı.'), '❌');
            }
        }

        async function explorerRealNewFile() {
            const name = prompt(t('explorer.new_file_prompt', 'Yeni dosya adı:'), 'yeni-dosya.txt');
            if (!name) return;
            try {
                await RealFS.writeTextFile(explorerRealCurrentHandle(), name, '');
                renderExplorer();
            } catch (e) {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_create_failed', 'Dosya oluşturulamadı.'), '❌');
            }
        }

        async function explorerRealDelete(entry) {
            const ok = await osDialog({
                icon: '🗑️',
                title: t('explorer.real_delete_confirm', '"{name}" GERÇEKTEN silinsin mi?', { name: entry.name }),
                message: t('explorer.real_delete_desc', 'Bu, Çöp Kutusu\'na taşımaz — doğrudan diskinden kalıcı olarak siler.'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('common.delete', 'Sil'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;
            try {
                await RealFS.deleteEntry(explorerRealCurrentHandle(), entry.name);
                renderExplorer();
            } catch (e) {
                showNotification(t('common.error', '❌ Hata'), t('explorer.real_delete_failed', 'Silinemedi.'), '❌');
            }
        }

        function explorerRealUploadFile() {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.style.display = 'none';
            input.onchange = async () => {
                const dir = explorerRealCurrentHandle();
                for (const file of input.files) {
                    try { await RealFS.writeBlobFile(dir, file.name, file); }
                    catch (e) { console.error('BerkeOS: gerçek dosya yükleme hatası', e); }
                }
                input.remove();
                renderExplorer();
            };
            document.body.appendChild(input);
            input.click();
        }

        async function renderExplorerReal(body, quickAccess) {
            const dir = explorerRealCurrentHandle();
            const entries = await RealFS.listDir(dir);
            const esc = Security.escapeHtml;
            const breadcrumb = ExplorerRealState.nameStack.join(' / ');

            let sizes = {};
            for (const e of entries) {
                if (e.kind === 'file') {
                    try { sizes[e.name] = RealFS.formatSize((await e.handle.getFile()).size); }
                    catch (err) { sizes[e.name] = ''; }
                } else sizes[e.name] = '';
            }

            if (typeof explorerGlassRealHtml === 'function') {
                try {
                    window.REAL_ENTRY_HANDLES = {};
                    entries.forEach(e => { REAL_ENTRY_HANDLES[e.name] = e.handle; });
                    body.innerHTML = explorerGlassRealHtml({ entries, sizes });
                    if (typeof explorerGlassAfter === 'function') explorerGlassAfter(body);
                    return;
                } catch (err) { console.error('Explorer glass gerçek klasör:', err); }
            }

            const html = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.2);">
                    <div style="display:flex;gap:8px;padding:8px 12px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.04);flex-wrap:wrap;align-items:center;">
                        <button onclick="explorerRealBackToVfs()" title="${t('explorer.real_back_to_vfs', 'Sanal Dosya Sistemine Dön')}" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">🏠</button>
                        <button onclick="explorerRealUp()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">⬆</button>
                        <div style="flex:1;padding:4px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#fff;font-size:13px;">🖴 ${esc(breadcrumb)}</div>
                        <button onclick="explorerRealNewFolder()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;font-size:12px;">${IconSettings.render('folder',{photo:true,size:13})}+</button>
                        <button onclick="explorerRealNewFile()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;font-size:12px;">${IconSettings.render('file',{size:13})}+</button>
                        <button onclick="explorerRealUploadFile()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;font-size:12px;">⬆️ ${t('explorer.real_upload', 'Yükle')}</button>
                    </div>
                    <div style="display:flex;flex:1;overflow:hidden;">
                        <div style="width:200px;background:rgba(0,0,0,0.15);padding:8px;overflow-y:auto;border-right:1px solid rgba(255,255,255,0.04);">
                            <div style="color:#888;font-size:11px;padding:4px 8px;text-transform:uppercase;letter-spacing:0.5px;">${t('explorer.quick_access', '📌 Hızlı Erişim')}</div>
                            ${quickAccess.map(f => `
                                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;"
                                     onclick="explorerRealBackToVfs();explorerQuickAccess('${Security.jsArg(f)}')">
                                    <span>${IconSettings.render('folder',{photo:true,size:14})}</span> ${explorerFolderLabel(f)}
                                </div>
                            `).join('')}
                            ${explorerRealFsSidebarHtml()}
                        </div>
                        <div style="flex:1;padding:8px;overflow-y:auto;background:rgba(0,0,0,0.1);">
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px;color:#666;padding:4px 8px;border-bottom:1px solid rgba(255,255,255,0.04);">
                                <span>${IconSettings.render('file',{size:13})} ${t('explorer.col_name', 'İsim')}</span>
                                <span style="text-align:right;">${t('explorer.col_size', 'Boyut')}</span>
                            </div>
                            ${entries.length === 0 ? `<div style="color:#666;text-align:center;padding:40px;">${t('explorer.empty_folder', '📭 Bu klasör boş — dosya sürükleyip bırakabilirsiniz')}</div>` :
                            entries.map(e => `
                                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;justify-content:space-between;align-items:center;"
                                     onmouseover="this.style.background='rgba(255,255,255,0.04)'"
                                     onmouseout="this.style.background='transparent'"
                                     onclick="explorerRealOpenEntry({name:'${Security.jsArg(e.name)}',kind:'${e.kind}'})"
                                     data-real-entry="${esc(e.name)}">
                                    <span style="display:flex;align-items:center;gap:8px;overflow:hidden;">
                                        <span>${IconSettings.render(e.kind === 'directory' ? 'folder' : 'file',{size:14})}</span>
                                        <span class="explorer-name-label">${esc(e.name)}</span>
                                    </span>
                                    <span style="display:flex;align-items:center;gap:8px;">
                                        <span style="color:#666;font-size:11px;">${sizes[e.name] || ''}</span>
                                        ${e.kind === 'file' ? `<span onclick="event.stopPropagation();explorerRealDownloadEntry({kind:'file',handle:REAL_ENTRY_HANDLES['${Security.jsArg(e.name)}']})" title="${t('explorer.real_download', 'İndir')}" style="color:#888;">⬇️</span>` : ''}
                                        <span onclick="event.stopPropagation();explorerRealDelete({name:'${Security.jsArg(e.name)}'})" title="${t('common.delete', 'Sil')}" style="color:#888;">${IconSettings.render('trash',{size:13})}</span>
                                    </span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div style="padding:4px 12px;background:rgba(0,0,0,0.2);border-top:1px solid rgba(255,255,255,0.04);font-size:11px;color:#666;">
                        <span>🖴 ${t('explorer.real_live_notice', 'Bu klasör gerçek diskinizden okunuyor — burada yaptığınız değişiklikler gerçektir.')}</span>
                    </div>
                </div>
            `;
            window.REAL_ENTRY_HANDLES = {};
            entries.forEach(e => { REAL_ENTRY_HANDLES[e.name] = e.handle; });
            body.innerHTML = html;
        }

        function renderExplorer() {
            const win = document.querySelector('.window[data-app="explorer"]');
            if (!win) return;
            const body = win.querySelector('.window-body');

            try { VirtualFS.ensureHome(); } catch (e) {}
            if (!_explorerMediaRepairDone) {
                _explorerMediaRepairDone = true;
                try { MediaKind.repairAll(); } catch (e) { console.warn('Medya onarımı başarısız:', e); }
            }
            const quickAccess = ['Masaüstü', 'Belgelerim', 'Müzik', 'Resimler', 'Videolar', 'İndirilenler'];

            if (ExplorerRealState.active) {
                renderExplorerReal(body, quickAccess);
                return;
            }

            if (VirtualFS.viewingTrash) {
                renderExplorerTrash(body, quickAccess);
                return;
            }

            const items = VirtualFS.listDir();
            const dirRefForThumbs = VirtualFS.getCurrentDir();
            const path = VirtualFS.getPathString();

            if (explorerSearchQuery.trim()) {
                renderExplorerSearchResults(body, quickAccess, explorerSearchQuery);
                return;
            }

            if (typeof explorerGlassHtml === 'function') {
                try {
                    body.innerHTML = explorerGlassHtml({ items, dirRef: dirRefForThumbs, path, quickAccess });
                    setupExplorerDropZone(body);
                    if (typeof explorerGlassAfter === 'function') explorerGlassAfter(body);
                    return;
                } catch (err) { console.error('Explorer glass görünümü:', err); }
            }

            let html = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.2);">
                    ${explorerTabBarHtml()}
                    <div style="display:flex;gap:8px;padding:8px 12px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.04);flex-wrap:wrap;">
                        <button onclick="explorerBack()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">◀</button>
                        <button onclick="explorerForward()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">▶</button>
                        <button onclick="explorerUp()" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">⬆</button>
                        <input id="explorer-path" style="flex:1;padding:4px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#fff;font-size:13px;outline:none;" 
                               value="${path}" readonly onclick="this.select()">
                        <input id="explorer-search-box" style="width:150px;padding:4px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#fff;font-size:13px;outline:none;"
                               placeholder="${t('explorer.search_placeholder', '🔍 Ara...')}" value="${Security.escapeHtml(explorerSearchQuery)}" oninput="explorerSearchInput(this.value, this.selectionStart)">
                        <button onclick="renderExplorer()" style="padding:4px 12px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.15);border-radius:6px;color:#00D4FF;cursor:pointer;">${IconSettings.render('refresh',{size:14})}</button>
                    </div>
                    <div style="display:flex;flex:1;overflow:hidden;">
                        <div style="width:200px;background:rgba(0,0,0,0.15);padding:8px;overflow-y:auto;border-right:1px solid rgba(255,255,255,0.04);">
                            <div style="color:#888;font-size:11px;padding:4px 8px;text-transform:uppercase;letter-spacing:0.5px;">${t('explorer.quick_access', '📌 Hızlı Erişim')}</div>
                            ${quickAccess.map(f => `
                                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;"
                                     onmouseover="this.style.background='rgba(255,255,255,0.04)'" 
                                     onmouseout="this.style.background='transparent'"
                                     onclick="explorerQuickAccess('${Security.jsArg(f)}')">
                                    <span>${IconSettings.render('folder',{photo:true,size:14})}</span> ${explorerFolderLabel(f)}
                                </div>
                            `).join('')}
                            <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;"
                                 onmouseover="this.style.background='rgba(255,255,255,0.04)'"
                                 onmouseout="this.style.background='transparent'"
                                 onclick="explorerOpenTrash()">
                                <span>${IconSettings.render('trash',{size:14})}</span> ${t('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', '')}${VirtualFS.trash.length ? ` (${VirtualFS.trash.length})` : ''}
                            </div>
                            <div style="color:#888;font-size:11px;padding:8px 8px 4px;text-transform:uppercase;letter-spacing:0.5px;border-top:1px solid rgba(255,255,255,0.04);margin-top:8px;">${t('explorer.this_computer', '💻 Bu Bilgisayar')}</div>
                            ${Object.keys(VirtualFS.root.children).map(f => `
                                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;"
                                     onmouseover="this.style.background='rgba(255,255,255,0.04)'" 
                                     onmouseout="this.style.background='transparent'"
                                     onclick="explorerCd('${Security.jsArg(f)}')">
                                    <span>💻</span> ${explorerFolderLabel(f)}
                                </div>
                            `).join('')}
                            ${explorerRealFsSidebarHtml()}
                        </div>
                        <div style="flex:1;padding:8px;overflow-y:auto;background:rgba(0,0,0,0.1);" id="explorer-drop-target"
                             oncontextmenu="showExplorerEmptyContext(event)">
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px;color:#666;padding:4px 8px;border-bottom:1px solid rgba(255,255,255,0.04);">
                                <span>${IconSettings.render('file',{size:13})} ${t('explorer.col_name', 'İsim')}</span>
                                <span style="text-align:right;">${t('explorer.col_size', 'Boyut')}</span>
                            </div>
                            ${items.length === 0 ? `<div style="color:#666;text-align:center;padding:40px;">${t('explorer.empty_folder', '📭 Bu klasör boş — dosya sürükleyip bırakabilirsiniz')}</div>` :
                            items.map(item => `
                                <div data-explorer-name="${Security.escapeHtml(item.name)}" draggable="true" style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;justify-content:space-between;align-items:center;${ExplorerSelection.has(item.name) ? 'background:rgba(0,212,255,0.16);outline:1px solid rgba(0,212,255,0.4);' : ''}"
                                     onmouseover="if(!${ExplorerSelection.has(item.name)}) this.style.background='rgba(255,255,255,0.04)'"
                                     onmouseout="if(!${ExplorerSelection.has(item.name)}) this.style.background='transparent'"
                                     onclick="explorerItemClick(event, '${Security.jsArg(item.name)}', '${item.type}')"
                                     oncontextmenu="showExplorerContext(event, '${Security.jsArg(item.name)}', '${item.type}')"
                                     ondragstart="explorerRowDragStart(event, '${Security.jsArg(item.name)}')"
                                     ondragover="explorerRowDragOver(event, '${item.type}')"
                                     ondragleave="explorerRowDragLeave(event)"
                                     ondrop="explorerRowDrop(event, '${Security.jsArg(item.name)}', '${item.type}')">
                                    <div style="display:flex;align-items:center;gap:8px;overflow:hidden;">
                                        ${explorerThumbHtml(item, dirRefForThumbs)}
                                        <span class="explorer-name-label">${item.name}</span>${typeof LiteFiles !== 'undefined' ? LiteFiles.chips(item) : ''}
                                    </div>
                                    <span style="color:#666;font-size:11px;">${item.size}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div style="padding:4px 12px;background:rgba(0,0,0,0.2);border-top:1px solid rgba(255,255,255,0.04);display:flex;justify-content:space-between;font-size:11px;color:#666;">
                        <span>${IconSettings.render('folderOpen',{photo:true,size:13})} ${path}</span>
                        <span>${IconSettings.render('file',{size:13})} ${items.length} ${t('explorer.items_unit', 'öğe')}${ExplorerSelection.names.size ? ` · ${ExplorerSelection.names.size} ${t('explorer.selected_unit', 'seçili')}` : ''}</span>
                    </div>
                </div>
            `;

            body.innerHTML = html;
            setupExplorerDropZone(body);
        }

        function explorerItemClick(e, name, type) {
            ExplorerSelection.sync();
            const items = VirtualFS.listDir();
            const names = items.map(i => i.name);

            if (e.ctrlKey || e.metaKey) {
                if (ExplorerSelection.has(name)) ExplorerSelection.names.delete(name);
                else ExplorerSelection.names.add(name);
                ExplorerSelection.anchor = name;
                renderExplorer();
                return;
            }
            if (e.shiftKey && ExplorerSelection.anchor) {
                const a = names.indexOf(ExplorerSelection.anchor);
                const b = names.indexOf(name);
                if (a !== -1 && b !== -1) {
                    const [start, end] = a < b ? [a, b] : [b, a];
                    ExplorerSelection.names = new Set(names.slice(start, end + 1));
                    renderExplorer();
                    return;
                }
            }

            ExplorerSelection.clear();
            if (type === 'folder') explorerCd(name);
            else explorerOpenFile(name);
        }

        function showExplorerEmptyContext(e) {
            if (e.target.closest('[oncontextmenu*="showExplorerContext"]')) return;
            e.preventDefault();
            e.stopPropagation();

            let menu = document.getElementById('explorer-context-menu');
            if (!menu) {
                menu = document.createElement('div');
                menu.id = 'explorer-context-menu';
                document.body.appendChild(menu);
            }

            const canPaste = VirtualFS.hasClipboard();
            menu.innerHTML = `
                <div class="item" style="${canPaste ? '' : 'opacity:0.4;pointer-events:none;'}" onclick="explorerContextAction('paste', null)"><span class="icon" data-icon="clipboard"></span> ${t('explorer.paste', 'Yapıştır')}</div>
                <div class="divider"></div>
                <div class="item" onclick="explorerContextAction('newFolder', null)"><span class="icon" data-icon="folder"></span> ${t('explorer.new_folder', 'Yeni Klasör')}</div>
                <div class="item" onclick="explorerContextAction('newFile', null)"><span class="icon" data-icon="file"></span> ${t('explorer.new_file', 'Yeni Dosya')}</div>
                <div class="divider"></div>
                <div class="item" onclick="explorerContextAction('refresh', null)"><span class="icon" data-icon="refresh"></span> ${t('explorer.refresh', 'Yenile')}</div>
                <div class="item" onclick="explorerContextAction('repairMedia', null)"><span class="icon" data-icon="refresh"></span> ${t('explorer.repair_media', 'Medya Dosyalarını Düzelt')}</div>
            `;
            IconSettings.applyAll();
            menu.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
            menu.style.top = Math.min(e.clientY, window.innerHeight - 200) + 'px';
            menu.classList.add('active');

            setTimeout(() => {
                document.addEventListener('click', function closeMenu() {
                    menu.classList.remove('active');
                    document.removeEventListener('click', closeMenu);
                }, { once: true });
            }, 10);
        }


        const QuickLook = {
            el: null,
            close: function() { if (this.el) { this.el.querySelectorAll('video,audio').forEach(m => m.pause()); this.el.remove(); this.el = null; } },
            open: function(name, win) {
                const dir = VirtualFS.getCurrentDir(), node = dir && dir.children && dir.children[name];
                if (!node) return;
                this.close();
                const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                const ov = document.createElement('div');
                ov.style.cssText = 'position:absolute;inset:0;z-index:30;background:rgba(10,12,18,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;color:#eee;font:13px system-ui,sans-serif;';
                let inner = '';
                const content = node.content || '';
                if (node.type !== 'file') {
                    const n = node.children ? Object.keys(node.children).length : 0;
                    inner = `<div style="font-size:64px">📁</div><div>${n} ${esc(t('explorer.items_unit', 'öğe'))}</div>`;
                } else {
                    const kind = (typeof MediaKind !== 'undefined') ? MediaKind.kindOf(name, content) : '';
                    const ext = name.split('.').pop().toLowerCase();
                    if (kind === 'image' && /^data:image\//.test(content)) inner = `<img src="${esc(content)}" style="max-width:100%;max-height:calc(100% - 40px);object-fit:contain;border-radius:6px">`;
                    else if (kind === 'video' && /^data:video\//.test(content)) inner = `<video src="${esc(content)}" controls autoplay style="max-width:100%;max-height:calc(100% - 40px);border-radius:6px"></video>`;
                    else if (kind === 'audio' && /^data:audio\//.test(content)) inner = `<div style="font-size:56px">🎵</div><audio src="${esc(content)}" controls autoplay style="margin-top:10px"></audio>`;
                    else if (typeof content === 'string' && !content.startsWith('data:') && /^(txt|md|log|js|json|html|css|py|csv|xml|yml|yaml|ini|cfg|ts|sh|bat)$/.test(ext))
                        inner = `<pre style="width:100%;flex:1;margin:0;overflow:auto;background:rgba(255,255,255,.05);border-radius:8px;padding:10px;white-space:pre-wrap;word-break:break-word;font:12px ui-monospace,Consolas,monospace;min-height:0">${esc(content.slice(0, 6000))}${content.length > 6000 ? '\n…' : ''}</pre>`;
                    else inner = `<div style="font-size:64px">📄</div><div>${esc(ext.toUpperCase())} · ${(String(content).length / 1024).toFixed(1)} KB</div>`;
                }
                ov.innerHTML = `<div style="width:100%;display:flex;gap:8px;align-items:center;margin-bottom:8px"><b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</b><span style="opacity:.6">${esc(tl('l.explorer.space_esc_close'))}</span></div>${inner}`;
                ov.onclick = (e) => { if (e.target === ov) this.close(); };
                const host = win.querySelector('.window-body') || win; host.style.position = host.style.position || 'relative';
                host.appendChild(ov); this.el = ov;
            }
        };

        document.addEventListener('keydown', function(e) {
            const explorerWindow = document.querySelector('.window[data-app="explorer"].active');
            if (!explorerWindow) return;
            const tag = (e.target.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
            if (VirtualFS.viewingTrash) return;

            ExplorerSelection.sync();

            if (QuickLook.el && (e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); QuickLook.close(); return; }
            if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && ExplorerSelection.names.size === 1) {
                e.preventDefault(); QuickLook.open(Array.from(ExplorerSelection.names)[0], explorerWindow); return;
            }

            if (e.key === 'Escape') {
                if (ExplorerSelection.names.size) { ExplorerSelection.clear(); renderExplorer(); }
                return;
            }
            if (!(e.ctrlKey || e.metaKey)) {
                if (e.key === 'F2' && ExplorerSelection.names.size === 1) {
                    e.preventDefault();
                    explorerStartRename(Array.from(ExplorerSelection.names)[0]);
                    return;
                }
                if (e.key === 'Delete' && ExplorerSelection.names.size) {
                    e.preventDefault();
                    const names = Array.from(ExplorerSelection.names);
                    if (confirm(t('explorer.move_trash_confirm_multi', null, {count: names.length}))) {
                        VirtualFS.beginBatch();
                        names.forEach(n => VirtualFS.moveToTrash(n));
                        VirtualFS.endBatch();
                        showNotification(t('explorer.moved_to_trash', '🗑️ Çöp Kutusuna Taşındı'), t('explorer.items_moved_to_trash', null, {count: names.length}), '🗑️', true);
                        ExplorerSelection.clear();
                        renderExplorer();
                    }
                }
                return;
            }

            if (e.key === 'a' || e.key === 'A') {
                e.preventDefault();
                const items = VirtualFS.listDir();
                ExplorerSelection.names = new Set(items.map(i => i.name));
                renderExplorer();
            } else if ((e.key === 'c' || e.key === 'C') && ExplorerSelection.names.size) {
                e.preventDefault();
                if (VirtualFS.copyMultipleToClipboard(Array.from(ExplorerSelection.names))) {
                    showNotification(t('explorer.copied', '📋 Kopyalandı'), t('explorer.items_copied', null, {count: ExplorerSelection.names.size}), '📋', true);
                }
            } else if ((e.key === 'x' || e.key === 'X') && ExplorerSelection.names.size) {
                e.preventDefault();
                if (VirtualFS.cutMultipleToClipboard(Array.from(ExplorerSelection.names))) {
                    showNotification(t('explorer.cut', '✂️ Kesildi'), t('explorer.items_cut', null, {count: ExplorerSelection.names.size}), '✂️', true);
                }
            } else if (e.key === 'v' || e.key === 'V') {
                e.preventDefault();
                explorerContextAction('paste', null);
            } else if ((e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
                e.preventDefault();
                if (VirtualFS.undo()) {
                    ExplorerSelection.clear();
                    renderExplorer();
                    showNotification(t('explorer.undo_done', '↩️ Geri Alındı'), t('explorer.undo_done_msg', 'Son dosya işlemi geri alındı.'), '↩️', true);
                } else {
                    showNotification(t('explorer.undo_empty', '↩️ Geri Alınacak İşlem Yok'), t('explorer.undo_empty_msg', 'Geri alınacak bir dosya işlemi bulunamadı.'), 'ℹ️');
                }
            } else if ((e.key === 'y' || e.key === 'Y') || ((e.key === 'z' || e.key === 'Z') && e.shiftKey)) {
                e.preventDefault();
                if (VirtualFS.redo()) {
                    ExplorerSelection.clear();
                    renderExplorer();
                    showNotification(t('explorer.redo_done', '↪️ Yinelendi'), t('explorer.redo_done_msg', 'Geri alınan dosya işlemi yeniden uygulandı.'), '↪️', true);
                } else {
                    showNotification(t('explorer.redo_empty', '↪️ Yinelenecek İşlem Yok'), t('explorer.redo_empty_msg', 'Yinelenecek bir dosya işlemi bulunamadı.'), 'ℹ️');
                }
            }
        });

        function renderExplorerTrash(body, quickAccess) {
            if (typeof explorerGlassTrashHtml === 'function') {
                try { body.innerHTML = explorerGlassTrashHtml(); if (window.explorerGlassAfter) explorerGlassAfter(body); return; }
                catch (err) { console.error('Explorer glass çöp kutusu:', err); }
            }
            const items = VirtualFS.trash.slice().reverse();
            let html = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.2);">
                    ${explorerTabBarHtml()}
                    <div style="display:flex;gap:8px;padding:8px 12px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.04);flex-wrap:wrap;align-items:center;">
                        <button onclick="explorerQuickAccess('Masaüstü')" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">⬆</button>
                        <div style="flex:1;font-size:13px;color:#fff;">${t('explorer.trash', '🗑️ Çöp Kutusu')}</div>
                        ${typeof TrashPolicy !== 'undefined' ? `<label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#999;" title="${tl('l.explorer.items_in_the_recycle_bin_are_permane')}">🧹 ${tl('l.explorer.auto_delete')}<select onchange="explorerSetTrashRetention(this.value)" style="padding:3px 6px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#fff;font-size:11.5px;">${TrashPolicy.OPTIONS.map(d => `<option value="${d}" ${TrashPolicy.days === d ? 'selected' : ''} style="color:#000">${TrashPolicy.label(d)}</option>`).join('')}</select></label>` : ''}
                        <button onclick="explorerEmptyTrash()" style="padding:4px 12px;background:rgba(255,71,87,0.15);border:1px solid rgba(255,71,87,0.3);border-radius:6px;color:#ff8a94;cursor:pointer;font-size:12px;">${t('explorer.empty_trash_btn', 'Boşalt')}</button>
                    </div>
                    <div style="display:flex;flex:1;overflow:hidden;">
                        <div style="width:200px;background:rgba(0,0,0,0.15);padding:8px;overflow-y:auto;border-right:1px solid rgba(255,255,255,0.04);">
                            <div style="color:#888;font-size:11px;padding:4px 8px;text-transform:uppercase;letter-spacing:0.5px;">${t('explorer.quick_access', '📌 Hızlı Erişim')}</div>
                            ${quickAccess.map(f => `
                                <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;"
                                     onmouseover="this.style.background='rgba(255,255,255,0.04)'"
                                     onmouseout="this.style.background='transparent'"
                                     onclick="explorerQuickAccess('${Security.jsArg(f)}')">
                                    <span>${IconSettings.render('folder',{photo:true,size:14})}</span> ${explorerFolderLabel(f)}
                                </div>
                            `).join('')}
                            <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#fff;font-size:13px;display:flex;align-items:center;gap:8px;background:rgba(0,212,255,0.08);">
                                <span>${IconSettings.render('trash',{size:14})}</span> ${t('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', '')}
                            </div>
                        </div>
                        <div style="flex:1;padding:8px;overflow-y:auto;background:rgba(0,0,0,0.1);">
                            ${items.length === 0 ? `<div style="color:#666;text-align:center;padding:40px;">${t('explorer.trash_empty', '🗑️ Çöp kutusu boş')}</div>` :
                            items.map(t => `
                                <div style="padding:8px;border-radius:8px;color:#ccc;font-size:13px;display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.03);margin-bottom:4px;">
                                    <div style="display:flex;align-items:center;gap:8px;">
                                        <span>${IconSettings.render(t.data.type === 'folder' ? 'folder' : 'file',{size:14})}</span>
                                        <div>
                                            <div>${t.name}</div>
                                            <div style="color:#666;font-size:10.5px;">${window.t('explorer.deleted_at')}: ${new Date(t.deletedAt).toLocaleString(getCurrentLocale())} • ${window.t('explorer.location')}: C:\\BerkeOS\\${t.originalPath.join('\\\\')}${typeof TrashPolicy !== 'undefined' && TrashPolicy.leftLabel(t) ? ' • ' + TrashPolicy.leftLabel(t) : ''}</div>
                                        </div>
                                    </div>
                                    <div style="display:flex;gap:6px;">
                                        <button onclick="explorerRestoreFromTrash('${t.id}')" style="padding:4px 10px;background:rgba(0,212,255,0.12);border:1px solid rgba(0,212,255,0.25);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">${window.t('explorer.restore_btn', 'Geri Yükle')}</button>
                                        <button onclick="explorerPermanentDelete('${t.id}')" style="padding:4px 10px;background:rgba(255,71,87,0.12);border:1px solid rgba(255,71,87,0.25);border-radius:6px;color:#ff8a94;cursor:pointer;font-size:11.5px;">${window.t('explorer.permanent_delete_btn', 'Kalıcı Sil')}</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div style="padding:4px 12px;background:rgba(0,0,0,0.2);border-top:1px solid rgba(255,255,255,0.04);font-size:11px;color:#666;">
                        <span>${IconSettings.render('trash',{size:13})} ${items.length} ${t('explorer.items_unit', 'öğe')}</span>
                    </div>
                </div>
            `;
            body.innerHTML = html;
        }

        function explorerOpenTrash() {
            VirtualFS.viewingTrash = true;
            if (typeof TrashPolicy !== 'undefined') TrashPolicy.runNow(false);
            renderExplorer();
        }

        function explorerSetTrashRetention(v) {
            if (typeof TrashPolicy === 'undefined') return;
            const days = Number(v);
            const n = days ? TrashPolicy.countExpired(days) : 0;
            if (n > 0 && !confirm(tl('l.explorer.n_item_s_are_older_than_days_days_and_wi', { n, days }))) {
                renderExplorer();
                return;
            }
            TrashPolicy.set(days);
            TrashPolicy.runNow(false);
            renderExplorer();
        }

        function openRecycleBin() {
            openApp('explorer');
            setTimeout(() => explorerOpenTrash(), 150);
        }

        function explorerRestoreFromTrash(id) {
            const entry = VirtualFS.trash.find(t => t.id === id);
            if (VirtualFS.restoreFromTrash(id)) {
                showNotification(t('explorer.restored', '♻️ Geri Yüklendi'), t('explorer.item_restored_msg', null, {name: entry ? entry.name : t('explorer.new_file_default')}), '♻️');
                renderExplorer();
            }
        }

        function explorerPermanentDelete(id) {
            if (!confirm(t('explorer.delete_confirm', 'Bu öğe kalıcı olarak silinsin mi? Bu işlem geri alınamaz.'))) return;
            if (VirtualFS.permanentlyDeleteFromTrash(id)) {
                renderExplorer();
            }
        }

        function explorerEmptyTrash() {
            if (!VirtualFS.trash.length) return;
            if (!confirm(t('explorer.empty_trash_confirm', null, {count: VirtualFS.trash.length}))) return;
            const count = VirtualFS.emptyTrash();
            showNotification(t('explorer.trash_emptied', '🗑️ Çöp Kutusu Boşaltıldı'), t('explorer.items_permanently_deleted', null, {count: count}), '🗑️');
            renderExplorer();
        }

        function readFileAsAppropriate(file) {
            const textExts = ['txt', 'md', 'log', 'csv', 'json', 'js', 'css', 'html', 'htm', 'xml', 'ts', 'py', 'c', 'cpp', 'java', 'ini', 'yml', 'yaml'];
            const ext = (file.name.split('.').pop() || '').toLowerCase();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onerror = () => reject(reader.error);
                reader.onload = () => resolve(reader.result);
                if (textExts.includes(ext) && file.size < 2 * 1024 * 1024) {
                    reader.readAsText(file);
                } else {
                    reader.readAsDataURL(file);
                }
            });
        }

        async function handleFileDrop(fileList, targetDir) {
            if (!targetDir || targetDir.type !== 'folder') return;
            if (!targetDir.children) targetDir.children = {};
            const MAX_SIZE = 15 * 1024 * 1024;
            let successCount = 0, skipCount = 0, lastReject = null;

            for (const file of Array.from(fileList)) {
                if (file.size > MAX_SIZE) { skipCount++; continue; }
                let content;
                try {
                    content = await readFileAsAppropriate(file);
                } catch (e) {
                    skipCount++;
                    continue;
                }
                const realMime = MediaKind.mimeOf(content) || (file.type || '').toLowerCase();
                const baseFileName = MediaKind.reconcileName(file.name, realMime);
                let name = baseFileName;
                const dot = baseFileName.lastIndexOf('.');
                let i = 1;
                while (targetDir.children[name]) {
                    name = dot > 0 ? `${baseFileName.slice(0, dot)} (${i})${baseFileName.slice(dot)}` : `${baseFileName} (${i})`;
                    i++;
                }
                const rejectMsg = MediaKind.checkAccept(targetDir, name, content);
                if (rejectMsg) { skipCount++; lastReject = rejectMsg; continue; }
                targetDir.children[name] = {
                    type: 'file',
                    content,
                    size: VirtualFS.formatSize(content.length),
                    created: new Date().toISOString(),
                    modified: new Date().toISOString(),
                    permissions: 'rw-r--r--'
                };
                successCount++;
            }

            VirtualFS.scheduleSave();
            if (successCount) {
                showNotification(t('explorer.file_upload_title'), t('explorer.files_added', null, {count: successCount}) + (skipCount ? ' ' + t('explorer.files_skipped', null, {count: skipCount}) : ''), '📁');
            } else if (skipCount) {
                showNotification(t('explorer.file_upload_error_title'), lastReject || t('explorer.files_upload_failed', null, {count: skipCount}), '⚠️');
            }
            if (document.querySelector('.window[data-app="explorer"]') && !VirtualFS.viewingTrash) renderExplorer();
        }

        function explorerRowDragStart(e, name) {
            ExplorerSelection.sync();
            const names = (ExplorerSelection.has(name) && ExplorerSelection.names.size > 1)
                ? Array.from(ExplorerSelection.names) : [name];
            try {
                e.dataTransfer.setData('application/x-berkeos-items', JSON.stringify({ names }));
                e.dataTransfer.setData('text/plain', names.join(', '));
            } catch (err) {  }
            e.dataTransfer.effectAllowed = 'move';
        }

        function explorerRowDragOver(e, type) {
            if (type !== 'folder') return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';
            e.currentTarget.classList.add('explorer-row-drop-hover');
        }
        function explorerRowDragLeave(e) {
            e.currentTarget.classList.remove('explorer-row-drop-hover');
        }
        function explorerRowDrop(e, targetName, type) {
            if (type !== 'folder') return;
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.classList.remove('explorer-row-drop-hover');

            const targetDir = VirtualFS.getCurrentDir()?.children?.[targetName];
            if (!targetDir) return;

            if (e.dataTransfer.files && e.dataTransfer.files.length) {
                handleFileDrop(e.dataTransfer.files, targetDir);
                return;
            }
            const raw = e.dataTransfer.getData('application/x-berkeos-items');
            if (!raw) return;
            let payload;
            try { payload = JSON.parse(raw); } catch (err) { return; }
            const names = (payload.names || []).filter(n => n !== targetName);
            explorerMoveNamesToDir(names, targetDir, targetName);
        }

        function explorerTabDragOver(e, tabId) {
            if (tabId === ExplorerTabs.activeId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            e.currentTarget.classList.add('et-drop-hover');
        }
        function explorerTabDragLeave(e) {
            e.currentTarget.classList.remove('et-drop-hover');
        }
        function explorerTabDrop(e, tabId) {
            e.preventDefault();
            e.currentTarget.classList.remove('et-drop-hover');
            if (tabId === ExplorerTabs.activeId) return;
            const tab = ExplorerTabs.tabs.find(x => x.id === tabId);
            if (!tab || tab.viewingTrash) return;
            const targetDir = explorerResolveDirNode(tab.path);
            if (!targetDir) return;

            if (e.dataTransfer.files && e.dataTransfer.files.length) {
                handleFileDrop(e.dataTransfer.files, targetDir);
                return;
            }
            const raw = e.dataTransfer.getData('application/x-berkeos-items');
            if (!raw) return;
            let payload;
            try { payload = JSON.parse(raw); } catch (err) { return; }
            const label = tab.path.length ? tab.path[tab.path.length - 1] : t('explorer.this_pc', '💻 Bilgisayarım');
            explorerMoveNamesToDir(payload.names || [], targetDir, label);
        }

        function explorerMoveNamesToDir(names, targetDir, targetLabel) {
            if (!targetDir || targetDir.type !== 'folder' || !names.length) return;
            let moved = 0, skipped = 0;
            names.forEach(name => {
                if (targetDir.children && targetDir.children[name]) { skipped++; return; }
                if (VirtualFS.moveItem(name, name, targetDir)) moved++;
            });
            if (moved) {
                const base = targetLabel
                    ? t('explorer.moved_to_msg', '{count} öğe "{dest}" içine taşındı.', { count: moved, dest: targetLabel })
                    : t('explorer.moved_msg', '{count} öğe taşındı.', { count: moved });
                showNotification(
                    t('explorer.moved_title', '📦 Taşındı'),
                    base + (skipped ? ` (${skipped} ${t('explorer.move_skip_suffix', 'öğe aynı isimde olduğu için atlandı')})` : ''),
                    '📦', true
                );
                ExplorerSelection.clear();
                renderExplorer();
            } else if (skipped) {
                showNotification('⚠️ ' + t('explorer.move_skip_title', 'Taşınamadı'), t('explorer.move_name_conflict', 'Hedefte aynı isimde bir öğe zaten var.'), '⚠️');
            }
        }

        function setupExplorerDropZone(body) {
            const zone = body.querySelector('#explorer-drop-target') || body;
            zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drop-hover'); });
            zone.addEventListener('dragleave', () => zone.classList.remove('drop-hover'));
            zone.addEventListener('drop', e => {
                e.preventDefault();
                zone.classList.remove('drop-hover');
                if (!e.dataTransfer.files || !e.dataTransfer.files.length) return;
                handleFileDrop(e.dataTransfer.files, VirtualFS.getCurrentDir());
            });
        }

        function setupDesktopDropZone() {
            const desktop = document.getElementById('desktop');
            if (!desktop || desktop.dataset.dropReady) return;
            desktop.dataset.dropReady = '1';

            let dragDepth = 0;
            desktop.addEventListener('dragenter', e => {
                e.preventDefault();
                dragDepth++;
                desktop.classList.add('drop-hover');
            });
            desktop.addEventListener('dragover', e => { e.preventDefault(); });
            desktop.addEventListener('dragleave', () => {
                dragDepth = Math.max(0, dragDepth - 1);
                if (dragDepth === 0) desktop.classList.remove('drop-hover');
            });
            desktop.addEventListener('drop', e => {
                e.preventDefault();
                dragDepth = 0;
                desktop.classList.remove('drop-hover');
                const masaustu = VirtualFS.root.children['Kullanıcılar'] &&
                    VirtualFS.root.children['Kullanıcılar'].children[VirtualFS.homeName()] &&
                    VirtualFS.root.children['Kullanıcılar'].children[VirtualFS.homeName()].children['Masaüstü'];
                if (!masaustu) return;
                if (e.dataTransfer.files && e.dataTransfer.files.length) {
                    handleFileDrop(e.dataTransfer.files, masaustu);
                    if (window.DesktopFiles) setTimeout(() => DesktopFiles.refresh(), 300);
                    return;
                }
                const raw = e.dataTransfer.getData('application/x-berkeos-items');
                if (!raw) return;
                let payload;
                try { payload = JSON.parse(raw); } catch (err) { return; }
                let destDir = masaustu, destLabel = t('folder.desktop', 'Masaüstü');
                const ic = e.target.closest && e.target.closest('.desktop-icon[data-vfs]');
                if (ic && masaustu.children[ic.dataset.vfs] && masaustu.children[ic.dataset.vfs].type === 'folder') {
                    destDir = masaustu.children[ic.dataset.vfs]; destLabel = ic.dataset.vfs;
                }
                if (destDir === VirtualFS.getCurrentDir()) return;
                explorerMoveNamesToDir(payload.names || [], destDir, destLabel);
                if (window.DesktopFiles) DesktopFiles.refresh();
            });

            window.addEventListener('blur', () => { dragDepth = 0; desktop.classList.remove('drop-hover'); });
        }

        async function explorerCd(name) {
            const targetPath = VirtualFS.currentPath.concat(name);
            if (!(await explorerCheckLock(name, targetPath))) return;
            VirtualFS.viewingTrash = false;
            if (VirtualFS.cd(name)) {
                explorerHistory.push(VirtualFS.getPathString());
                explorerHistoryIndex = explorerHistory.length - 1;
                renderExplorer();
                if (typeof BerkeCMD !== 'undefined') {
                    BerkeCMD.currentDir = VirtualFS.getPathString();
                    if (BerkeCMD.updatePrompt) BerkeCMD.updatePrompt();
                }
            }
        }

        function explorerFolderLabel(key) {
            const map = {
                'Masaüstü': t('folder.desktop', 'Masaüstü'),
                'Belgelerim': t('folder.documents', 'Belgelerim'),
                'Müzik': t('folder.music', 'Müzik'),
                'Resimler': t('folder.pictures', 'Resimler'),
                'Videolar': t('folder.videos', 'Videolar'),
                'İndirilenler': t('folder.downloads', 'İndirilenler'),
                'Kullanıcılar': t('folder.users', 'Kullanıcılar'),
                'Program Files': t('folder.program_files', 'Program Dosyaları'),
                'Windows': t('folder.windows', 'Windows'),
                'Sistem': t('folder.system', 'Sistem')
            };
            return map[key] || key;
        }

        function explorerQuickAccess(folder) {
            VirtualFS.viewingTrash = false;
            if (folder === 'Masaüstü') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü'];
            } else if (folder === 'Belgelerim') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Belgelerim'];
            } else if (folder === 'Müzik') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Müzik'];
            } else if (folder === 'Resimler') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Resimler'];
            } else if (folder === 'Videolar') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Videolar'];
            } else if (folder === 'İndirilenler') {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'İndirilenler'];
            }
            explorerHistory.push(VirtualFS.getPathString());
            explorerHistoryIndex = explorerHistory.length - 1;
            renderExplorer();
        }

        function explorerBack() {
            VirtualFS.viewingTrash = false;
            if (explorerHistoryIndex > 0) {
                explorerHistoryIndex--;
                const path = explorerHistory[explorerHistoryIndex];
                const parts = path.replace('C:\\BerkeOS\\', '').split('\\').filter(Boolean);
                VirtualFS.currentPath = parts;
                renderExplorer();
            }
        }

        function explorerForward() {
            VirtualFS.viewingTrash = false;
            if (explorerHistoryIndex < explorerHistory.length - 1) {
                explorerHistoryIndex++;
                const path = explorerHistory[explorerHistoryIndex];
                const parts = path.replace('C:\\BerkeOS\\', '').split('\\').filter(Boolean);
                VirtualFS.currentPath = parts;
                renderExplorer();
            }
        }

        function explorerUp() {
            VirtualFS.viewingTrash = false;
            if (VirtualFS.cd('..')) {
                explorerHistory.push(VirtualFS.getPathString());
                explorerHistoryIndex = explorerHistory.length - 1;
                renderExplorer();
            }
        }

        function explorerOpenFile(filename) {
            const dir = VirtualFS.getCurrentDir();
            if (!dir || !dir.children[filename]) return;

            const file = dir.children[filename];
            if (file.type !== 'file') return;

            if (typeof SharedFolder !== 'undefined' && SharedFolder.explorerHook(filename, VirtualFS.currentPath.slice(), file)) return;

            const ext = filename.split('.').pop().toLowerCase();
            const content = file.content || '';

            if (typeof FileAssociations !== 'undefined' && FileAssociations.overrides[ext]) {
                const handled = FileAssociations.openFileWith(filename, FileAssociations.overrides[ext], content, VirtualFS.currentPath.slice());
                if (handled) return;
            }

            const mediaKind = MediaKind.kindOf(filename, file.content);
            if (mediaKind === 'image') { photoViewerOpenFile(filename, VirtualFS.currentPath.slice(), content); return; }
            if (mediaKind === 'video') { videoPlayerOpenFile(filename, VirtualFS.currentPath.slice(), content); return; }
            if (mediaKind === 'audio') { musicOpenFile(filename, VirtualFS.currentPath.slice(), content); return; }

            switch (ext) {
                case 'md':
                case 'markdown':
                    mdOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'txt':
                case 'log':
                    notepadOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'js':
                case 'py':
                case 'json':
                case 'css':
                    codeEditorOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'html':
                case 'htm':
                    browserOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'png':
                case 'jpg':
                case 'jpeg':
                case 'gif':
                case 'webp':
                case 'svg':
                    photoViewerOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'mp4':
                case 'webm':
                case 'ogg':
                case 'mov':
                    videoPlayerOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'ttf':
                case 'otf':
                case 'woff':
                case 'woff2':
                    fontOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'pdf':
                    pdfOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'zip':
                    archiveOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'rar':
                case '7z':
                case 'tar':
                case 'gz':
                case 'iso':
                    archiveOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'bslide':
                    presentationOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'xlsx':
                    spreadsheetOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'docx':
                case 'bdoc':
                    documentEditorOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                case 'mp3':
                case 'wav':
                case 'm4a':
                case 'flac':
                case 'aac':
                case 'weba':
                    musicOpenFile(filename, VirtualFS.currentPath.slice(), content);
                    break;
                default:
                    showNotification('📄 ' + t('explorer.file_title', 'Dosya'), `${filename}\n\n${content.slice(0, 500)}${content.length > 500 ? '...' : ''}`,
                        '📄');
                    break;
            }
        }

        function explorerConvertImage(filename) {
            const dir = VirtualFS.getCurrentDir();
            const node = dir && dir.children[filename];
            if (!node || node.type !== 'file' || !node.content) return;

            const currentExt = filename.split('.').pop().toLowerCase();
            const formats = [
                { ext: 'png', mime: 'image/png', label: 'PNG' },
                { ext: 'jpg', mime: 'image/jpeg', label: 'JPEG' },
                { ext: 'webp', mime: 'image/webp', label: 'WebP' }
            ].filter(f => f.ext !== currentExt && !(f.ext === 'jpg' && currentExt === 'jpeg'));

            const choice = prompt(
                t('explorer.convert_prompt', null, {formats: formats.map(f => f.label).join(' / ')}) ||
                t('explorer.convert_prompt', 'Hangi formata dönüştürülsün? ({formats})', {formats: formats.map(f => f.label).join(' / ')}),
                formats[0].label
            );
            if (!choice) return;

            const target = formats.find(f => f.label.toLowerCase() === choice.trim().toLowerCase());
            if (!target) {
                showNotification('❌ Hata', t('explorer.convert_invalid_format', 'Geçersiz format.'), '❌');
                return;
            }

            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;
                const ctx = canvas.getContext('2d');
                if (target.ext === 'jpg') {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }
                ctx.drawImage(img, 0, 0);

                const dataUrl = canvas.toDataURL(target.mime, 0.92);
                const baseName = filename.slice(0, filename.length - currentExt.length - 1);
                let newName = `${baseName}.${target.ext}`;
                let counter = 1;
                while (dir.children[newName]) {
                    newName = `${baseName} (${counter}).${target.ext}`;
                    counter++;
                }

                if (VirtualFS.createFile(newName, dataUrl)) {
                    showNotification(t('explorer.convert_done_title', '🔄 Dönüştürüldü'),
                        t('explorer.convert_done_desc', null, {name: newName}) || `${newName} oluşturuldu.`, '🔄', true);
                    renderExplorer();
                } else {
                    showNotification('❌ Hata', t('explorer.convert_failed', 'Dosya oluşturulamadı.'), '❌');
                }
            };
            img.onerror = function() {
                showNotification('❌ Hata', t('explorer.convert_load_failed', 'Görsel yüklenemedi.'), '❌');
            };
            img.src = node.content;
        }

        function openMediaViewer(filename, dataUrl, kind) {
            let overlay = document.getElementById('media-viewer-overlay');
            if (overlay) overlay.remove();
            overlay = document.createElement('div');
            overlay.id = 'media-viewer-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;';
            const mediaHtml = kind === 'image'
                ? `<img src="${Security.escapeHtml(dataUrl)}" style="max-width:88vw;max-height:78vh;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,0.5);">`
                : `<video src="${Security.escapeHtml(dataUrl)}" controls autoplay style="max-width:88vw;max-height:78vh;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,0.5);"></video>`;
            overlay.innerHTML = `
                <div style="color:#fff;font-size:14px;background:rgba(255,255,255,0.08);padding:6px 16px;border-radius:20px;">${filename}</div>
                ${mediaHtml}
                <button onclick="document.getElementById('media-viewer-overlay').remove()" style="padding:8px 22px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);color:#fff;border-radius:8px;cursor:pointer;font-size:14px;">✕ Kapat</button>
            `;
            overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
            document.body.appendChild(overlay);
        }

        const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif', 'ico'];
        const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'mov'];
        const AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'flac', 'aac', 'weba'];

        const MediaKind = {
            MIME_EXT: {
                'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/gif': 'gif',
                'image/webp': 'webp', 'image/svg+xml': 'svg',
                'video/mp4': 'mp4', 'video/webm': 'webm', 'video/ogg': 'ogg', 'video/quicktime': 'mov',
                'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
                'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/flac': 'flac', 'audio/aac': 'aac',
                'audio/webm': 'weba', 'audio/ogg': 'ogg'
            },
            mimeOf: function(content) {
                if (typeof content !== 'string' || content.charCodeAt(0) !== 100 ) return null;
                const m = /^data:([^;,]+)/i.exec(content.slice(0, 80));
                return m ? m[1].toLowerCase() : null;
            },
            kindOfMime: function(mime) {
                if (!mime) return null;
                if (mime.startsWith('image/')) return 'image';
                if (mime.startsWith('video/')) return 'video';
                if (mime.startsWith('audio/')) return 'audio';
                return null;
            },
            extOf: function(name) {
                const i = String(name).lastIndexOf('.');
                return i > 0 ? String(name).slice(i + 1).toLowerCase() : '';
            },
            kindOfExt: function(name) {
                const ext = this.extOf(name);
                if (IMAGE_EXTENSIONS.includes(ext)) return 'image';
                if (VIDEO_EXTENSIONS.includes(ext)) return 'video';
                if (AUDIO_EXTENSIONS.includes(ext)) return 'audio';
                return null;
            },
            kindOf: function(name, content) {
                return this.kindOfMime(this.mimeOf(content)) || this.kindOfExt(name);
            },
            reconcileName: function(name, mime) {
                const realKind = this.kindOfMime(mime);
                const expected = this.MIME_EXT[mime];
                if (!realKind || !expected) return name;
                if (this.kindOfExt(name) === realKind) return name;
                const i = String(name).lastIndexOf('.');
                const base = i > 0 ? String(name).slice(0, i) : String(name);
                return base + '.' + expected;
            },
            LIB_BY_KIND: { image: 'Resimler', video: 'Videolar', audio: 'Müzik' },
            LIB_LABEL: { image: 'fotoğraf', video: 'video', audio: 'müzik/ses' },
            libraryKindOf: function(dir) {
                try {
                    const users = VirtualFS.root.children['Kullanıcılar'].children;
                    for (const u of Object.keys(users)) {
                        const home = users[u];
                        if (!home || !home.children) continue;
                        for (const kind of Object.keys(this.LIB_BY_KIND)) {
                            if (home.children[this.LIB_BY_KIND[kind]] === dir) return { kind, home };
                        }
                    }
                } catch (e) {}
                return null;
            },
            checkAccept: function(dir, name, content) {
                const lib = this.libraryKindOf(dir);
                if (!lib) return null;
                const fileKind = this.kindOf(name, content);
                if (fileKind === lib.kind) return null;
                const folder = this.LIB_BY_KIND[lib.kind];
                const hint = fileKind ? ` Bu bir ${this.LIB_LABEL[fileKind]} dosyası, "${this.LIB_BY_KIND[fileKind]}" klasörüne koyabilirsin.` : '';
                return `"${folder}" klasörüne sadece ${this.LIB_LABEL[lib.kind]} dosyaları konulabilir.${hint}`;
            },
            pad: function(n) { return String(n).padStart(2, '0'); },
            friendlyName: function(label, ext, date) {
                const d = date instanceof Date ? date : new Date(date || Date.now());
                const p = this.pad.bind(this);
                return `${label} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}.${ext}`;
            },
            userFolder: function(folderName) {
                let user = 'Berke';
                try { if (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) user = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
                for (const u of [VirtualFS.homeName(), user, 'Berke']) {
                    const home = VirtualFS.getDirByWindowsPath('Kullanıcılar\\' + u);
                    if (home && home.type === 'folder' && home.children) {
                        if (!home.children[folderName]) {
                            home.children[folderName] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
                        }
                        if (home.children[folderName].type === 'folder') return home.children[folderName];
                    }
                }
                return VirtualFS.getDirByWindowsPath('Kullanıcılar\\Berke\\İndirilenler') || VirtualFS.root;
            },
            uniqueIn: function(dir, name) {
                if (!dir.children[name]) return name;
                const i = name.lastIndexOf('.');
                const base = i > 0 ? name.slice(0, i) : name, ext = i > 0 ? name.slice(i) : '';
                for (let n = 2; n < 1000; n++) { const c = `${base} (${n})${ext}`; if (!dir.children[c]) return c; }
                return name;
            },
            AUTO_RE: /^(ekran_kaydi|kamera_kayit|kamera|ekran_goruntusu)_(\d{10,13})\.(\w+)$/,
            AUTO_LABEL: { ekran_kaydi: 'Ekran Kaydı', kamera_kayit: 'Kamera Kaydı', kamera: 'Kamera Fotoğrafı', ekran_goruntusu: 'Ekran Görüntüsü' },

            repairAll: function() {
                let fixed = 0, renamed = 0, moved = 0;
                const self = this;
                const walk = function(dir) {
                    if (!dir || !dir.children) return;
                    for (const name of Object.keys(dir.children)) {
                        const node = dir.children[name];
                        if (!node) continue;
                        if (node.type === 'folder') { walk(node); continue; }
                        if (node.type !== 'file') continue;
                        const mime = self.mimeOf(node.content);
                        if (!self.kindOfMime(mime)) continue;
                        let newName = self.reconcileName(name, mime);
                        const wasFixed = newName !== name;
                        let m = self.AUTO_RE.exec(newName);
                        let renamedAuto = false;
                        if (m) {
                            const ts = parseInt(m[2], 10);
                            const date = new Date(m[2].length <= 10 ? ts * 1000 : ts);
                            if (!isNaN(date.getTime())) { newName = self.friendlyName(self.AUTO_LABEL[m[1]], m[3], date); renamedAuto = true; }
                        }
                        let target = dir;
                        const lib = self.libraryKindOf(dir);
                        const realKind = self.kindOfMime(mime);
                        if (lib && lib.kind !== realKind) {
                            const fname = self.LIB_BY_KIND[realKind];
                            if (!lib.home.children[fname]) lib.home.children[fname] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
                            if (lib.home.children[fname].type === 'folder') target = lib.home.children[fname];
                        }
                        if (target === dir && m && self.kindOfMime(mime) === 'video' && /(ekran_kaydi|kamera_kayit)/.test(m[1]) && dir.__isDownloads !== false) {
                            const dl = VirtualFS.getDirByWindowsPath('Kullanıcılar\\Berke\\İndirilenler');
                            if (dl === dir) { target = self.userFolder('Videolar'); }
                        }
                        if (newName === name && target === dir) continue;
                        newName = self.uniqueIn(target, newName);
                        delete dir.children[name];
                        target.children[newName] = node;
                        node.modified = new Date().toISOString();
                        if (wasFixed) fixed++;
                        if (renamedAuto) renamed++;
                        if (target !== dir) moved++;
                    }
                };
                walk(VirtualFS.root);
                if (fixed || renamed || moved) VirtualFS.scheduleSave();
                return { fixed, renamed, moved };
            }
        };

        function isImageFile(name, content) {
            return MediaKind.kindOf(name, content) === 'image';
        }

        function isVideoFile(name, content) {
            return MediaKind.kindOf(name, content) === 'video';
        }

        function explorerRepairMedia(silent) {
            const r = MediaKind.repairAll();
            const total = r.fixed + r.renamed + r.moved;
            if (!silent || total) {
                showNotification(
                    t('explorer.media_repair_title', '🛠️ Medya Dosyaları Düzeltildi'),
                    total
                        ? t('explorer.media_repair_done', '{fixed} uzantı düzeltildi, {renamed} dosya yeniden adlandırıldı, {moved} video Videolar klasörüne taşındı.', r)
                        : t('explorer.media_repair_none', 'Düzeltilecek bir şey bulunamadı.'),
                    '🛠️'
                );
            }
            if (total && document.querySelector('.window[data-app="explorer"]') && !VirtualFS.viewingTrash) renderExplorer();
            return r;
        }
        let _explorerMediaRepairDone = false;

        function explorerResolveDirNode(pathArray) {
            let node = VirtualFS.root;
            for (const segment of pathArray) {
                if (!node?.children?.[segment]) return null;
                node = node.children[segment];
            }
            return node;
        }

        const TEXT_PREVIEW_EXTENSIONS = ['txt', 'md', 'log', 'js', 'py', 'json', 'html', 'css'];
        function isTextPreviewFile(name) {
            const ext = name.split('.').pop().toLowerCase();
            return TEXT_PREVIEW_EXTENSIONS.includes(ext);
        }

        const _videoThumbCache = new Map();
        const _videoThumbPending = new Set();

        function explorerRequestVideoThumb(cacheKey, dataUrl) {
            if (_videoThumbCache.has(cacheKey) || _videoThumbPending.has(cacheKey)) return;
            _videoThumbPending.add(cacheKey);

            const video = document.createElement('video');
            video.preload = 'metadata';
            video.muted = true;
            video.playsInline = true;
            video.src = dataUrl;

            const finish = (thumb) => {
                _videoThumbCache.set(cacheKey, thumb);
                _videoThumbPending.delete(cacheKey);
                if (document.querySelector('.window[data-app="explorer"]') && !VirtualFS.viewingTrash) renderExplorer();
            };

            const captureFrame = () => {
                try {
                    const vw = video.videoWidth, vh = video.videoHeight;
                    if (!vw || !vh) throw new Error('boyut yok');
                    const canvas = document.createElement('canvas');
                    canvas.width = 80; canvas.height = 80;
                    const ctx = canvas.getContext('2d');
                    const scale = Math.max(canvas.width / vw, canvas.height / vh);
                    const dw = vw * scale, dh = vh * scale;
                    ctx.drawImage(video, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
                    finish(canvas.toDataURL('image/jpeg', 0.7));
                } catch (e) {
                    finish(null);
                }
            };

            video.addEventListener('loadeddata', () => {
                try {
                    video.currentTime = Math.min(Math.max(video.duration * 0.1, 0.05), video.duration || 1);
                } catch (e) { captureFrame(); }
            });
            video.addEventListener('seeked', captureFrame, { once: true });
            video.addEventListener('error', () => finish(null));
        }

        function explorerThumbHtml(item, dirRef) {
            if (item.type === 'folder') return `<span>${IconSettings.render('folder',{photo:true,size:14})}</span>`;

            const _thumbData = dirRef?.children?.[item.name]?.content;
            if (isImageFile(item.name, _thumbData)) {
                const data = _thumbData;
                if (data && data.startsWith('data:image')) {
                    return `<img src="${Security.escapeHtml(data)}" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:4px;flex-shrink:0;border:1px solid rgba(255,255,255,0.08);">`;
                }
                return `<span>${IconSettings.render('image',{size:14})}</span>`;
            }

            if (isVideoFile(item.name, _thumbData)) {
                const data = _thumbData;
                if (data && data.startsWith('data:video')) {
                    const cacheKey = VirtualFS.getPathString() + '/' + item.name;
                    const cached = _videoThumbCache.get(cacheKey);
                    if (cached) {
                        return `<img src="${Security.escapeHtml(cached)}" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:4px;flex-shrink:0;border:1px solid rgba(255,255,255,0.08);">`;
                    }
                    if (!_videoThumbCache.has(cacheKey)) explorerRequestVideoThumb(cacheKey, data);
                }
                return '<span>🎬</span>';
            }

            if (MediaKind.kindOf(item.name, _thumbData) === 'audio') return '<span>🎵</span>';

            if (isTextPreviewFile(item.name)) {
                const data = dirRef?.children?.[item.name]?.content;
                if (typeof data === 'string' && data.trim()) {
                    const lines = data.replace(/\t/g, '  ').split('\n').slice(0, 3)
                        .map(l => Security.escapeHtml(l.slice(0, 16))).join('<br>');
                    return `<div style="width:28px;height:28px;flex-shrink:0;border-radius:4px;background:#1e1e1e;border:1px solid rgba(255,255,255,0.08);overflow:hidden;font-family:'Courier New',monospace;font-size:6.5px;line-height:7.5px;color:#9cdcfe;padding:2px;white-space:nowrap;">${lines}</div>`;
                }
                return `<span>${IconSettings.render('file',{size:14})}</span>`;
            }

            return `<span>${IconSettings.render('file',{size:14})}</span>`;
        }

        function explorerUniqueName(base, ext) {
            const dir = VirtualFS.getCurrentDir();
            const taken = (n) => !!(dir && dir.children && Object.prototype.hasOwnProperty.call(dir.children, n));
            try { if (typeof SharedFolder !== 'undefined' && SharedFolder.inShared(VirtualFS.currentPath.slice())) base += ' (' + SharedFolder.nameTag() + ')'; } catch (e) {}
            let name = base + ext;
            for (let i = 2; taken(name) && i < 1000; i++) name = `${base} (${i})` + ext;
            return name;
        }

        function explorerStartRename(name) {
            const row = document.querySelector(`#explorer-drop-target [data-explorer-name="${CSS.escape(name)}"]`);
            const label = row?.querySelector('.explorer-name-label');
            if (!row || !label) return;

            const input = document.createElement('input');
            input.type = 'text';
            input.value = name;
            input.style.cssText = 'flex:1;min-width:0;padding:2px 6px;border:1px solid #00D4FF;border-radius:4px;background:rgba(0,0,0,0.5);color:#fff;font-size:13px;font-family:inherit;outline:none;';
            label.replaceWith(input);
            input.focus();
            input.select();

            let done = false;
            const commit = () => {
                if (done) return;
                done = true;
                let newName = input.value.trim();
                try {
                    const node = VirtualFS.getCurrentDir()?.children?.[name];
                    const realKind = node && node.type === 'file' ? MediaKind.kindOfMime(MediaKind.mimeOf(node.content)) : null;
                    if (realKind && newName && newName !== name) {
                        const newKind = MediaKind.kindOfExt(newName);
                        if (!newKind) {
                            const oldExt = MediaKind.extOf(name);
                            if (oldExt) newName = newName.replace(/\.+$/, '') + '.' + oldExt;
                        } else if (newKind !== realKind) {
                            const kindTr = { image: t('explorer.kind_image', 'fotoğraf'), video: t('explorer.kind_video', 'video'), audio: t('explorer.kind_audio', 'ses') };
                            if (!confirm(t('explorer.ext_mismatch', 'Bu dosya aslında bir {a} dosyası, ama yeni uzantı {b} uzantısı. Yanlış uygulamada açılabilir. Yine de devam edilsin mi?', { a: kindTr[realKind], b: kindTr[newKind] }))) {
                                done = true; renderExplorer(); return;
                            }
                        }
                    }
                } catch (err) {  }
                if (newName && newName !== name) {
                    if (VirtualFS.moveItem(name, newName)) {
                        showNotification(t('explorer.renamed', '✏️ Yeniden Adlandırıldı'), `${name} → ${newName}`, '✏️', true);
                    } else {
                        showNotification('❌ Hata', t('explorer.rename_failed', 'Yeniden adlandırılamadı (isim zaten kullanılıyor olabilir).'), '❌');
                    }
                }
                renderExplorer();
            };
            const cancel = () => {
                if (done) return;
                done = true;
                renderExplorer();
            };

            input.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Enter') commit();
                else if (e.key === 'Escape') cancel();
            });
            input.addEventListener('blur', commit);
            input.addEventListener('click', (e) => e.stopPropagation());
        }

        function showExplorerProperties(filename) {
            const dir = VirtualFS.getCurrentDir();
            const file = dir?.children[filename];
            if (!file) return;

            const modal = document.getElementById('explorer-properties-modal');
            const safeName = Security.escapeHtml(filename);
            modal.innerHTML = `
                <div class="ep-box">
                    <h3><span>${IconSettings.render(file.type === 'folder' ? 'folder' : 'file',{size:16})}</span> ${safeName}</h3>
                    <div class="ep-row"><span>${t('explorer.prop_type')}</span><span>${file.type === 'folder' ? t('explorer.prop_folder') : t('explorer.prop_file')}</span></div>
                    <div class="ep-row"><span>${t('explorer.col_size')}</span><span>${Security.escapeHtml(file.size || '0 B')}</span></div>
                    <div class="ep-row"><span>${t('explorer.prop_location')}</span><span>${Security.escapeHtml(VirtualFS.getPathString())}</span></div>
                    <div class="ep-row"><span>${t('explorer.prop_created')}</span><span>${Security.escapeHtml(file.created || 'Bilinmiyor')}</span></div>
                    <div class="ep-row"><span>${t('explorer.prop_modified')}</span><span>${Security.escapeHtml(file.modified || 'Bilinmiyor')}</span></div>
                    <button onclick="closeExplorerProperties()">${t('common.close')}</button>
                </div>
            `;
            modal.classList.add('active');
            modal.onclick = (e) => { if (e.target === modal) closeExplorerProperties(); };
        }

        function closeExplorerProperties() {
            const modal = document.getElementById('explorer-properties-modal');
            modal.classList.remove('active');
        }

        let explorerSearchQuery = '';

        function explorerSearchInput(value, cursorPos) {
            explorerSearchQuery = value;
            renderExplorer();
            requestAnimationFrame(() => {
                const inp = document.getElementById('explorer-search-box');
                if (!inp) return;
                inp.focus();
                const pos = (cursorPos != null) ? cursorPos : value.length;
                try { inp.setSelectionRange(pos, pos); } catch (e) {}
            });
        }

        let explorerLastSearchResults = [];

        function explorerSearchResultClick(index) {
            const r = explorerLastSearchResults[index];
            if (!r) return;
            explorerSearchQuery = '';
            if (r.type === 'folder') {
                VirtualFS.currentPath = r.dirPath.concat(r.name);
                renderExplorer();
            } else {
                VirtualFS.currentPath = r.dirPath.slice();
                renderExplorer();
                setTimeout(() => explorerOpenFile(r.name), 0);
            }
        }

        function renderExplorerSearchResults(body, quickAccess, query) {
            const results = VirtualFS.searchFiles(query);
            explorerLastSearchResults = results;
            if (typeof explorerGlassSearchHtml === 'function') {
                try { body.innerHTML = explorerGlassSearchHtml(query, results); if (window.explorerGlassAfter) explorerGlassAfter(body); return; }
                catch (err) { console.error('Explorer glass arama:', err); }
            }
            let html = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.2);">
                    ${explorerTabBarHtml()}
                    <div style="display:flex;gap:8px;padding:8px 12px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.04);flex-wrap:wrap;">
                        <button onclick="explorerSearchInput('')" style="padding:4px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#aaa;cursor:pointer;">◀</button>
                        <input id="explorer-search-box" style="flex:1;padding:4px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(0,212,255,0.3);border-radius:6px;color:#fff;font-size:13px;outline:none;"
                               placeholder="${t('explorer.search_placeholder_full', '🔍 Dosya/klasör ara...')}" value="${Security.escapeHtml(query)}"
                               oninput="explorerSearchInput(this.value, this.selectionStart)" autofocus>
                    </div>
                    <div style="flex:1;padding:8px;overflow-y:auto;background:rgba(0,0,0,0.1);">
                        <div style="color:#666;font-size:12px;padding:4px 8px 10px;">${t('explorer.search_results_count', null, {query: Security.escapeHtml(query), count: results.length})}</div>
                        ${results.length === 0 ? `<div style="color:#666;text-align:center;padding:40px;">${t('explorer.no_results', '🔍 Sonuç bulunamadı')}</div>` :
                        results.map((r, i) => `
                            <div style="padding:6px 8px;border-radius:6px;cursor:pointer;color:#ccc;font-size:13px;display:flex;flex-direction:column;gap:2px;"
                                 onmouseover="this.style.background='rgba(255,255,255,0.04)'"
                                 onmouseout="this.style.background='transparent'"
                                 onclick="explorerSearchResultClick(${i})">
                                <div style="display:flex;align-items:center;gap:8px;">
                                    ${explorerThumbHtml(r, explorerResolveDirNode(r.dirPath))}${Security.escapeHtml(r.name)}
                                </div>
                                <div style="color:#666;font-size:11px;padding-left:24px;">${IconSettings.render('folderOpen',{photo:true,size:12})} ${Security.escapeHtml(r.pathString)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            body.innerHTML = html;
        }

        function showExplorerContext(e, filename, type) {
            e.preventDefault();
            e.stopPropagation();
            const _ctxContent = (VirtualFS.getCurrentDir()?.children?.[filename] || {}).content;

            let menu = document.getElementById('explorer-context-menu');
            if (!menu) {
                menu = document.createElement('div');
                menu.id = 'explorer-context-menu';
                document.body.appendChild(menu);
            }

            const dir = VirtualFS.getCurrentDir();
            const node = dir && dir.children[filename];
            const isLocked = node && node.locked;
            const lockItem = type === 'folder'
                ? (isLocked
                    ? `<div class="item" onclick="explorerContextAction('decrypt', '${Security.jsArg(filename)}')"><span class="icon">🔓</span> ${t('explorer.context_decrypt')}</div>`
                    : `<div class="item" onclick="explorerContextAction('encrypt', '${Security.jsArg(filename)}')"><span class="icon">🔒</span> ${t('explorer.context_encrypt')}</div>`)
                : '';

            const editItem = (type !== 'folder' && isImageFile(filename, _ctxContent))
                ? `<div class="item" onclick="explorerContextAction('editPaint', '${Security.jsArg(filename)}')"><span class="icon" data-icon="brush"></span> ${t('paint.edit_in_paint', 'Düzenle (Paint)')}</div>`
                : '';

            const historyItem = (type !== 'folder' && typeof FileVersioning !== 'undefined' && FileVersioning.hasHistory(filename))
                ? `<div class="item" onclick="explorerContextAction('history', '${Security.jsArg(filename)}')"><span class="icon" data-icon="clock"></span> ${t('explorer.context_history', 'Sürüm Geçmişi')}</div>`
                : '';

            const setWallpaperItem = (type !== 'folder' && isImageFile(filename, _ctxContent))
                ? `<div class="item" onclick="explorerContextAction('setWallpaper', '${Security.jsArg(filename)}')"><span class="icon" data-icon="image"></span> ${t('explorer.context_set_wallpaper', 'Duvar Kağıdı Yap')}</div>`
                : '';

            const convertExt = filename.split('.').pop().toLowerCase();
            const convertItem = (type !== 'folder' && isImageFile(filename, _ctxContent) && convertExt !== 'svg' && MediaKind.mimeOf(_ctxContent) !== 'image/svg+xml')
                ? `<div class="item" onclick="explorerContextAction('convertImage', '${Security.jsArg(filename)}')"><span class="icon" data-icon="refresh"></span> ${t('explorer.context_convert_image', 'Görseli Dönüştür')}</div>`
                : '';

            const privateItem = (type !== 'folder' && isImageFile(filename, _ctxContent) && window.BerkeAIPhotoSearch)
                ? (BerkeAIPhotoSearch.isPrivate(node)
                    ? `<div class="item" onclick="explorerContextAction('photoPrivate', '${Security.jsArg(filename)}')"><span class="icon" data-icon="unlock"></span> ${t('psearch.ctx_private_off', 'Özel Fotoğrafı Kaldır')}</div>`
                    : `<div class="item" onclick="explorerContextAction('photoPrivate', '${Security.jsArg(filename)}')"><span class="icon" data-icon="lock"></span> ${t('psearch.ctx_private_on', 'Özel Fotoğraf Yap')}</div>`)
                : '';

            const ocrItem = (type !== 'folder' && isImageFile(filename, _ctxContent) && window.OCRService)
                ? `<div class="item" onclick="explorerContextAction('ocrImage', '${Security.jsArg(filename)}')"><span class="icon" data-icon="search"></span> ${t('ocr.ctx', 'Metni Çıkar (OCR)')}</div>`
                : '';

            const openTerminalHereItem = (type === 'folder')
                ? `<div class="item" onclick="explorerContextAction('openTerminalHere', '${Security.jsArg(filename)}')"><span class="icon" data-icon="terminal"></span> ${t('explorer.context_open_terminal', 'Burada Terminal Aç')}</div>`
                : '';

            const openWithItem = (type !== 'folder')
                ? `<div class="item" onclick="explorerContextAction('openWith', '${Security.jsArg(filename)}')"><span class="icon" data-icon="folderOpen"></span> ${t('assoc.open_with', 'Birlikte Aç')}</div>
                   <div class="item" onclick="explorerContextAction('setDefaultApp', '${Security.jsArg(filename)}')"><span class="icon" data-icon="star"></span> ${t('assoc.set_default_menu', 'Varsayılan Uygulamayı Değiştir')}</div>`
                : '';

            menu.innerHTML = `
                <div class="item" onclick="explorerContextAction('open', '${Security.jsArg(filename)}')"><span class="icon" data-icon="folderOpen"></span> ${t('common.open')}</div>
                ${openWithItem}
                <div class="item" onclick="explorerContextAction('copy', '${Security.jsArg(filename)}')"><span class="icon" data-icon="copy"></span> ${t('explorer.context_copy')}</div>
                <div class="item" onclick="explorerContextAction('cut', '${Security.jsArg(filename)}')"><span class="icon" data-icon="scissors"></span> ${t('explorer.context_cut')}</div>
                <div class="divider"></div>
                <div class="item" onclick="explorerContextAction('rename', '${Security.jsArg(filename)}')"><span class="icon" data-icon="edit"></span> ${t('explorer.context_rename')}</div>
                <div class="item" onclick="explorerContextAction('compress', '${Security.jsArg(filename)}')"><span class="icon" data-icon="archive"></span> ${t('explorer.context_compress')}</div>
                ${type !== 'folder' ? `<div class="item" onclick="explorerContextAction('exportDevice', '${Security.jsArg(filename)}')"><span class="icon" data-icon="download"></span> ${t('explorer.context_export', 'Dışa Aktar')}</div>` : ''}
                ${editItem}
                ${convertItem}
                ${privateItem}
                ${ocrItem}
                ${historyItem}
                ${lockItem}
                ${typeof LiteFiles !== 'undefined' ? LiteFiles.contextItems(filename, type) : ''}
                <div class="divider"></div>
                <div class="item" onclick="explorerContextAction('delete', '${Security.jsArg(filename)}')"><span class="icon" data-icon="trash"></span> ${t('common.delete')}</div>
                <div class="item" onclick="explorerContextAction('properties', '${Security.jsArg(filename)}')"><span class="icon" data-icon="info"></span> ${t('explorer.properties')}</div>
            `;
            IconSettings.applyAll();

            if (typeof LiteFiles !== 'undefined' && LiteFiles._closeSub) LiteFiles._closeSub();
            menu.style.left = '0px'; menu.style.top = '0px';
            menu.classList.add('active');
            {
                const mw = menu.offsetWidth, mh = menu.offsetHeight;
                menu.style.left = Math.max(8, Math.min(e.clientX, window.innerWidth - mw - 8)) + 'px';
                menu.style.top = Math.max(8, Math.min(e.clientY, window.innerHeight - mh - 8)) + 'px';
            }

            setTimeout(() => {
                document.addEventListener('click', function closeExplorerMenu() {
                    menu.classList.remove('active');
                    document.removeEventListener('click', closeExplorerMenu);
                }, { once: true });
            }, 10);
        }

        async function explorerExportToDevice(names) {
            const dir = VirtualFS.getCurrentDir();
            let n = 0;
            for (const name of names) {
                const node = dir && dir.children && dir.children[name];
                if (!node || node.type === 'folder') continue;
                const content = typeof node.content === 'string' ? node.content : '';
                let blob;
                try { blob = /^data:/.test(content) ? await (await fetch(content)).blob() : new Blob([content], { type: 'text/plain;charset=utf-8' }); }
                catch (e) { blob = new Blob([content], { type: 'text/plain;charset=utf-8' }); }
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = name;
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                n++;
            }
            if (n) showNotification(t('explorer.exported', '⬇️ Dışa Aktarıldı'), n > 1 ? `${n} dosya cihazına kaydedildi.` : `${names[0]} cihazına kaydedildi.`, '⬇️', true);
        }
        window.explorerExportToDevice = explorerExportToDevice;

        function explorerContextAction(action, filename) {
            const menu = document.getElementById('explorer-context-menu');
            if (menu) menu.classList.remove('active');

            ExplorerSelection.sync();
            const multiTarget = (filename && ExplorerSelection.names.size > 1 && ExplorerSelection.has(filename))
                ? Array.from(ExplorerSelection.names)
                : (filename ? [filename] : []);

            switch (action) {
                case 'open':
                    explorerOpenFile(filename);
                    break;
                case 'openWith': {
                    if (typeof FileAssociations === 'undefined') { explorerOpenFile(filename); break; }
                    const dir = VirtualFS.getCurrentDir();
                    const node = dir && dir.children[filename];
                    const content = node && node.type === 'file' ? node.content : '';
                    FileAssociations.showOpenWithDialog(filename, content, VirtualFS.currentPath.slice());
                    break;
                }
                case 'setDefaultApp': {
                    if (typeof FileAssociations === 'undefined') break;
                    const dir2 = VirtualFS.getCurrentDir();
                    const node2 = dir2 && dir2.children[filename];
                    const content2 = node2 && node2.type === 'file' ? node2.content : '';
                    FileAssociations.showOpenWithDialog(filename, content2, VirtualFS.currentPath.slice());
                    break;
                }
                case 'encrypt':
                    explorerEncryptFolder(filename);
                    break;
                case 'decrypt':
                    explorerDecryptFolder(filename);
                    break;
                case 'copy':
                    if (VirtualFS.copyMultipleToClipboard(multiTarget)) {
                        showNotification(t('explorer.copied', '📋 Kopyalandı'), multiTarget.length > 1 ? `${multiTarget.length} öğe panoya kopyalandı.` : `${filename} panoya kopyalandı.`, '📋', true);
                    }
                    break;
                case 'cut':
                    if (VirtualFS.cutMultipleToClipboard(multiTarget)) {
                        showNotification(t('explorer.cut', '✂️ Kesildi'), multiTarget.length > 1 ? `${multiTarget.length} öğe kesildi.` : `${filename} kesildi.`, '✂️', true);
                    }
                    break;
                case 'paste':
                    if (VirtualFS.pasteFromClipboard()) {
                        showNotification(t('explorer.pasted', '📋 Yapıştırıldı'), t('explorer.items_pasted', 'Öğe(ler) yapıştırıldı.'), '📋', true);
                        renderExplorer();
                    } else {
                        showNotification('❌ Hata', t('explorer.paste_failed', 'Yapıştırılamadı.'), '❌');
                    }
                    break;
                case 'exportDevice':
                    explorerExportToDevice(multiTarget.length ? multiTarget : [filename]);
                    break;
                case 'compress':
                    archiveCompress(multiTarget.length ? multiTarget : [filename]);
                    break;
                case 'editPaint': {
                    const dirNode = VirtualFS.getCurrentDir();
                    const imgNode = dirNode?.children[filename];
                    if (imgNode && imgNode.content) {
                        paintOpenFile(filename, VirtualFS.currentPath.slice(), imgNode.content);
                    }
                    break;
                }
                case 'newFolder': {
                    const folderName = explorerUniqueName(t('explorer.new_folder_default', 'Yeni Klasör'), '');
                    if (VirtualFS.createFolder(folderName)) {
                        renderExplorer();
                        setTimeout(() => explorerStartRename(folderName), 60);
                    } else {
                        showNotification('❌ ' + t('explorer.error_title', 'Hata'), t('explorer.create_failed', 'Oluşturulamadı.'), '❌');
                    }
                    break;
                }
                case 'newFile': {
                    const newFileName = explorerUniqueName(t('explorer.new_file_default', 'Yeni Dosya'), '.txt');
                    if (VirtualFS.createFile(newFileName, '')) {
                        renderExplorer();
                        setTimeout(() => explorerStartRename(newFileName), 60);
                    } else {
                        showNotification('❌ ' + t('explorer.error_title', 'Hata'), t('explorer.create_failed', 'Oluşturulamadı.'), '❌');
                    }
                    break;
                }
                case 'refresh':
                    renderExplorer();
                    break;
                case 'repairMedia':
                    explorerRepairMedia(false);
                    break;
                case 'rename':
                    explorerStartRename(filename);
                    break;
                case 'delete':
                    const targets = multiTarget.length ? multiTarget : [filename];
                    if (confirm(targets.length > 1 ? t('explorer.delete_confirm_multi', null, {count: targets.length}) : t('explorer.move_trash_confirm_single', null, {name: filename}))) {
                        let count = 0;
                        VirtualFS.beginBatch();
                        targets.forEach(n => { if (VirtualFS.moveToTrash(n)) count++; });
                        VirtualFS.endBatch();
                        if (count) {
                            showNotification(t('explorer.moved_to_trash', '🗑️ Çöp Kutusuna Taşındı'), count > 1 ? t('explorer.items_moved_to_trash', null, {count: count}) : t('explorer.item_moved_to_trash_msg', null, {name: filename}), '🗑️');
                            ExplorerSelection.clear();
                            renderExplorer();
                        }
                    }
                    break;
                case 'properties':
                    showExplorerProperties(filename);
                    break;
                case 'history':
                    if (typeof FileVersioning !== 'undefined') FileVersioning.showHistory(filename);
                    break;
                case 'ocrImage': {
                    const odir = VirtualFS.getCurrentDir();
                    const onode = odir && odir.children[filename];
                    if (onode && onode.type === 'file' && onode.content && window.OCRService) OCRService.show(onode.content, { name: filename });
                    break;
                }
                case 'photoPrivate': {
                    if (!window.BerkeAIPhotoSearch) break;
                    const pdir = VirtualFS.getCurrentDir();
                    const targets = multiTarget.map(n => ({ n, node: pdir && pdir.children[n] }))
                        .filter(x => x.node && x.node.type === 'file' && isImageFile(x.n, x.node.content));
                    if (!targets.length) break;
                    const makePrivate = !BerkeAIPhotoSearch.isPrivate(targets[0].node);
                    targets.forEach(x => BerkeAIPhotoSearch.setPrivate(x.node, makePrivate));
                    showNotification(
                        t('psearch.title', 'BerkeAI Foto Arama'),
                        makePrivate ? t('psearch.private_on_msg', '{n} fotoğraf özel yapıldı; asla gönderilmez ve aramada çıkmaz.', { n: targets.length })
                                    : t('psearch.private_off_msg', '{n} fotoğrafın özel işareti kaldırıldı.', { n: targets.length }),
                        '✦', true);
                    break;
                }
                case 'setWallpaper': {
                    const dirNode2 = VirtualFS.getCurrentDir();
                    const imgNode2 = dirNode2?.children[filename];
                    if (imgNode2 && imgNode2.content && typeof applyWallpaperImage === 'function') {
                        const ok = applyWallpaperImage(imgNode2.content, true);
                        if (ok) showNotification('🖼️ ' + t('explorer.wallpaper_set_title', 'Duvar Kağıdı Ayarlandı'), filename, '🖼️', true);
                    }
                    break;
                }
                case 'convertImage':
                    explorerConvertImage(filename);
                    break;
                case 'openTerminalHere': {
                    const container = document.getElementById('window-container');
                    const existingTerminal = container?.querySelector('.window[data-app="terminal"]');
                    if (!existingTerminal && VirtualFS.cd(filename)) {
                        renderExplorer();
                    }
                    openApp('terminal');
                    if (existingTerminal && typeof BerkeCMD !== 'undefined') {
                        BerkeCMD.execute('cd ' + filename);
                    }
                    break;
                }
            }
        }
