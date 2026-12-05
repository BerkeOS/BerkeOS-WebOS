const Tavla = {
    s: null,
    turn: 1, me: 1, rng: null, dice: [], played: [], seqs: [], maxLen: 0,
    over: false, result: '', mult: 1, noMove: false, sel: null,
    diff: 'hard', score: { me: 0, opp: 0 },
    host: null, net: null, _timer: null, _aiBusy: false,

    init: function () {
        const pts = Array(24).fill(0);
        pts[23] = 2; pts[12] = 5; pts[7] = 3; pts[5] = 5;
        pts[0] = -2; pts[11] = -5; pts[16] = -3; pts[18] = -5;
        return { pts, bar: { 1: 0, '-1': 0 }, off: { 1: 0, '-1': 0 } };
    },
    clone: function (s) { return { pts: s.pts.slice(), bar: Object.assign({}, s.bar), off: Object.assign({}, s.off) }; },
    online: function () { return !!(this.net && this.net.online); },
    reset: function (me, seed) {
        clearTimeout(this._timer);
        this.s = this.init(); this.me = me; this.rng = GameP2P.rng(seed || GameP2P.newSeed());
        this.turn = 1; this.over = false; this.result = ''; this.mult = 1; this.sel = null; this._aiBusy = false;
        this.startTurn();
    },

    allHome: function (s, p) {
        if (s.bar[p] > 0) return false;
        for (let i = 0; i < 24; i++) if (s.pts[i] * p > 0 && (p === 1 ? i > 5 : i < 18)) return false;
        return true;
    },
    steps: function (s, p, d) {
        const out = [], open = (to) => s.pts[to] * p >= -1;
        if (s.bar[p] > 0) {
            const to = p === 1 ? 24 - d : d - 1;
            if (open(to)) out.push({ from: 'bar', to, die: d });
            return out;
        }
        const home = this.allHome(s, p);
        for (let i = 0; i < 24; i++) {
            if (s.pts[i] * p <= 0) continue;
            const to = p === 1 ? i - d : i + d;
            if (to >= 0 && to <= 23) { if (open(to)) out.push({ from: i, to, die: d }); continue; }
            if (!home) continue;
            const exact = p === 1 ? i === d - 1 : i === 24 - d;
            let farther = false;
            if (!exact) for (let j = 0; j < 24; j++) if (s.pts[j] * p > 0 && (p === 1 ? j > i : j < i)) { farther = true; break; }
            if (exact || !farther) out.push({ from: i, to: 'off', die: d });
        }
        return out;
    },
    applyStep: function (s, p, st) {
        if (st.from === 'bar') s.bar[p]--; else s.pts[st.from] -= p;
        if (st.to === 'off') s.off[p]++;
        else {
            if (s.pts[st.to] * p === -1) { s.pts[st.to] = 0; s.bar[-p]++; }
            s.pts[st.to] += p;
        }
    },
    genSeqs: function (s, p, dice) {
        const res = [];
        const rec = (st, rem, seq) => {
            let moved = false;
            for (const d of new Set(rem)) {
                for (const stp of this.steps(st, p, d)) {
                    moved = true;
                    const ns = this.clone(st); this.applyStep(ns, p, stp);
                    const r2 = rem.slice(); r2.splice(r2.indexOf(d), 1);
                    rec(ns, r2, seq.concat([stp]));
                }
            }
            if (!moved) res.push(seq);
        };
        rec(s, dice.slice(), []);
        const mx = Math.max(0, ...res.map(q => q.length));
        let keep = res.filter(q => q.length === mx);
        if (mx === 1 && dice.length === 2 && dice[0] !== dice[1]) {
            const big = Math.max(dice[0], dice[1]);
            if (keep.some(q => q[0].die === big)) keep = keep.filter(q => q[0].die === big);
        }
        return { seqs: keep, maxLen: mx };
    },
    sameStep: function (a, b) { return a.from === b.from && a.to === b.to && a.die === b.die; },
    nextSteps: function () {
        const n = this.played.length, out = [];
        for (const q of this.seqs) {
            if (q.length <= n || !this.played.every((st, i) => this.sameStep(st, q[i]))) continue;
            const st = q[n];
            if (!out.some(o => this.sameStep(o, st))) out.push(st);
        }
        return out;
    },

    startTurn: function () {
        const a = 1 + Math.floor(this.rng() * 6), b = 1 + Math.floor(this.rng() * 6);
        this.dice = a === b ? [a, a, a, a] : [a, b];
        this.played = []; this.sel = null; this.noMove = false;
        const g = this.genSeqs(this.s, this.turn, this.dice);
        this.seqs = g.seqs; this.maxLen = g.maxLen;
        if (!this.maxLen) {
            this.noMove = true;
            clearTimeout(this._timer);
            this._timer = setTimeout(() => { if (this.over || !this.host) return; this.turn = -this.turn; this.startTurn(); this.draw(); this.maybeAI(); }, 1400);
            return;
        }
    },
    doStep: function (st) {
        const p = this.turn;
        this.applyStep(this.s, p, st);
        this.played.push(st); this.sel = null;
        if (this.s.off[p] === 15) { this.finish(p); return; }
        if (this.played.length >= this.maxLen) { this.turn = -p; this.startTurn(); }
    },
    finish: function (p) {
        this.over = true; clearTimeout(this._timer);
        const lose = this.s, q = -p;
        let mult = 1;
        if (lose.off[q] === 0) {
            mult = 2;
            const inWinnerHome = (i) => lose.pts[i] * q > 0 && (p === 1 ? i <= 5 : i >= 18);
            let bg = lose.bar[q] > 0; for (let i = 0; i < 24 && !bg; i++) if (inWinnerHome(i)) bg = true;
            if (bg) mult = 3;
        }
        this.mult = mult;
        if (p === this.me) { this.score.me += mult; this.result = 'WIN'; GK.win(this.online(), 'tavla'); }
        else { this.score.opp += mult; this.result = 'LOSE'; }
    },

    pips: function (s, p) {
        let t = s.bar[p] * 25;
        for (let i = 0; i < 24; i++) if (s.pts[i] * p > 0) t += s.pts[i] * p * (p === 1 ? i + 1 : 24 - i);
        return t;
    },
    evalState: function (s, p) {
        let v = (this.pips(s, -p) - this.pips(s, p)) + 8 * s.bar[-p] - 9 * s.bar[p] + 6 * (s.off[p] - s.off[-p]);
        for (let i = 0; i < 24; i++) {
            const c = s.pts[i] * p;
            if (c >= 2) v += 3; else if (c === 1) v -= (p === 1 ? (i > 5 ? 4 : 2) : (i < 18 ? 4 : 2));
        }
        return v;
    },
    maybeAI: function () {
        if (this.over || this.online() || this.turn === this.me || this.noMove || this._aiBusy) return;
        const ai = -this.me;
        let seq;
        if (this.diff === 'easy' && Math.random() < 0.5) seq = this.seqs[Math.floor(Math.random() * this.seqs.length)];
        else {
            let bestV = -Infinity; const best = [];
            for (const q of this.seqs) {
                const ns = this.clone(this.s); q.forEach(st => this.applyStep(ns, ai, st));
                const v = this.evalState(ns, ai);
                if (v > bestV) { bestV = v; best.length = 0; best.push(q); } else if (v === bestV) best.push(q);
            }
            seq = best[Math.floor(Math.random() * best.length)];
        }
        if (!seq) return;
        this._aiBusy = true;
        let k = 0;
        const stepAI = () => {
            if (!this.host || this.over) { this._aiBusy = false; return; }
            this.doStep(seq[k++]); this.draw();
            if (k < seq.length && !this.over) this._timer = setTimeout(stepAI, 550);
            else { this._aiBusy = false; this.maybeAI(); }
        };
        this._timer = setTimeout(stepAI, 650);
    },

    myTurn: function () { return !this.over && this.turn === this.me && !this.noMove && !this._aiBusy; },
    pick: function (src) {
        if (!this.myTurn()) return;
        const nxt = this.nextSteps();
        if (nxt.some(st => st.from === src)) this.sel = src; else this.sel = null;
        this.draw();
    },
    dest: function (to) {
        if (!this.myTurn() || this.sel == null) return;
        const cand = this.nextSteps().filter(st => st.from === this.sel && st.to === to).sort((a, b) => a.die - b.die);
        if (!cand.length) { this.sel = null; this.draw(); return; }
        const st = cand[0];
        this.doStep(st);
        if (this.online()) this.net.send({ t: 's', from: st.from, to: st.to, die: st.die });
        this.draw(); this.maybeAI();
    },
    newRound: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(-this.me); this.draw(); this.maybeAI();
    },
    openOnline: function () {
        GK.openOnline(this, 'tavla', {
            onStart: (info) => {
                const iAmHost = info.role === 'host', evenSeed = info.seed % 2 === 0;
                this.reset(iAmHost === evenSeed ? 1 : -1, info.seed);
                this.draw();
            },
            onMsg: (m) => {
                if (m.t !== 's' || this.over || this.turn === this.me || this.noMove) return;
                const st = this.nextSteps().find(x => x.from === m.from && x.to === m.to && x.die === m.die);
                if (!st) return;
                this.doStep(st); this.draw();
            },
            onEnd: () => { if (!this.over) { this.over = true; this.result = 'LEFT'; } clearTimeout(this._timer); this.draw(); },
            onState: () => this.draw()
        });
    },

    status: function () {
        const on = this.online();
        if (this.over) {
            const x = this.mult > 1 ? ' (' + (this.mult === 3 ? tl('l.tavla.backgammon_3') : tl('l.tavla.gammon_2')) + ')' : '';
            return ({
                WIN: '🏆 ' + tl('l.connect4.you_won') + x,
                LOSE: '😿 ' + (on ? tl('l.game_kit.opponent_won') : tl('l.game_kit.berkeai_won')) + x,
                LEFT: '🔌 ' + tl('l.battleship.opponent_left')
            })[this.result] || '';
        }
        if (this.noMove) return '⏭️ ' + tl('l.tavla.no_legal_move_passing');
        if (this.turn === this.me) return tl('l.chess.your_turn') + ' ' + (this.me === 1 ? '⚪' : '⚫');
        return on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.memory.berkeai_is_playing');
    },
    pointHtml: function (i, top, nxt, targets) {
        const v = this.s.pts[i], n = Math.abs(v), p = Math.sign(v);
        const dark = i % 2 === 0, tcol = dark ? '#7a4a2b' : '#d9b27c';
        const isTarget = targets.has(i), canPick = this.sel == null && nxt.some(st => st.from === i) && this.myTurn(), isSel = this.sel === i;
        let stack = '';
        const shown = Math.min(n, 5);
        for (let k = 0; k < shown; k++) {
            const lab = k === shown - 1 && n > 5 ? n : '';
            stack += `<div style="position:relative;z-index:1;width:84%;aspect-ratio:1;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font:700 11px system-ui;background:${p === 1 ? 'radial-gradient(circle at 35% 30%,#fff,#cfc8b4)' : 'radial-gradient(circle at 35% 30%,#555,#111)'};color:${p === 1 ? '#222' : '#eee'};box-shadow:0 1px 3px rgba(0,0,0,.6)${isSel && k === shown - 1 ? ',0 0 0 3px #00D4FF' : canPick && k === shown - 1 ? ',0 0 0 2px rgba(0,212,255,.6)' : ''};">${lab}</div>`;
        }
        return `<div data-pt="${i}" style="position:relative;min-width:0;align-self:start;aspect-ratio:1/4.7;display:flex;flex-direction:${top ? 'column' : 'column-reverse'};align-items:center;cursor:pointer;${isTarget ? 'background:rgba(0,212,255,.22);' : ''}">
            <div style="position:absolute;inset:0;z-index:0;background:${tcol};clip-path:polygon(${top ? '0 0,100% 0,50% 92%' : '0 100%,100% 100%,50% 8%'});opacity:.85;"></div>${stack}</div>`;
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), flip = this.me === -1;
        const nxt = this.myTurn() ? this.nextSteps() : [];
        const targets = new Set(this.sel != null ? nxt.filter(st => st.from === this.sel).map(st => st.to) : []);
        const topIdx = flip ? [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] : [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
        const botIdx = flip ? [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23] : [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
        const row = (idx, top) => {
            const half = (a) => a.map(i => this.pointHtml(i, top, nxt, targets)).join('');
            const bar = (p) => {
                const n = this.s.bar[p];
                const can = n > 0 && p === this.me && nxt.some(st => st.from === 'bar');
                return `<div data-bar="${p}" style="display:flex;flex-direction:${top ? 'column' : 'column-reverse'};align-items:center;gap:2px;padding:3px 0;background:#2a1d14;cursor:${can ? 'pointer' : 'default'};">${n ? `<div style="width:84%;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 11px system-ui;background:${p === 1 ? '#f1ecd9' : '#222'};color:${p === 1 ? '#222' : '#eee'};${this.sel === 'bar' && p === this.me ? 'box-shadow:0 0 0 3px #00D4FF;' : can ? 'box-shadow:0 0 0 2px rgba(0,212,255,.6);' : ''}">${n}</div>` : ''}</div>`;
            };
            return `<div style="display:grid;grid-template-columns:repeat(6,1fr) .6fr repeat(6,1fr);">${half(idx.slice(0, 6))}${bar(top ? -this.me : this.me)}${half(idx.slice(6))}</div>`;
        };
        const offCan = targets.has('off');
        const tray = (p) => `<div data-off="${p === this.me ? 1 : 0}" style="flex:1;display:flex;align-items:center;justify-content:center;font:700 12px system-ui;border-radius:6px;background:${p === this.me && offCan ? 'rgba(0,212,255,.3)' : 'rgba(255,255,255,.07)'};cursor:${p === this.me && offCan ? 'pointer' : 'default'};padding:4px;">${p === 1 ? '⚪' : '⚫'} ${this.s.off[p]}/15</div>`;
        const diceHtml = (() => {
            if (this.over) return '';
            const used = this.played.map(st => st.die), rem = this.dice.slice();
            const cell = (d, u) => `<span style="display:inline-flex;width:30px;height:30px;border-radius:7px;background:#f4f1e8;color:#111;align-items:center;justify-content:center;font:800 17px system-ui;opacity:${u ? .28 : 1};">${d}</span>`;
            const flags = rem.map(() => false);
            used.forEach(d => { const k = rem.findIndex((x, j) => x === d && !flags[j]); if (k >= 0) flags[k] = true; });
            return `<div style="display:flex;gap:6px;align-items:center;justify-content:center;">${this.turn === 1 ? '⚪' : '⚫'} ${rem.map((d, j) => cell(d, flags[j])).join('')}</div>`;
        })();
        const label = this.net && this.net.label();
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.backgammon')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>
                ${on ? '' : `<select class="g-diff" style="${GK.sel}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}`,
            status: this.status(), label,
            body: `${diceHtml}<div style="width:100%;max-width:560px;display:flex;flex-direction:column;gap:6px;"><div style="border-radius:10px;overflow:hidden;border:3px solid #26304f;background:#3b2a1c;">${row(topIdx, true)}<div style="height:8px;background:#2a1d14;"></div>${row(botIdx, false)}</div>
                <div style="display:flex;gap:8px;">${tray(this.me)}${tray(-this.me)}</div></div>`,
            foot: `${tl('l.chess.you')} <b>${this.score.me}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b> · ${tl('l.chess.you')}: ${this.me === 1 ? '⚪' : '⚫'}`
        });
        box.querySelectorAll('[data-pt]').forEach(d => d.onclick = () => {
            const i = +d.dataset.pt;
            if (this.sel != null && targets.has(i)) this.dest(i); else this.pick(i);
        });
        box.querySelectorAll('[data-bar]').forEach(d => d.onclick = () => { if (+d.dataset.bar === this.me) this.pick('bar'); });
        box.querySelectorAll('[data-off="1"]').forEach(d => d.onclick = () => this.dest('off'));
        box.querySelector('.g-new').onclick = () => this.newRound();
        box.querySelector('.g-online').onclick = () => this.openOnline();
        const s = box.querySelector('.g-diff'); if (s) s.onchange = () => { this.diff = s.value; };
    },
    render: function (body) {
        this.host = body; clearTimeout(this._timer);
        this.score = { me: 0, opp: 0 };
        const go = () => { this.reset(1); this.draw(); this.maybeAI(); };
        if (window.GameP2P) go(); else GK.withP2P(go);
    },
    teardown: function () {
        clearTimeout(this._timer);
        if (this.net) { try { this.net.destroy(); } catch (e) {  } this.net = null; }
        this.host = null;
    }
};
LiteApps.register('tavla', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Tavla.render(body); }, teardown: () => Tavla.teardown() });
