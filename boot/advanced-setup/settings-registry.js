
(function (root) {
    'use strict';
    var Core = root.BootCore || (typeof require !== 'undefined' ? require('./boot-core.js') : null);

    var CATEGORIES = ['display', 'appearance', 'windows', 'taskbar', 'desktop', 'input', 'sounds', 'boot', 'power', 'accessibility', 'advanced', 'recovery'];

    function ls() { try { return root.localStorage; } catch (e) { return null; } }
    function lget(k) { try { return ls().getItem(k); } catch (e) { return null; } }
    function lset(k, v) { try { ls().setItem(k, String(v)); return true; } catch (e) { return false; } }
    function ldel(k) { try { ls().removeItem(k); } catch (e) {  } }
    function jget(k, def) {
        try { var o = JSON.parse(lget(k) || 'null'); return (o && typeof o === 'object') ? o : def; } catch (e) { return def; }
    }
    function nsGet(cat, key, def) { var o = Core.readNs(cat); return (key in o) ? o[key] : def; }
    function nsSet(cat, key, v) {
        var o = Core.readNs(cat); o[key] = v;
        if (!Core.writeNs(cat, o)) throw new Error('storage-write-failed');
        try { ls().setItem(Core.SCHEMA_KEY, String(Core.SCHEMA_VERSION)); } catch (e) {  }
    }
    function nsDel(cat, key) { var o = Core.readNs(cat); delete o[key]; Core.writeNs(cat, o); }

    function nums(list, suffix) { return list.map(function (n) { return { v: n, label: n + (suffix || '') }; }); }
    function onOff() { return [{ v: true, labelKey: 'o.on' }, { v: false, labelKey: 'o.off' }]; }
    function oneOf(opts) { return function (v) { return opts.some(function (o) { return o.v === v; }) || 'invalid'; }; }

    var THEME_FALLBACK = ['BerkeDark', 'BerkeLight', 'BerkeNeon', 'BerkeNature', 'BerkeOcean', 'BerkeSunset', 'BerkeAurora', 'BerkeDracula', 'BerkeNord', 'BerkeRose', 'BerkeForest', 'BerkeMidnight', 'BerkeCyber', 'BerkeAero', 'BerkeMono'];
    function themeNames() {
        try { if (typeof Themes !== 'undefined' && Themes) return Object.keys(Themes); } catch (e) {  }
        return THEME_FALLBACK;
    }

    function legacyInt(key, def) {
        return {
            get: function () { var v = parseInt(lget(key), 10); return isNaN(v) ? def : v; },
            set: function (v) { if (!lset(key, v)) throw new Error('storage-write-failed'); },
            restore: function () { ldel(key); }
        };
    }
    function legacyBool(key, offValue, defOn) {
        return {
            get: function () { var v = lget(key); return v === null ? defOn : v !== offValue; },
            set: function (b) { if (!lset(key, b ? (offValue === 'false' ? 'true' : 'on') : offValue)) throw new Error('storage-write-failed'); },
            restore: function () { ldel(key); }
        };
    }
    function nsItem(cat, key, def) {
        return {
            def: def,
            get: function () { return nsGet(cat, key, def); },
            set: function (v) { nsSet(cat, key, v); },
            restore: function () { nsDel(cat, key); }
        };
    }
    var WT_KEY = 'berkeos_window_theme';
    var WT_DEF = { colorHex: '#141428', opacity: 92, blur: 30, radius: 40 };
    function wtDefaults() { try { if (typeof WindowTheme !== 'undefined' && WindowTheme.DEFAULTS) return WindowTheme.DEFAULTS; } catch (e) {  } return WT_DEF; }
    function wtItem(field) {
        return {
            get: function () { var o = jget(WT_KEY, {}); return (typeof o[field] === 'number') ? o[field] : wtDefaults()[field]; },
            set: function (v) {
                var o = jget(WT_KEY, null) || {}; var d = wtDefaults();
                var merged = { colorHex: o.colorHex || d.colorHex, opacity: o.opacity != null ? o.opacity : d.opacity, blur: o.blur != null ? o.blur : d.blur, radius: o.radius != null ? o.radius : d.radius };
                merged[field] = v;
                if (!lset(WT_KEY, JSON.stringify(merged))) throw new Error('storage-write-failed');
            },
            restore: function () {
                var o = jget(WT_KEY, null); if (!o) return;
                delete o[field];
                var d = wtDefaults();
                var rest = Object.keys(o).filter(function (k) { return o[k] !== d[k]; });
                if (!rest.length) ldel(WT_KEY); else lset(WT_KEY, JSON.stringify(o));
            }
        };
    }
    var DOCK_KEY = 'berkeos_apple_dock_cfg';
    function dockItem(field, def) {
        return {
            get: function () { var o = jget(DOCK_KEY, {}); return (field in o) ? o[field] : def; },
            set: function (v) { var o = jget(DOCK_KEY, {}); o[field] = v; if (!lset(DOCK_KEY, JSON.stringify(o))) throw new Error('storage-write-failed'); },
            restore: function () { var o = jget(DOCK_KEY, null); if (!o) return; delete o[field]; if (!Object.keys(o).length) ldel(DOCK_KEY); else lset(DOCK_KEY, JSON.stringify(o)); }
        };
    }


    function lsStr(key, def) {
        return { def: def,
            get: function () { var v = lget(key); return v == null ? def : v; },
            set: function (v) { if (!lset(key, v)) throw new Error('storage-write-failed'); },
            restore: function () { ldel(key); } };
    }
    function lsBool(key, def, onV, offV) {
        return { def: def,
            get: function () { var v = lget(key); return v == null ? def : (v === onV); },
            set: function (b) { if (!lset(key, b ? onV : offV)) throw new Error('storage-write-failed'); },
            restore: function () { ldel(key); } };
    }
    function colorOpts(list) { return list.map(function (c) { return { v: c[0], labelKey: 'o.c.' + c[1] }; }); }
    function notInBuild(cat, id) { add(cat, id, 'info', { valueKey: 'o.notInBuild', desc: false }); }


    function presetItem(defKey, table, ids) {
        return {
            def: defKey,
            get: function () {
                var cur = ids.map(function (id) { return byId[id].get(); });
                for (var k in table) { if (table[k][0] === cur[0] && table[k][1] === cur[1]) return k; }
                return 'custom';
            },
            set: function (v) { if (v === 'custom' || !table[v]) return; ids.forEach(function (id, i) { byId[id].set(table[v][i]); }); },
            restore: function () { ids.forEach(function (id) { var it = byId[id]; if (it && it.restore) it.restore(); }); }
        };
    }
    function presetOpts() { return ['off', 'low', 'medium', 'high', 'custom'].map(function (k) { return { v: k, labelKey: 'o.preset.' + k }; }); }

    var items = [];
    function add(cat, id, type, spec, adapter) {
        var it = { id: id, cat: cat, type: type, nameKey: 's.' + id, descKey: spec.desc === false ? null : ('d.' + (spec.descId || id)) };
        Object.keys(spec).forEach(function (k) { it[k] = spec[k]; });
        if (adapter) { it.get = adapter.get; it.set = adapter.set; it.restore = adapter.restore; if (adapter.def !== undefined && it.def === undefined) it.def = adapter.def; }
        if (!it.validate && it.options) it.validate = oneOf(it.options);
        if (type === 'toggle') { it.options = onOff(); it.validate = it.validate || oneOf(it.options); }
        items.push(it);
        return it;
    }

    var scaleOpts = nums(Core.SCALES, '%');
    add('display', 'uiScale', 'choice', { options: scaleOpts, def: 100, critical: true, preview: true, uiGroup: true }, nsItem('display', 'uiScale', 100));
    var fontOpts = [{ v: 'small', labelKey: 'o.small' }, { v: 'normal', labelKey: 'o.normal' }, { v: 'large', labelKey: 'o.large' }, { v: 'xlarge', labelKey: 'o.xlarge' }];
    add('display', 'fontSize', 'choice', { options: fontOpts, def: 'normal', critical: true, preview: true, uiGroup: true }, nsItem('display', 'fontSize', 'normal'));
    add('display', 'virtualRes', 'info', { valueKey: 'o.unavailable' });
    add('display', 'fullscreen', 'toggle', { uiGroup: true }, nsItem('display', 'fullscreen', false));
    add('display', 'physicalRes', 'info', { valueKey: 'o.unavailable' });
    add('display', 'viewport', 'info', { desc: false, live: function () { var w = root.innerWidth, h = root.innerHeight; return (w && h) ? (w + ' × ' + h) : '—'; } });

    var themeAdapter = {
        def: 'BerkeDark',
        get: function () { return lget('berkeos_theme') || 'BerkeDark'; },
        set: function (v) { if (!lset('berkeos_theme', v)) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_theme'); }
    };
    var themeItem = add('appearance', 'theme', 'choice', { options: themeNames().map(function (n) { return { v: n, label: n.replace(/^Berke/, '') }; }), def: 'BerkeDark', critical: true, preview: true, uiGroup: true }, themeAdapter);
    var langOpts = ['tr', 'en', 'de', 'fr'].map(function (l) { return { v: l, labelKey: 'o.lang.' + l }; });
    add('appearance', 'language', 'choice', { options: langOpts, def: 'tr', desc: false, preview: true, uiGroup: false }, {
        def: 'tr',
        get: function () { var v = lget('berkeos_lang'); return ['tr', 'en', 'de', 'fr'].indexOf(v) >= 0 ? v : 'tr'; },
        set: function (v) { if (!lset('berkeos_lang', v)) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_lang'); }
    });
    add('appearance', 'accentColor', 'choice', { options: colorOpts([['#00D4FF', 'cyan'], ['#7C5CFF', 'violet'], ['#00C48C', 'green'], ['#FF5D6C', 'red'], ['#FFB020', 'amber']]), def: '#00D4FF', desc: false, uiGroup: true }, lsStr('berkeos_startmenu_accent', '#00D4FF'));
    add('appearance', 'liquidGlass', 'toggle', { desc: false, preview: false, uiGroup: false }, {
        def: false,
        get: function () { return !!jget('berkeos_liquid_glass', {}).on; },
        set: function (v) { var o = jget('berkeos_liquid_glass', {}); o.on = !!v; lset('berkeos_liquid_glass', JSON.stringify(o)); },
        restore: function () { var o = jget('berkeos_liquid_glass', {}); delete o.on; lset('berkeos_liquid_glass', JSON.stringify(o)); }
    });
    add('appearance', 'shadows', 'toggle', { desc: false, preview: true, uiGroup: true }, nsItem('appearance', 'shadows', true));
    add('appearance', 'transPreset', 'choice', { options: presetOpts(), def: 'medium', descId: 'preset', uiGroup: true }, presetItem('medium', { off: [100, 100], low: [92, 60], medium: [92, 40], high: [70, 20] }, ['winOpacity', 'tbOpacity']));
    add('appearance', 'blurPreset', 'choice', { options: presetOpts(), def: 'medium', descId: 'preset', uiGroup: true }, presetItem('medium', { off: [0, 0], low: [8, 8], medium: [30, 16], high: [30, 32] }, ['winBlur', 'tbBlur']));
    add('appearance', 'density', 'choice', { options: [{ v: 'compact', labelKey: 'o.dens.compact' }, { v: 'normal', labelKey: 'o.dens.normal' }, { v: 'comfortable', labelKey: 'o.dens.comfortable' }], def: 'normal', desc: false, preview: true, uiGroup: true }, nsItem('appearance', 'density', 'normal'));
    add('appearance', 'iconStyle', 'choice', { options: [{ v: 'default', labelKey: 'o.icons.default' }, { v: 'mono', labelKey: 'o.icons.mono' }, { v: 'vivid', labelKey: 'o.icons.vivid' }], def: 'default', desc: false, preview: true, uiGroup: true }, nsItem('appearance', 'iconStyle', 'default'));
    var animOpts = [{ v: 'full', labelKey: 'o.anim.full' }, { v: 'reduced', labelKey: 'o.anim.reduced' }, { v: 'minimal', labelKey: 'o.anim.minimal' }, { v: 'off', labelKey: 'o.anim.off' }];
    add('appearance', 'animationMode', 'choice', { options: animOpts, def: 'full', desc: false, preview: true, uiGroup: true }, nsItem('appearance', 'animationMode', 'full'));

    add('windows', 'winOpacity', 'choice', { options: nums([40, 50, 60, 70, 80, 92, 100], '%'), descId: 'winTheme', uiGroup: true }, wtItem('opacity'));
    add('windows', 'winBlur', 'choice', { options: nums([0, 8, 16, 24, 30], 'px'), descId: 'winTheme', uiGroup: true }, wtItem('blur'));
    add('windows', 'winRadius', 'choice', { options: nums([0, 20, 40, 60, 80, 100], '%'), descId: 'winTheme', uiGroup: true }, wtItem('radius'));

    add('windows', 'wobble', 'toggle', { desc: false, uiGroup: true }, lsBool('berkeos_wobbly_enabled', true, 'true', 'false'));
    add('windows', 'alwaysOnTop', 'toggle', { uiGroup: true }, nsItem('windows', 'alwaysOnTop', false));
    add('windows', 'snapSens', 'choice', { options: [{ v: 'off', labelKey: 'o.snap.off' }, { v: 'low', labelKey: 'o.snap.low' }, { v: 'normal', labelKey: 'o.snap.normal' }, { v: 'high', labelKey: 'o.snap.high' }], def: 'normal', desc: false, uiGroup: true }, nsItem('windows', 'snapSensitivity', 'normal'));
    add('windows', 'buttonPos', 'choice', { options: [{ v: 'right', labelKey: 'o.pos.right' }, { v: 'left', labelKey: 'o.pos.left' }], def: 'right', desc: false, preview: true, uiGroup: true }, nsItem('windows', 'buttonPosition', 'right'));
    add('windows', 'titleBar', 'choice', { options: [{ v: 'normal', labelKey: 'o.title.normal' }, { v: 'compact', labelKey: 'o.title.compact' }], def: 'normal', desc: false, preview: true, uiGroup: true }, nsItem('windows', 'titleBar', 'normal'));

    add('taskbar', 'tbOpacity', 'choice', { options: nums([10, 20, 30, 40, 60, 80, 100], '%'), desc: false, uiGroup: true }, legacyInt('berkeos_taskbar_opacity', 40));
    add('taskbar', 'tbBlur', 'choice', { options: nums([0, 8, 16, 24, 32], 'px'), desc: false, uiGroup: true }, legacyInt('berkeos_taskbar_blur', 16));
    add('taskbar', 'dockSize', 'choice', { options: nums([40, 48, 54, 64, 72, 80], 'px'), desc: false, uiGroup: true }, dockItem('size', 54));
    add('taskbar', 'dockAutohide', 'toggle', { desc: false, uiGroup: true }, dockItem('autohide', false));
    add('taskbar', 'taskbarStyle', 'choice', { options: [{ v: 'berke', labelKey: 'o.tbs.berke' }, { v: 'apple', labelKey: 'o.tbs.apple' }, { v: 'win11', labelKey: 'o.tbs.win11' }, { v: 'bar2', labelKey: 'o.tbs.bar2' }], def: 'berke', desc: false, uiGroup: true }, {
        def: 'berke',
        get: function () { var v = lget('berkeos_taskbar_style'); return (v === 'apple' || v === 'win11' || v === 'bar2') ? v : 'berke'; },
        set: function (v) { if (!lset('berkeos_taskbar_style', v)) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_taskbar_style'); }
    });
    add('taskbar', 'dockMagnify', 'choice', { options: [{ v: 1, label: '1.0×' }, { v: 1.3, label: '1.3×' }, { v: 1.6, label: '1.6×' }, { v: 2, label: '2.0×' }], desc: false, uiGroup: true }, dockItem('mag', 1.6));
    add('taskbar', 'dockRunning', 'toggle', { desc: false, uiGroup: true }, dockItem('running', true));
    add('taskbar', 'tbColor', 'choice', { options: colorOpts([['#0A1928', 'navy'], ['#000000', 'black'], ['#10151D', 'slate'], ['#202020', 'graphite']]), def: '#0A1928', desc: false, uiGroup: true }, lsStr('berkeos_taskbar_color', '#0A1928'));
    add('taskbar', 'startColumns', 'choice', { options: nums([1, 2, 3, 4]), def: 2, desc: false, uiGroup: true }, legacyInt('berkeos_startmenu_columns', 2));
    add('taskbar', 'startCompact', 'toggle', { desc: false, uiGroup: true }, lsBool('berkeos_startmenu_compact', false, 'true', 'false'));
    add('taskbar', 'notifBadge', 'toggle', { desc: false, preview: true, uiGroup: true }, nsItem('taskbar', 'notifBadge', true));
    add('taskbar', 'tbPreview', 'toggle', { desc: false, uiGroup: true }, nsItem('taskbar', 'preview', false));
    add('taskbar', 'tbPosition', 'choice', { options: [{ v: 'bottom', labelKey: 'o.tbp.bottom' }, { v: 'top', labelKey: 'o.tbp.top' }, { v: 'left', labelKey: 'o.tbp.left' }, { v: 'right', labelKey: 'o.tbp.right' }], def: 'bottom', uiGroup: true, blockKey: 'm.tbTopMenubar',
        validate: function (v) { if (v === 'top') { try { var c = JSON.parse(localStorage.getItem('berkeos_menubar') || 'null'); if (c && c.enabled === true) return 'menubar'; } catch (e) {  } } return ['bottom', 'top', 'left', 'right'].indexOf(v) >= 0 || 'invalid'; } }, nsItem('taskbar', 'position', 'bottom'));

    add('desktop', 'iconSize', 'choice', { options: nums([32, 42, 52, 64, 80], 'px'), desc: false, uiGroup: true }, legacyInt('berkeos_icon_size', 42));
    add('desktop', 'widgets', 'toggle', { desc: false, uiGroup: true }, {
        def: true,
        get: function () { return lget('berkeos_widgets_enabled') !== 'false'; },
        set: function (b) { if (!lset('berkeos_widgets_enabled', b ? 'true' : 'false')) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_widgets_enabled'); }
    });
    add('desktop', 'wMusic', 'toggle', { desc: false, uiGroup: true }, lsBool('berkeos_widget_music_visible', true, 'true', 'false'));
    add('desktop', 'wallpaperMode', 'choice', { options: [{ v: 'cover', labelKey: 'o.wp.cover' }, { v: 'contain', labelKey: 'o.wp.contain' }, { v: 'center', labelKey: 'o.wp.center' }], def: 'cover', descId: 'wallpaperMode', uiGroup: true }, {
        def: 'cover',
        get: function () { return nsGet('desktop', 'wallpaperMode', 'cover'); },
        set: function (v) { var o = Core.readNs('desktop'); o.wallpaperMode = v; o.wallpaperPending = true; if (!Core.writeNs('desktop', o)) throw new Error('storage-write-failed'); },
        restore: function () { var o = Core.readNs('desktop'); delete o.wallpaperMode; delete o.wallpaperPending; Core.writeNs('desktop', o); }
    });
    add('desktop', 'gyro', 'toggle', { desc: false, uiGroup: true }, lsBool('berkeos_gyro_parallax', false, 'on', 'off'));
    add('desktop', 'iconSpacing', 'info', { valueKey: 'o.gridAuto', desc: false });

    add('input', 'cursorSize', 'choice', { options: [{ v: 'normal', labelKey: 'o.normal' }, { v: 'large', labelKey: 'o.large' }], def: 'normal', desc: false, preview: true, uiGroup: true }, nsItem('input', 'cursorSize', 'normal'));
    add('input', 'cursorStyle', 'choice', { options: [{ v: 'arrow', labelKey: 'o.cur.arrow' }, { v: 'crosshair', labelKey: 'o.cur.crosshair' }, { v: 'dot', labelKey: 'o.cur.dot' }], def: 'arrow', desc: false, preview: true, uiGroup: true }, nsItem('input', 'cursorStyle', 'arrow'));
    add('input', 'scrollSpeed', 'choice', { options: [{ v: 50, label: '50%' }, { v: 75, label: '75%' }, { v: 100, label: '100%' }, { v: 150, label: '150%' }, { v: 200, label: '200%' }], def: 100, uiGroup: true }, nsItem('input', 'scrollSpeed', 100));
    add('input', 'vkLayout', 'choice', { options: ['tr', 'en', 'de', 'fr'].map(function (l) { return { v: l, labelKey: 'o.lang.' + l }; }), def: 'tr', uiGroup: true }, {
        def: 'tr',
        get: function () { var v = lget('berkeos_vk_layout'); return ['tr', 'en', 'de', 'fr'].indexOf(v) >= 0 ? v : 'tr'; },
        set: function (v) { if (!lset('berkeos_vk_layout', v)) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_vk_layout'); }
    });
    add('input', 'hwInput', 'info', { valueKey: 'o.unavailable' });

    add('sounds', 'uiSounds', 'toggle', { desc: false }, legacyBool('berkeos_disk_sound', 'off', true));
    add('sounds', 'bootSound', 'toggle', { desc: false }, nsItem('boot', 'bootSound', true));
    add('sounds', 'volume', 'choice', { options: nums([0, 20, 40, 60, 80, 100], '%'), def: 80, uiGroup: true }, {
        def: 80,
        get: function () { var o = jget('berkeos_lite_sys', {}); return (typeof o.volume === 'number') ? o.volume : 80; },
        set: function (v) { var o = jget('berkeos_lite_sys', {}); o.volume = v; if (!lset('berkeos_lite_sys', JSON.stringify(o))) throw new Error('storage-write-failed'); },
        restore: function () { var o = jget('berkeos_lite_sys', null); if (!o) return; delete o.volume; lset('berkeos_lite_sys', JSON.stringify(o)); }
    });
    add('sounds', 'notifSound', 'toggle', { uiGroup: true }, nsItem('sounds', 'notifSound', false));
    add('sounds', 'hwAudio', 'info', { valueKey: 'o.unavailable' });

    add('boot', 'bootAnim', 'toggle', { desc: false }, nsItem('boot', 'bootAnimation', true));
    add('boot', 'bootAnimStyle', 'choice', { options: [{ v: 'classic', labelKey: 'o.bootStyle.classic' }, { v: 'neon', labelKey: 'o.bootStyle.neon' }], def: 'classic' }, nsItem('boot', 'bootAnimStyle', 'classic'));
    add('boot', 'bootAnimPreview', 'action', { desc: false, doneKey: 'dlg.bootPreview.done', run: function () { if (!root.BootAnim) throw new Error('boot-anim-missing'); root.BootAnim.preview(); } });
    add('boot', 'bootHints', 'toggle', { desc: false }, nsItem('boot', 'bootHints', true));
    add('boot', 'bootTimeout', 'choice', { options: [{ v: 0, labelKey: 'o.auto' }, { v: 3, label: '3 s' }, { v: 5, label: '5 s' }, { v: 10, label: '10 s' }], def: 0 }, nsItem('boot', 'bootTimeout', 0));
    add('boot', 'defaultAction', 'choice', { options: [{ v: 'normal', labelKey: 'o.act.normal' }, { v: 'setup', labelKey: 'o.act.setup' }, { v: 'options', labelKey: 'o.act.options' }], def: 'normal', desc: false }, nsItem('boot', 'defaultAction', 'normal'));
    add('boot', 'sessionRestore', 'toggle', { desc: false }, {
        def: true,
        get: function () { return lget('berkeos_session_restore_enabled') !== 'false'; },
        set: function (b) { if (!lset('berkeos_session_restore_enabled', b ? 'true' : 'false')) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_session_restore_enabled'); }
    });
    add('boot', 'startupOff', 'action', { desc: false, confirmKey: 'dlg.startupOff.body', doneKey: 'dlg.startupOff.done', run: function () { if (!lset('berkeos_startup_apps', '[]')) throw new Error('storage-write-failed'); } });
    add('boot', 'safeNext', 'action', { desc: false, doneKey: 'dlg.safeNext.done', run: function () { if (!lset('berkeos_safe_next', '1')) throw new Error('storage-write-failed'); } });

    add('power', 'powerMode', 'choice', { options: [{ v: 'saver', labelKey: 'o.pm.saver' }, { v: 'balanced', labelKey: 'o.pm.balanced' }, { v: 'performance', labelKey: 'o.pm.performance' }], def: 'performance', desc: false }, {
        def: 'performance',
        get: function () { var v = lget('berkeos_power_mode'); return ['saver', 'balanced', 'performance'].indexOf(v) >= 0 ? v : 'performance'; },
        set: function (v) { if (!lset('berkeos_power_mode', v)) throw new Error('storage-write-failed'); },
        restore: function () { ldel('berkeos_power_mode'); }
    });
    var ssOpts = [0, 1, 2, 5, 10, 15, 30].map(function (n) { return n === 0 ? { v: 0, labelKey: 'o.never' } : { v: n, label: n + ' ' + 'min' }; });
    add('power', 'screensaverMin', 'choice', { options: ssOpts, def: 0, desc: false }, legacyInt('berkeos_screensaver_min', 0));
    var alOpts = [1, 2, 5, 10, 15, 30, 60].map(function (n) { return { v: n, label: n + ' min' }; });
    var al = add('power', 'autolockMin', 'choice', { options: alOpts, def: 0, descId: 'autolockMin' }, legacyInt('berkeos_autolock_min', 0));
    al.descKey = 'dlg.idlelock';
    al.zeroLabelKey = 'o.never';
    al.validate = function (v) { return alOpts.some(function (o) { return o.v === v; }) || 'security'; };
    add('power', 'hwPower', 'info', { valueKey: 'o.unavailable' });

    add('accessibility', 'reduceMotion', 'toggle', { desc: false, preview: true, uiGroup: true }, nsItem('accessibility', 'reduceMotion', false));
    add('accessibility', 'highContrast', 'toggle', { descId: 'a11y', critical: true, preview: true, uiGroup: true }, nsItem('accessibility', 'highContrast', false));
    add('accessibility', 'largeText', 'toggle', { descId: 'a11y', critical: true, preview: true, uiGroup: true }, nsItem('accessibility', 'largeText', false));
    add('accessibility', 'noGlass', 'toggle', { desc: false, preview: true, uiGroup: true }, nsItem('accessibility', 'noGlass', false));
    add('accessibility', 'strongFocus', 'toggle', { desc: false, preview: true, uiGroup: true }, nsItem('accessibility', 'strongFocus', false));

    add('advanced', 'debugInfo', 'toggle', {}, nsItem('advanced', 'debugInfo', false));
    add('advanced', 'devMode', 'info', { live: function () { var v = lget('berkeos_developer_mode'); return (v === 'true' || v === '1' || v === 'on') ? 'on' : 'off'; }, liveBool: true });
    add('advanced', 'sysInfo', 'page', { desc: false, page: 'sys' });
    add('advanced', 'caps', 'page', { page: 'caps' });
    add('advanced', 'diag', 'page', { page: 'diag' });

    add('recovery', 'startRecovery', 'action', { nav: 'recovery' });
    add('recovery', 'bootOptions', 'action', { desc: false, nav: 'options' });
    add('recovery', 'restoreCat', 'action', { desc: false, restore: 'category' });
    add('recovery', 'restoreUi', 'action', { desc: false, restore: 'ui' });
    add('recovery', 'restoreAll', 'action', { restore: 'all' });
    add('recovery', 'factoryNote', 'info', { valueKey: 'o.unavailable' });

    var byId = {}; items.forEach(function (i) { byId[i.id] = i; });

    function isPersistent(it) { return typeof it.get === 'function' && typeof it.set === 'function' && (it.type === 'choice' || it.type === 'toggle'); }

    var Registry = {
        CATEGORIES: CATEGORIES, items: items, byId: byId,
        itemsOf: function (cat) { return items.filter(function (i) { return i.cat === cat; }); },
        validate: function (id, v) {
            var it = byId[id]; if (!it || !isPersistent(it)) return 'unknown';
            return it.validate ? it.validate(v) : true;
        },
        get: function (id) { var it = byId[id]; return (it && it.get) ? it.get() : undefined; },
        set: function (id, v) {
            var ok = Registry.validate(id, v);
            if (ok !== true) { var e = new Error('invalid:' + ok); e.code = ok; throw e; }
            byId[id].set(v);
            return true;
        },
        isDefault: function (id) { var it = byId[id]; return it && it.def !== undefined ? Registry.get(id) === it.def : true; },
        restoreItem: function (id) { var it = byId[id]; if (it && isPersistent(it) && it.restore) it.restore(); },
        restoreCategory: function (cat) { Registry.itemsOf(cat).forEach(function (i) { if (isPersistent(i)) i.restore(); }); },
        restoreUi: function () { items.forEach(function (i) { if (i.uiGroup && isPersistent(i)) i.restore(); }); },
        restoreAll: function () {
            items.forEach(function (i) { if (isPersistent(i)) i.restore(); });
            ['display', 'appearance', 'accessibility', 'input', 'boot', 'advanced'].forEach(function (c) { try { ls().removeItem(Core.NS + c); } catch (e) {  } });
            ldel('berkeos_safe_next');
        },
        prefsFrom: function (pending) {
            function val(id) { return (pending && id in pending) ? pending[id] : Registry.get(id); }
            return { uiScale: val('uiScale'), fontSize: val('fontSize'), animationMode: val('animationMode'), reduceMotion: val('reduceMotion'), highContrast: val('highContrast'), largeText: val('largeText'), noGlass: val('noGlass'), strongFocus: val('strongFocus'), cursorSize: val('cursorSize'), cursorStyle: val('cursorStyle'), shadows: val('shadows'), density: val('density'), iconStyle: val('iconStyle'), taskbarPosition: val('tbPosition'), notifBadge: val('notifBadge'), buttonPosition: val('buttonPos'), titleBar: val('titleBar') };
        }
    };
    root.SettingsRegistry = Registry;
    if (typeof module !== 'undefined' && module.exports) module.exports = Registry;
})(typeof window !== 'undefined' ? window : globalThis);
