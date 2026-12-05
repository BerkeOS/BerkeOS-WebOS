
const Bar2Taskbar = (function () {
    'use strict';

    const LS_CFG  = 'berkeos_b2_cfg';
    const LS_PINS = 'berkeos_b2_pins';
    const DEFAULT_PINS = ['browser', 'explorer', 'music', 'settings'];
    const DEFAULT_CFG  = { ai: true, tm: true, search: true, overflow: false, start2: true, color: '#1e222c', opacity: 66, blur: 55, radius: 100 };

    const SVG = {
        chev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
        taskview: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="8" y="3.5" width="12.5" height="12.5" rx="3"/><path d="M16 20.5H7a3.5 3.5 0 0 1-3.5-3.5V8"/></svg>',
        brain: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/><path d="M3.477 10.896a4 4 0 0 1 .585-.396"/><path d="M19.938 10.5a4 4 0 0 1 .585.396"/><path d="M6 18a4 4 0 0 1-1.967-.516"/><path d="M19.967 17.484A4 4 0 0 1 18 18"/></svg>',
        plus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        history: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7.5V12l3 2"/><path d="M4.2 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z"/></svg>'
    };

    const B = {
        style: 'berke',
        cfg: Object.assign({}, DEFAULT_CFG),
        pins: DEFAULT_PINS.slice(),
        center: null, pill: null, add: null, left: null, sc: null, bell: null, badge: null,
        grid: null, addMenu: null, ctx: null,
        sig: '', built: false, noClick: false,
        watchersOn: false, mo: null, timer: null, queued: false, hooked: false
    };

    const $ = (id) => document.getElementById(id);
    const isB2 = () => B.style === 'bar2';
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

    function loadJSON(key, fb) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
    function load() {
        try { B.style = localStorage.getItem('berkeos_taskbar_style') === 'bar2' ? 'bar2' : 'berke'; } catch (e) {}
        const c = loadJSON(LS_CFG, null);
        if (c && typeof c === 'object') {
            B.cfg = Object.assign({}, DEFAULT_CFG, c);
            if (parseInt(c.radius) === 69) { B.cfg.radius = DEFAULT_CFG.radius; saveJSON(LS_CFG, B.cfg); }
        }
        ['ai', 'tm', 'search', 'overflow', 'start2'].forEach(k => { B.cfg[k] = !!B.cfg[k]; });
        if (!/^#[0-9a-f]{6}$/i.test(B.cfg.color)) B.cfg.color = DEFAULT_CFG.color;
        ['opacity', 'blur', 'radius'].forEach(k => { const n = parseInt(B.cfg[k]); B.cfg[k] = isNaN(n) ? DEFAULT_CFG[k] : Math.max(0, Math.min(100, n)); });
        const p = loadJSON(LS_PINS, null);
        if (Array.isArray(p)) B.pins = p.filter(x => typeof x === 'string');
    }
    const saveCfg = () => saveJSON(LS_CFG, B.cfg);
    const savePins = () => {
        if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.capturePins && VirtualDesktops.capturePins('bar2', B.pins)) return;
        saveJSON(LS_PINS, B.pins);
    };
    function setPins(arr) {
        if (Array.isArray(arr)) B.pins = arr.filter(x => typeof x === 'string');
        else { B.pins = DEFAULT_PINS.slice(); const p = loadJSON(LS_PINS, null); if (Array.isArray(p)) B.pins = p.filter(x => typeof x === 'string'); }
        sync(true);
    }
    const getPins = () => B.pins.slice();

    const iconMarkup = (v) => { const x = String(v == null ? '' : v); return /^\s*<svg[\s>]/i.test(x) ? x : esc(x); };
    function iconHtml(app, size) {
        if (typeof AppIcons !== 'undefined' && AppIcons.has(app.id)) {
            return `<img src="${esc(AppIcons.src(app.id))}" alt="" draggable="false" style="width:${size}px;height:${size}px;">`;
        }
        if (app.icon && String(app.icon).startsWith('data:image')) {
            return `<img class="cover" src="${esc(app.icon)}" alt="" draggable="false" style="width:${size}px;height:${size}px;">`;
        }
        return `<span class="emo" style="font-size:${Math.round(size * 0.86)}px;">${iconMarkup(app.icon || '📱')}</span>`;
    }

    function mkBtn(id, cls, html, title) {
        const b = document.createElement('button');
        b.type = 'button';
        if (id) b.id = id;
        b.className = cls;
        b.innerHTML = html;
        if (title) { b.title = title; b.setAttribute('aria-label', title); }
        return b;
    }

    function ensureDom() {
        const tb = $('taskbar');
        if (!tb) return false;
        if (B.center && document.body.contains(B.center)) return true;

        let left = $('b2-left');
        if (!left) {
            left = document.createElement('div');
            left.id = 'b2-left';
            const start = mkBtn('b2-start', 'b2-circle', '<img src="assets/icons/logo-blue.webp" alt="" draggable="false">', tr('taskbar.start', 'Başlat'));
            start.addEventListener('click', (e) => { e.stopPropagation(); closeAll(); openStartMenu(); });
            const nav = document.createElement('div');
            nav.id = 'b2-nav';
            nav.className = 'b2-pill';
            const gb = mkBtn('b2-grid-btn', 'b2-btn', SVG.chev, tr('b2.all_apps', 'Tüm uygulamalar'));
            gb.addEventListener('click', (e) => { e.stopPropagation(); toggleGrid(); });
            const tv = mkBtn('b2-tv-btn', 'b2-btn vd-taskview-btn', SVG.taskview, tr('vdesktop.task_view', 'Görev Görünümü'));
            tv.addEventListener('click', (e) => { closeAll(); if (typeof toggleTaskView === 'function') toggleTaskView(e); });
            nav.appendChild(gb); nav.appendChild(tv);
            left.appendChild(start); left.appendChild(nav);
            tb.insertBefore(left, tb.firstChild);
        }
        B.left = left;

        let c = $('b2-center');
        if (!c) {
            c = document.createElement('nav');
            c.id = 'b2-center';
            c.setAttribute('aria-label', tr('w11.apps_label', 'Görev çubuğu uygulamaları'));
            const pill = document.createElement('div');
            pill.id = 'b2-apps-pill';
            pill.className = 'b2-pill';
            const add = mkBtn('b2-add', 'b2-circle', SVG.plus, tr('b2.add_app', 'Uygulama ekle'));
            add.addEventListener('click', (e) => { e.stopPropagation(); toggleAddMenu(add); });
            c.appendChild(pill); c.appendChild(add);
            const tray = tb.querySelector('.taskbar-tray');
            tb.insertBefore(c, tray || null);
            B.pill = pill; B.add = add;
        } else { B.pill = $('b2-apps-pill'); B.add = $('b2-add'); }
        B.center = c;

        let sc = $('b2-sc');
        if (!sc) {
            sc = document.createElement('div');
            sc.id = 'b2-sc';
            const ai = mkBtn('b2-ai', 'b2-circle', SVG.brain, 'BerkeAI');
            ai.addEventListener('click', (e) => { e.stopPropagation(); closeAll(); if (typeof toggleAI === 'function') toggleAI(); else openApp('berkeai'); });
            ai.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); shortcutMenu(e, 'ai'); });
            const tm = mkBtn('b2-tm', 'b2-circle', SVG.history, tr('appname.timemachine', 'Zaman Makinesi'));
            tm.addEventListener('click', (e) => { e.stopPropagation(); closeAll(); openApp('timemachine'); });
            tm.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); shortcutMenu(e, 'tm'); });
            sc.appendChild(ai); sc.appendChild(tm);
            const tray = tb.querySelector('.taskbar-tray');
            tb.insertBefore(sc, tray || null);
        }
        B.sc = sc;

        let bell = $('b2-bell');
        if (!bell) {
            bell = document.createElement('span');
            bell.id = 'b2-bell';
            bell.className = 'tray-item icon-svg';
            bell.innerHTML = `${SVG.bell}<span class="b2-bell-badge" id="b2-bell-badge" style="display:none;"></span>`;
            bell.addEventListener('click', (e) => { e.stopPropagation(); closeAll(); if (typeof showNotificationPanel === 'function') showNotificationPanel(); });
            const clock = $('taskbar-clock');
            if (clock && clock.parentNode) clock.parentNode.insertBefore(bell, clock.nextSibling);
            else { const tray = tb.querySelector('.taskbar-tray'); if (tray) tray.appendChild(bell); }
        }
        bell.title = tr('taskbar.notifications', 'Bildirimler');
        B.bell = bell;
        B.badge = $('b2-bell-badge');
        syncBell();
        return true;
    }

    function syncBell() {
        if (!B.badge) return;
        const src = $('notif-badge');
        const txt = src ? src.textContent.trim() : '';
        const shown = !!src && src.style.display !== 'none' && txt && txt !== '0';
        B.badge.style.display = shown ? 'flex' : 'none';
        B.badge.textContent = shown ? txt : '';
    }

    function buildItems() {
        const items = [];
        const seen = new Set();
        B.pins.forEach(id => {
            const a = appInfo(id);
            if (!a || !a.installed || seen.has(id)) return;
            seen.add(id);
            items.push({ id, app: a, pinned: true });
        });
        document.querySelectorAll('#window-container .window[data-app]').forEach(w => {
            const id = w.dataset.app;
            if (seen.has(id) || w.classList.contains('closing')) return;
            const a = appInfo(id);
            if (!a) return;
            seen.add(id);
            items.push({ id, app: a, pinned: false });
        });
        return items;
    }
    const signature = (items) => items.map(i => i.id + (i.pinned ? 'p' : '')).join(',');

    function rebuild(items) {
        const prev = new Set(Array.from(B.pill.querySelectorAll('.b2-btn[data-id]')).map(b => b.dataset.id));
        Array.from(B.pill.children).forEach(ch => { if (!ch.classList.contains('lg-layer') && !ch.classList.contains('lg-rim')) ch.remove(); });
        items.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'b2-btn';
            btn.dataset.id = item.id;
            btn.title = item.app.name;
            btn.setAttribute('aria-label', item.app.name);
            btn.innerHTML = `<span class="ic">${iconHtml(item.app, 28)}</span><span class="ind"></span>`;
            if (B.built && !prev.has(item.id)) btn.classList.add('pop');
            btn.addEventListener('click', () => { if (B.noClick) return; activate(item.id, btn); });
            if (item.pinned) bindDrag(btn, item.id);
            btn.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); taskbarMenu(e, item.id); });
            if (typeof TaskbarPeek !== 'undefined' && TaskbarPeek.attach) {
                try { TaskbarPeek.attach(btn, item.id, item.app.name, item.app.icon); } catch (e) {}
            }
            B.pill.appendChild(btn);
        });
        B.built = true;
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
                B.noClick = true;
                setTimeout(() => { B.noClick = false; }, 0);
                const pinnedBtns = Array.from(B.pill.querySelectorAll('.b2-btn[data-id]')).filter(b => B.pins.includes(b.dataset.id));
                const shown = pinnedBtns.map(b => b.dataset.id);
                const others = shown.filter(x => x !== id);
                let idx = 0;
                pinnedBtns.forEach(b => {
                    if (b.dataset.id === id) return;
                    const r = b.getBoundingClientRect();
                    if (r.left + r.width / 2 < ev.clientX) idx++;
                });
                others.splice(idx, 0, id);
                B.pins = others.concat(B.pins.filter(x => !shown.includes(x)));
                savePins();
                sync(true);
            };
            btn.addEventListener('pointermove', onMove);
            btn.addEventListener('pointerup', onUp);
            btn.addEventListener('pointercancel', onUp);
        });
    }

    function updateStates() {
        if (!B.pill) return;
        const front = frontWindow();
        B.pill.querySelectorAll('.b2-btn[data-id]').forEach(btn => {
            const w = winOf(btn.dataset.id);
            const min = isMin(w);
            btn.classList.toggle('run', !!w);
            btn.classList.toggle('min', !!w && min);
            btn.classList.toggle('focus', !!w && !min && w === front);
        });
        const gb = $('b2-grid-btn'); if (gb) gb.classList.toggle('on', !!(B.grid && B.grid.classList.contains('on')));
    }

    function sync(force) {
        if (!isB2()) return;
        if (typeof BerkeDW === 'undefined') return;
        if (!ensureDom()) return;
        const items = buildItems();
        const sig = signature(items);
        if (force || sig !== B.sig || !B.built) { B.sig = sig; rebuild(items); }
        updateStates();
        syncBell();
    }

    function activate(id, btn) {
        closeAll();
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
                if (typeof bringToFront === 'function') bringToFront(w); else openApp(id);
            }
        } else {
            if (btn) { btn.classList.add('launching'); setTimeout(() => btn.classList.remove('launching'), 500); }
            openApp(id);
        }
        setTimeout(() => sync(), 120);
    }

    function pinTaskbar(id)   { if (!B.pins.includes(id)) { B.pins.push(id); savePins(); sync(true); } }
    function unpinTaskbar(id) { const i = B.pins.indexOf(id); if (i >= 0) { B.pins.splice(i, 1); savePins(); sync(true); } }

    function ensureGrid() {
        if (B.grid && document.body.contains(B.grid)) return;
        const g = document.createElement('section');
        g.id = 'b2-grid';
        g.setAttribute('role', 'dialog');
        g.setAttribute('aria-label', tr('b2.all_apps', 'Tüm uygulamalar'));
        g.addEventListener('click', (e) => {
            const it = e.target.closest('.b2g-item');
            if (!it) return;
            const id = it.dataset.id;
            closeGrid();
            openApp(id);
            setTimeout(() => sync(), 120);
        });
        g.addEventListener('contextmenu', (e) => {
            const it = e.target.closest('.b2g-item');
            if (!it) return;
            e.preventDefault(); e.stopPropagation();
            taskbarMenu(e, it.dataset.id);
        });
        document.body.appendChild(g);
        B.grid = g;
    }
    function renderGrid() {
        const apps = appList().filter(a => a.installed).slice()
            .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }));
        B.grid.innerHTML = `
            <div class="b2g-head"><span>${esc(tr('b2.all_apps', 'Tüm uygulamalar'))}</span><span>${apps.length}</span></div>
            <div class="b2g-body"><div class="b2g-list">${apps.map(a => `
                <div class="b2g-item" data-id="${esc(a.id)}" title="${esc(a.name)}">
                    <span class="b2g-ic">${iconHtml(a, 38)}</span>
                    <span class="b2g-name">${esc(a.name)}</span>
                </div>`).join('')}</div></div>`;
    }
    function openGrid() { closeAll(); ensureGrid(); renderGrid(); B.grid.classList.add('on'); updateStates(); }
    function closeGrid() { if (B.grid) B.grid.classList.remove('on'); updateStates(); }
    function toggleGrid() { if (B.grid && B.grid.classList.contains('on')) closeGrid(); else openGrid(); }

    function ensureAddMenu() {
        if (B.addMenu && document.body.contains(B.addMenu)) return;
        const m = document.createElement('div');
        m.id = 'b2-addmenu';
        m.addEventListener('click', (e) => {
            const it = e.target.closest('.b2a-i');
            if (!it) return;
            pinTaskbar(it.dataset.id);
            closeAddMenu();
        });
        document.body.appendChild(m);
        B.addMenu = m;
    }
    function toggleAddMenu(anchor) {
        ensureAddMenu();
        if (B.addMenu.classList.contains('on')) { closeAddMenu(); return; }
        closeAll();
        const addable = appList().filter(a => a.installed && !B.pins.includes(a.id))
            .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }));
        B.addMenu.innerHTML = `<div class="b2a-head">${esc(tr('b2.pin_to_bar', 'Alt bara sabitle'))}</div>` +
            (addable.map(a => `<div class="b2a-i" data-id="${esc(a.id)}"><span class="b2a-ic">${iconHtml(a, 22)}</span><span>${esc(a.name)}</span></div>`).join('')
                || `<div class="b2a-empty">${esc(tr('b2.nothing_to_add', 'Eklenecek uygulama kalmadı.'))}</div>`);
        B.addMenu.classList.add('on');
        const r = anchor.getBoundingClientRect();
        const mw = B.addMenu.offsetWidth, mh = B.addMenu.offsetHeight;
        let x = r.left + r.width / 2 - mw / 2;
        x = Math.max(8, Math.min(window.innerWidth - mw - 8, x));
        B.addMenu.style.left = x + 'px';
        B.addMenu.style.top = Math.max(8, r.top - mh - 10) + 'px';
    }
    function closeAddMenu() { if (B.addMenu) B.addMenu.classList.remove('on'); }

    function ensureCtx() {
        if (B.ctx && document.body.contains(B.ctx)) return;
        const m = document.createElement('div');
        m.id = 'b2-ctx';
        document.body.appendChild(m);
        m.addEventListener('click', (e) => {
            const row = e.target.closest('.b2c-i');
            if (!row) return;
            const fn = m._fns && m._fns[+row.dataset.i];
            closeCtx();
            if (fn) fn();
        });
        m.addEventListener('contextmenu', (e) => e.preventDefault());
        B.ctx = m;
    }
    function closeCtx() { if (B.ctx) B.ctx.classList.remove('on'); }
    function openCtx(e, rows) {
        ensureCtx();
        const m = B.ctx;
        m._fns = [];
        const hasMenu = typeof AppMenu !== 'undefined';
        m.innerHTML = rows.map(r => {
            if (r.sep) return '<div class="b2c-sep"></div>';
            if (r.head === true) return `<div class="b2c-head"><span class="hic">${hasMenu ? AppMenu.headIcon(r, 16) : ''}</span>${esc(r.name)}</div>`;
            if (r.head) return `<div class="b2c-head">${r.head}</div>`;
            m._fns.push(r.fn);
            const ic = (r.icon && hasMenu) ? AppMenu.icon(r.icon, 15) : '';
            const ck = (r.check && hasMenu) ? `<span class="am-chk">${AppMenu.icon('check', 13)}</span>` : '';
            return `<div class="b2c-i${r.danger ? ' danger' : ''}" data-i="${m._fns.length - 1}"><span class="b2c-ic">${ic}</span><span class="b2c-lbl">${esc(r.label)}</span>${ck}</div>`;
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
        closeGrid(); closeAddMenu();
        const pinned = B.pins.includes(id);
        const pinRow = pinned
            ? { icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => unpinTaskbar(id) }
            : { icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => pinTaskbar(id) };
        const rows = (typeof AppMenu !== 'undefined')
            ? AppMenu.rows(id, { pin: [pinRow] })
            : [{ head: `<span class="hic">${iconHtml(a, 16)}</span>${esc(a.name)}` }, pinRow];
        rows.forEach(r => { if (r.fn) { const f = r.fn; r.fn = () => { f(); setTimeout(() => sync(), 350); }; } });
        openCtx(e, rows);
    }
    function shortcutMenu(e, key) {
        closeGrid(); closeAddMenu();
        openCtx(e, [
            { head: key === 'ai' ? 'BerkeAI' : tr('appname.timemachine', 'Zaman Makinesi') },
            { label: tr('b2.hide_shortcut', 'Bu kısayolu gizle'), fn: () => { setCfg({ [key]: false }); refreshSettings(); } }
        ]);
    }

    function hostStyle() {
        const c = document.body.classList;
        if (c.contains('taskbar-win11')) return 'win11';
        if (c.contains('dock-apple')) return 'apple';
        if (c.contains('taskbar-bar2') || isB2()) return 'bar2';
        return 'berke';
    }
    function useStart2() { const s = hostStyle(); return (s === 'bar2' || s === 'berke') && B.cfg.start2 && typeof Bar2Start !== 'undefined'; }
    function openStartMenu() {
        if (useStart2()) Bar2Start.toggle();
        else if (typeof window.toggleStartMenu === 'function') window.toggleStartMenu();
    }
    function closeAll() { closeGrid(); closeAddMenu(); closeCtx(); }

    function onDocDown(e) {
        if (!isB2() && !useStart2()) return;
        const inside = (el) => el && el.contains(e.target);
        if (B.ctx && B.ctx.classList.contains('on') && !inside(B.ctx)) closeCtx();
        if (B.addMenu && B.addMenu.classList.contains('on') && !inside(B.addMenu) && !e.target.closest('#b2-add')) closeAddMenu();
        if (B.grid && B.grid.classList.contains('on') && !inside(B.grid) && !e.target.closest('#b2-grid-btn')) closeGrid();
    }
    function onKey(e) {
        if (!isB2() || e.key !== 'Escape') return;
        if (B.ctx && B.ctx.classList.contains('on')) { closeCtx(); return; }
        if (B.addMenu && B.addMenu.classList.contains('on')) { closeAddMenu(); return; }
        if (B.grid && B.grid.classList.contains('on')) closeGrid();
    }

    function hookGlobals() {
        if (B.hooked) return;
        B.hooked = true;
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
        if (typeof window.toggleStartMenu === 'function') {
            const orig = window.toggleStartMenu;
            window.toggleStartMenu = function () {
                if (isB2()) closeAll();
                if (useStart2()) { Bar2Start.toggle(); return; }
                if (typeof Bar2Start !== 'undefined' && Bar2Start.isOpen()) Bar2Start.close();
                return orig.apply(this, arguments);
            };
        }
        if (typeof window.filterStartMenu === 'function') {
            const orig = window.filterStartMenu;
            window.filterStartMenu = function (value) {
                if (useStart2()) { if (!Bar2Start.isOpen() || String(value || '').trim()) Bar2Start.open(String(value || '')); return; }
                return orig.apply(this, arguments);
            };
        }
        document.addEventListener('mousedown', onDocDown, true);
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('blur', () => closeAll());
    }

    function startWatchers() {
        if (B.watchersOn) return;
        B.watchersOn = true;
        const q = () => {
            if (B.queued) return;
            B.queued = true;
            requestAnimationFrame(() => { B.queued = false; sync(); });
        };
        const wc = $('window-container');
        if (wc && typeof MutationObserver !== 'undefined') {
            B.mo = new MutationObserver((muts) => {
                for (const m of muts) {
                    if (m.type === 'childList' || (m.target && m.target.classList && m.target.classList.contains('window'))) { q(); return; }
                }
            });
            B.mo.observe(wc, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
        B.timer = setInterval(() => { if (!document.hidden) sync(); }, 1500);
    }
    function stopWatchers() {
        if (!B.watchersOn) return;
        B.watchersOn = false;
        if (B.mo) { B.mo.disconnect(); B.mo = null; }
        clearInterval(B.timer); B.timer = null;
    }

    const LOOK_VARS = ['--b2-surface', '--b2-panel', '--b2-blur', '--b2-r', '--b2-rin'];
    function applyLook() {
        const root = document.documentElement.style;
        const c = B.cfg.color;
        const rgb = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)).join(', ');
        root.setProperty('--b2-surface', `rgba(${rgb}, ${(B.cfg.opacity / 100).toFixed(2)})`);
        root.setProperty('--b2-panel', `rgba(${rgb}, ${Math.min(0.97, 0.5 + B.cfg.opacity / 200).toFixed(2)})`);
        root.setProperty('--b2-blur', (B.cfg.blur * 0.4).toFixed(1) + 'px');
        const r = B.cfg.radius * 0.26;
        root.setProperty('--b2-r', r.toFixed(1) + 'px');
        root.setProperty('--b2-rin', Math.min(12, r * 0.7).toFixed(1) + 'px');
    }
    function clearLook() { LOOK_VARS.forEach(v => document.documentElement.style.removeProperty(v)); }

    function applyCfgClasses() {
        applyLook();
        const cl = document.body.classList;
        cl.toggle('b2-noai', !B.cfg.ai);
        cl.toggle('b2-notm', !B.cfg.tm);
        cl.toggle('b2-nosearch', !B.cfg.search);
        cl.toggle('b2-overflow', !!B.cfg.overflow);
    }

    function apply() {
        document.body.classList.toggle('taskbar-bar2', isB2());
        if (isB2()) {
            applyCfgClasses();
            ensureDom();
            sync(true);
            startWatchers();
        } else {
            stopWatchers();
            closeAll();
            if (typeof Bar2Start !== 'undefined') Bar2Start.close();
            document.body.classList.remove('b2-noai', 'b2-notm', 'b2-nosearch', 'b2-overflow');
            clearLook();
        }
        if (typeof AppleDock !== 'undefined' && AppleDock.applyScale) AppleDock.applyScale();
    }

    function setStyle(v) {
        B.style = (v === 'bar2') ? 'bar2' : (v === 'apple' || v === 'win11' ? v : 'berke');
        apply();
    }

    function setCfg(patch) {
        Object.assign(B.cfg, patch);
        saveCfg();
        if (isB2()) applyCfgClasses();
        if (patch && patch.start2 === false && typeof Bar2Start !== 'undefined') Bar2Start.close();
    }

    function resetAll() {
        B.pins = DEFAULT_PINS.slice();
        B.cfg = Object.assign({}, DEFAULT_CFG);
        savePins(); saveCfg();
        if (isB2()) { applyCfgClasses(); sync(true); }
    }

    function previewHtml() {
        const ic = ['#ff6b81', '#ffd166', '#5fd38d'].map(c => `<span style="width:8px;height:8px;border-radius:3px;background:${c};"></span>`).join('');
        const pill = 'height:13px;border-radius:5px;background:rgba(30,34,44,0.85);border:1px solid rgba(255,255,255,0.18);display:flex;align-items:center;justify-content:center;gap:3px;';
        return `<div style="position:absolute;left:4px;right:4px;bottom:4px;height:13px;">
                <span style="position:absolute;left:0;width:13px;${pill}"><i style="width:6px;height:6px;border-radius:2px;background:#4cc2ff;display:block;"></i></span>
                <span style="position:absolute;left:16px;width:20px;${pill}"></span>
                <span style="position:absolute;left:50%;transform:translateX(-50%);padding:0 5px;${pill}">${ic}</span>
                <span style="position:absolute;right:30px;width:13px;${pill}"></span>
                <span style="position:absolute;right:0;width:27px;${pill}"></span>
            </div>`;
    }

    function renderSettings() {
        if (!isB2()) return '';
        const installed = appList().filter(a => a.installed);
        const pinnedApps = B.pins.map(appInfo).filter(a => a && a.installed);
        const addable = installed.filter(a => !B.pins.includes(a.id));
        const chk = (id, label, on) => `
            <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:10px;">
                <input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${esc(label)}
            </label>`;
        const slider = (id, label, v) => `
            <div class="appearance-row">
                <label>${esc(label)} <span id="${id}-val">${v}</span></label>
                <input type="range" id="${id}" min="0" max="100" step="1" value="${v}">
            </div>`;
        return `
            <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">🫧 ${esc(tr('b2.opts', 'Alt Bar 2 Seçenekleri'))}</div>
                ${chk('b2-opt-start2', tr('b2.opt_start2', 'Yeni Başlat menüsünü (Başlat 2) kullan'), B.cfg.start2)}
                ${chk('b2-opt-ai', tr('b2.opt_ai', 'BerkeAI kısayolunu göster'), B.cfg.ai)}
                ${chk('b2-opt-tm', tr('b2.opt_tm', 'Zaman Makinesi kısayolunu göster'), B.cfg.tm)}
                ${chk('b2-opt-search', tr('b2.opt_search', 'Arama kutusunu göster'), B.cfg.search)}
                ${chk('b2-opt-overflow', tr('b2.opt_overflow', 'Gizli simgeler okunu göster (Sesli Komut, Pano, Güç Modu…)'), B.cfg.overflow)}
                <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
                    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:8px;">🎨 ${esc(tr('b2.look', 'Görünüm'))}</div>
                    <div class="appearance-row" style="display:flex;align-items:center;gap:10px;">
                        <label style="flex:1;">${esc(tr('b2.color', 'Renk'))}</label>
                        <input type="color" id="b2-opt-color" value="${B.cfg.color}" style="width:44px;height:28px;border:0;background:none;cursor:pointer;">
                    </div>
                    ${slider('b2-opt-opacity', tr('b2.opacity', 'Saydamlık (opaklık)'), B.cfg.opacity)}
                    ${slider('b2-opt-blur', tr('b2.blur', 'Bulanıklık'), B.cfg.blur)}
                    ${slider('b2-opt-radius', tr('b2.radius', 'Köşe yuvarlaklığı'), B.cfg.radius)}
                    <button class="btn-secondary" style="padding:6px 14px;font-size:12px;margin-top:10px;" onclick="Bar2Taskbar.resetLook()">↺ ${esc(tr('b2.reset_look', 'Görünümü sıfırla'))}</button>
                </div>
                <div style="color:#888;font-size:11.5px;margin-top:10px;">${esc(tr('b2.opt_hint', 'Kısayollara sağ tıklayıp da gizleyebilirsin. ‹ düğmesi tüm uygulamaları 8\'li ızgarada açar.'))}</div>
            </div>
            ${(typeof Bar2Start !== 'undefined' && Bar2Start.renderSettings) ? Bar2Start.renderSettings() : ''}

            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📌 ${esc(tr('w11.tb_apps', 'Görev Çubuğundaki Uygulamalar'))}</div>
                <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(tr('b2.tb_apps_d', 'Sıralamayı değiştirmek için çubukta ikonu sürükle. (+) düğmesiyle veya sağ tıklayarak sabitleyebilir/kaldırabilirsin.'))}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${pinnedApps.map(a => `
                        <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:12px;color:#ddd;">
                            ${esc(a.name)}
                            <span onclick="Bar2Taskbar.unpinFromSettings('${esc(a.id)}')" title="${esc(tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'))}" style="cursor:pointer;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:rgba(255,255,255,0.1);font-size:10px;">✕</span>
                        </span>`).join('') || `<span style="color:#666;font-size:12px;">${esc(tr('w11.tb_empty', 'Sabitlenmiş uygulama yok.'))}</span>`}
                </div>
                <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap;">
                    <select id="b2-add-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;max-width:240px;">
                        ${addable.map(a => `<option value="${esc(a.id)}" style="color:#000;">${esc(a.name)}</option>`).join('') || '<option value="" style="color:#000;">—</option>'}
                    </select>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="Bar2Taskbar.addFromSettings()" ${addable.length ? '' : 'disabled'}>＋ ${esc(tr('w11.add_tb', 'Görev çubuğuna ekle'))}</button>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-left:auto;" onclick="Bar2Taskbar.resetFromSettings()">↺ ${esc(tr('settings.reset_default', 'Varsayılana Döndür'))}</button>
                </div>
            </div>`;
    }

    function wireSettings() {
        const bind = (id, key) => { const el = $(id); if (el) el.addEventListener('change', () => setCfg({ [key]: el.checked })); };
        const col = $('b2-opt-color');
        if (col) col.addEventListener('input', () => { setCfg({ color: col.value }); applyLook(); });
        [['b2-opt-opacity', 'opacity'], ['b2-opt-blur', 'blur'], ['b2-opt-radius', 'radius']].forEach(([id, k]) => {
            const el = $(id); if (!el) return;
            el.addEventListener('input', () => { const v = parseInt(el.value); $(id + '-val').textContent = v; setCfg({ [k]: v }); applyLook(); });
        });
        if (typeof Bar2Start !== 'undefined' && Bar2Start.wireSettings) Bar2Start.wireSettings();
        const s2 = $('b2-opt-start2');
        if (s2) s2.addEventListener('change', () => { setCfg({ start2: s2.checked }); if (!isB2()) refreshSettings(); });
        bind('b2-opt-ai', 'ai'); bind('b2-opt-tm', 'tm'); bind('b2-opt-search', 'search'); bind('b2-opt-overflow', 'overflow');
    }
    const refreshSettings = () => {
        if (typeof switchSettingsTab !== 'function') return;
        const content = document.querySelector('.settings-content');
        const open = content ? Array.from(content.querySelectorAll('.settings-section')).map((sec, i) => sec.classList.contains('collapsed') ? -1 : i).filter(i => i >= 0) : [];
        const top = content ? content.scrollTop : 0;
        switchSettingsTab('personalization');
        const c2 = document.querySelector('.settings-content');
        if (!c2) return;
        const secs = c2.querySelectorAll('.settings-section');
        open.forEach(i => { const sec = secs[i]; if (sec && sec.classList.contains('collapsed')) { const h = sec.querySelector(':scope > h4'); if (h) h.click(); } });
        c2.scrollTop = top;
    };

    function init() {
        load();
        hookGlobals();
        if (isB2()) {
            document.body.classList.add('taskbar-bar2');
            applyCfgClasses();
            const start = () => apply();
            if ($('taskbar')) start(); else document.addEventListener('DOMContentLoaded', start);
        }
    }
    init();

    return {
        refresh: refreshSettings, isBar2: isB2, useStart2, hostStyle, getCfg: () => Object.assign({}, B.cfg), setStyle, setCfg, sync, apply, resetAll, setPins, getPins,
        renderSettings, wireSettings, previewHtml, openCtx, iconHtml, closeAll,
        pinTaskbar, unpinTaskbar, taskbarMenu, openGrid, closeGrid, toggleGrid,
        resetLook() { setCfg({ color: DEFAULT_CFG.color, opacity: DEFAULT_CFG.opacity, blur: DEFAULT_CFG.blur, radius: DEFAULT_CFG.radius }); applyLook(); refreshSettings(); },
        unpinFromSettings(id) { unpinTaskbar(id); refreshSettings(); },
        addFromSettings() { const s = $('b2-add-select'); if (s && s.value) { pinTaskbar(s.value); refreshSettings(); } },
        resetFromSettings() { resetAll(); refreshSettings(); }
    };
})();
window.Bar2Taskbar = Bar2Taskbar;
