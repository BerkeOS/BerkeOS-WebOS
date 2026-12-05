
(function () {
    'use strict';
    const CLS = 'app-fs';
    let curWin = null;
    let obs = null;

    const st = document.createElement('style');
    st.textContent = `
    .window.${CLS} {
        position: fixed !important; left: 0 !important; top: 0 !important;
        width: 100vw !important; height: 100vh !important; height: 100dvh !important;
        max-width: none !important; max-height: none !important; min-width: 0 !important;
        border-radius: 0 !important; border: 0 !important; box-shadow: none !important;
        transform: none !important; animation: none !important; margin: 0 !important;
    }
    .window.${CLS} .window-header { display: none !important; }
    .window.${CLS} .resize-handle { display: none !important; }
    .window.${CLS} .window-body { flex: 1 1 auto; height: 100% !important; max-height: none !important; margin: 0 !important; padding: 0 !important; }
    .window.${CLS} { padding: 0 !important; }
    #app-fs-exit-zone {
        position: fixed; top: 0; left: 50%; width: 220px; height: 16px; margin-left: -110px;
        z-index: 2147483647; display: none; justify-content: center; align-items: flex-start;
        pointer-events: auto;
    }
    #app-fs-exit-zone.on { display: flex; }
    #app-fs-exit-zone button {
        transform: translateY(-120%); transition: transform .18s ease, opacity .18s ease; opacity: 0;
        margin-top: 6px; padding: 7px 16px; border: 1px solid rgba(255,255,255,.25); border-radius: 999px;
        background: rgba(20,20,26,.82); color: #fff; font: 600 12.5px system-ui, sans-serif; cursor: pointer;
        backdrop-filter: blur(10px); white-space: nowrap;
    }
    #app-fs-exit-zone:hover button, #app-fs-exit-zone.show button { transform: translateY(0); opacity: 1; }
    /* Tam ekranda pencere kapsayıcısı 2147483000 z-index'te; sağ tık menüleri / diyaloglar altında kalmasın */
    html.app-fullscreen :is(#context-menu,
        #explorer-context-menu,
        #lite-ai-submenu,
        #ai-ctx-menu,
        .app-ctx-menu,
        #app-context-menu,
        #apple-dock-menu,
        #b2-addmenu,
        #bw-menu,
        .bw-menu,
        .bc-menu,
        #mb-menus,
        #brightness-popup,
        .lite-modal-ov,
        #cmdpal-ov,
        #qa-panel,
        #vk-panel,
        #openwith-modal,
        #fileversion-modal,
        #airdrop-modal,
        #berkecloud-modal,
        #userbridge-modal,
        #pkg-install-modal,
        #pm-editor-overlay,
        #media-viewer-overlay,
        #disk-cleanup-overlay,
        #l5-pl-toast,
        #l7-gamebar,
        #l7-qn,
        .ad-box-overlay,
        .notification,
        #notification-center) { z-index: 2147483500 !important; }
    `;
    document.head.appendChild(st);

    let zone = null;
    function ensureZone() {
        if (zone) return zone;
        zone = document.createElement('div');
        zone.id = 'app-fs-exit-zone';
        zone.innerHTML = '<button type="button"></button>';
        zone.addEventListener('click', function (e) {
            if (e.target.closest('button') && zone.classList.contains('show') || zone.matches(':hover')) { leave(); return; }
            zone.classList.add('show');
            setTimeout(() => zone.classList.remove('show'), 3000);
        });
        document.body.appendChild(zone);
        return zone;
    }

    function toast(msg) {
        try { if (window.LiteUI && LiteUI.notify) LiteUI.notify('🖥️', msg, '🖥️', true); } catch (e) {  }
    }

    function isFs() { return !!(curWin && curWin.isConnected && curWin.classList.contains(CLS)); }

    function topWindow() {
        let best = null, bz = -Infinity;
        document.querySelectorAll('#window-container .window.active:not(.minimized)').forEach(w => {
            if (w.style.display === 'none') return;
            const z = parseInt(w.style.zIndex) || 10;
            if (z >= bz) { bz = z; best = w; }
        });
        return best;
    }

    function container() { return document.getElementById('window-container'); }

    function watch() {
        if (obs) obs.disconnect();
        const c = container();
        if (!c) return;
        obs = new MutationObserver(function () {
            if (!curWin) return;
            if (!curWin.isConnected || curWin.classList.contains('minimized') || curWin.classList.contains('closing')) { leave(); return; }
            const myZ = parseInt(curWin.style.zIndex) || 10;
            const others = c.querySelectorAll('.window.active:not(.minimized)');
            for (const w of others) {
                if (w !== curWin && (parseInt(w.style.zIndex) || 10) > myZ) { leave(); return; }
            }
        });
        obs.observe(c, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    }

    function enter(win) {
        win = win || topWindow();
        if (!win) { toast(tl('l.fullscreen_hotkey.no_open_app_to_make_fullscreen')); return; }
        if (isFs() && curWin !== win) leave();
        curWin = win;
        win.classList.add(CLS);
        const c = container();
        if (c) { c.dataset.prevZ = c.style.zIndex || ''; c.style.zIndex = '2147483000'; }
        const z = ensureZone();
        z.querySelector('button').textContent = '⤢ ' + tl('l.fullscreen_hotkey.exit_fullscreen');
        z.classList.add('on');
        document.documentElement.classList.add('app-fullscreen');
        document.body.dataset.appFs = '1';
        try { win.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('resize')); } catch (e) {  }
        try { win.focus(); } catch (e) {  }
        watch();
        toast(tl('l.fullscreen_hotkey.fullscreen_press_alt_enter_to_exit'));
    }

    function leave() {
        if (obs) { obs.disconnect(); obs = null; }
        const w = curWin; curWin = null;
        if (w) {
            w.style.animation = 'none';
            w.style.opacity = '1';
            w.classList.remove(CLS);
        }
        const c = container();
        if (c) { c.style.zIndex = c.dataset.prevZ !== undefined && c.dataset.prevZ !== '' ? c.dataset.prevZ : '10'; delete c.dataset.prevZ; }
        if (zone) { zone.classList.remove('on', 'show'); }
        document.documentElement.classList.remove('app-fullscreen');
        delete document.body.dataset.appFs;
        try {
            if (w && w.isConnected) {
                if (w.dataset.maximized === 'true' && typeof window.applyMaximizedGeometry === 'function') window.applyMaximizedGeometry(w);
                window.dispatchEvent(new Event('resize'));
            }
        } catch (e) {  }
    }

    function toggle() { if (isFs()) leave(); else enter(); }

    function toggleBrowser() {
        const d = document;
        if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
        const el = d.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) { try { Promise.resolve(req.call(el, { navigationUI: 'hide' })).catch(() => toast('Tam ekran engellendi (tarayıcı izin vermedi).')); } catch (e) {  } }
    }

    window.addEventListener('keydown', function (e) {
        const k = e.key;
        const altEnter = e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && k === 'Enter';
        const ctrlAltF = e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (k === 'f' || k === 'F');
        if (!altEnter && !ctrlAltF) return;
        if (altEnter && !ctrlAltF && window.ShortcutManager && ShortcutManager.isRebound('fullscreen')) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        toggle();
    }, true);

    window.BerkeFullscreen = { toggle: toggle, enter: enter, leave: leave, isFullscreen: isFs, toggleBrowser: toggleBrowser };
})();
