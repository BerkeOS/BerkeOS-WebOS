
(function (root) {
    'use strict';

    var SHORTCUTS = [
        { key: 'F2',     action: 'ADVANCED_SETUP', labelKey: 'o.act.setup',   hint: true  },
        { key: 'Delete', action: 'FIRMWARE',       labelKey: 'boot.firmware', hint: true  },
        { key: 'F8',     action: 'RECOVERY',       labelKey: 'cat.recovery',  hint: true  },
        { key: 'F12',    action: 'BOOT_OPTIONS',   labelKey: 'o.act.options', hint: true  }
    ];

    var STATES = ['BOOTING', 'BOOT_MENU_WINDOW', 'ADVANCED_SETUP', 'RECOVERY', 'BOOT_OPTIONS', 'FIRMWARE', 'CONTINUE_BOOT', 'BOOT_COMPLETE'];
    var TRANSITIONS = {
        BOOTING:          ['BOOT_MENU_WINDOW', 'CONTINUE_BOOT'],
        BOOT_MENU_WINDOW: ['ADVANCED_SETUP', 'RECOVERY', 'BOOT_OPTIONS', 'FIRMWARE', 'CONTINUE_BOOT'],
        BOOT_OPTIONS:     ['ADVANCED_SETUP', 'RECOVERY', 'CONTINUE_BOOT'],
        ADVANCED_SETUP:   ['CONTINUE_BOOT'],
        RECOVERY:         ['CONTINUE_BOOT', 'BOOT_COMPLETE'],
        CONTINUE_BOOT:    ['BOOT_COMPLETE'],
        FIRMWARE:         [],
        BOOT_COMPLETE:    []
    };

    function createMachine() {
        var listeners = [];
        var m = {
            state: 'BOOTING',
            can: function (to) { return (TRANSITIONS[m.state] || []).indexOf(to) >= 0; },
            goto: function (to) {
                if (!m.can(to)) return false;
                var from = m.state; m.state = to;
                listeners.slice().forEach(function (fn) { try { fn(to, from); } catch (e) {  } });
                return true;
            },
            isPaused: function () { return m.state === 'ADVANCED_SETUP' || m.state === 'RECOVERY' || m.state === 'BOOT_OPTIONS' || m.state === 'FIRMWARE'; },
            isListening: function () { return m.state === 'BOOT_MENU_WINDOW'; },
            onChange: function (fn) { listeners.push(fn); }
        };
        return m;
    }

    function resolveShortcut(machine, e) {
        if (!e || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return null;
        if (!machine.isListening()) return null;
        for (var i = 0; i < SHORTCUTS.length; i++) {
            if (SHORTCUTS[i].key === e.key) return SHORTCUTS[i].action;
        }
        return null;
    }

    var NS = 'berkeos.settings.';
    var SCHEMA_KEY = NS + 'schemaVersion';
    var SCHEMA_VERSION = 1;

    function ls() { try { return root.localStorage || null; } catch (e) { return null; } }

    function readNs(cat) {
        var s = ls(); if (!s) return {};
        try {
            var o = JSON.parse(s.getItem(NS + cat) || 'null');
            return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
        } catch (e) { return {}; }
    }
    function writeNs(cat, obj) {
        var s = ls(); if (!s) return false;
        try { s.setItem(NS + cat, JSON.stringify(obj)); return true; } catch (e) { return false; }
    }
    function getSchemaVersion() {
        var s = ls(); var v = s ? parseInt(s.getItem(SCHEMA_KEY), 10) : NaN;
        return isNaN(v) ? 0 : v;
    }

    var MIGRATIONS = {
        1: function () {  }
    };
    function migrate() {
        var s = ls(); if (!s) return false;
        var cur = getSchemaVersion();
        if (cur > SCHEMA_VERSION) return false;
        for (var v = cur + 1; v <= SCHEMA_VERSION; v++) {
            try { if (MIGRATIONS[v]) MIGRATIONS[v](s); } catch (e) { return false; }
        }
        try { s.setItem(SCHEMA_KEY, String(SCHEMA_VERSION)); } catch (e) { return false; }
        return true;
    }

    var SCALES = [80, 90, 100, 110, 125, 150, 175, 200];
    var FONT_PCT = { small: 90, normal: 100, large: 115, xlarge: 130 };

    function applyPrefObject(el, p) {
        if (!el) return;
        var cl = el.classList, st = el.style;
        var scale = SCALES.indexOf(p.uiScale) >= 0 ? p.uiScale : 100;
        if (scale === 100) st.removeProperty('zoom'); else st.setProperty('zoom', String(scale / 100));
        var fp = FONT_PCT[p.fontSize] || 100;
        if (p.largeText) fp = Math.max(fp, 115);
        st.fontSize = fp === 100 ? '' : fp + '%';
        var anim = ['full', 'reduced', 'minimal', 'off'].indexOf(p.animationMode) >= 0 ? p.animationMode : 'full';
        ['reduced', 'minimal', 'off'].forEach(function (a) { cl.toggle('as-anim-' + a, anim === a); });
        var rm = !!p.reduceMotion || anim !== 'full';
        cl.toggle('lite-reduce-motion', rm);
        if (typeof el.setAttribute === 'function') { if (rm) el.setAttribute('data-as-reduce-motion', '1'); else el.removeAttribute('data-as-reduce-motion'); }
        cl.toggle('as-high-contrast', !!p.highContrast);
        cl.toggle('as-large-text', !!p.largeText);
        cl.toggle('as-no-glass', !!p.noGlass);
        cl.toggle('as-strong-focus', !!p.strongFocus);
        cl.toggle('as-cursor-large', p.cursorSize === 'large');
        ['crosshair', 'dot'].forEach(function (c) { cl.toggle('as-cursor-' + c, p.cursorStyle === c); });
        cl.toggle('as-btn-left', p.buttonPosition === 'left');
        cl.toggle('as-no-shadow', p.shadows === false);
        var mbOn = false; try { var mbc = JSON.parse(localStorage.getItem('berkeos_menubar') || 'null'); mbOn = !!(mbc && mbc.enabled === true); } catch (e) {  }
        cl.toggle('as-tb-top', p.taskbarPosition === 'top' && !mbOn);
        cl.toggle('as-tb-left', p.taskbarPosition === 'left');
        cl.toggle('as-tb-right', p.taskbarPosition === 'right');
        cl.toggle('as-tb-side', p.taskbarPosition === 'left' || p.taskbarPosition === 'right');
        ['compact', 'comfortable'].forEach(function (d) { cl.toggle('as-density-' + d, p.density === d); });
        ['mono', 'vivid'].forEach(function (d) { cl.toggle('as-icons-' + d, p.iconStyle === d); });
        cl.toggle('as-hide-badge', p.notifBadge === false);
        cl.toggle('as-title-compact', p.titleBar === 'compact');
    }

    function collectPrefs() {
        var d = readNs('display'), a = readNs('appearance'), x = readNs('accessibility'), i = readNs('input'), w = readNs('windows'), tb = readNs('taskbar');
        return {
            uiScale: d.uiScale, fontSize: d.fontSize, animationMode: a.animationMode,
            reduceMotion: x.reduceMotion, highContrast: x.highContrast, largeText: x.largeText,
            noGlass: x.noGlass, strongFocus: x.strongFocus, cursorSize: i.cursorSize,
            cursorStyle: i.cursorStyle, buttonPosition: w.buttonPosition, titleBar: w.titleBar,
            shadows: a.shadows, notifBadge: tb.notifBadge, density: a.density, iconStyle: a.iconStyle, taskbarPosition: tb.position
        };
    }

    function applyPrefs() {
        try {
            var s = ls();
            if (s && s.getItem('berkeos_safe_next') === '1') return false;
            if (!root.document) return false;
            applyPrefObject(root.document.documentElement, collectPrefs());
            return true;
        } catch (e) { return false; }
    }

    var API = {
        SHORTCUTS: SHORTCUTS, STATES: STATES, TRANSITIONS: TRANSITIONS,
        createMachine: createMachine, resolveShortcut: resolveShortcut,
        NS: NS, SCHEMA_KEY: SCHEMA_KEY, SCHEMA_VERSION: SCHEMA_VERSION,
        readNs: readNs, writeNs: writeNs, getSchemaVersion: getSchemaVersion,
        MIGRATIONS: MIGRATIONS, migrate: migrate,
        SCALES: SCALES, FONT_PCT: FONT_PCT,
        applyPrefObject: applyPrefObject, collectPrefs: collectPrefs, applyPrefs: applyPrefs,
        snapEdge: function () {
            var v = readNs('windows').snapSensitivity;
            return v === 'off' ? -1 : v === 'low' ? 3 : v === 'high' ? 16 : 6;
        },
        bootPrefs: function () {
            var b = readNs('boot');
            return {
                bootHints: b.bootHints !== false,
                bootTimeout: [0, 3, 5, 10].indexOf(b.bootTimeout) >= 0 ? b.bootTimeout : 0,
                defaultAction: ['normal', 'setup', 'options'].indexOf(b.defaultAction) >= 0 ? b.defaultAction : 'normal',
                bootSound: b.bootSound !== false,
                bootAnimation: b.bootAnimation !== false,
                bootAnimStyle: ['classic', 'neon'].indexOf(b.bootAnimStyle) >= 0 ? b.bootAnimStyle : 'classic'
            };
        }
    };
    root.BootCore = API;
    if (typeof module !== 'undefined' && module.exports) module.exports = API;

    if (root.document && root.document.documentElement) applyPrefs();
})(typeof window !== 'undefined' ? window : globalThis);
