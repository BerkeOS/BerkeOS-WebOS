(function () {
    'use strict';
    const inst = new Map();
    LiteApps.register('berke3d', {
        setup: (win, body) => { try { inst.set(win, window.B3D.mount(body)); } catch (e) { console.error('Berke 3D', e); body.innerHTML = '<div style="padding:20px;color:#f88">Berke 3D başlatılamadı: ' + String(e.message).replace(/</g, '&lt;') + '</div>'; } },
        teardown: win => { const i = inst.get(win) || inst.get(undefined) || [...inst.values()][0]; if (i) { try { i.destroy(); } catch (e) { } } inst.clear(); }
    });
})();
