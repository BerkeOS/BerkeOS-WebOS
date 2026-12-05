
const WidgetNews = {
    MODE_KEY: 'berkeos_news_mode',
    CACHE_KEY: 'berkeos_news_cache',
    TTL_MS: 10 * 60 * 1000,
    TIMEOUT_MS: 9000,
    COUNTRY_KEY: 'berkeos_news_country',
    LANG_DEFAULT: { tr: 'TR', en: 'US', de: 'DE', fr: 'FR' },
    FEEDS_BY_COUNTRY: {
        TR: [
            { name: 'TRT Haber', url: 'https://www.trthaber.com/sondakika_articles.rss' },
            { name: 'NTV', url: 'https://www.ntv.com.tr/son-dakika.rss' },
            { name: 'BBC Türkçe', url: 'https://feeds.bbci.co.uk/turkce/rss.xml' }
        ],
        US: [
            { name: 'NPR', url: 'https://feeds.npr.org/1001/rss.xml' },
            { name: 'CBS News', url: 'https://www.cbsnews.com/latest/rss/main' },
            { name: 'ABC News', url: 'https://abcnews.go.com/abcnews/topstories' }
        ],
        GB: [
            { name: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' },
            { name: 'The Guardian', url: 'https://www.theguardian.com/uk/rss' },
            { name: 'Sky News', url: 'https://feeds.skynews.com/feeds/rss/home.xml' }
        ],
        DE: [
            { name: 'Tagesschau', url: 'https://www.tagesschau.de/index~rss2.xml' },
            { name: 'DW', url: 'https://rss.dw.com/xml/rss-de-all' },
            { name: 'Spiegel', url: 'https://www.spiegel.de/schlagzeilen/index.rss' }
        ],
        FR: [
            { name: 'franceinfo', url: 'https://www.francetvinfo.fr/titres.rss' },
            { name: 'Le Monde', url: 'https://www.lemonde.fr/rss/une.xml' },
            { name: 'France 24', url: 'https://www.france24.com/fr/rss' }
        ],
        ES: [
            { name: 'El País', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada' },
            { name: 'El Mundo', url: 'https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml' },
            { name: '20minutos', url: 'https://www.20minutos.es/rss/' }
        ],
        IT: [
            { name: 'ANSA', url: 'https://www.ansa.it/sito/ansait_rss.xml' },
            { name: 'la Repubblica', url: 'https://www.repubblica.it/rss/homepage/rss2.0.xml' },
            { name: 'Corriere', url: 'https://xml2.corriereobjects.it/rss/homepage.xml' }
        ]
    },
    AI_PROMPTS: {
        TR: 'Türkiye ve dünyadan şu an en önemli 8 güncel haber başlığı. Her haber tek satır, madde işaretli, kısa. Sadece doğrulanmış haberler.',
        US: 'The 8 most important current news headlines from the United States and the world right now. One line per item, bulleted, short. Verified news only. Answer in English.',
        GB: 'The 8 most important current news headlines from the United Kingdom and the world right now. One line per item, bulleted, short. Verified news only. Answer in English.',
        DE: 'Die 8 wichtigsten aktuellen Nachrichtenschlagzeilen aus Deutschland und der Welt. Eine Zeile pro Meldung, Aufzählung, kurz. Nur verifizierte Nachrichten. Antworte auf Deutsch.',
        FR: "Les 8 titres d'actualité les plus importants en France et dans le monde en ce moment. Une ligne par info, à puces, courte. Uniquement des informations vérifiées. Réponds en français.",
        ES: 'Los 8 titulares de actualidad más importantes de España y del mundo en este momento. Una línea por noticia, con viñetas, breve. Solo noticias verificadas. Responde en español.',
        IT: "Gli 8 titoli di attualità più importanti dall'Italia e dal mondo in questo momento. Una riga per notizia, con elenco puntato, breve. Solo notizie verificate. Rispondi in italiano."
    },
    getLang: function() {
        let l = 'tr';
        try { if (typeof getCurrentLang === 'function') l = getCurrentLang(); } catch (e) {}
        return this.LANG_DEFAULT[l] ? l : 'tr';
    },
    getCountrySetting: function() {
        try { const v = localStorage.getItem(this._key(this.COUNTRY_KEY)); if (v && this.FEEDS_BY_COUNTRY[v]) return v; } catch (e) {}
        return 'auto';
    },
    getRegion: function() {
        const c = this.getCountrySetting();
        return c === 'auto' ? this.LANG_DEFAULT[this.getLang()] : c;
    },
    setCountry: function(c) {
        try {
            if (this.FEEDS_BY_COUNTRY[c]) localStorage.setItem(this._key(this.COUNTRY_KEY), c); else localStorage.removeItem(this._key(this.COUNTRY_KEY));
            localStorage.removeItem(this._key(this.CACHE_KEY));
        } catch (e) {}
        this.state.time = 0;
        if (window.WidgetBoard && WidgetBoard.isOpen()) { this.ensureFresh(true); } else { this.backgroundTick(); }
    },
    countryName: function(code) {
        try { return new Intl.DisplayNames([getCurrentLocale()], { type: 'region' }).of(code); } catch (e) { return code; }
    },
    feeds: function() { return this.FEEDS_BY_COUNTRY[this.getRegion()]; },
    state: { status: 'idle', items: [], text: '', sources: [], provider: '', error: '', mode: 'auto', lang: '', time: 0 },
    _inflight: null,

    _key: function(b) { return (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b; },

    getMode: function() { try { return localStorage.getItem(this._key(this.MODE_KEY)) === 'ai' ? 'ai' : 'auto'; } catch (e) { return 'auto'; } },
    setMode: function(m) {
        try { localStorage.setItem(this._key(this.MODE_KEY), m === 'ai' ? 'ai' : 'auto'); localStorage.removeItem(this._key(this.CACHE_KEY)); } catch (e) {}
        this.state.time = 0;
        if (window.WidgetBoard && WidgetBoard.isOpen()) { this.ensureFresh(true); }
    },

    onModeChange: async function(sel) {
        if (sel.value === 'ai' && !(await this.hasAiKey())) {
            sel.value = 'auto';
            if (typeof showNotification === 'function') showNotification('📰', t('settings.news_nokey', 'Yapay zeka haberleri için önce Gemini/Groq/OpenRouter anahtarı ekle (Ayarlar > Yapay Zeka).'), '⚠️');
            return;
        }
        this.setMode(sel.value);
    },

    hasAiKey: async function() {
        if (typeof ApiKeyManager === 'undefined') return false;
        for (const p of ['gemini', 'groq', 'openrouter']) {
            try { await ApiKeyManager.init(p); } catch (e) {}
            try { if (ApiKeyManager.getAll(p).length) return true; } catch (e) {}
        }
        return false;
    },

    _timeout: function(ms) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; },

    _parseXml: function(xml, name) {
        const doc = new DOMParser().parseFromString(xml, 'text/xml');
        return Array.from(doc.querySelectorAll('item')).slice(0, 8).map(it => ({
            title: (it.querySelector('title')?.textContent || '').trim(),
            link: (it.querySelector('link')?.textContent || '').trim(),
            date: Date.parse(it.querySelector('pubDate')?.textContent || '') || 0,
            source: name
        })).filter(x => x.title && /^https?:\/\//i.test(x.link));
    },

    _fetchFeed: async function(feed) {
        try {
            const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(feed.url), { signal: this._timeout(this.TIMEOUT_MS) });
            if (r.ok) { const items = this._parseXml(await r.text(), feed.name); if (items.length) return items; }
        } catch (e) {}
        try {
            const r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feed.url), { signal: this._timeout(this.TIMEOUT_MS) });
            if (r.ok) {
                const j = await r.json();
                return (j.items || []).slice(0, 8).map(x => ({ title: String(x.title || '').trim(), link: x.link || '', date: Date.parse(x.pubDate || '') || 0, source: feed.name }))
                    .filter(x => x.title && /^https?:\/\//i.test(x.link));
            }
        } catch (e) {}
        return [];
    },

    _loadRss: async function() {
        const lists = await Promise.all(this.feeds().map(f => this._fetchFeed(f)));
        const out = [], seen = new Set();
        for (let i = 0; i < 8; i++) lists.forEach(l => { const x = l[i]; if (x && !seen.has(x.title)) { seen.add(x.title); out.push(x); } });
        if (!out.length) throw new Error('RSS');
        return { items: out.slice(0, 14) };
    },

    _loadAi: async function() {
        if (!window.WebSearch) throw new Error('AI');
        const r = await WebSearch.search(this.AI_PROMPTS[this.getRegion()]);
        if (!r.success) throw new Error(r.error || 'AI');
        const lines = String(r.text || '').split('\n').map(s => s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim()).filter(s => s.length > 8).slice(0, 10);
        if (!lines.length) throw new Error('AI');
        return { lines, sources: (r.sources || []).filter(s => s && /^https?:\/\//i.test(s.url)).slice(0, 5), provider: r.provider };
    },

    ensureFresh: async function(force) {
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('news')) { this.state = Object.assign(this.state, { status: 'blocked' }); this._paint(); return; }
        if (typeof navigator !== 'undefined' && navigator.onLine === false && !force) { this._paint(); return; }
        const mode = this.getMode(), lang = this.getRegion();
        if (!force && this.state.mode === mode && this.state.lang === lang && this.state.status === 'ok' && Date.now() - this.state.time < this.TTL_MS) return this._paint();
        if (this._inflight) return this._inflight;
        if (!force) {
            try {
                const c = JSON.parse(localStorage.getItem(this._key(this.CACHE_KEY)) || 'null');
                if (c && c.mode === mode && c.lang === lang && Date.now() - c.time < this.TTL_MS) { this.state = Object.assign({ status: 'ok', error: '' }, c); return this._paint(); }
            } catch (e) {}
        }
        const hasData = this.state.status === 'ok' && this.state.mode === mode && this.state.lang === lang && ((this.state.items || []).length || (this.state.lines || []).length);
        if (!hasData) { this.state.status = 'loading'; this.state.mode = mode; this.state.lang = lang; this._paint(); }
        this._inflight = (async () => {
            let res, usedMode = mode;
            try {
                if (mode === 'ai' && await this.hasAiKey()) {
                    try { res = await this._loadAi(); } catch (e) { res = null; }
                }
                if (!res) { usedMode = 'auto'; res = await this._loadRss(); }
                this.state = { status: 'ok', error: '', mode, lang, time: Date.now(), items: res.items || [], text: '', lines: res.lines || [], sources: res.sources || [], provider: res.provider || '', usedMode };
                try { localStorage.setItem(this._key(this.CACHE_KEY), JSON.stringify(this.state)); } catch (e) {}
            } catch (e) {
                if (!hasData) this.state.status = 'error';
            }
            this._inflight = null; this._paint();
        })();
        return this._inflight;
    },

    open: function(url) {
        if (/^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
    },

    _ago: function(ts) {
        if (!ts) return '';
        const u = { tr: ['dk', 'sa', 'g'], en: ['min', 'h', 'd'], de: ['Min.', 'Std.', 'T.'], fr: ['min', 'h', 'j'] }[this.getLang()];
        const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
        if (m < 60) return m + ' ' + u[0];
        const h = Math.round(m / 60);
        return h < 24 ? h + ' ' + u[1] : Math.round(h / 24) + ' ' + u[2];
    },

    html: function() {
        const esc = (s) => Security.escapeHtml(String(s || ''));
        const s = this.state;
        let body;
        if (s.status === 'blocked') body = `<div class="wb-sub">${esc(t('wb.news_blocked', 'Güvenlik Duvarı: Haberler için ağ erişimi kapalı.'))}</div>`;
        else if (s.status === 'loading' || s.status === 'idle') body = `<div class="wb-sub">${esc(t('wb.news_loading', 'Haberler yükleniyor...'))}</div>`;
        else if (s.status === 'error') body = `<div class="wb-sub">${esc(t('wb.news_error', 'Haberler alınamadı.'))} <a href="#" data-wb-act="news-refresh">${esc(t('wb.news_retry', 'Tekrar dene'))}</a></div>`;
        else if (s.usedMode === 'ai') {
            body = (s.lines || []).map(l => `<div class="wb-news-item"><div class="wb-news-title">${esc(l)}</div></div>`).join('') +
                ((s.sources || []).length ? `<div class="wb-sub" style="margin-top:6px;">${(s.sources || []).map(x => `<a href="#" data-wb-url="${esc(x.url)}">${esc((x.title || x.url).slice(0, 40))}</a>`).join(' · ')}</div>` : '');
        } else {
            body = (s.items || []).map(x => `<div class="wb-news-item" data-wb-url="${esc(x.link)}"><div class="wb-news-title">${esc(x.title)}</div><div class="wb-sub">${esc(x.source)}${x.date ? ' · ' + esc(this._ago(x.date)) : ''}</div></div>`).join('');
        }
        const tag = s.status === 'ok' ? (s.usedMode === 'ai' ? '🤖 ' + esc(s.provider || 'AI') : '📡 RSS') : '';
        return `<div class="wb-card wb-news" data-wb="news">
            <div class="wb-title" style="display:flex;justify-content:space-between;"><span>📰 ${esc(t('wb.news', 'Haberler'))}</span><span><span style="opacity:.7">${tag}</span> <a href="#" data-wb-act="news-refresh" title="${esc(t('wb.news_refresh', 'Yenile'))}">⟳</a></span></div>
            ${body}</div>`;
    },

    _paint: function() {
        const panel = document.getElementById('widget-board');
        const old = panel && panel.querySelector('[data-wb="news"]');
        if (!old) return;
        const tmp = document.createElement('div'); tmp.innerHTML = this.html().trim();
        old.replaceWith(tmp.firstElementChild);
    }
};

WidgetNews.BG_AI_MS = 30 * 60 * 1000;
WidgetNews.backgroundTick = function() {
    const d = document.getElementById('desktop');
    if (!d || !d.classList.contains('active')) return;
    if (document.getElementById('lock-screen-overlay')) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (typeof Firewall !== 'undefined' && Firewall.isBlocked('news')) return;
    if (this._inflight) return;
    const mode = this.getMode(), s = this.state;
    const age = Date.now() - (s.time || 0);
    const limit = mode === 'ai' ? this.BG_AI_MS : this.TTL_MS;
    const have = s.status === 'ok' && s.mode === mode && s.lang === this.getRegion();
    if (have && age < limit) return;
    if (!have && s.status === 'error' && age < 60 * 1000 && s.time) return;
    this.ensureFresh().catch(() => {});
};
WidgetNews.startBackground = function() {
    if (this._bgTimer) return;
    this._bgTimer = setInterval(() => this.backgroundTick(), 60 * 1000);
    window.addEventListener('online', () => setTimeout(() => this.backgroundTick(), 1500));
    setTimeout(() => this.backgroundTick(), 4000);
    let tries = 0;
    const early = setInterval(() => {
        const d = document.getElementById('desktop');
        if ((d && d.classList.contains('active')) || ++tries > 24) { clearInterval(early); this.backgroundTick(); }
    }, 5000);
};
WidgetNews.startBackground();
window.WidgetNews = WidgetNews;
