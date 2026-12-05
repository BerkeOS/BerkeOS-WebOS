
YoutubeApp._apiPromise = null;
YoutubeApp.loadPlayerApi = function () {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (this._apiPromise) return this._apiPromise;
    this._apiPromise = new Promise((resolve, reject) => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { try { if (prev) prev(); } catch (e) {} resolve(); };
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.onerror = () => { this._apiPromise = null; reject(new Error('player api')); };
        document.head.appendChild(s);
    });
    return this._apiPromise;
};
YoutubeApp.stopPlayer = function () {
    clearInterval(this.progressTimer); this.progressTimer = null;
    this.saveProgress();
    if (this.player && this.player.destroy) { try { this.player.destroy(); } catch (e) {} }
    this.player = null; this.playerReady = false; this.currentId = null;
};
YoutubeApp.mountPlayer = async function (hostId, videoId, start, tok) {
    const host = this.root.querySelector('#' + hostId);
    if (!host) return;
    if (typeof Firewall !== 'undefined' && Firewall.isBlocked('youtube')) {
        host.innerHTML = `<div class="yt-player-msg">${ytEsc(t('youtube.blocked_msg'))}</div>`; return;
    }
    try { await this.loadPlayerApi(); } catch (e) { host.innerHTML = `<div class="yt-player-msg">${ytEsc(T('err_network'))}</div>`; return; }
    if (tok !== this.token || !host.isConnected) return;
    this.stopPlayer();
    host.innerHTML = '<div id="' + hostId + '-t"></div>';
    this.currentId = videoId;
    this.player = new YT.Player(hostId + '-t', {
        host: 'https://www.youtube-nocookie.com', videoId, width: '100%', height: '100%',
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, start: start || 0, hl: getCurrentLang() },
        events: {
            onReady: (e) => { this.playerReady = true; try { e.target.setPlaybackRate(this.speed); } catch (x) {} },
            onStateChange: (e) => { if (e.data === 0 || e.data === 2) this.saveProgress(); }
        }
    });
    this.progressTimer = setInterval(() => {
        if (!this.root.isConnected) { this.stopPlayer(); return; }
        this.saveProgress();
    }, 5000);
};
YoutubeApp.saveProgress = function () {
    const p = this.player;
    if (!p || !this.playerReady || !this.currentId || !p.getCurrentTime) return;
    try {
        const pos = p.getCurrentTime(), dur = p.getDuration();
        if (!dur || !isFinite(dur)) return;
        const d = YtStore.get(), w = d.watch.find(x => x.videoId === this.currentId);
        if (!w) return;
        w.position = Math.floor(pos); w.progress = Math.min(100, Math.round(pos / dur * 100));
        if (w.progress >= 97) { w.progress = 100; w.position = 0; }
        YtStore.save();
    } catch (e) {}
};

YoutubeApp.openVideo = function (id) {
    if (!id) return;
    const d = YtStore.get();
    const w = d.watch.find(x => x.videoId === id);
    this.go('watch', { id, start: (w && w.progress > 3 && w.progress < 95) ? w.position : 0 });
};
YoutubeApp.view_watch = function (main, tok) {
    const id = this.params.id, d = YtStore.get();
    const m = YtStore.metaVideo(id);
    const old = d.watch.find(x => x.videoId === id);
    d.watch = [{ videoId: id, watchedAt: new Date().toISOString(), progress: old ? old.progress : 0, position: old ? old.position : 0 }, ...d.watch.filter(x => x.videoId !== id)].slice(0, 100);
    YtStore.save();
    main.innerHTML = `<div class="yt-page"><div class="yt-watch"><div style="min-width:0">
        <div class="yt-player" id="yt-ph"></div>
        <h1 class="yt-wtitle" id="yt-wt">${ytEsc(d.meta[id] ? m.title : T('loading'))}</h1>
        <div class="yt-wrow"><div style="display:flex;align-items:center;min-width:0"><div class="yt-chinfo" id="yt-wch" data-act="open-channel" data-ch="${ytEsc(m.channelId)}">${ytAvatarHtml(m.channel, '', '', m.channelId)}<div><b>${ytEsc(m.channel)}</b><small id="yt-wsubs"></small></div></div><button class="yt-sub" id="yt-wsub" data-act="toggle-sub" hidden></button></div>
        <div class="yt-actions" id="yt-wact"></div></div>
        <div class="yt-desc yt-collapsed" id="yt-wdesc"><strong></strong><div class="yt-desc-text"></div></div>
        <div class="yt-comments" id="yt-wcom"></div></div>
        <div class="yt-recs" id="yt-recs">${'<div class="yt-rec"><div class="yt-thumb yt-skel" style="width:168px;flex:none"></div></div>'.repeat(5)}</div></div></div>`;
    this.renderActions();
    this.mountPlayer('yt-ph', id, this.params.start, tok);
    this.loadWatchDetails(id, tok);
};
YoutubeApp.renderActions = function () {
    const box = this.root.querySelector('#yt-wact'); if (!box) return;
    const id = this.params.id, d = YtStore.get(), v = this.params.video;
    const likeN = v && v.likes != null ? ytCompact(v.likes + (d.likes[id] ? 1 : 0)) : (d.likes[id] ? '1' : '');
    box.innerHTML = `
        <button class="yt-pill${d.likes[id] ? ' yt-on' : ''}" data-act="like">${ytIcon('up')}<span>${ytEsc(likeN || T('like'))}</span></button>
        <button class="yt-pill yt-icon-only${d.dislikes[id] ? ' yt-on' : ''}" data-act="dislike" aria-label="${ytEsc(T('dislike'))}">${ytIcon('down')}</button>
        <button class="yt-pill" data-act="share">${ytIcon('share')}${ytEsc(T('share'))}</button>
        <button class="yt-pill${d.saved.includes(id) ? ' yt-on' : ''}" data-act="save">${ytIcon(d.saved.includes(id) ? 'check' : 'bookmark')}${ytEsc(d.saved.includes(id) ? T('saved_one') : T('save'))}</button>
        <button class="yt-pill" data-act="speed-menu">${ytIcon('gauge')}${ytEsc(this.speed === 1 ? T('normal') : this.speed + 'x')}</button>
        <button class="yt-pill yt-icon-only" data-act="watch-menu" aria-label="${ytEsc(T('more'))}">${ytIcon('dotsh')}</button>`;
};
YoutubeApp.loadWatchDetails = async function (id, tok) {
    try {
        const r = await YtApi.call('videos', { part: 'snippet,contentDetails,statistics', id }, { ttl: 900000 });
        const item = r.items?.[0];
        if (tok !== this.token) return;
        if (!item) { this.root.querySelector('#yt-wt').textContent = T('not_found'); return; }
        const v = ytNorm(item); this.params.video = v; YtStore.remember(v); YtStore.save();
        this.root.querySelector('#yt-wt').textContent = v.title;
        this.renderActions();
        const desc = this.root.querySelector('#yt-wdesc');
        desc.querySelector('strong').textContent = [v.views != null ? T('views', { n: new Intl.NumberFormat(ytLocale()).format(v.views) }) : '', ytAgo(v.published)].filter(Boolean).join(' · ');
        desc.querySelector('.yt-desc-text').innerHTML = this.linkify(v.desc || T('no_desc'));
        if ((v.desc || '').length > 220) desc.insertAdjacentHTML('beforeend', `<button class="yt-more-link" data-act="toggle-desc">${ytEsc(T('show_more'))}</button>`);
        else desc.classList.remove('yt-collapsed');
        this.loadChannelBox(v, tok);
        this.loadComments(id, 'relevance', tok);
        this.loadRecs(v, tok);
    } catch (e) {
        if (tok !== this.token) return;
        this.root.querySelector('#yt-wt').textContent = (e.code === 'nokey' || e.code === 'blocked' || e.code === 'quota') ? '' : T('err_api');
        this.root.querySelector('#yt-wdesc').outerHTML = ytErrorHtml(e);
        this.root.querySelector('#yt-recs').innerHTML = '';
    }
};
YoutubeApp.loadChannelBox = async function (v, tok) {
    const ch = this.root.querySelector('#yt-wch'); if (ch) ch.dataset.ch = v.channelId;
    const sb = this.root.querySelector('#yt-wsub');
    if (sb) { sb.hidden = false; sb.dataset.ch = v.channelId; sb.dataset.title = v.channel; this.paintSub(sb, v.channelId); }
    try {
        const r = await YtApi.call('channels', { part: 'snippet,statistics', id: v.channelId }, { ttl: 3600000, persist: 3600000 });
        const c = r.items?.[0];
        if (!c || tok !== this.token) return;
        if (!c.statistics.hiddenSubscriberCount) this.root.querySelector('#yt-wsubs').textContent = T('subs_n', { n: ytCompact(c.statistics.subscriberCount) });
        const av = ch.querySelector('.yt-ch-av');
        if (av && c.snippet.thumbnails?.default?.url) av.innerHTML = `<img src="${ytEsc(ytSafeUrl(c.snippet.thumbnails.default.url))}" alt="">`;
    } catch (e) {}
};
YoutubeApp.paintSub = function (btn, id) {
    const on = !!YtStore.get().subs[id];
    btn.classList.toggle('yt-on', on); btn.textContent = on ? T('subscribed') : T('subscribe');
};
YoutubeApp.linkify = function (text) {
    let h = ytEsc(text);
    h = h.replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
    h = h.replace(/(^|[\s(])((?:\d{1,2}:)?\d{1,2}:\d{2})(?=$|[\s).,])/gm, (m, pre, ts) => {
        const p = ts.split(':').map(Number), s = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
        return `${pre}<a href="#" data-act="seek" data-t="${s}">${ts}</a>`;
    });
    return h;
};

YoutubeApp.loadRecs = async function (v, tok) {
    const box = this.root.querySelector('#yt-recs');
    try {
        const up = await this.uploadsOf(v.channelId).catch(() => '');
        const kw = v.title.replace(/[|\-–—:]/g, ' ').split(/\s+/).filter(w => w.length > 2).slice(0, 4).join(' ');
        const [a, b] = await Promise.all([
            up ? YtApi.call('playlistItems', { part: 'snippet,contentDetails', playlistId: up, maxResults: '8' }, { ttl: 86400000, persist: 86400000 }).catch(() => ({ items: [] })) : { items: [] },
            kw ? YtApi.call('search', { part: 'snippet', q: kw, type: 'video', maxResults: '12', regionCode: YtStore.region(), relevanceLanguage: getCurrentLang() }, { ttl: 86400000, persist: 86400000 }).catch(() => ({ items: [] })) : { items: [] }
        ]);
        const seen = new Set([v.id]), ids = [];
        [...(a.items || []).map(i => i.contentDetails?.videoId), ...(b.items || []).map(i => i.id?.videoId)].forEach(i => { if (i && !seen.has(i)) { seen.add(i); ids.push(i); } });
        const vids = await ytVideosByIds(ids.slice(0, 15));
        if (tok !== this.token) return;
        vids.forEach(x => YtStore.remember(x));
        box.innerHTML = vids.length ? vids.map(x => `<div class="yt-rec" data-act="open-video" data-id="${ytEsc(x.id)}"><div class="yt-thumb"><img src="${ytEsc(x.thumb)}" alt="" loading="lazy">${x.duration ? `<span class="yt-dur">${ytEsc(ytDuration(x.duration))}</span>` : ''}</div><div class="yt-rinfo"><div class="yt-vtitle">${ytEsc(x.title)}</div><button class="yt-more" data-act="card-menu" data-id="${ytEsc(x.id)}" aria-label="${ytEsc(T('more'))}">${ytIcon('dotsv')}</button><div class="yt-vmeta">${ytEsc(x.channel)}<br>${ytEsc([x.views != null ? T('views', { n: ytCompact(x.views) }) : '', ytAgo(x.published)].filter(Boolean).join(' · '))}</div></div></div>`).join('')
            : `<p style="color:var(--yt-dim);font-size:13px">${ytEsc(T('no_recs'))}</p>`;
    } catch (e) { if (tok === this.token) box.innerHTML = `<p style="color:var(--yt-dim);font-size:13px">${ytEsc(T('no_recs'))}</p>`; }
};

YoutubeApp.loadComments = async function (id, order, tok) {
    const box = this.root.querySelector('#yt-wcom'); if (!box) return;
    const d = YtStore.get(), mine = d.comments[id] || [];
    const v = this.params.video;
    box.innerHTML = `<div class="yt-comments-head"><span>${ytEsc(v && v.commentCount != null ? T('comments_n', { n: ytCompact(v.commentCount) }) : T('comments'))}</span>
        <span class="yt-sort"><button class="${order === 'relevance' ? 'yt-active' : ''}" data-act="com-sort" data-o="relevance">${ytEsc(T('sort_top'))}</button><button class="${order === 'time' ? 'yt-active' : ''}" data-act="com-sort" data-o="time">${ytEsc(T('sort_new'))}</button></span></div>
        <div class="yt-comment-add"><div class="yt-avatar">${ytUserAvatarHtml()}</div><div class="yt-fields"><input type="text" id="yt-cin" placeholder="${ytEsc(T('add_comment'))}" maxlength="500"><small>${ytEsc(T('comment_local'))}</small></div></div>
        <div id="yt-clist">${mine.map((c, i) => this.commentHtml({ author: ytAccount().display, mine: true, text: c.text, time: ytAgo(c.date), mineIdx: i })).join('')}<div id="yt-capi" style="color:var(--yt-dim)">${ytEsc(T('loading'))}</div></div>`;
    try {
        const r = await YtApi.call('commentThreads', { part: 'snippet,replies', videoId: id, maxResults: '20', order, textFormat: 'plainText' }, { ttl: 600000 });
        if (tok !== this.token) return;
        const items = r.items || [];
        this.root.querySelector('#yt-capi').outerHTML = items.length || mine.length ? items.map(it => {
            const c = it.snippet.topLevelComment.snippet, reps = it.replies?.comments || [];
            return this.commentHtml({ author: c.authorDisplayName, avatar: c.authorProfileImageUrl, text: c.textDisplay, time: ytAgo(c.publishedAt), likes: c.likeCount,
                replies: reps.map(x => ({ author: x.snippet.authorDisplayName, avatar: x.snippet.authorProfileImageUrl, text: x.snippet.textDisplay, time: ytAgo(x.snippet.publishedAt), likes: x.snippet.likeCount })), replyTotal: it.snippet.totalReplyCount });
        }).join('') : `<p style="color:var(--yt-dim)">${ytEsc(T('no_comments'))}</p>`;
    } catch (e) {
        if (tok !== this.token) return;
        const el = this.root.querySelector('#yt-capi');
        el.outerHTML = `<p style="color:var(--yt-dim)">${ytEsc(e.code === 'api' ? T('comments_off') : T('comments_failed'))}</p>`;
    }
};
YoutubeApp.commentHtml = function (c) {
    const av = c.mine ? `<div class="yt-avatar">${ytUserAvatarHtml()}</div>` : c.avatar ? `<div class="yt-avatar" style="background:none"><img src="${ytEsc(ytSafeUrl(c.avatar))}" alt="" style="width:100%;height:100%;object-fit:cover" loading="lazy"></div>` : `<div class="yt-avatar" style="background:${c.mineIdx != null ? '#2ba640' : ytColor(c.author)}">${ytEsc((c.author || '?').replace('@', '').charAt(0).toUpperCase())}</div>`;
    const reps = c.replies && c.replies.length ? `<button class="yt-replies-btn" data-act="toggle-replies">${ytEsc(T('replies_n', { n: c.replyTotal || c.replies.length }))}</button><div class="yt-replies" hidden>${c.replies.map(r => this.commentHtml(r)).join('')}</div>` : '';
    return `<div class="yt-comment">${av}<div class="yt-comment-body"><div class="yt-comment-user"><b>${ytEsc(c.author)}</b><span class="yt-time">${ytEsc(c.time || '')}</span></div>
        <div class="yt-comment-text">${ytEsc(c.text)}</div>
        <div class="yt-comment-actions">${c.likes != null ? `<span style="display:flex;align-items:center;gap:6px">${ytIcon('up')}${ytEsc(ytCompact(c.likes))}</span>` : ''}${c.mineIdx != null ? `<button data-act="del-comment" data-i="${c.mineIdx}">${ytIcon('trash')}${ytEsc(T('delete'))}</button>` : ''}</div>${reps}</div></div>`;
};

YoutubeApp.view_shortsview = function (main, tok) {
    const list = this.shortsList || [], i = this.params.i || 0, v = list[i];
    if (!v) { this.go('shorts', {}, true); return; }
    YtStore.remember(v);
    main.innerHTML = `<div class="yt-page" style="height:100%"><div class="yt-sviewer"><div class="yt-sv-main"><div class="yt-sv-player" id="yt-svp"></div><div class="yt-sv-info"><b>${ytEsc(v.title)}</b><small>${ytEsc(v.channel)}</small></div></div>
        <div class="yt-sv-nav"><button class="yt-icon-btn" data-act="short-prev" ${i <= 0 ? 'disabled' : ''} aria-label="${ytEsc(T('prev'))}">${ytIcon('arrowup')}</button><button class="yt-icon-btn" data-act="short-next" ${i >= list.length - 1 ? 'disabled' : ''} aria-label="${ytEsc(T('next'))}">${ytIcon('arrowdown')}</button></div></div></div>`;
    const d = YtStore.get();
    d.watch = [{ videoId: v.id, watchedAt: new Date().toISOString(), progress: 0, position: 0 }, ...d.watch.filter(x => x.videoId !== v.id)].slice(0, 100);
    YtStore.save();
    this.mountPlayer('yt-svp', v.id, 0, tok);
};

YoutubeApp.popMenu = function (anchor, items) {
    this.closeMenu();
    const R = this.root, ar = anchor.getBoundingClientRect(), rr = R.getBoundingClientRect();
    const m = document.createElement('div'); m.className = 'yt-popmenu'; m.id = 'yt-pop';
    m.innerHTML = items.map(it => it === '-' ? '<hr>' : `<button data-pop="${it.id}"${it.checked ? ' class="yt-checked"' : ''}>${it.icon ? ytIcon(it.icon) : ''}${ytEsc(it.label)}</button>`).join('');
    R.appendChild(m);
    let x = ar.left - rr.left - (m.offsetWidth - ar.width), y = ar.bottom - rr.top + 4;
    x = Math.max(8, Math.min(x, rr.width - m.offsetWidth - 8));
    if (y + m.offsetHeight > rr.height - 8) y = Math.max(8, ar.top - rr.top - m.offsetHeight - 4);
    m.style.left = x + 'px'; m.style.top = y + 'px';
    m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pop]'); if (!b) return;
        const it = items.find(i => i !== '-' && i.id === b.dataset.pop);
        this.closeMenu(); if (it && it.run) it.run();
    });
    anchor.classList.add('yt-on'); this._menuAnchor = anchor;
};
YoutubeApp.closeMenu = function () {
    const m = this.root && this.root.querySelector('#yt-pop'); if (m) m.remove();
    if (this._menuAnchor) { this._menuAnchor.classList.remove('yt-on'); this._menuAnchor = null; }
};
YoutubeApp.copy = function (text) {
    const done = () => this.toast(T('link_copied'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done));
    else this.copyFallback(text, done);
};
YoutubeApp.copyFallback = function (text, done) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    ta.remove();
};
YoutubeApp.toggleList = function (key, id, msgOn, msgOff) {
    const d = YtStore.get(), arr = d[key], i = arr.indexOf(id);
    if (i >= 0) { arr.splice(i, 1); this.toast(msgOff); } else { arr.push(id); this.toast(msgOn); }
    YtStore.save();
    return i < 0;
};
YoutubeApp.cardMenu = function (anchor, id, list) {
    const d = YtStore.get(), v = YtStore.metaVideo(id);
    const items = [
        { id: 'later', icon: 'clock', label: d.later.includes(id) ? T('remove_later') : T('watch_later'), run: () => { this.toggleList('later', id, T('added_later'), T('removed_later')); if (this.view === 'list') this.render(); } },
        { id: 'save', icon: 'bookmark', label: d.saved.includes(id) ? T('unsave') : T('save'), run: () => { this.toggleList('saved', id, T('added_saved'), T('removed_saved')); if (this.view === 'list') this.render(); } },
        { id: 'copy', icon: 'link', label: T('copy_link'), run: () => this.copy('https://youtu.be/' + id) }
    ];
    if (v.channelId) items.push({ id: 'ch', icon: 'user', label: T('go_channel'), run: () => this.go('channel', { id: v.channelId }) });
    if (list === 'history') items.push('-', { id: 'rm', icon: 'trash', label: T('remove_history'), run: () => { d.watch = d.watch.filter(w => w.videoId !== id); YtStore.save(); this.render(); } });
    this.popMenu(anchor, items);
};
YoutubeApp.watchMenu = function (anchor) {
    const id = this.params.id, d = YtStore.get();
    this.popMenu(anchor, [
        { id: 'later', icon: 'clock', label: d.later.includes(id) ? T('remove_later') : T('watch_later'), run: () => this.toggleList('later', id, T('added_later'), T('removed_later')) },
        { id: 'copy', icon: 'link', label: T('copy_link'), run: () => this.copy('https://youtu.be/' + id) },
        { id: 'copyt', icon: 'clock', label: T('copy_link_time'), run: () => { let s = 0; try { s = Math.floor(this.player.getCurrentTime()); } catch (e) {} this.copy(`https://youtu.be/${id}?t=${s}`); } },
        '-', { id: 'open', icon: 'ext', label: T('open_youtube'), run: () => window.open('https://www.youtube.com/watch?v=' + id, '_blank', 'noopener,noreferrer') }
    ]);
};
YoutubeApp.speedMenu = function (anchor) {
    let rates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    try { if (this.player && this.player.getAvailablePlaybackRates) rates = this.player.getAvailablePlaybackRates() || rates; } catch (e) {}
    this.popMenu(anchor, rates.map(r => ({ id: 'r' + r, label: r === 1 ? T('normal') : r + 'x', checked: r === this.speed,
        run: () => { this.speed = r; try { this.player.setPlaybackRate(r); } catch (e) {} this.renderActions(); } })));
};

YoutubeApp.renderNotifs = function () {
    const box = this.root.querySelector('#yt-notifs'), dot = this.root.querySelector('#yt-dot'); if (!box) return;
    const list = YtStore.get().notifs;
    dot.classList.toggle('yt-on', list.some(n => !n.read));
    box.innerHTML = `<div class="yt-notifs-head"><span>${ytEsc(T('notifs'))}</span><button data-act="notifs-read">${ytEsc(T('mark_read'))}</button></div>` +
        (list.length ? list.slice(0, 20).map((n, i) => `<div class="yt-notif-item${n.read ? '' : ' yt-unread'}" data-act="notif-open" data-i="${i}"><div class="yt-avatar">${ytIcon(YT_ICONS[n.icon] ? n.icon : 'bell')}</div><div><div class="yt-notif-text">${ytEsc(n.text)}</div><div class="yt-notif-time">${ytEsc(ytAgo(n.time))}</div></div></div>`).join('') : `<div class="yt-notifs-empty">${ytEsc(T('no_notifs'))}</div>`);
};
YoutubeApp.addNotif = function (text, icon, videoId) { YtStore.notify(text, icon, videoId); this.renderNotifs(); };
YoutubeApp.checkSubs = async function () {
    const d = YtStore.get(), ids = Object.keys(d.subs).slice(0, 15);
    if (!ids.length || !YoutubeApiKeyManager.getActive() || Date.now() - d.lastSubCheck < 3 * 3600000) return;
    const since = d.lastSubCheck, now = Date.now();
    d.lastSubCheck = now; YtStore.save();
    if (!since) return;
    try {
        for (const id of ids) {
            const up = await this.uploadsOf(id); if (!up) continue;
            const r = await YtApi.call('playlistItems', { part: 'snippet,contentDetails', playlistId: up, maxResults: '3' }, { ttl: 3600000 });
            (r.items || []).map(ytNorm).filter(v => new Date(v.published).getTime() > since).forEach(v => this.addNotif(T('new_video', { ch: d.subs[id].title, title: v.title }), 'play', v.id));
        }
    } catch (e) {}
};

YoutubeApp.voice = async function () {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const allowed = await AppPermissions.request('youtube', ['microphone']);
    if (!allowed.microphone) return;
    const mic = this.root.querySelector('#yt-mic'), rec = new SR();
    rec.lang = ytLocale(); rec.interimResults = false; rec.maxAlternatives = 1;
    const untrack = AppPermissions.track('youtube', 'microphone', { stop: () => { try { rec.abort(); } catch (e) {} } });
    mic.classList.add('yt-listening');
    rec.onresult = (e) => { const q = e.results[0][0].transcript.trim(); this.root.querySelector('#yt-q').value = q; this.search(q); };
    rec.onerror = () => this.toast(T('voice_failed'));
    rec.onend = () => { untrack(); mic.classList.remove('yt-listening'); };
    try { rec.start(); } catch (e) { untrack(); mic.classList.remove('yt-listening'); }
};

YoutubeApp.act = function (el, ev) {
    const a = el.dataset.act, d = YtStore.get(), D = el.dataset;
    switch (a) {
        case 'menu': {
            if (this.root.dataset.size === 'sm') this.root.classList.toggle('yt-drawer');
            else { this.sidebarFull = this.root.classList.contains('yt-mini'); this.layoutSize(); }
            break;
        }
        case 'back': this.back(); break;
        case 'go-home': this.category = 'all'; this.query = ''; this.go('home'); break;
        case 'go-cat': this.category = D.cat; this.go('home'); break;
        case 'go-shorts': this.go('shorts'); break;
        case 'go-settings': this.go('settings'); break;
        case 'go-list': this.go('list', { kind: D.kind }); break;
        case 'do-search': this.search(this.root.querySelector('#yt-q').value); break;
        case 'pick-sugg': this.root.querySelector('#yt-q').value = D.q; this.search(D.q); break;
        case 'del-sugg': d.searches = d.searches.filter(s => s !== D.q); YtStore.save(); this.suggest(); ev.stopPropagation(); break;
        case 'more-search': el.disabled = true; this.loadSearch(this.token, false); break;
        case 'voice': this.voice(); break;
        case 'open-video': this.openVideo(D.id); break;
        case 'open-channel': if (D.ch) this.go('channel', { id: D.ch }); break;
        case 'open-playlist': this.go('playlist', { id: D.id, title: D.title }); break;
        case 'open-short': this.go('shortsview', { i: +D.i }); break;
        case 'short-prev': this.go('shortsview', { i: this.params.i - 1 }, true); break;
        case 'short-next': this.go('shortsview', { i: this.params.i + 1 }, true); break;
        case 'card-menu': this.cardMenu(el, D.id, D.list); break;
        case 'ch-tab': this.channelTab(D.tab, this.token); break;
        case 'more-channel': el.disabled = true; this.loadChannelItems(this.params.tab, this.token, false); break;
        case 'toggle-sub': {
            const id = D.ch; if (!id) break;
            if (d.subs[id]) delete d.subs[id]; else { d.subs[id] = { title: D.title, at: Date.now() }; this.addNotif(T('subscribed_to', { ch: D.title }), 'userplus'); }
            YtStore.save(); this.renderSidebar();
            this.root.querySelectorAll('[data-act="toggle-sub"]').forEach(b => { if (b.dataset.ch === id) this.paintSub(b, id); });
            break;
        }
        case 'like': case 'dislike': {
            const id = this.params.id, on = a === 'like' ? d.likes : d.dislikes, off = a === 'like' ? d.dislikes : d.likes;
            if (on[id]) delete on[id]; else { on[id] = Date.now(); delete off[id]; }
            if (this.params.video) YtStore.remember(this.params.video);
            YtStore.save(); this.renderActions(); break;
        }
        case 'save': { const s = this.toggleList('saved', this.params.id, T('added_saved'), T('removed_saved')); if (s) this.addNotif(T('video_saved'), 'bookmark'); this.renderActions(); break; }
        case 'share': this.copy('https://youtu.be/' + this.params.id); break;
        case 'speed-menu': this.speedMenu(el); break;
        case 'watch-menu': this.watchMenu(el); break;
        case 'toggle-desc': { const x = el.parentElement; const c = x.classList.toggle('yt-collapsed'); el.textContent = c ? T('show_more') : T('show_less'); break; }
        case 'seek': ev.preventDefault(); try { this.player.seekTo(+D.t, true); this.player.playVideo(); } catch (e) {} break;
        case 'com-sort': this.loadComments(this.params.id, D.o, this.token); break;
        case 'toggle-replies': { const r = el.nextElementSibling; r.hidden = !r.hidden; break; }
        case 'del-comment': { const id = this.params.id; (d.comments[id] || []).splice(+D.i, 1); YtStore.save(); this.loadComments(id, 'relevance', this.token); break; }
        case 'acct': this.renderAcct(); this.root.querySelector('#yt-notifs').classList.remove('yt-open'); this.root.querySelector('#yt-acct').classList.toggle('yt-open'); ev.stopPropagation(); break;
        case 'acct-switch': this.root.querySelector('#yt-acct').classList.remove('yt-open'); if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen(); break;
        case 'notifs': this.root.querySelector('#yt-acct').classList.remove('yt-open'); this.root.querySelector('#yt-notifs').classList.toggle('yt-open'); ev.stopPropagation(); break;
        case 'notifs-read': d.notifs.forEach(n => n.read = true); YtStore.save(); this.renderNotifs(); break;
        case 'notif-open': { const n = d.notifs[+D.i]; if (n) { n.read = true; YtStore.save(); this.renderNotifs(); if (n.videoId) { this.root.querySelector('#yt-notifs').classList.remove('yt-open'); this.openVideo(n.videoId); } } break; }
        case 'theme': {
            d.theme = d.theme === 'light' ? 'dark' : 'light'; YtStore.save();
            this.root.classList.toggle('yt-light', d.theme === 'light'); this.renderThemeBtn();
            if (this.view === 'settings') this.render(); break;
        }
        case 'clear-list': this.clearList(D.kind); break;
        case 'key-save': this.saveKey(); break;
        case 'key-clear': YoutubeApiKeyManager.clear(); this.render(); break;
        case 'clear-all': this.clearAll(); break;
    }
};
YoutubeApp.clearList = async function (kind) {
    const ok = await osDialog({ icon: '🗑️', title: T('clear_list'), message: T('clear_list_confirm'), buttons: [{ label: T('cancel'), value: false }, { label: T('clear_list'), value: true, variant: 'danger' }], cancelValue: false });
    if (!ok) return;
    const d = YtStore.get();
    if (kind === 'history') d.watch = []; else if (kind === 'liked') d.likes = {}; else if (kind === 'saved') d.saved = []; else if (kind === 'later') d.later = [];
    YtStore.save(); this.render();
};
YoutubeApp.clearAll = async function () {
    const ok = await osDialog({ icon: '⚠️', title: T('clear_data'), message: T('clear_data_confirm'), buttons: [{ label: T('cancel'), value: false }, { label: T('clear_data_btn'), value: true, variant: 'danger' }], cancelValue: false });
    if (!ok) return;
    YtStore.clearAll(); this.renderNotifs(); this.toast(T('data_cleared')); this.render();
};
YoutubeApp.saveKey = async function () {
    const inp = this.root.querySelector('#yt-key'), st = this.root.querySelector('#yt-key-status');
    const key = inp.value.trim(), show = (c, m) => { st.className = 'yt-status ' + c; st.textContent = m; };
    if (!key) { show('yt-bad', T('key_enter')); return; }
    show('yt-info', T('testing'));
    try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=id&chart=mostPopular&maxResults=1&key=${encodeURIComponent(key)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { show('yt-bad', (data.error && data.error.message) || ('HTTP ' + res.status)); return; }
    } catch (e) { show('yt-bad', T('err_network') + ': ' + e.message); return; }
    YoutubeApiKeyManager.save(key);
    YtApi.mem.clear();
    show('yt-ok', T('key_ok'));
    setTimeout(() => { if (this.root.isConnected && this.view === 'settings') { this.category = 'all'; this.go('home'); } }, 1100);
};

function setupYoutube(win) {
    const body = win.querySelector('.window-body');
    if (!body) return;
    body.innerHTML = '';
    const root = document.createElement('div');
    body.appendChild(root);
    const A = YoutubeApp;
    A.stopPlayer();
    A.root = root; A.view = 'home'; A.params = {}; A.stack = []; A.category = 'all'; A.query = ''; A.token++;
    A.shell();
    YtAv.watch(root);
    A.layoutSize();
    try { new ResizeObserver(() => A.layoutSize()).observe(root); } catch (e) { window.addEventListener('resize', () => A.layoutSize()); }

    root.addEventListener('click', (ev) => {
        const pop = ev.target.closest('.yt-popmenu');
        if (!pop) A.closeMenu();
        const el = ev.target.closest('[data-act]');
        if (!ev.target.closest('.yt-search-wrap')) root.querySelector('#yt-sugg').classList.remove('yt-open');
        if (!ev.target.closest('#yt-notifs')) root.querySelector('#yt-notifs').classList.remove('yt-open');
        if (!ev.target.closest('#yt-acct')) root.querySelector('#yt-acct').classList.remove('yt-open');
        if (el && root.contains(el)) { ev.stopPropagation(); A.act(el, ev); }
    });
    root.addEventListener('change', (ev) => {
        if (ev.target.id === 'yt-region') { const d = YtStore.get(); d.region = ev.target.value; YtStore.save(); YtApi.mem.clear(); root.querySelector('.yt-country').textContent = d.region; }
    });
    root.addEventListener('keydown', (ev) => {
        const t0 = ev.target;
        if (t0.id === 'yt-q' && ev.key === 'Enter') A.search(t0.value);
        else if (t0.id === 'yt-cin' && ev.key === 'Enter' && t0.value.trim()) {
            const d = YtStore.get(), id = A.params.id;
            (d.comments[id] = d.comments[id] || []).unshift({ text: t0.value.trim(), date: new Date().toISOString() });
            if (A.params.video) YtStore.remember(A.params.video);
            YtStore.save(); A.loadComments(id, 'relevance', A.token);
        } else if (ev.key === 'Escape') { A.closeMenu(); root.classList.remove('yt-drawer'); root.querySelector('#yt-sugg').classList.remove('yt-open'); }
    });
    root.addEventListener('input', (ev) => { if (ev.target.id === 'yt-q') A.suggest(); });
    root.addEventListener('focusin', (ev) => { if (ev.target.id === 'yt-q') A.suggest(); });
    A.render();
    setTimeout(() => A.checkSubs(), 1500);
}
