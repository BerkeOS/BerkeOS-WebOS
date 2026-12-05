const Reversi = {
    N: 8,
    b: [], turn: 1, me: 1, over: false, result: '', last: -1, passed: 0,
    diff: 'hard', score: { me: 0, opp: 0, d: 0 },
    host: null, net: null, _timer: null, _aiBusy: false,

    DIRS: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
    W: [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, -1, -1, -1, -1, -2, 10, 5, -2, -1, -1, -1, -1, -2, 5,
        5, -2, -1, -1, -1, -1, -2, 5, 10, -2, -1, -1, -1, -1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100],

    fresh: function () { const b = new Array(64).fill(0); b[27] = 2; b[36] = 2; b[28] = 1; b[35] = 1; return b; },
    reset: function (me) {
        this.b = this.fresh(); this.turn = 1; this.over = false; this.result = ''; this.last = -1; this.passed = 0;
        this.me = me || 1; this._aiBusy = false; clearTimeout(this._timer);
    },
    online: function () { return !!(this.net && this.net.online); },
    other: function (p) { return p === 1 ? 2 : 1; },

    flips: function (b, r, c, p) {
        const N = this.N, out = [];
        if (r < 0 || c < 0 || r >= N || c >= N || b[r * N + c]) return out;
        const o = p === 1 ? 2 : 1;
        for (const [dr, dc] of this.DIRS) {
            let rr = r + dr, cc = c + dc; const line = [];
            while (rr >= 0 && cc >= 0 && rr < N && cc < N && b[rr * N + cc] === o) { line.push(rr * N + cc); rr += dr; cc += dc; }
            if (line.length && rr >= 0 && cc >= 0 && rr < N && cc < N && b[rr * N + cc] === p) for (const i of line) out.push(i);
        }
        return out;
    },
    moves: function (b, p) {
        const N = this.N, out = [];
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (b[r * N + c]) continue; const f = this.flips(b, r, c, p); if (f.length) out.push({ r, c, f }); }
        return out;
    },
    count: function (b) { let x = 0, y = 0; for (let i = 0; i < 64; i++) { if (b[i] === 1) x++; else if (b[i] === 2) y++; } return { 1: x, 2: y }; },

    play: function (r, c, p) {
        if (this.over || this.turn !== p || !Number.isInteger(r) || !Number.isInteger(c)) return false;
        const f = this.flips(this.b, r, c, p); if (!f.length) return false;
        this.b[r * this.N + c] = p; for (const i of f) this.b[i] = p;
        this.last = r * this.N + c; this.passed = 0;
        const o = this.other(p);
        if (this.moves(this.b, o).length) this.turn = o;
        else if (this.moves(this.b, p).length) { this.turn = p; this.passed = o; }
        else this.finish();
        return true;
    },
    finish: function () {
        this.over = true;
        const n = this.count(this.b), mine = n[this.me], theirs = n[this.other(this.me)];
        if (mine > theirs) { this.score.me++; this.result = 'WIN'; GK.win(this.online(), 'reversi'); }
        else if (mine < theirs) { this.score.opp++; this.result = 'LOSE'; }
        else { this.score.d++; this.result = 'D'; }
    },

    _evalB: function (b, ai) {
        const me = this.other(ai); let s = 0;
        for (let i = 0; i < 64; i++) { if (b[i] === ai) s += this.W[i]; else if (b[i] === me) s -= this.W[i]; }
        s += 6 * (this.moves(b, ai).length - this.moves(b, me).length);
        return s;
    },
    _apply: function (b, m, p) { const nb = b.slice(); nb[m.r * 8 + m.c] = p; for (const i of m.f) nb[i] = p; return nb; },
    _search: function (b, p, ai, depth, alpha, beta) {
        const mv = this.moves(b, p), o = this.other(p);
        if (!mv.length) {
            const ov = this.moves(b, o);
            if (!ov.length) { const n = this.count(b); return (n[ai] - n[this.other(ai)]) * 1000; }
            return this._search(b, o, ai, depth, alpha, beta);
        }
        if (depth === 0) return this._evalB(b, ai);
        let best = p === ai ? -Infinity : Infinity;
        for (const m of mv) {
            const s = this._search(this._apply(b, m, p), o, ai, depth - 1, alpha, beta);
            if (p === ai) { if (s > best) best = s; if (best > alpha) alpha = best; } else { if (s < best) best = s; if (best < beta) beta = best; }
            if (alpha >= beta) break;
        }
        return best;
    },
    aiPick: function () {
        const ai = this.other(this.me), mv = this.moves(this.b, ai);
        if (!mv.length) return null;
        if (this.diff === 'easy') {
            if (Math.random() < 0.5) return mv[Math.floor(Math.random() * mv.length)];
            const mx = Math.max(...mv.map(m => m.f.length)), top = mv.filter(m => m.f.length === mx);
            return top[Math.floor(Math.random() * top.length)];
        }
        const empties = this.b.filter(v => !v).length, depth = empties <= 8 ? 7 : 4;
        let bestS = -Infinity, bestM = [];
        for (const m of mv) {
            const s = this._search(this._apply(this.b, m, ai), this.other(ai), ai, depth - 1, -Infinity, Infinity);
            if (s > bestS) { bestS = s; bestM = [m]; } else if (s === bestS) bestM.push(m);
        }
        return bestM[Math.floor(Math.random() * bestM.length)];
    },
    aiMove: function () {
        if (this.over || this.online() || this.turn === this.me) return;
        this._aiBusy = true;
        this._timer = setTimeout(() => {
            this._aiBusy = false;
            if (!this.host || this.over || this.online() || this.turn === this.me) return;
            const m = this.aiPick();
            if (m) this.play(m.r, m.c, this.other(this.me));
            this.draw();
            if (!this.over && this.turn !== this.me) this.aiMove();
        }, 550);
    },

    click: function (r, c) {
        if (this.over || this.turn !== this.me || this._aiBusy) return;
        if (!this.play(r, c, this.me)) return;
        if (this.online()) this.net.send({ t: 'm', r, c });
        this.draw();
        if (!this.online()) this.aiMove();
    },
    newRound: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(this.me === 1 ? 2 : 1);
        this.draw(); this.aiMove();
    },
    openOnline: function () {
        GK.openOnline(this, 'reversi', {
            onStart: (info) => {
                const iAmHost = info.role === 'host', evenSeed = info.seed % 2 === 0;
                this.reset(iAmHost === evenSeed ? 1 : 2);
                this.draw();
            },
            onMsg: (m) => {
                if (m.t !== 'm') return;
                this.play(m.r, m.c, this.other(this.me));
                this.draw();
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
        const note = this.passed ? '⏭ ' + (this.passed === this.me ? tl('l.reversi.you_had_no_move_pass') : tl('l.reversi.opponent_had_no_move_pass')) : '';
        const dot = this.me === 1 ? '⚫' : '⚪';
        if (this.turn === this.me) return note + tl('l.chess.your_turn') + ' ' + dot;
        return note + (on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.connect4.berkeai_is_thinking'));
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), N = this.N, n = this.count(this.b);
        const canClick = !this.over && this.turn === this.me && !this._aiBusy;
        const legal = new Set(canClick ? this.moves(this.b, this.me).map(m => m.r * N + m.c) : []);
        let cells = '';
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            const i = r * N + c, v = this.b[i], isLast = i === this.last, hint = legal.has(i);
            const disc = v ? `<div style="width:80%;height:80%;border-radius:50%;background:${v === 1 ? 'radial-gradient(circle at 35% 30%,#555,#050505)' : 'radial-gradient(circle at 35% 30%,#fff,#bbb)'};box-shadow:0 2px 4px rgba(0,0,0,.5);${isLast ? 'outline:3px solid #ffd24d;outline-offset:-3px;' : ''}"></div>`
                : (hint ? `<div style="width:26%;height:26%;border-radius:50%;background:rgba(255,255,255,.45);"></div>` : '');
            cells += `<button data-r="${r}" data-c="${c}" ${hint ? '' : 'disabled'} style="aspect-ratio:1;border:0;padding:0;display:flex;align-items:center;justify-content:center;background:#1b7a46;cursor:${hint ? 'pointer' : 'default'};border-radius:2px;">${disc}</button>`;
        }
        const label = this.net && this.net.label();
        const youDot = this.me === 1 ? '⚫' : '⚪', oppDot = this.me === 1 ? '⚪' : '⚫';
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">Reversi</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>
                ${on ? '' : `<select class="g-diff" style="${GK.sel}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}`,
            status: this.status(), label,
            body: `<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;width:100%;max-width:420px;padding:6px;border-radius:12px;background:#0d4a2a;box-sizing:border-box;">${cells}</div>`,
            foot: `${youDot} ${tl('l.chess.you')} <b>${n[this.me]}</b> · ${oppDot} ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${n[this.other(this.me)]}</b>
                <div style="opacity:.7;margin-top:4px;">${tl('l.reversi.rounds')}: ${tl('l.chess.you')} <b>${this.score.me}</b> · ${tl('l.connect4.draws')} <b>${this.score.d}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b></div>`
        });
        box.querySelectorAll('button[data-r]').forEach(b => b.onclick = () => this.click(+b.dataset.r, +b.dataset.c));
        box.querySelector('.g-new').onclick = () => this.newRound();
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
LiteApps.register('reversi', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Reversi.render(body); }, teardown: () => Reversi.teardown() });
