
DeviceCenter.Per = {
    sub: 'gamepad', host: null, _raf: null, _gpSig: '', _wired: false,
    _ser: { ports: [], cur: null, log: '', baud: 115200, eol: '\n' },
    _bt: { devices: [] },
    _usb: { devices: [], busy: false },
    _p2p: { peer: null, code: '', conns: [], log: [], name: '', share: false, status: '', loading: false },
    PEER_URL: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js',
    VENDORS: { 0x046d: 'Logitech', 0x045e: 'Microsoft', 0x05ac: 'Apple', 0x0bda: 'Realtek', 0x8087: 'Intel', 0x1d6b: 'Linux Foundation', 0x0781: 'SanDisk', 0x04e8: 'Samsung', 0x054c: 'Sony', 0x2341: 'Arduino', 0x1a86: 'QinHeng (CH340)', 0x10c4: 'Silicon Labs', 0x0403: 'FTDI', 0x2e8a: 'Raspberry Pi', 0x18d1: 'Google', 0x0951: 'Kingston' },

    _E: function (s) { return LiteUI.esc(s); },
    _hex: function (n) { return '0x' + (n >>> 0).toString(16).padStart(4, '0'); },
    _vendor: function (id) { return this.VENDORS[id] ? this.VENDORS[id] + ' (' + this._hex(id) + ')' : this._hex(id); },
    _secure: function () { return window.isSecureContext !== false; },
    _supported: function (k) { try { return k in navigator && !!navigator[k]; } catch (e) { return false; } },
    _alive: function () { if (this.host && !this.host.isConnected) { this.stop(true); return false; } return true; },
    _el: function (s) { return this.host ? this.host.querySelector(s) : null; },
    _note: function (msg, icon) { LiteUI.notify('🔌', msg, icon || 'ℹ️', true); },
    _err: function (e) { return (e && (e.message || e.name)) ? String(e.message || e.name) : String(e); },

    mount: function (el) {
        this._stopGamepad();
        this.host = el;
        el.onclick = (e) => { const b = e.target.closest('[data-pa]'); if (b && !b.disabled) this.act(b.dataset.pa, b.dataset.i); };
        el.onchange = (e) => { const t = e.target; if (t.dataset && t.dataset.pc) this.change(t.dataset.pc, t.value, t); };
        el.onkeydown = (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.pk) { e.preventDefault(); this.act(e.target.dataset.pk); } };
        if (!this._wired) {
            this._wired = true;
            window.addEventListener('gamepadconnected', this._gpEvt = () => { this._gpSig = ''; });
            window.addEventListener('gamepaddisconnected', this._gpEvt);
            try { if (navigator.serial) { navigator.serial.addEventListener('connect', this._serEvt = () => this._serRefresh()); navigator.serial.addEventListener('disconnect', this._serEvt); } } catch (e) {}
            try { if (navigator.usb) { navigator.usb.addEventListener('connect', this._usbEvt = () => this._usbRefresh()); navigator.usb.addEventListener('disconnect', this._usbEvt); } } catch (e) {}
        }
        this.render();
    },
    stop: function (full) {
        this._stopGamepad();
        if (!full) return;
        this._serDisconnect(true);
        this._bt.devices.forEach(d => { try { if (d.dev.gatt && d.dev.gatt.connected) d.dev.gatt.disconnect(); } catch (e) {} });
        this._usb.devices.forEach(d => { try { if (d.opened) d.close(); } catch (e) {} });
        this._p2pClose();
        if (this._wired) {
            window.removeEventListener('gamepadconnected', this._gpEvt); window.removeEventListener('gamepaddisconnected', this._gpEvt);
            try { if (navigator.serial) { navigator.serial.removeEventListener('connect', this._serEvt); navigator.serial.removeEventListener('disconnect', this._serEvt); } } catch (e) {}
            try { if (navigator.usb) { navigator.usb.removeEventListener('connect', this._usbEvt); navigator.usb.removeEventListener('disconnect', this._usbEvt); } } catch (e) {}
            this._wired = false;
        }
        this.host = null;
    },

    render: function () {
        const el = this.host; if (!el) return;
        this._stopGamepad();
        const E = this._E, s = this.sub;
        const tabs = [['gamepad', '🎮', 'Gamepad'], ['serial', '🔗', 'Serial'], ['bluetooth', '🔷', 'Bluetooth'], ['usb', '🔌', 'USB'], ['p2p', '🌐', 'P2P']];
        el.innerHTML = `<div class="dcp-tabs">${tabs.map(t => `<button class="dcp-tab ${s === t[0] ? 'on' : ''}" data-pa="sub" data-i="${t[0]}">${t[1]} ${t[2]}</button>`).join('')}</div><div id="dcp-body" class="dcp-body"></div>`;
        const draw = { gamepad: 'drawGamepad', serial: 'drawSerial', bluetooth: 'drawBluetooth', usb: 'drawUsb', p2p: 'drawP2p' }[s];
        this[draw]();
    },
    _body: function () { return this._el('#dcp-body'); },
    _unsupported: function (name, extra) {
        const E = this._E;
        return `<div class="dcp-warn">⚠️ ${E(name)} ${E(tl('l.device_peripherals.is_not_supported_in_this_browser'))} ${E(tl('l.device_peripherals.use_chrome_edge_or_opera_desktop_and'))}${extra || ''}</div>`;
    },
    _insecure: function () {
        return `<div class="dcp-warn">🔒 ${this._E(tl('l.device_peripherals.this_api_only_works_over_https_or_lo'))}</div>`;
    },

    act: function (a, i) {
        switch (a) {
            case 'sub': this.sub = i; this.render(); break;
            case 'gp-rumble': this._rumble(+i); break;
            case 'ser-add': this._serAdd(); break;
            case 'ser-connect': this._serConnect(+i); break;
            case 'ser-disconnect': this._serDisconnect(); break;
            case 'ser-forget': this._serForget(+i); break;
            case 'ser-send': this._serSend(); break;
            case 'ser-clear': this._ser.log = ''; { const t = this._el('#dcp-term'); if (t) t.textContent = ''; } break;
            case 'bt-scan': this._btScan(); break;
            case 'bt-connect': this._btConnect(+i); break;
            case 'bt-disconnect': { const d = this._bt.devices[+i]; try { if (d && d.dev.gatt.connected) d.dev.gatt.disconnect(); } catch (e) {} this.drawBluetooth(); break; }
            case 'bt-forget': this._btForget(+i); break;
            case 'usb-add': this._usbAdd(); break;
            case 'usb-open': this._usbToggle(+i); break;
            case 'usb-forget': this._usbForget(+i); break;
            case 'p2p-create': this._p2pCreate(); break;
            case 'p2p-join': this._p2pJoin(); break;
            case 'p2p-send': this._p2pSend(); break;
            case 'p2p-ping': this._p2pPing(+i); break;
            case 'p2p-info': this._p2pSendInfo(+i); break;
            case 'p2p-close': this._p2pClose(); this.drawP2p(); break;
            case 'p2p-copy': if (navigator.clipboard && this._p2p.code) navigator.clipboard.writeText(this._p2p.code).then(() => this._note(tl('l.device_peripherals.code_copied'), '📋'), () => {}); break;
            case 'goto-p2p': this.sub = 'p2p'; this.render(); break;
        }
    },
    change: function (k, v, el) {
        if (k === 'baud') this._ser.baud = +v;
        else if (k === 'eol') this._ser.eol = v === 'lf' ? '\n' : v === 'crlf' ? '\r\n' : v === 'cr' ? '\r' : '';
        else if (k === 'p2pshare') this._p2p.share = !!el.checked;
        else if (k === 'p2pname') this._p2p.name = String(v).slice(0, 24);
    },

    drawGamepad: function () {
        const E = this._E, b = this._body();
        b.innerHTML = `<div class="dc-note">${E(tl('l.device_peripherals.connected_controllers_are_monitored'))}</div><div id="dcp-gp"></div>`;
        if (!this._supported('getGamepads')) { b.insertAdjacentHTML('afterbegin', this._unsupported('Gamepad API')); return; }
        this._gpSig = '';
        const loop = () => {
            this._raf = requestAnimationFrame(loop);
            if (document.hidden) return;
            this._gpFrame();
        };
        loop();
    },
    _stopGamepad: function () { if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; } },
    _pads: function () { try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean); } catch (e) { return []; } },
    _gpFrame: function () {
        const box = this._el('#dcp-gp'); if (!box) { this._stopGamepad(); return; }
        const pads = this._pads(), E = this._E;
        const sig = pads.map(p => p.index + '|' + p.id + '|' + p.buttons.length + '|' + p.axes.length).join(';');
        if (sig !== this._gpSig) {
            this._gpSig = sig;
            if (!pads.length) { box.innerHTML = `<div class="lite-empty">🎮 ${E(tl('l.device_peripherals.no_controller_detected_press_any_but'))}</div>`; return; }
            box.innerHTML = pads.map(p => {
                const canRumble = !!(p.vibrationActuator || (p.hapticActuators && p.hapticActuators.length));
                return `<div class="dcp-card" data-pad="${p.index}">
                    <div class="dcp-h">🎮 ${E(p.id)}</div>
                    <div class="dcp-sub">#${p.index} · ${E(tl('l.device_peripherals.mapping'))}: ${E(p.mapping || tl('l.device_peripherals.non_standard'))} · ${p.buttons.length} ${E(tl('l.device_peripherals.buttons'))} · ${p.axes.length} ${E(tl('l.device_peripherals.axes'))}</div>
                    <div class="dcp-btns">${p.buttons.map((_, i) => `<span class="dcp-gb" data-b="${i}">${i}</span>`).join('')}</div>
                    <div class="dcp-axes">${p.axes.map((_, i) => `<div class="dcp-ax" title="${E(tl('l.device_peripherals.axis'))} ${i}"><i data-x="${i}"></i><em>${i}</em></div>`).join('')}</div>
                    <button class="lite-btn small" data-pa="gp-rumble" data-i="${p.index}" ${canRumble ? '' : 'disabled'}>📳 ${E(canRumble ? tl('l.device_peripherals.rumble_test') : tl('l.device_peripherals.no_rumble'))}</button>
                </div>`;
            }).join('');
        }
        pads.forEach(p => {
            const card = box.querySelector(`[data-pad="${p.index}"]`); if (!card) return;
            card.querySelectorAll('.dcp-gb').forEach(el => { const v = p.buttons[+el.dataset.b]; if (!v) return; el.classList.toggle('on', !!v.pressed); el.style.setProperty('--v', (v.value || 0).toFixed(2)); });
            card.querySelectorAll('.dcp-ax i').forEach(el => { const v = p.axes[+el.dataset.x] || 0; el.style.left = (50 + v * 50) + '%'; });
        });
    },
    _rumble: function (idx) {
        const p = this._pads().find(x => x.index === idx); if (!p) return;
        try {
            if (p.vibrationActuator && p.vibrationActuator.playEffect) { p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: 450, weakMagnitude: 0.8, strongMagnitude: 1 }); return; }
            if (p.hapticActuators && p.hapticActuators[0] && p.hapticActuators[0].pulse) p.hapticActuators[0].pulse(1, 450);
        } catch (e) { this._note(this._err(e), '⚠️'); }
    },

    drawSerial: async function () {
        const b = this._body(), E = this._E;
        if (!this._supported('serial')) { b.innerHTML = this._unsupported('Web Serial'); return; }
        if (!this._secure()) { b.innerHTML = this._insecure(); return; }
        await this._serRefresh(true);
        const S = this._ser, open = !!(S.cur && S.cur.open);
        const baud = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
        b.innerHTML = `<div class="dcp-bar"><button class="lite-btn primary" data-pa="ser-add">＋ ${E(tl('l.device_peripherals.choose_port'))}</button>
            <label class="dcp-lbl">Baud <select class="lite-select" data-pc="baud" ${open ? 'disabled' : ''}>${baud.map(x => `<option ${x === S.baud ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
            <div id="dcp-serlist">${this._serListHtml()}</div>
            <div class="lite-h">${E(tl('l.device_peripherals.terminal'))}</div>
            <pre id="dcp-term" class="dcp-term">${E(S.log)}</pre>
            <div class="dcp-bar"><input class="lite-input" id="dcp-tx" data-pk="ser-send" placeholder="${E(tl('l.device_peripherals.text_to_send'))}" style="flex:1;min-width:120px" ${open ? '' : 'disabled'}>
            <select class="lite-select" data-pc="eol"><option value="lf">\\n</option><option value="crlf">\\r\\n</option><option value="cr">\\r</option><option value="none">${E(tl('l.device_peripherals.none'))}</option></select>
            <button class="lite-btn" data-pa="ser-send" ${open ? '' : 'disabled'}>${E(tl('l.berkestudio.send'))}</button><button class="lite-btn" data-pa="ser-clear">${E(tl('l.device_peripherals.clear'))}</button></div>`;
        const t = this._el('#dcp-term'); if (t) t.scrollTop = t.scrollHeight;
    },
    _serRefresh: async function (silent) {
        try { this._ser.ports = await navigator.serial.getPorts(); } catch (e) { this._ser.ports = []; }
        if (!silent && this.sub === 'serial') { const l = this._el('#dcp-serlist'); if (l) l.innerHTML = this._serListHtml(); }
    },
    _serListHtml: function () {
        const E = this._E, S = this._ser;
        if (!S.ports.length) return `<div class="lite-empty">${E(tl('l.device_peripherals.no_granted_serial_ports_add_one_via'))}</div>`;
        return S.ports.map((p, i) => {
            const inf = p.getInfo ? p.getInfo() : {}, isCur = S.cur && S.cur.port === p, open = isCur && S.cur.open;
            const name = inf.usbVendorId != null ? this._vendor(inf.usbVendorId) + (inf.usbProductId != null ? ' · ' + this._hex(inf.usbProductId) : '') : tl('l.device_peripherals.serial_port_non_usb_unknown');
            return `<div class="lite-row"><div style="flex:1"><div>🔗 ${E(name)} ${open ? `<span class="dcp-ok">● ${E(tl('l.device_peripherals.connected_4'))} @ ${S.cur.baud}</span>` : ''}</div><div class="s">#${i + 1}</div></div>
                ${open ? `<button class="lite-btn small" data-pa="ser-disconnect">${E(tl('l.airdrop.disconnect'))}</button>` : `<button class="lite-btn small primary" data-pa="ser-connect" data-i="${i}">${E(tl('l.airdrop.connect'))}</button>`}
                <button class="lite-btn small danger" data-pa="ser-forget" data-i="${i}" ${open ? 'disabled' : ''}>${E(tl('l.device_peripherals.forget'))}</button></div>`;
        }).join('');
    },
    _serAdd: async function () {
        try { await navigator.serial.requestPort(); await this._serRefresh(); }
        catch (e) { if (e && e.name !== 'NotFoundError') this._note(this._err(e), '⚠️'); }
    },
    _serLog: function (txt) {
        if (!this._alive()) return;
        const S = this._ser; S.log = (S.log + txt).slice(-20000);
        const t = this._el('#dcp-term'); if (t) { t.textContent = S.log; t.scrollTop = t.scrollHeight; }
    },
    _serConnect: async function (i) {
        const S = this._ser, port = S.ports[i]; if (!port || (S.cur && S.cur.open)) return;
        try {
            await port.open({ baudRate: S.baud });
            S.cur = { port, open: true, keep: true, baud: S.baud, reader: null };
            this._serLog('— ' + tl('l.device_peripherals.connected_3') + ' @ ' + S.baud + ' —\n');
            this._serRead(S.cur);
            if (this.sub === 'serial') this.drawSerial();
        } catch (e) { this._note(this._err(e), '⚠️'); }
    },
    _serRead: async function (cur) {
        const dec = new TextDecoder();
        try {
            while (cur.keep && cur.port.readable) {
                const reader = cur.port.readable.getReader(); cur.reader = reader;
                try {
                    for (;;) { const r = await reader.read(); if (r.done) break; if (r.value) this._serLog(dec.decode(r.value, { stream: true })); }
                } catch (e) { this._serLog('\n⚠ ' + this._err(e) + '\n'); }
                finally { try { reader.releaseLock(); } catch (e) {} }
            }
        } finally { cur.reader = null; }
    },
    _serDisconnect: async function (silent) {
        const S = this._ser, cur = S.cur; if (!cur) return;
        cur.keep = false;
        try { if (cur.reader) await cur.reader.cancel(); } catch (e) {}
        try { await cur.port.close(); } catch (e) {}
        cur.open = false; S.cur = null;
        if (!silent) { this._serLog('\n— ' + tl('l.device_peripherals.disconnected') + ' —\n'); if (this.sub === 'serial') this.drawSerial(); }
    },
    _serForget: async function (i) {
        const p = this._ser.ports[i]; if (!p) return;
        try { if (p.forget) await p.forget(); else this._note(tl('l.device_peripherals.this_browser_does_not_support_forget')); } catch (e) { this._note(this._err(e), '⚠️'); }
        await this._serRefresh();
    },
    _serSend: async function () {
        const S = this._ser, inp = this._el('#dcp-tx'); if (!S.cur || !S.cur.open || !inp || !inp.value) return;
        try {
            const w = S.cur.port.writable.getWriter();
            try { await w.write(new TextEncoder().encode(inp.value + S.eol)); } finally { w.releaseLock(); }
            this._serLog('› ' + inp.value + '\n'); inp.value = '';
        } catch (e) { this._note(this._err(e), '⚠️'); }
    },

    drawBluetooth: async function () {
        const b = this._body(), E = this._E;
        if (!this._supported('bluetooth')) {
            b.innerHTML = this._unsupported('Web Bluetooth', `<div style="margin-top:10px"><b>${E(tl('l.device_peripherals.fallback'))}</b> ${E(tl('l.device_peripherals.without_bluetooth_you_can_pair_two_b'))}<br><button class="lite-btn primary" style="margin-top:8px" data-pa="goto-p2p">🌐 ${E(tl('l.device_peripherals.go_to_p2p_pairing'))}</button></div>`);
            return;
        }
        if (!this._secure()) { b.innerHTML = this._insecure(); return; }
        try { if (navigator.bluetooth.getDevices) { const g = await navigator.bluetooth.getDevices(); g.forEach(dev => this._btAdd(dev)); } } catch (e) {}
        b.innerHTML = `<div class="dc-note">${E(tl('l.device_peripherals.browsers_do_not_let_sites_list_every'))}</div>
            <div class="dcp-bar"><button class="lite-btn primary" data-pa="bt-scan">🔎 ${E(tl('l.device_peripherals.scan'))}</button></div><div id="dcp-btlist">${this._btListHtml()}</div>`;
    },
    _btAdd: function (dev) {
        let e = this._bt.devices.find(x => x.dev.id === dev.id);
        if (!e) {
            e = { dev, info: {}, services: [], busy: false };
            dev.addEventListener('gattserverdisconnected', () => { if (this.sub === 'bluetooth') this._btRedraw(); });
            this._bt.devices.push(e);
        }
        return e;
    },
    _btRedraw: function () { const l = this._el('#dcp-btlist'); if (l) l.innerHTML = this._btListHtml(); },
    _btListHtml: function () {
        const E = this._E;
        if (!this._bt.devices.length) return `<div class="lite-empty">${E(tl('l.device_peripherals.no_devices_yet'))}</div>`;
        return this._bt.devices.map((e, i) => {
            const on = !!(e.dev.gatt && e.dev.gatt.connected), inf = e.info;
            const rows = [inf.battery != null ? '🔋 ' + inf.battery + '%' : '', inf.maker ? E(tl('l.device_peripherals.maker')) + ': ' + E(inf.maker) : '', inf.model ? E(tl('l.device_peripherals.model')) + ': ' + E(inf.model) : ''].filter(Boolean);
            return `<div class="lite-row" style="align-items:flex-start"><div style="flex:1;min-width:0"><div>🔷 ${E(e.dev.name || tl('l.device_peripherals.unnamed_device'))} ${on ? `<span class="dcp-ok">● GATT</span>` : ''}</div>
                <div class="s" style="word-break:break-all">ID: ${E(String(e.dev.id).slice(0, 24))}${String(e.dev.id).length > 24 ? '…' : ''}</div>
                ${rows.length ? `<div class="s">${rows.join(' · ')}</div>` : ''}
                ${e.services.length ? `<div class="s">${E(tl('l.device_peripherals.services'))}: ${e.services.map(u => `<span class="lite-chip">${E(u)}</span>`).join('')}</div>` : ''}
                ${e.err ? `<div class="s" style="color:#ff8a8a">${E(e.err)}</div>` : ''}</div>
                ${on ? `<button class="lite-btn small" data-pa="bt-disconnect" data-i="${i}">${E(tl('l.device_peripherals.disconnect'))}</button>` : `<button class="lite-btn small primary" data-pa="bt-connect" data-i="${i}" ${e.busy ? 'disabled' : ''}>${E(e.busy ? '…' : tl('l.device_peripherals.connect_read'))}</button>`}
                <button class="lite-btn small danger" data-pa="bt-forget" data-i="${i}">${E(tl('l.berkestudio.remove_3'))}</button></div>`;
        }).join('');
    },
    _btScan: async function () {
        try {
            const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['battery_service', 'device_information', 'generic_access'] });
            this._btAdd(dev); this._btRedraw();
        } catch (e) { if (e && e.name !== 'NotFoundError') this._note(this._err(e), '⚠️'); }
    },
    _btConnect: async function (i) {
        const e = this._bt.devices[i]; if (!e || e.busy) return;
        e.busy = true; e.err = ''; this._btRedraw();
        try {
            const server = await e.dev.gatt.connect();
            const dec = new TextDecoder();
            const rd = async (svc, ch) => { try { const s = await server.getPrimaryService(svc); const c = await s.getCharacteristic(ch); return await c.readValue(); } catch (er) { return null; } };
            const bat = await rd('battery_service', 'battery_level'); e.info.battery = bat ? bat.getUint8(0) : null;
            const mk = await rd('device_information', 'manufacturer_name_string'); e.info.maker = mk ? dec.decode(mk) : '';
            const md = await rd('device_information', 'model_number_string'); e.info.model = md ? dec.decode(md) : '';
            try { const sv = await server.getPrimaryServices(); e.services = sv.map(s => s.uuid.length > 8 && s.uuid.endsWith('-0000-1000-8000-00805f9b34fb') ? '0x' + s.uuid.slice(4, 8) : s.uuid); } catch (er) { e.services = []; }
        } catch (er) { e.err = this._err(er); }
        e.busy = false; this._btRedraw();
    },
    _btForget: async function (i) {
        const e = this._bt.devices[i]; if (!e) return;
        try { if (e.dev.gatt && e.dev.gatt.connected) e.dev.gatt.disconnect(); if (e.dev.forget) await e.dev.forget(); } catch (er) {}
        this._bt.devices.splice(i, 1); this._btRedraw();
    },

    drawUsb: async function () {
        const b = this._body(), E = this._E;
        if (!this._supported('usb')) { b.innerHTML = this._unsupported('WebUSB'); return; }
        if (!this._secure()) { b.innerHTML = this._insecure(); return; }
        b.innerHTML = `<div class="dc-note">${E(tl('l.device_peripherals.webusb_only_shows_devices_you_grante'))}</div>
            <div class="dcp-bar"><button class="lite-btn primary" data-pa="usb-add">＋ ${E(tl('l.device_peripherals.add_usb_device'))}</button></div><div id="dcp-usblist"></div>`;
        await this._usbRefresh();
    },
    _usbRefresh: async function () {
        try { this._usb.devices = await navigator.usb.getDevices(); } catch (e) { this._usb.devices = []; }
        const l = this._el('#dcp-usblist'); if (l && this.sub === 'usb') l.innerHTML = this._usbListHtml();
    },
    _usbListHtml: function () {
        const E = this._E, D = this._usb.devices;
        if (!D.length) return `<div class="lite-empty">${E(tl('l.device_peripherals.no_granted_usb_devices'))}</div>`;
        return D.map((d, i) => `<div class="lite-row" style="align-items:flex-start"><div style="flex:1;min-width:0"><div>🔌 ${E(d.productName || tl('l.device_peripherals.unnamed_usb_device'))} ${d.opened ? `<span class="dcp-ok">● ${E(tl('l.device_peripherals.open'))}</span>` : ''}</div>
            <div class="s">${E(d.manufacturerName || this._vendor(d.vendorId))} · VID ${this._hex(d.vendorId)} · PID ${this._hex(d.productId)}</div>
            <div class="s">USB ${d.usbVersionMajor}.${d.usbVersionMinor} · ${E(tl('l.device_peripherals.class'))} ${this._hex(d.deviceClass).slice(2)}${d.serialNumber ? ' · S/N ' + E(d.serialNumber) : ''}</div></div>
            <button class="lite-btn small" data-pa="usb-open" data-i="${i}">${E(d.opened ? tl('l.airdrop.close') : tl('l.berke_dw.open'))}</button>
            <button class="lite-btn small danger" data-pa="usb-forget" data-i="${i}">${E(tl('l.device_peripherals.forget'))}</button></div>`).join('');
    },
    _usbAdd: async function () {
        try { await navigator.usb.requestDevice({ filters: [] }); await this._usbRefresh(); }
        catch (e) { if (e && e.name !== 'NotFoundError') this._note(this._err(e), '⚠️'); }
    },
    _usbToggle: async function (i) {
        const d = this._usb.devices[i]; if (!d) return;
        try { if (d.opened) await d.close(); else await d.open(); } catch (e) { this._note(this._err(e), '⚠️'); }
        await this._usbRefresh();
    },
    _usbForget: async function (i) {
        const d = this._usb.devices[i]; if (!d) return;
        try { if (d.opened) await d.close(); if (d.forget) await d.forget(); else this._note(tl('l.device_peripherals.this_browser_does_not_support_forget')); } catch (e) { this._note(this._err(e), '⚠️'); }
        await this._usbRefresh();
    },

    _p2pLoad: function () {
        if (window.Peer) return Promise.resolve();
        if (this._p2pLoading) return this._p2pLoading;
        this._p2pLoading = new Promise((res, rej) => {
            const s = document.createElement('script'); s.src = this.PEER_URL;
            s.onload = () => res(); s.onerror = () => { this._p2pLoading = null; rej(new Error(tl('l.device_peripherals.could_not_load_peerjs_needs_internet'))); };
            document.head.appendChild(s);
        });
        return this._p2pLoading;
    },
    _p2pCode: function () { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; const r = new Uint32Array(6); crypto.getRandomValues(r); r.forEach(x => { c += a[x % a.length]; }); return c; },
    _p2pName: function () { return (this._p2p.name || '').trim() || ('BerkeOS-' + Math.random().toString(36).slice(2, 6)); },
    _p2pSummary: function () {
        const d = DeviceCenter._data || {};
        return { cores: d.cpu ? d.cpu.cores : null, platform: d.cpu ? d.cpu.platform : null, mem: d.ram ? d.ram.deviceMemory : null, screen: d.display ? d.display.screen : null, battery: d.battery ? d.battery.level : null, online: navigator.onLine };
    },
    drawP2p: function () {
        const b = this._body(), E = this._E, P = this._p2p;
        const live = !!P.peer;
        b.innerHTML = `<div class="dc-note">${E(tl('l.device_peripherals.fallback_for_browsers_without_blueto'))}</div>
            ${live ? `<div class="dcp-card"><div class="dcp-h">${P.code ? '🔑 ' + E(tl('l.device_peripherals.your_room_code')) + ': <b class="dcp-code">' + E(P.code) + '</b>' : '🔗 ' + E(tl('l.device_peripherals.connected_2'))}</div>
                <div class="dcp-sub">${E(P.status)}</div>
                <div class="dcp-bar">${P.code ? `<button class="lite-btn small" data-pa="p2p-copy">📋 ${E(tl('l.device_peripherals.copy_code'))}</button>` : ''}<button class="lite-btn small danger" data-pa="p2p-close">${E(tl('l.airdrop.close'))}</button></div></div>`
            : `<div class="dcp-bar"><input class="lite-input" data-pc="p2pname" placeholder="${E(tl('l.device_peripherals.your_name'))}" value="${E(P.name)}" maxlength="24" style="width:140px">
                <button class="lite-btn primary" data-pa="p2p-create" ${P.loading ? 'disabled' : ''}>＋ ${E(tl('l.device_peripherals.create_room'))}</button></div>
                <div class="dcp-bar"><input class="lite-input" id="dcp-code" data-pk="p2p-join" placeholder="${E(tl('l.device_peripherals.room_code'))}" maxlength="6" style="width:120px;text-transform:uppercase"><button class="lite-btn" data-pa="p2p-join" ${P.loading ? 'disabled' : ''}>${E(tl('l.airdrop.join'))}</button></div>
                ${P.status ? `<div class="dcp-sub">${E(P.status)}</div>` : ''}`}
            <label class="dcp-lbl" style="display:flex;gap:6px;margin:8px 0"><input type="checkbox" data-pc="p2pshare" ${P.share ? 'checked' : ''}> ${E(tl('l.device_peripherals.share_my_device_summary_cores_platfo'))}</label>
            <div class="lite-h">${E(tl('l.device_peripherals.paired_devices'))}</div><div id="dcp-peers">${this._p2pPeersHtml()}</div>
            <div class="lite-h">${E(tl('l.device_peripherals.messages'))}</div><div id="dcp-plog" class="dcp-term" style="white-space:pre-wrap">${this._p2pLogHtml()}</div>
            <div class="dcp-bar"><input class="lite-input" id="dcp-ptx" data-pk="p2p-send" placeholder="${E(tl('l.device_peripherals.type_a_message'))}" style="flex:1" ${P.conns.length ? '' : 'disabled'}><button class="lite-btn" data-pa="p2p-send" ${P.conns.length ? '' : 'disabled'}>${E(tl('l.berkestudio.send'))}</button></div>`;
    },
    _p2pPeersHtml: function () {
        const E = this._E, C = this._p2p.conns;
        if (!C.length) return `<div class="lite-empty">${E(tl('l.device_peripherals.no_paired_device_yet'))}</div>`;
        return C.map((c, i) => {
            const d = c.dev;
            return `<div class="lite-row" style="align-items:flex-start"><div style="flex:1;min-width:0"><div>🌐 ${E(c.name || '?')} <span class="dcp-ok">●</span>${c.rtt != null ? ` <span class="lite-chip">${c.rtt} ms</span>` : ''}</div>
                <div class="s">${d ? E([d.platform, d.cores ? d.cores + ' ' + tl('l.device_peripherals.cores') : '', d.mem ? '≥' + d.mem + ' GB' : '', d.screen, d.battery != null ? '🔋' + d.battery + '%' : ''].filter(Boolean).join(' · ')) : E(tl('l.device_peripherals.no_device_summary_shared'))}</div></div>
                <button class="lite-btn small" data-pa="p2p-ping" data-i="${i}">Ping</button>
                <button class="lite-btn small" data-pa="p2p-info" data-i="${i}">${E(tl('l.device_peripherals.send_my_summary'))}</button></div>`;
        }).join('');
    },
    _p2pLogHtml: function () { return this._p2p.log.slice(-80).map(l => this._E(l)).join('\n'); },
    _p2pRefresh: function () {
        if (this.sub !== 'p2p' || !this.host) return;
        const a = this._el('#dcp-peers'), l = this._el('#dcp-plog'), tx = this._el('#dcp-ptx');
        if (a) a.innerHTML = this._p2pPeersHtml();
        if (l) { l.innerHTML = this._p2pLogHtml(); l.scrollTop = l.scrollHeight; }
        if (tx) tx.disabled = !this._p2p.conns.length;
        const sendBtn = this.host.querySelector('[data-pa="p2p-send"]'); if (sendBtn) sendBtn.disabled = !this._p2p.conns.length;
    },
    _p2pAddLog: function (s) { if (!this._alive()) return; this._p2p.log.push(s); if (this._p2p.log.length > 200) this._p2p.log.shift(); this._p2pRefresh(); },
    _p2pSetup: function (conn) {
        const P = this._p2p;
        const entry = { conn, name: '', dev: null, rtt: null };
        conn.on('open', () => {
            P.conns.push(entry);
            const hello = { t: 'hello', name: this._p2pName() };
            if (P.share) hello.dev = this._p2pSummary();
            conn.send(hello);
            this._p2pAddLog('✓ ' + tl('l.device_peripherals.connected'));
            if (this.sub === 'p2p') this._p2pRefresh();
        });
        conn.on('data', (m) => {
            if (!m || typeof m !== 'object') return;
            const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
            if (m.t === 'hello') { entry.name = clip(m.name, 24); if (m.dev && typeof m.dev === 'object') entry.dev = { cores: +m.dev.cores || null, platform: clip(m.dev.platform, 24) || null, mem: +m.dev.mem || null, screen: clip(m.dev.screen, 16) || null, battery: m.dev.battery != null ? Math.max(0, Math.min(100, +m.dev.battery || 0)) : null }; this._p2pAddLog('★ ' + entry.name); }
            else if (m.t === 'dev' && m.dev && typeof m.dev === 'object') { entry.dev = { cores: +m.dev.cores || null, platform: clip(m.dev.platform, 24) || null, mem: +m.dev.mem || null, screen: clip(m.dev.screen, 16) || null, battery: m.dev.battery != null ? Math.max(0, Math.min(100, +m.dev.battery || 0)) : null }; this._p2pRefresh(); }
            else if (m.t === 'ping') { conn.send({ t: 'pong', ts: m.ts }); }
            else if (m.t === 'pong') { entry.rtt = Math.max(0, Math.round(performance.now() - (+m.ts || 0))); this._p2pRefresh(); }
            else if (m.t === 'msg') { this._p2pAddLog((entry.name || '?') + ': ' + clip(m.text, 500)); }
        });
        const gone = () => { const i = P.conns.indexOf(entry); if (i >= 0) { P.conns.splice(i, 1); this._p2pAddLog('✗ ' + (entry.name || '?') + ' ' + tl('l.device_peripherals.left')); } };
        conn.on('close', gone); conn.on('error', gone);
    },
    _p2pStart: async function (id, onOpen) {
        const P = this._p2p; P.loading = true; P.status = tl('l.device_peripherals.loading_peerjs'); this.drawP2p();
        try { await this._p2pLoad(); } catch (e) { P.loading = false; P.status = this._err(e); this.drawP2p(); return; }
        this._p2pClose(true);
        const peer = id ? new window.Peer(id) : new window.Peer();
        P.peer = peer; P.loading = false;
        peer.on('error', (e) => { P.status = '⚠ ' + (e && e.type ? e.type : this._err(e)); if (e && (e.type === 'unavailable-id')) { P.peer = null; P.code = ''; } this.drawP2p(); });
        peer.on('connection', (c) => this._p2pSetup(c));
        peer.on('open', () => onOpen(peer));
        peer.on('disconnected', () => { P.status = tl('l.device_peripherals.lost_signaling_server_existing_pairi'); this.drawP2p(); });
    },
    _p2pCreate: async function () {
        const P = this._p2p, code = this._p2pCode();
        await this._p2pStart('berkeos-dc-' + code.toLowerCase(), () => { P.code = code; P.status = tl('l.device_peripherals.give_the_code_to_the_other_device_it'); this.drawP2p(); });
    },
    _p2pJoin: async function () {
        const P = this._p2p, inp = this._el('#dcp-code'); const code = ((inp && inp.value) || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code)) { P.status = tl('l.device_peripherals.code_must_be_6_characters'); this.drawP2p(); return; }
        await this._p2pStart(null, (peer) => {
            P.code = ''; P.status = tl('l.device_peripherals.connecting'); this.drawP2p();
            const c = peer.connect('berkeos-dc-' + code.toLowerCase(), { reliable: true });
            this._p2pSetup(c);
            setTimeout(() => { if (!P.conns.length && P.peer === peer) { P.status = tl('l.device_peripherals.could_not_connect_is_the_code_right'); this.drawP2p(); } }, 12000);
        });
    },
    _p2pSend: function () {
        const inp = this._el('#dcp-ptx'), P = this._p2p; if (!inp || !inp.value.trim() || !P.conns.length) return;
        const text = inp.value.slice(0, 500);
        P.conns.forEach(c => { try { c.conn.send({ t: 'msg', text }); } catch (e) {} });
        this._p2pAddLog(tl('l.device_peripherals.me') + ': ' + text); inp.value = '';
    },
    _p2pPing: function (i) { const c = this._p2p.conns[i]; if (c) { try { c.conn.send({ t: 'ping', ts: performance.now() }); } catch (e) {} } },
    _p2pSendInfo: function (i) { const c = this._p2p.conns[i]; if (c) { try { c.conn.send({ t: 'dev', dev: this._p2pSummary() }); this._p2pAddLog('→ ' + tl('l.device_peripherals.device_summary_sent')); } catch (e) {} } },
    _p2pClose: function (keepLog) {
        const P = this._p2p;
        P.conns.forEach(c => { try { c.conn.close(); } catch (e) {} }); P.conns = [];
        if (P.peer) { try { P.peer.destroy(); } catch (e) {} P.peer = null; }
        P.code = ''; P.status = ''; if (!keepLog) P.log = [];
    }
};
