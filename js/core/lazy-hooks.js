(function () {
    'use strict';
    if (typeof window === 'undefined' || window.__berkeLazyHooks) return;
    window.__berkeLazyHooks = true;

    const KEY = 'berkeos_wrapped_v1', SEEN = 'berkeos_wrapped_seen', TICK = 5, IDLE_MS = 120000, HASH = '#berkepack=';
    const key = () => ((typeof SystemUsers !== 'undefined' && SystemUsers.prefix) ? SystemUsers.prefix() : '') + KEY;
    const pad = n => String(n).padStart(2, '0');
    const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

    let data = null, dirty = false, lastInput = Date.now(), lastApp = '', loadedKey = '';
    function load() {
        const k = key();
        if (data && loadedKey === k) return;
        loadedKey = k;
        try {
            const d = JSON.parse(localStorage.getItem(k) || '{}');
            data = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
        } catch (e) { data = {}; }
    }
    function save() {
        if (!dirty || !data) return;
        dirty = false;
        try { localStorage.setItem(loadedKey, JSON.stringify(data)); } catch (e) { }
    }
    function bucket(y) {
        if (!data[y] || typeof data[y] !== 'object') data[y] = {};
        const b = data[y];
        if (!b.apps || typeof b.apps !== 'object') b.apps = {};
        if (!b.opens || typeof b.opens !== 'object') b.opens = {};
        if (!b.days || typeof b.days !== 'object') b.days = {};
        if (!Array.isArray(b.hours) || b.hours.length !== 24) b.hours = Array(24).fill(0);
        return b;
    }
    function sample() {
        if (document.hidden || Date.now() - lastInput > IDLE_MS) return;
        const w = document.querySelector('#window-container .window.active');
        const id = w && w.dataset ? w.dataset.app : '';
        if (!id) return;
        load();
        const now = new Date(), b = bucket(now.getFullYear()), dk = dayKey(now);
        b.apps[id] = (b.apps[id] || 0) + TICK;
        b.days[dk] = (b.days[dk] || 0) + TICK;
        b.hours[now.getHours()] += TICK;
        if (id !== lastApp) { b.opens[id] = (b.opens[id] || 0) + 1; lastApp = id; }
        dirty = true;
    }
    ['mousemove', 'keydown', 'mousedown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
    setInterval(sample, TICK * 1000);
    setInterval(save, 30000);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.BerkeWrappedFlush = save;

    function announce() {
        const d = new Date();
        if (d.getMonth() !== 11) return;
        const tag = String(d.getFullYear());
        let seen = '';
        try { seen = localStorage.getItem(SEEN) || ''; } catch (e) { return; }
        if (seen === tag) return;
        save(); load();
        const b = data[tag];
        const total = b && b.apps ? Object.values(b.apps).reduce((a, n) => a + (+n || 0), 0) : 0;
        if (!total) return;
        try { localStorage.setItem(SEEN, tag); } catch (e) { return; }
        if (typeof showNotification === 'function') showNotification('🎁 Berke Wrapped ' + tag, (typeof window.WowT === 'function' ? window.WowT('Yıllık özetin hazır. Uygulamayı aç.', 'Your yearly recap is ready. Open the app.') : 'Yıllık özetin hazır. Uygulamayı aç.'), '🎁');
    }

    function packHash() {
        if ((location.hash || '').indexOf(HASH) !== 0) return;
        if (typeof LazyLoader === 'undefined') return;
        LazyLoader.ensure('berkepack').then(() => { if (window.BerkePack && window.BerkePack.checkHash) window.BerkePack.checkHash(); }).catch(() => { });
    }

    setTimeout(announce, 7000);
    setTimeout(packHash, 3500);
})();
