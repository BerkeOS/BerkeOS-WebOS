(function () {
    'use strict';
    if (window.__BERKE_EMBED) return;
    let tries = 0;
    const timer = setInterval(() => {
        if (++tries > 30) { clearInterval(timer); return; }
        try {
            if (typeof BerkeOS === 'undefined' || !BerkeOS.store || !BerkeOS.store.user) return;
            const key = 'berkeos_cron_v1_' + String(BerkeOS.store.user);
            const jobs = JSON.parse(localStorage.getItem(key) || '[]');
            clearInterval(timer);
            if (Array.isArray(jobs) && jobs.length && typeof LazyLoader !== 'undefined') LazyLoader.ensure('terminal');
        } catch (e) { clearInterval(timer); }
    }, 20000);
})();
