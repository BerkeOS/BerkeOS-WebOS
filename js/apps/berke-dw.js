
        function appIconHtml(appId, fallbackEmoji, size = 20) {
            return AppIcons.html(appId, fallbackEmoji, size);
        }

        const BerkeDW = {
            apps: [
                { id: 'explorer', name: t('appname.explorer', 'Dosya Gezgini'), icon: '📁', category: t('dw.cat_system', 'Sistem'), installed: true },
                { id: 'terminal', name: 'Terminal', icon: '💻', category: t('dw.cat_system', 'Sistem'), installed: true },
                { id: 'notepad', name: t('appname.notepad', 'Not Defteri'), icon: '📝', category: t('dw.cat_office', 'Ofis'), installed: false },
                { id: 'settings', name: t('appname.settings', 'Ayarlar'), icon: '⚙️', category: t('dw.cat_system', 'Sistem'), installed: true },
                { id: 'browser', name: 'Berke Browser', icon: '🌐', category: t('dw.cat_internet', 'İnternet'), installed: true },
                { id: 'music', name: t('appname.music', 'Müzik Çalar'), icon: '🎵', category: t('dw.cat_media', 'Medya'), installed: true },
                { id: 'webamp', name: t('appname.webamp', 'Webamp Çalar'), icon: '🎧', category: t('dw.cat_media', 'Medya'), installed: true },
                { id: 'photoviewer', name: t('appname.photoviewer', 'Fotoğraf Görüntüleyici'), icon: '🖼️', category: t('dw.cat_media', 'Medya'), installed: false },
                { id: 'videoplayer', name: t('appname.videoplayer', 'Video Oynatıcı'), icon: '🎬', category: t('dw.cat_media', 'Medya'), installed: false },
                { id: 'youtube', name: 'YouTube', icon: '📺', category: t('dw.cat_media', 'Medya'), installed: false },
                { id: 'archivemanager', name: t('appname.archivemanager', 'Arşiv Yöneticisi'), icon: '🗂️', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'paint', name: tl('l.berke_dw.photo_editor_whiteboard'), icon: '🎨', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'calendar', name: t('appname.calendar', 'Takvim'), icon: '📅', category: t('dw.cat_productivity', 'Verimlilik'), installed: false },
                { id: 'passwordmanager', name: t('appname.passwordmanager', 'Şifre Yöneticisi'), icon: '🔐', category: t('dw.cat_security', 'Güvenlik'), installed: false },
                { id: 'documenteditor', name: t('appname.documenteditor', 'Belge Düzenleyici'), icon: '📄', category: t('dw.cat_productivity', 'Verimlilik'), installed: false },
                { id: 'calculator', name: t('appname.calculator', 'Hesap Makinesi'), icon: '🧮', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'dw', name: 'BerkeDW Market', icon: '🛒', category: t('dw.cat_system', 'Sistem'), installed: true },
                { id: 'recyclebin', name: t('desktop.recyclebin', 'Çöp Kutusu'), icon: '🗑️', category: t('dw.cat_system', 'Sistem'), installed: true },
                { id: 'taskmgr', name: t('dw.app_taskmgr', 'Görev Yöneticisi'), icon: '📊', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'codeeditor', name: t('dw.app_codeeditor', 'Kod Editörü'), icon: '🛠️', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'spreadsheet', name: t('appname.spreadsheet', 'E-Tablo'), icon: '📊', category: t('dw.cat_productivity', 'Verimlilik'), installed: false },
                { id: 'chess', name: t('dw.app_chess', 'Satranç'), icon: '♟️', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'frutiger', name: t('frutiger.name', 'Frutiger Oyunu'), icon: '🍃', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'game2048', name: '2048', icon: '🔢', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'minesweeper', name: t('dw.app_minesweeper', 'Mayın Tarlası'), icon: '💣', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'stickynotes', name: t('appname.stickynotes', 'Yapışkan Notlar'), icon: '📌', category: t('dw.cat_productivity', 'Verimlilik'), installed: false },
                { id: 'berkepet', name: t('appname.berkepet', 'BerkeOS Pet'), icon: '🐾', category: t('dw.cat_productivity', 'Verimlilik'), installed: true },
                { id: 'clock', name: t('appname.clock', 'Saat'), icon: '⏰', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'camera', name: t('appname.camera', 'Kamera'), icon: '📷', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'screenrecorder', name: t('appname.screenrecorder', 'Ekran Kaydedici'), icon: '🖥️', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'timemachine', name: t('appname.timemachine', 'Zaman Makinesi'), icon: '🌌', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'devcenter', name: t('appname.devcenter', 'Geliştirici Merkezi'), icon: '🧑‍💻', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'workspaces', name: t('dwapp.workspaces', 'Çalışma Alanları'), icon: '🧩', category: t('dw.cat_productivity', 'Verimlilik'), installed: false },
                { id: 'automation', name: t('dwapp.automation_center', 'Otomasyon Merkezi'), icon: '🎛️', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'berkeretro', name: tl('l.berke_dw.retro_games_dos'), icon: '🕹️', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'berkeflash', name: 'Berke Flash (Ruffle)', icon: '⚡', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'berkelinux', name: t('dwapp.berkelinux', 'BerkeLinux (v86)'), icon: '🐧', category: t('dw.cat_system', 'Sistem'), installed: false },
                { id: 'berkepublish', name: tl('l.berke_dw.p2p_publish_berkedrop'), icon: '📡', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'berkeai', name: 'BerkeAI', icon: '🧠', category: t('dw.cat_productivity', 'Verimlilik'), installed: true },
                { id: 'berkechat', name: 'BerkeChat', icon: '💬', category: t('dw.cat_internet', 'İnternet'), installed: true },
                { id: 'berkesky', name: 'BerkeSky', icon: '☁️', category: t('dw.cat_internet', 'İnternet'), installed: true },
                { id: 'pdfreader', name: t('dwapp.pdf_reader', 'PDF Okuyucu'), icon: '📕', category: t('dw.cat_productivity', 'Verimlilik'), installed: true },
                { id: 'markdown', name: t('appname.markdown', 'Markdown Editörü'), icon: '🗒️', category: t('dw.cat_productivity', 'Verimlilik'), installed: true },
                { id: 'fontviewer', name: t('appname.fontviewer', 'Font Görüntüleyici'), icon: '🔤', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'webosstudio', name: t('appname.webosstudio', 'WebOS Studio'), icon: '🪐', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'berkestudio', name: 'BerkeStudio', icon: '🎬', category: t('dw.cat_media', 'Medya'), installed: true },
                { id: 'contacts', name: t('appname.contacts', 'Rehber'), icon: '📇', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'berkewrapped', name: 'Berke Wrapped', icon: '🎁', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'berkepack', name: t('appname.berkepack', 'Paket Mağazası'), icon: '🛍️', category: t('dw.cat_tool', 'Araç'), installed: true },
                { id: 'presentation', name: t('appname.presentation', 'Sunum'), icon: '📽️', category: t('dw.cat_productivity', 'Verimlilik'), installed: true },
                { id: 'web_youtube', name: 'YouTube', icon: '▶️', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_spotify', name: 'Spotify', icon: '🎧', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_github', name: 'GitHub', icon: '🐙', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_imgur', name: 'Imgur', icon: '🖼️', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_reddit', name: 'Reddit', icon: '', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_twitch', name: 'Twitch', icon: '', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_pinterest', name: 'Pinterest', icon: '', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_soundcloud', name: 'SoundCloud', icon: '', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_wikipedia', name: 'Vikipedi', icon: '📖', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_hackernews', name: 'Hacker News', icon: '🟧', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_archive', name: 'Internet Archive', icon: '🏛️', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_gutenberg', name: 'Project Gutenberg', icon: '📜', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_osm', name: 'OpenStreetMap', icon: '🗺️', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_mdn', name: 'MDN Web Docs', icon: '🧑‍💻', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_commons', name: 'Wikimedia Commons', icon: '🖼️', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_ddg', name: 'DuckDuckGo', icon: '🦆', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'web_openlibrary', name: 'Open Library', icon: '📚', category: t('dw.cat_internet', 'İnternet'), installed: false },
                { id: 'weather', name: tl('l.berke_dw.weather_world_clock'), icon: '🌦️', category: t('dw.cat_tool', 'Araç'), installed: false },
                { id: 'solitaire', name: 'Solitaire', icon: '🃏', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'pinball', name: 'Pinball', icon: '🎯', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'xox', name: 'XOX', icon: '❌', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'battleship', name: tl('l.berke_dw.battleship'), icon: '⚓', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'connect4', name: tl('l.berke_dw.connect_4'), icon: '🔴', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'dama', name: tl('l.berke_dw.turkish_draughts'), icon: '♟️', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'tavla', name: tl('l.berke_dw.backgammon'), icon: '🎲', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'rps', name: tl('l.berke_dw.rock_paper_scissors'), icon: '✊', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'hangman', name: tl('l.berke_dw.hangman'), icon: '🔠', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'memory', name: tl('l.berke_dw.memory_cards'), icon: '🧩', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'reversi', name: 'Reversi', icon: '⚫', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'uno', name: 'Uno', icon: '🃏', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'tombala', name: 'Tombala', icon: '🎱', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'mafia', name: 'Mafia', icon: '🕵️', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'neonkapan', name: 'NeonKapan', icon: '🚧', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'kaportaball', name: 'KaportaBall', icon: '⚽', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'vurgun', name: 'VURGUN', icon: '🌆', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'guvercin', name: 'Güvercin Avı 3D', icon: '🐦', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'lodos', name: 'Lodos Postası', icon: '🪁', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'anka', name: 'ANKA', icon: '🔥', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'fener', name: 'FENER', icon: '🐢', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'neonstorm', name: 'NeonStorm', icon: '⚡', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'vektor', name: 'SHARDFALL', icon: '🎯', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'berkecraft', name: 'BerkeCraft', icon: '⛏️', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'wordle', name: tl('l.berke_dw.wordle_race'), icon: '🔤', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'tetris', name: 'Tetris', icon: '🧱', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'sudoku', name: 'Sudoku', icon: '🔢', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'yapboz', name: 'Yapboz', icon: '🧩', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'snake', name: 'Snake', icon: '🐍', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'tycoon', name: 'BerkeOS Tycoon', icon: '💼', category: t('dw.cat_game', 'Oyun'), installed: false },
                { id: 'berkeoyun', name: 'BerkeOyun', icon: '🎮', category: t('dw.cat_game', 'Oyun'), installed: true },
                { id: 'gamearchive', name: tl('l.gamearchive.title'), icon: '🗃️', category: t('dw.cat_game', 'Oyun'), installed: true },
                { id: 'gamehub', name: t('gamehub.name', 'Oyun Merkezi'), icon: '🕹️', category: t('dw.cat_game', 'Oyun'), installed: true },
            ],

            install: function(id) {
                const app = this.apps.find(a => a.id === id);
                if (!app) return false;
                if (app.installed) {
                    showNotification(t('dw.already_installed_title', 'ℹ️ Zaten yüklü'), t('dw.already_installed_msg', null, {name: app.name}), 'ℹ️');
                    return false;
                }
                app.installed = true;
                app.installDate = new Date().toISOString();
                addAppDesktopIcon(app);
                this.log(app, 'install');
                this.saveState();
                showNotification(t('dw.installed_title', '✅ Yüklendi'), t('dw.installed_msg', null, {name: app.name}), '✅');
                renderStartApps();
                if (document.querySelector('.window[data-app="dw"]')) {
                    renderDwMarket();
                }
                return true;
            },

            toggleVisibility: function(id) {
                const app = this.apps.find(a => a.id === id);
                if (!app || !app.installed) return false;
                const nowVisible = app.visible === false;
                app.visible = nowVisible;
                if (nowVisible) {
                    addAppDesktopIcon(app);
                    showNotification(t('dw.shown_title', '👁️ Gösterildi'), t('dw.shown_msg', null, {name: app.name}), '👁️');
                } else {
                    removeAppDesktopIcon(id);
                    showNotification(t('dw.hidden_title', '🙈 Gizlendi'), t('dw.hidden_msg', null, {name: app.name}), '🙈');
                }
                this.saveState();
                if (typeof renderStartApps === 'function') renderStartApps();
                if (document.querySelector('.window[data-app="dw"]')) {
                    renderDwMarket();
                }
                return true;
            },

            HISTORY_KEY: 'berkeos_dw_history',
            log: function(app, action) {
                try {
                    const h = JSON.parse(localStorage.getItem(this.HISTORY_KEY) || '[]');
                    h.unshift({ id: app.id, name: app.name, action, date: new Date().toISOString() });
                    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(h.slice(0, 60)));
                } catch (e) {}
            },
            history: function() { try { return JSON.parse(localStorage.getItem(this.HISTORY_KEY) || '[]'); } catch (e) { return []; } },
            clearHistory: function() { try { localStorage.removeItem(this.HISTORY_KEY); } catch (e) {} renderDwMarket(); },

            get PACKS() { return [
                { id: 'office', icon: '📄', name: t('dwx.office_pack', 'Ofis Paketi'), desc: t('dwx.documents_spreadsheets_notes_calendar_and', 'Belge, e-tablo, notlar, takvim ve PDF'), apps: ['documenteditor', 'spreadsheet', 'stickynotes', 'calendar', 'notepad', 'pdfreader', 'presentation'] },
                { id: 'media', icon: '🎬', name: t('dwx.media_pack', 'Medya Paketi'), desc: t('dwx.music_video_photos_youtube_and', 'Müzik, video, fotoğraf, YouTube ve Paint'), apps: ['music', 'videoplayer', 'photoviewer', 'youtube', 'paint', 'berkestudio'] },
                { id: 'dev', icon: '🧑‍💻', name: t('dwx.developer_pack', 'Geliştirici Paketi'), desc: t('dwx.code_editor_terminal_task_manager', 'Kod editörü, Terminal, Görev Yöneticisi, Sandbox'), apps: ['codeeditor', 'terminal', 'devcenter', 'taskmgr', 'sandbox', 'livepreview', 'webosstudio'] },
                { id: 'games', icon: '🎮', name: t('dwx.games_pack', 'Oyun Paketi'), desc: t('dwx.chess_and_the_frutiger_game', 'Satranç, Frutiger, 2048 ve Mayın Tarlası'), apps: ['chess', 'frutiger', 'game2048', 'minesweeper', 'solitaire', 'pinball', 'xox', 'battleship', 'connect4', 'dama', 'tavla', 'rps', 'hangman', 'memory', 'reversi', 'uno', 'tombala', 'mafia', 'wordle', 'tetris', 'sudoku', 'snake', 'tycoon'] },
                { id: 'basic', icon: '🧰', name: t('dwx.essentials', 'Temel Araçlar'), desc: t('dwx.browser_calculator_clock_and_camera', 'Tarayıcı, hesap makinesi, saat ve kamera'), apps: ['browser', 'calculator', 'clock', 'camera'] }
            ];
            },
            packApps: function(pack) { return pack.apps.map(id => this.apps.find(a => a.id === id)).filter(Boolean); },
            installPack: function(packId) {
                const pack = this.PACKS.find(p => p.id === packId); if (!pack) return;
                let n = 0;
                this.packApps(pack).forEach(app => {
                    if (!app.installed) { app.installed = true; app.installDate = new Date().toISOString(); n++; this.log(app, 'install'); }
                    app.visible = true;
                    addAppDesktopIcon(app);
                });
                this.saveState();
                if (typeof renderStartApps === 'function') renderStartApps();
                showNotification('✅ ' + pack.name, t('dwx.n_apps_installed', '{n} uygulama yüklendi.', {n}), '✅');
                renderDwMarket();
            },
            removePack: function(packId) {
                const pack = this.PACKS.find(p => p.id === packId); if (!pack) return;
                const PROTECTED = ['explorer', 'terminal', 'settings', 'browser', 'dw', 'recyclebin'];
                let n = 0;
                this.packApps(pack).forEach(app => {
                    if (!app.installed || PROTECTED.includes(app.id)) return;
                    app.installed = false; app.installDate = null; app.visible = true; n++;
                    removeAppDesktopIcon(app.id); this.log(app, 'uninstall');
                });
                this.saveState();
                if (typeof renderStartApps === 'function') renderStartApps();
                showNotification('🗑️ ' + pack.name, t('dwx.n_apps_removed', '{n} uygulama kaldırıldı.', {n}), '🗑️');
                renderDwMarket();
            },

            isCustomGame: function(id) {
                return (typeof InstalledGames !== 'undefined') && !!InstalledGames.get(id);
            },

            uninstall: function(id) {
                const app = this.apps.find(a => a.id === id);
                if (!app) return false;
                if (this.isCustomGame(id)) { this.deleteCustomGame(id); return true; }
                if (!app.installed) return false;
                if (['explorer', 'terminal', 'settings', 'browser', 'dw', 'recyclebin'].includes(id)) {
                    showNotification(t('dw.system_app_title', '⚠️ Sistem uygulaması'), t('dw.system_app_msg', 'Bu uygulama sistem için gerekli, kaldırılamaz.'), '⚠️');
                    return false;
                }
                app.installed = false;
                app.installDate = null;
                app.visible = true;
                removeAppDesktopIcon(id);
                this.log(app, 'uninstall');
                this.saveState();
                showNotification(t('dw.removed_title', '🗑️ Kaldırıldı'), t('dw.removed_msg', null, {name: app.name}), '🗑️');
                renderStartApps();
                if (document.querySelector('.window[data-app="dw"]')) {
                    renderDwMarket();
                }
                return true;
            },

            deleteCustomGame: async function(id) {
                const game = InstalledGames.get(id);
                const nm = game ? game.name : id;
                const msg = t('dw.delete_game_confirm', null, { name: nm });
                const ok = (window.LiteUI && LiteUI.ask) ? await LiteUI.ask({ title: t('dw.delete_game_title', 'Oyunu sil'), message: msg, okLabel: t('dw.delete_game_ok', 'Sil') }) : confirm(msg);
                if (!ok) return false;
                await InstalledGames.remove(id);
                this.saveState();
                if (typeof renderStartApps === 'function') renderStartApps();
                if (document.querySelector('.window[data-app="dw"]')) renderDwMarket();
                showNotification(t('dw.removed_title', '🗑️ Kaldırıldı'), t('dw.removed_msg', null, { name: nm }), '🗑️');
                return true;
            },

            saveState: function() {
                const state = this.apps.map(a => ({ id: a.id, installed: a.installed, installDate: a.installDate || null, visible: a.visible !== false }));
                localStorage.setItem('berkeos_dw_state', JSON.stringify(state));
                try { if (window.BerkeOyun && BerkeOyun.refresh) BerkeOyun.refresh(); } catch (e) {}
            },

            loadState: function() {
                try {
                    let saved = JSON.parse(localStorage.getItem('berkeos_dw_state') || '[]');
                    const _gone = /^web_(x|facebook|instagram|medium|dailymotion)$/;
                    if (saved.some(s => _gone.test(s.id))) { saved = saved.filter(s => !_gone.test(s.id)); try { localStorage.setItem('berkeos_dw_state', JSON.stringify(saved)); } catch (e) {} }
                    saved.forEach(s => {
                        const app = this.apps.find(a => a.id === s.id);
                        if (app) { app.installed = s.installed; app.installDate = s.installDate; app.visible = (s.visible !== false); }
                    });
                } catch (e) {  }
            },

            restoreDesktopIcons: function() {
                this.apps.forEach(a => {
                    if (!a.installed || a.visible === false) removeAppDesktopIcon(a.id);
                });
                this.apps.filter(a => a.installed && a.visible !== false).forEach(a => addAppDesktopIcon(a));
                try {
                    if (localStorage.getItem('berkeos_icons_compact_once') === '1') {
                        localStorage.removeItem('berkeos_icons_compact_once');
                        if (typeof window.compactDesktopIcons === 'function') window.compactDesktopIcons();
                    }
                } catch (e) {}
            },

            search: function(query) {
                return this.apps.filter(a =>
                    a.name.toLowerCase().includes(query.toLowerCase()) ||
                    a.category.toLowerCase().includes(query.toLowerCase())
                );
            }
        };

        ['guvercin', 'anka', 'lodos', 'vurgun', 'kaportaball', 'fener', 'chess', 'frutiger', 'game2048', 'minesweeper', 'berkeretro', 'solitaire', 'pinball', 'xox', 'battleship', 'connect4', 'dama',
         'tavla', 'rps', 'hangman', 'memory', 'reversi', 'uno', 'tombala', 'mafia', 'wordle', 'tetris', 'sudoku', 'yapboz', 'snake', 'tycoon', 'neonkapan', 'neonstorm', 'berkecraft', 'vektor'].forEach(id => {
            const a = BerkeDW.apps.find(x => x.id === id); if (a) a.store = 'berkeoyun';
        });

        window.__dwState = window.__dwState || { view: 'market', cat: '', q: '', feat: 0 };
        function dwSet(patch) { Object.assign(window.__dwState, patch); renderDwMarket(); }
        window.dwSet = dwSet;

        const DW_CSS = `
.dw-root{--dw-panel:rgba(255,255,255,.045);--dw-line:rgba(255,255,255,.08);--dw-txt:#eef7ff;--dw-sub:#8fa8c4;--dw-acc:#22d3ee;height:100%;display:flex;color:var(--dw-txt);font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(900px 500px at 85% -10%,rgba(34,211,238,.20),transparent 60%),radial-gradient(700px 420px at 0% 110%,rgba(59,130,246,.18),transparent 60%),transparent;container:dw/inline-size;overflow:hidden}
.dw-root *{box-sizing:border-box}
.dw-side{width:216px;flex:none;padding:16px 12px;display:flex;flex-direction:column;gap:4px;background:rgba(255,255,255,.025);border-right:1px solid var(--dw-line);overflow:auto;scrollbar-width:thin}
.dw-brand{display:flex;align-items:center;gap:10px;padding:2px 6px 14px}
.dw-brand b{font-size:17px;letter-spacing:.2px;display:block;background:linear-gradient(90deg,#fff,#a5f3fc 60%,#93c5fd);-webkit-background-clip:text;background-clip:text;color:transparent}
.dw-brand small{color:var(--dw-sub);font-size:11px}
.dw-logo{filter:drop-shadow(0 6px 14px rgba(34,211,238,.45));flex:none}
.dw-sec{font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--dw-sub);opacity:.75;padding:12px 10px 4px}
.dw-nav{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:11px;background:transparent;color:#c3d6ea;cursor:pointer;font:inherit;font-size:13px;text-align:left;transition:background .15s,color .15s,transform .1s}
.dw-nav:hover{background:rgba(255,255,255,.07);color:#fff}.dw-nav:active{transform:scale(.98)}
.dw-nav.on{background:linear-gradient(90deg,rgba(34,211,238,.28),rgba(34,211,238,.06));color:#fff;box-shadow:inset 2px 0 0 var(--dw-acc)}
.dw-nav .ico{display:inline-flex;flex:none}
.dw-nav .lb{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dw-nav .n{font-style:normal;font-size:11px;color:var(--dw-sub);background:rgba(255,255,255,.08);padding:1px 8px;border-radius:10px}
.dw-sidefoot{margin-top:auto;padding:12px 8px 0;border-top:1px solid var(--dw-line)}
.dw-meter{height:6px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden;margin:6px 0 10px}
.dw-meter i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#3b82f6);border-radius:6px;transition:width .4s}
.dw-main{flex:1;min-width:0;display:flex;flex-direction:column}
.dw-top{display:flex;align-items:center;gap:12px;padding:14px 20px 8px}
.dw-search{flex:1;display:flex;align-items:center;gap:8px;max-width:460px;padding:0 14px;height:38px;border-radius:19px;background:rgba(255,255,255,.07);border:1px solid var(--dw-line);color:var(--dw-sub);transition:border-color .15s,box-shadow .15s}
.dw-search:focus-within{border-color:rgba(34,211,238,.7);box-shadow:0 0 0 3px rgba(34,211,238,.2)}
.dw-search input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:13.5px}
.dw-body{flex:1;overflow:auto;padding:8px 20px 24px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.dw-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 16px;border:0;border-radius:12px;font:inherit;font-size:13px;font-weight:650;cursor:pointer;color:#fff;transition:transform .1s,filter .15s}
.dw-btn:hover{filter:brightness(1.12)}.dw-btn:active{transform:scale(.96)}
.dw-btn.get{background:linear-gradient(135deg,#06b6d4,#3b82f6);box-shadow:0 6px 18px rgba(34,211,238,.35)}
.dw-btn.open{background:linear-gradient(135deg,#22c55e,#16a34a);box-shadow:0 6px 18px rgba(34,197,94,.3)}
.dw-btn.ghost{background:rgba(255,255,255,.09);border:1px solid var(--dw-line)}
.dw-btn.del{background:rgba(244,63,94,.14);color:#fda4af;border:1px solid rgba(244,63,94,.25);padding:9px 11px}
.dw-btn.sm{padding:7px 12px;font-size:12px;border-radius:10px}
.dw-btn[disabled]{opacity:.4;cursor:default;filter:none}
.dw-hero{position:relative;border-radius:22px;overflow:hidden;min-height:220px;padding:26px 28px;display:flex;align-items:center;gap:20px;border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.4);isolation:isolate;animation:dw-in .45s ease both}
.dw-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(120deg,var(--c1),var(--c2));opacity:.92;z-index:-2}
.dw-hero::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(420px 260px at 82% 40%,rgba(255,255,255,.26),transparent 70%),linear-gradient(90deg,rgba(4,10,22,.65),rgba(4,10,22,.05) 70%)}
.dw-hero-t{flex:1;min-width:0;max-width:520px}
.dw-tag{display:inline-block;font-size:10.5px;letter-spacing:1.2px;text-transform:uppercase;padding:3px 10px;border-radius:20px;background:rgba(255,255,255,.18);backdrop-filter:blur(6px);margin-bottom:10px}
.dw-hero h2{margin:0 0 4px;font-size:32px;line-height:1.1;text-shadow:0 2px 18px rgba(0,0,0,.4)}
.dw-hero p{margin:0 0 16px;color:rgba(255,255,255,.85);font-size:13px;max-width:440px}
.dw-hero .dw-btn{padding:11px 22px;font-size:14px}
.dw-hero-art{flex:none;width:170px;height:170px;display:flex;align-items:center;justify-content:center;animation:dw-float 5s ease-in-out infinite;filter:drop-shadow(0 18px 30px rgba(0,0,0,.45))}
.dw-hero-art img,.dw-hero-art svg{width:140px;height:140px;object-fit:contain}
.dw-hero-art span{font-size:100px;line-height:1}
.dw-dots{position:absolute;left:28px;bottom:12px;display:flex;gap:6px}
.dw-dots button{width:8px;height:8px;border-radius:8px;border:0;padding:0;background:rgba(255,255,255,.4);cursor:pointer;transition:width .25s,background .25s}
.dw-dots button.on{width:24px;background:#fff}
.dw-h{display:flex;align-items:baseline;gap:10px;margin:22px 0 12px}
.dw-h h3{margin:0;font-size:17px}.dw-h span{color:var(--dw-sub);font-size:12px}
.dw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.dw-card{position:relative;border-radius:18px;overflow:hidden;background:var(--dw-panel);border:1px solid var(--dw-line);display:flex;flex-direction:column;transition:transform .2s,box-shadow .25s,border-color .2s;animation:dw-in .4s ease both}
.dw-card:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.22);box-shadow:0 16px 36px rgba(0,0,0,.45),0 0 0 1px color-mix(in srgb,var(--c1) 50%,transparent)}
.dw-card.inst{border-color:rgba(34,197,94,.28)}.dw-card.dim{opacity:.6}
.dw-art{position:relative;height:100px;display:flex;align-items:center;justify-content:center;background:radial-gradient(120px 80px at 50% 60%,rgba(255,255,255,.25),transparent 70%),linear-gradient(135deg,var(--c1),var(--c2))}
.dw-art img,.dw-art svg{width:58px;height:58px;object-fit:contain;filter:drop-shadow(0 8px 12px rgba(0,0,0,.4));transition:transform .25s}
.dw-art span.e{font-size:44px;line-height:1;transition:transform .25s}
.dw-card:hover .dw-art img,.dw-card:hover .dw-art svg,.dw-card:hover .dw-art span.e{transform:scale(1.12) rotate(-3deg)}
.dw-badge{position:absolute;top:8px;left:8px;font-size:10.5px;padding:2px 9px;border-radius:20px;background:rgba(4,10,22,.55);backdrop-filter:blur(6px);color:#fff;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dw-ok{position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;background:#22c55e;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 4px 10px rgba(34,197,94,.5)}
.dw-ok svg{width:14px!important;height:14px!important;stroke-width:3;filter:none!important;transform:none!important}
.dw-cb{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
.dw-cb b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dw-cb p{margin:0;color:var(--dw-sub);font-size:12px}
.dw-act{display:flex;gap:6px;margin-top:auto;padding-top:6px}.dw-act .dw-btn{flex:1;padding:7px 8px;font-size:12px;border-radius:10px}.dw-act .dw-btn.del,.dw-act .dw-btn.tg{flex:none}
.dw-chips{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 4px}
.dw-chip{padding:5px 13px;border-radius:16px;cursor:pointer;font:inherit;font-size:12px;border:1px solid var(--dw-line);background:transparent;color:#b8cde2;transition:background .15s}
.dw-chip:hover{background:rgba(255,255,255,.08)}.dw-chip.on{background:rgba(34,211,238,.18);border-color:rgba(34,211,238,.5);color:#67e8f9}
.dw-banner{display:flex;align-items:center;gap:16px;padding:16px 20px;border-radius:18px;margin-top:16px;background:linear-gradient(120deg,rgba(168,85,247,.22),rgba(244,63,94,.12));border:1px solid var(--dw-line)}
.dw-banner .ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);flex:none}
.dw-banner .tx{flex:1;min-width:0}.dw-banner b{display:block;font-size:15px}.dw-banner span{color:#b9b3d6;font-size:12px}
.dw-banner .dw-btn{background:linear-gradient(135deg,#8b5cf6,#d946ef);box-shadow:0 6px 18px rgba(168,85,247,.35)}
.dw-row{display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:14px;background:var(--dw-panel);border:1px solid var(--dw-line);margin-bottom:8px;font-size:13px}
.dw-row .tx{flex:1;min-width:0}.dw-row .on{color:#4ade80}.dw-row .off{color:#fda4af}.dw-row .dt{color:var(--dw-sub);font-size:12px}
.dw-pack{padding:18px;border-radius:18px;background:var(--dw-panel);border:1px solid var(--dw-line);display:flex;flex-direction:column;gap:6px;transition:transform .2s,border-color .2s}
.dw-pack:hover{transform:translateY(-3px);border-color:rgba(34,211,238,.35)}.dw-pack.all{border-color:rgba(34,197,94,.35)}
.dw-pack .em{font-size:34px;line-height:1.1}.dw-pack b{font-size:15.5px}.dw-pack p{margin:0;color:var(--dw-sub);font-size:12px;min-height:30px}
.dw-pack .ls{color:#b8cde2;font-size:11.5px}
.dw-empty{text-align:center;padding:50px 20px;color:var(--dw-sub);grid-column:1/-1}
.dw-empty h4{margin:10px 0 4px;color:#fff;font-size:16px}
.dw-pad{padding-top:10px}
@keyframes dw-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes dw-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}
@container dw (max-width:760px){.dw-side{width:64px;padding:12px 8px}.dw-brand div,.dw-nav .lb,.dw-nav .n,.dw-sec,.dw-sidefoot .t{display:none}.dw-nav{justify-content:center;padding:10px}.dw-brand{justify-content:center;padding:2px 0 12px}.dw-hero-art{display:none}.dw-hero{min-height:190px;padding:20px}.dw-hero h2{font-size:25px}.dw-top{padding:12px 14px 6px}.dw-body{padding:8px 14px 20px}}
@media (prefers-reduced-motion:reduce){.dw-root *{animation:none!important;transition:none!important}}
`;
        function dwEnsureStyle() {
            if (document.getElementById('dw-style')) return;
            const st = document.createElement('style'); st.id = 'dw-style'; st.textContent = DW_CSS; document.head.appendChild(st);
        }
        function dwIco(n) {
            const P = {
                compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
                check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
                box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
                users: '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2.5 19c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2M15 14.2c3.5-.6 6.5 1.2 6.5 4.8"/>',
                clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
                tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.3"/>',
                pad: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 10v4M6 12h4"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="13" r="1"/>',
                search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
                dl: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
                play: '<path d="M7 4.5v15l12-7.500z" fill="currentColor"/>',
                trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
                eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
                eyeoff: '<path d="M3 3l18 18M10.5 5.7c.5-.1 1-.2 1.5-.2 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.2 3.9M6.6 7.2C4 9 2.5 12 2.5 12s3.500 6.500 9.500 6.500c1.600 0 3-.4 4.200-1"/>'
            };
            return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
        }
        function dwLogo(px) {
            return `<svg class="dw-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${px}" height="${px}" aria-hidden="true"><defs>
<linearGradient id="dwla" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e7490"/><stop offset=".55" stop-color="#2563eb"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
<linearGradient id="dwlb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect x="4" y="4" width="120" height="120" rx="28" fill="url(#dwla)"/><rect x="4" y="4" width="120" height="120" rx="28" fill="url(#dwlb)"/>
<rect x="4.75" y="4.75" width="118.5" height="118.5" rx="27.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>
<path d="M30 46h68l-6 46H36z" fill="#fff" fill-opacity=".95"/><path d="M46 46c0-10 8-18 18-18s18 8 18 18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
<path d="M64 58v20M55 70l9 9 9-9" fill="none" stroke="#2563eb" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        }
        function dwColors(id) {
            let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997;
            const hue = 170 + (h % 115);
            return [`hsl(${hue} 80% 50%)`, `hsl(${(hue + 38) % 360} 80% 34%)`];
        }
        const DW_CAT_KEYS = { 'oyun': 'dw.cat_game', 'verimlilik': 'dw.cat_productivity', 'internet': 'dw.cat_internet', 'sistem': 'dw.cat_system', 'araç': 'dw.cat_tool', 'arac': 'dw.cat_tool', 'medya': 'dw.cat_media', 'ofis': 'dw.cat_office', 'güvenlik': 'dw.cat_security', 'guvenlik': 'dw.cat_security', 'eğitim': 'dw.cat_education', 'egitim': 'dw.cat_education', 'education': 'dw.cat_education' };
        function dwCat(a) {
            const raw = String(a.category || '');
            const k = DW_CAT_KEYS[raw.toLocaleLowerCase('tr')];
            return k ? t(k, raw) : raw;
        }
        const dwStoreApps = () => BerkeDW.apps.filter(a => !a.store);

        function dwCard(app, i) {
            const E = (s) => Security.escapeHtml(String(s));
            const [c1, c2] = dwColors(app.id);
            const hidden = app.installed && app.visible === false;
            const act = app.installed
                ? `<button class="dw-btn open" data-act="open" data-id="${E(app.id)}">${dwIco('play')}${E(tl('l.berke_dw.open'))}</button>
                   <button class="dw-btn ghost tg" data-act="toggle" data-id="${E(app.id)}" title="${E(hidden ? t('dw.show', 'Göster') : t('dw.hide', 'Gizle'))}">${dwIco(hidden ? 'eye' : 'eyeoff')}</button>
                   <button class="dw-btn del" data-act="remove" data-id="${E(app.id)}" title="${E(BerkeDW.isCustomGame(app.id) ? t('dw.delete_game_btn', 'Sil') : t('dw.uninstall', 'Kaldır'))}">${dwIco('trash')}</button>`
                : `<button class="dw-btn get" data-act="install" data-id="${E(app.id)}">${dwIco('dl')}${E(t('dw.install', 'Yükle'))}</button>`;
            return `<div class="dw-card${app.installed ? ' inst' : ''}${hidden ? ' dim' : ''}" style="--c1:${c1};--c2:${c2};animation-delay:${Math.min(i, 14) * 25}ms">
                <div class="dw-art"><span class="dw-badge">${E(dwCat(app))}</span>${app.installed ? `<span class="dw-ok">${dwIco('check')}</span>` : ''}${appIconHtml(app.id, app.icon, 58)}</div>
                <div class="dw-cb"><b title="${E(app.name)}">${E(app.name)}</b>
                <p>${E(app.installed ? (hidden ? t('dw.hidden_badge', 'Gizli') : t('dwx.installed', 'Yüklendi')) : tl('l.berke_dw.one_click_install'))}</p>
                <div class="dw-act">${act}</div></div></div>`;
        }

        function dwFeatured() {
            const day = new Date().toDateString();
            const hash = (s) => { let h = 0; for (const ch of s) h = (h * 33 + ch.charCodeAt(0)) % 100003; return h; };
            let list = dwStoreApps().filter(a => !a.installed && a.id !== 'dw');
            if (list.length < 3) list = dwStoreApps().filter(a => a.id !== 'dw');
            return list.sort((a, b) => hash(a.id + day) - hash(b.id + day)).slice(0, 4);
        }
        function dwHeroHtml(S) {
            const E = (s) => Security.escapeHtml(String(s));
            const feats = dwFeatured(); if (!feats.length) return '';
            const f = feats[(S.feat || 0) % feats.length];
            const [c1, c2] = dwColors(f.id);
            const btn = f.installed
                ? `<button class="dw-btn open" data-act="open" data-id="${E(f.id)}">${dwIco('play')}${E(tl('l.berke_dw.open'))}</button>`
                : `<button class="dw-btn get" data-act="install" data-id="${E(f.id)}">${dwIco('dl')}${E(t('dw.install', 'Yükle'))}</button>`;
            return `<section class="dw-hero" style="--c1:${c1};--c2:${c2}"><div class="dw-hero-t"><span class="dw-tag">✨ ${E(tl('l.berke_dw.featured'))} · ${E(dwCat(f))}</span>
                <h2>${E(f.name)}</h2>
                <p>${E(tl('l.berke_dw.picked_for_berkeos_install_it_in_one'))}</p>
                ${btn}</div>
                <div class="dw-hero-art">${appIconHtml(f.id, f.icon, 140)}</div>
                <div class="dw-dots">${feats.map((_, i) => `<button data-act="feat" data-i="${i}" class="${i === ((S.feat || 0) % feats.length) ? 'on' : ''}" aria-label="${i + 1}"></button>`).join('')}</div></section>`;
        }

        function dwPaintSide(root) {
            const S = window.__dwState, E = (s) => Security.escapeHtml(String(s));
            const apps = dwStoreApps();
            const cats = [...new Set(apps.map(dwCat))];
            const instN = apps.filter(a => a.installed).length;
            const oyun = BerkeDW.apps.filter(a => a.store === 'berkeoyun');
            const nav = (view, cat, ic, label, n) => {
                const on = S.view === view && (view !== 'market' || (S.cat || '') === cat);
                return `<button class="dw-nav${on ? ' on' : ''}" data-act="nav" data-view="${view}" data-cat="${E(cat)}" title="${E(label)}"><span class="ico">${dwIco(ic)}</span><span class="lb">${E(label)}</span>${n != null ? `<em class="n">${n}</em>` : ''}</button>`;
            };
            root.querySelector('.dw-side').innerHTML = `
                <div class="dw-brand">${dwLogo(38)}<div><b>BerkeDW</b><small>${E(t('dw.market_title', 'Uygulama Marketi'))}</small></div></div>
                ${nav('market', '', 'compass', tl('l.berke_dw.discover'), apps.length)}
                ${nav('market', '__installed', 'check', t('dwx.installed_2', 'Yüklü'), instN)}
                <div class="dw-sec">${E(tl('l.berke_dw.categories'))}</div>
                ${cats.map(c => nav('market', c, 'tag', c, apps.filter(a => dwCat(a) === c).length)).join('')}
                <div class="dw-sec">${E(tl('l.berke_dw.more'))}</div>
                ${nav('packs', '', 'box', t('dwx.packs', 'Paketler'))}
                ${nav('community', '', 'users', t('dwx.community', 'Topluluk'))}
                ${nav('history', '', 'clock', t('dwx.history', 'Geçmiş'))}
                <button class="dw-nav" data-act="oyun" title="BerkeOyun"><span class="ico">${dwIco('pad')}</span><span class="lb">BerkeOyun</span><em class="n">${oyun.length}</em></button>
                <div class="dw-sidefoot"><div class="t" style="font-size:12px;color:var(--dw-sub)">${instN}/${apps.length} ${E(t('dw.installed_count_suffix', 'yüklü'))}</div>
                <div class="dw-meter"><i style="width:${apps.length ? Math.round(instN / apps.length * 100) : 0}%"></i></div></div>`;
        }

        function dwPaintBody(root) {
            const S = window.__dwState, E = (s) => Security.escapeHtml(String(s));
            const host = root.querySelector('.dw-body');
            const top = root.querySelector('.dw-top');
            if (top) top.style.display = S.view === 'market' ? '' : 'none';
            const oldScroll = host.scrollTop;
            let html = '';
            if (S.view === 'packs') {
                html = `<div class="dw-h"><h3>${E(t('dwx.packs', 'Paketler'))}</h3><span>${E(tl('l.berke_dw.install_several_apps_at_once'))}</span></div><div class="dw-grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">` +
                BerkeDW.PACKS.map(p => {
                    const apps = BerkeDW.packApps(p), inst = apps.filter(a => a.installed).length, all = inst === apps.length;
                    return `<div class="dw-pack${all ? ' all' : ''}"><div class="em">${p.icon}</div><b>${E(p.name)}</b><p>${E(p.desc)}</p>
                        <div class="ls">${apps.map(a => E(a.name)).join(' · ')}</div>
                        <div class="dw-meter"><i style="width:${apps.length ? Math.round(inst / apps.length * 100) : 0}%"></i></div>
                        <div style="color:#67e8f9;font-size:11.5px">${inst}/${apps.length} ${E(t('dw.installed_count_suffix', 'yüklü'))}</div>
                        <div class="dw-act"><button class="dw-btn get" data-act="packin" data-id="${E(p.id)}" ${all ? 'disabled' : ''}>${dwIco('dl')}${E(t('dwx.install_all', 'Hepsini Yükle'))}</button>
                        <button class="dw-btn del" data-act="packrm" data-id="${E(p.id)}" ${inst ? '' : 'disabled'} title="${E(t('dwx.remove', 'Kaldır'))}">${dwIco('trash')}</button></div></div>`;
                }).join('') + `</div>`;
            } else if (S.view === 'community') {
                html = `<div class="dw-pad">${(window.Lite5 && Lite5.community) ? Lite5.community.renderHtml() : ''}</div>`;
            } else if (S.view === 'history') {
                const h = BerkeDW.history();
                const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
                html = `<div class="dw-h"><h3>${E(t('dwx.history', 'Geçmiş'))}</h3><span>${E(t('dwx.recent_installs_and_removals', 'Son yükleme ve kaldırma işlemleri'))}</span>${h.length ? `<button class="dw-btn ghost sm" style="margin-left:auto" data-act="clearhist">${E(t('dwx.clear', 'Temizle'))}</button>` : ''}</div>` +
                    (h.length ? h.map(e => `<div class="dw-row"><span class="tx"><b>${E(e.name)}</b></span><span class="${e.action === 'install' ? 'on' : 'off'}">${E(e.action === 'install' ? t('dwx.installed', 'Yüklendi') : t('dwx.removed', 'Kaldırıldı'))}</span><span class="dt">${E(new Date(e.date).toLocaleString(loc))}</span></div>`).join('')
                    : `<div class="dw-empty">${dwLogo(56)}<h4>${E(t('dwx.no_records_yet', 'Henüz kayıt yok.'))}</h4></div>`);
            } else {
                const q = (S.q || '').trim();
                let list = BerkeDW.search(q).filter(a => !a.store);
                if (S.cat === '__installed') list = list.filter(a => a.installed);
                else if (S.cat) list = list.filter(a => dwCat(a) === S.cat);
                const browsing = !q && !S.cat;
                const oyun = BerkeDW.apps.filter(a => a.store === 'berkeoyun');
                const title = q ? tl('l.berke_dw.search_results') : (S.cat === '__installed' ? t('dwx.installed_2', 'Yüklü') : (S.cat || tl('l.berke_dw.all_apps')));
                html = (browsing ? `<div class="dw-hero-slot">${dwHeroHtml(S)}</div>` : '') +
                    (browsing ? `<div class="dw-banner"><div class="ic">${dwIco('pad')}</div><div class="tx"><b>BerkeOyun</b><span>${E(tl('l.berke_dw.n_games_live_in_the_berkeoyun_store', { n: oyun.length }))} (${oyun.filter(a => a.installed).length}/${oyun.length} ${E(t('dw.installed_count_suffix', 'yüklü'))})</span></div>
                        <button class="dw-btn" data-act="oyun">${E(tl('l.berke_dw.open_berkeoyun'))}</button></div>` : '') +
                    `<div class="dw-h"><h3>${E(title)}</h3><span>${list.length} ${E(tl('l.berke_dw.apps'))}</span></div>` +
                    `<div class="dw-grid">` + (list.length ? list.map(dwCard).join('') : `<div class="dw-empty">${dwLogo(56)}<h4>${E(t('dwx.no_results', 'Sonuç bulunamadı.'))}</h4></div>`) + `</div>`;
            }
            host.innerHTML = html;
            host.scrollTop = oldScroll;
            if (S.view === 'community' && window.Lite5 && Lite5.community) Lite5.community.wire(host);
        }

        function dwWire(root) {
            const S = window.__dwState;
            root.addEventListener('click', (ev) => {
                const el = ev.target.closest('[data-act]'); if (!el || !root.contains(el)) return;
                const act = el.dataset.act, id = el.dataset.id;
                if (act === 'nav') { Object.assign(S, { view: el.dataset.view, cat: el.dataset.cat || '' }); if (S.view !== 'market') S.q = ''; const inp = root.querySelector('.dw-q'); if (inp && S.view !== 'market') inp.value = ''; renderDwMarket(); }
                else if (act === 'install') BerkeDW.install(id);
                else if (act === 'remove') BerkeDW.uninstall(id);
                else if (act === 'toggle') BerkeDW.toggleVisibility(id);
                else if (act === 'open') openApp(id);
                else if (act === 'packin') BerkeDW.installPack(id);
                else if (act === 'packrm') BerkeDW.removePack(id);
                else if (act === 'clearhist') BerkeDW.clearHistory();
                else if (act === 'oyun') openApp('berkeoyun');
                else if (act === 'feat') { S.feat = parseInt(el.dataset.i, 10) || 0; dwPaintHero(root); }
            });
            const inp = root.querySelector('.dw-q');
            inp.addEventListener('input', () => {
                S.q = inp.value;
                if (S.view !== 'market') S.view = 'market';
                dwPaintSide(root); dwPaintBody(root);
            });
        }
        function dwPaintHero(root) {
            const slot = root.querySelector('.dw-hero-slot'); if (!slot) return;
            slot.innerHTML = dwHeroHtml(window.__dwState);
        }
        function dwAutoplay() {
            if (window.__dwTimer) return;
            window.__dwTimer = setInterval(() => {
                const root = document.querySelector('.window[data-app="dw"] .dw-root');
                if (!root) { clearInterval(window.__dwTimer); window.__dwTimer = null; return; }
                if (root.querySelector('.dw-hero:hover') || !root.querySelector('.dw-hero-slot')) return;
                const S = window.__dwState; S.feat = ((S.feat || 0) + 1) % Math.max(1, dwFeatured().length);
                dwPaintHero(root);
            }, 6000);
        }

        function renderDwMarket() {
            const win = document.querySelector('.window[data-app="dw"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            if (!body) return;
            dwEnsureStyle();
            const S = window.__dwState; if (S.q == null) S.q = '';
            let root = body.querySelector('.dw-root');
            if (!root) {
                body.style.padding = '0';
                body.innerHTML = `<div class="dw-root"><aside class="dw-side"></aside><main class="dw-main"><div class="dw-top"><label class="dw-search">${dwIco('search')}<input id="dw-search" class="dw-q" value="${Security.escapeHtml(S.q)}" placeholder="${Security.escapeHtml(t('dw.search_placeholder', 'Uygulama ara...'))}" autocomplete="off" spellcheck="false"></label></div><div class="dw-body"></div></main></div>`;
                root = body.querySelector('.dw-root');
                dwWire(root); dwAutoplay();
            }
            dwPaintSide(root); dwPaintBody(root);
        }
