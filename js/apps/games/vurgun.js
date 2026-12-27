const VurgunGame = {
    open(body) {
        body.style.padding = '0'; body.style.overflow = 'hidden';
        const f = document.createElement('iframe');
        f.title = 'VURGUN'; f.style.cssText = 'width:100%;height:100%;border:0;display:block';
        f.setAttribute('allow', 'fullscreen; autoplay');
        f.addEventListener('load', () => f.contentWindow.focus());
        f.src = 'games/vurgun/index.html?lang=' + (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
        this.frame = f; this.host = body;
        this.onMsg = (e) => { if (this.frame && e.source === this.frame.contentWindow && e.data) this.handle(e.data); };
        window.addEventListener('message', this.onMsg);
        body.replaceChildren(f);
    },
    post(msg) { if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol==='file:'?'*':location.origin); },

    num(v) { v = Number(v); return Number.isFinite(v) ? Math.max(-2000, Math.min(2000, v)) : 0; },
    pos(p) { p = p || {}; return { x: this.num(p.x), z: this.num(p.z), r: this.num(p.r), car: p.car ? 1 : 0 }; },
    world(w) {
        if (!w) return null;
        const list = (a, n) => Array.isArray(a) ? a.slice(0, n) : [], n = (v) => this.num(v);
        return { free: !!w.free, i: Math.max(0, Math.min(5, n(w.i) | 0)), g: Math.max(0, Math.min(5, n(w.g) | 0)), stars: n(w.stars), night: Math.max(0, Math.min(1, n(w.night))),
            line: String(w.line || '').slice(0, 400), tr: list(w.tr, 18).map(n), cops: list(w.cops, 3).map(c => list(c, 3).map(n)), bots: list(w.bots, 3).map(b => this.pos(b)) };
    },

    ensureRoom() {
        if (typeof GameRoom === 'undefined' || (this.room && !this.room._gone)) return;
        let pos = {}, world = null;
        this.room = GameRoom.make('vurgun', this.host.closest('.window') || this.host, {
            title: 'VURGUN', min: 2, max: 4, bots: true, soloBots: 2,
            hooks: {
                start: () => { pos = {}; world = null; },
                act: (pid, data) => { pos[pid] = this.pos(data.pos); if (pid === this.room.me) world = this.world(data.world); },
                viewFor: () => ({ world, players: this.room.players.map(p => ({ id: p.id, bot: !!p.bot, pos: pos[p.id] || null })) }),
                view: (v) => {
                    if (!v || !Array.isArray(v.players)) return;
                    this.post({ os: 'net', role: this.room.mode === 'guest' ? 'guest' : 'host', me: this.room.me, players: v.players.slice(0, 4), world: v.world });
                },
                closed: () => this.post({ os: 'solo' })
            }
        });
    },

    handle(d) {
        if (d.vurgun === 'lobby') { this.ensureRoom(); if (this.room) this.room.open(); return; }
        if (d.vurgun === 'net') { if (this.room && this.room.playing && d.d) this.room.act(d.d); return; }
        const coin = window.BerkeCoin, ach = window.Achievements;
        let s = {};
        try { s = JSON.parse(localStorage.getItem('berke_vurgun')) || {}; } catch (e) {}
        s.paid = s.paid || []; s.owned = s.owned || [0]; s.color = s.color || 0;
        const pay = (key, n) => { if (coin && !s.paid.includes(key)) { coin.add(n); s.paid.push(key); } };
        if (d.vurgun === 'mission' && Number.isInteger(d.i) && d.i >= 0 && d.i < 6) {
            pay('m' + d.i, 15);
            if (ach) ach.unlock('vurgun_donus');
        } else if (d.vurgun === 'end') {
            pay('end', 100);
            if (ach) { ach.unlock('vurgun_son'); if (d.k === 0) ach.unlock('vurgun_yuzey'); }
        } else if (d.vurgun === 'color' && Number.isInteger(d.i) && d.i >= 0 && d.i < 8) {
            if (!s.owned.includes(d.i) && coin && coin.spend(40)) s.owned.push(d.i);
            if (s.owned.includes(d.i)) s.color = d.i;
        } else if (d.vurgun !== 'ready') return;
        try { localStorage.setItem('berke_vurgun', JSON.stringify(s)); } catch (e) {}
        if (this.frame) this.frame.contentWindow.postMessage({ os: 'state', balance: coin ? coin.get() : null, owned: s.owned, color: s.color }, location.protocol==='file:'?'*':location.origin);
    },

    close() {
        if (this.onMsg) window.removeEventListener('message', this.onMsg); if (this.room) this.room.destroy();
        if (this.frame) this.frame.remove(); this.frame = this.room = null; }
};
if (typeof LiteApps !== 'undefined') LiteApps.register('vurgun', { setup: (w, body) => VurgunGame.open(body), teardown: () => VurgunGame.close() });
