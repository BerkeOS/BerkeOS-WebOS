const FenerGame = {
    frame: null, room: null, onMsg: null,

    open(body) {
        this.close();
        let lang = 'tr';
        if (typeof getCurrentLang === 'function') lang = getCurrentLang();
        body.style.padding = '0';
        body.style.overflow = 'hidden';
        const frame = document.createElement('iframe');
        frame.title = 'FENER';
        frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#020611';
        frame.setAttribute('allow', 'fullscreen; autoplay');
        frame.addEventListener('load', () => frame.contentWindow.focus());
        this.frame = frame;
        this.host = body;
        this.onMsg = (e) => { if (this.frame && e.source === this.frame.contentWindow && e.data) this.handle(e.data); };
        window.addEventListener('message', this.onMsg);
        frame.src = 'games/fener/fener.html?lang=' + encodeURIComponent(lang);
        body.replaceChildren(frame);
    },

    post(msg) {
        if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol==='file:'?'*':location.origin);
    },

    handle(d) {
        const coin = window.BerkeCoin;
        if (d.fener === 'ready' && coin) this.post({ os: 'balance', balance: coin.get() });
        else if (d.fener === 'buy' && coin && coin.spend(10)) this.post({ os: 'bought', balance: coin.get() });
        else if (d.fener === 'dawn') this.dawn(Math.floor(Number(d.night)) || 0);
        else if (d.fener === 'lobby') { this.ensureRoom(); if (this.room) this.room.open(); }
        else if (d.fener === 'pos' && this.room && this.room.playing) this.room.act(d.d);
    },

    dawn(night) {
        const coin = window.BerkeCoin;
        if (night < 1) return;
        if (coin) coin.add(5);
        if (night >= 5 && window.Achievements && Achievements.unlock('fener_seferi')) {
            if (coin) coin.add(100);
            this.post({ os: 'win' });
        }
        if (coin) this.post({ os: 'balance', balance: coin.get() });
    },

    cleanGuest(d) {
        const list = (a) => Array.isArray(a) ? a.slice(0, 200) : [];
        return {
            hits: list(d.hits).filter(h => Array.isArray(h) && Number.isFinite(h[0]) && h[1] > 0 && h[1] < 50).map(h => [h[0], h[1]]),
            took: list(d.took).filter(Number.isFinite),
            lit: list(d.lit).slice(0, 4).map(v => v ? 1 : 0)
        };
    },

    clean(p) {
        const n = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
        p = p || {};
        return { x: n(p.x), z: n(p.z), got: n(p.got), night: n(p.night) };
    },

    ensureRoom() {
        if (typeof GameRoom === 'undefined' || (this.room && !this.room._gone)) return;
        let pos = {}, world = null, round = 0, seen = 0;
        this.room = GameRoom.make('fener', this.host.closest('.window') || this.host, {
            title: 'FENER', min: 2, max: 4, bots: true, soloBots: 2,
            hooks: {
                start: () => { pos = {}; world = null; round++; },
                act: (pid, data) => {
                    pos[pid] = this.clean(data.pos);
                    if (pid === this.room.me) world = data.world || null;
                    else this.post(Object.assign({ os: 'guest' }, this.cleanGuest(data)));
                },
                viewFor: () => ({
                    round,
                    world,
                    players: this.room.players.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, pos: pos[p.id] || null }))
                }),
                view: (v) => {
                    if (!v || !Array.isArray(v.players)) return;
                    const os = v.round !== seen ? 'start' : 'crew';
                    seen = v.round;
                    const role = this.room.mode === 'local' ? null : this.room.mode;
                    this.post({ os, role, me: this.room.me, players: v.players, world: v.world });
                },
                closed: () => { seen = 0; this.post({ os: 'solo' }); }
            }
        });
    },

    close() {
        if (this.onMsg) window.removeEventListener('message', this.onMsg);
        if (this.room) this.room.destroy();
        if (this.frame) this.frame.remove();
        this.frame = this.room = this.onMsg = null;
    }
};
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('fener', { setup: (win, body) => FenerGame.open(body), teardown: () => FenerGame.close() });
}
