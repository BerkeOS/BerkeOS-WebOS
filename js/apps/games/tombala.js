const Tombala = {
    room: null, host: null, v: null, E: null, scores: [], speed: 3000, _dt: null, _bt: {},

    SUBSETS: { 1: [[0], [1], [2]], 2: [[0, 1], [0, 2], [1, 2]], 3: [[0, 1, 2]] },
    genCard: function () {
        const pick = (a) => a[Math.floor(Math.random() * a.length)];
        for (let attempt = 0; attempt < 800; attempt++) {
            const cnt = new Array(9).fill(1); let rem = 6;
            while (rem > 0) { const c = Math.floor(Math.random() * 9); if (cnt[c] < 3) { cnt[c]++; rem--; } }
            const rowCnt = [0, 0, 0], rows = [];
            for (let c = 0; c < 9; c++) { const ch = pick(this.SUBSETS[cnt[c]]); rows.push(ch); ch.forEach(r => rowCnt[r]++); }
            if (!rowCnt.every(x => x === 5)) continue;
            const card = [new Array(9).fill(0), new Array(9).fill(0), new Array(9).fill(0)];
            for (let c = 0; c < 9; c++) {
                const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9, pool = [];
                for (let n = lo; n <= hi; n++) pool.push(n);
                const nums = [];
                for (let k = 0; k < cnt[c]; k++) nums.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
                nums.sort((a, b) => a - b);
                rows[c].forEach((r, k) => { card[r][c] = nums[k]; });
            }
            return card;
        }
        return null;
    },
    makeCard: function () { let c = null; while (!c) c = this.genCard(); return c; },

    bestOf: function (cards, marks) {
        let best = 0;
        for (const card of cards) {
            let full = 0;
            for (const row of card) if (row.every(n => !n || marks.has(n))) full++;
            if (full > best) best = full;
        }
        return best;
    },

    start: function (players) {
        this.stopTimers();
        const n = players.length, bag = [];
        for (let i = 1; i <= 90; i++) bag.push(i);
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
        if (this.scores.length !== n) this.scores = new Array(n).fill(0);
        this.E = {
            players, n, bag, drawn: [], last: 0,
            cards: players.map(() => [this.makeCard(), this.makeCard()]),
            marks: players.map(() => new Set()), auto: players.map(() => false),
            lvl: 1, claims: {}, over: false
        };
        this._dt = setTimeout(() => this.tick(), 1500);
    },
    stopTimers: function () {
        clearTimeout(this._dt);
        for (const k in this._bt) clearTimeout(this._bt[k]);
        this._bt = {};
    },
    holds: function (pid, num) { return this.E.cards[pid].some(card => card.some(row => row.indexOf(num) >= 0)); },
    tick: function () {
        const E = this.E; if (!E || E.over) return;
        if (!E.bag.length) { this.endRound(); if (this.room) this.room.push(); return; }
        const num = E.bag.pop();
        E.drawn.push(num); E.last = num;
        for (let p = 0; p < E.n; p++) {
            if ((E.players[p].bot || E.auto[p]) && this.holds(p, num)) E.marks[p].add(num);
        }
        this.botCheck();
        if (this.room) this.room.push();
        this._dt = setTimeout(() => this.tick(), this.speed);
    },
    botCheck: function () {
        const E = this.E; if (!E || E.over) return;
        for (let p = 0; p < E.n; p++) {
            if (!E.players[p].bot || this._bt[p]) continue;
            if (this.bestOf(E.cards[p], E.marks[p]) >= E.lvl) {
                this._bt[p] = setTimeout(() => {
                    delete this._bt[p];
                    if (this.E !== E || E.over) return;
                    this.claim(p);
                    if (this.room) this.room.push();
                }, 1300 + Math.random() * 2400);
            }
        }
    },
    claim: function (pid) {
        const E = this.E; if (!E || E.over) return false;
        const L0 = E.lvl;
        if (this.bestOf(E.cards[pid], E.marks[pid]) < L0) return false;
        E.claims[L0] = pid;
        this.scores[pid] = (this.scores[pid] || 0) + L0;
        E.lvl = L0 + 1;
        if (L0 === 3) this.endRound(pid);
        else this.botCheck();
        return true;
    },
    endRound: function (winner) {
        const E = this.E;
        E.over = true; this.stopTimers();
        if (winner === 0 && this.room && this.room.mode === 'local') GK.win(false, 'tombala');
    },
    act: function (pid, d) {
        const E = this.E; if (!E || E.over || !d || typeof d !== 'object') return;
        if (d.t === 'mark') {
            const n = +d.n;
            if (Number.isInteger(n) && E.drawn.indexOf(n) >= 0 && this.holds(pid, n)) E.marks[pid].add(n);
        } else if (d.t === 'auto') {
            E.auto[pid] = !!d.on;
            if (E.auto[pid]) for (const n of E.drawn) if (this.holds(pid, n)) E.marks[pid].add(n);
        } else if (d.t === 'claim') this.claim(pid);
    },
    viewFor: function (pid) {
        const E = this.E; if (!E) return null;
        return {
            n: E.n, me: pid, names: E.players.map(p => p.name), bots: E.players.map(p => !!p.bot), left: E.players.map(p => !!p.left),
            cards: E.cards[pid], marks: Array.from(E.marks[pid]), drawn: E.drawn.slice(), last: E.last, lvl: E.lvl,
            claims: Object.assign({}, E.claims), scores: this.scores.slice(), over: E.over, auto: E.auto[pid], left_n: E.bag.length
        };
    },

    ensureRoom: function () {
        if (this.room && !this.room._gone) return;
        const win = this.host.closest('.window') || this.host;
        this.room = GameRoom.make('tombala', win, {
            title: '🎱 Tombala', min: 2, max: 8, bots: true, soloBots: 3,
            hooks: {
                start: (pl) => { this.start(pl); },
                viewFor: (pid) => this.viewFor(pid),
                act: (pid, d) => this.act(pid, d),
                view: (v) => { this.v = v; this.draw(); },
                roster: () => this.draw(),
                left: () => this.botCheck(),
                again: () => !!(this.E && this.E.over),
                closed: () => { this.stopTimers(); this.E = null; this.v = null; this.scores = []; this.draw(); if (this.room) this.room.openLobby(); },
                destroy: () => { this.stopTimers(); }
            }
        });
    },
    act2: function (d) { if (this.room) this.room.act(d); },

    LVL: function (l) { return l === 1 ? tl('l.tombala.1st_cinko') : l === 2 ? tl('l.tombala.2nd_cinko') : 'Tombala'; },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const v = this.v, r = this.room, E = GK.esc;
        const spd = r && r.isHost && r.playing ? `<select class="t-speed" style="${GK.sel}">${[[1500, 'l.tombala.speed_fast'], [3000, 'l.tombala.speed_normal'], [5000, 'l.tombala.speed_slow']].map(o => `<option value="${o[0]}" ${this.speed === o[0] ? 'selected' : ''}>${tl(o[1])}</option>`).join('')}</select>` : '';
        const ctrl = `<b style="font-size:18px;">🎱 Tombala</b>
            <button class="t-room" style="${GK.btnOn}">🌐 ${tl('l.mafia.room_menu')}</button>
            ${v && v.over ? `<button class="t-again" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>` : ''}
            ${v ? `<label style="font-size:12px;display:flex;align-items:center;gap:4px;"><input type="checkbox" class="t-auto" ${v.auto ? 'checked' : ''}> ${tl('l.tombala.auto_mark')}</label>` : ''}${spd}`;
        if (!v) {
            box.innerHTML = GK.hero({
                from: '#7a3dc2', to: '#1c0e40', cls: 't-room',
                icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.8"/><text x="12" y="14.2" text-anchor="middle" font-size="5.6" font-weight="800" fill="#fff" stroke="none">90</text></svg>',
                title: 'Tombala', tag: tl('l.tombala.numbers_are_drawn_fill_your_card_and'),
                chips: [tl('l.tombala.2_8_players'), tl('l.mafia.vs_bots'), 'Online'],
                steps: [tl('l.tombala.numbers_are_drawn_one_by_one_tap_the'),
                    tl('l.tombala.complete_one_row_for_1st_cinko_two_r'),
                    tl('l.tombala.fill_all_three_rows_for_tombala_firs')],
                cta: tl('l.mafia.start_playing') });
            box.querySelector('.t-room').onclick = () => r.openLobby();
            return;
        }
        const marks = new Set(v.marks), drawn = new Set(v.drawn);
        const best = this.bestOf(v.cards, marks), canClaim = !v.over && best >= v.lvl;
        let board = '';
        for (let n = 1; n <= 90; n++) {
            const d = drawn.has(n), isLast = n === v.last;
            board += `<div style="font-size:10px;text-align:center;padding:2px 0;border-radius:4px;${d ? 'background:#00D4FF;color:#04202a;font-weight:700;' : 'background:rgba(255,255,255,.06);opacity:.55;'}${isLast ? 'outline:2px solid #ffd24d;' : ''}">${n}</div>`;
        }
        const cardsHtml = v.cards.map((card, ci) => {
            let cells = '';
            for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 9; c++) {
                const n = card[rr][c];
                if (!n) { cells += `<div style="aspect-ratio:1;background:rgba(0,0,0,.35);border-radius:5px;"></div>`; continue; }
                const mk = marks.has(n), dr = drawn.has(n);
                cells += `<button data-n="${n}" ${dr && !mk && !v.over ? '' : 'disabled'} style="aspect-ratio:1;border:0;padding:0;border-radius:5px;font:700 13px system-ui;color:${mk ? '#04202a' : '#fff'};background:${mk ? '#8affb0' : (dr ? '#3d4b8f' : '#232a52')};${dr && !mk ? 'cursor:pointer;box-shadow:0 0 0 2px #ffd24d inset;' : ''}">${n}</button>`;
            }
            return `<div style="display:grid;grid-template-columns:repeat(9,1fr);gap:3px;width:100%;max-width:400px;padding:6px;border-radius:12px;background:#171c3a;box-sizing:border-box;">${cells}</div>`;
        }).join('');
        const claims = [1, 2, 3].map(l => `${this.LVL(l)}: <b>${v.claims[l] != null ? E(v.names[v.claims[l]]) : '—'}</b>`).join(' · ');
        let status;
        if (v.over) status = v.claims[3] === v.me ? `🏆 ${tl('l.tombala.tombala_you_won')}` : (v.claims[3] != null ? `🎉 ${E(v.names[v.claims[3]])} ${tl('l.tombala.got_tombala')}` : tl('l.tombala.no_numbers_left'));
        else status = `${tl('l.tombala.last_number')}: <span style="font-size:22px;color:#ffd24d;">${v.last || '…'}</span> · ${tl('l.tombala.next_prize')}: ${this.LVL(Math.min(3, v.lvl))}`;
        const scoreLine = v.names.map((nm, i) => `${E(nm)}${v.left[i] ? ' 🔌' : ''} <b>${v.scores[i] || 0}</b>`).join(' · ');
        box.innerHTML = GK.frame({
            ctrl, status, label: r.label(),
            body: `<div style="display:grid;grid-template-columns:repeat(15,1fr);gap:2px;width:100%;max-width:420px;">${board}</div>
                <button class="t-claim" ${canClaim ? '' : 'disabled'} style="padding:10px 22px;border:0;border-radius:12px;font:800 15px system-ui;cursor:${canClaim ? 'pointer' : 'default'};background:${canClaim ? '#ffd24d' : 'rgba(255,255,255,.1)'};color:${canClaim ? '#3a2a00' : '#888'};">🎉 ${this.LVL(Math.min(3, v.lvl)).toUpperCase()}!</button>
                ${cardsHtml}`,
            foot: `<div>${claims}</div><div style="opacity:.7;margin-top:4px;">${tl('l.tombala.score')}: ${scoreLine}</div>`
        });
        box.querySelector('.t-room').onclick = () => r.openLobby();
        const ag = box.querySelector('.t-again'); if (ag) ag.onclick = () => r.again();
        const cl = box.querySelector('.t-claim'); if (cl) cl.onclick = () => this.act2({ t: 'claim' });
        const au = box.querySelector('.t-auto'); if (au) au.onchange = () => this.act2({ t: 'auto', on: au.checked });
        const sp = box.querySelector('.t-speed'); if (sp) sp.onchange = () => { this.speed = +sp.value; };
        box.querySelectorAll('button[data-n]').forEach(b => b.onclick = () => this.act2({ t: 'mark', n: +b.dataset.n }));
    },
    render: function (body) {
        this.host = body; this.v = null; this.E = null; this.scores = [];
        this.ensureRoom(); this.draw();
        this.room.openLobby();
    },
    teardown: function () {
        this.stopTimers();
        if (this.room) { try { this.room.destroy(); } catch (e) {  } this.room = null; }
        this.host = null; this.v = null; this.E = null;
    }
};
LiteApps.register('tombala', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Tombala.render(body); }, teardown: () => Tombala.teardown() });
