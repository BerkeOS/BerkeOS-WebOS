
(function (root) {
    'use strict';
    function core() { return root.BootCore || null; }
    function pref(ns, key, def) { try { var o = core().readNs(ns); return key in o ? o[key] : def; } catch (e) { return def; } }
    var installed = {};

    function installFullscreen() {
        if (installed.fs || !pref('display', 'fullscreen', false) || !root.document) return;
        installed.fs = true;
        var done = false;
        function go() {
            if (done) return; done = true;
            root.removeEventListener('pointerdown', go, true); root.removeEventListener('keydown', go, true);
            try {
                var d = root.document.documentElement;
                if (!root.document.fullscreenElement && d.requestFullscreen) { var p = d.requestFullscreen(); if (p && p.catch) p.catch(function () {  }); }
            } catch (e) {  }
        }
        root.addEventListener('pointerdown', go, true); root.addEventListener('keydown', go, true);
    }

    function installPreview() {
        if (installed.pv || !pref('taskbar', 'preview', false) || !root.document) return;
        installed.pv = true;
        var card = null, timer = null;
        function hide() { clearTimeout(timer); if (card) { card.remove(); card = null; } }
        root.document.addEventListener('mouseover', function (e) {
            var btn = e.target && e.target.closest && e.target.closest('.taskbar-app[data-app]');
            if (!btn) return;
            clearTimeout(timer);
            timer = setTimeout(function () {
                hide();
                var app = btn.getAttribute('data-app');
                var wins = [].slice.call(root.document.querySelectorAll('.window')).filter(function (w) { return w.dataset.app === app || w.getAttribute('data-app') === app; });
                var title = wins.length ? ((wins[0].querySelector('.window-title') || {}).textContent || app) : (btn.textContent || app);
                card = root.document.createElement('div'); card.className = 'as-tb-preview'; card.setAttribute('role', 'tooltip');
                var t = root.document.createElement('strong'); t.textContent = String(title).trim().slice(0, 60);
                var s = root.document.createElement('span'); s.textContent = wins.length > 1 ? wins.length + ' ×' : (wins[0] && wins[0].classList.contains('minimized') ? '—' : '');
                card.appendChild(t); if (s.textContent) card.appendChild(s);
                root.document.body.appendChild(card);
                var r = btn.getBoundingClientRect();
                card.style.left = Math.max(8, Math.min(root.innerWidth - 220, r.left + r.width / 2 - 100)) + 'px';
                card.style.top = Math.max(8, r.top - card.offsetHeight - 10) + 'px';
            }, 250);
        });
        root.document.addEventListener('mouseout', function (e) { if (e.target && e.target.closest && e.target.closest('.taskbar-app')) hide(); });
        root.document.addEventListener('mousedown', hide, true);
    }

    function installPin() {
        if (installed.pin || !pref('windows', 'alwaysOnTop', false) || !root.document) return;
        installed.pin = true;
        root.document.addEventListener('keydown', function (e) {
            if (!(e.ctrlKey && e.altKey) || e.key.toLowerCase() !== 't' || e.repeat) return;
            var w = root.document.querySelector('.window.focused') || root.document.querySelector('.window.active');
            if (!w) return;
            e.preventDefault();
            if (w.dataset.alwaysTop === 'true') delete w.dataset.alwaysTop;
            else { w.dataset.alwaysTop = 'true'; var z = 10; [].forEach.call(root.document.querySelectorAll('.window'), function (x) { z = Math.max(z, parseInt(x.style.zIndex) || 10); }); w.style.zIndex = z + 2; }
        });
    }

    function applyWallpaperOnce() {
        try {
            var o = core().readNs('desktop');
            if (!o.wallpaperPending || ['cover', 'contain', 'center'].indexOf(o.wallpaperMode) < 0) return false;
            if (typeof root.applyWallpaperFit === 'function') root.applyWallpaperFit(o.wallpaperMode, true);
            delete o.wallpaperPending; core().writeNs('desktop', o);
            return true;
        } catch (e) { return false; }
    }

    function init() { installFullscreen(); installPreview(); installPin(); }
    function afterDesktop() { init(); return applyWallpaperOnce(); }
    root.ASExtras = { init: init, afterDesktop: afterDesktop };
    if (root.document) { if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init); else init(); }
    if (typeof module !== 'undefined' && module.exports) module.exports = root.ASExtras;
})(typeof window !== 'undefined' ? window : globalThis);
