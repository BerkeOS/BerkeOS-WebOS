(function () {
    const lazy4 = (fn) => () => { try { fn(); } catch (e) {  } };
    const ACTIONS = {
        ai:        { label: () => tl('l.shortcut_extras.berkeai'), def: 'Ctrl+Shift+Space', fn: () => { if (typeof toggleAI === 'function') toggleAI(); } },
        assistant: { label: () => tl('l.shortcut_extras.berke_assistant_voice'), def: 'Alt+A', fn: () => { if (window.BerkeAssistant) BerkeAssistant.toggle(); } },
        mission:   { label: () => tl('l.shortcut_extras.mission_control_window_overview'), def: 'F3', fn: () => { if (window.Lite4) Lite4.mission(); } },
        taskmgr:   { label: () => tl('l.shortcut_extras.task_manager'), def: 'Alt+M', fn: () => { if (typeof openApp === 'function') openApp('taskmgr'); } },
        recovery:  { label: () => tl('l.shortcut_extras.recovery_menu'), def: 'Ctrl+Shift+K', fn: () => { if (window.RecoveryMenu) RecoveryMenu.open('manual'); } },
        vkeyboard: { label: () => tl('l.shortcut_extras.virtual_keyboard'), def: 'Alt+K', fn: () => { if (window.VirtualKeyboard) VirtualKeyboard.toggle(); } },
        osk:       { label: () => tl('l.shortcut_extras.on_screen_keyboard_accessibility'), def: 'Ctrl+Alt+K', fn: lazy4(() => Lite4.lazyRun('access', ['js/apps/lite4/access.js'], () => { try { AccessApp.osk(); } catch (e) {} })) },
        dictate:   { label: () => tl('l.shortcut_extras.dictation'), def: 'Ctrl+Alt+D', fn: lazy4(() => Lite4.lazyRun('access', ['js/apps/lite4/access.js'], () => { try { AccessApp.dictate(); } catch (e) {} })) },
        fullscreen: { label: () => tl('l.shortcut_extras.app_fullscreen'), def: 'Alt+Enter', fn: () => { if (window.BerkeFullscreen) BerkeFullscreen.toggle(); } },
        brightup:   { label: () => tl('l.shortcut_extras.brightness_up'), def: 'Alt+PageUp', fn: () => { if (window.Brightness) Brightness.step(1); } },
        brightdown: { label: () => tl('l.shortcut_extras.brightness_down'), def: 'Alt+PageDown', fn: () => { if (window.Brightness) Brightness.step(-1); } },
        windowtheme: { label: () => tl('l.shortcut_extras.reset_window_theme'), def: 'Alt+Shift+T', fn: () => { if (window.WindowTheme) WindowTheme.reset(); } },
        share:     { label: () => tl('l.shortcut_extras.share_selected_text'), def: 'Ctrl+Alt+S', fn: lazy4(() => { const sel = String(window.getSelection && window.getSelection() || '').trim(); Lite4.share({ kind: 'text', text: sel }); }) }
    };
    const reg = () => {
        const SM = window.ShortcutManager;
        if (!SM) return false;
        Object.keys(ACTIONS).forEach(id => { if (!SM.ACTIONS[id]) SM.ACTIONS[id] = Object.assign({ native: true }, ACTIONS[id]); });
        return true;
    };
    if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 40) clearInterval(t); }, 500); }
})();
