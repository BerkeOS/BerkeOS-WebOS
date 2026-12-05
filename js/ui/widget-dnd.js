(function () {
    'use strict';
    const KEY = 'berkeos_widget_pos';
    const SEL_ALL = '#desktop-widgets > *';
    const BOARD_MAP = { clock: ['widget-clock-block', 'clock'], weather: ['widget-weather-card', 'weather'], monitor: ['sysmonitor-widget', 'sysmon'], music: ['widget-music-card', 'music'] };

    const SKEY = 'berkeos_widget_scale';
    let pos = {};
    let sizes = {};
    let suppress = false;
    const host = () => document.getElementById('desktop-widgets');

    function load() {
        try {
            const o = JSON.parse(localStorage.getItem(KEY) || '{}'); pos = {};
            if (o && typeof o === 'object') Object.keys(o).forEach(k => { const v = o[k]; if (v && Number.isFinite(v.fx) && Number.isFinite(v.fy)) pos[k] = { fx: Math.max(-0.2, Math.min(1.2, v.fx)), fy: Math.max(-0.2, Math.min(1.2, v.fy)) }; });
        } catch (e) { pos = {}; }
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (e) {} }
    function loadSizes() {
        try {
            const o = JSON.parse(localStorage.getItem(SKEY) || '{}'); sizes = {};
            if (o && typeof o === 'object') Object.keys(o).forEach(k => { const v = +o[k]; if (Number.isFinite(v)) sizes[k] = Math.max(0.5, Math.min(2.5, v)); });
        } catch (e) { sizes = {}; }
    }
    function saveSizes() { try { localStorage.setItem(SKEY, JSON.stringify(sizes)); } catch (e) {} }
    function scaleOf(el) { const k = keyOf(el); return (k && sizes[k]) || 1; }
    function applyScale(el) {
        const s = scaleOf(el);
        el.style.transformOrigin = 'top left';
        el.style.transform = (s !== 1) ? 'scale(' + s + ')' : '';
        el.style.setProperty('--wdnd-inv', (1 / s).toFixed(3));
    }

    function keyOf(el) {
        if (el.id) return el.id;
        if (el.classList.contains('plugin-widget-box')) {
            const h = host(); if (!h) return null;
            return 'plugin' + Array.from(h.querySelectorAll('.plugin-widget-box:not([id])')).indexOf(el);
        }
        return null;
    }
    function clamp(el, x, y) {
        const s = scaleOf(el), w = (el.offsetWidth || 160) * s, h = (el.offsetHeight || 60) * s;
        return { x: Math.max(0, Math.min(x, Math.max(0, window.innerWidth - w))), y: Math.max(0, Math.min(y, Math.max(0, window.innerHeight - h))) };
    }
    function place(el, x, y) {
        const p = clamp(el, x, y);
        el.style.position = 'fixed'; el.style.margin = '0'; el.style.zIndex = '6';
        el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.style.right = 'auto';
        applyScale(el);
        return p;
    }
    function unplace(el) { ['position', 'margin', 'zIndex', 'left', 'top', 'right', 'transform', 'transformOrigin'].forEach(k => { el.style[k] = ''; }); el.style.removeProperty('--wdnd-inv'); }
    function applyAll() {
        const h = host(); if (!h) return;
        Array.from(h.children).forEach(el => {
            const k = keyOf(el), p = k && pos[k];
            if (p) place(el, p.fx * window.innerWidth, p.fy * window.innerHeight); else if (el.style.position === 'fixed') unplace(el);
        });
        ensureHandles();
    }
    function store(el, x, y) {
        const k = keyOf(el); if (!k) return;
        const p = clamp(el, x, y);
        pos[k] = { fx: +(p.x / window.innerWidth).toFixed(4), fy: +(p.y / window.innerHeight).toFixed(4) };
        save();
    }
    const hist = [];
    const state = () => JSON.stringify({ pos: pos, sizes: sizes });
    function pushHist(before) { if (before !== state() && hist[hist.length - 1] !== before) { hist.push(before); if (hist.length > 30) hist.shift(); } }
    function undo() {
        if (!hist.length) return false;
        try { const o = JSON.parse(hist.pop()); pos = o.pos || {}; sizes = o.sizes || {}; } catch (e) { return false; }
        save(); saveSizes(); applyAll();
        const h = host(); if (h) Array.from(h.children).forEach(el => { if (keyOf(el)) applyScale(el); });
        return true;
    }
    function arrange() {
        const h = host(); if (!h) return 0;
        const els = Array.from(h.children).filter(el => keyOf(el) && getComputedStyle(el).display !== 'none' && el.offsetWidth > 0);
        if (!els.length) return 0;
        const before = state();
        const rects = new Map(els.map(el => [el, el.getBoundingClientRect()]));
        els.sort((a, b) => (rects.get(a).top - rects.get(b).top) || (rects.get(a).left - rects.get(b).left));
        const mb = (typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0;
        const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
        const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
        const top0 = 24 + mb, bottom = window.innerHeight - (document.documentElement.classList.contains('as-tb-top') ? 12 : reserved) - 4, GAP = 16;
        let colRight = window.innerWidth - ins.right - 24, y = top0, colW = 0;
        els.forEach(el => {
            const s = scaleOf(el), w = el.offsetWidth * s, hh = el.offsetHeight * s;
            if (y > top0 && y + hh > bottom) { colRight -= colW + GAP; y = top0; colW = 0; }
            const x = Math.max(ins.left, colRight - w);
            place(el, x, y); store(el, x, y);
            y += hh + GAP; colW = Math.max(colW, w);
        });
        pushHist(before);
        return els.length;
    }
    function resetAll() {
        const before = state();
        pos = {}; save(); sizes = {}; saveSizes();
        const h = host(); if (h) Array.from(h.children).forEach(unplace);
        ensureHandles();
        pushHist(before);
    }

    function ensureHandles() {
        const h = host(); if (!h) return;
        Array.from(h.children).forEach(el => {
            if (!keyOf(el)) return;
            if (!el.querySelector(':scope > .wdnd-rs')) {
                const hd = document.createElement('span');
                hd.className = 'wdnd-rs'; hd.setAttribute('aria-hidden', 'true');
                hd.title = tl('l.widget_dnd.resize_double_click_reset');
                hd.addEventListener('pointerdown', (e) => startResize(e, el));
                hd.addEventListener('dblclick', (e) => { e.stopPropagation(); e.preventDefault(); const r = el.getBoundingClientRect(); const k = keyOf(el); if (k) { delete sizes[k]; saveSizes(); } if (el.style.position === 'fixed') { place(el, r.left, r.top); store(el, r.left, r.top); } else applyScale(el); });
                el.appendChild(hd);
            }
            if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        });
    }
    function startResize(e, el) {
        if (e.button > 0) return;
        e.preventDefault(); e.stopPropagation();
        const k = keyOf(el); if (!k) return;
        const r0 = el.getBoundingClientRect(), s0 = scaleOf(el), w0 = Math.max(40, r0.width), sx = e.clientX;
        const before = state();
        place(el, r0.left, r0.top); store(el, r0.left, r0.top);
        const hd = e.currentTarget; el.classList.add('wdnd-resizing');
        try { hd.setPointerCapture(e.pointerId); } catch (x) {}
        const move = (ev) => {
            let s = Math.max(0.5, Math.min(2.5, s0 * Math.max(40, w0 + (ev.clientX - sx)) / w0));
            if (!ev.altKey) s = Math.round(s * 20) / 20;
            sizes[k] = s; applyScale(el);
            const r = el.getBoundingClientRect(); let nx = r.left, ny = r.top;
            if (r.right > window.innerWidth) nx -= r.right - window.innerWidth;
            if (r.bottom > window.innerHeight) ny -= r.bottom - window.innerHeight;
            if (nx !== r.left || ny !== r.top) place(el, Math.max(0, nx), Math.max(0, ny));
        };
        const up = () => {
            hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', up); hd.removeEventListener('pointercancel', up);
            try { hd.releasePointerCapture(e.pointerId); } catch (x) {}
            el.classList.remove('wdnd-resizing');
            suppress = true; setTimeout(() => { suppress = false; }, 0);
            saveSizes(); const r = el.getBoundingClientRect(); store(el, r.left, r.top); pushHist(before);
        };
        hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
    }

    function onDown(e) {
        const h = host();
        if (!h || !h.classList.contains('edit-mode') || e.button > 0) return;
        const el = e.target.closest && e.target.closest(SEL_ALL);
        if (!el || !h.contains(el) || e.target.closest('.widget-edit-btn, .wdnd-rs')) return;
        const k = keyOf(el); if (!k) return;
        const r = el.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, ox = sx - r.left, oy = sy - r.top;
        const before = state();
        let moved = false;
        const move = (ev) => {
            if (!moved) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; moved = true; el.classList.add('wdnd-dragging'); place(el, r.left, r.top); try { el.setPointerCapture(e.pointerId); } catch (x) {} }
            ev.preventDefault();
            place(el, ev.clientX - ox, ev.clientY - oy);
        };
        const up = (ev) => {
            el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
            try { el.releasePointerCapture(e.pointerId); } catch (x) {}
            el.classList.remove('wdnd-dragging');
            if (!moved) return;
            suppress = true; setTimeout(() => { suppress = false; }, 0);
            let x = ev.clientX - ox, y = ev.clientY - oy;
            if (!ev.altKey) { x = Math.round(x / 8) * 8; y = Math.round(y / 8) * 8; }
            place(el, x, y); store(el, x, y); pushHist(before);
        };
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }

    function boardTarget(card) {
        const k = card.dataset.wb;
        if (BOARD_MAP[k]) return { el: document.getElementById(BOARD_MAP[k][0]), vis: BOARD_MAP[k][1] };
        if (card.classList.contains('wb-plugin')) {
            const panel = card.closest('#widget-board'), h = host();
            if (!panel || !h) return null;
            const i = Array.from(panel.querySelectorAll('.wb-plugin')).indexOf(card);
            return { el: h.querySelectorAll('.plugin-widget-box:not([id])')[i] || null, vis: null };
        }
        return null;
    }
    function onBoardDown(e) {
        if (e.pointerType === 'touch' || e.button > 0) return;
        const card = e.target.closest && e.target.closest('#widget-board .wb-card');
        if (!card || e.target.closest('button, [data-wb-act], input')) return;
        const panel = card.closest('#widget-board');
        const sx = e.clientX, sy = e.clientY;
        let ghost = null, moved = false;
        const move = (ev) => {
            if (!moved) {
                if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
                moved = true;
                ghost = card.cloneNode(true);
                ghost.querySelectorAll('iframe').forEach(f => f.remove());
                ghost.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;opacity:.85;width:' + card.offsetWidth + 'px;transform:scale(.92);box-shadow:0 12px 36px rgba(0,0,0,.5);';
                document.body.appendChild(ghost);
            }
            ghost.style.left = (ev.clientX - card.offsetWidth / 2) + 'px';
            ghost.style.top = (ev.clientY - 18) + 'px';
        };
        const up = (ev) => {
            document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true);
            if (ghost) ghost.remove();
            if (!moved) return;
            suppress = true; setTimeout(() => { suppress = false; }, 0);
            const pr = panel.getBoundingClientRect();
            if (ev.clientX >= pr.left && ev.clientX <= pr.right) return;
            const t = boardTarget(card); if (!t || !t.el) return;
            if (t.vis && typeof toggleWidgetVisibility === 'function' && getComputedStyle(t.el).display === 'none') toggleWidgetVisibility(t.vis, true);
            const w = t.el.offsetWidth || card.offsetWidth;
            let x = ev.clientX - w / 2, y = ev.clientY - 18;
            if (!ev.altKey) { x = Math.round(x / 8) * 8; y = Math.round(y / 8) * 8; }
            place(t.el, x, y); store(t.el, x, y);
            if (typeof WidgetBoard !== 'undefined') WidgetBoard.close();
        };
        document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true);
    }

    function addResetButton() {
        const tb = document.getElementById('widget-edit-toolbar');
        if (!tb || tb.querySelector('.wdnd-reset')) return;
        const b = document.createElement('button');
        b.className = 'wdnd-reset'; b.textContent = '↺';
        b.title = tl('l.widget_dnd.reset_widget_positions');
        b.onclick = (ev) => { ev.stopPropagation(); resetAll(); };
        tb.insertBefore(b, tb.querySelector('.confirm') || null);
        if (!tb.querySelector('.wdnd-hint')) {
            const hint = document.createElement('div');
            hint.className = 'wdnd-hint';
            hint.textContent = tl('l.widget_dnd.move_drag_resize_pull_the_corner_dot_res');
            tb.appendChild(hint);
        }
    }

    function init() {
        load(); loadSizes();
        const h = host(); if (!h) return;
        new MutationObserver(applyAll).observe(h, { childList: true });
        h.addEventListener('pointerdown', onDown);
        h.addEventListener('click', (e) => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
        document.addEventListener('pointerdown', onBoardDown, true);
        document.addEventListener('click', (e) => { if (suppress && e.target.closest && e.target.closest('#widget-board')) { e.stopPropagation(); e.preventDefault(); } }, true);
        window.addEventListener('resize', applyAll);
        addResetButton(); applyAll();
        setTimeout(applyAll, 1500); setTimeout(applyAll, 5000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.WidgetDnD = { setScale: (id, sc) => { sizes[id] = Math.max(0.5, Math.min(2.5, +sc || 1)); saveSizes(); applyAll(); const h = host(); if (h) Array.from(h.children).forEach(el => { if (keyOf(el)) applyScale(el); }); }, setPos: (id, fx, fy) => { pos[id] = { fx: Math.max(-0.2, Math.min(1.2, fx)), fy: Math.max(-0.2, Math.min(1.2, fy)) }; save(); applyAll(); }, forget: (id) => { delete pos[id]; delete sizes[id]; save(); saveSizes(); }, reset: resetAll, undo: undo, arrange: arrange, positions: () => JSON.parse(JSON.stringify(pos)), apply: applyAll };
})();
