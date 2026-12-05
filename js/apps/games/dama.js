const Dama = {
    b: [], turn: 1, me: 1, over: false, result: '', noProg: 0,
    legal: [], sel: null, lastMove: null,
    diff: 'hard', score: { me: 0, opp: 0, d: 0 },
    host: null, net: null, _timer: null, _aiBusy: false,

    start: function () {
        const b = Array(64).fill(0);
        for (let c = 0; c < 8; c++) { b[8 + c] = -1; b[16 + c] = -1; b[40 + c] = 1; b[48 + c] = 1; }
        return b;
    },
    reset: function (me) {
        clearTimeout(this._timer);
        this.b = this.start(); this.turn = 1; this.me = me || 1; this.over = false; this.result = ''; this.noProg = 0;
        this.sel = null; this.lastMove = null; this._aiBusy = false;
        this.legal = this.moves(this.b, 1);
    },
    online: function () { return !!(this.net && this.net.online); },
    inb: function (r, c) { return r >= 0 && c >= 0 && r < 8 && c < 8; },
    promoRow: function (p) { return p === 1 ? 0 : 7; },

    capSeqs: function (b, p, from) {
        const res = [], dead = new Set();
        const king0 = Math.abs(b[from]) === 2;
        const cell = (i) => i === from ? 0 : b[i];
        const dfs = (r, c, king, path, caps) => {
            let any = false;
            const dirs = king ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[-p, 0], [0, -1], [0, 1]];
            for (const [dr, dc] of dirs) {
                let rr = r + dr, cc = c + dc;
                if (king) while (this.inb(rr, cc) && cell(rr * 8 + cc) === 0) { rr += dr; cc += dc; }
                if (!this.inb(rr, cc)) continue;
                const ti = rr * 8 + cc, v = cell(ti);
                if (v === 0 || dead.has(ti) || Math.sign(v) !== -p) continue;
                const lands = [];
                let lr = rr + dr, lc = cc + dc;
                while (this.inb(lr, lc) && cell(lr * 8 + lc) === 0) { lands.push([lr, lc]); if (!king) break; lr += dr; lc += dc; }
                for (const [ar, ac] of lands) {
                    any = true; dead.add(ti);
                    dfs(ar, ac, king || ar === this.promoRow(p), path.concat(ar * 8 + ac), caps.concat(ti));
                    dead.delete(ti);
                }
            }
            if (!any && path.length) res.push({ from, path, caps });
        };
        dfs(Math.floor(from / 8), from % 8, king0, [], []);
        return res;
    },
    moves: function (b, p) {
        let caps = [];
        for (let i = 0; i < 64; i++) if (Math.sign(b[i]) === p) caps = caps.concat(this.capSeqs(b, p, i));
        if (caps.length) {
            const mx = Math.max(...caps.map(m => m.caps.length));
            return caps.filter(m => m.caps.length === mx);
        }
        const out = [];
        for (let i = 0; i < 64; i++) {
            if (Math.sign(b[i]) !== p) continue;
            const r = Math.floor(i / 8), c = i % 8, king = Math.abs(b[i]) === 2;
            const dirs = king ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[-p, 0], [0, -1], [0, 1]];
            for (const [dr, dc] of dirs) {
                let rr = r + dr, cc = c + dc;
                while (this.inb(rr, cc) && b[rr * 8 + cc] === 0) {
                    out.push({ from: i, path: [rr * 8 + cc], caps: [] });
                    if (!king) break;
                    rr += dr; cc += dc;
                }
            }
        }
        return out;
    },
    applyTo: function (b, m) {
        const nb = b.slice(), p = Math.sign(b[m.from]);
        let piece = b[m.from];
        nb[m.from] = 0;
        for (const ci of m.caps) nb[ci] = 0;
        if (Math.abs(piece) === 1 && m.path.some(i => Math.floor(i / 8) === this.promoRow(p))) piece = 2 * p;
        nb[m.path[m.path.length - 1]] = piece;
        return nb;
    },
    sameMove: function (m, from, path) {
        return m.from === from && m.path.length === path.length && m.path.every((x, i) => x === path[i]);
    },

    finishIfOver: function () {
        const next = this.turn;
        const mine = this.b.filter(v => Math.sign(v) === next).length;
        if (!mine || !this.legal.length) { this.endGame(-next); return; }
        if (this.noProg >= 80) { this.endGame(0); }
    },
    endGame: function (winner) {
        this.over = true; this.sel = null; clearTimeout(this._timer);
        if (winner === 0) { this.score.d++; this.result = 'D'; }
        else if (winner === this.me) { this.score.me++; this.result = 'WIN'; GK.win(this.online(), 'dama'); }
        else { this.score.opp++; this.result = 'LOSE'; }
    },
    play: function (m) {
        const wasMan = Math.abs(this.b[m.from]) === 1;
        this.b = this.applyTo(this.b, m);
        this.noProg = (m.caps.length || wasMan) ? 0 : this.noProg + 1;
        this.lastMove = { from: m.from, to: m.path[m.path.length - 1] };
        this.turn = -this.turn; this.sel = null;
        this.legal = this.moves(this.b, this.turn);
        this.finishIfOver();
    },

    _eval: function (b, p) {
        let s = 0;
        for (let i = 0; i < 64; i++) {
            const v = b[i]; if (!v) continue;
            const q = Math.sign(v), r = Math.floor(i / 8);
            const val = Math.abs(v) === 2 ? 320 : 100 + (q === 1 ? 7 - r : r) * 4;
            s += q === p ? val : -val;
        }
        return s;
    },
    _search: function (b, turn, p, depth, alpha, beta) {
        const ms = this.moves(b, turn);
        if (!ms.length) return turn === p ? -100000 - depth : 100000 + depth;
        if (depth === 0) return this._eval(b, p);
        let best = turn === p ? -Infinity : Infinity;
        for (const m of ms) {
            const s = this._search(this.applyTo(b, m), -turn, p, depth - 1, alpha, beta);
            if (turn === p) { best = Math.max(best, s); alpha = Math.max(alpha, best); } else { best = Math.min(best, s); beta = Math.min(beta, best); }
            if (alpha >= beta) break;
        }
        return best;
    },
    aiPick: function () {
        const ai = -this.me, ms = this.legal;
        if (!ms.length) return null;
        if (this.diff === 'easy' && Math.random() < 0.55) return ms[Math.floor(Math.random() * ms.length)];
        let bestS = -Infinity, best = [];
        for (const m of ms) {
            const s = this._search(this.applyTo(this.b, m), -ai, ai, this.diff === 'easy' ? 1 : 3, -Infinity, Infinity);
            if (s > bestS) { bestS = s; best = [m]; } else if (s === bestS) best.push(m);
        }
        return best[Math.floor(Math.random() * best.length)];
    },
    aiMove: function () {
        if (this.over || this.online() || this.turn === this.me) return;
        this._aiBusy = true;
        this._timer = setTimeout(() => {
            this._aiBusy = false;
            if (!this.host || this.over || this.online()) return;
            const m = this.aiPick();
            if (m) this.play(m);
            this.draw();
            if (!this.over && this.turn !== this.me) this.aiMove();
        }, 500);
    },

    cands: function () {
        if (!this.sel) return [];
        const pre = this.sel.prefix;
        return this.legal.filter(m => m.from === this.sel.from && pre.every((x, i) => m.path[i] === x));
    },
    click: function (i) {
        if (this.over || this.turn !== this.me || this._aiBusy) return;
        if (this.sel) {
            const pre = this.sel.prefix, nxt = this.cands().filter(m => m.path.length > pre.length && m.path[pre.length] === i);
            if (nxt.length) {
                pre.push(i);
                const done = nxt.find(m => m.path.length === pre.length);
                if (done) {
                    this.play(done);
                    if (this.online()) this.net.send({ t: 'm', from: done.from, path: done.path });
                    this.draw();
                    if (!this.online()) this.aiMove();
                    return;
                }
                this.draw(); return;
            }
        }
        if (Math.sign(this.b[i]) === this.me && this.legal.some(m => m.from === i)) this.sel = { from: i, prefix: [] };
        else this.sel = null;
        this.draw();
    },
    resign: function () {
        if (this.over) return;
        if (this.online()) this.net.send({ t: 'resign' });
        this.endGame(-this.me); this.draw();
    },
    newRound: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(-this.me);
        this.draw(); this.aiMove();
    },
    openOnline: function () {
        GK.openOnline(this, 'dama', {
            onStart: (info) => {
                const iAmHost = info.role === 'host', evenSeed = info.seed % 2 === 0;
                this.reset(iAmHost === evenSeed ? 1 : -1);
                this.draw();
            },
            onMsg: (m) => {
                if (m.t === 'resign') { if (!this.over) { this.endGame(this.me); this.draw(); } return; }
                if (m.t !== 'm' || this.over || this.turn === this.me) return;
                if (!Array.isArray(m.path) || !Number.isInteger(m.from)) return;
                const mv = this.legal.find(x => this.sameMove(x, m.from, m.path));
                if (!mv) return;
                this.play(mv); this.draw();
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
        if (this.turn === this.me) {
            const must = this.legal.length && this.legal[0].caps.length;
            return tl('l.chess.your_turn') + (must ? ' · ⚠️ ' + tl('l.dama.capture_is_mandatory') : '');
        }
        return on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.connect4.berkeai_is_thinking');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), flip = this.me === -1;
        const movable = new Set(this.turn === this.me && !this.over ? this.legal.map(m => m.from) : []);
        const targets = new Set(this.cands().filter(m => m.path.length > this.sel.prefix.length).map(m => m.path[this.sel.prefix.length]));
        const pre = this.sel ? new Set(this.sel.prefix) : new Set();
        let cells = '';
        for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 8; cc++) {
            const r = flip ? 7 - rr : rr, c = flip ? 7 - cc : cc, i = r * 8 + c, v = this.b[i];
            const dark = (r + c) % 2 === 1;
            const isSel = this.sel && this.sel.from === i, isLast = this.lastMove && (this.lastMove.from === i || this.lastMove.to === i);
            let inner = '';
            if (v) {
                const white = v > 0, king = Math.abs(v) === 2;
                inner = `<div style="width:78%;height:78%;border-radius:50%;background:${white ? 'radial-gradient(circle at 35% 30%,#fff,#d9d4c4)' : 'radial-gradient(circle at 35% 30%,#555,#161616)'};box-shadow:0 2px 5px rgba(0,0,0,.55)${isSel ? ',0 0 0 3px #00D4FF' : movable.has(i) ? ',0 0 0 2px rgba(0,212,255,.55)' : ''};display:flex;align-items:center;justify-content:center;font-size:clamp(12px,3.4vw,22px);color:${white ? '#8a6d00' : '#ffd24d'};">${king ? '♛' : ''}</div>`;
            } else if (targets.has(i)) inner = '<div style="width:30%;height:30%;border-radius:50%;background:rgba(0,212,255,.75);"></div>';
            cells += `<div data-i="${i}" style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;cursor:pointer;background:${isLast ? 'rgba(255,210,77,.28)' : pre.has(i) ? 'rgba(0,212,255,.3)' : dark ? '#3a4466' : '#5a6488'};">${inner}</div>`;
        }
        const label = this.net && this.net.label();
        const my = this.b.filter(v => Math.sign(v) === this.me).length, op = this.b.filter(v => Math.sign(v) === -this.me).length;
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.turkish_draughts')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>
                <button class="g-resign" style="${GK.btn}">🏳️ ${tl('l.chess.resign')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>
                ${on ? '' : `<select class="g-diff" style="${GK.sel}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}`,
            status: this.status(), label,
            body: `<div style="display:grid;grid-template-columns:repeat(8,1fr);width:100%;max-width:440px;border-radius:10px;overflow:hidden;border:3px solid #26304f;box-sizing:border-box;">${cells}</div>`,
            foot: `${tl('l.dama.your_pieces')}: <b>${my}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'}: <b>${op}</b><br>${tl('l.chess.you')} <b>${this.score.me}</b> · ${tl('l.connect4.draws')} <b>${this.score.d}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b>`
        });
        box.querySelectorAll('[data-i]').forEach(d => d.onclick = () => this.click(+d.dataset.i));
        box.querySelector('.g-new').onclick = () => this.newRound();
        box.querySelector('.g-resign').onclick = () => this.resign();
        box.querySelector('.g-online').onclick = () => this.openOnline();
        const s = box.querySelector('.g-diff'); if (s) s.onchange = () => { this.diff = s.value; };
    },
    render: function (body) {
        this.host = body; clearTimeout(this._timer);
        this.score = { me: 0, opp: 0, d: 0 }; this.reset(1);
        this.draw();
    },
    teardown: function () {
        clearTimeout(this._timer);
        if (this.net) { try { this.net.destroy(); } catch (e) {  } this.net = null; }
        this.host = null;
    }
};
LiteApps.register('dama', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Dama.render(body); }, teardown: () => Dama.teardown() });
