
const NTPClock = {
    offsetMs: 0,
    synced: false,
    lastSyncAt: 0,
    SYNC_INTERVAL_MS: 30 * 60 * 1000,
    _syncing: false,

    now: function() {
        return new Date(Date.now() + this.offsetMs);
    },

    _endpoints: [
        {
            url: 'https://timeapi.io/api/Time/current/zone?timeZone=UTC',
            parse: (data, rtt) => data && data.dateTime
                ? new Date(data.dateTime + 'Z').getTime() + rtt / 2
                : null
        },
        {
            url: 'https://worldtimeapi.org/api/timezone/Etc/UTC',
            parse: (data, rtt) => data && typeof data.unixtime === 'number'
                ? data.unixtime * 1000 + rtt / 2
                : null
        }
    ],

    sync: async function() {
        if (this._syncing) return this.synced;
        this._syncing = true;
        try {
            for (const ep of this._endpoints) {
                try {
                    const t0 = Date.now();
                    const res = await fetch(ep.url, { cache: 'no-store' });
                    if (!res.ok) continue;
                    const data = await res.json();
                    const t1 = Date.now();
                    const rtt = t1 - t0;
                    const serverMs = ep.parse(data, rtt);
                    if (!serverMs || !isFinite(serverMs)) continue;

                    this.offsetMs = serverMs - t1;
                    this.synced = true;
                    this.lastSyncAt = Date.now();
                    console.log(`NTPClock: internet saatiyle senkronize edildi (ofset: ${Math.round(this.offsetMs)}ms)`);
                    document.dispatchEvent(new CustomEvent('ntpclock:synced', { detail: { offsetMs: this.offsetMs } }));
                    return true;
                } catch (e) {
                    continue;
                }
            }
            console.warn('NTPClock: internet saatine ulaşılamadı, cihaz saati kullanılacak.');
            return false;
        } finally {
            this._syncing = false;
        }
    },

    init: function() {
        this.sync();
        BerkeIdle.every(() => this.sync(), this.SYNC_INTERVAL_MS);
    }
};

window.NTPClock = NTPClock;
