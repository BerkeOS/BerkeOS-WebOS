
const CommandPalette = {
    RECENT_KEY: 'lite2_cmdpal_recent',
    open: false, items: [], sel: 0, query: '',

    _recent: function() { return LiteStore.get(this.RECENT_KEY, {}) || {}; },
    _bump: function(id) {
        const r = this._recent();
        r[id] = (r[id] || 0) + 1;
        LiteStore.set(this.RECENT_KEY, r);
    },

    ALIAS_KEY: 'lite2_cmdpal_aliases',
    _aliases: function() { return LiteStore.get(this.ALIAS_KEY, {}) || {}; },
    _aliasWordsFor: function(appId) {
        const a = this._aliases();
        return Object.keys(a).filter(k => a[k] === appId).join(' ');
    },
    addAlias: function() {
        const alias = (window.prompt(tl('l.command_palette.alias_e_g_sound')) || '').trim().toLowerCase();
        if (!alias) return;
        const appId = (window.prompt(tl('l.command_palette.app_id_e_g_music')) || '').trim().toLowerCase();
        const known = BerkeDW.apps.some(a => a.id === appId);
        if (!known) {
            if (typeof showNotification === 'function') showNotification('❌', tl('l.command_palette.no_such_app'), '❌');
            return;
        }
        const a = this._aliases();
        a[alias] = appId;
        LiteStore.set(this.ALIAS_KEY, a);
        if (typeof showNotification === 'function') showNotification('🔤', alias + ' → ' + appId, '🔤', true);
    },

    _wakeLock: null,
    toggleKeepAwake: async function() {
        const notify = (m) => { if (typeof showNotification === 'function') showNotification('☕', m, '☕', true); };
        if (!('wakeLock' in navigator)) {
            notify(tl('l.command_palette.this_browser_does_not_support_keepin'));
            return;
        }
        if (this._wakeLock) {
            try { await this._wakeLock.release(); } catch (e) {}
            this._wakeLock = null;
            notify(tl('l.command_palette.screen_back_to_normal'));
            return;
        }
        try {
            this._wakeLock = await navigator.wakeLock.request('screen');
            this._wakeLock.addEventListener('release', () => { this._wakeLock = null; });
            notify(tl('l.command_palette.keeping_the_screen_awake'));
        } catch (e) {
            notify(tl('l.command_palette.could_not_keep_the_screen_awake'));
        }
    },

    apps: function() {
        return BerkeDW.apps.filter(a => a.installed !== false).map(a => ({
            id: 'app:' + a.id, group: 'apps', icon: a.icon, title: a.name, sub: tl('l.command_palette.app'),
            keys: a.id + ' ' + (a.category || '') + ' ' + this._aliasWordsFor(a.id), run: () => openApp(a.id)
        }));
    },
    commands: function() {
        const c = [];
        const add = (id, icon, title, keys, run, kb) => c.push({ id: 'cmd:' + id, group: 'commands', icon, title, keys: keys + ' ' + title, run, kb, sub: tl('l.berkestudio.command') });
        const themeIsLight = () => (BerkeOS.store.theme === 'BerkeLight');
        add('dark', '🌙', tl('l.command_palette.switch_to_dark_mode'), 'dark mode karanlık tema koyu dunkel sombre', () => applyTheme('BerkeDark'));
        add('light', '☀️', tl('l.command_palette.switch_to_light_mode'), 'light mode açık tema hell clair', () => applyTheme('BerkeLight'));
        add('toggletheme', '🎨', tl('l.command_palette.toggle_theme_light_dark'), 'toggle theme tema', () => applyTheme(themeIsLight() ? 'BerkeDark' : 'BerkeLight'));
        Object.keys(typeof Themes !== 'undefined' ? Themes : {}).forEach(k => add('theme_' + k, '🎨', tl('l.command_palette.theme') + k.replace('Berke', ''), 'theme tema ' + k, () => applyTheme(k)));
        add('personalization', '🎛️', tl('l.personalization.personalization_center'), 'kişiselleştirme personalisierung personnalisation personalization otomatik tema imleç cursor ses sound paket pack', () => openApp('personalization'));
        add('terminal', '💻', tl('l.command_palette.open_terminal'), 'terminal cli konsol', () => openApp('terminal'));
        add('wallpaper', '🖼️', tl('l.command_palette.change_wallpaper'), 'wallpaper duvar kağıdı hintergrund fond', () => { if (typeof pickWallpaperPhoto === 'function') pickWallpaperPhoto(); else openApp('wallpaper-editor'); });
        add('keepawake', '☕', tl('l.command_palette.keep_screen_awake_toggle'), 'wake lock uyku ekran açık kafein awake', () => this.toggleKeepAwake());
        add('alias', '🔤', tl('l.command_palette.add_app_alias'), 'alias takma ad kısayol', () => this.addAlias());
        add('achievements', '🏆', tl('l.command_palette.show_achievements'), 'başarım başarı achievement trophy', () => {
            if (typeof Achievements !== 'undefined' && typeof showNotification === 'function') showNotification('🏆', tl('l.command_palette.unlocked') + Achievements.summary(), '🏆', true);
        });
        add('installapp', '🛒', tl('l.command_palette.install_app'), 'install app yükle kur market dw installieren installer', () => openApp('dw'));
        add('installbko', '📦', tl('l.command_palette.install_bko_package'), 'bko package paket', () => { if (typeof AppPackageManager !== 'undefined') AppPackageManager.promptInstallFromDisk(); });
        add('settings', '⚙️', tl('l.command_palette.open_settings'), 'settings ayarlar einstellungen paramètres', () => openApp('settings'));
        add('settings_export', IconSettings.render('download',{size:15}), tl('l.command_palette.export_all_settings_json'), 'export backup ayar yedek dışa aktar einstellungen sicherung paramètres sauvegarde', () => { if (typeof SettingsBackup !== 'undefined') SettingsBackup.exportAll(); });
        add('settings_import', IconSettings.render('upload',{size:15}), tl('l.command_palette.import_settings_json'), 'import backup restore ayar yedek içe aktar geri yükle einstellungen importieren paramètres importer', () => { if (typeof SettingsBackup !== 'undefined') SettingsBackup.pickAndImport(); });
        if (typeof LiveWallpaper !== 'undefined') {
            const lwWord = tl('l.command_palette.live_wallpaper');
            const lwKeys = 'canlı duvar kağıdı live wallpaper hintergrund fond animé animation ';
            add('lw_off', IconSettings.render('x', {size:15}), lwWord + tl('l.command_palette.off'), lwKeys + 'kapat off aus', () => LiveWallpaper.setMode('off'));
            add('lw_next', IconSettings.render('wave', {size:15}), lwWord + tl('l.command_palette.next_mode'), lwKeys + 'sonraki next nächster suivant değiştir', () => {
                const ids = LiveWallpaper._modeList().map(m => m[0]); const i = ids.indexOf(LiveWallpaper.mode);
                LiveWallpaper.setMode(ids[(i + 1) % ids.length]);
            });
            LiveWallpaper._modeList().forEach(([id, icon]) => add('lw_mode_' + id, IconSettings.render(icon, {size:15}), lwWord + LiveWallpaper.modeLabel(id), lwKeys + id, () => LiveWallpaper.setMode(id)));
            add('lw_music', IconSettings.render('music', {size:15}), lwWord + tl('l.command_palette.toggle_music_reaction'), lwKeys + 'müzik music musik musique tepki reaction', () => LiveWallpaper.setMusic(!LiveWallpaper.isMusic()));
            Object.keys(LiveWallpaper.BUILTIN).forEach(k => add('lw_pr_' + k, IconSettings.render('bookmark', {size:15}), lwWord + tl('l.command_palette.preset') + t('settings.lw_pr_' + k, k), lwKeys + 'preset ön tanım voreinstellung préréglage ' + k, () => LiveWallpaper.applyPreset(LiveWallpaper.BUILTIN[k])));
        }
        add('calculator', '🧮', tl('l.command_palette.run_calculator'), 'calculator hesap makinesi rechner calculatrice', () => openApp('calculator'));
        add('dnd', '🔕', tl('l.command_palette.toggle_do_not_disturb'), 'dnd focus rahatsız etme nicht stören', () => { if (typeof toggleDND === 'function') toggleDND(); });
        add('focus', '🎯', tl('l.command_palette.focus_mode_start_25_min_stop'), 'focus odak mode concentration fokus pomodoro', () => { if (typeof FocusMode !== 'undefined') FocusMode.toggle(25); });
        add('pomodoro', '🍅', tl('l.command_palette.pomodoro_tasks_clock'), 'pomodoro görev yapılacaklar todo task odak', () => { openApp('clock'); setTimeout(() => { if (typeof clockSwitchTab === 'function') clockSwitchTab('pomodoro'); }, 250); });
        add('hotcorners', '📐', tl('l.command_palette.hot_corners_settings'), 'hot corners köşe sıcak köşe', () => { if (typeof HotCorners !== 'undefined') HotCorners.openSettings(); });
        add('trashpolicy', '🗑️', tl('l.command_palette.auto_clean_the_recycle_bin_now'), 'çöp kutusu trash temizle otomatik', () => { if (typeof TrashPolicy !== 'undefined') TrashPolicy.runNow(true); });
        add('night', '🌙', tl('l.command_palette.toggle_night_mode'), 'night mode gece nacht nuit', () => LiteSys.set('night', !LiteSys.state.night));
        add('br_up', '☀️', tl('l.command_palette.increase_brightness'), 'brightness parlaklık helligkeit luminosité artır', () => { if (typeof Brightness !== 'undefined') Brightness.step(1); });
        add('br_down', '🌑', tl('l.command_palette.decrease_brightness'), 'brightness parlaklık helligkeit luminosité azalt karart', () => { if (typeof Brightness !== 'undefined') Brightness.step(-1); });
        add('br_reset', '☀️', tl('l.command_palette.reset_brightness_to_100'), 'brightness parlaklık reset sıfırla', () => { if (typeof Brightness !== 'undefined') Brightness.set(100); });
        add('reduce', '🎞️', tl('l.command_palette.toggle_reduce_animations'), 'animation reduce motion animasyon', () => LiteSys.set('reduceMotion', !LiteSys.state.reduceMotion));
        [['saver', '🔋', tl('l.automation.power_saver')], ['balanced', '⚖️', tl('l.automation.balanced')], ['performance', '⚡', tl('l.automation.performance')]]
            .forEach(([m, ic, lb]) => add('power_' + m, ic, tl('l.command_palette.power_mode') + lb, 'power mode güç performans energie', () => PowerModes.set(m)));
        add('screenshot', '📸', tl('l.command_palette.take_screenshot'), 'screenshot ekran görüntüsü capture', () => { if (typeof takeScreenshot === 'function') takeScreenshot(); });
        add('quick', '🎛️', tl('l.command_palette.open_quick_actions'), 'quick actions control center hızlı', () => { if (typeof QuickActions !== 'undefined') QuickActions.toggle(); });
        add('welcometour', '🐾', tl('l.command_palette.welcome_tour_with_berkeos_pet'), 'tur tanıtım hoş geldin rehber tour welcome guide intro pet visite bienvenue willkommen', () => { if (typeof window.startWelcomeTour === 'function') window.startWelcomeTour(true); });
        add('drop', '📡', tl('l.command_palette.berkedrop_send_receive_files'), 'airdrop berkedrop share paylaş', () => AirDrop.open());
        add('notifs', '🔔', tl('l.command_palette.open_notification_center'), 'notification bildirim benachrichtigung', () => showNotificationPanel());
        add('lock', IconSettings.render('lock',{size:15}), tl('l.command_palette.lock_screen'), 'lock kilit sperren verrouiller', () => { if (typeof lockScreen === 'function') lockScreen(); });
        add('session', IconSettings.render('refresh',{size:15}), tl('l.command_palette.reopen_last_session'), 'session restore oturum sitzung', () => SessionRestore.restoreLastBoot());
        add('savews', '🧩', tl('l.command_palette.save_current_layout_as_workspace'), 'workspace kaydet save arbeitsbereich', () => Workspaces.uiSaveWorkspace());
        add('repair', '🛠️', tl('l.command_palette.repair_berkeos'), 'repair onar reparieren réparer', () => openApp('repairassistant'));
        add('run', '▶', tl('l.command_palette.run'), 'run çalıştır win+r ausführen exécuter', () => RunDialog.open());
        add('webamp', '🎧', tl('l.command_palette.webamp_player'), 'webamp winamp müzik music player çalar lecteur musik', () => openApp('webamp'));
        if (typeof Lite5 !== 'undefined') Lite5.paletteCommands(add, L);
        add('whiteboard', '🖍️', tl('l.command_palette.whiteboard'), 'whiteboard tahta çizim draw sketch', () => openApp('whiteboard'));
        add('weather', '🌦️', tl('l.command_palette.weather'), 'weather hava durumu wetter météo', () => openApp('weather'));
        add('worldclock', '🌍', tl('l.command_palette.world_clock'), 'world clock dünya saati zeit horloge', () => openApp('worldclock'));
        add('devtools', '🧰', tl('l.command_palette.dev_tools'), 'devtools console eruda geliştirici konsol', () => openApp('devtools'));
        add('solitaire', '🃏', 'Solitaire', 'solitaire kart card game', () => openApp('solitaire'));
        add('pinball', '🎯', 'Pinball', 'pinball oyun game', () => openApp('pinball'));
        add('xox', '❌', 'XOX', 'xox tictactoe tic tac toe oyun game', () => openApp('xox'));
        add('battleship', '⚓', tl('l.berke_dw.battleship'), 'amiral batti battleship gemi schiffe versenken bataille navale oyun game', () => openApp('battleship'));
        add('connect4', '🔴', tl('l.berke_dw.connect_4'), 'dortlu bagla connect 4 connect4 vier gewinnt puissance oyun game', () => openApp('connect4'));
        add('dama', '♟️', tl('l.berke_dw.turkish_draughts'), 'dama draughts checkers dame dames oyun game', () => openApp('dama'));
        add('tavla', '🎲', tl('l.berke_dw.backgammon'), 'tavla backgammon zar dice oyun game', () => openApp('tavla'));
        add('rps', '✊', tl('l.berke_dw.rock_paper_scissors'), 'tas kagit makas rock paper scissors schere stein papier pierre feuille ciseaux oyun game', () => openApp('rps'));
        add('hangman', '🔠', tl('l.berke_dw.hangman'), 'adam asmaca hangman galgenmaennchen pendu kelime word oyun game', () => openApp('hangman'));
        add('memory', '🧩', tl('l.berke_dw.memory_cards'), 'hafiza kartlari memory cards gedaechtnis memoire eslestirme oyun game', () => openApp('memory'));
        add('reversi', '⚫', 'Reversi', 'reversi othello oyun game', () => openApp('reversi'));
        add('uno', '🃏', 'Uno', 'uno kart card oyun game', () => openApp('uno'));
        add('tombala', '🎱', 'Tombala', 'tombala bingo cinko oyun game', () => openApp('tombala'));
        add('mafia', '🕵️', 'Mafia', 'mafia werewolf kurt adam oyun game', () => openApp('mafia'));
        add('neonkapan', '🚧', 'NeonKapan', 'neonkapan neon kapan bariyer barricade quoridor labirent maze duvar wall oyun game', () => openApp('neonkapan'));
        add('liveact', '🏝️', tl('l.live_activity.toggle'), 'canlı etkinlikler live activities dynamic island ada aktivitäten activités', () => { try { LiveActivity.toggle(); } catch (e) {  } });
        add('vektor', '🎯', 'SHARDFALL', 'shardfall vektor fps shooter nisanci silah gun 3d arena bot multiplayer p2p oyun game', () => openApp('vektor'));
        add('berkecraft', '⛏️', 'BerkeCraft', 'berkecraft berke craft minecraft blok block sandbox insa build survival hayatta creative yaratici oyun game', () => openApp('berkecraft'));
        add('kaportaball', '⚽', 'KaportaBall', 'kaportaball araba futbol car soccer auto fussball foot voiture', () => openApp('kaportaball'));
        add('vurgun', '🌆', 'VURGUN', 'vurgun kehribar oyun game spiel jeu', () => openApp('vurgun'));
        add('guvercin', '🐦', 'Güvercin Avı 3D', 'guvercin avi pigeon hunt taubenjagd chasse oyun game spiel jeu', () => openApp('guvercin'));
        add('lodos', '🪁', 'Lodos Postası', 'lodos postasi ucurtma kite posta mail post courier kurier courrier halat oyun game spiel jeu', () => openApp('lodos'));
        add('anka', '🔥', 'ANKA', 'anka phoenix phönix phénix istanbul ucus flight flug vol oyun game spiel jeu', () => openApp('anka'));
        add('fener', '🐢', 'FENER', 'fener lighthouse turtle kaplumbaga oyun game spiel jeu', () => openApp('fener'));
        add('neonstorm', '⚡', 'NeonStorm', 'neonstorm neon storm survivor hayatta arena shooter oyun game', () => openApp('neonstorm'));
        add('wordle', '🔤', tl('l.berke_dw.wordle_race'), 'wordle kelime word yaris race oyun game', () => openApp('wordle'));
        add('tetris', '🧱', 'Tetris', 'tetris blok block tetromino bulmaca puzzle oyun game', () => openApp('tetris'));
        add('sudoku', '🔢', 'Sudoku', 'sudoku sayi number bulmaca puzzle mantik logic oyun game', () => openApp('sudoku'));
        add('yapboz', '🧩', 'Yapboz', 'yapboz jigsaw puzzle puzzel bulmaca resim wikipedia oyun game', () => openApp('yapboz'));
        add('snake', '🐍', 'Snake', 'snake yilan yılan serpent schlange oyun game', () => openApp('snake'));
        add('tycoon', '💼', 'BerkeOS Tycoon', 'tycoon idle clicker incremental imparatorluk empire isletme bilgisayar kazanc oyun game', () => openApp('tycoon'));
        add('lite3settings', '⌨️', tl('l.command_palette.shortcuts_look'), 'shortcuts kısayol accent vurgu pet evcil', () => openApp('lite3settings'));
        add('berkeretro', '🕹️', tl('l.berke_retro.retro_game_hall'), 'retro oyun game emulator emülatör nes snes gba gameboy sega playstation dos rom', () => openApp('berkeretro'));
        add('berkelinux', '🐧', tl('l.command_palette.berkelinux_v86'), 'linux v86 sanal makine virtual machine vm alpine emulator emülatör', () => openApp('berkelinux'));
        add('berkeflash', '⚡', 'Berke Flash', 'flash swf ruffle oyun game animasyon', () => openApp('berkeflash'));
        add('berkedos', '💾', tl('l.command_palette.berke_dos'), 'dos exe com bat jsdos dosbox msdos retro oyun game emulator emülatör link', () => openApp('berkedos'));
        add('berkepublish', '📡', tl('l.berke_publish.p2p_publish'), 'p2p publish yayın yayinla site hosting paylaş share webrtc', () => openApp('berkepublish'));
        add('netdiag', '🌐', tl('l.command_palette.network_diagnostics'), 'network diagnostics ağ netzwerk réseau ping dns', () => openApp('netdiag'));
        add('devices', '🔌', tl('l.command_palette.device_center'), 'hardware device donanım cihaz gerät appareil', () => openApp('devicecenter'));
        add('vk', '⌨️', tl('l.command_palette.toggle_on_screen_keyboard'), 'keyboard klavye tastatur clavier onscreen virtual', () => { if (typeof VirtualKeyboard !== 'undefined') VirtualKeyboard.toggle(); });
        add('berkechat', '💬', tl('l.command_palette.berkechat_p2p_chat'), 'chat sohbet mesaj message messenger p2p berkechat', () => openApp('berkechat'));
        add('berkesky', '☁️', 'BerkeSky', 'berkesky sky sosyal medya social feed akış timeline at protocol atproto', () => openApp('berkesky'));
        add('markdown', '🗒️', tl('l.command_palette.markdown_editor'), 'markdown md editor editör önizleme preview', () => openApp('markdown'));
        add('webosstudio', '🪐', 'WebOS Studio', 'webos os studio agaos masaüstü desktop', () => openApp('webosstudio'));
        add('contacts', '📇', 'Rehber', 'rehber kişiler contacts kişi telefon vcard', () => openApp('contacts'));
        add('berkewrapped', '🎁', 'Berke Wrapped', 'wrapped yıl özeti recap istatistik yıllık', () => openApp('berkewrapped'));
        add('berkepack', '🛍️', 'Paket Mağazası', 'paket mağaza tema berkepack pack store paylaş', () => openApp('berkepack'));
        add('fontviewer', '🔤', tl('l.command_palette.font_viewer'), 'font yazı tipi ttf otf woff typeface', () => openApp('fontviewer'));
        add('pdfreader', '📕', tl('l.command_palette.pdf_reader'), 'pdf reader okuyucu leser lecteur document', () => openApp('pdfreader'));
        add('presentation', '📽️', tl('l.command_palette.presentation'), 'sunum presentation slide slayt powerpoint präsentation présentation diapo', () => openApp('presentation'));
        (Workspaces.ws || []).forEach(w => add('ws_' + w.id, '🧩', tl('l.command_palette.workspace') + w.name, 'workspace çalışma alanı ' + w.name, () => Workspaces.loadWorkspace(w.id)));
        (Workspaces.groups || []).forEach(g => add('grp_' + g.id, '🪟', tl('l.command_palette.window_group') + g.name, 'group grup gruppe groupe ' + g.name, () => Workspaces.launchGroup(g.id)));
        return c;
    },
    settingsItems: function() {
        const tabs = [['home', '🏠', 'settings.tab_home', 'Giriş'], ['personalization', '🎨', 'settings.tab_personalization', 'Kişiselleştirme'], ['advanced', '🛠️', 'settings.tab_advanced', 'Gelişmiş Ayarlar'],
            ['ai', '🤖', 'settings.tab_ai', 'Yapay Zeka'], ['apps', '🧩', 'settings.tab_apps', 'Uygulamalar ve Oyunlar'], ['security', '🛡️', 'settings.tab_security', 'Gizlilik ve Güvenlik'],
            ['system', '⚡', 'settings.tab_system', 'Sistem ve Bakım'], ['language', '🌐', 'settings.tab_language', 'Dil ve Bölge']];
        return tabs.map(([id, ic, key, fb]) => ({
            id: 'set:' + id, group: 'settings', icon: ic, title: t(key, fb), sub: tl('l.command_palette.setting'), keys: 'settings ayar ' + id,
            run: () => { openApp('settings'); setTimeout(() => { if (typeof switchSettingsTab === 'function') switchSettingsTab(id); }, 200); }
        }));
    },
    fileItems: function(q) {
        if (typeof VirtualFS === 'undefined' || !q) return [];
        let res = [];
        const tagM = /^tag:\s*(.+)$/i.exec(q);
        if (tagM && typeof FileTags !== 'undefined') res = FileTags.search(tagM[1]);
        else res = VirtualFS.searchFiles(q);
        return res.slice(0, 12).map(r => ({
            id: 'file:' + r.dirPath.join('/') + '/' + r.name, group: 'files', icon: r.type === 'folder' ? IconSettings.render('folder',{size:15}) : (typeof globalSearchIcon === 'function' ? globalSearchIcon(r) : IconSettings.render('file',{size:15})),
            title: r.name, sub: r.pathString, keys: r.name, peek: { name: r.name, dirPath: r.dirPath, type: r.type },
            run: () => {
                VirtualFS.viewingTrash = false;
                if (r.type === 'folder') { VirtualFS.currentPath = r.dirPath.concat(r.name); openApp('explorer'); setTimeout(() => { if (typeof renderExplorer === 'function') renderExplorer(); }, 150); }
                else { VirtualFS.currentPath = r.dirPath.slice(); explorerOpenFile(r.name); }
            }
        }));
    },

    CONTENT_PREFIX: /^(?:in|içerik|icerik|content)\s*:\s*/i,
    _ctimer: null, _ctoken: 0,
    contentItems: function(term, limit) {
        if (!window.ContentSearch || typeof VirtualFS === 'undefined') return { items: [], timedOut: false };
        const res = window.ContentSearch.search(term);
        const items = res.slice(0, limit).map(r => ({
            id: 'content:' + r.dirPath.join('/') + '/' + r.name + ':' + r.lineNo, group: 'content',
            icon: r.type === 'folder' ? '📁' : (typeof globalSearchIcon === 'function' ? globalSearchIcon(r) : '📄'),
            title: r.name + '  :' + r.lineNo,
            sub: (r.before + r.hit + r.after).trim(),
            subHtml: LiteUI.esc(r.before) + '<mark style="background:rgba(255,200,60,.35);color:inherit;border-radius:3px;padding:0 1px">' + LiteUI.esc(r.hit) + '</mark>' + LiteUI.esc(r.after),
            keys: r.name, peek: { name: r.name, dirPath: r.dirPath, type: 'file' },
            run: () => { VirtualFS.viewingTrash = false; VirtualFS.currentPath = r.dirPath.slice(); explorerOpenFile(r.name); }
        }));
        return { items, timedOut: !!res.timedOut };
    },
    _scheduleContent: function() {
        clearTimeout(this._ctimer);
        const tok = ++this._ctoken;
        const raw = (this.query || '').trim();
        const cm = this.CONTENT_PREFIX.exec(raw);
        const onlyContent = !!cm;
        const term = onlyContent ? raw.slice(cm[0].length).trim() : raw;
        if (!window.ContentSearch || term.length < 2) return;
        if (!onlyContent && /^(?:[>?]|ai\s*:|tag:)/i.test(raw)) return;
        this._ctimer = setTimeout(() => {
            if (tok !== this._ctoken || !this.open) return;
            const { items, timedOut } = this.contentItems(term, onlyContent ? 20 : 6);
            if (tok !== this._ctoken || !this.open) return;
            const base = this.items.filter(i => i.group !== 'content');
            if (onlyContent) {
                this.items = items.length ? items : [{ id: 'content-none', group: 'content', icon: '🔎', title: t('cpal.none', 'Eşleşme bulunamadı'), sub: timedOut ? t('cpal.timed_out', 'Arama süre sınırına takıldı; daha belirgin bir kelime dene') : t('cpal.none_sub', 'Metin dosyalarının içinde bu ifade geçmiyor'), run: () => {} }];
                this.sel = 0;
            } else {
                if (!items.length) return;
                const at = base.findIndex(i => i.group === 'ai');
                const selId = this.items[this.sel] && this.items[this.sel].id;
                this.items = at < 0 ? base.concat(items) : base.slice(0, at).concat(items, base.slice(at));
                const keep = selId ? this.items.findIndex(i => i.id === selId) : -1;
                this.sel = keep >= 0 ? keep : 0;
            }
            this.refresh(true);
        }, 220);
    },

    score: function(q, item) {
        const hay = (item.title + ' ' + (item.keys || '')).toLowerCase();
        const t0 = item.title.toLowerCase();
        if (!q) return 1;
        if (t0 === q) return 100;
        if (t0.startsWith(q)) return 80;
        const idx = hay.indexOf(q);
        if (idx >= 0) return 60 - Math.min(idx, 30) * 0.5;
        const words = q.split(/\s+/).filter(Boolean);
        if (words.length > 1 && words.every(w => hay.includes(w))) return 45;
        return 0;
    },

    build: function(raw) {
        let q = raw.trim();
        let mode = 'all';
        if (q.startsWith('>')) { mode = 'commands'; q = q.slice(1).trim(); }
        const cm = this.CONTENT_PREFIX.exec(q);
        if (cm) {
            const term = q.slice(cm[0].length).trim();
            return [{ id: 'content-hint', group: 'content', icon: '🔎', title: term.length >= 2
                ? t('cpal.searching', 'Dosya içeriğinde aranıyor…') : t('cpal.in_hint', 'Dosya içinde ara: en az 2 harf yaz'),
                sub: t('cpal.in_sub', 'Metin dosyalarının içeriği taranır'), run: () => {} }];
        }
        let aiPrompt = null;
        if (q.startsWith('?')) { aiPrompt = q.slice(1).trim(); mode = 'ai'; }
        else if (/^ai\s*:/i.test(q)) { aiPrompt = q.replace(/^ai\s*:/i, '').trim(); mode = 'ai'; }

        const ql = q.toLowerCase();
        const recent = this._recent();
        const out = [];
        const push = (arr, limit) => arr.slice(0, limit).forEach(x => out.push(x));

        const calc = mode === 'all' ? LiteUI.calc(q) : null;
        if (calc !== null) out.push({ id: 'calc', group: 'calc', icon: '🧮', title: `${q} = ${calc}`, sub: tl('l.command_palette.enter_copy_result'), run: () => { navigator.clipboard && navigator.clipboard.writeText(String(calc)).catch(() => {}); LiteUI.notify('🧮', String(calc), '🧮', true); } });

        if (mode !== 'ai') {
            const rank = (list) => list.map(i => ({ i, s: this.score(ql, i) + (recent[i.id] || 0) * 3 })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.i);
            if (mode === 'all' && !ql) {
                const all = this.commands().concat(this.apps());
                const used = all.filter(i => recent[i.id]).sort((a, b) => recent[b.id] - recent[a.id]).slice(0, 6);
                push(used.map(i => ({ ...i, group: 'recent' })), 6);
                const ids = new Set(used.map(i => i.id));
                push(this.commands().filter(i => !ids.has(i.id)), 7);
            } else {
                push(rank(this.commands()), mode === 'commands' ? 30 : 7);
                if (mode === 'all') {
                    push(rank(this.apps()), 7);
                    push(rank(this.settingsItems()), 4);
                    push(this.fileItems(q), 8);
                }
            }
        }
        if (mode === 'ai' || (mode === 'all' && q.length > 2 && !(calc !== null))) {
            const p = aiPrompt !== null ? aiPrompt : q;
            if (p) out.push({ id: 'ai', group: 'ai', icon: '🧠', title: tl('l.command_palette.ask_berkeai') + p, sub: 'AI', run: () => LiteUI.askAI(p) });
            else out.push({ id: 'ai-open', group: 'ai', icon: '🧠', title: tl('l.command_palette.open_berkeai'), sub: 'AI', run: () => { if (typeof toggleAI === 'function') toggleAI(); } });
        }
        return out;
    },

    groupLabel: function(g) {
        return {
            recent: tl('l.command_palette.frequently_used'), commands: tl('l.command_palette.commands'),
            apps: tl('l.task_manager.apps'), settings: tl('l.berkestudio.settings'),
            files: tl('l.collab.files'), content: t('search.content_header', 'Dosya içinde'), ai: 'AI', calc: tl('l.command_palette.calculator')
        }[g] || g;
    },

    show: function(initial) {
        let ov = document.getElementById('cmdpal-ov');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'cmdpal-ov';
            ov.innerHTML = `<div id="cmdpal"><div class="cp-head"><svg class="cp-search" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="text" id="cmdpal-input" autocomplete="off" spellcheck="false"><kbd class="cp-esc">esc</kbd></div><div class="cp-chips"><button type="button" class="cp-chip" data-pre="">${tl('l.timeline.all')}</button><button type="button" class="cp-chip" data-pre="&gt; ">${tl('l.command_palette.commands')}</button><button type="button" class="cp-chip" data-pre="? ">${tl('l.command_palette.ai')}</button><button type="button" class="cp-chip" data-pre="tag:">${tl('l.command_palette.tag')}</button><button type="button" class="cp-chip" data-pre="in:">${t('cpal.chip_in', 'İçerik')}</button></div><div class="cp-body"><div class="cp-list" id="cmdpal-list"></div><aside class="cp-side" id="cmdpal-side"></aside></div>
                <div class="cp-foot"><span><kbd>↑↓</kbd> ${tl('l.command_palette.navigate')}</span><span><kbd>↵</kbd> ${tl('l.command_palette.run_2')}</span><span><kbd>⇧↵</kbd> ${t('qpeek.hint', 'önizle')}</span><span class="cp-sp"></span><span><kbd>&gt;</kbd> ${tl('l.command_palette.cmd')}</span><span><kbd>?</kbd> AI</span><span><kbd>tag:</kbd></span></div></div>`;
            document.body.appendChild(ov);
            ov.addEventListener('mousedown', e => { if (e.target === ov) CommandPalette.close(); });
            const input = ov.querySelector('input');
            input.addEventListener('input', () => CommandPalette.refresh());
            input.addEventListener('keydown', e => CommandPalette.onKey(e));
            ov.querySelector('.cp-chips').addEventListener('mousedown', e => {
                const b = e.target.closest('.cp-chip');
                if (!b) return;
                e.preventDefault();
                input.value = b.dataset.pre.replace(/&gt;/g, '>');
                CommandPalette.refresh();
                input.focus();
            });
            ov.querySelector('#cmdpal-list').addEventListener('mousedown', e => {
                const el = e.target.closest('.cp-item');
                if (el) { e.preventDefault(); CommandPalette.exec(Number(el.dataset.i)); }
            });
            ov.querySelector('#cmdpal-list').addEventListener('mousemove', e => {
                const el = e.target.closest('.cp-item');
                if (el && Number(el.dataset.i) !== CommandPalette.sel) { CommandPalette.sel = Number(el.dataset.i); CommandPalette.paintSel(); }
            });
        }
        ov.style.display = 'flex';
        this.open = true;
        const input = ov.querySelector('input');
        input.placeholder = tl('l.command_palette.search_apps_files_settings_commands');
        input.value = initial || '';
        Workspaces.ensure().then(() => { if (this.open) this.refresh(); }).catch(() => {});
        this.refresh();
        setTimeout(() => input.focus(), 0);
    },
    close: function() {
        const ov = document.getElementById('cmdpal-ov');
        if (ov) ov.style.display = 'none';
        this.open = false;
    },
    toggle: function() { this.open ? this.close() : this.show(''); },

    iconHtml: function(it, size) {
        const ic = it.icon == null ? '' : String(it.icon);
        if (String(it.id || '').startsWith('app:') && typeof AppIcons !== 'undefined' && AppIcons.has(it.id.slice(4))) return AppIcons.html(it.id.slice(4), it.icon, size || 18);
        if (ic.startsWith('data:') || ic.startsWith('http')) return '📦';
        if (/^\s*<svg[\s>]/i.test(ic) && !/<script|\son[a-z]+\s*=|javascript:|<foreignObject/i.test(ic)) return ic;
        return LiteUI.esc(ic);
    },

    refresh: function(keepItems) {
        const input = document.getElementById('cmdpal-input');
        this.query = input ? input.value : '';
        if (!keepItems) { this.items = this.build(this.query); this.sel = 0; this._scheduleContent(); }
        else this.sel = Math.max(0, Math.min(this.sel, this.items.length - 1));
        const list = document.getElementById('cmdpal-list');
        if (!list) return;
        this.paintChips();
        if (!this.items.length) { list.innerHTML = `<div class="cp-empty">${tl('l.command_palette.no_results')}</div>`; this.paintSide(); return; }
        let html = '', last = null, grid = false;
        this.items.forEach((it, i) => {
            const tile = it.group === 'recent';
            if (it.group !== last) {
                if (grid) { html += '</div>'; grid = false; }
                html += `<div class="cp-group">${LiteUI.esc(this.groupLabel(it.group))}</div>`;
                if (tile) { html += '<div class="cp-grid">'; grid = true; }
                last = it.group;
            }
            html += `<div class="cp-item${tile ? ' cp-tile' : ''}${i === this.sel ? ' sel' : ''}" data-i="${i}"><span class="ic">${this.iconHtml(it)}</span><span class="tx"><span class="ti">${LiteUI.esc(it.title)}</span><span class="sub">${it.subHtml || LiteUI.esc(it.sub || '')}</span></span>${it.kb ? `<span class="kb">${LiteUI.esc(it.kb)}</span>` : ''}</div>`;
        });
        if (grid) html += '</div>';
        list.innerHTML = html;
        this.paintSide();
    },
    paintSel: function() {
        const list = document.getElementById('cmdpal-list');
        if (!list) return;
        list.querySelectorAll('.cp-item').forEach(el => el.classList.toggle('sel', Number(el.dataset.i) === this.sel));
        const el = list.querySelector('.cp-item.sel');
        if (el) el.scrollIntoView({ block: 'nearest' });
        this.paintSide();
    },
    paintChips: function() {
        const q = (this.query || '').trimStart();
        const pre = q.startsWith('>') ? '> ' : q.startsWith('?') ? '? ' : /^tag:/i.test(q) ? 'tag:' : CommandPalette.CONTENT_PREFIX.test(q) ? 'in:' : '';
        document.querySelectorAll('#cmdpal .cp-chip').forEach(b => b.classList.toggle('on', b.dataset.pre === pre));
    },
    paintSide: function() {
        const side = document.getElementById('cmdpal-side');
        if (!side) return;
        const it = this.items[this.sel];
        if (!it) { side.innerHTML = ''; return; }
        const sub = String(it.sub || '');
        side.innerHTML = `<div class="cp-sv-ic">${this.iconHtml(it, 44)}</div>
            <div class="cp-sv-title">${LiteUI.esc(it.title)}</div>
            <div class="cp-sv-pill">${LiteUI.esc(this.groupLabel(it.group))}</div>
            ${sub.length > 14 ? `<div class="cp-sv-sub">${LiteUI.esc(sub)}</div>` : ''}
            ${it.kb ? `<div class="cp-sv-sub"><kbd>${LiteUI.esc(it.kb)}</kbd></div>` : ''}
            <div class="cp-sv-act"><span><kbd>↵</kbd> ${tl('l.command_palette.run')}</span>${it.peek ? `<span><kbd>⇧↵</kbd> ${t('qpeek.hint', 'önizle')}</span>` : ''}</div>`;
    },
    onKey: function(e) {
        if (e.key === 'Escape') { e.preventDefault(); this.close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); this.sel = Math.min(this.items.length - 1, this.sel + 1); this.paintSel(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); this.sel = Math.max(0, this.sel - 1); this.paintSel(); }
        else if ((e.key === 'Enter' && e.shiftKey) || e.key === 'Tab') {
            const it = this.items[this.sel];
            if (it && it.peek && window.QuickPeek) { e.preventDefault(); QuickPeek.toggle(it.peek); }
            else if (e.key === 'Tab') e.preventDefault();
        }
        else if (e.key === 'Enter') { e.preventDefault(); this.exec(this.sel); }
    },
    exec: function(i) {
        const it = this.items[i];
        if (!it) return;
        this.close();
        if (it.id && it.id !== 'ai' && it.id !== 'calc') this._bump(it.id);
        try { it.run(); } catch (e) { console.error('Komut paleti hatası:', e); }
    }
};
window.CommandPalette = CommandPalette;

document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && e.code === 'Space') {
        if (window.ShortcutManager && ShortcutManager.isRebound('palette')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!document.getElementById('desktop') || document.getElementById('desktop').style.display === 'none') return;
        CommandPalette.toggle();
    }
}, true);
