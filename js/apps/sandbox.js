
const Sandbox = {
    src: null,
    net: false,
    frame: null,
    startedAt: 0,
    logs: [],
    perms: { network: 0, clipboard: 0, media: 0, geolocation: 0, popup: 0, storage: 0 },
    token: '',
    _msgHandler: null,
    _tick: null,

    _dataUrlToBuf: function(dataUrl) {
        const i = dataUrl.indexOf(',');
        const b64 = dataUrl.slice(i + 1);
        const bin = atob(b64);
        const buf = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k);
        return buf.buffer;
    },
    _isText: function(name) { return /\.(html?|svg|js|txt)$/i.test(name); },

    openFromVfs: async function(dirPath, name) {
        const n = FileTags.nodeAt(dirPath, name);
        if (!n || n.type !== 'file' || typeof n.content !== 'string') { LiteUI.notify('🧪 Sandbox', tl('l.sandbox.could_not_read_the_file'), '⚠️'); return; }
        const ext = name.split('.').pop().toLowerCase();
        try {
            if (ext === 'bko') {
                if (!n.content.startsWith('data:')) throw new Error(tl('l.sandbox.bko_content_is_not_binary'));
                await this.openBko(this._dataUrlToBuf(n.content), name);
            } else {
                let text = n.content;
                if (text.startsWith('data:')) text = decodeURIComponent(escape(atob(text.slice(text.indexOf(',') + 1))));
                this.open({ name, kind: ext, code: text });
            }
        } catch (e) { LiteUI.notify('🧪 Sandbox', String(e.message || e), '⚠️'); }
    },
    openBko: async function(buf, name) {
        if (typeof AppPackageManager === 'undefined') throw new Error('AppPackageManager yok');
        const parsed = await AppPackageManager.parsePackage(buf);
        if (!parsed.ok) throw new Error(parsed.errors.join(' '));
        const man = parsed.manifest, files = parsed.zipFiles;
        let html = await files[man.entry].async('string');
        try {
            if (files['app.js'] && !/<script[^>]*src=["']app\.js["']/.test(html)) html += `\n<script>\n${await files['app.js'].async('string')}\n<\/script>`;
            if (files['app.css'] && !/<link[^>]*href=["']app\.css["']/.test(html)) html = `<style>\n${await files['app.css'].async('string')}\n</style>\n` + html;
        } catch (e) {}
        this.open({ name: `${man.name} v${man.version}`, kind: 'bko', code: html, manifest: man });
    },
    openInstalled: function(id) {
        const html = (typeof AppPackageManager !== 'undefined') ? AppPackageManager.getRunnableHtml(id) : null;
        const e = AppPackageManager && AppPackageManager.installed[id];
        if (!html) { LiteUI.notify('🧪 Sandbox', tl('l.sandbox.app_not_found'), '⚠️'); return; }
        this.open({ name: e ? e.manifest.name : id, kind: 'bko', code: html, manifest: e && e.manifest });
    },
    open: function(src) {
        this.src = src;
        this.net = false;
        const emb = document.querySelector('[data-embed-app="sandbox"]');
        if (emb) {
            this._ui(); this.run();
            if (window.LiteTabs && LiteTabs._inst.codeeditor) LiteTabs._inst.codeeditor.select('sandbox');
            const w = emb.closest('.window');
            if (w) { if (w.classList.contains('minimized')) w.classList.remove('minimized'); bringToFront(w); }
        }
        else openApp('sandbox');
    },

    build: function() {
        const s = this.src;
        const csp = this.net
            ? "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: https:; media-src data: blob: https:; font-src data: https:; connect-src https:"
            : "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'";
        const T = this.token, netAllowed = this.net;
        const bridge = `<script>(function(){var T=${JSON.stringify(T)},NET=${netAllowed ? 'true' : 'false'};
function send(t,a){try{parent.postMessage({sbx:T,t:t,a:a},'*')}catch(e){}}
function fmt(v){try{if(typeof v==='string')return v;if(v instanceof Error)return v.stack||String(v);return JSON.stringify(v)}catch(e){return String(v)}}
['log','info','warn','error','debug'].forEach(function(k){var o=console[k];console[k]=function(){send('console',{k:k,m:Array.prototype.map.call(arguments,fmt).join(' ')});try{o.apply(console,arguments)}catch(e){}}});
addEventListener('error',function(e){send('console',{k:'error',m:(e.message||'error')+(e.lineno?' (satır '+e.lineno+')':'')})});
addEventListener('unhandledrejection',function(e){send('console',{k:'error',m:'Promise: '+fmt(e.reason)})});
function perm(n,d){send('perm',{n:n,d:d})}
var f=window.fetch;if(f)window.fetch=function(u){perm('network',String(u&&u.url||u));if(!NET)return Promise.reject(new TypeError('Sandbox: ağ kapalı'));return f.apply(this,arguments)};
var X=window.XMLHttpRequest;if(X){var oo=X.prototype.open;X.prototype.open=function(m,u){perm('network',String(u));return oo.apply(this,arguments)}}
if(window.WebSocket){var W=window.WebSocket;window.WebSocket=function(u){perm('network',String(u));if(!NET)throw new Error('Sandbox: ağ kapalı');return new W(u)}}
if(window.open)window.open=function(u){perm('popup',String(u));return null};
try{if(navigator.clipboard){['writeText','readText','write','read'].forEach(function(k){if(navigator.clipboard[k])navigator.clipboard[k]=function(){perm('clipboard',k);return Promise.reject(new Error('Sandbox: pano engelli'))}})}}catch(e){}
try{if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)navigator.mediaDevices.getUserMedia=function(c){perm('media',JSON.stringify(c));return Promise.reject(new Error('Sandbox: kamera/mikrofon engelli'))}}catch(e){}
try{if(navigator.geolocation){navigator.geolocation.getCurrentPosition=function(a,b){perm('geolocation','');if(b)b({code:1,message:'Sandbox'})};navigator.geolocation.watchPosition=navigator.geolocation.getCurrentPosition}}catch(e){}
try{localStorage.getItem('x')}catch(e){perm('storage','localStorage (opak köken)')}
send('ready',{});})();<\/script>`;
        const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">${bridge}`;
        const code = s.code || '';
        if (s.kind === 'js') return `<!doctype html><html><head>${head}<style>body{font:14px system-ui;color:#222;padding:12px}</style></head><body><div style="color:#888">JS Sandbox — çıktı konsol panelinde.</div><script>\n${code.replace(/<\/script/gi, '<\\/script')}\n<\/script></body></html>`;
        if (s.kind === 'svg') return `<!doctype html><html><head>${head}</head><body style="margin:0;background:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh">${code}</body></html>`;
        if (/<head[^>]*>/i.test(code)) return code.replace(/<head[^>]*>/i, m => m + head);
        if (/<html[^>]*>/i.test(code)) return code.replace(/<html[^>]*>/i, m => m + '<head>' + head + '</head>');
        return `<!doctype html><html><head>${head}</head><body>${code}</body></html>`;
    },

    run: function() {
        if (!this.src) return;
        this.stop(true);
        this.logs = []; this.perms = { network: 0, clipboard: 0, media: 0, geolocation: 0, popup: 0, storage: 0 };
        this.token = 'sbx_' + Math.random().toString(36).slice(2);
        this.startedAt = Date.now();
        const host = document.getElementById('sbx-stage');
        if (!host) return;
        const f = document.createElement('iframe');
        f.setAttribute('sandbox', 'allow-scripts');
        f.setAttribute('referrerpolicy', 'no-referrer');
        f.style.cssText = 'width:100%;height:100%;border:0;background:#fff;';
        f.srcdoc = this.build();
        host.innerHTML = '';
        host.appendChild(f);
        this.frame = f;
        this._log('sys', tl('l.sandbox.sandbox_started') + this.src.name + ' · ' + (this.net ? tl('l.sandbox.network_os_allowlist') : tl('l.sandbox.network_off')));
        if (!this._msgHandler) {
            this._msgHandler = (e) => {
                const d = e.data;
                if (!d || d.sbx !== this.token || !this.frame || e.source !== this.frame.contentWindow) return;
                if (d.t === 'console') this._log(d.a.k, String(d.a.m).slice(0, 2000));
                else if (d.t === 'perm') {
                    const key = ({ network: 'network', clipboard: 'clipboard', media: 'media', geolocation: 'geolocation', popup: 'popup', storage: 'storage' })[d.a.n];
                    if (key) this.perms[key]++;
                    this._log('perm', `${this._permLabel(d.a.n)}: ${String(d.a.d || '').slice(0, 200)} — ${d.a.n === 'network' && this.net ? tl('l.sandbox.allowed_os_list') : tl('l.sandbox.blocked')}`);
                }
            };
            window.addEventListener('message', this._msgHandler);
        }
        clearInterval(this._tick);
        this._tick = setInterval(() => this._updateMeter(), 1000);
        this._ui(true);
    },
    stop: function(silent) {
        if (this.frame) { try { this.frame.srcdoc = ''; this.frame.remove(); } catch (e) {} this.frame = null; }
        clearInterval(this._tick); this._tick = null;
        if (!silent) { this._log('sys', tl('l.sandbox.stopped')); this._ui(true); }
    },
    _permLabel: function(n) { return { network: tl('l.device_center.network'), clipboard: tl('l.sandbox.clipboard'), media: tl('l.sandbox.camera_mic'), geolocation: tl('l.sandbox.location'), popup: tl('l.sandbox.open_window'), storage: tl('l.device_center.storage') }[n] || n; },
    _log: function(kind, msg) {
        this.logs.push({ t: Date.now(), k: kind, m: msg });
        if (this.logs.length > 400) this.logs.shift();
        const con = document.getElementById('sbx-console');
        if (con) { con.innerHTML = this._consoleHtml(); con.scrollTop = con.scrollHeight; }
        this._updateMeter();
    },
    _consoleHtml: function() {
        const E = LiteUI.esc;
        return this.logs.map(l => `<div class="sbx-l ${l.k}"><i>${new Date(l.t).toLocaleTimeString()}</i> ${l.k === 'perm' ? '🚫 ' : l.k === 'error' ? '❌ ' : l.k === 'warn' ? '⚠️ ' : ''}${E(l.m)}</div>`).join('') || `<div class="sbx-l sys">${tl('l.sandbox.console_is_empty')}</div>`;
    },
    _updateMeter: function() {
        const m = document.getElementById('sbx-meter');
        if (!m) return;
        const up = this.frame ? Math.round((Date.now() - this.startedAt) / 1000) : 0;
        const p = this.perms, tot = Object.values(p).reduce((a, b) => a + b, 0);
        m.innerHTML = `${this.frame ? '🟢' : '⚪'} ${up}s · ${tl('l.sandbox.console')}: ${this.logs.filter(l => l.k !== 'sys' && l.k !== 'perm').length} · ${tl('l.sandbox.permission_attempts')}: <b>${tot}</b>${tot ? ' (' + Object.keys(p).filter(k => p[k]).map(k => this._permLabel(k) + ' ' + p[k]).join(', ') + ')' : ''}`;
    },

    _ui: function(keepFrame) {
        const b = LiteApps.body('sandbox');
        if (b) this.render(b, keepFrame);
    },
    render: function(body, keepFrame) {
        const E = LiteUI.esc, s = this.src;
        const frame = keepFrame ? this.frame : null;
        const installed = (typeof AppPackageManager !== 'undefined') ? Object.keys(AppPackageManager.installed || {}) : [];
        body.innerHTML = `<div class="lite-app" style="background:transparent">
            <div class="sbx-bar">
                <span class="sbx-title">🧪 ${s ? E(s.name) : tl('l.sandbox.sandbox_no_file_selected')}</span>
                <label class="sbx-net"><input type="checkbox" ${this.net ? 'checked' : ''} onchange="Sandbox.net=this.checked;Sandbox.run()"> ${tl('l.sandbox.allow_network')}</label>
                <button class="lite-btn small" onclick="Sandbox.run()" ${s ? '' : 'disabled'}>↻ ${tl('l.sandbox.restart')}</button>
                <button class="lite-btn small danger" onclick="Sandbox.stop()" ${s ? '' : 'disabled'}>⏹ ${tl('l.handoff.stop')}</button>
                <button class="lite-btn small" onclick="Sandbox.pickFile()">📂 ${tl('l.chess.choose_file')}</button>
                ${installed.length ? `<select class="lite-select" style="max-width:150px;padding:4px" onchange="if(this.value)Sandbox.openInstalled(this.value)"><option value="">📦 ${tl('l.sandbox.installed_bko')}</option>${installed.map(i => `<option value="${E(i)}">${E(AppPackageManager.installed[i].manifest.name)}</option>`).join('')}</select>` : ''}
            </div>
            <div class="sbx-meter" id="sbx-meter"></div>
            <div id="sbx-stage" class="sbx-stage">${s ? '' : `<div class="lite-empty">🧪<br>${tl('l.sandbox.choose_an_html_js_svg_bko_file_or_ri')}</div>`}</div>
            <div class="sbx-console-h">${tl('l.sandbox.console_permission_ledger')}</div>
            <div id="sbx-console" class="sbx-console">${this._consoleHtml()}</div>
            <input type="file" id="sbx-file" accept=".html,.htm,.svg,.js,.bko" style="display:none">
        </div>`;
        if (frame) { const st = document.getElementById('sbx-stage'); if (st) { st.innerHTML = ''; st.appendChild(frame); } }
        this._updateMeter();
        const fi = document.getElementById('sbx-file');
        if (fi) fi.onchange = async () => {
            const f = fi.files[0]; if (!f) return;
            try {
                if (/\.bko$/i.test(f.name)) await this.openBko(await f.arrayBuffer(), f.name);
                else this.open({ name: f.name, kind: f.name.split('.').pop().toLowerCase(), code: await f.text() });
            } catch (e) { LiteUI.notify('🧪 Sandbox', String(e.message || e), '⚠️'); }
            fi.value = '';
        };
    },
    pickFile: function() { const fi = document.getElementById('sbx-file'); if (fi) fi.click(); }
};
window.Sandbox = Sandbox;

LiteApps.register('sandbox', {
    setup: (win, body) => { Sandbox.render(body); if (Sandbox.src) Sandbox.run(); },
    teardown: () => { Sandbox.stop(true); if (Sandbox._msgHandler) { window.removeEventListener('message', Sandbox._msgHandler); Sandbox._msgHandler = null; } }
});
