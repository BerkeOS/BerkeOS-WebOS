const Mafia = {
    room: null, host: null, v: null, E: null, _pt: null, _bt: [], _adv: null, _tick: null, recvAt: 0, scores: [],
    NIGHT_MS: 35000, DAY_MS: 80000,
    ROLE: {
        mafia: { ic: '🔪', n: 'l.mafia.role_mafia_n', d: 'l.mafia.role_mafia_d' },
        doctor: { ic: '💉', n: 'l.mafia.role_doctor_n', d: 'l.mafia.role_doctor_d' },
        cop: { ic: '🔍', n: 'l.mafia.role_cop_n', d: 'l.mafia.role_cop_d' },
        citizen: { ic: '🙂', n: 'l.mafia.role_citizen_n', d: 'l.mafia.role_citizen_d' }
    },
    BOT_SAY: [
        'l.mafia.bot_say_1',
        'l.mafia.bot_say_2',
        'l.mafia.bot_say_3',
        'l.mafia.bot_say_4',
        'l.mafia.bot_say_5'
    ],

    assign: function (n) {
        const mafia = n >= 10 ? 3 : n >= 7 ? 2 : 1, roles = [];
        for (let i = 0; i < mafia; i++) roles.push('mafia');
        roles.push('doctor');
        if (n >= 5) roles.push('cop');
        while (roles.length < n) roles.push('citizen');
        for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = roles[i]; roles[i] = roles[j]; roles[j] = t; }
        return roles;
    },
    start: function (players) {
        this.clearTimers();
        const n = players.length;
        this.E = {
            players, n, role: this.assign(n), alive: new Array(n).fill(true), rev: new Array(n).fill(null),
            phase: 'night', day: 1, dl: 0, acts: {}, votes: {}, chat: [], events: [], checks: {}, lastSay: {},
            over: false, winner: '', botKill: -1
        };
        this.beginPhase('night');
    },
    clearTimers: function () {
        clearTimeout(this._pt); clearTimeout(this._adv);
        this._bt.forEach(t => clearTimeout(t)); this._bt = [];
    },
    aliveList: function () { const E = this.E, out = []; for (let i = 0; i < E.n; i++) if (E.alive[i]) out.push(i); return out; },
    pickRand: function (a) { return a.length ? a[Math.floor(Math.random() * a.length)] : -1; },

    beginPhase: function (phase) {
        const E = this.E;
        this.clearTimers();
        E.phase = phase; E.adv = false;
        E.dl = Date.now() + (phase === 'night' ? this.NIGHT_MS : this.DAY_MS);
        if (phase === 'night') { E.acts = {}; E.botKill = -1; } else { E.votes = {}; }
        this._pt = setTimeout(() => { if (this.E !== E || E.over) return; this.endPhase(); if (this.room) this.room.push(); }, E.dl - Date.now());
        for (let p = 0; p < E.n; p++) if (E.players[p].bot && E.alive[p]) this.schedBot(p);
    },
    endPhase: function () {
        const E = this.E; if (!E || E.over) return;
        if (E.phase === 'night') this.resolveNight(); else this.resolveDay();
    },
    checkAdvance: function () {
        const E = this.E; if (!E || E.over || E.adv) return;
        let done;
        if (E.phase === 'night') done = this.aliveList().filter(p => ['mafia', 'doctor', 'cop'].indexOf(E.role[p]) >= 0).every(p => E.acts[p]);
        else done = this.aliveList().every(p => E.votes[p] !== undefined);
        if (!done) return;
        E.adv = true;
        const phase = E.phase, day = E.day;
        this._adv = setTimeout(() => { if (this.E !== E || E.over || E.phase !== phase || E.day !== day) return; this.endPhase(); if (this.room) this.room.push(); }, 1600);
    },
    checkWin: function () {
        const E = this.E, al = this.aliveList();
        const m = al.filter(p => E.role[p] === 'mafia').length, t = al.length - m;
        let w = '';
        if (m === 0) w = 'town'; else if (m >= t) w = 'mafia';
        if (!w) return false;
        E.over = true; E.winner = w; this.clearTimers();
        const mine = E.role[0] === 'mafia' ? 'mafia' : 'town';
        if (this.room && this.room.mode === 'local' && mine === w) GK.win(false, 'mafia');
        return true;
    },
    resolveNight: function () {
        const E = this.E;
        const cnt = {};
        for (const p in E.acts) { const a = E.acts[p]; if (a.t === 'kill') cnt[a.target] = (cnt[a.target] || 0) + 1; }
        let target = -1, mx = 0;
        const keys = Object.keys(cnt);
        for (const k of keys) if (cnt[k] > mx) mx = cnt[k];
        if (mx) target = +this.pickRand(keys.filter(k => cnt[k] === mx));
        let saved = false;
        for (const p in E.acts) { const a = E.acts[p]; if (a.t === 'save' && a.target === target) saved = true; }
        let killed = -1;
        if (target >= 0 && !saved) { killed = target; E.alive[killed] = false; E.rev[killed] = E.role[killed]; }
        E.events.push({ k: 'night', day: E.day, p: killed, role: killed >= 0 ? E.role[killed] : null, saved: target >= 0 && saved });
        if (this.checkWin()) return;
        this.beginPhase('day');
    },
    resolveDay: function () {
        const E = this.E, cnt = {};
        for (const p in E.votes) { const t = E.votes[p]; if (t >= 0 && E.alive[t]) cnt[t] = (cnt[t] || 0) + 1; }
        let mx = 0; const keys = Object.keys(cnt);
        for (const k of keys) if (cnt[k] > mx) mx = cnt[k];
        const top = keys.filter(k => cnt[k] === mx);
        if (mx && top.length === 1) {
            const p = +top[0]; E.alive[p] = false; E.rev[p] = E.role[p];
            E.events.push({ k: 'lynch', day: E.day, p, role: E.role[p] });
        } else E.events.push({ k: 'nolynch', day: E.day });
        if (this.checkWin()) return;
        E.day++;
        this.beginPhase('night');
    },

    act: function (pid, d) {
        const E = this.E; if (!E || E.over || !d || typeof d !== 'object') return;
        if (!E.alive[pid] && d.t !== 'say') return;
        const tg = Number.isInteger(d.target) ? d.target : NaN;
        const okT = (t) => Number.isInteger(t) && t >= 0 && t < E.n && E.alive[t];
        if (d.t === 'say') {
            const txt = String(d.text == null ? '' : d.text).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 140);
            if (!txt || !E.alive[pid]) return;
            const now = Date.now(); if (now - (E.lastSay[pid] || 0) < 700) return; E.lastSay[pid] = now;
            if (E.phase === 'day') this.say(pid, txt, 'day');
            else if (E.role[pid] === 'mafia') this.say(pid, txt, 'mafia');
            return;
        }
        if (E.phase === 'night' && !E.acts[pid]) {
            const role = E.role[pid];
            if (d.t === 'kill' && role === 'mafia' && okT(tg) && E.role[tg] !== 'mafia') E.acts[pid] = { t: 'kill', target: tg };
            else if (d.t === 'save' && role === 'doctor' && okT(tg)) E.acts[pid] = { t: 'save', target: tg };
            else if (d.t === 'check' && role === 'cop' && okT(tg) && tg !== pid) {
                E.acts[pid] = { t: 'check', target: tg };
                (E.checks[pid] = E.checks[pid] || []).push({ p: tg, mafia: E.role[tg] === 'mafia' });
            } else return;
            this.checkAdvance();
        } else if (E.phase === 'day' && d.t === 'vote') {
            if (d.target === -1 || (okT(tg) && tg !== pid)) { E.votes[pid] = d.target === -1 ? -1 : tg; this.checkAdvance(); }
        }
    },
    say: function (pid, text, ch) {
        const E = this.E;
        E.chat.push({ p: pid, text, ch });
        if (E.chat.length > 60) E.chat.shift();
    },

    schedBot: function (pid) {
        const E = this.E; if (!E || E.over) return;
        const phase = E.phase, day = E.day;
        const later = (min, max, fn) => {
            this._bt.push(setTimeout(() => {
                if (this.E !== E || E.over || E.phase !== phase || E.day !== day || !E.alive[pid] || !E.players[pid].bot) return;
                fn(); this.checkAdvance(); if (this.room) this.room.push();
            }, min + Math.random() * (max - min)));
        };
        const role = E.role[pid];
        if (phase === 'night') {
            if (role === 'mafia') later(3000, 14000, () => {
                if (E.acts[pid]) return;
                const cand = this.aliveList().filter(p => E.role[p] !== 'mafia');
                if (E.botKill < 0 || !E.alive[E.botKill]) E.botKill = this.pickRand(cand);
                if (E.botKill >= 0) E.acts[pid] = { t: 'kill', target: E.botKill };
            });
            else if (role === 'doctor') later(3000, 14000, () => {
                if (E.acts[pid]) return;
                const al = this.aliveList(), t = Math.random() < 0.3 ? pid : this.pickRand(al);
                E.acts[pid] = { t: 'save', target: t };
            });
            else if (role === 'cop') later(3000, 14000, () => {
                if (E.acts[pid]) return;
                const seen = new Set((E.checks[pid] || []).map(c => c.p));
                const al = this.aliveList().filter(p => p !== pid), fresh = al.filter(p => !seen.has(p));
                const t = this.pickRand(fresh.length ? fresh : al);
                if (t < 0) return;
                E.acts[pid] = { t: 'check', target: t };
                (E.checks[pid] = E.checks[pid] || []).push({ p: t, mafia: E.role[t] === 'mafia' });
            });
        } else {
            if (Math.random() < 0.7) later(4000, 45000, () => { this.say(pid, tl(this.pickRand2(this.BOT_SAY)), 'day'); });
            later(8000, 55000, () => {
                if (E.votes[pid] !== undefined) return;
                let cand = this.aliveList().filter(p => p !== pid);
                if (role === 'mafia') { const non = cand.filter(p => E.role[p] !== 'mafia'); if (non.length) cand = non; }
                if (role === 'cop') { const known = (E.checks[pid] || []).filter(c => c.mafia && E.alive[c.p]).map(c => c.p); if (known.length) cand = known; }
                E.votes[pid] = this.pickRand(cand);
            });
        }
    },
    pickRand2: function (a) { return a[Math.floor(Math.random() * a.length)]; },

    viewFor: function (pid) {
        const E = this.E; if (!E) return null;
        const role = E.role[pid], day = E.phase === 'day';
        const tally = new Array(E.n).fill(0), voted = new Array(E.n).fill(false);
        if (day) for (const p in E.votes) { voted[p] = true; if (E.votes[p] >= 0) tally[E.votes[p]]++; }
        return {
            n: E.n, me: pid, role, mates: role === 'mafia' ? E.role.map((r, i) => r === 'mafia' ? i : -1).filter(i => i >= 0) : [],
            names: E.players.map(p => p.name), bots: E.players.map(p => !!p.bot), left: E.players.map(p => !!p.left),
            alive: E.alive.slice(), rev: E.over ? E.role.slice() : E.rev.slice(), phase: E.phase, day: E.day,
            sec: Math.max(0, Math.round((E.dl - Date.now()) / 1000)), acted: !!E.acts[pid], myVote: E.votes[pid] !== undefined ? E.votes[pid] : null,
            tally, voted, chat: E.chat.filter(c => c.ch === 'day' || (c.ch === 'mafia' && role === 'mafia')).slice(-30),
            events: E.events.slice(-10), checks: role === 'cop' ? (E.checks[pid] || []) : [], over: E.over, winner: E.winner
        };
    },

    ensureRoom: function () {
        if (this.room && !this.room._gone) return;
        const win = this.host.closest('.window') || this.host;
        this.room = GameRoom.make('mafia', win, {
            title: '🕵️ Mafia', min: 4, max: 12, bots: true, soloBots: 5,
            hooks: {
                start: (pl) => { this.start(pl); },
                viewFor: (pid) => this.viewFor(pid),
                act: (pid, d) => this.act(pid, d),
                view: (v) => { this.v = v; this.recvAt = Date.now(); this.draw(); },
                roster: () => this.draw(),
                left: (pid) => { if (this.E && this.E.alive[pid]) this.schedBot(pid); },
                again: () => !!(this.E && this.E.over),
                closed: () => { this.clearTimers(); this.E = null; this.v = null; this.draw(); if (this.room) this.room.openLobby(); },
                destroy: () => { this.clearTimers(); }
            }
        });
    },
    act2: function (d) { if (this.room) this.room.act(d); },

    rn: function (r) { const o = this.ROLE[r]; return o.ic + ' ' + tl(o.n); },
    eventText: function (e, v) {
        const E = GK.esc, nm = (p) => E(v.names[p] != null ? v.names[p] : '?');
        if (e.k === 'night') return e.p >= 0 ? `🌙 ${tl('l.mafia.night')} ${e.day}: <b>${nm(e.p)}</b> ${tl('l.mafia.was_killed')} (${this.rn(e.role)})`
            : `🌙 ${tl('l.mafia.night')} ${e.day}: ${e.saved ? tl('l.mafia.the_doctor_saved_someone_nobody_died') : tl('l.mafia.nobody_died')}`;
        if (e.k === 'lynch') return `☀️ ${tl('l.mafia.day')} ${e.day}: <b>${nm(e.p)}</b> ${tl('l.mafia.was_hanged')} (${this.rn(e.role)})`;
        return `☀️ ${tl('l.mafia.day')} ${e.day}: ${tl('l.mafia.tie_or_no_votes_nobody_was_hanged')}`;
    },
    secLeft: function () { const v = this.v; return v ? Math.max(0, v.sec - Math.floor((Date.now() - this.recvAt) / 1000)) : 0; },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const v = this.v, r = this.room, E = GK.esc;
        const ctrl = `<b style="font-size:18px;">🕵️ Mafia</b>
            <button class="m-room" style="${GK.btnOn}">🌐 ${tl('l.mafia.room_menu')}</button>
            ${v && v.over ? `<button class="m-again" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>` : ''}`;
        if (!v) {
            box.innerHTML = GK.hero({
                from: '#9c1c30', to: '#14060b', cls: 'm-room',
                icon: '<svg viewBox="0 0 24 24"><path d="M2.5 16.5h19"/><path d="M6 16.5c.2-5.2 1.6-9 6-9s5.8 3.8 6 9"/><path d="M6.6 12.6h10.8"/><path d="M7.5 20c1.4-.9 2.9-1.3 4.5-1.3s3.1.4 4.5 1.3"/></svg>',
                title: 'Mafia', tag: tl('l.mafia.townsfolk_hunt_the_mafia_while_the_m'),
                chips: [tl('l.mafia.4_12_players'), tl('l.mafia.vs_bots'), 'Online'],
                steps: [tl('l.mafia.roles_are_dealt_in_secret_mafia_doct'),
                    tl('l.mafia.night_the_mafia_picks_a_victim_the_d'),
                    tl('l.mafia.day_talk_and_vote_someone_out_town_w')],
                cta: tl('l.mafia.start_playing') });
            box.querySelector('.m-room').onclick = () => r.openLobby();
            return;
        }
        const old = box.querySelector('.m-say'), keep = old ? { v: old.value, f: document.activeElement === old } : null;
        const me = v.me, alive = v.alive[me], night = v.phase === 'night';
        const canNightAct = !v.over && alive && night && !v.acted && ['mafia', 'doctor', 'cop'].indexOf(v.role) >= 0;
        const canVote = !v.over && alive && !night;
        const act = { mafia: ['kill', '🔪'], doctor: ['save', '💉'], cop: ['check', '🔍'] }[v.role];
        const grid = v.names.map((nm, i) => {
            const dead = !v.alive[i], isMate = v.mates.indexOf(i) >= 0 && i !== me;
            let btn = '';
            if (canNightAct && !dead && !(v.role === 'mafia' && v.mates.indexOf(i) >= 0) && !(v.role === 'cop' && i === me)) btn = `<button class="m-t" data-i="${i}" style="${GK.btn}padding:3px 9px;">${act[1]}</button>`;
            else if (canVote && !dead && i !== me) btn = `<button class="m-v" data-i="${i}" style="${GK.btn}padding:3px 9px;${v.myVote === i ? 'background:#00D4FF;color:#04202a;' : ''}">🗳</button>`;
            const votes = !night && v.tally[i] ? ` <b style="color:#ffd24d;">${v.tally[i]}🗳</b>` : '';
            const role = v.rev[i] ? ` <span style="opacity:.75;font-size:11px;">${this.rn(v.rev[i])}</span>` : '';
            return `<div style="display:flex;align-items:center;gap:6px;padding:6px 9px;border-radius:9px;background:${i === me ? 'rgba(0,212,255,.12)' : 'rgba(255,255,255,.07)'};${dead ? 'opacity:.5;' : ''}">
                <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${dead ? '💀 ' : ''}${E(nm)}${i === me ? ' ⭐' : ''}${isMate ? ' 🔪' : ''}${v.left[i] ? ' 🔌' : ''}${role}${votes}${!night && v.voted[i] && !dead ? ' ✔' : ''}</span>${btn}</div>`;
        }).join('');
        const skip = canVote ? `<button class="m-skip" style="${GK.btn}${v.myVote === -1 ? 'background:#00D4FF;color:#04202a;' : ''}">🤐 ${tl('l.mafia.skip_vote')}</button>` : '';
        const rl = this.ROLE[v.role];
        let status;
        if (v.over) status = v.winner === 'town' ? `🏘️ ${tl('l.mafia.the_town_wins')}` : `🔪 ${tl('l.mafia.the_mafia_wins')}`;
        else status = `${night ? '🌙 ' + tl('l.mafia.night') : '☀️ ' + tl('l.mafia.day')} ${v.day} · <span class="m-sec">${this.secLeft()}</span>s`;
        const hint = v.over ? '' : !alive ? '💀 ' + tl('l.mafia.you_are_dead_spectating')
            : night ? (canNightAct ? tl('l.mafia.pick_someone') : (['mafia', 'doctor', 'cop'].indexOf(v.role) >= 0 ? '✅ ' + tl('l.mafia.choice_locked_waiting_for_others') : '😴 ' + tl('l.mafia.you_are_asleep')))
                : tl('l.mafia.discuss_and_vote_most_votes_gets_han');
        const checks = v.checks.length ? `<div style="font-size:12px;">🔍 ${v.checks.map(c => `${E(v.names[c.p])}: ${c.mafia ? '<b style="color:#ff7a7a;">' + tl('l.mafia.mafia') + '</b>' : tl('l.mafia.innocent')}`).join(' · ')}</div>` : '';
        const chatOk = !v.over && alive && (!night || v.role === 'mafia');
        const chatHtml = v.chat.map(c => `<div style="font-size:12.5px;${c.ch === 'mafia' ? 'color:#ff9a9a;' : ''}"><b>${E(v.names[c.p] != null ? v.names[c.p] : '?')}${c.ch === 'mafia' ? ' 🔪' : ''}:</b> ${E(c.text)}</div>`).join('');
        const events = v.events.slice().reverse().map(e => `<div style="font-size:12.5px;">${this.eventText(e, v)}</div>`).join('');
        box.innerHTML = GK.frame({
            ctrl, status, label: r.label(),
            body: `<div style="width:100%;max-width:460px;display:flex;flex-direction:column;gap:8px;">
                <div style="padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.07);text-align:center;"><b style="font-size:15px;">${this.rn(v.role)}</b><div style="font-size:12px;opacity:.8;">${E(tl(rl.d))}</div>${hint ? `<div style="margin-top:4px;font-weight:600;">${hint}</div>` : ''}${checks}</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;">${grid}</div>
                <div style="text-align:center;">${skip}</div>
                ${events ? `<div style="padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.28);display:flex;flex-direction:column;gap:3px;">${events}</div>` : ''}
                <div class="m-chat" style="max-height:140px;overflow:auto;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.28);display:flex;flex-direction:column;gap:2px;min-height:40px;">${chatHtml || `<span style="opacity:.5;font-size:12px;">${tl('l.mafia.chat_appears_here')}</span>`}</div>
                ${chatOk ? `<div style="display:flex;gap:6px;"><input class="m-say" maxlength="140" placeholder="${night ? '🔪 ' + E(tl('l.mafia.mafia_chat')) : E(tl('l.mafia.type_a_message'))}" style="flex:1;padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);color:#fff;font:13px system-ui;"><button class="m-send" style="${GK.btnOn}">➤</button></div>` : ''}
                </div>`,
            foot: v.over ? `<div style="opacity:.8;">${tl('l.mafia.roles_are_revealed_above')}</div>` : ''
        });
        box.querySelector('.m-room').onclick = () => r.openLobby();
        const ag = box.querySelector('.m-again'); if (ag) ag.onclick = () => r.again();
        box.querySelectorAll('.m-t').forEach(b => b.onclick = () => this.act2({ t: act[0], target: +b.dataset.i }));
        box.querySelectorAll('.m-v').forEach(b => b.onclick = () => this.act2({ t: 'vote', target: +b.dataset.i }));
        const sk = box.querySelector('.m-skip'); if (sk) sk.onclick = () => this.act2({ t: 'vote', target: -1 });
        const say = box.querySelector('.m-say'), send = box.querySelector('.m-send');
        if (say) {
            if (keep) { say.value = keep.v; if (keep.f) { say.focus(); try { say.setSelectionRange(say.value.length, say.value.length); } catch (e) {  } } }
            const go = () => { const t = say.value.trim(); if (!t) return; say.value = ''; this.act2({ t: 'say', text: t }); };
            send.onclick = go;
            say.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        }
        const ch = box.querySelector('.m-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    },
    render: function (body) {
        this.host = body; this.v = null; this.E = null;
        this.ensureRoom(); this.draw();
        clearInterval(this._tick);
        this._tick = setInterval(() => {
            if (!this.host || !this.host.isConnected) { clearInterval(this._tick); return; }
            const el = this.host.querySelector('.m-sec'); if (el) el.textContent = this.secLeft();
        }, 1000);
        this.room.openLobby();
    },
    teardown: function () {
        this.clearTimers(); clearInterval(this._tick);
        if (this.room) { try { this.room.destroy(); } catch (e) {  } this.room = null; }
        this.host = null; this.v = null; this.E = null;
    }
};
LiteApps.register('mafia', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Mafia.render(body); }, teardown: () => Mafia.teardown() });
