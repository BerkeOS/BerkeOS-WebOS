const KaportaBall = {
    open(body) {
        body.style.padding = '0'; body.style.overflow = 'hidden';
        const f = document.createElement('iframe');
        f.title = 'KaportaBall'; f.style.cssText = 'width:100%;height:100%;border:0;display:block';
        f.setAttribute('allow', 'fullscreen; autoplay; gamepad');
        f.addEventListener('load', () => f.contentWindow.focus());
        f.src = 'games/kaportaball/index.html?lang=' + (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
        this.frame = f; this.host = body; this.paid = {};
        this.onMsg = (e) => { if (this.frame && e.source === this.frame.contentWindow && (location.protocol === 'file:' || e.origin === location.origin) && e.data) this.handle(e.data); };
        window.addEventListener('message', this.onMsg);
        body.replaceChildren(f);
    },
    post(msg) { if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol === 'file:' ? '*' : location.origin); },
    num(v, max) { v = Number(v); return Number.isFinite(v) ? Math.max(-max, Math.min(max, v)) : 0; },
    list(a, n, max) { return Array.from({ length: n }, (_, i) => this.num(Array.isArray(a) ? a[i] : 0, max)); },
    input(i) {
        i = i || {};
        return { throttle: this.num(i.throttle, 1), steer: this.num(i.steer, 1), airRoll: this.num(i.airRoll, 1), boost: !!i.boost, drift: !!i.drift, jump: !!i.jump };
    },
    snap(s) {
        if (!s || !Array.isArray(s.c)) return null;
        const state = ['countdown', 'playing', 'paused', 'goal', 'replay', 'ended'].includes(s.s) ? s.s : 'playing';
        return { s: state, b: this.list(s.b, 3, 500), q: this.list(s.q, 4, 1), sc: this.list(s.sc, 2, 999), t: this.num(s.t, 99999), o: !!s.o,
            n: Math.max(1, Math.min(3, this.num(s.n, 3) | 0)), cd: String(s.cd || '').slice(0, 16),
            c: s.c.slice(0, 6).map(c => Array.isArray(c) ? [this.list(c[0], 3, 500), this.list(c[1], 4, 1), c[2] ? 1 : 0, c[3] ? 1 : 0, this.num(c[4], 1000), this.num(c[5], 100)] : null).filter(Boolean) };
    },
    leave() { if (this.room) this.room.destroy(); this.room = null; },
    lobby() {
        if (typeof GameRoom === 'undefined') return;
        if (!this.room || this.room._gone) {
            let started = false;
            this.room = GameRoom.make('kaportaball', this.host.closest('.window') || this.host, {
                title: 'KaportaBall', min: 2, max: 2, bots: false,
                hooks: {
                    start: () => { started = false; },
                    act: (pid, data) => {
                        if (pid === this.room.me) this.last = this.snap(data.s);
                        else if (data.i) this.post({ os: 'input', i: this.input(data.i) });
                    },
                    viewFor: (pid) => ({ s: pid === this.room.me ? null : this.last }),
                    view: (v) => {
                        const role = this.room.mode;
                        if (role !== 'host' && role !== 'guest') return;
                        if (!started) { started = true; this.post({ os: 'start', role }); }
                        if (role === 'guest' && v) { const s = this.snap(v.s); if (s) this.post({ os: 'snap', s }); }
                    },
                    left: () => { this.post({ os: 'solo' }); this.leave(); },
                    closed: () => this.post({ os: 'solo' })
                }
            });
        }
        this.room.open();
    },
    pay(kind, amount, gap) {
        const now = Date.now();
        if (window.BerkeCoin && now - (this.paid[kind] || 0) > gap) { this.paid[kind] = now; window.BerkeCoin.add(amount); }
    },
    handle(d) {
        if (d.ng === 'lobby') { this.lobby(); return; }
        if (d.ng === 'leave') { this.leave(); return; }
        if (d.ng === 'act') { if (this.room && this.room.playing && d.d) this.room.act(d.d); return; }
        let owned = [];
        try { owned = JSON.parse(localStorage.getItem('berke_kaportaball')) || []; } catch (e) {}
        if (!Array.isArray(owned)) owned = [];
        if (d.ng === 'goal') this.pay('goal', 5, 5000);
        else if (d.ng === 'win') this.pay('win', 25, 60000);
        else if (d.ng === 'buy' && [5, 6, 7].includes(d.i) && !owned.includes(d.i)) {
            if (window.BerkeCoin && window.BerkeCoin.spend(40)) owned.push(d.i);
        } else if (d.ng !== 'ready') return;
        try { localStorage.setItem('berke_kaportaball', JSON.stringify(owned)); } catch (e) {}
        this.post({ os: 'state', balance: window.BerkeCoin ? window.BerkeCoin.get() : 0, owned });
    },
    close() {
        if (this.onMsg) window.removeEventListener('message', this.onMsg);
        this.leave();
        if (this.frame) this.frame.remove();
        this.frame = this.last = null;
    }
};
if (typeof LiteApps !== 'undefined') LiteApps.register('kaportaball', { setup: (w, body) => KaportaBall.open(body), teardown: () => KaportaBall.close() });
