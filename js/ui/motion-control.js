(function () {
    'use strict';
    if (typeof window === 'undefined' || window.MotionControl) return;

    const W = 64, H = 48, THRESH = 28, MIN_MASS = 0.035, SWIPE_DX = 0.34, WINDOW_MS = 520, COOLDOWN_MS = 1400;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const note = (m, i) => { if (typeof showNotification === 'function') showNotification('✋ ' + T('Hareket Kontrolü', 'Motion Control'), m, i || '✋', true); };

    const M = { on: false, stream: null, video: null, cv: null, ctx: null, prev: null, hist: [], last: 0, raf: 0, box: null };

    function detectSwipe(hist, now) {
        const h = hist.filter(p => now - p.t <= WINDOW_MS && p.mass >= MIN_MASS);
        if (h.length < 4) return null;
        const dx = h[h.length - 1].x - h[0].x;
        if (dx > SWIPE_DX) return 'right';
        if (dx < -SWIPE_DX) return 'left';
        return null;
    }
    if (typeof module !== 'undefined' && module.exports) { module.exports = { detectSwipe }; }
    if (typeof document === 'undefined') return;

    function stepDesktop(dir) {
        try {
            const vd = VirtualDesktops, ds = vd.desktops || []; if (ds.length < 2) { note(T('Birden fazla sanal masaüstü yok', 'Only one virtual desktop'), 'ℹ️'); return; }
            const i = ds.findIndex(d => d.id === vd.activeId), n = (i + (dir === 'right' ? 1 : -1) + ds.length) % ds.length;
            vd.switchTo(ds[n].id);
        } catch (e) { }
    }

    function loop() {
        if (!M.on) return;
        M.raf = requestAnimationFrame(loop);
        if (M.video.readyState < 2) return;
        const now = performance.now(); if (now - (M._ft || 0) < 66) return; M._ft = now;
        M.ctx.drawImage(M.video, 0, 0, W, H);
        const d = M.ctx.getImageData(0, 0, W, H).data;
        const g = new Uint8Array(W * H); for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) | 0;
        if (M.prev) {
            let cnt = 0, sx = 0;
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (Math.abs(g[k] - M.prev[k]) > THRESH) { cnt++; sx += x; } }
            const mass = cnt / (W * H), cx = cnt ? 1 - (sx / cnt) / W : 0.5;
            M.hist.push({ t: now, x: cx, mass }); if (M.hist.length > 20) M.hist.shift();
            if (M.box) M.box.style.boxShadow = mass > MIN_MASS ? '0 0 0 3px #00D4FF' : 'none';
            if (now - M.last > COOLDOWN_MS) {
                const dir = detectSwipe(M.hist, now);
                if (dir) { M.last = now; M.hist.length = 0; stepDesktop(dir); if (M.box) { M.box.dataset.d = dir; } }
            }
        }
        M.prev = g;
    }

    async function start() {
        if (M.on) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { note(T('Bu tarayıcı kamerayı desteklemiyor', 'Camera not supported'), '⚠️'); return; }
        try { M.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' }, audio: false }); }
        catch (e) { note(T('Kamera izni verilmedi', 'Camera permission denied'), '⚠️'); return; }
        M.video = document.createElement('video'); M.video.muted = true; M.video.playsInline = true; M.video.srcObject = M.stream; await M.video.play().catch(() => { });
        M.cv = document.createElement('canvas'); M.cv.width = W; M.cv.height = H; M.ctx = M.cv.getContext('2d', { willReadFrequently: true });
        const box = document.createElement('div'); box.id = 'motion-ctl-box';
        box.style.cssText = 'position:fixed;right:14px;bottom:70px;width:112px;height:84px;border-radius:12px;overflow:hidden;z-index:99990;border:1px solid rgba(255,255,255,.3);background:#000;opacity:.85;cursor:pointer;transition:box-shadow .15s';
        box.title = T('Hareket Kontrolü — kapatmak için tıkla', 'Motion Control — click to stop');
        M.video.style.cssText = 'width:100%;height:100%;object-fit:cover;transform:scaleX(-1)'; box.appendChild(M.video);
        box.onclick = stop; document.body.appendChild(box); M.box = box;
        M.on = true; M.prev = null; M.hist = []; M.last = 0; M.raf = requestAnimationFrame(loop);
        note(T('Açık: elini sağa/sola salla → sanal masaüstü değişir. Kapatmak için köşedeki kameraya tıkla.', 'On: wave hand left/right to switch virtual desktop. Click the preview to stop.'));
    }
    function stop() {
        M.on = false; cancelAnimationFrame(M.raf);
        if (M.stream) M.stream.getTracks().forEach(t => t.stop()); M.stream = null;
        if (M.box) M.box.remove(); M.box = null; M.video = null; M.prev = null;
    }

    window.MotionControl = { start, stop, toggle: () => (M.on ? stop() : start()), detectSwipe, get on() { return M.on; } };

    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._mc) return; CommandPalette._mc = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () {
            const c = oc();
            c.push({ id: 'cmd:motionctl', group: 'commands', icon: '✋', title: T('Hareket kontrolünü aç/kapat', 'Toggle motion control'), keys: 'hareket el kamera jest gesture swipe webcam masaüstü', run: () => window.MotionControl.toggle(), sub: T('El sallayarak masaüstü değiştir (kamera)', 'Switch desktops by waving (camera)') });
            return c;
        };
    })();
    window.addEventListener('beforeunload', stop);
})();
