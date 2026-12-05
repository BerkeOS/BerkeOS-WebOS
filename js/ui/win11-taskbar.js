
const Win11Taskbar = (function () {
    'use strict';

    const LS_STYLE  = 'berkeos_taskbar_style';
    const LS_CFG    = 'berkeos_w11_cfg';
    const LS_PINS   = 'berkeos_w11_pins';
    const LS_SPINS  = 'berkeos_w11_start_pins';
    const LS_RECENT = 'berkeos_w11_recent';

    const DEFAULT_PINS  = ['explorer', 'browser', 'terminal', 'settings', 'music', 'calculator'];
    const DEFAULT_SPINS = ['explorer', 'browser', 'settings', 'terminal', 'calculator', 'music', 'dw'];
    const DEFAULT_CFG   = { align: 'center', widgets: true };


    const SVG = {
        search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
        chev:   '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M10.707 17.707 16.414 12l-5.707-5.707-1.414 1.414L13.586 12l-4.293 4.293z"/></svg>',
        back:   '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M13.293 6.293 7.586 12l5.707 5.707 1.414-1.414L10.414 12l4.293-4.293z"/></svg>',
        power:  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.5 6.8a8 8 0 1 0 11 0"/></svg>',
        bell:   '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
        widgets:'<svg viewBox="0 0 32 32" width="24" height="24"><defs><linearGradient id="w11wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4cc2ff"/><stop offset="1" stop-color="#1f6fe5"/></linearGradient></defs><rect x="3" y="3" width="26" height="26" rx="7" fill="url(#w11wg)"/><rect x="7" y="7" width="8" height="8" rx="2" fill="#fff" opacity=".95"/><rect x="17" y="7" width="8" height="8" rx="2" fill="#fff" opacity=".6"/><rect x="7" y="17" width="8" height="8" rx="2" fill="#fff" opacity=".6"/><rect x="17" y="17" width="8" height="8" rx="2" fill="#fff" opacity=".95"/></svg>'
    };

    const W = {
        style: 'berke',
        cfg: Object.assign({}, DEFAULT_CFG),
        pins: DEFAULT_PINS.slice(),
        startPins: DEFAULT_SPINS.slice(),
        recent: [],
        center: null, widgetsBtn: null, bell: null, bellBadge: null,
        start: null, input: null, body: null, power: null, ctx: null,
        open: false, view: 'home', query: '', lastFiles: [], recFiles: [], noClick: false,
        sig: '', built: false, watchersOn: false, mo: null, timer: null, queued: false,
        hooked: false
    };

    const $ = (id) => document.getElementById(id);
    const isW11 = () => W.style === 'win11';
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml)
        ? Security.escapeHtml(String(s))
        : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tr = (k, f, v) => (typeof t === 'function') ? t(k, f, v) : f;
    const appList = () => (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps : [];
    const appInfo = (id) => appList().find(a => a.id === id) || null;
    const winOf = (id) => {
        const w = document.querySelector(`#window-container .window[data-app="${id}"]`);
        return (w && !w.classList.contains('closing')) ? w : null;
    };
    const isMin = (w) => !!w && (w.classList.contains('minimized') || w.style.display === 'none');
    function frontWindow() {
        let best = null, bs = -Infinity;
        document.querySelectorAll('#window-container .window').forEach(w => {
            if (isMin(w) || w.classList.contains('closing')) return;
            const z = parseInt(w.style.zIndex) || parseInt(getComputedStyle(w).zIndex) || 10;
            const score = z + (w.classList.contains('focused') ? 0.5 : 0);
            if (score >= bs) { bs = score; best = w; }
        });
        return best;
    }

    function loadJSON(key, fallback) {
        try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; }
    }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

    function load() {
        try { { const sv = localStorage.getItem(LS_STYLE); W.style = (sv === 'win11' || sv === 'apple' || sv === 'bar2') ? sv : 'berke'; } } catch (e) {}
        const c = loadJSON(LS_CFG, null);
        if (c && typeof c === 'object') W.cfg = Object.assign({}, DEFAULT_CFG, c);
        W.cfg.align = W.cfg.align === 'left' ? 'left' : 'center';
        W.cfg.widgets = W.cfg.widgets !== false;
        const p = loadJSON(LS_PINS, null);   if (Array.isArray(p)) W.pins = p.filter(x => typeof x === 'string');
        const s = loadJSON(LS_SPINS, null);  if (Array.isArray(s)) W.startPins = s.filter(x => typeof x === 'string');
        const r = loadJSON(LS_RECENT, null); if (Array.isArray(r)) W.recent = r.filter(x => typeof x === 'string').slice(0, 12);
    }
    const saveCfg    = () => saveJSON(LS_CFG, W.cfg);
    const savePins   = () => {
        if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.capturePins && VirtualDesktops.capturePins('w11', W.pins)) return;
        saveJSON(LS_PINS, W.pins);
    };
    function setPins(arr) {
        if (Array.isArray(arr)) W.pins = arr.filter(x => typeof x === 'string');
        else { W.pins = DEFAULT_PINS.slice(); const p = loadJSON(LS_PINS, null); if (Array.isArray(p)) W.pins = p.filter(x => typeof x === 'string'); }
        sync(true);
    }
    function getPins() { return W.pins.slice(); }
    const saveSPins  = () => saveJSON(LS_SPINS, W.startPins);
    const saveRecent = () => saveJSON(LS_RECENT, W.recent);

    const iconMarkup = (v) => { const x = String(v == null ? '' : v); return /^\s*<svg[\s>]/i.test(x) ? x : esc(x); };
    function iconHtml(app, size) {
        const id = app.id;
        if (AppIcons.has(id)) {
            return `<img src="${esc(AppIcons.src(id))}" alt="" draggable="false" style="width:${size}px;height:${size}px;">`;
        }
        if (app.icon && String(app.icon).startsWith('data:image')) {
            return `<img class="cover" src="${esc(app.icon)}" alt="" draggable="false" style="width:${size}px;height:${size}px;">`;
        }
        return `<span class="emo" style="font-size:${Math.round(size * 0.86)}px;">${iconMarkup(app.icon || '📱')}</span>`;
    }

    function ensureDom() {
        const tb = $('taskbar');
        if (!tb) return false;
        if (W.center && document.body.contains(W.center)) return true;

        let wb = $('w11-widgets-btn');
        if (!wb) {
            wb = document.createElement('button');
            wb.type = 'button';
            wb.id = 'w11-widgets-btn';
            wb.className = 'w11-btn w11-widgets-btn';
            wb.innerHTML = `<span class="ic">${SVG.widgets}</span>`;
            wb.addEventListener('click', () => {
                closeStart();
                if (typeof WidgetBoard !== 'undefined' && WidgetBoard.toggle) WidgetBoard.toggle();
            });
            tb.insertBefore(wb, tb.firstChild);
        }
        wb.title = tr('w11.widgets', 'Widget\'lar');
        wb.setAttribute('aria-label', wb.title);
        W.widgetsBtn = wb;

        let c = $('w11-tb-center');
        if (!c) {
            c = document.createElement('nav');
            c.id = 'w11-tb-center';
            c.setAttribute('aria-label', tr('w11.apps_label', 'Görev çubuğu uygulamaları'));
            const tray = tb.querySelector('.taskbar-tray');
            tb.insertBefore(c, tray || null);
        }
        W.center = c;

        let bell = $('w11-bell');
        if (!bell) {
            bell = document.createElement('span');
            bell.id = 'w11-bell';
            bell.className = 'tray-item w11-bell';
            bell.innerHTML = `${SVG.bell}<span class="w11-bell-badge" id="w11-bell-badge" style="display:none;"></span>`;
            bell.addEventListener('click', (e) => {
                e.stopPropagation();
                closeStart();
                if (typeof showNotificationPanel === 'function') showNotificationPanel();
            });
            const clock = $('taskbar-clock');
            if (clock && clock.parentNode) clock.parentNode.insertBefore(bell, clock.nextSibling);
            else { const tray = tb.querySelector('.taskbar-tray'); if (tray) tray.appendChild(bell); }
        }
        bell.title = tr('taskbar.notifications', 'Bildirimler');
        W.bell = bell;
        W.bellBadge = $('w11-bell-badge');
        syncBell();
        return true;
    }

    function syncBell() {
        if (!W.bellBadge) return;
        const src = $('notif-badge');
        const txt = src ? src.textContent.trim() : '';
        const shown = !!src && src.style.display !== 'none' && txt && txt !== '0';
        W.bellBadge.style.display = shown ? 'flex' : 'none';
        W.bellBadge.textContent = shown ? txt : '';
    }

    function buildItems() {
        const items = [{ kind: 'start' }];
        const seen = new Set();
        W.pins.forEach(id => {
            const a = appInfo(id);
            if (!a || !a.installed || seen.has(id)) return;
            seen.add(id);
            items.push({ kind: 'app', id, app: a, pinned: true });
        });
        document.querySelectorAll('#window-container .window[data-app]').forEach(w => {
            const id = w.dataset.app;
            if (seen.has(id) || w.classList.contains('closing')) return;
            const a = appInfo(id);
            if (!a) return;
            seen.add(id);
            items.push({ kind: 'app', id, app: a, pinned: false });
        });
        return items;
    }
    const signature = (items) => items.map(i => i.kind === 'start' ? 'S' : (i.id + (i.pinned ? 'p' : ''))).join(',');

    function rebuild(items) {
        const prev = new Set(Array.from(W.center.querySelectorAll('.w11-btn[data-id]')).map(b => b.dataset.id));
        W.center.innerHTML = '';
        items.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'w11-btn';
            if (item.kind === 'start') {
                btn.id = 'w11-start-btn';
                btn.classList.add('w11-start-btn');
                btn.title = tr('taskbar.start', 'Başlat');
                btn.setAttribute('aria-label', btn.title);
                btn.innerHTML = '<span class="ic"><img src="assets/icons/win11/start.webp" alt="" draggable="false"></span>';
                btn.addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });
            } else {
                btn.dataset.id = item.id;
                btn.title = item.app.name;
                btn.setAttribute('aria-label', item.app.name);
                btn.innerHTML = `<span class="ic">${iconHtml(item.app, 24)}</span><span class="ind"></span>`;
                if (W.built && !prev.has(item.id)) btn.classList.add('pop');
                btn.addEventListener('click', () => { if (W.noClick) return; activate(item.id, btn); });
                if (item.pinned) bindDrag(btn, item.id);
                btn.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); taskbarMenu(e, item.id); });
                if (typeof TaskbarPeek !== 'undefined' && TaskbarPeek.attach) {
                    try { TaskbarPeek.attach(btn, item.id, item.app.name, item.app.icon); } catch (e) {}
                }
            }
            W.center.appendChild(btn);
        });
        W.built = true;
    }

    function bindDrag(btn, id) {
        btn.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            const startX = e.clientX;
            let dragging = false;
            const onMove = (ev) => {
                if (!dragging) {
                    if (Math.abs(ev.clientX - startX) < 6) return;
                    dragging = true;
                    btn.classList.add('dragging');
                    closeCtx();
                    if (typeof TaskbarPeek !== 'undefined' && TaskbarPeek._hide) TaskbarPeek._hide();
                    try { btn.setPointerCapture(e.pointerId); } catch (err) {}
                }
                btn.style.transform = `translateX(${ev.clientX - startX}px)`;
            };
            const onUp = (ev) => {
                btn.removeEventListener('pointermove', onMove);
                btn.removeEventListener('pointerup', onUp);
                btn.removeEventListener('pointercancel', onUp);
                if (!dragging) return;
                btn.classList.remove('dragging');
                btn.style.transform = '';
                W.noClick = true;
                setTimeout(() => { W.noClick = false; }, 0);
                const pinnedBtns = Array.from(W.center.querySelectorAll('.w11-btn[data-id]')).filter(b => W.pins.includes(b.dataset.id));
                const shown = pinnedBtns.map(b => b.dataset.id);
                const others = shown.filter(x => x !== id);
                let idx = 0;
                pinnedBtns.forEach(b => {
                    if (b.dataset.id === id) return;
                    const r = b.getBoundingClientRect();
                    if (r.left + r.width / 2 < ev.clientX) idx++;
                });
                others.splice(idx, 0, id);
                W.pins = others.concat(W.pins.filter(x => !shown.includes(x)));
                savePins();
                sync(true);
            };
            btn.addEventListener('pointermove', onMove);
            btn.addEventListener('pointerup', onUp);
            btn.addEventListener('pointercancel', onUp);
        });
    }

    function updateStates() {
        if (!W.center) return;
        const front = frontWindow();
        W.center.querySelectorAll('.w11-btn[data-id]').forEach(btn => {
            const w = winOf(btn.dataset.id);
            const min = isMin(w);
            btn.classList.toggle('run', !!w);
            btn.classList.toggle('min', !!w && min);
            btn.classList.toggle('focus', !!w && !min && w === front);
        });
        const sb = $('w11-start-btn');
        if (sb) sb.classList.toggle('on', W.open);
    }

    function sync(force) {
        if (!isW11()) return;
        if (typeof BerkeDW === 'undefined') return;
        if (!ensureDom()) return;
        const items = buildItems();
        const sig = signature(items);
        if (force || sig !== W.sig || !W.built) {
            W.sig = sig;
            rebuild(items);
        }
        updateStates();
        syncBell();
    }

    function activate(id, btn) {
        closeStart();
        const w = winOf(id);
        if (w) {
            if (isMin(w)) {
                w.classList.remove('minimized');
                w.style.display = 'flex';
                if (typeof bringToFront === 'function') bringToFront(w);
                if (typeof updateDock === 'function') updateDock();
            } else if (w === frontWindow()) {
                if (typeof minimizeWindow === 'function') minimizeWindow(w);
            } else {
                if (typeof bringToFront === 'function') bringToFront(w);
                else openApp(id);
            }
        } else {
            if (btn) {
                btn.classList.add('launching');
                setTimeout(() => btn.classList.remove('launching'), 500);
            }
            openApp(id);
        }
        setTimeout(() => sync(), 120);
    }

    function pinTaskbar(id)   { if (!W.pins.includes(id)) { W.pins.push(id); savePins(); sync(true); } }
    function unpinTaskbar(id) { const i = W.pins.indexOf(id); if (i >= 0) { W.pins.splice(i, 1); savePins(); sync(true); } }
    function pinStart(id)     { if (!W.startPins.includes(id)) { W.startPins.push(id); saveSPins(); if (W.open) renderStart(); } }
    function unpinStart(id)   { const i = W.startPins.indexOf(id); if (i >= 0) { W.startPins.splice(i, 1); saveSPins(); if (W.open) renderStart(); } }

    function ensureCtx() {
        if (W.ctx) return;
        const m = document.createElement('div');
        m.id = 'w11-ctx';
        document.body.appendChild(m);
        m.addEventListener('click', (e) => {
            const row = e.target.closest('.w11c-i');
            if (!row || row.classList.contains('off')) return;
            const fn = m._fns && m._fns[+row.dataset.i];
            closeCtx();
            if (fn) fn();
        });
        m.addEventListener('contextmenu', (e) => e.preventDefault());
        W.ctx = m;
    }
    function closeCtx() { if (W.ctx) W.ctx.classList.remove('on'); }
    function openCtx(e, rows) {
        ensureCtx();
        const m = W.ctx;
        m._fns = [];
        m.innerHTML = rows.map(r => {
            if (r.sep) return '<div class="w11c-sep"></div>';
            if (r.head === true) return `<div class="w11c-head"><span class="hic">${AppMenu.headIcon(r, 16)}</span>${esc(r.name)}</div>`;
            if (r.head) return `<div class="w11c-head">${r.head}</div>`;
            m._fns.push(r.fn);
            const ic = (r.icon && typeof AppMenu !== 'undefined') ? AppMenu.icon(r.icon, 15) : '';
            const ck = r.check ? `<span class="am-chk">${AppMenu.icon('check', 13)}</span>` : '';
            return `<div class="w11c-i${r.danger ? ' danger' : ''}" data-i="${m._fns.length - 1}"><span class="w11c-ic">${ic}</span><span class="w11c-lbl">${esc(r.label)}</span>${ck}</div>`;
        }).join('');
        m.classList.add('on');
        const pad = 8, rw = m.offsetWidth, rh = m.offsetHeight;
        let x = e.clientX, y = e.clientY;
        if (x + rw > window.innerWidth - pad) x = window.innerWidth - rw - pad;
        if (y + rh > window.innerHeight - pad) y = y - rh;
        m.style.left = Math.max(pad, x) + 'px';
        m.style.top = Math.max(pad, y) + 'px';
    }

    function taskbarMenu(e, id) {
        const a = appInfo(id); if (!a) return;
        const pinned = W.pins.includes(id);
        const pinRow = pinned
            ? { icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => unpinTaskbar(id) }
            : { icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => pinTaskbar(id) };
        const rows = (typeof AppMenu !== 'undefined')
            ? AppMenu.rows(id, { pin: [pinRow] })
            : [{ head: `<span class="hic">${iconHtml(a, 16)}</span>${esc(a.name)}` }, pinRow];
        rows.forEach(r => { if (r.fn) { const f = r.fn; r.fn = () => { f(); setTimeout(() => sync(), 350); }; } });
        openCtx(e, rows);
    }

    function ensureStart() {
        if (W.start && document.body.contains(W.start)) return;
        const s = document.createElement('section');
        s.id = 'w11-start';
        s.setAttribute('role', 'dialog');
        s.setAttribute('aria-label', tr('taskbar.start', 'Başlat'));
        s.innerHTML = `
            <div class="w11s-search">
                <span class="w11s-sic">${SVG.search}</span>
                <input id="w11s-input" type="text" autocomplete="off" spellcheck="false">
            </div>
            <div class="w11s-body" id="w11s-body"></div>
            <div class="w11s-footer">
                <button type="button" class="w11s-user" data-act="user">
                    <span class="w11s-av" id="w11s-av">👤</span>
                    <span class="w11s-un" id="w11s-un"></span>
                </button>
                <button type="button" class="w11s-pbtn" data-act="power-toggle" aria-label="${esc(tr('w11.power', 'Güç'))}">${SVG.power}</button>
            </div>
            <div class="w11s-power" id="w11s-power">
                <div class="w11s-pi" data-act="sys" data-a="switch">👥 ${esc(tr('start.switch_user', 'Kullanıcı Değiştir'))}</div>
                <div class="w11s-pi" data-act="sys" data-a="lock">🔒 ${esc(tr('start.lock', 'Kilitle'))}</div>
                <div class="w11s-pi" data-act="sys" data-a="sleep">💤 ${esc(tr('start.sleep', 'Uyku'))}</div>
                <div class="w11s-pi" data-act="sys" data-a="reboot">🔄 ${esc(tr('start.restart', 'Yeniden Başlat'))}</div>
                <div class="w11s-pi" data-act="sys" data-a="shutdown">⏻ ${esc(tr('start.shutdown', 'Kapat'))}</div>
            </div>`;
        document.body.appendChild(s);
        W.start = s;
        W.input = s.querySelector('#w11s-input');
        W.body = s.querySelector('#w11s-body');
        W.power = s.querySelector('#w11s-power');
        W.input.placeholder = tr('w11.search_ph', 'Uygulama, ayar ve belge ara');

        s.addEventListener('click', onStartClick);
        s.addEventListener('contextmenu', onStartContext);
        W.body.addEventListener('scroll', () => hidePower());
        W.input.addEventListener('input', () => {
            W.query = W.input.value;
            W.view = W.query.trim() ? 'search' : 'home';
            renderStart();
        });
        W.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const first = W.body.querySelector('[data-act="open"], [data-act="file"], [data-act="install"]');
                if (first) first.click();
            }
        });
    }

    function isOpen() { return W.open; }
    function toggleStart() { if (W.open) closeStart(); else openStart(); }

    function openStart(query) {
        if (!isW11()) return;
        ensureStart();
        closeCtx();
        W.open = true;
        W.view = 'home';
        W.query = '';
        W.input.value = '';
        if (typeof query === 'string' && query.trim()) { W.input.value = query; W.query = query; W.view = 'search'; }
        renderUser();
        renderStart();
        hidePower();
        W.start.classList.add('open');
        const sb = $('w11-start-btn'); if (sb) sb.classList.add('on');
        setTimeout(() => { if (W.open && W.input) { W.input.focus(); if (W.query) W.input.setSelectionRange(W.query.length, W.query.length); } }, 30);
    }

    function closeStart() {
        if (!W.open) return;
        W.open = false;
        if (W.start) W.start.classList.remove('open');
        hidePower();
        const sb = $('w11-start-btn'); if (sb) sb.classList.remove('on');
        if (W.input) W.input.blur();
    }

    function hidePower() { if (W.power) W.power.classList.remove('on'); }

    function renderUser() {
        let name = '', avatar = '👤';
        try {
            name = (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.user) ? BerkeOS.store.user : '';
            const u = (typeof SystemUsers !== 'undefined' && name) ? SystemUsers.find(name) : null;
            if (u && u.avatar) avatar = u.avatar;
        } catch (e) {}
        AvatarUtil.apply($('w11s-av'), avatar);
        $('w11s-un').textContent = name || tr('w11.user', 'Kullanıcı');
    }

    function pinnedApps() {
        return W.startPins.map(appInfo).filter(a => a && a.installed && a.visible !== false);
    }
    function recentFiles(n) {
        const out = [];
        try {
            if (typeof VirtualFS === 'undefined' || !VirtualFS.root) return out;
            const walk = (node, dirPath) => {
                if (!node || node.type !== 'folder' || !node.children) return;
                for (const [name, child] of Object.entries(node.children)) {
                    if (child.type === 'folder') {
                        if (dirPath.length === 0 && name === 'Sistem') continue;
                        walk(child, dirPath.concat(name));
                    } else if (!child.systemFile && child.modified) {
                        out.push({ name, type: 'file', dirPath: dirPath.slice(), pathString: 'C:\\BerkeOS\\' + dirPath.join('\\'), modified: new Date(child.modified).getTime() || 0 });
                    }
                }
            };
            walk(VirtualFS.root, []);
        } catch (e) { return []; }
        return out.sort((a, b) => b.modified - a.modified).slice(0, n);
    }

    function recommended() {
        const out = [], seen = new Set();
        W.recent.forEach(id => {
            const a = appInfo(id);
            if (a && a.installed && a.visible !== false && !seen.has(id) && out.length < 3) { seen.add(id); out.push({ app: a, sub: tr('w11.recent_used', 'Son kullanılan') }); }
        });
        appList().filter(a => a.installed && a.visible !== false && a.installDate && !seen.has(a.id))
            .sort((a, b) => new Date(b.installDate) - new Date(a.installDate))
            .forEach(a => { if (out.length < 3) { seen.add(a.id); out.push({ app: a, sub: tr('w11.recent_added', 'Yeni eklendi') }); } });
        W.recFiles = recentFiles(6 - out.length);
        W.recFiles.forEach((f, i) => out.push({ file: f, idx: i }));
        return out.slice(0, 6);
    }
    function noteRecent(id) {
        if (!appInfo(id)) return;
        W.recent = [id].concat(W.recent.filter(x => x !== id)).slice(0, 12);
        saveRecent();
    }

    function tileHtml(a) {
        return `<button type="button" class="w11s-app" data-act="open" data-id="${esc(a.id)}" data-ctx="spin">
            <span class="ic">${iconHtml(a, 32)}</span><span class="nm">${esc(a.name)}</span></button>`;
    }

    function homeHtml() {
        const pins = pinnedApps();
        const rec = recommended();
        return `
            <div class="w11s-h"><b>${esc(tr('w11.pinned', 'Sabitlenmiş'))}</b>
                <button type="button" class="w11s-more" data-act="all">${esc(tr('w11.all_apps', 'Tüm uygulamalar'))} ${SVG.chev}</button></div>
            <div class="w11s-grid">${pins.map(tileHtml).join('') || `<div class="w11s-empty">${esc(tr('w11.no_pins', 'Sabitlenmiş uygulama yok. "Tüm uygulamalar"dan sağ tıklayıp sabitleyebilirsin.'))}</div>`}</div>
            <div class="w11s-h"><b>${esc(tr('w11.recommended', 'Önerilen'))}</b></div>
            <div class="w11s-rec">${rec.map(r => r.file ? `
                <button type="button" class="w11s-r" data-act="recfile" data-idx="${r.idx}">
                    <span class="ic"><span class="emo" style="font-size:24px;">${iconMarkup(fileIcon(r.file))}</span></span>
                    <span class="tx"><span class="t1">${esc(r.file.name)}</span><span class="t2">${esc(r.file.dirPath[r.file.dirPath.length - 1] || '')}</span></span>
                </button>` : `
                <button type="button" class="w11s-r" data-act="open" data-id="${esc(r.app.id)}" data-ctx="rec">
                    <span class="ic">${iconHtml(r.app, 30)}</span>
                    <span class="tx"><span class="t1">${esc(r.app.name)}</span><span class="t2">${esc(r.sub)}</span></span>
                </button>`).join('') || `<div class="w11s-empty">${esc(tr('w11.no_recent', 'Uygulama açtıkça burada görünür.'))}</div>`}</div>`;
    }

    function allHtml() {
        const apps = appList().slice().sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        let html = `<div class="w11s-h"><b>${esc(tr('w11.all_apps', 'Tüm uygulamalar'))}</b>
            <button type="button" class="w11s-more" data-act="back">${SVG.back} ${esc(tr('w11.back', 'Geri'))}</button></div><div class="w11s-list">`;
        let letter = '';
        apps.forEach(a => {
            const L = (a.name.trim()[0] || '#').toLocaleUpperCase('tr');
            if (L !== letter) { letter = L; html += `<div class="w11s-letter">${esc(L)}</div>`; }
            html += rowHtml(a, 'all');
        });
        return html + '</div>';
    }

    function rowHtml(a, ctx) {
        const inst = a.installed;
        return `<button type="button" class="w11s-row${inst ? '' : ' off'}" data-act="${inst ? 'open' : 'install'}" data-id="${esc(a.id)}" data-ctx="${ctx}">
            <span class="ic">${iconHtml(a, 24)}</span><span class="nm">${esc(a.name)}</span>${inst ? '' : '<span class="bdg">📦</span>'}</button>`;
    }

    function searchHtml() {
        const q = W.query.trim().toLocaleLowerCase('tr');
        const apps = appList().filter(a => a.visible !== false).filter(a => a.name.toLocaleLowerCase('tr').includes(q) || String(a.category || '').toLocaleLowerCase('tr').includes(q))
            .sort((a, b) => (a.installed === b.installed) ? a.name.localeCompare(b.name, 'tr') : (a.installed ? -1 : 1));
        let files = [];
        try { if (typeof VirtualFS !== 'undefined' && VirtualFS.searchFiles) files = VirtualFS.searchFiles(W.query.trim()) || []; } catch (e) {}
        W.lastFiles = files.slice(0, 8);

        let html = `<div class="w11s-h"><b>${esc(tr('w11.best_match', 'En iyi eşleşmeler'))}</b></div><div class="w11s-list">`;
        html += apps.length
            ? apps.slice(0, 10).map(a => rowHtml(a, 'all')).join('')
            : `<div class="w11s-empty">${esc(tr('taskbar.no_results', 'Sonuç bulunamadı'))}</div>`;
        html += '</div>';
        if (W.lastFiles.length) {
            html += `<div class="w11s-h"><b>${esc(tr('search.files_header', 'Dosyalar'))} (${files.length})</b></div><div class="w11s-list">` +
                W.lastFiles.map((f, i) => `
                <button type="button" class="w11s-row file" data-act="file" data-idx="${i}">
                    <span class="ic"><span class="emo" style="font-size:20px;">${iconMarkup(fileIcon(f))}</span></span>
                    <span class="nm">${esc(f.name)}<small>${esc(f.pathString || '')}</small></span></button>`).join('') + '</div>';
        }
        return html;
    }

    function fileIcon(item) {
        if (typeof globalSearchIcon === 'function') { try { return globalSearchIcon(item); } catch (e) {} }
        return item.type === 'folder' ? '📁' : '📄';
    }

    function renderStart() {
        if (!W.body) return;
        const prevTop = W.view === W._lastView ? W.body.scrollTop : 0;
        W.body.innerHTML = W.view === 'search' ? searchHtml() : (W.view === 'all' ? allHtml() : homeHtml());
        W.body.scrollTop = prevTop;
        W._lastView = W.view;
        W.start.classList.toggle('searching', W.view === 'search');
    }

    function launch(id) {
        closeStart();
        const a = appInfo(id);
        if (!a) return;
        if (!a.installed) return installApp(a);
        openApp(id);
    }
    function installApp(a) {
        if (typeof showNotification === 'function') showNotification(tr('taskbar.install_title', '📦 Yükle'), tr('taskbar.app_loading', null, { name: a.name }), '📦');
        if (typeof BerkeDW !== 'undefined') BerkeDW.install(a.id);
        if (W.open) renderStart();
    }
    function openFile(idx, list) {
        const r = (list || W.lastFiles)[idx];
        if (!r || typeof VirtualFS === 'undefined') return;
        closeStart();
        VirtualFS.viewingTrash = false;
        if (r.type === 'folder') {
            VirtualFS.currentPath = r.dirPath.concat(r.name);
            openApp('explorer');
            setTimeout(() => { if (typeof renderExplorer === 'function') renderExplorer(); }, 150);
        } else {
            VirtualFS.currentPath = r.dirPath.slice();
            if (typeof explorerOpenFile === 'function') explorerOpenFile(r.name);
        }
    }

    function runSystem(action, ev) {
        hidePower();
        switch (action) {
            case 'lock':   closeStart(); if (typeof lockScreen === 'function') lockScreen(); break;
            case 'switch': closeStart(); if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen(); break;
            default:
                if (typeof systemAction === 'function') systemAction(action, ev);
                closeStart();
        }
    }

    function onStartClick(e) {
        const el = e.target.closest('[data-act]');
        if (!el) { hidePower(); return; }
        const act = el.dataset.act;
        if (act !== 'power-toggle' && act !== 'sys') hidePower();
        switch (act) {
            case 'open':    launch(el.dataset.id); break;
            case 'install': { const a = appInfo(el.dataset.id); if (a) installApp(a); break; }
            case 'file':    openFile(+el.dataset.idx); break;
            case 'recfile': openFile(+el.dataset.idx, W.recFiles || []); break;
            case 'all':     W.view = 'all'; W.input.value = ''; W.query = ''; renderStart(); W.body.scrollTop = 0; break;
            case 'back':    W.view = 'home'; renderStart(); W.body.scrollTop = 0; break;
            case 'user':    closeStart(); if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen(); break;
            case 'power-toggle': W.power.classList.toggle('on'); break;
            case 'sys':     runSystem(el.dataset.a, e); break;
        }
    }

    function onStartContext(e) {
        const el = e.target.closest('[data-ctx]');
        e.preventDefault();
        if (!el) return;
        const id = el.dataset.id, kind = el.dataset.ctx;
        const a = appInfo(id); if (!a) return;
        const pins = [];
        if (W.startPins.includes(id)) pins.push({ icon: 'unpin', label: tr('w11.ctx_unpin_start', 'Başlangıçtan kaldır'), fn: () => unpinStart(id) });
        else pins.push({ icon: 'pin', label: tr('w11.ctx_pin_start', 'Başlangıca sabitle'), fn: () => pinStart(id) });
        if (a.installed) {
            if (W.pins.includes(id)) pins.push({ icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => unpinTaskbar(id) });
            else pins.push({ icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => pinTaskbar(id) });
        }
        let rows;
        if (typeof AppMenu !== 'undefined' && a.installed) {
            rows = AppMenu.rows(id, { pin: pins });
            const first = rows.find(r => r.fn);
            if (first) first.fn = () => launch(id);
        } else {
            rows = [{ head: true, id: id, name: a.name, icon: a.icon }];
            rows.push(a.installed ? { icon: 'open', label: tr('w11.ctx_open', 'Aç'), fn: () => launch(id) } : { icon: 'open', label: tr('dw.install', 'Yükle'), fn: () => installApp(a) });
            pins.forEach(r => rows.push(r));
        }
        void kind;
        openCtx(e, rows);
    }

    function onDocDown(e) {
        if (!isW11()) return;
        if (W.ctx && W.ctx.classList.contains('on') && !W.ctx.contains(e.target)) closeCtx();
        if (!W.open) return;
        if (W.start.contains(e.target)) return;
        if (e.target.closest('#w11-start-btn')) return;
        if (W.ctx && W.ctx.contains(e.target)) return;
        closeStart();
    }
    function onKey(e) {
        if (!isW11()) return;
        if (e.key === 'Escape') {
            if (W.ctx && W.ctx.classList.contains('on')) { closeCtx(); return; }
            if (W.power && W.power.classList.contains('on')) { hidePower(); return; }
            if (W.open) {
                if (W.view !== 'home' || W.query) { W.view = 'home'; W.query = ''; W.input.value = ''; renderStart(); }
                else closeStart();
            }
            return;
        }
        if (e.ctrlKey && !e.shiftKey && !e.altKey && e.code === 'Space') {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!W.open) openStart();
            if (W.input) { W.input.focus(); W.input.select(); }
        }
    }

    function hookGlobals() {
        if (W.hooked) return;
        W.hooked = true;

        if (typeof window.toggleStartMenu === 'function') {
            const orig = window.toggleStartMenu;
            window.toggleStartMenu = function () {
                if (isW11()) { toggleStart(); return; }
                return orig.apply(this, arguments);
            };
        }
        if (typeof window.filterStartMenu === 'function') {
            const orig = window.filterStartMenu;
            window.filterStartMenu = function (value) {
                if (isW11()) { openStart(String(value || '')); return; }
                return orig.apply(this, arguments);
            };
        }
        if (typeof window.openApp === 'function') {
            const orig = window.openApp;
            window.openApp = function (appId) {
                const r = orig.apply(this, arguments);
                if (isW11() && typeof appId === 'string') {
                    setTimeout(() => { if (winOf(appId)) { noteRecent(appId); sync(); } }, 60);
                }
                return r;
            };
        }
        if (typeof window.updateDock === 'function') {
            const orig = window.updateDock;
            window.updateDock = function () {
                const r = orig.apply(this, arguments);
                try { sync(); } catch (e) {  }
                return r;
            };
        }
        if (typeof window.updateNotifBell === 'function') {
            const orig = window.updateNotifBell;
            window.updateNotifBell = function () {
                const r = orig.apply(this, arguments);
                try { syncBell(); } catch (e) {}
                return r;
            };
        }
        document.addEventListener('mousedown', onDocDown, true);
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('blur', () => closeCtx());
    }

    function startWatchers() {
        if (W.watchersOn) return;
        W.watchersOn = true;
        const q = () => {
            if (W.queued) return;
            W.queued = true;
            requestAnimationFrame(() => { W.queued = false; sync(); });
        };
        const wc = $('window-container');
        if (wc && typeof MutationObserver !== 'undefined') {
            W.mo = new MutationObserver((muts) => {
                for (const m of muts) {
                    if (m.type === 'childList' || (m.target && m.target.classList && m.target.classList.contains('window'))) { q(); return; }
                }
            });
            W.mo.observe(wc, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
        W.timer = setInterval(() => { if (!document.hidden) sync(); }, 1500);
    }
    function stopWatchers() {
        if (!W.watchersOn) return;
        W.watchersOn = false;
        if (W.mo) { W.mo.disconnect(); W.mo = null; }
        clearInterval(W.timer); W.timer = null;
    }

    function applyAlign() {
        document.body.classList.toggle('w11-left', W.cfg.align === 'left');
        document.body.classList.toggle('w11-nowidgets', !W.cfg.widgets);
    }

    function apply() {
        document.body.classList.toggle('taskbar-win11', isW11());
        const root = document.documentElement.style;
        if (isW11()) {
            applyAlign();
            ensureDom();
            ensureStart();
            sync(true);
            startWatchers();
            root.setProperty('--bottom-reserved', '58px');
        } else {
            stopWatchers();
            closeStart();
            closeCtx();
            document.body.classList.remove('w11-left', 'w11-nowidgets');
            if (!(typeof AppleDock !== 'undefined' && AppleDock.isApple && AppleDock.isApple())) root.removeProperty('--bottom-reserved');
        }
        if (typeof AppleDock !== 'undefined' && AppleDock.applyScale) AppleDock.applyScale();
    }

    function setStyle(v) {
        W.style = (v === 'win11') ? 'win11' : (v === 'apple' ? 'apple' : (v === 'bar2' ? 'bar2' : 'berke'));
        apply();
    }

    function setCfg(patch) {
        Object.assign(W.cfg, patch);
        saveCfg();
        if (isW11()) applyAlign();
    }

    function resetAll() {
        W.pins = DEFAULT_PINS.slice();
        W.startPins = DEFAULT_SPINS.slice();
        W.cfg = Object.assign({}, DEFAULT_CFG);
        savePins(); saveSPins(); saveCfg();
        if (isW11()) { applyAlign(); sync(true); if (W.open) renderStart(); }
    }

    function previewHtml() {
        const sq = ['#4ea1ff', '#4ea1ff', '#4ea1ff', '#4ea1ff'].map(() =>
            '<span style="width:6px;height:6px;border-radius:1px;background:#4cc2ff;display:block;"></span>').join('');
        const ic = ['#ff6b81', '#ffd166', '#5fd38d', '#b18cff'].map(c =>
            `<span style="width:9px;height:9px;border-radius:3px;background:${c};"></span>`).join('');
        return `<div style="position:absolute;left:0;right:0;bottom:0;height:17px;background:rgba(32,32,32,0.92);border-top:1px solid rgba(255,255,255,0.14);display:flex;align-items:center;justify-content:center;gap:4px;">
                <span style="display:grid;grid-template-columns:repeat(2,6px);gap:1px;">${sq}</span>${ic}
                <span style="position:absolute;right:5px;font-size:6px;color:#fff;opacity:.85;">23:27</span>
            </div>`;
    }

    function renderSettings() {
        if (!isW11()) return '';
        const installed = appList().filter(a => a.installed);
        const pinnedApps = W.pins.map(appInfo).filter(a => a && a.installed);
        const addable = installed.filter(a => !W.pins.includes(a.id));
        const seg = (val, label) => {
            const on = W.cfg.align === val;
            return `<button class="btn-secondary" onclick="Win11Taskbar.pickAlign('${val}')" style="padding:8px 18px;font-size:12.5px;${on ? 'background:rgba(0,212,255,0.16);border-color:rgba(0,212,255,0.55);color:#fff;' : ''}">${esc(label)}</button>`;
        };
        return `
            <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:10px;">🪟 ${esc(tr('w11.opts', 'Windows 11 Alt Bar Seçenekleri'))}</div>
                <div class="appearance-row">
                    <label>↔️ ${esc(tr('w11.align', 'Görev çubuğu hizalaması'))}</label>
                    <div style="display:flex;gap:8px;margin-top:6px;">${seg('center', tr('w11.align_center', 'Ortada'))}${seg('left', tr('w11.align_left', 'Solda'))}</div>
                </div>
                <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:12px;">
                    <input type="checkbox" id="w11-opt-widgets" ${W.cfg.widgets ? 'checked' : ''}> ${esc(tr('w11.opt_widgets', "Widget'lar düğmesini göster"))}
                </label>
            </div>

            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📌 ${esc(tr('w11.tb_apps', 'Görev Çubuğundaki Uygulamalar'))}</div>
                <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(tr('w11.tb_apps_d', 'Sıralamayı değiştirmek için görev çubuğunda ikonu sürükle. Sağ tıklayıp sabitleyebilir/kaldırabilirsin; Başlat menüsündeki uygulamalara sağ tıklamak da işe yarar.'))}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${pinnedApps.map(a => `
                        <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:12px;color:#ddd;">
                            ${esc(a.name)}
                            <span onclick="Win11Taskbar.unpinFromSettings('${esc(a.id)}')" title="${esc(tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'))}" style="cursor:pointer;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:rgba(255,255,255,0.1);font-size:10px;">✕</span>
                        </span>`).join('') || `<span style="color:#666;font-size:12px;">${esc(tr('w11.tb_empty', 'Sabitlenmiş uygulama yok.'))}</span>`}
                </div>
                <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap;">
                    <select id="w11-add-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;max-width:240px;">
                        ${addable.map(a => `<option value="${esc(a.id)}" style="color:#000;">${esc(a.name)}</option>`).join('') || '<option value="" style="color:#000;">—</option>'}
                    </select>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="Win11Taskbar.addFromSettings()" ${addable.length ? '' : 'disabled'}>＋ ${esc(tr('w11.add_tb', 'Görev çubuğuna ekle'))}</button>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-left:auto;" onclick="Win11Taskbar.resetFromSettings()">↺ ${esc(tr('settings.reset_default', 'Varsayılana Döndür'))}</button>
                </div>
            </div>`;
    }

    function wireSettings() {
        const w = $('w11-opt-widgets');
        if (w) w.addEventListener('change', () => setCfg({ widgets: w.checked }));
    }

    const refreshSettings = () => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); };

    function init() {
        load();
        hookGlobals();
        if (isW11()) {
            document.body.classList.add('taskbar-win11');
            applyAlign();
            const start = () => apply();
            if ($('taskbar')) start(); else document.addEventListener('DOMContentLoaded', start);
        }
    }

    init();

    return {
        isWin11: isW11, isOpen, openStart, closeStart, toggleStart,
        setStyle, setCfg, sync, apply, resetAll, setPins, getPins,
        renderSettings, wireSettings,
        pinTaskbar, unpinTaskbar, pinStart, unpinStart,
        pickAlign(v) { setCfg({ align: v === 'left' ? 'left' : 'center' }); refreshSettings(); },
        unpinFromSettings(id) { unpinTaskbar(id); refreshSettings(); },
        addFromSettings() { const s = $('w11-add-select'); if (s && s.value) { pinTaskbar(s.value); refreshSettings(); } },
        resetFromSettings() { resetAll(); refreshSettings(); }
    };
})();
