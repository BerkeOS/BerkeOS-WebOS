const RPS = {
    CHOICES: ['rock', 'paper', 'scissors'],
    ICON: { rock: '🪨', paper: '📄', scissors: '✂️' },
    TARGET: 3,
    rd: 0, myPick: null, myNonce: '', myCommit: '', oppC: {}, oppR: {}, revealed: false,
    phase: 'pick',
    round: null,
    wins: { me: 0, opp: 0 }, over: false, result: '', total: { me: 0, opp: 0 },
    hist: [],
    host: null, net: null, _timer: null,

    online: function () { return !!(this.net && this.net.online); },
    resetMatch: function () {
        clearTimeout(this._timer);
        this.rd = 0; this.wins = { me: 0, opp: 0 }; this.over = false; this.result = ''; this.round = null; this.hist = [];
        this.newRoundState();
    },
    newRoundState: function () {
        this.myPick = null; this.myNonce = ''; this.myCommit = ''; this.revealed = false; this.phase = 'pick';
        Object.keys(this.oppC).forEach(k => { if (+k <= this.rd - 1) delete this.oppC[k]; });
        Object.keys(this.oppR).forEach(k => { if (+k <= this.rd - 1) delete this.oppR[k]; });
    },
    beats: function (a, b) { return (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper'); },

    pick: async function (ch) {
        if (this.over || this.phase !== 'pick' || !this.CHOICES.includes(ch)) return;
        this.myPick = ch; this.phase = 'wait'; this.draw();
        if (!this.online()) { this.aiRound(); return; }
        const rd = this.rd;
        this.myNonce = GK.salt();
        this.myCommit = await GK.sha(ch + '|' + this.myNonce);
        if (rd !== this.rd || !this.host) return;
        this.net.send({ t: 'c', rd, h: this.myCommit });
        this.tryReveal(); this.draw();
    },
    tryReveal: function () {
        if (!this.online() || this.revealed || !this.myCommit || !this.oppC[this.rd]) return;
        this.revealed = true;
        this.net.send({ t: 'r', rd: this.rd, p: this.myPick, n: this.myNonce });
        this.tryResolve();
    },
    tryResolve: async function () {
        const rd = this.rd, r = this.oppR[rd];
        if (!this.revealed || !r || this.phase === 'show' || this.phase === 'done') return;
        const ok = this.CHOICES.includes(r.p) && (await GK.sha(r.p + '|' + r.n)) === this.oppC[rd];
        if (rd !== this.rd || this.phase === 'show') return;
        this.finishRound(ok ? r.p : null);
    },
    aiRound: function () {
        let ai;
        const h = this.hist.slice(-6);
        if (h.length >= 2 && Math.random() < 0.6) {
            const cnt = { rock: 0, paper: 0, scissors: 0 }; h.forEach(x => cnt[x]++);
            const likely = this.CHOICES.slice().sort((a, b) => cnt[b] - cnt[a])[0];
            ai = this.CHOICES.find(c => this.beats(c, likely));
        } else ai = this.CHOICES[Math.floor(Math.random() * 3)];
        this.hist.push(this.myPick);
        this._timer = setTimeout(() => { if (this.host && this.phase === 'wait') this.finishRound(ai); }, 700);
    },
    finishRound: function (theirs) {
        const mine = this.myPick;
        let res;
        if (theirs == null) res = 'CHEAT';
        else if (mine === theirs) res = 'D';
        else res = this.beats(mine, theirs) ? 'W' : 'L';
        this.round = { mine, theirs, res }; this.phase = 'show';
        if (res === 'W') this.wins.me++; else if (res === 'L') this.wins.opp++;
        if (this.wins.me >= this.TARGET || this.wins.opp >= this.TARGET) {
            this.over = true; this.phase = 'done';
            if (this.wins.me > this.wins.opp) { this.result = 'WIN'; this.total.me++; GK.win(this.online(), 'rps'); }
            else { this.result = 'LOSE'; this.total.opp++; }
        } else {
            this._timer = setTimeout(() => { if (!this.host || this.over) return; this.rd++; this.newRoundState(); this.draw(); }, 1600);
        }
        this.draw();
    },
    newMatch: function () {
        if (this.online()) { this.net.restart(); return; }
        this.resetMatch(); this.draw();
    },
    openOnline: function () {
        GK.openOnline(this, 'rps', {
            onStart: () => { this.oppC = {}; this.oppR = {}; this.resetMatch(); this.draw(); },
            onMsg: (m) => {
                if (!Number.isInteger(m.rd) || m.rd < this.rd) return;
                if (m.t === 'c' && typeof m.h === 'string' && m.h.length <= 80) { if (!this.oppC[m.rd]) this.oppC[m.rd] = m.h; this.tryReveal(); this.draw(); }
                else if (m.t === 'r') { if (!this.oppR[m.rd] && typeof m.p === 'string' && typeof m.n === 'string' && m.n.length <= 40) this.oppR[m.rd] = { p: m.p, n: m.n }; this.tryResolve(); }
            },
            onEnd: () => { this.over = true; this.result = 'LEFT'; this.phase = 'done'; clearTimeout(this._timer); this.draw(); },
            onState: () => this.draw()
        });
    },

    name: function (c) { return ({ rock: tl('l.rps.rock'), paper: tl('l.rps.paper'), scissors: tl('l.rps.scissors') })[c]; },
    status: function () {
        const on = this.online();
        if (this.over) {
            return ({
                WIN: '🏆 ' + tl('l.rps.you_won_the_match'),
                LOSE: '😿 ' + (on ? tl('l.rps.opponent_won_the_match') : tl('l.rps.berkeai_won_the_match')),
                LEFT: '🔌 ' + tl('l.battleship.opponent_left')
            })[this.result] || '';
        }
        if (this.phase === 'show' && this.round) {
            return ({
                W: '✅ ' + tl('l.rps.you_won_the_round'),
                L: '❌ ' + tl('l.rps.you_lost_the_round'),
                D: '🤝 ' + tl('l.rps.tie'),
                CHEAT: '🚨 ' + tl('l.rps.opponent_s_reveal_does_not_match_the')
            })[this.round.res];
        }
        if (this.phase === 'wait') return on ? '🔒 ' + tl('l.rps.choice_locked_waiting_for_opponent') : '🧠 ' + tl('l.rps.berkeai_is_choosing');
        return tl('l.rps.make_your_pick') + ' · ' + tl('l.rps.round') + ' ' + (this.rd + 1);
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online(), canPick = this.phase === 'pick' && !this.over;
        const big = (txt, hide) => `<div style="width:84px;height:84px;border-radius:18px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:44px;">${hide ? '❔' : txt}</div>`;
        const myAv = (() => { try { const u = (window.SystemUsers && ((BerkeOS.store && SystemUsers.find(BerkeOS.store.user)) || SystemUsers.activeUser())) || {}; return AvatarUtil.html(u.avatar, 'rps-av'); } catch (e) { return '<span>👤</span>'; } })();
        const avBox = (inner) => `<div style="width:84px;height:84px;border-radius:18px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:44px;overflow:hidden;">${inner}</div>`;
        const myAvBox = avBox(myAv.replace('class="av-img rps-av"', 'class="av-img rps-av" data-emoji-ok="1"').replace('<span class="av-img', '<span class="av-img').replace(/style="background-image/, 'style="display:block;width:100%;height:100%;background-size:cover;background-position:center;background-image'));
        const aiBox = avBox('<img src="assets/icons/apps/berkeai.svg" alt="BerkeAI" data-emoji-ok="1" style="width:64px;height:64px;object-fit:contain;">');
        const arena = (() => {
            const r = this.round, show = this.phase === 'show' || (this.over && r);
            const mine = show && r ? this.ICON[r.mine] : (this.myPick ? '🔒' : '❔');
            const theirs = show && r ? (r.theirs ? this.ICON[r.theirs] : '🚨') : '❔';
            return `<div style="display:flex;gap:18px;align-items:center;justify-content:center;">
                <div style="text-align:center;">${show && r ? big(mine) : myAvBox}<div style="font-size:11px;opacity:.7;margin-top:4px;">${tl('l.chess.you')}</div></div>
                <div style="font-size:20px;opacity:.6;">VS</div>
                <div style="text-align:center;">${(show && r) || on ? big(theirs) : aiBox}<div style="font-size:11px;opacity:.7;margin-top:4px;">${on ? tl('l.chess.opponent') : 'BerkeAI'}</div></div></div>`;
        })();
        const picks = this.CHOICES.map(c => `<button data-c="${c}" ${canPick ? '' : 'disabled'} style="width:92px;padding:10px 0;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#fff;cursor:${canPick ? 'pointer' : 'default'};opacity:${canPick ? 1 : .45};font:600 12.5px system-ui;"><div style="font-size:34px;">${this.ICON[c]}</div>${this.name(c)}</button>`).join('');
        const label = this.net && this.net.label();
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.rock_paper_scissors')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.rps.new_match')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>`,
            status: this.status(), label,
            body: `${arena}<div style="font:700 22px system-ui;">${this.wins.me} <span style="opacity:.5;">:</span> ${this.wins.opp}</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">${picks}</div>
                <div style="opacity:.6;font-size:11.5px;max-width:340px;text-align:center;">${on ? '🔐 ' + tl('l.rps.picks_are_sent_encrypted_first_and_r') : tl('l.rps.first_to_target_wins', { target: this.TARGET })}</div>`,
            foot: `${tl('l.rps.matches')}: ${tl('l.chess.you')} <b>${this.total.me}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.total.opp}</b>`
        });
        box.querySelectorAll('button[data-c]').forEach(b => b.onclick = () => this.pick(b.dataset.c));
        box.querySelector('.g-new').onclick = () => this.newMatch();
        box.querySelector('.g-online').onclick = () => this.openOnline();
    },
    render: function (body) {
        this.host = body; clearTimeout(this._timer);
        this.total = { me: 0, opp: 0 }; this.oppC = {}; this.oppR = {}; this.resetMatch(); this.draw();
    },
    teardown: function () {
        clearTimeout(this._timer);
        if (this.net) { try { this.net.destroy(); } catch (e) {  } this.net = null; }
        this.host = null;
    }
};
LiteApps.register('rps', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; RPS.render(body); }, teardown: () => RPS.teardown() });
