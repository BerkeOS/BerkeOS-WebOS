(function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const host = () => document.getElementById('desktop-widgets');
    const reduced = () => document.documentElement.classList.contains('lite-reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const key = (b) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b;
    const locale = () => (typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR');
    const st = (n, t) => { if (n && n.textContent !== t) n.textContent = t; };
    let UID = 0;
    const lsGet = (k) => { try { return localStorage.getItem(key(k)); } catch (e) { return null; } };
    const lsSet = (k, v) => { try { localStorage.setItem(key(k), v); } catch (e) {} };
    const SWAP_MS = 8000, MAX_PICS = 80;

    const SAMPLE_PAL = [
        ['#ffb36b', '#c2506f', '#2b1b4a', 'Gün batımı', 0],
        ['#9fd8ff', '#3f7fd9', '#143a6b', 'Deniz', 1],
        ['#c9f0b0', '#4fa86a', '#17402c', 'Orman', 2],
        ['#f7d6ff', '#a36bd8', '#2a1a55', 'Alacakaranlık', 3],
        ['#ffe29a', '#f08a5d', '#5b2a4a', 'Çöl', 4],
        ['#bfe9ff', '#6d8fd6', '#1a2250', 'Dağ', 5]
    ];
    function sampleSvg(p, i) {
        const sun = [[250, 130, 34], [90, 100, 26], [300, 90, 22], [130, 120, 30], [210, 110, 38], [70, 90, 20]][i % 6];
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p[2] + '"/><stop offset=".55" stop-color="' + p[1] + '"/><stop offset="1" stop-color="' + p[0] + '"/></linearGradient></defs>' +
            '<rect width="400" height="300" fill="url(#a)"/><circle cx="' + sun[0] + '" cy="' + sun[1] + '" r="' + sun[2] + '" fill="#fff" opacity=".85"/>' +
            '<path d="M0 220 Q70 160 140 205 T290 190 T400 210 V300 H0z" fill="' + p[2] + '" opacity=".55"/><path d="M0 250 Q90 205 190 245 T400 235 V300 H0z" fill="' + p[2] + '" opacity=".85"/></svg>';
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }
    const SAMPLES = SAMPLE_PAL.map((p, i) => ({ name: p[3] + '.svg', src: sampleSvg(p, i), date: new Date(Date.now() - (i * 9 + 2) * 864e5).toISOString(), sample: true }));

    const Lib = {
        list: [], sig: '', ts: 0,
        dirPath() { try { return ['Kullanıcılar', VirtualFS.homeName(), 'Resimler']; } catch (e) { return null; } },
        scan() {
            this.ts = Date.now();
            const out = []; let sig = '';
            try {
                const path = this.dirPath(); let node = VirtualFS.root;
                for (const s of (path || [])) { node = node && node.children && node.children[s]; }
                const walk = (n, p, depth) => {
                    if (!n || !n.children) return;
                    Object.keys(n.children).forEach(name => {
                        if (out.length >= MAX_PICS) return;
                        const c = n.children[name];
                        if (c.type === 'folder') { if (depth < 2) walk(c, p.concat(name), depth + 1); return; }
                        if (c.type !== 'file' || typeof c.content !== 'string' || !c.content) return;
                        let ok = false; try { ok = MediaKind.kindOf(name, c.content) === 'image'; } catch (e) { ok = /^data:image\//i.test(c.content); }
                        if (!ok) return;
                        out.push({ name: name, src: c.content, date: c.modified || c.created || '', dir: p });
                        sig += name + ':' + c.content.length + '|';
                    });
                };
                walk(node, path || [], 0);
            } catch (e) {}
            const changed = sig !== this.sig;
            if (changed) {
                out.sort((a, b) => hash(a.name) - hash(b.name));
                this.list = out; this.sig = sig;
            }
            return changed;
        }
    };
    function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

    const titleOf = (p) => p ? String(p.name).replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ') : '';
    function agoOf(p) {
        if (!p || !p.date) return '';
        const t = Date.parse(p.date); if (!isFinite(t)) return '';
        const d = Math.max(0, Math.round((Date.now() - t) / 864e5));
        try {
            const r = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
            if (d < 30) return r.format(-d, 'day');
            if (d < 365) return r.format(-Math.round(d / 30), 'month');
            return r.format(-Math.round(d / 365), 'year');
        } catch (e) { return ''; }
    }

    const ldImg = '<img alt="" draggable="false" decoding="async">';
    const xfBox = (k, extra) => '<div class="ph-xf' + (extra ? ' ' + extra : '') + '" data-ph="' + k + '">' + ldImg + ldImg + '</div>';
    function setImg(box, p) {
        if (!box) return; const s = p ? p.src : '';
        if (box._s === s) return; box._s = s;
        if (s) box.src = s; else box.removeAttribute('src');
    }
    function xf(en, k, p) {
        const box = en.refs[k]; if (!box) return;
        const s = p ? p.src : ''; if (box._s === s) return; box._s = s;
        const im = box._im || (box._im = box.querySelectorAll('img')), cur = box._c | 0, nx = 1 - cur;
        if (!s) { im[0].classList.remove('on'); im[1].classList.remove('on'); return; }
        const go = () => { if (box._s !== s) return; im[nx].classList.add('on'); if (cur !== nx) im[cur].classList.remove('on'); box._c = nx; im[nx].onload = im[nx].onerror = null; };
        im[nx].onload = im[nx].onerror = go; im[nx].src = s; if (im[nx].complete && im[nx].naturalWidth) go();
    }

    const V = {};
    const def = (id, o) => { o.id = id; V[id] = o; };
    const dots = (en, k, n, i) => {
        const el = en.refs[k]; if (!el) return; const c = Math.min(n, 5), a = c ? i % c : 0, sig = c + '|' + a;
        if (el._sg === sig) return; el._sg = sig; let h = ''; for (let j = 0; j < c; j++) h += '<i' + (j === a ? ' class="on"' : '') + '></i>'; el.innerHTML = h;
    };

    def('frame', {
        w: 300, h: 210, n: 1, name: () => tl('l.photo_widgets.frame'),
        desc: () => tl('l.photo_widgets.full_bleed_photo_with_soft_crossfade_and'),
        html: () => xfBox('a') + '<div class="ph-shade"></div><div class="ph-cap"><div class="ph-cap-t"><b data-ph="t"></b><span data-ph="d"></span></div><div class="ph-dots" data-ph="dots"></div></div>',
        upd(en, P, i, n) { xf(en, 'a', P[0]); st(en.refs.t, titleOf(P[0])); st(en.refs.d, agoOf(P[0])); dots(en, 'dots', n, i); }
    });

    def('polaroid', {
        w: 230, h: 272, n: 1, name: () => tl('l.photo_widgets.polaroid'),
        desc: () => tl('l.photo_widgets.slightly_tilted_instant_photo_with_tape'),
        html: () => '<div class="ph-pl"><i class="ph-tape"></i><div class="ph-pl-img">' + xfBox('a') + '</div><span class="ph-pl-t" data-ph="t"></span></div>',
        upd(en, P) { xf(en, 'a', P[0]); st(en.refs.t, titleOf(P[0])); }
    });

    def('stack', {
        w: 250, h: 250, n: 3, name: () => tl('l.photo_widgets.stack'),
        desc: () => tl('l.photo_widgets.stacked_photos_tap_to_bring_up_the_next'),
        html: () => '<div class="ph-stk"><div class="ph-sc c2"><img data-ph="i2" alt="" draggable="false"></div><div class="ph-sc c1"><img data-ph="i1" alt="" draggable="false"></div><div class="ph-sc c0" data-ph="top"><img data-ph="i0" alt="" draggable="false"></div></div><span class="ph-stk-n" data-ph="cnt"></span>',
        upd(en, P, i, n, fresh) {
            setImg(en.refs.i0, P[0]); setImg(en.refs.i1, P[1] || P[0]); setImg(en.refs.i2, P[2] || P[0]);
            st(en.refs.cnt, (i % n + 1) + ' / ' + n);
            if (!fresh && !reduced()) { const t = en.refs.top; t.classList.remove('fly'); void t.offsetWidth; t.classList.add('fly'); }
        }
    });

    def('mosaic', {
        w: 300, h: 220, n: 5, name: () => tl('l.photo_widgets.mosaic'),
        desc: () => tl('l.photo_widgets.one_large_and_four_small_tiles_refreshin'),
        html: () => '<div class="ph-mz">' + xfBox('a', 'ph-mz0') + xfBox('b', 'ph-mz1') + xfBox('c', 'ph-mz2') + xfBox('d', 'ph-mz3') + xfBox('e', 'ph-mz4') + '</div>',
        upd(en, P) { ['a', 'b', 'c', 'd', 'e'].forEach((k, j) => xf(en, k, P[j] || P[0])); }
    });

    def('film', {
        w: 320, h: 150, n: 5, name: () => tl('l.photo_widgets.film'),
        desc: () => tl('l.photo_widgets.perforated_film_strip_with_sliding_frame'),
        html: () => '<div class="ph-fl"><div class="ph-fl-tr" data-ph="tr"><img data-ph="f0" alt="" draggable="false"><img data-ph="f1" alt="" draggable="false"><img data-ph="f2" alt="" draggable="false"><img data-ph="f3" alt="" draggable="false"><img data-ph="f4" alt="" draggable="false"></div></div><span class="ph-fl-t" data-ph="t"></span>',
        upd(en, P) { for (let j = 0; j < 5; j++) setImg(en.refs['f' + j], P[j] || P[j % Math.max(1, P.length)]); st(en.refs.t, titleOf(P[0])); },
        adv(en, done) {
            const tr = en.refs.tr; if (reduced() || en._busy) return done();
            en._busy = true; tr.style.transition = 'transform .6s cubic-bezier(.3,.7,.2,1)'; tr.style.transform = 'translateX(-100px)';
            setTimeout(() => { done(); tr.style.transition = 'none'; tr.style.transform = ''; en._busy = false; }, 640);
        }
    });

    def('memory', {
        w: 300, h: 200, n: 1, kb: true, name: () => tl('l.photo_widgets.memories'),
        desc: () => tl('l.photo_widgets.memory_card_showing_how_long_ago_the_pho'),
        html: () => xfBox('a', 'ph-kb') + '<div class="ph-shade strong"></div><span class="ph-pill">' + esc(tl('l.photo_widgets.memories')) + '</span><div class="ph-mem"><b data-ph="ago"></b><span data-ph="t"></span></div>',
        upd(en, P) { xf(en, 'a', P[0]); const a = agoOf(P[0]); st(en.refs.ago, a ? a.charAt(0).toLocaleUpperCase(locale()) + a.slice(1) : titleOf(P[0])); st(en.refs.t, a ? titleOf(P[0]) : ''); }
    });

    def('circle', {
        w: 190, h: 190, n: 1, name: () => tl('l.photo_widgets.circle'),
        desc: () => tl('l.photo_widgets.round_photo_with_a_ring_counting_down_to'),
        html: (u) => '<div class="ph-ci">' + xfBox('a') + '</div><svg class="ph-ring" viewBox="0 0 190 190" aria-hidden="true"><circle class="trk" cx="95" cy="95" r="91"/><circle class="prg" data-ph="rp" cx="95" cy="95" r="91" pathLength="100" transform="rotate(-90 95 95)" stroke-dasharray="100" stroke-dashoffset="100"/></svg>',
        upd(en, P) { xf(en, 'a', P[0]); },
        tick(en, frac) { const r = en.refs.rp; if (r) r.setAttribute('stroke-dashoffset', (100 - frac * 100).toFixed(1)); }
    });

    def('wide', {
        w: 340, h: 124, n: 1, kb: true, name: () => tl('l.photo_widgets.panorama'),
        desc: () => tl('l.photo_widgets.wide_banner_with_slow_pan_and_a_counter'),
        html: () => xfBox('a', 'ph-kb pan') + '<div class="ph-shade side"></div><div class="ph-wd"><b data-ph="t"></b><span data-ph="c"></span></div>',
        upd(en, P, i, n) { xf(en, 'a', P[0]); st(en.refs.t, titleOf(P[0])); st(en.refs.c, (i % n + 1) + ' / ' + n); }
    });
    const ORDER = ['frame', 'polaroid', 'stack', 'mosaic', 'film', 'memory', 'circle', 'wide'];

    const IC_IMG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>';
    const IC_OPEN = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    const PH = {
        live: new Map(),
        list() { try { const a = JSON.parse(lsGet('berkeos_photo_widgets') || '[]'); return Array.isArray(a) ? a.filter(i => V[i]) : []; } catch (e) { return []; } },
        save(a) { lsSet('berkeos_photo_widgets', JSON.stringify(a)); },
        build(id, demo) {
            const v = V[id], el = document.createElement('div');
            el.className = 'ph2 ph-' + id;
            if (!demo) { el.id = 'ph-' + id; el.title = tl('l.photo_widgets.tap_next_photo'); }
            el.innerHTML = '<div class="ph-in">' + v.html('ph' + (++UID) + '-') + '<div class="ph-empty" data-ph="empty">' + IC_IMG + '<b>' + esc(tl('l.photo_widgets.no_photos')) + '</b><small>' + esc(tl('l.photo_widgets.add_to_pictures')) + '</small></div></div>' +
                (demo ? '' : '<button class="ph-open" data-ph-act="open" title="' + esc(tl('l.photo_widgets.open_in_photo_viewer')) + '">' + IC_OPEN + '</button><button class="ph-x" data-ph-act="remove" title="' + esc(tl('l.photo_widgets.remove')) + '">✕</button>');
            const refs = {}; el.querySelectorAll('[data-ph]').forEach(n => { refs[n.dataset.ph] = n; });
            return { el: el, refs: refs, v: v, id: id, demo: !!demo, i: demo ? ORDER.indexOf(id) : (this.live.size), _t: Date.now() };
        },
        add(id) {
            if (!V[id] || this.live.has(id) || !host()) return;
            Lib.scan();
            const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en);
            const a = this.list(); if (a.indexOf(id) < 0) { a.push(id); this.save(a); }
            draw(en, true); this.place(en); Engine.kick();
        },
        remove(id) {
            const en = this.live.get(id); if (!en) return;
            en.el.remove(); this.live.delete(id); this.save(this.list().filter(i => i !== id));
            try { WidgetDnD.forget && WidgetDnD.forget('ph-' + id); } catch (e) {}
            if (Gallery.el) Gallery.render();
        },
        place(en) {
            try {
                if (!window.WidgetDnD || !WidgetDnD.setPos) return;
                const W = innerWidth, H = innerHeight, w = en.el.offsetWidth || en.v.w, h = Math.max(en.el.offsetHeight, en.v.h * 0.9);
                const rects = [].slice.call(document.querySelectorAll('#desktop-widgets > *, .desktop-icon, #taskbar, #apple-dock')).filter(e => e !== en.el).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
                const hit = (x, y) => rects.some(r => x < r.right + 12 && x + w > r.left - 12 && y < r.bottom + 12 && y + h > r.top - 12);
                for (let y = 40; y + h < H - 90; y += 24) for (let x = W - w - 24; x >= 24; x -= 24) if (!hit(x, y)) return WidgetDnD.setPos('ph-' + en.id, x / W, y / H);
                { const k = (this.live.size % 6) * 32; WidgetDnD.setPos('ph-' + en.id, Math.max(0, W - w - 24 - k) / W, (60 + k) / H); }
            } catch (e) {}
        },
        init() {
            Lib.scan();
            this.list().forEach(id => { if (!this.live.has(id) && host()) { const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en); draw(en, true); } });
            Engine.kick();
        },
        openGallery() { Gallery.open(); }
    };
    const picsFor = (en) => en.demo ? SAMPLES : Lib.list;
    function draw(en, fresh) {
        try {
            const L = picsFor(en), n = L.length, v = en.v;
            en.refs.empty && en.el.classList.toggle('is-empty', !n);
            if (!n) return;
            const P = []; for (let j = 0; j < v.n; j++) P.push(L[(en.i + j) % n]);
            en._cur = P[0]; v.upd(en, P, en.i, n, !!fresh);
        } catch (e) { if (!en._err) { en._err = 1; try { console.error('[PhotoWidgets] ' + en.id, e); } catch (x) {} } }
    }
    function advance(en) {
        const n = picsFor(en).length; en._t = Date.now(); if (n < 1) return;
        const go = () => { en.i = (en.i + 1) % Math.max(n, 1); draw(en, false); };
        if (en.v.adv) en.v.adv(en, go); else go();
    }

    const Engine = {
        tmo: 0,
        want() { return document.visibilityState !== 'hidden' && (PH.live.size > 0 || !!Gallery.el); },
        kick() { if (this.tmo || !this.want()) return; this.tick(); },
        tick() {
            this.tmo = 0; if (!this.want()) return;
            const now = Date.now();
            if (now - Lib.ts > 12000 && Lib.scan()) PH.live.forEach(en => { en.i = en.i % Math.max(1, Lib.list.length); draw(en, true); });
            const step = (en) => {
                const iv = en.demo ? 4500 : SWAP_MS, frac = Math.min(1, (now - en._t) / iv);
                if (en.v.tick) en.v.tick(en, frac);
                if (frac >= 1 && picsFor(en).length > 1) advance(en);
                else if (frac >= 1) en._t = now;
            };
            PH.live.forEach(step); Gallery.demos.forEach(step);
            this.tmo = setTimeout(() => this.tick(), 1000);
        }
    };

    function openExplorer() {
        try { VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Resimler']; } catch (e) {}
        try { if (typeof openApp === 'function') openApp('explorer'); } catch (e) {}
    }
    function act(e) {
        const h = host(); if (!h) return;
        const rx = e.target.closest && e.target.closest('.ph-x'); if (rx) { const rr = rx.closest('.ph2'); if (rr && h.contains(rr)) { e.stopPropagation(); e.preventDefault(); PH.remove(rr.id.slice(3)); return; } }
        if (h.classList.contains('edit-mode')) return;
        const root = e.target.closest('.ph2'); if (!root || !h.contains(root)) return;
        e.stopPropagation();
        const id = root.id.slice(3), en = PH.live.get(id), t = e.target.closest('[data-ph-act]');
        if (t && t.dataset.phAct === 'remove') { PH.remove(id); return; }
        if (!en) return;
        if (root.classList.contains('is-empty')) { openExplorer(); return; }
        if (t && t.dataset.phAct === 'open') {
            const p = en._cur;
            if (p && p.dir && typeof photoViewerOpenFile === 'function') { try { photoViewerOpenFile(p.name, p.dir, p.src); } catch (x) {} }
            return;
        }
        root.classList.add('ph-tap'); setTimeout(() => root.classList.remove('ph-tap'), 380);
        advance(en);
    }
    function onRemoveDown(e) { if (e.target.closest && (e.target.closest('.ph-x') || e.target.closest('.ph-open'))) e.stopPropagation(); }

    const IC_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
    const Gallery = {
        el: null, page: 0, demos: [],
        size() { return innerWidth <= 560 ? 2 : 4; },
        open() {
            if (this.el) return; this.page = 0;
            const b = document.createElement('div'); b.className = 'wwg-back'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
            b.innerHTML = '<div class="wwg"><div class="wwg-head"><button class="wwg-ic" data-g="close" title="' + esc(tl('l.photo_widgets.close')) + '">' + IC_BACK + '</button><h3>' + esc(tl('l.photo_widgets.photo_widgets')) + '</h3><span class="wwg-count" data-g="count"></span></div>' +
                '<div class="wwg-grid" data-g="grid"></div><div class="wwg-pager"><button class="wwg-ic" data-g="prev" aria-label="prev"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><span data-g="pg"></span><button class="wwg-ic" data-g="next" aria-label="next"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div>' +
                '<div class="wwg-note">' + esc(tl('l.photo_widgets.previews_use_sample_images_added_widgets')) + '</div></div>';
            document.body.appendChild(b); this.el = b;
            b.addEventListener('click', (e) => {
                if (e.target === b) return this.close();
                const g = e.target.closest('[data-g]'); if (!g) return; const k = g.dataset.g, pages = Math.ceil(ORDER.length / this.size());
                if (k === 'close') this.close(); else if (k === 'prev') { this.page = (this.page - 1 + pages) % pages; this.render(); } else if (k === 'next') { this.page = (this.page + 1) % pages; this.render(); }
                else if (k === 'toggle') { const id = g.dataset.id; if (PH.live.has(id)) PH.remove(id); else PH.add(id); this.render(); }
            });
            this._key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } else if (e.key === 'ArrowRight') b.querySelector('[data-g=next]').click(); else if (e.key === 'ArrowLeft') b.querySelector('[data-g=prev]').click(); };
            document.addEventListener('keydown', this._key, true); this.render(); b.querySelector('[data-g=close]').focus(); Engine.kick();
        },
        close() { if (!this.el) return; document.removeEventListener('keydown', this._key, true); this.el.remove(); this.el = null; this.demos = []; },
        render() {
            const b = this.el; if (!b) return; const sz = this.size(), pages = Math.ceil(ORDER.length / sz); this.page = Math.min(this.page, pages - 1);
            const ids = ORDER.slice(this.page * sz, this.page * sz + sz), grid = b.querySelector('[data-g=grid]'); grid.innerHTML = ''; this.demos = [];
            ids.forEach(id => {
                const v = V[id], on = PH.live.has(id), tile = document.createElement('div'); tile.className = 'wwg-tile';
                tile.innerHTML = '<div class="wwg-prev"></div><div class="wwg-foot"><div class="wwg-name">' + esc(v.name()) + '<small>' + esc(v.desc()) + '</small></div><button class="wwg-add' + (on ? ' on' : '') + '" data-g="toggle" data-id="' + id + '">' + esc(on ? tl('l.photo_widgets.remove') : tl('l.photo_widgets.add')) + '</button></div>';
                const en = PH.build(id, true), pv = tile.querySelector('.wwg-prev'); pv.appendChild(en.el); grid.appendChild(tile);
                draw(en, true);
                const sc = Math.min((pv.clientWidth - 24) / v.w, (pv.clientHeight - 20) / (en.el.offsetHeight || v.h), 1);
                en.el.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
                this.demos.push(en);
            });
            b.querySelector('[data-g=pg]').textContent = (this.page + 1) + ' / ' + pages;
            b.querySelector('[data-g=count]').textContent = PH.live.size ? (PH.live.size + ' ' + tl('l.photo_widgets.active')) : '';
            Engine.kick();
        }
    };

    function boot() {
        const h = host(); if (!h) return;
        h.addEventListener('click', act, true); h.addEventListener('pointerdown', onRemoveDown, true);
        document.addEventListener('visibilitychange', () => Engine.kick());
        PH.init();
    }
    window.PhotoWidgets = PH;
    PH._test = { Lib: Lib, V: V, ORDER: ORDER, SAMPLES: SAMPLES, agoOf: agoOf, titleOf: titleOf };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
