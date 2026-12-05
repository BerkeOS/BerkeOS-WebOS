
        const RealFS = {
            get supported() {
                return typeof window.showDirectoryPicker === 'function';
            },

            mounts: [],

            _k: function(name) {
                return 'realfs_' + ((typeof SystemUsers !== 'undefined') ? SystemUsers.prefix() : '') + name;
            },

            init: async function() {
                if (!this.supported) return;
                const saved = await BerkeDB.get(this._k('mounts'));
                this.mounts = Array.isArray(saved) ? saved : [];
            },

            _persist: async function() {
                await BerkeDB.set(this._k('mounts'), this.mounts);
            },

            mountNew: async function() {
                if (!this.supported) return { ok: false, reason: 'unsupported' };
                let handle;
                try {
                    handle = await window.showDirectoryPicker({ mode: 'readwrite' });
                } catch (e) {
                    if (e && e.name === 'AbortError') return { ok: false, reason: 'cancelled' };
                    return { ok: false, reason: 'error', error: e };
                }
                let name = handle.name;
                let i = 2;
                while (this.mounts.some(m => m.name === name)) {
                    name = `${handle.name} (${i})`;
                    i++;
                }
                this.mounts.push({ name, handle });
                await this._persist();
                return { ok: true, name };
            },

            unmount: async function(name) {
                const before = this.mounts.length;
                this.mounts = this.mounts.filter(m => m.name !== name);
                if (this.mounts.length === before) return false;
                await this._persist();
                return true;
            },

            getMount: function(name) {
                return this.mounts.find(m => m.name === name) || null;
            },

            ensurePermission: async function(handle) {
                const opts = { mode: 'readwrite' };
                if ((await handle.queryPermission(opts)) === 'granted') return true;
                return (await handle.requestPermission(opts)) === 'granted';
            },

            listDir: async function(dirHandle) {
                const entries = [];
                for await (const [name, h] of dirHandle.entries()) {
                    entries.push({ name, kind: h.kind, handle: h });
                }
                entries.sort((a, b) => (a.kind === b.kind) ? a.name.localeCompare(b.name, 'tr') : (a.kind === 'directory' ? -1 : 1));
                return entries;
            },

            readTextFile: async function(fileHandle) {
                const file = await fileHandle.getFile();
                return await file.text();
            },

            writeTextFile: async function(dirHandle, name, content) {
                const fh = await dirHandle.getFileHandle(name, { create: true });
                const writable = await fh.createWritable();
                await writable.write(content);
                await writable.close();
            },

            writeBlobFile: async function(dirHandle, name, blob) {
                const fh = await dirHandle.getFileHandle(name, { create: true });
                const writable = await fh.createWritable();
                await writable.write(blob);
                await writable.close();
            },

            createFolder: async function(dirHandle, name) {
                await dirHandle.getDirectoryHandle(name, { create: true });
            },

            deleteEntry: async function(dirHandle, name) {
                await dirHandle.removeEntry(name, { recursive: true });
            },

            formatSize: function(bytes) {
                if (bytes < 1024) return bytes + ' B';
                if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
                if (bytes < 1073741824) return (bytes / 1048576).toFixed(1) + ' MB';
                return (bytes / 1073741824).toFixed(1) + ' GB';
            }
        };
