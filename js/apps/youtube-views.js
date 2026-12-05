
const YT_CATS = [
    { id: 'all' }, { id: 'music', chart: '10' }, { id: 'gaming', chart: '20' }, { id: 'sports', chart: '17' },
    { id: 'news', chart: '25' }, { id: 'film', chart: '1' }, { id: 'live', search: { eventType: 'live' } }, { id: 'new', search: { order: 'date' } }
];
const YT_SIDE_EXPLORE = [['music', 'music'], ['gaming', 'game'], ['sports', 'trophy'], ['news', 'news'], ['live', 'radio']];

function ytAvatarHtml(name, url, color, chId) {
    const ini = ytEsc((name || '?').trim().charAt(0).toUpperCase());
    const bg = color || ytColor(name);
    url = url || (chId ? YtAv.get(chId) : '');
    return url ? `<span class="yt-ch-av" style="background:${bg}"><img src="${ytEsc(ytSafeUrl(url))}" alt="" loading="lazy"></span>`
               : `<span class="yt-ch-av" style="background:${bg}"${chId ? ` data-chid="${ytEsc(chId)}"` : ''}>${ini}</span>`;
}
const YtAv = {
    KEY: 'berkeos_yt_chav', map: null, busy: false, t: null, fail: new Set(),
    load() { if (!this.map) { try { this.map = JSON.parse(localStorage.getItem(this.KEY) || '{}') || {}; } catch (e) { this.map = {}; } } return this.map; },
    save() {
        const k = Object.keys(this.map); if (k.length > 800) k.slice(0, k.length - 800).forEach(x => delete this.map[x]);
        try { localStorage.setItem(this.KEY, JSON.stringify(this.map)); } catch (e) {}
    },
    get(id) { return this.load()[id] || ''; },
    paint(root) {
        root.querySelectorAll('.yt-ch-av[data-chid]:not([data-av])').forEach(el => {
            const u = this.get(el.dataset.chid); if (!u) return;
            el.dataset.av = '1'; el.innerHTML = `<img src="${ytEsc(ytSafeUrl(u))}" alt="" loading="lazy">`;
        });
    },
    async hydrate(root) {
        this.paint(root);
        const map = this.load();
        const need = [...new Set([...root.querySelectorAll('.yt-ch-av[data-chid]:not([data-av])')].map(e => e.dataset.chid))].filter(id => id && !(id in map) && !this.fail.has(id));
        if (!need.length || this.busy) return;
        this.busy = true;
        try {
            for (let i = 0; i < need.length; i += 50) {
                const part = need.slice(i, i + 50);
                const r = await YtApi.call('channels', { part: 'snippet', id: part.join(','), maxResults: 50 }, { ttl: 3600000 });
                (r.items || []).forEach(c => { map[c.id] = ytSafeUrl(((c.snippet || {}).thumbnails || {}).default?.url || ''); });
                part.forEach(id => { if (!(id in map)) map[id] = ''; });
            }
            this.save();
        } catch (e) { need.forEach(id => this.fail.add(id)); }
        this.busy = false;
        this.paint(root);
    },
    watch(root) {
        const run = () => { clearTimeout(this.t); this.t = setTimeout(() => { if (root.isConnected) this.hydrate(root); }, 200); };
        try { new MutationObserver(run).observe(root, { childList: true, subtree: true }); } catch (e) {}
        run();
    }
};
function ytChannelAvatarKey() { let p = ''; try { p = SystemUsers.prefix(); } catch (e) {} return p + 'berkeos_yt_own_avatar'; }
function ytChannelAvatar() {
    try { const v = localStorage.getItem(ytChannelAvatarKey()) || ''; return (typeof AvatarUtil !== 'undefined' && AvatarUtil.safeUrl(v)) ? v : ''; } catch (e) { return ''; }
}
function ytOwnAvatar(name, cls) {
    const a = ytChannelAvatar() || ytAccount().avatar, U = (typeof AvatarUtil !== 'undefined') ? AvatarUtil : null;
    if (U && U.safeUrl(a)) return U.html(a, cls);
    const bg = ytColor(name);
    if (U && U.isEmoji(a)) return `<span class="${cls}" style="background:${bg}">${ytEsc(a)}</span>`;
    return `<span class="${cls}" style="background:${bg}">${ytEsc((name || '?').trim().charAt(0).toUpperCase())}</span>`;
}
function ytColor(s) {
    let h = 0; s = String(s || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return `hsl(${h},45%,42%)`;
}
function ytAccount() {
    let u = null;
    try { u = SystemUsers.activeUser(); } catch (e) {}
    const name = u ? u.name : 'User';
    return { name, display: (u && u.displayName) ? u.displayName : name, role: (u && u.role) || '', avatar: u ? u.avatar : '' };
}
function ytUserInitial() { return ytAccount().name.charAt(0).toUpperCase(); }
function ytUserAvatarHtml() {
    const a = ytAccount();
    return (typeof AvatarUtil !== 'undefined') ? AvatarUtil.html(a.avatar, 'yt-av') : ytEsc(ytUserInitial());
}

function ytCardHtml(v, opts) {
    opts = opts || {};
    const w = YtStore.get().watch.find(x => x.videoId === v.id);
    const prog = (w && w.progress > 1) ? `<div class="yt-prog"><i style="width:${Math.min(100, w.progress)}%"></i></div>` : '';
    const dur = v.live ? `<span class="yt-live-badge">${ytEsc(T('live'))}</span>` : (v.duration ? `<span class="yt-dur">${ytEsc(ytDuration(v.duration))}</span>` : '');
    const meta = [v.views != null ? T('views', { n: ytCompact(v.views) }) : '', v.published ? ytAgo(v.published) : ''].filter(Boolean).join(' · ');
    return `<div class="yt-card" data-act="open-video" data-id="${ytEsc(v.id)}">
        <div class="yt-thumb"><img src="${ytEsc(v.thumb)}" alt="" loading="lazy">${dur}${prog}</div>
        <div class="yt-info">
            <span data-act="open-channel" data-ch="${ytEsc(v.channelId)}">${ytAvatarHtml(v.channel, '', '', v.channelId)}</span>
            <div class="yt-vtext">
                <div class="yt-vtitle" title="${ytEsc(v.title)}">${ytEsc(v.title)}</div>
                <button class="yt-more" data-act="card-menu" data-id="${ytEsc(v.id)}" data-list="${ytEsc(opts.list || '')}" aria-label="${ytEsc(T('more'))}">${ytIcon('dotsv')}</button>
                <div class="yt-vmeta"><span class="yt-chname" data-act="open-channel" data-ch="${ytEsc(v.channelId)}">${ytEsc(v.channel)}</span><br>${ytEsc(meta)}</div>
            </div>
        </div></div>`;
}
function ytSkeletons(n) {
    return Array.from({ length: n }, () => `<div class="yt-card"><div class="yt-thumb yt-skel"></div><div class="yt-info"><span class="yt-ch-av yt-skel"></span><div style="flex:1"><div class="yt-skel" style="height:14px;border-radius:4px;margin-bottom:8px"></div><div class="yt-skel" style="height:12px;width:60%;border-radius:4px"></div></div></div></div>`).join('');
}
function ytGridHtml(videos, opts) {
    videos.forEach(v => YtStore.remember(v));
    return videos.map(v => ytCardHtml(v, opts)).join('');
}

YoutubeApp.shell = function () {
    const d = YtStore.get();
    const R = this.root;
    R.className = 'yt-app' + (d.theme === 'light' ? ' yt-light' : '');
    R.innerHTML = `
    <header class="yt-header">
        <div class="yt-hl">
            <button class="yt-icon-btn" id="yt-back" data-act="back" hidden aria-label="${ytEsc(t('common.back', 'Geri'))}">${ytIcon('left')}</button>
            <button class="yt-icon-btn" data-act="menu" aria-label="Menu">${ytIcon('menu')}</button>
            <div class="yt-logo" data-act="go-home" title="YouTube">
                <svg viewBox="0 0 28 20"><path d="M27.97 3.24a3.5 3.5 0 0 0-2.46-2.47C23.36.25 14.28.25 14.28.25s-9.08 0-11.23.52A3.5 3.5 0 0 0 .59 3.24C.07 5.4.07 9.9.07 9.9s0 4.5.52 6.66a3.5 3.5 0 0 0 2.46 2.47c2.15.52 11.23.52 11.23.52s9.08 0 11.23-.52a3.5 3.5 0 0 0 2.46-2.47c.52-2.16.52-6.66.52-6.66s0-4.5-.52-6.66z"/><path d="M11.4 14.13L18.9 9.9l-7.5-4.23v8.46z"/></svg>
                <span class="yt-country">${ytEsc(YtStore.region())}</span>
            </div>
        </div>
        <div class="yt-hc">
            <div class="yt-search-wrap">
                <div class="yt-search">
                    <input type="text" id="yt-q" placeholder="${ytEsc(T('search_ph'))}" autocomplete="off" spellcheck="false">
                    <button data-act="do-search" aria-label="${ytEsc(T('search'))}">${ytIcon('search')}</button>
                </div>
                <div class="yt-sugg" id="yt-sugg"></div>
            </div>
            <button class="yt-mic" id="yt-mic" data-act="voice" title="${ytEsc(T('voice'))}" aria-label="${ytEsc(T('voice'))}">${ytIcon('mic')}</button>
        </div>
        <div class="yt-hr">
            <button class="yt-icon-btn" data-act="notifs" aria-label="${ytEsc(T('notifs'))}">${ytIcon('bell')}<span class="yt-dot" id="yt-dot"></span></button>
            <button class="yt-icon-btn" id="yt-theme-btn" data-act="theme" aria-label="${ytEsc(T('theme'))}"></button>
            <button class="yt-icon-btn" data-act="go-settings" aria-label="${ytEsc(T('settings'))}">${ytIcon('settings')}</button>
            <div class="yt-avatar" data-act="acct" title="${ytEsc(ytAccount().display)}">${ytUserAvatarHtml()}</div>
        </div>
    </header>
    <div class="yt-notifs" id="yt-notifs"></div>
    <div class="yt-notifs yt-acct" id="yt-acct"></div>
    <div class="yt-body">
        <aside class="yt-aside" id="yt-aside"></aside>
        <div class="yt-scrim" data-act="menu"></div>
        <main class="yt-main" id="yt-main"></main>
    </div>`;
    this.renderThemeBtn();
    this.renderNotifs();
    const mic = R.querySelector('#yt-mic');
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) mic.hidden = true;
};

YoutubeApp.renderAcct = function () {
    const box = this.root.querySelector('#yt-acct'); if (!box) return;
    const a = ytAccount(), d = YtStore.get();
    box.innerHTML = `<div class="yt-acct-head"><div class="yt-avatar yt-avatar-lg">${ytUserAvatarHtml()}</div><div><b>${ytEsc(a.display)}</b><small>@${ytEsc(a.name)}${a.role ? ' · ' + ytEsc(a.role) : ''}</small></div></div>
        <div class="yt-acct-stats"><span><b>${d.watch.length}</b>${ytEsc(T('history'))}</span><span><b>${Object.keys(d.likes).length}</b>${ytEsc(T('liked'))}</span><span><b>${Object.keys(d.subs).length}</b>${ytEsc(T('subscriptions'))}</span></div>
        <p class="yt-acct-note">${ytEsc(T('acct_note', { name: a.display }))}</p>
        <button class="yt-popbtn" data-act="acct-switch">${ytIcon('user')}${ytEsc(T('switch_account'))}</button>
        <button class="yt-popbtn" data-act="go-settings">${ytIcon('settings')}${ytEsc(T('settings'))}</button>`;
};
YoutubeApp.renderThemeBtn = function () {
    const b = this.root.querySelector('#yt-theme-btn');
    if (b) b.innerHTML = ytIcon(this.root.classList.contains('yt-light') ? 'sun' : 'moon');
};

YoutubeApp.renderSidebar = function () {
    const aside = this.root.querySelector('#yt-aside');
    if (!aside) return;
    const v = this.view, p = this.params, d = YtStore.get();
    const act = (name) => (v === name ? ' yt-active' : '');
    const listAct = (k) => (v === 'list' && p.kind === k ? ' yt-active' : '');
    const item = (a, ic, label, cls, extra) => `<button class="yt-side-item${cls || ''}" data-act="${a}" ${extra || ''}>${ytIcon(ic)}<span>${ytEsc(label)}</span></button>`;
    const subs = Object.entries(d.subs).slice(0, 10);
    aside.innerHTML =
        item('go-home', 'home', T('home'), (v === 'home' && this.category === 'all') ? ' yt-active' : '') +
        item('go-shorts', 'zap', 'Shorts', (v === 'shorts' || v === 'shortsview') ? ' yt-active' : '') +
        item('go-list', 'tv', T('subscriptions'), listAct('subs'), 'data-kind="subs"') +
        `<div class="yt-divider"></div><div class="yt-side-title">${ytEsc(T('you'))}</div>` +
        item('go-list', 'history', T('history'), listAct('history'), 'data-kind="history"') +
        item('go-list', 'list', T('playlists'), listAct('hub'), 'data-kind="hub"') +
        item('go-list', 'clock', T('watch_later'), listAct('later'), 'data-kind="later"') +
        item('go-list', 'up', T('liked'), listAct('liked'), 'data-kind="liked"') +
        item('go-list', 'bookmark', T('saved'), listAct('saved'), 'data-kind="saved"') +
        (subs.length ? `<div class="yt-divider"></div><div class="yt-side-title">${ytEsc(T('subscriptions'))}</div>` +
            subs.map(([id, s]) => `<button class="yt-side-item yt-side-sub" data-act="open-channel" data-ch="${ytEsc(id)}"><span class="yt-ch-mini" style="background:${ytColor(s.title)}">${ytEsc((s.title || '?').charAt(0).toUpperCase())}</span><span>${ytEsc(s.title)}</span></button>`).join('') : '') +
        `<div class="yt-divider"></div><div class="yt-side-title">${ytEsc(T('explore'))}</div>` +
        YT_SIDE_EXPLORE.map(([c, ic]) => item('go-cat', ic, T('cat_' + c), (v === 'home' && this.category === c) ? ' yt-active' : '', `data-cat="${c}"`)).join('') +
        `<div class="yt-divider"></div>` + item('go-settings', 'settings', T('settings'), act('settings'));
};

YoutubeApp.layoutSize = function () {
    const R = this.root; if (!R) return;
    const w = R.clientWidth;
    const size = w >= 1300 ? 'xl' : w >= 1000 ? 'lg' : w >= 700 ? 'md' : 'sm';
    R.dataset.size = size;
    const mini = size === 'sm' ? false : (this.sidebarFull === null ? size !== 'xl' : !this.sidebarFull);
    R.classList.toggle('yt-mini', mini);
    if (size !== 'sm') R.classList.remove('yt-drawer');
};

YoutubeApp.go = function (view, params, noPush) {
    this.token++;
    if (!noPush) this.stack.push({ view: this.view, params: this.params, category: this.category, query: this.query });
    if (this.stack.length > 40) this.stack.shift();
    if (view !== 'watch' && view !== 'shortsview') this.stopPlayer();
    this.view = view; this.params = params || {};
    this.root.classList.remove('yt-drawer');
    this.root.querySelector('#yt-notifs').classList.remove('yt-open');
    this.root.querySelector('#yt-acct').classList.remove('yt-open');
    this.render();
};
YoutubeApp.back = function () {
    const prev = this.stack.pop();
    if (!prev) return;
    this.category = prev.category; this.query = prev.query;
    this.go(prev.view, prev.params, true);
};
YoutubeApp.render = function () {
    const main = this.root.querySelector('#yt-main');
    main.scrollTop = 0;
    this.root.querySelector('#yt-back').hidden = !this.stack.length;
    this.renderSidebar();
    const fn = this['view_' + this.view];
    if (fn) fn.call(this, main, this.token);
    const q = this.root.querySelector('#yt-q');
    if (q && this.view !== 'search' && document.activeElement !== q) q.value = '';
};

YoutubeApp.toast = function (msg) {
    const old = this.root.querySelector('.yt-toast'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'yt-toast'; el.textContent = msg;
    this.root.appendChild(el); setTimeout(() => el.remove(), 2200);
};

YoutubeApp.view_home = function (main, tok) {
    const chips = YT_CATS.map(c => `<button class="yt-chip${this.category === c.id ? ' yt-active' : ''}" data-act="go-cat" data-cat="${c.id}">${ytEsc(T('cat_' + c.id))}</button>`).join('');
    const d = YtStore.get();
    const cont = d.watch.filter(w => w.progress > 3 && w.progress < 95).slice(0, 4).map(w => YtStore.metaVideo(w.videoId));
    main.innerHTML = `<div class="yt-page"><div class="yt-chips">${chips}</div>
        ${YoutubeApiKeyManager.getActive() ? '' : `<div class="yt-warn">${ytIcon('alert')}<div><h3>${ytEsc(T('no_key_title'))}</h3><p>${ytEsc(T('no_key_msg'))}</p><button class="yt-btn" data-act="go-settings">${ytEsc(T('add_key'))}</button></div></div>`}
        ${cont.length && this.category === 'all' ? `<div class="yt-sec-head"><h2>${ytIcon('play')} ${ytEsc(T('continue'))}</h2><button data-act="go-list" data-kind="history">${ytEsc(T('see_all'))}</button></div><div class="yt-grid" style="padding-bottom:12px">${ytGridHtml(cont)}</div>` : ''}
        <div class="yt-sec-head"><h2>${ytIcon('trend')} ${ytEsc(this.category === 'all' ? T('recommended') : T('cat_' + this.category))}</h2></div>
        <div class="yt-grid" id="yt-feed">${ytSkeletons(12)}</div></div>`;
    this.loadFeed(tok);
};
YoutubeApp.loadFeed = async function (tok) {
    const feed = this.root.querySelector('#yt-feed'); if (!feed) return;
    const cat = YT_CATS.find(c => c.id === this.category) || YT_CATS[0];
    const reg = YtStore.region();
    try {
        let vids = [];
        if (cat.search) {
            const sp = { part: 'snippet', type: 'video', maxResults: '24', regionCode: reg, relevanceLanguage: getCurrentLang(), ...cat.search };
            const r = await YtApi.call('search', sp, { ttl: 1800000 });
            vids = await ytVideosByIds((r.items || []).map(i => i.id.videoId));
        } else {
            const p = { part: 'snippet,contentDetails,statistics', chart: 'mostPopular', maxResults: '24', regionCode: reg };
            if (cat.chart) p.videoCategoryId = cat.chart;
            try { vids = ((await YtApi.call('videos', p, { ttl: 1800000 })).items || []).map(ytNorm); }
            catch (e) {
                if (e.code !== 'api' || !cat.chart) throw e;
                const r = await YtApi.call('search', { part: 'snippet', type: 'video', maxResults: '24', q: T('cat_' + cat.id), regionCode: reg, videoCategoryId: cat.chart }, { ttl: 1800000 });
                vids = await ytVideosByIds((r.items || []).map(i => i.id.videoId));
            }
        }
        if (tok !== this.token) return;
        feed.innerHTML = vids.length ? ytGridHtml(vids) : `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2></div>`;
    } catch (e) { if (tok === this.token) feed.outerHTML = ytErrorHtml(e); }
};

YoutubeApp.search = function (q) {
    q = (q || '').trim();
    if (!q) { this.category = 'all'; this.go('home'); return; }
    const d = YtStore.get();
    d.searches = [q, ...d.searches.filter(x => x !== q)].slice(0, 20);
    YtStore.save();
    this.query = q;
    this.root.querySelector('#yt-sugg').classList.remove('yt-open');
    this.go('search', { q });
};
YoutubeApp.view_search = function (main, tok) {
    const q = this.params.q;
    this.root.querySelector('#yt-q').value = q;
    main.innerHTML = `<div class="yt-page yt-list"><div class="yt-sec-head"><h2>${ytIcon('search')} ${ytEsc(q)}</h2></div>
        <div class="yt-grid" id="yt-res">${ytSkeletons(12)}</div><div class="yt-more-row" id="yt-res-more"></div></div>`;
    this.params.token = ''; this.params.count = 0;
    this.loadSearch(tok, true);
};
YoutubeApp.loadSearch = async function (tok, first) {
    const res = this.root.querySelector('#yt-res'), more = this.root.querySelector('#yt-res-more');
    if (!res) return;
    try {
        const sp = { part: 'snippet', type: 'video', q: this.params.q, maxResults: '24', regionCode: YtStore.region(), relevanceLanguage: getCurrentLang() };
        if (this.params.token) sp.pageToken = this.params.token;
        const r = await YtApi.call('search', sp, { ttl: 900000 });
        const vids = await ytVideosByIds((r.items || []).map(i => i.id.videoId));
        if (tok !== this.token) return;
        if (first) res.innerHTML = '';
        res.insertAdjacentHTML('beforeend', ytGridHtml(vids));
        this.params.count += vids.length;
        this.params.token = r.nextPageToken || '';
        if (!this.params.count) res.innerHTML = `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2><p>${ytEsc(T('try_other'))}</p></div>`;
        more.innerHTML = this.params.token ? `<button class="yt-btn2" data-act="more-search">${ytEsc(T('load_more'))}</button>` : '';
    } catch (e) { if (tok === this.token) { res.outerHTML = ytErrorHtml(e); more.innerHTML = ''; } }
};

YoutubeApp.suggest = function () {
    const box = this.root.querySelector('#yt-sugg'), q = this.root.querySelector('#yt-q').value.trim().toLowerCase();
    const list = YtStore.get().searches.filter(s => !q || s.toLowerCase().includes(q)).slice(0, 8);
    if (!list.length) { box.classList.remove('yt-open'); return; }
    box.innerHTML = list.map(s => `<div class="yt-sugg-item" data-act="pick-sugg" data-q="${ytEsc(s)}">${ytIcon('history')}<span>${ytEsc(s)}</span><button data-act="del-sugg" data-q="${ytEsc(s)}" aria-label="${ytEsc(T('remove'))}">${ytIcon('x')}</button></div>`).join('');
    box.classList.add('yt-open');
};

YoutubeApp.view_shorts = function (main, tok) {
    main.innerHTML = `<div class="yt-page yt-shorts"><h2>${ytIcon('zap')} Shorts</h2><div class="yt-shorts-grid" id="yt-sgrid">${'<div class="yt-short yt-skel"></div>'.repeat(10)}</div></div>`;
    this.loadShorts(tok);
};
YoutubeApp.loadShorts = async function (tok) {
    const grid = this.root.querySelector('#yt-sgrid');
    try {
        const r = await YtApi.call('search', { part: 'snippet', q: '#shorts', type: 'video', videoDuration: 'short', maxResults: '30', regionCode: YtStore.region(), relevanceLanguage: getCurrentLang() }, { ttl: 1800000 });
        let vids = (await ytVideosByIds((r.items || []).map(i => i.id.videoId))).filter(v => ytSeconds(v.duration) <= 62);
        if (tok !== this.token) return;
        this.shortsList = vids;
        grid.innerHTML = vids.length ? vids.map((v, i) => `<div class="yt-short" data-act="open-short" data-i="${i}"><img src="${ytEsc(v.thumb)}" alt="" loading="lazy"><span class="yt-sviews">${ytEsc(T('views', { n: ytCompact(v.views || 0) }))}</span><div class="yt-stitle">${ytEsc(v.title)}</div></div>`).join('')
            : `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2></div>`;
    } catch (e) { if (tok === this.token) grid.outerHTML = ytErrorHtml(e); }
};

YoutubeApp.view_list = function (main, tok) {
    const kind = this.params.kind, d = YtStore.get();
    const titles = { history: ['history', T('history')], liked: ['up', T('liked')], saved: ['bookmark', T('saved')], later: ['clock', T('watch_later')], hub: ['list', T('playlists')], subs: ['tv', T('subscriptions')] };
    const [ic, title] = titles[kind] || titles.hub;
    if (kind === 'hub') {
        const rows = [['history', 'history', d.watch.length], ['liked', 'up', Object.keys(d.likes).length], ['saved', 'bookmark', d.saved.length], ['later', 'clock', d.later.length]];
        main.innerHTML = `<div class="yt-page yt-list"><div class="yt-sec-head"><h2>${ytIcon(ic)} ${ytEsc(title)}</h2></div><div class="yt-hub">` +
            rows.map(([k, i, n]) => `<button class="yt-hub-card" data-act="go-list" data-kind="${k}"><div class="yt-row">${ytIcon(i)}${ytEsc(titles[k][1])}</div><small>${ytEsc(T('n_videos', { n }))}</small></button>`).join('') + `</div></div>`;
        return;
    }
    if (kind === 'subs') { this.viewSubs(main, tok); return; }
    const ids = kind === 'history' ? d.watch.map(w => w.videoId) : kind === 'liked' ? Object.keys(d.likes).reverse() : kind === 'saved' ? [...d.saved].reverse() : [...d.later].reverse();
    main.innerHTML = `<div class="yt-page yt-list"><div class="yt-sec-head"><h2>${ytIcon(ic)} ${ytEsc(title)}</h2>${ids.length ? `<button data-act="clear-list" data-kind="${kind}">${ytEsc(T('clear_list'))}</button>` : ''}</div>
        ${ids.length ? `<div class="yt-grid">${ytGridHtml(ids.slice(0, 100).map(id => YtStore.metaVideo(id)), { list: kind })}</div>` : `<div class="yt-empty">${ytIcon(ic)}<h2>${ytEsc(T('empty_' + kind))}</h2></div>`}</div>`;
};
YoutubeApp.viewSubs = async function (main, tok) {
    const d = YtStore.get(), ids = Object.keys(d.subs);
    main.innerHTML = `<div class="yt-page yt-list"><div class="yt-sec-head"><h2>${ytIcon('tv')} ${ytEsc(T('subscriptions'))}</h2></div>` +
        (ids.length ? `<div class="yt-subs-row">${ids.map(id => `<button data-act="open-channel" data-ch="${ytEsc(id)}">${ytAvatarHtml(d.subs[id].title, '', '', id)}<span>${ytEsc(d.subs[id].title)}</span></button>`).join('')}</div><div class="yt-grid" id="yt-subfeed">${ytSkeletons(8)}</div>`
            : `<div class="yt-empty">${ytIcon('tv')}<h2>${ytEsc(T('empty_subs'))}</h2><p>${ytEsc(T('empty_subs_hint'))}</p></div>`) + `</div>`;
    if (!ids.length) return;
    const grid = main.querySelector('#yt-subfeed');
    try {
        let all = [];
        for (const id of ids.slice(0, 25)) {
            const up = await this.uploadsOf(id);
            if (!up) continue;
            const r = await YtApi.call('playlistItems', { part: 'snippet,contentDetails', playlistId: up, maxResults: '6' }, { ttl: 1800000 });
            all = all.concat((r.items || []).map(ytNorm));
        }
        if (tok !== this.token) return;
        all = all.filter(v => v.id).sort((a, b) => new Date(b.published) - new Date(a.published)).slice(0, 36);
        const full = await ytVideosByIds(all.map(v => v.id));
        if (tok !== this.token) return;
        grid.innerHTML = full.length ? ytGridHtml(full) : `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2></div>`;
    } catch (e) { if (tok === this.token) grid.outerHTML = ytErrorHtml(e); }
};
YoutubeApp.uploadsOf = async function (channelId) {
    const r = await YtApi.call('channels', { part: 'contentDetails', id: channelId }, { ttl: 86400000, persist: 86400000 });
    return r.items?.[0]?.contentDetails?.relatedPlaylists?.uploads || '';
};

YoutubeApp.view_channel = function (main, tok) {
    main.innerHTML = `<div class="yt-page"><div class="yt-banner"></div><div class="yt-chead"><div class="yt-avatar-xl yt-skel"></div><div class="yt-chinfo-block"><h1>…</h1></div></div></div>`;
    this.loadChannel(main, tok);
};
YoutubeApp.loadChannel = async function (main, tok) {
    const id = this.params.id;
    try {
        const r = await YtApi.call('channels', { part: 'snippet,statistics,brandingSettings,contentDetails', id }, { ttl: 3600000, persist: 3600000 });
        const ch = r.items?.[0];
        if (tok !== this.token) return;
        if (!ch) { main.innerHTML = `<div class="yt-empty"><h2>${ytEsc(T('channel_not_found'))}</h2></div>`; return; }
        const s = ch.snippet, st = ch.statistics || {};
        const title = ytDecode(s.title), subbed = !!YtStore.get().subs[id];
        const banner = ytSafeUrl(ch.brandingSettings?.image?.bannerExternalUrl);
        this.params.channel = { id, title, uploads: ch.contentDetails?.relatedPlaylists?.uploads || '', about: ch };
        this.params.tab = 'videos';
        main.innerHTML = `<div class="yt-page"><div class="yt-banner" ${banner ? `style="background-image:url('${ytEsc(banner)}')"` : ''}></div>
            <div class="yt-chead"><div class="yt-avatar-xl" style="${s.thumbnails?.high?.url ? '' : 'background:' + ytColor(title)}">${s.thumbnails?.high?.url ? `<img src="${ytEsc(ytSafeUrl(s.thumbnails.high.url))}" alt="">` : ytEsc(title.charAt(0).toUpperCase())}</div>
            <div class="yt-chinfo-block"><h1>${ytEsc(title)}</h1>
            <div class="yt-chstats">${ytEsc([s.customUrl, st.hiddenSubscriberCount ? '' : T('subs_n', { n: ytCompact(st.subscriberCount || 0) }), T('videos_n', { n: ytCompact(st.videoCount || 0) })].filter(Boolean).join(' · '))}</div>
            <div class="yt-chdesc">${ytEsc(s.description || '')}</div></div>
            <button class="yt-sub${subbed ? ' yt-on' : ''}" data-act="toggle-sub" data-ch="${ytEsc(id)}" data-title="${ytEsc(title)}">${ytEsc(subbed ? T('subscribed') : T('subscribe'))}</button></div>
            <div class="yt-tabs">${['videos', 'playlists', 'about'].map(k => `<button class="yt-tab${k === 'videos' ? ' yt-active' : ''}" data-act="ch-tab" data-tab="${k}">${ytEsc(T('tab_' + k))}</button>`).join('')}</div>
            <div class="yt-chpad" id="yt-chbody"></div></div>`;
        this.channelTab('videos', tok);
    } catch (e) { if (tok === this.token) main.innerHTML = ytErrorHtml(e); }
};
YoutubeApp.channelTab = async function (tab, tok) {
    const body = this.root.querySelector('#yt-chbody'), ch = this.params.channel;
    if (!body || !ch) return;
    this.root.querySelectorAll('.yt-tab').forEach(b => b.classList.toggle('yt-active', b.dataset.tab === tab));
    this.params.tab = tab; this.params.chToken = '';
    if (tab === 'about') {
        const c = ch.about, s = c.snippet, st = c.statistics || {};
        const rows = [[T('about_joined'), s.publishedAt ? new Date(s.publishedAt).toLocaleDateString(ytLocale(), { year: 'numeric', month: 'long', day: 'numeric' }) : ''], [T('about_country'), s.country || ''], [T('about_views'), st.viewCount ? new Intl.NumberFormat(ytLocale()).format(st.viewCount) : ''], [T('about_videos'), st.videoCount || '']].filter(r => r[1]);
        body.innerHTML = `<div class="yt-about"><h3>${ytEsc(T('about_desc'))}</h3><div class="yt-desc-text">${ytEsc(s.description || T('no_desc'))}</div><dl>${rows.map(r => `<dt>${ytEsc(r[0])}</dt><dd>${ytEsc(r[1])}</dd>`).join('')}<dt>${ytEsc(T('about_link'))}</dt><dd><a href="https://www.youtube.com/channel/${ytEsc(ch.id)}" target="_blank" rel="noopener noreferrer">youtube.com/channel/${ytEsc(ch.id)}</a></dd></dl></div>`;
        return;
    }
    body.innerHTML = `<div class="yt-grid" id="yt-chgrid">${ytSkeletons(8)}</div><div class="yt-more-row" id="yt-chmore"></div>`;
    await this.loadChannelItems(tab, tok || this.token, true);
};
YoutubeApp.loadChannelItems = async function (tab, tok, first) {
    const grid = this.root.querySelector('#yt-chgrid'), more = this.root.querySelector('#yt-chmore'), ch = this.params.channel;
    if (!grid) return;
    try {
        let html = '', next = '';
        if (tab === 'videos') {
            if (!ch.uploads) throw new YtError('api', T('no_uploads'));
            const p = { part: 'snippet,contentDetails', playlistId: ch.uploads, maxResults: '24' };
            if (this.params.chToken) p.pageToken = this.params.chToken;
            const r = await YtApi.call('playlistItems', p, { ttl: 900000 });
            const vids = await ytVideosByIds((r.items || []).map(i => i.contentDetails?.videoId || i.snippet?.resourceId?.videoId));
            html = ytGridHtml(vids); next = r.nextPageToken || '';
        } else {
            const p = { part: 'snippet,contentDetails', channelId: ch.id, maxResults: '24' };
            if (this.params.chToken) p.pageToken = this.params.chToken;
            const r = await YtApi.call('playlists', p, { ttl: 1800000 });
            html = (r.items || []).map(pl => `<div class="yt-card yt-pl-card" data-act="open-playlist" data-id="${ytEsc(pl.id)}" data-title="${ytEsc(ytDecode(pl.snippet.title))}"><div class="yt-thumb"><img src="${ytEsc(ytSafeUrl((pl.snippet.thumbnails?.medium || pl.snippet.thumbnails?.default || {}).url))}" alt="" loading="lazy"><div class="yt-pl-count">${ytIcon('list')}${ytEsc(T('n_videos', { n: pl.contentDetails?.itemCount || 0 }))}</div></div><div class="yt-info"><div class="yt-vtext"><div class="yt-vtitle">${ytEsc(ytDecode(pl.snippet.title))}</div></div></div></div>`).join('');
            next = r.nextPageToken || '';
        }
        if (tok !== this.token || this.params.tab !== tab) return;
        if (first) grid.innerHTML = '';
        grid.insertAdjacentHTML('beforeend', html);
        if (first && !html) grid.innerHTML = `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2></div>`;
        this.params.chToken = next;
        more.innerHTML = next ? `<button class="yt-btn2" data-act="more-channel">${ytEsc(T('load_more'))}</button>` : '';
    } catch (e) { if (tok === this.token) grid.outerHTML = ytErrorHtml(e); }
};
YoutubeApp.view_playlist = async function (main, tok) {
    main.innerHTML = `<div class="yt-page yt-list"><div class="yt-sec-head"><h2>${ytIcon('list')} ${ytEsc(this.params.title || '')}</h2></div><div class="yt-grid" id="yt-plgrid">${ytSkeletons(8)}</div></div>`;
    try {
        const r = await YtApi.call('playlistItems', { part: 'snippet,contentDetails', playlistId: this.params.id, maxResults: '50' }, { ttl: 900000 });
        const vids = await ytVideosByIds((r.items || []).map(i => i.contentDetails?.videoId));
        if (tok !== this.token) return;
        main.querySelector('#yt-plgrid').innerHTML = vids.length ? ytGridHtml(vids) : `<div class="yt-empty" style="grid-column:1/-1"><h2>${ytEsc(T('no_results'))}</h2></div>`;
    } catch (e) { if (tok === this.token) main.querySelector('#yt-plgrid').outerHTML = ytErrorHtml(e); }
};

YoutubeApp.view_settings = function (main) {
    const d = YtStore.get(), hasKey = !!YoutubeApiKeyManager.getActive(), light = d.theme === 'light';
    const regions = ['TR', 'US', 'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'BR', 'JP', 'KR', 'IN', 'CA', 'AU'];
    main.innerHTML = `<div class="yt-page"><div class="yt-settings"><h1>${ytEsc(T('settings'))}</h1><p class="yt-sdesc">${ytEsc(T('settings_desc'))}</p>
    <div class="yt-group"><h3>${ytIcon('palette')} ${ytEsc(T('appearance'))}</h3>
        <div class="yt-toggle"><div><div class="yt-lbl">${ytEsc(T('dark_mode'))}</div><div class="yt-sub-lbl">${ytEsc(T('dark_mode_desc'))}</div></div><button class="yt-switch${light ? '' : ' yt-on'}" data-act="theme" aria-label="${ytEsc(T('dark_mode'))}"></button></div>
        <div style="margin-top:10px"><div class="yt-lbl" style="margin-bottom:6px">${ytEsc(T('region'))}</div><select id="yt-region" data-act="region">${regions.map(r => `<option value="${r}"${YtStore.region() === r ? ' selected' : ''}>${r}</option>`).join('')}</select><div class="yt-sub-lbl" style="margin-top:6px">${ytEsc(T('region_desc'))}</div></div></div>
    <div class="yt-group"><h3>${ytIcon('key')} ${ytEsc(T('api_key'))}</h3><p>${ytEsc(T('api_key_desc'))}</p>
        <input type="password" id="yt-key" placeholder="AIzaSy…" autocomplete="off" value="${ytEsc(YoutubeApiKeyManager.get())}">
        <div class="yt-btnrow"><button class="yt-btn" data-act="key-save">${ytEsc(T('save_test'))}</button><button class="yt-btn2" data-act="key-clear">${ytEsc(T('clear'))}</button></div>
        <div class="yt-status" id="yt-key-status"></div>
        <p style="margin-top:12px">${ytEsc(hasKey ? T('key_saved') : T('key_missing'))}</p></div>
    <div class="yt-group"><h3>${ytIcon('info')} ${ytEsc(T('howto_title'))}</h3><p class="yt-steps">
        <b>1.</b> <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer">console.cloud.google.com</a> — ${ytEsc(T('howto_1'))}<br>
        <b>2.</b> ${ytEsc(T('howto_2'))}<br><b>3.</b> ${ytEsc(T('howto_3'))}<br><b>4.</b> ${ytEsc(T('howto_4'))}<br><b>5.</b> ${ytEsc(T('howto_5'))}<br><b>6.</b> ${ytEsc(T('howto_6'))}</p></div>
    <div class="yt-group"><h3>${ytIcon('user')} ${ytEsc(T('local_title'))}</h3><p>${ytEsc(T('local_desc'))}</p></div>
    <div class="yt-group"><h3>${ytIcon('trash')} ${ytEsc(T('clear_data'))}</h3><p>${ytEsc(T('clear_data_desc'))}</p><div class="yt-btnrow"><button class="yt-btn2" data-act="clear-all">${ytEsc(T('clear_data_btn'))}</button></div></div>
    </div></div>`;
};
