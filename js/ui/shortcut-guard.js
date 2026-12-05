(function () {
    'use strict';
    if (window.__berkeShortcutGuard) return;
    window.__berkeShortcutGuard = true;

    const SCREENS = ['boot-screen', 'setup-screen', 'lock-screen-overlay', 'switch-user-overlay', 'recovery-screen', 'lc-cover', 'screensaver-overlay', 'sleep-overlay'];
    const visible = (el) => {
        if (!el) return false;
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.02;
    };
    const recoveryOn = () => { const r = document.getElementById('recovery-screen'); return !!(r && r.classList.contains('active')); };
    const locked = () => recoveryOn() || SCREENS.some(id => visible(document.getElementById(id)));

    const ALT_LETTERS = ['a', 'q', 'w', 'k', 'd', 'b', 'h', 'x'];
    const ALT_CODES = ['Enter', 'NumpadEnter', 'PageUp', 'PageDown', 'Tab', 'F2'];
    const CA_LETTERS = ['d', 'k', 's', 'r'];

    function letterHit(e, list) {
        const k = String(e.key || '').toLowerCase();
        const c = /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : '';
        return list.includes(k) || (c && list.includes(c));
    }

    function isBlocked(e) {
        const c = e.ctrlKey, a = e.altKey, s = e.shiftKey, m = e.metaKey, code = e.code || '';
        if (c && a && typeof e.getModifierState === 'function' && e.getModifierState('AltGraph')) return false;
        if (e.key === 'F3' && !c && !a && !s && !m) return true;
        if (code === 'Space' && c && !a && !m) return true;
        if (c && s && !a && !m && (e.key === 'Escape' || letterHit(e, ['k']))) return true;
        if (c && a && !m && (e.key === 'ArrowUp' || letterHit(e, CA_LETTERS))) return true;
        if (m && !c && !a && letterHit(e, ['r'])) return true;
        if (a && !c && !m) {
            if (letterHit(e, ALT_LETTERS) || ALT_CODES.includes(code) || ALT_CODES.includes(e.key)) return true;
            if (s && letterHit(e, ['t'])) return true;
        }
        return false;
    }

    const EDIT_LETTERS = ['a', 'c', 'v', 'x', 'z', 'y'];
    const EDIT_KEYS = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    function isEditCombo(e) {
        if (e.altKey || e.metaKey) return false;
        return letterHit(e, EDIT_LETTERS) || EDIT_KEYS.includes(e.key);
    }
    function isAltGr(e) {
        return e.ctrlKey && e.altKey && typeof e.getModifierState === 'function' && e.getModifierState('AltGraph');
    }

    window.addEventListener('keydown', function (e) {
        const plainF3 = e.key === 'F3' && !e.shiftKey;
        if (!(e.ctrlKey || e.altKey || e.metaKey) && !plainF3) return;
        if (isAltGr(e)) return;
        if (isBlocked(e)) {
            if (!locked()) return;
            e.stopImmediatePropagation();
            e.preventDefault();
            return;
        }
        if (isEditCombo(e) || !locked()) return;
        e.stopImmediatePropagation();
    }, true);
})();
