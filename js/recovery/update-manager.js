
const UpdateManager = {
    STATE_KEY: 'update_manager_state',

    ROADMAP: [
        { version: '7.0.1', build: '2026.09.03', codename: null,
          title: 'Güvenlik Güncellemesi KB7002', size: '128 MB',
          notes: 'Küçük güvenlik yamaları ve kararlılık iyileştirmeleri.' },
        { version: '7.1.0', build: '2026.09.21', codename: null,
          title: 'Sürücü Güncellemesi: display.drv v1.3', size: '340 MB',
          notes: 'Ekran sürücüsü performans ve uyumluluk iyileştirmesi.' },
        { version: '7.2.0', build: '2026.10.05', codename: 'Ultimate+',
          title: 'BerkeOS v7 Ultimate 7.2 Kümülatif Güncelleme', size: '1.2 GB',
          notes: 'Kümülatif güncelleme: birikmiş hata düzeltmeleri ve küçük iyileştirmeler.' }
    ],

    _TK: {
        'Güvenlik Güncellemesi KB7002': 'upd.t_kb7002',
        'Sürücü Güncellemesi: display.drv v1.3': 'upd.t_display',
        'BerkeOS v7 Ultimate 7.2 Kümülatif Güncelleme': 'upd.t_cumul72',
        'Güvenlik Güncellemesi KB6002': 'upd.t_kb6002',
        'BerkeOS v7 Ultimate Kümülatif Güncelleme': 'upd.t_cumul'
    },
    _NK: {
        'Küçük güvenlik yamaları ve kararlılık iyileştirmeleri.': 'upd.n_kb7002',
        'Ekran sürücüsü performans ve uyumluluk iyileştirmesi.': 'upd.n_display',
        'Kümülatif güncelleme: birikmiş hata düzeltmeleri ve küçük iyileştirmeler.': 'upd.n_cumul72'
    },
    locTitle: function(title) {
        const m = String(title || '').match(/^(.*?)(\s\(v[\d.]+\))?$/);
        const base = m ? m[1] : title, suf = (m && m[2]) || '';
        const k = this._TK[base];
        return (k ? t(k, base) : base) + suf;
    },
    locNotes: function(notes) {
        const k = this._NK[notes];
        return k ? t(k, notes) : notes;
    },

    checking: false,
    downloading: false,

    _cmp: function(a, b) {
        const pa = a.split('.').map(Number);
        const pb = b.split('.').map(Number);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
            const x = pa[i] || 0, y = pb[i] || 0;
            if (x !== y) return x - y;
        }
        return 0;
    },

    getInstalledVersion: async function() {
        const state = await BerkeDB.get(this.STATE_KEY);
        return (state && state.installedVersion) || CONFIG.version;
    },

    applyPersistedVersion: async function() {
        try {
            const state = await BerkeDB.get(this.STATE_KEY);
            if (state && state.installedVersion) {
                CONFIG.version = state.installedVersion;
                if (state.build) CONFIG.build = state.build;
                if (state.codename) CONFIG.codename = state.codename;
            }
        } catch (e) {  }
    },

    findNextUpdate: async function() {
        const installed = await this.getInstalledVersion();
        return this.ROADMAP.find(u => this._cmp(u.version, installed) > 0) || null;
    },

    check: async function() {
        if (this.checking) return null;
        this.checking = true;
        try {
            await new Promise(resolve => setTimeout(resolve, 1100));
            return await this.findNextUpdate();
        } finally {
            this.checking = false;
        }
    },

    _simulateProgress: function(durationMs, onTick) {
        return new Promise(resolve => {
            const start = performance.now();
            const frame = (now) => {
                const elapsed = now - start;
                const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
                onTick(pct);
                if (pct < 100) requestAnimationFrame(frame);
                else resolve();
            };
            requestAnimationFrame(frame);
        });
    },

    install: async function(version, onProgress) {
        const update = this.ROADMAP.find(u => u.version === version);
        if (!update) throw new Error('Bilinmeyen güncelleme: ' + version);

        this.downloading = true;
        try {
            if (typeof BackupManager !== 'undefined') {
                await BackupManager.beforeRiskyAction(t('rp.pre_update', 'Güncelleme öncesi') + ' (v' + update.version + ')');
            }
            await this._simulateProgress(1600, pct => onProgress && onProgress(pct, 'download'));
            await this._simulateProgress(900, pct => onProgress && onProgress(pct, 'install'));

            await BerkeDB.set(this.STATE_KEY, {
                installedVersion: update.version,
                build: update.build,
                codename: update.codename || CONFIG.codename
            });

            const log = await UpdateLog.list();
            const maxId = log.reduce((m, u) => Math.max(m, u.id || 0), 0);
            log.unshift({ id: maxId + 1, title: `${update.title} (v${update.version})`, date: new Date().toISOString() });
            await BerkeDB.set('update_log', log);

            return update;
        } finally {
            this.downloading = false;
        }
    }
};
