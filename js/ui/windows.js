
let wobblyEnabled = localStorage.getItem('berkeos_wobbly_enabled') !== 'false';
let wobbleJankStrikes = 0;
const WOBBLE_JANK_LIMIT = 3;

const WOBBLE_DEFAULTS = { strength: 50, maxAngle: 15, duration: 500, easing: 'bouncy' };
const WOBBLE_EASINGS = {
    bouncy: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    smooth: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
    elastic: 'cubic-bezier(0.34, 1.9, 0.64, 1)'
};
const WOBBLE_LIMITS = { strength: [5, 150], maxAngle: [2, 45], duration: [150, 1500] };
const WOBBLE_CFG_KEY = 'berkeos_wobbly_cfg';
function sanitizeWobbleCfg(c) {
    const o = Object.assign({}, WOBBLE_DEFAULTS);
    if (c && typeof c === 'object') {
        Object.keys(WOBBLE_LIMITS).forEach(k => {
            const n = Number(c[k]);
            if (Number.isFinite(n)) o[k] = Math.round(Math.max(WOBBLE_LIMITS[k][0], Math.min(WOBBLE_LIMITS[k][1], n)));
        });
        if (WOBBLE_EASINGS[c.easing]) o.easing = c.easing;
    }
    return o;
}
let wobbleCfg = (function () {
    try { return sanitizeWobbleCfg(JSON.parse(localStorage.getItem(WOBBLE_CFG_KEY) || 'null')); } catch (e) { return Object.assign({}, WOBBLE_DEFAULTS); }
})();
window.WobbleCfg = {
    defaults: WOBBLE_DEFAULTS, limits: WOBBLE_LIMITS, easings: Object.keys(WOBBLE_EASINGS),
    get: () => Object.assign({}, wobbleCfg),
    set: (patch) => { wobbleCfg = sanitizeWobbleCfg(Object.assign({}, wobbleCfg, patch)); try { localStorage.setItem(WOBBLE_CFG_KEY, JSON.stringify(wobbleCfg)); } catch (e) {} return Object.assign({}, wobbleCfg); },
    reset: () => { wobbleCfg = Object.assign({}, WOBBLE_DEFAULTS); try { localStorage.removeItem(WOBBLE_CFG_KEY); } catch (e) {} return Object.assign({}, wobbleCfg); },
    preview: function (el) {
        if (!el) return;
        const a = wobbleCfg.maxAngle;
        el.style.transition = 'none';
        el.style.transform = `skew(${a}deg, ${a * 0.35}deg)`;
        void el.offsetWidth;
        el.style.transition = `transform ${wobbleCfg.duration}ms ${WOBBLE_EASINGS[wobbleCfg.easing]}`;
        el.style.transform = 'skew(0deg, 0deg)';
    }
};

function applyWobble(win, deltaX, deltaY) {
    if (!wobblyEnabled) return;

    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return;

    const maxA = wobbleCfg.maxAngle;
    const skewX = Math.max(-maxA, Math.min(maxA, deltaX * 0.5));
    const skewY = Math.max(-maxA, Math.min(maxA, deltaY * 0.5));
    if (!Number.isFinite(skewX) || !Number.isFinite(skewY)) return;

    win.style.willChange = 'transform';
    win.style.transform = `skew(${skewX}deg, ${skewY}deg)`;
}

function resetWobble(win) {
    if (win._wobbleResetTimer) { clearTimeout(win._wobbleResetTimer); win._wobbleResetTimer = null; }

    win.style.transition = `transform ${wobbleCfg.duration}ms ${WOBBLE_EASINGS[wobbleCfg.easing]}`;
    win.style.transform = 'skew(0deg, 0deg)';

    win._wobbleResetTimer = setTimeout(() => {
        win._wobbleResetTimer = null;
        win.style.willChange = 'auto';
        win.style.transition = 'all 0.3s ease';
    }, wobbleCfg.duration + 50);
}

function reportWobbleJank(win) {
    win.style.transform = 'none';
    win.style.willChange = 'auto';
    wobbleJankStrikes++;
    if (wobbleJankStrikes >= WOBBLE_JANK_LIMIT && wobblyEnabled) {
        wobblyEnabled = false;
        localStorage.setItem('berkeos_wobbly_enabled', 'false');
        console.warn('Jelly Windows: tekrarlayan performans sorunu tespit edildi, efekt otomatik kapatıldı.');
        if (typeof showNotification === 'function') {
            showNotification('🍮 Jelly Windows', t('advsettings.wobbly_auto_disabled', 'Performans sorunları nedeniyle Jöle Pencere efekti otomatik olarak kapatıldı. Ayarlar\'dan tekrar açabilirsin.'), '🍮');
        }
    }
}

        const _lazyScripts = {};
        function loadLazyScript(src) {
            if (_lazyScripts[src]) return _lazyScripts[src];
            _lazyScripts[src] = new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = () => resolve();
                s.onerror = () => { delete _lazyScripts[src]; reject(new Error('lazy load failed: ' + src)); };
                document.head.appendChild(s);
            });
            return _lazyScripts[src];
        }

        const APP_ALIASES = {
            'wallpaper-editor': ['settings', 'pers-wall'], 'theme-creator': ['settings', 'pers-theme'],
            'privacycenter': ['settings', 'security'], 'devicecenter': ['settings', 'adv-device'],
            'personalization': ['settings', 'pers-center'], 'lite3settings': ['settings', 'pers-shortcuts'],
            'netdiag': ['settings', 'sys-net'], 'repairassistant': ['settings', 'sys-repair'], 'diskcleanup': ['settings', 'sys-disk'],
            'worldclock': ['weather', 'clock'], 'whiteboard': ['paint', 'whiteboard'], 'berkedos': ['berkeretro', 'dos'],
            'livepreview': ['codeeditor', 'preview'], 'devtools': ['codeeditor', 'devtools'], 'sandbox': ['codeeditor', 'sandbox'],
            'airdrop': ['berkepublish', 'drop']
        };
        function openApp(appId, bypassAdvancedLock) {
            const _viaDevTool = ['livepreview', 'devtools', 'sandbox'].includes(appId);
            if (APP_ALIASES[appId]) {
                window.__pendingTab = APP_ALIASES[appId][1]; appId = APP_ALIASES[appId][0];
                const _ex = document.querySelector('#window-container .window[data-app="' + appId + '"]');
                if (_ex) {
                    const tab = window.__pendingTab; window.__pendingTab = null;
                    if (appId === 'settings' && typeof window.openSettingsTarget === 'function') window.openSettingsTarget(tab);
                    else if (typeof LiteTabs !== 'undefined' && LiteTabs._inst[appId]) LiteTabs._inst[appId].select(tab);
                }
            }
            if (!bypassAdvancedLock && !_viaDevTool && typeof ADVANCED_ONLY_APPS !== 'undefined' && ADVANCED_ONLY_APPS.includes(appId) && !isAdvancedMode()) {
                showNotification(
                    t('mode.locked_title', '🔒 Advanced Mode Gerekli'),
                    t('mode.locked_desc', 'Bu araç EZ Mode\'da kilitli. Yeniden Başlat → DEL/F2 (BIOS) → F7 (Advanced Mode) → F10 (Kaydet ve Boot).', {appId}),
                    '🔒'
                );
                return;
            }

            const container = document.getElementById('window-container');
            const existing = container.querySelector(`.window[data-app="${appId}"]`);
            if (existing) {
                const owner = VirtualDesktops.ownerOf(appId);
                if (owner !== VirtualDesktops.activeId) {
                    if (VirtualDesktops.openPolicy() === 'switch') VirtualDesktops.switchTo(owner);
                    else VirtualDesktops.moveApp(appId, VirtualDesktops.activeId);
                }
                existing.classList.remove('closing');
                existing.style.animation = 'none';
                existing.style.opacity = '1';
                existing.style.transform = 'scale(1)';
                existing.style.pointerEvents = 'auto';
                existing.style.display = 'flex';
                existing.classList.add('active');
                existing._vdWasVisible = false;
                if (existing.classList.contains('minimized')) {
                    existing.classList.remove('minimized');
                }
                void existing.offsetWidth;
                bringToFront(existing);
                updateDock();
                return;
            }

            const app = BerkeDW.apps.find(a => a.id === appId);
            if (!app) {
                showNotification(t('common.error', '❌ Hata'), t('windows.app_not_found', null, {appId}), '❌');
                return;
            }

            if (appId === 'recyclebin') { if (typeof openRecycleBin === 'function') openRecycleBin(); return; }
            if (appId === 'airdrop') { if (typeof AirDrop !== 'undefined') AirDrop.open(); return; }
            if (appId === 'diskcleanup') { if (typeof openDiskCleanupWizard === 'function') openDiskCleanupWizard(); return; }

            const savedSize = localStorage.getItem(`berkeos_win_${appId}`);
            let width = 700,
                height = 500,
                left = 100,
                top = 100;
            if (savedSize) {
                try {
                    const data = JSON.parse(savedSize);
                    width = data.width || 700;
                    height = data.height || 500;
                    left = data.left || 100;
                    top = data.top || 100;
                } catch (e) {}
            } else {
                const openCount = container.querySelectorAll('.window').length;
                const STEP = 32;
                const MAX_STEPS = Math.max(1, Math.floor((window.innerHeight - 400) / STEP));
                const step = openCount % MAX_STEPS;
                left = 80 + step * STEP;
                top = 70 + step * STEP;
                const GAME_SIZES = { guvercin: [1100, 700], anka: [1100, 700], lodos: [1100, 700], vurgun: [1100, 700], kaportaball: [1100, 700], fener: [1100, 700], berkeflash: [900, 640], web_wikipedia: [1100, 720], web_hackernews: [1100, 720], web_archive: [1100, 720], web_gutenberg: [1100, 720], web_osm: [1100, 720], web_mdn: [1100, 720], web_commons: [1100, 720], web_ddg: [1100, 720], web_openlibrary: [1100, 720], web_imgur: [1100, 720], web_reddit: [1100, 720], web_twitch: [1100, 720], web_pinterest: [1100, 720], web_soundcloud: [1100, 720], web_youtube: [1100, 720], web_spotify: [1100, 720], web_github: [1100, 720], gamearchive: [1020, 700], berkecraft: [1100, 700], vektor: [1180, 740], neonstorm: [920, 660], neonkapan: [640, 780], reversi: [560, 650], tombala: [640, 680], wordle: [560, 660], tetris: [640, 720], snake: [800, 680], sudoku: [860, 700], yapboz: [1120, 740], tycoon: [1000, 700], berkeoyun: [1060, 700], dw: [1060, 700], settings: [1180, 740], berkesky: [1040, 720] };
                if (GAME_SIZES[appId]) { width = GAME_SIZES[appId][0]; height = GAME_SIZES[appId][1]; }
            }

            const win = document.createElement('div');
            win.className = 'window active';
            win.dataset.app = appId;
            win.style.width = Math.min(width, window.innerWidth - 40) + 'px';
            win.style.height = Math.min(height, window.innerHeight - 120) + 'px';
            win.style.left = Math.max(0, Math.min(left, window.innerWidth - 400, window.innerWidth - Math.min(width, window.innerWidth - 40) - 8)) + 'px';
            win.style.top = Math.max(Math.min(top, window.innerHeight - 300), ((typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0) + 6) + 'px';
            win.style.pointerEvents = 'auto';
            win.style.opacity = '0';
            win.style.transform = 'scale(0.9)';


            win.innerHTML = `
                <div class="window-header">
                    <div class="window-title">
                        <span class="win-icon">${appIconHtml(appId, app.icon, 16)}</span>
                        <span class="win-title-text">${app.name}</span>
                    </div>
                    <div class="window-controls">
                        <button class="btn-minimize" title="${t('window.minimize', 'Küçült')}">─</button>
                        <button class="btn-maximize" title="${t('window.maximize', 'Tam Ekran')}">□</button>
                        <button class="btn-close" title="${t('window.close', 'Kapat')}">✕</button>
                    </div>
                </div>
                <div class="window-body" id="win-body-${appId}">
                    ${getAppContent(appId)}
                </div>
                <div class="resize-handle resize-n"></div>
                <div class="resize-handle resize-s"></div>
                <div class="resize-handle resize-e"></div>
                <div class="resize-handle resize-w"></div>
                <div class="resize-handle resize-ne"></div>
                <div class="resize-handle resize-nw"></div>
                <div class="resize-handle resize-se"></div>
                <div class="resize-handle resize-sw"></div>
            `;

            container.appendChild(win);
            bringToFront(win);
            VirtualDesktops.registerWindow(appId);

            requestAnimationFrame(() => {
                win.style.animation = 'windowOpen 0.25s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
                win.style.opacity = '1';
                win.style.transform = 'scale(1)';
            });

            setTimeout(() => {
                setupWindowDrag(win);
                setupWindowResize(win);

                const closeBtn = win.querySelector('.btn-close');
                const minBtn = win.querySelector('.btn-minimize');
                const maxBtn = win.querySelector('.btn-maximize');

                if (closeBtn) closeBtn.addEventListener('click', () => closeWindow(win));
                if (minBtn) minBtn.addEventListener('click', () => minimizeWindow(win));
                if (maxBtn) maxBtn.addEventListener('click', () => maximizeWindow(win));

                const hdr = win.querySelector('.window-header');
                if (hdr) hdr.addEventListener('dblclick', (e) => {
                    if (e.target.closest('.window-controls, .st-hdr-search')) return;
                    e.preventDefault();
                    maximizeWindow(win);
                });

                setupAppContent(appId, win);
            }, 50);

            addToTaskbar(appId, app);
            updateDock();

            if (appId !== 'terminal') {
                showNotification(t('windows.opened_title', '🚀 Açıldı'), t('windows.app_started', null, {name: app.name}), app.icon, true);
            }

            const saveSize = () => {
                if (win.style.display !== 'none') {
                    localStorage.setItem(`berkeos_win_${appId}`, JSON.stringify({
                        width: win.offsetWidth,
                        height: win.offsetHeight,
                        left: parseInt(win.style.left) || 100,
                        top: parseInt(win.style.top) || 100
                    }));
                }
            };

            const observer = new MutationObserver(() => {
                if (win.style.display === 'none') {
                    saveSize();
                    observer.disconnect();
                }
            });
            observer.observe(win, { attributes: true, attributeFilter: ['style'] });

            win._saveSize = saveSize;
        }

        function teardownAppContent(appId) {
            if (typeof LiteApps !== 'undefined') LiteApps.teardown(appId);
            switch (appId) {
                case 'camera':
                    if (typeof CameraApp !== 'undefined' && CameraApp.stream) {
                        try { cameraStop(); } catch (e) {}
                    }
                    break;
                case 'screenrecorder':
                    if (typeof ScreenRecorderApp !== 'undefined' && ScreenRecorderApp.stream) {
                        try { screenRecStop(); } catch (e) {}
                    }
                    break;
                case 'clock':
                    if (typeof ClockApp !== 'undefined') {
                        if (ClockApp.timerInterval) { clearInterval(ClockApp.timerInterval); }
                        if (ClockApp.swInterval) { clearInterval(ClockApp.swInterval); }
                    }
                    break;
                case 'frutiger':
                    if (typeof frutigerTeardown === 'function') frutigerTeardown();
                    break;
                case 'game2048':
                    if (typeof game2048Teardown === 'function') game2048Teardown();
                    break;
                case 'codeeditor':
                    if (typeof codeEditorDestroyView === 'function') codeEditorDestroyView();
                    break;
            }
        }

        function closeWindow(win) {
            if (!win) return;
            const appId = win.dataset.app;

            if (win._saveSize) win._saveSize();

            if (win._dragCleanup) { win._dragCleanup(); win._dragCleanup = null; }

            if (win._livePreviewCleanup) { win._livePreviewCleanup(); win._livePreviewCleanup = null; }

            teardownAppContent(appId);

            win.classList.add('closing');
            let closeMs = 300;
            try { closeMs = (typeof CloseAnim !== 'undefined') ? CloseAnim.play(win) : (win.style.animation = 'windowClose 0.3s ease forwards', 300); }
            catch (e) { win.style.animation = 'windowClose 0.3s ease forwards'; closeMs = 300; }

            setTimeout(() => {
                const tb = document.querySelector(`.taskbar-app[data-app="${appId}"]`);
                if (tb) tb.remove();
                delete VirtualDesktops.windowDesktopMap[appId];

                win.remove();

                updateDock();

                const app = BerkeDW.apps.find(a => a.id === appId);
                showNotification(t('windows.closed_title', '⏹️ Kapatıldı'), t('windows.app_closed', null, {name: app?.name || appId}), '⏹️', true);
            }, closeMs);
        }

        function isWindowSnapped(win) {
            if (win.dataset.maximized === 'true') return true;
            const z = win.dataset.snapZone;
            if (!z) return false;
            const r = getSnapRect(z);
            if (!r) { delete win.dataset.snapZone; return false; }
            const wr = win.getBoundingClientRect();
            const same = Math.abs(wr.width - r.width) < 4 && Math.abs(wr.height - r.height) < 4 &&
                         Math.abs(wr.left - r.left) < 4 && Math.abs(wr.top - r.top) < 4;
            if (!same) delete win.dataset.snapZone;
            return same;
        }

        function restoreWindowFromSnap(win) {
            if (win.dataset.maximized === 'true') {
                maximizeWindow(win);
            } else if (win.dataset.snapZone) {
                const w = parseFloat(win.dataset.snapPrevW), h = parseFloat(win.dataset.snapPrevH);
                if (w > 0 && h > 0) { win.style.width = w + 'px'; win.style.height = h + 'px'; }
                delete win.dataset.snapZone;
            }
        }

        function setupWindowDrag(win) {
            const header = win.querySelector('.window-header');
            if (!header) return;

            let isDragging = false;
            let offsetX, offsetY;
            let pendingSnap = null;
            let restorePending = false;
            let dragStartPt = null;
            let previewZone = null;
            const snapPreview = getSnapPreviewEl();

            let lastX = 0, lastY = 0;
            let lastMoveTime = 0;
            let wobbleDisabledThisDrag = false;
            let firstMoveOfDrag = true;

            const JANK_THRESHOLD_MS = 250;

            function pointFromEvent(e) {
                if (e.touches && e.touches.length) {
                    return { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }
                if (e.changedTouches && e.changedTouches.length) {
                    return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
                }
                return { x: e.clientX, y: e.clientY };
            }


            function onDragStart(e) {
                if (e.target.closest('.window-controls, .st-hdr-search')) return;
                if (e.touches && e.touches.length > 1) return;

                isDragging = true;
                const p = pointFromEvent(e);
                const rect = win.getBoundingClientRect();
                offsetX = p.x - rect.left;
                offsetY = p.y - rect.top;
                lastX = p.x;
                lastY = p.y;

                dragStartPt = p;
                restorePending = isWindowSnapped(win);
                previewZone = null;
                pendingSnap = null;

                if (win._wobbleResetTimer) { clearTimeout(win._wobbleResetTimer); win._wobbleResetTimer = null; }

                win.style.cursor = 'grabbing';
                win.style.transition = 'none';
                bringToFront(win);

                win.style.transition = 'none';
                win.style.transform = 'none';
                wobbleDisabledThisDrag = false;
                firstMoveOfDrag = true;
                lastMoveTime = performance.now();
            }

            function onDragMove(e) {
                if (!isDragging) return;
                if (e.type === 'touchmove') e.preventDefault();

                const p = pointFromEvent(e);

                const now = performance.now();
                const dt = now - lastMoveTime;
                lastMoveTime = now;
                if (dt > JANK_THRESHOLD_MS && !firstMoveOfDrag) {
                    wobbleDisabledThisDrag = true;
                    reportWobbleJank(win);
                }
                firstMoveOfDrag = false;

                const deltaX = p.x - lastX;
                const deltaY = p.y - lastY;
                lastX = p.x;
                lastY = p.y;

                if (!wobbleDisabledThisDrag) {
                    const jelly = wobbleCfg.strength * 0.003;
                    applyWobble(win, deltaX * jelly * 10, deltaY * jelly * 10);
                }

                if (restorePending) {
                    if (Math.hypot(p.x - dragStartPt.x, p.y - dragStartPt.y) < 6) return;
                    restorePending = false;
                    const oldW = win.getBoundingClientRect().width || 1;
                    const ratio = Math.max(0, Math.min(1, offsetX / oldW));
                    restoreWindowFromSnap(win);
                    const newW = win.getBoundingClientRect().width;
                    offsetX = ratio * newW;
                    offsetY = Math.min(offsetY, 24);
                }

                let x = p.x - offsetX;
                let y = p.y - offsetY;

                const _ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
                const _keep = Math.min(40, win.offsetWidth);
                const _minX = _ins.left > 0 ? _ins.left : -(win.offsetWidth - _keep);
                const _maxX = _ins.right > 0 ? window.innerWidth - _ins.right - win.offsetWidth : window.innerWidth - _keep;
                x = Math.max(_minX, Math.min(x, Math.max(_minX, _maxX)));
                const _tbTop = document.documentElement.classList.contains('as-tb-top');
                y = Math.max((_tbTop ? 48 : 0) + ((typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0), Math.min(y, _tbTop ? (window.innerHeight - win.offsetHeight - 10) : (window.innerHeight - 12)));

                win.style.left = x + 'px';
                win.style.top = y + 'px';

                const cornerT = 60;
                const snapEdge = (typeof BootCore !== 'undefined' && BootCore.snapEdge) ? BootCore.snapEdge() : 6;
                let zone = null;
                if (snapEdge < 0) {
                    zone = null;
                } else if (p.y <= snapEdge) {
                    if (p.x <= cornerT) zone = 'tl';
                    else if (p.x >= window.innerWidth - cornerT) zone = 'tr';
                    else zone = 'maximize';
                } else if (p.y >= window.innerHeight - 64) {
                    if (p.x <= cornerT) zone = 'bl';
                    else if (p.x >= window.innerWidth - cornerT) zone = 'br';
                } else if (p.x <= snapEdge) {
                    zone = 'left';
                } else if (p.x >= window.innerWidth - snapEdge) {
                    zone = 'right';
                }

                if (snapEdge >= 0 && window.SnapLayouts) {
                    const hz = SnapLayouts.track(p);
                    if (hz) zone = hz;
                }

                pendingSnap = zone;
                if (zone) {
                    const r0 = getSnapRect(zone);
                    const r = { left: r0.left + 5, top: r0.top + 5, width: r0.width - 10, height: r0.height - 10 };
                    if (previewZone === null) {
                        const wr = win.getBoundingClientRect();
                        snapPreview.style.transition = 'none';
                        snapPreview.style.left = wr.left + 'px';
                        snapPreview.style.top = wr.top + 'px';
                        snapPreview.style.width = wr.width + 'px';
                        snapPreview.style.height = wr.height + 'px';
                        snapPreview.style.opacity = '0.4';
                        snapPreview.style.display = 'block';
                        void snapPreview.offsetWidth;
                        snapPreview.style.transition = 'all 0.18s ease-out';
                    }
                    snapPreview.style.opacity = '1';
                    snapPreview.style.left = r.left + 'px';
                    snapPreview.style.top = r.top + 'px';
                    snapPreview.style.width = r.width + 'px';
                    snapPreview.style.height = r.height + 'px';
                    previewZone = zone;
                } else {
                    snapPreview.style.display = 'none';
                    previewZone = null;
                }
            }

            function onDragEnd() {
                if (isDragging) {
                    isDragging = false;
                    win.style.cursor = 'default';

                    resetWobble(win);

                    try {
                        if (!document.documentElement.classList.contains('as-tb-top') && win.dataset.maximized !== 'true') {
                            const hb = (header && header.offsetHeight) || 36;
                            const maxTop = window.innerHeight - 60 - hb - 8;
                            const curTop = parseFloat(win.style.top) || 0;
                            if (curTop > maxTop) {
                                win.style.transition = 'top 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
                                win.style.top = maxTop + 'px';
                                setTimeout(() => { if (win.style.transition.indexOf('top 0.3s') === 0) win.style.transition = ''; }, 340);
                            }
                        }
                    } catch (e) {}

                    try {
                        if (!pendingSnap && win.dataset.maximized !== 'true') {
                            const _i = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
                            const ww = win.offsetWidth, maxOut = Math.max(0, ww - Math.min(ww, Math.max(120, Math.round(ww * 0.25))));
                            const curL = parseFloat(win.style.left) || 0;
                            let newL = curL;
                            if (curL < -maxOut && !_i.left) newL = -maxOut;
                            else if (curL + ww > window.innerWidth + maxOut && !_i.right) newL = window.innerWidth + maxOut - ww;
                            if (newL !== curL) {
                                win.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
                                win.style.left = newL + 'px';
                                setTimeout(() => { if (win.style.transition.indexOf('left 0.3s') === 0) win.style.transition = ''; }, 340);
                            }
                        }
                    } catch (e) {}

                    snapPreview.style.display = 'none';
                    previewZone = null;
                    if (window.SnapLayouts) SnapLayouts.hide();
                    if (pendingSnap) {
                        win.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
                        if (pendingSnap === 'maximize') {
                            if (win.dataset.maximized !== 'true') maximizeWindow(win);
                        } else {
                            if (!isWindowSnapped(win)) {
                                const wr = win.getBoundingClientRect();
                                win.dataset.snapPrevW = wr.width;
                                win.dataset.snapPrevH = wr.height;
                            }
                            const r = getSnapRect(pendingSnap);
                            win.dataset.snapZone = pendingSnap;
                            win.style.left = r.left + 'px';
                            win.style.top = r.top + 'px';
                            win.style.width = r.width + 'px';
                            win.style.height = r.height + 'px';
                        }
                        setTimeout(() => {
                            win.style.transition = 'none';
                        }, 400);
                        if (pendingSnap !== 'maximize' && window.SnapLayouts) {
                            const _z = pendingSnap;
                            setTimeout(() => { if (win.dataset.snapZone === _z) SnapLayouts.assist(win, _z); }, 450);
                        }
                    } else {
                        win.style.transition = 'all 0.3s ease';
                    }
                }
            }

            header.addEventListener('mousedown', onDragStart);
            document.addEventListener('mousemove', onDragMove);
            document.addEventListener('mouseup', onDragEnd);

            header.addEventListener('touchstart', onDragStart, { passive: true });
            document.addEventListener('touchmove', onDragMove, { passive: false });
            document.addEventListener('touchend', onDragEnd, { passive: true });
            document.addEventListener('touchcancel', onDragEnd, { passive: true });

            win._dragCleanup = () => {
                document.removeEventListener('mousemove', onDragMove);
                document.removeEventListener('mouseup', onDragEnd);
                document.removeEventListener('touchmove', onDragMove);
                document.removeEventListener('touchend', onDragEnd);
                document.removeEventListener('touchcancel', onDragEnd);
            };
        }


        function setupWindowResize(win) {
            const MIN_W = 320, MIN_H = 200;
            const handles = win.querySelectorAll('.resize-handle');
            if (!handles.length) return;

            handles.forEach(handle => {
                const dir = Array.from(handle.classList)
                    .find(c => c.startsWith('resize-') && c !== 'resize-handle')
                    ?.replace('resize-', '') || '';

                let isResizing = false;
                let startX, startY, startW, startH, startLeft, startTop;

                function pointFromEvent(e) {
                    if (e.touches && e.touches.length) {
                        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
                    }
                    if (e.changedTouches && e.changedTouches.length) {
                        return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
                    }
                    return { x: e.clientX, y: e.clientY };
                }

                function onMove(e) {
                    if (!isResizing) return;
                    if (e.type === 'touchmove') e.preventDefault();

                    const p = pointFromEvent(e);
                    const deltaX = p.x - startX;
                    const deltaY = p.y - startY;

                    if (dir.includes('e')) {
                        win.style.width = Math.max(MIN_W, startW + deltaX) + 'px';
                    }
                    if (dir.includes('s')) {
                        win.style.height = Math.max(MIN_H, startH + deltaY) + 'px';
                    }
                    if (dir.includes('w')) {
                        const newW = Math.max(MIN_W, startW - deltaX);
                        win.style.width = newW + 'px';
                        win.style.left = (startLeft + (startW - newW)) + 'px';
                    }
                    if (dir.includes('n')) {
                        const newH = Math.max(MIN_H, startH - deltaY);
                        win.style.height = newH + 'px';
                        win.style.top = (startTop + (startH - newH)) + 'px';
                    }
                }

                function onEnd() {
                    if (!isResizing) return;
                    isResizing = false;
                    win.style.userSelect = '';
                    win.style.transition = 'all 0.3s ease';
                    document.body.style.cursor = '';
                    if (win._saveSize) win._saveSize();
                    document.removeEventListener('mousemove', onMove);
                    document.removeEventListener('mouseup', onEnd);
                    document.removeEventListener('touchmove', onMove);
                    document.removeEventListener('touchend', onEnd);
                    document.removeEventListener('touchcancel', onEnd);
                }

                function onStart(e) {
                    if (win.dataset.maximized === 'true') return;
                    if (e.touches && e.touches.length > 1) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const p = pointFromEvent(e);
                    isResizing = true;
                    startX = p.x;
                    startY = p.y;
                    startW = win.offsetWidth;
                    startH = win.offsetHeight;
                    startLeft = win.offsetLeft;
                    startTop = win.offsetTop;
                    win.style.userSelect = 'none';
                    win.style.transition = 'none';
                    document.body.style.cursor = getComputedStyle(handle).cursor;
                    document.addEventListener('mousemove', onMove);
                    document.addEventListener('mouseup', onEnd);
                    document.addEventListener('touchmove', onMove, { passive: false });
                    document.addEventListener('touchend', onEnd);
                    document.addEventListener('touchcancel', onEnd);
                }

                handle.addEventListener('mousedown', onStart);
                handle.addEventListener('touchstart', onStart, { passive: false });
            });
        }

        function bringToFront(win) {
            const windows = document.querySelectorAll('.window');
            let maxZ = 10;
            windows.forEach(w => {
                if (w.style.display !== 'none') {
                    const z = parseInt(w.style.zIndex) || 10;
                    if (z > maxZ) maxZ = z;
                }
            });
            win.style.zIndex = maxZ + 1;
            win.classList.add('focused');
            windows.forEach(w => { if (w !== win && w.dataset.alwaysTop === 'true') w.style.zIndex = maxZ + 2; });

            windows.forEach(w => {
                if (w !== win) w.classList.remove('focused');
            });
        }

        function minimizeWindow(win) {
            if (!win) return;
            win.classList.add('minimized');
            const appId = win.dataset.app;
            const tb = document.querySelector(`.taskbar-app[data-app="${appId}"]`);
            if (tb) tb.classList.remove('active');
            updateDock();
        }

        function applyMaximizedGeometry(win) {
            const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
            const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
            const tbTop = document.documentElement.classList.contains('as-tb-top');
            const mb = (typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0;
            win.style.width = `calc(100% - ${20 + ins.left + ins.right}px)`;
            win.style.height = `calc(100% - ${reserved + mb}px)`;
            win.style.left = (10 + ins.left) + 'px';
            win.style.top = ((tbTop ? (reserved - 10) : 10) + mb) + 'px';
        }
        window.applyMaximizedGeometry = applyMaximizedGeometry;

        function maximizeWindow(win) {
            if (!win) return;

            if (win.dataset.maximized === 'true') {
                win.style.width = win.dataset.prevWidth || '700px';
                win.style.height = win.dataset.prevHeight || '500px';
                win.style.left = win.dataset.prevLeft || '100px';
                win.style.top = win.dataset.prevTop || '100px';
                win.dataset.maximized = 'false';
                const btn = win.querySelector('.btn-maximize');
                if (btn) btn.textContent = '□';
            } else {
                win.dataset.prevWidth = win.style.width;
                win.dataset.prevHeight = win.style.height;
                win.dataset.prevLeft = win.style.left;
                win.dataset.prevTop = win.style.top;

                applyMaximizedGeometry(win);
                win.dataset.maximized = 'true';
                const btn = win.querySelector('.btn-maximize');
                if (btn) btn.textContent = '⧉';
            }
        }

        function addToTaskbar(appId, app) {
            const container = document.getElementById('taskbar-apps');
            if (container.querySelector(`[data-app="${appId}"]`)) return;

            const btn = document.createElement('span');
            btn.className = 'taskbar-app active';
            btn.dataset.app = appId;
            btn.innerHTML = `${appIconHtml(appId, app.icon, 16)} ${Security.escapeHtml(app.name)}`;
            btn.onclick = () => {
                const win = document.querySelector(`.window[data-app="${appId}"]`);
                if (win) {
                    if (win.classList.contains('minimized')) {
                        win.classList.remove('minimized');
                        win.style.display = 'flex';
                        bringToFront(win);
                        btn.classList.add('active');
                        updateDock();
                    } else if (win.style.display === 'none') {
                        win.style.display = 'flex';
                        win.classList.add('active');
                        bringToFront(win);
                        btn.classList.add('active');
                        updateDock();
                    } else {
                        minimizeWindow(win);
                    }
                }
            };
            container.appendChild(btn);
            if (typeof TaskbarPeek !== 'undefined') TaskbarPeek.attach(btn, appId, app.name, app.icon);
        }

        function updateDock() {
            const dockIcons = document.querySelectorAll('#dock .dock-icon');
            const pinIcons = document.querySelectorAll('.taskbar-pinned .pin-icon');
            const activeApps = document.querySelectorAll('.window.active:not(.minimized)');
            const activeIds = Array.from(activeApps).map(w => w.dataset.app);

            dockIcons.forEach(icon => {
                const appId = icon.dataset.app;
                if (appId && activeIds.includes(appId)) {
                    icon.classList.add('active');
                    icon.style.color = '#00D4FF';
                } else {
                    icon.classList.remove('active');
                    icon.style.color = '#aaa';
                }
            });

            pinIcons.forEach(icon => {
                const appId = icon.dataset.app;
                icon.classList.toggle('running', !!(appId && activeIds.includes(appId)));
            });
        }

        function setupDockAutoHide() {
            const dock = document.getElementById('dock');
            let dockTimeout = null;

            dock.addEventListener('mouseenter', function() {
                clearTimeout(dockTimeout);
                this.style.opacity = '1';
                this.style.transform = 'translateX(-50%) translateY(0)';
            });

            dock.addEventListener('mouseleave', function() {
                dockTimeout = setTimeout(() => {
                    if (!this.matches(':hover')) {
                        this.style.opacity = '0.3';
                        this.style.transform = 'translateX(-50%) translateY(10px)';
                    }
                }, 3000);
            });

            const taskbar = document.getElementById('taskbar');
            taskbar.addEventListener('mouseenter', function() {
                clearTimeout(dockTimeout);
                dock.style.opacity = '1';
                dock.style.transform = 'translateX(-50%) translateY(0)';
            });
        }

        function getAppContent(appId) {
            const appNames = {
                explorer: t('appname.explorer', 'Dosya Gezgini'),
                settings: t('appname.settings', 'Ayarlar'),
                dw: 'BerkeDW',
                browser: t('appname.browser', 'Tarayıcı'),
                music: t('appname.music', 'Müzik Çalar'),
                photoviewer: t('appname.photoviewer', 'Fotoğraf Görüntüleyici'),
                videoplayer: t('appname.videoplayer', 'Video Oynatıcı'),
                youtube: 'YouTube',
                archivemanager: t('appname.archivemanager', 'Arşiv Yöneticisi'),
                paint: t('appname.paint', 'Fotoğraf Editörü'),
                calendar: t('appname.calendar', 'Takvim'),
                passwordmanager: t('appname.passwordmanager', 'Şifre Yöneticisi'),
                documenteditor: t('appname.documenteditor', 'Belge Düzenleyici'),
                calculator: t('appname.calculator', 'Hesap Makinesi'),
                game2048: '2048',
                minesweeper: t('dw.app_minesweeper', 'Mayın Tarlası'),
                notepad: t('appname.notepad', 'Not Defteri'),
                'wallpaper-editor': t('appname.wallpapereditor', 'Duvar Kağıdı Düzenleyici'),
                'theme-creator': t('appname.themecreator', 'Tema Oluşturucu'),
                personalization: tl('l.personalization.personalization_center'),
                'spreadsheet': t('appname.spreadsheet', 'E-Tablo'),
                terminal: 'Terminal',
                privacycenter: t('appname.privacycenter', 'Gizlilik Merkezi'),
                devcenter: t('appname.devcenter', 'Geliştirici Merkezi')
            };
            const appIcons = {
                explorer: 'folder', settings: 'wrench', dw: 'store', browser: 'globe', music: 'music',
                photoviewer: 'image', videoplayer: 'video', youtube: 'tv', archivemanager: 'archive',
                paint: 'brush', calendar: 'calendar', passwordmanager: 'lock', documenteditor: 'file',
                calculator: 'calculator', notepad: 'file', 'wallpaper-editor': 'image',
                'theme-creator': 'palette', personalization: 'palette', 'spreadsheet': 'table', terminal: 'terminal',
                privacycenter: 'shield', devcenter: 'bot'
            };
            const contents = {};
            Object.keys(appNames).forEach(id => {
                contents[id] = `<div style="display:flex;justify-content:center;align-items:center;height:100%;color:#888;font-size:14px;gap:8px;">${IconSettings.render(appIcons[id] || 'file',{size:16})} ${t('windows.loading', null, {name: appNames[id]})}</div>`;
            });
            return contents[appId] || '';
        }

        function setupAppContent(appId, win) {
            switch (appId) {
                case 'terminal':
                    setupTerminal(win);
                    break;
                case 'explorer':
                    setTimeout(renderExplorer, 100);
                    break;
                case 'dw':
                    setTimeout(renderDwMarket, 100);
                    break;
                case 'settings':
                    setupSettings(win);
                    break;
                case 'calculator':
                    setupCalculator(win);
                    break;
                case 'notepad':
                    setupNotepad(win);
                    break;
                case 'music':
                    setupMusic(win);
                    break;
                case 'photoviewer':
                    setupPhotoViewer(win);
                    break;
                case 'videoplayer':
                    setupVideoPlayer(win);
                    break;
                case 'youtube':
                    setupYoutube(win);
                    break;
                case 'archivemanager':
                    setupArchiveManager(win);
                    break;
                case 'paint':
                    setupPaint(win);
                    break;
                case 'calendar':
                    setupCalendar(win);
                    break;
                case 'passwordmanager':
                    setupPasswordManager(win);
                    break;
                case 'documenteditor':
                    setupDocumentEditor(win);
                    break;
                case 'browser':
                    setupBrowser(win);
                    break;
                case 'taskmgr':
                    setupTaskManager(win);
                    break;
                case 'chess':
                    setupChess(win);
                    break;
                case 'minesweeper':
                    loadLazyScript('js/apps/games/minesweeper.js').then(() => {
                        if (document.body.contains(win)) setupMinesweeper(win);
                    }).catch(() => {
                        const b = win.querySelector('.window-body');
                        if (b) b.innerHTML = `<div style="padding:16px;color:#ff9a9a;">${t('dw.minesweeper_failed', 'Mayın Tarlası yüklenemedi.')}</div>`;
                    });
                    break;
                case 'game2048':
                    loadLazyScript('js/apps/games/game2048.js').then(() => {
                        if (document.body.contains(win)) setup2048(win);
                    }).catch(() => {
                        const b = win.querySelector('.window-body');
                        if (b) b.innerHTML = `<div style="padding:16px;color:#ff9a9a;">2048 yüklenemedi.</div>`;
                    });
                    break;
                case 'frutiger':
                    loadLazyScript('js/apps/games/frutiger.js').then(() => {
                        if (document.body.contains(win)) setupFrutiger(win);
                    }).catch(() => {
                        const b = win.querySelector('.window-body');
                        if (b) b.innerHTML = `<div style="padding:16px;color:#ff9a9a;">${t('frutiger.load_failed', 'Oyun yüklenemedi.')}</div>`;
                    });
                    break;
                case 'wallpaper-editor':
                    setupWallpaperEditor(win);
                    break;
                case 'theme-creator':
                    setupThemeCreator(win);
                    break;
                case 'personalization':
                    setupPersonalization(win);
                    break;
                case 'spreadsheet':
                    setupSpreadsheet(win);
                    break;
                case 'codeeditor':
                    setupCodeEditor(win);
                    break;
                case 'livepreview':
                    setupLivePreview(win);
                    break;
                case 'stickynotes':
                    setupStickyNotes(win);
                    break;
                case 'berkepet':
                    if (typeof setupBerkePet === 'function') setupBerkePet(win);
                    break;
                case 'clock':
                    setupClockApp(win);
                    break;
                case 'camera':
                    setupCameraApp(win);
                    break;
                case 'screenrecorder':
                    setupScreenRecorderApp(win);
                    break;
                case 'timemachine':
                    setupTimeMachine(win);
                    break;
                case 'privacycenter':
                    setupPrivacyCenter(win);
                    break;
                case 'devcenter':
                    setupDeveloperCenter(win);
                    break;
                default:
                    if (typeof LiteApps !== 'undefined' && LiteApps.has(appId)) {
                        LiteApps.setup(appId, win);
                        break;
                    }
                    const installedGame = (typeof InstalledGames !== 'undefined') ? InstalledGames.get(appId) : null;
                    if (installedGame) {
                        const body = win.querySelector('.window-body');
                        if (body) {
                            body.style.padding = '0';
                            body.innerHTML = `<iframe sandbox="allow-scripts" style="width:100%;height:100%;border:0;background:#111;" srcdoc="${(window.BerkeSandboxShim ? BerkeSandboxShim.inject(installedGame.html) : installedGame.html).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" onload="try{this.contentWindow.focus()}catch(e){}"></iframe>`;
                        }
                        break;
                    }
                    if (typeof AppPackageManager !== 'undefined' && AppPackageManager.isInstalled(appId)) {
                        const html = AppPackageManager.getRunnableHtml(appId);
                        const body = win.querySelector('.window-body');
                        if (body && html !== null) {
                            body.style.padding = '0';
                            body.innerHTML = `<iframe sandbox="allow-scripts" style="width:100%;height:100%;border:0;background:#111;" srcdoc="${(window.BerkeSandboxShim ? BerkeSandboxShim.inject(html) : html).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" onload="try{this.contentWindow.focus()}catch(e){}"></iframe>`;
                        } else if (body) {
                            body.innerHTML = `<div style="padding:16px;color:#ff9a9a;">${t('pkg.load_failed', 'Uygulama içeriği yüklenemedi.')}</div>`;
                        }
                    }
                    break;
            }
        }
