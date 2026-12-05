
        const BerkeDB = {
            dbName: 'BerkeOS_DB',
            storeName: 'filesystem',
            version: 1,
            _db: null,

            open: function() {
                return new Promise((resolve, reject) => {
                    if (this._db) return resolve(this._db);
                    const req = indexedDB.open(this.dbName, this.version);
                    req.onupgradeneeded = (e) => {
                        const db = e.target.result;
                        if (!db.objectStoreNames.contains(this.storeName)) {
                            db.createObjectStore(this.storeName);
                        }
                    };
                    req.onsuccess = (e) => { this._db = e.target.result; resolve(this._db); };
                    req.onerror = (e) => reject(e.target.error);
                });
            },

            async get(key) {
                try {
                    const db = await this.open();
                    return await new Promise((resolve, reject) => {
                        const tx = db.transaction(this.storeName, 'readonly');
                        const req = tx.objectStore(this.storeName).get(key);
                        req.onsuccess = () => resolve(req.result ?? null);
                        req.onerror = () => reject(req.error);
                    });
                } catch (e) {
                    console.error('BerkeDB.get hatası:', e);
                    return null;
                }
            },

            async set(key, value) {
                try {
                    const db = await this.open();
                    return await new Promise((resolve, reject) => {
                        const tx = db.transaction(this.storeName, 'readwrite');
                        tx.objectStore(this.storeName).put(value, key);
                        tx.oncomplete = () => resolve(true);
                        tx.onerror = () => reject(tx.error);
                    });
                } catch (e) {
                    console.error('BerkeDB.set hatası:', e);
                    return false;
                }
            },

            async clear() {
                try {
                    const db = await this.open();
                    return await new Promise((resolve, reject) => {
                        const tx = db.transaction(this.storeName, 'readwrite');
                        tx.objectStore(this.storeName).clear();
                        tx.oncomplete = () => resolve(true);
                        tx.onerror = () => reject(tx.error);
                    });
                } catch (e) {
                    console.error('BerkeDB.clear hatası:', e);
                    return false;
                }
            },

            async delete(key) {
                try {
                    const db = await this.open();
                    return await new Promise((resolve, reject) => {
                        const tx = db.transaction(this.storeName, 'readwrite');
                        tx.objectStore(this.storeName).delete(key);
                        tx.oncomplete = () => resolve(true);
                        tx.onerror = () => reject(tx.error);
                    });
                } catch (e) {
                    console.error('BerkeDB.delete hatası:', e);
                    return false;
                }
            }
        };
