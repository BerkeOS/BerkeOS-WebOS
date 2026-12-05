const WeatherApp = {
    KEY: 'lite3_weather',
    st: null, host: null,
    WMO: { 0: ['☀️', 'l.weather_clock.wmo_0'], 1: ['🌤️', 'l.weather_clock.wmo_1'], 2: ['⛅', 'l.weather_clock.wmo_2'], 3: ['☁️', 'l.weather_clock.wmo_3'], 45: ['🌫️', 'l.weather_clock.wmo_45'], 48: ['🌫️', 'l.weather_clock.wmo_48'], 51: ['🌦️', 'l.weather_clock.wmo_51'], 53: ['🌦️', 'l.weather_clock.wmo_53'], 55: ['🌧️', 'l.weather_clock.wmo_55'], 61: ['🌧️', 'l.weather_clock.wmo_61'], 63: ['🌧️', 'l.weather_clock.wmo_63'], 65: ['🌧️', 'l.weather_clock.wmo_65'], 71: ['🌨️', 'l.weather_clock.wmo_71'], 73: ['🌨️', 'l.weather_clock.wmo_73'], 75: ['❄️', 'l.weather_clock.wmo_75'], 80: ['🌦️', 'l.weather_clock.wmo_80'], 81: ['🌧️', 'l.weather_clock.wmo_81'], 82: ['⛈️', 'l.weather_clock.wmo_82'], 95: ['⛈️', 'l.weather_clock.wmo_95'], 96: ['⛈️', 'l.weather_clock.wmo_96'], 99: ['⛈️', 'l.weather_clock.wmo_99'] },
    _desc: function (code) {
        const w = this.WMO[code] || this.WMO[[0,1,2,3,45,48,51,53,55,61,63,65,71,73,75,80,81,82,95,96,99].reduce((p, c) => Math.abs(c - code) < Math.abs(p - code) ? c : p, 0)];
        return [w[0], tl(w[1])];
    },
    esc: (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    load: function () { this.st = Object.assign({ places: [], sel: 0, unit: 'c' }, LiteStore.get(this.KEY, {}) || {}); },
    save: function () { LiteStore.set(this.KEY, this.st); },
    _fetch: async function (url) {
        const c = new AbortController(); const to = setTimeout(() => c.abort(), 9000);
        try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(to); }
    },
    render: function (body) {
        this.host = body; this.load();
        body.innerHTML = `<div class="wx" style="height:100%;display:flex;flex-direction:column;color:#fff;font:14px system-ui,sans-serif;background:linear-gradient(160deg,#16324f,#0b1624)">
            <div style="display:flex;gap:6px;padding:8px;background:rgba(0,0,0,.25);flex-wrap:wrap;align-items:center">
              <input class="wx-q" placeholder="${this.esc(tl('l.weather_clock.search_city'))}" style="flex:1;min-width:120px;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;outline:none">
              <button class="wx-go" style="padding:7px 12px;border:0;border-radius:8px;background:var(--accent-color,#00D4FF);color:#000;cursor:pointer">🔍</button>
              <button class="wx-u" style="padding:7px 10px;border:0;border-radius:8px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer"></button>
            </div>
            <div class="wx-res" style="display:none;padding:6px 8px;background:rgba(0,0,0,.3)"></div>
            <div class="wx-tabs" style="display:flex;gap:6px;padding:6px 8px;overflow-x:auto"></div>
            <div class="wx-main" style="flex:1;overflow:auto;padding:10px 14px"></div></div>`;
        const q = body.querySelector('.wx-q');
        const go = () => this.search(q.value.trim());
        body.querySelector('.wx-go').onclick = go; q.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); });
        const u = body.querySelector('.wx-u'); u.textContent = this.st.unit === 'c' ? '°C' : '°F';
        u.onclick = () => { this.st.unit = this.st.unit === 'c' ? 'f' : 'c'; u.textContent = this.st.unit === 'c' ? '°C' : '°F'; this.save(); this.show(); };
        this.tabs(); this.show();
    },
    tabs: function () {
        const t = this.host.querySelector('.wx-tabs'); t.innerHTML = '';
        this.st.places.forEach((p, i) => {
            const b = document.createElement('button'); b.textContent = p.name; b.style.cssText = 'padding:5px 11px;border:0;border-radius:14px;cursor:pointer;white-space:nowrap;color:' + (i === this.st.sel ? '#000' : '#fff') + ';background:' + (i === this.st.sel ? 'var(--accent-color,#00D4FF)' : 'rgba(255,255,255,.14)');
            b.onclick = () => { this.st.sel = i; this.save(); this.tabs(); this.show(); };
            b.oncontextmenu = (e) => { e.preventDefault(); if (confirm(tl('l.weather_clock.remove_city') + p.name + '?')) { this.st.places.splice(i, 1); this.st.sel = 0; this.save(); this.tabs(); this.show(); } };
            t.appendChild(b);
        });
    },
    search: async function (name) {
        if (!name) return;
        const box = this.host.querySelector('.wx-res'); box.style.display = 'block'; box.textContent = '…';
        try {
            const lang = (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr') || 'tr';
            const j = await this._fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=' + encodeURIComponent(lang) + '&name=' + encodeURIComponent(name));
            const rs = j.results || [];
            if (!rs.length) { box.textContent = tl('l.weather_clock.no_results'); return; }
            box.innerHTML = '';
            rs.forEach(r => {
                const b = document.createElement('button'); b.textContent = [r.name, r.admin1, r.country].filter(Boolean).join(', ');
                b.style.cssText = 'display:block;width:100%;text-align:left;padding:6px 8px;border:0;border-radius:6px;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;margin:2px 0';
                b.onclick = () => {
                    this.st.places.push({ name: r.name, lat: r.latitude, lon: r.longitude, tz: r.timezone });
                    this.st.sel = this.st.places.length - 1; this.save(); box.style.display = 'none'; this.tabs(); this.show();
                };
                box.appendChild(b);
            });
        } catch (e) { box.textContent = tl('l.weather_clock.search_failed_internet'); }
    },
    show: async function () {
        const m = this.host && this.host.querySelector('.wx-main'); if (!m) return;
        const p = this.st.places[this.st.sel];
        if (!p) { m.innerHTML = `<div style="opacity:.75;padding:30px 0;text-align:center">🌍 ${this.esc(tl('l.weather_clock.search_and_add_a_city_right_click_a'))}</div>`; return; }
        m.innerHTML = '<div style="opacity:.7">⏳</div>';
        const f = this.st.unit === 'f', tu = f ? 'fahrenheit' : 'celsius', wu = f ? 'mph' : 'kmh';
        try {
            const j = await this._fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,pressure_msl&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7&temperature_unit=${tu}&wind_speed_unit=${wu}`);
            if (!this.host || this.st.places[this.st.sel] !== p) return;
            const c = j.current, [ic, ds] = this._desc(c.weather_code), deg = f ? '°F' : '°C', loc = (typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined);
            const day = (iso) => new Date(iso + 'T12:00').toLocaleDateString(loc, { weekday: 'short' });
            const hh = (iso) => iso.slice(11, 16);
            const nowIdx = Math.max(0, j.hourly.time.findIndex(t => t >= c.time.slice(0, 13)));
            const hours = j.hourly.time.slice(nowIdx, nowIdx + 24).map((t, i) => `<div style="min-width:54px;text-align:center"><div style="opacity:.7;font-size:12px">${hh(t)}</div><div style="font-size:20px">${this._desc(j.hourly.weather_code[nowIdx + i])[0]}</div><div>${Math.round(j.hourly.temperature_2m[nowIdx + i])}°</div></div>`).join('');
            const days = j.daily.time.map((t, i) => `<div style="display:flex;align-items:center;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.08)"><span style="width:44px">${day(t)}</span><span style="font-size:20px">${this._desc(j.daily.weather_code[i])[0]}</span><span style="opacity:.7;width:46px">💧${j.daily.precipitation_probability_max[i] ?? 0}%</span><span style="margin-left:auto">${Math.round(j.daily.temperature_2m_min[i])}° / <b>${Math.round(j.daily.temperature_2m_max[i])}°</b></span></div>`).join('');
            m.innerHTML = `<div style="text-align:center"><div style="font-size:15px;opacity:.85">${this.esc(p.name)}</div><div style="font-size:64px;line-height:1.1">${ic} ${Math.round(c.temperature_2m)}${deg}</div><div>${this.esc(ds)} · ${this.esc(tl('l.weather_clock.feels_like'))} ${Math.round(c.apparent_temperature)}°</div>
              <div style="opacity:.75;font-size:13px;margin-top:4px">💧 ${c.relative_humidity_2m}% · 💨 ${Math.round(c.wind_speed_10m)} ${f ? 'mph' : 'km/h'} · 🧭 ${Math.round(c.pressure_msl)} hPa · 🌅 ${hh(j.daily.sunrise[0])} · 🌇 ${hh(j.daily.sunset[0])}</div></div>
              <div style="display:flex;gap:4px;overflow-x:auto;margin:14px 0;padding-bottom:6px">${hours}</div>${days}`;
        } catch (e) { m.innerHTML = `<div style="color:#ff9a9a;padding:20px 0">${this.esc(tl('l.weather_clock.could_not_fetch_weather_internet'))}</div>`; }
    },
    teardown: function () { this.host = null; }
};

const WorldClockApp = {
    KEY: 'lite3_worldclock', host: null, timer: null, zones: null,
    DEFAULT: ['Europe/Istanbul', 'Europe/London', 'America/New_York', 'Asia/Tokyo'],
    all: function () { try { return Intl.supportedValuesOf('timeZone'); } catch (e) { return ['UTC', 'Europe/Istanbul', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Dubai', 'Australia/Sydney']; } },
    offsetMin: function (tz, d) {
        const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(d).reduce((o, x) => { o[x.type] = +x.value; return o; }, {});
        return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000;
    },
    render: function (body) {
        this.host = body; this.zones = LiteStore.get(this.KEY, null) || this.DEFAULT.slice();
        body.innerHTML = `<div style="height:100%;display:flex;flex-direction:column;color:#fff;font:14px system-ui,sans-serif;background:#10151f">
            <div style="display:flex;gap:6px;padding:8px;background:rgba(0,0,0,.3)"><input class="wc-q" list="wc-l" placeholder="${WeatherApp.esc(tl('l.weather_clock.add_time_zone_e_g_asia_tokyo'))}" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;outline:none"><datalist id="wc-l">${this.all().map(z => `<option value="${z}">`).join('')}</datalist>
            <button class="wc-add" style="padding:7px 12px;border:0;border-radius:8px;background:var(--accent-color,#00D4FF);color:#000;cursor:pointer">＋</button></div>
            <div class="wc-list" style="flex:1;overflow:auto;padding:8px 12px"></div></div>`;
        const q = body.querySelector('.wc-q'), add = () => {
            const v = q.value.trim(); if (!this.all().includes(v) || this.zones.includes(v)) { q.style.outline = '2px solid #ff6b6b'; setTimeout(() => q.style.outline = 'none', 900); return; }
            this.zones.push(v); LiteStore.set(this.KEY, this.zones); q.value = ''; this.tick();
        };
        body.querySelector('.wc-add').onclick = add; q.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') add(); });
        this.tick(); this.timer = setInterval(() => this.tick(), 1000);
    },
    tick: function () {
        const box = this.host && this.host.querySelector('.wc-list'); if (!box) return;
        const now = new Date(), loc = (typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined);
        const local = -now.getTimezoneOffset();
        box.innerHTML = this.zones.map((z, i) => {
            let t, d, diff = 0;
            try {
                t = now.toLocaleTimeString(loc, { timeZone: z, hour: '2-digit', minute: '2-digit', second: '2-digit' });
                d = now.toLocaleDateString(loc, { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' });
                diff = (this.offsetMin(z, now) - local) / 60;
            } catch (e) { t = '—'; d = ''; }
            const h = parseInt(now.toLocaleTimeString('en-GB', { timeZone: z, hour: '2-digit', hour12: false }), 10), night = h < 6 || h >= 20;
            const rel = diff === 0 ? tl('l.weather_clock.local_time') : (diff > 0 ? '+' : '') + diff + 'h';
            return `<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid rgba(255,255,255,.08)"><span style="font-size:22px">${night ? '🌙' : '☀️'}</span>
              <div style="flex:1"><div>${z.split('/').pop().replace(/_/g, ' ')}</div><div style="opacity:.6;font-size:12px">${d} · ${rel}</div></div>
              <div style="font-size:24px;font-variant-numeric:tabular-nums">${t}</div><button data-i="${i}" style="border:0;background:none;color:#fff;opacity:.5;cursor:pointer;font-size:15px">✕</button></div>`;
        }).join('');
        box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { this.zones.splice(+b.dataset.i, 1); LiteStore.set(this.KEY, this.zones); this.tick(); });
    },
    teardown: function () { clearInterval(this.timer); this.timer = null; this.host = null; }
};
LiteApps.register('weather', {
    setup: (win, body) => LiteTabs.mount(body, 'weather', [
        { id: 'weather', label: '🌦️ ' + tl('l.weather_clock.weather'), mount: (h) => WeatherApp.render(h), teardown: () => WeatherApp.teardown() },
        { id: 'clock', label: '🌍 ' + tl('l.weather_clock.world_clock'), mount: (h) => WorldClockApp.render(h), teardown: () => WorldClockApp.teardown() }
    ]),
    teardown: () => LiteTabs.teardown('weather')
});
