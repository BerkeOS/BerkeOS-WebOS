
        const TaskMgr = {
            tab: 'proc', sel: null, q: '', paused: false, navOpen: true, perfSel: 'cpu',
            sort: { proc: { c: 'mem', d: -1 }, det: { c: 'name', d: 1 }, hist: { c: 'cpu', d: -1 }, svc: { c: 'name', d: 1 }, start: { c: 'name', d: 1 } },
            open: {}, groups: { apps: true, bg: true, sys: true },
            eff: {}, hist: {}, pids: {}, nextPid: 1204,
            mut: {}, obs: null, prevIO: {}, lastCollect: 0, rows: [], bat: null, gpu: null,
            root: null, built: false, ctx: null,

            S: function() {
                return {
                    nav: { proc: tl('l.task_manager.processes'), perf: tl('l.task_manager.performance'),
                        hist: tl('l.task_manager.app_history'),
                        start: tl('l.task_manager.startup_apps'),
                        users: tl('l.task_manager.users'), det: tl('l.task_manager.details'),
                        svc: tl('l.task_manager.services') },
                    settings: tl('l.berkestudio.settings'),
                    search: tl('l.task_manager.type_a_name_publisher_or_pid_to_sear'),
                    name: tl('l.berkestudio.name'), status: tl('l.device_center.status'),
                    mem: tl('l.settings.memory'), disk: tl('l.task_manager.disk'), net: tl('l.device_center.network'),
                    newTask: tl('l.task_manager.run_new_task'),
                    endTask: tl('l.task_manager.end_task'),
                    effMode: tl('l.task_manager.efficiency_mode'),
                    apps: tl('l.task_manager.apps'),
                    bg: tl('l.task_manager.background_processes'),
                    sys: tl('l.task_manager.berkeos_processes'),
                    none: tl('l.task_manager.no_matching_results'),
                    running: tl('l.task_manager.running'), stopped: tl('l.task_manager.stopped'),
                    enabled: tl('l.task_manager.enabled'), disabled: tl('l.task_manager.disabled')
                };
            },

            esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
            lang: function() { return (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr') || 'tr'; },
            num: function(n, d) { try { return n.toLocaleString(this.lang(), { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return n.toFixed(d); } },
            pct: function(v, d) { const x = this.num(v, d == null ? 0 : d); return this.lang() === 'en' || this.lang() === 'de' ? x + '%' : '%' + x; },
            mb: function(b) {
                const u = this.lang() === 'fr' ? ['Ko', 'Mo', 'Go'] : ['KB', 'MB', 'GB'];
                if (b >= 1073741824) return this.num(b / 1073741824, 1) + ' ' + u[2];
                if (b >= 1048576) return this.num(b / 1048576, 1) + ' ' + u[1];
                return this.num(b / 1024, 1) + ' ' + u[0];
            },
            sec: function() { return this.lang() === 'tr' ? 'sn' : 's'; },
            diskRate: function(bps) { const u = this.lang() === 'fr' ? 'Mo' : 'MB'; return this.num(bps / 1048576, 1) + ' ' + u + '/' + this.sec(); },
            netRate: function(bps) { return this.num(bps * 8 / 1e6, bps * 8 < 1e5 && bps > 0 ? 2 : (bps === 0 ? 0 : 1)) + ' Mb/' + this.sec(); },
            dur: function(ms) { const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = n => String(n).padStart(2, '0'); return (d ? d + ':' : '') + p(h) + ':' + p(m) + ':' + p(x); },
            heat: function(a) { return 'background:rgba(0,103,192,' + (0.10 + Math.min(1, a) * 0.55).toFixed(2) + ')'; },
            pidOf: function(key, fixed) { if (fixed) return fixed; return this.pids[key] || (this.pids[key] = (this.nextPid += 4)); },

            startObs: function() {
                if (this.obs) return;
                const self = this;
                this.obs = new MutationObserver(recs => {
                    for (let i = 0; i < recs.length; i++) {
                        const n = recs[i].target, el = n.nodeType === 1 ? n : n.parentElement;
                        if (!el || !el.closest) continue;
                        const w = el.closest('.window');
                        const k = w ? w.dataset.app : (el.closest('#desktop-widgets') ? '#widgets' : null);
                        if (k) self.mut[k] = (self.mut[k] || 0) + 1;
                    }
                });
                const cfg = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] };
                ['window-container', 'desktop-widgets'].forEach(id => { const e = document.getElementById(id); if (e) this.obs.observe(e, cfg); });
            },

            collect: function() {
                const sm = SystemMonitor, st = sm.stats, now = performance.now();
                const dt = Math.max(0.2, (now - (this.lastCollect || now - 2000)) / 1000);
                this.lastCollect = now;
                const mut = this.mut; this.mut = {};
                const fg = sm.fgApp();
                const dApps = (typeof BerkeDW !== 'undefined' && BerkeDW.apps) || [];
                const P = [];
                let winNodes = 0, totalMut = 0;

                document.querySelectorAll('#window-container .window').forEach(w => {
                    const id = w.dataset.app, app = dApps.find(a => a.id === id);
                    const min = w.classList.contains('minimized');
                    const nodes = w.getElementsByTagName('*').length; winNodes += nodes;
                    const canv = [].slice.call(w.querySelectorAll('canvas')), media = [].slice.call(w.querySelectorAll('video,audio')), ifr = [].slice.call(w.querySelectorAll('iframe'));
                    const playing = media.filter(m => !m.paused && !m.ended).length;
                    const m = mut[id] || 0; totalMut += m;
                    const eff = !!this.eff[id];
                    let cw = 0.2 + m * 0.25 + (min ? 0 : canv.length * 3) + playing * 10 + (min ? 0 : ifr.length * 1.5) + (id === fg ? 1.5 : 0);
                    if (eff) cw *= 0.3;
                    const kids = [];
                    canv.forEach(c => kids.push({ name: 'Canvas ' + c.width + '×' + c.height, desc: tl('l.task_manager.drawing_surface') }));
                    media.forEach(c => kids.push({ name: (c.tagName === 'VIDEO' ? 'Video' : 'Audio') + (c.paused ? '' : ' ▶'), desc: c.currentSrc ? c.currentSrc.slice(0, 60) : '' }));
                    ifr.forEach(c => { let h = ''; try { h = new URL(c.src, location.href).host; } catch (e) {} kids.push({ name: 'iframe' + (h ? ' — ' + h : ''), desc: tl('l.task_manager.embedded_page') }); });
                    P.push({ key: 'app:' + id, kind: 'app', appId: id, name: app ? app.name : id, icon: app ? app.icon : '📦', win: w, pid: this.pidOf('app:' + id), cw: cw, mw: nodes + canv.reduce((a, c) => a + c.width * c.height / 2500, 0) + media.length * 1500 + ifr.length * 3500 + 300,
                        status: eff ? 'eff' : (min ? 'min' : ''), killable: true, kids: kids, nodes: nodes, desc: app ? (app.category || '') : '', user: true });
                });

                try { if (navigator.serviceWorker && navigator.serviceWorker.controller) P.push({ key: 'bg:sw', kind: 'bg', name: 'Service Worker', icon: '🛰️', pid: this.pidOf('bg:sw'), cw: 0.1, mw: 400, desc: 'service-worker.js', kids: [] }); } catch (e) {}
                if (typeof Lite4 !== 'undefined' && Lite4.services) {
                    Lite4.services.all().forEach(s => { if (Lite4.services.isRunning(s.id)) P.push({ key: 'svc:' + s.id, kind: 'bg', svcId: s.id, name: tl('l.task_manager.service') + ': ' + s.name, icon: s.icon, pid: this.pidOf('svc:' + s.id), cw: 0.15, mw: 900, killable: true, desc: s.desc, kids: [], user: s.kind === 'user' }); });
                }
                let wpW = 0, wpMem = 2000;
                document.querySelectorAll('video,canvas').forEach(el => {
                    if (el.closest('.window,#desktop-widgets,#sysmonitor-widget')) return;
                    if (!/wall|galaxy|hexell|live|bg/i.test((el.id || '') + ' ' + (el.className || ''))) return;
                    wpW += el.tagName === 'VIDEO' ? (el.paused ? 0.3 : 12) : 10; wpMem += el.tagName === 'VIDEO' ? 1500 : (el.width * el.height || 0) / 2500;
                });
                if (wpW) P.push({ key: 'bg:wall', kind: 'bg', name: tl('l.task_manager.wallpaper_engine'), icon: '🖼️', pid: this.pidOf('bg:wall'), cw: wpW, mw: wpMem, desc: tl('l.task_manager.live_3d_wallpaper'), kids: [] });
                const wd = document.getElementById('desktop-widgets');
                if (wd) { const n = wd.getElementsByTagName('*').length; P.push({ key: 'bg:widgets', kind: 'bg', name: tl('l.task_manager.desktop_widgets'), icon: '🧩', pid: this.pidOf('bg:widgets'), cw: 0.4 + (mut['#widgets'] || 0) * 0.25, mw: n + 200, desc: n + ' ' + tl('l.task_manager.elements'), kids: [] }); }

                const other = Math.max(0, st.nodes - winNodes - (wd ? wd.getElementsByTagName('*').length : 0));
                P.push({ key: 'sys:kernel', kind: 'sys', name: 'BerkeOS ' + tl('l.task_manager.kernel'), icon: '⚙️', pid: 4, cw: 1.5, mw: other + 6000, desc: 'js/core', kids: [] });
                P.push({ key: 'sys:dwm', kind: 'sys', name: tl('l.task_manager.desktop_window_manager'), icon: '🖥️', pid: 1008, cw: 0.5 + totalMut * 0.02, mw: 2500 + P.length * 40, desc: 'windows.js', kids: [] });

                let sc = 0, sm2 = 0; P.forEach(p => { sc += p.cw; sm2 += p.mw; });
                const io = sm.ioByApp, prev = this.prevIO, cur = {};
                Object.keys(io).forEach(k => cur[k] = { disk: io[k].disk, net: io[k].net });
                P.forEach(p => {
                    p.cpu = sm.cpuF * p.cw / (sc || 1);
                    p.memB = st.heapUsed * p.mw / (sm2 || 1);
                    const id = p.kind === 'app' ? p.appId : (p.key === 'sys:kernel' ? 'kernel' : null);
                    const a = id && cur[id], b = (id && prev[id]) || { disk: 0, net: 0 };
                    p.dBytes = a ? Math.max(0, a.disk - b.disk) : 0; p.nBytes = a ? Math.max(0, a.net - b.net) : 0;
                    p.diskBps = p.dBytes / dt; p.netBps = p.nBytes / dt;
                    if (p.kind === 'app') {
                        const h = this.hist[p.appId] || (this.hist[p.appId] = { name: p.name, icon: p.icon, cpuSec: 0, net: 0, disk: 0, since: Date.now() });
                        h.name = p.name; h.cpuSec += p.cpu / 100 * dt; h.net += p.nBytes; h.disk += p.dBytes;
                    }
                });
                this.prevIO = cur;
                this.rows = P;
                return P;
            },

            cell: function(v, max, txt) { return '<div class="c n" style="' + this.heat(max ? v / max : 0) + '">' + txt + '</div>'; },
            sortRows: function(rows, key, tab) {
                const s = this.sort[tab], k = key || s.c, d = s.d;
                const val = r => k === 'name' ? String(r.name || '').toLowerCase() : k === 'pid' ? r.pid : k === 'cpu' ? r.cpu : k === 'mem' ? r.memB : k === 'disk' ? r.diskBps : k === 'net' ? r.netBps : k === 'status' ? (r.status || '') : (r[k] == null ? 0 : r[k]);
                return rows.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * d; });
            },
            filt: function(rows) { const q = this.q.trim().toLowerCase(); return q ? rows.filter(r => String(r.name).toLowerCase().includes(q) || String(r.appId || r.svcId || '').toLowerCase().includes(q) || String(r.pid).includes(q) || String(r.desc || '').toLowerCase().includes(q)) : rows; },
            iconImg: function(src) { return '<img class="ico" src="' + this.esc(src) + '" alt="" draggable="false" style="width:16px;height:16px;object-fit:contain;vertical-align:middle;flex:none">'; },
            iconOf: function(r) {
                try {
                    if (r.kind === 'app') {
                        let custom = null;
                        try { if (typeof AppContextMenu !== 'undefined') custom = AppContextMenu.loadIcons()[r.appId]; } catch (e) {}
                        if (custom && /^data:image\//i.test(custom)) return this.iconImg(custom);
                        if (typeof AppIcons !== 'undefined' && AppIcons.has(r.appId)) return AppIcons.html(r.appId, r.icon, 16);
                    }
                    const ic = String(r.icon || '');
                    if (/^data:image\//i.test(ic)) return this.iconImg(ic);
                    if (/^(https?:|blob:|\.{0,2}\/)/i.test(ic) || /\.(png|jpe?g|webp|svg|gif|ico)(\?.*)?$/i.test(ic)) return this.iconImg(ic);
                } catch (e) {}
                return '<span class="ico">' + this.esc(r.icon || '📦') + '</span>';
            },
            leaf: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#4cd97b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.3 5.5-6.5"/></svg>',
            pause: '<svg viewBox="0 0 24 24" width="13" height="13" fill="#8a94a3"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
            chev: function(open) { return '<svg class="chev' + (open ? ' o' : '') + '" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'; },
            ni: {
                proc: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
                perf: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M6 14l3-4 3 3 3-6 3 5"/>',
                hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
                start: '<path d="M5 15c0-4 3-8 9-11 1 5-1 9-4 12l-3 1z"/><path d="M9 17l-3 3M5 21l2-2"/>',
                users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.8 0 4.5 1.8 4.5 4.5"/>',
                det: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
                svc: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
                settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
                menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
            },

            headCols: function(S) {
                const sm = SystemMonitor, s = this.sort.proc;
                const h = (k, big, label, w) => '<div class="hc n' + (s.c === k ? ' s' : '') + '" data-sort="' + k + '">' + (s.c === k ? '<span class="sa">' + (s.d < 0 ? '⌄' : '⌃') + '</span>' : '') + '<b>' + big + '</b><span>' + label + '</span></div>';
                return '<div class="hc l" data-sort="name"><span>' + S.name + '</span></div><div class="hc" data-sort="status"><span>' + S.status + '</span></div>' +
                    h('cpu', this.pct(sm.cpuF, 0), 'CPU') + h('mem', this.pct(sm.ram, 0), S.mem) + h('disk', this.pct(sm.disk, 0), S.disk) + h('net', this.pct(sm.net, 0), S.net);
            },
            rowHTML: function(r, S, mx, depth) {
                const key = r.key, openK = !!this.open[key], has = r.kids && r.kids.length;
                const stat = r.status === 'eff' ? this.leaf : (r.status === 'min' ? this.pause : '');
                return '<div class="r' + (this.sel === key ? ' sel' : '') + '" data-k="' + this.esc(key) + '" data-kind="' + r.kind + '">' +
                    '<div class="c nm" style="padding-left:' + (8 + depth * 18) + 'px"><span class="tg" data-tg="' + (has ? this.esc(key) : '') + '">' + (has ? this.chev(openK) : '') + '</span>' + this.iconOf(r) + '<span class="t" title="' + this.esc(r.name) + '">' + this.esc(r.name) + (has ? ' <i>(' + r.kids.length + ')</i>' : '') + '</span></div>' +
                    '<div class="c st">' + stat + '</div>' +
                    this.cell(r.cpu, mx.cpu, this.pct(r.cpu, 1)) + this.cell(r.memB, mx.mem, this.mb(r.memB)) + this.cell(r.diskBps, mx.disk, this.diskRate(r.diskBps)) + this.cell(r.netBps, mx.net, this.netRate(r.netBps)) + '</div>' +
                    (has && openK ? r.kids.map(k => '<div class="r kid"><div class="c nm" style="padding-left:' + (8 + (depth + 1) * 18 + 16) + 'px"><span class="t dim">' + this.esc(k.name) + '</span></div><div class="c st"></div><div class="c n dim" style="grid-column:span 4;text-align:left;padding-left:10px">' + this.esc(k.desc || '') + '</div></div>').join('') : '');
            },
            procHTML: function(S) {
                const P = this.rows, mx = { cpu: 25, mem: 1, disk: 2e6, net: 2e5 };
                P.forEach(p => { mx.mem = Math.max(mx.mem, p.memB); });
                let out = '<div class="th">' + this.headCols(S) + '</div><div class="tb">';
                let any = false;
                [['apps', S.apps, 'app'], ['bg', S.bg, 'bg'], ['sys', S.sys, 'sys']].forEach(g => {
                    const rows = this.sortRows(this.filt(P.filter(p => p.kind === g[2])), null, 'proc');
                    if (!rows.length) return; any = true;
                    const o = this.groups[g[0]];
                    out += '<div class="gh" data-grp="' + g[0] + '">' + this.chev(o) + '<span>' + g[1] + ' (' + rows.length + ')</span></div>';
                    if (o) out += rows.map(r => this.rowHTML(r, S, mx, 0)).join('');
                });
                if (!any) out += '<div class="empty">' + S.none + '</div>';
                return out + '</div>';
            },

            getGPU: function() {
                if (this.gpu) return this.gpu;
                let g = { r: '—', v: '—' };
                try {
                    const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
                    if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = e ? { r: gl.getParameter(e.UNMASKED_RENDERER_WEBGL), v: gl.getParameter(e.UNMASKED_VENDOR_WEBGL) } : { r: gl.getParameter(gl.RENDERER), v: gl.getParameter(gl.VENDOR) }; }
                } catch (e) {}
                return (this.gpu = g);
            },
            perfData: function(k) {
                const sm = SystemMonitor, st = sm.stats, c = navigator.connection || {}, S = this.S();
                const kv = (a, b) => [a, b], up = this.dur(performance.now());
                const online = navigator.onLine ? tl('l.devtools.online') : tl('l.task_manager.offline');
                if (k === 'cpu') return { title: 'CPU', sub: tl('l.task_manager.main_thread_load_measured'), color: '#17a2d8', hist: sm.history.cpu, max: 100, big: this.pct(sm.cpuF, 1), small: this.pct(sm.cpuF, 0),
                    stats: [kv(tl('l.task_manager.utilization_2'), this.pct(sm.cpuF, 1)), kv(tl('l.task_manager.logical_processors'), navigator.hardwareConcurrency || '?'),
                        kv(tl('l.task_manager.processes'), this.rows.length), kv(tl('l.task_manager.threads_incl_workers'), 1 + this.rows.filter(r => r.svcId).length),
                        kv(tl('l.task_manager.long_tasks_last_interval'), this.num(st.busyMs, 0) + ' ms'), kv(tl('l.task_manager.event_loop_lag'), this.num(st.lagMs, 0) + ' ms'),
                        kv(tl('l.task_manager.frame_time'), this.num(st.frameMs, 1) + ' ms'), kv(tl('l.task_manager.up_time'), up),
                        kv(tl('l.device_center.platform'), navigator.platform || '?')] };
                if (k === 'mem') return { title: S.mem, sub: tl('l.task_manager.js_heap_performance_memory') + (st.memReal ? '' : ' ~'), color: '#8b3fc7', hist: sm.history.ram, max: 100, big: this.mb(st.heapUsed) + ' / ' + this.mb(st.heapTotal), small: this.pct(sm.ram, 0),
                    stats: [kv(tl('l.task_manager.in_use'), this.mb(st.heapUsed)), kv(tl('l.task_manager.allocated_heap'), this.mb(st.heapTotal)), kv(tl('l.task_manager.heap_limit'), this.mb(st.heapLimit)),
                        kv(tl('l.task_manager.fill'), this.pct(sm.ram, 0)), kv(tl('l.task_manager.dom_nodes'), this.num(st.nodes, 0)), kv(tl('l.task_manager.device_memory_approx'), navigator.deviceMemory ? '≥ ' + navigator.deviceMemory + ' GB' : '—'),
                        kv(tl('l.device_center.storage'), this.mb(st.storageUsed) + ' / ' + this.mb(st.storageQuota))] };
                if (k === 'disk') return { title: S.disk + ' (' + tl('l.device_center.storage') + ')', sub: tl('l.task_manager.localstorage_indexeddb_writes'), color: '#4caf50', hist: sm.history.disk, max: 100, big: this.diskRate(st.diskBps), small: this.pct(sm.disk, 0),
                    stats: [kv(tl('l.task_manager.write_rate'), this.diskRate(st.diskBps)), kv(tl('l.task_manager.total_written'), this.mb(st.diskTotal)),
                        kv(tl('l.task_manager.used_space'), this.mb(st.storageUsed)), kv(tl('l.task_manager.quota'), this.mb(st.storageQuota)),
                        kv(tl('l.task_manager.fill'), st.storageQuota ? this.pct(100 * st.storageUsed / st.storageQuota, 2) : '—'), kv('localStorage', Object.keys(localStorage).length + ' ' + tl('l.api_key_manager.keys'))] };
                if (k === 'net') return { title: S.net + ' (' + (c.type || c.effectiveType || '—').toString().toUpperCase() + ')', sub: tl('l.task_manager.resource_timing_navigator_connection'), color: '#d97c0c', hist: sm.history.net, max: 100, big: this.netRate(st.netBps), small: this.pct(sm.net, 0),
                    stats: [kv(tl('l.task_manager.throughput'), this.netRate(st.netBps)), kv(tl('l.task_manager.total_transferred'), this.mb(st.netTotal)), kv(tl('l.task_manager.requests'), this.num(st.netReq, 0)),
                        kv(tl('l.task_manager.connection_type'), (c.effectiveType || '—').toString().toUpperCase()), kv(tl('l.task_manager.downlink_est'), c.downlink ? c.downlink + ' Mb/' + this.sec() : '—'),
                        kv('RTT', c.rtt != null ? c.rtt + ' ms' : '—'), kv(tl('l.task_manager.data_saver'), c.saveData ? tl('l.settings.on') : tl('l.personalization.off')), kv(tl('l.device_center.status'), online)] };
                if (k === 'gpu') { const g = this.getGPU(); return { title: 'GPU', sub: String(g.r).slice(0, 60), color: '#17a2d8', hist: sm.history.cpu.map((_, i) => 0), max: 100, big: st.fps + ' FPS', small: st.fps + ' FPS', fpsMode: true,
                    stats: [kv(tl('l.task_manager.renderer'), g.r), kv(tl('l.task_manager.vendor'), g.v), kv('FPS', st.fps), kv(tl('l.task_manager.frame_time'), this.num(st.frameMs, 1) + ' ms'),
                        kv(tl('l.devtools.screen'), screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x'), kv('WebGL', (document.createElement('canvas').getContext('webgl2') ? '2' : '1'))] }; }
                if (k === 'bat' && this.bat) return { title: tl('l.device_center.battery'), sub: this.bat.charging ? tl('l.task_manager.charging') : tl('l.task_manager.on_battery'), color: '#4cd97b', hist: [], max: 100, big: this.pct(this.bat.level * 100, 0), small: this.pct(this.bat.level * 100, 0), noGraph: true,
                    stats: [kv(tl('l.task_manager.level'), this.pct(this.bat.level * 100, 0)), kv(tl('l.device_center.charging'), this.bat.charging ? '✓' : '—'), kv(tl('l.task_manager.time_left'), isFinite(this.bat.dischargingTime) && !this.bat.charging ? this.dur(this.bat.dischargingTime * 1000) : '—')] };
                return this.perfData('cpu');
            },
            perfHTML: function(S) {
                const cards = [['cpu', 'CPU'], ['mem', S.mem], ['disk', S.disk], ['net', S.net], ['gpu', 'GPU']];
                if (this.bat) cards.push(['bat', tl('l.device_center.battery')]);
                return '<div class="pf"><div class="pl">' + cards.map(c => { const d = this.perfData(c[0]); return '<div class="pc' + (this.perfSel === c[0] ? ' a' : '') + '" data-pf="' + c[0] + '"><canvas data-spark="' + c[0] + '" width="60" height="38"></canvas><div><b>' + c[1] + '</b><span data-pv="' + c[0] + '">' + this.esc(d.small) + '</span></div></div>'; }).join('') + '</div>' +
                    '<div class="pr" id="tm2-pr"></div></div>';
            },
            perfFill: function() {
                const pr = this.root.querySelector('#tm2-pr'); if (!pr) return;
                const d = this.perfData(this.perfSel);
                if (!pr.dataset.k || pr.dataset.k !== this.perfSel) {
                    pr.dataset.k = this.perfSel;
                    pr.innerHTML = '<div class="ph"><h2>' + this.esc(d.title) + '</h2><span class="sub"></span></div>' + (d.noGraph ? '' : '<div class="pgl"><span>' + (d.fpsMode ? 'FPS' : tl('l.task_manager.utilization')) + '</span><span>' + (d.fpsMode ? '60' : '100%') + '</span></div><canvas class="pg" id="tm2-pg"></canvas><div class="pgl"><span>' + tl('l.task_manager.2_minutes') + '</span><span>0</span></div>') + '<div class="big"></div><div class="sg"></div>' +
                        '<div class="note">' + tl('l.task_manager.values_are_measured_from_browser_api') + '</div>';
                }
                pr.querySelector('.sub').textContent = d.sub; pr.querySelector('.big').innerHTML = '<span style="color:' + d.color + '">' + this.esc(d.big) + '</span>';
                pr.querySelector('.sg').innerHTML = d.stats.map(s => '<div><span>' + this.esc(s[0]) + '</span><b>' + this.esc(s[1]) + '</b></div>').join('');
                if (!d.noGraph) { const g = d.fpsMode ? SystemMonitor.history.cpu.map(() => 0) : d.hist; drawTaskMgrSpark(null, d.fpsMode ? this.fpsHist() : g, d.color, { el: pr.querySelector('#tm2-pg'), grid: true, max: d.fpsMode ? 60 : 100 }); }
                this.root.querySelectorAll('canvas[data-spark]').forEach(cv => {
                    const k = cv.dataset.spark, x = this.perfData(k); const v = this.root.querySelector('[data-pv="' + k + '"]'); if (v) v.textContent = x.small;
                    if (!x.noGraph) drawTaskMgrSpark(null, k === 'gpu' ? this.fpsHist() : x.hist, x.color, { el: cv, max: k === 'gpu' ? 60 : 100 });
                });
            },
            fpsH: [],
            fpsHist: function() { return this.fpsH; },

            tableHTML: function(cols, rows, tab, S) {
                const s = this.sort[tab];
                return '<div class="th gen" style="grid-template-columns:' + cols.map(c => c.w).join(' ') + '">' + cols.map(c => '<div class="hc' + (c.n ? ' n' : ' l') + (s.c === c.k ? ' s' : '') + '" data-sort="' + c.k + '"><span>' + c.t + (s.c === c.k ? ' ' + (s.d < 0 ? '⌄' : '⌃') : '') + '</span></div>').join('') + '</div>' +
                    '<div class="tb">' + (rows.length ? rows.map(r => '<div class="r gen' + (this.sel === r.key ? ' sel' : '') + '" data-k="' + this.esc(r.key) + '" data-kind="' + (r.kind || '') + '" style="grid-template-columns:' + cols.map(c => c.w).join(' ') + '">' + cols.map(c => '<div class="c' + (c.n ? ' n' : '') + '"' + (c.n && c.heat ? ' style="' + this.heat(c.heat(r)) + '"' : '') + '>' + c.f(r) + '</div>').join('') + '</div>').join('') : '<div class="empty">' + S.none + '</div>') + '</div>';
            },
            detHTML: function(S) {
                const nm = r => '<span style="display:inline-flex;gap:6px;align-items:center">' + this.iconOf(r) + this.esc(r.name) + '</span>';
                const cols = [{ k: 'name', t: S.name, w: 'minmax(180px,1.6fr)', f: nm }, { k: 'pid', t: 'PID', w: '70px', n: 1, f: r => r.pid }, { k: 'status', t: S.status, w: '110px', f: r => r.status === 'eff' ? tl('l.task_manager.efficiency') : (r.status === 'min' ? tl('l.task_manager.minimized') : S.running) },
                    { k: 'user', t: tl('l.task_manager.user_name'), w: '110px', f: r => this.esc(r.kind === 'sys' ? 'SYSTEM' : this.userName()) }, { k: 'cpu', t: 'CPU', w: '80px', n: 1, heat: r => r.cpu / 25, f: r => this.pct(r.cpu, 1) },
                    { k: 'mem', t: S.mem, w: '100px', n: 1, f: r => this.mb(r.memB) }, { k: 'desc', t: tl('l.task_manager.description'), w: 'minmax(140px,1fr)', f: r => this.esc(r.desc || '') }];
                return this.tableHTML(cols, this.sortRows(this.filt(this.rows), null, 'det'), 'det', S);
            },
            userName: function() { try { return SystemUsers.getActiveUsername(); } catch (e) { return 'User'; } },
            svcRows: function() {
                if (typeof Lite4 === 'undefined' || !Lite4.services) return [];
                const sv = Lite4.services, auto = sv.enabled();
                return sv.all().map(s => ({ key: 'svc:' + s.id, kind: 'svc', svcId: s.id, name: s.name, icon: s.icon, desc: s.desc, pid: sv.isRunning(s.id) ? this.pidOf('svc:' + s.id) : 0, run: sv.isRunning(s.id), auto: !!auto[s.id], grp: s.kind === 'user' ? tl('l.task_manager.user') : 'BerkeOS', status: sv.isRunning(s.id) ? 1 : 0 }));
            },
            svcHTML: function(S) {
                const cols = [{ k: 'name', t: S.name, w: 'minmax(160px,1.2fr)', f: r => '<span style="display:inline-flex;gap:6px;align-items:center"><span class="ico">' + this.esc(r.icon) + '</span>' + this.esc(r.name) + '</span>' }, { k: 'pid', t: 'PID', w: '70px', n: 1, f: r => r.pid || '' },
                    { k: 'desc', t: tl('l.task_manager.description'), w: 'minmax(160px,1.6fr)', f: r => this.esc(r.desc) }, { k: 'status', t: S.status, w: '110px', f: r => r.run ? '<span style="color:#4cd97b">● ' + S.running + '</span>' : '○ ' + S.stopped },
                    { k: 'grp', t: tl('l.task_manager.group'), w: '90px', f: r => this.esc(r.grp) }, { k: 'act', t: '', w: '90px', f: r => '<button class="b sm" data-svc="' + this.esc(r.svcId) + '" data-do="' + (r.run ? 'stop' : 'start') + '">' + (r.run ? tl('l.handoff.stop') : tl('l.task_manager.start')) + '</button>' }];
                return this.tableHTML(cols, this.sortRows(this.filt(this.svcRows()), null, 'svc'), 'svc', S);
            },
            startHTML: function(S) {
                const nav = performance.getEntriesByType('navigation')[0], boot = nav && nav.loadEventEnd ? this.num(nav.loadEventEnd / 1000, 1) + ' ' + this.sec() : '—';
                const cols = [{ k: 'name', t: S.name, w: 'minmax(180px,1.4fr)', f: r => '<span style="display:inline-flex;gap:6px;align-items:center"><span class="ico">' + this.esc(r.icon) + '</span>' + this.esc(r.name) + '</span>' }, { k: 'grp', t: tl('l.task_manager.publisher'), w: '120px', f: r => this.esc(r.grp) },
                    { k: 'auto', t: S.status, w: '120px', f: r => r.auto ? '<span style="color:#4cd97b">' + S.enabled + '</span>' : S.disabled }, { k: 'status', t: tl('l.task_manager.now'), w: '110px', f: r => r.run ? S.running : S.stopped },
                    { k: 'act', t: '', w: '130px', f: r => '<button class="b sm" data-svc="' + this.esc(r.svcId) + '" data-do="' + (r.auto ? 'noauto' : 'auto') + '">' + (r.auto ? tl('l.task_manager.disable') : tl('l.task_manager.enable')) + '</button>' }];
                return '<div class="bar-note">' + tl('l.task_manager.last_boot_time') + ': <b>' + boot + '</b></div>' + this.tableHTML(cols, this.sortRows(this.filt(this.svcRows()), null, 'start'), 'start', S);
            },
            histHTML: function(S) {
                const rows = Object.keys(this.hist).map(k => Object.assign({ key: 'h:' + k, kind: 'hist', appId: k, pid: 0 }, this.hist[k], { cpu: this.hist[k].cpuSec, memB: 0, netBps: this.hist[k].net, diskBps: this.hist[k].disk }));
                const cols = [{ k: 'name', t: S.name, w: 'minmax(180px,1.4fr)', f: r => '<span style="display:inline-flex;gap:6px;align-items:center">' + this.iconOf({ kind: 'app', appId: r.appId, icon: r.icon }) + this.esc(r.name) + '</span>' },
                    { k: 'cpu', t: tl('l.task_manager.cpu_time'), w: '110px', n: 1, heat: r => r.cpuSec / 5, f: r => this.num(r.cpuSec, 2) + ' ' + this.sec() },
                    { k: 'net', t: S.net, w: '110px', n: 1, f: r => this.mb(r.net) }, { k: 'disk', t: S.disk + ' ' + tl('l.task_manager.writes'), w: '120px', n: 1, f: r => this.mb(r.disk) }];
                return '<div class="bar-note">' + tl('l.task_manager.measured_while_task_manager_is_open') + '</div>' +
                    '<div class="th gen" style="grid-template-columns:' + cols.map(c => c.w).join(' ') + '">' + cols.map(c => '<div class="hc' + (c.n ? ' n' : ' l') + '" data-sort="' + c.k + '"><span>' + c.t + '</span></div>').join('') + '</div><div class="tb">' +
                    (rows.length ? this.sortRows(this.filt(rows), null, 'hist').map(r => '<div class="r gen" style="grid-template-columns:' + cols.map(c => c.w).join(' ') + '">' + cols.map(c => '<div class="c' + (c.n ? ' n' : '') + '"' + (c.n && c.heat ? ' style="' + this.heat(c.heat(r)) + '"' : '') + '>' + c.f(r) + '</div>').join('') + '</div>').join('') : '<div class="empty">' + S.none + '</div>') + '</div>';
            },
            usersHTML: function(S) {
                const sm = SystemMonitor, apps = this.rows.filter(r => r.kind === 'app'), me = this.userName(), o = !!this.open['u:me'];
                let all = [];
                try { all = SystemUsers.getAll(); } catch (e) {}
                const tot = this.rows.reduce((a, r) => { a.mem += r.memB; a.d += r.diskBps; a.n += r.netBps; return a; }, { mem: 0, d: 0, n: 0 });
                const row = (u, active) => '<div class="r" data-k="' + (active ? 'u:me' : 'u:' + this.esc(u.name)) + '"><div class="c nm"><span class="tg" data-tg="' + (active ? 'u:me' : '') + '">' + (active ? this.chev(o) : '') + '</span><span class="ico">👤</span><span class="t">' + this.esc(u.name) + (active ? ' <i>(' + tl('l.task_manager.you') + ')</i>' : '') + '</span></div><div class="c st">' + (active ? S.running : tl('l.task_manager.signed_out')) + '</div>' +
                    (active ? this.cell(sm.cpuF, 25, this.pct(sm.cpuF, 1)) + this.cell(tot.mem, tot.mem, this.mb(tot.mem)) + this.cell(tot.d, 2e6, this.diskRate(tot.d)) + this.cell(tot.n, 2e5, this.netRate(tot.n)) : '<div class="c n"></div><div class="c n"></div><div class="c n"></div><div class="c n"></div>') + '</div>';
                const list = all.length ? all : [{ name: me }];
                return '<div class="th">' + this.headCols(S).replace(/data-sort="[a-z]+"/g, '') + '</div><div class="tb">' + list.map(u => row(u, u.name === me)).join('') +
                    (o ? apps.map(a => '<div class="r kid"><div class="c nm" style="padding-left:44px">' + this.iconOf(a) + '<span class="t">' + this.esc(a.name) + '</span></div><div class="c st"></div>' + this.cell(a.cpu, 25, this.pct(a.cpu, 1)) + this.cell(a.memB, tot.mem / 4 || 1, this.mb(a.memB)) + this.cell(a.diskBps, 2e6, this.diskRate(a.diskBps)) + this.cell(a.netBps, 2e5, this.netRate(a.netBps)) + '</div>').join('') : '') + '</div>';
            },

            build: function(win) {
                const body = win.querySelector('.window-body'), S = this.S();
                if (!document.getElementById('tm2-style')) { const st = document.createElement('style'); st.id = 'tm2-style'; st.textContent = this.css(); document.head.appendChild(st); }
                body.innerHTML = '<div class="tm2">' +
                    '<nav class="nv"><button class="ni" data-nav="menu" title="">' + this.svg(this.ni.menu) + '</button>' +
                    ['proc', 'perf', 'hist', 'start', 'users', 'det', 'svc'].map(k => '<button class="ni" data-nav="' + k + '">' + this.svg(this.ni[k]) + '<span>' + S.nav[k] + '</span></button>').join('') +
                    '<div class="gr"></div><button class="ni" data-nav="settings">' + this.svg(this.ni.settings) + '<span>' + S.settings + '</span></button></nav>' +
                    '<section class="mn"><header class="hd"><h1></h1><div class="sr"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="text" spellcheck="false"></div><div class="ac"></div></header>' +
                    '<div class="ct"></div></section><div class="pop" hidden></div></div>';
                this.root = body.querySelector('.tm2'); this.built = true;
                const R = this.root, self = this;
                R.querySelector('.sr input').addEventListener('input', e => { self.q = e.target.value; self.paint(true); });
                R.addEventListener('click', e => self.onClick(e));
                R.addEventListener('dblclick', e => { const r = e.target.closest('.r[data-k]'); if (r && self.rowByKey(r.dataset.k)) { self.open[r.dataset.k] = !self.open[r.dataset.k]; self.paint(true); } });
                R.addEventListener('contextmenu', e => self.onCtx(e));
                R.tabIndex = 0;
                try {
                    if (this.ro) this.ro.disconnect();
                    this.ro = new ResizeObserver(() => {
                        const w = R.clientWidth, slim = w < 900, nar = (w - (slim || !this.navOpen ? 52 : 236)) < 700;
                        if (slim !== !!this.autoSlim) { this.autoSlim = slim; R.classList.toggle('slim', !this.navOpen || slim); }
                        R.classList.toggle('narrow', nar);
                    });
                    this.ro.observe(R);
                } catch (e) {}
                R.addEventListener('keydown', e => { if (e.key === 'Delete' && self.sel) self.endSel(); });
            },
            svg: function(p) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; },
            rowByKey: function(k) { return this.rows.find(r => r.key === k); },
            actionsHTML: function(S) {
                if (this.tab !== 'proc' && this.tab !== 'det') return '<button class="b" data-act="new">' + this.svg('<path d="M12 5v14M5 12h14"/>') + '<span>' + S.newTask + '</span></button>';
                const r = this.sel && this.rowByKey(this.sel), can = r && r.killable;
                return '<button class="b" data-act="new">' + this.svg('<path d="M12 5v14M5 12h14"/>') + '<span>' + S.newTask + '</span></button><i class="sp"></i>' +
                    '<button class="b" data-act="end"' + (can ? '' : ' disabled') + '>' + this.svg('<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>') + '<span>' + S.endTask + '</span></button>' +
                    '<button class="b" data-act="eff"' + (r && r.kind === 'app' ? '' : ' disabled') + '>' + this.svg('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/>') + '<span>' + S.effMode + '</span></button>';
            },
            paint: function(force) {
                if (!this.built || !this.root || !this.root.isConnected) return;
                if (this.paused && !force) return;
                const S = this.S(), R = this.root, ct = R.querySelector('.ct');
                this.collect();
                this.fpsH.push(SystemMonitor.stats.fps); while (this.fpsH.length > SystemMonitor.HIST) this.fpsH.shift();
                R.classList.toggle('slim', !this.navOpen || !!this.autoSlim);
                R.querySelectorAll('.nv .ni[data-nav]').forEach(b => b.classList.toggle('a', b.dataset.nav === this.tab));
                R.querySelector('h1').textContent = S.nav[this.tab] || '';
                R.querySelector('.sr input').placeholder = S.search;
                R.querySelector('.ac').innerHTML = this.actionsHTML(S);
                if (this.tab === 'perf') {
                    if (!ct.querySelector('.pf')) ct.innerHTML = this.perfHTML(S);
                    ct.querySelectorAll('.pc').forEach(c => c.classList.toggle('a', c.dataset.pf === this.perfSel));
                    this.perfFill();
                    try { if (!this.bat && !this.batReq && navigator.getBattery) { this.batReq = true; navigator.getBattery().then(b => { this.bat = b; ct.querySelector('.pf') && (ct.innerHTML = ''); }).catch(() => {}); } } catch (e) {}
                    return;
                }
                const tb = ct.querySelector('.tb'), top = tb ? tb.scrollTop : 0;
                const html = { proc: () => this.procHTML(S), hist: () => this.histHTML(S), start: () => this.startHTML(S), users: () => this.usersHTML(S), det: () => this.detHTML(S), svc: () => this.svcHTML(S) }[this.tab]();
                ct.innerHTML = html;
                const nt = ct.querySelector('.tb'); if (nt) nt.scrollTop = top;
            },

            endSel: function() { const r = this.sel && this.rowByKey(this.sel); if (r) this.endRow(r); },
            endRow: function(r) {
                if (r.kind === 'app') taskManagerKill(r.appId);
                else if (r.svcId && typeof Lite4 !== 'undefined') Lite4.services.stop(r.svcId);
            },
            toggleEff: function(r) {
                if (!r || r.kind !== 'app') return;
                const w = r.win, on = !this.eff[r.appId];
                if (on) this.eff[r.appId] = true; else delete this.eff[r.appId];
                if (w) { if (on) w.dataset.eff = '1'; else delete w.dataset.eff; if (on) w.querySelectorAll('video,audio').forEach(m => { try { m.pause(); } catch (e) {} }); }
            },
            onClick: function(e) {
                const R = this.root, t = e.target;
                this.closeCtx();
                const nav = t.closest('[data-nav]');
                if (nav) { const k = nav.dataset.nav; if (k === 'menu') { this.navOpen = !this.navOpen; } else if (k === 'settings') { this.pop(); return; } else { this.tab = k; this.sel = null; R.querySelector('.ct').innerHTML = ''; } this.paint(true); return; }
                const act = t.closest('[data-act]');
                if (act && !act.disabled) { const r = this.sel && this.rowByKey(this.sel); if (act.dataset.act === 'new') this.newTask(); else if (act.dataset.act === 'end' && r) this.endRow(r); else if (act.dataset.act === 'eff') { this.toggleEff(r); this.paint(true); } return; }
                const sv = t.closest('[data-svc]');
                if (sv) { const id = sv.dataset.svc, d = sv.dataset.do; if (typeof Lite4 !== 'undefined') { const s = Lite4.services; if (d === 'start') s.start(id); else if (d === 'stop') s.stop(id); else if (d === 'auto') s.setAuto(id, true); else if (d === 'noauto') s.setAuto(id, false); } setTimeout(() => this.paint(true), 60); return; }
                const pf = t.closest('[data-pf]'); if (pf) { this.perfSel = pf.dataset.pf; this.paint(true); return; }
                const hs = t.closest('[data-sort]');
                if (hs) { const s = this.sort[this.tab]; if (s) { const c = hs.dataset.sort; if (s.c === c) s.d = -s.d; else { s.c = c; s.d = (c === 'name' || c === 'status') ? 1 : -1; } this.paint(true); } return; }
                const gh = t.closest('[data-grp]'); if (gh) { this.groups[gh.dataset.grp] = !this.groups[gh.dataset.grp]; this.paint(true); return; }
                const tg = t.closest('[data-tg]'); if (tg && tg.dataset.tg) { this.open[tg.dataset.tg] = !this.open[tg.dataset.tg]; this.paint(true); return; }
                const row = t.closest('.r[data-k]');
                if (row) { this.sel = row.dataset.k; R.querySelectorAll('.r.sel').forEach(x => x.classList.remove('sel')); row.classList.add('sel'); R.querySelector('.ac').innerHTML = this.actionsHTML(this.S()); return; }
                if (!t.closest('.pop')) this.pop(true);
            },
            onCtx: function(e) {
                const row = e.target.closest('.r[data-k]'); if (!row) return;
                e.preventDefault(); this.sel = row.dataset.k; this.root.querySelectorAll('.r.sel').forEach(x => x.classList.remove('sel')); row.classList.add('sel');
                const r = this.rowByKey(this.sel), S = this.S(); if (!r) return;
                const items = [];
                if (r.kids && r.kids.length) items.push([this.open[r.key] ? tl('l.task_manager.collapse') : tl('l.task_manager.expand'), () => { this.open[r.key] = !this.open[r.key]; }]);
                if (r.kind === 'app') { items.push([tl('l.task_manager.switch_to'), () => { try { openApp(r.appId); } catch (x) {} }]); items.push([S.effMode + (this.eff[r.appId] ? ' ✓' : ''), () => this.toggleEff(r)]); }
                if (r.killable) items.push([S.endTask, () => this.endRow(r)]);
                if (!items.length) return;
                this.closeCtx();
                const m = document.createElement('div'); m.className = 'tm2-ctx'; const rc = this.root.getBoundingClientRect();
                m.style.left = Math.min(e.clientX - rc.left, rc.width - 190) + 'px'; m.style.top = Math.min(e.clientY - rc.top, rc.height - 40 * items.length) + 'px';
                items.forEach(it => { const b = document.createElement('button'); b.textContent = it[0]; b.onclick = ev => { ev.stopPropagation(); this.closeCtx(); it[1](); this.paint(true); }; m.appendChild(b); });
                this.root.appendChild(m); this.ctx = m;
            },
            closeCtx: function() { if (this.ctx) { this.ctx.remove(); this.ctx = null; } },
            pop: function(close) {
                const p = this.root.querySelector('.pop'); if (!p) return;
                if (close || !p.hidden) { p.hidden = true; return; }
                p.hidden = false;
                p.innerHTML = '<label><input type="checkbox" ' + (this.paused ? 'checked' : '') + '> ' + tl('l.task_manager.pause_updates') + '</label><p>' + tl('l.task_manager.total_cpu_memory_disk_network_are_re') + '</p>';
                p.querySelector('input').onchange = e => { this.paused = e.target.checked; };
            },
            newTask: function() {
                const R = this.root; if (R.querySelector('.md')) return;
                const dApps = (typeof BerkeDW !== 'undefined' && BerkeDW.apps) || [];
                const m = document.createElement('div'); m.className = 'md';
                m.innerHTML = '<div class="bx"><h3>' + this.S().newTask + '</h3><p>' + tl('l.task_manager.type_the_name_or_id_of_the_app_to_op') + '</p><input list="tm2-dl" autofocus spellcheck="false"><datalist id="tm2-dl">' + dApps.map(a => '<option value="' + this.esc(a.id) + '">' + this.esc(a.name) + '</option>').join('') + '</datalist><div class="er"></div><div class="bt"><button class="b" data-x="ok">OK</button><button class="b" data-x="no">' + tl('l.airdrop.cancel') + '</button></div></div>';
                R.appendChild(m);
                const inp = m.querySelector('input'), go = () => {
                    const v = inp.value.trim().toLowerCase(); if (!v) return;
                    const a = dApps.find(x => x.id.toLowerCase() === v) || dApps.find(x => String(x.name).toLowerCase() === v) || dApps.find(x => String(x.name).toLowerCase().includes(v));
                    if (!a) { m.querySelector('.er').textContent = tl('l.task_manager.not_found'); return; }
                    m.remove(); openApp(a.id);
                };
                m.addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (x) { if (x.dataset.x === 'ok') go(); else m.remove(); } else if (e.target === m) m.remove(); });
                inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') m.remove(); e.stopPropagation(); });
                setTimeout(() => inp.focus(), 30);
            },

            css: function() {
                return `
.tm2{display:flex;height:100%;background:#202020;color:#f0f0f0;font:13px "Segoe UI Variable","Segoe UI",system-ui,sans-serif;position:relative;overflow:hidden;outline:none}
.tm2 .nv{width:236px;flex:none;padding:8px 6px;display:flex;flex-direction:column;gap:2px;background:#202020;border-right:1px solid rgba(255,255,255,.05)}
.tm2.slim .nv{width:52px}.tm2.slim .nv .ni span{display:none}
.tm2 .ni{display:flex;align-items:center;gap:14px;height:38px;padding:0 12px;border:0;background:none;color:#e8e8e8;border-radius:6px;cursor:pointer;font:inherit;text-align:left;position:relative;white-space:nowrap}
.tm2 .ni:hover{background:rgba(255,255,255,.06)}.tm2 .ni.a{background:rgba(255,255,255,.09)}
.tm2 .ni.a::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:2px;background:#4cc2ff}
.tm2 .gr{flex:1}
.tm2 .mn{flex:1;min-width:0;display:flex;flex-direction:column;background:#272727;border-radius:8px 0 0 0;margin-top:6px}
.tm2 .hd{display:flex;align-items:center;gap:12px;padding:10px 16px;min-height:52px;flex-wrap:wrap}
.tm2 h1{font-size:17px;font-weight:600;margin:0;white-space:nowrap}
.tm2 .sr{display:flex;align-items:center;gap:8px;flex:1;min-width:160px;max-width:420px;margin:0 auto 0 20px;background:#2f2f2f;border:1px solid rgba(255,255,255,.08);border-bottom-color:rgba(255,255,255,.35);border-radius:6px;padding:0 10px;height:32px;color:#aaa}
.tm2 .sr input{flex:1;background:none;border:0;outline:0;color:#f0f0f0;font:inherit;min-width:0}
.tm2 .ac{display:flex;align-items:center;gap:2px;margin-left:auto}.tm2 .sp{width:1px;height:20px;background:rgba(255,255,255,.12);margin:0 6px}
.tm2 .b{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px;border:0;border-radius:5px;background:none;color:#f0f0f0;font:inherit;cursor:pointer;white-space:nowrap}
.tm2 .b:hover:not(:disabled){background:rgba(255,255,255,.08)}.tm2 .b:disabled{opacity:.4;cursor:default}
.tm2 .b.sm{height:26px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.08);font-size:12px}
.tm2 .ct{flex:1;min-height:0;display:flex;flex-direction:column;border-top:1px solid rgba(255,255,255,.06)}
.tm2 .th{display:grid;grid-template-columns:minmax(150px,1fr) 52px 76px 92px 96px 96px;flex:none;padding-right:14px;border-bottom:1px solid rgba(255,255,255,.06);background:#272727}
.tm2 .th.gen{padding:6px 0 6px 0}.tm2 .hc{padding:8px 10px 6px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-end;cursor:pointer;position:relative;color:#cfcfcf;min-height:48px;user-select:none}
.tm2 .hc.l{align-items:flex-start}.tm2 .hc b{font-size:16px;font-weight:400;color:#fff;line-height:1.1}.tm2 .hc span{font-size:12px}.tm2 .hc .sa{position:absolute;top:-1px;right:14px;font-size:12px;color:#ddd;line-height:1}.tm2 .hc:hover{background:rgba(255,255,255,.05)}
.tm2 .tb{flex:1;overflow-y:auto;overflow-x:hidden;min-height:0}
.tm2 .r{display:grid;grid-template-columns:minmax(150px,1fr) 52px 76px 92px 96px 96px;height:34px;align-items:stretch;border-bottom:1px solid rgba(255,255,255,.025);cursor:default}
.tm2 .r.gen{height:36px;align-items:center}.tm2 .r.gen .c{padding:0 10px}.tm2 .r.kid{height:30px;color:#bdbdbd}
.tm2 .r:hover{background:rgba(255,255,255,.05)}.tm2 .r.sel{background:rgba(76,194,255,.22)!important}
.tm2 .c{display:flex;align-items:center;padding:0 10px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tm2 .c.n{justify-content:flex-end;font-variant-numeric:tabular-nums}.tm2 .c.nm{gap:8px}.tm2 .c.st{justify-content:center}
.tm2 .t{overflow:hidden;text-overflow:ellipsis}.tm2 .t i{font-style:normal;color:#9a9a9a}.tm2 .dim{color:#9a9a9a}
.tm2 .tg{width:14px;display:inline-flex;justify-content:center;color:#bbb;flex:none}.tm2 .chev{transition:transform .12s}.tm2 .chev.o{transform:rotate(90deg)}
.tm2 .ico,.tm2 .c.nm img,.tm2 .c.nm svg.ai{width:16px;text-align:center;flex:none;font-size:14px;line-height:1}
.tm2 .gh{display:flex;align-items:center;gap:8px;padding:0 12px;height:32px;font-weight:600;color:#fff;cursor:pointer;background:rgba(255,255,255,.015)}.tm2 .gh:hover{background:rgba(255,255,255,.05)}
.tm2 .empty{padding:36px;text-align:center;color:#999}
.tm2 .bar-note{padding:8px 16px;color:#aaa;font-size:12px;border-bottom:1px solid rgba(255,255,255,.04)}
.tm2 .pf{flex:1;display:flex;min-height:0}.tm2 .pl{width:230px;flex:none;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:2px;border-right:1px solid rgba(255,255,255,.05)}
.tm2 .pc{display:flex;gap:10px;align-items:center;padding:8px;border-radius:6px;cursor:pointer;border:1px solid transparent}.tm2 .pc:hover{background:rgba(255,255,255,.05)}.tm2 .pc.a{background:rgba(255,255,255,.09)}
.tm2 .pc canvas{width:64px;height:40px;background:#1c1c1c;border:1px solid rgba(255,255,255,.1);border-radius:3px}.tm2 .pc div{display:flex;flex-direction:column;min-width:0}.tm2 .pc b{font-weight:600;font-size:13px}.tm2 .pc span{color:#bbb;font-size:12px}
.tm2 .pr{flex:1;min-width:0;overflow-y:auto;padding:14px 20px}.tm2 .ph{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.tm2 .ph h2{font-size:22px;font-weight:600;margin:0}.tm2 .ph .sub{color:#bbb;font-size:12px;text-align:right}
.tm2 .pgl{display:flex;justify-content:space-between;color:#9a9a9a;font-size:11px;margin:8px 0 3px}.tm2 canvas.pg{width:100%;height:210px;display:block;background:#1c1c1c;border:1px solid rgba(255,255,255,.14)}
.tm2 .big{font-size:30px;font-weight:300;margin:14px 0 8px}.tm2 .sg{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px 22px}
.tm2 .sg div{display:flex;flex-direction:column}.tm2 .sg span{color:#9a9a9a;font-size:12px}.tm2 .sg b{font-weight:400;font-size:17px;word-break:break-word}
.tm2 .note{margin-top:18px;color:#7f7f7f;font-size:11px}
.tm2 .pop{position:absolute;left:12px;bottom:56px;width:300px;background:#2b2b2b;border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.5);z-index:5}.tm2 .pop p{color:#9a9a9a;font-size:11.5px;margin:10px 0 0}
.tm2 .md{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9}
.tm2 .md .bx{width:min(380px,90%);background:#2b2b2b;border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:18px}.tm2 .md h3{margin:0 0 6px;font-size:16px}.tm2 .md p{margin:0 0 10px;color:#aaa;font-size:12px}
.tm2 .md input{width:100%;height:34px;box-sizing:border-box;background:#1f1f1f;border:1px solid rgba(255,255,255,.15);border-radius:5px;color:#fff;padding:0 10px;font:inherit;outline:0}.tm2 .md .er{color:#ff8a94;font-size:12px;min-height:16px;margin-top:6px}.tm2 .md .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}
.tm2-ctx{position:absolute;z-index:10;min-width:180px;background:#2b2b2b;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:4px;box-shadow:0 8px 28px rgba(0,0,0,.55)}
.tm2-ctx button{display:block;width:100%;text-align:left;background:none;border:0;color:#f0f0f0;padding:8px 12px;border-radius:5px;font:13px "Segoe UI",system-ui,sans-serif;cursor:pointer}.tm2-ctx button:hover{background:rgba(255,255,255,.09)}
.tm2 .tb::-webkit-scrollbar,.tm2 .pr::-webkit-scrollbar,.tm2 .pl::-webkit-scrollbar{width:8px}.tm2 .tb::-webkit-scrollbar-thumb,.tm2 .pr::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:4px}

.tm2.narrow .ac .b span{display:none}.tm2.narrow .ac .b{padding:0 8px}.tm2.narrow .sr{margin-left:8px;min-width:120px}.tm2.narrow .th,.tm2.narrow .r{font-size:12px}
@media (max-width:760px){.tm2 .nv{width:52px}.tm2 .nv .ni span{display:none}.tm2 .pl{width:150px}.tm2 .pc canvas{display:none}}
.window[data-eff="1"] *{animation-play-state:paused!important}
`;
            }
        };

        function setupTaskManager(win) {
            TaskMgr.built = false; TaskMgr.lastCollect = 0; TaskMgr.prevIO = {};
            TaskMgr.startObs();
            try { if (parseInt(win.style.width, 10) <= 720) { win.style.width = Math.min(1040, innerWidth - 40) + 'px'; win.style.height = Math.min(660, innerHeight - 90) + 'px'; } } catch (e) {}
            TaskMgr.build(win);
            renderTaskManager();
        }

        function renderTaskManager() {
            const win = document.querySelector('.window[data-app="taskmgr"]');
            if (!win) return;
            if (!TaskMgr.built || !TaskMgr.root || !TaskMgr.root.isConnected) TaskMgr.build(win);
            TaskMgr.paint();
        }

        function taskManagerKill(appId) {
            const win = document.querySelector(`.window[data-app="${appId}"]`);
            delete TaskMgr.eff[appId];
            if (win) closeWindow(win);
            setTimeout(renderTaskManager, 350);
        }
