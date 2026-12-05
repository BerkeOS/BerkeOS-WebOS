
const StartupApps = {
    KEY: 'berkeos_startup_apps',
    STAGGER_MS: 450,

    list: function() {
        try {
            const arr = JSON.parse(localStorage.getItem(this.KEY) || '[]');
            return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
        } catch (e) { return []; }
    },

    isEnabled: function(appId) { return this.list().includes(appId); },

    set: function(appId, enabled) {
        const cur = this.list().filter(x => x !== appId);
        if (enabled) cur.push(appId);
        try { localStorage.setItem(this.KEY, JSON.stringify(cur)); } catch (e) {}
    },

    run: function() {
        if (BerkeOS.store.safeMode) return;
        const container = document.getElementById('window-container');
        if (!container) return;

        this.list().forEach((appId, i) => {
            setTimeout(() => {
                if (container.querySelector(`.window[data-app="${CSS.escape(appId)}"]`)) return;
                const app = BerkeDW.apps.find(a => a.id === appId);
                const known = (app && app.installed !== false) ||
                    (typeof InstalledGames !== 'undefined' && InstalledGames.get(appId));
                if (!known) return;
                try { openApp(appId); } catch (e) { console.error('Başlangıç programı açılamadı:', appId, e); }
            }, i * this.STAGGER_MS);
        });
    }
};
