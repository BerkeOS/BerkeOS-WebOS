const BerkeSky = {
    PUB: 'https://public.api.bsky.app/xrpc/',
    ALT: 'https://api.bsky.app/xrpc/',
    ENTRY: 'https://bsky.social',
    FW: 'berkesky',
    K_TOPICS: 'berkesky_topics',
    K_SESS: 'berkesky_session',
    MAXLEN: 300,
    DISCOVER: 'at://did:plc:z72i7hdynmk6r22z27h6tvur/app.bsky.feed.generator/whats-hot',

    host: null, root: null, alive: false, view: 'home', tab: 'home', topics: [], sess: null, feed: null,
    gen: 0, _ctls: new Set(), _io: null, _ro: null, _mo: null, _trends: undefined, _toastT: 0, _fill: 0,

    S: {
        nav_home: 'l.berkesky.nav_home',
        nav_explore: 'l.berkesky.nav_explore',
        nav_topics: 'l.berkesky.nav_topics',
        nav_profile: 'l.berkesky.nav_profile',
        nav_post: 'l.berkesky.nav_post',
        nav_settings: 'l.berkesky.nav_settings',
        tab_add: 'l.berkesky.tab_add',
        topic_ph: 'l.berkesky.topic_ph',
        topic_add: 'l.berkesky.topic_add',
        topic_del: 'l.berkesky.topic_del',
        topic_help: 'l.berkesky.topic_help',
        topic_max: 'l.berkesky.topic_max',
        search_ph: 'l.berkesky.search_ph',
        sort_latest: 'l.berkesky.sort_latest',
        sort_top: 'l.berkesky.sort_top',
        trends: 'l.berkesky.trends',
        trends_fail: 'l.berkesky.trends_fail',
        explore_hint: 'l.berkesky.explore_hint',
        loading: 'l.berkesky.loading',
        slow: 'l.berkesky.slow',
        retry: 'l.berkesky.retry',
        empty: 'l.berkesky.empty',
        end: 'l.berkesky.end',
        err_network: 'l.berkesky.err_network',
        err_timeout: 'l.berkesky.err_timeout',
        err_rate: 'l.berkesky.err_rate',
        err_blocked: 'l.berkesky.err_blocked',
        err_generic: 'l.berkesky.err_generic',
        err_notfound: 'l.berkesky.err_notfound',
        auth_t: 'l.berkesky.auth_t',
        auth_d: 'l.berkesky.auth_d',
        auth_go: 'l.berkesky.auth_go',
        home_off_t: 'l.berkesky.home_off_t',
        home_off_d: 'l.berkesky.home_off_d',
        reposted_by: 'l.berkesky.reposted_by',
        reply: 'l.berkesky.reply',
        repost: 'l.berkesky.repost',
        like: 'l.berkesky.like',
        open_web: 'l.berkesky.open_web',
        open_video: 'l.berkesky.open_video',
        quote: 'l.berkesky.quote',
        need_login: 'l.berkesky.need_login',
        go_settings: 'l.berkesky.go_settings',
        followers: 'l.berkesky.followers',
        following: 'l.berkesky.following',
        posts: 'l.berkesky.posts',
        with_replies: 'l.berkesky.with_replies',
        look_up: 'l.berkesky.look_up',
        go: 'l.berkesky.go',
        compose_t: 'l.berkesky.compose_t',
        reply_t: 'l.berkesky.reply_t',
        compose_ph: 'l.berkesky.compose_ph',
        reply_ph: 'l.berkesky.reply_ph',
        send: 'l.berkesky.send',
        cancel: 'l.berkesky.cancel',
        close: 'l.berkesky.close',
        sent: 'l.berkesky.sent',
        set_title: 'l.berkesky.set_title',
        set_why: 'l.berkesky.set_why',
        set_warn: 'l.berkesky.set_warn',
        set_handle: 'l.berkesky.set_handle',
        set_pw: 'l.berkesky.set_pw',
        set_login: 'l.berkesky.set_login',
        set_logout: 'l.berkesky.set_logout',
        set_as: 'l.berkesky.set_as',
        set_bad_pw: 'l.berkesky.set_bad_pw',
        set_fail: 'l.berkesky.set_fail',
        set_out: 'l.berkesky.set_out',
        set_expired: 'l.berkesky.set_expired',
        set_note: 'l.berkesky.set_note'
    },
    tx: function (k, v) {
        let s = this.S[k] ? tl(this.S[k]) : k;
        if (v) Object.keys(v).forEach(n => { s = s.replace('{' + n + '}', v[n]); });
        return s;
    },
    esc: function (s) { return LiteUI.esc(s == null ? '' : String(s)); },

    loadState: function () {
        const lang = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
        const def = lang === 'en' || lang === 'de' || lang === 'fr' ? ['software', 'gaming', 'technology'] : ['yazılım', 'oyun', 'teknoloji'];
        const t = LiteStore.get(this.K_TOPICS, null);
        this.topics = Array.isArray(t) ? t.filter(x => typeof x === 'string' && x).slice(0, 20) : def;
        const s = LiteStore.get(this.K_SESS, null);
        this.sess = (s && s.accessJwt && s.refreshJwt && s.did && s.pds) ? s : null;
    },
    saveTopics: function () { LiteStore.set(this.K_TOPICS, this.topics); },
    saveSess: function () { if (this.sess) LiteStore.set(this.K_SESS, this.sess); else { try { localStorage.removeItem(LiteStore.key(this.K_SESS)); } catch (e) {} } },
    topicKey: function (t) { return String(t).toLowerCase(); },

    api: async function (base, nsid, params, opt) {
        opt = opt || {};
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked(this.FW)) { const e = new Error('blocked'); e.code = 'blocked'; throw e; }
        const u = new URL(base + nsid);
        Object.keys(params || {}).forEach(k => { const v = params[k]; if (v != null && v !== '') u.searchParams.set(k, v); });
        const ctl = new AbortController(); this._ctls.add(ctl);
        const timer = setTimeout(() => ctl.abort(), opt.timeout || 15000);
        try {
            const init = { method: opt.method || 'GET', signal: ctl.signal, headers: {}, credentials: 'omit', referrerPolicy: 'no-referrer' };
            if (opt.token) init.headers.Authorization = 'Bearer ' + opt.token;
            if (opt.body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opt.body); }
            const r = await fetch(u.toString(), init);
            let data = null; try { data = await r.json(); } catch (e) {  }
            if (!r.ok) { const e = new Error((data && data.message) || ('HTTP ' + r.status)); e.status = r.status; e.code = (data && data.error) || ''; throw e; }
            return data;
        } catch (e) {
            if (e.name === 'AbortError') { const x = new Error('timeout'); x.code = 'timeout'; throw x; }
            if (!e.status && !e.code) e.code = 'network';
            throw e;
        } finally { clearTimeout(timer); this._ctls.delete(ctl); }
    },
    base: function () { return this.sess.pds + '/xrpc/'; },
    authApi: async function (nsid, params, opt) {
        if (!this.sess) { const e = new Error('login'); e.code = 'noauth'; throw e; }
        const call = () => this.api(this.base(), nsid, params, Object.assign({}, opt, { token: this.sess.accessJwt }));
        try { return await call(); } catch (e) {
            if (e.code === 'ExpiredToken' || e.code === 'InvalidToken' || (e.status === 401 && this.sess)) { await this.refresh(); return await call(); }
            throw e;
        }
    },
    refresh: async function () {
        try {
            const d = await this.api(this.base(), 'com.atproto.server.refreshSession', null, { method: 'POST', token: this.sess.refreshJwt });
            this.sess.accessJwt = d.accessJwt; this.sess.refreshJwt = d.refreshJwt; this.saveSess();
        } catch (e) {
            this.sess = null; this.saveSess(); this.buildNav(); this.toast(this.tx('set_expired'));
            const x = new Error('expired'); x.code = 'noauth'; throw x;
        }
    },
    errText: function (e) {
        const c = e && e.code;
        if (c === 'blocked') return this.tx('err_blocked');
        if (c === 'network') return this.tx('err_network');
        if (c === 'timeout') return this.tx('err_timeout');
        if (e && e.status === 429) return this.tx('err_rate');
        return this.tx('err_generic', { m: (e && e.message) || '?' });
    },

    login: async function (handle, pw) {
        handle = String(handle || '').trim().replace(/^@/, '').toLowerCase();
        if (!/^[a-z0-9]{4}(-[a-z0-9]{4}){3}$/i.test(String(pw || '').trim())) { const e = new Error('format'); e.code = 'badpw'; throw e; }
        const d = await this.api(this.ENTRY + '/xrpc/', 'com.atproto.server.createSession', null, { method: 'POST', body: { identifier: handle, password: String(pw).trim() } });
        let pds = this.ENTRY;
        try {
            const sv = ((d.didDoc && d.didDoc.service) || []).find(s => /atproto_pds/.test((s.id || '') + (s.type || '')));
            const u = sv && new URL(sv.serviceEndpoint);
            if (u && u.protocol === 'https:' && /(^|\.)bsky\.(network|social)$/.test(u.hostname)) pds = u.origin;
        } catch (e) {  }
        this.sess = { handle: d.handle || handle, did: d.did, pds: pds, accessJwt: d.accessJwt, refreshJwt: d.refreshJwt };
        this.saveSess();
    },
    logout: async function () {
        const s = this.sess; this.sess = null; this.saveSess();
        if (s) { try { await this.api(s.pds + '/xrpc/', 'com.atproto.server.deleteSession', null, { method: 'POST', token: s.refreshJwt, timeout: 6000 }); } catch (e) {  } }
    },

    topicSpec: function (t) {
        t = String(t);
        return t.charAt(0) === '@' ? { kind: 'author', actor: t.slice(1) } : { kind: 'search', q: t, sort: 'latest' };
    },
    fetchPage: async function (f) {
        let d;
        if (f.kind === 'timeline') {
            d = await this.authApi('app.bsky.feed.getTimeline', { limit: 25, cursor: f.cursor });
            return { items: d.feed || [], cursor: d.cursor };
        }
        if (f.kind === 'discover') {
            d = await this.api(this.PUB, 'app.bsky.feed.getFeed', { feed: this.DISCOVER, limit: 25, cursor: f.cursor });
            return { items: d.feed || [], cursor: d.cursor };
        }
        if (f.kind === 'author') {
            d = await this.api(this.PUB, 'app.bsky.feed.getAuthorFeed', { actor: f.actor, limit: 25, cursor: f.cursor, filter: f.filter || 'posts_no_replies' });
            return { items: d.feed || [], cursor: d.cursor };
        }
        const p = { q: f.q, limit: 25, sort: f.sort || 'latest' };
        if (this.sess) {
            p.cursor = f.cursor;
            d = await this.authApi('app.bsky.feed.searchPosts', p);
            return { items: (d.posts || []).map(x => ({ post: x })), cursor: d.cursor };
        }
        if (f.until) p.until = f.until;
        let lastErr;
        for (const b of [this.PUB, this.ALT]) {
            try { d = await this.api(b, 'app.bsky.feed.searchPosts', p); break; }
            catch (e) { lastErr = e; if (e.status !== 403 && e.status !== 401) throw e; }
        }
        if (!d) { const e = new Error('search auth'); e.code = 'searchAuth'; e.status = lastErr && lastErr.status; throw e; }
        const posts = d.posts || [], last = posts[posts.length - 1];
        const more = f.sort !== 'top' && posts.length >= 25 && last;
        return { items: posts.map(x => ({ post: x })), until: more ? (last.indexedAt || (last.record && last.record.createdAt)) : null, cursor: null };
    },
    startFeed: function (spec) {
        this.feed = Object.assign({ items: [], seen: new Set(), cursor: null, until: null, done: false, loading: false, error: null, gen: ++this.gen }, spec);
        this.loadMore(true);
    },
    loadMore: async function (first) {
        const f = this.feed; if (!f || f.loading || f.done || !this.alive) return;
        f.loading = true; f.error = null;
        const foot = this.root.querySelector('.bsk-foot'); if (!foot) { f.loading = false; return; }
        foot.innerHTML = '<div class="bsk-spin"></div><div class="bsk-note">' + this.esc(this.tx('loading')) + '</div>';
        const slow = setTimeout(() => { if (this.feed === f && f.loading) { const n = foot.querySelector('.bsk-note'); if (n) n.textContent = this.tx('slow'); } }, 5000);
        try {
            const r = await this.fetchPage(f);
            if (!this.alive || this.feed !== f) return;
            const fresh = [];
            (r.items || []).forEach(it => { const p = it && it.post; if (p && p.uri && !f.seen.has(p.uri)) { f.seen.add(p.uri); fresh.push(it); } });
            const start = f.items.length; f.items = f.items.concat(fresh);
            f.cursor = r.cursor || null; f.until = r.until || null;
            f.done = !fresh.length || (!f.cursor && !f.until);
            this.appendPosts(fresh, start);
            if (!f.items.length) foot.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('empty')) + '</div>';
            else if (f.done) foot.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('end')) + '</div>';
            else foot.innerHTML = '';
            this.fillCheck();
        } catch (e) {
            if (!this.alive || this.feed !== f) return;
            f.error = e; this.showError(foot, e, f);
        } finally { clearTimeout(slow); f.loading = false; }
    },
    showError: function (foot, e, f) {
        let t = '', d = '', extra = '';
        if (e.code === 'searchAuth') { t = this.tx('auth_t'); d = this.tx('auth_d'); extra = '<button class="bsk-btn" data-act="settings">' + this.esc(this.tx('auth_go')) + '</button>'; }
        else if (f.kind === 'discover' && e.code !== 'network' && e.code !== 'timeout' && e.code !== 'blocked') { t = this.tx('home_off_t'); d = this.tx('home_off_d') + ' (' + this.esc(this.errText(e)) + ')'; }
        else if (f.kind === 'author' && (e.status === 400 || e.status === 404)) { d = this.tx('err_notfound'); }
        else d = this.errText(e);
        foot.innerHTML = '<div class="bsk-err">' + (t ? '<b>' + this.esc(t) + '</b>' : '') + '<p>' + (e.code === 'searchAuth' || f.kind === 'discover' ? d : this.esc(d)) + '</p><div class="bsk-erract">' + extra + '<button class="bsk-btn bsk-ghost" data-act="retry">' + this.esc(this.tx('retry')) + '</button></div></div>';
    },
    fillCheck: function () {
        cancelAnimationFrame(this._fill);
        this._fill = requestAnimationFrame(() => {
            const f = this.feed, sc = this.root && this.root.querySelector('.bsk-scroll'), foot = this.root && this.root.querySelector('.bsk-foot');
            if (!f || !sc || !foot || f.loading || f.done || f.error) return;
            if (foot.getBoundingClientRect().top < sc.getBoundingClientRect().bottom + 300) this.loadMore(false);
        });
    },

    num: function (n) {
        n = Number(n) || 0; if (!n) return '';
        try { return new Intl.NumberFormat((typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr', { notation: 'compact', maximumFractionDigits: 1 }).format(n); } catch (e) { return String(n); }
    },
    ago: function (iso) {
        const t = new Date(iso).getTime(); if (!t) return '';
        const s = Math.max(0, (Date.now() - t) / 1000), tr = tl('l.berkesky.0') === '1';
        if (s < 60) return Math.floor(s) + (tr ? ' sn' : 's');
        if (s < 3600) return Math.floor(s / 60) + (tr ? ' dk' : 'm');
        if (s < 86400) return Math.floor(s / 3600) + (tr ? ' sa' : 'h');
        if (s < 604800) return Math.floor(s / 86400) + (tr ? ' g' : 'd');
        try { return new Date(t).toLocaleDateString((typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr', { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
    },
    glen: function (s) { try { if (Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(s)).length; } catch (e) {} return Array.from(s).length; },
    safeUrl: function (u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; },
    rich: function (text, facets) {
        text = String(text || '');
        const enc = new TextEncoder(), dec = new TextDecoder(), bytes = enc.encode(text);
        const fs = (Array.isArray(facets) ? facets : []).filter(f => f && f.index && f.index.byteEnd > f.index.byteStart && f.index.byteEnd <= bytes.length && f.features && f.features[0])
            .sort((a, b) => a.index.byteStart - b.index.byteStart);
        let out = '', pos = 0;
        const plain = (s) => this.esc(s).replace(/\n/g, '<br>');
        fs.forEach(f => {
            const a = f.index.byteStart, b = f.index.byteEnd; if (a < pos) return;
            out += plain(dec.decode(bytes.slice(pos, a)));
            const seg = this.esc(dec.decode(bytes.slice(a, b))), ft = f.features[0], ty = String(ft.$type || '');
            if (/#link$/.test(ty) && this.safeUrl(ft.uri)) out += '<a class="bsk-lnk" href="' + this.esc(ft.uri) + '" target="_blank" rel="noopener noreferrer nofollow">' + seg + '</a>';
            else if (/#tag$/.test(ty) && ft.tag) out += '<a class="bsk-lnk" href="#" data-tag="' + this.esc(ft.tag) + '">' + seg + '</a>';
            else if (/#mention$/.test(ty) && ft.did) out += '<a class="bsk-lnk" href="#" data-did="' + this.esc(ft.did) + '">' + seg + '</a>';
            else out += seg;
            pos = b;
        });
        return out + plain(dec.decode(bytes.slice(pos)));
    },
    postUrl: function (p) { return 'https://bsky.app/profile/' + encodeURIComponent(p.author.handle) + '/post/' + String(p.uri).split('/').pop(); },
    avatar: function (a, cls) {
        const ch = this.esc(String((a.displayName || a.handle || '?').trim().charAt(0) || '?').toUpperCase());
        const src = this.safeUrl(a.avatar);
        return '<button class="bsk-av ' + (cls || '') + '" data-act="profile" data-did="' + this.esc(a.did) + '" aria-label="' + this.esc(a.handle) + '">' + (src ? '<img src="' + this.esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '<span>' + ch + '</span></button>';
    },
    embedHtml: function (e, depth) {
        if (!e || !e.$type) return '';
        const ty = e.$type;
        if (/embed\.images#view$/.test(ty)) {
            const im = (e.images || []).slice(0, 4).filter(i => this.safeUrl(i.thumb));
            return '<div class="bsk-imgs n' + im.length + '">' + im.map(i => '<button class="bsk-im" data-act="zoom" data-full="' + this.esc(this.safeUrl(i.fullsize) || i.thumb) + '" aria-label="' + this.esc(i.alt || 'image') + '"><img src="' + this.esc(i.thumb) + '" alt="' + this.esc(i.alt || '') + '" loading="lazy" referrerpolicy="no-referrer"></button>').join('') + '</div>';
        }
        if (/embed\.external#view$/.test(ty) && e.external && this.safeUrl(e.external.uri)) {
            const x = e.external; let host = ''; try { host = new URL(x.uri).hostname; } catch (er) {}
            return '<a class="bsk-card" href="' + this.esc(x.uri) + '" target="_blank" rel="noopener noreferrer nofollow">' + (this.safeUrl(x.thumb) ? '<img src="' + this.esc(x.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '<div><small>' + this.esc(host) + '</small><b>' + this.esc(x.title || x.uri) + '</b><span>' + this.esc(x.description || '') + '</span></div></a>';
        }
        if (/embed\.video#view$/.test(ty)) {
            return '<div class="bsk-vid">' + (this.safeUrl(e.thumbnail) ? '<img src="' + this.esc(e.thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '<span class="bsk-vlabel" data-vid="1">' + this.esc(this.tx('open_video')) + '</span></div>';
        }
        if (/embed\.recordWithMedia#view$/.test(ty)) return this.embedHtml(e.media, depth) + this.embedHtml(e.record, depth);
        if (/embed\.record#view$/.test(ty) && depth < 1) {
            const r = e.record || {};
            if (/viewRecord$/.test(r.$type || '') && r.author) {
                return '<div class="bsk-quote"><div class="bsk-qh">' + this.avatar(r.author, 'xs') + '<b>' + this.esc(r.author.displayName || r.author.handle) + '</b><span>@' + this.esc(r.author.handle) + '</span></div><div class="bsk-tx">' + this.rich((r.value || {}).text, (r.value || {}).facets) + '</div>' + (r.embeds && r.embeds[0] ? this.embedHtml(r.embeds[0], depth + 1) : '') + '</div>';
            }
            return '<div class="bsk-quote bsk-qoff">' + this.esc(this.tx('quote')) + '</div>';
        }
        return '';
    },
    ic: {
        home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
        explore: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
        topics: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
        profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
        post: '<path d="M12 5v14M5 12h14"/>',
        settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
        reply: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
        repost: '<path d="M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v1M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-1"/>',
        like: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
        link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
        x: '<path d="M6 6l12 12M18 6L6 18"/>'
    },
    svg: function (n, sz) { return '<svg class="bsk-ic" width="' + (sz || 20) + '" height="' + (sz || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + this.ic[n] + '</svg>'; },

    postHtml: function (it, i) {
        const p = it.post, a = p.author, rec = p.record || {}, v = p.viewer || {};
        let rp = '';
        if (it.reason && /reasonRepost$/.test(it.reason.$type || '') && it.reason.by) rp = '<div class="bsk-rp">' + this.svg('repost', 14) + ' ' + this.esc(this.tx('reposted_by', { n: it.reason.by.displayName || it.reason.by.handle })) + '</div>';
        const act = (cls, ic, label, n, on) => '<button class="bsk-ab ' + cls + (on ? ' on' : '') + '" data-act="' + cls + '" title="' + this.esc(label) + '" aria-label="' + this.esc(label) + '">' + this.svg(ic, 18) + '<span class="n">' + this.num(n) + '</span></button>';
        return '<article class="bsk-post" data-i="' + i + '">' + rp + '<div class="bsk-row">' + this.avatar(a) +
            '<div class="bsk-bd"><header class="bsk-ph"><button class="bsk-nm" data-act="profile" data-did="' + this.esc(a.did) + '">' + this.esc(a.displayName || a.handle) + '</button><span class="bsk-hd">@' + this.esc(a.handle) + '</span><span class="bsk-dot">·</span><time class="bsk-tm" title="' + this.esc(rec.createdAt || '') + '">' + this.esc(this.ago(rec.createdAt || p.indexedAt)) + '</time></header>' +
            (rec.text ? '<div class="bsk-tx">' + this.rich(rec.text, rec.facets) + '</div>' : '') + this.embedHtml(p.embed, 0) +
            '<footer class="bsk-ft">' + act('reply', 'reply', this.tx('reply'), p.replyCount) + act('repost', 'repost', this.tx('repost'), p.repostCount, !!v.repost) + act('like', 'like', this.tx('like'), p.likeCount, !!v.like) +
            '<a class="bsk-ab" href="' + this.esc(this.postUrl(p)) + '" target="_blank" rel="noopener noreferrer" title="' + this.esc(this.tx('open_web')) + '" aria-label="' + this.esc(this.tx('open_web')) + '">' + this.svg('link', 18) + '</a></footer></div></div></article>';
    },
    appendPosts: function (items, start) {
        const list = this.root && this.root.querySelector('.bsk-list'); if (!list || !items.length) return;
        list.insertAdjacentHTML('beforeend', items.map((it, k) => this.postHtml(it, start + k)).join(''));
    },

    css: function () {
        if (document.getElementById('bsk-css')) return;
        const st = document.createElement('style'); st.id = 'bsk-css';
        st.textContent = `
.bsk{--t:#e7e9ea;--s:#8b98a5;--line:rgba(255,255,255,.1);--card:rgba(255,255,255,.045);--hov:rgba(255,255,255,.07);--ac:var(--accent-color,#00D4FF);--on:#00131a;--bad:#ff6b6b;position:relative;display:flex;height:100%;color:var(--t);font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden}
.bsk[data-theme=light]{--t:#0f1419;--s:#536471;--line:rgba(0,0,0,.12);--card:rgba(0,0,0,.035);--hov:rgba(0,0,0,.06);--on:#fff;--bad:#c0262d}
.bsk *{box-sizing:border-box}
:where(.bsk) button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
:where(.bsk) a{color:inherit;text-decoration:none}
.bsk-nav{width:220px;flex:none;display:flex;flex-direction:column;gap:2px;padding:12px 10px;border-right:1px solid var(--line);overflow:auto}
.bsk-brand{display:flex;align-items:center;gap:10px;padding:6px 10px 12px;font-weight:700;font-size:17px}
.bsk-brand img{width:30px;height:30px}
.bsk-ni{display:flex;align-items:center;gap:14px;padding:11px 12px;border-radius:999px;font-size:15px;width:100%;text-align:left;white-space:nowrap}
.bsk-ni:hover{background:var(--hov)}.bsk-ni.on{font-weight:700;background:var(--hov)}
.bsk-ni.on .bsk-ic{color:var(--ac)}
.bsk-ni.pri{background:var(--ac);color:var(--on);font-weight:700;justify-content:center;margin-top:10px}
.bsk-ni.pri:hover{filter:brightness(1.08)}
.bsk-ni.pri .bsk-ic{color:var(--on)}
.bsk-sp{flex:1}
.bsk-who{font-size:12px;color:var(--s);padding:6px 12px}
.bsk-main{flex:1;min-width:0;display:flex;flex-direction:column}
.bsk-head{flex:none;border-bottom:1px solid var(--line);backdrop-filter:blur(8px)}
.bsk-ht{padding:12px 16px 6px;font-weight:700;font-size:17px}
.bsk-tabs{display:flex;overflow-x:auto;scrollbar-width:none}
.bsk-tabs::-webkit-scrollbar{display:none}
.bsk-tab{flex:none;padding:12px 16px;color:var(--s);font-weight:600;position:relative;white-space:nowrap;display:flex;align-items:center;gap:6px}
.bsk-tab:hover{background:var(--hov);color:var(--t)}
.bsk-tab.on{color:var(--t)}
.bsk-tab.on::after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:4px;border-radius:4px;background:var(--ac)}
.bsk-tab .bsk-x{opacity:.0;width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center}
.bsk-tab:hover .bsk-x,.bsk-tab.on .bsk-x{opacity:.7}
.bsk-tab .bsk-x:hover{background:var(--line);opacity:1}
.bsk-scroll{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin}
.bsk-ctx:empty{display:none}
.bsk-ctx{padding:12px 16px;border-bottom:1px solid var(--line)}
.bsk-post{padding:12px 16px;border-bottom:1px solid var(--line);content-visibility:auto;contain-intrinsic-size:auto 120px}
.bsk-post:hover{background:var(--card)}
.bsk-rp{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--s);padding:0 0 4px 52px;font-weight:600}
.bsk-row{display:flex;gap:12px}
.bsk-bd{flex:1;min-width:0}
.bsk-av{position:relative;flex:none;width:40px;height:40px;border-radius:50%;overflow:hidden;background:linear-gradient(135deg,#6366f1,#38bdf8);color:#fff;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
.bsk-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bsk-av.xs{width:20px;height:20px;font-size:11px}.bsk-av.lg{width:84px;height:84px;font-size:32px;border:3px solid var(--bg2,rgba(20,20,40,1))}
.bsk-ph{display:flex;align-items:baseline;gap:5px;min-width:0;white-space:nowrap}
.bsk-nm{font-weight:700;overflow:hidden;text-overflow:ellipsis;max-width:46%}.bsk-nm:hover{text-decoration:underline}
.bsk-hd,.bsk-tm,.bsk-dot{color:var(--s);overflow:hidden;text-overflow:ellipsis}
.bsk-tx{margin-top:2px;overflow-wrap:anywhere;font-size:15px;line-height:1.45}
.bsk-lnk{color:var(--ac)}.bsk-lnk:hover{text-decoration:underline}
.bsk-imgs{display:grid;gap:3px;margin-top:8px;border-radius:14px;overflow:hidden;border:1px solid var(--line)}
.bsk-imgs.n1{grid-template-columns:1fr}.bsk-imgs.n2,.bsk-imgs.n4,.bsk-imgs.n3{grid-template-columns:1fr 1fr}
.bsk-im{display:block;aspect-ratio:16/10;overflow:hidden;background:var(--card)}
.bsk-imgs.n1 .bsk-im{aspect-ratio:auto;max-height:420px}
.bsk-im img{width:100%;height:100%;object-fit:cover;display:block}
.bsk-card{display:flex;margin-top:8px;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.bsk-card:hover{background:var(--hov)}
.bsk-card img{width:96px;object-fit:cover;flex:none}
.bsk-card div{padding:8px 12px;min-width:0;display:flex;flex-direction:column;gap:2px}
.bsk-card small,.bsk-card span{color:var(--s);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.bsk-vid{position:relative;margin-top:8px;border-radius:14px;overflow:hidden;border:1px solid var(--line);min-height:60px;background:var(--card)}
.bsk-vid img{width:100%;display:block;max-height:360px;object-fit:cover}
.bsk-vlabel{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.65);color:#fff;padding:4px 10px;border-radius:999px;font-size:12px}
.bsk-quote{margin-top:8px;border:1px solid var(--line);border-radius:14px;padding:8px 12px}
.bsk-qh{display:flex;align-items:center;gap:6px;font-size:13px}.bsk-qh span{color:var(--s)}
.bsk-qoff{color:var(--s);font-size:13px}
.bsk-ft{display:flex;justify-content:space-between;max-width:420px;margin-top:6px;margin-left:-8px}
.bsk-ab{display:inline-flex;align-items:center;gap:6px;padding:6px 8px;border-radius:999px;color:var(--s);font-size:13px;min-width:56px}
.bsk-ab:hover{background:var(--hov);color:var(--ac)}
.bsk-ab.like:hover,.bsk-ab.like.on{color:#f43f5e}.bsk-ab.like.on svg{fill:#f43f5e}
.bsk-ab.repost.on{color:#22c55e}
.bsk-ab:disabled{opacity:.5;cursor:default}
.bsk-foot{padding:18px 16px 28px;text-align:center;color:var(--s)}
.bsk-note{font-size:13px}
.bsk-spin{width:22px;height:22px;margin:0 auto 8px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--ac);animation:bskspin .8s linear infinite}
@keyframes bskspin{to{transform:rotate(360deg)}}
.bsk-err{max-width:420px;margin:0 auto;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--t);text-align:left}
.bsk-err p{margin:6px 0 10px;color:var(--s);font-size:13.5px}
.bsk-erract{display:flex;gap:8px;flex-wrap:wrap}
.bsk-btn{background:var(--ac)!important;color:var(--on)!important;font-weight:700;padding:8px 16px;border-radius:999px}
.bsk-btn:hover{filter:brightness(1.08)}.bsk-btn:disabled{opacity:.5;cursor:default}
.bsk-btn.bsk-ghost{background:transparent!important;color:var(--t)!important;border:1px solid var(--line)}
.bsk-in{width:100%;background:var(--card);border:1px solid var(--line);border-radius:999px;color:var(--t);padding:9px 14px;font:inherit;outline:none}
.bsk-in:focus{border-color:var(--ac)}
textarea.bsk-in{border-radius:14px;resize:vertical;min-height:110px;line-height:1.45}
.bsk-form{display:flex;gap:8px}
.bsk-side{width:300px;flex:none;border-left:1px solid var(--line);padding:12px;display:flex;flex-direction:column;gap:12px;overflow:auto}
.bsk-box{border:1px solid var(--line);border-radius:16px;background:var(--card);overflow:hidden}
.bsk-box h3{margin:0;padding:12px 14px 6px;font-size:16px}
.bsk-tr{display:block;width:100%;text-align:left;padding:9px 14px;font-weight:600}
.bsk-tr:hover{background:var(--hov)}
.bsk-pad{padding:12px 14px;color:var(--s);font-size:13px}
.bsk-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.bsk-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card)}
.bsk-chip button{width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:var(--s)}
.bsk-chip button:hover{background:var(--hov);color:var(--bad)}
.bsk-help{color:var(--s);font-size:13px;margin:0 0 8px}
.bsk-ban{height:120px;background:linear-gradient(135deg,#6366f1,#38bdf8) center/cover;margin:-12px -16px 0;position:relative}
.bsk-prof{display:flex;justify-content:space-between;align-items:flex-end;margin-top:-42px;position:relative}
.bsk-pn{font-size:20px;font-weight:800;margin-top:6px}.bsk-ph2{color:var(--s)}
.bsk-bio{margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.bsk-cnt{display:flex;gap:16px;color:var(--s);font-size:13.5px}.bsk-cnt b{color:var(--t)}
.bsk-warn{border:1px solid rgba(255,170,0,.5);background:rgba(255,170,0,.1);border-radius:12px;padding:10px 12px;font-size:13px;margin:10px 0}
.bsk-lab{display:block;font-size:12.5px;color:var(--s);margin:10px 0 4px}
.bsk-msg{margin-top:10px;font-size:13px}.bsk-msg.bad{color:var(--bad)}.bsk-msg.ok{color:#22c55e}
.bsk-modal{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;z-index:5}
.bsk-dlg{width:min(560px,100%);background:rgb(var(--window-bg-color,20,20,40));border:1px solid var(--line);border-radius:18px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.bsk-dh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:700}
.bsk-df{display:flex;justify-content:space-between;align-items:center;margin-top:10px}
.bsk-cn{color:var(--s);font-size:13px}.bsk-cn.bad{color:var(--bad);font-weight:700}
.bsk-ref{border-left:3px solid var(--line);padding:2px 10px;margin-bottom:10px;color:var(--s);font-size:13px;max-height:70px;overflow:hidden}
.bsk-lb{position:absolute;inset:0;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;z-index:6;cursor:zoom-out}
.bsk-lb img{max-width:96%;max-height:96%;object-fit:contain}
.bsk-toast{position:absolute;left:50%;bottom:72px;transform:translateX(-50%);background:#111c;color:#fff;border:1px solid rgba(255,255,255,.15);padding:8px 16px;border-radius:999px;font-size:13px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:7;max-width:90%;text-align:center;backdrop-filter:blur(8px)}
.bsk-toast.show{opacity:1}
.bsk-sbar{display:none}
/* Orta genişlik: simge şeridi, sağ sütun yok */
.bsk.w-md .bsk-nav{width:64px;align-items:center}.bsk.w-md .bsk-ni{justify-content:center;padding:12px}.bsk.w-md .bsk-ni span,.bsk.w-md .bsk-brand span,.bsk.w-md .bsk-who{display:none}.bsk.w-md .bsk-brand{padding:6px 0 10px}
.bsk.w-md .bsk-side{display:none}.bsk.w-md .bsk-sbar,.bsk.w-sm .bsk-sbar{display:block}
/* Dar genişlik (mobil): tek sütun, alt menü */
.bsk.w-sm{flex-direction:column-reverse}
.bsk.w-sm .bsk-nav{width:100%;flex-direction:row;justify-content:space-around;border-right:0;border-top:1px solid var(--line);padding:4px 6px;overflow:hidden}
.bsk.w-sm .bsk-ni{width:auto;flex:1;justify-content:center;padding:10px 6px;border-radius:12px}.bsk.w-sm .bsk-ni span,.bsk.w-sm .bsk-brand,.bsk.w-sm .bsk-sp,.bsk.w-sm .bsk-who{display:none}
.bsk.w-sm .bsk-ni.pri{margin:0;flex:none;padding:10px 14px}
.bsk.w-sm .bsk-side{display:none}.bsk.w-sm .bsk-toast{bottom:64px}
.bsk.w-sm .bsk-post,.bsk.w-sm .bsk-ctx{padding-left:12px;padding-right:12px}.bsk.w-sm .bsk-ban{margin:-12px -12px 0}
.bsk-sbar{padding:8px 16px 0}
`;
        document.head.appendChild(st);
    },
    navItems: function () {
        return [['home', 'nav_home'], ['explore', 'nav_explore'], ['topics', 'nav_topics'], ['profile', 'nav_profile']];
    },
    buildNav: function () {
        if (!this.root) return;
        const nav = this.root.querySelector('.bsk-nav'); if (!nav) return;
        nav.innerHTML = '<div class="bsk-brand"><img src="assets/icons/apps/berkesky.svg" alt=""><span>BerkeSky</span></div>' +
            this.navItems().map(n => '<button class="bsk-ni' + (this.view === n[0] ? ' on' : '') + '" data-nav="' + n[0] + '" title="' + this.esc(this.tx(n[1])) + '">' + this.svg(n[0]) + '<span>' + this.esc(this.tx(n[1])) + '</span></button>').join('') +
            '<button class="bsk-ni pri" data-act="compose" title="' + this.esc(this.tx('nav_post')) + '">' + this.svg('post') + '<span>' + this.esc(this.tx('nav_post')) + '</span></button>' +
            '<div class="bsk-sp"></div>' + (this.sess ? '<div class="bsk-who">@' + this.esc(this.sess.handle) + '</div>' : '') +
            '<button class="bsk-ni' + (this.view === 'settings' ? ' on' : '') + '" data-nav="settings" title="' + this.esc(this.tx('nav_settings')) + '">' + this.svg('settings') + '<span>' + this.esc(this.tx('nav_settings')) + '</span></button>';
    },
    buildSide: function () {
        const s = this.root.querySelector('.bsk-side');
        s.innerHTML = '<form class="bsk-form" data-form="search"><input class="bsk-in" name="q" type="search" placeholder="' + this.esc(this.tx('search_ph')) + '" autocomplete="off"></form><div class="bsk-box bsk-trends"></div>';
        this.fillTrends(s.querySelector('.bsk-trends'));
    },
    fillTrends: async function (box) {
        const draw = (list) => {
            if (!this.alive || !box.isConnected) return;
            box.innerHTML = '<h3>' + this.esc(this.tx('trends')) + '</h3>' + (list && list.length ? list.map(t => '<button class="bsk-tr" data-q="' + this.esc(t) + '">' + this.esc(t) + '</button>').join('') : '<div class="bsk-pad">' + this.esc(this.tx('trends_fail')) + '</div>');
        };
        if (Array.isArray(this._trends)) return draw(this._trends);
        box.innerHTML = '<h3>' + this.esc(this.tx('trends')) + '</h3><div class="bsk-pad">' + this.esc(this.tx('loading')) + '</div>';
        try {
            const d = await this.api(this.PUB, 'app.bsky.unspecced.getTrendingTopics', { limit: 10 }, { timeout: 8000 });
            this._trends = (d.topics || []).map(t => t.topic).filter(Boolean).slice(0, 10);
        } catch (e) { this._trends = []; }
        draw(this._trends);
    },
    toast: function (msg) {
        const t = this.root && this.root.querySelector('.bsk-toast'); if (!t) return;
        t.textContent = msg; t.classList.add('show'); clearTimeout(this._toastT);
        this._toastT = setTimeout(() => t.classList.remove('show'), 2600);
    },

    go: function (view, o) {
        o = o || {};
        this.view = view; this.feed = null; this.gen++;
        const valid = (k) => this.topics.some(t => this.topicKey(t) === k);
        if (o.tab) this.tab = o.tab;
        if (view === 'home' && this.tab !== 'home' && !valid(this.tab)) this.tab = 'home';
        if (view === 'topics' && !valid(this.tab)) this.tab = this.topics[0] ? this.topicKey(this.topics[0]) : '';
        this.q = o.q != null ? o.q : (view === 'explore' ? (this.q || '') : '');
        this.actor = o.actor || (view === 'profile' ? (this.actor || (this.sess ? this.sess.handle : '')) : '');
        this.buildNav(); this.renderMain();
    },
    tabsHtml: function (withHome) {
        const tabs = [];
        if (withHome) tabs.push('<button class="bsk-tab' + (this.tab === 'home' ? ' on' : '') + '" data-tab="home">' + this.esc(this.tx('nav_home')) + '</button>');
        this.topics.forEach(t => { const k = this.topicKey(t); tabs.push('<button class="bsk-tab' + (this.tab === k ? ' on' : '') + '" data-tab="' + this.esc(k) + '">' + this.esc(t) + '<span class="bsk-x" data-del="' + this.esc(k) + '" title="' + this.esc(this.tx('topic_del')) + '" role="button" aria-label="' + this.esc(this.tx('topic_del')) + '">' + this.svg('x', 12) + '</span></button>'); });
        tabs.push('<button class="bsk-tab" data-act="addtopic">' + this.svg('post', 16) + this.esc(this.tx('tab_add')) + '</button>');
        return '<div class="bsk-tabs" role="tablist">' + tabs.join('') + '</div>';
    },
    searchBar: function (val) {
        return '<form class="bsk-form" data-form="search"><input class="bsk-in" name="q" type="search" value="' + this.esc(val || '') + '" placeholder="' + this.esc(this.tx('search_ph')) + '" autocomplete="off"></form>';
    },
    renderMain: function () {
        const m = this.root.querySelector('.bsk-main'); if (this._io) { this._io.disconnect(); this._io = null; }
        const v = this.view; let head = '', ctx = '', spec = null;
        const title = (k) => '<div class="bsk-ht">' + this.esc(this.tx(k)) + '</div>';
        if (v === 'home') {
            head = this.tabsHtml(true) + '<div class="bsk-sbar">' + this.searchBar('') + '</div>';
            spec = this.tab === 'home' ? { kind: this.sess ? 'timeline' : 'discover' } : this.topicSpec(this.topics.find(t => this.topicKey(t) === this.tab) || '');
        } else if (v === 'topics') {
            head = title('nav_topics') + this.tabsHtml(false);
            ctx = '<p class="bsk-help">' + this.esc(this.tx('topic_help')) + '</p><form class="bsk-form" data-form="topic"><input class="bsk-in" name="t" maxlength="60" placeholder="' + this.esc(this.tx('topic_ph')) + '" autocomplete="off"><button class="bsk-btn" type="submit">' + this.esc(this.tx('topic_add')) + '</button></form>';
            const cur = this.topics.find(t => this.topicKey(t) === this.tab); if (cur) spec = this.topicSpec(cur);
        } else if (v === 'explore') {
            head = title('nav_explore');
            ctx = this.searchBar(this.q) + '<div class="bsk-form" style="margin-top:10px"><button class="bsk-btn ' + (this.sort === 'top' ? 'bsk-ghost' : '') + '" data-sort="latest">' + this.esc(this.tx('sort_latest')) + '</button><button class="bsk-btn ' + (this.sort === 'top' ? '' : 'bsk-ghost') + '" data-sort="top">' + this.esc(this.tx('sort_top')) + '</button></div><div class="bsk-box bsk-trends" style="margin-top:12px"></div>';
            if (this.q) spec = this.q.charAt(0) === '@' && /^@[^\s]+$/.test(this.q) ? { kind: 'author', actor: this.q.slice(1) } : { kind: 'search', q: this.q, sort: this.sort || 'latest' };
        } else if (v === 'profile') {
            head = title('nav_profile');
            ctx = '<form class="bsk-form" data-form="actor"><input class="bsk-in" name="a" value="' + this.esc(this.actor) + '" placeholder="' + this.esc(this.tx('look_up')) + '" autocomplete="off"><button class="bsk-btn" type="submit">' + this.esc(this.tx('go')) + '</button></form><div class="bsk-pf" style="margin-top:12px"></div>';
            if (this.actor) spec = { kind: 'author', actor: this.actor, filter: this.withReplies ? 'posts_with_replies' : 'posts_no_replies' };
        } else if (v === 'settings') {
            head = title('nav_settings'); ctx = this.settingsHtml();
        }
        m.innerHTML = '<header class="bsk-head">' + head + '</header><div class="bsk-scroll"><div class="bsk-ctx">' + ctx + '</div><div class="bsk-list"></div><div class="bsk-foot"></div></div>';
        const tb = m.querySelector('.bsk-trends'); if (tb) this.fillTrends(tb);
        const sc = m.querySelector('.bsk-scroll'), foot = m.querySelector('.bsk-foot');
        if (v === 'profile' && this.actor) this.loadProfile();
        if (v === 'explore' && !this.q) foot.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('explore_hint')) + '</div>';
        if (v === 'topics' && !spec) foot.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('topic_help')) + '</div>';
        if (v === 'profile' && !this.actor) foot.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('look_up')) + '</div>';
        if (spec) {
            if ('IntersectionObserver' in window) { this._io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) this.fillCheck(); }, { root: sc, rootMargin: '400px' }); this._io.observe(foot); }
            sc.addEventListener('scroll', () => this.fillCheck(), { passive: true });
            this.startFeed(spec);
        }
    },
    loadProfile: async function () {
        const box = this.root.querySelector('.bsk-pf'); if (!box) return;
        const actor = this.actor, stale = () => !this.alive || this.view !== 'profile' || this.actor !== actor || !box.isConnected;
        box.innerHTML = '<div class="bsk-note">' + this.esc(this.tx('loading')) + '</div>';
        try {
            const p = await this.api(this.PUB, 'app.bsky.actor.getProfile', { actor: actor });
            if (stale()) return;
            const ban = this.safeUrl(p.banner);
            box.innerHTML = '<div class="bsk-ban"' + (ban ? ' style="background-image:url(\'' + this.esc(ban) + '\')"' : '') + '></div><div class="bsk-prof">' + this.avatar(p, 'lg') + '<button class="bsk-btn bsk-ghost" data-act="replies">' + this.esc(this.tx('with_replies')) + (this.withReplies ? ' ✓' : '') + '</button></div>' +
                '<div class="bsk-pn">' + this.esc(p.displayName || p.handle) + '</div><div class="bsk-ph2">@' + this.esc(p.handle) + '</div>' + (p.description ? '<div class="bsk-bio">' + this.esc(p.description) + '</div>' : '') +
                '<div class="bsk-cnt"><span><b>' + this.esc(this.num(p.followersCount) || '0') + '</b> ' + this.esc(this.tx('followers')) + '</span><span><b>' + this.esc(this.num(p.followsCount) || '0') + '</b> ' + this.esc(this.tx('following')) + '</span><span><b>' + this.esc(this.num(p.postsCount) || '0') + '</b> ' + this.esc(this.tx('posts')) + '</span></div>';
        } catch (e) {
            if (stale()) return;
            box.innerHTML = '<div class="bsk-err"><p>' + this.esc(e.status === 400 || e.status === 404 ? this.tx('err_notfound') : this.errText(e)) + '</p><button class="bsk-btn bsk-ghost" data-act="retryprofile">' + this.esc(this.tx('retry')) + '</button></div>';
        }
    },
    settingsHtml: function () {
        const s = this.sess;
        return '<h3 style="margin:0 0 6px">' + this.esc(this.tx('set_title')) + '</h3><p class="bsk-help">' + this.esc(this.tx('set_why')) + '</p>' +
            (s ? '<div class="bsk-msg ok">' + this.esc(this.tx('set_as', { h: s.handle })) + '</div><p class="bsk-help" style="margin-top:8px">' + this.esc(this.tx('set_note')) + '</p><button class="bsk-btn" data-act="logout">' + this.esc(this.tx('set_logout')) + '</button>' :
            '<div class="bsk-warn">' + this.esc(this.tx('set_warn')) + '</div><form data-form="login" autocomplete="off"><label class="bsk-lab">' + this.esc(this.tx('set_handle')) + '</label><input class="bsk-in" name="h" placeholder="name.bsky.social" autocomplete="off" autocapitalize="off" spellcheck="false"><label class="bsk-lab">' + this.esc(this.tx('set_pw')) + '</label><input class="bsk-in" name="p" type="password" placeholder="xxxx-xxxx-xxxx-xxxx" autocomplete="new-password" spellcheck="false"><div style="margin-top:12px"><button class="bsk-btn" type="submit">' + this.esc(this.tx('set_login')) + '</button></div><div class="bsk-msg" data-msg></div></form><p class="bsk-help" style="margin-top:10px">' + this.esc(this.tx('set_note')) + '</p>');
    },

    openComposer: function (reply) {
        if (!this.sess) { this.toast(this.tx('need_login')); this.go('settings'); return; }
        this.closeModal();
        const m = document.createElement('div'); m.className = 'bsk-modal'; m.dataset.modal = '1';
        const ref = reply ? '<div class="bsk-ref">@' + this.esc(reply.post.author.handle) + ': ' + this.esc(String((reply.post.record || {}).text || '').slice(0, 160)) + '</div>' : '';
        m.innerHTML = '<div class="bsk-dlg" role="dialog" aria-modal="true"><div class="bsk-dh"><span>' + this.esc(this.tx(reply ? 'reply_t' : 'compose_t')) + '</span><button data-act="closemodal" aria-label="' + this.esc(this.tx('close')) + '">' + this.svg('x', 18) + '</button></div>' + ref +
            '<textarea class="bsk-in" placeholder="' + this.esc(this.tx(reply ? 'reply_ph' : 'compose_ph')) + '"></textarea><div class="bsk-df"><span class="bsk-cn">0 / ' + this.MAXLEN + '</span><div style="display:flex;gap:8px"><button class="bsk-btn bsk-ghost" data-act="closemodal">' + this.esc(this.tx('cancel')) + '</button><button class="bsk-btn" data-act="sendpost" disabled>' + this.esc(this.tx('send')) + '</button></div></div></div>';
        this.root.appendChild(m); m._reply = reply || null;
        const ta = m.querySelector('textarea'), cn = m.querySelector('.bsk-cn'), sb = m.querySelector('[data-act=sendpost]');
        const upd = () => { const n = this.glen(ta.value), bad = n > this.MAXLEN; cn.textContent = n + ' / ' + this.MAXLEN; cn.classList.toggle('bad', bad); sb.disabled = !ta.value.trim() || bad; };
        ta.addEventListener('input', upd); ta.focus();
    },
    closeModal: function () { this.root.querySelectorAll('[data-modal],.bsk-lb').forEach(n => n.remove()); },
    facets: async function (text) {
        const enc = new TextEncoder(), out = [];
        const bs = (idx) => enc.encode(text.slice(0, idx)).length;
        const add = (a, b, feat) => { out.push({ index: { byteStart: bs(a), byteEnd: bs(b) }, features: [feat] }); };
        let m; const trim = /[.,;:!?)\]]+$/;
        const ru = /https?:\/\/[^\s<>"']+/g;
        while ((m = ru.exec(text))) { const u = m[0].replace(trim, ''); if (u.length > 8) add(m.index, m.index + u.length, { $type: 'app.bsky.richtext.facet#link', uri: u }); }
        const rt = /(^|\s)(#[^\s#.,;:!?()\[\]{}"']{1,64})/g;
        while ((m = rt.exec(text))) { const a = m.index + m[1].length; add(a, a + m[2].length, { $type: 'app.bsky.richtext.facet#tag', tag: m[2].slice(1) }); }
        const rm = /(^|\s)@([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi, ms = [];
        while ((m = rm.exec(text))) ms.push({ a: m.index + m[1].length, h: m[2].replace(/\.$/, '') });
        for (const x of ms.slice(0, 10)) {
            try { const d = await this.api(this.PUB, 'com.atproto.identity.resolveHandle', { handle: x.h }, { timeout: 6000 }); if (d && d.did) add(x.a, x.a + 1 + x.h.length, { $type: 'app.bsky.richtext.facet#mention', did: d.did }); } catch (e) {  }
        }
        return out.sort((a, b) => a.index.byteStart - b.index.byteStart);
    },
    sendPost: async function (m) {
        const ta = m.querySelector('textarea'), btn = m.querySelector('[data-act=sendpost]'), text = ta.value.trim(), reply = m._reply;
        if (!text || this.glen(text) > this.MAXLEN) return;
        btn.disabled = true; btn.textContent = this.tx('loading');
        try {
            const rec = { $type: 'app.bsky.feed.post', text: text, createdAt: new Date().toISOString(), langs: [(typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr'] };
            const fc = await this.facets(text); if (fc.length) rec.facets = fc;
            if (reply) {
                const p = reply.post, parent = { uri: p.uri, cid: p.cid }, rr = (p.record || {}).reply;
                rec.reply = { root: (rr && rr.root) ? rr.root : parent, parent: parent };
            }
            await this.authApi('com.atproto.repo.createRecord', null, { method: 'POST', body: { repo: this.sess.did, collection: 'app.bsky.feed.post', record: rec } });
            if (reply) { reply.post.replyCount = (reply.post.replyCount || 0) + 1; this.refreshPost(reply); }
            m.remove(); this.toast(this.tx('sent'));
        } catch (e) { btn.disabled = false; btn.textContent = this.tx('send'); this.toast(e.code === 'noauth' ? this.tx('set_expired') : this.errText(e)); }
    },
    refreshPost: function (it) {
        const i = this.feed ? this.feed.items.indexOf(it) : -1; if (i < 0) return;
        const el = this.root.querySelector('.bsk-post[data-i="' + i + '"]'); if (!el) return;
        const t = document.createElement('div'); t.innerHTML = this.postHtml(it, i); el.replaceWith(t.firstChild);
    },
    toggle: async function (it, kind) {
        if (!this.sess) { this.toast(this.tx('need_login')); return; }
        const p = it.post; p.viewer = p.viewer || {};
        const col = kind === 'like' ? 'app.bsky.feed.like' : 'app.bsky.feed.repost', fld = kind === 'like' ? 'likeCount' : 'repostCount';
        const prevUri = p.viewer[kind], prevN = p[fld] || 0;
        if (prevUri) { p.viewer[kind] = null; p[fld] = Math.max(0, prevN - 1); } else { p.viewer[kind] = 'pending'; p[fld] = prevN + 1; }
        this.refreshPost(it);
        try {
            if (prevUri) {
                if (prevUri !== 'pending') await this.authApi('com.atproto.repo.deleteRecord', null, { method: 'POST', body: { repo: this.sess.did, collection: col, rkey: String(prevUri).split('/').pop() } });
            } else {
                const d = await this.authApi('com.atproto.repo.createRecord', null, { method: 'POST', body: { repo: this.sess.did, collection: col, record: { $type: col, subject: { uri: p.uri, cid: p.cid }, createdAt: new Date().toISOString() } } });
                p.viewer[kind] = d.uri;
            }
        } catch (e) { p.viewer[kind] = prevUri; p[fld] = prevN; this.refreshPost(it); this.toast(this.errText(e)); }
    },

    addTopic: function (raw) {
        let t = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!t) return false;
        if (this.topics.some(x => this.topicKey(x) === this.topicKey(t))) { this.tab = this.topicKey(t); return true; }
        if (this.topics.length >= 20) { this.toast(this.tx('topic_max')); return false; }
        this.topics.push(t); this.saveTopics(); this.tab = this.topicKey(t); return true;
    },
    delTopic: function (k) {
        this.topics = this.topics.filter(t => this.topicKey(t) !== k); this.saveTopics();
        if (this.tab === k) this.tab = this.view === 'home' ? 'home' : (this.topics[0] ? this.topicKey(this.topics[0]) : '');
    },
    bind: function () {
        const r = this.root;
        r.addEventListener('click', (e) => {
            const g = (sel) => e.target.closest(sel);
            let el;
            if ((el = g('[data-del]'))) { e.stopPropagation(); this.delTopic(el.dataset.del); this.renderMain(); return; }
            if ((el = g('[data-tab]'))) { this.tab = el.dataset.tab; this.renderMain(); return; }
            if ((el = g('[data-nav]'))) { this.go(el.dataset.nav, el.dataset.nav === 'home' ? { tab: 'home' } : null); return; }
            if ((el = g('[data-tag]'))) { e.preventDefault(); this.go('explore', { q: '#' + el.dataset.tag }); return; }
            if ((el = g('[data-did]')) && !g('[data-act]')) { e.preventDefault(); this.go('profile', { actor: el.dataset.did }); return; }
            if ((el = g('[data-q]'))) { this.go('explore', { q: el.dataset.q }); return; }
            if ((el = g('[data-sort]'))) { this.sort = el.dataset.sort; this.go('explore', { q: this.q }); return; }
            if (g('.bsk-lb')) { g('.bsk-lb').remove(); return; }
            el = g('[data-act]'); if (!el) return;
            const act = el.dataset.act, post = g('.bsk-post'), it = post && this.feed ? this.feed.items[+post.dataset.i] : null;
            switch (act) {
                case 'profile': this.go('profile', { actor: el.dataset.did }); break;
                case 'compose': this.openComposer(null); break;
                case 'reply': if (it) this.openComposer(it); break;
                case 'like': case 'repost': if (it) this.toggle(it, act); break;
                case 'zoom': { const lb = document.createElement('div'); lb.className = 'bsk-lb'; const im = document.createElement('img'); im.src = this.safeUrl(el.dataset.full); im.referrerPolicy = 'no-referrer'; lb.appendChild(im); this.root.appendChild(lb); break; }
                case 'addtopic': this.go('topics'); setTimeout(() => { const i = this.root.querySelector('[data-form=topic] input'); if (i) i.focus(); }, 30); break;
                case 'settings': this.go('settings'); break;
                case 'retry': if (this.feed) { this.feed.error = null; this.loadMore(false); } break;
                case 'retryprofile': this.loadProfile(); break;
                case 'replies': this.withReplies = !this.withReplies; this.renderMain(); break;
                case 'closemodal': this.closeModal(); break;
                case 'sendpost': this.sendPost(g('[data-modal]')); break;
                case 'logout': this.logout().then(() => { this.buildNav(); this.go('settings'); this.toast(this.tx('set_out')); }); break;
            }
        });
        r.addEventListener('submit', async (e) => {
            const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
            const kind = f.dataset.form, v = (n) => (f.elements[n] ? f.elements[n].value : '');
            if (kind === 'search') { const q = v('q').trim(); if (q) this.go('explore', { q: q }); }
            else if (kind === 'topic') { if (this.addTopic(v('t'))) this.renderMain(); }
            else if (kind === 'actor') { const a = v('a').trim().replace(/^@/, ''); if (a) this.go('profile', { actor: a }); }
            else if (kind === 'login') {
                const msg = f.querySelector('[data-msg]'), btn = f.querySelector('button[type=submit]'); msg.className = 'bsk-msg'; msg.textContent = '';
                btn.disabled = true;
                try { await this.login(v('h'), v('p')); f.reset(); this.buildNav(); this.go('settings'); }
                catch (er) { btn.disabled = false; msg.className = 'bsk-msg bad'; msg.textContent = er.code === 'badpw' ? this.tx('set_bad_pw') : (er.status === 401 || er.status === 400 ? this.tx('set_fail') : this.errText(er)); }
            }
        });
        r.addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG' && e.target.closest('.bsk-av')) e.target.remove(); }, true);
        r.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeModal(); });
    },
    watchTheme: function () {
        const apply = () => {
            if (!this.root) return;
            const c = (getComputedStyle(document.documentElement).getPropertyValue('--window-bg-color') || '20,20,40').split(',').map(x => parseFloat(x));
            const lum = 0.299 * (c[0] || 0) + 0.587 * (c[1] || 0) + 0.114 * (c[2] || 0);
            this.root.dataset.theme = lum > 150 ? 'light' : 'dark';
        };
        apply(); this._mo = new MutationObserver(apply); this._mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    },
    watchSize: function () {
        const fit = () => { if (!this.root) return; const w = this.root.clientWidth; this.root.classList.toggle('w-sm', w < 600); this.root.classList.toggle('w-md', w >= 600 && w < 900); };
        this._ro = new ResizeObserver(fit); this._ro.observe(this.host); fit();
    },

    render: function (body) {
        this.teardown(); this.host = body; this.alive = true; this.loadState(); this.css();
        body.innerHTML = '<div class="bsk" data-theme="dark"><nav class="bsk-nav"></nav><section class="bsk-main"></section><aside class="bsk-side"></aside><div class="bsk-toast"></div></div>';
        this.root = body.firstElementChild; this.view = 'home'; this.tab = 'home'; this.sort = 'latest'; this.q = ''; this.actor = ''; this.withReplies = false;
        this.buildSide(); this.bind(); this.watchTheme(); this.watchSize(); this.go('home');
    },
    teardown: function () {
        this.alive = false; this.gen++; this.feed = null;
        this._ctls.forEach(c => { try { c.abort(); } catch (e) {} }); this._ctls.clear();
        if (this._io) { this._io.disconnect(); this._io = null; }
        if (this._ro) { this._ro.disconnect(); this._ro = null; }
        if (this._mo) { this._mo.disconnect(); this._mo = null; }
        clearTimeout(this._toastT); cancelAnimationFrame(this._fill);
        this.host = null; this.root = null;
    }
};
LiteApps.register('berkesky', { setup: (win, body) => BerkeSky.render(body), teardown: () => BerkeSky.teardown() });
