
const NetworkPanel = {
    KEY: 'berkeos_net_state',

    NETWORKS: [
        { ssid: 'BerkeNet_5G',   secured: true,  base: 4, band: '5 GHz',   ip: '192.168.1.100' },
        { ssid: 'Ev_WiFi',       secured: true,  base: 3, band: '2.4 GHz', ip: '192.168.0.42' },
        { ssid: 'Kafe_Misafir',  secured: false, base: 2, band: '2.4 GHz', ip: '10.10.4.23' },
        { ssid: 'Otel_Free',     secured: false, base: 2, band: '2.4 GHz', ip: '172.16.8.17' },
        { ssid: 'Komsu_2.4G',    secured: true,  base: 1, band: '2.4 GHz', ip: '192.168.2.11' }
    ],
    BT_DEVICES: [
        { id: 'headset',  icon: '🎧', name: 'BerkeBuds Kulaklık' },
        { id: 'keyboard', icon: '⌨️', name: 'Kablosuz Klavye' },
        { id: 'mouse',    icon: '🖱️', name: 'Kablosuz Fare' },
        { id: 'speaker',  icon: '🔊', name: 'Taşınabilir Hoparlör' },
        { id: 'phone',    icon: '📱', name: 'Telefon' }
    ],

    state: {
        wifi: true, bluetooth: true, airplane: false,
        ssid: 'BerkeNet_5G',
        known: ['BerkeNet_5G'],
        btPaired: ['keyboard'], btConnected: ['keyboard'],
        _prev: null
    },

    _panel: null, _ticker: null, _outside: null, _tab: 'wifi',
    _signals: {}, _connecting: null, _scanning: false, _pwFor: null, _pwError: '',

    load: function() {
        try {
            const raw = JSON.parse(localStorage.getItem(this.KEY) || 'null');
            if (raw && typeof raw === 'object') {
                const s = this.state;
                s.wifi = raw.wifi !== false;
                s.bluetooth = raw.bluetooth !== false;
                s.airplane = !!raw.airplane;
                const okSsid = x => this.NETWORKS.some(n => n.ssid === x);
                s.ssid = okSsid(raw.ssid) ? raw.ssid : null;
                s.known = Array.isArray(raw.known) ? raw.known.filter(okSsid) : s.known;
                const okBt = x => this.BT_DEVICES.some(d => d.id === x);
                s.btPaired = Array.isArray(raw.btPaired) ? raw.btPaired.filter(okBt) : s.btPaired;
                s.btConnected = Array.isArray(raw.btConnected) ? raw.btConnected.filter(x => okBt(x) && s.btPaired.includes(x)) : s.btConnected;
            }
        } catch (e) {  }
        if (this.state.airplane) { this.state.wifi = false; this.state.bluetooth = false; }
        if (!this.state.wifi) this.state.ssid = null;
        if (!this.state.bluetooth) this.state.btConnected = [];
    },
    save: function() {
        const { wifi, bluetooth, airplane, ssid, known, btPaired, btConnected } = this.state;
        try { localStorage.setItem(this.KEY, JSON.stringify({ wifi, bluetooth, airplane, ssid, known, btPaired, btConnected })); } catch (e) {}
    },

    _net: function(ssid) { return this.NETWORKS.find(n => n.ssid === ssid); },

    applySystemState: function() {
        const s = this.state;
        const connected = !!(s.wifi && s.ssid);
        if (typeof setWifiConnected === 'function') setWifiConnected(connected);
        if (typeof hardware !== 'undefined') {
            hardware.network.status = connected ? t('taskbar.connected', 'Bağlı') : t('taskbar.no_connection', 'Bağlantı yok');
            const n = connected ? this._net(s.ssid) : null;
            if (n) hardware.network.ip = n.ip;
        }
        const icon = document.getElementById('wifi-icon');
        if (icon) {
            icon.innerHTML = s.airplane ? TrayIcons.airplane : (connected ? TrayIcons.wifi : TrayIcons.wifiOff);
            icon.title = s.airplane ? t('net.airplane', 'Uçak modu')
                : connected ? `${s.ssid}` : t('taskbar.no_connection', 'Bağlantı yok');
        }
    },

    _refreshSignals: function() {
        this.NETWORKS.forEach(n => {
            const j = Math.floor(Math.random() * 3) - 1;
            this._signals[n.ssid] = Math.max(1, Math.min(4, n.base + j));
        });
    },
    _bars: function(level) { return ['▂', '▄', '▆', '█'].map((c, i) => `<span class="np-bar${i < level ? ' on' : ''}">${c}</span>`).join(''); },

    setWifi: function(on) {
        const s = this.state;
        if (s.airplane && on) this.setAirplane(false, true);
        s.wifi = !!on;
        if (!on) { s.ssid = null; this._pwFor = null; }
        else {
            this._scanning = true;
            setTimeout(() => {
                this._scanning = false;
                const auto = this.NETWORKS.find(n => s.known.includes(n.ssid));
                if (s.wifi && !s.ssid && auto) { s.ssid = auto.ssid; this.save(); this.applySystemState(); this.render();
                    showNotification('📶 Wi-Fi', t('net.connected_to', '{ssid} ağına bağlandı.', { ssid: auto.ssid }), '📶', true); }
                else this.render();
            }, 900);
        }
        this.save(); this.applySystemState(); this.render();
        if (!on) showNotification('📶 Wi-Fi', t('taskbar.wifi_disconnected', 'Wi-Fi bağlantısı kesildi.'), '📵', !!this._panel);
    },

    setBluetooth: function(on) {
        const s = this.state;
        if (s.airplane && on) this.setAirplane(false, true);
        s.bluetooth = !!on;
        if (!on) s.btConnected = [];
        this.save(); this.render();
    },

    setAirplane: function(on, silent) {
        const s = this.state;
        if (on) {
            s._prev = { wifi: s.wifi, bluetooth: s.bluetooth, ssid: s.ssid, btConnected: s.btConnected.slice() };
            s.airplane = true; s.wifi = false; s.bluetooth = false; s.ssid = null; s.btConnected = [];
        } else {
            s.airplane = false;
            const p = s._prev; s._prev = null;
            if (p) { s.wifi = p.wifi; s.bluetooth = p.bluetooth; s.ssid = p.wifi ? p.ssid : null; s.btConnected = p.bluetooth ? p.btConnected : []; }
        }
        this._pwFor = null;
        this.save(); this.applySystemState(); this.render();
        if (!silent) showNotification('✈️ ' + t('net.airplane', 'Uçak modu'), on ? t('net.airplane_on', 'Uçak modu açık.') : t('net.airplane_off', 'Uçak modu kapalı.'), '✈️', true);
    },

    connectNetwork: function(ssid, password) {
        const s = this.state, n = this._net(ssid);
        if (!n || !s.wifi) return;
        if (n.secured && !s.known.includes(ssid)) {
            if (!password || password.length < 8) { this._pwError = t('net.pw_short', 'Şifre en az 8 karakter olmalı.'); this.render(); return; }
        }
        this._pwFor = null; this._pwError = '';
        this._connecting = ssid; this.render();
        setTimeout(() => {
            this._connecting = null;
            if (!s.wifi) return this.render();
            s.ssid = ssid;
            if (!s.known.includes(ssid)) s.known.push(ssid);
            this.save(); this.applySystemState(); this.render();
            showNotification('📶 Wi-Fi', t('net.connected_to', '{ssid} ağına bağlandı.', { ssid }), '📶', !!this._panel);
        }, 1200);
    },

    disconnectNetwork: function() {
        this.state.ssid = null;
        this.save(); this.applySystemState(); this.render();
        showNotification('📶 Wi-Fi', t('taskbar.wifi_disconnected', 'Wi-Fi bağlantısı kesildi.'), '📵', !!this._panel);
    },

    forgetNetwork: function(ssid) {
        const s = this.state;
        s.known = s.known.filter(x => x !== ssid);
        if (s.ssid === ssid) { s.ssid = null; this.applySystemState(); }
        this.save(); this.render();
    },

    btAction: function(id) {
        const s = this.state;
        if (!s.bluetooth || !this.BT_DEVICES.some(d => d.id === id)) return;
        const paired = s.btPaired.includes(id), conn = s.btConnected.includes(id);
        this._connecting = 'bt:' + id; this.render();
        setTimeout(() => {
            this._connecting = null;
            if (!s.bluetooth) return this.render();
            if (conn) s.btConnected = s.btConnected.filter(x => x !== id);
            else { if (!paired) s.btPaired.push(id); s.btConnected.push(id); }
            this.save(); this.render();
            const d = this.BT_DEVICES.find(x => x.id === id);
            showNotification('🔵 Bluetooth', conn ? t('net.bt_disconnected', '{name} bağlantısı kesildi.', { name: d.name }) : t('net.bt_connected', '{name} bağlandı.', { name: d.name }), d.icon, true);
        }, 1000);
    },

    btRemove: function(id) {
        const s = this.state;
        s.btPaired = s.btPaired.filter(x => x !== id);
        s.btConnected = s.btConnected.filter(x => x !== id);
        this.save(); this.render();
    },

    toggle: function() { this._panel ? this.close() : this.open(); },

    open: function() {
        if (this._panel) return;
        this._refreshSignals();
        const panel = document.createElement('div');
        panel.className = 'net-panel';
        panel.id = 'net-panel';
        document.body.appendChild(panel);
        this._panel = panel;
        this._bind(panel);
        this.render();
        this._ticker = setInterval(() => {
            if (!this._panel) return;
            if (this._pwFor && panel.contains(document.activeElement)) return;
            this._refreshSignals(); this.render();
        }, 4000);
        setTimeout(() => {
            this._outside = (e) => {
                if (!this._panel) return;
                if (e.composedPath().includes(this._panel) || e.target.closest('#wifi-icon')) return;
                this.close();
            };
            document.addEventListener('mousedown', this._outside);
        }, 10);
    },

    close: function() {
        if (!this._panel) return;
        clearInterval(this._ticker); this._ticker = null;
        document.removeEventListener('mousedown', this._outside);
        this._panel.remove(); this._panel = null;
        this._pwFor = null; this._pwError = '';
    },

    _bind: function(panel) {
        panel.addEventListener('click', (e) => {
            const el = e.target.closest('[data-np]');
            if (!el) return;
            const a = el.dataset.np, v = el.dataset.v;
            const s = this.state;
            if (a === 'tile-wifi') return this.setWifi(!s.wifi);
            if (a === 'tile-bt') return this.setBluetooth(!s.bluetooth);
            if (a === 'tile-air') return this.setAirplane(!s.airplane);
            if (a === 'tab') { this._tab = v; this._pwFor = null; return this.render(); }
            if (a === 'net') {
                if (this._connecting) return;
                if (s.ssid === v) return;
                const n = this._net(v);
                if (n.secured && !s.known.includes(v)) { this._pwFor = (this._pwFor === v) ? null : v; this._pwError = ''; return this.render(); }
                return this.connectNetwork(v);
            }
            if (a === 'net-connect-pw') {
                const input = panel.querySelector('.np-pw');
                return this.connectNetwork(v, input ? input.value : '');
            }
            if (a === 'net-disconnect') return this.disconnectNetwork();
            if (a === 'net-forget') { e.stopPropagation(); return this.forgetNetwork(v); }
            if (a === 'bt') return this._connecting ? null : this.btAction(v);
            if (a === 'bt-remove') { e.stopPropagation(); return this.btRemove(v); }
        });
        panel.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.classList.contains('np-pw')) {
                this.connectNetwork(this._pwFor, e.target.value);
            }
            e.stopPropagation();
        });
    },

    render: function() {
        const panel = this._panel;
        if (!panel) return;
        const esc = Security.escapeHtml, s = this.state;
        const tile = (act, icon, label, on) => `
            <button class="np-tile${on ? ' on' : ''}" data-np="${act}"><span class="np-tile-icon">${icon}</span><span>${esc(label)}</span></button>`;

        let body = '';
        if (this._tab === 'wifi') {
            if (!s.wifi) {
                body = `<div class="np-empty">${esc(s.airplane ? t('net.airplane_on', 'Uçak modu açık.') : t('net.wifi_off', 'Wi-Fi kapalı.'))}</div>`;
            } else if (this._scanning) {
                body = `<div class="np-empty">${esc(t('net.scanning', 'Ağlar aranıyor…'))}</div>`;
            } else {
                const list = this.NETWORKS.slice().sort((a, b) =>
                    (b.ssid === s.ssid) - (a.ssid === s.ssid) || (this._signals[b.ssid] || 0) - (this._signals[a.ssid] || 0));
                body = list.map(n => {
                    const connected = s.ssid === n.ssid, connecting = this._connecting === n.ssid;
                    const known = s.known.includes(n.ssid);
                    const pwOpen = this._pwFor === n.ssid;
                    return `
                        <div class="np-item${connected ? ' connected' : ''}">
                            <div class="np-row" data-np="net" data-v="${esc(n.ssid)}">
                                <span class="np-bars">${this._bars(this._signals[n.ssid] || n.base)}</span>
                                <div class="np-main">
                                    <div class="np-name">${esc(n.ssid)} ${n.secured ? '🔒' : ''}</div>
                                    <div class="np-sub">${connecting ? esc(t('net.connecting', 'Bağlanıyor…'))
                                        : connected ? esc(t('taskbar.connected', 'Bağlı')) + ' · ' + esc(n.ip)
                                        : known ? esc(t('net.saved', 'Kayıtlı')) : esc(n.band)}</div>
                                </div>
                                ${connected ? `<button class="np-btn" data-np="net-disconnect">${esc(t('net.disconnect', 'Bağlantıyı kes'))}</button>` : ''}
                                ${(known && !connected) ? `<button class="np-btn ghost" data-np="net-forget" data-v="${esc(n.ssid)}" title="${esc(t('net.forget', 'Unut'))}">✕</button>` : ''}
                            </div>
                            ${pwOpen ? `
                                <div class="np-pwbox">
                                    <input class="np-pw" type="password" autocomplete="off" data-pm-hint="${esc(n.ssid)}" placeholder="${esc(t('net.pw_ph', 'Ağ şifresi'))}">
                                    <button class="np-btn primary" data-np="net-connect-pw" data-v="${esc(n.ssid)}">${esc(t('net.connect', 'Bağlan'))}</button>
                                    ${this._pwError ? `<div class="np-err">${esc(this._pwError)}</div>` : ''}
                                </div>` : ''}
                        </div>`;
                }).join('');
            }
        } else {
            if (!s.bluetooth) {
                body = `<div class="np-empty">${esc(s.airplane ? t('net.airplane_on', 'Uçak modu açık.') : t('net.bt_off', 'Bluetooth kapalı.'))}</div>`;
            } else {
                body = this.BT_DEVICES.slice().sort((a, b) =>
                    (s.btConnected.includes(b.id)) - (s.btConnected.includes(a.id)) || (s.btPaired.includes(b.id)) - (s.btPaired.includes(a.id))
                ).map(d => {
                    const conn = s.btConnected.includes(d.id), paired = s.btPaired.includes(d.id), busy = this._connecting === 'bt:' + d.id;
                    return `
                        <div class="np-item${conn ? ' connected' : ''}">
                            <div class="np-row" data-np="bt" data-v="${d.id}">
                                <span class="np-dev">${d.icon}</span>
                                <div class="np-main">
                                    <div class="np-name">${esc(d.name)}</div>
                                    <div class="np-sub">${busy ? esc(t('net.connecting', 'Bağlanıyor…')) : conn ? esc(t('taskbar.connected', 'Bağlı')) : paired ? esc(t('net.paired', 'Eşleşti')) : esc(t('net.available', 'Kullanılabilir'))}</div>
                                </div>
                                ${paired ? `<button class="np-btn ghost" data-np="bt-remove" data-v="${d.id}" title="${esc(t('net.forget', 'Unut'))}">✕</button>` : ''}
                            </div>
                        </div>`;
                }).join('');
            }
        }

        const keepPw = panel.querySelector('.np-pw');
        const pwVal = keepPw ? keepPw.value : '';
        panel.innerHTML = `
            <div class="np-tiles">
                ${tile('tile-wifi', s.wifi && s.ssid ? '📶' : '📵', 'Wi-Fi', s.wifi)}
                ${tile('tile-bt', '🔵', 'Bluetooth', s.bluetooth)}
                ${tile('tile-air', '✈️', t('net.airplane', 'Uçak modu'), s.airplane)}
            </div>
            <div class="np-tabs">
                <button class="np-tab${this._tab === 'wifi' ? ' active' : ''}" data-np="tab" data-v="wifi">Wi-Fi</button>
                <button class="np-tab${this._tab === 'bt' ? ' active' : ''}" data-np="tab" data-v="bt">Bluetooth</button>
            </div>
            <div class="np-list">${body}</div>
            <div class="np-foot">${esc(t('net.sim_note', 'Simülasyon: gerçek ağ/cihaz taraması yapılmaz.'))}</div>`;
        const pw = panel.querySelector('.np-pw');
        if (pw) { pw.value = pwVal; pw.focus(); }
    }
};

NetworkPanel.load();
document.addEventListener('DOMContentLoaded', () => NetworkPanel.applySystemState());
if (document.readyState !== 'loading') NetworkPanel.applySystemState();
