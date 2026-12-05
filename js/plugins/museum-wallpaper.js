
        const MuseumWallpaper = {
            SOURCE_KEY: 'berkeos_museum_source',
            AUTO_KEY: 'berkeos_museum_auto',
            CACHE_KEY: 'berkeos_museum_cache',
            TIMEOUT_MS: 10000,
            MAX_TRIES: 6,

            MET_ID_MAX: 900000,
            ARTIC_ID_MAX: 270000,

            getSource: function() {
                const v = localStorage.getItem(this.SOURCE_KEY);
                return (v === 'met' || v === 'artic') ? v : 'artic';
            },
            setSource: function(v) {
                if (v !== 'met' && v !== 'artic') return;
                try { localStorage.setItem(this.SOURCE_KEY, v); } catch (e) {}
            },

            isAutoOn: function() { return localStorage.getItem(this.AUTO_KEY) === 'on'; },
            setAuto: function(on) {
                if (on) localStorage.setItem(this.AUTO_KEY, 'on');
                else localStorage.removeItem(this.AUTO_KEY);
            },

            _todayStr: function() { return new Date().toISOString().slice(0, 10); },

            _readCache: function() {
                try { return JSON.parse(localStorage.getItem(this.CACHE_KEY) || 'null'); }
                catch (e) { return null; }
            },
            _writeCache: function(data) {
                try { localStorage.setItem(this.CACHE_KEY, JSON.stringify(data)); } catch (e) {}
            },

            _fetchJson: async function(url) {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), this.TIMEOUT_MS);
                try {
                    const res = await fetch(url, { signal: controller.signal });
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return await res.json();
                } finally {
                    clearTimeout(timer);
                }
            },

            _randInt: function(max) { return 1 + Math.floor(Math.random() * max); },

            _tryMet: async function() {
                const id = this._randInt(this.MET_ID_MAX);
                const json = await this._fetchJson(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
                const img = json.primaryImage || json.primaryImageSmall;
                if (!json.isPublicDomain || !img || !/^https:/i.test(img)) return null;
                return {
                    date: this._todayStr(), source: 'met',
                    url: img,
                    title: json.title || '',
                    artist: json.artistDisplayName || '',
                    pageUrl: json.objectURL || ''
                };
            },

            _tryArtic: async function() {
                const id = this._randInt(this.ARTIC_ID_MAX);
                const json = await this._fetchJson(`https://api.artic.edu/api/v1/artworks/${id}?fields=id,title,artist_display,image_id,is_public_domain`);
                const art = json.data;
                if (!art || !art.is_public_domain || !art.image_id) return null;
                return {
                    date: this._todayStr(), source: 'artic',
                    url: `https://www.artic.edu/iiif/2/${art.image_id}/full/1686,/0/default.jpg`,
                    title: art.title || '',
                    artist: (art.artist_display || '').split('\n')[0],
                    pageUrl: `https://www.artic.edu/artworks/${art.id}`
                };
            },

            fetchRandom: async function(source) {
                source = source || this.getSource();
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('museum')) {
                    throw new Error(t('museum.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
                }
                const tryFn = source === 'met' ? () => this._tryMet() : () => this._tryArtic();
                for (let i = 0; i < this.MAX_TRIES; i++) {
                    try {
                        const result = await tryFn();
                        if (result) { this._writeCache(result); return result; }
                    } catch (e) {  }
                }
                throw new Error(t('museum.no_result', 'Uygun bir eser bulunamadı, tekrar dene.'));
            },

            apply: async function(source) {
                const data = await this.fetchRandom(source);
                if (!Security.isSafeWallpaperSource(data.url)) throw new Error(t('desktop.invalid_image', 'Geçersiz görsel — güvenlik nedeniyle uygulanmadı.'));
                applyWallpaperImage(data.url, true);
                localStorage.setItem('berkeos_museum_applied_date', data.date);
                return data;
            },

            checkAutoUpdate: async function() {
                if (!this.isAutoOn()) return;
                const lastApplied = localStorage.getItem('berkeos_museum_applied_date');
                if (lastApplied === this._todayStr()) return;
                try {
                    const data = await this.apply();
                    if (typeof showNotification === 'function') {
                        const who = data.artist ? `${data.title} — ${data.artist}` : data.title;
                        showNotification('🖼️ ' + t('museum.updated_title', 'Günün Müze Eseri'), who, '🏛️', true);
                    }
                } catch (e) {  }
            }
        };

        window.MuseumWallpaper = MuseumWallpaper;
