
        const ImageApiKeyManager = {
            MAX_KEYS: 5,
            _cache: null,
            _cacheUser: null,

            _k: function(base) {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(base) : base;
            },

            _persist: async function(keysArray) {
                try {
                    const payload = await SecureStorage.encrypt(JSON.stringify(keysArray));
                    localStorage.setItem(this._k('berkeos_image_api_keys_enc'), payload);
                } catch (e) {
                    console.error('ImageApiKeyManager: kaydedilemedi', e);
                }
                localStorage.removeItem(this._k('berkeos_image_api_keys'));
            },

            init: async function() {
                const activeUser = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                if (this._cache !== null && this._cacheUser === activeUser) return this._cache;
                try {
                    const encPayload = localStorage.getItem(this._k('berkeos_image_api_keys_enc'));
                    if (encPayload) {
                        const decrypted = await SecureStorage.decrypt(encPayload);
                        const arr = decrypted ? JSON.parse(decrypted) : [];
                        this._cache = Array.isArray(arr) ? arr.filter(k => k && k.trim()) : [];
                    } else {
                        let migrated = [];
                        try {
                            const legacyArr = JSON.parse(localStorage.getItem(this._k('berkeos_image_api_keys')) || '[]');
                            migrated = Array.isArray(legacyArr) ? legacyArr.filter(k => k && k.trim()) : [];
                        } catch (e) {  }
                        this._cache = migrated;
                        if (migrated.length) await this._persist(migrated);
                    }
                } catch (e) {
                    console.error('ImageApiKeyManager: yükleme hatası', e);
                    this._cache = [];
                }
                this._cacheUser = activeUser;
                return this._cache;
            },

            getAll: function() {
                return this._cache || [];
            },

            getActiveIndex: function() {
                return parseInt(localStorage.getItem(this._k('berkeos_image_api_key_index'))) || 0;
            },

            saveAll: function(keysArray) {
                const cleaned = keysArray.map(k => k.trim()).filter(k => k !== '').slice(0, this.MAX_KEYS);
                this._cache = cleaned;
                this._cacheUser = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                localStorage.setItem(this._k('berkeos_image_api_key_index'), '0');
                this._persist(cleaned);
                return cleaned.length;
            },

            getActive: function() {
                const keys = this.getAll();
                if (!keys.length) return null;
                const idx = Math.min(this.getActiveIndex(), keys.length - 1);
                return keys[idx];
            },

            rotate: function() {
                const keys = this.getAll();
                if (keys.length <= 1) return false;
                const nextIdx = (this.getActiveIndex() + 1) % keys.length;
                if (nextIdx === 0) return false;
                localStorage.setItem(this._k('berkeos_image_api_key_index'), String(nextIdx));
                return true;
            },

            resetRotation: function() {
                localStorage.setItem(this._k('berkeos_image_api_key_index'), '0');
            },

            clear: function() {
                this._cache = [];
                localStorage.removeItem(this._k('berkeos_image_api_keys_enc'));
                localStorage.removeItem(this._k('berkeos_image_api_keys'));
                localStorage.removeItem(this._k('berkeos_image_api_key_index'));
                showNotification(t('settings.cleared_title', '🧹 Temizlendi'), t('imgapikeys.cleared_desc', 'Görsel API anahtarları temizlendi.'), '🗑️');
            }
        };
