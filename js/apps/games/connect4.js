const Connect4 = {
    W: 7, H: 6,
    b: [], turn: 1, me: 1, over: false, line: null, result: '', last: null,
    diff: 'hard', score: { me: 0, opp: 0, d: 0 },
    host: null, net: null, _timer: null, _aiBusy: false,

    empty: function () { return Array.from({ length: this.H }, () => Array(this.W).fill(0)); },
    reset: function (me) {
        this.b = this.empty(); this.turn = 1; this.over = false; this.line = null; this.result = ''; this.last = null;
        this.me = me || 1; this._aiBusy = false; clearTimeout(this._timer);
    },
    online: function () { return !!(this.net && this.net.online); },
    other: function (p) { return p === 1 ? 2 : 1; },

    rowOf: function (b, c) { for (let r = this.H - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; },

    check: function (b) {
        const D = [[0, 1], [1, 0], [1, 1], [1, -1]];
        for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
            const p = b[r][c]; if (!p) continue;
            for (const [dr, dc] of D) {
                const line = [[r, c]]; let ok = true;
                for (let k = 1; k < 4; k++) {
                    const rr = r + dr * k, cc = c + dc * k;
                    if (rr < 0 || cc < 0 || rr >= this.H || cc >= this.W || b[rr][cc] !== p) { ok = false; break; }
                    line.push([rr, cc]);
                }
                if (ok) return { p, line };
            }
        }
        return b[0].every(Boolean) ? { p: 0, line: null } : null;
    },

    drop: function (c, p) {
        if (this.over || this.turn !== p || !Number.isInteger(c) || c < 0 || c >= this.W) return false;
        const r = this.rowOf(this.b, c); if (r < 0) return false;
        this.b[r][c] = p; this.last = [r, c];
        const w = this.check(this.b);
        if (w) {
            this.over = true; this.line = w.line;
            if (w.p === 0) { this.score.d++; this.result = 'D'; }
            else if (w.p === this.me) { this.score.me++; this.result = 'WIN'; GK.win(this.online(), 'connect4'); }
            else { this.score.opp++; this.result = 'LOSE'; }
        } else this.turn = this.other(p);
        return true;
    },

    _eval: function (b, ai) {
        const me = this.other(ai); let s = 0;
        for (let r = 0; r < this.H; r++) if (b[r][3] === ai) s += 3; else if (b[r][3] === me) s -= 3;
        const D = [[0, 1], [1, 0], [1, 1], [1, -1]];
        for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) for (const [dr, dc] of D) {
            const er = r + dr * 3, ec = c + dc * 3; if (er < 0 || ec < 0 || er >= this.H || ec >= this.W) continue;
            let a = 0, o = 0;
            for (let k = 0; k < 4; k++) { const v = b[r + dr * k][c + dc * k]; if (v === ai) a++; else if (v === me) o++; }
            if (a && o) continue;
            if (a === 3) s += 5; else if (a === 2) s += 2; else if (o === 3) s -= 5; else if (o === 2) s -= 2;
        }
        return s;
    },
    _search: function (b, p, ai, depth, alpha, beta) {
        const w = this.check(b);
        if (w) return w.p === 0 ? 0 : (w.p === ai ? 100000 + depth : -100000 - depth);
        if (depth === 0) return this._eval(b, ai);
        const order = [3, 2, 4, 1, 5, 0, 6];
        let best = p === ai ? -Infinity : Infinity;
        for (const c of order) {
            const r = this.rowOf(b, c); if (r < 0) continue;
            b[r][c] = p;
            const s = this._search(b, this.other(p), ai, depth - 1, alpha, beta);
            b[r][c] = 0;
            if (p === ai) { best = Math.max(best, s); alpha = Math.max(alpha, best); } else { best = Math.min(best, s); beta = Math.min(beta, best); }
            if (alpha >= beta) break;
        }
        return best;
    },
    aiPick: function () {
        const ai = this.other(this.me), cols = [];
        for (let c = 0; c < this.W; c++) if (this.rowOf(this.b, c) >= 0) cols.push(c);
        if (!cols.length) return -1;
        const wins = (p) => cols.find(c => { const r = this.rowOf(this.b, c); this.b[r][c] = p; const w = this.check(this.b); this.b[r][c] = 0; return w && w.p === p; });
        const win = wins(ai); if (win != null) return win;
        const block = wins(this.me); if (block != null) return block;
        if (this.diff === 'easy') return cols[Math.floor(Math.random() * cols.length)];
        let bestS = -Infinity, bestC = [];
        for (const c of [3, 2, 4, 1, 5, 0, 6]) {
            if (!cols.includes(c)) continue;
            const r = this.rowOf(this.b, c); this.b[r][c] = ai;
            const s = this._search(this.b, this.me, ai, 5, -Infinity, Infinity);
            this.b[r][c] = 0;
            if (s > bestS) { bestS = s; bestC = [c]; } else if (s === bestS) bestC.push(c);
        }
        return bestC[Math.floor(Math.random() * bestC.length)];
    },
    aiMove: function () {
        if (this.over || this.online() || this.turn === this.me) return;
        this._aiBusy = true;
        this._timer = setTimeout(() => {
            this._aiBusy = false;
            if (!this.host || this.over || this.online()) return;
            const c = this.aiPick();
            if (c >= 0) this.drop(c, this.other(this.me));
            this.draw();
        }, 500);
    },

    click: function (c) {
        if (this.over || this.turn !== this.me || this._aiBusy) return;
        if (!this.drop(c, this.me)) return;
        if (this.online()) this.net.send({ t: 'm', c });
        this.draw();
        if (!this.online()) this.aiMove();
    },
    newRound: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(this.me === 1 ? 2 : 1);
        this.draw(); this.aiMove();
    },
    openOnline: function () {
        GK.openOnline(this, 'connect4', {
            onStart: (info) => {
                const iAmHost = info.role === 'host', evenSeed = info.seed % 2 === 0;
                this.reset(iAmHost === evenSeed ? 1 : 2);
                this.draw();
            },
            onMsg: (m) => {
                if (m.t !== 'm') return;
                this.drop(m.c, this.other(this.me));
                this.draw();
            },
            onEnd: () => { this.over = true; this.result = 'LEFT'; clearTimeout(this._timer); this.draw(); },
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
        if (this.turn === this.me) return tl('l.chess.your_turn') + ' ' + (this.me === 1 ? '🔴' : '🟡');
        return on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.connect4.berkeai_is_thinking');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), COL = { 1: '#ff5a6e', 2: '#ffd24d' };
        const canClick = !this.over && this.turn === this.me && !this._aiBusy;
        let cols = '';
        for (let c = 0; c < this.W; c++) {
            const full = this.rowOf(this.b, c) < 0;
            let cells = '';
            for (let r = 0; r < this.H; r++) {
                const v = this.b[r][c], win = this.line && this.line.some(x => x[0] === r && x[1] === c), lastM = this.last && this.last[0] === r && this.last[1] === c;
                cells += `<div style="aspect-ratio:1;border-radius:50%;background:${v ? COL[v] : '#0d1020'};${win ? 'box-shadow:0 0 0 3px #fff,0 0 14px #fff;' : ''}${lastM && !win ? 'box-shadow:inset 0 0 0 3px rgba(255,255,255,.55);' : ''}"></div>`;
            }
            cols += `<button data-c="${c}" ${full || !canClick ? 'disabled' : ''} style="border:0;padding:6px 4px;border-radius:12px;background:transparent;display:grid;gap:6px;cursor:${full || !canClick ? 'default' : 'pointer'};">${cells}</button>`;
        }
        const label = this.net && this.net.label();
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.connect_4')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>
                ${on ? '' : `<select class="g-diff" style="${GK.sel}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}`,
            status: this.status(), label,
            body: `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;width:100%;max-width:420px;padding:8px;border-radius:16px;background:#2547d0;box-sizing:border-box;">${cols}</div>`,
            foot: `${tl('l.chess.you')} <b>${this.score.me}</b> · ${tl('l.connect4.draws')} <b>${this.score.d}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b>`
        });
        box.querySelectorAll('button[data-c]').forEach(b => b.onclick = () => this.click(+b.dataset.c));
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
LiteApps.register('connect4', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Connect4.render(body); }, teardown: () => Connect4.teardown() });
