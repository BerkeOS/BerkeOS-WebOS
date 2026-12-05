
        const ARCHIVE_TEXT_EXTS = ['txt', 'md', 'log', 'csv', 'json', 'js', 'css', 'html', 'htm', 'xml', 'ts', 'py', 'c', 'cpp', 'java', 'ini', 'yml', 'yaml'];

        function archiveIsTextExt(name) {
            const ext = (name.split('.').pop() || '').toLowerCase();
            return ARCHIVE_TEXT_EXTS.includes(ext);
        }

        async function archiveCompress(names) {
            if (typeof JSZip === 'undefined') {
                showNotification(t('common.error', '❌ Hata'), t('archive.lib_load_failed', 'Sıkıştırma kütüphanesi yüklenemedi (internet bağlantını kontrol et).'), '❌');
                return;
            }
            const dir = VirtualFS.getCurrentDir();
            if (!dir) return;

            const zip = new JSZip();
            const addNode = (zipFolder, node, name) => {
                if (node.type === 'folder') {
                    const sub = zipFolder.folder(name);
                    Object.entries(node.children || {}).forEach(([childName, child]) => addNode(sub, child, childName));
                } else {
                    const content = node.content || '';
                    if (content.startsWith('data:')) {
                        const base64 = content.split(',')[1] || '';
                        zipFolder.file(name, base64, { base64: true });
                    } else {
                        zipFolder.file(name, content);
                    }
                }
            };

            let added = 0;
            names.forEach(name => {
                const node = dir.children[name];
                if (node) { addNode(zip, node, name); added++; }
            });
            if (!added) return;

            const baseName = names.length === 1 ? names[0].replace(/\.[^.]+$/, '') : t('archive.default_name', 'Arşiv');
            const zipName = archiveUniqueName(dir, baseName + '.zip');

            showNotification(t('archive.compressing_title', '🗜️ Sıkıştırılıyor'), t('archive.creating_msg', null, {name: zipName}), '🗜️', true);
            try {
                const base64 = await zip.generateAsync({ type: 'base64' });
                const dataUrl = 'data:application/zip;base64,' + base64;
                if (VirtualFS.createFile(zipName, dataUrl)) {
                    showNotification(t('archive.compressed_title', '🗜️ Sıkıştırıldı'), t('archive.created_msg', null, {name: zipName}), '🗜️');
                    renderExplorer();
                } else {
                    showNotification(t('common.error', '❌ Hata'), t('archive.create_failed', 'Arşiv dosyası oluşturulamadı.'), '❌');
                }
            } catch (err) {
                showNotification(t('common.error', '❌ Hata'), t('archive.compress_error', 'Sıkıştırma sırasında bir sorun oluştu.'), '❌');
            }
        }

        function archiveUniqueName(dir, name) {
            if (!dir.children[name]) return name;
            const dot = name.lastIndexOf('.');
            const base = dot > 0 ? name.slice(0, dot) : name;
            const ext = dot > 0 ? name.slice(dot) : '';
            let i = 2;
            while (dir.children[`${base} (${i})${ext}`]) i++;
            return `${base} (${i})${ext}`;
        }

        const ArchiveManager = {
            filename: '',
            dirPath: [],
            entries: [],
            zipRef: null,
            kind: 'zip',
            openRoot: null,
            laFiles: null
        };

        let _laInitDone = false;
        let _laArchive = null;
        async function laEnsureInit() {
            if (_laInitDone) return;
            try {
                if (!_laArchive) {
                    if (typeof Archive !== 'undefined') {
                        _laArchive = Archive;
                    } else {
                        const mod = await import('https://cdn.jsdelivr.net/npm/libarchive.js@2.0.2/dist/libarchive.js');
                        _laArchive = mod.Archive || (mod.default && mod.default.Archive) || mod.default || null;
                    }
                }
                if (!_laArchive) return;
                const BASE = 'https://cdn.jsdelivr.net/npm/libarchive.js@2.0.2/dist/';
                let workerUrl = BASE + 'worker-bundle.js';
                try {
                    const res = await fetch(workerUrl);
                    if (res.ok) {
                        const code = await res.text();
                        const shim = "(function(){var W='" + BASE + "libarchive.wasm';var re=/\\.wasm(\\?.*)?$/i;" +
                            "var f=self.fetch;if(f){self.fetch=function(u,o){var s=(typeof u==='string')?u:((u&&u.url)||'');return f.call(self,re.test(s)?W:u,o);};}" +
                            "var xo=self.XMLHttpRequest&&XMLHttpRequest.prototype.open;if(xo){XMLHttpRequest.prototype.open=function(m,u){var a=[].slice.call(arguments);if(re.test(String(u)))a[1]=W;return xo.apply(this,a);};}" +
                            "})();\n";
                        workerUrl = URL.createObjectURL(new Blob([shim + code], { type: 'text/javascript' }));
                    }
                } catch (e) { console.warn('libarchive worker indirilemedi, doğrudan URL denenecek:', e); }
                _laArchive.init({ workerUrl });
                _laInitDone = true;
            } catch (e) { console.error('libarchive başlatılamadı:', e); }
        }

        function dataUrlToBlob(dataUrl) {
            const parts = dataUrl.split(',');
            const meta = parts[0];
            const isBase64 = meta.includes(';base64');
            const mime = (meta.match(/data:(.*?);/) || [, 'application/octet-stream'])[1];
            if (isBase64) {
                const binary = atob(parts[1]);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                return new Blob([bytes], { type: mime });
            }
            return new Blob([decodeURIComponent(parts[1] || '')], { type: mime });
        }

        function blobToBase64(blob) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onerror = () => reject(reader.error);
                reader.onload = () => resolve(reader.result.split(',')[1] || '');
                reader.readAsDataURL(blob);
            });
        }

        async function archiveOpenFileViaLibarchive(filename, dirPath, dataUrl) {
            await laEnsureInit();
            if (!_laArchive || !_laInitDone) {
                renderArchiveManager(t('archive.rar7z_lib_failed', 'RAR/7Z/TAR okuyucu yüklenemedi (internet bağlantını kontrol et). Bu format şu an desteklenmiyor olabilir.'));
                return;
            }
            try {
                const blob = dataUrlToBlob(dataUrl);
                const file = new File([blob], filename);
                const archive = await _laArchive.open(file);
                const laFiles = await archive.getFilesArray();

                const entries = laFiles.map((f, i) => ({ path: f.path, isFolder: false, laIndex: i }));
                entries.sort((a, b) => a.path.localeCompare(b.path));

                ArchiveManager.filename = filename;
                ArchiveManager.dirPath = dirPath.slice();
                ArchiveManager.entries = entries;
                ArchiveManager.zipRef = null;
                ArchiveManager.kind = 'libarchive';
                ArchiveManager.openRoot = null;
                ArchiveManager.laFiles = laFiles;
                renderArchiveManager();
            } catch (err) {
                renderArchiveManager(t('archive.read_failed', 'Arşiv okunamadı — dosya bozuk olabilir.'));
            }
        }

        async function archiveExtractAllLibarchive() {
            const parentDir = explorerResolveDirNode(ArchiveManager.dirPath);
            if (!parentDir || parentDir.type !== 'folder') {
                showNotification(t('common.error', '❌ Hata'), t('archive.target_not_found', 'Hedef klasör bulunamadı.'), '❌');
                return;
            }

            const rootName = archiveUniqueName(parentDir, ArchiveManager.filename.replace(/\.[^.]+$/, ''));
            const now = new Date().toISOString();
            const rootFolder = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
            parentDir.children[rootName] = rootFolder;

            showNotification(t('archive.extracting_title', '📤 Çıkartılıyor'), t('archive.extracting_msg', null, {name: rootName}), '📤', true);

            for (const { file, path } of ArchiveManager.laFiles) {
                const segments = path.replace(/\/$/, '').split('/').map(s => Security.sanitizeName(s)).filter(Boolean);
                if (!segments.length) continue;

                let node = rootFolder;
                for (let i = 0; i < segments.length - 1; i++) {
                    const seg = segments[i];
                    if (!node.children[seg]) {
                        node.children[seg] = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
                    }
                    node = node.children[seg];
                }

                const leaf = segments[segments.length - 1];
                let content;
                try {
                    const real = (file && typeof file.extract === 'function') ? await file.extract() : file;
                    if (archiveIsTextExt(leaf) && real.size < 2 * 1024 * 1024) {
                        content = await real.text();
                    } else {
                        const base64 = await blobToBase64(real);
                        content = 'data:' + archiveGuessMime(leaf) + ';base64,' + base64;
                    }
                } catch (e) {
                    continue;
                }

                node.children[leaf] = {
                    type: 'file', content,
                    size: VirtualFS.formatSize(content.length),
                    created: now, modified: now, permissions: 'rw-r--r--'
                };
            }

            VirtualFS.scheduleSave();
            showNotification(t('archive.extracted_title', '✅ Çıkartıldı'), t('archive.extracted_msg', null, {name: rootName}), '✅');
            renderExplorer();
        }

        async function archiveOpenFile(filename, dirPath, dataUrl) {
            openApp('archivemanager');
            const ext = (filename.split('.').pop() || '').toLowerCase();

            if (ext !== 'zip') {
                setTimeout(() => archiveOpenFileViaLibarchive(filename, dirPath, dataUrl), 150);
                return;
            }

            if (typeof JSZip === 'undefined') {
                setTimeout(() => renderArchiveManager(t('archive.lib_load_failed', 'Sıkıştırma kütüphanesi yüklenemedi (internet bağlantını kontrol et).')), 150);
                return;
            }
            try {
                const base64 = (dataUrl.split(',')[1] || '');
                const zip = await JSZip.loadAsync(base64, { base64: true });
                const entries = [];
                zip.forEach((relPath, file) => {
                    if (relPath) entries.push({ path: relPath, isFolder: file.dir });
                });
                entries.sort((a, b) => a.path.localeCompare(b.path));

                ArchiveManager.filename = filename;
                ArchiveManager.dirPath = dirPath.slice();
                ArchiveManager.entries = entries;
                ArchiveManager.zipRef = zip;
                ArchiveManager.kind = 'zip';
                ArchiveManager.openRoot = null;
                ArchiveManager.laFiles = null;
                renderArchiveManager();
            } catch (err) {
                renderArchiveManager(t('archive.read_failed', 'Arşiv okunamadı — dosya bozuk olabilir.'));
            }
        }

        function setupArchiveManager(win) {
            renderArchiveManager();
        }

        function renderArchiveManager(errorMsg) {
            const win = document.querySelector('.window[data-app="archivemanager"]');
            if (!win) return;
            const body = win.querySelector('.window-body');

            if (errorMsg) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#FF6B6B;gap:10px;background:rgba(0,0,0,0.2);text-align:center;padding:20px;">
                        <span style="font-size:40px;">⚠️</span>
                        <span>${Security.escapeHtml(errorMsg)}</span>
                    </div>
                `;
                return;
            }

            const hasArchive = ArchiveManager.kind === 'libarchive' ? !!ArchiveManager.laFiles : !!ArchiveManager.zipRef;
            if (!hasArchive) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#666;gap:10px;background:rgba(0,0,0,0.2);">
                        <span style="font-size:48px;">🗂️</span>
                        <span>${t('archive.empty', 'Henüz açık bir arşiv yok')}</span>
                        <span style="font-size:12px;color:#444;">${t('archive.empty_hint', 'Dosya Gezgini\'nden bir .zip dosyasına çift tıklayarak açabilirsin')}</span>
                    </div>
                `;
                return;
            }

            const fileCount = ArchiveManager.entries.filter(e => !e.isFolder).length;
            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.2);">
                    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.06);">
                        <span style="font-size:20px;">🗜️</span>
                        <div style="flex:1;">
                            <div style="color:#fff;font-size:14px;font-weight:600;">${Security.escapeHtml(ArchiveManager.filename)}</div>
                            <div style="color:#888;font-size:11px;">${fileCount} dosya · ${t('archive.click_hint', 'bir dosyaya tıklayınca açılır')}</div>
                        </div>
                        <button onclick="archiveExtractAll()" style="padding:6px 14px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:8px;color:#00D4FF;cursor:pointer;font-size:13px;">📤 ${t('archive.extract_all', 'Tümünü Çıkart')}</button>
                    </div>
                    <div style="flex:1;overflow-y:auto;padding:8px;">
                        ${ArchiveManager.entries.map((e, idx) => {
                            const depth = (e.path.match(/\//g) || []).length - (e.isFolder ? 1 : 0);
                            const name = e.path.replace(/\/$/, '').split('/').pop();
                            return `
                                <div ${e.isFolder ? '' : `onclick="archiveOpenEntry(${idx})" title="${t('archive.click_to_open', 'Açmak için tıkla')}"`} style="padding:5px 8px;padding-left:${8 + depth * 18}px;color:#ccc;font-size:13px;display:flex;align-items:center;gap:8px;${e.isFolder ? '' : 'cursor:pointer;border-radius:6px;'}" ${e.isFolder ? '' : `onmouseover="this.style.background='rgba(255,255,255,0.07)'" onmouseout="this.style.background=''"`}>
                                    <span>${IconSettings.render(e.isFolder ? 'folder' : 'file',{size:14})}</span>${Security.escapeHtml(name)}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        async function archiveExtractAll() {
            if (ArchiveManager.kind === 'libarchive') {
                return archiveExtractAllLibarchive();
            }
            if (!ArchiveManager.zipRef) return;

            const parentDir = explorerResolveDirNode(ArchiveManager.dirPath);
            if (!parentDir || parentDir.type !== 'folder') {
                showNotification(t('common.error', '❌ Hata'), t('archive.target_not_found', 'Hedef klasör bulunamadı.'), '❌');
                return;
            }

            const rootName = archiveUniqueName(parentDir, ArchiveManager.filename.replace(/\.zip$/i, ''));
            const now = new Date().toISOString();
            const rootFolder = {
                type: 'folder',
                children: {},
                created: now,
                modified: now,
                permissions: 'rwxr-xr-x'
            };
            parentDir.children[rootName] = rootFolder;

            showNotification(t('archive.extracting_title', '📤 Çıkartılıyor'), t('archive.extracting_msg', null, {name: rootName}), '📤', true);

            const zip = ArchiveManager.zipRef;
            const entries = Object.entries(zip.files);
            for (const [relPath, file] of entries) {
                if (!relPath) continue;
                const segments = relPath.replace(/\/$/, '').split('/').map(s => Security.sanitizeName(s)).filter(Boolean);
                if (!segments.length) continue;

                let node = rootFolder;
                for (let i = 0; i < segments.length - 1; i++) {
                    const seg = segments[i];
                    if (!node.children[seg]) {
                        node.children[seg] = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
                    }
                    node = node.children[seg];
                }

                if (file.dir) {
                    const leaf = segments[segments.length - 1];
                    if (!node.children[leaf]) {
                        node.children[leaf] = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
                    }
                    continue;
                }

                const leaf = segments[segments.length - 1];
                let content;
                if (archiveIsTextExt(leaf)) {
                    content = await file.async('string');
                } else {
                    const base64 = await file.async('base64');
                    content = 'data:' + (archiveGuessMime(leaf)) + ';base64,' + base64;
                }
                node.children[leaf] = {
                    type: 'file',
                    content,
                    size: VirtualFS.formatSize(content.length),
                    created: now,
                    modified: now,
                    permissions: 'rw-r--r--'
                };
            }

            VirtualFS.scheduleSave();
            showNotification(t('archive.extracted_title', '✅ Çıkartıldı'), t('archive.extracted_msg', null, {name: rootName}), '✅');
            renderExplorer();
        }

        async function archiveGetEntryContent(e) {
            const leaf = e.path.replace(/\/$/, '').split('/').pop();
            if (ArchiveManager.kind === 'libarchive') {
                const item = ArchiveManager.laFiles[e.laIndex];
                let f = item.file;
                if (f && typeof f.extract === 'function') {
                    if (!item.extracted) item.extracted = await f.extract();
                    f = item.extracted;
                }
                if (archiveIsTextExt(leaf) && f.size < 2 * 1024 * 1024) return await f.text();
                return 'data:' + archiveGuessMime(leaf) + ';base64,' + await blobToBase64(f);
            }
            const zf = ArchiveManager.zipRef.file(e.path);
            if (!zf) throw new Error('entry yok: ' + e.path);
            if (archiveIsTextExt(leaf)) return await zf.async('string');
            return 'data:' + archiveGuessMime(leaf) + ';base64,' + await zf.async('base64');
        }

        async function archiveOpenEntry(i) {
            const e = ArchiveManager.entries[i];
            if (!e || e.isFolder) return;
            const parentDir = explorerResolveDirNode(ArchiveManager.dirPath);
            if (!parentDir || parentDir.type !== 'folder') {
                showNotification(t('common.error', '❌ Hata'), t('archive.target_not_found', 'Hedef klasör bulunamadı.'), '❌');
                return;
            }
            try {
                const segments = e.path.split('/').map(s => Security.sanitizeName(s)).filter(Boolean);
                if (!segments.length) return;
                const now = new Date().toISOString();
                let root = ArchiveManager.openRoot ? parentDir.children[ArchiveManager.openRoot] : null;
                if (!root || root.type !== 'folder') {
                    const nm = archiveUniqueName(parentDir, ArchiveManager.filename.replace(/\.[^.]+$/, ''));
                    root = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
                    parentDir.children[nm] = root;
                    ArchiveManager.openRoot = nm;
                }
                let node = root;
                const trail = [ArchiveManager.openRoot];
                for (let k = 0; k < segments.length - 1; k++) {
                    const seg = segments[k];
                    if (!node.children[seg] || node.children[seg].type !== 'folder') {
                        node.children[seg] = { type: 'folder', children: {}, created: now, modified: now, permissions: 'rwxr-xr-x' };
                    }
                    node = node.children[seg];
                    trail.push(seg);
                }
                const leaf = segments[segments.length - 1];
                if (!node.children[leaf]) {
                    const content = await archiveGetEntryContent(e);
                    node.children[leaf] = {
                        type: 'file', content,
                        size: VirtualFS.formatSize(content.length),
                        created: now, modified: now, permissions: 'rw-r--r--'
                    };
                    VirtualFS.scheduleSave();
                    if (document.querySelector('.window[data-app="explorer"]') && !VirtualFS.viewingTrash) renderExplorer();
                }
                const saved = VirtualFS.currentPath.slice();
                VirtualFS.currentPath = ArchiveManager.dirPath.concat(trail);
                try { explorerOpenFile(leaf); } finally { VirtualFS.currentPath = saved; }
            } catch (err) {
                console.error('Arşivden dosya açılamadı:', err);
                showNotification(t('common.error', '❌ Hata'), t('archive.entry_failed', 'Bu dosya arşivden açılamadı.'), '❌');
            }
        }

        function archiveGuessMime(name) {
            const ext = (name.split('.').pop() || '').toLowerCase();
            const map = {
                png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
                webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm',
                ogg: 'video/ogg', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav',
                pdf: 'application/pdf', zip: 'application/zip',
                m4a: 'audio/mp4', flac: 'audio/flac', aac: 'audio/aac', weba: 'audio/webm', bmp: 'image/bmp'
            };
            return map[ext] || 'application/octet-stream';
        }
