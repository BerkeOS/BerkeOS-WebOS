
const Minesweeper = {
    size: 9,
    mineCount: 10,
    grid: null,
    started: false,
    over: false,
    won: false,
    flagsLeft: 10,
    net: null,
    rnd: null,
    opp: null,
    me: null,
    _body: null,

    _lang: function () {
        return (typeof getCurrentLang === 'function' && getCurrentLang() === 'en') ? 'en' : 'tr';
    },
    _t: function (tr, en) { return this._lang() === 'en' ? en : tr; },

    newGame: function (seed) {
        this.rnd = (seed != null && window.GameP2P) ? GameP2P.rng(seed) : null;
        this.opp = seed != null ? { opened: 0, done: null, time: 0 } : null;
        this.me = { done: null, time: 0 };
        this._lostRace = false; this._tEnd = 0; this._flagMode = false;
        this.grid = Array.from({ length: this.size }, () =>
            Array.from({ length: this.size }, () => ({ mine: false, adj: 0, open: false, flag: false })));
        this.started = false;
        this.over = false;
        this.won = false;
        this.flagsLeft = this.mineCount;
        if (seed != null) {
            const mid = Math.floor(this.size / 2);
            this._placeMines(mid, mid);
            this.started = true;
            this._t0 = Date.now();
            this._online = true;
            this.reveal(mid, mid);
            this._netSync();
        } else this._online = false;
    },

    _openedCount: function () {
        let n = 0;
        for (let r = 0; r < this.size; r++) for (let c = 0; c < this.size; c++) { const x = this.grid[r][c]; if (x.open && !x.mine) n++; }
        return n;
    },
    _netSync: function () {
        if (!this._online || !this.net || !this.net.online) return;
        const done = this.won ? 'won' : (this.over ? 'lost' : null);
        if (done && !this.me.done) { this.me.done = done; this.me.time = Math.max(1, Math.round((Date.now() - this._t0) / 1000)); }
        this.net.send({ t: 'p', opened: this._openedCount(), done: this.me.done, time: this.me.time });
    },
    _result: function () {
        if (!this._online || !this.opp || !this.me.done || !this.opp.done) return '';
        const a = this.me, b = this.opp;
        if (a.done !== b.done) return a.done === 'won' ? 'WIN' : 'LOSE';
        if (a.done === 'won') return a.time < b.time ? 'WIN' : (a.time > b.time ? 'LOSE' : 'DRAW');
        const mo = this._openedCount();
        return mo > b.opened ? 'WIN' : (mo < b.opened ? 'LOSE' : 'DRAW');
    },
    newOrRestart: function (body) {
        if (this.net && this.net.online) { this.net.restart(); return; }
        this.newGame(); this.render(body);
    },
    openOnline: function (body) {
        const win = body.closest('.window') || body;
        const go = () => {
            if (!this.net || this.net._gone || this.net.container !== win) {
                if (this.net) { try { this.net.destroy(); } catch (e) {} }
                this.net = GameP2P.attach('minesweeper', win, {
                    onStart: (info) => { this.newGame(info.seed); if (this._body) this.render(this._body); },
                    onMsg: (m) => {
                        if (m.t !== 'p' || !this.opp) return;
                        const op = Number(m.opened);
                        if (!Number.isFinite(op) || op < 0 || op > this.size * this.size) return;
                        this.opp.opened = op;
                        this.opp.time = Math.max(0, Math.min(1e6, Number(m.time) || 0));
                        if ((m.done === 'won' || m.done === 'lost') && !this.opp.done) {
                            this.opp.done = m.done;
                            if (m.done === 'won' && !this.me.done && !this.over) {
                                this.over = true; this.me.done = 'lost';
                                this.me.time = Math.max(1, Math.round((Date.now() - this._t0) / 1000));
                                this._lostRace = true;
                                this._revealAll();
                                this._netSync();
                            }
                        }
                        if (this._body) this.render(this._body);
                    },
                    onEnd: () => { if (this.opp) this.opp.left = true; if (this._body) this.render(this._body); },
                    onState: () => { if (this._body) this.render(this._body); }
                });
            }
            this.net.open();
        };
        if (window.GameP2P) go();
        else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => {});
    },

    inBounds: function (r, c) { return r >= 0 && r < this.size && c >= 0 && c < this.size; },

    neighbors: function (r, c) {
        const out = [];
        for (let dr = -1; dr <= 1; dr++)
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                if (this.inBounds(r + dr, c + dc)) out.push([r + dr, c + dc]);
            }
        return out;
    },

    _placeMines: function (safeR, safeC) {
        let placed = 0;
        while (placed < this.mineCount) {
            const rnd = this.rnd || Math.random;
            const r = Math.floor(rnd() * this.size);
            const c = Math.floor(rnd() * this.size);
            if (this.grid[r][c].mine) continue;
            if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
            this.grid[r][c].mine = true;
            placed++;
        }
        this._computeAdj();
    },

    _computeAdj: function () {
        for (let r = 0; r < this.size; r++)
            for (let c = 0; c < this.size; c++) {
                this.grid[r][c].adj = this.neighbors(r, c).filter(([nr, nc]) => this.grid[nr][nc].mine).length;
            }
    },

    reveal: function (r, c) {
        if (this.over || !this.inBounds(r, c)) return false;
        const cell = this.grid[r][c];
        if (cell.open || cell.flag) return false;

        if (!this.started) {
            this._placeMines(r, c);
            this.started = true;
            this._t0 = Date.now();
        }

        cell.open = true;
        if (cell.mine) {
            this.over = true;
            this._revealAll();
            return true;
        }

        if (cell.adj === 0) {
            const stack = [[r, c]];
            while (stack.length) {
                const [cr, cc] = stack.pop();
                this.neighbors(cr, cc).forEach(([nr, nc]) => {
                    const n = this.grid[nr][nc];
                    if (n.open || n.flag || n.mine) return;
                    n.open = true;
                    if (n.adj === 0) stack.push([nr, nc]);
                });
            }
        }
        this._checkWin();
        return true;
    },

    toggleFlag: function (r, c) {
        if (this.over || !this.inBounds(r, c)) return false;
        const cell = this.grid[r][c];
        if (cell.open) return false;
        if (!cell.flag && this.flagsLeft === 0) return false;
        cell.flag = !cell.flag;
        this.flagsLeft += cell.flag ? -1 : 1;
        return true;
    },

    _revealAll: function () {
        for (let r = 0; r < this.size; r++)
            for (let c = 0; c < this.size; c++) this.grid[r][c].open = true;
    },

    _checkWin: function () {
        for (let r = 0; r < this.size; r++)
            for (let c = 0; c < this.size; c++) {
                const cell = this.grid[r][c];
                if (!cell.mine && !cell.open) return false;
            }
        this.won = true;
        this.over = true;
        try {
            if (window.Lite5) {
                Lite5.games.reportWin('minesweeper');
                if (this._t0 && this.size === 9 && this.mineCount === 10) Lite5.games.reportScore('minesweeper', Math.max(1, Math.round((Date.now() - this._t0) / 1000)), { lower: true });
            }
        } catch (e) {  }
        for (let r = 0; r < this.size; r++)
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c].mine) this.grid[r][c].flag = true;
            }
        return true;
    },

    CSS: `<style>
.ms-root{position:absolute;inset:0;container-type:size;overflow:hidden;background:radial-gradient(ellipse at 50% 15%,#23305a 0%,#10162e 60%,#070a15 100%);color:#fff;font-family:system-ui,'Segoe UI',sans-serif}
.ms-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.65em;padding:.7em;box-sizing:border-box;font-size:clamp(11px,2cqmin,17px);--bs:max(180px,min(92cqw,calc(100cqh - 12.5em),680px))}
.ms-top{width:var(--bs);display:flex;align-items:center;justify-content:space-between;gap:.6em;padding:.45em .7em;box-sizing:border-box;border-radius:1em;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)}
.ms-led{min-width:3.2em;text-align:center;padding:.2em .5em;border-radius:.5em;background:#05070f;color:#ff4d4d;font:800 1.5em ui-monospace,Consolas,monospace;letter-spacing:.06em;text-shadow:0 0 .5em rgba(255,60,60,.7)}
.ms-face{width:2.9em;height:2.9em;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(#ffe066,#ffb300);box-shadow:0 .15em .4em rgba(0,0,0,.45),inset 0 .1em 0 rgba(255,255,255,.5);display:flex;align-items:center;justify-content:center;padding:0}
.ms-face:hover{filter:brightness(1.1)}.ms-face:active{transform:scale(.94)}
.ms-face svg{width:78%;height:78%}
.ms-act{width:var(--bs);display:flex;gap:.5em;align-items:center;flex-wrap:wrap}
.ms-btn{padding:.42em 1em;border-radius:.8em;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;font:600 1em system-ui,sans-serif;cursor:pointer}
.ms-btn:hover{background:rgba(255,255,255,.16)}
.ms-btn.onl{background:rgba(0,212,255,.14);border-color:rgba(0,212,255,.4);color:#7fe0ff}
.ms-btn.on{background:linear-gradient(#ff7a7a,#e03a3a);border-color:rgba(255,255,255,.5)}
.ms-net{flex:1;font-size:.85em;color:#7fe0ff;text-align:right;min-width:0}
.ms-board{width:var(--bs);height:var(--bs);display:grid;gap:max(1px,calc(var(--bs) * .006));padding:calc(var(--bs) * .015);box-sizing:border-box;background:#0a0e1d;border-radius:.8em;box-shadow:0 .6em 2em rgba(0,0,0,.55),0 0 0 .2em #232c52;flex:none}
.ms-c{display:flex;align-items:center;justify-content:center;border-radius:calc(var(--bs) * .012);font-weight:900;font-size:calc(var(--bs) / var(--n) * .56);cursor:pointer;user-select:none;min-width:0;min-height:0;line-height:1}
.ms-c.cl{background:linear-gradient(145deg,#5b6da3,#3c4a7a);box-shadow:inset 0 .12em 0 rgba(255,255,255,.28),inset 0 -.12em 0 rgba(0,0,0,.25)}
.ms-c.cl:hover{filter:brightness(1.18)}
.ms-c.op{background:#171d36;cursor:default;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04)}
.ms-c.op.ch{cursor:pointer}
.ms-c.bm{background:#e03a3a}
.ms-c svg{width:62%;height:62%}
.ms-n1{color:#4da3ff}.ms-n2{color:#4ddb7a}.ms-n3{color:#ff6b6b}.ms-n4{color:#b57cff}.ms-n5{color:#ff9a4d}.ms-n6{color:#3fe0d0}.ms-n7{color:#fff}.ms-n8{color:#aab}
.ms-msg{font-size:.9em;opacity:.9;min-height:1.3em;text-align:center}
</style>`,
    FACES: {
        ok: '<svg viewBox="0 0 24 24"><circle cx="9" cy="10" r="1.5" fill="#3a2a00"/><circle cx="15" cy="10" r="1.5" fill="#3a2a00"/><path d="M7.5 14.5c1 2 2.5 3 4.5 3s3.5-1 4.5-3" fill="none" stroke="#3a2a00" stroke-width="1.8" stroke-linecap="round"/></svg>',
        dead: '<svg viewBox="0 0 24 24"><path d="M7.5 8.5l3 3m0-3l-3 3M13.5 8.5l3 3m0-3l-3 3" stroke="#3a2a00" stroke-width="1.8" stroke-linecap="round"/><path d="M8 17c1-1.6 2.3-2.2 4-2.2s3 .6 4 2.2" fill="none" stroke="#3a2a00" stroke-width="1.8" stroke-linecap="round"/></svg>',
        win: '<svg viewBox="0 0 24 24"><rect x="5" y="8.5" width="6" height="3.6" rx="1.6" fill="#3a2a00"/><rect x="13" y="8.5" width="6" height="3.6" rx="1.6" fill="#3a2a00"/><path d="M11 10h2" stroke="#3a2a00" stroke-width="1.4"/><path d="M7.5 14.5c1 2 2.5 3 4.5 3s3.5-1 4.5-3" fill="none" stroke="#3a2a00" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    FLAG: '<svg viewBox="0 0 24 24"><path d="M7 3v18" stroke="#e8e8f0" stroke-width="2" stroke-linecap="round"/><path d="M7 4l11 4.5L7 13z" fill="#ff4d4d"/></svg>',
    BOMB: '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="6.5" fill="#1a1a22" stroke="#9aa" stroke-width="1"/><path d="M15 8.5l2.5-2.5M17.5 4v2M19.5 6h-2" stroke="#ffb84d" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="12" r="1.6" fill="#fff" opacity=".7"/></svg>',
    _timeStr: function () {
        if (!this.started || !this._t0) return '000';
        const end = this.over && this._tEnd ? this._tEnd : Date.now();
        return String(Math.min(999, Math.floor((end - this._t0) / 1000))).padStart(3, '0');
    },
    _startTicker: function (body) {
        if (this._tick) clearInterval(this._tick);
        this._tick = setInterval(() => {
            if (!body.isConnected) { clearInterval(this._tick); this._tick = null; return; }
            const el = body.querySelector('.ms-time'); if (el) el.textContent = this._timeStr();
            if (this.over) { clearInterval(this._tick); this._tick = null; }
        }, 500);
    },
    chord: function (r, c) {
        const cell = this.grid[r][c];
        if (!cell.open || !cell.adj || this.over) return false;
        const nb = this.neighbors(r, c);
        if (nb.filter(([a, b]) => this.grid[a][b].flag).length !== cell.adj) return false;
        let did = false;
        nb.forEach(([a, b]) => { if (!this.grid[a][b].flag && !this.grid[a][b].open && this.reveal(a, b)) did = true; });
        return did;
    },
    render: function (body) {
        this._body = body;
        if (this.over && !this._tEnd) this._tEnd = Date.now();
        if (!this.over) this._tEnd = 0;
        const online = !!(this.net && this.net.online && this.opp);
        const oppTxt = online
            ? `${tl('l.chess.opponent')}: <b>${this.opp.opened}</b> ${tl('l.minesweeper.cells')}${this.opp.done ? ' · ' + (this.opp.done === 'won' ? this.opp.time + ' ' + tl('l.airdrop.s') : tl('l.minesweeper.boom')) : ''}`
            : (this.opp && this.opp.left ? tl('l.battleship.opponent_left') : (this.net && this.net.label() ? this.net.label() : ''));
        let cells = '';
        for (let r = 0; r < this.size; r++) for (let c = 0; c < this.size; c++) {
            const x = this.grid[r][c];
            let cls = 'ms-c ', inner = '';
            if (x.open) {
                cls += 'op' + (x.mine ? '' : x.adj ? ' ch' : '');
                if (x.mine) { inner = this.BOMB; if (this.over && !this.won) cls += ' bm'; }
                else if (x.adj) { inner = x.adj; cls += ' ms-n' + x.adj; }
            } else {
                cls += 'cl';
                if (x.flag) inner = this.FLAG;
            }
            cells += `<div class="${cls}" data-r="${r}" data-c="${c}">${inner}</div>`;
        }
        const res = this._result();
        const T = {
            WIN: tl('l.minesweeper.you_won_the_race'),
            LOSE: tl('l.game2048.opponent_won'),
            DRAW: tl('l.connect4.draw')
        };
        let msg;
        if (res) msg = T[res];
        else if (this._lostRace) msg = tl('l.minesweeper.opponent_cleared_the_board_first');
        else if (this._online && this.me && this.me.done && online) msg = tl('l.minesweeper.done_opponent_is_still_playing');
        else if (this.won) msg = tl('l.connect4.you_won');
        else if (this.over) msg = tl('l.minesweeper.you_hit_a_mine');
        else msg = tl('l.minesweeper.left_click_open_right_click_flag_cli');
        const face = this.won ? this.FACES.win : this.over ? this.FACES.dead : this.FACES.ok;
        body.innerHTML = `${this.CSS}<div class="ms-root"><div class="ms-in">
            <div class="ms-top"><div class="ms-led">${String(Math.max(0, this.flagsLeft)).padStart(3, '0')}</div>
                <button class="ms-face" title="${tl('l.battleship.new_game')}">${face}</button>
                <div class="ms-led ms-time">${this._timeStr()}</div></div>
            <div class="ms-act"><button class="ms-btn onl ms-online">Online</button>
                <button class="ms-btn ms-flagmode${this._flagMode ? ' on' : ''}">${tl('l.minesweeper.flag_mode')}</button>
                <span class="ms-net">${oppTxt}</span></div>
            <div class="ms-board" style="grid-template-columns:repeat(${this.size},1fr);grid-template-rows:repeat(${this.size},1fr);--n:${this.size}">${cells}</div>
            <div class="ms-msg">${msg}</div>
        </div></div>`;
        const fc = body.querySelector('.ms-face'); fc.onclick = () => this.newOrRestart(body);
        body.querySelector('.ms-online').onclick = () => this.openOnline(body);
        body.querySelector('.ms-flagmode').onclick = () => { this._flagMode = !this._flagMode; this.render(body); };
        body.querySelectorAll('.ms-c').forEach(el => {
            const r = +el.dataset.r, c = +el.dataset.c;
            el.onclick = () => {
                const x = this.grid[r][c];
                if (this._flagMode && !x.open) { if (this.toggleFlag(r, c)) this.render(body); return; }
                const changed = x.open ? this.chord(r, c) : this.reveal(r, c);
                if (changed) { this._netSync(); this.render(body); }
            };
            el.oncontextmenu = (e) => { e.preventDefault(); if (this.toggleFlag(r, c)) this.render(body); };
        });
        if (this.started && !this.over) this._startTicker(body);
    },

    open: function (win) {
        const body = win.querySelector('.window-body');
        if (!body) return;
        body.style.padding = '0';
        this._body = body;
        this._lostRace = false;
        this.newGame();
        this.render(body);
    }
};

function setupMinesweeper(win) { Minesweeper.open(win); }
