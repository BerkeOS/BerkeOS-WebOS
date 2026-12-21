Next.add({
    'mk.title': ['Berke Maker', 'Berke Maker', 'Berke Maker', 'Berke Maker'],
    'mk.sub': ['Arduino, ESP32 ve benzeri kartları tarayıcıdan bağla: seri monitör, canlı grafik ve CSV kaydı.', 'Connect Arduino, ESP32 and similar boards from the browser: serial monitor, live plotter and CSV recording.', 'Verbinde Arduino, ESP32 und ähnliche Boards über den Browser: serieller Monitor, Live-Plotter und CSV-Aufzeichnung.', 'Connectez Arduino, ESP32 et cartes similaires depuis le navigateur : moniteur série, traceur en direct et enregistrement CSV.'],
    'mk.hint': ['Kartın “sıcaklik:23.5,nem:40” ya da “1 2 3” biçiminde satırlar yazdırırsa grafik otomatik çizilir.', 'If your board prints lines like “temp:23.5,hum:40” or “1 2 3”, the plot draws itself automatically.', 'Wenn dein Board Zeilen wie „temp:23.5,hum:40“ oder „1 2 3“ ausgibt, wird das Diagramm automatisch gezeichnet.', 'Si votre carte affiche des lignes comme « temp:23.5,hum:40 » ou « 1 2 3 », le graphique se trace automatiquement.'],
    'mk.no_serial': ['Bu tarayıcı Web Serial desteklemiyor. Chrome veya Edge kullan.', 'This browser does not support Web Serial. Use Chrome or Edge.', 'Dieser Browser unterstützt Web Serial nicht. Verwende Chrome oder Edge.', 'Ce navigateur ne prend pas en charge Web Serial. Utilisez Chrome ou Edge.'],
    'mk.no_ble': ['Bu tarayıcı Web Bluetooth desteklemiyor.', 'This browser does not support Web Bluetooth.', 'Dieser Browser unterstützt Web Bluetooth nicht.', 'Ce navigateur ne prend pas en charge Web Bluetooth.'],
    'mk.baud': ['Baud hızı', 'Baud rate', 'Baudrate', 'Débit en bauds'],
    'mk.connect_serial': ['USB seri bağlan', 'Connect USB serial', 'USB seriell verbinden', 'Connecter en série USB'],
    'mk.connect_ble': ['Bluetooth UART bağlan', 'Connect Bluetooth UART', 'Bluetooth-UART verbinden', 'Connecter en Bluetooth UART'],
    'mk.disconnect': ['Bağlantıyı kes', 'Disconnect', 'Trennen', 'Déconnecter'],
    'mk.connected': ['Bağlı: {n}', 'Connected: {n}', 'Verbunden: {n}', 'Connecté : {n}'],
    'mk.not_connected': ['Bağlı değil', 'Not connected', 'Nicht verbunden', 'Non connecté'],
    'mk.serial_name': ['USB seri', 'USB serial', 'USB seriell', 'Série USB'],
    'mk.cancelled': ['Bağlantı iptal edildi.', 'The connection was cancelled.', 'Die Verbindung wurde abgebrochen.', 'La connexion a été annulée.'],
    'mk.error': ['Hata: {m}', 'Error: {m}', 'Fehler: {m}', 'Erreur : {m}'],
    'mk.send_ph': ['Karta gönderilecek metin', 'Text to send to the board', 'Text, der an das Board gesendet wird', 'Texte à envoyer à la carte'],
    'mk.send': ['Gönder', 'Send', 'Senden', 'Envoyer'],
    'mk.eol_none': ['Satır sonu yok', 'No line ending', 'Kein Zeilenende', 'Pas de fin de ligne'],
    'mk.eol_lf': ['\\n ekle', 'Add \\n', '\\n anhängen', 'Ajouter \\n'],
    'mk.eol_crlf': ['\\r\\n ekle', 'Add \\r\\n', '\\r\\n anhängen', 'Ajouter \\r\\n'],
    'mk.terminal': ['Seri monitör', 'Serial monitor', 'Serieller Monitor', 'Moniteur série'],
    'mk.plot': ['Canlı grafik', 'Live plot', 'Live-Diagramm', 'Graphique en direct'],
    'mk.clear': ['Temizle', 'Clear', 'Leeren', 'Effacer'],
    'mk.pause': ['Grafiği durdur', 'Pause plot', 'Diagramm anhalten', 'Mettre le graphique en pause'],
    'mk.resume': ['Grafiği sürdür', 'Resume plot', 'Diagramm fortsetzen', 'Reprendre le graphique'],
    'mk.record': ['Kaydı başlat', 'Start recording', 'Aufnahme starten', 'Démarrer l’enregistrement'],
    'mk.rec_stop': ['Kaydı bitir ve kaydet', 'Stop and save', 'Beenden und speichern', 'Arrêter et enregistrer'],
    'mk.rec_n': ['{n} örnek', '{n} samples', '{n} Messwerte', '{n} échantillons'],
    'mk.csv_saved': ['CSV kaydedildi: MakerKayitlari/{f}', 'CSV saved: MakerKayitlari/{f}', 'CSV gespeichert: MakerKayitlari/{f}', 'CSV enregistré : MakerKayitlari/{f}'],
    'mk.csv_empty': ['Kayıtta veri yok.', 'The recording has no data.', 'Die Aufnahme enthält keine Daten.', 'L’enregistrement ne contient aucune donnée.'],
    'mk.reset': ['Kartı sıfırla (DTR)', 'Reset board (DTR)', 'Board zurücksetzen (DTR)', 'Réinitialiser la carte (DTR)'],
    'mk.no_series': ['Henüz sayısal veri yok.', 'No numeric data yet.', 'Noch keine numerischen Daten.', 'Pas encore de données numériques.']
});

const Maker = {
    host: null, port: null, reader: null, keep: false, mode: '', bleDev: null, bleRx: null, bleTx: null, bleHandler: null, bleGone: null,
    lines: [], buf: '', samples: [], names: [], rec: null, paused: false, termTimer: 0, drawRaf: 0, t0: 0, devName: '',
    NUS: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', NUS_TX: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', NUS_RX: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
    MAX_LINES: 400, MAX_SAMPLES: 400, MAX_SERIES: 8,
    COLORS: ['#4fc3f7', '#ff8a65', '#aed581', '#ba68c8', '#ffd54f', '#f06292', '#4db6ac', '#e0e0e0'],

    q: function (s) { return this.host && this.host.querySelector(s); },
    st: function (m) { const e = this.q('.mk-st'); if (e) e.textContent = m || ''; },
    connected: function () { return this.mode === 'serial' ? !!this.port : (this.mode === 'ble' ? !!this.bleDev : false); },

    render: function (body) {
        this.host = body;
        const hasS = 'serial' in navigator, hasB = 'bluetooth' in navigator;
        body.innerHTML = `<div class="l4 nx" data-app="maker">${Next.head('🔌', Next.t('mk.title'), Next.t('mk.sub'), '<span class="mk-badge nx-badge"></span>')}
          <div class="l4-row" style="flex-wrap:wrap"><div class="nx-group"><select class="mk-baud">${[9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600].map(b => `<option value="${b}"${b === 115200 ? ' selected' : ''}>${b}</option>`).join('')}</select><button class="pri mk-cs"${hasS ? '' : ' disabled'}>🔌 ${Next.t('mk.connect_serial')}</button><button class="mk-cb"${hasB ? '' : ' disabled'}>📶 ${Next.t('mk.connect_ble')}</button></div>
            <span class="l4-grow"></span><button class="mk-rst">${Next.t('mk.reset')}</button><button class="dng mk-dc">${Next.t('mk.disconnect')}</button></div>
          ${hasS ? '' : `<div class="nx-note"><span>⚠️</span><span>${Next.t('mk.no_serial')}</span></div>`}
          <div class="nx-sec"><div class="nx-sec-h"><h3>${Next.t('mk.plot')}</h3><span class="nx-sp"></span><button class="mk-pause">${Next.t('mk.pause')}</button><button class="mk-rec">⏺ ${Next.t('mk.record')}</button></div>
            <div class="mk-legend nx-readouts"></div>
            <canvas class="nx-canvas mk-cv"></canvas>
            <div class="l4-mut">${Next.t('mk.hint')}</div></div>
          <div class="nx-sec"><div class="nx-sec-h"><h3>${Next.t('mk.terminal')}</h3><span class="nx-sp"></span><button class="mk-clear ghost">${Next.t('mk.clear')}</button></div>
            <div class="nx-term mk-term"></div>
            <div class="nx-group"><input class="mk-in l4-grow" placeholder="${Next.esc(Next.t('mk.send_ph'))}"><select class="mk-eol"><option value="">${Next.t('mk.eol_none')}</option><option value="\n" selected>${Next.t('mk.eol_lf')}</option><option value="\r\n">${Next.t('mk.eol_crlf')}</option></select><button class="pri mk-send">${Next.t('mk.send')}</button></div></div>
          <div class="mk-st l4-mut"></div></div>`;
        const q = s => body.querySelector(s);
        q('.mk-cs').onclick = () => this.connectSerial();
        q('.mk-cb').onclick = () => this.connectBle();
        q('.mk-dc').onclick = () => this.disconnect();
        q('.mk-rst').onclick = () => this.resetBoard();
        q('.mk-clear').onclick = () => { this.lines = []; this.samples = []; this.names = []; this.drawTerm(); this.draw(); };
        q('.mk-pause').onclick = () => { this.paused = !this.paused; q('.mk-pause').textContent = this.paused ? Next.t('mk.resume') : Next.t('mk.pause'); };
        q('.mk-rec').onclick = () => this.toggleRec();
        q('.mk-send').onclick = () => this.sendLine();
        q('.mk-in').onkeydown = e => { if (e.key === 'Enter') this.sendLine(); };
        this.badge();
        this.drawTerm();
        this.draw();
        this._ro = new ResizeObserver(() => this.draw());
        this._ro.observe(q('.mk-cv'));
    },

    badge: function () {
        const b = this.q('.mk-badge');
        if (!b) return;
        const on = this.connected();
        b.textContent = on ? Next.t('mk.connected', { n: this.devName }) : Next.t('mk.not_connected');
        b.className = 'mk-badge nx-badge ' + (on ? 'ok' : '');
        b.insertAdjacentHTML('afterbegin', '<i class="nx-dot ' + (on ? 'live' : 'off') + '"></i>');
    },

    connectSerial: async function () {
        if (!navigator.serial) { this.st(Next.t('mk.no_serial')); return; }
        if (this.connected()) await this.disconnect();
        try {
            const port = await navigator.serial.requestPort();
            await port.open({ baudRate: Number((this.q('.mk-baud') || {}).value) || 115200 });
            this.port = port; this.mode = 'serial'; this.keep = true; this.devName = Next.t('mk.serial_name');
            this.t0 = Date.now();
            this.badge();
            this.st('');
            this.readLoop();
        } catch (e) {
            this.st(e && e.name === 'NotFoundError' ? Next.t('mk.cancelled') : Next.t('mk.error', { m: (e && e.message) || '' }));
        }
    },

    readLoop: async function () {
        const dec = new TextDecoder();
        while (this.port && this.port.readable && this.keep) {
            const rd = this.port.readable.getReader();
            this.reader = rd;
            try {
                for (;;) {
                    const r = await rd.read();
                    if (r.done) break;
                    if (r.value) this.feed(dec.decode(r.value, { stream: true }));
                }
            } catch (e) {
                this.st(Next.t('mk.error', { m: (e && e.message) || '' }));
            } finally {
                try { rd.releaseLock(); } catch (e) { }
                this.reader = null;
            }
        }
        if (this.mode === 'serial' && this.keep) { this.keep = false; this.finishDisconnect(); }
    },

    connectBle: async function () {
        if (!navigator.bluetooth) { this.st(Next.t('mk.no_ble')); return; }
        if (this.connected()) await this.disconnect();
        try {
            const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [this.NUS] }], optionalServices: [this.NUS] });
            const srv = await dev.gatt.connect();
            const svc = await srv.getPrimaryService(this.NUS);
            this.bleTx = await svc.getCharacteristic(this.NUS_TX);
            this.bleRx = await svc.getCharacteristic(this.NUS_RX);
            const dec = new TextDecoder();
            this.bleHandler = e => { const v = e.target.value; this.feed(dec.decode(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), { stream: true })); };
            this.bleGone = () => { if (this.bleDev === dev) this.finishDisconnect(); };
            this.bleTx.addEventListener('characteristicvaluechanged', this.bleHandler);
            dev.addEventListener('gattserverdisconnected', this.bleGone);
            await this.bleTx.startNotifications();
            this.bleDev = dev; this.mode = 'ble'; this.devName = dev.name || 'BLE';
            this.t0 = Date.now();
            this.badge();
            this.st('');
        } catch (e) {
            this.st(e && e.name === 'NotFoundError' ? Next.t('mk.cancelled') : Next.t('mk.error', { m: (e && e.message) || '' }));
        }
    },

    finishDisconnect: function () {
        if (this.bleDev) {
            try { if (this.bleTx && this.bleHandler) this.bleTx.removeEventListener('characteristicvaluechanged', this.bleHandler); } catch (e) { }
            try { if (this.bleGone) this.bleDev.removeEventListener('gattserverdisconnected', this.bleGone); } catch (e) { }
        }
        this.port = null; this.bleDev = null; this.bleRx = null; this.bleTx = null; this.bleHandler = null; this.bleGone = null; this.mode = ''; this.devName = '';
        this.badge();
    },

    disconnect: async function () {
        this.keep = false;
        if (this.mode === 'serial' && this.port) {
            const p = this.port;
            try { if (this.reader) await this.reader.cancel(); } catch (e) { }
            await Next.sleep(60);
            try { await p.close(); } catch (e) { }
        } else if (this.mode === 'ble' && this.bleDev) {
            try { if (this.bleTx) await this.bleTx.stopNotifications(); } catch (e) { }
            try { if (this.bleDev.gatt.connected) this.bleDev.gatt.disconnect(); } catch (e) { }
        }
        this.finishDisconnect();
    },

    resetBoard: async function () {
        if (this.mode !== 'serial' || !this.port || !this.port.setSignals) return;
        try {
            await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
            await Next.sleep(120);
            await this.port.setSignals({ dataTerminalReady: true, requestToSend: true });
        } catch (e) { this.st(Next.t('mk.error', { m: (e && e.message) || '' })); }
    },

    sendLine: async function () {
        const inp = this.q('.mk-in');
        if (!inp || !this.connected()) return;
        const text = inp.value + ((this.q('.mk-eol') || {}).value || '');
        if (!text) return;
        const bytes = new TextEncoder().encode(text);
        try {
            if (this.mode === 'serial' && this.port && this.port.writable) {
                const w = this.port.writable.getWriter();
                try { await w.write(bytes); } finally { w.releaseLock(); }
            } else if (this.mode === 'ble' && this.bleRx) {
                for (let i = 0; i < bytes.length; i += 20) {
                    const chunk = bytes.slice(i, i + 20);
                    if (this.bleRx.writeValueWithoutResponse) await this.bleRx.writeValueWithoutResponse(chunk); else await this.bleRx.writeValue(chunk);
                }
            }
            this.pushLine('> ' + inp.value);
            inp.value = '';
        } catch (e) { this.st(Next.t('mk.error', { m: (e && e.message) || '' })); }
    },

    feed: function (txt) {
        this.buf += txt;
        const parts = this.buf.split(/\r?\n/);
        this.buf = parts.pop();
        if (this.buf.length > 20000) { parts.push(this.buf); this.buf = ''; }
        parts.forEach(l => this.onLine(l));
    },

    onLine: function (line) {
        this.pushLine(line);
        const v = this.parse(line);
        if (!v) return;
        const t = Date.now() - this.t0;
        Object.keys(v).forEach(k => { if (this.names.indexOf(k) < 0 && this.names.length < this.MAX_SERIES) this.names.push(k); });
        if (!this.paused) {
            this.samples.push({ t: t, v: v });
            if (this.samples.length > this.MAX_SAMPLES) this.samples.shift();
            this.schedDraw();
        }
        if (this.rec) this.rec.rows.push({ t: t, v: v });
        const n = this.q('.mk-rec');
        if (this.rec && n) n.textContent = '⏹ ' + Next.t('mk.rec_stop') + ' (' + Next.t('mk.rec_n', { n: this.rec.rows.length }) + ')';
    },

    parse: function (line) {
        const s = String(line).trim();
        if (!s) return null;
        const out = {};
        let c = 0;
        const re = /([A-Za-z_][\w .\-]{0,23}?)\s*[:=]\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
        let m;
        while ((m = re.exec(s)) && c < this.MAX_SERIES) { out[m[1].trim()] = parseFloat(m[2]); c++; }
        if (c) return out;
        const toks = s.split(/[\s,;\t]+/).filter(Boolean);
        if (!toks.length || toks.length > this.MAX_SERIES || !toks.every(x => /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(x))) return null;
        toks.forEach((x, i) => { out['v' + (i + 1)] = parseFloat(x); });
        return out;
    },

    pushLine: function (l) {
        this.lines.push(l);
        if (this.lines.length > this.MAX_LINES) this.lines.shift();
        if (!this.termTimer) this.termTimer = setTimeout(() => { this.termTimer = 0; this.drawTerm(); }, 100);
    },

    drawTerm: function () {
        const t = this.q('.mk-term');
        if (!t) return;
        const stick = t.scrollTop + t.clientHeight >= t.scrollHeight - 24;
        t.textContent = this.lines.join('\n');
        if (stick) t.scrollTop = t.scrollHeight;
    },

    schedDraw: function () {
        if (this.drawRaf) return;
        this.drawRaf = requestAnimationFrame(() => { this.drawRaf = 0; this.draw(); });
    },

    draw: function () {
        const cv = this.q('.mk-cv');
        if (!cv) return;
        const dpr = window.devicePixelRatio || 1;
        const w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        const g = cv.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        const leg = this.q('.mk-legend');
        if (leg) { const last = this.samples.length ? this.samples[this.samples.length - 1].v : {}; leg.innerHTML = this.names.map((n, i) => { const v = last[n]; return `<div class="nx-read" style="--c:${this.COLORS[i % this.COLORS.length]}"><b>${typeof v === 'number' ? Next.esc(String(Math.round(v * 100) / 100)) : '–'}</b><span>${Next.esc(n)}</span></div>`; }).join(''); }
        const pad = { l: 46, r: 10, t: 10, b: 18 };
        if (!this.samples.length || !this.names.length) {
            g.fillStyle = 'rgba(255,255,255,.5)';
            g.font = '12px system-ui,sans-serif';
            g.fillText(Next.t('mk.no_series'), pad.l, h / 2);
            return;
        }
        let lo = Infinity, hi = -Infinity;
        this.samples.forEach(s => this.names.forEach(n => { const v = s.v[n]; if (typeof v === 'number') { if (v < lo) lo = v; if (v > hi) hi = v; } }));
        if (!isFinite(lo)) return;
        if (lo === hi) { lo -= 1; hi += 1; }
        const span = hi - lo;
        lo -= span * 0.05; hi += span * 0.05;
        const x0 = pad.l, x1 = w - pad.r, y0 = h - pad.b, y1 = pad.t;
        g.strokeStyle = 'rgba(255,255,255,.12)';
        g.fillStyle = 'rgba(255,255,255,.6)';
        g.font = '11px ui-monospace,Consolas,monospace';
        g.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = y0 + (y1 - y0) * i / 4, val = lo + (hi - lo) * i / 4;
            g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
            g.fillText(Math.abs(val) >= 1000 ? val.toExponential(1) : val.toFixed(Math.abs(val) < 10 ? 2 : 1), 4, y + 4);
        }
        const n = this.samples.length;
        this.names.forEach((nm, si) => {
            g.strokeStyle = this.COLORS[si % this.COLORS.length];
            g.lineWidth = 1.8;
            g.beginPath();
            let started = false;
            this.samples.forEach((s, i) => {
                const v = s.v[nm];
                if (typeof v !== 'number') return;
                const x = x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 1), y = y0 - (y0 - y1) * (v - lo) / (hi - lo);
                if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
            });
            g.stroke();
        });
    },

    toggleRec: function () {
        const b = this.q('.mk-rec');
        if (!this.rec) {
            this.rec = { rows: [], t0: Date.now() };
            if (b) b.textContent = '⏹ ' + Next.t('mk.rec_stop') + ' (' + Next.t('mk.rec_n', { n: 0 }) + ')';
            return;
        }
        const rows = this.rec.rows;
        this.rec = null;
        if (b) b.textContent = '⏺ ' + Next.t('mk.record');
        if (!rows.length) { this.st(Next.t('mk.csv_empty')); return; }
        const cols = [];
        rows.forEach(r => Object.keys(r.v).forEach(k => { if (cols.indexOf(k) < 0) cols.push(k); }));
        const esc = s => /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : s;
        const csv = ['time_ms'].concat(cols.map(esc)).join(',') + '\n' + rows.map(r => [r.t].concat(cols.map(c => (typeof r.v[c] === 'number' ? r.v[c] : ''))).join(',')).join('\n') + '\n';
        const d = new Date();
        const p2 = n => String(n).padStart(2, '0');
        const name = 'maker-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.csv';
        const dir = Next.vfs.home().concat(['MakerKayitlari']);
        Next.vfs.ensure(dir);
        if (Next.vfs.write(dir, name, csv)) this.st(Next.t('mk.csv_saved', { f: name }));
        Next.download(name, csv, 'text/csv');
    },

    teardown: function () {
        if (this._ro) { try { this._ro.disconnect(); } catch (e) { } this._ro = null; }
        clearTimeout(this.termTimer);
        this.termTimer = 0;
        if (this.drawRaf) { cancelAnimationFrame(this.drawRaf); this.drawRaf = 0; }
        this.host = null;
        this.disconnect();
    }
};

LiteApps.register('maker', { setup: (win, body) => { Next.fit(win, 760, 760); Maker.render(body); }, teardown: () => Maker.teardown() });
