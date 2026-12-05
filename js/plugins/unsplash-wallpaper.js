(function () {
    const UnsplashWallpaper = {
        KEY: 'berkeos_unsplash_key',
        META_KEY: 'berkeos_unsplash_meta',
        API: 'https://api.unsplash.com',
        _res: [],

        getKey: function () { try { return localStorage.getItem(this.KEY) || ''; } catch (e) { return ''; } },
        setKey: function (k) {
            k = String(k || '').trim();
            if (k && !/^[A-Za-z0-9_-]{20,120}$/.test(k)) throw new Error(t('unsplash.bad_key_fmt', 'Anahtar biçimi geçersiz (Access Key\'i olduğu gibi yapıştır).'));
            try { if (k) localStorage.setItem(this.KEY, k); else localStorage.removeItem(this.KEY); } catch (e) {}
            return !!k;
        },
        meta: function () { try { return JSON.parse(localStorage.getItem(this.META_KEY) || '{}') || {}; } catch (e) { return {}; } },

        _blocked: function () { try { return typeof Firewall !== 'undefined' && Firewall.isBlocked && Firewall.isBlocked('unsplash'); } catch (e) { return false; } },

        _get: async function (path) {
            const key = this.getKey();
            if (!key) throw new Error(t('unsplash.no_key', 'Önce Unsplash Access Key\'ini kaydet.'));
            if (this._blocked()) throw new Error(t('unsplash.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
            if (navigator.onLine === false) throw new Error(t('unsplash.offline', 'İnternet yok.'));
            const url = /^https:\/\/api\.unsplash\.com\//.test(path) ? path : this.API + path;
            const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
            try {
                const r = await fetch(url, { signal: ctl.signal, referrerPolicy: 'no-referrer', headers: { 'Accept-Version': 'v1', 'Authorization': 'Client-ID ' + key } });
                if (r.status === 401) throw new Error(t('unsplash.bad_key', 'Anahtar geçersiz (401). Access Key\'i kontrol et.'));
                if (r.status === 403) throw new Error(t('unsplash.limit', 'Saatlik istek sınırı doldu (demo anahtarlar saatte 50 istek). Biraz sonra dene.'));
                if (!r.ok) throw new Error('Unsplash http ' + r.status);
                return await r.json();
            } finally { clearTimeout(to); }
        },

        _host: function (u, host) { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === host; } catch (e) { return false; } },

        search: async function (q) {
            q = String(q || '').trim();
            if (q.length < 2) return [];
            const d = await this._get('/search/photos?per_page=12&orientation=landscape&content_filter=high&query=' + encodeURIComponent(q));
            this._res = ((d && d.results) || []).map(p => ({
                id: p.id, alt: p.alt_description || p.description || '',
                thumb: p.urls && p.urls.small, raw: p.urls && p.urls.raw,
                name: p.user && p.user.name, userUrl: p.user && p.user.links && p.user.links.html,
                page: p.links && p.links.html, dl: p.links && p.links.download_location
            })).filter(x => this._host(x.thumb, 'images.unsplash.com') && this._host(x.raw, 'images.unsplash.com'));
            return this._res;
        },

        _utm: function (u) {
            try { const x = new URL(u); if (x.hostname !== 'unsplash.com') return ''; x.searchParams.set('utm_source', 'berkeos'); x.searchParams.set('utm_medium', 'referral'); return x.href; } catch (e) { return ''; }
        },

        apply: async function (i) {
            const p = this._res[i]; if (!p) throw new Error('?');
            const url = p.raw + (p.raw.indexOf('?') >= 0 ? '&' : '?') + 'w=1920&q=80&fm=jpg&fit=max';
            if (typeof applyWallpaperImage !== 'function' || !applyWallpaperImage(url, true)) throw new Error(t('desktop.invalid_image', 'Geçersiz görsel — güvenlik nedeniyle uygulanmadı.'));
            if (p.dl && /^https:\/\/api\.unsplash\.com\//.test(p.dl)) { try { await this._get(p.dl); } catch (e) {  } }
            const m = { name: p.name || 'Unsplash', userUrl: this._utm(p.userUrl), page: this._utm(p.page) };
            try { localStorage.setItem(this.META_KEY, JSON.stringify(m)); } catch (e) {}
            return m;
        }
    };
    window.UnsplashWallpaper = UnsplashWallpaper;
})();
