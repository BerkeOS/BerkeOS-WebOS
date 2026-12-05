const Uno = {
    room: null, host: null, v: null, E: null, scores: [], sel: -1, _bt: null, _lk: null, _matchOver: false, panOpen: false,
    opts: { hand: 7, stack: false, swap: false, draw: false, target: 0 },
    ui: { th: 'classic', cb: false, an: true },
    COL: { R: '#e53946', G: '#2a9d4f', B: '#2f6fed', Y: '#f4c20d', W: '#2b2b3a' },
    NAMES: { R: 'l.uno.colour_red', G: 'l.uno.colour_green', B: 'l.uno.colour_blue', Y: 'l.uno.colour_yellow' },

    buildDeck: function () {
        const d = [];
        for (const c of 'RGBY') {
            d.push(c + '0');
            for (let n = 1; n <= 9; n++) { d.push(c + n); d.push(c + n); }
            for (const v of 'SRD') { d.push(c + v); d.push(c + v); }
        }
        for (let i = 0; i < 4; i++) { d.push('WW'); d.push('WF'); }
        return d;
    },
    shuffle: function (a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    isNum: function (card) { return card[1] >= '0' && card[1] <= '9'; },
    points: function (card) { if (this.isNum(card)) return +card[1]; return card[0] === 'W' ? 50 : 20; },

    start: function (players) {
        clearTimeout(this._bt);
        const o = Object.assign({}, this.opts), n = players.length, deck = this.shuffle(this.buildDeck());
        const hands = players.map(() => []);
        for (let k = 0; k < o.hand; k++) for (let p = 0; p < n; p++) hands[p].push(deck.pop());
        let first = deck.pop();
        while (!this.isNum(first)) { deck.unshift(first); first = deck.pop(); }
        if (this._matchOver || this.scores.length !== n) { this.scores = new Array(n).fill(0); this._matchOver = false; }
        this.E = { players, n, hands, deck, disc: [first], color: first[0], dir: 1, turn: Math.floor(Math.random() * n), over: false, winner: -1, pending: -1, pts: 0, log: [], opts: o, stack: 0, stackType: '', swapWait: false, matchWinner: -1 };
        this.sel = -1;
        this.botTick();
    },
    top: function () { const E = this.E; return E.disc[E.disc.length - 1]; },
    playable: function (card) {
        const E = this.E, t = this.top();
        if (E.stack > 0) return card[1] === E.stackType;
        return card[0] === 'W' || card[0] === E.color || (t[0] !== 'W' && card[1] === t[1]);
    },
    nextOf: function (pid, steps) { const E = this.E; return (((pid + E.dir * steps) % E.n) + E.n) % E.n; },
    drawOne: function () {
        const E = this.E;
        if (!E.deck.length && E.disc.length > 1) {
            const topC = E.disc.pop(); E.deck = this.shuffle(E.disc); E.disc = [topC];
        }
        return E.deck.length ? E.deck.pop() : null;
    },
    give: function (pid, k) { const E = this.E; for (let i = 0; i < k; i++) { const c = this.drawOne(); if (c) E.hands[pid].push(c); } },
    note: function (e) { const E = this.E; E.log.push(e); if (E.log.length > 8) E.log.shift(); },

    act: function (pid, d) {
        const E = this.E;
        if (!E || E.over || pid !== E.turn || !d || typeof d !== 'object') return;
        if (E.swapWait) { if (d.t === 'swap') this.doSwap(pid, d.to); return; }
        if (d.t === 'play') this.doPlay(pid, d.i, d.col);
        else if (d.t === 'draw') this.doDraw(pid);
        else if (d.t === 'pass') this.doPass(pid);
    },
    doPlay: function (pid, i, col) {
        const E = this.E, hand = E.hands[pid], o = E.opts;
        if (E.swapWait || !Number.isInteger(i) || i < 0 || i >= hand.length) return;
        if (E.pending >= 0 && i !== E.pending) return;
        const card = hand[i];
        if (!this.playable(card)) return;
        if (card[0] === 'W' && 'RGBY'.indexOf(col) < 0) return;
        hand.splice(i, 1); E.pending = -1;
        E.disc.push(card); E.color = card[0] === 'W' ? col : card[0];
        this.note({ p: pid, a: 'play', c: card, col: E.color });
        if (!hand.length) { this.finish(pid); return; }
        if (hand.length === 1) this.note({ p: pid, a: 'uno' });
        const v = card[1]; let steps = 1;
        if (v === 'R') { if (E.n === 2) steps = 2; else E.dir *= -1; }
        else if (v === 'S') { steps = 2; this.note({ p: this.nextOf(pid, 1), a: 'skip' }); }
        else if (v === 'D' || v === 'F') {
            const add = v === 'D' ? 2 : 4, t = this.nextOf(pid, 1);
            if (o.stack) { E.stack += add; E.stackType = v; this.note({ p: t, a: 'stack', n: E.stack }); }
            else { this.give(t, add); steps = 2; this.note({ p: t, a: v === 'D' ? 'd2' : 'd4' }); }
        }
        else if (o.swap && v === '7') {
            if (E.players[pid].bot) this.swapHands(pid, this.bestSwap(pid));
            else { E.swapWait = true; return; }
        }
        else if (o.swap && v === '0') this.rotateHands();
        E.turn = this.nextOf(pid, steps);
        this.botTick();
    },
    bestSwap: function (pid) {
        const E = this.E; let best = -1, bc = 1e9;
        for (let q = 0; q < E.n; q++) { if (q === pid) continue; const c = E.hands[q].length + Math.random() * 0.5; if (c < bc) { bc = c; best = q; } }
        return best;
    },
    swapHands: function (pid, to) {
        const E = this.E, t = E.hands[pid]; E.hands[pid] = E.hands[to]; E.hands[to] = t;
        this.note({ p: pid, a: 'swap', q: to });
    },
    rotateHands: function () {
        const E = this.E, old = E.hands.slice();
        for (let i = 0; i < E.n; i++) E.hands[this.nextOf(i, 1)] = old[i];
        this.note({ p: E.turn, a: 'rot' });
    },
    doSwap: function (pid, to) {
        const E = this.E;
        if (!E.swapWait || !Number.isInteger(to) || to === pid || to < 0 || to >= E.n) return;
        E.swapWait = false; this.swapHands(pid, to);
        E.turn = this.nextOf(pid, 1);
        this.botTick();
    },
    doDraw: function (pid) {
        const E = this.E, o = E.opts;
        if (E.pending >= 0 || E.swapWait) return;
        if (E.stack > 0) {
            const k = E.stack; this.give(pid, k); E.stack = 0; E.stackType = '';
            this.note({ p: pid, a: 'pen', n: k });
            E.turn = this.nextOf(pid, 1); this.botTick(); return;
        }
        let got = 0, c;
        do { c = this.drawOne(); if (!c) break; E.hands[pid].push(c); got++; } while (o.draw && !this.playable(c));
        if (!got) { E.turn = this.nextOf(pid, 1); this.botTick(); return; }
        this.note({ p: pid, a: 'draw', n: got });
        const last = E.hands[pid][E.hands[pid].length - 1];
        if (this.playable(last)) E.pending = E.hands[pid].length - 1;
        else E.turn = this.nextOf(pid, 1);
        this.botTick();
    },
    doPass: function (pid) {
        const E = this.E;
        if (E.pending < 0) return;
        E.pending = -1; E.turn = this.nextOf(pid, 1);
        this.botTick();
    },
    finish: function (pid) {
        const E = this.E;
        E.over = true; E.winner = pid;
        E.pts = E.hands.reduce((s, h, i) => s + (i === pid ? 0 : h.reduce((a, c) => a + this.points(c), 0)), 0);
        this.scores[pid] = (this.scores[pid] || 0) + E.pts;
        if (E.opts.target > 0 && this.scores[pid] >= E.opts.target) { E.matchWinner = pid; this._matchOver = true; }
        clearTimeout(this._bt);
        if (pid === 0 && this.room && this.room.mode === 'local') GK.win(false, 'uno');
    },

    botTick: function () {
        clearTimeout(this._bt);
        const E = this.E; if (!E || E.over) return;
        const p = E.players[E.turn]; if (!p || !p.bot) return;
        this._bt = setTimeout(() => {
            if (this.E !== E || E.over || !E.players[E.turn].bot) return;
            this.botMove(E.turn);
            if (this.room) this.room.push();
        }, 850 + Math.random() * 700);
    },
    bestColor: function (hand) {
        const cnt = { R: 0, G: 0, B: 0, Y: 0 };
        for (const c of hand) if (c[0] !== 'W') cnt[c[0]]++;
        const mx = Math.max(...Object.values(cnt));
        const top = Object.keys(cnt).filter(k => cnt[k] === mx);
        return top[Math.floor(Math.random() * top.length)];
    },
    botMove: function (pid) {
        const E = this.E, hand = E.hands[pid];
        if (E.swapWait) {
            E.swapWait = false; this.swapHands(pid, this.bestSwap(pid));
            E.turn = this.nextOf(pid, 1); this.botTick(); return;
        }
        if (E.stack > 0) {
            const idx = hand.map((c, i) => i).filter(i => hand[i][1] === E.stackType);
            if (!idx.length || Math.random() < 0.1) { this.doDraw(pid); return; }
            const i = idx[0], c = hand[i];
            this.doPlay(pid, i, c[0] === 'W' ? this.bestColor(hand.filter((_, k) => k !== i)) : undefined); return;
        }
        if (E.pending >= 0) { const c = hand[E.pending]; this.doPlay(pid, E.pending, c[0] === 'W' ? this.bestColor(hand.filter((_, i) => i !== E.pending)) : undefined); return; }
        const idx = hand.map((c, i) => i).filter(i => this.playable(hand[i]));
        if (!idx.length) { this.doDraw(pid); return; }
        const nxt = E.hands[this.nextOf(pid, 1)].length;
        const score = (i) => {
            const c = hand[i]; let s = Math.random() * 1.5;
            if (c[0] === 'W') s -= c[1] === 'F' ? 8 : 5;
            else {
                if ('SRD'.indexOf(c[1]) >= 0) s += nxt <= 2 ? 7 : 3;
                if (c[0] === E.color) s += 1;
                if (this.isNum(c)) s += +c[1] / 10;
                s += hand.filter(h => h[0] === c[0]).length * 0.2;
            }
            if (hand.length <= 2 && c[0] === 'W') s += 10;
            return s;
        };
        idx.sort((a, b) => score(b) - score(a));
        const i = idx[0], c = hand[i];
        this.doPlay(pid, i, c[0] === 'W' ? this.bestColor(hand.filter((_, k) => k !== i)) : undefined);
    },

    viewFor: function (pid) {
        const E = this.E; if (!E) return null;
        return {
            n: E.n, me: pid, names: E.players.map(p => p.name), bots: E.players.map(p => !!p.bot), left: E.players.map(p => !!p.left),
            counts: E.hands.map(h => h.length), hand: E.hands[pid].slice(), top: this.top(), color: E.color, turn: E.turn, dir: E.dir,
            over: E.over, winner: E.winner, pts: E.pts, pending: E.turn === pid ? E.pending : -1,
            scores: this.scores.slice(), log: E.log.slice(-4), deck: E.deck.length,
            stack: E.stack, stackType: E.stackType, swap: E.swapWait, match: E.matchWinner, opts: E.opts
        };
    },

    ensureRoom: function () {
        if (this.room && !this.room._gone) return;
        const win = this.host.closest('.window') || this.host;
        this.room = GameRoom.make('uno', win, {
            title: '🃏 Uno', min: 2, max: 8, bots: true, soloBots: 3,
            extra: () => this.lobbyExtra(), extraBind: (el) => this.lobbyBind(el),
            hooks: {
                start: (pl) => { this.start(pl); },
                viewFor: (pid) => this.viewFor(pid),
                act: (pid, d) => this.act(pid, d),
                view: (v) => { this.v = v; this.sel = -1; this.draw(); },
                roster: () => this.draw(),
                left: () => this.botTick(),
                again: () => !!(this.E && this.E.over),
                closed: () => { clearTimeout(this._bt); this.E = null; this.v = null; this.scores = []; this.draw(); if (this.room) this.room.openLobby(); },
                destroy: () => { clearTimeout(this._bt); }
            }
        });
    },
    act2: function (d) { if (this.room) this.room.act(d); },

    BGC: { R: '#e8262d', G: '#27a553', B: '#1f6fe0', Y: '#f7c800', W: '#15151d' },
    ICON: {
        S: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2"/><path d="M6.2 17.8 17.8 6.2"/></svg>',
        R: '<svg viewBox="0 0 24 24"><path d="M4 8.5h11.5l-3.2-3.4M20 15.5H8.5l3.2 3.4"/></svg>',
        globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>',
        redo: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
        dir: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 3.5v4.8h-4.8"/></svg>',
        gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
        bot: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01M9 17.5h6"/><circle cx="12" cy="3.5" r="1"/></svg>',
        skip: '<svg viewBox="0 0 24 24"><path d="M5 5v14l9-7zM17 5v14"/></svg>'
    },
    TH: [
        { id: 'classic', n: 'l.uno.theme_classic', sw: 'radial-gradient(circle at 50% 40%,#ff8a2b,#b3141b 70%,#4d050a)' },
        { id: 'night', n: 'l.uno.theme_night', sw: 'radial-gradient(circle at 50% 40%,#4b3bb8,#14123a 70%,#05040f)' },
        { id: 'forest', n: 'l.uno.theme_green_felt', sw: 'radial-gradient(circle at 50% 40%,#2fa261,#0b4a28 70%,#03200f)' },
        { id: 'ocean', n: 'l.uno.theme_ocean', sw: 'radial-gradient(circle at 50% 40%,#27d0d8,#0a5282 70%,#031d3a)' },
        { id: 'neon', n: 'l.uno.theme_neon', sw: 'radial-gradient(circle at 50% 40%,#c000a8,#170836 60%,#00e5ff 130%)' },
        { id: 'gold', n: 'l.uno.theme_black_gold', sw: 'radial-gradient(circle at 50% 40%,#f0d060,#3a3a3e 60%,#050506)' }
    ],
    MCSS: `.um{display:flex;flex-direction:column;gap:7px;width:100%;text-align:left;font:13px system-ui,sans-serif;color:#fff}
.um-r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 8px;border-radius:9px;background:rgba(255,255,255,.08);cursor:default}
.um-r small{display:block;opacity:.6;font-size:11px;font-weight:400}
.um-seg{display:flex;gap:3px;flex-wrap:wrap;justify-content:flex-end}
.um-seg button{padding:5px 9px;border:0;border-radius:7px;background:rgba(255,255,255,.14);color:#fff;font:600 12px system-ui;cursor:pointer}
.um-seg button.on{background:#00D4FF;color:#04202a}
.um input[type=checkbox]{width:18px;height:18px;accent-color:#00D4FF;flex:none}
.um.dis{opacity:.5;pointer-events:none}`,
    CSS: `<style>
.un-root{position:absolute;inset:0;container-type:size;overflow:hidden;color:#fff;font-family:system-ui,'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;background:radial-gradient(ellipse 80% 72% at 50% 46%,var(--ba) 0%,var(--bb) 32%,var(--bc) 64%,var(--bd) 100%);--ba:#ff8a2b;--bb:#ec4a1f;--bc:#b3141b;--bd:#4d050a;--fx:repeating-conic-gradient(from 8deg at 50% 46%,rgba(255,255,255,.055) 0 7deg,transparent 7deg 15deg);--rg:rgba(255,255,255,.14);--t1:#1b7f9c;--t2:#52c6df;--bk:#17141c;--bko:#e8262d;--bkt:#ffd91a}
.un-root[data-th=night]{--ba:#4b3bb8;--bb:#2a2380;--bc:#14123a;--bd:#05040f;--fx:radial-gradient(circle,rgba(255,255,255,.85) 0 1px,transparent 1.6px) 0 0/7em 7em,radial-gradient(circle,rgba(190,200,255,.6) 0 1px,transparent 1.6px) 3em 4em/11em 11em;--rg:rgba(160,150,255,.28);--t1:#5b3fd0;--t2:#9a7cff;--bk:#101028;--bko:#7c5cff;--bkt:#fff}
.un-root[data-th=forest]{--ba:#2fa261;--bb:#16743f;--bc:#0b4a28;--bd:#03200f;--fx:repeating-radial-gradient(circle at 50% 46%,rgba(255,255,255,.045) 0 .25em,transparent .25em .6em);--rg:rgba(255,255,255,.22);--t1:#8a6d1c;--t2:#e0b94a;--bk:#0e2a1a;--bko:#d4af37;--bkt:#2a1d00}
.un-root[data-th=ocean]{--ba:#27d0d8;--bb:#0b8fb0;--bc:#0a5282;--bd:#031d3a;--fx:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,255,255,.07) 0 6deg,transparent 6deg 12deg);--rg:rgba(255,255,255,.22);--t1:#0b6e8f;--t2:#3fe0d0;--bk:#06213a;--bko:#00c2d1;--bkt:#fff}
.un-root[data-th=neon]{--ba:#2a0f5a;--bb:#170836;--bc:#0b041f;--bd:#04010d;--fx:linear-gradient(rgba(0,255,240,.09) 1px,transparent 1px) 0 0/4em 4em,linear-gradient(90deg,rgba(255,0,200,.09) 1px,transparent 1px) 0 0/4em 4em;--rg:rgba(0,255,240,.5);--t1:#c000a8;--t2:#00e5ff;--bk:#0a0414;--bko:#ff2bd6;--bkt:#00fff0}
.un-root[data-th=neon] .un-ring{box-shadow:0 0 1.6em rgba(0,255,240,.5),inset 0 0 3em rgba(255,0,200,.25)}
.un-root[data-th=gold]{--ba:#3a3a3e;--bb:#222226;--bc:#111113;--bd:#050506;--fx:repeating-conic-gradient(from 8deg at 50% 46%,rgba(212,175,55,.08) 0 7deg,transparent 7deg 15deg);--rg:rgba(212,175,55,.55);--t1:#9c7a14;--t2:#f0d060;--bk:#0b0b0d;--bko:#d4af37;--bkt:#1a1200}
.un-noanim *{animation:none!important;transition:none!important}
.un-root::before{content:'';position:absolute;inset:0;background:var(--fx);pointer-events:none}
.un-ring{position:absolute;left:50%;top:47%;width:86%;height:76%;transform:translate(-50%,-50%);border-radius:50%;border:2px solid var(--rg);box-shadow:inset 0 0 8em rgba(0,0,0,.28),0 0 0 .7em rgba(255,255,255,.04);pointer-events:none}
.un-stage{position:absolute;inset:0;font-size:clamp(11px,1.65cqmin,19px);--cw:clamp(44px,min(9cqw,13.5cqh),132px)}
.un-card{--w:var(--cw);position:relative;flex:none;display:block;box-sizing:border-box;width:var(--w);height:calc(var(--w)*1.5);font-size:calc(var(--w)*.5);border-radius:calc(var(--w)*.11);border:max(2px,calc(var(--w)*.05)) solid #fff;padding:0;margin:0;color:#fff;background:#888;box-shadow:0 .08em .25em rgba(0,0,0,.45);overflow:hidden;font-family:inherit}
.un-card.c-R{background:#e8262d;--cc:#d71920}.un-card.c-G{background:#27a553;--cc:#1e9648}.un-card.c-B{background:#1f6fe0;--cc:#1565d8}.un-card.c-Y{background:#f7c800;--cc:#e09a00}.un-card.c-W{background:#15151d;--cc:#15151d}
.un-oval{position:absolute;left:12%;right:12%;top:9%;bottom:9%;background:#fff;border-radius:50%;transform:rotate(-26deg);display:flex;align-items:center;justify-content:center;overflow:hidden;font-style:normal}
.un-sym{display:flex;align-items:center;justify-content:center;transform:rotate(26deg);color:var(--cc);font-size:1.2em;font-weight:900;line-height:1;text-shadow:.04em .05em 0 rgba(0,0,0,.2)}
.un-sym.t{font-size:.95em;letter-spacing:-.03em}
.un-sym svg,.un-cn svg{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.un-sym svg{width:1.05em;height:1.05em;stroke-width:3.2}
.un-cn{position:absolute;font-style:normal;font-weight:800;font-size:.36em;line-height:1;text-shadow:0 .06em .1em rgba(0,0,0,.5);display:flex;align-items:center}
.un-cn.tl{left:9%;top:6%}.un-cn.br{right:9%;bottom:6%;transform:rotate(180deg)}
.un-wheel{position:absolute;inset:0;background:conic-gradient(#e8262d 0 25%,#1f6fe0 0 50%,#27a553 0 75%,#f7c800 0);transform:rotate(26deg)}
.un-f4{position:absolute;color:#fff;font-weight:900;transform:rotate(26deg);font-size:.9em;font-style:normal;text-shadow:0 .05em .2em #000,0 0 .2em #000}
.un-mini{display:block;width:1em;height:1em;border-radius:50%;background:conic-gradient(#e8262d 0 25%,#1f6fe0 0 50%,#27a553 0 75%,#f7c800 0)}
.un-back{background:var(--bk)}
.un-back .un-oval{background:var(--bko);left:7%;right:7%;top:15%;bottom:15%}
.un-back .un-oval b{transform:rotate(26deg);color:var(--bkt);font-size:.5em;font-weight:900;letter-spacing:.03em;font-style:italic;text-shadow:.08em .08em 0 #000}
.un-hand{position:absolute;left:50%;bottom:calc(var(--cw)*.28);transform:translateX(-50%);display:flex;align-items:flex-end;justify-content:center;width:max-content;max-width:100%;padding-top:calc(var(--cw)*.55);z-index:5;--ov:calc(var(--cw) - min(var(--cw)*.88,(72cqw - var(--cw))/var(--n1)))}
.un-hand .un-card{margin-left:calc(var(--ov)*-1);transform-origin:50% 170%;transform:translateY(calc(var(--y)*var(--cw))) rotate(var(--a));transition:transform .16s ease,box-shadow .16s,filter .16s;cursor:default;z-index:var(--z)}
.un-hand .un-card:first-child{margin-left:0}
.un-hand .un-card.dim{filter:brightness(.6) saturate(.75)}
.un-hand .un-card.ok{cursor:pointer}
.un-hand .un-card.ok:hover,.un-hand .un-card.sel{transform:translateY(calc(var(--y)*var(--cw) - var(--cw)*.42)) rotate(var(--a)) scale(1.07);z-index:99;box-shadow:0 0 1.1em rgba(255,236,130,.95),0 .2em .6em rgba(0,0,0,.5)}
.un-seat{position:absolute;transform:translate(-50%,-50%) scale(var(--sc,1));display:flex;flex-direction:column;align-items:center;gap:.4em;z-index:3}
.un-seat.un-me{left:.9em;bottom:.9em;top:auto;transform:scale(var(--sc,1));transform-origin:0 100%;z-index:6}
.un-tag{max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:.18em 1.2em .18em .75em;font-weight:700;background:linear-gradient(90deg,var(--t1),var(--t2));clip-path:polygon(0 0,100% 0,91% 100%,0 100%);text-shadow:0 1px 2px rgba(0,0,0,.45)}
.un-seat.turn .un-tag{background:linear-gradient(90deg,#d99a00,#ffd84a);color:#3a2600;text-shadow:none}
.un-avw{position:relative;margin-right:1em}
.un-av.img{background-size:cover;background-position:center}
.un-av.em i{font-size:2.5em}
.un-botb{position:absolute;left:-.7em;bottom:-.45em;width:1.9em;height:1.9em;border-radius:50%;background:#2a2f3a;border:.12em solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 .1em .3em rgba(0,0,0,.5)}
.un-botb svg{width:1.05em;height:1.05em;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.un-cbl{position:absolute;left:50%;top:3%;transform:translateX(-50%);font-style:normal;font-weight:900;font-size:.3em;line-height:1;padding:.2em .45em;border-radius:.5em;background:rgba(0,0,0,.6);color:#fff}
.un-chip{font-size:.8em;font-weight:700;padding:.28em .7em;border-radius:1em;background:rgba(255,216,74,.9);color:#3a2600}
.un-plus{color:#ffe14a;font-size:1.3em;text-shadow:0 1px 3px #000}
.un-bd{position:absolute;inset:0;z-index:8}
.un-panel{position:absolute;left:.9em;top:3.6em;z-index:9;width:min(25em,88%);max-height:calc(100% - 4.6em);overflow:auto;background:rgba(14,10,30,.94);border:.1em solid rgba(255,255,255,.2);border-radius:1em;padding:1em;box-shadow:0 1em 3em rgba(0,0,0,.6);display:flex;flex-direction:column;gap:.7em}
.un-panel h4{margin:.2em 0 0;font-size:.8em;opacity:.65;font-weight:700;letter-spacing:.05em;text-transform:uppercase}
.un-ths{display:flex;gap:.5em;flex-wrap:wrap}
.un-thb{display:flex;flex-direction:column;align-items:center;gap:.3em;width:4.6em;padding:.3em 0;border:0;background:none;color:#fff;font:600 .8em system-ui;cursor:pointer;border-radius:.7em}
.un-thb span{width:3.2em;height:3.2em;border-radius:50%;border:.15em solid rgba(255,255,255,.5)}
.un-thb.on span{border-color:#fff;box-shadow:0 0 0 .18em #00D4FF}
.un-thb:hover{background:rgba(255,255,255,.08)}
.un-av{width:4.4em;height:4.4em;border-radius:1em;border:.18em solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 .2em .6em rgba(0,0,0,.45);background:radial-gradient(circle at 30% 25%,hsl(var(--h) 85% 72%),hsl(var(--h) 70% 38%))}
.un-av i{font-style:normal;font-size:2.1em;font-weight:900;line-height:1;text-shadow:0 .05em .1em rgba(0,0,0,.4)}
.un-seat.turn .un-av{animation:unPulse 1.1s ease-in-out infinite alternate;box-shadow:0 0 0 .22em #ffd84a,0 0 1.6em .3em rgba(255,216,74,.8)}
@keyframes unPulse{to{box-shadow:0 0 0 .22em #fff3a8,0 0 2.4em .7em rgba(255,216,74,.95)}}
.un-cnt{position:absolute;right:-1.1em;bottom:-.25em;min-width:1.7em;height:1.7em;padding:0 .25em;box-sizing:border-box;background:#fff;color:#222;border-radius:.45em;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 .1em .3em rgba(0,0,0,.5)}
.un-uno{position:absolute;left:calc(100% - .4em);top:-.2em;background:#ffd21a;color:#b0000d;font-weight:900;padding:.05em .45em;border-radius:.5em;border:.12em solid #fff;transform:rotate(-12deg);animation:unBounce .6s ease-in-out infinite alternate;z-index:2}
@keyframes unBounce{to{transform:rotate(-12deg) scale(1.2)}}
.un-fan{position:relative;height:calc(var(--cw)*.7);width:calc(var(--cw)*1.8)}
.un-fan .un-card{--w:calc(var(--cw)*.44);position:absolute;top:0;left:50%;margin-left:calc(var(--w)/-2);transform-origin:50% 170%;transform:translateX(calc(var(--x)*var(--w)*.36)) rotate(var(--a))}
.un-center{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:calc(var(--cw)*.5);z-index:2}
.un-pilew{position:relative}
.un-pile{display:block;padding:0;border:0;background:none;cursor:default;font:inherit;color:inherit}
.un-pile .un-card{box-shadow:.14em .14em 0 #3a3a45,.28em .28em 0 #e8e8ec,.42em .42em 0 #3a3a45,.6em .6em 1em rgba(0,0,0,.55)}
.un-pile.go{cursor:pointer;animation:unHint 1s ease-in-out infinite alternate}
.un-pile.go:hover .un-card{filter:brightness(1.15)}
@keyframes unHint{to{transform:translateY(-.3em);filter:drop-shadow(0 0 .7em rgba(255,236,130,.95))}}
.un-dk{position:absolute;left:0;right:0;bottom:-2em;text-align:center;font-weight:700;text-shadow:0 1px 3px #000}
.un-disc{position:relative;width:var(--cw);height:calc(var(--cw)*1.5)}
.un-glow{position:absolute;left:50%;top:50%;width:270%;height:215%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,var(--gc),transparent 72%);opacity:.7;pointer-events:none}
.un-disc .un-card{position:absolute;inset:0}
.un-disc .g1{transform:rotate(-15deg) translate(-6%,2%)}.un-disc .g2{transform:rotate(12deg) translate(6%,-1%)}
.un-pop{animation:unPop .38s cubic-bezier(.2,1.3,.4,1)}
@keyframes unPop{from{transform:translateY(-3.5em) rotate(-24deg) scale(1.25);opacity:0}to{transform:none;opacity:1}}
.un-meta{display:flex;flex-direction:column;align-items:center;gap:.8em}
.un-orb{width:calc(var(--cw)*.42);height:calc(var(--cw)*.42);border-radius:50%;border:.2em solid #fff;background:var(--gc);box-shadow:0 0 1em var(--gc),0 .1em .4em rgba(0,0,0,.5)}
.un-dir{width:calc(var(--cw)*.44);height:calc(var(--cw)*.44);animation:unSpin 7s linear infinite}
.un-dir svg{width:100%;height:100%;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.92}
.un-dir.ccw{animation-direction:reverse}.un-dir.ccw svg{transform:scaleX(-1)}
@keyframes unSpin{to{transform:rotate(360deg)}}
.un-low{position:absolute;left:50%;top:calc(46% + var(--cw)*.75 + 2.4em);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:.6em;z-index:4;width:max-content;max-width:94%}
.un-st{padding:.32em 1.2em;border-radius:2em;background:rgba(15,8,30,.55);font-weight:700;text-align:center}
.un-st.me{background:linear-gradient(90deg,#d99a00,#ffd84a);color:#3a2600}
.un-log{font-size:.88em;opacity:.92;text-shadow:0 1px 3px #000;text-align:center}
.un-pick{display:flex;gap:.9em;align-items:center;padding:.5em 1.4em;border-radius:3em;background:rgba(20,10,40,.62);border:.1em solid rgba(255,255,255,.25);font-weight:700}
.un-pick .u-col{width:3em;height:3em;border-radius:50%;border:.2em solid #fff;cursor:pointer;box-shadow:0 .15em .4em rgba(0,0,0,.5);transition:transform .12s;padding:0}
.un-pick .u-col:hover{transform:scale(1.18)}
.un-win{font-size:1.9em;font-weight:900;text-shadow:0 .05em .3em rgba(0,0,0,.6);text-align:center;line-height:1.1}
.un-bar{position:absolute;left:.9em;top:.9em;display:flex;gap:.5em;align-items:center;z-index:7}
.un-btn{display:inline-flex;align-items:center;gap:.45em;border:0;border-radius:.8em;padding:.5em 1em;font:700 1em system-ui,sans-serif;color:#fff;background:rgba(15,8,30,.55);cursor:pointer}
.un-btn:hover{background:rgba(15,8,30,.78)}
.un-btn svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.un-btn.blue{background:linear-gradient(#4aa6ff,#1f66d8);border:.12em solid rgba(255,255,255,.7);box-shadow:0 .1em .4em rgba(0,0,0,.5);padding:.55em 1.8em}
.un-btn.red{background:linear-gradient(#ff5148,#c4141a);border:.12em solid rgba(255,255,255,.7)}
.un-lab{font-size:.85em;color:#fff;background:rgba(15,8,30,.5);padding:.3em .8em;border-radius:1em}
.un-score{position:absolute;right:.9em;top:.9em;background:rgba(15,8,30,.5);border-radius:.8em;padding:.5em .8em;font-size:.88em;z-index:6;min-width:8em}
.un-score div{display:flex;justify-content:space-between;gap:1.2em}
.un-score .h{opacity:.7;font-weight:700;margin-bottom:.2em}
@container (max-width:760px){.un-score{display:none}.un-seat.un-me{--sc:.72}}
@container (max-height:520px){.un-log{display:none}}
</style>`,
    hue: function (s) { let h = 7; for (const ch of String(s)) h = (h * 37 + ch.charCodeAt(0)) % 360; return h; },
    cardLabel: function (c) { return ({ S: '⊘', R: '⇄', D: '+2', W: '★', F: '+4' })[c[1]] || c[1]; },
    loadPrefs: function () {
        try {
            const u = LiteStore.get('uno_ui', null);
            if (u && typeof u === 'object') {
                if (this.TH.some(t => t.id === u.th)) this.ui.th = u.th;
                this.ui.cb = !!u.cb; this.ui.an = u.an !== false;
            }
            const o = LiteStore.get('uno_opts', null);
            if (o && typeof o === 'object') {
                if ([5, 7, 10].indexOf(o.hand) >= 0) this.opts.hand = o.hand;
                if ([0, 100, 200, 500].indexOf(o.target) >= 0) this.opts.target = o.target;
                this.opts.stack = !!o.stack; this.opts.swap = !!o.swap; this.opts.draw = !!o.draw;
            }
        } catch (e) {  }
    },
    saveUi: function () { try { LiteStore.set('uno_ui', this.ui); } catch (e) {  } },
    saveOpts: function () { try { LiteStore.set('uno_opts', this.opts); } catch (e) {  } },
    modeHtml: function (dis) {
        const o = this.opts;
        const seg = (k, vals) => `<div class="um-seg" data-k="${k}">${vals.map(([v, t]) => `<button data-v="${v}" class="${o[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
        const chk = (k, t, sm) => `<label class="um-r"><span>${t}<small>${sm}</small></span><input type="checkbox" data-k="${k}" ${o[k] ? 'checked' : ''}></label>`;
        return `<div class="um${dis ? ' dis' : ''}">
            <div class="um-r"><span>${tl('l.uno.starting_cards')}</span>${seg('hand', [[5, '5'], [7, '7'], [10, '10']])}</div>
            ${chk('stack', tl('l.uno.stacking'), tl('l.uno.2_on_2_4_on_4'))}
            ${chk('swap', tl('l.uno.7_0_swap'), tl('l.uno.7_swap_hands_0_rotate_hands'))}
            ${chk('draw', tl('l.uno.draw_till_play_2'), tl('l.uno.keep_drawing_until_you_can_play'))}
            <div class="um-r"><span>${tl('l.uno.match_target')}</span>${seg('target', [[0, tl('l.uno.1_round')], [100, '100'], [200, '200'], [500, '500']])}</div>
        </div>`;
    },
    bindMode: function (root) {
        root.querySelectorAll('.um-seg').forEach(g => g.querySelectorAll('button').forEach(b => {
            b.onclick = () => { this.opts[g.dataset.k] = +b.dataset.v; this.saveOpts(); g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
        }));
        root.querySelectorAll('.um input[type=checkbox]').forEach(c => { c.onchange = () => { this.opts[c.dataset.k] = c.checked; this.saveOpts(); }; });
    },
    lobbyExtra: function () {
        return `<style>${this.MCSS}</style><details ${this._modeOpen ? 'open' : ''} style="width:100%;text-align:left"><summary style="cursor:pointer;opacity:.9;font:600 13px system-ui">${tl('l.uno.game_mode_options')}</summary><div style="margin-top:8px">${this.modeHtml(false)}</div></details>`;
    },
    lobbyBind: function (el) {
        this.bindMode(el);
        const d = el.querySelector('details'); if (d) d.ontoggle = () => { this._modeOpen = d.open; };
    },
    cardHtml: function (c, o) {
        o = o || {};
        const wild = c[0] === 'W', v = c[1];
        const s = v === 'S' ? this.ICON.S : v === 'R' ? this.ICON.R : v === 'D' ? '+2' : v === 'F' ? '+4' : v === 'W' ? '' : v;
        const corner = wild ? (v === 'F' ? '+4' : '<i class="un-mini"></i>') : s;
        const mid = wild ? `<i class="un-wheel"></i>${v === 'F' ? '<b class="un-f4">+4</b>' : ''}` : `<b class="un-sym${s.length > 1 && s[0] !== '<' ? ' t' : ''}">${s}</b>`;
        const cbl = (this.ui.cb && !wild) ? `<i class="un-cbl">${GK.esc(Array.from(tl(this.NAMES[c[0]]))[0] || '').toUpperCase()}</i>` : '';
        const cls = `un-card c-${c[0]}${o.dim ? ' dim' : ''}${o.click ? ' ok' : ''}${o.sel ? ' sel' : ''}${o.cls ? ' ' + o.cls : ''}`;
        const inner = `<i class="un-cn tl">${corner}</i><i class="un-oval">${mid}</i><i class="un-cn br">${corner}</i>${cbl}`;
        const st = o.style ? ` style="${o.style}"` : '';
        if (o.btn) return `<button class="${cls}" data-i="${o.i}" ${o.click ? '' : 'disabled'}${st}>${inner}</button>`;
        return `<div class="${cls}"${st}>${inner}</div>`;
    },
    backHtml: function (extra, style) { return `<div class="un-card un-back${extra ? ' ' + extra : ''}"${style ? ` style="${style}"` : ''}><i class="un-oval"><b>UNO</b></i></div>`; },
    plain: function (v, i) { const nm = v.names[i] != null ? String(v.names[i]) : '?'; return v.bots[i] ? nm.replace(/^🤖\s*/, '') : nm; },
    avHtml: function (v, i) {
        const E = GK.esc, r = this.room, pl = r && r.players && r.players[i], h = this.hue(v.names[i] || '?');
        const a = (!v.bots[i] && pl && pl.av) || '';
        if (a && typeof AvatarUtil !== 'undefined') {
            const u = AvatarUtil.safeUrl(a);
            if (u) return `<div class="un-av img" style="--h:${h};background-image:url('${u}')"></div>`;
            if (AvatarUtil.isEmoji(a)) return `<div class="un-av em" style="--h:${h}"><i>${E(a)}</i></div>`;
        }
        return `<div class="un-av" style="--h:${h}"><i>${E(Array.from(this.plain(v, i))[0] || '?').toUpperCase()}</i></div>`;
    },
    logText: function (e, v) {
        const E = GK.esc, nm = E(e.p >= 0 && v.names[e.p] != null ? this.plain(v, e.p) : '?'), n = e.n || 1;
        if (e.a === 'play') return `${nm} → <b style="color:${this.BGC[e.col] && e.col !== 'W' ? this.BGC[e.col] : '#fff'}">${this.cardLabel(e.c)}</b>`;
        if (e.a === 'draw') return n > 1 ? `${nm} +${n}` : `${nm} ${tl('l.uno.drew_a_card')}`;
        if (e.a === 'uno') return `${nm}: UNO!`;
        if (e.a === 'skip') return `${nm} ${tl('l.uno.skipped')}`;
        if (e.a === 'd2') return `${nm} +2`;
        if (e.a === 'd4') return `${nm} +4`;
        if (e.a === 'stack') return `${tl('l.uno.stack')} +${n} → ${nm}`;
        if (e.a === 'pen') return `${nm} +${n}`;
        if (e.a === 'swap') return `${nm} ⇄ ${E(v.names[e.q] != null ? this.plain(v, e.q) : '?')}`;
        if (e.a === 'rot') return tl('l.uno.hands_rotated');
        return '';
    },
    chips: function (o) {
        if (!o) return '';
        const c = [];
        if (o.hand !== 7) c.push(o.hand + ' ' + tl('l.uno.cards'));
        if (o.stack) c.push(tl('l.uno.stacking'));
        if (o.swap) c.push('7-0');
        if (o.draw) c.push(tl('l.uno.draw_till_play'));
        if (o.target) c.push(tl('l.uno.target') + ' ' + o.target);
        return c.map(t => `<span class="un-chip">${GK.esc(t)}</span>`).join('');
    },
    panelHtml: function () {
        const r = this.room, guest = r && r.mode === 'guest';
        const ths = this.TH.map(t => `<button class="u-th un-thb${this.ui.th === t.id ? ' on' : ''}" data-id="${t.id}"><span style="background:${t.sw}"></span>${GK.esc(tl(t.n))}</button>`).join('');
        return `<div class="un-bd u-bd"></div><div class="un-panel"><style>${this.MCSS}</style>
            <h4>${tl('l.uno.theme')}</h4><div class="un-ths">${ths}</div>
            <h4>${tl('l.uno.display')}</h4>
            <div class="um"><label class="um-r"><span>${tl('l.uno.colour_blind_letters')}<small>${tl('l.uno.adds_a_colour_letter_to_cards')}</small></span><input type="checkbox" class="u-cb" ${this.ui.cb ? 'checked' : ''}></label>
            <label class="um-r"><span>${tl('l.uno.animations')}</span><input type="checkbox" class="u-an" ${this.ui.an ? 'checked' : ''}></label></div>
            <h4>${tl('l.uno.game_mode')}</h4>${this.modeHtml(guest)}
            <small style="opacity:.65;font-size:.8em">${guest ? tl('l.uno.the_host_sets_the_mode') : tl('l.uno.changes_apply_from_the_next_round')}</small>
        </div>`;
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const v = this.v, r = this.room, E = GK.esc, I = this.ICON;
        const matchEnd = !!(v && v.over && v.match >= 0);
        const roomBtn = `<button class="u-room un-btn">${I.globe}${tl('l.mafia.room_menu')}</button>`;
        const setBtn = `<button class="u-set un-btn">${I.gear}${tl('l.uno.settings')}</button>`;
        const agBtn = v && v.over ? `<button class="u-again un-btn red">${I.redo}${matchEnd ? tl('l.rps.new_match') : tl('l.connect4.new_round')}</button>` : '';
        const lab = r && r.label ? r.label() : '';
        const bar = `<div class="un-bar">${roomBtn}${setBtn}${agBtn}${lab ? `<span class="un-lab">${lab}</span>` : ''}${v ? this.chips(v.opts) : ''}</div>`;
        const panel = this.panOpen ? this.panelHtml() : '';
        const rootOpen = `${this.CSS}<div class="un-root${this.ui.an ? '' : ' un-noanim'}" data-th="${this.ui.th}"><i class="un-ring"></i><div class="un-stage"`;
        const wire = () => {
            box.querySelectorAll('.u-room').forEach(b => { b.onclick = () => r.openLobby(); });
            box.querySelectorAll('.u-again').forEach(b => { b.onclick = () => r.again(); });
            const st = box.querySelector('.u-set'); if (st) st.onclick = () => { this.panOpen = !this.panOpen; this.draw(); };
            const bd = box.querySelector('.u-bd'); if (bd) bd.onclick = () => { this.panOpen = false; this.draw(); };
            const pn = box.querySelector('.un-panel');
            if (pn) {
                this.bindMode(pn);
                pn.querySelectorAll('.u-th').forEach(b => { b.onclick = () => { this.ui.th = b.dataset.id; this.saveUi(); this.draw(); }; });
                const cb = pn.querySelector('.u-cb'); if (cb) cb.onchange = () => { this.ui.cb = cb.checked; this.saveUi(); this.draw(); };
                const an = pn.querySelector('.u-an'); if (an) an.onchange = () => { this.ui.an = an.checked; this.saveUi(); this.draw(); };
            }
        };
        if (!v) {
            box.innerHTML = `${rootOpen}>${bar}
                <div class="un-center" style="top:42%;gap:0">
                    ${this.cardHtml('R7', { style: 'transform:rotate(-16deg) translateX(30%)' })}
                    ${this.cardHtml('WF', { style: 'transform:translateY(-6%);z-index:2' })}
                    ${this.cardHtml('B2', { style: 'transform:rotate(16deg) translateX(-30%)' })}
                </div>
                <div class="un-low" style="top:calc(42% + var(--cw)*.75 + 2em)"><div class="un-win">Uno</div>
                    <div class="un-st">${tl('l.uno.open_room_menu_to_start')}</div></div>
                ${panel}</div></div>`;
            wire(); return;
        }
        const myTurn = v.turn === v.me && !v.over, pend = v.pending, n = v.n, m = n - 1;
        const can = (c) => v.stack > 0 ? c[1] === v.stackType : (c[0] === 'W' || c[0] === v.color || (v.top[0] !== 'W' && c[1] === v.top[1]));
        const seat = (i, pos, me) => {
            const turn = i === v.turn && !v.over, c = v.counts[i];
            let fan = '';
            if (!me && c > 0) {
                const k = Math.min(c, 9);
                for (let j = 0; j < k; j++) { const x = j - (k - 1) / 2; fan += this.backHtml('', `--x:${x.toFixed(2)};--a:${(x * 5).toFixed(1)}deg`); }
            }
            return `<div class="un-seat${turn ? ' turn' : ''}${me ? ' un-me' : ''}" style="${pos}">
                <div class="un-tag">${E(this.plain(v, i))}${v.left[i] ? ' ✕' : ''}</div>
                <div class="un-avw">${this.avHtml(v, i)}${v.bots[i] ? `<span class="un-botb">${I.bot}</span>` : ''}
                    <span class="un-cnt">${c}</span>${c === 1 ? '<span class="un-uno">UNO!</span>' : ''}</div>
                ${me ? '' : `<div class="un-fan">${fan}</div>`}</div>`;
        };
        let seats = '';
        const sc = m <= 3 ? 1 : m <= 5 ? 0.85 : 0.7;
        for (let k = 1; k < n; k++) {
            const i = (v.me + k) % n, th = Math.PI * (1 - (k - 0.5) / m);
            seats += seat(i, `left:${(50 + 41 * Math.cos(th)).toFixed(1)}%;top:${(50 - 35 * Math.sin(th)).toFixed(1)}%;--sc:${sc}`, false);
        }
        seats += seat(v.me, '', true);
        const order = v.hand.map((c, i) => i).sort((a, b) => (v.hand[a][0] + v.hand[a][1]).localeCompare(v.hand[b][0] + v.hand[b][1]));
        const hn = order.length, step = Math.min(3.8, 48 / Math.max(hn, 1));
        const hand = order.map((i, pos) => {
            const c = v.hand[i], ok = myTurn && !v.swap && can(c) && (pend < 0 || pend === i);
            const a = (pos - (hn - 1) / 2) * step;
            return this.cardHtml(c, { btn: true, i, click: ok, dim: myTurn && !v.swap && !ok, sel: this.sel === i, style: `--a:${a.toFixed(2)}deg;--y:0;--z:${pos + 1}` });
        }).join('');
        const key = v.top + '|' + v.counts.join(',') + '|' + v.turn;
        const pop = this._lk != null && this._lk !== key; this._lk = key;
        const canDraw = myTurn && pend < 0 && !v.swap;
        const gc = this.BGC[v.color] || '#fff';
        let low;
        if (v.over) {
            const won = (matchEnd ? v.match : v.winner) === v.me, who = E(this.plain(v, matchEnd ? v.match : v.winner));
            const t = matchEnd
                ? (won ? tl('l.uno.you_won_the_match') : `${who} ${tl('l.uno.won_the_match')}`)
                : (won ? tl('l.connect4.you_won') + ' +' + v.pts : `${who} ${tl('l.uno.won')}`);
            low = `<div class="un-win">${t}</div>
                <button class="u-again un-btn red">${I.redo}${matchEnd ? tl('l.rps.new_match') : tl('l.connect4.new_round')}</button>`;
        } else {
            let st;
            if (v.swap) st = myTurn ? tl('l.uno.pick_a_player_to_swap_with') : `${E(this.plain(v, v.turn))} ${tl('l.uno.is_choosing_a_swap')}`;
            else if (myTurn && v.stack > 0) st = tl('l.uno.stack_stack_add_the_same_card_or_draw', { stack: v.stack });
            else if (myTurn) st = pend >= 0 ? tl('l.uno.the_drawn_card_is_playable_play_it_o') : tl('l.chess.your_turn');
            else st = `${E(this.plain(v, v.turn))}…`;
            const picker = this.sel >= 0 ? `<div class="un-pick"><span>${tl('l.uno.pick_colour')}</span>${'RGBY'.split('').map(c => `<button class="u-col" data-c="${c}" title="${E(tl(this.NAMES[c]))}" style="background:${this.BGC[c]}"></button>`).join('')}</div>` : '';
            const swapUi = v.swap && myTurn ? `<div class="un-pick">${[...Array(n).keys()].filter(i => i !== v.me).map(i => `<button class="u-swap un-btn" data-to="${i}">${E(this.plain(v, i))} <b>${v.counts[i]}</b></button>`).join('')}</div>` : '';
            const pass = myTurn && pend >= 0 ? `<button class="u-pass un-btn blue">${tl('l.uno.pass')}</button>` : '';
            const logs = v.log.map(e => this.logText(e, v)).filter(Boolean).slice(-2).join(' · ');
            low = `<div class="un-st${myTurn ? ' me' : ''}">${st}</div>${picker}${swapUi}${pass}${logs ? `<div class="un-log">${logs}</div>` : ''}`;
        }
        const tg = v.opts && v.opts.target;
        const score = `<div class="un-score"><div class="h">${tl('l.tombala.score')}${tg ? ' / ' + tg : ''}</div>${v.names.map((nm, i) => `<div><span>${E(this.plain(v, i))}</span><b>${v.scores[i] || 0}</b></div>`).join('')}</div>`;
        box.innerHTML = `${rootOpen} style="--gc:${gc}">
            ${bar}${seats}
            <div class="un-center">
                <div class="un-pilew"><button class="u-draw un-pile${canDraw ? ' go' : ''}" ${canDraw ? '' : 'disabled'}>${this.backHtml()}</button><div class="un-dk">${v.stack > 0 ? `<b class="un-plus">+${v.stack}</b>` : v.deck}</div></div>
                <div class="un-disc"><i class="un-glow"></i>${this.backHtml('g1')}${this.backHtml('g2')}${this.cardHtml(v.top, { cls: pop ? 'un-pop' : 'un-top' })}</div>
                <div class="un-meta"><i class="un-orb"></i><div class="un-dir${v.dir === 1 ? '' : ' ccw'}">${I.dir}</div></div>
            </div>
            <div class="un-low">${low}</div>
            <div class="un-hand" style="--n1:${Math.max(1, hn - 1)}">${hand}</div>
            ${score}${panel}
        </div></div>`;
        wire();
        const dr = box.querySelector('.u-draw'); if (dr) dr.onclick = () => this.act2({ t: 'draw' });
        const ps = box.querySelector('.u-pass'); if (ps) ps.onclick = () => this.act2({ t: 'pass' });
        box.querySelectorAll('.u-swap').forEach(b => { b.onclick = () => this.act2({ t: 'swap', to: +b.dataset.to }); });
        box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => {
            const i = +b.dataset.i, c = v.hand[i];
            if (c[0] === 'W') { this.sel = this.sel === i ? -1 : i; this.draw(); return; }
            this.act2({ t: 'play', i });
        });
        box.querySelectorAll('.u-col').forEach(b => b.onclick = () => { const i = this.sel; this.sel = -1; this.act2({ t: 'play', i, col: b.dataset.c }); });
    },
    render: function (body) {
        this.host = body; this.v = null; this.E = null; this.scores = []; this._lk = null; this.panOpen = false; this.loadPrefs();
        this.ensureRoom(); this.draw();
        this.room.openLobby();
    },
    teardown: function () {
        clearTimeout(this._bt);
        if (this.room) { try { this.room.destroy(); } catch (e) {  } this.room = null; }
        this.host = null; this.v = null; this.E = null;
    }
};
LiteApps.register('uno', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Uno.render(body); }, teardown: () => Uno.teardown() });
