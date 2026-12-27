
const QA_ICONS = {
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    sunset: '<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    bellOff: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742"/><path d="m2 2 20 20"/><path d="M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    keyboard: '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
    volume: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    scale: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7 2.5 13a2.5 2.5 0 0 0 5 0L5 7z"/><path d="M19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7z"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    sliders: '<path d="M4 6h9"/><path d="M17 6h3"/><circle cx="14" cy="6" r="2"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="8" cy="12" r="2"/><path d="M4 18h9"/><path d="M17 18h3"/><circle cx="14" cy="18" r="2"/>'
};
function qaIco(name, size) {
    size = size || 18;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;flex:none">${QA_ICONS[name] || ''}</svg>`;
}
window.qaIco = qaIco;

const QuickActions = {
    el: null, _timer: null, _outside: null,

    isOpen: function() { return !!this.el; },
    toggle: function() { this.isOpen() ? this.close() : this.open(); },

    open: function() {
        if (this.el) return;
        const el = document.createElement('div');
        el.id = 'qa-panel';
        el.className = 'glass';
        document.body.appendChild(el);
        this.el = el;
        this.render();
        this._outside = (e) => {
            if (!this.el || this.el.contains(e.target) || (e.target.closest && e.target.closest('#qa-tray-icon'))) return;
            this.close();
        };
        setTimeout(() => document.addEventListener('mousedown', this._outside, true), 0);
        this._esc = (e) => { if (e.key === 'Escape') this.close(); };
        document.addEventListener('keydown', this._esc);
        this._timer = setInterval(() => { if (!document.hidden && !this._dragging) this.render(); }, 3000);
        this._onSys = () => { if (!this._dragging) this.render(); };
        document.addEventListener('lite-sys-change', this._onSys);
        document.addEventListener('focus-mode-change', this._onSys);
    },
    close: function() {
        if (!this.el) return;
        this.el.remove(); this.el = null;
        clearInterval(this._timer);
        document.removeEventListener('mousedown', this._outside, true);
        document.removeEventListener('keydown', this._esc);
        document.removeEventListener('lite-sys-change', this._onSys);
        document.removeEventListener('focus-mode-change', this._onSys);
    },

    _conn: function() {
        const c = navigator.connection || {};
        return { online: navigator.onLine, type: c.effectiveType || null, rtt: c.rtt, down: c.downlink, save: !!c.saveData };
    },

    tile: function(id, icon, label, on, sub) {
        return `<div class="qa-tile ${on ? 'on' : ''}" data-act="${id}"><div class="qa-ic">${qaIco(icon, 18)}</div><div class="qa-tx"><div class="qa-l">${LiteUI.esc(label)}</div>${sub ? `<div class="qa-s">${LiteUI.esc(sub)}</div>` : ''}</div></div>`;
    },

    render: function() {
        if (!this.el) return;
        const s = LiteSys.state, np = (typeof NetworkPanel !== 'undefined') ? NetworkPanel.state : { wifi: true, bluetooth: true, airplane: false, ssid: null };
        const dnd = typeof NotifDND !== 'undefined' && NotifDND.isActive();
        const foc = typeof FocusMode !== 'undefined' && FocusMode.isActive();
        const focLeft = (typeof FocusMode !== 'undefined') ? FocusMode.remainingMs() : null;
        const focBtn = (m) => `<button class="qa-seg" data-act="focus:${m}">${m} ${tl('l.quick_actions.min')}</button>`;
        const light = (BerkeOS.store && BerkeOS.store.theme) === 'BerkeLight';
        const pm = (typeof PowerModes !== 'undefined') ? PowerModes.current : 'performance';
        const conn = this._conn();
        const fs = !!document.fullscreenElement;
        const sim = tl('l.quick_actions.simulated');
        const connTxt = conn.online
            ? '<i class="qa-dot on"></i>' + tl('l.devtools.online') + (conn.type ? ` · ${conn.type.toUpperCase()}` : '') + (conn.rtt != null ? ` · ${conn.rtt} ms` : '') + (conn.down ? ` · ↓${conn.down} Mb/s` : '')
            : '<i class="qa-dot"></i>' + tl('l.task_manager.offline');
        const pmBtn = (m, ic, lb) => `<button class="qa-seg ${pm === m ? 'on' : ''}" data-act="pm:${m}">${qaIco(ic, 14)} ${lb}</button>`;

        this.el.innerHTML = `
            <div class="qa-head"><span class="qa-title">${qaIco('sliders', 16)} ${tl('l.quick_actions.quick_actions')}</span><span class="qa-conn">${connTxt}</span></div>
            <div class="qa-grid">
                ${this.tile('wifi', np.airplane ? 'plane' : 'wifi', 'Wi-Fi', np.wifi, np.wifi ? (np.ssid || tl('l.airdrop.not_connected')) : tl('l.personalization.off'))}
                ${this.tile('bt', 'bluetooth', 'Bluetooth', np.bluetooth, np.bluetooth ? tl('l.settings.on') : tl('l.personalization.off'))}
                ${this.tile('airplane', 'plane', tl('l.quick_actions.airplane_mode'), np.airplane)}
                ${this.tile('theme', light ? 'sun' : 'moon', tl('l.quick_actions.dark_theme'), !light, light ? tl('l.personalization.light') : tl('l.personalization.dark'))}
                ${this.tile('night', 'sunset', tl('l.automation.night_mode'), s.night)}
                ${this.tile('dnd', dnd ? 'bellOff' : 'bell', tl('l.quick_actions.do_not_disturb'), dnd)}
                ${this.tile('focus', 'target', tl('l.quick_actions.focus_mode'), foc, foc ? (focLeft != null ? FocusMode.fmt(focLeft) : tl('l.clock_app.pomodoro')) : tl('l.personalization.off'))}
                ${this.tile('motion', 'film', tl('l.quick_actions.reduce_motion'), s.reduceMotion)}
                ${this.tile('fullscreen', 'monitor', tl('l.quick_actions.full_screen'), fs, fs ? tl('l.quick_actions.full_screen') : tl('l.quick_actions.normal'))}
                ${this.tile('vpn', 'shield', 'VPN', s.vpn, sim)}
                ${this.tile('proxy', 'shuffle', 'Proxy', s.proxy, sim)}
                ${this.tile('vk', 'keyboard', tl('l.quick_actions.on_screen_keyboard'), (typeof VirtualKeyboard !== 'undefined' && VirtualKeyboard.isOpen()))}
            </div>
            <div class="qa-sl"><span>${qaIco('volume', 16)}</span><input type="range" min="0" max="100" value="${s.volume}" data-sl="volume"><b>${s.volume}%</b></div>
            <div class="qa-sl"><span>${qaIco('sun', 16)}</span><input type="range" min="25" max="100" value="${s.brightness}" data-sl="brightness"><b>${s.brightness}%</b></div>
            ${s.night ? `<div class="qa-sl"><span>${qaIco('sunset', 16)}</span><input type="range" min="0" max="100" value="${s.nightLevel}" data-sl="nightLevel"><b>${s.nightLevel}%</b></div>` : ''}
            <div class="qa-segs">${pmBtn('saver', 'leaf', tl('l.quick_actions.saver'))}${pmBtn('balanced', 'scale', tl('l.automation.balanced'))}${pmBtn('performance', 'zap', tl('l.automation.performance'))}</div>
            ${typeof FocusMode !== 'undefined' ? `<div class="qa-segs"><span style="align-self:center;font-size:11.5px;opacity:.8;padding-right:2px">${qaIco('target', 14)}</span>${[15, 25, 45, 60].map(focBtn).join('')}</div>` : ''}
            <div class="qa-foot"><a data-act="netdiag">${qaIco('globe', 13)} ${tl('l.command_palette.network_diagnostics')}</a>${typeof HotCorners !== 'undefined' ? `<a data-act="corners">${qaIco('scan', 13)} ${tl('l.quick_actions.corners')}</a>` : ''}<a data-act="settings">${qaIco('settings', 13)} ${tl('l.berkestudio.settings')}</a></div>`;

        this.el.onclick = (e) => {
            const t = e.target.closest('[data-act]');
            if (t) this.act(t.dataset.act);
        };
        this.el.querySelectorAll('input[type=range]').forEach(inp => {
            inp.oninput = () => { this._dragging = true; LiteSys.set(inp.dataset.sl, Number(inp.value)); inp.nextElementSibling.textContent = inp.value + '%'; };
            inp.onchange = () => { this._dragging = false; this.render(); };
        });
    },

    act: function(a) {
        const s = LiteSys.state;
        if (a.startsWith('pm:')) { if (typeof PowerModes !== 'undefined') PowerModes.set(a.slice(3)); }
        else if (a.startsWith('focus:')) { if (typeof FocusMode !== 'undefined') FocusMode.start(parseInt(a.slice(6), 10) || 25); }
        else switch (a) {
            case 'wifi': if (typeof NetworkPanel !== 'undefined') NetworkPanel.setWifi(!NetworkPanel.state.wifi); break;
            case 'bt': if (typeof NetworkPanel !== 'undefined') NetworkPanel.setBluetooth(!NetworkPanel.state.bluetooth); break;
            case 'airplane': if (typeof NetworkPanel !== 'undefined') NetworkPanel.setAirplane(!NetworkPanel.state.airplane); break;
            case 'theme': applyTheme((BerkeOS.store.theme === 'BerkeLight') ? 'BerkeDark' : 'BerkeLight'); break;
            case 'night': LiteSys.set('night', !s.night); break;
            case 'dnd': if (typeof toggleDND === 'function') toggleDND(); break;
            case 'focus': if (typeof FocusMode !== 'undefined') FocusMode.toggle(25); break;
            case 'corners': this.close(); if (typeof HotCorners !== 'undefined') HotCorners.openSettings(); return;
            case 'motion': LiteSys.set('reduceMotion', !s.reduceMotion); break;
            case 'fullscreen':
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                else document.documentElement.requestFullscreen().catch(() => LiteUI.notify('🖥️', tl('l.quick_actions.full_screen_was_blocked'), '🖥️', true));
                setTimeout(() => this.render(), 300);
                return;
            case 'vpn': LiteSys.set('vpn', !s.vpn); this._badge(); break;
            case 'proxy': LiteSys.set('proxy', !s.proxy); this._badge(); break;
            case 'vk': if (typeof VirtualKeyboard !== 'undefined') VirtualKeyboard.toggle(); break;
            case 'netdiag': this.close(); openApp('netdiag'); return;
            case 'settings': this.close(); openApp('settings'); return;
        }
        this.render();
    },
    _badge: function() {
        const ic = document.getElementById('qa-tray-icon');
        if (ic) ic.innerHTML = qaIco((LiteSys.state.vpn || LiteSys.state.proxy) ? 'shield' : 'sliders', 16);
    }
};
window.QuickActions = QuickActions;

document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && (e.key === 'q' || e.key === 'Q')) {
        if (window.ShortcutManager && ShortcutManager.isRebound('quickactions')) return;
        const d = document.getElementById('desktop');
        if (d && d.classList.contains('active')) { e.preventDefault(); QuickActions.toggle(); }
    }
});
document.addEventListener('DOMContentLoaded', () => { setTimeout(() => QuickActions._badge(), 2600); });
