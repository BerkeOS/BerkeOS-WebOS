
const DeviceCenter = {
    _host: null,
    embed: function (el) { this._host = el; this._data = null; this.render(el); },
    _tab: 'overview',
    _data: null,
    _fps: null,

    _webgl: function(v2) {
        try { const c = document.createElement('canvas'); return !!c.getContext(v2 ? 'webgl2' : 'webgl'); } catch (e) { return false; }
    },
    _measureFps: function() {
        return new Promise(res => {
            let n = 0, t0 = 0;
            const step = (t) => {
                if (!t0) t0 = t;
                n++;
                if (t - t0 >= 600) res(Math.round(n * 1000 / (t - t0) / 5) * 5);
                else requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    },

    collect: async function() {
        const nav = navigator, d = {};
        d.cpu = { cores: nav.hardwareConcurrency || null, platform: (nav.userAgentData && nav.userAgentData.platform) || nav.platform || '—', arch: null, bitness: null, model: null };
        try {
            if (nav.userAgentData && nav.userAgentData.getHighEntropyValues) {
                const h = await nav.userAgentData.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion']);
                d.cpu.arch = h.architecture || null; d.cpu.bitness = h.bitness || null; d.cpu.model = h.model || null;
            }
        } catch (e) {}
        d.ram = { deviceMemory: nav.deviceMemory || null, heapLimit: null, heapUsed: null };
        if (performance && performance.memory) { d.ram.heapLimit = performance.memory.jsHeapSizeLimit; d.ram.heapUsed = performance.memory.usedJSHeapSize; }
        d.gpu = { renderer: (typeof detectRealGPU === 'function') ? detectRealGPU(80) : null, webgl: this._webgl(false), webgl2: this._webgl(true), webgpu: !!nav.gpu };
        d.storage = { quota: null, usage: null, persisted: null, lsBytes: 0 };
        try { if (nav.storage && nav.storage.estimate) { const e = await nav.storage.estimate(); d.storage.quota = e.quota; d.storage.usage = e.usage; } } catch (e) {}
        try { if (nav.storage && nav.storage.persisted) d.storage.persisted = await nav.storage.persisted(); } catch (e) {}
        try { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } d.storage.lsBytes = n; } catch (e) {}
        const c = nav.connection || nav.mozConnection || nav.webkitConnection || null;
        d.network = { online: nav.onLine, type: c ? c.type || null : null, effectiveType: c ? c.effectiveType : null, downlink: c ? c.downlink : null, rtt: c ? c.rtt : null, saveData: c ? !!c.saveData : null };
        d.battery = null;
        try { if (nav.getBattery) { const b = await nav.getBattery(); d.battery = { level: Math.round(b.level * 100), charging: b.charging, chargingTime: b.chargingTime, dischargingTime: b.dischargingTime }; } } catch (e) {}
        const s = window.screen;
        d.display = {
            screen: s.width + '×' + s.height, viewport: window.innerWidth + '×' + window.innerHeight, dpr: window.devicePixelRatio || 1,
            colorDepth: s.colorDepth, orientation: (s.orientation && s.orientation.type) || '—',
            p3: matchMedia('(color-gamut: p3)').matches, hdr: matchMedia('(dynamic-range: high)').matches,
            touch: nav.maxTouchPoints || 0, refresh: null
        };
        d.display.refresh = await this._measureFps();
        d.media = { cameras: null, mics: null, speakers: null };
        try { if (nav.mediaDevices && nav.mediaDevices.enumerateDevices) { const l = await nav.mediaDevices.enumerateDevices(); d.media = { cameras: l.filter(x => x.kind === 'videoinput').length, mics: l.filter(x => x.kind === 'audioinput').length, speakers: l.filter(x => x.kind === 'audiooutput').length }; } } catch (e) {}
        try { d.gamepads = (nav.getGamepads ? Array.from(nav.getGamepads()).filter(Boolean).length : null); } catch (e) { d.gamepads = null; }
        const has = (o, k) => { try { return k in o; } catch (e) { return false; } };
        d.caps = [
            ['graphics', 'WebGL', d.gpu.webgl], ['graphics', 'WebGL 2', d.gpu.webgl2], ['graphics', 'WebGPU', d.gpu.webgpu], ['graphics', 'OffscreenCanvas', typeof OffscreenCanvas !== 'undefined'],
            ['compute', 'WebAssembly', typeof WebAssembly !== 'undefined'], ['compute', 'SharedArrayBuffer', typeof SharedArrayBuffer !== 'undefined'], ['compute', 'Web Workers', typeof Worker !== 'undefined'], ['compute', 'Service Worker', has(nav, 'serviceWorker')],
            ['storage', 'IndexedDB', typeof indexedDB !== 'undefined'], ['storage', 'Cache API', typeof caches !== 'undefined'], ['storage', 'File System Access', typeof window.showSaveFilePicker === 'function'], ['storage', 'OPFS', !!(nav.storage && nav.storage.getDirectory)],
            ['network', 'WebRTC', typeof RTCPeerConnection !== 'undefined'], ['network', 'WebSocket', typeof WebSocket !== 'undefined'], ['network', 'BroadcastChannel', typeof BroadcastChannel !== 'undefined'], ['network', 'Network Information', !!(nav.connection)],
            ['media', 'Kamera/Mikrofon (getUserMedia)', !!(nav.mediaDevices && nav.mediaDevices.getUserMedia)], ['media', 'Ekran Yakalama', !!(nav.mediaDevices && nav.mediaDevices.getDisplayMedia)], ['media', 'Web Audio', typeof (window.AudioContext || window.webkitAudioContext) !== 'undefined'], ['media', 'Konuşma Sentezi', 'speechSynthesis' in window], ['media', 'Konuşma Tanıma', 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window], ['media', 'BarcodeDetector (QR)', 'BarcodeDetector' in window],
            ['device', 'Battery API', has(nav, 'getBattery')], ['device', 'Web Bluetooth', has(nav, 'bluetooth')], ['device', 'WebUSB', has(nav, 'usb')], ['device', 'Web Serial', has(nav, 'serial')], ['device', 'WebHID', has(nav, 'hid')], ['device', 'Web MIDI', has(nav, 'requestMIDIAccess')], ['device', 'Gamepad API', has(nav, 'getGamepads')], ['device', 'Titreşim', has(nav, 'vibrate')], ['device', 'Geolocation', has(nav, 'geolocation')], ['device', 'Sensörler (DeviceMotion)', 'DeviceMotionEvent' in window],
            ['system', 'Bildirimler', 'Notification' in window], ['system', 'Pano (Clipboard)', !!(nav.clipboard)], ['system', 'Tam Ekran', !!document.documentElement.requestFullscreen], ['system', 'Wake Lock', has(nav, 'wakeLock')], ['system', 'Paylaşım (Web Share)', has(nav, 'share')], ['system', 'Kalıcı Depolama', !!(nav.storage && nav.storage.persist)]
        ];
        d.at = Date.now();
        this._data = d;
        return d;
    },

    _row: function(k, v, approx) { return `<div class="dc-row"><span>${LiteUI.esc(k)}</span><b>${approx ? '≈ ' : ''}${LiteUI.esc(v)}</b></div>`; },
    _card: function(icon, title, rows, badge) {
        return `<div class="dc-card"><div class="dc-h"><span>${icon}</span> ${LiteUI.esc(title)} ${badge ? `<i class="dc-badge">${LiteUI.esc(badge)}</i>` : ''}</div>${rows}</div>`;
    },
    _na: function() { return tl('l.device_center.unavailable'); },

    render: async function(body, refresh) {
        if (!this._data || refresh) {
            body.innerHTML = `<div class="lite-app"><div class="lite-empty">⏳ ${tl('l.device_center.scanning_device')}</div></div>`;
            await this.collect();
        }
        const d = this._data, E = LiteUI.esc, na = this._na(), R = (k, v, a) => this._row(k, v, a);
        if (this.Per) this.Per.stop(false);
        const tab = this._tab;
        const T = (id, label) => `<div class="lite-tab ${tab === id ? 'active' : ''}" onclick="DeviceCenter._tab='${id}';DeviceCenter.render((DeviceCenter._host||LiteApps.body('devicecenter')))">${label}</div>`;
        let html = `<div class="lite-app"><div class="lite-tabs">
            ${T('overview', '🔌 ' + tl('l.device_center.overview'))}${T('caps', '✅ ' + tl('l.device_center.capabilities'))}${T('virtual', '🖥️ ' + tl('l.device_center.berkeos_virtual_hardware'))}${T('per', '🎮 ' + tl('l.device_center.peripherals'))}
            <div style="flex:1"></div><button class="lite-btn small" style="align-self:center" onclick="DeviceCenter.render((DeviceCenter._host||LiteApps.body('devicecenter')), true)">⟳ ${tl('l.calculator.refresh')}</button>
            <button class="lite-btn small" style="align-self:center;margin-left:6px" onclick="DeviceCenter.copyReport()">📋 ${tl('l.device_center.copy_report')}</button></div><div class="lite-scroll">`;

        if (tab === 'overview') {
            const gb = (b) => (b / 1073741824).toFixed(1) + ' GB';
            html += `<div class="dc-note">${tl('l.device_center.these_are_the_real_device_values_rep')}</div><div class="dc-grid">`;
            html += this._card('🧠', 'CPU', R(tl('l.device_center.logical_cores'), d.cpu.cores || na) + R(tl('l.device_center.platform'), d.cpu.platform) + R(tl('l.device_center.architecture'), (d.cpu.arch ? d.cpu.arch + (d.cpu.bitness ? '-' + d.cpu.bitness : '') : na)));
            html += this._card('🧮', 'RAM', R(tl('l.device_center.device_memory'), d.ram.deviceMemory ? '≥ ' + d.ram.deviceMemory + ' GB' : na, true) + R(tl('l.device_center.browser_heap_limit'), d.ram.heapLimit ? gb(d.ram.heapLimit) : na) + R(tl('l.device_center.used_js'), d.ram.heapUsed ? LiteUI.fmtSize(d.ram.heapUsed) : na));
            html += this._card('🎮', 'GPU', R(tl('l.device_center.renderer'), d.gpu.renderer || tl('l.device_center.hidden')) + R('WebGL / WebGL2 / WebGPU', [d.gpu.webgl, d.gpu.webgl2, d.gpu.webgpu].map(x => x ? '✓' : '✗').join(' / ')));
            html += this._card('💾', tl('l.device_center.storage'), R(tl('l.device_center.browser_quota'), d.storage.quota ? gb(d.storage.quota) : na, true) + R(tl('l.device_center.berkeos_usage'), d.storage.usage != null ? LiteUI.fmtSize(d.storage.usage) : na) + R('localStorage', LiteUI.fmtSize(d.storage.lsBytes)) + R(tl('l.device_center.persistent'), d.storage.persisted == null ? na : (d.storage.persisted ? '✓' : '✗')));
            html += this._card('🌐', tl('l.device_center.network'), R(tl('l.device_center.status'), d.network.online ? '✓ Online' : '✗ Offline') + R(tl('l.berkestudio.type'), d.network.effectiveType || na) + R(tl('l.device_center.downlink'), d.network.downlink != null ? d.network.downlink + ' Mbps' : na, true) + R('RTT', d.network.rtt != null ? d.network.rtt + ' ms' : na, true));
            html += this._card('🔋', tl('l.device_center.battery'), d.battery ? R(tl('l.device_center.level'), d.battery.level + '%') + R(tl('l.device_center.charging'), d.battery.charging ? '⚡ ' + tl('l.device_center.yes') : tl('l.device_center.no')) : R('', tl('l.device_center.no_battery_info_from_this_device_bro')));
            html += this._card('🖥️', tl('l.device_center.display'), R(tl('l.berkestudio.resolution'), d.display.screen) + R('Viewport', d.display.viewport) + R('DPR', d.display.dpr) + R(tl('l.device_center.refresh_measured'), d.display.refresh + ' Hz', true) + R(tl('l.device_center.color_depth'), d.display.colorDepth + ' bit') + R('P3 / HDR', (d.display.p3 ? '✓' : '✗') + ' / ' + (d.display.hdr ? '✓' : '✗')) + R(tl('l.device_center.touch'), d.display.touch ? d.display.touch + ' ' + tl('l.device_center.points') : '✗'));
            html += this._card('🎧', tl('l.device_center.media_devices'), R(tl('l.device_center.cameras'), d.media.cameras == null ? na : d.media.cameras) + R(tl('l.device_center.microphones'), d.media.mics == null ? na : d.media.mics) + R(tl('l.device_center.speakers'), d.media.speakers == null ? na : d.media.speakers) + R('Gamepad', d.gamepads == null ? na : d.gamepads));
            html += '</div>';
        } else if (tab === 'caps') {
            const groups = { graphics: tl('l.device_center.graphics'), compute: tl('l.device_center.compute'), storage: tl('l.device_center.storage'), network: tl('l.device_center.network'), media: tl('l.berkestudio.media'), device: tl('l.device_center.device'), system: tl('l.device_center.system') };
            const ok = d.caps.filter(c => c[2]).length;
            html += `<div class="dc-note">${ok} / ${d.caps.length} ${tl('l.device_center.features_are_supported_on_this_devic')}</div>`;
            Object.keys(groups).forEach(g => {
                html += `<div class="lite-h">${E(groups[g])}</div><div>` + d.caps.filter(c => c[0] === g).map(c => `<span class="lite-chip" style="${c[2] ? 'color:#6be3a4' : 'color:#ff8a8a;opacity:.8'}">${c[2] ? '✓' : '✗'} ${E(c[1])}</span>`).join('') + '</div>';
            });
        } else if (tab === 'per') {
            html += '<div id="dc-per"></div>';
        } else {
            const h = hardware;
            html += `<div class="dc-note">${tl('l.device_center.the_virtual_hardware_berkeos_simulat')}</div><div class="dc-grid">`;
            html += this._card('🧠', 'CPU', R('Model', h.cpu.model) + R(tl('l.device_center.cores'), h.cpu.cores) + R(tl('l.device_center.speed'), h.cpu.speed), tl('l.device_center.virtual'));
            html += this._card('🧮', 'RAM', R(tl('l.device_center.total'), h.ram.total + ' GB ' + h.ram.speed) + R(tl('l.device_center.used'), h.ram.used + ' GB'), tl('l.device_center.virtual'));
            html += this._card('🎮', 'GPU', R('Model', h.gpu.model) + R('VRAM', h.gpu.vram + ' GB'), tl('l.device_center.virtual'));
            html += this._card('💾', tl('l.device_center.storage'), R(tl('l.device_center.total'), h.storage.total + ' GB ' + h.storage.type) + R(tl('l.device_center.used'), h.storage.used + ' GB'), tl('l.device_center.virtual'));
            html += this._card('🌐', tl('l.device_center.network'), R('IP', h.network.ip) + R(tl('l.device_center.status'), h.network.status), tl('l.device_center.virtual'));
            html += this._card('🔋', tl('l.device_center.battery'), R(tl('l.device_center.level'), h.battery.level + '%') + R(tl('l.device_center.charging'), h.battery.charging ? '⚡' : '—'), tl('l.device_center.virtual'));
            html += '</div>';
        }
        html += '</div></div>';
        body.innerHTML = html;
        if (tab === 'per') {
            const host = body.querySelector('#dc-per');
            const go = () => { if (host && host.isConnected && this._tab === 'per') this.Per.mount(host); };
            if (this.Per) go();
            else {
                host.innerHTML = '<div class="lite-empty">⏳ ' + tl('l.device_center.loading') + '</div>';
                const ld = (typeof loadLazyScript === 'function') ? loadLazyScript('js/apps/device-peripherals.js') : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'js/apps/device-peripherals.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
                ld.then(go).catch(() => { if (host.isConnected) host.innerHTML = '<div class="dcp-warn">⚠️ ' + tl('l.device_center.module_failed_to_load') + '</div>'; });
            }
        }
    },

    copyReport: function() {
        if (!this._data) return;
        const d = this._data;
        const rep = { report: 'BerkeOS Device Center', at: new Date(d.at).toISOString(), cpu: d.cpu, ram: d.ram, gpu: d.gpu, storage: d.storage, network: d.network, battery: d.battery, display: d.display, media: d.media, supported: d.caps.filter(c => c[2]).map(c => c[1]), unsupported: d.caps.filter(c => !c[2]).map(c => c[1]) };
        const txt = JSON.stringify(rep, null, 2);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
            () => LiteUI.notify('🔌', tl('l.device_center.report_copied_to_clipboard'), '🔌', true),
            () => LiteUI.notify('🔌', tl('l.device_center.clipboard_unavailable'), '⚠️', true));
    }
};
window.DeviceCenter = DeviceCenter;
LiteApps.register('devicecenter', { setup: (win, body) => { DeviceCenter._data = null; DeviceCenter.render(body); }, teardown: () => { if (DeviceCenter.Per) DeviceCenter.Per.stop(true); } });
