
        const SecureStorage = {
            _dbName: 'berkeos_secure',
            _storeName: 'keys',
            _keyId: 'device_key',
            _cryptoKey: null,

            _openDb: function() {
                return new Promise((resolve, reject) => {
                    const req = indexedDB.open(this._dbName, 1);
                    req.onupgradeneeded = () => {
                        req.result.createObjectStore(this._storeName);
                    };
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => reject(req.error);
                });
            },

            _getStoredKey: async function() {
                try {
                    const db = await this._openDb();
                    return await new Promise((resolve, reject) => {
                        const tx = db.transaction(this._storeName, 'readonly');
                        const store = tx.objectStore(this._storeName);
                        const req = store.get(this._keyId);
                        req.onsuccess = () => resolve(req.result || null);
                        req.onerror = () => reject(req.error);
                    });
                } catch (e) {
                    console.error('SecureStorage: IndexedDB okunamadı', e);
                    return null;
                }
            },

            _putStoredKey: async function(cryptoKey) {
                const db = await this._openDb();
                return new Promise((resolve, reject) => {
                    const tx = db.transaction(this._storeName, 'readwrite');
                    const store = tx.objectStore(this._storeName);
                    const req = store.put(cryptoKey, this._keyId);
                    req.onsuccess = () => resolve();
                    req.onerror = () => reject(req.error);
                });
            },

            getOrCreateKey: async function() {
                if (this._cryptoKey) return this._cryptoKey;
                if (!window.crypto || !window.crypto.subtle || !window.indexedDB) {
                    throw new Error('Bu tarayıcı Web Crypto / IndexedDB desteklemiyor.');
                }
                let key = await this._getStoredKey();
                if (!key) {
                    key = await crypto.subtle.generateKey(
                        { name: 'AES-GCM', length: 256 },
                        false,
                        ['encrypt', 'decrypt']
                    );
                    await this._putStoredKey(key);
                }
                this._cryptoKey = key;
                return key;
            },

            encrypt: async function(plainText) {
                if (plainText === null || plainText === undefined || plainText === '') return '';
                const key = await this.getOrCreateKey();
                const iv = crypto.getRandomValues(new Uint8Array(12));
                const enc = new TextEncoder().encode(plainText);
                const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc);
                const ivB64 = btoa(String.fromCharCode(...iv));
                const cipherB64 = btoa(String.fromCharCode(...new Uint8Array(cipherBuf)));
                return `${ivB64}:${cipherB64}`;
            },

            decrypt: async function(payload) {
                if (!payload) return '';
                try {
                    const [ivB64, cipherB64] = payload.split(':');
                    if (!ivB64 || !cipherB64) return '';
                    const key = await this.getOrCreateKey();
                    const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
                    const cipherBytes = Uint8Array.from(atob(cipherB64), c => c.charCodeAt(0));
                    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
                    return new TextDecoder().decode(plainBuf);
                } catch (e) {
                    console.error('SecureStorage: şifre çözme başarısız (bozuk veri veya farklı cihaz)', e);
                    return '';
                }
            }
        };
