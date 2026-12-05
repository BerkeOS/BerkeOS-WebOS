(function () {
    'use strict';
    if (typeof window === 'undefined' || window.RetroRewind) return;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const CAP_MS = 2000, MAX_N = 40, MAX_BYTES = 96 * 1024 * 1024, STEP_MS = 350;
    const R = { ring: [], bytes: 0, timer: 0, rew: 0, frameEl: null, unsupported: false, busy: false };

    function emu() {
        try { const fr = document.getElementById('br-frame'); const w = fr && fr.contentWindow; const e = w && w.EJS_emulator;
            const gm = e && e.gameManager; return gm && typeof gm.getState === 'function' && typeof gm.loadState === 'function' ? { e, gm, fr } : null; } catch (err) { return null; }
    }
    function push(state) {
        R.ring.push(state); R.bytes += state.byteLength || state.length || 0;
        while (R.ring.length > MAX_N || R.bytes > MAX_BYTES) { const o = R.ring.shift(); R.bytes -= (o && (o.byteLength || o.length)) || 0; }
    }
    function capture() {
        if (R.rew || R.busy || document.hidden) return;
        const x = emu(); if (!x) return;
        try { if (x.e.paused || x.e.isPaused) return; } catch (e) { }
        try { const s = x.gm.getState(); if (s && (s.byteLength || s.length)) push(s); else if (!R.unsupported) { R.unsupported = true; paint(); } }
        catch (e) { R.unsupported = true; paint(); }
    }
    function stepBack() {
        const x = emu(); if (!x || R.ring.length < 2) return;
        R.ring.pop(); const s = R.ring[R.ring.length - 1];
        try { x.gm.loadState(s); } catch (e) { R.unsupported = true; stop(); paint(); }
    }
    function start() { if (R.rew) return; if (R.unsupported || !emu()) { paint(); return; } R.rew = setInterval(stepBack, STEP_MS); stepBack(); }
    function stop() { if (R.rew) { clearInterval(R.rew); R.rew = 0; } }

    function paint() {
        const b = document.getElementById('rr-btn'); if (!b) return;
        b.textContent = R.unsupported ? '⏪ ' + T('Desteklenmiyor', 'Unsupported') : '⏪ ' + T('Geri sar', 'Rewind') + ' (' + R.ring.length + ')';
        b.style.opacity = R.unsupported ? .5 : 1;
    }
    function ensureBtn() {
        const fr = document.getElementById('br-frame');
        if (!fr) { if (R.frameEl) { R.frameEl = null; R.ring = []; R.bytes = 0; R.unsupported = false; stop(); } return; }
        if (R.frameEl !== fr) { R.frameEl = fr; R.ring = []; R.bytes = 0; R.unsupported = false; }
        if (document.getElementById('rr-btn')) { paint(); return; }
        const host = fr.parentNode; if (!host) return; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        const b = document.createElement('button'); b.id = 'rr-btn'; b.type = 'button';
        b.style.cssText = 'position:absolute;right:10px;bottom:10px;z-index:5;background:rgba(0,0,0,.65);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:7px 12px;font:13px system-ui;cursor:pointer;backdrop-filter:blur(6px);user-select:none';
        b.title = T('Basılı tut: oyunu geri sar', 'Hold to rewind the game');
        ['mousedown', 'touchstart'].forEach(ev => b.addEventListener(ev, e => { e.preventDefault(); start(); }, { passive: false }));
        ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach(ev => b.addEventListener(ev, stop));
        host.appendChild(b); paint();
    }

    window.RetroRewind = { capture, stepBack, _ring: R };
    setInterval(capture, CAP_MS);
    setInterval(ensureBtn, 1500);
})();
