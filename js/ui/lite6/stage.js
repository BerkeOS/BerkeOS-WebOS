const L6Stage = (function () {
    'use strict';
    const STRIP_W = 188, THUMB_W = 160, THUMB_H = 100, GAP = 14, TOP = 18;
    let on = false, mo = null, raf = 0, styleEl = null, lastActive = null;

    const css = `
    html.l6-stage .window.l6-side{position:fixed !important;left:14px !important;top:var(--l6y) !important;transform:scale(var(--l6s)) !important;transform-origin:0 0 !important;
        z-index:9000 !important;cursor:pointer;border-radius:14px;box-shadow:0 10px 28px rgba(0,0,0,.5) !important;
        transition:left .25s ease,top .25s ease,transform .25s ease,box-shadow .2s ease !important;opacity:1 !important;display:flex}
    html.l6-stage .window.l6-side *{pointer-events:none !important}
    html.l6-stage .window.l6-side::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 calc(3px / var(--l6s)) rgba(255,255,255,.22);pointer-events:none}
    html.l6-stage .window.l6-side:hover{box-shadow:0 14px 34px rgba(0,0,0,.6),0 0 0 calc(3px / var(--l6s)) rgba(0,212,255,.9) !important}
    html.l6-stage .window.l6-hide{display:none !important}
    #l6-stage-strip{position:fixed;left:0;top:0;bottom:0;width:${STRIP_W - 8}px;z-index:8999;pointer-events:none;
        background:linear-gradient(90deg,rgba(0,0,0,.28),transparent)}
    `;

    function wins() {
        return Array.from(document.querySelectorAll('.window')).filter(w =>
            !w.classList.contains('minimized') && w.style.display !== 'none' && w.dataset.pinned !== '1' && !w.dataset.l6skip);
    }
    function activeWin(list) {
        const order = Array.from(document.querySelectorAll('.window'));
        const key = (w) => (parseInt(w.style.zIndex) || 10) * 10000 + order.indexOf(w);
        return list.slice().sort((a, b) => key(b) - key(a))[0] || null;
    }

    function refresh() {
        raf = 0;
        if (!on) return;
        const list = wins();
        const act = activeWin(list);
        const maxSide = Math.max(1, Math.floor((window.innerHeight - TOP - 80) / (THUMB_H + GAP)));
        let i = 0;
        list.forEach(w => {
            if (w === act) { w.classList.remove('l6-side', 'l6-hide'); return; }
            const ww = w.offsetWidth || 600, wh = w.offsetHeight || 400;
            const s = Math.min(THUMB_W / ww, THUMB_H / wh);
            w.style.setProperty('--l6s', s.toFixed(4));
            w.style.setProperty('--l6y', (TOP + i * (THUMB_H + GAP)) + 'px');
            const hide = i >= maxSide;
            w.classList.toggle('l6-hide', hide);
            w.classList.add('l6-side');
            i++;
        });
        if (act && act !== lastActive) {
            lastActive = act;
            try {
                if (!act.classList.contains('maximized') && !act.classList.contains('snapped')) {
                    const left = parseInt(act.style.left) || 0;
                    if (left < STRIP_W && i > 0) act.style.left = STRIP_W + 'px';
                }
            } catch (e) {}
        }
        const strip = document.getElementById('l6-stage-strip');
        if (strip) strip.style.display = i > 0 ? '' : 'none';
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(refresh); }

    function onDown(e) {
        if (!on) return;
        const w = e.target.closest && e.target.closest('.window.l6-side');
        if (!w) return;
        e.preventDefault(); e.stopPropagation();
        w.classList.remove('l6-side');
        try { if (typeof bringToFront === 'function') bringToFront(w); } catch (err) {}
        schedule();
    }

    function enable() {
        if (on) return;
        on = true;
        Lite6.set('stage_on', true);
        if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'l6-stage-style'; styleEl.textContent = css; document.head.appendChild(styleEl); }
        document.documentElement.classList.add('l6-stage');
        if (!document.getElementById('l6-stage-strip')) { const s = document.createElement('div'); s.id = 'l6-stage-strip'; document.body.appendChild(s); }
        document.addEventListener('mousedown', onDown, true);
        document.addEventListener('touchstart', onDown, { capture: true, passive: false });
        mo = new MutationObserver(schedule);
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        window.addEventListener('resize', schedule);
        schedule();
        LiteUI.notify('🗂️', tl('l.stage.stage_manager_on_other_windows_are_o'), '🗂️', true);
    }
    function disable() {
        if (!on) return;
        on = false;
        Lite6.set('stage_on', false);
        document.documentElement.classList.remove('l6-stage');
        document.removeEventListener('mousedown', onDown, true);
        document.removeEventListener('touchstart', onDown, true);
        window.removeEventListener('resize', schedule);
        if (mo) { mo.disconnect(); mo = null; }
        document.querySelectorAll('.window.l6-side, .window.l6-hide').forEach(w => {
            w.classList.remove('l6-side', 'l6-hide'); w.style.removeProperty('--l6s'); w.style.removeProperty('--l6y');
        });
        const strip = document.getElementById('l6-stage-strip'); if (strip) strip.remove();
        lastActive = null;
    }
    return {
        enable, disable,
        toggle: function () { on ? disable() : enable(); return on; },
        isOn: () => on
    };
})();
window.L6Stage = L6Stage;
