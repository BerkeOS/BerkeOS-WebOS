(function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const host = () => document.getElementById('desktop-widgets');
    const reduced = () => document.documentElement.classList.contains('lite-reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const key = (b) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b;
    const lang = () => (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
    const locale = () => (typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR');
    const p2 = (n) => String(n).padStart(2, '0');
    const cap = (s) => s ? s.charAt(0).toLocaleUpperCase(locale()) + s.slice(1) : s;
    const up = (s) => String(s).toLocaleUpperCase(locale());
    const st = (n, t) => { if (n && n.textContent !== t) n.textContent = t; };
    const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
    let UID = 0;
    const uid = () => 'ck' + (++UID) + '-';
    const lsGet = (k) => { try { return localStorage.getItem(key(k)); } catch (e) { return null; } };
    const lsSet = (k, v) => { try { localStorage.setItem(key(k), v); } catch (e) {} };

    const Pref = {
        _k: null, _h12: false, _ws: 0,
        sync() {
            const k = key('berkeos_clock_pref'); if (k === this._k) return; this._k = k;
            let o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
            this._h12 = (o && typeof o.h12 === 'boolean') ? o.h12 : lang() === 'en';
            this._ws = (o && Number.isInteger(o.ws) && o.ws >= 0) ? o.ws : 0;
        },
        save() { try { localStorage.setItem(key('berkeos_clock_pref'), JSON.stringify({ h12: this._h12, ws: this._ws })); } catch (e) {} },
        h12() { this.sync(); return this._h12; },
        setH12(v) { this.sync(); this._h12 = !!v; this.save(); },
        ws() { this.sync(); return this._ws; },
        setWs(n) { this.sync(); this._ws = n; this.save(); }
    };
    const hourStr = (h, pad) => { if (Pref.h12()) { const x = h % 12 || 12; return pad ? p2(x) : String(x); } return p2(h); };
    const apStr = (h) => Pref.h12() ? (h < 12 ? 'AM' : 'PM') : '';

    const PAL = {
        dawn: ['#f7a46a', '#7a5cc4', '#ffd29a', '#ff7eb6'],
        day: ['#4fb0ff', '#2a63e0', '#6ee7ff', '#7c8cff'],
        dusk: ['#ff8a5c', '#5a3d9e', '#ffc46b', '#ff5e9c'],
        night: ['#1d2c66', '#090d26', '#7aa2ff', '#b784ff']
    };
    function setBucket(en, h) {
        const b = h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
        if (en._b === b) return; en._b = b;
        const p = PAL[b], s = en.el.style;
        s.setProperty('--k1', p[0]); s.setProperty('--k2', p[1]); s.setProperty('--ka', p[2]); s.setProperty('--kb', p[3]);
        en.el.classList.toggle('is-night', b === 'night');
    }

    const TR1 = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], TR10 = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];
    const trNum = (n) => n < 10 ? TR1[n] : TR10[Math.floor(n / 10)] + (n % 10 ? ' ' + TR1[n % 10] : '');
    const EN1 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
    const enNum = (n) => n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? '-' + EN1[n % 10] : '');
    const hourWords = (h) => lang() === 'tr' ? trNum(h) : enNum(h);
    const minWords = (m) => lang() === 'tr'
        ? (m === 0 ? 'tam' : (m < 10 ? 'sıfır ' + TR1[m] : trNum(m)))
        : (m === 0 ? 'o’clock' : (m < 10 ? 'oh ' + EN1[m] : enNum(m)));

    function weekNo(d) {
        const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), dn = t.getUTCDay() || 7;
        t.setUTCDate(t.getUTCDate() + 4 - dn);
        const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
        return Math.ceil(((t - y0) / 864e5 + 1) / 7);
    }
    function firstDow() {
        try {
            const l = new Intl.Locale(locale()), wi = typeof l.getWeekInfo === 'function' ? l.getWeekInfo() : l.weekInfo;
            if (wi && wi.firstDay) return wi.firstDay % 7;
        } catch (e) {}
        return lang() === 'en' ? 0 : 1;
    }

    const FMT = {};
    function tf(z, h12) {
        const k = 't|' + (z || '') + '|' + h12 + '|' + locale();
        return FMT[k] || (FMT[k] = new Intl.DateTimeFormat(locale(), { timeZone: z || undefined, hour: '2-digit', minute: '2-digit', hourCycle: h12 ? 'h12' : 'h23' }));
    }
    function pf(z) {
        const k = 'p|' + (z || '');
        return FMT[k] || (FMT[k] = new Intl.DateTimeFormat('en-US', { timeZone: z || undefined, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    }
    function zp(z, d) {
        const o = {}; pf(z).formatToParts(d).forEach(p => { if (p.type !== 'literal') o[p.type] = +p.value; });
        if (o.hour === 24) o.hour = 0; return o;
    }
    const diffTxt = (min) => {
        if (!min) return tl('l.clock_widgets.same_time');
        const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
        return (min > 0 ? '+' : '−') + h + (m ? ':' + p2(m) : '') + tl('l.clock_widgets.h');
    };
    const C = (z, key) => ({ z: z, n: key });
    const WSETS = [
        [{ local: true }, C('Europe/London', 'l.clock_widgets.london'), C('America/New_York', 'l.clock_widgets.new_york'), C('Asia/Tokyo', 'l.clock_widgets.tokyo')],
        [C('Europe/Berlin', 'l.clock_widgets.berlin'), C('Asia/Dubai', 'l.clock_widgets.dubai'), C('Asia/Singapore', 'l.clock_widgets.singapore'), C('Australia/Sydney', 'l.clock_widgets.sydney')],
        [C('America/Los_Angeles', 'l.clock_widgets.los_angeles'), C('America/Sao_Paulo', 'l.clock_widgets.sao_paulo'), C('Europe/Paris', 'l.clock_widgets.paris'), C('Asia/Kolkata', 'l.clock_widgets.mumbai')]
    ];
    function localCity() {
        let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
        const nm = z ? z.split('/').pop().replace(/_/g, ' ') : tl('l.clock_widgets.local');
        return { local: true, z: undefined, n: [nm, nm, nm, nm] };
    }
    const SUN_S = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="#ffc933"/><g stroke="#ffc933" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/></g></svg>';
    const MOON_S = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.4a8.8 8.8 0 1 0 5.1 13.9A7.4 7.4 0 0 1 15.5 3.4z" fill="#dfe6ff"/><circle cx="18.5" cy="6.5" r=".9" fill="#fff"/></svg>';

    const SW = {
        st: null, _k: null,
        get() {
            const k = key('berkeos_clock_sw');
            if (this.st && this._k === k) return this.st; this._k = k;
            let o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
            const s = { run: false, t0: 0, acc: 0, laps: [] };
            if (o && typeof o === 'object') {
                s.acc = Math.max(0, Math.min(num(o.acc, 0), 99 * 36e5)); s.t0 = num(o.t0, 0);
                s.run = !!o.run && s.t0 > 0 && s.t0 <= Date.now() + 5000;
                if (Array.isArray(o.laps)) s.laps = o.laps.filter(x => typeof x === 'number' && isFinite(x) && x >= 0).slice(-50);
            }
            return (this.st = s);
        },
        save() { try { localStorage.setItem(key('berkeos_clock_sw'), JSON.stringify(this.st)); } catch (e) {} },
        ms() { const s = this.get(); return s.acc + (s.run ? Math.max(0, Date.now() - s.t0) : 0); },
        toggle() { const s = this.get(); if (s.run) { s.acc += Math.max(0, Date.now() - s.t0); s.run = false; } else { s.t0 = Date.now(); s.run = true; } this.save(); },
        lap() { const s = this.get(); if (!s.run) return; s.laps.push(this.ms()); if (s.laps.length > 50) s.laps.shift(); this.save(); },
        reset() { const s = this.get(); if (s.run) return; s.acc = 0; s.laps = []; this.save(); }
    };
    function fmtMs(ms) {
        const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60, cs = Math.floor(ms / 10) % 100;
        return { main: (h ? h + ':' + p2(m) : p2(m)) + ':' + p2(s), cs: '.' + p2(cs), long: h > 0 };
    }

    function fit(el) {
        if (!el) return;
        const run = () => {
            el.style.fontSize = '';
            const sw = el.scrollWidth, cw = el.clientWidth;
            if (cw > 0 && sw > cw + 1) el.style.fontSize = Math.floor(parseFloat(getComputedStyle(el).fontSize) * cw / sw * 0.97) + 'px';
        };
        if (el.isConnected) run(); else requestAnimationFrame(run);
    }

    const V = {};
    const def = (id, o) => { o.id = id; V[id] = o; };
    const ang = (el, a) => { if (!el) return; const v = a.toFixed(2); if (el._a !== v) { el._a = v; el.setAttribute('transform', 'rotate(' + v + ' 100 100)'); } };

    def('digital', {
        w: 316, h: 196, name: () => tl('l.clock_widgets.digital'),
        desc: () => tl('l.clock_widgets.big_thin_time_seconds_and_day_progress'),
        html: () => '<div class="ck-dg-top"><span data-ck="wd"></span><span class="ck-pill" data-ck="pct"></span></div>' +
            '<div class="ck-dg-time"><span data-ck="h"></span><i class="ck-colon">:</i><span data-ck="m"></span><span class="ck-dg-side"><b data-ck="s"></b><em data-ck="ap"></em></span></div>' +
            '<div class="ck-dg-date" data-ck="date"></div><div class="ck-dbar"><i data-ck="bar"></i></div>',
        update(en, d) {
            const r = en.refs, h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
            st(r.h, hourStr(h, false)); st(r.m, p2(m)); st(r.s, p2(s)); st(r.ap, apStr(h));
            const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '|' + locale();
            if (en._dk !== dk) {
                en._dk = dk;
                st(r.wd, up(d.toLocaleDateString(locale(), { weekday: 'long' })));
                st(r.date, d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }));
            }
            const p = (h * 3600 + m * 60 + s) / 86400, w = (p * 100).toFixed(2) + '%';
            if (r.bar._w !== w) { r.bar._w = w; r.bar.style.width = w; }
            st(r.pct, tl('l.clock_widgets.day') + ' ' + Math.round(p * 100) + '%');
        }
    });

    def('ring', {
        w: 200, h: 200, glass: true, name: () => tl('l.clock_widgets.ring'),
        desc: () => tl('l.clock_widgets.seconds_ring_with_stacked_big_digits'),
        smooth: () => !reduced(),
        html: (u) => '<svg class="ck-rsvg" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="' + u + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--ka)"/><stop offset="1" style="stop-color:var(--kb)"/></linearGradient></defs>' +
            '<circle class="trk" cx="100" cy="100" r="90"/><circle class="trk2" cx="100" cy="100" r="76"/>' +
            '<circle class="min" data-ck="rm" cx="100" cy="100" r="76" pathLength="100" transform="rotate(-90 100 100)" stroke-dasharray="100" stroke-dashoffset="100"/>' +
            '<circle class="sec" data-ck="rs" cx="100" cy="100" r="90" pathLength="100" stroke="url(#' + u + 'g)" transform="rotate(-90 100 100)" stroke-dasharray="100" stroke-dashoffset="100"/>' +
            '<circle class="head" data-ck="rh" cx="100" cy="10" r="4.5"/></svg>' +
            '<div class="ck-rc"><b data-ck="h"></b><b data-ck="m"></b><small data-ck="ap"></small></div>',
        update(en, d) {
            const r = en.refs, h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), ms = reduced() ? 0 : d.getMilliseconds();
            st(r.h, hourStr(h, true)); st(r.m, p2(m)); st(r.ap, apStr(h));
            const ps = (s + ms / 1000) / 60, pm = (m + s / 60) / 60, a = ps * Math.PI * 2 - Math.PI / 2;
            r.rs.setAttribute('stroke-dashoffset', (100 - ps * 100).toFixed(2));
            r.rm.setAttribute('stroke-dashoffset', (100 - pm * 100).toFixed(2));
            r.rh.setAttribute('cx', (100 + 90 * Math.cos(a)).toFixed(2)); r.rh.setAttribute('cy', (100 + 90 * Math.sin(a)).toFixed(2));
        }
    });

    def('analog', {
        w: 224, h: 224, glass: true, name: () => tl('l.clock_widgets.analog'),
        desc: () => tl('l.clock_widgets.classic_dial_with_sweeping_second_hand_a'),
        smooth: () => !reduced(),
        html: () => {
            let tk = '', nm = '';
            for (let i = 0; i < 60; i++) {
                const a = (i * 6 - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), mj = i % 5 === 0, r1 = mj ? 76 : 84;
                tk += '<line class="tk' + (mj ? ' mj' : '') + '" x1="' + (100 + c * r1).toFixed(2) + '" y1="' + (100 + s * r1).toFixed(2) + '" x2="' + (100 + c * 92).toFixed(2) + '" y2="' + (100 + s * 92).toFixed(2) + '"/>';
            }
            for (let n = 1; n <= 12; n++) {
                const a = (n * 30 - 90) * Math.PI / 180;
                nm += '<text x="' + (100 + Math.cos(a) * 62).toFixed(2) + '" y="' + (100 + Math.sin(a) * 62).toFixed(2) + '">' + n + '</text>';
            }
            return '<svg class="ck-asvg" viewBox="0 0 200 200" aria-hidden="true"><circle class="ring" cx="100" cy="100" r="97"/>' + tk + nm +
                '<text class="brand" x="100" y="76">BERKEOS</text>' +
                '<g class="dt"><rect x="74" y="128" width="52" height="19" rx="9.5"/><text data-ck="dt" x="100" y="138">–</text></g>' +
                '<g class="hands"><g data-ck="hh"><line class="hand" x1="100" y1="110" x2="100" y2="58" stroke-width="5.2"/></g>' +
                '<g data-ck="hm"><line class="hand" x1="100" y1="112" x2="100" y2="28" stroke-width="3.4"/></g>' +
                '<g data-ck="hs"><line class="hand hs" x1="100" y1="120" x2="100" y2="20" stroke-width="1.6"/><circle class="hs-dot" cx="100" cy="100" r="4.6"/></g></g>' +
                '<circle class="cap" cx="100" cy="100" r="2.2"/></svg>';
        },
        update(en, d) {
            const r = en.refs, h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), ms = reduced() ? 0 : d.getMilliseconds();
            ang(r.hh, ((h % 12) + m / 60 + s / 3600) * 30);
            ang(r.hm, (m + (s + ms / 1000) / 60) * 6);
            ang(r.hs, (s + ms / 1000) * 6);
            const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '|' + locale();
            if (en._dk !== dk) { en._dk = dk; st(r.dt, up(d.toLocaleDateString(locale(), { weekday: 'short' }).replace(/\./g, '')) + ' ' + d.getDate()); }
        }
    });

    const flipCard = (n) => '<div class="ck-fc" data-ck="' + n + '"><div class="ck-fh ck-t"><span>00</span></div><div class="ck-fh ck-b"><span>00</span></div><div class="ck-fh ck-ft"><span>00</span></div><div class="ck-fh ck-fb"><span>00</span></div></div>';
    function flipSet(c, val) {
        if (!c) return;
        const sp = c.querySelectorAll('span');
        if (c._v === undefined) { c._v = val; sp.forEach(x => { x.textContent = val; }); return; }
        if (c._v === val) return;
        const old = c._v; c._v = val; clearTimeout(c._t);
        if (reduced()) { sp.forEach(x => { x.textContent = val; }); c.classList.remove('go'); return; }
        c.classList.remove('go');
        sp[0].textContent = val; sp[1].textContent = old; sp[2].textContent = old; sp[3].textContent = val;
        void c.offsetWidth; c.classList.add('go');
        c._t = setTimeout(() => { sp[1].textContent = val; c.classList.remove('go'); }, 640);
    }
    def('flip', {
        w: 296, h: 190, name: () => tl('l.clock_widgets.flip'),
        desc: () => tl('l.clock_widgets.retro_clock_with_flipping_cards'),
        html: () => '<div class="ck-fcs">' + flipCard('fh') + flipCard('fm') + '</div><div class="ck-fl"><span data-ck="date"></span><span data-ck="ap"></span></div>',
        update(en, d) {
            const r = en.refs, h = d.getHours();
            flipSet(r.fh, hourStr(h, true)); flipSet(r.fm, p2(d.getMinutes())); st(r.ap, apStr(h));
            const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '|' + locale();
            if (en._dk !== dk) { en._dk = dk; st(r.date, cap(d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }))); }
        }
    });

    def('world', {
        w: 300, h: 300, glass: true, name: () => tl('l.clock_widgets.world'),
        desc: () => tl('l.clock_widgets.4_cities_with_day_night_strip_tap_to_swi'),
        html: () => {
            let rows = '';
            for (let i = 0; i < 4; i++) rows += '<div class="ck-wl-row"><span class="ck-wl-ic" data-ck="i' + i + '"></span><div class="ck-wl-n"><b data-ck="n' + i + '"></b><span data-ck="s' + i + '"></span></div>' +
                '<div class="ck-wl-t"><span data-ck="t' + i + '"></span><small data-ck="a' + i + '"></small></div><div class="ck-wl-strip"><i data-ck="m' + i + '"></i></div></div>';
            return '<div class="ck-wl-head"><span>' + esc(tl('l.clock_widgets.world_clock')) + '</span><span data-ck="set"></span></div>' + rows;
        },
        update(en, d) {
            const r = en.refs, h12 = Pref.h12(), si = Pref.ws() % WSETS.length, sk = si + '|' + lang();
            if (en._ws !== sk) {
                en._ws = sk; en._c = WSETS[si].map(c => c.local ? localCity() : c);
                en._c.forEach((c, i) => { st(r['n' + i], tl(c.n)); en['_d' + i] = undefined; });
                st(r.set, (si + 1) + ' / ' + WSETS.length);
            }
            let loc; try { loc = zp(undefined, d); } catch (e) { return; }
            const locUTC = Date.UTC(loc.year, loc.month - 1, loc.day, loc.hour, loc.minute, loc.second), locDay = Math.floor(Date.UTC(loc.year, loc.month - 1, loc.day) / 864e5);
            for (let i = 0; i < 4; i++) {
                const c = en._c[i]; let z = loc, hs, mi, ap = '';
                try { z = zp(c.z, d); } catch (e) { z = loc; }
                try { tf(c.z, h12).formatToParts(d).forEach(p => { if (p.type === 'hour') hs = p.value; else if (p.type === 'minute') mi = p.value; else if (p.type === 'dayPeriod') ap = p.value; }); } catch (e) {}
                if (hs === undefined) { hs = p2(z.hour); mi = p2(z.minute); }
                st(r['t' + i], hs + ':' + mi); st(r['a' + i], ap);
                const diff = Math.round((Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute, z.second) - locUTC) / 60000), dd = Math.floor(Date.UTC(z.year, z.month - 1, z.day) / 864e5) - locDay;
                st(r['s' + i], c.local ? tl('l.clock_widgets.local_time') : ((dd === 0 ? tl('l.clock_widgets.today') : dd > 0 ? tl('l.clock_widgets.tomorrow') : tl('l.clock_widgets.yesterday')) + ' · ' + diffTxt(diff)));
                const hf = z.hour + z.minute / 60, day = hf >= 6 && hf < 18;
                if (en['_d' + i] !== day) { en['_d' + i] = day; r['i' + i].innerHTML = day ? SUN_S : MOON_S; }
                const lp = (hf / 24 * 100).toFixed(1) + '%'; if (r['m' + i]._l !== lp) { r['m' + i]._l = lp; r['m' + i].style.left = lp; }
            }
        },
        click() { Pref.setWs((Pref.ws() + 1) % WSETS.length); }
    });

    def('words', {
        w: 300, h: 190, name: () => tl('l.clock_widgets.words'),
        desc: () => tl('l.clock_widgets.typographic_clock_that_spells_the_time'),
        html: () => '<div class="ck-wd-top"><span data-ck="greet"></span><span data-ck="wd"></span></div><div class="ck-wd-h" data-ck="wh"></div><div class="ck-wd-m" data-ck="wm"></div><div class="ck-wd-f" data-ck="dt"></div>',
        update(en, d) {
            const r = en.refs, h = d.getHours(), m = d.getMinutes(), hh = Pref.h12() ? (h % 12 || 12) : h, k = hh + '|' + m + '|' + lang() + '|' + d.getDate();
            if (en._wk === k) return;
            const first = en._wk === undefined, oh = en._wh, om = en._wm; en._wk = k;
            const th = up(hourWords(hh)), tm = up(minWords(m)); en._wh = th; en._wm = tm;
            st(r.wh, th); st(r.wm, tm); fit(r.wh); fit(r.wm);
            st(r.greet, h >= 5 && h < 12 ? tl('l.clock_widgets.good_morning') : h >= 12 && h < 17 ? tl('l.clock_widgets.good_afternoon') : h >= 17 && h < 22 ? tl('l.clock_widgets.good_evening') : tl('l.clock_widgets.good_night'));
            st(r.wd, up(d.toLocaleDateString(locale(), { weekday: 'short' }).replace(/\./g, '')));
            st(r.dt, d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }));
            if (!first && !reduced()) {
                [[r.wh, th !== oh], [r.wm, tm !== om]].forEach(x => { if (x[1]) { x[0].classList.remove('swap'); void x[0].offsetWidth; x[0].classList.add('swap'); } });
            }
        }
    });

    def('calendar', {
        w: 300, h: 330, glass: true, name: () => tl('l.clock_widgets.calendar'),
        desc: () => tl('l.clock_widgets.time_month_grid_today_highlight_and_week'),
        html: () => '<div class="ck-cal-head"><div><b data-ck="mo"></b><span data-ck="yr"></span></div><div class="ck-cal-time"><b data-ck="tm"></b><small data-ck="wk"></small></div></div><div class="ck-cal-wd" data-ck="wds"></div><div class="ck-cal-grid" data-ck="grid"></div>',
        update(en, d) {
            const r = en.refs, h = d.getHours(), m = d.getMinutes();
            st(r.tm, hourStr(h, false) + ':' + p2(m) + (Pref.h12() ? ' ' + apStr(h) : ''));
            const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '|' + locale();
            if (en._dk === dk) return; en._dk = dk;
            const y = d.getFullYear(), mo = d.getMonth(), fd = firstDow();
            st(r.mo, cap(d.toLocaleDateString(locale(), { month: 'long' }))); st(r.yr, String(y));
            st(r.wk, tl('l.clock_widgets.week') + ' ' + weekNo(d));
            let wds = ''; for (let i = 0; i < 7; i++) wds += '<span>' + esc(new Date(2024, 0, 7 + ((fd + i) % 7)).toLocaleDateString(locale(), { weekday: 'short' }).replace(/\./g, '').slice(0, 2)) + '</span>';
            r.wds.innerHTML = wds;
            const lead = (new Date(y, mo, 1).getDay() - fd + 7) % 7; let g = '';
            for (let i = 0; i < 42; i++) {
                const c = new Date(y, mo, 1 - lead + i), cls = [];
                if (c.getMonth() !== mo) cls.push('o');
                if (c.getDay() === 0 || c.getDay() === 6) cls.push('we');
                if (c.getMonth() === mo && c.getDate() === d.getDate()) cls.push('td');
                g += '<span' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + '>' + c.getDate() + '</span>';
            }
            r.grid.innerHTML = g;
        }
    });

    def('stopwatch', {
        w: 260, h: 290, glass: true, noToggle: true, name: () => tl('l.clock_widgets.stopwatch'),
        desc: () => tl('l.clock_widgets.start_lap_reset_state_is_saved'),
        smooth: (en) => en.demo ? true : SW.get().run,
        html: () => '<div class="ck-sw-ring"><svg viewBox="0 0 150 150" aria-hidden="true"><circle class="trk" cx="75" cy="75" r="68"/>' +
            '<circle class="prg" data-ck="rp" cx="75" cy="75" r="68" pathLength="100" transform="rotate(-90 75 75)" stroke-dasharray="100" stroke-dashoffset="100"/>' +
            '<circle class="head" data-ck="rh" cx="75" cy="7" r="4.2"/></svg><div class="ck-sw-t" data-ck="tt"><span><b data-ck="mm">00:00</b><em data-ck="cs">.00</em></span></div></div>' +
            '<div class="ck-sw-laps" data-ck="laps"></div>' +
            '<div class="ck-sw-btns"><button class="ck-swb" data-ck="b1" data-ck-act="lap"></button><button class="ck-swb" data-ck="b2" data-ck-act="toggle"></button></div>',
        update(en) {
            const r = en.refs; let ms, run, laps;
            if (en.demo) { if (!en._t0) en._t0 = performance.now(); ms = 83120 + (performance.now() - en._t0); run = true; laps = [31240, 62880]; }
            else { const s = SW.get(); ms = SW.ms(); run = s.run; laps = s.laps; }
            const f = fmtMs(ms);
            st(r.mm, f.main); st(r.cs, f.cs);
            if (en._lg !== f.long) { en._lg = f.long; r.tt.classList.toggle('sm', f.long); }
            const p = (ms % 60000) / 60000, a = p * Math.PI * 2 - Math.PI / 2;
            r.rp.setAttribute('stroke-dashoffset', (100 - p * 100).toFixed(2));
            r.rh.setAttribute('cx', (75 + 68 * Math.cos(a)).toFixed(2)); r.rh.setAttribute('cy', (75 + 68 * Math.sin(a)).toFixed(2));
            const sig = run + '|' + (ms > 0) + '|' + laps.length + '|' + lang();
            if (en._sg === sig) return; en._sg = sig;
            const hasT = ms > 0;
            st(r.b1, run ? tl('l.clock_widgets.lap') : tl('l.clock_widgets.reset'));
            r.b1.dataset.ckAct = run ? 'lap' : 'reset'; r.b1.classList.toggle('dis', !hasT);
            st(r.b2, run ? tl('l.clock_widgets.stop') : (hasT ? tl('l.clock_widgets.resume') : tl('l.clock_widgets.start')));
            r.b2.classList.toggle('stop', run); r.b2.classList.toggle('go', !run);
            let lh = ''; for (let i = laps.length - 1, n = 0; i >= 0 && n < 2; i--, n++) { const dur = fmtMs(laps[i] - (laps[i - 1] || 0)); lh += '<div><span>' + esc(tl('l.clock_widgets.lap')) + ' ' + (i + 1) + '</span><b>' + dur.main + dur.cs + '</b></div>'; }
            r.laps.innerHTML = lh;
        },
        act(en, a) {
            if (en.demo) return;
            if (a === 'toggle') SW.toggle(); else if (a === 'lap') SW.lap(); else if (a === 'reset') SW.reset();
            en._sg = ''; CK.refresh();
        }
    });
    const ORDER = ['digital', 'ring', 'analog', 'flip', 'world', 'words', 'calendar', 'stopwatch'];

    const CK = {
        live: new Map(),
        list() { try { const a = JSON.parse(lsGet('berkeos_clock_widgets') || '[]'); return Array.isArray(a) ? a.filter(i => V[i]) : []; } catch (e) { return []; } },
        save(a) { lsSet('berkeos_clock_widgets', JSON.stringify(a)); },
        build(id, demo) {
            const v = V[id], el = document.createElement('div');
            el.className = 'ck2 ck-' + id + (v.glass ? ' ck-glass' : '');
            if (!demo) {
                el.id = 'ck-' + id;
                if (!v.noToggle && id !== 'analog') el.title = id === 'world' ? tl('l.clock_widgets.tap_change_cities') : tl('l.clock_widgets.tap_12_24_h');
            }
            el.innerHTML = '<div class="ck-in">' + v.html(uid()) + '</div>' + (demo ? '' : '<button class="ck-x" data-ck-act="remove" title="' + esc(tl('l.clock_widgets.remove')) + '">✕</button>');
            const refs = {}; el.querySelectorAll('[data-ck]').forEach(n => { refs[n.dataset.ck] = n; });
            return { el: el, refs: refs, v: v, id: id, demo: !!demo, _b: '' };
        },
        add(id) {
            if (!V[id] || this.live.has(id) || !host()) return;
            const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en);
            const a = this.list(); if (a.indexOf(id) < 0) { a.push(id); this.save(a); }
            draw(en, new Date()); this.place(en); Engine.kick();
        },
        remove(id) {
            const en = this.live.get(id); if (!en) return;
            en.el.remove(); this.live.delete(id); this.save(this.list().filter(i => i !== id));
            try { WidgetDnD.forget && WidgetDnD.forget('ck-' + id); } catch (e) {}
            if (Gallery.el) Gallery.render();
        },
        place(en) {
            try {
                if (!window.WidgetDnD || !WidgetDnD.setPos) return;
                const W = innerWidth, H = innerHeight, w = en.el.offsetWidth || en.v.w, h = Math.max(en.el.offsetHeight, en.v.h * 0.9);
                const rects = [].slice.call(document.querySelectorAll('#desktop-widgets > *, .desktop-icon, #taskbar, #apple-dock')).filter(e => e !== en.el).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
                const hit = (x, y) => rects.some(r => x < r.right + 12 && x + w > r.left - 12 && y < r.bottom + 12 && y + h > r.top - 12);
                for (let y = 40; y + h < H - 90; y += 24) for (let x = W - w - 24; x >= 24; x -= 24) if (!hit(x, y)) return WidgetDnD.setPos('ck-' + en.id, x / W, y / H);
                { const k = (this.live.size % 6) * 32; WidgetDnD.setPos('ck-' + en.id, Math.max(0, W - w - 24 - k) / W, (60 + k) / H); }
            } catch (e) {}
        },
        init() {
            this.list().forEach(id => { if (!this.live.has(id) && host()) { const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en); draw(en, new Date()); } });
            Engine.kick();
        },
        refresh() {
            const d = new Date(); this.live.forEach(en => draw(en, d)); Gallery.demos.forEach(en => draw(en, d));
            clearTimeout(Engine.tmo); Engine.tmo = 0; Engine.kick();
        },
        openGallery() { Gallery.open(); }
    };
    function draw(en, d) {
        try { setBucket(en, d.getHours()); en.v.update(en, d); }
        catch (e) { if (!en._err) { en._err = 1; try { console.error('[ClockWidgets] ' + en.id, e); } catch (x) {} } }
    }

    const Engine = {
        raf: 0, tmo: 0, last: 0,
        want() { return document.visibilityState !== 'hidden' && (CK.live.size > 0 || !!Gallery.el); },
        smooth() {
            let s = false;
            CK.live.forEach(en => { if (!s && en.v.smooth && en.v.smooth(en)) s = true; });
            if (!s && Gallery.el) s = Gallery.demos.some(en => en.v.smooth && en.v.smooth(en));
            return s;
        },
        kick() { if (this.raf || this.tmo || !this.want()) return; this.tick(true); },
        tick(forced) {
            if (!this.want()) return;
            const t = performance.now();
            if (forced || t - this.last >= 30) {
                this.last = t; const d = new Date();
                CK.live.forEach(en => draw(en, d)); Gallery.demos.forEach(en => draw(en, d));
            }
            if (this.smooth()) this.raf = requestAnimationFrame(() => { this.raf = 0; this.tick(); });
            else this.tmo = setTimeout(() => { this.tmo = 0; this.tick(true); }, 1000 - (Date.now() % 1000) + 5);
        }
    };

    function act(e) {
        const h = host(); if (!h) return;
        const rx = e.target.closest && e.target.closest('.ck-x'); if (rx) { const rr = rx.closest('.ck2'); if (rr && h.contains(rr)) { e.stopPropagation(); e.preventDefault(); CK.remove(rr.id.slice(3)); return; } }
        if (h.classList.contains('edit-mode')) return;
        const root = e.target.closest('.ck2'); if (!root || !h.contains(root)) return;
        e.stopPropagation();
        const id = root.id.slice(3), en = CK.live.get(id), t = e.target.closest('[data-ck-act]');
        if (t && t.dataset.ckAct === 'remove') { CK.remove(id); return; }
        if (!en) return;
        if (t && en.v.act) { en.v.act(en, t.dataset.ckAct); return; }
        if (en.v.click) en.v.click(en);
        else if (!en.v.noToggle && id !== 'analog') Pref.setH12(!Pref.h12());
        else return;
        root.classList.add('ck-tap'); setTimeout(() => root.classList.remove('ck-tap'), 380);
        CK.refresh();
    }
    function onRemoveDown(e) { if (e.target.closest && (e.target.closest('.ck-x') || e.target.closest('.ck-swb'))) e.stopPropagation(); }

    const IC_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
    const Gallery = {
        el: null, page: 0, demos: [],
        size() { return innerWidth <= 560 ? 2 : 4; },
        open() {
            if (this.el) return; this.page = 0;
            const b = document.createElement('div'); b.className = 'wwg-back'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
            b.innerHTML = '<div class="wwg"><div class="wwg-head"><button class="wwg-ic" data-g="close" title="' + esc(tl('l.clock_widgets.close')) + '">' + IC_BACK + '</button><h3>' + esc(tl('l.clock_widgets.clock_widgets')) + '</h3><span class="wwg-count" data-g="count"></span></div>' +
                '<div class="wwg-grid" data-g="grid"></div><div class="wwg-pager"><button class="wwg-ic" data-g="prev" aria-label="prev"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><span data-g="pg"></span><button class="wwg-ic" data-g="next" aria-label="next"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div>' +
                '<div class="wwg-note">' + esc(tl('l.clock_widgets.previews_run_live_added_widgets_can_be_d')) + '</div></div>';
            document.body.appendChild(b); this.el = b;
            b.addEventListener('click', (e) => {
                if (e.target === b) return this.close();
                const g = e.target.closest('[data-g]'); if (!g) return; const k = g.dataset.g, pages = Math.ceil(ORDER.length / this.size());
                if (k === 'close') this.close(); else if (k === 'prev') { this.page = (this.page - 1 + pages) % pages; this.render(); } else if (k === 'next') { this.page = (this.page + 1) % pages; this.render(); }
                else if (k === 'toggle') { const id = g.dataset.id; if (CK.live.has(id)) CK.remove(id); else CK.add(id); this.render(); }
            });
            this._key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } else if (e.key === 'ArrowRight') b.querySelector('[data-g=next]').click(); else if (e.key === 'ArrowLeft') b.querySelector('[data-g=prev]').click(); };
            document.addEventListener('keydown', this._key, true); this.render(); b.querySelector('[data-g=close]').focus(); Engine.kick();
        },
        close() { if (!this.el) return; document.removeEventListener('keydown', this._key, true); this.el.remove(); this.el = null; this.demos = []; },
        render() {
            const b = this.el; if (!b) return; const sz = this.size(), pages = Math.ceil(ORDER.length / sz); this.page = Math.min(this.page, pages - 1);
            const ids = ORDER.slice(this.page * sz, this.page * sz + sz), grid = b.querySelector('[data-g=grid]'); grid.innerHTML = ''; this.demos = [];
            ids.forEach(id => {
                const v = V[id], on = CK.live.has(id), tile = document.createElement('div'); tile.className = 'wwg-tile';
                tile.innerHTML = '<div class="wwg-prev"></div><div class="wwg-foot"><div class="wwg-name">' + esc(v.name()) + '<small>' + esc(v.desc()) + '</small></div><button class="wwg-add' + (on ? ' on' : '') + '" data-g="toggle" data-id="' + id + '">' + esc(on ? tl('l.clock_widgets.remove') : tl('l.clock_widgets.add')) + '</button></div>';
                const en = CK.build(id, true), pv = tile.querySelector('.wwg-prev'); pv.appendChild(en.el); grid.appendChild(tile);
                draw(en, new Date());
                const sc = Math.min((pv.clientWidth - 24) / v.w, (pv.clientHeight - 20) / (en.el.offsetHeight || v.h), 1);
                en.el.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
                this.demos.push(en);
            });
            b.querySelector('[data-g=pg]').textContent = (this.page + 1) + ' / ' + pages;
            b.querySelector('[data-g=count]').textContent = CK.live.size ? (CK.live.size + ' ' + tl('l.clock_widgets.active')) : '';
            Engine.kick();
        }
    };

    function boot() {
        const h = host(); if (!h) return;
        h.addEventListener('click', act, true); h.addEventListener('pointerdown', onRemoveDown, true);
        document.addEventListener('visibilitychange', () => Engine.kick());
        CK.init();
    }
    window.ClockWidgets = CK;
    CK._test = { trNum: trNum, enNum: enNum, minWords: minWords, hourWords: hourWords, weekNo: weekNo, fmtMs: fmtMs, diffTxt: diffTxt, WSETS: WSETS, V: V, ORDER: ORDER };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
