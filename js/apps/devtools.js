const DevTools = {
    host: null, tab: 'console', logs: [], net: [], hist: [], hi: 0, sel: null, _hook: false, _picking: false, _okRun: false,
    MAX: 400,
    esc: (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmt: function (v, depth) {
        depth = depth || 0;
        try {
            if (v === undefined) return 'undefined'; if (v === null) return 'null';
            if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
            if (typeof v === 'function') return 'ƒ ' + (v.name || '(anonim)') + '()';
            if (v instanceof Error) return (v.stack || (v.name + ': ' + v.message)).split('\n').slice(0, 4).join('\n');
            if (v instanceof Element) return '<' + v.tagName.toLowerCase() + (v.id ? '#' + v.id : '') + (v.className && typeof v.className === 'string' ? '.' + v.className.trim().split(/\s+/).join('.') : '') + '>';
            if (typeof v === 'object') { if (depth > 1) return Array.isArray(v) ? '[…]' : '{…}'; const s = JSON.stringify(v, (k, x) => typeof x === 'function' ? 'ƒ' : x); return s && s.length > 600 ? s.slice(0, 600) + '…' : s; }
            return String(v);
        } catch (e) { return Object.prototype.toString.call(v); }
    },
    push: function (type, args) {
        this.logs.push({ type, t: new Date().toLocaleTimeString(), text: args.map(a => this.fmt(a)).join(' ') });
        if (this.logs.length > this.MAX) this.logs.shift();
        if (this.host && this.tab === 'console') this.paintLogs();
    },
    hook: function () {
        if (this._hook) return; this._hook = true;
        const self = this;
        ['log', 'info', 'warn', 'error', 'debug'].forEach(k => {
            const o = console[k].bind(console);
            console[k] = function () { try { self.push(k, [].slice.call(arguments)); } catch (e) {} o.apply(null, arguments); };
        });
        window.addEventListener('error', (e) => self.push('error', [e.message + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : '')]));
        window.addEventListener('unhandledrejection', (e) => self.push('error', ['Promise: ', e.reason]));
        const of = window.fetch;
        window.fetch = function (input, init) {
            const url = typeof input === 'string' ? input : (input && input.url) || '', method = (init && init.method) || (input && input.method) || 'GET', t0 = performance.now();
            const rec = { url, method, status: '…', ms: 0, at: new Date().toLocaleTimeString() };
            self.net.push(rec); if (self.net.length > 200) self.net.shift();
            return of.apply(this, arguments).then(r => { rec.status = r.status; rec.ms = Math.round(performance.now() - t0); if (self.host && self.tab === 'network') self.paint(); return r; },
                err => { rec.status = 'ERR'; rec.ms = Math.round(performance.now() - t0); if (self.host && self.tab === 'network') self.paint(); throw err; });
        };
    },
    run: function (code) {
        if (!this._okRun) {
            if (!confirm(tl('l.devtools.console_code_runs_inside_berkeos_its'))) return;
            this._okRun = true;
        }
        this.push('in', [code]);
        const run = (src) => new Promise((resolve, reject) => {
            const id = '__dt' + Math.random().toString(36).slice(2);
            window[id] = { ok: (v) => { delete window[id]; resolve(v); }, err: (e) => { delete window[id]; reject(e); } };
            const s = document.createElement('script');
            s.textContent = 'try{window.' + id + '.ok((' + src.replace(/;\s*$/, '') + '\n))}catch(e){window.' + id + '.err(e)}';
            document.head.appendChild(s); s.remove();
            setTimeout(() => { if (window[id]) { delete window[id]; reject(new SyntaxError('syntax')); } }, 50);
        });
        const stmt = (src) => new Promise((resolve, reject) => {
            const s = document.createElement('script'); let failed = null;
            const onerr = (e) => { failed = e.error || new Error(e.message); e.preventDefault(); };
            window.addEventListener('error', onerr, true);
            s.textContent = src; document.head.appendChild(s); s.remove();
            window.removeEventListener('error', onerr, true);
            failed ? reject(failed) : resolve(undefined);
        });
        run(code).then(v => this.push('out', [v]), (e) => {
            if (e && e.message === 'syntax') stmt(code).then(() => this.push('out', ['✓']), (e2) => this.push('error', [e2]));
            else this.push('error', [e]);
        });
    },

    render: function (body) {
        this.host = body; this.hook();
        body.innerHTML = `<div style="height:100%;display:flex;flex-direction:column;background:#161a22;color:#ddd;font:12px ui-monospace,Consolas,monospace">
          <div class="dt-tabs" style="display:flex;gap:2px;background:#0e1117;padding:4px 6px"></div>
          <div class="dt-pane" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>`;
        const tabs = body.querySelector('.dt-tabs');
        [['console', tl('l.devtools.console')], ['elements', tl('l.devtools.elements')], ['network', tl('l.device_center.network')], ['storage', tl('l.device_center.storage')], ['info', tl('l.devtools.info')]].forEach(([id, n]) => {
            const b = document.createElement('button'); b.textContent = n; b.dataset.t = id; b.style.cssText = 'padding:5px 11px;border:0;border-radius:5px;cursor:pointer;font:inherit';
            b.onclick = () => { this.tab = id; this.paint(); }; tabs.appendChild(b);
        });
        this.paint();
    },
    paint: function () {
        if (!this.host) return;
        this.host.querySelectorAll('.dt-tabs button').forEach(b => { const on = b.dataset.t === this.tab; b.style.background = on ? 'var(--accent-color,#00D4FF)' : 'transparent'; b.style.color = on ? '#000' : '#ccc'; });
        const p = this.host.querySelector('.dt-pane'); p.innerHTML = '';
        ({ console: () => this.pConsole(p), elements: () => this.pElements(p), network: () => this.pNet(p), storage: () => this.pStorage(p), info: () => this.pInfo(p) })[this.tab]();
    },

    paintLogs: function () {
        const box = this.host && this.host.querySelector('.dt-logs'); if (!box) return;
        const col = { error: '#ff7b7b', warn: '#ffd166', in: '#7fb2ff', out: '#9be564', info: '#8fd', debug: '#999', log: '#ddd' };
        const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 30;
        box.innerHTML = this.logs.map(l => `<div style="padding:3px 8px;border-bottom:1px solid rgba(255,255,255,.05);color:${col[l.type] || '#ddd'};white-space:pre-wrap;word-break:break-word"><span style="opacity:.4">${l.t}</span> ${l.type === 'in' ? '❯' : l.type === 'out' ? '◂' : ''} ${this.esc(l.text)}</div>`).join('');
        if (atBottom) box.scrollTop = box.scrollHeight;
    },
    pConsole: function (p) {
        p.innerHTML = `<div style="display:flex;gap:6px;padding:4px 6px"><button class="dt-clr" style="padding:3px 9px;border:0;border-radius:4px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer">🚫 ${this.esc(tl('l.devtools.clear'))}</button></div>
          <div class="dt-logs" style="flex:1;overflow:auto"></div>
          <div style="display:flex;border-top:1px solid rgba(255,255,255,.12)"><span style="padding:8px 6px;color:#7fb2ff">❯</span><input class="dt-in" spellcheck="false" autocomplete="off" placeholder="document.title" style="flex:1;background:none;border:0;color:#fff;font:inherit;outline:none;padding:8px 0"></div>`;
        p.querySelector('.dt-clr').onclick = () => { this.logs = []; this.paintLogs(); };
        const inp = p.querySelector('.dt-in');
        inp.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter' && inp.value.trim()) { this.hist.push(inp.value); this.hi = this.hist.length; const c = inp.value; inp.value = ''; this.run(c); }
            else if (e.key === 'ArrowUp' && this.hist.length) { this.hi = Math.max(0, this.hi - 1); inp.value = this.hist[this.hi] || ''; e.preventDefault(); }
            else if (e.key === 'ArrowDown') { this.hi = Math.min(this.hist.length, this.hi + 1); inp.value = this.hist[this.hi] || ''; e.preventDefault(); }
        });
        this.paintLogs(); const box = p.querySelector('.dt-logs'); box.scrollTop = box.scrollHeight;
    },

    pElements: function (p) {
        p.innerHTML = `<div style="display:flex;gap:6px;padding:4px 6px;align-items:center"><button class="dt-pick" style="padding:3px 9px;border:0;border-radius:4px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer">🎯 ${this.esc(tl('l.devtools.pick'))}</button><span style="opacity:.6">${this.esc(tl('l.devtools.click_a_node_to_expand_details'))}</span></div>
          <div style="flex:1;display:flex;min-height:0"><div class="dt-tree" style="flex:1.3;overflow:auto;padding:4px 6px"></div><div class="dt-det" style="flex:1;overflow:auto;padding:6px;border-left:1px solid rgba(255,255,255,.1)"></div></div>`;
        const tree = p.querySelector('.dt-tree'), det = p.querySelector('.dt-det');
        const outline = (el, on) => { if (!el || !el.style) return; if (on) { el._dtOut = el.style.outline; el.style.outline = '2px solid #ff4d94'; } else el.style.outline = el._dtOut || ''; };
        const label = (el) => this.esc(this.fmt(el));
        const show = (el) => {
            this.sel = el; const cs = getComputedStyle(el), r = el.getBoundingClientRect();
            det.innerHTML = `<div style="color:#7fb2ff">${label(el)}</div><div style="opacity:.7;margin:4px 0">${Math.round(r.width)}×${Math.round(r.height)} @ ${Math.round(r.left)},${Math.round(r.top)}</div>` +
                [...el.attributes].map(a => `<div><span style="color:#f9a">${this.esc(a.name)}</span>=<span style="color:#9be564">"${this.esc(a.value.slice(0, 160))}"</span></div>`).join('') +
                `<div style="margin-top:6px;opacity:.7">${['display', 'position', 'color', 'background-color', 'font-size', 'z-index'].map(k => k + ': ' + this.esc(cs.getPropertyValue(k))).join('<br>')}</div>`;
        };
        const node = (el, depth) => {
            const wrap = document.createElement('div'), row = document.createElement('div'), kids = document.createElement('div');
            const has = el.children.length > 0;
            row.style.cssText = 'cursor:pointer;padding:1px 0;white-space:nowrap;padding-left:' + depth * 12 + 'px';
            row.innerHTML = (has ? '▸ ' : '· ') + label(el);
            kids.style.display = 'none';
            row.onmouseenter = () => outline(el, true); row.onmouseleave = () => outline(el, false);
            row.onclick = () => {
                show(el);
                if (!has) return;
                if (kids.style.display === 'none') { if (!kids.firstChild) [...el.children].slice(0, 300).forEach(c => kids.appendChild(node(c, depth + 1))); kids.style.display = 'block'; row.firstChild.textContent = '▾ '; }
                else { kids.style.display = 'none'; row.firstChild.textContent = '▸ '; }
            };
            wrap.append(row, kids); return wrap;
        };
        tree.appendChild(node(document.body, 0));
        p.querySelector('.dt-pick').onclick = () => {
            if (this._picking) return; this._picking = true; let last = null;
            const mv = (e) => { if (last) outline(last, false); last = e.target; outline(last, true); };
            const ck = (e) => { e.preventDefault(); e.stopPropagation(); document.removeEventListener('mouseover', mv, true); document.removeEventListener('click', ck, true); outline(last, false); this._picking = false; show(e.target); console.info('[DevTools] seçildi:', e.target); };
            document.addEventListener('mouseover', mv, true); document.addEventListener('click', ck, true);
        };
    },

    pNet: function (p) {
        p.innerHTML = `<div style="overflow:auto;flex:1">${this.net.length ? this.net.slice().reverse().map(n => `<div style="padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.06);word-break:break-all"><span style="color:${n.status === 'ERR' || n.status >= 400 ? '#ff7b7b' : '#9be564'}">${n.status}</span> <b>${this.esc(n.method)}</b> ${this.esc(n.url.slice(0, 200))} <span style="opacity:.5">${n.ms}ms · ${n.at}</span></div>`).join('') : `<div style="padding:14px;opacity:.6">${this.esc(tl('l.devtools.no_fetch_requests_yet_only_those_mad'))}</div>`}</div>`;
    },

    pStorage: function (p) {
        p.innerHTML = `<div style="display:flex;gap:6px;padding:4px 6px"><input class="dt-f" placeholder="filter" style="flex:1;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.15);border-radius:4px;color:#fff;padding:4px 6px;font:inherit"><span class="dt-sz" style="align-self:center;opacity:.6"></span></div><div class="dt-sl" style="flex:1;overflow:auto"></div>`;
        const f = p.querySelector('.dt-f'), list = p.querySelector('.dt-sl'), sz = p.querySelector('.dt-sz');
        const draw = () => {
            const q = f.value.toLowerCase(), keys = Object.keys(localStorage).filter(k => !q || k.toLowerCase().includes(q)).sort();
            let total = 0; keys.forEach(k => total += k.length + (localStorage.getItem(k) || '').length);
            sz.textContent = keys.length + ' · ' + (total * 2 / 1024).toFixed(1) + ' KB';
            list.innerHTML = '';
            keys.forEach(k => {
                const v = localStorage.getItem(k) || '', row = document.createElement('div');
                row.style.cssText = 'display:flex;gap:6px;padding:3px 8px;border-bottom:1px solid rgba(255,255,255,.06);align-items:flex-start';
                row.innerHTML = `<span style="color:#f9a;flex:0 0 38%;word-break:break-all">${this.esc(k)}</span><span style="flex:1;word-break:break-all;opacity:.85">${this.esc(v.slice(0, 200))}${v.length > 200 ? '…' : ''}</span><button title="edit" style="border:0;background:none;color:#fff;cursor:pointer">✎</button><button title="delete" style="border:0;background:none;color:#fff;cursor:pointer">✕</button>`;
                const [ed, del] = row.querySelectorAll('button');
                ed.onclick = () => { const nv = prompt(k, v); if (nv !== null) { localStorage.setItem(k, nv); draw(); } };
                del.onclick = () => { if (confirm(tl('l.devtools.delete') + k + '?')) { localStorage.removeItem(k); draw(); } };
                list.appendChild(row);
            });
        };
        f.addEventListener('keydown', e => e.stopPropagation()); f.oninput = draw; draw();
    },

    pInfo: function (p) {
        const nav = navigator, perf = performance.getEntriesByType('navigation')[0], mem = performance.memory;
        const rows = [['User-Agent', nav.userAgent], [tl('l.devtools.language'), nav.language], [tl('l.devtools.screen'), screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x'], [tl('l.devtools.viewport'), innerWidth + '×' + innerHeight], [tl('l.devtools.online'), String(nav.onLine)], [tl('l.devtools.cpu_cores'), String(nav.hardwareConcurrency || '?')], [tl('l.devtools.memory_gb'), String(nav.deviceMemory || '?')], [tl('l.devtools.js_heap'), mem ? (mem.usedJSHeapSize / 1048576).toFixed(1) + ' / ' + (mem.jsHeapSizeLimit / 1048576).toFixed(0) + ' MB' : '?'], [tl('l.devtools.load_time'), perf ? Math.round(perf.loadEventEnd) + ' ms' : '?'], [tl('l.devtools.open_windows'), String(document.querySelectorAll('#window-container .window').length)], ['Service Worker', 'serviceWorker' in nav ? (nav.serviceWorker.controller ? 'active' : 'none') : 'n/a'], ['localStorage', Object.keys(localStorage).length + ' keys']];
        p.innerHTML = `<div style="overflow:auto;flex:1;padding:6px 10px">${rows.map(([a, b]) => `<div style="display:flex;gap:10px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06)"><span style="flex:0 0 120px;opacity:.6">${this.esc(a)}</span><span style="word-break:break-all">${this.esc(b)}</span></div>`).join('')}</div>`;
    },
    teardown: function () { this.host = null; }
};
DevTools.hook();
LiteApps.register('devtools', { setup: (win, body) => DevTools.render(body), teardown: () => DevTools.teardown() });
