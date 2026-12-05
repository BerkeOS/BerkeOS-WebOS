const BerkeIdle = {
    run: function (fn, timeout) {
        const go = () => { try { fn(); } catch (e) { console.error('BerkeIdle hata:', e); } };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: timeout || 4000 });
        else setTimeout(go, 200);
    },
    every: function (fn, ms) {
        let missed = false;
        const id = setInterval(() => {
            if (document.hidden) { missed = true; return; }
            missed = false;
            fn();
        }, ms);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && missed) { missed = false; try { fn(); } catch (e) { console.error('BerkeIdle hata:', e); } }
        });
        return id;
    }
};
window.BerkeIdle = BerkeIdle;
