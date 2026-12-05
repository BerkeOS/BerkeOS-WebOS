
        const YoutubeApiKeyManager = {
            _cache: null,
            _cacheUser: null,

            _k: function(base) {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(base) : base;
            },

            _persist: async function(key) {
                try {
                    const payload = await SecureStorage.encrypt(key || '');
                    localStorage.setItem(this._k('berkeos_youtube_api_key_enc'), payload);
                } catch (e) {
                    console.error('YoutubeApiKeyManager: kaydedilemedi', e);
                }
            },

            init: async function() {
                const activeUser = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                if (this._cache !== null && this._cacheUser === activeUser) return this._cache;
                try {
                    const encPayload = localStorage.getItem(this._k('berkeos_youtube_api_key_enc'));
                    if (encPayload) {
                        const decrypted = await SecureStorage.decrypt(encPayload);
                        this._cache = decrypted || '';
                    } else {
                        this._cache = '';
                    }
                } catch (e) {
                    console.error('YoutubeApiKeyManager: yükleme hatası', e);
                    this._cache = '';
                }
                this._cacheUser = activeUser;
                return this._cache;
            },

            get: function() {
                return this._cache || '';
            },

            getActive: function() {
                return this.get() || null;
            },

            save: function(key) {
                const cleaned = (key || '').trim();
                this._cache = cleaned;
                this._cacheUser = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                this._persist(cleaned);
                return !!cleaned;
            },

            clear: function() {
                this._cache = '';
                localStorage.removeItem(this._k('berkeos_youtube_api_key_enc'));
                showNotification(t('settings.cleared_title', '🧹 Temizlendi'), t('ytapikeys.cleared_desc', 'YouTube API anahtarı temizlendi.'), '🗑️');
            },

            test: async function(key) {
                const testKey = (key || this.get() || '').trim();
                if (!testKey) {
                    showNotification(t('common.error', '❌ Hata'), t('ytapikeys.enter_key_first', 'Önce bir YouTube API anahtarı girin!'), '❌');
                    return false;
                }
                try {
                    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&type=video&key=${encodeURIComponent(testKey)}`;
                    const res = await fetch(url);
                    if (res.ok) {
                        showNotification(t('apikeys.valid_title', '✅ Başarılı'), t('ytapikeys.valid_desc', 'YouTube API anahtarı geçerli!'), '✅');
                        return true;
                    }
                    const err = await res.json().catch(() => ({}));
                    showNotification(t('common.error', '❌ Hata'), t('ytapikeys.invalid_desc', null, {msg: err.error?.message || res.status}), '❌');
                    return false;
                } catch (e) {
                    showNotification(t('common.error', '❌ Hata'), t('apikeys.connection_error', null, {msg: e.message}), '❌');
                    return false;
                }
            }
        };
