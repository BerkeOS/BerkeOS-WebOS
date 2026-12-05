const Memory = {
    EMOJI: ['🐶', '🐱', '🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🍎', '🍕', '⚽', '🎸', '🚀', '🌵', '🍩', '🎲', '🐝', '🌈'],
    pairs: 8, cards: [], flipped: [], turn: 'me', lock: false, over: false, result: '',
    sc: { me: 0, opp: 0 }, total: { me: 0, opp: 0, d: 0 }, diff: 'hard',
    queue: [], known: {}, host: null, net: null, _timer: null, _aiT: null,

    online: function () { return !!(this.net && this.net.online); },
    other: function (w) { return w === 'me' ? 'opp' : 'me'; },
    build: function (seed, first) {
        clearTimeout(this._timer); clearTimeout(this._aiT);
        const rnd = GameP2P.rng(seed), vals = [];
        for (let i = 0; i < this.pairs; i++) { vals.push(this.EMOJI[i], this.EMOJI[i]); }
        for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
        this.cards = vals.map(v => ({ v, open: false, done: false }));
        this.flipped = []; this.turn = first; this.lock = false; this.over = false; this.result = '';
        this.sc = { me: 0, opp: 0 }; this.queue = []; this.known = {};
    },
    solo: function () {
        this.build(GameP2P.newSeed(), Math.random() < 0.5 ? 'me' : 'opp');
        this.draw(); this.aiTurn();
    },

    flip: function (i, who) {
        const c = this.cards[i];
        if (this.over || !c) return false;
        if (this.lock) { if (who === 'opp') this.queue.push({ i, who }); return who === 'opp'; }
        if (c.open || c.done || who !== this.turn) return false;
        c.open = true; this.flipped.push(i); this.known[i] = c.v;
        if (this.flipped.length === 2) {
            this.lock = true;
            const [a, b] = this.flipped, match = this.cards[a].v === this.cards[b].v;
            this._timer = setTimeout(() => {
                if (!this.host) return;
                if (match) {
                    this.cards[a].done = this.cards[b].done = true; this.sc[who]++;
                    delete this.known[a]; delete this.known[b];
                    if (this.cards.every(x => x.done)) { this.finish(); this.draw(); return; }
                } else { this.cards[a].open = this.cards[b].open = false; this.turn = this.other(who); }
                this.flipped = []; this.lock = false;
                this.drain(); this.draw(); this.aiTurn();
            }, match ? 650 : 1000);
        }
        return true;
    },
    drain: function () {
        while (this.queue.length && !this.lock && !this.over) { const q = this.queue.shift(); this.flip(q.i, q.who); }
    },
    finish: function () {
        this.over = true;
        if (this.sc.me > this.sc.opp) { this.result = 'WIN'; this.total.me++; GK.win(this.online(), 'memory'); }
        else if (this.sc.me < this.sc.opp) { this.result = 'LOSE'; this.total.opp++; }
        else { this.result = 'D'; this.total.d++; }
    },

    aiTurn: function () {
        if (this.online() || this.over || this.turn !== 'opp') return;
        clearTimeout(this._aiT);
        const remember = this.diff === 'hard' ? 1 : 0.45;
        const free = () => this.cards.map((c, i) => i).filter(i => !this.cards[i].open && !this.cards[i].done);
        const pickFirst = () => {
            const seen = {};
            for (const k of Object.keys(this.known)) { const v = this.known[k]; if (this.cards[k].done) continue; if (seen[v] != null && Math.random() < remember) return +seen[v]; seen[v] = k; }
            const unk = free().filter(i => !(i in this.known));
            const pool = unk.length ? unk : free();
            return pool[Math.floor(Math.random() * pool.length)];
        };
        const pickSecond = (first) => {
            const v = this.cards[first].v;
            for (const k of Object.keys(this.known)) if (+k !== first && this.known[k] === v && !this.cards[k].done && Math.random() < remember) return +k;
            const unk = free().filter(i => i !== first && !(i in this.known));
            const pool = unk.length ? unk : free().filter(i => i !== first);
            return pool[Math.floor(Math.random() * pool.length)];
        };
        this._aiT = setTimeout(() => {
            if (!this.host || this.over || this.turn !== 'opp' || this.lock) return;
            const a = pickFirst(); this.flip(a, 'opp'); this.draw();
            this._aiT = setTimeout(() => {
                if (!this.host || this.over) return;
                this.flip(pickSecond(a), 'opp'); this.draw();
            }, 650);
        }, 700);
    },

    click: function (i) {
        if (this.over || this.turn !== 'me' || this.lock) return;
        if (!this.flip(i, 'me')) return;
        if (this.online()) this.net.send({ t: 'f', i });
        this.draw();
    },
    setPairs: function (n) {
        if (this.online()) return;
        this.pairs = n; this.solo();
    },
    newRound: function () {
        if (this.online()) { if (this.net.role === 'host' || this.over) this.net.restart(); return; }
        this.solo();
    },
    openOnline: function () {
        GK.openOnline(this, 'memory', {
            onStart: (info) => {
                const first = (info.role === 'host') === (info.seed % 2 === 0) ? 'me' : 'opp';
                this.build(info.seed, first);
                if (info.role === 'host') info.session.send({ t: 'cfg', n: this.pairs });
                this.draw();
            },
            onMsg: (m) => {
                if (m.t === 'cfg') {
                    const n = Number(m.n);
                    if (this.net && this.net.role === 'guest' && [8, 10, 18].includes(n) && n !== this.pairs && this.net.seed) {
                        this.pairs = n;
                        const first = (this.net.seed % 2 === 0) ? 'opp' : 'me';
                        this.build(this.net.seed, first);
                        this.draw();
                    }
                } else if (m.t === 'f') {
                    if (!Number.isInteger(m.i) || m.i < 0 || m.i >= this.cards.length) return;
                    this.flip(m.i, 'opp'); this.draw();
                }
            },
            onEnd: () => { if (!this.over) { this.over = true; this.result = 'LEFT'; } clearTimeout(this._timer); this.draw(); },
            onState: () => this.draw()
        });
    },

    status: function () {
        const on = this.online();
        if (this.over) {
            return ({
                WIN: '🏆 ' + tl('l.connect4.you_won'),
                LOSE: '😿 ' + (on ? tl('l.game_kit.opponent_won') : tl('l.game_kit.berkeai_won')),
                D: '🤝 ' + tl('l.connect4.draw'),
                LEFT: '🔌 ' + tl('l.battleship.opponent_left')
            })[this.result] || '';
        }
        if (this.turn === 'me') return tl('l.chess.your_turn');
        return on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.memory.berkeai_is_playing');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), cols = this.pairs === 8 ? 4 : this.pairs === 10 ? 5 : 6;
        const cells = this.cards.map((c, i) => {
            const shown = c.open || c.done;
            return `<button data-i="${i}" style="aspect-ratio:1;border:0;border-radius:12px;cursor:${shown || this.turn !== 'me' ? 'default' : 'pointer'};font-size:clamp(20px,${cols === 6 ? 6 : 8}vw,40px);background:${c.done ? 'rgba(80,200,120,.28)' : c.open ? 'rgba(255,255,255,.22)' : 'linear-gradient(135deg,#4338ca,#22d3ee)'};color:#fff;">${shown ? c.v : ''}</button>`;
        }).join('');
        const label = this.net && this.net.label();
        const sizeSel = on && this.net.role !== 'host' ? '' : `<select class="m-size" style="${GK.sel}" ${on ? 'disabled' : ''}>${[[8, '4×4'], [10, '4×5'], [18, '6×6']].map(([n, t]) => `<option value="${n}" ${this.pairs === n ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.memory_cards')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.battleship.new_game')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>
                ${sizeSel}
                ${on ? '' : `<select class="g-diff" style="${GK.sel}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}`,
            status: this.status(), label,
            body: `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px;width:100%;max-width:${cols === 6 ? 460 : 380}px;">${cells}</div>`,
            foot: `${tl('l.chess.you')} <b>${this.sc.me}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.sc.opp}</b><br>${tl('l.memory.total_wins')}: ${tl('l.chess.you')} ${this.total.me} · ${on ? tl('l.chess.opponent') : 'BerkeAI'} ${this.total.opp}`
        });
        box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => this.click(+b.dataset.i));
        box.querySelector('.g-new').onclick = () => this.newRound();
        box.querySelector('.g-online').onclick = () => this.openOnline();
        const s = box.querySelector('.g-diff'); if (s) s.onchange = () => { this.diff = s.value; };
        const z = box.querySelector('.m-size'); if (z) z.onchange = () => this.setPairs(+z.value);
    },
    render: function (body) {
        this.host = body; this.total = { me: 0, opp: 0, d: 0 };
        GK.withP2P(() => { if (this.host === body) this.solo(); });
    },
    teardown: function () {
        clearTimeout(this._timer); clearTimeout(this._aiT);
        if (this.net) { try { this.net.destroy(); } catch (e) {  } this.net = null; }
        this.host = null;
    }
};
LiteApps.register('memory', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Memory.render(body); }, teardown: () => Memory.teardown() });
