
        const APODWallpaper = {
            ENDPOINT: 'https://api.nasa.gov/planetary/apod',
            API_KEY: 'DEMO_KEY',
            CACHE_KEY: 'berkeos_apod_cache',
            AUTO_KEY: 'berkeos_apod_auto',
            TIMEOUT_MS: 10000,

            isAutoOn: function() {
                return localStorage.getItem(this.AUTO_KEY) === 'on';
            },
            setAuto: function(on) {
                if (on) localStorage.setItem(this.AUTO_KEY, 'on');
                else localStorage.removeItem(this.AUTO_KEY);
            },

            _todayStr: function() {
                return new Date().toISOString().slice(0, 10);
            },

            _readCache: function() {
                try { return JSON.parse(localStorage.getItem(this.CACHE_KEY) || 'null'); }
                catch (e) { return null; }
            },
            _writeCache: function(data) {
                try { localStorage.setItem(this.CACHE_KEY, JSON.stringify(data)); } catch (e) {}
            },

            fetchToday: async function() {
                const cached = this._readCache();
                if (cached && cached.date === this._todayStr()) return cached;

                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('apod')) {
                    throw new Error(t('apod.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
                }

                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), this.TIMEOUT_MS);
                let res;
                try {
                    res = await fetch(`${this.ENDPOINT}?api_key=${this.API_KEY}`, { signal: controller.signal });
                } finally {
                    clearTimeout(timer);
                }
                if (!res.ok) {
                    if (res.status === 429 || res.status >= 500) return await this._fallbackImage(res.status);
                    throw new Error('NASA APOD API: HTTP ' + res.status);
                }
                const json = await res.json();

                if (json.media_type !== 'image') {
                    throw new Error(t('apod.video_day', 'Bugünün APOD\'u video — görsel yok. Yarın tekrar dene.'));
                }

                const safeHd = (json.hdurl && /^https:/i.test(json.hdurl)) ? json.hdurl : json.url;
                const data = {
                    date: this._todayStr(),
                    url: json.url,
                    hdurl: safeHd,
                    title: json.title || '',
                    explanation: json.explanation || ''
                };
                this._writeCache(data);
                return data;
            },

            _fallbackImage: async function(status) {
                const old = this._readCache();
                try {
                    const qs = ['nebula', 'galaxy', 'earth from space', 'milky way', 'hubble'];
                    const q = qs[Math.floor(Math.random() * qs.length)];
                    const r = await fetch('https://images-api.nasa.gov/search?media_type=image&q=' + encodeURIComponent(q));
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    const items = ((await r.json()).collection || {}).items || [];
                    const cands = items.filter(i => i.links && i.links[0] && /^https:/i.test(String(i.links[0].href).replace(/^http:/i, 'https:'))).slice(0, 30);
                    if (!cands.length) throw new Error('empty');
                    const it = cands[Math.floor(Math.random() * cands.length)];
                    const href = String(it.links[0].href).replace(/^http:/i, 'https:');
                    const meta = (it.data && it.data[0]) || {};
                    const data = { date: this._todayStr(), url: href, hdurl: href, title: meta.title || q, explanation: meta.description || '' };
                    this._writeCache(data);
                    return data;
                } catch (e) {
                    if (old && old.hdurl) return old;
                    throw new Error(t('apod.limit', 'NASA istek limiti doldu (HTTP {s}). Biraz sonra tekrar dene.').replace('{s}', status));
                }
            },

            apply: async function() {
                const data = await this.fetchToday();
                if (!Security.isSafeWallpaperSource(data.hdurl)) throw new Error(t('desktop.invalid_image', 'Geçersiz görsel — güvenlik nedeniyle uygulanmadı.'));
                applyWallpaperImage(data.hdurl, true);
                localStorage.setItem('berkeos_apod_applied_date', data.date);
                return data;
            },

            checkAutoUpdate: async function() {
                if (!this.isAutoOn()) return;
                const lastApplied = localStorage.getItem('berkeos_apod_applied_date');
                if (lastApplied === this._todayStr()) return;
                try {
                    const data = await this.apply();
                    if (typeof showNotification === 'function') {
                        showNotification('🚀 ' + t('apod.updated_title', 'Günün Astronomi Fotoğrafı'), data.title, '🌌', true);
                    }
                } catch (e) {  }
            }
        };

        window.APODWallpaper = APODWallpaper;
