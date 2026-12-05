
const AuroraBar = (function () {
    'use strict';

    const LS_CFG = 'berkeos_a3_cfg';
    const LS_PINS = 'berkeos_a3_pins';
    const LS_STYLE = 'berkeos_taskbar_style';
    const LS_TRAY_OFF = 'berkeos_a3_tray_off';
    const DEFAULT_PINS = ['explorer', 'browser', 'music', 'settings'];
    const DEFAULT_CFG = {
        color: '#121626', opacity: 56, blur: 55, radius: 70, icon: 30,
        accent: '#7dd3fc', palette: 'aurora', glow: true, speed: 50,
        wave: true, island: true, ai: true, tv: true, search: true, overflow: false
    };
    const PALETTES = {
        aurora: ['#5ee7ff', '#a78bfa', '#ff7ac6', '#6ee7b7'],
        sunset: ['#ff9a62', '#ff5d8f', '#c56bff', '#ffd166'],
        ocean:  ['#38bdf8', '#2563eb', '#22d3ee', '#818cf8'],
        neon:   ['#39ff14', '#00f0ff', '#ff00e5', '#fffb00']
    };
    const PAL_ORDER = ['aurora', 'sunset', 'ocean', 'neon', 'mono'];
    const PAL_FALLBACK = { aurora: 'Aurora', sunset: 'Gün batımı', ocean: 'Okyanus', neon: 'Neon', mono: 'Tek renk' };

    const SVG = {
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        taskview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="8" y="3.5" width="12.5" height="12.5" rx="3"/><path d="M16 20.5H7a3.5 3.5 0 0 1-3.5-3.5V8"/></svg>',
        brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3.5 3.5 0 0 0 2 6 3 3 0 0 0 3 2.5"/><path d="M15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3.5 3.5 0 0 1-2 6 3 3 0 0 1-3 2.5"/><path d="M9 3v16.5"/><path d="M15 3v16.5"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
        desk: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
    };

    const A = {
        style: 'berke', cfg: Object.assign({}, DEFAULT_CFG), pins: DEFAULT_PINS.slice(),
        island: null, dock: null, apps: null, blob: null, add: null, bell: null, badge: null, tip: null, pop: null,
        sig: '', built: false, noClick: false, hooked: false, watchersOn: false, mo: null, timer: null, queued: false,
        islSig: ''
    };

    const $ = (id) => document.getElementById(id);
    const isA3 = () => A.style === 'aurora';
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml)
        ? Security.escapeHtml(String(s))
        : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tr = (k, f, v) => (typeof t === 'function') ? t(k, f, v) : String(f).replace(/\{(\w+)\}/g, (m, n) => (v && v[n] != null) ? v[n] : m);
    const appList = () => (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps : [];
    const appInfo = (id) => appList().find(a => a.id === id) || null;
    const winOf = (id) => {
        const w = document.querySelector(`#window-container .window[data-app="${id}"]`);
        return (w && !w.classList.contains('closing')) ? w : null;
    };
    const isMin = (w) => !!w && (w.classList.contains('minimized') || w.style.display === 'none');
    const pos = () => (typeof TaskbarPos !== 'undefined' && TaskbarPos.current) ? TaskbarPos.current() : 'bottom';
    const clamp = (v, a, b, d) => { const n = parseInt(v); return isNaN(n) ? d : Math.max(a, Math.min(b, n)); };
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
    function openWindowCount() {
        let n = 0;
        document.querySelectorAll('#window-container .window').forEach(w => { if (!w.classList.contains('closing')) n++; });
        return n;
    }

    function loadJSON(key, fb) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
    function load() {
        try { A.style = localStorage.getItem(LS_STYLE) === 'aurora' ? 'aurora' : 'berke'; } catch (e) {}
        const c = loadJSON(LS_CFG, null);
        if (c && typeof c === 'object') A.cfg = Object.assign({}, DEFAULT_CFG, c);
        ['glow', 'wave', 'island', 'ai', 'tv', 'search', 'overflow'].forEach(k => { A.cfg[k] = !!A.cfg[k]; });
        if (!/^#[0-9a-f]{6}$/i.test(A.cfg.color)) A.cfg.color = DEFAULT_CFG.color;
        if (!/^#[0-9a-f]{6}$/i.test(A.cfg.accent)) A.cfg.accent = DEFAULT_CFG.accent;
        if (PAL_ORDER.indexOf(A.cfg.palette) < 0) A.cfg.palette = DEFAULT_CFG.palette;
        A.cfg.opacity = clamp(A.cfg.opacity, 0, 100, DEFAULT_CFG.opacity);
        A.cfg.blur = clamp(A.cfg.blur, 0, 100, DEFAULT_CFG.blur);
        A.cfg.radius = clamp(A.cfg.radius, 0, 100, DEFAULT_CFG.radius);
        A.cfg.icon = clamp(A.cfg.icon, 22, 48, DEFAULT_CFG.icon);
        A.cfg.speed = clamp(A.cfg.speed, 0, 100, DEFAULT_CFG.speed);
        const p = loadJSON(LS_PINS, null);
        if (Array.isArray(p)) A.pins = p.filter(x => typeof x === 'string');
    }
    const saveCfg = () => saveJSON(LS_CFG, A.cfg);
    const savePins = () => saveJSON(LS_PINS, A.pins);
    const getPins = () => A.pins.slice();
    function setPins(arr) {
        if (Array.isArray(arr)) A.pins = arr.filter(x => typeof x === 'string');
        else { A.pins = DEFAULT_PINS.slice(); const p = loadJSON(LS_PINS, null); if (Array.isArray(p)) A.pins = p.filter(x => typeof x === 'string'); }
        sync(true);
    }

    const iconMarkup = (v) => { const x = String(v == null ? '' : v); return /^\s*<svg[\s>]/i.test(x) ? x : esc(x); };
    function iconHtml(app, size) {
        const px = size ? `style="width:${size}px;height:${size}px;"` : '';
        if (typeof AppIcons !== 'undefined' && AppIcons.has(app.id)) return `<img src="${esc(AppIcons.src(app.id))}" alt="" draggable="false" ${px}>`;
        if (app.icon && String(app.icon).startsWith('data:image')) return `<img class="cover" src="${esc(app.icon)}" alt="" draggable="false" ${px}>`;
        return `<span class="emo"${size ? ` style="font-size:${Math.round(size * 0.86)}px;"` : ''}>${iconMarkup(app.icon || '📱')}</span>`;
    }

    function mkBtn(id, cls, html, label, tip) {
        const b = document.createElement('button');
        b.type = 'button';
        if (id) b.id = id;
        b.className = cls;
        b.innerHTML = html;
        if (label) { b.setAttribute('aria-label', label); b.dataset.tip = tip || label; }
        return b;
    }

    function ensureDom() {
        const tb = $('taskbar');
        if (!tb) return false;
        if (A.dock && document.body.contains(A.dock) && A.island && document.body.contains(A.island)) return true;
        const tray = tb.querySelector('.taskbar-tray');

        let isl = $('a3-island');
        if (!isl) {
            isl = document.createElement('button');
            isl.type = 'button';
            isl.id = 'a3-island';
            isl.className = 'a3-b';
            isl.innerHTML = '<span class="a3-isl-ic"></span><span class="a3-isl-tx"><b></b><i></i></span>';
            isl.addEventListener('click', (e) => { e.stopPropagation(); closePop(); if (typeof toggleTaskView === 'function') toggleTaskView(e); });
            isl.addEventListener('contextmenu', (e) => e.preventDefault());
            tb.insertBefore(isl, tb.firstChild);
        }
        A.island = isl;

        let dock = $('a3-dock');
        if (!dock) {
            dock = document.createElement('nav');
            dock.id = 'a3-dock';
            dock.setAttribute('aria-label', tr('w11.apps_label', 'Görev çubuğu uygulamaları'));
            const orb = mkBtn('a3-orb', 'a3-b', '<img src="assets/icons/logo-blue.webp" alt="" draggable="false">', tr('taskbar.start', 'Başlat'));
            orb.addEventListener('click', (e) => { e.stopPropagation(); closePop(); if (typeof window.toggleStartMenu === 'function') window.toggleStartMenu(); });
            const sr = mkBtn('a3-search', 'a3-b a3-q', SVG.search, tr('taskbar.search_placeholder', 'Her şeyi ara'));
            sr.addEventListener('click', (e) => {
                e.stopPropagation(); closePop();
                if (typeof Bar2Start !== 'undefined' && typeof Bar2Taskbar !== 'undefined' && Bar2Taskbar.useStart2 && Bar2Taskbar.useStart2()) Bar2Start.open('');
                else if (typeof window.toggleStartMenu === 'function') window.toggleStartMenu();
            });
            const sep1 = document.createElement('span'); sep1.className = 'a3-sep';
            const apps = document.createElement('div'); apps.id = 'a3-apps';
            const blob = document.createElement('i'); blob.id = 'a3-blob'; apps.appendChild(blob);
            const add = mkBtn('a3-add', 'a3-b a3-q', SVG.plus, tr('b2.add_app', 'Uygulama ekle'));
            add.addEventListener('click', (e) => { e.stopPropagation(); toggleAddMenu(add); });
            const sep2 = document.createElement('span'); sep2.className = 'a3-sep a3-sep2';
            const tv = mkBtn('a3-tv', 'a3-b a3-q', SVG.taskview, tr('vdesktop.task_view', 'Görev Görünümü'));
            tv.addEventListener('click', (e) => { e.stopPropagation(); closePop(); if (typeof toggleTaskView === 'function') toggleTaskView(e); });
            const ai = mkBtn('a3-ai', 'a3-b a3-q', SVG.brain, 'BerkeAI');
            ai.addEventListener('click', (e) => { e.stopPropagation(); closePop(); if (typeof toggleAI === 'function') toggleAI(); else if (typeof openApp === 'function') openApp('berkeai'); });
            [orb, sr, sep1, apps, add, sep2, tv, ai].forEach(n => dock.appendChild(n));
            dock.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.a3-b')) e.preventDefault(); });
            dock.addEventListener('pointerover', onTipOver);
            dock.addEventListener('pointerleave', hideTip);
            dock.addEventListener('pointerdown', hideTip);
            tb.insertBefore(dock, tray || null);
        }
        A.dock = dock; A.apps = $('a3-apps'); A.blob = $('a3-blob'); A.add = $('a3-add');

        let bell = $('a3-bell');
        if (!bell) {
            bell = document.createElement('span');
            bell.id = 'a3-bell';
            bell.className = 'tray-item icon-svg';
            bell.innerHTML = `${SVG.bell}<span class="a3-bell-badge" id="a3-bell-badge" style="display:none;"></span>`;
            bell.addEventListener('click', (e) => { e.stopPropagation(); closePop(); if (typeof showNotificationPanel === 'function') showNotificationPanel(); });
            const clock = $('taskbar-clock');
            if (clock && clock.parentNode) clock.parentNode.insertBefore(bell, clock.nextSibling);
            else if (tray) tray.appendChild(bell);
        }
        bell.title = tr('taskbar.notifications', 'Bildirimler');
        A.bell = bell; A.badge = $('a3-bell-badge');

        ensureTrayToggle(tb, tray);

        ensureOverlays();
        syncBell();
        return true;
    }

    function setTrayOff(v) {
        document.body.classList.toggle('a3-tray-off', !!v);
        try { localStorage.setItem(LS_TRAY_OFF, v ? '1' : '0'); } catch (e) {}
    }
    function ensureTrayToggle(tb, tray) {
        const chev = (up) => '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + (up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg>';
        if (tray && !$('a3-tray-hide')) {
            const h = document.createElement('button');
            h.type = 'button'; h.id = 'a3-tray-hide'; h.className = 'a3-tg';
            h.title = tr('a3.tray_hide', 'Paneli gizle'); h.innerHTML = chev(false);
            h.addEventListener('click', (e) => { e.stopPropagation(); closePop(); setTrayOff(true); });
            tray.insertBefore(h, tray.firstChild);
        }
        if (!$('a3-tray-show')) {
            const sh = document.createElement('button');
            sh.type = 'button'; sh.id = 'a3-tray-show'; sh.className = 'a3-tg';
            sh.title = tr('a3.tray_show', 'Paneli göster'); sh.innerHTML = chev(true);
            sh.addEventListener('click', (e) => { e.stopPropagation(); setTrayOff(false); });
            tb.appendChild(sh);
        }
        let off = false; try { off = localStorage.getItem(LS_TRAY_OFF) === '1'; } catch (e) {}
        document.body.classList.toggle('a3-tray-off', off);
    }

    function ensureOverlays() {
        if (!A.tip || !document.body.contains(A.tip)) {
            const tip = document.createElement('div'); tip.id = 'a3-tip'; document.body.appendChild(tip); A.tip = tip;
        }
        if (!A.pop || !document.body.contains(A.pop)) {
            const pop = document.createElement('div'); pop.id = 'a3-pop';
            pop.addEventListener('click', (e) => {
                const row = e.target.closest('.a3p-i');
                if (!row) return;
                const fn = pop._fns && pop._fns[+row.dataset.i];
                closePop();
                if (fn) fn();
            });
            pop.addEventListener('contextmenu', (e) => e.preventDefault());
            document.body.appendChild(pop); A.pop = pop;
        }
    }

    function syncBell() {
        if (!A.badge) return;
        const src = $('notif-badge');
        const txt = src ? src.textContent.trim() : '';
        const shown = !!src && src.style.display !== 'none' && txt && txt !== '0';
        A.badge.style.display = shown ? 'flex' : 'none';
        A.badge.textContent = shown ? txt : '';
    }

    function placeNear(el, r, gap) {
        const p = pos();
        const w = el.offsetWidth, h = el.offsetHeight, pad = 8;
        let x, y;
        if (p === 'left') { x = r.right + gap; y = r.top + r.height / 2 - h / 2; }
        else if (p === 'right') { x = r.left - w - gap; y = r.top + r.height / 2 - h / 2; }
        else {
            x = r.left + r.width / 2 - w / 2;
            y = (p === 'top') ? r.bottom + gap : r.top - h - gap;
        }
        x = Math.max(pad, Math.min(window.innerWidth - w - pad, x));
        y = Math.max(pad, Math.min(window.innerHeight - h - pad, y));
        el.style.left = x + 'px'; el.style.top = y + 'px';
    }
    function onTipOver(e) {
        const b = e.target.closest && e.target.closest('.a3-b[data-tip]');
        if (!b || !A.tip) { return; }
        if (A.pop && A.pop.classList.contains('on')) return;
        A.tip.textContent = b.dataset.tip;
        A.tip.classList.add('on');
        placeNear(A.tip, b.getBoundingClientRect(), 12);
    }
    function hideTip() { if (A.tip) A.tip.classList.remove('on'); }

    function showPop(rows, anchor) {
        ensureOverlays();
        hideTip();
        const m = A.pop;
        m._fns = [];
        const hasMenu = typeof AppMenu !== 'undefined';
        m.innerHTML = rows.map(r => {
            if (r.sep) return '<div class="a3p-sep"></div>';
            if (r.head === true) return `<div class="a3p-head"><span class="hic">${hasMenu ? AppMenu.headIcon(r, 16) : ''}</span>${esc(r.name)}</div>`;
            if (r.head) return `<div class="a3p-head">${r.head}</div>`;
            m._fns.push(r.fn);
            const ic = r.iconHtml ? r.iconHtml : ((r.icon && hasMenu) ? AppMenu.icon(r.icon, 15) : '');
            const ck = (r.check && hasMenu) ? `<span class="a3p-ck">${AppMenu.icon('check', 13)}</span>` : '';
            return `<div class="a3p-i${r.danger ? ' danger' : ''}" data-i="${m._fns.length - 1}"><span class="a3p-ic">${ic}</span><span class="a3p-lbl">${esc(r.label)}</span>${ck}</div>`;
        }).join('');
        m.classList.add('on');
        const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect()
            : { left: anchor.clientX, right: anchor.clientX, top: anchor.clientY, bottom: anchor.clientY, width: 0, height: 0 };
        placeNear(m, r, 12);
    }
    function closePop() { if (A.pop) A.pop.classList.remove('on'); }

    function buildItems() {
        const items = [], seen = new Set();
        A.pins.forEach(id => {
            const a = appInfo(id);
            if (!a || !a.installed || seen.has(id)) return;
            seen.add(id); items.push({ id, app: a, pinned: true });
        });
        document.querySelectorAll('#window-container .window[data-app]').forEach(w => {
            const id = w.dataset.app;
            if (seen.has(id) || w.classList.contains('closing')) return;
            const a = appInfo(id);
            if (!a) return;
            seen.add(id); items.push({ id, app: a, pinned: false });
        });
        return items;
    }
    const signature = (items) => items.map(i => i.id + (i.pinned ? 'p' : '')).join(',');

    function rebuild(items) {
        const prev = new Set(Array.from(A.apps.querySelectorAll('.a3-app')).map(b => b.dataset.id));
        Array.from(A.apps.children).forEach(ch => { if (ch.classList.contains('a3-app')) ch.remove(); });
        items.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'a3-b a3-app';
            btn.dataset.id = item.id;
            btn.dataset.tip = item.app.name;
            btn.setAttribute('aria-label', item.app.name);
            btn.innerHTML = `<span class="ic">${iconHtml(item.app)}</span><span class="dot"></span>`;
            if (A.built && !prev.has(item.id)) btn.classList.add('pop');
            btn.addEventListener('click', () => { if (A.noClick) return; activate(item.id, btn); });
            if (item.pinned) bindDrag(btn, item.id);
            btn.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); appMenu(e, item.id); });
            if (typeof TaskbarPeek !== 'undefined' && TaskbarPeek.attach) { try { TaskbarPeek.attach(btn, item.id, item.app.name, item.app.icon); } catch (e) {} }
            A.apps.appendChild(btn);
        });
        A.built = true;
    }

    function bindDrag(btn, id) {
        btn.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            const side = pos() === 'left' || pos() === 'right';
            const start = side ? e.clientY : e.clientX;
            let dragging = false;
            const onMove = (ev) => {
                const cur = side ? ev.clientY : ev.clientX;
                if (!dragging) {
                    if (Math.abs(cur - start) < 6) return;
                    dragging = true;
                    btn.classList.add('dragging');
                    closePop(); hideTip();
                    if (typeof TaskbarPeek !== 'undefined' && TaskbarPeek._hide) TaskbarPeek._hide();
                    try { btn.setPointerCapture(e.pointerId); } catch (err) {}
                }
                btn.style.transform = side ? `translateY(${cur - start}px)` : `translateX(${cur - start}px)`;
            };
            const onUp = (ev) => {
                btn.removeEventListener('pointermove', onMove);
                btn.removeEventListener('pointerup', onUp);
                btn.removeEventListener('pointercancel', onUp);
                if (!dragging) return;
                btn.classList.remove('dragging');
                btn.style.transform = '';
                A.noClick = true; setTimeout(() => { A.noClick = false; }, 0);
                const coord = side ? ev.clientY : ev.clientX;
                const pinnedBtns = Array.from(A.apps.querySelectorAll('.a3-app')).filter(b => A.pins.includes(b.dataset.id));
                const shown = pinnedBtns.map(b => b.dataset.id);
                const others = shown.filter(x => x !== id);
                let idx = 0;
                pinnedBtns.forEach(b => {
                    if (b.dataset.id === id) return;
                    const r = b.getBoundingClientRect();
                    const mid = side ? r.top + r.height / 2 : r.left + r.width / 2;
                    if (mid < coord) idx++;
                });
                others.splice(idx, 0, id);
                A.pins = others.concat(A.pins.filter(x => !shown.includes(x)));
                savePins();
                sync(true);
            };
            btn.addEventListener('pointermove', onMove);
            btn.addEventListener('pointerup', onUp);
            btn.addEventListener('pointercancel', onUp);
        });
    }

    function updateStates() {
        if (!A.apps) return;
        const front = frontWindow();
        A.apps.querySelectorAll('.a3-app').forEach(btn => {
            const w = winOf(btn.dataset.id);
            const min = isMin(w);
            btn.classList.toggle('run', !!w);
            btn.classList.toggle('min', !!w && min);
            btn.classList.toggle('focus', !!w && !min && w === front);
        });
        moveBlob();
        updateIsland(front);
    }

    function moveBlob() {
        const b = A.blob; if (!b || !A.apps) return;
        const f = A.apps.querySelector('.a3-app.focus');
        if (!f) { b.classList.remove('on'); return; }
        b.style.width = f.offsetWidth + 'px';
        b.style.height = f.offsetHeight + 'px';
        b.style.transform = `translate(${f.offsetLeft}px, ${f.offsetTop}px)`;
        b.classList.add('on');
    }

    function updateIsland(front) {
        const isl = A.island; if (!isl) return;
        let name, sub, app = null;
        const n = openWindowCount();
        if (front && front.dataset.app) { app = appInfo(front.dataset.app); name = app ? app.name : front.dataset.app; }
        else name = tr('a3.desktop', 'Masaüstü');
        sub = n === 0 ? tr('a3.no_windows', 'Açık pencere yok') : (n === 1 ? tr('a3.one_window', '1 pencere') : tr('a3.n_windows', '{n} pencere', { n }));
        const sig = name + '|' + sub + '|' + (app ? app.id : '');
        if (sig === A.islSig) return;
        A.islSig = sig;
        const ic = isl.querySelector('.a3-isl-ic');
        ic.innerHTML = app ? iconHtml(app) : SVG.desk;
        isl.querySelector('b').textContent = name;
        isl.querySelector('i').textContent = sub;
        isl.classList.remove('swap'); void isl.offsetWidth; isl.classList.add('swap');
    }

    function sync(force) {
        if (!isA3()) return;
        if (typeof BerkeDW === 'undefined') return;
        if (!ensureDom()) return;
        const items = buildItems();
        const sig = signature(items);
        if (force || sig !== A.sig || !A.built) { A.sig = sig; rebuild(items); }
        updateStates();
        syncBell();
    }

    function activate(id, btn) {
        closePop(); hideTip();
        const w = winOf(id);
        if (w) {
            if (isMin(w)) {
                w.classList.remove('minimized'); w.style.display = 'flex';
                if (typeof bringToFront === 'function') bringToFront(w);
                if (typeof updateDock === 'function') updateDock();
            } else if (w === frontWindow()) {
                if (typeof minimizeWindow === 'function') minimizeWindow(w);
            } else {
                if (typeof bringToFront === 'function') bringToFront(w); else openApp(id);
            }
        } else {
            if (btn) { btn.classList.add('launching'); setTimeout(() => btn.classList.remove('launching'), 600); }
            openApp(id);
        }
        setTimeout(() => sync(), 120);
    }

    function pinApp(id) { if (!A.pins.includes(id)) { A.pins.push(id); savePins(); sync(true); } }
    function unpinApp(id) { const i = A.pins.indexOf(id); if (i >= 0) { A.pins.splice(i, 1); savePins(); sync(true); } }

    function appMenu(e, id) {
        const a = appInfo(id); if (!a) return;
        const pinned = A.pins.includes(id);
        const pinRow = pinned
            ? { icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => unpinApp(id) }
            : { icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => pinApp(id) };
        const rows = (typeof AppMenu !== 'undefined')
            ? AppMenu.rows(id, { pin: [pinRow] })
            : [{ head: `<span class="hic">${iconHtml(a, 16)}</span>${esc(a.name)}` }, pinRow];
        rows.forEach(r => { if (r.fn) { const f = r.fn; r.fn = () => { f(); setTimeout(() => sync(), 350); }; } });
        showPop(rows, e);
    }
    function toggleAddMenu(anchor) {
        ensureOverlays();
        if (A.pop.classList.contains('on')) { closePop(); return; }
        const addable = appList().filter(a => a.installed && !A.pins.includes(a.id))
            .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }));
        const rows = [{ head: esc(tr('b2.pin_to_bar', 'Alt bara sabitle')) }];
        if (addable.length) addable.forEach(a => rows.push({ iconHtml: iconHtml(a, 22), label: a.name, fn: () => pinApp(a.id) }));
        else rows.push({ head: esc(tr('b2.nothing_to_add', 'Eklenecek uygulama kalmadı.')) });
        showPop(rows, anchor);
    }

    function onDocDown(e) {
        if (!isA3()) return;
        if (A.pop && A.pop.classList.contains('on') && !A.pop.contains(e.target) && !e.target.closest('#a3-add')) closePop();
    }
    function onKey(e) { if (isA3() && e.key === 'Escape') closePop(); }

    function hookGlobals() {
        if (A.hooked) return;
        A.hooked = true;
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
        window.addEventListener('blur', () => { closePop(); hideTip(); });
        window.addEventListener('resize', () => { if (isA3()) moveBlob(); });
    }

    function startWatchers() {
        if (A.watchersOn) return;
        A.watchersOn = true;
        const q = () => { if (A.queued) return; A.queued = true; requestAnimationFrame(() => { A.queued = false; sync(); }); };
        const wc = $('window-container');
        if (wc && typeof MutationObserver !== 'undefined') {
            A.mo = new MutationObserver((muts) => {
                for (const m of muts) {
                    if (m.type === 'childList' || (m.target && m.target.classList && m.target.classList.contains('window'))) { q(); return; }
                }
            });
            A.mo.observe(wc, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
        A.timer = setInterval(() => { if (!document.hidden) sync(); }, 1500);
    }
    function stopWatchers() {
        if (!A.watchersOn) return;
        A.watchersOn = false;
        if (A.mo) { A.mo.disconnect(); A.mo = null; }
        clearInterval(A.timer); A.timer = null;
    }

    const LOOK_VARS = ['--a3-surface', '--a3-panel', '--a3-blur', '--a3-r', '--a3-rin', '--a3-ic', '--a3-accent',
        '--a3-c1', '--a3-c2', '--a3-c3', '--a3-c4', '--a3-dur'];
    function applyLook() {
        const root = document.documentElement.style, c = A.cfg;
        const rgb = [1, 3, 5].map(i => parseInt(c.color.substr(i, 2), 16)).join(', ');
        root.setProperty('--a3-surface', `rgba(${rgb}, ${(c.opacity / 100).toFixed(2)})`);
        root.setProperty('--a3-panel', `rgba(${rgb}, ${Math.min(0.97, 0.5 + c.opacity / 200).toFixed(2)})`);
        root.setProperty('--a3-blur', (c.blur * 0.4).toFixed(1) + 'px');
        const r = c.radius * 0.34;
        root.setProperty('--a3-r', r.toFixed(1) + 'px');
        root.setProperty('--a3-rin', Math.min(15, r * 0.62).toFixed(1) + 'px');
        root.setProperty('--a3-ic', c.icon + 'px');
        root.setProperty('--a3-accent', c.accent);
        const pal = PALETTES[c.palette] || [c.accent, `color-mix(in srgb, ${c.accent} 45%, #fff)`, c.accent, `color-mix(in srgb, ${c.accent} 45%, #fff)`];
        pal.forEach((col, i) => root.setProperty('--a3-c' + (i + 1), col));
        root.setProperty('--a3-dur', (24 - c.speed * 0.2).toFixed(1) + 's');
        requestAnimationFrame(moveBlob);
    }
    function clearLook() { LOOK_VARS.forEach(v => document.documentElement.style.removeProperty(v)); }

    function applyCfgClasses() {
        applyLook();
        const cl = document.body.classList, c = A.cfg;
        cl.toggle('a3-noglow', !c.glow);
        cl.toggle('a3-nowave', !c.wave);
        cl.toggle('a3-noisland', !c.island);
        cl.toggle('a3-noai', !c.ai);
        cl.toggle('a3-notv', !c.tv);
        cl.toggle('a3-nosearch', !c.search);
        cl.toggle('a3-overflow', !!c.overflow);
    }

    const reserved = () => A.cfg.icon + 26 + 22;
    const sideWidth = () => A.cfg.icon + 26 + 18;
    function relayoutAll() {
        if (typeof AppleDock !== 'undefined' && AppleDock.applyScale) AppleDock.applyScale();
        if (typeof TaskbarPos !== 'undefined' && TaskbarPos.refresh) { try { TaskbarPos.refresh(); } catch (e) {} }
        else if (typeof window.relayoutWindows === 'function') { try { window.relayoutWindows(); } catch (e) {} }
    }

    function apply() {
        document.body.classList.toggle('taskbar-aurora', isA3());
        if (isA3()) {
            applyCfgClasses();
            ensureDom();
            sync(true);
            startWatchers();
        } else {
            stopWatchers();
            closePop(); hideTip();
            document.body.classList.remove('a3-noglow', 'a3-nowave', 'a3-noisland', 'a3-noai', 'a3-notv', 'a3-nosearch', 'a3-overflow');
            clearLook();
        }
        if (typeof AppleDock !== 'undefined' && AppleDock.applyScale) AppleDock.applyScale();
    }

    function setStyle(v) {
        A.style = (v === 'aurora') ? 'aurora' : 'berke';
        apply();
    }

    function setCfg(patch, relayout) {
        Object.assign(A.cfg, patch);
        saveCfg();
        if (isA3()) { applyCfgClasses(); if (relayout) relayoutAll(); }
    }

    function resetAll() {
        A.pins = DEFAULT_PINS.slice();
        A.cfg = Object.assign({}, DEFAULT_CFG);
        savePins(); saveCfg();
        if (isA3()) { applyCfgClasses(); sync(true); relayoutAll(); }
    }

    function previewHtml() {
        const g = 'background:conic-gradient(from 200deg,#5ee7ff,#a78bfa,#ff7ac6,#6ee7b7,#5ee7ff);';
        const cap = 'height:13px;border-radius:7px;background:rgba(18,22,38,0.82);display:flex;align-items:center;justify-content:center;gap:3px;';
        const dots = ['#ff6b81', '#ffd166', '#5fd38d', '#6cb6ff'].map((c, i) => `<span style="width:7px;height:7px;border-radius:2.5px;background:${c};${i === 1 ? 'box-shadow:0 0 6px #7dd3fc;outline:1px solid rgba(125,211,252,.8);' : ''}"></span>`).join('');
        return `<div style="position:absolute;left:4px;right:4px;bottom:4px;height:15px;">
            <span style="position:absolute;left:0;width:26px;height:13px;top:1px;border-radius:7px;background:rgba(18,22,38,0.82);"></span>
            <span style="position:absolute;left:50%;transform:translateX(-50%);padding:1.2px;border-radius:8px;${g}"><span style="${cap}padding:0 6px;"><i style="width:7px;height:7px;border-radius:50%;background:#7dd3fc;display:block;"></i>${dots}</span></span>
            <span style="position:absolute;right:0;width:30px;height:13px;top:1px;border-radius:7px;background:rgba(18,22,38,0.82);"></span>
        </div>`;
    }

    function renderSettings() {
        if (!isA3()) return '';
        const installed = appList().filter(a => a.installed);
        const pinnedApps = A.pins.map(appInfo).filter(a => a && a.installed);
        const addable = installed.filter(a => !A.pins.includes(a.id));
        const c = A.cfg;
        const chk = (id, label, on) => `
            <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:10px;">
                <input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${esc(label)}
            </label>`;
        const slider = (id, label, v, min, max, unit) => `
            <div class="appearance-row">
                <label>${esc(label)} <span id="${id}-val">${v}${unit || ''}</span></label>
                <input type="range" id="${id}" min="${min}" max="${max}" step="1" value="${v}">
            </div>`;
        const colorRow = (id, label, v) => `
            <div class="appearance-row" style="display:flex;align-items:center;gap:10px;">
                <label style="flex:1;">${esc(label)}</label>
                <input type="color" id="${id}" value="${v}" style="width:44px;height:28px;border:0;background:none;cursor:pointer;">
            </div>`;
        const palName = (k) => tr('a3.pal_' + k, PAL_FALLBACK[k]);
        const swatch = (k) => {
            const cols = PALETTES[k] || [c.accent, '#ffffff', c.accent, '#ffffff'];
            const on = c.palette === k;
            return `<div onclick="AuroraBar.pickPalette('${k}')" title="${esc(palName(k))}" style="cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;">
                <span style="width:46px;height:30px;border-radius:10px;background:conic-gradient(from 200deg,${cols[0]},${cols[1]},${cols[2]},${cols[3]},${cols[0]});border:2px solid ${on ? '#fff' : 'rgba(255,255,255,0.12)'};box-shadow:${on ? '0 0 12px ' + cols[0] : 'none'};transition:all .15s;"></span>
                <span style="font-size:10.5px;color:${on ? '#fff' : '#888'};">${esc(palName(k))}</span>
            </div>`;
        };
        return `
            <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">🌌 ${esc(tr('a3.opts', 'Lumivra Seçenekleri'))}</div>
                ${chk('a3-opt-island', tr('a3.opt_island', 'Sol adayı göster (etkin uygulama + pencere sayısı)'), c.island)}
                ${chk('a3-opt-search', tr('a3.opt_search', 'Ara düğmesini göster'), c.search)}
                ${chk('a3-opt-tv', tr('a3.opt_tv', 'Görev Görünümü kısayolunu göster'), c.tv)}
                ${chk('a3-opt-ai', tr('a3.opt_ai', 'BerkeAI kısayolunu göster'), c.ai)}
                ${chk('a3-opt-wave', tr('a3.opt_wave', 'Dalga etkisi (fareyle komşu simgeler de yükselir)'), c.wave)}
                ${chk('a3-opt-overflow', tr('a3.opt_overflow', 'Gizli simgeler okunu göster (Sesli Komut, Pano, Güç Modu…)'), c.overflow)}
            </div>

            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:8px;">🎨 ${esc(tr('a3.look', 'Görünüm'))}</div>
                ${colorRow('a3-opt-color', tr('a3.color', 'Çubuk rengi'), c.color)}
                ${slider('a3-opt-opacity', tr('a3.opacity', 'Saydamlık (opaklık)'), c.opacity, 0, 100, '%')}
                ${slider('a3-opt-blur', tr('a3.blur', 'Bulanıklık (blur)'), c.blur, 0, 100, '')}
                ${slider('a3-opt-radius', tr('a3.radius', 'Köşe yuvarlaklığı'), c.radius, 0, 100, '')}
                ${slider('a3-opt-icon', tr('a3.icon_size', 'Simge boyutu'), c.icon, 22, 48, 'px')}
                <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
                    ${colorRow('a3-opt-accent', tr('a3.accent', 'Vurgu rengi (aktif uygulama, rozetler)'), c.accent)}
                    ${chk('a3-opt-glow', tr('a3.glow', 'Aurora ışıması (kenarda dönen renkli parlama)'), c.glow)}
                    <div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0 4px;">${PAL_ORDER.map(swatch).join('')}</div>
                    ${slider('a3-opt-speed', tr('a3.speed', 'Işıma hızı'), c.speed, 0, 100, '')}
                </div>
                <button class="btn-secondary" style="padding:6px 14px;font-size:12px;margin-top:10px;" onclick="AuroraBar.resetLook()">↺ ${esc(tr('a3.reset_look', 'Görünümü sıfırla'))}</button>
                <div style="color:#888;font-size:11.5px;margin-top:10px;">${esc(tr('a3.hint', 'Simgelere sağ tıklayıp sabitleyebilir/kaldırabilir, sabit simgeleri sürükleyerek sıralayabilirsin. Çubuğun genel boyutunu yukarıdaki "Alt Bar Boyutu"ndan da ayarlayabilirsin.'))}</div>
            </div>

            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📌 ${esc(tr('w11.tb_apps', 'Görev Çubuğundaki Uygulamalar'))}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                    ${pinnedApps.map(a => `
                        <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:12px;color:#ddd;">
                            ${esc(a.name)}
                            <span onclick="AuroraBar.unpinFromSettings('${esc(a.id)}')" title="${esc(tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'))}" style="cursor:pointer;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:rgba(255,255,255,0.1);font-size:10px;">✕</span>
                        </span>`).join('') || `<span style="color:#666;font-size:12px;">${esc(tr('w11.tb_empty', 'Sabitlenmiş uygulama yok.'))}</span>`}
                </div>
                <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap;">
                    <select id="a3-add-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;max-width:240px;">
                        ${addable.map(a => `<option value="${esc(a.id)}" style="color:#000;">${esc(a.name)}</option>`).join('') || '<option value="" style="color:#000;">—</option>'}
                    </select>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="AuroraBar.addFromSettings()" ${addable.length ? '' : 'disabled'}>＋ ${esc(tr('w11.add_tb', 'Görev çubuğuna ekle'))}</button>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-left:auto;" onclick="AuroraBar.resetFromSettings()">↺ ${esc(tr('settings.reset_default', 'Varsayılana Döndür'))}</button>
                </div>
            </div>`;
    }

    function wireSettings() {
        const bind = (id, key) => { const el = $(id); if (el) el.addEventListener('change', () => setCfg({ [key]: el.checked })); };
        bind('a3-opt-island', 'island'); bind('a3-opt-search', 'search'); bind('a3-opt-tv', 'tv'); bind('a3-opt-ai', 'ai');
        bind('a3-opt-wave', 'wave'); bind('a3-opt-overflow', 'overflow'); bind('a3-opt-glow', 'glow');
        const col = $('a3-opt-color'); if (col) col.addEventListener('input', () => setCfg({ color: col.value }));
        const acc = $('a3-opt-accent'); if (acc) acc.addEventListener('input', () => setCfg({ accent: acc.value }));
        [['a3-opt-opacity', 'opacity', '%'], ['a3-opt-blur', 'blur', ''], ['a3-opt-radius', 'radius', ''], ['a3-opt-speed', 'speed', ''], ['a3-opt-icon', 'icon', 'px']].forEach(([id, k, u]) => {
            const el = $(id); if (!el) return;
            el.addEventListener('input', () => {
                const v = parseInt(el.value); $(id + '-val').textContent = v + u;
                setCfg({ [k]: v }, k === 'icon');
            });
        });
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
        if (isA3()) {
            document.body.classList.add('taskbar-aurora');
            applyCfgClasses();
            const start = () => apply();
            if ($('taskbar')) start(); else document.addEventListener('DOMContentLoaded', start);
        }
    }
    return {
        init, isAurora: isA3, getCfg: () => Object.assign({}, A.cfg), setStyle, setCfg, sync, apply, resetAll, setPins, getPins,
        renderSettings, wireSettings, previewHtml, reserved, sideWidth, closeAll: closePop,
        pinApp, unpinApp,
        pickPalette(k) { setCfg({ palette: k }); refreshSettings(); },
        resetLook() {
            setCfg({ color: DEFAULT_CFG.color, opacity: DEFAULT_CFG.opacity, blur: DEFAULT_CFG.blur, radius: DEFAULT_CFG.radius, icon: DEFAULT_CFG.icon,
                accent: DEFAULT_CFG.accent, palette: DEFAULT_CFG.palette, glow: DEFAULT_CFG.glow, speed: DEFAULT_CFG.speed }, true);
            refreshSettings();
        },
        unpinFromSettings(id) { unpinApp(id); refreshSettings(); },
        addFromSettings() { const s = $('a3-add-select'); if (s && s.value) { pinApp(s.value); refreshSettings(); } },
        resetFromSettings() { resetAll(); refreshSettings(); }
    };
})();
window.AuroraBar = AuroraBar;
AuroraBar.init();
