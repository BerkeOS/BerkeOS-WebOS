(function () {
    'use strict';
    const tr = (k, d) => (typeof window.t === 'function' ? window.t(k, d) : d);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const host = () => document.getElementById('desktop-widgets');
    const reduced = () => document.documentElement.classList.contains('lite-reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const key = (b) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b;
    const R = (n) => (n === null || n === undefined || !isFinite(n)) ? '–' : Math.round(n);
    const num = (v) => (typeof v === 'number' && isFinite(v)) ? v : null;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const hm = (m) => m === null ? '–' : String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const locale = () => (typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined);
    const wday = (iso, i) => {
        if (i === 0) return tl('l.weather_widgets.today');
        try { return new Date(iso + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short' }); } catch (e) { return iso.slice(5); }
    };

    function kind(c) {
        c = Number(c);
        if (c === 0) return 'clear'; if (c === 1) return 'mclear'; if (c === 2) return 'partly'; if (c === 3) return 'cloud';
        if (c === 45 || c === 48) return 'fog'; if (c >= 51 && c <= 57) return 'drizzle';
        if (c === 66 || c === 67 || (c >= 61 && c <= 65) || (c >= 80 && c <= 82)) return 'rain';
        if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'; if (c >= 95) return 'thunder';
        return 'cloud';
    }
    function label(code) {
        try { const m = WeatherService._codeMap(code); return tr(m[2], m[3]); } catch (e) { return ''; }
    }

    const CLOUD = 'M14 38H33A9 9 0 0 0 34.5 20.1A12 12 0 0 0 11.5 24A7 7 0 0 0 14 38Z';
    let RAYS = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); RAYS += '<line x1="' + (24 + c * 13).toFixed(1) + '" y1="' + (24 + s * 13).toFixed(1) + '" x2="' + (24 + c * 18).toFixed(1) + '" y2="' + (24 + s * 18).toFixed(1) + '"/>'; }
    const SUN = '<circle cx="24" cy="24" r="16" fill="#ffd23f" opacity=".22"/><circle cx="24" cy="24" r="9" fill="#ffc933"/><g stroke="#ffc933" stroke-width="3" stroke-linecap="round">' + RAYS + '</g>';
    const MOON = '<path d="M31 9a15 15 0 1 0 8 27A12 12 0 0 1 31 9z" fill="#e3e9ff"/><circle cx="37" cy="13" r="1.4" fill="#fff"/><circle cx="41" cy="21" r="1" fill="#fff"/>';
    const cl = (fill, tf) => '<path d="' + CLOUD + '" fill="' + fill + '"' + (tf ? ' transform="' + tf + '"' : '') + '/>';
    function icon(code, day, cls) {
        const k = kind(code); let g = '';
        if (k === 'clear') g = day ? SUN : MOON;
        else if (k === 'mclear' || k === 'partly') g = '<g transform="translate(-1.6 -4.8) scale(.8)">' + (day ? SUN : MOON) + '</g>' + cl('#f6f9fd', 'translate(3 1)');
        else if (k === 'cloud') g = cl('#aab6c8', 'translate(5 -7) scale(.8)') + cl('#eaf0f7', 'translate(0 2)');
        else if (k === 'fog') g = cl('#d5dce8', 'translate(0 -6)') + '<g stroke="#cfd8e6" stroke-width="3" stroke-linecap="round"><line x1="12" y1="35" x2="36" y2="35"/><line x1="17" y1="41" x2="41" y2="41"/></g>';
        else if (k === 'rain' || k === 'drizzle') {
            const L2 = k === 'drizzle' ? 4 : 8;
            g = cl('#dfe7f2', 'translate(0 -6)') + '<g stroke="#4fb0ff" stroke-width="3" stroke-linecap="round"' + (k === 'drizzle' ? ' opacity=".8"' : '') + '><line x1="18" y1="36" x2="' + (18 - L2 / 2) + '" y2="' + (36 + L2) + '"/><line x1="25" y1="36" x2="' + (25 - L2 / 2) + '" y2="' + (36 + L2) + '"/><line x1="32" y1="36" x2="' + (32 - L2 / 2) + '" y2="' + (36 + L2) + '"/></g>';
        }
        else if (k === 'snow') g = cl('#cfd9e8', 'translate(0 -6)') + '<g fill="#fff"><circle cx="17" cy="38" r="2.2"/><circle cx="25" cy="42" r="2.2"/><circle cx="32" cy="38" r="2.2"/></g>';
        else if (k === 'thunder') g = cl('#aab3c6', 'translate(0 -6)') + '<polygon points="26,29 19,40 24,40 22,47 32,35 26,35 29,29" fill="#ffd23f"/>';
        return '<svg class="ww-ic ' + (cls || '') + '" viewBox="0 0 48 48" aria-hidden="true">' + g + '</svg>';
    }
    const THEMES = {
        thunder: [['#4b3a7a', '#171233'], ['#4b3a7a', '#171233']],
        rain: [['#4d6483', '#1f2b3e'], ['#2b3850', '#10151f']],
        snow: [['#9db6d1', '#5f7893'], ['#3d4d66', '#1b2433']],
        fog: [['#8d98a5', '#5a6571'], ['#3a424c', '#1c2128']],
        cloud: [['#6f8199', '#3e4c60'], ['#303a4d', '#141923']],
        clear: [['#4fb0ff', '#1f6fe0'], ['#16255a', '#0a0f2c']]
    };
    function theme(code, day) {
        let k = kind(code); if (k === 'drizzle') k = 'rain'; if (k === 'mclear' || k === 'partly') k = 'clear';
        return (THEMES[k] || THEMES.cloud)[day ? 0 : 1];
    }

    function sanitize(j) {
        const c = j && j.current; if (!c || num(c.temperature_2m) === null) return null;
        const mins = (s) => (typeof s === 'string' && s.length >= 16) ? (+s.slice(11, 13)) * 60 + (+s.slice(14, 16)) : null;
        const h = j.hourly || {}, dd = j.daily || {}, hours = [], days = [];
        const ht = Array.isArray(h.time) ? h.time : [];
        for (let i = 0; i < Math.min(ht.length, 24); i++) {
            const tp = num((h.temperature_2m || [])[i]); if (tp === null || typeof ht[i] !== 'string') continue;
            hours.push({ h: +ht[i].slice(11, 13), temp: tp, code: num((h.weather_code || [])[i]) === null ? -1 : h.weather_code[i], pop: num((h.precipitation_probability || [])[i]) || 0, day: (h.is_day || [])[i] !== 0 });
        }
        const dt = Array.isArray(dd.time) ? dd.time : [];
        for (let i = 0; i < Math.min(dt.length, 7); i++) {
            const mx = num((dd.temperature_2m_max || [])[i]), mn = num((dd.temperature_2m_min || [])[i]); if (mx === null || mn === null || typeof dt[i] !== 'string') continue;
            days.push({ date: dt[i].slice(0, 10), max: mx, min: mn, code: num((dd.weather_code || [])[i]) === null ? -1 : dd.weather_code[i], pop: num((dd.precipitation_probability_max || [])[i]) || 0 });
        }
        if (!days.length) return null;
        return {
            now: { temp: c.temperature_2m, feels: num(c.apparent_temperature), hum: num(c.relative_humidity_2m), wind: num(c.wind_speed_10m), dir: num(c.wind_direction_10m), press: num(c.pressure_msl),
                   code: num(c.weather_code) === null ? -1 : c.weather_code, isDay: c.is_day !== 0, min: typeof c.time === 'string' ? mins(c.time) : null },
            hours: hours, days: days, rise: mins((dd.sunrise || [])[0]), set: mins((dd.sunset || [])[0]), uv: num((dd.uv_index_max || [])[0])
        };
    }
    function demoData(code) {
        const hours = [], base = [19, 18, 18, 19, 21, 23, 25, 26, 26, 25, 23, 21, 20, 19, 18, 18, 17, 17, 16, 16, 16, 15, 15, 15];
        for (let i = 0; i < 24; i++) hours.push({ h: (14 + i) % 24, temp: base[i], code: i > 4 && i < 9 ? 61 : code, pop: [5, 10, 20, 45, 70, 85, 60, 35, 15, 10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][i], day: (14 + i) % 24 > 6 && (14 + i) % 24 < 18 });
        const codes = [code, 2, 61, 3, 0, 1, 2], mx = [26, 24, 21, 22, 27, 28, 25], mn = [17, 16, 14, 14, 16, 18, 15];
        const days = codes.map((c, i) => ({ date: new Date(Date.now() + i * 864e5).toISOString().slice(0, 10), max: mx[i], min: mn[i], code: c, pop: [30, 20, 80, 40, 5, 0, 15][i] }));
        return { now: { temp: 24, feels: 26, hum: 58, wind: 14, dir: 220, press: 1014, code: code, isDay: true, min: 14 * 60 + 20 }, hours: hours, days: days, rise: 6 * 60 + 48, set: 17 * 60 + 12, uv: 5 };
    }

    const WX = {
        status: 'idle', err: null, data: null, loc: null, cached: false, busy: false, ts: 0,
        TTL: 15 * 60 * 1000,
        read() { try { return JSON.parse(localStorage.getItem(key('berkeos_weather_ext')) || 'null'); } catch (e) { return null; } },
        write(v) { try { localStorage.setItem(key('berkeos_weather_ext'), JSON.stringify(v)); } catch (e) {} },
        async load(force) {
            if (this.busy || typeof WeatherService === 'undefined' || !WeatherService.ready) return;
            this.busy = true; if (!this.data) this.status = 'loading'; paintAll();
            try {
                let loc = WeatherService.getLocation();
                if (!loc) { try { await WeatherService.ensureFresh(); } catch (e) {} loc = WeatherService.getLocation(); }
                if (!loc) { this.err = (WeatherService.state && WeatherService.state.error) || 'nolocation'; this.status = this.data ? 'ok' : 'error'; return; }
                this.loc = loc; const c = this.read();
                const near = c && c.data && Math.abs(c.lat - loc.lat) < 0.005 && Math.abs(c.lon - loc.lon) < 0.005;
                if (!force && near && Date.now() - c.ts < this.TTL) { this.data = c.data; this.ts = c.ts; this.status = 'ok'; this.err = null; this.cached = false; return; }
                const g = WeatherService._guard();
                if (g) { if (near) { this.data = c.data; this.ts = c.ts; this.status = 'ok'; this.cached = true; this.err = g; } else { this.err = g; this.status = this.data ? 'ok' : 'error'; } return; }
                const url = WeatherService.ENDPOINTS.forecast + '?latitude=' + loc.lat + '&longitude=' + loc.lon +
                    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,is_day' +
                    '&hourly=temperature_2m,weather_code,precipitation_probability,is_day&forecast_hours=24' +
                    '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max' +
                    '&timezone=auto&forecast_days=7&wind_speed_unit=kmh';
                try {
                    const d = sanitize(await WeatherService._fetchJson(url)); if (!d) throw new Error('bad');
                    this.data = d; this.ts = Date.now(); this.status = 'ok'; this.err = null; this.cached = false;
                    this.write({ ts: this.ts, lat: loc.lat, lon: loc.lon, data: d });
                } catch (e) {
                    if (near) { this.data = c.data; this.ts = c.ts; this.status = 'ok'; this.cached = true; this.err = 'failed'; } else { this.err = 'failed'; this.status = this.data ? 'ok' : 'error'; }
                }
            } finally { this.busy = false; paintAll(); }
        },
        name() { return (this.loc && this.loc.name) || (WeatherService.state && WeatherService.state.loc && WeatherService.state.loc.name) || tr('wx.my_location', tl('l.weather_widgets.my_location')); }
    };

    const V = {};
    const def = (id, o) => { o.id = id; V[id] = o; };
    const head = (d, ctx, small) => '<div class="ww-head">' + icon(d.now.code, d.now.isDay) + '<div class="ww-hm"><div class="ww-t">' + R(d.now.temp) + '°</div><div class="ww-c">' + esc(ctx.cond) + '</div></div><div class="ww-city">' + esc(ctx.name) + (small ? '' : '<span>' + tl('l.weather_widgets.h') + ' ' + R(d.days[0].max) + '° · ' + tl('l.weather_widgets.l') + ' ' + R(d.days[0].min) + '°</span>') + '</div></div>';

    def('glance', {
        w: 340, h: 176, name: () => tl('l.weather_widgets.at_a_glance'), desc: () => tl('l.weather_widgets.now_plus_a_5_day_strip'),
        body: (d, ctx) => '<div class="ww-top">' + icon(d.now.code, d.now.isDay) + '<div class="ww-bigt">' + R(d.now.temp) + '°</div><div class="ww-side"><b>' + esc(ctx.cond) + '</b><span>' + esc(ctx.name) + '</span><span>↑ ' + R(d.days[0].max) + '°  ↓ ' + R(d.days[0].min) + '°</span></div></div>' +
            '<div class="ww-strip">' + d.days.slice(0, 5).map((x, i) => '<div><span>' + esc(wday(x.date, i)) + '</span>' + icon(x.code, true) + '<b>' + R(x.max) + '°</b><i>' + R(x.min) + '°</i></div>').join('') + '</div>'
    });

    def('pill', {
        w: 270, h: 66, name: () => tl('l.weather_widgets.pill'), desc: () => tl('l.weather_widgets.one_line_minimal_pill'),
        body: (d, ctx) => '<div class="ww-pill">' + icon(d.now.code, d.now.isDay) + '<div class="ww-pt">' + R(d.now.temp) + '°</div><div class="ww-pm"><b>' + esc(ctx.name) + '</b><span>' + esc(ctx.cond) + '</span></div></div>'
    });

    def('sky', {
        w: 210, h: 220, fx: true, name: () => tl('l.weather_widgets.sky'), desc: () => tl('l.weather_widgets.live_rain_snow_stars_and_clouds'),
        body: (d, ctx) => '<canvas class="ww-fx" width="420" height="440"></canvas><div class="ww-sky"><div class="ww-skyc">' + esc(ctx.name) + '</div><div class="ww-skyt">' + R(d.now.temp) + '°</div><div class="ww-skyd">' + esc(ctx.cond) + '</div><div class="ww-skyh">↑ ' + R(d.days[0].max) + '°  ↓ ' + R(d.days[0].min) + '°</div></div>'
    });

    def('forecast', {
        w: 270, h: 330, name: () => tl('l.weather_widgets.forecast'), desc: () => tl('l.weather_widgets.7_day_temperature_range_bars'),
        body: (d, ctx) => {
            const lo = Math.min.apply(null, d.days.map(x => x.min)), hi = Math.max.apply(null, d.days.map(x => x.max)), sp = Math.max(1, hi - lo);
            return head(d, ctx, true) + '<div class="ww-list">' + d.days.map((x, i) => {
                const l = (x.min - lo) / sp * 100, w = Math.max(6, (x.max - x.min) / sp * 100), dot = i === 0 ? clamp((d.now.temp - lo) / sp * 100, 0, 100) : -1;
                return '<div class="ww-row"><span class="ww-rd">' + esc(wday(x.date, i)) + '</span>' + icon(x.code, true) + '<span class="ww-rn">' + R(x.min) + '°</span><div class="ww-bar"><i style="left:' + l.toFixed(1) + '%;width:' + w.toFixed(1) + '%"></i>' + (dot >= 0 ? '<u style="left:' + dot.toFixed(1) + '%"></u>' : '') + '</div><span class="ww-rx">' + R(x.max) + '°</span></div>';
            }).join('') + '</div>';
        }
    });

    def('hourly', {
        w: 388, h: 196, name: () => tl('l.weather_widgets.hourly'), desc: () => tl('l.weather_widgets.temperature_curve_for_the_next_16_hours'),
        body: (d, ctx) => {
            const pts = []; for (let i = 0; i < 9; i++) { const h = d.hours[Math.min(d.hours.length - 1, i * 2)]; if (h) pts.push(h); }
            if (pts.length < 2) return '<div class="ww-msg">' + esc(tl('l.weather_widgets.no_hourly_data')) + '</div>';
            const mn = Math.min.apply(null, pts.map(p => p.temp)), mx = Math.max.apply(null, pts.map(p => p.temp)), sp = Math.max(2, mx - mn);
            const xy = pts.map((p, i) => [20 + i * 40, 36 - (p.temp - mn) / sp * 28]);
            let path = 'M' + xy[0][0] + ' ' + xy[0][1];
            for (let i = 1; i < xy.length; i++) { const a = xy[i - 1], b = xy[i], cx = (a[0] + b[0]) / 2; path += ' C' + cx + ' ' + a[1] + ' ' + cx + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]; }
            const area = path + ' L' + xy[xy.length - 1][0] + ' 44 L' + xy[0][0] + ' 44Z';
            return '<div class="ww-hh"><b>' + esc(ctx.name) + '</b><span>' + R(d.now.temp) + '° · ' + esc(ctx.cond) + '</span></div><div class="ww-hgrid">' +
                pts.map((p, i) => '<div class="ww-hc"><span>' + (i === 0 ? tl('l.weather_widgets.now') : String(p.h).padStart(2, '0')) + '</span>' + icon(p.code, p.day) + '</div>').join('') + '</div>' +
                '<svg class="ww-curve" viewBox="0 0 360 44" preserveAspectRatio="none"><path d="' + area + '" class="ww-area"/><path d="' + path + '" class="ww-line"/>' + xy.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3"/>').join('') + '</svg>' +
                '<div class="ww-hgrid ww-ht">' + pts.map(p => '<span>' + R(p.temp) + '°</span>').join('') + '</div>';
        }
    });

    def('sun', {
        w: 290, h: 190, name: () => tl('l.weather_widgets.sun'), desc: () => tl('l.weather_widgets.sunrise_sunset_arc_and_daylight_left'),
        body: (d, ctx) => {
            const rise = d.rise, set = d.set, now = d.now.min;
            if (rise === null || set === null || now === null) return '<div class="ww-msg">' + esc(tl('l.weather_widgets.no_sun_data')) + '</div>';
            const t = (now - rise) / (set - rise), up = t >= 0 && t <= 1, tt = clamp(t, 0, 1);
            const x = 120 - 100 * Math.cos(Math.PI * tt), y = 100 - 100 * Math.sin(Math.PI * tt);
            const left = up ? set - now : 0, sub = up ? (Math.floor(left / 60) + tl('l.weather_widgets.h_2') + (left % 60) + tl('l.weather_widgets.min_of_daylight_left')) : tl('l.weather_widgets.night_the_sun_has_set');
            return '<div class="ww-hh"><b>' + esc(ctx.name) + '</b><span>' + R(d.now.temp) + '° · ' + esc(ctx.cond) + '</span></div>' +
                '<svg class="ww-arc" viewBox="0 0 240 118"><line x1="8" y1="100" x2="232" y2="100" class="hz"/><path d="M20 100A100 100 0 0 1 220 100" class="trk"/><path d="M20 100A100 100 0 0 1 220 100" class="prg" pathLength="100" style="stroke-dasharray:100;stroke-dashoffset:' + (100 - tt * 100).toFixed(1) + '"/>' +
                (up ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13" class="halo"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" class="dot"/>' : '<circle cx="' + (t < 0 ? 20 : 220) + '" cy="100" r="6" class="moon"/>') + '</svg>' +
                '<div class="ww-sunt"><span>' + tl('l.weather_widgets.sunrise') + '<b>' + hm(rise) + '</b></span><span class="mid">' + esc(sub) + '</span><span>' + tl('l.weather_widgets.sunset') + '<b>' + hm(set) + '</b></span></div>';
        }
    });

    function uvInfo(u) {
        if (u === null) return ['–', '#8a93a6']; u = Math.round(u);
        if (u <= 2) return [tl('l.weather_widgets.low'), '#4cd964']; if (u <= 5) return [tl('l.weather_widgets.moderate'), '#ffd23f'];
        if (u <= 7) return [tl('l.weather_widgets.high'), '#ff9f40']; if (u <= 10) return [tl('l.weather_widgets.very_high'), '#ff5c5c']; return [tl('l.weather_widgets.extreme'), '#c06bff'];
    }
    def('details', {
        w: 310, h: 220, name: () => tl('l.weather_widgets.details'), desc: () => tl('l.weather_widgets.feels_like_humidity_wind_uv_pressure_rai'),
        body: (d, ctx) => {
            const n = d.now, uv = uvInfo(d.uv), pop = Math.max.apply(null, d.hours.slice(0, 12).map(h => h.pop).concat([0]));
            const tile = (k, v, s, x) => '<div class="ww-tile"><small>' + k + '</small><b>' + v + '</b><span>' + (s || '') + '</span>' + (x || '') + '</div>';
            const arrow = n.dir === null ? '' : '<svg class="ww-comp" viewBox="0 0 24 24" style="transform:rotate(' + Math.round(n.dir + 180) + 'deg)"><path d="M12 3l5 15-5-3-5 3z"/></svg>';
            return '<div class="ww-hh"><b>' + esc(ctx.name) + '</b><span>' + R(n.temp) + '° · ' + esc(ctx.cond) + '</span></div><div class="ww-tiles">' +
                tile(tl('l.weather_widgets.feels_like'), R(n.feels) + '°', (n.feels !== null && Math.abs(n.feels - n.temp) >= 2 ? (n.feels < n.temp ? tl('l.weather_widgets.cooler') : tl('l.weather_widgets.warmer')) : tl('l.weather_widgets.close_to_actual'))) +
                tile(tl('l.weather_widgets.humidity'), R(n.hum) + '%', '', '<div class="ww-mini"><i style="width:' + clamp(n.hum || 0, 0, 100) + '%"></i></div>') +
                tile(tl('l.weather_widgets.wind'), R(n.wind) + '<em> km/h</em>', '', arrow) +
                tile('UV', d.uv === null ? '–' : Math.round(d.uv), '<span style="color:' + uv[1] + '">' + esc(uv[0]) + '</span>', '<div class="ww-mini"><i style="width:' + clamp((d.uv || 0) / 11 * 100, 4, 100) + '%;background:' + uv[1] + '"></i></div>') +
                tile(tl('l.weather_widgets.pressure'), R(n.press) + '<em> hPa</em>', '') +
                tile(tl('l.weather_widgets.rain'), pop + '%', tl('l.weather_widgets.next_12_h'), '<div class="ww-mini"><i style="width:' + clamp(pop, 3, 100) + '%;background:#4fb0ff"></i></div>') + '</div>';
        }
    });

    def('rain', {
        w: 320, h: 178, name: () => tl('l.weather_widgets.rain_2'), desc: () => tl('l.weather_widgets.hour_by_hour_chance_of_rain'),
        body: (d, ctx) => {
            const hs = d.hours.slice(0, 12), mx = Math.max.apply(null, hs.map(h => h.pop).concat([0])), first = hs.find(h => h.pop >= 50);
            const msg = first ? tl('l.weather_widgets.rain_likely_around_h_00', { h: String(first.h).padStart(2, '0') }) : (mx < 30 ? tl('l.weather_widgets.no_rain_expected_in_the_next_hours') : tl('l.weather_widgets.slight_chance_of_rain'));
            return '<div class="ww-hh"><b>' + esc(msg) + '</b><span>' + tl('l.weather_widgets.peak') + ' %' + mx + '</span></div><div class="ww-bars">' +
                hs.map(h => '<div class="ww-pb" title="' + h.pop + '%"><em>' + (h.pop >= 20 ? h.pop : '') + '</em><i style="height:' + Math.max(5, h.pop * 0.78).toFixed(0) + 'px;opacity:' + (0.45 + h.pop / 180).toFixed(2) + '"></i><span>' + String(h.h).padStart(2, '0') + '</span></div>').join('') + '</div>';
        }
    });
    const ORDER = ['glance', 'pill', 'sky', 'forecast', 'hourly', 'sun', 'details', 'rain'];
    const DEMO_CODE = { sky: 63, rain: 61, glance: 2, hourly: 2, forecast: 1, sun: 1, details: 2, pill: 2 };

    const WW = {
        live: new Map(),
        list() { try { const a = JSON.parse(localStorage.getItem(key('berkeos_weather_widgets')) || '[]'); return Array.isArray(a) ? a.filter(i => V[i]) : []; } catch (e) { return []; } },
        save(a) { try { localStorage.setItem(key('berkeos_weather_widgets'), JSON.stringify(a)); } catch (e) {} },
        build(id, demo) {
            const v = V[id], el = document.createElement('div');
            el.className = 'ww2 ww-' + id; if (!demo) el.id = 'ww-' + id;
            el.innerHTML = '<div class="ww-in"></div>' + (demo ? '' : '<button class="ww-x" data-ww-act="remove" title="' + esc(tl('l.weather_widgets.remove')) + '">✕</button>');
            return { el: el, inner: el.firstChild, v: v, id: id, demo: !!demo, sig: '', fx: null };
        },
        add(id) {
            if (!V[id] || this.live.has(id) || !host()) return;
            const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en);
            const a = this.list(); if (a.indexOf(id) < 0) { a.push(id); this.save(a); }
            paint(en); this.place(en); WX.load(false); Engine.kick();
        },
        remove(id) {
            const en = this.live.get(id); if (!en) return;
            en.el.remove(); this.live.delete(id); this.save(this.list().filter(i => i !== id));
            try { WidgetDnD.forget && WidgetDnD.forget('ww-' + id); } catch (e) {}
            if (Gallery.el) Gallery.render();
        },
        place(en) {
            try {
                if (!window.WidgetDnD || !WidgetDnD.setPos) return;
                const W = innerWidth, H = innerHeight, w = en.el.offsetWidth || en.v.w, h = Math.max(en.el.offsetHeight, en.v.h * 0.9);
                const rects = [].slice.call(document.querySelectorAll('#desktop-widgets > *, .desktop-icon, #taskbar, #apple-dock')).filter(e => e !== en.el).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
                const hit = (x, y) => rects.some(r => x < r.right + 12 && x + w > r.left - 12 && y < r.bottom + 12 && y + h > r.top - 12);
                for (let y = 40; y + h < H - 90; y += 24) for (let x = W - w - 24; x >= 24; x -= 24) if (!hit(x, y)) return WidgetDnD.setPos('ww-' + en.id, x / W, y / H);
                { const k = (this.live.size % 6) * 32; WidgetDnD.setPos('ww-' + en.id, Math.max(0, W - w - 24 - k) / W, (60 + k) / H); }
            } catch (e) {}
        },
        init() {
            this.list().forEach(id => { if (!this.live.has(id) && host()) { const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en); paint(en); } });
            Engine.kick();
        },
        openGallery() { Gallery.open(); }
    };

    function msgHtml() {
        const s = WX.status;
        if (s === 'loading' || s === 'idle') return '<div class="ww-msg"><svg viewBox="0 0 24 24" class="ww-spin"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="40 20" stroke-linecap="round"/></svg>' + esc(tl('l.weather_widgets.loading_weather')) + '</div>';
        let e = ''; try { e = WeatherService._errorText(WX.err); } catch (x) {}
        const hint = (WX.err === 'denied' || WX.err === 'nolocation' || WX.err === 'unsupported') ? tl('l.weather_widgets.pick_a_city_in_settings_personalization') : tl('l.weather_widgets.tap_to_retry');
        return '<div class="ww-msg">' + icon(3, true) + '<div>' + esc(e) + '<small>' + esc(hint) + '</small></div></div>';
    }
    function paint(en, dataOverride, force) {
        const d = dataOverride || (WX.status === 'ok' ? WX.data : null);
        const min = Math.floor(Date.now() / 60000);
        const sig = d ? (dataOverride ? 'demo' : WX.ts) + '|' + min + '|' + (WX.cached ? 1 : 0) : 'msg|' + WX.status + '|' + WX.err;
        if (!force && en.sig === sig) return; en.sig = sig;
        if (!d) { en.el.style.setProperty('--t1', '#4a5a73'); en.el.style.setProperty('--t2', '#232c3c'); en.inner.innerHTML = msgHtml(); en.fx = null; return; }
        const th = theme(d.now.code, d.now.isDay); en.el.style.setProperty('--t1', th[0]); en.el.style.setProperty('--t2', th[1]);
        en.el.classList.toggle('is-night', !d.now.isDay);
        const ctx = { name: dataOverride ? tl('l.weather_widgets.your_city') : WX.name(), cond: label(d.now.code) };
        let html = en.v.body(d, ctx);
        if (!dataOverride && WX.cached) html += '<div class="ww-note">' + esc(tl('l.weather_widgets.cached')) + '</div>';
        en.inner.innerHTML = html;
        if (en.v.fx) { en.fx = fxInit(en, d); fxDraw(en, performance.now()); }
    }
    function paintAll() { WW.live.forEach(en => paint(en)); if (Gallery.el) Gallery.render(true); Engine.kick(); }

    function fxInit(en, d) {
        const k = kind(d.now.code), day = d.now.isDay, p = [], rnd = Math.random;
        const f = { k: k, day: day, p: p, flash: 0, t0: performance.now() };
        if (k === 'rain' || k === 'thunder') for (let i = 0; i < 70; i++) p.push({ x: rnd() * 460, y: rnd() * 440, l: 14 + rnd() * 18, v: 10 + rnd() * 9 });
        else if (k === 'drizzle') for (let i = 0; i < 40; i++) p.push({ x: rnd() * 460, y: rnd() * 440, l: 8 + rnd() * 8, v: 6 + rnd() * 4 });
        else if (k === 'snow') for (let i = 0; i < 55; i++) p.push({ x: rnd() * 420, y: rnd() * 440, r: 1.5 + rnd() * 3, v: 0.8 + rnd() * 1.6, ph: rnd() * 6.28 });
        else if (!day && (k === 'clear' || k === 'mclear' || k === 'partly')) for (let i = 0; i < 38; i++) p.push({ x: rnd() * 420, y: rnd() * 300, r: 0.8 + rnd() * 1.8, ph: rnd() * 6.28 });
        if (k === 'cloud' || k === 'partly' || k === 'mclear' || k === 'fog' || k === 'rain' || k === 'thunder' || k === 'snow' || k === 'drizzle') for (let i = 0; i < 3; i++) p.push({ cloud: true, x: rnd() * 420, y: 40 + i * 70 + rnd() * 30, w: 150 + rnd() * 110, v: 0.12 + rnd() * 0.18 });
        return f;
    }
    function fxDraw(en, now) {
        const f = en.fx, cv = en.el.querySelector('.ww-fx'); if (!f || !cv) return;
        const x = cv.getContext('2d'); if (!x) return; const W = cv.width, H = cv.height, t = (now - f.t0) / 1000, still = reduced();
        x.clearRect(0, 0, W, H);
        if ((f.k === 'clear' || f.k === 'mclear' || f.k === 'partly') && f.day) {
            const g = x.createRadialGradient(W * 0.82, H * 0.14, 6, W * 0.82, H * 0.14, 170 + Math.sin(t * 1.2) * 8);
            g.addColorStop(0, 'rgba(255,236,150,.85)'); g.addColorStop(0.25, 'rgba(255,214,90,.35)'); g.addColorStop(1, 'rgba(255,214,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        }
        f.p.forEach(p => {
            if (p.cloud) {
                if (!still) { p.x += p.v; if (p.x - p.w > W) p.x = -p.w; }
                const g = x.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.w * 0.6); const a = f.k === 'thunder' || f.k === 'rain' ? 0.2 : 0.26;
                g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(p.x, p.y, p.w * 0.6, p.w * 0.2, 0, 0, 6.283); x.fill();
            } else if (p.l) {
                if (!still) { p.y += p.v; p.x -= p.v * 0.18; if (p.y > H + 20) { p.y = -20; p.x = Math.random() * 460; } }
                x.strokeStyle = 'rgba(190,225,255,.6)'; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.l * 0.18, p.y + p.l); x.stroke();
            } else if (f.k === 'snow') {
                if (!still) { p.y += p.v; p.x += Math.sin(t * 1.4 + p.ph) * 0.7; if (p.y > H + 6) { p.y = -6; p.x = Math.random() * W; } }
                x.fillStyle = 'rgba(255,255,255,.88)'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
            } else {
                x.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.55 * Math.abs(Math.sin(t * 1.1 + p.ph))).toFixed(2) + ')'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
            }
        });
        if (f.k === 'thunder') {
            if (!still && f.flash <= 0 && Math.random() < 0.006) f.flash = 1;
            if (f.flash > 0) { x.fillStyle = 'rgba(255,255,255,' + (f.flash * 0.5).toFixed(2) + ')'; x.fillRect(0, 0, W, H); f.flash -= 0.08; }
        }
    }

    const Engine = {
        raf: 0, last: 0,
        has() { let h = false; WW.live.forEach(e => { if (e.v.fx) h = true; }); return h || (Gallery.el && Gallery.demos.some(e => e.v.fx)); },
        want() { return document.visibilityState !== 'hidden' && !reduced() && this.has(); },
        kick() { if (!this.raf && this.want()) this.raf = requestAnimationFrame(t => this.tick(t)); },
        tick(now) {
            this.raf = 0; if (!this.want()) return;
            if (now - this.last >= 33) { this.last = now; WW.live.forEach(e => { if (e.v.fx) fxDraw(e, now); }); if (Gallery.el) Gallery.demos.forEach(e => { if (e.v.fx) fxDraw(e, now); }); }
            this.raf = requestAnimationFrame(t => this.tick(t));
        }
    };

    function act(e) {
        const h = host(); if (!h) return;
        const rx = e.target.closest && e.target.closest('.ww-x'); if (rx) { const rr = rx.closest('.ww2'); if (rr && h.contains(rr)) { e.stopPropagation(); e.preventDefault(); WW.remove(rr.id.slice(3)); return; } }
        if (h.classList.contains('edit-mode')) return;
        const root = e.target.closest('.ww2'); if (!root || !h.contains(root)) return;
        const t = e.target.closest('[data-ww-act]'); e.stopPropagation();
        if (t && t.dataset.wwAct === 'remove') { WW.remove(root.id.slice(3)); return; }
        if (WX.status === 'error' && (WX.err === 'denied' || WX.err === 'nolocation' || WX.err === 'unsupported')) { try { WeatherService.onClick(); } catch (x) {} return; }
        root.classList.add('ww-refresh'); setTimeout(() => root.classList.remove('ww-refresh'), 700);
        try { WeatherService.refresh(true); } catch (x) {} WX.load(true);
    }
    function onRemoveDown(e) { if (e.target.closest && e.target.closest('.ww-x')) e.stopPropagation(); }

    const IC_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
    const Gallery = {
        el: null, page: 0, demos: [],
        size() { return innerWidth <= 560 ? 2 : 4; },
        open() {
            if (this.el) return; this.page = 0;
            const b = document.createElement('div'); b.className = 'wwg-back'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
            b.innerHTML = '<div class="wwg"><div class="wwg-head"><button class="wwg-ic" data-g="close" title="' + esc(tl('l.weather_widgets.close')) + '">' + IC_BACK + '</button><h3>' + esc(tl('l.weather_widgets.weather_widgets')) + '</h3><span class="wwg-count" data-g="count"></span></div>' +
                '<div class="wwg-grid" data-g="grid"></div><div class="wwg-pager"><button class="wwg-ic" data-g="prev" aria-label="prev"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><span data-g="pg"></span><button class="wwg-ic" data-g="next" aria-label="next"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div>' +
                '<div class="wwg-note">' + esc(tl('l.weather_widgets.previews_use_sample_data_added_widgets_s')) + '</div></div>';
            document.body.appendChild(b); this.el = b;
            b.addEventListener('click', (e) => {
                if (e.target === b) return this.close();
                const g = e.target.closest('[data-g]'); if (!g) return; const k = g.dataset.g, pages = Math.ceil(ORDER.length / this.size());
                if (k === 'close') this.close(); else if (k === 'prev') { this.page = (this.page - 1 + pages) % pages; this.render(); } else if (k === 'next') { this.page = (this.page + 1) % pages; this.render(); }
                else if (k === 'toggle') { const id = g.dataset.id; if (WW.live.has(id)) WW.remove(id); else WW.add(id); this.render(); }
            });
            this._key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } else if (e.key === 'ArrowRight') b.querySelector('[data-g=next]').click(); else if (e.key === 'ArrowLeft') b.querySelector('[data-g=prev]').click(); };
            document.addEventListener('keydown', this._key, true); this.render(); b.querySelector('[data-g=close]').focus(); Engine.kick();
        },
        close() { if (!this.el) return; document.removeEventListener('keydown', this._key, true); this.el.remove(); this.el = null; this.demos = []; },
        render() {
            const b = this.el; if (!b) return; const sz = this.size(), pages = Math.ceil(ORDER.length / sz); this.page = Math.min(this.page, pages - 1);
            const ids = ORDER.slice(this.page * sz, this.page * sz + sz), grid = b.querySelector('[data-g=grid]'); grid.innerHTML = ''; this.demos = [];
            ids.forEach(id => {
                const v = V[id], on = WW.live.has(id), tile = document.createElement('div'); tile.className = 'wwg-tile';
                tile.innerHTML = '<div class="wwg-prev"></div><div class="wwg-foot"><div class="wwg-name">' + esc(v.name()) + '<small>' + esc(v.desc()) + '</small></div><button class="wwg-add' + (on ? ' on' : '') + '" data-g="toggle" data-id="' + id + '">' + esc(on ? tl('l.weather_widgets.remove') : tl('l.weather_widgets.add')) + '</button></div>';
                const en = WW.build(id, true), pv = tile.querySelector('.wwg-prev'); pv.appendChild(en.el); grid.appendChild(tile);
                paint(en, demoData(DEMO_CODE[id] || 2), true);
                const sc = Math.min((pv.clientWidth - 24) / v.w, (pv.clientHeight - 20) / (en.el.offsetHeight || v.h), 1); en.el.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
                this.demos.push(en);
            });
            b.querySelector('[data-g=pg]').textContent = (this.page + 1) + ' / ' + pages;
            b.querySelector('[data-g=count]').textContent = WW.live.size ? (WW.live.size + ' ' + tl('l.weather_widgets.active')) : '';
            Engine.kick();
        }
    };

    const Hub = {
        el: null,
        open() {
            if (this.el) return;
            const b = document.createElement('div'); b.className = 'wwg-back'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
            const cat = (id, title, sub, svg) => '<button class="wwh-cat" data-h="' + id + '"><span class="wwh-ico">' + svg + '</span><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></button>';
            b.innerHTML = '<div class="wwg wwh"><div class="wwg-head"><button class="wwg-ic" data-h="close" title="' + esc(tl('l.weather_widgets.close')) + '">' + IC_BACK + '</button><h3>Widgets</h3></div><div class="wwh-grid">' +
                cat('weather', tl('l.weather_widgets.weather'), '8 ' + tl('l.weather_widgets.styles'), icon(2, true)) +
                cat('music', tl('l.weather_widgets.music'), '8 ' + tl('l.weather_widgets.styles'), '<svg viewBox="0 0 48 48"><defs><linearGradient id="wwhm1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fb8"/><stop offset=".55" stop-color="#c46bff"/><stop offset="1" stop-color="#6a5cff"/></linearGradient><linearGradient id="wwhm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="wwhm3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9e2ff"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="13" fill="url(#wwhm1)"/><rect x="3" y="3" width="42" height="21" rx="13" fill="url(#wwhm2)"/><g fill="#2a1466" opacity=".22" transform="translate(.8 1.4)"><path d="M18.2 14.2L33.8 10.6v4.6L18.2 18.8z"/><rect x="17.2" y="14.6" width="2.4" height="17.4"/><rect x="31.6" y="11" width="2.4" height="17.4"/><ellipse cx="14.6" cy="32.4" rx="4.7" ry="3.8" transform="rotate(-20 14.6 32.4)"/><ellipse cx="29" cy="28.8" rx="4.7" ry="3.8" transform="rotate(-20 29 28.8)"/></g><g fill="url(#wwhm3)"><path d="M18.2 14.2L33.8 10.6v4.6L18.2 18.8z"/><rect x="17.2" y="14.6" width="2.4" height="17.4"/><rect x="31.6" y="11" width="2.4" height="17.4"/><ellipse cx="14.6" cy="32.4" rx="4.7" ry="3.8" transform="rotate(-20 14.6 32.4)"/><ellipse cx="29" cy="28.8" rx="4.7" ry="3.8" transform="rotate(-20 29 28.8)"/></g><rect x="3.6" y="3.6" width="40.8" height="40.8" rx="12.5" fill="none" stroke="#fff" stroke-opacity=".35"/></svg>') +
                cat('clock', tl('l.weather_widgets.clock'), '8 ' + tl('l.weather_widgets.styles'), '<svg viewBox=\"0 0 48 48\"><defs><linearGradient id=\"wwhk1\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7df3ff\"/><stop offset=\"1\" stop-color=\"#5b7cff\"/></linearGradient><radialGradient id=\"wwhk2\" cx=\".35\" cy=\".3\" r=\".9\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".28\"/><stop offset=\"1\" stop-color=\"#5b7cff\" stop-opacity=\".12\"/></radialGradient></defs><circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"url(#wwhk2)\"/><circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"none\" stroke=\"url(#wwhk1)\" stroke-width=\"3.4\"/><g stroke=\"#fff\" stroke-linecap=\"round\" stroke-width=\"1.6\" opacity=\".7\"><path d=\"M24 8.6v2.2M24 37.2v2.2M8.6 24h2.2M37.2 24h2.2\"/></g><path d=\"M24 14v10.5\" stroke=\"#fff\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M24 24.5l7 4.2\" stroke=\"url(#wwhk1)\" stroke-width=\"3.2\" stroke-linecap=\"round\"/><path d=\"M24 24.5l-5 6.5\" stroke=\"#ff7ab8\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><circle cx=\"24\" cy=\"24.5\" r=\"2.4\" fill=\"#fff\"/><circle cx=\"24\" cy=\"24.5\" r=\"1\" fill=\"#ff7ab8\"/></svg>') +
                cat('photo', tl('l.weather_widgets.photos'), '8 ' + tl('l.weather_widgets.styles'), '<svg viewBox="0 0 48 48"><defs><linearGradient id="wwhp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ac2"/><stop offset="1" stop-color="#8b7bff"/></linearGradient><linearGradient id="wwhp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7ff"/><stop offset="1" stop-color="#5b6cff"/></linearGradient><clipPath id="wwhc"><rect x="9" y="12" width="30" height="26" rx="6"/></clipPath></defs><rect x="13" y="7" width="30" height="26" rx="6" fill="url(#wwhp1)" opacity=".45" transform="rotate(8 28 20)"/><rect x="9" y="12" width="30" height="26" rx="6" fill="url(#wwhp2)"/><g clip-path="url(#wwhc)"><circle cx="19" cy="21" r="3.6" fill="#ffe08a"/><path d="M5 38l11-11 8 8 6-5 12 10z" fill="#fff" opacity=".85"/><path d="M16 38l8-8 6 6 4-3 8 5z" fill="#1d1f4a" opacity=".35"/></g><rect x="9" y="12" width="30" height="26" rx="6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/></svg>') + '</div></div>';
            document.body.appendChild(b); this.el = b;
            b.addEventListener('click', (e) => {
                if (e.target === b) return this.close(); const g = e.target.closest('[data-h]'); if (!g) return;
                const k = g.dataset.h; this.close();
                if (k === 'weather') Gallery.open(); else if (k === 'music' && window.MusicWidgets) MusicWidgets.openGallery(); else if (k === 'clock' && window.ClockWidgets) ClockWidgets.openGallery(); else if (k === 'photo' && window.PhotoWidgets) PhotoWidgets.openGallery();
            });
            this._key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } };
            document.addEventListener('keydown', this._key, true); b.querySelector('.wwh-cat').focus();
        },
        close() { if (!this.el) return; document.removeEventListener('keydown', this._key, true); this.el.remove(); this.el = null; }
    };

    function boot() {
        const h = host(); if (!h) return;
        h.addEventListener('click', act, true); h.addEventListener('pointerdown', onRemoveDown, true);
        const o = window.widgetAddAction;
        window.widgetAddAction = function (kind) {
            if (kind === 'widgets') { Hub.open(); return; }
            return o && o.apply(this, arguments);
        };
        try {
            if (typeof WeatherService !== 'undefined' && !WeatherService._wwWrapped) {
                const u = WeatherService.updateAll; WeatherService._wwWrapped = true;
                WeatherService.updateAll = function () { const r = u.apply(this, arguments); try { if (WW.live.size && WeatherService.state.status !== 'loading') WX.load(false); } catch (e) {} return r; };
            }
        } catch (e) {}
        setInterval(() => {
            if (!WW.live.size) return;
            if (WX.status !== 'ok' && !WX.busy && typeof WeatherService !== 'undefined' && WeatherService.ready) WX.load(false);
            else if (Date.now() - WX.ts > 20 * 60 * 1000 && !WX.busy) WX.load(false);
            WW.live.forEach(en => paint(en));
        }, 15000);
        document.addEventListener('visibilitychange', () => Engine.kick());
        WW.init();
    }
    WW.openHub = () => Hub.open();
    window.WeatherWidgets = WW;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
