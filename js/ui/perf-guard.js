(function () {
    const root = document.documentElement;

    function powerMode() { try { return (window.PowerModes && PowerModes.current) || localStorage.getItem('berkeos_power_mode') || 'performance'; } catch (e) { return 'performance'; } }
    function detectLite() {
        try {
            const pref = localStorage.getItem('berkeos_perf_lite');
            if (pref === 'on') return true;
            if (pref === 'off') return false;
        } catch (e) {}
        const pm = powerMode();
        if (pm === 'performance') return false;
        if (pm === 'saver') return true;
        try {
            const nav = navigator;
            if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) return true;
            if (nav.deviceMemory && nav.deviceMemory <= 2) return true;
            if (nav.connection && nav.connection.saveData) return true;
            if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
        } catch (e) {}
        return false;
    }
    function applyPower() {
        try {
            const pm = powerMode();
            root.classList.toggle('power-saver', pm === 'saver');
            root.classList.toggle('power-perf', pm === 'performance');
            root.classList.toggle('perf-lite', detectLite());
            document.dispatchEvent(new CustomEvent('berkeos:perfchange', { detail: { mode: pm } }));
        } catch (e) {}
    }
    window.PerfGuard = {
        isSaver: function () { return powerMode() === 'saver'; },
        isPerf: function () { return powerMode() === 'performance'; },
        skip: function () { return document.hidden; },
        apply: applyPower
    };
    document.addEventListener('berkeos:powermode', applyPower);
    window.addEventListener('storage', (e) => { if (e.key === 'berkeos_power_mode') applyPower(); });
    applyPower();

    function dragStart(e) {
        const t = e.target;
        if (t && t.closest && t.closest('.window-header, .resize-handle') && !t.closest('.window-controls')) {
            root.classList.add('perf-dragging');
            try { const w = t.closest('.window'); if (w) w.classList.add('perf-drag-win'); } catch (e) {}
        }
    }
    function nudge() {
        try {
            const els = Array.from(document.querySelectorAll('.window.active, #taskbar, #apple-dock'));
            els.forEach(e => { e.style.willChange = 'transform'; });
            requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => { e.style.willChange = ''; })));
        } catch (e) {}
    }
    function dragEnd() {
        if (root.classList.contains('perf-dragging')) {
            root.classList.remove('perf-dragging');
            try { document.querySelectorAll('.window.perf-drag-win').forEach(w => w.classList.remove('perf-drag-win')); } catch (e) {}
            setTimeout(nudge, 60);
        }
    }
    let rsT = 0;
    window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(nudge, 200); });
    document.addEventListener('mousedown', dragStart, true);
    document.addEventListener('touchstart', dragStart, { capture: true, passive: true });
    window.addEventListener('mouseup', dragEnd, true);
    window.addEventListener('touchend', dragEnd, true);
    window.addEventListener('touchcancel', dragEnd, true);
    window.addEventListener('blur', dragEnd);

    function vis() { root.classList.toggle('perf-tab-hidden', document.hidden); if (!document.hidden) setTimeout(nudge, 80); }
    document.addEventListener('visibilitychange', vis);
    vis();
})();
