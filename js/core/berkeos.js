
        const CONFIG = {
            version: '7.0.0',
            codename: 'Ultimate',
            build: '2026.08.26'
        };

        const ADVANCED_ONLY_APPS = ['terminal', 'codeeditor'];

        function isAdvancedMode() {
            return !!(BerkeOS.store && BerkeOS.store.advancedMode);
        }

        function applyBiosMode() {
            let mode = 'EZ';
            try {
                const saved = JSON.parse(localStorage.getItem('berkeos_bios_settings') || 'null');
                if (saved && saved.mode) mode = saved.mode;
            } catch (e) {  }
            BerkeOS.store.advancedMode = (mode === 'Advanced');
            document.body.classList.toggle('advanced-mode', BerkeOS.store.advancedMode);
            updateBiosModeBadge();
        }

        function updateBiosModeBadge() {
            const old = document.getElementById('bios-mode-badge');
            if (old) old.remove();
        }

        const BerkeOS = {
            store: {
                installed: false,
                user: 'Berke',
                theme: 'BerkeDark',
                notifCount: 0,
                notificationHistory: [],
                apiKey: '',
                windows: {},
                clipboard: null,
                clipboardAction: null,
                advancedMode: false
            },
            plugins: [],
            registerPlugin: function(plugin) {
                this.plugins.push(plugin);
                if (plugin.init) plugin.init();
            }
        };

        async function bootSystem() {
            console.log('BootFlow başlatılıyor (POST > Boot Animasyonu > Login)...');

            let safeMode = false;
            try {
                safeMode = await Promise.race([BerkeDB.get('safe_mode'), new Promise(r => setTimeout(() => r(false), 1500))]);
            } catch (e) { console.warn('safe_mode okunamadı:', e); }
            let safeNext = false;
            try { if (localStorage.getItem('berkeos_safe_next') === '1') { safeNext = true; localStorage.removeItem('berkeos_safe_next'); } } catch (e) {  }
            BerkeOS.store.safeMode = !!safeMode || safeNext;

            if (window.__BERKE_EMBED) {
                const bs = document.getElementById('boot-screen');
                if (bs) { bs.style.display = 'none'; bs.style.opacity = '0'; }
                try { if (typeof ApiKeyManager !== 'undefined') await ApiKeyManager.load(); } catch (e) { }
                setTimeout(() => { if (typeof openApp === 'function') openApp(window.__BERKE_EMBED, false); }, 0);
                return;
            }
            if (window.BootFlow && typeof window.BootFlow.start === 'function') {
                window.BootFlow.start(() => revealSystemAfterBoot());
            } else {
                console.warn('BootFlow bulunamadı, doğrudan sisteme geçiliyor.');
                const bootScreen = document.getElementById('boot-screen');
                if (bootScreen) { bootScreen.style.display = 'none'; bootScreen.style.opacity = '0'; }
                revealSystemAfterBoot();
            }
        }

        async function revealSystemAfterBoot() {
            try { localStorage.setItem('berkeos_boot_attempts', '0'); } catch (e) {  }
            try { if (window.ASExtras) ASExtras.afterDesktop(); } catch (e) { console.warn('Gelişmiş Kurulum ek tercihleri uygulanamadı:', e); }
            const installed = localStorage.getItem('berkeos_installed') === 'true';
            console.log('Installed kontrolü:', installed);

            const safeMode = BerkeOS.store.safeMode;

            if (installed) {
                console.log('Sistem kurulu, desktop açılıyor...');

                const desktop = document.getElementById('desktop');
                const taskbar = document.getElementById('taskbar');
                const dock = document.getElementById('dock');
                const aiToggle = document.getElementById('ai-toggle');

                if (desktop) {
                    desktop.classList.add('active');
                    desktop.style.display = 'block';
                    desktop.style.opacity = '1';
                }
                if (taskbar) {
                    taskbar.classList.add('active');
                    taskbar.style.display = 'flex';
                    taskbar.style.opacity = '1';
                }
                if (dock && dock.querySelector('.dock-icon')) {
                    dock.classList.add('active');
                    dock.style.display = 'flex';
                    dock.style.opacity = '1';
                }

                if (BerkeOS.store.safeMode) {
                    if (aiToggle) aiToggle.style.display = 'none';
                    const widgets = document.getElementById('desktop-widgets');
                    if (widgets) widgets.style.display = 'none';
                    renderSafeModeBadge();
                    showNotification(t('safemode.notif_title', '🛡️ Güvenli Mod'), t('safemode.notif_msg', 'BerkeOS güvenli modda başlatıldı. AI ve widget\'lar devre dışı.'), '🛡️');
                } else {
                    const aiEnabled = localStorage.getItem('berkeos_ai_enabled') !== 'false';
                    if (aiToggle) {
                        aiToggle.style.display = aiEnabled ? 'flex' : 'none';
                        aiToggle.style.opacity = '1';
                    }
                    if (aiEnabled) {
                        await ApiKeyManager.load();
                        updateAIStatus();
                    }
                    showNotification(t('boot.welcome_title', '🚀 Hoş Geldiniz!'), `BerkeOS v${CONFIG.version} "${CONFIG.codename}"`);
                }

                const widgetsBoard = document.getElementById('desktop-widgets');
                if (widgetsBoard) widgetsBoard.classList.toggle('hidden-board', localStorage.getItem('berkeos_widgets_enabled') === 'false');

                if (!BerkeOS.store.safeMode && typeof WeatherService !== 'undefined') WeatherService.activate();

                updateDock();
                setupDockAutoHide();
                BackupManager.maybeAutoBackup();

                if (typeof SessionRestore !== 'undefined') {
                    SessionRestore.restore().finally(() => {
                        if (typeof StartupApps !== 'undefined') StartupApps.run();
                        SessionRestore.observeAndAutosave();
                        if (typeof URLLauncher !== 'undefined') URLLauncher.run();
                        if (typeof LiteBoot !== 'undefined') LiteBoot.run();
                    });
                } else if (typeof StartupApps !== 'undefined') {
                    StartupApps.run();
                    if (typeof URLLauncher !== 'undefined') URLLauncher.run();
                    if (typeof LiteBoot !== 'undefined') LiteBoot.run();
                } else if (typeof LiteBoot !== 'undefined') {
                    LiteBoot.run();
                }

            } else {
                console.log('İlk kurulum, setup açılıyor...');

                const setupScreen = document.getElementById('setup-screen');
                const showSetupScreen = () => {
                if (setupScreen) {
                    setupScreen.style.transition = 'opacity 0.5s ease';
                    setupScreen.style.opacity = '0';
                    setupScreen.classList.add('active');
                    setupScreen.style.display = 'flex';
                    setupScreen.style.pointerEvents = 'auto';
                    void setupScreen.offsetWidth;
                    requestAnimationFrame(() => requestAnimationFrame(() => { setupScreen.style.opacity = '1'; }));

                    const firstStep = document.querySelector('.setup-step-content[data-step="0"]');
                    if (firstStep) {
                        firstStep.style.display = 'block';
                    }

                    const steps = document.querySelectorAll('.setup-step');
                    steps.forEach((s, i) => {
                        s.classList.remove('active', 'done');
                        if (i === 0) s.classList.add('active');
                    });

                    if (typeof detectSetupLanguage === 'function') detectSetupLanguage();
                }
                };
                await new Promise((resolve) => {
                    const go = () => { try { showSetupScreen(); } catch (e) { console.warn(e); } resolve(); };
                    if (typeof LazyCss !== 'undefined' && !LazyCss.isLoaded('setup')) LazyCss.ensure('setup').then(go, go);
                    else go();
                });
            }
        }


        async function init() {
            console.log('init() çalıştı!');

            try {

            if (typeof NTPClock !== 'undefined') NTPClock.init();

            if (typeof UpdateManager !== 'undefined') {
                await UpdateManager.applyPersistedVersion();
            }

            BerkeOS.store.user = SystemUsers.getActiveUsername();
            updateStartMenuUser();
            applyBiosMode();

            WindowTheme.init();
            if (window.LiquidGlass) LiquidGlass.init();
            if (window.SelectionMerge) SelectionMerge.init();
            applyI18nToDOM();
            initParticles();
            updateClock();
            updateBattery();
            loadDesktopAppearance();
            const savedWallpaperUrl = localStorage.getItem(wpKey('wallpaper_url'));
            const savedWallpaperSolid = localStorage.getItem(wpKey('wallpaper_solid'));
            if (savedWallpaperUrl && Security.isSafeWallpaperSource(savedWallpaperUrl)) {
                const bg = document.getElementById('bg-container');
                bg.style.background = 'none';
                bg.style.backgroundImage = `url("${savedWallpaperUrl}")`;
                applyWallpaperFit(localStorage.getItem(wpKey('wallpaper_fit')) || 'cover', false);
            } else if (savedWallpaperSolid) {
                const bg = document.getElementById('bg-container');
                bg.style.backgroundImage = 'none';
                bg.style.background = savedWallpaperSolid;
            }
            BerkeIdle.every(updateClock, 10000);
            BerkeIdle.every(updateBattery, 30000);
            ClockApp.init();

            BerkeAI.activeMode = localStorage.getItem('berkeos_active_mode') || 'ai';
            const storedProvider = localStorage.getItem('berkeos_provider');
            const savedProvider = (storedProvider && BerkeAI.providers[storedProvider]) ? storedProvider : 'groq';
            BerkeAI.provider = savedProvider;
            BerkeAI.apiUrl = BerkeAI.providers[savedProvider].apiUrl;
            BerkeIdle.run(() => {
                BerkeAI.loadOpenRouterModels();
                BerkeAI.loadScannedModels('groq'); BerkeAI.loadScannedModels('gemini');
                BerkeAI.loadDynamicModels('nvidia'); BerkeAI.loadDynamicModels('huggingface');
            }, 6000);

            const savedKey = await ApiKeyManager.load(savedProvider);
            for (const p of Object.keys(BerkeAI.providers)) await ApiKeyManager.init(p);
            await ImageApiKeyManager.init();
            await YoutubeApiKeyManager.init();
            if (savedKey) {
                BerkeAI.apiKey = savedKey;
                updateAIStatus();
                updateApiStatusBadge();
            }

            let savedModel = localStorage.getItem('berkeos_model_' + savedProvider);
            if (!savedModel && savedProvider === 'groq') savedModel = localStorage.getItem('berkeos_model');
            const savedTemp = localStorage.getItem('berkeos_temperature');
            const savedMaxTokens = localStorage.getItem('berkeos_max_tokens');
            if (!savedModel || !BerkeAI.providers[savedProvider].models.some(m => m.id === savedModel)) {
                savedModel = BerkeAI.providers[savedProvider].defaultModel;
            }
            BerkeAI.model = savedModel;
            if (savedTemp) BerkeAI.temperature = parseFloat(savedTemp);
            if (savedMaxTokens) BerkeAI.maxTokens = parseInt(savedMaxTokens);

            try {
                const savedTotalTokens = localStorage.getItem('berkeos_total_tokens');
                const savedTotalCost = localStorage.getItem('berkeos_total_cost');
                const savedTokensByProvider = localStorage.getItem('berkeos_tokens_by_provider');
                const savedCostByProvider = localStorage.getItem('berkeos_cost_by_provider');
                if (savedTotalTokens) BerkeAI.totalTokensUsed = parseInt(savedTotalTokens) || 0;
                if (savedTotalCost) BerkeAI.totalCost = parseFloat(savedTotalCost) || 0;
                if (savedTokensByProvider) BerkeAI.tokensByProvider = JSON.parse(savedTokensByProvider) || {};
                if (savedCostByProvider) BerkeAI.costByProvider = JSON.parse(savedCostByProvider) || {};
            } catch (e) {  }

            } catch (initErr) {
                console.error('BerkeOS init ön hazırlık hatası (açılış yine de sürdürülüyor):', initErr);
                window.__berkeInitError = initErr;
            }

            Promise.resolve().then(() => VirtualFS.load()).catch(e => { console.error('VirtualFS.load hatası (boş dosya sistemiyle devam):', e); }).then(() => {
                if (typeof RealFS !== 'undefined') RealFS.init();
                bootSystem();
                VirtualDesktops.init();
                renderVirtualDesktopBar();
                LiveWallpaper.init();
                if (typeof VideoWallpaper !== 'undefined') VideoWallpaper.restore();
                GyroParallax.init();
                PowerManager.init();
                applyWidgetVisibility();
                SystemMonitor.tick();
                BerkeIdle.every(() => SystemMonitor.tick(), 2000);
                PluginWidgets.renderAll();
                updatePowerModeBadge();
                InstalledGames.restoreAll();
                if (typeof AppPackageManager !== 'undefined') AppPackageManager.restoreAll();
                if (typeof FileAssociations !== 'undefined') FileAssociations.load();
                BerkeDW.loadState();
                BerkeDW.restoreDesktopIcons();
                musicRebuildPlaylistFromMeta();
                musicSyncWidget();

                if (typeof FileVersioning !== 'undefined') FileVersioning.init();
                if (typeof TabSync !== 'undefined') TabSync.init();
                if (typeof UserBridge !== 'undefined') UserBridge.init();

                if (typeof APODWallpaper !== 'undefined') APODWallpaper.checkAutoUpdate();
                if (typeof MuseumWallpaper !== 'undefined') MuseumWallpaper.checkAutoUpdate();
                if (typeof WikiWallpaper !== 'undefined') WikiWallpaper.checkAutoUpdate();
            });

            ClipboardHistory.load();
            document.addEventListener('copy', () => {
                const sel = window.getSelection().toString();
                if (sel) ClipboardHistory.add(sel);
            });

            document.addEventListener('keydown', function(e) {
                if (e.key === 'Meta' || e.key === 'Super') {
                    e.preventDefault();
                    toggleStartMenu();
                }

                if (e.ctrlKey && e.shiftKey && e.key === ' ' && !(window.ShortcutManager && ShortcutManager.isRebound('ai'))) {
                    e.preventDefault();
                    toggleAI();
                }

                if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k') && !(window.ShortcutManager && ShortcutManager.isRebound('recovery'))) {
                    e.preventDefault();
                    RecoveryMenu.open('manual');
                }

                if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && (e.key === 'm' || e.key === 'M') && !(window.ShortcutManager && ShortcutManager.isRebound('taskmgr'))) {
                    e.preventDefault();
                    openApp('taskmgr');
                }
            });

            document.addEventListener('click', () => {
                document.getElementById('context-menu').classList.remove('active');
            });

            initDesktopIcons();
            setupDesktopDropZone();
        }

        document.addEventListener('DOMContentLoaded', init);

        window.addEventListener('load', () => {
            setTimeout(() => {
                try {
                    if (window.BootFlow && BootFlow._onDone === null) {
                        console.warn('BootFlow başlamadı, watchdog zorla başlatıyor.', window.__berkeInitError || '');
                        BootFlow.start(() => revealSystemAfterBoot());
                    }
                } catch (e) { console.error('Watchdog hatası:', e); }
            }, 5000);
        });
