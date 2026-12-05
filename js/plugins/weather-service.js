
const WeatherService = {
    LOC_KEY: 'berkeos_weather_loc',
    CACHE_KEY: 'berkeos_weather_cache',
    CACHE_TTL_MS: 15 * 60 * 1000,
    LOC_TTL_MS: 24 * 60 * 60 * 1000,
    REFRESH_MS: 20 * 60 * 1000,
    TIMEOUT_MS: 9000,

    ENDPOINTS: {
        forecast: 'https://api.open-meteo.com/v1/forecast',
        geocode: 'https://geocoding-api.open-meteo.com/v1/search',
        reverse: 'https://api.bigdatacloud.net/data/reverse-geocode-client'
    },

    _codeMap: function(code) {
        const c = Number(code);
        if (c === 0) return ['☀️', '🌙', 'wx.clear', 'Açık'];
        if (c === 1) return ['🌤️', '🌙', 'wx.mostly_clear', 'Çoğunlukla açık'];
        if (c === 2) return ['⛅', '☁️', 'wx.partly_cloudy', 'Parçalı bulutlu'];
        if (c === 3) return ['☁️', '☁️', 'wx.overcast', 'Kapalı'];
        if (c === 45 || c === 48) return ['🌫️', '🌫️', 'wx.fog', 'Sisli'];
        if (c >= 51 && c <= 57) return ['🌦️', '🌧️', 'wx.drizzle', 'Çisenti'];
        if (c === 66 || c === 67) return ['🌧️', '🌧️', 'wx.freezing_rain', 'Donan yağmur'];
        if (c >= 61 && c <= 65) return ['🌧️', '🌧️', 'wx.rain', 'Yağmurlu'];
        if (c >= 71 && c <= 77) return ['❄️', '❄️', 'wx.snow', 'Karlı'];
        if (c >= 80 && c <= 82) return ['🌦️', '🌧️', 'wx.rain_showers', 'Sağanak'];
        if (c === 85 || c === 86) return ['🌨️', '🌨️', 'wx.snow_showers', 'Kar sağanağı'];
        if (c >= 95 && c <= 99) return ['⛈️', '⛈️', 'wx.thunder', 'Fırtınalı'];
        return ['🌡️', '🌡️', 'wx.unknown', 'Bilinmiyor'];
    },

    state: { status: 'idle', error: null, data: null, loc: null, cached: false },
    ready: false,
    _inflight: null,
    _timer: null,

    _key: function(base) { return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(base) : base; },
    _read: function(base) {
        try { return JSON.parse(localStorage.getItem(this._key(base)) || 'null'); } catch (e) { return null; }
    },
    _write: function(base, v) {
        try { localStorage.setItem(this._key(base), JSON.stringify(v)); } catch (e) {}
    },

    getLocation: function() {
        const l = this._read(this.LOC_KEY);
        if (!l || typeof l !== 'object') return null;
        const lat = Number(l.lat), lon = Number(l.lon);
        if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
        return { mode: l.mode === 'manual' ? 'manual' : 'auto', lat, lon, name: String(l.name || '').slice(0, 80), ts: Number(l.ts) || 0 };
    },
    getMode: function() {
        const l = this.getLocation();
        return l ? l.mode : 'auto';
    },
    setManualLocation: function(place) {
        const lat = Math.round(Number(place.latitude) * 100) / 100, lon = Math.round(Number(place.longitude) * 100) / 100;
        if (!isFinite(lat) || !isFinite(lon)) return;
        const name = [place.name, place.admin1 && place.admin1 !== place.name ? place.admin1 : '', place.country || '']
            .filter(Boolean).join(', ').slice(0, 80);
        this._write(this.LOC_KEY, { mode: 'manual', lat, lon, name, ts: Date.now() });
        this._write(this.CACHE_KEY, null);
        this.refresh(true);
    },
    useAutoLocation: function() {
        this._write(this.LOC_KEY, null);
        this._write(this.CACHE_KEY, null);
        return this.refresh(true);
    },

    _guard: function() {
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('weather')) return 'blocked';
        if (typeof wifiConnected !== 'undefined' && !wifiConnected) return 'offline';
        return null;
    },

    _fetchJson: async function(url) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), this.TIMEOUT_MS);
        try {
            const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } finally { clearTimeout(timer); }
    },

    _browserPosition: async function() {
        if (!window.isSecureContext || !navigator.geolocation) return { error: 'unsupported' };
        if (typeof AppPermissions !== 'undefined') {
            const allowed = await AppPermissions.request('weather', ['location']);
            if (!allowed.location) return { error: 'denied' };
        }
        return await new Promise(resolve => {
            navigator.geolocation.getCurrentPosition(
                pos => resolve({
                    lat: Math.round(pos.coords.latitude * 100) / 100,
                    lon: Math.round(pos.coords.longitude * 100) / 100
                }),
                err => resolve({ error: err && err.code === 1 ? 'denied' : 'failed' }),
                { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
            );
        });
    },

    _reverseName: async function(lat, lon, lang) {
        try {
            const url = `${this.ENDPOINTS.reverse}?latitude=${lat}&longitude=${lon}&localityLanguage=${encodeURIComponent(lang)}`;
            const j = await this._fetchJson(url);
            const name = j.city || j.locality || j.principalSubdivision || '';
            return typeof name === 'string' ? name.slice(0, 80) : '';
        } catch (e) { return ''; }
    },

    searchCity: async function(query) {
        query = String(query || '').trim();
        if (query.length < 2) return { results: [] };
        const g = this._guard();
        if (g) return { error: g, results: [] };
        try {
            const lang = (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
            const url = `${this.ENDPOINTS.geocode}?name=${encodeURIComponent(query)}&count=6&language=${encodeURIComponent(lang)}&format=json`;
            const j = await this._fetchJson(url);
            const results = (Array.isArray(j.results) ? j.results : [])
                .filter(r => isFinite(Number(r.latitude)) && isFinite(Number(r.longitude)) && typeof r.name === 'string')
                .map(r => ({ name: r.name, admin1: typeof r.admin1 === 'string' ? r.admin1 : '', country: typeof r.country === 'string' ? r.country : '',
                             latitude: Number(r.latitude), longitude: Number(r.longitude) }));
            return { results };
        } catch (e) { return { error: 'failed', results: [] }; }
    },

    refresh: function(force) {
        if (this._inflight) return this._inflight;
        this._inflight = this._doRefresh(!!force).finally(() => { this._inflight = null; this.updateAll(); });
        return this._inflight;
    },

    activate: function() {
        if (this.ready) return;
        this.ready = true;
        if (localStorage.getItem('berkeos_widget_weather_visible') === 'true' &&
            document.querySelector('[data-weather-live]')) this.ensureFresh();
    },

    ensureFresh: function() {
        if (!this.ready) return Promise.resolve();
        if (!this._timer) this._timer = setInterval(() => { if (document.querySelector('[data-weather-live]')) this.refresh(false); }, this.REFRESH_MS);
        if (this.state.status === 'idle' || this.state.status === 'error') return this.refresh(false);
        const cache = this._read(this.CACHE_KEY);
        if (!cache || Date.now() - cache.ts > this.CACHE_TTL_MS) return this.refresh(false);
        return Promise.resolve();
    },

    _doRefresh: async function(force) {
        this.state.status = 'loading'; this.state.error = null;
        this.updateAll();

        let loc = this.getLocation();
        const stale = !loc || (loc.mode === 'auto' && (force || Date.now() - loc.ts > this.LOC_TTL_MS));
        const cache = this._read(this.CACHE_KEY);
        const showCached = (err) => {
            if (cache && cache.data) { this.state = { status: 'ok', error: err, data: cache.data, loc: cache.loc || loc, cached: true }; }
            else this.state = { status: 'error', error: err, data: null, loc, cached: false };
        };

        if (stale) {
            const g = this._guard();
            if (g && !loc) return showCached(g);
            if (!g) {
                const pos = await this._browserPosition();
                if (pos.error) { if (!loc) return showCached(pos.error); }
                else {
                    const lang = (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
                    const name = await this._reverseName(pos.lat, pos.lon, lang);
                    loc = { mode: 'auto', lat: pos.lat, lon: pos.lon, name: name || '', ts: Date.now() };
                    this._write(this.LOC_KEY, loc);
                }
            }
        }
        if (!loc) return showCached('nolocation');

        if (!force && cache && cache.data && Date.now() - cache.ts < this.CACHE_TTL_MS &&
            Math.abs(cache.lat - loc.lat) < 0.005 && Math.abs(cache.lon - loc.lon) < 0.005) {
            this.state = { status: 'ok', error: null, data: cache.data, loc, cached: false };
            return;
        }

        const g = this._guard();
        if (g) return showCached(g);
        try {
            const url = `${this.ENDPOINTS.forecast}?latitude=${loc.lat}&longitude=${loc.lon}` +
                `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day` +
                `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4&wind_speed_unit=kmh`;
            const j = await this._fetchJson(url);
            const data = this._sanitize(j);
            if (!data) throw new Error('bad data');
            this._write(this.CACHE_KEY, { ts: Date.now(), lat: loc.lat, lon: loc.lon, loc, data });
            this.state = { status: 'ok', error: null, data, loc, cached: false };
        } catch (e) {
            showCached('failed');
        }
    },

    _sanitize: function(j) {
        const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
        const c = j && j.current;
        if (!c || num(c.temperature_2m) === null) return null;
        const d = j.daily || {};
        const days = [];
        const times = Array.isArray(d.time) ? d.time : [];
        for (let i = 1; i < Math.min(times.length, 4); i++) {
            const max = num((d.temperature_2m_max || [])[i]), min = num((d.temperature_2m_min || [])[i]);
            const code = num((d.weather_code || [])[i]);
            if (max === null || min === null || typeof times[i] !== 'string') continue;
            days.push({ date: times[i].slice(0, 10), max, min, code: code === null ? -1 : code });
        }
        return {
            temp: num(c.temperature_2m), feels: num(c.apparent_temperature), humidity: num(c.relative_humidity_2m),
            wind: num(c.wind_speed_10m), code: num(c.weather_code) === null ? -1 : c.weather_code,
            isDay: c.is_day === 0 ? false : true, days
        };
    },

    _fmt: function(n) { return n === null || n === undefined ? '–' : Math.round(n); },

    _errorText: function(code) {
        const map = {
            denied:      ['wx.err_denied', 'Konum izni verilmedi.'],
            unsupported: ['wx.err_unsupported', 'Bu tarayıcıda konum kullanılamıyor.'],
            offline:     ['wx.err_offline', 'Bağlantı yok.'],
            blocked:     ['wx.err_blocked', 'Güvenlik Duvarı hava durumunu engelliyor.'],
            failed:      ['wx.err_failed', 'Hava durumu alınamadı.'],
            nolocation:  ['wx.err_nolocation', 'Konum belirlenemedi.']
        };
        const m = map[code] || map.failed;
        return t(m[0], m[1]);
    },

    renderInner: function(kind) {
        const esc = Security.escapeHtml, s = this.state;
        const locName = (s.loc && s.loc.name) ? s.loc.name : t('wx.my_location', 'Konumum');

        if ((s.status === 'loading' || s.status === 'idle') && !s.data) {
            return `<div class="wx-msg">⏳ ${esc(t('wx.loading', 'Hava durumu yükleniyor…'))}</div>`;
        }
        if (!s.data) {
            const hint = (s.error === 'denied' || s.error === 'nolocation' || s.error === 'unsupported')
                ? t('wx.set_location', 'Ayarlar → Kişiselleştirme\'den şehir seç') : t('wx.tap_retry', 'Yenilemek için dokun');
            return `<div class="wx-msg">🌡️ ${esc(this._errorText(s.error))}<div class="wx-hint">${esc(hint)}</div></div>`;
        }

        const d = s.data, cm = this._codeMap(d.code);
        const icon = d.isDay ? cm[0] : cm[1];
        const cond = t(cm[2], cm[3]);
        const note = s.cached
            ? `<div class="wx-note">📦 ${esc(t('wx.cached', 'Önbellekten'))}${s.error ? ' · ' + esc(this._errorText(s.error)) : ''}</div>` : '';

        if (kind === 'compact') {
            return `
                <div class="wx-icon">${icon}</div>
                <div class="wx-temp">${this._fmt(d.temp)}°C</div>
                <div class="wx-cond">${esc(cond)}</div>
                <div class="wx-city">📍 ${esc(locName)}</div>${note}`;
        }

        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        const forecast = d.days.map(day => {
            const dm = this._codeMap(day.code);
            let wd = day.date;
            try { wd = new Date(day.date + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short' }); } catch (e) {}
            return `<div class="wx-day"><div>${esc(wd)}</div><div class="wx-day-icon">${dm[0]}</div><div>${this._fmt(day.max)}° <span class="wx-min">${this._fmt(day.min)}°</span></div></div>`;
        }).join('');
        return `
            <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:40px;">${icon}</span>
                <div style="min-width:0;">
                    <div style="font-size:24px;">${this._fmt(d.temp)}°C <span class="wx-cond-inline">${esc(cond)}</span></div>
                    <div class="wb-sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📍 ${esc(locName)}</div>
                </div>
            </div>
            <div class="wx-stats">
                <span>🌡️ ${esc(t('wx.feels', 'Hissedilen'))} ${this._fmt(d.feels)}°</span>
                <span>💧 ${this._fmt(d.humidity)}%</span>
                <span>💨 ${this._fmt(d.wind)} km/h</span>
            </div>
            ${forecast ? `<div class="wx-days">${forecast}</div>` : ''}${note}`;
    },

    updateAll: function() {
        document.querySelectorAll('[data-weather-live]').forEach(el => {
            el.innerHTML = this.renderInner(el.dataset.weatherLive);
        });
    },

    onClick: function() {
        if (this.state.error === 'denied' || this.state.error === 'nolocation' || this.state.error === 'unsupported') {
            openApp('settings');
            setTimeout(() => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); }, 250);
            return;
        }
        this.refresh(true);
    }
};
