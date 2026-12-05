
const NetDiag = {
    HOSTS: [
        { host: 'cdn.jsdelivr.net', url: 'https://cdn.jsdelivr.net/' },
        { host: 'www.wikipedia.org', url: 'https://www.wikipedia.org/' },
        { host: 'api.open-meteo.com', url: 'https://api.open-meteo.com/' },
        { host: 'duckduckgo.com', url: 'https://duckduckgo.com/' },
        { host: 'www.googleapis.com', url: 'https://www.googleapis.com/' }
    ],
    IP_URL: 'https://api.bigdatacloud.net/data/client-ip',
    results: null, running: false, tool: null, toolOut: '', toolHost: 'cdn.jsdelivr.net',

    probe: async function(url, timeout) {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), timeout || 6000);
        const t0 = performance.now();
        try {
            await fetch(url + (url.includes('?') ? '&' : '?') + '_bd=' + Date.now(), { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
            return { ok: true, ms: Math.round(performance.now() - t0) };
        } catch (e) {
            return { ok: false, ms: Math.round(performance.now() - t0), err: e && e.name === 'AbortError' ? 'timeout' : 'error' };
        } finally { clearTimeout(to); }
    },
    probeSelf: async function() {
        const t0 = performance.now();
        try { const r = await fetch(location.pathname + '?_bd=' + Date.now(), { method: 'HEAD', cache: 'no-store' }); return { ok: r.ok || r.status < 500, ms: Math.round(performance.now() - t0) }; }
        catch (e) { return { ok: false, ms: 0 }; }
    },
    median: function(a) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; },

    runAll: async function() {
        if (this.running) return;
        this.running = true; this.results = null; this._ui();
        const online = navigator.onLine;
        const hostRes = await Promise.all(this.HOSTS.map(async h => ({ host: h.host, ...(await this.probe(h.url)) })));
        const self = await this.probeSelf();
        const lat = hostRes.filter(h => h.ok).map(h => h.ms);
        const extra = await Promise.all([0, 1, 2].map(() => this.probe(this.HOSTS[0].url)));
        extra.forEach(x => { if (x.ok) lat.push(x.ms); });
        const okCount = hostRes.filter(h => h.ok).length;
        const conn = navigator.connection || {};
        const np = (typeof NetworkPanel !== 'undefined') ? NetworkPanel.state : null;
        this.results = {
            at: Date.now(), online, hosts: hostRes, self,
            internet: online && okCount > 0,
            dns: okCount === 0 ? 'fail' : (okCount === hostRes.length ? 'ok' : 'partial'),
            latency: this.median(lat),
            conn: { type: conn.effectiveType || null, downlink: conn.downlink, rtt: conn.rtt, saveData: conn.saveData },
            gateway: { virtual: true, ok: !!(np && np.wifi && !np.airplane), ip: (typeof hardware !== 'undefined') ? hardware.network.ip.replace(/\.\d+$/, '.1') : '192.168.1.1', ssid: np && np.ssid }
        };
        this.running = false; this._ui();
    },

    ping: async function() {
        const h = this.HOSTS.find(x => x.host === this.toolHost) || this.HOSTS[0];
        this.toolOut = `PING ${h.host} (HTTP)\n`; this._ui();
        const times = []; let lost = 0;
        for (let i = 1; i <= 4; i++) {
            const r = await this.probe(h.url, 4000);
            if (r.ok) { times.push(r.ms); this.toolOut += `#${i}  ${r.ms} ms\n`; } else { lost++; this.toolOut += `#${i}  ${tl('l.network_diagnostics.timeout_error')}\n`; }
            this._ui();
        }
        this.toolOut += times.length ? `\nmin ${Math.min(...times)} / ort. ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} / max ${Math.max(...times)} ms · ${tl('l.network_diagnostics.loss')} ${Math.round(lost / 4 * 100)}%` : `\n${tl('l.network_diagnostics.unreachable_2')}`;
        this._ui();
    },
    dnsTest: async function() {
        const h = this.HOSTS.find(x => x.host === this.toolHost) || this.HOSTS[0];
        this.toolOut = `DNS ${h.host}\n`; this._ui();
        const a = await this.probe(h.url, 6000), b = await this.probe(h.url, 6000);
        this.toolOut += a.ok ? `✓ ${tl('l.network_diagnostics.name_resolved_and_connected')}\n${tl('l.network_diagnostics.1st_try_dns_may_be_uncached')}: ${a.ms} ms\n${tl('l.network_diagnostics.2nd_try_cached')}: ${b.ms} ms\n\n${tl('l.network_diagnostics.note_browsers_cannot_query_dns_serve')}` : `✗ ${tl('l.network_diagnostics.could_not_resolve_reach')} (${a.err})`;
        this._ui();
    },
    connectivity: async function() {
        this.toolOut = tl('l.network_diagnostics.connectivity_test'); this._ui();
        for (const h of this.HOSTS) {
            const r = await this.probe(h.url, 5000);
            this.toolOut += `${r.ok ? '✓' : '✗'} ${h.host.padEnd(22)} ${r.ok ? r.ms + ' ms' : r.err}\n`; this._ui();
        }
        const s = await this.probeSelf();
        this.toolOut += `${s.ok ? '✓' : '✗'} ${(location.host || 'BerkeOS').padEnd(22)} ${s.ms} ms (${tl('l.network_diagnostics.own_server')})`;
        this._ui();
    },
    info: async function() {
        this.toolOut = tl('l.network_diagnostics.fetching_network_info'); this._ui();
        const c = navigator.connection || {};
        let ip = '—';
        try { const r = await fetch(this.IP_URL, { cache: 'no-store' }); const j = await r.json(); ip = j.ipString || '—'; } catch (e) { ip = tl('l.network_diagnostics.unavailable'); }
        this.toolOut = [`${tl('l.network_diagnostics.public_ip')}: ${ip}`, `Online: ${navigator.onLine ? '✓' : '✗'}`, `${tl('l.berkestudio.type')}: ${c.effectiveType || '—'}`, `Downlink: ${c.downlink != null ? c.downlink + ' Mbps' : '—'}`, `RTT: ${c.rtt != null ? c.rtt + ' ms' : '—'}`, `Data Saver: ${c.saveData ? '✓' : '✗'}`, `${tl('l.devtools.language')}: ${navigator.language}`, `${tl('l.network_diagnostics.virtual_ip_berkeos')}: ${typeof hardware !== 'undefined' ? hardware.network.ip : '—'}`].join('\n');
        this._ui();
    },

    _ui: function() { const b = LiteApps.body('netdiag'); if (b) this.render(b); },
    render: function(body) {
        const r = this.results, E = LiteUI.esc;
        const line = (label, ok, val, virt) => `<div class="nd-line"><span class="nd-st ${ok === null ? 'na' : (ok === 'warn' ? 'warn' : (ok ? 'ok' : 'bad'))}">${ok === null ? '·' : (ok === 'warn' ? '!' : (ok ? '✓' : '✗'))}</span><span class="nd-lb">${E(label)}${virt ? ` <i class="dc-badge">${tl('l.device_center.virtual')}</i>` : ''}</span><b>${E(val)}</b></div>`;
        let html = `<div class="lite-app"><div class="lite-scroll">
            <div class="lite-toolbar"><button class="lite-btn primary" ${this.running ? 'disabled' : ''} onclick="NetDiag.runAll()">${this.running ? '⏳ ' + tl('l.network_diagnostics.testing') : '▶ ' + tl('l.network_diagnostics.run_diagnostics')}</button>
            ${r ? `<span class="s" style="color:var(--lt-dim);font-size:11.5px">${LiteUI.fmtTime(r.at)}</span>` : ''}</div>`;
        if (!r) {
            html += `<div class="nd-card">${line('Internet', null, '—')}${line('DNS', null, '—')}${line(tl('l.network_diagnostics.gateway'), null, '—', true)}${line(tl('l.network_diagnostics.latency'), null, '—')}${line(tl('l.network_diagnostics.connection'), null, navigator.onLine ? 'Online' : 'Offline')}</div>`;
        } else {
            const latOk = r.latency == null ? false : (r.latency < 300 ? true : 'warn');
            html += `<div class="nd-card">
                ${line('Internet', r.internet, r.internet ? tl('l.network_diagnostics.reachable') : tl('l.network_diagnostics.unreachable'))}
                ${line('DNS', r.dns === 'ok' ? true : (r.dns === 'partial' ? 'warn' : false), r.dns === 'ok' ? tl('l.network_diagnostics.resolving') : (r.dns === 'partial' ? tl('l.network_diagnostics.partial') : tl('l.network_diagnostics.failing')))}
                ${line(tl('l.network_diagnostics.gateway'), r.gateway.ok, r.gateway.ok ? r.gateway.ip : tl('l.network_diagnostics.wi_fi_off'), true)}
                ${line(tl('l.network_diagnostics.latency'), latOk, r.latency != null ? r.latency + ' ms' : '—')}
                ${line(tl('l.network_diagnostics.connection'), r.online, r.online ? 'Online' + (r.conn.type ? ' · ' + r.conn.type : '') + (r.conn.downlink != null ? ' · ' + r.conn.downlink + ' Mbps' : '') : 'Offline')}
            </div>
            <div class="lite-h">${tl('l.network_diagnostics.host_details')}</div><div class="nd-card">${r.hosts.map(h => line(h.host, h.ok, h.ok ? h.ms + ' ms' : h.err)).join('')}${line(location.host || 'BerkeOS', r.self.ok, r.self.ms + ' ms')}</div>`;
        }
        html += `<div class="lite-h">${tl('l.network_diagnostics.tools')}</div>
            <div class="lite-toolbar"><select class="lite-select" onchange="NetDiag.toolHost=this.value">${this.HOSTS.map(h => `<option ${h.host === this.toolHost ? 'selected' : ''}>${h.host}</option>`).join('')}</select>
            <button class="lite-btn" onclick="NetDiag.ping()">📶 Ping</button><button class="lite-btn" onclick="NetDiag.dnsTest()">🔤 ${tl('l.network_diagnostics.dns_test')}</button>
            <button class="lite-btn" onclick="NetDiag.connectivity()">🔗 ${tl('l.network_diagnostics.connectivity')}</button><button class="lite-btn" onclick="NetDiag.info()">ℹ️ ${tl('l.network_diagnostics.network_info')}</button></div>
            ${this.toolOut ? `<pre class="nd-out">${E(this.toolOut)}</pre>` : ''}
            <div class="dc-note">${tl('l.network_diagnostics.browsers_cannot_do_icmp_ping_dns_que')}</div>
        </div></div>`;
        body.innerHTML = html;
    }
};
window.NetDiag = NetDiag;
LiteApps.register('netdiag', { setup: (win, body) => { NetDiag.render(body); NetDiag.runAll(); } });
