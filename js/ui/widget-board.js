
const WidgetBoard = {
    _panel: null,
    _ticker: null,
    _outside: null,
    _keyHandler: null,

    isOpen: function() { return !!this._panel; },

    toggle: function() { this.isOpen() ? this.close() : this.open(); },

    open: function() {
        if (this._panel) return;
        const panel = document.createElement('div');
        panel.id = 'widget-board';
        panel.className = 'widget-board';
        document.body.appendChild(panel);
        this._panel = panel;
        this.render();

        this._ticker = setInterval(() => { if (!document.hidden) this.refreshLive(); }, 2000);
        this._keyHandler = (e) => { if (e.key === 'Escape') this.close(); };
        document.addEventListener('keydown', this._keyHandler);
        setTimeout(() => {
            this._outside = (e) => {
                if (!this._panel) return;
                if (e.composedPath().includes(this._panel) || e.target.closest('#widgets-tray-icon')) return;
                this.close();
            };
            document.addEventListener('mousedown', this._outside);
        }, 10);
        document.getElementById('widgets-tray-icon')?.classList.add('active');
    },

    close: function() {
        if (!this._panel) return;
        clearInterval(this._ticker); this._ticker = null;
        document.removeEventListener('keydown', this._keyHandler);
        document.removeEventListener('mousedown', this._outside);
        this._panel.remove();
        this._panel = null;
        document.getElementById('widgets-tray-icon')?.classList.remove('active');
    },

    _spark: function(values, color) {
        if (!values || values.length < 2) return '';
        const w = 120, h = 28, max = 100;
        const step = w / (values.length - 1);
        const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(h - (Math.min(v, max) / max) * h).toFixed(1)}`).join(' ');
        return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="1.6" points="${pts}"/></svg>`;
    },

    _clockHtml: function() {
        const now = new Date(), loc = getCurrentLocale();
        return `
            <div class="wb-card wb-clock" data-wb="clock" onclick="toggleCalendar()">
                <div class="wb-time">${now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })}</div>
                <div class="wb-sub">${Security.escapeHtml(now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
            </div>`;
    },

    _weatherHtml: function() {
        return `
            <div class="wb-card" data-wb="weather">
                <div class="wb-title">🌤️ ${Security.escapeHtml(t('wb.weather', 'Hava Durumu'))}</div>
                <div class="wx-live" data-weather-live="full" onclick="WeatherService.onClick()" style="cursor:pointer;">${WeatherService.renderInner('full')}</div>
            </div>`;
    },

    _monitorHtml: function() {
        const m = SystemMonitor;
        const row = (label, val, hist, color) => `
            <div class="wb-mrow">
                <div class="wb-mlabel"><span>${label}</span><span>%${val}</span></div>
                ${this._spark(hist, color)}
            </div>`;
        return `
            <div class="wb-card" data-wb="monitor" onclick="openApp('taskmgr')" style="cursor:pointer;">
                <div class="wb-title">📊 ${Security.escapeHtml(t('sysmonitor.title', 'Sistem İzleme'))}</div>
                ${row('CPU', m.cpu, m.history.cpu, '#00D4FF')}
                ${row('RAM', m.ram, m.history.ram, '#FFC107')}
                ${row(Security.escapeHtml(t('wb.network', 'Ağ')), m.net, m.history.net, '#4ADE80')}
            </div>`;
    },

    _musicHtml: function() {
        let title = t('music.playlist_empty', 'Çalma listesi boş'), sub = t('music.add_song_short', 'Bir şarkı ekle'), playing = false;
        if (typeof MusicState !== 'undefined') {
            const track = MusicState.playlist[MusicState.index];
            if (track && typeof musicDisplayName === 'function') { title = musicDisplayName(track.name); sub = t('music.berkeos_music', 'BerkeOS Müzik'); }
            playing = !!(MusicState.playing && MusicState.audioEl && !MusicState.audioEl.paused);
        }
        return `
            <div class="wb-card" data-wb="music">
                <div class="wb-title">🎵 ${Security.escapeHtml(t('appname.music', 'Müzik'))}</div>
                <div style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${Security.escapeHtml(title)}</div>
                <div class="wb-sub">${Security.escapeHtml(sub)}</div>
                <div class="wb-controls">
                    <button data-wb-act="prev">⏮</button>
                    <button data-wb-act="toggle">${playing ? '⏸' : '▶'}</button>
                    <button data-wb-act="next">⏭</button>
                </div>
            </div>`;
    },

    _pluginsHtml: function() {
        let list = [];
        try { list = PluginWidgets.load().filter(w => w.enabled); } catch (e) {}
        const code = (BerkeOS.plugins || []).filter(p => p.render && p.id !== 'weather-widget');
        if (!list.length && !code.length) return '';
        return `<div class="wb-plugins" data-wb="plugins"></div>`;
    },

    _mountPlugins: function() {
        const host = this._panel && this._panel.querySelector('.wb-plugins');
        if (!host) return;
        PluginWidgets.load().filter(w => w.enabled).forEach(w => {
            const box = document.createElement('div');
            box.className = 'wb-card wb-plugin';
            const iframe = document.createElement('iframe');
            iframe.sandbox = 'allow-scripts';
            iframe.srcdoc = w.html;
            iframe.style.cssText = 'width:100%;height:120px;border:none;background:transparent;';
            box.appendChild(iframe);
            host.appendChild(box);
        });
        (BerkeOS.plugins || []).filter(p => p.render && p.id !== 'weather-widget').forEach(p => {
            const box = document.createElement('div');
            box.className = 'wb-card wb-plugin';
            box.innerHTML = p.render();
            host.appendChild(box);
        });
    },

    _syncOffline: function() {
        if (!this._panel) return;
        this._panel.classList.toggle('wb-offline', typeof navigator !== 'undefined' && navigator.onLine === false);
    },

    render: function() {
        if (!this._panel) return;
        this._syncOffline();
        this._panel.innerHTML = `
            <div class="wb-header">
                <span>🧩 ${Security.escapeHtml(t('wb.title', 'Widget\'lar'))}</span>
                <button class="wb-close" data-wb-act="close" title="${Security.escapeHtml(t('notif.close', 'Kapat'))}">✕</button>
            </div>
            <div class="wb-cols">
                <div class="wb-scroll wb-col-left">
                    ${this._clockHtml()}
                    ${this._weatherHtml()}
                    ${this._monitorHtml()}
                    ${this._musicHtml()}
                    ${this._pluginsHtml()}
                </div>
                <div class="wb-scroll wb-col-right">
                    ${typeof WidgetNews !== 'undefined' ? WidgetNews.html() : ''}
                </div>
            </div>`;
        this._mountPlugins();
        WeatherService.ensureFresh();
        if (typeof WidgetNews !== 'undefined') WidgetNews.ensureFresh();
        this._panel.onclick = (e) => {
            const urlEl = e.target.closest('[data-wb-url]');
            if (urlEl) { e.preventDefault(); e.stopPropagation(); return WidgetNews.open(urlEl.dataset.wbUrl); }
            const act = e.target.closest('[data-wb-act]')?.dataset.wbAct;
            if (!act) return;
            e.preventDefault();
            e.stopPropagation();
            if (act === 'close') return this.close();
            if (act === 'news-refresh') return WidgetNews.ensureFresh(true);
            const fn = { toggle: 'musicToggle', next: 'musicNext', prev: 'musicPrev' }[act];
            if (fn && typeof window[fn] === 'function') { window[fn](); setTimeout(() => this.refreshLive(), 150); }
        };
    },

    refreshLive: function() {
        if (!this._panel) return;
        const swap = (key, html) => {
            const old = this._panel.querySelector(`[data-wb="${key}"]`);
            if (!old) return;
            const tmp = document.createElement('div');
            tmp.innerHTML = html.trim();
            old.replaceWith(tmp.firstElementChild);
        };
        swap('clock', this._clockHtml());
        swap('monitor', this._monitorHtml());
        swap('music', this._musicHtml());
    }
};

window.addEventListener('online', () => WidgetBoard._syncOffline());
window.addEventListener('offline', () => WidgetBoard._syncOffline());

document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && (e.key === 'w' || e.key === 'W')) {
        if (window.ShortcutManager && ShortcutManager.isRebound('widgets')) return;
        if (localStorage.getItem('berkeos_installed') !== 'true') return;
        if (document.getElementById('lock-screen-overlay') || (typeof ScreenSaver !== 'undefined' && ScreenSaver.isActive())) return;
        e.preventDefault();
        WidgetBoard.toggle();
    }
});
