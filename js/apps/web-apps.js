const BerkeWebApps = {
    SITES: {
        web_youtube:   { name: 'YouTube',      url: 'https://www.youtube.com/' },
        web_spotify:   { name: 'Spotify',      url: 'https://open.spotify.com/' },
        web_github:    { name: 'GitHub',       url: 'https://github.com/' },
        web_wikipedia: { name: (typeof t === 'function' ? t('appname.web_wikipedia', 'Vikipedi') : 'Vikipedi'), url: 'https://tr.wikipedia.org/' },
        web_hackernews: { name: 'Hacker News', url: 'https://news.ycombinator.com/' },
        web_archive: { name: 'Internet Archive', url: 'https://archive.org/' },
        web_gutenberg: { name: 'Project Gutenberg', url: 'https://www.gutenberg.org/' },
        web_osm: { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/' },
        web_mdn: { name: 'MDN Web Docs', url: 'https://developer.mozilla.org/' },
        web_commons: { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/' },
        web_ddg: { name: 'DuckDuckGo', url: 'https://html.duckduckgo.com/html/' },
        web_openlibrary: { name: 'Open Library', url: 'https://openlibrary.org/' },
        web_imgur: { name: 'Imgur', url: 'https://imgur.com/' },
        web_reddit: { name: 'Reddit', url: 'https://old.reddit.com/' },
        web_twitch: { name: 'Twitch', url: 'https://www.twitch.tv/', limited: true },
        web_pinterest: { name: 'Pinterest', url: 'https://www.pinterest.com/' },
        web_soundcloud: { name: 'SoundCloud', url: 'https://soundcloud.com/' }
    },

    T: function (k, d) { try { return (typeof t === 'function') ? t(k, d) : d; } catch (e) { return d; } },
    E: function (s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    base: function () { try { return (localStorage.getItem('berkeos_proxy_url') || 'http://localhost:3000').replace(/\/+$/, ''); } catch (e) { return 'http://localhost:3000'; } },
    enabled: function () { try { return localStorage.getItem('berkeos_proxy') !== 'off'; } catch (e) { return true; } },
    setEnabled: function (on) { try { localStorage.setItem('berkeos_proxy', on ? 'on' : 'off'); } catch (e) {} },
    sameOrigin: function () { return this.base() === location.origin; },
    proxyUrl: function (u) { return this.base() + '/p/' + u; },
    ping: function () {
        const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const to = setTimeout(() => { try { ac && ac.abort(); } catch (e) {} }, 1500);
        return fetch(this.base() + '/__ping', ac ? { signal: ac.signal, cache: 'no-store' } : { cache: 'no-store' })
            .then(r => r.json()).then(j => !!(j && j.ok)).catch(() => false)
            .then(ok => { clearTimeout(to); return ok; });
    },

    panel: function (body, id, kind) {
        const E = this.E, T = this.T, s = this.SITES[id];
        const msg = {
            off: [T('webapps.off_t', 'BerkeProxy kapalı'), T('webapps.off_d', 'Bu uygulama siteyi BerkeProxy üzerinden açar. Proxy ayarda kapatılmış.'), T('webapps.enable', 'Proxy\'yi aç')],
            down: [T('webapps.down_t', 'BerkeProxy çalışmıyor'), T('webapps.down_d', 'BerkeOS klasöründeki BASLAT.bat dosyasına çift tıkla (masaüstü uygulamasında proxy kendiliğinden açılır). Proxy yokken bu uygulama çalışmaz. Çalıştırdıktan sonra "Tekrar dene"ye bas.'), T('webapps.retry', 'Tekrar dene')],
            same: [T('webapps.same_t', 'Proxy adresi uygun değil'), T('webapps.same_d', 'BerkeOS ve proxy aynı adreste; güvenlik için farklı bir port kullan (berkeos_proxy_url).'), T('webapps.retry', 'Tekrar dene')],
            blocked: [T('webapps.blocked_t', 'Güvenlik duvarı engelledi'), T('webapps.blocked_d', 'Bu uygulamanın ağ erişimi Ayarlar > Güvenlik Duvarı\'nda kapatılmış.'), T('webapps.retry', 'Tekrar dene')]
        }[kind];
        body.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;">
            <div style="max-width:420px;text-align:center;color:#d8dbe2;font:14px/1.5 system-ui,sans-serif;">
                <div style="display:inline-block;margin-bottom:10px;">${AppIcons.html(id, '🌐', 64)}</div>
                <h3 style="margin:0 0 6px;font-size:18px;color:#fff;">${E(s.name)} — ${E(msg[0])}</h3>
                <p style="margin:0 0 16px;opacity:.8;">${E(msg[1])}</p>
                <button data-wa="act" style="padding:9px 20px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;">${E(msg[2])}</button>
            </div></div>`;
        const btn = body.querySelector('[data-wa="act"]');
        if (btn) btn.onclick = () => { if (kind === 'off') this.setEnabled(true); this.render(body, id); };
    },

    frame: function (body, id) {
        const E = this.E, T = this.T, s = this.SITES[id];
        const note = s.limited ? `<span title="${E(T('webapps.limited_tip', 'Gerçek zamanlı (WebSocket) bağlantılar proxy üzerinden çalışmaz; giriş/mesajlaşma sınırlı olabilir.'))}" style="margin-left:8px;padding:1px 8px;border-radius:999px;background:rgba(245,158,11,.18);color:#fbbf24;font-size:11px;">${E(T('webapps.limited', 'sınırlı'))}</span>` : '';
        body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%;background:#0f1115;">
            <div style="display:flex;align-items:center;gap:6px;padding:5px 8px;background:rgba(255,255,255,.05);border-bottom:1px solid rgba(255,255,255,.08);color:#cfd3dc;font:12px system-ui,sans-serif;">
                <button data-wa="home" title="${E(T('webapps.home', 'Ana sayfa'))}" style="${this._btn()}">⌂</button>
                <button data-wa="reload" title="${E(T('webapps.reload', 'Yenile'))}" style="${this._btn()}">⟳</button>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(s.name)} · ${E(new URL(s.url).host)}${note}</span>
                <button data-wa="ext" title="${E(T('webapps.ext', 'Yeni sekmede aç'))}" style="${this._btn()}">↗</button>
            </div>
            <iframe data-wa="fr" style="flex:1;width:100%;border:0;background:#fff;" allow="fullscreen; autoplay; clipboard-write"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads"
                referrerpolicy="no-referrer" src="${E(this.proxyUrl(s.url))}"></iframe></div>`;
        const fr = body.querySelector('[data-wa="fr"]');
        body.querySelector('[data-wa="home"]').onclick = () => { fr.src = this.proxyUrl(s.url); };
        body.querySelector('[data-wa="reload"]').onclick = () => { try { fr.contentWindow.location.reload(); } catch (e) { fr.src = fr.src; } };
        body.querySelector('[data-wa="ext"]').onclick = () => { window.open(this.proxyUrl(s.url), '_blank', 'noopener'); };
    },
    _btn: function () { return 'width:28px;height:26px;border:0;border-radius:6px;background:rgba(255,255,255,.08);color:#e5e7eb;cursor:pointer;font-size:14px;'; },

    render: function (body, id) {
        const s = this.SITES[id]; if (!s) return;
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked && (Firewall.isBlocked(id) || Firewall.isBlocked('browser'))) { return this.panel(body, id, 'blocked'); }
        if (!this.enabled()) { this.panel(body, id, 'off'); return; }
        if (this.sameOrigin()) { return this.panel(body, id, 'same'); }
        body.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#9aa0ac;font:14px system-ui,sans-serif;">${this.E(this.T('webapps.checking', 'Proxy kontrol ediliyor…'))}</div>`;
        this.ping().then(ok => {
            if (!body.isConnected) return;
            if (ok) this.frame(body, id); else { this.panel(body, id, 'down'); }
        });
    },
    teardown: function () {}
};
window.BerkeWebApps = BerkeWebApps;
Object.keys(BerkeWebApps.SITES).forEach(id => {
    LiteApps.register(id, { setup: (win, body) => BerkeWebApps.render(body, id), teardown: () => BerkeWebApps.teardown(id) });
});
