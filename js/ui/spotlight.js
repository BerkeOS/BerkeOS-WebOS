(function () {
    'use strict';
    const KEY = 'berkeos_spotlight';
    const DEF = { on: false, size: 320, strength: 22, color: 'white' };
    const COLORS = { white: '255,255,255', warm: '255,214,150', accent: null };
    let cfg = Object.assign({}, DEF), el = null, raf = 0, px = 0, py = 0, seen = false;

    function sanitize(c) {
        const o = Object.assign({}, DEF);
        if (c && typeof c === 'object') {
            if (typeof c.on === 'boolean') o.on = c.on;
            const s = Number(c.size); if (Number.isFinite(s)) o.size = Math.max(120, Math.min(700, Math.round(s)));
            const g = Number(c.strength); if (Number.isFinite(g)) o.strength = Math.max(3, Math.min(60, Math.round(g)));
            if (c.color in COLORS) o.color = c.color;
        }
        return o;
    }
    function load() { try { cfg = sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { cfg = Object.assign({}, DEF); } }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
    function accentRgb() {
        const v = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
        const m = /^#?([0-9a-f]{6})$/i.exec(v);
        if (m) { const n = parseInt(m[1], 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
        return '0,212,255';
    }
    function allowed() {
        const root = document.documentElement;
        return cfg.on && !root.classList.contains('lite-reduce-motion') && localStorage.getItem('berkeos_installed') === 'true';
    }
    function ensure() {
        if (el) return el;
        el = document.createElement('div'); el.id = 'bos-spotlight';
        document.body.appendChild(el);
        return el;
    }
    function style() {
        if (!el) return;
        el.style.setProperty('--sp-size', cfg.size + 'px');
        el.style.setProperty('--sp-a', (cfg.strength / 100).toFixed(2));
        el.style.setProperty('--sp-rgb', COLORS[cfg.color] || accentRgb());
    }
    function frame() {
        raf = 0; if (!el) return;
        el.style.setProperty('--sp-x', px + 'px'); el.style.setProperty('--sp-y', py + 'px');
        el.classList.toggle('on', allowed() && seen);
    }
    function onMove(e) {
        if (!cfg.on || (e.pointerType && e.pointerType === 'touch')) return;
        px = e.clientX; py = e.clientY; seen = true;
        if (!el) { ensure(); style(); }
        if (!raf) raf = requestAnimationFrame(frame);
    }
    function apply() {
        if (cfg.on) { ensure(); style(); } else { seen = false; if (el) el.classList.remove('on'); }
    }

    load();
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { seen = false; if (el) el.classList.remove('on'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && el) el.classList.remove('on'); });

    window.Spotlight = {
        defaults: DEF, colors: Object.keys(COLORS),
        conf: () => Object.assign({}, cfg),
        set: (patch) => { cfg = sanitize(Object.assign({}, cfg, patch)); save(); apply(); return Object.assign({}, cfg); },
        toggle: () => window.Spotlight.set({ on: !cfg.on }).on,
        reset: () => { cfg = Object.assign({}, DEF); save(); apply(); }
    };
    let t = 0;
    const iv = setInterval(() => {
        if (typeof ShortcutManager !== 'undefined' && ShortcutManager.ACTIONS) {
            if (!ShortcutManager.ACTIONS.spotlight) ShortcutManager.ACTIONS.spotlight = { label: () => (typeof L === 'function' ? tl('l.lite3_settings.spotlight_light') : 'Spotlight'), def: '', fn: () => window.Spotlight.toggle() };
            clearInterval(iv);
        } else if (++t > 20) clearInterval(iv);
    }, 1000);
})();
