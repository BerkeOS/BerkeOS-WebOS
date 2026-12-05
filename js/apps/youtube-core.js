
const YoutubeApp = {
    root: null,
    view: 'home',
    stack: [],
    params: {},
    category: 'all',
    query: '',
    sidebarFull: null,
    player: null, playerReady: false, progressTimer: null,
    speed: 1,
    token: 0
};

function T(key, vars) { return t('yt.' + key, null, vars); }
function ytEsc(s) { return Security.escapeHtml(s); }
function ytDecode(s) {
    if (!s) return '';
    const ta = document.createElement('textarea');
    ta.innerHTML = String(s);
    return ta.value;
}
function ytSafeUrl(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
function ytLocale() { return ({ tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' })[getCurrentLang()] || 'en-US'; }
function ytDefaultRegion() { return ({ tr: 'TR', en: 'US', de: 'DE', fr: 'FR' })[getCurrentLang()] || 'US'; }

function ytCompact(n) {
    n = Number(n);
    if (!isFinite(n)) return '0';
    try { return new Intl.NumberFormat(ytLocale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n); }
    catch (e) { return String(n); }
}
function ytAgo(dateStr) {
    const ms = new Date(dateStr).getTime();
    if (!ms) return '';
    const diff = (Date.now() - ms) / 1000;
    const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    try {
        const rtf = new Intl.RelativeTimeFormat(ytLocale(), { numeric: 'auto' });
        for (const [u, s] of units) if (diff >= s) return rtf.format(-Math.floor(diff / s), u);
        return rtf.format(0, 'second');
    } catch (e) { return new Date(ms).toLocaleDateString(); }
}
function ytDuration(iso) {
    if (!iso) return '';
    const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    if (!m) return '';
    const h = (+m[1] || 0) * 24 + (+m[2] || 0), mi = +m[3] || 0, s = +m[4] || 0;
    const p = n => String(n).padStart(2, '0');
    return h ? `${h}:${p(mi)}:${p(s)}` : `${mi}:${p(s)}`;
}
function ytSeconds(iso) {
    const m = (iso || '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    return m ? ((+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0)) : 0;
}

const YT_ICONS = {
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    tv: '<rect width="20" height="15" x="2" y="7" rx="2"/><polyline points="17 2 12 7 7 2"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    list: '<path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/><path d="m16 12 5 3-5 3v-6z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    up: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
    down: '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    game: '<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="4"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>',
    radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    dotsv: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
    dotsh: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    play: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.4-.15-.77-.4-1.04-.23-.27-.4-.64-.4-1.04 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.48-9-10-9z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    arrowup: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    arrowdown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>'
};
function ytIcon(name, cls) {
    return `<svg class="yt-ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${YT_ICONS[name] || ''}</svg>`;
}

const YT_DATA_KEY = 'berkeos_youtube_data';
const YT_CACHE_KEY = 'berkeos_youtube_cache';
const YT_OLD_HISTORY_KEY = 'berkeos_youtube_history';

const YtStore = {
    _d: null, _user: null,
    _k(base) { return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(base) : base; },
    _blank() {
        return { likes: {}, dislikes: {}, subs: {}, saved: [], later: [], searches: [], watch: [], comments: {},
                 notifs: [], meta: {}, theme: 'dark', region: '', lastSubCheck: 0 };
    },
    get() {
        const u = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
        if (this._d && this._user === u) return this._d;
        let d = this._blank();
        try { d = Object.assign(d, JSON.parse(localStorage.getItem(this._k(YT_DATA_KEY)) || '{}')); } catch (e) {}
        if (!d.watch.length) {
            try {
                const old = JSON.parse(localStorage.getItem(YT_OLD_HISTORY_KEY) || '[]');
                old.forEach(o => {
                    if (!o || !o.id) return;
                    d.watch.push({ videoId: o.id, watchedAt: o.watchedAt || new Date().toISOString(), progress: 0, position: 0 });
                    d.meta[o.id] = { title: o.title || '', channel: o.channel || '', thumb: o.thumbnail || '' };
                });
            } catch (e) {}
        }
        this._d = d; this._user = u;
        return d;
    },
    save() {
        try { localStorage.setItem(this._k(YT_DATA_KEY), JSON.stringify(this._d)); }
        catch (e) { this._prune(); try { localStorage.setItem(this._k(YT_DATA_KEY), JSON.stringify(this._d)); } catch (e2) {} }
    },
    _prune() {
        const d = this._d, keep = new Set([...Object.keys(d.likes), ...d.saved, ...d.later, ...d.watch.map(w => w.videoId)]);
        Object.keys(d.meta).forEach(k => { if (!keep.has(k)) delete d.meta[k]; });
        try { localStorage.removeItem(this._k(YT_CACHE_KEY)); } catch (e) {}
    },
    region() { return this.get().region || ytDefaultRegion(); },
    remember(v) {
        if (!v || !v.id) return;
        const d = this.get();
        d.meta[v.id] = { title: v.title, channel: v.channel, channelId: v.channelId || '', thumb: v.thumb || '', duration: v.duration || '', published: v.published || '', views: v.views || 0 };
        const ids = Object.keys(d.meta);
        if (ids.length > 400) {
            const keep = new Set([...Object.keys(d.likes), ...d.saved, ...d.later, ...d.watch.map(w => w.videoId)]);
            ids.filter(i => !keep.has(i)).slice(0, ids.length - 350).forEach(i => delete d.meta[i]);
        }
    },
    metaVideo(id) {
        const m = this.get().meta[id];
        if (!m) return { id, title: id, channel: '', channelId: '', thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, duration: '', published: '', views: 0 };
        return { id, title: m.title, channel: m.channel, channelId: m.channelId || '', thumb: m.thumb || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, duration: m.duration || '', published: m.published || '', views: m.views || 0 };
    },
    clearAll() {
        const t0 = this.get().theme, r0 = this.get().region;
        this._d = Object.assign(this._blank(), { theme: t0, region: r0 });
        this.save();
        try { localStorage.removeItem(this._k(YT_CACHE_KEY)); } catch (e) {}
        YtApi.mem.clear();
    },
    notify(text, icon, videoId) {
        const d = this.get();
        d.notifs.unshift({ id: Date.now() + Math.random(), text, icon: icon || 'bell', time: new Date().toISOString(), read: false, videoId: videoId || '' });
        d.notifs = d.notifs.slice(0, 30);
        this.save();
    }
};

const YtCache = {
    get(key) {
        try {
            const all = JSON.parse(localStorage.getItem(YtStore._k(YT_CACHE_KEY)) || '{}');
            const o = all[key];
            if (!o) return null;
            if (Date.now() - o.t > o.ttl) { delete all[key]; localStorage.setItem(YtStore._k(YT_CACHE_KEY), JSON.stringify(all)); return null; }
            return o.d;
        } catch (e) { return null; }
    },
    set(key, data, ttl) {
        try {
            const k = YtStore._k(YT_CACHE_KEY);
            const all = JSON.parse(localStorage.getItem(k) || '{}');
            all[key] = { t: Date.now(), ttl, d: data };
            const keys = Object.keys(all);
            if (keys.length > 30) keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - 30).forEach(x => delete all[x]);
            localStorage.setItem(k, JSON.stringify(all));
        } catch (e) { try { localStorage.removeItem(YtStore._k(YT_CACHE_KEY)); } catch (e2) {} }
    }
};

class YtError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
}
const YtApi = {
    mem: new Map(),
    async call(endpoint, params, opts) {
        opts = opts || {};
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('youtube')) throw new YtError('blocked');
        const key = YoutubeApiKeyManager.getActive();
        if (!key) throw new YtError('nokey');
        const ck = endpoint + '?' + new URLSearchParams(params).toString();
        const ttl = opts.ttl === undefined ? 600000 : opts.ttl;
        const hit = this.mem.get(ck);
        if (hit && Date.now() - hit.t < ttl) return hit.d;
        if (opts.persist) { const p = YtCache.get(ck); if (p) { this.mem.set(ck, { t: Date.now(), d: p }); return p; } }
        let res;
        try {
            res = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${new URLSearchParams({ ...params, key })}`);
        } catch (e) { throw new YtError('network', e.message); }
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            const reason = err.error?.errors?.[0]?.reason || '';
            if (res.status === 403 && /quota|rateLimit/i.test(reason)) {
                showNotification(t('youtube.quota_title', '❌ Günlük Kota Doldu'), t('youtube.quota_msg'), '❌');
                throw new YtError('quota');
            }
            throw new YtError('api', err.error?.message || ('HTTP ' + res.status));
        }
        const data = await res.json();
        this.mem.set(ck, { t: Date.now(), d: data });
        if (opts.persist) YtCache.set(ck, data, opts.persist);
        return data;
    }
};

function ytNorm(item) {
    const sn = item.snippet || {}, st = item.statistics || {}, cd = item.contentDetails || {};
    const id = (typeof item.id === 'string') ? item.id : (item.id?.videoId || cd.videoId || sn.resourceId?.videoId || '');
    const th = sn.thumbnails || {};
    return {
        id, title: ytDecode(sn.title), channel: ytDecode(sn.channelTitle || sn.videoOwnerChannelTitle), channelId: sn.channelId || sn.videoOwnerChannelId || '',
        thumb: ytSafeUrl((th.medium || th.high || th.default || {}).url) || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        duration: cd.duration || '', views: st.viewCount != null ? +st.viewCount : null, likes: st.likeCount != null ? +st.likeCount : null,
        commentCount: st.commentCount != null ? +st.commentCount : null, published: sn.publishedAt || '', desc: sn.description || '',
        live: sn.liveBroadcastContent === 'live'
    };
}
async function ytVideosByIds(ids) {
    ids = ids.filter(Boolean);
    const out = {};
    for (let i = 0; i < ids.length; i += 50) {
        const data = await YtApi.call('videos', { part: 'snippet,contentDetails,statistics', id: ids.slice(i, i + 50).join(',') });
        (data.items || []).forEach(v => { out[v.id] = ytNorm(v); });
    }
    return ids.map(id => out[id]).filter(Boolean);
}

function ytErrorHtml(e) {
    const code = e && e.code;
    let title = T('err_api'), msg = (e && e.message) || '', action = '';
    if (code === 'nokey') { title = T('no_key_title'); msg = T('no_key_msg'); action = `<button class="yt-btn" data-act="go-settings">${ytEsc(T('add_key'))}</button>`; }
    else if (code === 'blocked') { title = t('youtube.blocked_title', '🛡️ Engellendi'); msg = t('youtube.blocked_msg'); }
    else if (code === 'quota') { title = t('youtube.quota_short'); msg = t('youtube.quota_msg'); }
    else if (code === 'network') { title = T('err_network'); }
    return `<div class="yt-error">${ytIcon('alert')}<div><b>${ytEsc(title)}</b>${ytEsc(msg)}${action ? '<br>' + action : ''}</div></div>`;
}
