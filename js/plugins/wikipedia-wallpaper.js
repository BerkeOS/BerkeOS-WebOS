(function () {
    const WikiWallpaper = {
        LAST_KEY: 'berkeos_wikiwall_last',
        META_KEY: 'berkeos_wikiwall_meta',
        AUTO_KEY: 'berkeos_wikiwall_auto',
        DATE_KEY: 'berkeos_wikiwall_applied_date',
        MAX_TRIES: 8,
        MAX_W: 1920,
        _hist: [],

        isAutoOn: function () { try { return localStorage.getItem(this.AUTO_KEY) === 'on'; } catch (e) { return false; } },
        setAuto: function (on) { try { if (on) localStorage.setItem(this.AUTO_KEY, 'on'); else localStorage.removeItem(this.AUTO_KEY); } catch (e) {} },
        _today: function () { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },

        checkAutoUpdate: async function () {
            if (!this.isAutoOn()) return;
            try { if (localStorage.getItem(this.DATE_KEY) === this._today()) return; } catch (e) {}
            try {
                const data = await this.apply();
                if (typeof showNotification === 'function') showNotification('🌍 ' + t('wikiwall.notif_title', 'Vikipedi Fotoğrafı'), data.title, '🖼️', true);
            } catch (e) {  }
        },

        _lc: function () { return window.LockCover || null; },
        count: function () { const lc = this._lc(); return lc ? lc.PLACES.length : 0; },
        getCat: function () { const lc = this._lc(); return lc ? lc.getCat() : 'all'; },
        setCat: function (c) { const lc = this._lc(); if (lc) lc.setCat(c); },
        poolSize: function () { const lc = this._lc(); return lc ? lc._pool().length : 0; },

        fetchRandom: async function () {
            const lc = this._lc();
            if (!lc) throw new Error(t('wikiwall.no_module', 'Kilit ekranı modülü yüklenemedi.'));
            if (lc._blocked('lockcover')) throw new Error(t('wikiwall.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
            if (navigator.onLine === false) throw new Error(t('wikiwall.offline', 'İnternet yok — Vikipedi fotoğrafı alınamadı.'));
            const lang = lc._lang();
            let last = -1; try { last = parseInt(localStorage.getItem(this.LAST_KEY) || '-1', 10); } catch (e) {}
            const order = lc._pool().sort(() => Math.random() - 0.5);
            if (order.length > 1 && order[0] === last) order.push(order.shift());
            for (const i of order.slice(0, this.MAX_TRIES)) {
                const [en, tr] = lc.PLACES[i];
                try {
                    const base = await lc._json('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(en));
                    const cands = lc._pickImage(base);
                    if (!cands) continue;
                    const url = await lc._firstGood(cands);
                    if (!url) continue;
                    let txt = base;
                    if (lang === 'tr') { try { txt = await lc._json('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(tr)); } catch (e) { txt = base; } }
                    try { localStorage.setItem(this.LAST_KEY, String(i)); } catch (e) {}
                    return { url, title: (txt && txt.title) || base.title || '', desc: (txt && txt.description) || base.description || '', page: lc._pageUrl(txt, base, lang, en, tr) };
                } catch (e) {  }
            }
            throw new Error(t('wikiwall.no_result', 'Uygun bir fotoğraf bulunamadı, tekrar dene.'));
        },

        _blobToDataUrl: async function (blob) {
            const objUrl = URL.createObjectURL(blob);
            try {
                const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = objUrl; });
                const s = Math.min(1, this.MAX_W / img.naturalWidth);
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.naturalWidth * s));
                c.height = Math.max(1, Math.round(img.naturalHeight * s));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                return c.toDataURL('image/jpeg', 0.85);
            } finally { URL.revokeObjectURL(objUrl); }
        },
        _toDataUrl: async function (url) {
            const ctl = new AbortController();
            const to = setTimeout(() => ctl.abort(), 25000);
            try {
                const r = await fetch(url, { signal: ctl.signal, referrerPolicy: 'no-referrer' });
                if (!r.ok) throw new Error('http ' + r.status);
                return await this._blobToDataUrl(await r.blob());
            } finally { clearTimeout(to); }
        },

        _setMeta: function (title, page) {
            try { localStorage.setItem(this.META_KEY, JSON.stringify({ title: title || '', page: page || '' })); } catch (e) {}
            try { localStorage.setItem(this.DATE_KEY, this._today()); } catch (e) {}
        },
        _meta: function () { try { return JSON.parse(localStorage.getItem(this.META_KEY) || '{}') || {}; } catch (e) { return {}; } },

        _applyWp: function (wp, fallbackUrl) {
            let ok = false;
            try { ok = applyWallpaperImage(wp, true); } catch (e) { ok = false; }
            if (!ok && fallbackUrl && wp !== fallbackUrl) ok = applyWallpaperImage(fallbackUrl, true);
            if (!ok) throw new Error(t('desktop.invalid_image', 'Geçersiz görsel — güvenlik nedeniyle uygulanmadı.'));
        },

        _norm: function (s) {
            return String(s || '').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_\W]+/g, ' ').trim();
        },
        _label: function (i) {
            const lc = this._lc(); const p = lc.PLACES[i];
            return String(lc._lang() === 'tr' ? p[1] : p[0]).replace(/_/g, ' ').replace(/\s*\([^)]*\)\s*$/, '');
        },
        search: function (q) {
            const lc = this._lc(); if (!lc) return [];
            const tk = this._norm(q).split(' ').filter(Boolean);
            if (!tk.length || tk.join('').length < 2) return [];
            const out = [];
            lc.PLACES.forEach((p, i) => {
                const a = this._norm(p[0]), b = this._norm(p[1]);
                if (!tk.every(w => a.indexOf(w) >= 0 || b.indexOf(w) >= 0)) return;
                const pre = (a.indexOf(tk[0]) === 0 || b.indexOf(tk[0]) === 0) ? 0 : 1;
                out.push([pre, i]);
            });
            out.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
            return out.slice(0, 12).map(x => ({ i: x[1], label: this._label(x[1]) }));
        },

        _fetchPlace: async function (i) {
            const lc = this._lc();
            if (!lc) throw new Error(t('wikiwall.no_module', 'Kilit ekranı modülü yüklenemedi.'));
            if (lc._blocked('lockcover')) throw new Error(t('wikiwall.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
            if (navigator.onLine === false) throw new Error(t('wikiwall.offline', 'İnternet yok — Vikipedi fotoğrafı alınamadı.'));
            const p = lc.PLACES[i]; if (!p) throw new Error('?');
            const [en, tr] = p, lang = lc._lang();
            const base = await lc._json('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(en));
            const cands = lc._pickImage(base);
            const url = cands && await lc._firstGood(cands);
            if (!url) throw new Error(t('wikiwall.place_no_photo', 'Bu yerin uygun (yatay, yüksek çözünürlüklü) bir fotoğrafı yok.'));
            let txt = base;
            if (lang === 'tr') { try { txt = await lc._json('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(tr)); } catch (e) { txt = base; } }
            try { localStorage.setItem(this.LAST_KEY, String(i)); } catch (e) {}
            return { url, title: (txt && txt.title) || base.title || '', desc: (txt && txt.description) || base.description || '', page: lc._pageUrl(txt, base, lang, en, tr) };
        },
        applyPlace: async function (i) {
            const data = await this._fetchPlace(i);
            let wp = data.url;
            try { wp = await this._toDataUrl(data.url); } catch (e) { wp = data.url; }
            this._applyWp(wp, data.url);
            this._setMeta(data.title, data.page);
            return data;
        },

        apply: async function () {
            const data = await this.fetchRandom();
            let wp = data.url;
            try { wp = await this._toDataUrl(data.url); } catch (e) { wp = data.url; }
            this._applyWp(wp, data.url);
            this._setMeta(data.title, data.page);
            return data;
        },

        _histBlob: async function (i) {
            const x = this._hist[i];
            if (!x) throw new Error('?');
            const cache = await caches.open(this._lc().HIST_CACHE);
            const r = await cache.match(x.url);
            if (!r) throw new Error(t('wikiwall.hist_gone', 'Bu fotoğraf artık kayıtlı değil.'));
            return { x, blob: await r.blob() };
        },
        applyFromHistory: async function (i) {
            const { x, blob } = await this._histBlob(i);
            this._applyWp(await this._blobToDataUrl(blob));
            this._setMeta(x.title, x.page);
            return x;
        },
        openHistoryPage: function (i) {
            const x = this._hist[i];
            if (x && x.page && this._lc()) this._lc().openPage(x.page);
        },
        saveFromHistory: async function (i) {
            const { x, blob } = await this._histBlob(i);
            return this._saveDataUrl(this._fileName(x.title), await this._blobToDataUrl(blob));
        },

        _fileName: function (title) {
            const slug = String(title || 'wikipedia').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'wikipedia';
            return 'vikipedi_' + slug + '_' + Date.now() + '.jpg';
        },
        _validDir: function (p) { try { let n = VirtualFS.root; for (const seg of p) { n = n && n.children && n.children[seg]; } return !!n && n.type === 'folder'; } catch (e) { return false; } },
        _saveDataUrl: function (name, dataUrl) {
            const saved = VirtualFS.currentPath.slice();
            let user = 'Berke';
            try { if (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) user = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
            const tryPaths = [['Kullanıcılar', VirtualFS.homeName(), 'Resimler'], ['Kullanıcılar', user, 'Resimler'], ['Kullanıcılar', 'Berke', 'Resimler']];
            let ok = false;
            for (const p of tryPaths) {
                if (!this._validDir(p)) continue;
                VirtualFS.currentPath = p;
                try { ok = VirtualFS.createFile(name, dataUrl); } catch (e) { ok = false; }
                if (ok) break;
            }
            VirtualFS.currentPath = saved;
            if (!ok) throw new Error(t('wikiwall.save_fail', 'Kaydedilemedi (Resimler klasörü yok ya da yazma izni yok).'));
            return name;
        },
        saveCurrent: async function () {
            const lc = this._lc();
            const wp = lc ? lc._wallpaperUrl() : '';
            if (!wp) throw new Error(t('wikiwall.no_wp', 'Kaydedilecek bir fotoğraf duvar kağıdı yok.'));
            let dataUrl = wp;
            if (!/^data:image\//i.test(wp)) dataUrl = await this._toDataUrl(wp);
            const ext = (/^data:image\/(png|webp|gif)/i.exec(dataUrl) || [])[1];
            let name = this._fileName(this._meta().title);
            if (ext) name = name.replace(/\.jpg$/, '.' + ext.toLowerCase());
            return this._saveDataUrl(name, dataUrl);
        }
    };
    window.WikiWallpaper = WikiWallpaper;
})();
