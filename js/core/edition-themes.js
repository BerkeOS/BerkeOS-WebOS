(function () {
    'use strict';
    const THEMES = {
        Christmas: { accent: '#d92d2d', cursor: 'builtin:ed-christmas', live: 'snow', wallpaper: 'https://t.tutu.to/img/wK1L' },
        Forest: { accent: '#f59e42', cursor: 'builtin:ed-forest', live: 'fireflies', wallpaper: 'https://t.tutu.to/img/s26m' },
        Sakura: { accent: '#ff5fa8', cursor: 'builtin:ed-sakura', live: 'sakura', wallpaper: 'https://t.tutu.to/img/rGye' },
        Halloween: { accent: '#a855f7', cursor: 'builtin:ed-halloween', live: 'bats', wallpaper: 'https://t.tutu.to/img/D1Ow' },
        Ember: { accent: '#ff4a1c', cursor: 'builtin:ed-ember', live: 'embers', wallpaper: 'https://t.tutu.to/img/eE1E' }
    };
    function current() { try { return THEMES[localStorage.getItem('berkeos_edition')] || null; } catch (e) { return null; } }
    function applyLook() {
        const th = current(); if (!th) return;
        document.documentElement.style.setProperty('--accent-color', th.accent);
    }

    const LOCAL_WP = 'assets/wallpapers/berkeos-gece.webp';
    const HOME_WP = 'https://t.tutu.to/img/FR7I';
    function showLocalFallback() {
        try {
            const bg = document.getElementById('bg-container');
            if (bg) { bg.style.background = 'none'; bg.style.backgroundImage = 'url("' + LOCAL_WP + '")'; }
            const lg = document.getElementById('bf-login-bg');
            if (lg) { lg.style.backgroundImage = 'url("' + LOCAL_WP + '")'; lg.classList.add('bf-login-bg-visible'); }
        } catch (e) { }
    }
    function guardWallpaper(url) {
        if (!url || !/^https?:/i.test(url)) return;
        if (navigator.onLine === false) { showLocalFallback(); return; }
        let done = false; const im = new Image();
        im.onload = () => { done = true; };
        im.onerror = () => { done = true; showLocalFallback(); };
        setTimeout(() => { if (!done) { done = true; showLocalFallback(); } }, 8000);
        im.src = url;
    }
    function onSetup(edition) {
        const th = THEMES[edition]; if (!th) return;
        try { if (window.CursorPacks) CursorPacks.use(th.cursor); } catch (e) { }
        try {
            if (localStorage.getItem(wpKey('wallpaper_solid'))) throw 0;
            const wp = th.wallpaper || LOCAL_WP;
            localStorage.setItem(wpKey('wallpaper_url'), wp); localStorage.removeItem(wpKey('wallpaper_solid'));
            if (typeof applyWallpaperImage === 'function') applyWallpaperImage(wp, false);
            guardWallpaper(th.wallpaper);
        } catch (e) { }
        try {
            if (!localStorage.getItem(wpKey('wallpaper_solid')) && localStorage.getItem('berkeos_power_mode') !== 'saver' && (localStorage.getItem(wpKey('wallpaper_mode')) || 'off') === 'off') {
                localStorage.setItem(wpKey('wallpaper_mode'), th.live);
                localStorage.setItem(wpKey('lw_hidebg'), 'off');
            }
        } catch (e) { }
        applyLook();
    }
    function guardStored() {
        try {
            const u = localStorage.getItem(wpKey('wallpaper_url'));
            const known = [HOME_WP].concat(Object.keys(THEMES).map(k => THEMES[k].wallpaper));
            if (u && known.indexOf(u) >= 0) guardWallpaper(u);
        } catch (e) { }
    }
    function boot() { guardStored(); applyLook(); setTimeout(applyLook, 2500); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
    window.EditionThemes = { THEMES: THEMES, apply: applyLook, onSetup: onSetup };
})();
