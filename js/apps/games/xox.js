const XOX = {
    LINES: [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]],
    b: Array(9).fill(''), turn: 'X', me: 'X', over: false, line: null, result: '',
    diff: 'hard', score: { me: 0, opp: 0, d: 0 },
    host: null, net: null, _timer: null, _aiBusy: false,

    reset: function (me) {
        this.b = Array(9).fill(''); this.turn = 'X'; this.over = false; this.line = null; this.result = '';
        this.me = me || 'X'; this._aiBusy = false; clearTimeout(this._timer);
    },
    online: function () { return !!(this.net && this.net.online); },
    other: function (p) { return p === 'X' ? 'O' : 'X'; },

    winnerOf: function (b) {
        for (const l of this.LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { p: b[l[0]], line: l };
        return b.every(Boolean) ? { p: 'D', line: null } : null;
    },

    place: function (i, p) {
        if (this.over || this.b[i] || this.turn !== p) return false;
        this.b[i] = p;
        const w = this.winnerOf(this.b);
        if (w) {
            this.over = true; this.line = w.line;
            if (w.p === 'D') { this.score.d++; this.result = 'D'; }
            else if (w.p === this.me) { this.score.me++; this.result = 'WIN'; try { if (!this.online() && window.Lite5) Lite5.games.reportWin('xox'); } catch (e) {  } }
            else { this.score.opp++; this.result = 'LOSE'; }
        } else this.turn = this.other(p);
        return true;
    },

    _minimax: function (b, p, ai, depth) {
        const w = this.winnerOf(b);
        if (w) return w.p === 'D' ? 0 : (w.p === ai ? 10 - depth : depth - 10);
        let best = p === ai ? -Infinity : Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i]) continue;
            b[i] = p;
            const s = this._minimax(b, this.other(p), ai, depth + 1);
            b[i] = '';
            best = p === ai ? Math.max(best, s) : Math.min(best, s);
        }
        return best;
    },
    aiPick: function () {
        const ai = this.other(this.me), free = [];
        for (let i = 0; i < 9; i++) if (!this.b[i]) free.push(i);
        if (!free.length) return -1;
        if (this.diff === 'easy' && Math.random() < 0.6) return free[Math.floor(Math.random() * free.length)];
        let bestS = -Infinity, bestI = [];
        for (const i of free) {
            this.b[i] = ai;
            const s = this._minimax(this.b, this.me, ai, 1);
            this.b[i] = '';
            if (s > bestS) { bestS = s; bestI = [i]; } else if (s === bestS) bestI.push(i);
        }
        return bestI[Math.floor(Math.random() * bestI.length)];
    },
    aiMove: function () {
        if (this.over || this.online() || this.turn === this.me) return;
        this._aiBusy = true;
        this._timer = setTimeout(() => {
            this._aiBusy = false;
            if (!this.host || this.over || this.online()) return;
            const i = this.aiPick();
            if (i >= 0) this.place(i, this.other(this.me));
            this.draw();
        }, 450);
    },

    click: function (i) {
        if (this.over || this.b[i] || this.turn !== this.me || this._aiBusy) return;
        if (!this.place(i, this.me)) return;
        if (this.online()) this.net.send({ t: 'm', i });
        this.draw();
        if (!this.online()) this.aiMove();
    },
    newRound: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(this.me === 'X' ? 'O' : 'X');
        this.draw(); this.aiMove();
    },
    resetAll: function () {
        if (this.online()) return;
        this.score = { me: 0, opp: 0, d: 0 }; this.reset('X'); this.draw();
    },
    openOnline: function () {
        const body = this.host; if (!body) return;
        const win = body.closest('.window') || body;
        const go = () => {
            if (!this.net || this.net._gone || this.net.container !== win) {
                if (this.net) { try { this.net.destroy(); } catch (e) {} }
                this.net = GameP2P.attach('xox', win, {
                    onStart: (info) => {
                        const iAmHost = info.role === 'host', evenSeed = info.seed % 2 === 0;
                        this.reset(iAmHost === evenSeed ? 'X' : 'O');
                        this.draw();
                    },
                    onMsg: (m) => {
                        if (m.t !== 'm') return;
                        const i = m.i;
                        if (!Number.isInteger(i) || i < 0 || i > 8) return;
                        this.place(i, this.other(this.me));
                        this.draw();
                    },
                    onEnd: () => { this.over = true; this.result = 'LEFT'; clearTimeout(this._timer); this.draw(); },
                    onState: () => this.draw()
                });
            }
            this.net.open();
        };
        if (window.GameP2P) go();
        else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => {});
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
        if (this.turn === this.me) return tl('l.chess.your_turn') + ' (' + this.me + ')';
        return on ? tl('l.chess.opponent_s_turn') : '🧠 ' + tl('l.connect4.berkeai_is_thinking');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), btn = 'padding:6px 12px;border:0;border-radius:8px;cursor:pointer;background:rgba(255,255,255,.12);color:#fff;font:600 12.5px system-ui;';
        const label = this.net && this.net.label();
        const cells = this.b.map((v, i) => {
            const win = this.line && this.line.includes(i);
            return `<button data-i="${i}" style="aspect-ratio:1;border:0;border-radius:14px;cursor:${v || this.over ? 'default' : 'pointer'};font:800 clamp(34px,9vw,64px) system-ui;background:${win ? 'rgba(0,212,255,.35)' : 'rgba(255,255,255,.08)'};color:${v === 'X' ? '#00D4FF' : '#ff7ab8'};">${v}</button>`;
        }).join('');
        box.innerHTML = `<div style="height:100%;overflow:auto;box-sizing:border-box;padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px;color:#fff;font:13px system-ui,sans-serif;background:#0d1020;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;">
                <b style="font-size:18px;">XOX</b>
                <button class="x-new" style="${btn}">🔄 ${tl('l.connect4.new_round')}</button>
                <button class="x-online" style="${btn}background:rgba(0,212,255,.18);color:#7fe0ff;">🌐 Online</button>
                ${on ? '' : `<select class="x-diff" style="${btn}"><option value="easy" ${this.diff === 'easy' ? 'selected' : ''}>${tl('l.connect4.easy')}</option><option value="hard" ${this.diff === 'hard' ? 'selected' : ''}>${tl('l.connect4.hard')}</option></select>`}
            </div>
            <div style="min-height:18px;font-weight:600;">${this.status()}</div>
            ${label ? `<div style="color:#7fe0ff;font-size:11.5px;margin-top:-6px;">${label}</div>` : ''}
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:320px;">${cells}</div>
            <div style="opacity:.8;font-size:12.5px;">${tl('l.chess.you')} <b>${this.score.me}</b> · ${tl('l.connect4.draws')} <b>${this.score.d}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b></div>
        </div>`;
        box.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => this.click(+b.dataset.i));
        box.querySelector('.x-new').onclick = () => this.newRound();
        box.querySelector('.x-online').onclick = () => this.openOnline();
        const sel = box.querySelector('.x-diff'); if (sel) sel.onchange = () => { this.diff = sel.value; };
    },
    render: function (body) {
        this.host = body; clearTimeout(this._timer);
        this.score = { me: 0, opp: 0, d: 0 }; this.reset('X');
        this.draw();
    },
    teardown: function () {
        clearTimeout(this._timer);
        if (this.net) { try { this.net.destroy(); } catch (e) {} this.net = null; }
        this.host = null;
    }
};
LiteApps.register('xox', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; XOX.render(body); }, teardown: () => XOX.teardown() });
