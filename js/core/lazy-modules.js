
LazyLoader.app('berkestudio', {
    scripts: ['js/apps/berkestudio.js'],
    css: ['css/berkestudio.css'],
    init: function () {
        try {
            if (!localStorage.getItem('berkeos_win_berkestudio')) {
                localStorage.setItem('berkeos_win_berkestudio', JSON.stringify({ width: 1180, height: 740, left: 60, top: 30 }));
            }
        } catch (e) {}
    }
});


LazyLoader.app('webosstudio', {
    scripts: ['js/apps/webos-studio.js'],
    css: ['css/webos-studio.css'],
    init: function () {
        try {
            if (!localStorage.getItem('berkeos_win_webosstudio')) {
                localStorage.setItem('berkeos_win_webosstudio', JSON.stringify({ width: 1180, height: 740, left: 60, top: 30 }));
            }
        } catch (e) {}
    }
});

LazyLoader.app('berkechat', {
    scripts: [
        'js/apps/berkechat/berkechat-core.js',
        'js/apps/berkechat/berkechat-net.js',
        'js/apps/berkechat/berkechat-media.js',
        'js/apps/berkechat/berkechat-ai.js',
        'js/apps/berkechat/berkechat-ui.js',
        'js/apps/berkechat/berkechat-board.js',
        'js/apps/berkechat/berkechat-extras-logic.js',
        'js/apps/berkechat/berkechat-extras.js',
        'js/apps/berkechat/berkechat-desk.js',
        'js/apps/berkechat/berkechat-music.js',
        'js/apps/berkechat/berkechat-sync.js'
    ],
    css: ['css/berkechat.css']
});

LazyLoader.app('berkeai', {
    scripts: ['js/apps/berkeai-voice.js', 'js/apps/berkeai-app.js'],
    css: ['css/berkeai-app.css', 'css/berkeai-voice.css'],
    init: function () {
        try {
            if (!localStorage.getItem('berkeos_win_berkeai')) {
                localStorage.setItem('berkeos_win_berkeai', JSON.stringify({ width: 1020, height: 680, left: 90, top: 40 }));
            }
        } catch (e) {}
    }
});

LazyLoader.app('webamp', {
    scripts: ['js/apps/webamp.js'],
    css: ['css/webamp.css'],
    init: function () {
        try {
            if (!localStorage.getItem('berkeos_win_webamp')) {
                localStorage.setItem('berkeos_win_webamp', JSON.stringify({ width: 470, height: 640, left: 120, top: 30 }));
            }
        } catch (e) {}
    }
});

LazyLoader.app('devicecenter', {
    scripts: ['js/apps/device-center.js', 'js/apps/device-peripherals.js']
});

LazyLoader.fns(['setupCodeEditor', 'codeEditorOpenFile'], {
    scripts: ['js/vendor/codemirror-bundle.js', 'js/apps/live-preview.js', 'js/apps/code-editor.js'],
    css: LazyCss.hrefs('code-extras')
}, { appId: 'codeeditor', winArg: true });

LazyLoader.fns([
    'setupSettings', 'switchSettingsTab', 'clearAIConversation',
    'installBerkeOSApp', 'renderHomeTab', 'restoreFromPoint', 'refreshRestorePointList'
], {
    scripts: ['js/apps/settings.js'],
    css: LazyCss.hrefs('settings')
}, { appId: 'settings', winArg: true });

LazyLoader.fns(['setupTerminal'], {
    scripts: ['js/apps/terminal-icons.js', 'js/apps/terminal.js', 'js/apps/terminal-plus.js', 'js/apps/terminal-python.js', 'js/apps/terminal-ascii.js', 'js/apps/terminal-pranks.js'],
    css: LazyCss.hrefs('terminal')
}, { appId: 'terminal', winArg: true });

LazyLoader.fns(['setupBrowser', 'browserOpenFile'], {
    scripts: ['js/apps/browser.js']
}, { appId: 'browser', winArg: true });

LazyLoader.fns(['setupCalendar'], { scripts: ['js/apps/calendar.js'] }, { appId: 'calendar', winArg: true });
LazyLoader.fns(['setupPasswordManager'], { scripts: ['js/apps/password-manager.js'] }, { appId: 'passwordmanager', winArg: true });
LazyLoader.fns(['setupYoutube'], {
    scripts: ['js/apps/youtube-core.js', 'js/apps/youtube-views.js', 'js/apps/youtube.js', 'js/apps/youtube-studio.js'],
    css: LazyCss.hrefs('youtube')
}, { appId: 'youtube', winArg: true });
LazyLoader.fns(['setupWallpaperEditor'], { scripts: ['js/apps/wallpaper-editor.js'] }, { appId: 'wallpaper-editor', winArg: true });
LazyLoader.fns(['setupPersonalization'], { scripts: ['js/apps/personalization.js'] }, { appId: 'personalization', winArg: true });
LazyLoader.fns(['setupThemeCreator'], { scripts: ['js/apps/theme-creator.js'] }, { appId: 'theme-creator', winArg: true });
LazyLoader.fns(['setupTimeMachine'], { scripts: ['js/apps/time-machine.js'], css: LazyCss.hrefs('tmachine') }, { appId: 'timemachine', winArg: true });
LazyLoader.fns(['setupPrivacyCenter'], { scripts: ['js/apps/privacy-center.js'] }, { appId: 'privacycenter', winArg: true });
const BERKEPET_DEF = { scripts: ['js/apps/berke-pet.js'] };
LazyLoader.fns(['setupBerkePet'], BERKEPET_DEF, { appId: 'berkepet', winArg: true });
(function () {
    let tries = 0;
    const iv = setInterval(() => {
        if (++tries > 900) return clearInterval(iv);
        const d = document.getElementById('desktop');
        if (!(d && d.classList.contains('active'))) return;
        clearInterval(iv);
        try {
            const k = (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key('berkepet_cfg') : 'berkepet_cfg';
            const c = JSON.parse(localStorage.getItem(k) || 'null');
            if (c && c.on === true) setTimeout(() => LazyLoader.load(BERKEPET_DEF), 2500);
        } catch (e) { }
    }, 1500);
})();
const WELCOME_DEF = { scripts: ['js/ui/welcome-tour.js'] };
window.startWelcomeTour = function (direct) {
    return LazyLoader.load(WELCOME_DEF).then(() => { if (window.BerkeWelcome) { if (direct) BerkeWelcome.tour(); else BerkeWelcome.start(); } });
};
(function () {
    let tries = 0;
    const iv = setInterval(() => {
        if (++tries > 900) return clearInterval(iv);
        try { if (localStorage.getItem('berkeos_welcome_pending') !== '1') return clearInterval(iv); } catch (e) { return clearInterval(iv); }
        const d = document.getElementById('desktop');
        if (!(d && d.classList.contains('active'))) return;
        if (document.getElementById('lock-screen-overlay')) return;
        clearInterval(iv);
        setTimeout(() => { try { if (localStorage.getItem('berkeos_welcome_done') !== '1') window.startWelcomeTour(false); } catch (e) { } }, 2500);
    }, 1500);
})();
LazyLoader.fns(['setupStickyNotes'], { scripts: ['js/apps/sticky-notes.js'] }, { appId: 'stickynotes', winArg: true });
LazyLoader.fns(['setupSpreadsheet', 'spreadsheetOpenFile'], { scripts: ['js/apps/doc-io.js', 'js/apps/xlsx-io.js', 'js/apps/spreadsheet.js'] }, { appId: 'spreadsheet', winArg: true });
LazyLoader.fns(['setupCameraApp'], { scripts: ['js/apps/camera.js'] }, { appId: 'camera', winArg: true });
LazyLoader.fns(['setupScreenRecorderApp'], { scripts: ['js/apps/screen-recorder.js'] }, { appId: 'screenrecorder', winArg: true });
LazyLoader.fns(['setupPaint', 'paintOpenFile'], { scripts: ['js/apps/paint.js'] }, { appId: 'paint', winArg: true });
LazyLoader.fns(['setupDocumentEditor', 'documentEditorOpenFile'], { scripts: ['js/apps/doc-io.js', 'js/apps/document-editor.js'] }, { appId: 'documenteditor', winArg: true });

(function () {
    const def = { scripts: ['js/apps/pdf-reader.js'] };
    LazyLoader.app('pdfreader', def);
    LazyLoader.fns(['pdfOpenFile'], def, { appId: 'pdfreader' });
})();

(function () {
    const def = { scripts: ['js/apps/markdown-editor.js'] };
    LazyLoader.app('markdown', def);
    LazyLoader.fns(['mdOpenFile'], def, { appId: 'markdown' });
})();

(function () {
    const def = { scripts: ['js/apps/font-viewer.js'] };
    LazyLoader.app('fontviewer', def);
    LazyLoader.fns(['fontOpenFile'], def, { appId: 'fontviewer' });
})();

LazyLoader.fns(['setupTaskManager'], { scripts: ['js/apps/task-manager.js'] }, { appId: 'taskmgr', winArg: true });

(function () {
    const def = { scripts: ['js/apps/photo-viewer.js', 'js/apps/video-player.js'] };
    LazyLoader.fns(['setupPhotoViewer', 'photoViewerOpenFile'], def, { appId: 'photoviewer', winArg: true });
    LazyLoader.fns(['setupVideoPlayer', 'videoPlayerOpenFile'], def, { appId: 'videoplayer', winArg: true });
})();

LazyLoader.fns(['openDiskCleanupWizard'], { scripts: ['js/apps/disk-cleanup.js'] }, { appId: 'diskcleanup' });

LazyLoader.app('netdiag', { scripts: ['js/apps/network-diagnostics.js'] });
LazyLoader.app('berkepublish', { scripts: ['js/apps/berke-publish.js'] });
LazyLoader.app('berkelinux', { scripts: ['js/apps/berke-linux.js'] });
LazyLoader.app('berkeretro', { scripts: ['js/apps/berke-retro.js'] });
LazyLoader.app('berkedos', { scripts: ['js/apps/berke-dos.js'], init: function () {
    try { if (typeof FileAssociations !== 'undefined') ['exe', 'com', 'bat', 'jsdos'].forEach(function (e) { FileAssociations.registerCapability(e, 'berkedos', 'Berke DOS'); }); } catch (e) {  }
} });
LazyLoader.app('berkeflash', { scripts: ['js/apps/berke-flash.js'], init: function () {
    try { if (typeof FileAssociations !== 'undefined') ['swf'].forEach(function (e) { FileAssociations.registerCapability(e, 'berkeflash', 'Berke Flash'); }); } catch (e) {  }
} });
LazyLoader.app('repairassistant', { scripts: ['js/vfs/repair-assistant.js'] });


(function () {
    const def = { scripts: ['js/recovery/recovery-menu.js'], css: LazyCss.hrefs('recovery') };
    const stub = new Proxy({ _lazyStub: true }, {
        get: function (target, name) {
            if (name in target) return target[name];
            if (typeof name !== 'string') return undefined;
            return function () {
                const args = arguments;
                return LazyLoader.load(def).then(() => {
                    const real = window.RecoveryMenu;
                    if (!real || real === stub) throw new Error('lazy RecoveryMenu not registered');
                    return real[name].apply(real, args);
                }).catch((e) => console.error('BerkeRE yüklenemedi:', e));
            };
        }
    });
    window.RecoveryMenu = stub;
})();

LazyLoader.fns(['setupChess'], { scripts: ['js/apps/games/chess.js'] }, { appId: 'chess', winArg: true });
LazyLoader.fns(['setupCalculator'], { scripts: ['js/apps/calculator.js'] }, { appId: 'calculator', winArg: true });
LazyLoader.fns(['setupLivePreview'], { scripts: ['js/apps/live-preview.js'] }, { appId: 'livepreview', winArg: true });
LazyLoader.fns(['takeScreenshot'], { scripts: ['js/ui/snipping-tool.js'] }, { appId: 'screenshot' });
LazyLoader.fns(['toggleMagnifier'], { scripts: ['js/ui/magnifier.js'] }, { appId: 'magnifier' });


LazyLoader.app('whiteboard', { scripts: ['js/apps/whiteboard.js'] });
LazyLoader.app('gamehub', { scripts: ['js/apps/game-hub.js'] });
(function () {
    const def = { scripts: ['js/apps/weather-clock.js'] };
    LazyLoader.app('weather', def);
})();
LazyLoader.app('devtools', { scripts: ['js/apps/devtools.js'] });
LazyLoader.app('solitaire', { scripts: ['js/apps/games/solitaire.js'] });
LazyLoader.app('pinball', { scripts: ['js/apps/games/pinball.js'] });
LazyLoader.app('xox', { scripts: ['js/apps/games/xox.js'] });
LazyLoader.app('battleship', { scripts: ['js/apps/games/battleship.js'] });
LazyLoader.app('connect4', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/connect4.js'] });
LazyLoader.app('dama', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/dama.js'] });
LazyLoader.app('tavla', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/tavla.js'] });
LazyLoader.app('rps', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/rps.js'] });
LazyLoader.app('hangman', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/hangman.js'] });
LazyLoader.app('memory', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/memory.js'] });
LazyLoader.app('reversi', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/reversi.js'] });
LazyLoader.app('uno', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/uno.js'] });
LazyLoader.app('tombala', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/tombala.js'] });
LazyLoader.app('mafia', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/mafia.js'] });
LazyLoader.app('wordle', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/wordle.js'] });
LazyLoader.app('neonkapan', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/neonkapan.js'] });
LazyLoader.app('tetris', { scripts: ['js/apps/games/arcade-kit.js', 'js/apps/games/tetris.js'] });
LazyLoader.app('sudoku', { scripts: ['js/apps/games/arcade-kit.js', 'js/apps/games/sudoku.js'] });
LazyLoader.app('yapboz', { scripts: ['js/apps/games/arcade-kit.js', 'js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/yapboz.js'] });
LazyLoader.app('snake', { scripts: ['js/apps/games/arcade-kit.js', 'js/apps/games/snake.js'] });
LazyLoader.app('tycoon', { scripts: ['js/apps/games/arcade-kit.js', 'js/apps/games/tycoon.js'] });
LazyLoader.app('kaportaball', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/kaportaball.js'] });
LazyLoader.app('vurgun', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/vurgun.js'] });
LazyLoader.app('lodos', { scripts: ['js/apps/games/lodos.js'] });
LazyLoader.app('guvercin', { scripts: ['js/apps/games/guvercin.js'] });
LazyLoader.app('anka', { scripts: ['js/apps/games/anka.js'] });
LazyLoader.app('fener', { scripts: ['js/apps/games/game-kit.js', 'js/apps/games/game-room.js', 'js/apps/games/fener.js'] });
LazyLoader.app('neonstorm', { scripts: ['js/apps/games/neonstorm.js'], css: ['css/lazy/neonstorm.css'] });
LazyLoader.app('vektor', { scripts: ['js/apps/games/shardfall.js'] });
LazyLoader.app('berkecraft', { scripts: ['js/apps/games/berkecraft.js'] });
LazyLoader.app('lite3settings', { scripts: ['js/apps/lite3-settings.js'] });
LazyLoader.app('berkeoyun', { scripts: ['js/apps/berkeoyun.js'] });
LazyLoader.app('gamearchive', { scripts: ['js/apps/game-archive.js'], css: ['css/lazy/gamearchive.css'] });
LazyLoader.app('berkesky', { scripts: ['js/apps/berkesky.js'] });
LazyLoader.app('web_youtube', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_spotify', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_github', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_imgur', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_reddit', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_twitch', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_pinterest', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_soundcloud', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_wikipedia', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_hackernews', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_archive', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_gutenberg', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_osm', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_mdn', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_commons', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_ddg', { scripts: ['js/apps/web-apps.js'] });
LazyLoader.app('web_openlibrary', { scripts: ['js/apps/web-apps.js'] });

(function () {
    const def = { scripts: ['js/apps/presentation.js'] };
    LazyLoader.app('presentation', def);
    LazyLoader.fns(['presentationOpenFile'], def, { appId: 'presentation' });
})();

LazyLoader.app('contacts', {
    scripts: ['js/apps/berke-contacts.js']
});

LazyLoader.app('berkewrapped', {
    scripts: ['js/apps/berke-wrapped.js']
});

LazyLoader.app('berkepack', {
    scripts: ['js/apps/berke-pack.js']
});
