
(function (root) {
    'use strict';
    var ALLOWED = [50, 75, 100, 150, 200];
    function factor() {
        try {
            var o = (root.BootCore && root.BootCore.readNs) ? root.BootCore.readNs('input') : {};
            return ALLOWED.indexOf(o.scrollSpeed) >= 0 ? o.scrollSpeed / 100 : 1;
        } catch (e) { return 1; }
    }
    function scrollable(el, vertical, dir) {
        for (; el && el !== root.document.documentElement; el = el.parentElement) {
            var cs = root.getComputedStyle(el), ov = vertical ? cs.overflowY : cs.overflowX;
            if ((ov === 'auto' || ov === 'scroll') && (vertical ? el.scrollHeight > el.clientHeight : el.scrollWidth > el.clientWidth)) {
                var pos = vertical ? el.scrollTop : el.scrollLeft, max = vertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
                if ((dir > 0 && pos < max - 1) || (dir < 0 && pos > 0)) return el;
            }
        }
        return null;
    }
    function onWheel(e, f) {
        if (e.ctrlKey || e.defaultPrevented || !e.cancelable) return;
        var t = e.target; if (!t || !t.closest || t.closest('canvas, [data-no-wheel-scale]')) return;
        var unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 400 : 1);
        var v = scrollable(t, true, e.deltaY), h = scrollable(t, false, e.deltaX);
        if (!v && !h) return;
        e.preventDefault();
        if (v && e.deltaY) v.scrollTop += e.deltaY * unit * f;
        if (h && e.deltaX) h.scrollLeft += e.deltaX * unit * f;
    }
    function init() {
        var f = factor();
        if (f === 1 || !root.document) return false;
        root.addEventListener('wheel', function (e) { onWheel(e, f); }, { capture: true, passive: false });
        return true;
    }
    root.ASScrollSpeed = { init: init, factor: factor, ALLOWED: ALLOWED };
    init();
    if (typeof module !== 'undefined' && module.exports) module.exports = root.ASScrollSpeed;
})(typeof window !== 'undefined' ? window : globalThis);
