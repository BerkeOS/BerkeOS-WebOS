const TaskbarPos = (function () {
    const NS_KEY = 'berkeos.settings.taskbar';
    const VALID = ['bottom', 'top', 'left', 'right'];
    const root = document.documentElement;

    function read() {
        try { const o = JSON.parse(localStorage.getItem(NS_KEY) || 'null'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; }
    }
    function menubarOn() { try { const c = JSON.parse(localStorage.getItem('berkeos_menubar') || 'null'); return !!(c && c.enabled === true); } catch (e) { return false; } }
    function get() { const p = read().position; const v = VALID.indexOf(p) >= 0 ? p : 'bottom'; return (v === 'top' && menubarOn()) ? 'bottom' : v; }
    function current() {
        const c = root.classList;
        return c.contains('as-tb-left') ? 'left' : c.contains('as-tb-right') ? 'right' : c.contains('as-tb-top') ? 'top' : 'bottom';
    }
    function isSide() { return root.classList.contains('as-tb-side'); }
    function style() { const b = document.body; return !b ? 'berke' : b.classList.contains('dock-apple') ? 'apple' : b.classList.contains('taskbar-win11') ? 'win11' : b.classList.contains('taskbar-bar2') ? 'bar2' : b.classList.contains('taskbar-aurora') ? 'aurora' : 'berke'; }
    function zoom() { const z = parseFloat(root.style.getPropertyValue('--tb-zoom')); return isNaN(z) ? 1 : z; }
    function baseWidth() { return { berke: 64, win11: 56, bar2: 76, apple: 96, aurora: (typeof AuroraBar !== 'undefined' && AuroraBar.sideWidth) ? AuroraBar.sideWidth() : 74 }[style()] || 64; }

    function insets() {
        const out = { left: 0, right: 0 };
        const pos = current();
        if (pos !== 'left' && pos !== 'right') return out;
        let w = 0;
        const el = document.getElementById(style() === 'apple' ? 'apple-dock-wrap' : 'taskbar');
        if (el) { const r = el.getBoundingClientRect(); w = pos === 'left' ? r.right : (window.innerWidth - r.left); }
        if (!(w > 0) || w > window.innerWidth / 2) w = baseWidth() * (style() === 'apple' ? 1 : zoom());
        out[pos] = Math.round(w);
        return out;
    }

    function refitWindows() {
        try {
            document.querySelectorAll('.window[data-maximized="true"]').forEach(w => { if (typeof window.applyMaximizedGeometry === 'function') window.applyMaximizedGeometry(w); });
            const ins = insets();
            document.querySelectorAll('.window').forEach(w => {
                if (w.dataset.maximized === 'true') return;
                const l = parseFloat(w.style.left) || 0, wd = w.offsetWidth || 0;
                if (ins.left && l < ins.left) w.style.left = ins.left + 'px';
                if (ins.right && l + wd > window.innerWidth - ins.right) w.style.left = Math.max(ins.left, window.innerWidth - ins.right - wd) + 'px';
            });
        } catch (e) {  }
    }

    function apply(pos, noRefit) {
        if (VALID.indexOf(pos) < 0) pos = get();
        const c = root.classList;
        c.toggle('as-tb-top', pos === 'top');
        c.toggle('as-tb-left', pos === 'left');
        c.toggle('as-tb-right', pos === 'right');
        c.toggle('as-tb-side', pos === 'left' || pos === 'right');
        root.style.setProperty('--tb-side-w', baseWidth() + 'px');
        if (typeof AppleDock !== 'undefined' && AppleDock.relayout) { try { AppleDock.relayout(); } catch (e) {} }
        if (!noRefit) { refitWindows(); setTimeout(refitWindows, 350); }
    }

    function set(pos) {
        if (VALID.indexOf(pos) < 0) return;
        if (pos === 'top' && menubarOn()) pos = 'bottom';
        const o = read(); o.position = pos;
        try { localStorage.setItem(NS_KEY, JSON.stringify(o)); } catch (e) {}
        apply(pos);
    }
    function pick(pos) {
        set(pos);
        if (typeof AppleDock !== 'undefined' && AppleDock.refreshSettings) { try { AppleDock.refreshSettings(); } catch (e) {} }
    }
    function refresh() { apply(current(), false); }

    const PANEL_SEL = '.volume-slider, .calendar-popup, .net-panel, #battery-panel, .vd-flyout, .tray-overflow-panel, #b2-addmenu, .notif-panel';
    function setAnchor(y) {
        const H = window.innerHeight || 1, r = Math.max(0, Math.min(1, y / H));
        root.style.setProperty('--tb-ay', Math.round(12 + r * (H - 24)) + 'px');
        root.style.setProperty('--tb-ty', (-r * 100).toFixed(1) + '%');
    }
    function setAnchorX(x) {
        const W = window.innerWidth || 1, r = Math.max(0, Math.min(1, x / W));
        root.style.setProperty('--tb-axz', Math.round((12 + r * (W - 24)) / zoom()) + 'px');
        root.style.setProperty('--tb-tx', (-r * 100).toFixed(1) + '%');
    }
    function clearAnchor() { ['--tb-ay', '--tb-ty', '--tb-axz', '--tb-tx'].forEach(k => root.style.removeProperty(k)); }
    document.addEventListener('pointerdown', (e) => {
        const t = e.target;
        if (!t || !t.closest) return;
        if (t.closest(PANEL_SEL)) return;
        if (t.closest('#taskbar, #a3-dock')) { if (isSide()) setAnchor(e.clientY); else setAnchorX(e.clientX); } else clearAnchor();
    }, true);

    window.addEventListener('resize', () => { if (isSide()) refitWindows(); });
    const boot = () => apply(get(), true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

    return { VALID, get, current, set, pick, apply, refresh, insets, isSide, refitWindows, menubarOn };
})();
window.TaskbarPos = TaskbarPos;
