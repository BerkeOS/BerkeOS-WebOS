
(function () {
    'use strict';
    const TARGETS = [
        { ov: '#game-installer-modal', box: '.gi-box', handle: '.gi-header' },
        { ov: '#userbridge-modal', box: '.ad-box', handle: '.ad-header' },
        { ov: '#fileversion-modal', box: '.fv-box', handle: '.fv-header' },
        { ov: '#explorer-properties-modal', box: '.ep-box', handle: 'h3' }
    ];
    let zTop = 9000;
    const topH = () => { try { return typeof window.getMenubarHeight === 'function' ? window.getMenubarHeight() : 0; } catch (e) { return 0; } };

    function setup(t, ov, box) {
        const handle = box.querySelector(t.handle) || box;
        box.classList.add('mw-box'); handle.classList.add('mw-handle'); box.dataset.mw = '1';
        if (ov._mwPos) place(box, ov._mwPos.x, ov._mwPos.y);
        const raise = () => { ov.style.zIndex = ++zTop; box.classList.add('mw-top'); };
        box.addEventListener('mousedown', raise, true);
        raise();
        handle.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || e.target.closest('button, .gi-close, input, select, textarea, a')) return;
            const r = box.getBoundingClientRect();
            const dx = e.clientX - r.left, dy = e.clientY - r.top;
            const move = (ev) => {
                const x = Math.max(-r.width + 80, Math.min(window.innerWidth - 80, ev.clientX - dx));
                const y = Math.max(topH(), Math.min(window.innerHeight - 40, ev.clientY - dy));
                place(box, x, y); ov._mwPos = { x, y };
            };
            const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); };
            document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
            e.preventDefault();
        });
    }
    function place(box, x, y) {
        box.style.position = 'fixed'; box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.margin = '0';
    }
    function scan() {
        TARGETS.forEach(t => {
            const ov = document.querySelector(t.ov); if (!ov) return;
            if (!ov.classList.contains('mw-ov')) ov.classList.add('mw-ov');
            if (!ov.classList.contains('active')) { ov._mwPos = null; return; }
            const box = ov.querySelector(t.box);
            if (box && !box.dataset.mw) setup(t, ov, box);
        });
    }
    let q = 0;
    function sched() { if (q) return; q = requestAnimationFrame(() => { q = 0; scan(); }); }
    function start() {
        const SEL = TARGETS.map(t => t.ov).join(',');
        const hit = (n) => n && n.nodeType === 1 && ((n.matches && n.matches(SEL)) || (n.querySelector && n.querySelector(SEL)));
        new MutationObserver((muts) => {
            for (const m of muts) {
                if (m.type === 'attributes') { if (m.target.matches && m.target.matches(SEL)) { sched(); return; } continue; }
                for (const n of m.addedNodes) if (hit(n)) { sched(); return; }
            }
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        scan();
    }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
    window.ModalWindow = { scan };
})();
