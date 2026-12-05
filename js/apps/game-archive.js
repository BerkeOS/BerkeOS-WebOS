const GameArchive = (function () {
    'use strict';

    const KEY_FAV = 'berkeos_gamearchive_fav';
    const KEY_SRC = 'berkeos_gamearchive_src';
    const DEFAULT_SRC = 'games/archive/games.json';
    const PAGE = 60, LIC_PAGE = 200, SLOW_MS = 9000;

    const T = (k, v) => tl('l.gamearchive.' + k, v);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const http = u => (typeof u === 'string' && /^https?:\/\//i.test(u.trim())) ? u.trim() : '';

    const ICO = {
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        reload: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
        expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
        ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/>',
        library: '<path d="m16 6 4 14M12 6v14M8 8v12M4 4v16"/>'
    };
    const ico = (n, s) => '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';

    const hue = id => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360; return h; };
    const initials = name => {
        const w = String(name).replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
        const a = (w[0] || '?')[0], b = (w[1] || (w[0] || '').slice(1) || '')[0] || '';
        return (a + b).toUpperCase();
    };

    function rng(str) {
        let h = 1779033703 ^ str.length;
        for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
        let a = (h ^= h >>> 16) >>> 0;
        return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const hsl = (h, s, l, a) => 'hsl(' + (((h % 360) + 360) % 360).toFixed(0) + ' ' + s + '% ' + l + '%' + (a == null ? '' : ' / ' + a) + ')';
    const _artCache = new Map();
    function coverArt(id) {
        if (_artCache.has(id)) return _artCache.get(id);
        const r = rng(String(id)), H = hue(String(id)), n = (a, b) => a + r() * (b - a);
        const pick = a => a[Math.floor(r() * a.length)];
        const h2 = H + pick([30, 40, 150, 180, 210]), h3 = H + pick([-40, 60, 120]);
        const uid = 'g' + Math.floor(r() * 1e9).toString(36);
        let defs = '<linearGradient id="' + uid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + hsl(H, 65, 34) + '"/><stop offset="1" stop-color="' + hsl(h2, 70, 16) + '"/></linearGradient>' +
            '<radialGradient id="' + uid + 'v" cx=".5" cy=".4" r=".85"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>';
        let body = '<rect width="160" height="120" fill="url(#' + uid + ')"/>', i, x, y;
        const style = Math.floor(r() * 6);
        const stars = k => { for (let j = 0; j < k; j++) body += '<circle cx="' + n(3, 157).toFixed(1) + '" cy="' + n(3, 117).toFixed(1) + '" r="' + n(.4, 1.4).toFixed(1) + '" fill="#fff" opacity="' + n(.25, .85).toFixed(2) + '"/>'; };
        if (style === 0) {
            stars(26);
            const cell = 11, ox = (160 - cell * 7) / 2, oy = (120 - cell * 7) / 2;
            body += '<g fill="' + hsl(h3, 90, 68) + '" style="filter:drop-shadow(0 0 6px ' + hsl(h3, 90, 60, .8) + ')">';
            for (y = 0; y < 7; y++) for (x = 0; x < 4; x++) if (r() > .46) {
                body += '<rect x="' + (ox + x * cell) + '" y="' + (oy + y * cell) + '" width="' + (cell - 1) + '" height="' + (cell - 1) + '" rx="2"/>';
                if (x < 3) body += '<rect x="' + (ox + (6 - x) * cell) + '" y="' + (oy + y * cell) + '" width="' + (cell - 1) + '" height="' + (cell - 1) + '" rx="2"/>';
            }
            body += '</g>';
        } else if (style === 1) {
            defs += '<linearGradient id="' + uid + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hsl(h3 + 20, 95, 70) + '"/><stop offset="1" stop-color="' + hsl(H + 330, 90, 58) + '"/></linearGradient>';
            body += '<circle cx="' + n(60, 100).toFixed(1) + '" cy="' + n(46, 62).toFixed(1) + '" r="' + n(20, 30).toFixed(1) + '" fill="url(#' + uid + 's)"/>';
            for (i = 0; i < 4; i++) {
                const by = 70 + i * 14, amp = n(5, 14), ph = n(0, 6);
                let d = 'M0 120 L0 ' + by;
                for (x = 0; x <= 160; x += 8) d += ' L' + x + ' ' + (by + Math.sin(x / 22 + ph) * amp).toFixed(1);
                body += '<path d="' + d + ' L160 120Z" fill="' + hsl(H + i * 12, 55, 14 + i * 8) + '"/>';
            }
        } else if (style === 2) {
            for (i = 0; i < 14; i++) body += '<circle cx="' + n(0, 160).toFixed(1) + '" cy="' + n(0, 120).toFixed(1) + '" r="' + n(8, 30).toFixed(1) + '" fill="' + hsl(H + n(-50, 90), 80, n(55, 72)) + '" opacity="' + n(.14, .4).toFixed(2) + '"/>';
            body += '<circle cx="80" cy="60" r="' + n(16, 24).toFixed(1) + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"/>';
        } else if (style === 3) {
            const cols = 6, rows = 5, cw = 160 / cols, rh = 120 / rows, pts = [];
            for (y = 0; y <= rows; y++) { pts[y] = []; for (x = 0; x <= cols; x++) pts[y][x] = [x * cw + (x && x < cols ? n(-9, 9) : 0), y * rh + (y && y < rows ? n(-9, 9) : 0)]; }
            for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
                const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
                [[a, b, c], [b, d, c]].forEach(t => { body += '<polygon points="' + t.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="' + hsl(H + n(-25, 55), 62, n(24, 56)) + '"/>'; });
            }
        } else if (style === 4) {
            stars(20);
            const cx = n(62, 98), cy = n(50, 70), pr = n(16, 26), tilt = n(-28, 28), q = v => v.toFixed(1);
            body += '<g transform="rotate(' + tilt.toFixed(0) + ' ' + q(cx) + ' ' + q(cy) + ')">' +
                '<ellipse cx="' + q(cx) + '" cy="' + q(cy) + '" rx="' + q(pr * 2.1) + '" ry="' + q(pr * .45) + '" fill="none" stroke="' + hsl(h3, 80, 75) + '" stroke-opacity=".6" stroke-width="2"/>' +
                '<circle cx="' + q(cx) + '" cy="' + q(cy) + '" r="' + q(pr) + '" fill="' + hsl(h3, 75, 58) + '"/>' +
                '<circle cx="' + q(cx - pr * .3) + '" cy="' + q(cy - pr * .3) + '" r="' + q(pr * .65) + '" fill="' + hsl(h3, 85, 74) + '" opacity=".55"/>' +
                '<path d="M' + q(cx - pr * 2.1) + ' ' + q(cy) + 'A' + q(pr * 2.1) + ' ' + q(pr * .45) + ' 0 0 0 ' + q(cx + pr * 2.1) + ' ' + q(cy) + '" fill="none" stroke="' + hsl(h3, 80, 82) + '" stroke-width="2.4"/></g>' +
                '<circle cx="' + q(n(18, 42)) + '" cy="' + q(n(18, 36)) + '" r="' + q(n(4, 8)) + '" fill="' + hsl(H + 200, 70, 70) + '" opacity=".8"/>';
        } else {
            for (y = 0; y < 6; y++) for (x = 0; x < 8; x++) {
                if (r() < .38) continue;
                body += '<rect x="' + (x * 20 + 1.5) + '" y="' + (y * 20 + 1.5) + '" width="17" height="17" rx="6" fill="' + hsl(H + n(-30, 90), 70, n(40, 68)) + '" opacity="' + n(.5, .95).toFixed(2) + '"/>';
            }
        }
        body += '<rect width="160" height="120" fill="url(#' + uid + 'v)"/>';
        const svg = '<svg class="ga-art" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg>';
        _artCache.set(id, svg);
        if (_artCache.size > 400) _artCache.delete(_artCache.keys().next().value);
        return svg;
    }

    const S = {
        host: null, games: [], byId: {}, loaded: false, error: false,
        q: '', favOnly: false, lic: 'all', sort: 'name',
        list: [], shown: 0, licShown: LIC_PAGE,
        tabs: [], active: 'lib', favs: new Set(),
        io: null, timers: [], searchTimer: 0, onFs: null, handlers: null
    };

    function readFavs() {
        try { return new Set(JSON.parse(localStorage.getItem(KEY_FAV) || '[]')); } catch (e) { return new Set(); }
    }
    function saveFavs() {
        try { localStorage.setItem(KEY_FAV, JSON.stringify([...S.favs])); } catch (e) {  }
    }

    async function load() {
        S.loaded = false; S.error = false;
        let custom = '';
        try { custom = (localStorage.getItem(KEY_SRC) || '').trim(); } catch (e) {}
        try {
            const base = new URL(custom || DEFAULT_SRC, location.href);
            const res = await fetch(base.href, { cache: 'no-cache' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const arr = Array.isArray(data) ? data : ((data && data.games) || []);
            const abs = u => { if (!u) return ''; try { return http(new URL(String(u), base).href); } catch (e) { return ''; } };
            const seen = new Set(), out = [];
            arr.forEach(raw => {
                if (!raw || !raw.id || !raw.name) return;
                const id = String(raw.id);
                const play = abs(raw.play);
                if (!play || seen.has(id)) return;
                seen.add(id);
                const g = {
                    id: id, name: String(raw.name), author: String(raw.author || '?'), license: String(raw.license || '?'),
                    source: abs(raw.source), play: play, thumb: abs(raw.thumb),
                    desc: String(raw.desc || ''), tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
                    attribution: raw.attribution !== false, stars: Number(raw.stars) || 0, embed: raw.embed
                };
                g.licenseUrl = abs(raw.licenseUrl) || g.source;
                g._s = (g.name + ' ' + g.author + ' ' + g.license + ' ' + g.desc + ' ' + g.tags.join(' ')).toLowerCase();
                out.push(g);
            });
            S.games = out;
            S.byId = {}; out.forEach(g => { S.byId[g.id] = g; });
            S.sort = out.some(g => g.stars > 0) ? 'stars' : 'name';
            S.loaded = true;
        } catch (e) {
            console.error('Oyun Arşivi: liste yüklenemedi', e);
            S.games = []; S.byId = {}; S.error = true;
        }
    }

    function filtered() {
        const q = S.q.trim().toLowerCase();
        let a = S.games;
        if (S.favOnly) a = a.filter(g => S.favs.has(g.id));
        if (S.lic !== 'all') a = a.filter(g => g.license === S.lic);
        if (q) a = a.filter(g => g._s.indexOf(q) !== -1);
        if (S.sort === 'stars') return a.slice().sort((x, y) => (y.stars - x.stars) || x.name.localeCompare(y.name));
        const k = S.sort === 'author' ? 'author' : 'name';
        return a.slice().sort((x, y) => String(x[k]).localeCompare(String(y[k])) || x.name.localeCompare(y.name));
    }

    function licChip(g) {
        const href = g.licenseUrl;
        const inner = esc(g.license);
        return href
            ? '<a class="ga-lic" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" title="' + esc(T('read_license')) + '">' + inner + '</a>'
            : '<span class="ga-lic">' + inner + '</span>';
    }
    function cardHtml(g) {
        const fav = S.favs.has(g.id), id = esc(g.id);
        const tile = g.thumb ? '<img src="' + esc(g.thumb) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '';
        return '<article class="ga-card">' +
            '<button class="ga-tile" data-act="play" data-id="' + id + '" style="--h:' + hue(g.id) + '" aria-label="' + esc(g.name) + '">' + coverArt(String(g.id)) + tile + '</button>' +
            '<div class="ga-meta">' +
            '<button class="ga-name" data-act="play" data-id="' + id + '" title="' + esc(g.name) + '">' + esc(g.name) + '</button>' +
            '<div class="ga-by"><span class="ga-bylabel">' + esc(T('by_label')) + '</span> <b>' + esc(g.author) + '</b></div>' +
            '<div class="ga-row">' + licChip(g) +
            '<button class="ga-fav" data-act="fav" data-id="' + id + '" aria-pressed="' + fav + '" aria-label="' + esc(T('fav_toggle')) + '" title="' + esc(T('fav_toggle')) + '">' + ico('star', 16) + '</button></div>' +
            '</div></article>';
    }
    function tabHtml(key, label, closable) {
        const sel = S.active === key;
        return '<div class="ga-tab" role="tab" tabindex="0" aria-selected="' + sel + '" data-act="tab" data-id="' + esc(key) + '">' + label +
            (closable ? '<button class="ga-x" data-act="closetab" data-id="' + esc(key) + '" aria-label="' + esc(T('close_game')) + '" title="' + esc(T('close_game')) + '">' + ico('x', 13) + '</button>' : '') + '</div>';
    }

    function render(body) {
        teardown();
        S.host = body; S.tabs = []; S.active = 'lib'; S.q = ''; S.favOnly = false; S.lic = 'all'; S.favs = readFavs();
        let curSrc = '';
        try { curSrc = localStorage.getItem(KEY_SRC) || ''; } catch (e) {}

        body.innerHTML =
            '<div class="ga-root">' +
            '<div class="ga-tabs" role="tablist"></div>' +
            '<section class="ga-pane ga-lib" data-pane="lib">' +
            '<div class="ga-bar">' +
            '<label class="ga-search">' + ico('search', 16) + '<input type="search" class="ga-q" placeholder="' + esc(T('search')) + '" aria-label="' + esc(T('search')) + '" autocomplete="off" spellcheck="false"></label>' +
            '<button class="ga-chip" data-act="favonly" aria-pressed="false">' + ico('star', 14) + '<span>' + esc(T('favorites')) + '</span></button>' +
            '<select class="ga-sel ga-licsel" aria-label="' + esc(T('license_label')) + '"><option value="all">' + esc(T('all_licenses')) + '</option></select>' +
            '<select class="ga-sel ga-sortsel" aria-label="' + esc(T('sort_name')) + '"><option value="stars">' + esc(T('sort_stars')) + '</option><option value="name">' + esc(T('sort_name')) + '</option><option value="author">' + esc(T('sort_author')) + '</option></select>' +
            '<span class="ga-count" aria-live="polite"></span>' +
            '</div>' +
            '<div class="ga-scroll"><div class="ga-grid"></div><div class="ga-empty" hidden></div><div class="ga-sentinel"></div></div>' +
            '</section>' +
            '<section class="ga-pane ga-licpane" data-pane="lic" hidden><div class="ga-licwrap">' +
            '<h2>' + esc(T('licenses')) + '</h2>' +
            '<p>' + esc(T('licenses_intro')) + '</p>' +
            '<p>' + esc(T('assets_note')) + '</p>' +
            '<div class="ga-src"><label>' + esc(T('list_url')) + '<input type="text" class="ga-src-in" value="' + esc(curSrc) + '" placeholder="' + esc(DEFAULT_SRC) + '" spellcheck="false" autocomplete="off"></label>' +
            '<button class="ga-btn pri" data-act="savesrc">' + esc(T('save')) + '</button><button class="ga-btn" data-act="resetsrc">' + esc(T('reset')) + '</button>' +
            '<small>' + esc(T('list_url_hint')) + '</small></div>' +
            '<div class="ga-table" role="table"></div>' +
            '<button class="ga-btn ga-more" data-act="morelic" hidden>' + esc(T('more')) + '</button>' +
            '</div></section>' +
            '</div>';

        bind();
        renderTabs();
        load().then(() => {
            if (S.host !== body || !body.isConnected) return;
            fillLicSelect();
            applyFilters();
            renderLicTable();
        });
        applyFilters();
    }

    function bind() {
        const root = S.host;
        const onClick = e => {
            const el = e.target.closest('[data-act]');
            if (!el || !root.contains(el)) return;
            const act = el.dataset.act, id = el.dataset.id;
            if (act === 'tab') { setActive(id); }
            else if (act === 'closetab') { e.stopPropagation(); closeGame(id); }
            else if (act === 'play') { openGame(id); }
            else if (act === 'fav') { toggleFav(id, el); }
            else if (act === 'favonly') { S.favOnly = !S.favOnly; el.setAttribute('aria-pressed', String(S.favOnly)); applyFilters(); }
            else if (act === 'reload') { reloadGame(id); }
            else if (act === 'fs') { fullscreen(id); }
            else if (act === 'savesrc') { saveSrc(); }
            else if (act === 'resetsrc') { const inp = root.querySelector('.ga-src-in'); if (inp) inp.value = ''; saveSrc(); }
            else if (act === 'morelic') { S.licShown += LIC_PAGE; renderLicTable(); }
        };
        const onKey = e => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('ga-tab')) { e.preventDefault(); e.target.click(); }
        };
        const onInput = e => {
            if (e.target.classList.contains('ga-q')) {
                clearTimeout(S.searchTimer);
                S.searchTimer = setTimeout(() => { S.q = e.target.value; applyFilters(); }, 120);
            }
        };
        const onChange = e => {
            if (e.target.classList.contains('ga-licsel')) { S.lic = e.target.value; applyFilters(); }
            else if (e.target.classList.contains('ga-sortsel')) { S.sort = e.target.value; applyFilters(); }
        };
        const onImgErr = e => { if (e.target.tagName === 'IMG' && e.target.closest('.ga-tile')) e.target.remove(); };
        root.addEventListener('click', onClick);
        root.addEventListener('keydown', onKey);
        root.addEventListener('input', onInput);
        root.addEventListener('change', onChange);
        root.addEventListener('error', onImgErr, true);
        S.handlers = { root, onClick, onKey, onInput, onChange, onImgErr };

        const scroller = root.querySelector('.ga-scroll'), sentinel = root.querySelector('.ga-sentinel');
        if ('IntersectionObserver' in window) {
            S.io = new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { root: scroller, rootMargin: '240px' });
            S.io.observe(sentinel);
        }
    }

    function renderTabs() {
        const bar = S.host && S.host.querySelector('.ga-tabs');
        if (!bar) return;
        let h = tabHtml('lib', ico('library', 15) + '<span>' + esc(T('library')) + '</span>', false) +
                tabHtml('lic', ico('file', 15) + '<span>' + esc(T('licenses')) + '</span>', false);
        S.tabs.forEach(key => { const g = S.byId[key.slice(2)]; if (g) h += tabHtml(key, '<span>' + esc(g.name) + '</span>', true); });
        bar.innerHTML = h;
    }

    function setActive(key) {
        S.active = key;
        S.host.querySelectorAll('.ga-pane').forEach(p => { p.hidden = p.dataset.pane !== key; });
        renderTabs();
    }

    function fillLicSelect() {
        const sel = S.host.querySelector('.ga-licsel');
        if (!sel) return;
        const set = [...new Set(S.games.map(g => g.license))].sort();
        sel.innerHTML = '<option value="all">' + esc(T('all_licenses')) + '</option>' + set.map(l => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join('');
        sel.value = S.lic;
        const so = S.host.querySelector('.ga-sortsel');
        if (so) so.value = S.sort;
    }

    function applyFilters() {
        if (!S.host) return;
        S.list = filtered();
        S.shown = 0;
        const grid = S.host.querySelector('.ga-grid'), empty = S.host.querySelector('.ga-empty'), count = S.host.querySelector('.ga-count');
        grid.innerHTML = '';
        count.textContent = S.loaded ? T('count', { n: S.list.length }) : '';
        if (!S.loaded) { empty.hidden = S.error ? false : true; empty.textContent = S.error ? T('load_failed') : ''; }
        else { empty.hidden = S.list.length > 0; empty.textContent = S.list.length ? '' : T('empty'); }
        more();
    }

    function more() {
        if (!S.host || S.shown >= S.list.length) return;
        const grid = S.host.querySelector('.ga-grid');
        const end = Math.min(S.shown + PAGE, S.list.length);
        let h = '';
        for (let i = S.shown; i < end; i++) h += cardHtml(S.list[i]);
        grid.insertAdjacentHTML('beforeend', h);
        S.shown = end;
        const sc = S.host.querySelector('.ga-scroll'), sen = S.host.querySelector('.ga-sentinel');
        if (S.shown < S.list.length && sc && sen && sen.getBoundingClientRect().top < sc.getBoundingClientRect().bottom + 240) requestAnimationFrame(more);
    }

    function toggleFav(id, btn) {
        if (S.favs.has(id)) S.favs.delete(id); else S.favs.add(id);
        saveFavs();
        if (S.favOnly) applyFilters(); else btn.setAttribute('aria-pressed', String(S.favs.has(id)));
    }

    function playerHtml(g, key) {
        const k = esc(key);
        return '<div class="ga-stage">' +
            '<iframe class="ga-frame" title="' + esc(g.name) + '" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups allow-modals" allow="fullscreen; gamepad; autoplay; clipboard-write" referrerpolicy="no-referrer"></iframe>' +
            '<div class="ga-loading"><span>' + esc(T('loading')) + '</span><small class="ga-slow" hidden>' + esc(T('slow')) + '</small></div></div>' +
            '<footer class="ga-credit"><div class="ga-credit-main">' +
            '<b>' + esc(g.name) + '</b>' +
            '<span><span class="ga-bylabel">' + esc(T('by_label')) + '</span> <b>' + esc(g.author) + '</b></span>' +
            '<span><span class="ga-bylabel">' + esc(T('license_label')) + '</span> ' + licChip(g) + (g.attribution ? '' : ' <span class="ga-noattr">' + esc(T('no_attr')) + '</span>') + '</span>' +
            (g.source ? '<a href="' + esc(g.source) + '" target="_blank" rel="noopener noreferrer">' + esc(T('source')) + '</a>' : '') +
            '</div><div class="ga-credit-act">' +
            '<button class="ga-ibtn" data-act="reload" data-id="' + k + '" title="' + esc(T('reload')) + '" aria-label="' + esc(T('reload')) + '">' + ico('reload', 16) + '</button>' +
            '<button class="ga-ibtn" data-act="fs" data-id="' + k + '" title="' + esc(T('fullscreen')) + '" aria-label="' + esc(T('fullscreen')) + '">' + ico('expand', 16) + '</button>' +
            '<a class="ga-ibtn" href="' + esc(g.play) + '" target="_blank" rel="noopener noreferrer" title="' + esc(T('open_tab')) + '" aria-label="' + esc(T('open_tab')) + '">' + ico('ext', 16) + '</a>' +
            '</div></footer>';
    }

    function openGame(id) {
        const g = S.byId[id];
        if (!g || !S.host) return;
        if (g.embed === false) { window.open(g.play, '_blank', 'noopener,noreferrer'); return; }
        const key = 'g:' + id;
        if (S.tabs.indexOf(key) === -1) {
            S.tabs.push(key);
            const sec = document.createElement('section');
            sec.className = 'ga-pane ga-player';
            sec.dataset.pane = key;
            sec.hidden = true;
            sec.innerHTML = playerHtml(g, key);
            S.host.querySelector('.ga-root').appendChild(sec);
            startLoading(sec, g.play);
        }
        setActive(key);
    }

    function startLoading(sec, url) {
        const ifr = sec.querySelector('iframe'), ov = sec.querySelector('.ga-loading'), slow = sec.querySelector('.ga-slow');
        ov.hidden = false; slow.hidden = true;
        ifr.onload = () => { if (ifr.src && ifr.src !== 'about:blank') ov.hidden = true; };
        S.timers.push(setTimeout(() => { if (!ov.hidden) slow.hidden = false; }, SLOW_MS));
        ifr.src = url;
    }

    function paneOf(key) { return S.host && [...S.host.querySelectorAll('.ga-player')].find(p => p.dataset.pane === key); }

    function reloadGame(key) {
        const sec = paneOf(key), g = S.byId[key.slice(2)];
        if (!sec || !g) return;
        const ifr = sec.querySelector('iframe');
        ifr.src = 'about:blank';
        setTimeout(() => startLoading(sec, g.play), 30);
    }

    function fullscreen(key) {
        const sec = paneOf(key);
        const el = sec && sec.querySelector('.ga-stage');
        if (!el) return;
        try { (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e) {  }
    }

    function closeGame(key) {
        const sec = paneOf(key);
        if (sec) { const f = sec.querySelector('iframe'); if (f) f.src = 'about:blank'; sec.remove(); }
        S.tabs = S.tabs.filter(k => k !== key);
        if (S.active === key) setActive('lib'); else renderTabs();
    }

    function renderLicTable() {
        if (!S.host) return;
        const el = S.host.querySelector('.ga-table'), btn = S.host.querySelector('.ga-more');
        if (!el) return;
        let h = '<div class="ga-trow head" role="row"><span>' + esc(T('col_game')) + '</span><span>' + esc(T('col_author')) + '</span><span>' + esc(T('license_label')) + '</span><span class="ga-ts">' + esc(T('source')) + '</span></div>';
        S.games.slice(0, S.licShown).forEach(g => {
            h += '<div class="ga-trow" role="row"><span title="' + esc(g.name) + '">' + esc(g.name) + '</span><span title="' + esc(g.author) + '">' + esc(g.author) + '</span><span>' + licChip(g) + (g.attribution ? '' : ' <span class="ga-noattr">' + esc(T('no_attr')) + '</span>') + '</span>' +
                '<span class="ga-ts">' + (g.source ? '<a href="' + esc(g.source) + '" target="_blank" rel="noopener noreferrer">' + esc(T('source')) + '</a>' : '') + '</span></div>';
        });
        el.innerHTML = h;
        if (btn) btn.hidden = S.licShown >= S.games.length;
    }

    function saveSrc() {
        const inp = S.host && S.host.querySelector('.ga-src-in');
        if (!inp) return;
        const v = inp.value.trim();
        if (v && !/^(https?:\/\/\S+|[\w./-]+)$/i.test(v)) { inp.classList.add('bad'); return; }
        inp.classList.remove('bad');
        try { if (v) localStorage.setItem(KEY_SRC, v); else localStorage.removeItem(KEY_SRC); } catch (e) {}
        S.lic = 'all'; S.licShown = LIC_PAGE;
        load().then(() => { if (!S.host) return; fillLicSelect(); applyFilters(); renderLicTable(); });
    }

    function teardown() {
        S.timers.forEach(clearTimeout); S.timers = [];
        clearTimeout(S.searchTimer);
        if (S.io) { S.io.disconnect(); S.io = null; }
        if (S.handlers) {
            const h = S.handlers;
            h.root.removeEventListener('click', h.onClick); h.root.removeEventListener('keydown', h.onKey);
            h.root.removeEventListener('input', h.onInput); h.root.removeEventListener('change', h.onChange);
            h.root.removeEventListener('error', h.onImgErr, true);
            S.handlers = null;
        }
        if (S.host) S.host.querySelectorAll('iframe').forEach(f => { f.src = 'about:blank'; });
        S.host = null; S.tabs = [];
    }

    return { render: render, teardown: teardown };
})();

LiteApps.register('gamearchive', { setup: (win, body) => GameArchive.render(body), teardown: () => GameArchive.teardown() });
