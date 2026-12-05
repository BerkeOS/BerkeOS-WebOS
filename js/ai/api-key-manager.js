
        const ApiKeyManager = {
            MAX_KEYS: 5,
            maxKeysFor: function(provider) {
                return (provider === 'gemini' || provider === 'local') ? 1 : this.MAX_KEYS;
            },
            _cache: {},
            _cacheUser: {},

            _base: function(name, provider) {
                return (provider && provider !== 'groq') ? `${name}_${provider}` : name;
            },

            _k: function(base, provider) {
                const named = this._base(base, provider);
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(named) : named;
            },

            getActiveIndex: function(provider = 'groq') {
                return parseInt(localStorage.getItem(this._k('berkeos_api_key_index', provider))) || 0;
            },

            _persist: async function(keysArray, provider = 'groq') {
                try {
                    const payload = await SecureStorage.encrypt(JSON.stringify(keysArray));
                    localStorage.setItem(this._k('berkeos_api_keys_enc', provider), payload);
                } catch (e) {
                    console.error('ApiKeyManager: anahtarlar şifrelenip kaydedilemedi', e);
                }
                localStorage.removeItem(this._k('berkeos_api_keys', provider));
                localStorage.removeItem(this._k('berkeos_api_key', provider));
            },

            init: async function(provider = 'groq') {
                const activeUser = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                if (this._cache[provider] != null && this._cacheUser[provider] === activeUser) {
                    return this._cache[provider];
                }
                try {
                    const encPayload = localStorage.getItem(this._k('berkeos_api_keys_enc', provider));
                    if (encPayload) {
                        const decrypted = await SecureStorage.decrypt(encPayload);
                        const arr = decrypted ? JSON.parse(decrypted) : [];
                        this._cache[provider] = Array.isArray(arr) ? arr.filter(k => k && k.trim()) : [];
                    } else {
                        let migrated = [];
                        if (provider === 'groq') {
                            try {
                                const legacyArr = JSON.parse(localStorage.getItem(this._k('berkeos_api_keys', provider)) || '[]');
                                migrated = Array.isArray(legacyArr) ? legacyArr.filter(k => k && k.trim()) : [];
                            } catch (e) {  }
                            if (migrated.length === 0) {
                                const legacySingle = localStorage.getItem(this._k('berkeos_api_key', provider));
                                if (legacySingle && legacySingle.trim()) migrated = [legacySingle.trim()];
                            }
                        }
                        this._cache[provider] = migrated;
                        if (migrated.length) await this._persist(migrated, provider);
                    }
                } catch (e) {
                    console.error('ApiKeyManager: yükleme hatası', e);
                    this._cache[provider] = [];
                }
                this._cacheUser[provider] = activeUser;
                return this._cache[provider];
            },

            getAll: function(provider = 'groq') {
                if (provider === 'local') return ['local'];
                return this._cache[provider] || [];
            },

            saveAll: function(keysArray, provider = 'groq') {
                const cleaned = keysArray.map(k => k.trim()).filter(k => k !== '').slice(0, this.maxKeysFor(provider));
                this._cache[provider] = cleaned;
                this._cacheUser[provider] = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
                localStorage.setItem(this._k('berkeos_api_key_index', provider), '0');
                this._persist(cleaned, provider);
                if (typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider && cleaned.length) {
                    BerkeAI.apiKey = cleaned[0];
                }
                updateAIStatus();
                updateApiStatusBadge();
                return cleaned.length;
            },

            save: function(key, provider = 'groq') {
                if (!key || key.trim() === '') {
                    showNotification(t('common.error', '❌ Hata'), t('apikeys.enter_key_error', 'Lütfen bir API anahtarı girin!'), '❌');
                    return false;
                }
                const keys = this.getAll(provider);
                if (!keys.includes(key.trim())) keys.push(key.trim());
                this.saveAll(keys, provider);
                showNotification(t('settings.saved_title', '✅ Kaydedildi'), t('apikeys.saved_desc', 'API anahtarı başarıyla kaydedildi!'), '✅');
                return true;
            },

            load: async function(provider = 'groq') {
                let keys = await this.init(provider);
                if (keys.length === 0) return null;
                const idx = Math.min(this.getActiveIndex(provider), keys.length - 1);
                const activeKey = keys[idx];
                if (typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider) {
                    BerkeAI.apiKey = activeKey;
                }
                return activeKey;
            },

            rotate: function(provider = 'groq') {
                const keys = this.getAll(provider);
                if (keys.length <= 1) return false;
                const cur = Math.min(this.getActiveIndex(provider), keys.length - 1);
                const nextIdx = (cur + 1) % keys.length;
                localStorage.setItem(this._k('berkeos_api_key_index', provider), String(nextIdx));
                if (typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider) {
                    BerkeAI.apiKey = keys[nextIdx];
                }
                updateApiStatusBadge();
                showNotification(t('apikeys.rotated_title', '🔄 API Anahtarı Değişti'), t('apikeys.rotated_desc', null, {idx: nextIdx + 1, total: keys.length}), '🔑');
                return true;
            },

            resetRotation: function(provider = 'groq') {
                localStorage.setItem(this._k('berkeos_api_key_index', provider), '0');
                const keys = this.getAll(provider);
                if (keys.length && typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider) {
                    BerkeAI.apiKey = keys[0];
                }
            },

            test: async function(key, provider) {
                provider = provider || (typeof BerkeAI !== 'undefined' ? BerkeAI.provider : 'groq') || 'groq';
                const testKey = (key || (typeof BerkeAI !== 'undefined' ? BerkeAI.apiKey : '') || '').trim();
                if (!testKey) {
                    showNotification(t('common.error', '❌ Hata'), t('apikeys.enter_key_first', 'Önce API anahtarını girin!'), '❌');
                    return false;
                }

                const testUrl = (typeof BerkeAI !== 'undefined' && BerkeAI.providers && BerkeAI.providers[provider])
                    ? BerkeAI.providers[provider].testUrl
                    : 'https://api.groq.com/openai/v1/models';

                try {
                    const response = await fetch(testUrl, {
                        headers: { 'Authorization': `Bearer ${testKey}` }
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const models = Array.isArray(data.data)
                            ? data.data.map(m => m.id).slice(0, 5).join(', ')
                            : (data.data && data.data.label ? `OpenRouter · ${data.data.label}`
                                : (data.name ? `${(BerkeAI.providers[provider] || {}).label || provider} · ${data.name}` : ((BerkeAI.providers[provider] || {}).label || provider)));
                        showNotification(t('apikeys.valid_title', '✅ Başarılı'), t('apikeys.valid_desc', null, {models}), '✅');
                        return true;
                    } else {
                        let errMsg = t('apikeys.unknown_error', 'Bilinmeyen hata');
                        try {
                            const error = await response.json();
                            errMsg = error.error?.message || errMsg;
                        } catch (e) {  }
                        showNotification(t('common.error', '❌ Hata'), t('apikeys.invalid_desc', null, {error: errMsg}), '❌');
                        return false;
                    }
                } catch (error) {
                    showNotification(t('common.error', '❌ Hata'), t('apikeys.connection_error', null, {msg: error.message}), '❌');
                    return false;
                }
            },

            clear: function(provider = 'groq') {
                if (typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider) {
                    BerkeAI.apiKey = '';
                }
                this._cache[provider] = [];
                localStorage.removeItem(this._k('berkeos_api_keys_enc', provider));
                localStorage.removeItem(this._k('berkeos_api_key', provider));
                localStorage.removeItem(this._k('berkeos_api_keys', provider));
                localStorage.removeItem(this._k('berkeos_api_key_index', provider));
                showNotification('🗑️ Temizlendi', 'API anahtarları temizlendi.', '🗑️');
                updateAIStatus();
                updateApiStatusBadge();
                return true;
            },

            getStatus: function(provider) {
                provider = provider || (typeof BerkeAI !== 'undefined' ? BerkeAI.provider : 'groq') || 'groq';
                const keys = this.getAll(provider);
                const isActiveProvider = (typeof BerkeAI !== 'undefined' && BerkeAI.provider === provider);
                const activeKey = isActiveProvider ? BerkeAI.apiKey : (keys[Math.min(this.getActiveIndex(provider), Math.max(keys.length - 1, 0))] || '');
                if (keys.length === 0 || !activeKey || activeKey.trim() === '') {
                    return { status: 'missing', message: tl('l.api_key_manager.api_key_missing') };
                }
                const masked = activeKey.slice(0, 6) + '...' + activeKey.slice(-4);
                const suffix = keys.length > 1 ? ` (${this.getActiveIndex(provider) + 1}/${keys.length} ${tl('l.api_key_manager.keys')})` : '';
                return { status: 'valid', message: tl('l.api_key_manager.key_present') + masked + suffix };
            }
        };
