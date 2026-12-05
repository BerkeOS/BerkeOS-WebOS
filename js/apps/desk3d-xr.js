(function () {
    'use strict';
    if (typeof window === 'undefined' || window.Desk3DXR) return;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const X = { session: null, dolly: null, active: false };

    function note(m) { if (typeof showNotification === 'function') showNotification('🥽 VR', m, '🥽', true); }

    async function enter() {
        const D = window.Desk3D; if (!D || !D.R || !D.S || !D.cam) { note(T('3D Masaüstü hazır değil', '3D Desktop not ready')); return; }
        if (X.active) return;
        try {
            const R = D.R, cam = D.cam, scene = D.S.scene;
            const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
            R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor');
            await R.xr.setSession(session);
            const dolly = new THREE.Group(); dolly.position.set(D.pos.x, 0, D.pos.z); dolly.rotation.y = D.yaw || 0;
            const saved = { pos: cam.position.clone(), parent: cam.parent };
            scene.add(dolly); dolly.add(cam); cam.position.set(0, 0, 0);
            X.session = session; X.dolly = dolly; X.saved = saved; X.active = true;
            cancelAnimationFrame(D.raf);
            let last = performance.now();
            R.setAnimationLoop(() => {
                const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
                try {
                    for (const src of session.inputSources || []) {
                        const gp = src.gamepad; if (!gp || !gp.axes) continue;
                        const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0], gp.axes[1]];
                        if (Math.abs(ax[0]) < .15 && Math.abs(ax[1]) < .15) continue;
                        const head = R.xr.getCamera ? R.xr.getCamera() : cam, e = new THREE.Euler().setFromQuaternion(head.quaternion, 'YXZ');
                        const yaw = e.y + dolly.rotation.y, L = D.LIM || 6, sp = 2.2 * dt;
                        dolly.position.x = Math.max(-L, Math.min(L, dolly.position.x + (Math.sin(yaw) * ax[1] + Math.cos(yaw) * ax[0]) * sp));
                        dolly.position.z = Math.max(-L, Math.min(L, dolly.position.z + (Math.cos(yaw) * ax[1] - Math.sin(yaw) * ax[0]) * sp));
                    }
                    const t = now / 1000; D.S.anim.forEach(f => f(t));
                    R.setRenderTarget(null); R.render(scene, cam);
                } catch (e) { console.warn('VR kare hatası', e); }
            });
            session.addEventListener('end', leave);
            note(T('VR başladı: thumbstick ile yürü, TV ekranlarına bak.', 'VR started: walk with the thumbstick.'));
        } catch (e) { console.warn('WebXR başlatılamadı', e); note(T('VR başlatılamadı: ', 'VR failed: ') + (e && e.message || e)); leave(); }
    }

    function leave() {
        const D = window.Desk3D;
        try {
            if (D && D.R) { D.R.setAnimationLoop(null); try { D.R.xr.enabled = false; } catch (e) { } }
            if (D && D.cam && X.dolly) {
                const cam = D.cam; X.dolly.remove(cam); if (X.dolly.parent) X.dolly.parent.remove(X.dolly);
                if (X.saved && X.saved.parent) X.saved.parent.add(cam);
                cam.position.copy(X.saved ? X.saved.pos : new THREE.Vector3(0, 1.7, 0)); cam.rotation.set(0, 0, 0); cam.up.set(0, 1, 0);
            }
            if (X.active && D && D.S && D.R) { D.last = 0; D.loop(); }
        } catch (e) { console.warn(e); }
        X.session = null; X.dolly = null; X.active = false;
    }

    async function addButton(body) {
        if (!navigator.xr || !body || body.querySelector('.d3-vr')) return;
        let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { }
        if (!ok || !body.isConnected) return;
        const host = body.querySelector('.d3-cv') && body.querySelector('.d3-cv').parentNode; if (!host) return;
        const b = document.createElement('button'); b.className = 'd3-vr'; b.textContent = '🥽 VR';
        b.title = T('VR gözlükte aç (deneysel)', 'Open in VR headset (experimental)');
        b.style.cssText = 'position:absolute;top:6px;left:296px;background:rgba(28,11,42,.82);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer;backdrop-filter:blur(6px);z-index:4';
        b.onclick = () => (X.active && X.session ? X.session.end() : enter());
        host.appendChild(b);
    }

    window.Desk3DXR = { enter, leave, get active() { return X.active; } };

    let tries = 0;
    (function wrap() {
        if (typeof Desk3D === 'undefined') { setTimeout(wrap, tries++ < 40 ? 500 : 3000); return; }
        if (Desk3D._xrWrapped) return; Desk3D._xrWrapped = true;
        const orig = Desk3D.render, ot = Desk3D.teardown;
        Desk3D.render = function (body) { const r = orig.call(this, body); setTimeout(() => addButton(body), 400); return r; };
        Desk3D.teardown = function () { try { if (X.session) X.session.end(); } catch (e) { } X.active = false; X.session = null; X.dolly = null; return ot.apply(this, arguments); };
    })();
})();
