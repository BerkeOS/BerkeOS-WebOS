
const Game2048 = {
    BEST_KEY: 'lite2_2048_best',
    size: 4,
    board: null,
    score: 0,
    won: false,
    over: false,
    _keyHandler: null,
    net: null,
    rnd: null,
    opp: null,
    _body: null,

    _lang: function () {
        return (typeof getCurrentLang === 'function' && getCurrentLang() === 'en') ? 'en' : 'tr';
    },
    _t: function (tr, en) { return this._lang() === 'en' ? en : tr; },

    newGame: function (seed) {
        this.rnd = (seed != null && window.GameP2P) ? GameP2P.rng(seed) : null;
        this.opp = seed != null ? { score: 0, over: false } : null;
        this.board = Array.from({ length: this.size }, () => Array(this.size).fill(0));
        this.score = 0;
        this.won = false;
        this.over = false;
        this.spawn();
        this.spawn();
        if (typeof Achievements !== 'undefined') Achievements.unlock('g2048_play');
    },

    emptyCells: function () {
        const cells = [];
        for (let r = 0; r < this.size; r++)
            for (let c = 0; c < this.size; c++)
                if (this.board[r][c] === 0) cells.push([r, c]);
        return cells;
    },

    spawn: function () {
        const cells = this.emptyCells();
        if (!cells.length) return;
        const rnd = this.rnd || Math.random;
        const [r, c] = cells[Math.floor(rnd() * cells.length)];
        this.board[r][c] = rnd() < 0.9 ? 2 : 4;
        this._lastSpawn = [r, c];
    },

    slideRow: function (row) {
        const tiles = row.filter(v => v !== 0);
        const out = [];
        let gained = 0;
        for (let i = 0; i < tiles.length; i++) {
            if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
                const merged = tiles[i] * 2;
                out.push(merged);
                gained += merged;
                i++;
            } else {
                out.push(tiles[i]);
            }
        }
        while (out.length < this.size) out.push(0);
        const moved = out.some((v, i) => v !== row[i]);
        return { row: out, gained, moved };
    },

    move: function (dir) {
        if (this.over) return false;
        const b = this.board;
        const n = this.size;
        let moved = false;
        let gainedTotal = 0;

        const getLines = () => {
            const lines = [];
            for (let i = 0; i < n; i++) {
                const line = [];
                for (let j = 0; j < n; j++) {
                    if (dir === 'left')  line.push([i, j]);
                    if (dir === 'right') line.push([i, n - 1 - j]);
                    if (dir === 'up')    line.push([j, i]);
                    if (dir === 'down')  line.push([n - 1 - j, i]);
                }
                lines.push(line);
            }
            return lines;
        };

        for (const line of getLines()) {
            const values = line.map(([r, c]) => b[r][c]);
            const res = this.slideRow(values);
            res.row.forEach((v, idx) => {
                const [r, c] = line[idx];
                b[r][c] = v;
            });
            if (res.moved) moved = true;
            gainedTotal += res.gained;
        }

        if (!moved) return false;
        this.score += gainedTotal;
        this.spawn();
        this._checkState();
        return true;
    },

    _checkState: function () {
        const n = this.size;
        const b = this.board;
        let max = 0;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) max = Math.max(max, b[r][c]);
        if (max >= 2048 && !this.won) {
            this.won = true;
            if (typeof Achievements !== 'undefined') Achievements.unlock('g2048_win');
        }
        if (this.emptyCells().length === 0) {
            let canMerge = false;
            for (let r = 0; r < n && !canMerge; r++)
                for (let c = 0; c < n; c++) {
                    const v = b[r][c];
                    if ((c + 1 < n && b[r][c + 1] === v) || (r + 1 < n && b[r + 1][c] === v)) { canMerge = true; break; }
                }
            if (!canMerge) this.over = true;
        }
        const best = LiteStore.get(this.BEST_KEY, 0) || 0;
        if (this.score > best) LiteStore.set(this.BEST_KEY, this.score);
        this._netSync();
    },

    _netSync: function () {
        if (this.net && this.net.online) this.net.send({ t: 's', score: this.score, over: !!this.over });
    },
    _result: function () {
        if (!this.opp || !this.over || !this.opp.over) return '';
        if (this.score > this.opp.score) return '🏆 ' + tl('l.connect4.you_won');
        if (this.score < this.opp.score) return '😿 ' + tl('l.game2048.opponent_won');
        return '🤝 ' + tl('l.connect4.draw');
    },
    finishNow: function () {
        if (!this.net || !this.net.online || this.over) return;
        this.over = true; this._netSync();
        if (this._body) this.render(this._body);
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
                this.net = GameP2P.attach('game2048', win, {
                    onStart: (info) => { this.newGame(info.seed); this._netSync(); if (this._body) this.render(this._body); },
                    onMsg: (m) => {
                        if (m.t !== 's' || !this.opp) return;
                        const sc = Number(m.score);
                        if (!Number.isFinite(sc) || sc < 0 || sc > 1e8) return;
                        this.opp.score = sc; this.opp.over = !!m.over;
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

    CSS: `<style>
.g48-root{position:absolute;inset:0;container-type:size;overflow:hidden;background:radial-gradient(ellipse at 50% 20%,#2a2f55 0%,#12152b 62%,#090b17 100%);color:#fff;font-family:system-ui,'Segoe UI',sans-serif;touch-action:none}
.g48-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.7em;padding:.7em;box-sizing:border-box;font-size:clamp(11px,2cqmin,17px);--bs:max(170px,min(92cqw,calc(100cqh - 13em),700px))}
.g48-top{width:var(--bs);display:flex;align-items:center;justify-content:space-between;gap:.6em}
.g48-logo{font-size:2.3em;font-weight:900;letter-spacing:-.02em;background:linear-gradient(135deg,#ffd54a,#ff7b5c);-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1}
.g48-sc{display:flex;gap:.5em}
.g48-box{min-width:4.6em;padding:.35em .8em;border-radius:.8em;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);text-align:center}
.g48-box small{display:block;font-size:.65em;letter-spacing:.08em;opacity:.65;font-weight:700}
.g48-box b{font-size:1.35em}
.g48-act{width:var(--bs);display:flex;gap:.5em;align-items:center;flex-wrap:wrap}
.g48-btn{padding:.5em 1.1em;border-radius:.8em;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;font:600 1em system-ui,sans-serif;cursor:pointer}
.g48-btn:hover{background:rgba(255,255,255,.16)}
.g48-btn.pri{background:linear-gradient(#ff9a52,#ff5a4a);border-color:rgba(255,255,255,.35)}
.g48-btn.onl{background:rgba(0,212,255,.14);border-color:rgba(0,212,255,.4);color:#7fe0ff}
.g48-net{flex:1;font-size:.85em;color:#7fe0ff;text-align:right;min-width:0}
.g48-board{position:relative;width:var(--bs);height:var(--bs);display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:calc(var(--bs) * .025);padding:calc(var(--bs) * .025);box-sizing:border-box;background:#2b3050;border-radius:calc(var(--bs) * .035);box-shadow:0 .6em 2em rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.06);flex:none}
.g48-t{display:flex;align-items:center;justify-content:center;border-radius:calc(var(--bs) * .025);font-weight:900;font-size:calc(var(--bs) * .105);color:#3b4466;background:rgba(255,255,255,.05);min-width:0}
.g48-t.n{box-shadow:0 .15em .4em rgba(0,0,0,.3),inset 0 .1em 0 rgba(255,255,255,.35)}
.g48-t.l4{font-size:calc(var(--bs) * .085)}.g48-t.l5{font-size:calc(var(--bs) * .07)}
.g48-t.pop{animation:g48pop .22s ease-out}
@keyframes g48pop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
.g48-t.v2{background:#e8ecff}.g48-t.v4{background:#d3dcfb}
.g48-t.v8{background:#ffb86b;color:#fff}.g48-t.v16{background:#ff9a52;color:#fff}.g48-t.v32{background:#ff7b5c;color:#fff}.g48-t.v64{background:#ff5a4a;color:#fff}
.g48-t.v128{background:#ffd966;color:#fff;box-shadow:0 0 1em rgba(255,217,102,.45)}.g48-t.v256{background:#ffcf40;color:#fff;box-shadow:0 0 1.1em rgba(255,207,64,.55)}
.g48-t.v512{background:#ffc41f;color:#fff;box-shadow:0 0 1.2em rgba(255,196,31,.6)}.g48-t.v1024{background:#ffb800;color:#fff;box-shadow:0 0 1.3em rgba(255,184,0,.65)}
.g48-t.v2048{background:linear-gradient(135deg,#ffe35a,#ffb300);color:#fff;box-shadow:0 0 1.6em rgba(255,214,0,.85)}
.g48-t.vbig{background:linear-gradient(135deg,#8a6cff,#5b3fd0);color:#fff;box-shadow:0 0 1.4em rgba(124,92,255,.7)}
.g48-ov{position:absolute;inset:0;border-radius:inherit;background:rgba(10,12,28,.74);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8em;text-align:center;font-weight:800;font-size:1.5em;padding:1em;backdrop-filter:blur(2px)}
.g48-msg{font-size:.9em;opacity:.85;min-height:1.3em;text-align:center}
</style>`,
    render: function (body) {
        this._body = body;
        const best = LiteStore.get(this.BEST_KEY, 0) || 0;
        const online = !!(this.net && this.net.online && this.opp);
        const oppTxt = online
            ? `${tl('l.chess.opponent')}: <b>${this.opp.score}</b>${this.opp.over ? ' · ' + tl('l.game2048.finished') : ''}`
            : (this.opp && this.opp.left ? tl('l.battleship.opponent_left') : (this.net && this.net.label() ? this.net.label() : ''));
        const sp = this._lastSpawn;
        let cells = '';
        for (let r = 0; r < this.size; r++) for (let c = 0; c < this.size; c++) {
            const v = this.board[r][c];
            const vc = v ? (v > 2048 ? 'vbig' : 'v' + v) : '';
            const len = String(v).length;
            cells += `<div class="g48-t${v ? ' n ' + vc : ''}${len === 4 ? ' l4' : len >= 5 ? ' l5' : ''}${v && sp && sp[0] === r && sp[1] === c ? ' pop' : ''}">${v || ''}</div>`;
        }
        const res = this._result();
        let ov = '';
        if (this.over) {
            const t = res ? res : (this.over && this.opp && online ? tl('l.game2048.done_opponent_is_still_playing') : tl('l.game2048.game_over'));
            ov = `<div class="g48-ov"><div>${t}</div><div style="font-size:.7em;opacity:.8">${tl('l.game2048.score_2')}: ${this.score}</div><button class="g48-btn pri g48-new">${tl('l.battleship.new_game')}</button></div>`;
        }
        let msg;
        if (this.over) msg = '';
        else if (this.won) msg = tl('l.game2048.2048_you_can_keep_going');
        else msg = tl('l.game2048.use_arrow_keys_wasd_or_swipe_to_slid');
        body.innerHTML = `${this.CSS}<div class="g48-root"><div class="g48-in">
            <div class="g48-top"><div class="g48-logo">2048</div>
                <div class="g48-sc"><div class="g48-box"><small>${tl('l.game2048.score')}</small><b>${this.score}</b></div><div class="g48-box"><small>${tl('l.game2048.best')}</small><b>${Math.max(best, this.score)}</b></div></div></div>
            <div class="g48-act"><button class="g48-btn pri g48-new">${tl('l.battleship.new_game')}</button>
                <button class="g48-btn onl g48-online">Online</button>
                ${online && !this.over ? `<button class="g48-btn g48-fin">${tl('l.game2048.finish')}</button>` : ''}
                <span class="g48-net">${oppTxt}</span></div>
            <div class="g48-board">${cells}${ov}</div>
            <div class="g48-msg">${msg}</div>
        </div></div>`;
        this._lastSpawn = null;
        body.querySelectorAll('.g48-new').forEach(b => { b.onclick = () => this.newOrRestart(body); });
        const ob = body.querySelector('.g48-online'); if (ob) ob.onclick = () => this.openOnline(body);
        const fb = body.querySelector('.g48-fin'); if (fb) fb.onclick = () => this.finishNow();
        const root = body.querySelector('.g48-root'); let sx = 0, sy = 0, down = false;
        root.onpointerdown = (e) => { if (e.target.closest('button')) return; down = true; sx = e.clientX; sy = e.clientY; };
        root.onpointerup = (e) => {
            if (!down) return; down = false;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            if (this.move(dir)) this.render(body);
        };
    },

    open: function (win) {
        const body = win.querySelector('.window-body');
        if (!body) return;
        this.teardown();
        this._body = body;
        body.style.padding = '0';
        body.tabIndex = 0;
        body.style.outline = 'none';
        this.newGame();
        this.render(body);

        const map = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
        this._keyHandler = (e) => {
            if (!document.body.contains(body)) { this.teardown(); return; }
            const dir = map[e.key] || map[(e.key || '').toLowerCase()];
            if (!dir) return;
            const tag = (document.activeElement && document.activeElement.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            e.preventDefault();
            if (this.move(dir)) this.render(body);
        };
        document.addEventListener('keydown', this._keyHandler);
        win.addEventListener('mousedown', () => body.focus());
        body.focus();
    },

    teardown: function () {
        if (this.net) { try { this.net.destroy(); } catch (e) {} this.net = null; }
        if (this.opp) this.opp = null;
        if (this._keyHandler) document.removeEventListener('keydown', this._keyHandler);
        this._keyHandler = null;
    }
};

function setup2048(win) { Game2048.open(win); }
function game2048Teardown() { Game2048.teardown(); }
