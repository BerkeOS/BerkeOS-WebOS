
        const VirtualFS = {
            _canWrite: function() {
                if (typeof SystemUsers === 'undefined' || SystemUsers.canWrite()) return true;
                if (typeof showNotification === 'function') {
                    showNotification(
                        t('vfs.readonly_title', '🔒 Salt Okunur Hesap'),
                        t('vfs.readonly_desc', 'Bu hesap salt okunur izinlere sahip — dosya sisteminde değişiklik yapılamaz.'),
                        '🔒'
                    );
                }
                return false;
            },

            _undoStack: [],
            _redoStack: [],
            _batching: 0,
            _UNDO_LIMIT: 20,

            _snapshotState: function() {
                return {
                    root: JSON.parse(JSON.stringify(this.root)),
                    trash: JSON.parse(JSON.stringify(this.trash))
                };
            },

            pushUndo: function() {
                if (this._batching > 0) return;
                this._undoStack.push(this._snapshotState());
                if (this._undoStack.length > this._UNDO_LIMIT) this._undoStack.shift();
                this._redoStack = [];
            },

            beginBatch: function() {
                if (this._batching === 0) this.pushUndo();
                this._batching++;
            },

            endBatch: function() {
                this._batching = Math.max(0, this._batching - 1);
            },

            canUndo: function() { return this._undoStack.length > 0; },
            canRedo: function() { return this._redoStack.length > 0; },

            undo: function() {
                if (!this._undoStack.length) return false;
                const current = this._snapshotState();
                const prev = this._undoStack.pop();
                this._redoStack.push(current);
                if (this._redoStack.length > this._UNDO_LIMIT) this._redoStack.shift();
                this.root = prev.root;
                this.trash = prev.trash;
                this.scheduleSave();
                return true;
            },

            redo: function() {
                if (!this._redoStack.length) return false;
                const current = this._snapshotState();
                const next = this._redoStack.pop();
                this._undoStack.push(current);
                if (this._undoStack.length > this._UNDO_LIMIT) this._undoStack.shift();
                this.root = next.root;
                this.trash = next.trash;
                this.scheduleSave();
                return true;
            },

            root: {
                type: 'folder',
                name: 'BerkeOS',
                children: {
                    'Kullanıcılar': {
                        type: 'folder',
                        children: {
                            'Berke': {
                                type: 'folder',
                                children: {
                                    'Masaüstü': { type: 'folder', children: {} },
                                    'Belgelerim': {
                                        type: 'folder',
                                        children: {
                                            'proje.txt': {
                                                type: 'file',
                                                content: 'BerkeOS Projesi - v7 Ultimate',
                                                size: '2.4 KB',
                                                created: new Date().toISOString(),
                                                modified: new Date().toISOString(),
                                                permissions: 'rw-r--r--'
                                            },
                                            'not.txt': {
                                                type: 'file',
                                                content: t('vfs.notepad_welcome', 'Not Defteri ile oluşturuldu.'),
                                                size: '45 B',
                                                created: new Date().toISOString(),
                                                modified: new Date().toISOString(),
                                                permissions: 'rw-r--r--'
                                            }
                                        }
                                    },
                                    'Müzik': { type: 'folder', children: {} },
                                    'Resimler': { type: 'folder', children: {} },
                                    'Videolar': { type: 'folder', children: {} },
                                    'İndirilenler': { type: 'folder', children: {} }
                                }
                            },
                            'Guest': {
                                type: 'folder',
                                children: {}
                            }
                        }
                    },
                    'Program Files': {
                        type: 'folder',
                        children: {
                            'BerkeOS': {
                                type: 'folder',
                                children: {
                                    'config.json': {
                                        type: 'file',
                                        content: JSON.stringify({
                                            version: '7.0.0',
                                            build: '2026.08.26',
                                            features: ['AI', 'FileSystem', 'Terminal', 'WindowManager']
                                        }, null, 2),
                                        size: '128 B',
                                        created: new Date().toISOString(),
                                        modified: new Date().toISOString(),
                                        permissions: 'rw-r--r--'
                                    }
                                }
                            }
                        }
                    },
                    'Windows': {
                        type: 'folder',
                        children: {
                            'system32': {
                                type: 'folder',
                                children: {
                                    'drivers': { type: 'folder', children: {} },
                                    'config': {
                                        type: 'folder',
                                        children: {
                                            'system.log': {
                                                type: 'file',
                                                content: t('vfs.system_log_boot', '[System] BerkeOS v7 Ultimate başlatıldı\n[System] Tüm sistem bileşenleri aktif'),
                                                size: '85 B',
                                                created: new Date().toISOString(),
                                                modified: new Date().toISOString(),
                                                permissions: 'rw-------'
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },

            currentPath: ['Kullanıcılar', 'Berke', 'Masaüstü'],
            clipboard: null,
            clipboardAction: null,

            SYSTEM_PROTECTED_ROOTS: ['Windows', 'Program Files', 'Sistem'],

            isSystemProtectedPath: function(pathArr) {
                if (!pathArr || !pathArr.length) return false;
                return this.SYSTEM_PROTECTED_ROOTS.includes(pathArr[0]);
            },

            locateInfo: function(name) {
                let found = this._locateWithPath(name, this.getCurrentDir(), this.currentPath.slice());
                if (!found) found = this._locateWithPath(name, this.root, []);
                if (!found || !found.parent.children[name]) return null;
                return { path: found.path.concat(name), node: found.parent.children[name] };
            },

            criticalPaths: {
                'Windows\\system32': 'terminal',
                'Windows\\system32\\config': 'terminal_log',
                'Program Files\\BerkeOS\\config.json': 'settings',
                'Sistem\\Çekirdek\\kernel.bin': 'kernel',
                'Sistem\\Çekirdek\\hal.dll': 'hal',
                'Sistem\\Sürücüler\\display.drv': 'display',
                'Sistem\\Sürücüler\\network.drv': 'network',
                'Sistem\\Sürücüler\\audio.drv': 'audio',
                'Sistem\\Sürücüler\\input.drv': 'input'
            },

            brokenFeatures: {},

            isBroken: function(feature) {
                return !!this.brokenFeatures[feature];
            },

            _checkCriticalPaths: function() {
                const before = Object.assign({}, this.brokenFeatures);
                for (const [path, feature] of Object.entries(this.criticalPaths)) {
                    const exists = this.getDirByWindowsPath(path) !== null;
                    this.brokenFeatures[feature] = !exists;
                }
                ['kernel', 'hal', 'display', 'network', 'audio', 'input'].forEach(f => {
                    if (this.brokenFeatures[f] && !before[f]) {
                        handleCriticalFileConsequence(f);
                    }
                });
            },

            getDirByWindowsPath: function(winPath) {
                const parts = winPath.split('\\').filter(p => p);
                let current = this.root;
                for (const part of parts) {
                    if (current.children && current.children[part]) {
                        current = current.children[part];
                    } else {
                        return null;
                    }
                }
                return current;
            },

            _homeKey: null,
            desiredHomeName: function() {
                let acc = 'Berke';
                try { if (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) acc = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
                let n = acc;
                if (acc === 'Berke') { try { n = localStorage.getItem('berkeos_user') || 'Berke'; } catch (e) {} }
                n = String(n).replace(/[\\\/:*?"<>|]/g, '').trim();
                return n || 'Berke';
            },
            homeName: function() {
                const want = this.desiredHomeName();
                try {
                    const users = this.root && this.root.children && this.root.children['Kullanıcılar'];
                    if (this._homeKey === want && users && users.children && users.children[want]) return want;
                } catch (e) {}
                return this.ensureHome();
            },
            ensureHome: function() {
                const want = this.desiredHomeName();
                try {
                    const users = this.root && this.root.children && this.root.children['Kullanıcılar'];
                    if (!users || !users.children) return want;
                    const kids = users.children;
                    let cur = null;
                    if (this._homeKey && kids[this._homeKey]) cur = this._homeKey;
                    if (!cur) cur = Object.keys(kids).find(k => kids[k] && kids[k].isHome) || null;
                    if (!cur && kids['Berke']) cur = 'Berke';
                    if (!cur) cur = Object.keys(kids).find(k => kids[k] && kids[k].children && kids[k].children['Masaüstü']) || null;
                    if (!cur) { this._homeKey = want; return want; }
                    let changed = false;
                    if (cur !== want) {
                        const target = kids[want];
                        const placeholder = target && target.children && Object.keys(target.children).length === 0;
                        if (!target || placeholder) {
                            const entries = Object.keys(kids).filter(k => k !== want).map(k => [k === cur ? want : k, kids[k]]);
                            Object.keys(kids).forEach(k => delete kids[k]);
                            entries.forEach(([k, v]) => { kids[k] = v; });
                            const fix = (arr) => { if (Array.isArray(arr) && arr[0] === 'Kullanıcılar' && arr[1] === cur) arr[1] = want; };
                            fix(this.currentPath);
                            (this.trash || []).forEach(e => fix(e && e.originalPath));
                            cur = want; changed = true;
                        }
                    }
                    if (!kids[cur].isHome) { kids[cur].isHome = true; changed = true; }
                    this._homeKey = cur;
                    if (changed && !this._homeSaving) {
                        this._homeSaving = true;
                        setTimeout(() => { this._homeSaving = false; try { this.save(); } catch (e) {} }, 400);
                    }
                    return cur;
                } catch (e) { return want; }
            },

            _k: function(name) {
                return (typeof SystemUsers !== 'undefined' ? SystemUsers.prefix() : '') + name;
            },
            _saveTimer: null,
            scheduleSave: function() {
                clearTimeout(this._saveTimer);
                this._saveTimer = setTimeout(() => this.save(), 400);
                if (typeof SoundFX !== 'undefined') SoundFX.diskIO();
            },

            save: async function() {
                this._checkCriticalPaths();
                await BerkeDB.set(this._k('vfs_root'), this.root);
                await BerkeDB.set(this._k('vfs_currentPath'), this.currentPath);
                await BerkeDB.set(this._k('vfs_broken'), this.brokenFeatures);
                await BerkeDB.set(this._k('vfs_trash'), this.trash);
            },

            _seedKernelFilesIfMissing: function() {
                if (!this.root.children['Sistem']) this.root.children['Sistem'] = { type: 'folder', children: {} };
                const sis = this.root.children['Sistem'];
                if (!sis.children['Çekirdek']) sis.children['Çekirdek'] = { type: 'folder', children: {} };
                if (!sis.children['Sürücüler']) sis.children['Sürücüler'] = { type: 'folder', children: {} };
                const cekirdek = sis.children['Çekirdek'];
                const suruculer = sis.children['Sürücüler'];
                const kernelFiles = { 'kernel.bin': 'BerkeOS Kernel v7.2', 'hal.dll': 'Hardware Abstraction Layer' };
                const driverFiles = { 'display.drv': 'Display Driver v1.0', 'network.drv': 'Network Driver v1.0', 'audio.drv': 'Audio Driver v1.0', 'input.drv': 'Input Driver v1.0' };
                for (const [name, content] of Object.entries(kernelFiles)) {
                    if (!cekirdek.children[name]) cekirdek.children[name] = { type: 'file', content, size: this.formatSize(content.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'r--r--r--', systemFile: true };
                }
                for (const [name, content] of Object.entries(driverFiles)) {
                    if (!suruculer.children[name]) suruculer.children[name] = { type: 'file', content, size: this.formatSize(content.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'r--r--r--', systemFile: true };
                }
            },

            load: async function() {
                const savedRoot = await BerkeDB.get(this._k('vfs_root'));
                const savedPath = await BerkeDB.get(this._k('vfs_currentPath'));
                const savedBroken = await BerkeDB.get(this._k('vfs_broken'));
                const savedTrash = await BerkeDB.get(this._k('vfs_trash'));

                if (savedRoot) {
                    this.root = savedRoot;
                    this.currentPath = savedPath || ['Kullanıcılar', 'Berke', 'Masaüstü'];
                    this.brokenFeatures = savedBroken || {};
                    this.trash = savedTrash || [];
                    const seeded = await BerkeDB.get(this._k('vfs_kernel_seeded'));
                    if (!seeded) {
                        this._seedKernelFilesIfMissing();
                        await BerkeDB.set(this._k('vfs_kernel_seeded'), true);
                        await this.save();
                    }
                    const namesSanitized = await BerkeDB.get(this._k('vfs_names_sanitized_v1'));
                    if (!namesSanitized) {
                        this._sanitizeExistingNames(this.root);
                        await BerkeDB.set(this._k('vfs_names_sanitized_v1'), true);
                        await this.save();
                    }
                } else {
                    this._seedKernelFilesIfMissing();
                    await BerkeDB.set(this._k('vfs_kernel_seeded'), true);
                    await BerkeDB.set(this._k('vfs_names_sanitized_v1'), true);
                    await this.save();
                }
                this.ensureHome();
                this._checkCriticalPaths();
            },

            _sanitizeExistingNames: function(node, depth = 0) {
                if (!node || node.type !== 'folder' || !node.children) return;
                if (depth > 60) {
                    console.warn('VirtualFS: maksimum klasör derinliği aşıldı, budanıyor.');
                    node.children = {};
                    return;
                }
                const oldNames = Object.keys(node.children);
                for (const oldName of oldNames) {
                    const cleanName = Security.sanitizeName(oldName);
                    const child = node.children[oldName];
                    if (cleanName !== oldName) {
                        delete node.children[oldName];
                        let finalName = cleanName || 'adsiz';
                        let i = 1;
                        while (node.children[finalName]) {
                            finalName = `${cleanName || 'adsiz'}_${i++}`;
                        }
                        node.children[finalName] = child;
                    }
                    if (child && child.type === 'folder') {
                        this._sanitizeExistingNames(child, depth + 1);
                    }
                }
            },

            factoryReset: async function() {
                await BerkeDB.delete(this._k('vfs_root'));
                await BerkeDB.delete(this._k('vfs_currentPath'));
                await BerkeDB.delete(this._k('vfs_broken'));
                await BerkeDB.delete(this._k('vfs_trash'));
                await BerkeDB.delete(this._k('vfs_kernel_seeded'));
                await BerkeDB.delete(this._k('vfs_names_sanitized_v1'));
                location.reload();
            },

            getCurrentDir: function() {
                let current = this.root;
                for (const segment of this.currentPath) {
                    if (current.children && current.children[segment]) {
                        current = current.children[segment];
                    } else {
                        return null;
                    }
                }
                return current;
            },

            getDirByPath: function(path) {
                if (path === '/' || path === '') return this.root;
                const parts = path.split('/').filter(p => p);
                let current = this.root;
                for (const part of parts) {
                    if (part === '..') continue;
                    if (current.children && current.children[part]) {
                        current = current.children[part];
                    } else {
                        return null;
                    }
                }
                return current;
            },

            getPathString: function() {
                return 'C:\\BerkeOS\\' + this.currentPath.join('\\');
            },

            cd: function(path) {
                if (path === '..') {
                    if (this.currentPath.length > 1) {
                        this.currentPath.pop();
                        return true;
                    }
                    return false;
                }
                const dir = this.getCurrentDir();
                if (dir && dir.children && dir.children[path] && dir.children[path].type === 'folder') {
                    this.currentPath.push(path);
                    return true;
                }
                return false;
            },

            listDir: function() {
                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return [];
                return Object.entries(dir.children).map(([name, data]) => ({
                    name,
                    type: data.type,
                    size: data.size || (data.type === 'folder' ? '<FOLDER>' : '0 B'),
                    created: data.created,
                    modified: data.modified,
                    permissions: data.permissions || 'rw-r--r--'
                }));
            },

            searchFiles: function(query) {
                const tagM = /^\s*(?:tag:|#)\s*(.*)$/i.exec(String(query || ''));
                if (tagM && typeof FileTags !== 'undefined') return FileTags.search(tagM[1]);
                const q = String(query || '').toLowerCase().trim();
                if (!q) return [];
                const results = [];

                const traverse = (node, dirPath) => {
                    if (!node || node.type !== 'folder' || !node.children) return;
                    for (const [name, child] of Object.entries(node.children)) {
                        if (name.toLowerCase().includes(q)) {
                            results.push({
                                name,
                                type: child.type,
                                dirPath: dirPath.slice(),
                                pathString: 'C:\\BerkeOS\\' + dirPath.join('\\')
                            });
                        }
                        if (child.type === 'folder') {
                            traverse(child, dirPath.concat(name));
                        }
                    }
                };

                traverse(this.root, []);
                return results.slice(0, 200);
            },

            createFolder: function(name) {
                if (!this._canWrite()) return false;
                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return false;
                name = Security.sanitizeName(name);
                if (!name || dir.children[name]) return false;
                this.pushUndo();
                dir.children[name] = {
                    type: 'folder',
                    children: {},
                    created: new Date().toISOString(),
                    modified: new Date().toISOString(),
                    permissions: 'rwxr-xr-x'
                };
                this.scheduleSave();
                return true;
            },

            createFile: function(name, content = '') {
                if (!this._canWrite()) return false;
                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return false;
                name = Security.sanitizeName(name);
                if (!name || dir.children[name]) return false;
                if (!this._acceptsInto(dir, name, content)) return false;
                this.pushUndo();
                dir.children[name] = {
                    type: 'file',
                    content: content,
                    size: this.formatSize(content.length),
                    created: new Date().toISOString(),
                    modified: new Date().toISOString(),
                    permissions: 'rw-r--r--'
                };
                this.scheduleSave();
                return true;
            },

            readFile: function(name) {
                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return null;
                if (!dir.children[name] || dir.children[name].type !== 'file') return null;
                return dir.children[name].content || '';
            },

            writeFile: function(name, content) {
                if (!this._canWrite()) return false;
                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return false;
                if (!dir.children[name] || dir.children[name].type !== 'file') return false;
                dir.children[name].content = content;
                dir.children[name].size = this.formatSize(content.length);
                dir.children[name].modified = new Date().toISOString();
                this.scheduleSave();
                return true;
            },

            deleteItem: function(name, dir = null) {
                if (!this._canWrite()) return false;
                const targetDir = dir || this.getCurrentDir();
                if (!targetDir || targetDir.type !== 'folder') return false;

                if (targetDir.children && targetDir.children[name]) {
                    this.pushUndo();
                    delete targetDir.children[name];
                    this.scheduleSave();
                    return true;
                }

                for (const [key, value] of Object.entries(targetDir.children || {})) {
                    if (value.type === 'folder') {
                        if (this.deleteItem(name, value)) return true;
                    }
                }
                return false;
            },


            _walkFiles: function(node, callback) {
                if (!node || !node.children) return;
                for (const child of Object.values(node.children)) {
                    if (child.type === 'file') {
                        callback(child);
                    } else if (child.type === 'folder' && !child.locked) {
                        this._walkFiles(child, callback);
                    }
                }
            },

            encryptFolder: async function(name, password) {
                if (!this._canWrite()) return false;
                if (typeof FileCrypto === 'undefined') return false;
                const dir = this.getCurrentDir();
                const node = dir && dir.children && dir.children[name];
                if (!node || node.type !== 'folder') return false;
                if (node.locked) return false;

                this.pushUndo();
                const lock = await FileCrypto.createLock(password);
                const aesKey = await FileCrypto.deriveAesKey(password, lock.keySalt);

                const files = [];
                this._walkFiles(node, f => files.push(f));
                for (const f of files) {
                    if (f.enc) continue;
                    f.content = await FileCrypto.encryptString(aesKey, f.content || '');
                    f.enc = true;
                    f.size = this.formatSize(f.content.length);
                }

                node.passwordHash = lock;
                node.locked = true;
                node.modified = new Date().toISOString();
                this.scheduleSave();
                return true;
            },

            decryptFolder: async function(name, password) {
                if (!this._canWrite()) return false;
                if (typeof FileCrypto === 'undefined') return false;
                const dir = this.getCurrentDir();
                const node = dir && dir.children && dir.children[name];
                if (!node || node.type !== 'folder' || !node.locked) return false;

                const result = await FileCrypto.verify(password, node.passwordHash);
                if (!result.ok) return false;

                this.pushUndo();

                if (node.passwordHash && node.passwordHash.v === 2 && node.passwordHash.keySalt) {
                    const aesKey = await FileCrypto.deriveAesKey(password, node.passwordHash.keySalt);
                    const files = [];
                    this._walkFiles(node, f => files.push(f));
                    for (const f of files) {
                        if (!f.enc) continue;
                        try {
                            f.content = await FileCrypto.decryptString(aesKey, f.content);
                            delete f.enc;
                            f.size = this.formatSize(f.content.length);
                        } catch (err) {
                            console.error('BerkeOS: dosya çözme hatası', f, err);
                            return false;
                        }
                    }
                }

                delete node.passwordHash;
                delete node.locked;
                this.unlockedPaths && this.unlockedPaths.delete(this.currentPath.concat(name).join('/'));
                node.modified = new Date().toISOString();
                this.scheduleSave();
                return true;
            },

            trash: [],
            viewingTrash: false,

            _locateWithPath: function(name, node = null, pathArr = null) {
                node = node || this.getCurrentDir();
                pathArr = pathArr || this.currentPath.slice();
                if (node && node.children && node.children[name]) {
                    return { parent: node, path: pathArr };
                }
                for (const [key, value] of Object.entries((node && node.children) || {})) {
                    if (value.type === 'folder') {
                        const found = this._locateWithPath(name, value, pathArr.concat(key));
                        if (found) return found;
                    }
                }
                return null;
            },

            moveToTrash: function(name) {
                if (!this._canWrite()) return false;
                let found = this._locateWithPath(name, this.getCurrentDir(), this.currentPath.slice());
                if (!found) found = this._locateWithPath(name, this.root, []);
                if (!found) return false;

                this.pushUndo();
                const item = found.parent.children[name];
                this.trash.push({
                    id: 'tr_' + Date.now() + '_' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36),
                    name,
                    data: item,
                    originalPath: found.path,
                    deletedAt: new Date().toISOString()
                });
                delete found.parent.children[name];
                this._checkCriticalPaths();
                this.scheduleSave();
                return true;
            },

            restoreFromTrash: function(id) {
                if (!this._canWrite()) return false;
                const idx = this.trash.findIndex(t => t.id === id);
                if (idx === -1) return false;
                this.pushUndo();
                const entry = this.trash[idx];

                let node = this.root;
                for (const part of entry.originalPath) {
                    if (!node.children[part]) {
                        node.children[part] = { type: 'folder', children: {} };
                    }
                    node = node.children[part];
                }
                let restoredName = entry.name;
                let i = 1;
                while (node.children[restoredName]) {
                    restoredName = `${entry.name} (${t('vfs.restored_suffix', 'geri yüklendi')} ${i})`;
                    i++;
                }
                node.children[restoredName] = entry.data;
                this.trash.splice(idx, 1);
                this._checkCriticalPaths();
                this.scheduleSave();
                return true;
            },

            permanentlyDeleteFromTrash: function(id) {
                if (!this._canWrite()) return false;
                const idx = this.trash.findIndex(t => t.id === id);
                if (idx === -1) return false;
                this.pushUndo();
                this.trash.splice(idx, 1);
                this.scheduleSave();
                return true;
            },

            emptyTrash: function() {
                if (!this._canWrite()) return 0;
                const count = this.trash.length;
                if (count) this.pushUndo();
                this.trash = [];
                this.scheduleSave();
                return count;
            },

            _expiredTrash: function(days) {
                days = Number(days);
                if (!isFinite(days) || days <= 0 || !Array.isArray(this.trash)) return [];
                const cutoff = Date.now() - days * 86400000;
                return this.trash.filter(e => { const ts = Date.parse(e && e.deletedAt); return isFinite(ts) && ts < cutoff; });
            },
            purgeExpiredTrash: function(days) {
                if (typeof SystemUsers !== 'undefined' && SystemUsers.canWrite && !SystemUsers.canWrite()) return 0;
                const dead = this._expiredTrash(days);
                if (!dead.length) return 0;
                const gone = new Set(dead);
                this.trash = this.trash.filter(e => !gone.has(e));
                this.scheduleSave();
                return dead.length;
            },

            findItem: function(name, dir = null, trail = []) {
                const searchDir = dir || this.root;
                let results = [];

                for (const [key, value] of Object.entries(searchDir.children || {})) {
                    if (key.toLowerCase().includes(name.toLowerCase())) {
                        results.push({
                            name: key,
                            path: 'C:\\BerkeOS\\' + trail.concat(key).join('\\'),
                            type: value.type,
                            size: value.size || '0 B',
                            created: value.created,
                            modified: value.modified
                        });
                    }
                    if (value.type === 'folder') {
                        results = results.concat(this.findItem(name, value, trail.concat(key)));
                    }
                }
                return results;
            },

            _splitPath: function(p) { return String(p == null ? '' : p).split(/[\\/]+/).filter(Boolean); },

            _findParentExact: function(node, name) {
                for (const [k, v] of Object.entries((node && node.children) || {})) {
                    if (k === name) return { dir: node, name: k };
                    if (v && v.type === 'folder') {
                        const r = this._findParentExact(v, name);
                        if (r) return r;
                    }
                }
                return null;
            },

            _resolveSource: function(source) {
                if (typeof source !== 'string' || !source) return null;
                const cur = this.getCurrentDir();
                if (cur && cur.children && Object.prototype.hasOwnProperty.call(cur.children, source)) return { dir: cur, name: source };
                const parts = this._splitPath(source);
                if (parts.length > 1) {
                    const name = parts.pop();
                    for (const base of [cur, this.root]) {
                        let d = base;
                        for (const part of parts) {
                            if (part === '.' || part === '..') continue;
                            d = d && d.children && d.children[part];
                            if (!d || d.type !== 'folder') { d = null; break; }
                        }
                        if (d && d.children && Object.prototype.hasOwnProperty.call(d.children, name)) return { dir: d, name };
                    }
                    return null;
                }
                return this._findParentExact(this.root, source);
            },

            _resolveDest: function(dest, dirParam) {
                if (typeof dest !== 'string' || !dest) return null;
                const base = dirParam || this.getCurrentDir();
                if (!base || base.type !== 'folder') return null;
                let parts = this._splitPath(dest);
                if (parts.length && /^[A-Za-z]:$/.test(parts[0])) parts.shift();
                if (!parts.length) return null;
                const asFolder = (start, ps) => {
                    let d = start;
                    for (const part of ps) {
                        if (part === '.') continue;
                        d = d && d.children && Object.prototype.hasOwnProperty.call(d.children, part) ? d.children[part] : null;
                        if (!d || d.type !== 'folder') return null;
                    }
                    return d;
                };
                const cand = [parts, parts[0] === 'BerkeOS' ? parts.slice(1) : null].filter(Boolean);
                for (const ps of cand) for (const start of [base, this.root]) {
                    const fd = ps.length ? asFolder(start, ps) : null;
                    if (fd) return { dir: fd, name: null };
                }
                if (parts.length === 1) {
                    const hit = this._findParentExact(this.root, parts[0]);
                    const node = hit && hit.dir.children[hit.name];
                    if (node && node.type === 'folder' && !(base.children && base.children[parts[0]])) return { dir: node, name: null };
                }
                if (parts.length === 1 && !/[\\/]$/.test(dest)) return { dir: base, name: parts[0] };
                const name = /[\\/]$/.test(dest) ? null : parts.pop();
                for (const start of [base, this.root]) {
                    let d = start;
                    for (const part of parts) {
                        if (part === '.' || part === '..') continue;
                        d = d && d.children && d.children[part];
                        if (!d || d.type !== 'folder') { d = null; break; }
                    }
                    if (d) return { dir: d, name };
                }
                return null;
            },

            _containsNode: function(node, target) {
                if (node === target) return true;
                return Object.values((node && node.children) || {}).some(c => c && c.type === 'folder' && this._containsNode(c, target));
            },

            _acceptsInto: function(dir, name, content) {
                if (typeof MediaKind === 'undefined') return true;
                const msg = MediaKind.checkAccept(dir, name, content);
                if (!msg) return true;
                try { if (typeof showNotification === 'function') showNotification('📁 Klasör Türü Uyuşmuyor', msg, '⚠️'); } catch (e) {}
                return false;
            },

            copyItem: function(source, dest, dir = null) {
                if (!this._canWrite()) return false;
                const src = this._resolveSource(source);
                if (!src) return false;
                const dst = this._resolveDest(dest, dir);
                if (!dst) return false;

                const name = Security.sanitizeName(dst.name || src.name);
                if (!name) return false;

                const item = src.dir.children[src.name];
                if (!item) return false;
                if (dst.dir === src.dir && name === src.name) return false;
                if (Object.prototype.hasOwnProperty.call(dst.dir.children, name)) return false;
                if (item.type === 'folder' && this._containsNode(item, dst.dir)) return false;
                if (item.type === 'file' && dst.dir !== src.dir && !this._acceptsInto(dst.dir, name, item.content)) return false;

                this.pushUndo();
                dst.dir.children[name] = JSON.parse(JSON.stringify(item));
                dst.dir.children[name].modified = new Date().toISOString();
                this.scheduleSave();
                return true;
            },

            moveItem: function(source, dest, dir = null) {
                this.beginBatch();
                try {
                    const src = this._resolveSource(source);
                    if (!src) return false;
                    if (this.copyItem(source, dest, dir)) {
                        return this.deleteItem(src.name, src.dir);
                    }
                    return false;
                } finally {
                    this.endBatch();
                }
            },

            formatSize: function(bytes) {
                if (bytes < 1024) return bytes + ' B';
                if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
                if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
                return (bytes / 1024 / 1024 / 1024).toFixed(1) + ' GB';
            },

            getSize: function(name = null) {
                const dir = name ? this.getDirByPath(name) : this.getCurrentDir();
                if (!dir) return 0;

                let total = 0;
                for (const [key, value] of Object.entries(dir.children || {})) {
                    if (value.type === 'file') {
                        total += parseInt(value.size) || 0;
                    } else if (value.type === 'folder') {
                        total += this.getSize(key);
                    }
                }
                return total;
            },

            getStats: function(name) {
                const dir = this.getCurrentDir();
                if (!dir || !dir.children[name]) return null;

                const item = dir.children[name];
                return {
                    name: name,
                    type: item.type,
                    size: item.size || '0 B',
                    created: item.created || 'Bilinmiyor',
                    modified: item.modified || 'Bilinmiyor',
                    permissions: item.permissions || 'rw-r--r--'
                };
            },

            getTree: function(dir = null, prefix = '') {
                const currentDir = dir || this.getCurrentDir();
                if (!currentDir) return '';

                let result = '';
                const entries = Object.entries(currentDir.children || {});

                entries.forEach(([name, data], index) => {
                    const isLast = index === entries.length - 1;
                    const connector = isLast ? '└── ' : '├── ';
                    const icon = data.type === 'folder' ? '📁' : '📄';

                    result += prefix + connector + icon + ' ' + name;
                    if (data.type === 'file') {
                        result += ` (${data.size || '0 B'})`;
                    }
                    result += '\n';

                    if (data.type === 'folder') {
                        const newPrefix = prefix + (isLast ? '    ' : '│   ');
                        result += this.getTree(data, newPrefix);
                    }
                });

                return result;
            },

            grep: function(pattern, fileName = null, dir = null) {
                const searchDir = dir || this.getCurrentDir();
                if (!searchDir) return [];

                let results = [];
                const regex = new RegExp(pattern, 'i');

                for (const [key, value] of Object.entries(searchDir.children || {})) {
                    if (fileName && !key.includes(fileName)) continue;

                    if (value.type === 'file' && value.content) {
                        const lines = value.content.split('\n');
                        lines.forEach((line, index) => {
                            if (regex.test(line)) {
                                results.push({
                                    file: key,
                                    line: index + 1,
                                    content: line.trim()
                                });
                            }
                        });
                    }
                    if (value.type === 'folder') {
                        results = results.concat(this.grep(pattern, fileName, value));
                    }
                }
                return results;
            },

            copyToClipboard: function(name) {
                return this.copyMultipleToClipboard([name]);
            },

            cutToClipboard: function(name) {
                return this.cutMultipleToClipboard([name]);
            },

            copyMultipleToClipboard: function(names) {
                const dir = this.getCurrentDir();
                if (!dir) return false;
                const valid = (names || []).filter(n => dir.children[n]);
                if (!valid.length) return false;
                this.clipboard = valid;
                this.clipboardAction = 'copy';
                this.clipboardSourcePath = this.currentPath.slice();
                return true;
            },

            cutMultipleToClipboard: function(names) {
                const dir = this.getCurrentDir();
                if (!dir) return false;
                const valid = (names || []).filter(n => dir.children[n]);
                if (!valid.length) return false;
                this.clipboard = valid;
                this.clipboardAction = 'cut';
                this.clipboardSourcePath = this.currentPath.slice();
                return true;
            },

            hasClipboard: function() {
                return !!(this.clipboard && this.clipboard.length);
            },

            pasteFromClipboard: function() {
                if (!this._canWrite()) return false;
                if (!this.clipboard || !this.clipboard.length || !this.clipboardAction) return false;

                const dir = this.getCurrentDir();
                if (!dir || dir.type !== 'folder') return false;

                const sameFolder = JSON.stringify(this.clipboardSourcePath || []) === JSON.stringify(this.currentPath);
                const action = this.clipboardAction;
                let anySuccess = false;

                this.beginBatch();
                try {
                    for (const source of this.clipboard) {
                        let destName = source;
                        if (sameFolder || dir.children[destName]) {
                            const suffix = action === 'copy' ? '_kopya' : '_tasindi';
                            const dot = source.lastIndexOf('.');
                            const stem = (dot > 0) ? source.slice(0, dot) : source;
                            const ext = (dot > 0) ? source.slice(dot) : '';
                            destName = stem + suffix + ext;
                            for (let n = 2; dir.children[destName] && n < 1000; n++) destName = stem + suffix + n + ext;
                        }
                        const ok = action === 'copy'
                            ? this.copyItem(source, destName)
                            : this.moveItem(source, destName);
                        if (ok) anySuccess = true;
                    }
                } finally {
                    this.endBatch();
                }

                if (action === 'cut' && anySuccess) {
                    this.clipboard = null;
                    this.clipboardAction = null;
                    this.clipboardSourcePath = null;
                }
                return anySuccess;
            }
        };
