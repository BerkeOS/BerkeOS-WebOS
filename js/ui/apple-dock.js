
const AppleDock = (function () {
    'use strict';

    const LS_STYLE = 'berkeos_taskbar_style';
    const LS_CFG   = 'berkeos_apple_dock_cfg';
    const LS_PINS  = 'berkeos_apple_dock_pins';

    const DEFAULT_PINS = ['explorer', 'browser', 'music', 'calculator', 'terminal', 'settings', 'dw'];
    const DEFAULT_CFG  = { size: 43, mag: 1.6, autohide: false, running: true, trash: true, bgColor: '#ffffff', bgOpacity: 30, bgBlur: 30 };


    const GAP = 6, PADX = 12, DIV_W = 14, REACH = 2.6, SMOOTH = 0.28;

    const D = {
        style: 'berke',
        cfg: Object.assign({}, DEFAULT_CFG),
        pins: DEFAULT_PINS.slice(),
        wrap: null, dock: null, tip: null, menu: null,
        slots: [], cur: [], tgt: [],
        mx: null, animating: false,
        size: 54, baseW: 0, padR: 0,
        sig: '', built: false,
        drag: null, pd: null, suppressClick: false,
        hidden: false, hideT: null,
        watchersOn: false, mo: null, ro: null, timer: null
    };

    function load() {
        try { const v = localStorage.getItem(LS_STYLE); D.style = (v === 'apple' || v === 'win11' || v === 'bar2' || v === 'aurora') ? v : 'berke'; } catch (e) {}
        try {
            const c = JSON.parse(localStorage.getItem(LS_CFG) || 'null');
            if (c && typeof c === 'object') D.cfg = Object.assign({}, DEFAULT_CFG, c);
        } catch (e) {}
        try {
            const p = JSON.parse(localStorage.getItem(LS_PINS) || 'null');
            if (Array.isArray(p)) D.pins = p.filter(x => typeof x === 'string');
        } catch (e) {}
        D.cfg.size = Math.max(36, Math.min(80, +D.cfg.size || 54));
        D.cfg.mag  = Math.max(1, Math.min(2.2, +D.cfg.mag || 1.6));
        sanitizeLook();
    }
    function sanitizeLook() {
        const c = D.cfg;
        if (!/^#[0-9a-f]{6}$/i.test(c.bgColor || '')) c.bgColor = DEFAULT_CFG.bgColor;
        const op = +c.bgOpacity, bl = +c.bgBlur;
        c.bgOpacity = isFinite(op) ? Math.max(0, Math.min(100, op)) : DEFAULT_CFG.bgOpacity;
        c.bgBlur = isFinite(bl) ? Math.max(0, Math.min(60, bl)) : DEFAULT_CFG.bgBlur;
    }
    function applyLook() {
        sanitizeLook();
        const c = D.cfg, root = document.documentElement.style;
        const h = c.bgColor.replace('#', '');
        const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
        root.setProperty('--adock-bg', 'rgba(' + r + ',' + g + ',' + b + ',' + (c.bgOpacity / 100).toFixed(2) + ')');
        root.setProperty('--adock-blur', c.bgBlur + 'px');
    }
    function saveCfg()  { try { localStorage.setItem(LS_CFG, JSON.stringify(D.cfg)); } catch (e) {} }
    function savePins() {
        if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.capturePins && VirtualDesktops.capturePins('apple', D.pins)) return;
        try { localStorage.setItem(LS_PINS, JSON.stringify(D.pins)); } catch (e) {}
    }
    function setPins(arr) {
        if (Array.isArray(arr)) D.pins = arr.filter(x => typeof x === 'string');
        else {
            D.pins = DEFAULT_PINS.slice();
            try { const p = JSON.parse(localStorage.getItem(LS_PINS) || 'null'); if (Array.isArray(p)) D.pins = p.filter(x => typeof x === 'string'); } catch (e) {}
        }
        sync(true);
    }
    function getPins() { return D.pins.slice(); }

    const isApple = () => D.style === 'apple';
    const $ = (id) => document.getElementById(id);
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s)) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tr = (k, f, v) => (typeof t === 'function') ? t(k, f, v) : f;

    function appInfo(id) {
        return (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(a => a.id === id) : null;
    }
    function winOf(id) {
        const w = document.querySelector(`#window-container .window[data-app="${id}"]`);
        return (w && !w.classList.contains('closing')) ? w : null;
    }
    function trashCount() {
        try { return (typeof VirtualFS !== 'undefined' && VirtualFS.trash) ? VirtualFS.trash.length : 0; } catch (e) { return 0; }
    }

    function buildItems() {
        const items = [{ kind: 'launch', id: '__launch', name: tr('taskbar.start', 'Başlat') }];
        const seen = new Set();

        D.pins.forEach(id => {
            const a = appInfo(id);
            if (!a || !a.installed || seen.has(id)) return;
            seen.add(id);
            items.push({ kind: 'app', id, name: a.name, icon: a.icon, pinned: true });
        });

        if (D.cfg.running) {
            const extra = [];
            document.querySelectorAll('#window-container .window[data-app]').forEach(w => {
                const id = w.dataset.app;
                if (seen.has(id) || w.classList.contains('closing')) return;
                const a = appInfo(id);
                if (!a) return;
                seen.add(id);
                extra.push({ kind: 'app', id, name: a.name, icon: a.icon, pinned: false });
            });
            if (extra.length) { items.push({ kind: 'sep' }); extra.forEach(x => items.push(x)); }
        }

        if (D.cfg.trash) {
            items.push({ kind: 'sep' });
            items.push({ kind: 'trash', id: '__trash', name: tr('desktop.recyclebin', 'Çöp Kutusu'), full: trashCount() > 0 });
        }
        return items;
    }
    const signature = (items) => items.map(i => i.kind === 'sep' ? '|' : (i.kind + ':' + i.id + (i.kind === 'trash' && i.full ? '*' : '') + (i.pinned ? 'p' : ''))).join(',');

    function hueOf(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360; return h; }

    function makeTile(item) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        const img = (src, cls) => {
            const im = document.createElement('img');
            im.src = src; im.alt = ''; im.draggable = false;
            if (cls) tile.classList.add(cls);
            tile.appendChild(im);
        };
        if (item.kind === 'launch') img('assets/icons/app-icon.webp', 'launch');
        else if (item.kind === 'trash') img(`assets/icons/apps/${item.full ? 'recyclebin-full' : 'recyclebin-empty'}.webp`);
        else if (AppIcons.has(item.id)) img(AppIcons.src(item.id));
        else if (item.icon && String(item.icon).startsWith('data:image')) img(item.icon, 'cover');
        else {
            const h = hueOf(item.id);
            tile.classList.add('tint');
            tile.style.background = `linear-gradient(160deg, hsl(${h} 62% 52%), hsl(${(h + 24) % 360} 64% 34%))`;
            const e = document.createElement('span');
            e.className = 'emo';
            e.textContent = item.icon || '📱';
            tile.appendChild(e);
        }
        return tile;
    }

    function ensureDom() {
        if (D.wrap) return;
        let wrap = $('apple-dock-wrap');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'apple-dock-wrap';
            wrap.innerHTML = '<div id="apple-dock"><div id="apple-docktip"></div></div>';
            const tb = $('taskbar');
            if (tb && tb.parentNode) tb.parentNode.insertBefore(wrap, tb.nextSibling);
            else document.body.appendChild(wrap);
        }
        D.wrap = wrap;
        D.dock = $('apple-dock');
        D.tip = $('apple-docktip');
        bindEvents();
    }

    function rebuild(items) {
        const prevIds = new Set(D.slots.filter(s => s.item).map(s => s.item.kind + ':' + s.item.id));
        D.slots.forEach(s => s.node.remove());
        D.slots = [];

        items.forEach(item => {
            if (item.kind === 'sep') {
                const d = document.createElement('div');
                d.className = 'adiv';
                D.dock.appendChild(d);
                D.slots.push({ divider: true, node: d, w: DIV_W });
                return;
            }
            const node = document.createElement('div');
            node.className = 'adi';
            node.dataset.id = item.id;
            node.setAttribute('role', 'button');
            node.setAttribute('aria-label', item.name);
            const art = document.createElement('div');
            art.className = 'art';
            art.appendChild(makeTile(item));
            const dot = document.createElement('span');
            dot.className = 'dot';
            node.appendChild(art);
            node.appendChild(dot);
            if (D.built && !prevIds.has(item.kind + ':' + item.id)) node.classList.add('pop');
            D.dock.appendChild(node);
            D.slots.push({ node, item });
        });

        D.cur = D.slots.map(() => 1);
        D.tgt = D.slots.map(() => 1);
        D.built = true;
        D.dock.classList.toggle('nodots', !D.cfg.running);
    }

    function updateStates() {
        D.slots.forEach(s => {
            if (!s.item || s.item.kind !== 'app') return;
            const w = winOf(s.item.id);
            s.node.classList.toggle('run', !!w);
            s.node.classList.toggle('min', !!(w && w.classList.contains('minimized')));
            if (w && s.launching) { s.launching = false; s.node.classList.remove('launching'); }
        });
    }

    function dockVert() { return document.documentElement.classList.contains('as-tb-side'); }
    function dockLeft() { return document.documentElement.classList.contains('as-tb-left'); }

    function fit() {
        const vert = dockVert();
        const n = D.slots.filter(s => !s.divider).length || 1;
        const d = D.slots.filter(s => s.divider).length;
        const tb = $('taskbar');
        let trayLeft = window.innerWidth;
        if (tb && !vert) { const r = tb.getBoundingClientRect(); if (r.width > 0) trayLeft = r.left; }
        const limit = vert ? window.innerHeight - 96 : trayLeft - 12;
        const avail = Math.max(220, limit - 12);
        const maxSize = Math.floor((avail - 2 * PADX + 2 * GAP - d * DIV_W) / n - 2 * GAP);
        D.size = Math.max(30, Math.min(D.cfg.size, maxSize));

        measure();

        const headroom = (D.cfg.mag - 1) * D.size * 1.1;
        const centeredRight = window.innerWidth / 2 + D.baseW / 2 + headroom;
        const shift = Math.max(0, centeredRight - limit);
        D.padR = vert ? 0 : shift * 2;

        const dockH = D.size + 20;
        const root = document.documentElement.style;
        D.wrap.style.setProperty('--adock-pad-r', D.padR + 'px');
        D.wrap.style.setProperty('--adsz', D.size + 'px');
        if (vert) {
            D.dock.style.width = dockH + 'px'; D.dock.style.height = '';
            root.setProperty('--tb-side-w', (dockH + 8) + 'px');
        } else {
            D.dock.style.height = dockH + 'px'; D.dock.style.width = '';
        }
        root.setProperty('--adock-h', (dockH + 8) + 'px');
        root.setProperty('--bottom-reserved', (D.cfg.autohide ? 40 : dockH + 30) + 'px');
    }

    function measure() {
        let x = PADX;
        D.slots.forEach(s => {
            if (s.divider) { s.base = x + s.w / 2; x += s.w; return; }
            s.base = x + D.size / 2;
            x += D.size + GAP * 2;
        });
        D.baseW = x - GAP * 2 + PADX;
    }

    function paint() {
        const size = D.size;
        let total = PADX * 2;
        for (let i = 0; i < D.slots.length; i++) {
            const s = D.slots[i];
            total += s.divider ? s.w : size * D.cur[i] + GAP * 2;
        }
        total -= GAP * 2;
        const vert = dockVert(), P = vert ? 'top' : 'left', Q = vert ? 'left' : 'top';
        D.dock.style[vert ? 'height' : 'width'] = total + 'px';

        let x = PADX;
        for (let i = 0; i < D.slots.length; i++) {
            const s = D.slots[i], k = D.cur[i];
            s.node.style[Q] = '';
            if (s.divider) { s.node.style[P] = x + 'px'; s.laidCenter = x + s.w / 2; x += s.w; continue; }
            const w = size * k, center = x + w / 2;
            if (D.drag && D.drag.slot === s) {
                const dx = Math.max(PADX, Math.min(total - PADX - size, D.drag.x - size / 2));
                s.node.style[P] = dx + 'px';
                s.node.style.transform = 'none';
                s.laidCenter = dx + size / 2;
            } else {
                s.node.style[P] = (center - size / 2) + 'px';
                s.node.style.transform = `scale(${k})`;
                s.node.style.setProperty('--sc', k);
                s.laidCenter = center;
            }
            x += w + GAP * 2;
        }
    }

    function relayout() {
        if (!D.wrap || !isApple()) return;
        fit(); measure(); paint();
    }

    function kick() {
        if (D.animating) return;
        D.animating = true;
        requestAnimationFrame(step);
    }

    function step() {
        const size = D.size, mag = D.cfg.mag;
        const wr = D.wrap.getBoundingClientRect();
        const centerX = dockVert() ? wr.top + wr.height / 2 : wr.left + (wr.width - D.padR) / 2;
        const restLeft = centerX - D.baseW / 2;

        let hovered = -1, best = Infinity;
        for (let i = 0; i < D.slots.length; i++) {
            const s = D.slots[i];
            if (s.divider || D.mx == null || D.drag) { D.tgt[i] = 1; continue; }
            const c = restLeft + s.base;
            const dist = Math.abs(D.mx - c);
            if (dist < best) { best = dist; hovered = i; }
            const u = Math.max(0, Math.min(1, 1 - dist / (REACH * size)));
            D.tgt[i] = 1 + (mag - 1) * (0.5 - 0.5 * Math.cos(Math.PI * u));
        }

        let settled = true;
        for (let i = 0; i < D.cur.length; i++) {
            const d = D.tgt[i] - D.cur[i];
            if (Math.abs(d) > 0.001) { D.cur[i] += d * SMOOTH; settled = false; }
            else D.cur[i] = D.tgt[i];
        }
        paint();

        if (D.mx != null && hovered >= 0 && best < size * 0.7 && !D.drag && !menuOpen()) showTip(hovered);
        else hideTip();

        if (!settled) requestAnimationFrame(step);
        else D.animating = false;
    }

    function showTip(i) {
        const s = D.slots[i];
        if (!s || !s.item) return;
        D.tip.textContent = s.item.name;
        const lift = Math.max(0, D.size * (D.cur[i] - 1) - 4);
        const vert = dockVert(), left = dockLeft();
        D.tip.classList.toggle('v', vert); D.tip.classList.toggle('vr', vert && !left);
        if (vert) {
            D.tip.style.top = s.laidCenter + 'px'; D.tip.style.bottom = 'auto';
            D.tip.style.left = left ? `calc(100% + ${12 + lift}px)` : 'auto';
            D.tip.style.right = left ? 'auto' : `calc(100% + ${12 + lift}px)`;
        } else {
            D.tip.style.top = ''; D.tip.style.right = '';
            D.tip.style.left = s.laidCenter + 'px';
            D.tip.style.bottom = `calc(100% + ${12 + lift}px)`;
        }
        D.tip.classList.add('on');
    }
    function hideTip() { if (D.tip) D.tip.classList.remove('on'); }

    function bindEvents() {
        const dock = D.dock;

        dock.addEventListener('pointermove', e => {
            if (D.pd && e.buttons === 0) D.pd = null;
            if (D.pd) { dragMove(e); return; }
            if (e.pointerType === 'touch') return;
            D.mx = dockVert() ? e.clientY : e.clientX; kick();
        });
        dock.addEventListener('pointerleave', () => {
            if (D.drag) return;
            D.mx = null; hideTip(); kick();
        });
        dock.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            closeMenu();
            const node = e.target.closest('.adi');
            if (!node) return;
            const slot = D.slots.find(s => s.node === node);
            if (!slot || !slot.item || slot.item.kind !== 'app' || !slot.item.pinned) return;
            D.pd = { slot, sx: e.clientX, sy: e.clientY, pid: e.pointerId, active: false, x: 0, away: false };
        });
        const end = (e) => { if (D.pd) dragEnd(e); };
        dock.addEventListener('pointerup', end);
        dock.addEventListener('pointercancel', end);

        dock.addEventListener('click', e => {
            if (D.suppressClick) return;
            const node = e.target.closest('.adi');
            if (!node) return;
            e.stopPropagation();
            const slot = D.slots.find(s => s.node === node);
            if (slot) activate(slot);
        });

        dock.addEventListener('contextmenu', e => {
            e.preventDefault();
            e.stopPropagation();
            const node = e.target.closest('.adi');
            const slot = node ? D.slots.find(s => s.node === node) : null;
            openMenu(e, slot);
        });

        document.addEventListener('pointerdown', e => {
            if (D.menu && !D.menu.contains(e.target)) closeMenu();
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
        window.addEventListener('blur', closeMenu);

        document.addEventListener('pointermove', onDocMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => { if (isApple() && D.cfg.autohide) scheduleHide(); });
        window.addEventListener('resize', relayout);
    }

    function dragMove(e) {
        const pd = D.pd;
        if (!pd) return;
        if (!pd.active) {
            if (Math.hypot(e.clientX - pd.sx, e.clientY - pd.sy) < 6) return;
            pd.active = true;
            D.drag = pd;
            D.mx = null; hideTip();
            D.dock.classList.add('dragmode');
            pd.slot.node.classList.add('dragging');
            D.cur = D.cur.map(() => 1); D.tgt = D.tgt.map(() => 1);
            try { pd.slot.node.setPointerCapture(pd.pid); } catch (err) {}
        }
        const r = D.dock.getBoundingClientRect();
        if (dockVert()) {
            pd.x = e.clientY - r.top;
            pd.away = dockLeft() ? e.clientX > r.right + 60 : e.clientX < r.left - 60;
        } else {
            pd.x = e.clientX - r.left;
            pd.away = dockAtTop() ? e.clientY > r.bottom + 60 : e.clientY < r.top - 60;
        }
        pd.slot.node.classList.toggle('removing', pd.away);

        const pinned = D.slots.filter(s => s.item && s.item.kind === 'app' && s.item.pinned);
        const others = pinned.filter(s => s !== pd.slot);
        let idx = 0;
        others.forEach(o => { if (o.base < pd.x) idx++; });
        const order = others.slice();
        order.splice(idx, 0, pd.slot);
        if (order.some((s, i) => s !== pinned[i])) {
            const first = D.slots.indexOf(pinned[0]);
            D.slots.splice(first, pinned.length, ...order);
            D.cur = D.slots.map(() => 1); D.tgt = D.slots.map(() => 1);
            measure();
        }
        paint();
    }

    function dragEnd() {
        const pd = D.pd;
        D.pd = null;
        if (!pd || !pd.active) return;
        const id = pd.slot.item.id;
        D.drag = null;
        D.dock.classList.remove('dragmode');
        pd.slot.node.classList.remove('dragging', 'removing');

        if (pd.away) {
            D.pins = D.pins.filter(p => p !== id);
        } else {
            const rendered = D.slots.filter(s => s.item && s.item.kind === 'app' && s.item.pinned).map(s => s.item.id);
            const hiddenPins = D.pins.filter(p => !rendered.includes(p));
            D.pins = rendered.concat(hiddenPins);
        }
        savePins();

        D.suppressClick = true;
        setTimeout(() => { D.suppressClick = false; }, 60);
        sync(true);
    }

    function activate(slot) {
        const it = slot.item;
        if (!it) return;
        if (it.kind === 'launch') { if (typeof toggleStartMenu === 'function') toggleStartMenu(); return; }
        if (it.kind === 'trash') { if (typeof openRecycleBin === 'function') openRecycleBin(); return; }

        const w = winOf(it.id);
        if (w) {
            const visible = !w.classList.contains('minimized') && w.style.display !== 'none';
            if (visible && w.classList.contains('focused')) { if (typeof minimizeWindow === 'function') minimizeWindow(w); }
            else openApp(it.id);
        } else {
            bounce(slot);
            openApp(it.id);
        }
    }

    function bounce(slot) {
        slot.launching = true;
        slot.node.classList.add('launching');
        setTimeout(() => {
            if (slot.launching) { slot.launching = false; slot.node.classList.remove('launching'); }
        }, 4000);
        setTimeout(updateStates, 120);
    }

    function menuOpen() { return !!(D.menu && D.menu.classList.contains('on')); }
    function closeMenu() { if (D.menu) { D.menu.classList.remove('on'); } }

    function openMenu(e, slot) {
        closeMenu();
        hideTip();
        if (!D.menu) {
            D.menu = document.createElement('div');
            D.menu.id = 'apple-dock-menu';
            document.body.appendChild(D.menu);
        }
        const rows = [];
        const it = slot && slot.item;

        if (it && it.kind === 'app') {
            const pinRow = it.pinned
                ? { icon: 'unpin', label: tr('adock.unpin', "Dock'tan Kaldır"), fn: () => unpin(it.id) }
                : { icon: 'pin', label: tr('adock.pin', "Dock'ta Tut"), fn: () => pin(it.id) };
            if (typeof AppMenu !== 'undefined') {
                AppMenu.rows(it.id, { pin: [pinRow] }).forEach(r => rows.push(r.head ? { title: it.name } : r));
            } else {
                rows.push({ title: it.name });
                rows.push({ label: winOf(it.id) ? tr('adock.show', 'Göster') : tr('adock.open', 'Aç'), fn: () => openApp(it.id) });
                rows.push(pinRow);
            }
        } else if (it && it.kind === 'launch') {
            rows.push({ title: it.name });
            rows.push({ icon: 'grid', label: tr('adock.open_start', 'Başlat Menüsünü Aç'), fn: () => toggleStartMenu() });
        } else if (it && it.kind === 'trash') {
            rows.push({ title: it.name });
            rows.push({ icon: 'open', label: tr('adock.open_trash', 'Çöp Kutusunu Aç'), fn: () => openRecycleBin() });
            if (trashCount() > 0) rows.push({ icon: 'trash', label: tr('adock.empty_trash', 'Çöp Kutusunu Boşalt'), danger: true, fn: emptyTrash });
        }
        if (rows.length) rows.push({ sep: true });
        rows.push({ icon: 'settings', label: tr('adock.settings', 'Dock Ayarları…'), fn: () => { openApp('settings'); setTimeout(() => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); }, 120); } });

        D.menu.innerHTML = '';
        rows.forEach(r => {
            const el = document.createElement('div');
            if (r.sep) el.className = 'asep';
            else if (r.title) { el.className = 'amt'; el.textContent = r.title; }
            else {
                el.className = 'ami' + (r.danger ? ' danger' : '');
                const ic = (r.icon && typeof AppMenu !== 'undefined') ? AppMenu.icon(r.icon, 15) : '';
                el.innerHTML = '<span class="ami-ic">' + ic + '</span><span class="ami-lbl"></span>' + (r.check ? '<span class="am-chk">' + AppMenu.icon('check', 13) + '</span>' : '');
                el.querySelector('.ami-lbl').textContent = r.label;
                el.onclick = () => { closeMenu(); r.fn(); };
            }
            D.menu.appendChild(el);
        });

        const dr = D.dock.getBoundingClientRect();
        const cx = slot && slot.laidCenter != null ? dr.left + slot.laidCenter : e.clientX;
        D.menu.style.left = Math.max(8, Math.min(window.innerWidth - 220, cx - 100)) + 'px';
        if (dockAtTop()) {
            D.menu.style.bottom = 'auto';
            D.menu.style.top = Math.max(8, dr.bottom + 12) + 'px';
        } else {
            D.menu.style.top = 'auto';
            D.menu.style.bottom = Math.max(8, window.innerHeight - dr.top + 12) + 'px';
        }
        void D.menu.offsetWidth;
        D.menu.classList.add('on');
    }

    function emptyTrash() {
        if (!trashCount()) return;
        if (!confirm(tr('explorer.empty_trash_confirm', 'Çöp Kutusu boşaltılsın mı?', { count: trashCount() }))) return;
        const count = VirtualFS.emptyTrash();
        if (typeof showNotification === 'function') {
            showNotification(tr('explorer.trash_emptied', '🗑️ Çöp Kutusu Boşaltıldı'), tr('explorer.items_permanently_deleted', '{count} öğe kalıcı olarak silindi.', { count }), '🗑️');
        }
        if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer();
        sync(true);
    }

    function pin(id) {
        if (!D.pins.includes(id)) { D.pins.push(id); savePins(); }
        sync(true);
    }
    function unpin(id) {
        D.pins = D.pins.filter(p => p !== id);
        savePins();
        sync(true);
    }

    function setHidden(v) {
        if (!D.wrap || D.hidden === v) return;
        D.hidden = v;
        D.wrap.classList.toggle('adock-hidden', v);
        if (v) { D.mx = null; hideTip(); closeMenu(); }
    }
    function scheduleHide() {
        if (D.hideT || D.hidden) return;
        D.hideT = setTimeout(() => {
            D.hideT = null;
            if (menuOpen() || D.drag) return;
            setHidden(true);
        }, 450);
    }
    const dockAtTop = () => document.documentElement.classList.contains('as-tb-top');
    function onDocMove(e) {
        if (!isApple() || !D.cfg.autohide || !D.dock) return;
        const r = D.dock.getBoundingClientRect();
        let atEdge, overDock;
        if (dockVert()) {
            const lf = dockLeft();
            atEdge = lf ? e.clientX <= 6 : e.clientX >= window.innerWidth - 6;
            const nearX = lf ? e.clientX <= r.right + 12 : e.clientX >= r.left - 12;
            overDock = !D.hidden && nearX && e.clientY >= r.top - 24 && e.clientY <= r.bottom + 24;
        } else {
            const top = dockAtTop();
            atEdge = top ? e.clientY <= 6 : e.clientY >= window.innerHeight - 6;
            const nearY = top ? e.clientY <= r.bottom + 12 : e.clientY >= r.top - 12;
            overDock = !D.hidden && nearY && e.clientX >= r.left - 24 && e.clientX <= r.right + 24;
        }
        if (atEdge || overDock || menuOpen() || D.drag) {
            clearTimeout(D.hideT); D.hideT = null;
            setHidden(false);
        } else if (!D.hidden) {
            scheduleHide();
        }
    }
    function applyAutohide() {
        if (!D.wrap) return;
        clearTimeout(D.hideT); D.hideT = null;
        if (D.cfg.autohide) setHidden(true); else setHidden(false);
        relayout();
    }

    function sync(force) {
        if (!isApple()) return;
        if (typeof BerkeDW === 'undefined') return;
        ensureDom();
        const items = buildItems();
        const sig = signature(items);
        if (force || sig !== D.sig || !D.built) {
            D.sig = sig;
            rebuild(items);
            updateStates();
            fit(); measure(); paint();
        } else {
            updateStates();
        }
    }

    function startWatchers() {
        if (D.watchersOn) return;
        D.watchersOn = true;
        let queued = false;
        const q = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); };
        const wc = $('window-container');
        if (wc && typeof MutationObserver !== 'undefined') {
            D.mo = new MutationObserver(q);
            D.mo.observe(wc, { childList: true });
        }
        const tb = $('taskbar');
        if (tb && typeof ResizeObserver !== 'undefined') {
            D.ro = new ResizeObserver(() => relayout());
            D.ro.observe(tb);
        }
        D.timer = setInterval(() => { if (!document.hidden) sync(); }, 1500);
    }
    function stopWatchers() {
        if (!D.watchersOn) return;
        D.watchersOn = false;
        if (D.mo) { D.mo.disconnect(); D.mo = null; }
        if (D.ro) { D.ro.disconnect(); D.ro = null; }
        clearInterval(D.timer); D.timer = null;
    }

    const LS_SCALE = 'berkeos_altbar_scale';
    const SCALE_MIN = 70, SCALE_MAX = 150;
    const BASE = 0.8, APPLE_BASE = 54 * BASE;
    function getScale() {
        if (isApple()) return Math.round(D.cfg.size / APPLE_BASE * 100);
        let v = 100;
        try { v = parseInt(localStorage.getItem(LS_SCALE)); } catch (e) {}
        return isNaN(v) ? 100 : Math.max(SCALE_MIN, Math.min(SCALE_MAX, v));
    }
    function applyScale() {
        const root = document.documentElement.style;
        if (isApple()) { root.setProperty('--tb-zoom', '1'); return; }
        let v = 100;
        try { v = parseInt(localStorage.getItem(LS_SCALE)); } catch (e) {}
        v = isNaN(v) ? 100 : Math.max(SCALE_MIN, Math.min(SCALE_MAX, v));
        const z = v / 100 * BASE;
        root.setProperty('--tb-zoom', String(z));
        root.setProperty('--bottom-reserved', Math.round((D.style === 'win11' ? 58 : (D.style === 'bar2' ? 72 : (D.style === 'aurora' ? ((typeof AuroraBar !== 'undefined' && AuroraBar.reserved) ? AuroraBar.reserved() : 78) : 82))) * z) + 'px');
    }
    function setScale(p) {
        p = Math.max(SCALE_MIN, Math.min(SCALE_MAX, Math.round(+p || 100)));
        if (isApple()) { setCfg({ size: Math.round(APPLE_BASE * p / 100) }); return; }
        try { localStorage.setItem(LS_SCALE, String(p)); } catch (e) {}
        applyScale();
        if (typeof window.relayoutWindows === 'function') { try { window.relayoutWindows(); } catch (e) {} }
    }

    function apply() {
        applyLook();
        document.body.classList.toggle('dock-apple', isApple());
        const root = document.documentElement.style;
        if (isApple()) {
            ensureDom();
            sync(true);
            startWatchers();
            applyAutohide();
        } else {
            stopWatchers();
            closeMenu();
            if (D.wrap) { D.wrap.classList.remove('adock-hidden'); D.hidden = false; }
            root.removeProperty('--bottom-reserved');
            root.removeProperty('--adock-h');
        }
        applyScale();
        if (typeof BarOptions !== 'undefined') BarOptions.apply();
        if (typeof TaskbarPos !== 'undefined') TaskbarPos.refresh();
    }

    function setStyle(v) {
        D.style = (v === 'apple' || v === 'win11' || v === 'bar2' || v === 'aurora') ? v : 'berke';
        try { localStorage.setItem(LS_STYLE, D.style); } catch (e) {}
        apply();
        if (typeof Win11Taskbar !== 'undefined') Win11Taskbar.setStyle(D.style);
        if (typeof Bar2Taskbar !== 'undefined') Bar2Taskbar.setStyle(D.style);
        if (typeof AuroraBar !== 'undefined') AuroraBar.setStyle(D.style);
        if (typeof BarOptions !== 'undefined') BarOptions.apply();
        if (typeof updateDock === 'function') updateDock();
    }

    function setCfg(patch) {
        Object.assign(D.cfg, patch);
        D.cfg.size = Math.max(36, Math.min(80, +D.cfg.size));
        D.cfg.mag  = Math.max(1, Math.min(2.2, +D.cfg.mag));
        sanitizeLook();
        saveCfg();
        if ('bgColor' in patch || 'bgOpacity' in patch || 'bgBlur' in patch) applyLook();
        if (!isApple()) return;
        if ('running' in patch || 'trash' in patch) sync(true);
        if ('autohide' in patch) applyAutohide();
        if ('size' in patch || 'mag' in patch) relayout();
        if (D.dock) D.dock.classList.toggle('nodots', !D.cfg.running);
    }

    function resetDock() {
        D.pins = DEFAULT_PINS.slice();
        D.cfg = Object.assign({}, DEFAULT_CFG);
        savePins(); saveCfg(); applyLook();
        if (isApple()) { sync(true); applyAutohide(); }
    }

    function styleCard(id, title, desc, preview) {
        const on = D.style === id;
        return `
            <div onclick="AppleDock.pickStyle('${id}')" style="flex:1 1 0;min-width:112px;cursor:pointer;padding:12px;border-radius:14px;
                background:${on ? 'rgba(0,212,255,0.10)' : 'rgba(255,255,255,0.03)'};
                border:1.5px solid ${on ? 'rgba(0,212,255,0.55)' : 'rgba(255,255,255,0.08)'};transition:all .15s ease;">
                <div style="height:74px;border-radius:9px;background:linear-gradient(135deg,#1e3c72,#7e57c2);position:relative;overflow:hidden;margin-bottom:10px;">${preview}</div>
                <div style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:#fff;">
                    <span style="width:14px;height:14px;border-radius:50%;border:2px solid ${on ? '#00D4FF' : '#666'};background:${on ? '#00D4FF' : 'transparent'};box-shadow:inset 0 0 0 2px #14161f;flex-shrink:0;"></span>
                    ${esc(title)}
                </div>
                <div style="color:#999;font-size:11.5px;margin-top:5px;line-height:1.4;">${esc(desc)}</div>
            </div>`;
    }

    function renderSettings() {
        const berkePrev = `
            <div style="position:absolute;left:0;right:0;bottom:0;height:16px;background:rgba(10,25,40,0.7);border-top:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;gap:5px;padding:0 6px;">
                <span style="width:9px;height:9px;border-radius:3px;background:#00D4FF;"></span>
                <span style="flex:0 0 34px;height:8px;border-radius:4px;background:rgba(255,255,255,0.25);"></span>
                <span style="width:8px;height:8px;border-radius:2px;background:rgba(255,255,255,0.55);"></span>
                <span style="width:8px;height:8px;border-radius:2px;background:rgba(255,255,255,0.55);"></span>
                <span style="margin-left:auto;font-size:6px;color:#fff;opacity:.8;">23:27</span>
            </div>`;
        const dots = ['#4ea1ff', '#ff6b81', '#ffd166', '#5fd38d', '#b18cff'].map(c =>
            `<span style="width:15px;height:15px;border-radius:5px;background:${c};box-shadow:0 1px 2px rgba(0,0,0,.3);"></span>`).join('');
        const applePrev = `
            <div style="position:absolute;left:50%;bottom:5px;transform:translateX(-50%);display:flex;gap:4px;padding:4px 6px;border-radius:9px;background:rgba(255,255,255,0.32);border:.5px solid rgba(255,255,255,0.5);">${dots}</div>
            <div style="position:absolute;right:4px;bottom:4px;height:9px;width:38px;border-radius:5px;background:rgba(10,25,40,0.6);"></div>`;

        const win11Prev = `
            <div style="position:absolute;left:0;right:0;bottom:0;height:17px;background:rgba(32,32,32,0.92);border-top:1px solid rgba(255,255,255,0.14);display:flex;align-items:center;justify-content:center;gap:4px;">
                <span style="display:grid;grid-template-columns:repeat(2,6px);gap:1px;"><i style="width:6px;height:6px;background:#4cc2ff;display:block;"></i><i style="width:6px;height:6px;background:#4cc2ff;display:block;"></i><i style="width:6px;height:6px;background:#4cc2ff;display:block;"></i><i style="width:6px;height:6px;background:#4cc2ff;display:block;"></i></span>
                <span style="width:9px;height:9px;border-radius:3px;background:#ff6b81;"></span>
                <span style="width:9px;height:9px;border-radius:3px;background:#ffd166;"></span>
                <span style="width:9px;height:9px;border-radius:3px;background:#5fd38d;"></span>
                <span style="position:absolute;right:5px;font-size:6px;color:#fff;opacity:.85;">23:27</span>
            </div>`;

        let html = `
            <div class="settings-section">
                <h4>📐 ${esc(tr('settings.altbar_h', 'Alt Bar'))}</h4>
                <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${esc(tr('settings.altbar_desc', 'Ekranın altındaki çubuğun stilini seç. Değişiklik anında uygulanır.'))}</div>
                <div style="display:flex;gap:12px;flex-wrap:wrap;">
                    ${styleCard('berke', tr('settings.altbar_berke', 'BerkeOS Alt Bar'), tr('settings.altbar_berke_d', 'Klasik görev çubuğu: Başlat, arama, sabit uygulamalar, açık pencereler ve sistem tepsisi.'), berkePrev)}
                    ${styleCard('apple', tr('settings.altbar_apple', 'Apple Alt Bar'), tr('settings.altbar_apple_d', 'macOS tarzı yüzen Dock: büyütme efekti, çalışan uygulama noktaları, sürükleyerek düzenleme, Çöp Kutusu.'), applePrev)}
                    ${styleCard('win11', tr('settings.altbar_win11', 'Windows 11 Alt Bar'), tr('settings.altbar_win11_d', 'Ortalanmış Başlat ve uygulamalar, Windows 11 Başlat menüsü (arama, Sabitlenmiş, Önerilen), bildirim zili ve modern sistem tepsisi.'), win11Prev)}
                    ${styleCard('bar2', tr('settings.altbar_bar2', 'BerkeOS Alt Bar 2'), tr('settings.altbar_bar2_d', 'Yüzen hap görev çubuğu: ortada uygulamalar, solda logo + tüm uygulamalar + arama, sağda BerkeAI, Zaman Makinesi ve sistem tepsisi.'), (typeof Bar2Taskbar !== 'undefined' ? Bar2Taskbar.previewHtml() : ''))}
                    ${typeof AuroraBar !== 'undefined' ? styleCard('aurora', tr('settings.altbar_aurora', 'Lumivra Altbarı'), tr('settings.altbar_aurora_d', 'Tek parça cam kapsül: kenarında dönen aurora ışıması, odaktaki uygulamanın altında kayan sıvı vurgu, dalga etkisi, solda etkin uygulama adası. Renk, saydamlık, blur, köşe ve simge boyutu ayarlanır.'), AuroraBar.previewHtml()) : ''}
                </div>
                <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                    <div class="appearance-row">
                        <label>📏 ${esc(tr('settings.altbar_size', 'Alt Bar Boyutu'))} <span id="altbar-scale-val">${getScale()}%</span></label>
                        <input type="range" id="altbar-scale" min="${isApple() ? 84 : SCALE_MIN}" max="${isApple() ? 148 : SCALE_MAX}" step="2" value="${getScale()}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;color:#888;font-size:11.5px;">
                            <span>${esc(tr('settings.altbar_size_d', 'Seçili alt barı büyütür veya küçültür. Değişiklik anında uygulanır.'))}</span>
                            <button class="btn-secondary" style="padding:4px 12px;font-size:11.5px;" onclick="AppleDock.resetScale()">100%</button>
                        </div>
                    </div>
                </div>
                <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📍 ${esc(tr('settings.altbar_pos', 'Alt Bar Konumu'))}</div>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(tr('settings.altbar_pos_d', 'Çubuğu ekranın istediğin kenarına taşı. Tüm stillerde çalışır; değişiklik anında uygulanır.'))}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        ${[['bottom', '⬇️', 'Alt'], ['top', '⬆️', 'Üst'], ['left', '⬅️', 'Sol'], ['right', '➡️', 'Sağ']].map(([p, ic, fb]) => {
                            const on = (typeof TaskbarPos !== 'undefined' ? TaskbarPos.current() : 'bottom') === p;
                            const blocked = p === 'top' && typeof TaskbarPos !== 'undefined' && TaskbarPos.menubarOn && TaskbarPos.menubarOn();
                            if (blocked) return `<button class="btn-secondary" data-tbpos="${p}" disabled title="${esc(tr('settings.altbar_pos_top_blocked', 'Menübar açıkken üst konum kullanılamaz'))}" style="padding:8px 16px;font-size:12.5px;opacity:.4;cursor:not-allowed;">${ic} ${esc(tr('settings.altbar_pos_' + p, fb))}</button>`;
                            return `<button class="btn-secondary" data-tbpos="${p}" onclick="TaskbarPos.pick('${p}')" style="padding:8px 16px;font-size:12.5px;${on ? 'border-color:#00D4FF;color:#00D4FF;background:rgba(0,212,255,0.12);' : ''}">${ic} ${esc(tr('settings.altbar_pos_' + p, fb))}</button>`;
                        }).join('')}
                    </div>
                </div>`;

        if (isApple()) {
            const installed = (typeof BerkeDW !== 'undefined' ? BerkeDW.apps : []).filter(a => a.installed);
            const pinnedApps = D.pins.map(appInfo).filter(a => a && a.installed);
            const addable = installed.filter(a => !D.pins.includes(a.id));
            const chk = (id, label, on) => `
                <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:8px;">
                    <input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${esc(label)}
                </label>`;
            html += `
                <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:10px;">🍎 ${esc(tr('settings.dock_opts', 'Dock Seçenekleri'))}</div>
                    <div class="appearance-row">
                        <label>📏 ${esc(tr('settings.dock_size', 'İkon Boyutu'))} <span id="adock-size-val">${D.cfg.size}px</span></label>
                        <input type="range" id="adock-size" min="36" max="80" step="2" value="${D.cfg.size}">
                    </div>
                    <div class="appearance-row">
                        <label>🔎 ${esc(tr('settings.dock_mag', 'Büyütme'))} <span id="adock-mag-val">${Math.round(D.cfg.mag * 100)}%</span></label>
                        <input type="range" id="adock-mag" min="100" max="220" step="5" value="${Math.round(D.cfg.mag * 100)}">
                    </div>
                    <div class="appearance-row">
                        <label>🎨 ${esc(tr('settings.dock_bg_color', 'Dock Rengi'))}</label>
                        <input type="color" id="adock-bg-color" value="${esc(D.cfg.bgColor)}">
                    </div>
                    <div class="appearance-row">
                        <label>🌫️ ${esc(tr('settings.dock_bg_opacity', 'Dock Saydamlığı'))} <span id="adock-bg-opacity-val">${Math.round(D.cfg.bgOpacity)}%</span></label>
                        <input type="range" id="adock-bg-opacity" min="0" max="100" step="1" value="${Math.round(D.cfg.bgOpacity)}">
                    </div>
                    <div class="appearance-row">
                        <label>💧 ${esc(tr('settings.dock_bg_blur', 'Dock Bulanıklığı (Blur)'))} <span id="adock-bg-blur-val">${Math.round(D.cfg.bgBlur)}px</span></label>
                        <input type="range" id="adock-bg-blur" min="0" max="60" step="1" value="${Math.round(D.cfg.bgBlur)}">
                    </div>
                    <button class="btn-secondary" style="padding:6px 14px;font-size:11.5px;margin-top:4px;" onclick="AppleDock.resetLook()">↺ ${esc(tr('settings.dock_bg_reset', 'Dock görünümünü sıfırla'))}</button>
                    ${chk('adock-autohide', tr('settings.dock_autohide', "Dock'u otomatik gizle (fareyi dock'un olduğu ekran kenarına götürünce açılır)"), D.cfg.autohide)}
                    ${chk('adock-running', tr('settings.dock_running', 'Açık uygulamaları göster (nokta göstergesi + sabit olmayanlar)'), D.cfg.running)}
                    ${chk('adock-trash', tr('settings.dock_trash', "Çöp Kutusu'nu Dock'ta göster"), D.cfg.trash)}
                </div>

                <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📌 ${esc(tr('settings.dock_apps', "Dock'taki Uygulamalar"))}</div>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(tr('settings.dock_apps_d', "Sıralamayı değiştirmek için Dock'ta ikonu sürükle. Dock'un dışına sürükleyip bırakırsan kaldırılır. Sağ tık menüsü de kullanılabilir."))}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                        ${pinnedApps.map(a => `
                            <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:12px;color:#ddd;">
                                ${esc(a.name)}
                                <span onclick="AppleDock.unpinFromSettings('${esc(a.id)}')" title="${esc(tr('adock.unpin', "Dock'tan Kaldır"))}" style="cursor:pointer;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:rgba(255,255,255,0.1);font-size:10px;">✕</span>
                            </span>`).join('') || `<span style="color:#666;font-size:12px;">${esc(tr('settings.dock_empty', 'Dock boş.'))}</span>`}
                    </div>
                    <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap;">
                        <select id="adock-add-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;max-width:240px;">
                            ${addable.map(a => `<option value="${esc(a.id)}" style="color:#000;">${esc(a.name)}</option>`).join('') || '<option value="" style="color:#000;">—</option>'}
                        </select>
                        <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="AppleDock.addFromSettings()" ${addable.length ? '' : 'disabled'}>＋ ${esc(tr('settings.dock_add', "Dock'a Ekle"))}</button>
                        <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-left:auto;" onclick="AppleDock.resetFromSettings()">↺ ${esc(tr('settings.reset_default', 'Varsayılana Döndür'))}</button>
                    </div>
                </div>`;
        }
        if (typeof BarOptions !== 'undefined') html += BarOptions.renderSettings(D.style);
        if (D.style === 'win11' && typeof Win11Taskbar !== 'undefined') html += Win11Taskbar.renderSettings();
        if (D.style === 'bar2' && typeof Bar2Taskbar !== 'undefined') html += Bar2Taskbar.renderSettings();
        if (D.style === 'aurora' && typeof AuroraBar !== 'undefined') html += AuroraBar.renderSettings();
        if (['berke', 'bar2', 'win11'].includes(D.style) && typeof SnakeSkin !== 'undefined') html += SnakeSkin.renderSettings();
        html += `</div>`;
        return html;
    }

    function wireSettings() {
        if (typeof SnakeSkin !== 'undefined') SnakeSkin.wireSettings();
        if (typeof Win11Taskbar !== 'undefined') Win11Taskbar.wireSettings();
        if (typeof Bar2Taskbar !== 'undefined') Bar2Taskbar.wireSettings();
        if (typeof AuroraBar !== 'undefined') AuroraBar.wireSettings();
        if (typeof BarOptions !== 'undefined') BarOptions.wireSettings();
        const scale = $('altbar-scale'), mag = $('adock-mag'), size = $('adock-size');
        if (scale) scale.addEventListener('input', () => {
            $('altbar-scale-val').textContent = scale.value + '%';
            setScale(parseInt(scale.value));
            if (size && isApple()) { size.value = D.cfg.size; $('adock-size-val').textContent = D.cfg.size + 'px'; }
        });
        if (size) size.addEventListener('input', () => {
            $('adock-size-val').textContent = size.value + 'px';
            setCfg({ size: parseInt(size.value) });
            if (scale) { scale.value = getScale(); $('altbar-scale-val').textContent = getScale() + '%'; }
        });
        if (mag) mag.addEventListener('input', () => {
            $('adock-mag-val').textContent = mag.value + '%';
            setCfg({ mag: parseInt(mag.value) / 100 });
        });
        const bgC = $('adock-bg-color'), bgO = $('adock-bg-opacity'), bgB = $('adock-bg-blur');
        if (bgC) bgC.addEventListener('input', () => setCfg({ bgColor: bgC.value }));
        if (bgO) bgO.addEventListener('input', () => { $('adock-bg-opacity-val').textContent = bgO.value + '%'; setCfg({ bgOpacity: parseInt(bgO.value) }); });
        if (bgB) bgB.addEventListener('input', () => { $('adock-bg-blur-val').textContent = bgB.value + 'px'; setCfg({ bgBlur: parseInt(bgB.value) }); });
        const bind = (id, key) => { const el = $(id); if (el) el.addEventListener('change', () => setCfg({ [key]: el.checked })); };
        bind('adock-autohide', 'autohide');
        bind('adock-running', 'running');
        bind('adock-trash', 'trash');
    }

    const refreshSettings = () => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); };

    function init() {
        load();
        if (isApple()) {
            document.body.classList.add('dock-apple');
            const start = () => { ensureDom(); apply(); };
            if ($('taskbar')) start(); else document.addEventListener('DOMContentLoaded', start);
        } else {
            applyScale();
        }
    }

    init();

    return {
        isApple, setStyle, setCfg, pin, unpin, sync, relayout, resetDock, setPins, getPins,
        getScale, setScale, applyScale, applyLook,
        resetLook() { setCfg({ bgColor: DEFAULT_CFG.bgColor, bgOpacity: DEFAULT_CFG.bgOpacity, bgBlur: DEFAULT_CFG.bgBlur }); refreshSettings(); },
        resetScale() { setScale(100); refreshSettings(); },
        refreshSettings,
        renderSettings, wireSettings,
        pickStyle(v) { setStyle(v); refreshSettings(); },
        unpinFromSettings(id) { unpin(id); refreshSettings(); },
        addFromSettings() { const s = $('adock-add-select'); if (s && s.value) { pin(s.value); refreshSettings(); } },
        resetFromSettings() { resetDock(); refreshSettings(); }
    };
})();

(function hookUpdateDock() {
    if (typeof window.updateDock !== 'function' || window.updateDock._appleHooked) return;
    const original = window.updateDock;
    window.updateDock = function () {
        const r = original.apply(this, arguments);
        try { AppleDock.sync(); } catch (e) {  }
        return r;
    };
    window.updateDock._appleHooked = true;
})();

function getBottomReserved() {
    if (document.documentElement.classList.contains('as-tb-side')) return 22;
    const v = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bottom-reserved'));
    return isNaN(v) ? 82 : v;
}
function getSideInsets() {
    try { if (typeof TaskbarPos !== 'undefined') return TaskbarPos.insets(); } catch (e) {}
    return { left: 0, right: 0 };
}
