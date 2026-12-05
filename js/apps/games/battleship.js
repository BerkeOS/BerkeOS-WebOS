const Battleship = {
    N: 10,
    FLEET: [5, 4, 3, 3, 2],
    host: null, net: null, _timer: null,
    phase: 'place',
    ships: [],
    grid: null,
    shotsIn: null,
    marks: null,
    enemy: null,
    orient: 'h', placing: 0, turn: 'me', msg: '', result: '', oppReady: false, myReady: false, revealed: null,
    aiState: { targets: [], tried: null },

    emptyGrid: function (v) { return Array.from({ length: this.N }, () => Array(this.N).fill(v)); },
    online: function () { return !!(this.net && this.net.online); },
    shipName: function (len, idx) {
        const names = [
            tl('l.battleship.carrier'), tl('l.battleship.battleship'),
            tl('l.battleship.cruiser'), tl('l.battleship.submarine'), tl('l.battleship.destroyer')
        ];
        return names[idx != null ? idx : this.FLEET.indexOf(len)] || '';
    },

    reset: function () {
        clearTimeout(this._timer);
        this.phase = 'place'; this.ships = []; this.grid = this.emptyGrid(-1); this.shotsIn = this.emptyGrid(0); this.marks = this.emptyGrid(0);
        this.enemy = null; this.placing = 0; this.turn = 'me'; this.msg = ''; this.result = ''; this.oppReady = false; this.myReady = false; this.revealed = null;
        this.aiState = { targets: [], tried: this.emptyGrid(false) };
    },

    canPlace: function (grid, len, r, c, orient) {
        for (let k = 0; k < len; k++) {
            const rr = orient === 'h' ? r : r + k, cc = orient === 'h' ? c + k : c;
            if (rr < 0 || cc < 0 || rr >= this.N || cc >= this.N || grid[rr][cc] !== -1) return false;
        }
        return true;
    },
    putShip: function (grid, ships, len, r, c, orient) {
        const idx = ships.length, cells = [];
        for (let k = 0; k < len; k++) { const rr = orient === 'h' ? r : r + k, cc = orient === 'h' ? c + k : c; grid[rr][cc] = idx; cells.push([rr, cc]); }
        ships.push({ len, cells, hits: 0 });
    },
    randomFleet: function () {
        const grid = this.emptyGrid(-1), ships = [];
        for (const len of this.FLEET) {
            for (let tries = 0; tries < 500; tries++) {
                const o = Math.random() < 0.5 ? 'h' : 'v', r = Math.floor(Math.random() * this.N), c = Math.floor(Math.random() * this.N);
                if (this.canPlace(grid, len, r, c, o)) { this.putShip(grid, ships, len, r, c, o); break; }
            }
        }
        return { grid, ships };
    },
    placeRandom: function () {
        const f = this.randomFleet(); this.grid = f.grid; this.ships = f.ships; this.placing = this.FLEET.length; this.draw();
    },
    clearPlacement: function () { this.grid = this.emptyGrid(-1); this.ships = []; this.placing = 0; this.draw(); },
    clickPlace: function (r, c) {
        if (this.phase !== 'place' || this.placing >= this.FLEET.length) return;
        const len = this.FLEET[this.placing];
        if (!this.canPlace(this.grid, len, r, c, this.orient)) return;
        this.putShip(this.grid, this.ships, len, r, c, this.orient); this.placing++; this.draw();
    },
    ready: function () {
        if (this.phase !== 'place' || this.ships.length !== this.FLEET.length) return;
        this.myReady = true;
        if (this.online()) {
            this.net.send({ t: 'ready' });
            if (this.oppReady) this._startPlay(); else this.phase = 'wait';
        } else {
            const f = this.randomFleet(); this.enemy = f;
            this.phase = 'play'; this.turn = 'me';
        }
        this.draw();
    },
    _startPlay: function () {
        this.phase = 'play';
        const iAmHost = this.net.role === 'host';
        this.turn = ((this._seed % 2 === 0) === iAmHost) ? 'me' : 'opp';
    },

    resolve: function (grid, ships, shots, r, c) {
        const idx = grid[r][c];
        if (idx < 0) { shots[r][c] = 1; return { hit: false }; }
        shots[r][c] = 2; const s = ships[idx]; s.hits++;
        const sunk = s.hits >= s.len;
        return { hit: true, sunk: sunk ? { idx, len: s.len, cells: s.cells } : null, lost: sunk && ships.every(x => x.hits >= x.len) };
    },
    applyResult: function (r, c, res) {
        if (!res.hit) { this.marks[r][c] = 1; return; }
        this.marks[r][c] = 2;
        if (res.sunk) res.sunk.cells.forEach(([rr, cc]) => { this.marks[rr][cc] = 3; });
    },

    fire: function (r, c) {
        if (this.phase !== 'play' || this.turn !== 'me' || this.marks[r][c] || this._waitRes) return;
        if (this.online()) {
            this._waitRes = true; this._pending = [r, c];
            this.net.send({ t: 'shot', r, c });
            this.msg = ''; this.draw();
            return;
        }
        const res = this.resolve(this.enemy.grid, this.enemy.ships, this.enemy.shots || (this.enemy.shots = this.emptyGrid(0)), r, c);
        this.applyResult(r, c, res);
        this.msg = res.hit ? (res.sunk ? '💥 ' + tl('l.battleship.sunk_2') + this.shipName(res.sunk.len, res.sunk.idx) : '🎯 ' + tl('l.battleship.hit')) : '🌊 ' + tl('l.battleship.miss');
        if (res.lost) { this.phase = 'over'; this.result = 'WIN'; try { if (window.Lite5) Lite5.games.reportWin('battleship'); } catch (e) {  } this.draw(); return; }
        this.turn = 'opp'; this.draw();
        this._timer = setTimeout(() => this.aiShoot(), 650);
    },

    aiShoot: function () {
        if (!this.host || this.phase !== 'play' || this.online()) return;
        const st = this.aiState; let r, c;
        while (st.targets.length) {
            const t = st.targets.shift();
            if (!st.tried[t[0]][t[1]]) { r = t[0]; c = t[1]; break; }
        }
        if (r == null) {
            const opts = [];
            for (let i = 0; i < this.N; i++) for (let j = 0; j < this.N; j++) if (!st.tried[i][j] && (i + j) % 2 === 0) opts.push([i, j]);
            if (!opts.length) for (let i = 0; i < this.N; i++) for (let j = 0; j < this.N; j++) if (!st.tried[i][j]) opts.push([i, j]);
            [r, c] = opts[Math.floor(Math.random() * opts.length)];
        }
        st.tried[r][c] = true;
        const res = this.resolve(this.grid, this.ships, this.shotsIn, r, c);
        if (res.hit && !res.sunk) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr >= 0 && nc >= 0 && nr < this.N && nc < this.N && !st.tried[nr][nc]) st.targets.push([nr, nc]); });
        if (res.sunk) st.targets = [];
        if (res.lost) { this.phase = 'over'; this.result = 'LOSE'; this.revealed = this.enemy.ships.map(s => s.cells); this.draw(); return; }
        this.turn = 'me'; this.draw();
    },

    onMsg: function (m) {
        if (m.t === 'ready') { this.oppReady = true; if (this.phase === 'wait') { this._startPlay(); this.draw(); } else this.draw(); return; }
        if (m.t === 'shot' && this.phase === 'play' && this.turn === 'opp') {
            const r = m.r, c = m.c;
            if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r >= this.N || c >= this.N || this.shotsIn[r][c]) return;
            const res = this.resolve(this.grid, this.ships, this.shotsIn, r, c);
            this.net.send({ t: 'res', r, c, hit: res.hit, sunk: res.sunk, lost: !!res.lost });
            if (res.lost) {
                this.phase = 'over'; this.result = 'LOSE';
                this.net.send({ t: 'fleet', ships: this.ships.map(s => s.cells) });
            } else this.turn = 'me';
            this.draw(); return;
        }
        if (m.t === 'res' && this._waitRes && this._pending && this._pending[0] === m.r && this._pending[1] === m.c) {
            this._waitRes = false; this._pending = null;
            let sunk = null;
            if (m.hit && m.sunk && Array.isArray(m.sunk.cells) && m.sunk.cells.length <= 5 && m.sunk.cells.every(p => Array.isArray(p) && Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0] >= 0 && p[1] >= 0 && p[0] < this.N && p[1] < this.N))
                sunk = { idx: Number.isInteger(m.sunk.idx) ? m.sunk.idx : null, len: m.sunk.len, cells: m.sunk.cells };
            this.applyResult(m.r, m.c, { hit: !!m.hit, sunk });
            this.msg = m.hit ? (sunk ? '💥 ' + tl('l.battleship.sunk') : '🎯 ' + tl('l.battleship.hit')) : '🌊 ' + tl('l.battleship.miss');
            if (m.lost) { this.phase = 'over'; this.result = 'WIN'; } else this.turn = 'opp';
            this.draw(); return;
        }
        if (m.t === 'fleet' && this.phase === 'over' && Array.isArray(m.ships) && m.ships.length <= 5) {
            this.revealed = m.ships.filter(Array.isArray).map(s => s.filter(p => Array.isArray(p) && Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0] >= 0 && p[1] >= 0 && p[0] < this.N && p[1] < this.N).slice(0, 5));
            this.draw();
        }
    },
    newGame: function () {
        if (this.online()) { this.net.restart(); return; }
        this.reset(); this.draw();
    },
    openOnline: function () {
        const body = this.host; if (!body) return;
        const win = body.closest('.window') || body;
        const go = () => {
            if (!this.net || this.net._gone || this.net.container !== win) {
                if (this.net) { try { this.net.destroy(); } catch (e) {} }
                this.net = GameP2P.attach('battleship', win, {
                    onStart: (info) => { this.reset(); this._seed = info.seed; this._waitRes = false; this._pending = null; this.draw(); },
                    onMsg: (m) => this.onMsg(m),
                    onEnd: () => {
                        if (this.phase !== 'over') { this.phase = 'over'; this.result = 'LEFT'; }
                        this._waitRes = false; this.draw();
                    },
                    onState: () => this.draw()
                });
            }
            this.net.open();
        };
        if (window.GameP2P) go();
        else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => {});
    },

    cell: function (kind, r, c) {
        const base = 'width:var(--bs);height:var(--bs);box-sizing:border-box;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:calc(var(--bs)*.55);';
        if (kind === 'mine') {
            const idx = this.grid[r][c], shot = this.shotsIn[r][c];
            let bg = idx >= 0 ? '#4f7cac' : 'rgba(255,255,255,.06)', txt = '';
            if (shot === 2) { bg = '#c0392b'; txt = '💥'; } else if (shot === 1) txt = '•';
            return `<div style="${base}background:${bg};color:#9ad;">${txt}</div>`;
        }
        const m = this.marks[r][c];
        let bg = 'rgba(255,255,255,.07)', txt = '', cur = 'default';
        if (m === 1) { txt = '•'; bg = 'rgba(80,140,255,.15)'; } else if (m === 2) { txt = '💥'; bg = '#a93226'; } else if (m === 3) { txt = '☠'; bg = '#5b1d17'; }
        else if (this.revealed && this.revealed.some(s => s.some(p => p[0] === r && p[1] === c))) bg = 'rgba(255,200,80,.35)';
        else if (this.phase === 'play' && this.turn === 'me' && !this._waitRes) cur = 'crosshair';
        return `<div data-r="${r}" data-c="${c}" class="bs-e" style="${base}background:${bg};cursor:${cur};color:#cfe;">${txt}</div>`;
    },
    board: function (kind) {
        let h = `<div style="display:grid;grid-template-columns:repeat(${this.N},var(--bs));gap:2px;background:rgba(255,255,255,.04);padding:4px;border-radius:8px;">`;
        for (let r = 0; r < this.N; r++) for (let c = 0; c < this.N; c++) h += (kind === 'place') ? this.placeCell(r, c) : this.cell(kind, r, c);
        return h + '</div>';
    },
    placeCell: function (r, c) {
        const idx = this.grid[r][c];
        return `<div data-pr="${r}" data-pc="${c}" class="bs-p" style="width:var(--bs);height:var(--bs);box-sizing:border-box;border-radius:4px;cursor:pointer;background:${idx >= 0 ? '#4f7cac' : 'rgba(255,255,255,.07)'};"></div>`;
    },
    status: function () {
        if (this.phase === 'place') return tl('l.battleship.place_your_fleet');
        if (this.phase === 'wait') return '⏳ ' + tl('l.battleship.waiting_for_opponent');
        if (this.phase === 'over') return ({
            WIN: '🏆 ' + tl('l.battleship.you_won_enemy_fleet_sunk'),
            LOSE: '😿 ' + tl('l.battleship.you_lost_your_fleet_is_sunk'),
            LEFT: '🔌 ' + tl('l.battleship.opponent_left')
        })[this.result] || '';
        if (this.turn === 'me') return '🎯 ' + tl('l.battleship.your_turn_fire_at_enemy_waters');
        return this.online() ? tl('l.battleship.opponent_is_aiming') : '🧠 ' + tl('l.battleship.berkeai_is_aiming');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const btn = 'padding:6px 12px;border:0;border-radius:8px;cursor:pointer;background:rgba(255,255,255,.12);color:#fff;font:600 12.5px system-ui;';
        const label = this.net && this.net.label();
        let main = '';
        if (this.phase === 'place' || this.phase === 'wait') {
            const next = this.placing < this.FLEET.length ? `${this.shipName(this.FLEET[this.placing], this.placing)} (${this.FLEET[this.placing]})` : '';
            main = `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                ${this.phase === 'place' ? `<button class="bs-rot" style="${btn}">🔄 ${tl('l.battleship.rotate')}: ${this.orient === 'h' ? '→' : '↓'}</button>
                <button class="bs-rand" style="${btn}">🎲 ${tl('l.battleship.random')}</button>
                <button class="bs-clear" style="${btn}">↩ ${tl('l.berkestudio.reset')}</button>
                <button class="bs-ready" style="${btn}background:${this.ships.length === this.FLEET.length ? '#00D4FF' : 'rgba(255,255,255,.08)'};color:${this.ships.length === this.FLEET.length ? '#04202a' : '#888'};" ${this.ships.length === this.FLEET.length ? '' : 'disabled'}>✅ ${tl('l.battleship.ready')}</button>` : ''}</div>
                ${next && this.phase === 'place' ? `<div style="opacity:.8;font-size:12.5px;">${tl('l.battleship.next_ship')}: <b>${next}</b></div>` : ''}
                ${this.online() && this.oppReady ? `<div style="color:#8affb0;font-size:12px;">✅ ${tl('l.battleship.opponent_is_ready')}</div>` : ''}
                ${this.board('place')}`;
        } else {
            const left = this.ships.filter(s => s.hits < s.len).length;
            main = `<div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center;">
                <div><div style="text-align:center;margin-bottom:4px;font-weight:600;">${tl('l.battleship.enemy_waters')}</div>${this.board('enemy')}</div>
                <div><div style="text-align:center;margin-bottom:4px;font-weight:600;">${tl('l.battleship.your_fleet')} (${left}/${this.FLEET.length})</div>${this.board('mine')}</div></div>`;
        }
        box.innerHTML = `<div style="--bs:clamp(18px,3.1vw,30px);height:100%;overflow:auto;box-sizing:border-box;padding:14px;display:flex;flex-direction:column;align-items:center;gap:10px;color:#fff;font:13px system-ui,sans-serif;background:#0b1830;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;">
                <b style="font-size:18px;">⚓ ${tl('l.berke_dw.battleship')}</b>
                <button class="bs-new" style="${btn}">🔄 ${tl('l.battleship.new_game')}</button>
                <button class="bs-online" style="${btn}background:rgba(0,212,255,.18);color:#7fe0ff;">🌐 Online</button></div>
            <div style="min-height:18px;font-weight:600;text-align:center;">${this.status()}${this.msg && this.phase !== 'place' ? ' · ' + this.msg : ''}</div>
            ${label ? `<div style="color:#7fe0ff;font-size:11.5px;margin-top:-4px;">${label}</div>` : ''}
            ${main}</div>`;
        const q = (s) => box.querySelector(s);
        q('.bs-new').onclick = () => this.newGame();
        q('.bs-online').onclick = () => this.openOnline();
        if (q('.bs-rot')) q('.bs-rot').onclick = () => { this.orient = this.orient === 'h' ? 'v' : 'h'; this.draw(); };
        if (q('.bs-rand')) q('.bs-rand').onclick = () => this.placeRandom();
        if (q('.bs-clear')) q('.bs-clear').onclick = () => this.clearPlacement();
        if (q('.bs-ready')) q('.bs-ready').onclick = () => this.ready();
        box.querySelectorAll('.bs-p').forEach(el => { el.onclick = () => this.clickPlace(+el.dataset.pr, +el.dataset.pc); });
        box.querySelectorAll('.bs-e').forEach(el => { el.onclick = () => this.fire(+el.dataset.r, +el.dataset.c); });
    },
    render: function (body) { this.host = body; this._seed = 0; this._waitRes = false; this._pending = null; this.reset(); this.draw(); },
    teardown: function () {
        clearTimeout(this._timer);
        if (this.net) { try { this.net.destroy(); } catch (e) {} this.net = null; }
        this.host = null;
    }
};
LiteApps.register('battleship', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Battleship.render(body); }, teardown: () => Battleship.teardown() });
