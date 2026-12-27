const AppIcons = {
    files: {
        explorer: 'explorer', browser: 'browser', music: 'music', settings: 'settings',
        calculator: 'calculator', codeeditor: 'codeeditor', notepad: 'notepad',
        taskmgr: 'taskmgr', terminal: 'terminal',
        dw: 'store', store: 'store',
        appgen: 'appgen.svg', timeline: 'timeline.svg', rooms: 'rooms.svg', quests: 'quests.svg', collab: 'collab.svg',
        pyenv: 'pyenv.svg', services: 'services.svg', handoff: 'handoff.svg', smartfolders: 'smartfolders.svg',
        access: 'access.svg', updates: 'updates.svg', webamp: 'webamp.svg',
        photoviewer: 'photoviewer.svg', videoplayer: 'videoplayer.svg', youtube: 'youtube.svg', archivemanager: 'archivemanager.svg',
        paint: 'paint.svg', calendar: 'calendar.svg', passwordmanager: 'passwordmanager.svg', documenteditor: 'documenteditor.svg',
        livepreview: 'livepreview.svg', personalization: 'personalization.svg', spreadsheet: 'spreadsheet.svg', chess: 'chess.svg',
        frutiger: 'frutiger.svg', guvercin: 'guvercin.svg', anka: 'anka.svg', lodos: 'lodos.svg', fener: 'fener.svg', vurgun: 'vurgun.svg', kaportaball: 'kaportaball.svg', neonstorm: 'neonstorm.svg', berkecraft: 'berkecraft.svg', vektor: 'shardfall.svg', desk3d: 'desk3d.svg', berke3d: 'berke3d.svg', game2048: 'game2048.svg', minesweeper: 'minesweeper.svg', stickynotes: 'stickynotes.svg',
        clock: 'clock.svg', camera: 'camera.svg', screenrecorder: 'screenrecorder.svg', timemachine: 'timemachine.svg',
        tmachine: 'tmachine.svg', workspaces: 'workspaces.svg', automation: 'automation.svg', repairassistant: 'repairassistant.svg',
        netdiag: 'netdiag.svg', berkeai: 'berkeai.svg', berkechat: 'berkechat.svg', pdfreader: 'pdfreader.svg',
        markdown: 'markdown.svg', fontviewer: 'fontviewer.svg', berkestudio: 'berkestudio.svg', webosstudio: 'webosstudio.svg', sandbox: 'sandbox.svg',
        whiteboard: 'whiteboard.svg', weather: 'weather.svg', worldclock: 'worldclock.svg', devtools: 'devtools.svg',
        solitaire: 'solitaire.svg', pinball: 'pinball.svg', xox: 'xox.svg', battleship: 'battleship.svg', connect4: 'connect4.svg', dama: 'dama.svg', tavla: 'tavla.svg', rps: 'rps.svg', hangman: 'hangman.svg', memory: 'memory.svg', reversi: 'reversi.svg', uno: 'uno.svg', tombala: 'tombala.svg', mafia: 'mafia.svg', wordle: 'wordle.svg', neonkapan: 'neonkapan.svg', tetris: 'tetris.svg', sudoku: 'sudoku.svg', yapboz: 'yapboz.svg', snake: 'snake.svg', tycoon: 'tycoon.svg', lite3settings: 'lite3settings.svg', airdrop: 'airdrop.svg', berkepublish: 'berkepublish.svg', voicerec: 'voicerec.svg', kanban: 'kanban.svg', minitools: 'minitools.svg', extras: 'extras.svg',
        diskcleanup: 'diskcleanup.svg', devicecenter: 'devicecenter.svg', fileversion: 'fileversion.svg', taskview: 'taskview.svg',
        recovery: 'recovery.svg',
        branches: 'branches.svg', maker: 'maker.svg', mesh: 'mesh.svg', classroom: 'classroom.svg', screenagent: 'screenagent.svg',
        devcenter: 'devcenter.svg', gamehub: 'gamehub.svg', privacycenter: 'privacycenter.svg',
        berkeoyun: 'berkeoyun.svg', berkelinux: 'berkelinux.svg', berkedos: 'berkedos.svg', berkeflash: 'berkeflash.svg', berkeretro: 'berkeretro.svg',
        presentation: 'presentation.svg', berkesky: 'berkesky.svg', gamearchive: 'gamearchive.svg',
        shaderstudio: 'shaderstudio.svg', berkebeat: 'berkebeat.svg', screentime: 'screentime.svg', contacts: 'contacts.svg', berkewrapped: 'berkewrapped.svg', berkepack: 'berkepack.svg', berkeflow: 'berkeflow.svg', hackeracademy: 'hackeracademy.svg',
        web_youtube: 'web_youtube.svg', web_spotify: 'web_spotify.svg', web_github: 'web_github.svg', web_wikipedia: 'web_wikipedia.svg', web_hackernews: 'web_hackernews.svg', web_archive: 'web_archive.svg', web_gutenberg: 'web_gutenberg.svg', web_osm: 'web_osm.svg', web_mdn: 'web_mdn.svg', web_commons: 'web_commons.svg', web_ddg: 'web_ddg.svg', web_openlibrary: 'web_openlibrary.svg', web_imgur: 'web_imgur.svg', web_reddit: 'web_reddit.svg', web_twitch: 'web_twitch.svg', web_pinterest: 'web_pinterest.svg', web_soundcloud: 'web_soundcloud.svg'
    },
    base: 'assets/icons/apps/',
    _trashFull: function () {
        try { return !!(typeof VirtualFS !== 'undefined' && VirtualFS.trash && VirtualFS.trash.length > 0); } catch (e) { return false; }
    },
    has: function (id) { return id === 'recyclebin' || id === 'berkepet' || Object.prototype.hasOwnProperty.call(this.files, id); },
    src: function (id) {
        if (id === 'berkepet') return 'assets/icons/logo-blue.webp';
        if (id === 'recyclebin') return this.base + (this._trashFull() ? 'recyclebin-full' : 'recyclebin-empty') + '.webp';
        return this.files[id] ? this.base + this.files[id] + (/\.[a-z0-9]+$/i.test(this.files[id]) ? '' : '.webp') : null;
    },
    _esc: function (s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    html: function (id, fallback, size) {
        size = size || 20;
        const st = 'width:' + size + 'px;height:' + size + 'px;object-fit:contain;vertical-align:middle;flex-shrink:0;';
        const s = this.src(id);
        if (s) return '<img src="' + s + '" alt="" draggable="false" style="' + st + '">';
        if (fallback && String(fallback).startsWith('data:image')) {
            return '<img src="' + this._esc(fallback) + '" alt="" draggable="false" style="width:' + size + 'px;height:' + size + 'px;object-fit:cover;border-radius:4px;vertical-align:middle;flex-shrink:0;">';
        }
        return this._esc(fallback || '');
    }
};
window.AppIcons = AppIcons;
window.AppRealIcons = { has: (id) => AppIcons.has(id) };
