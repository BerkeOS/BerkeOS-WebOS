const GameRoom = (function () {
    const ID_RE = /^[a-z0-9]{6}$/;
    const MAX_NAME = 16;
    const BOT_NAMES = ['Ali', 'Ayşe', 'Can', 'Deniz', 'Ece', 'Fatih', 'Gül', 'Hakan', 'İpek', 'Kemal', 'Leyla', 'Mert'];
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const T = (typeof L === 'function') ? L : ((tr, en) => en || tr);

    function myName() {
        try {
            const u = (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername && SystemUsers.getActiveUsername());
            if (u) {
                let dn = u;
                try { dn = SystemUsers.displayName(u) || u; } catch (e) {  }
                return String(dn).slice(0, MAX_NAME);
            }
        } catch (e) {  }
        return 'Berke';
    }
    function cleanAv(a) {
        try {
            if (typeof AvatarUtil === 'undefined') return '';
            const u = AvatarUtil.safeUrl(a); if (u) return u;
            return AvatarUtil.isEmoji(a) ? a : '';
        } catch (e) { return ''; }
    }
    function myAvatar() {
        try { const u = SystemUsers.find(SystemUsers.getActiveUsername()); return cleanAv(u && u.avatar); } catch (e) { return ''; }
    }
    function cleanName(s) {
        const n = String(s == null ? '' : s).replace(/[\u0000-\u001f<>&"']/g, '').trim().slice(0, MAX_NAME);
        return n || tl('l.game_room.player');
    }

    function make(gameId, container, cfg) {
        cfg = cfg || {};
        const H = cfg.hooks || {};
        const MIN = cfg.min || 2, MAX = cfg.max || 8;
        const BOTS = cfg.bots !== false;
        const SOLO_ALONE = !!cfg.soloAlone;
        const SOLO_BOTS = cfg.soloBots != null ? cfg.soloBots : Math.max(1, MIN - 1);
        const PREFIX = 'berkeos-room-' + gameId + '-';
        if (container && getComputedStyle(container).position === 'static') container.style.position = 'relative';
        const fire = (n, a) => { try { if (H[n]) H[n](a, s); } catch (e) { console.error(e); } };

        const s = {
            game: gameId, container, cfg,
            mode: 'idle',
            state: 'idle',
            players: [], me: 0, code: '', error: '',
            peer: null, conn: null, ov: null, _alive: null, _gone: false, _soloN: SOLO_BOTS,

            get isHost() { return this.mode === 'local' || this.mode === 'host'; },
            get online() { return this.mode === 'host' || this.mode === 'guest'; },
            get playing() { return this.state === 'playing'; },

            label: function () {
                if (this.mode === 'host' || this.mode === 'guest') {
                    const n = this.players.filter(p => !p.bot).length;
                    return '🌐 ' + this.code + ' · ' + n + ' ' + tl('l.game_room.players');
                }
                return '';
            },

            _set: function (st, err) {
                this.state = st; this.error = err || '';
                if (this.ov) this._draw();
                fire('roster');
            },
            _ok: function () {
                if (typeof Lite4 === 'undefined' || !Lite4.p2p) { this._set('idle', tl('l.game_room.p2p_module_not_loaded')); return false; }
                if (!Lite4.p2p.allowed()) { this._set('idle', tl('l.game_room.firewall_blocks_network')); return false; }
                return true;
            },
            _uniqueName: function (n) {
                const used = new Set(this.players.map(p => p.name));
                if (!used.has(n)) return n;
                for (let i = 2; i < 99; i++) { const c = (n.slice(0, MAX_NAME - 3) + ' ' + i); if (!used.has(c)) return c; }
                return n;
            },
            _reindex: function () { this.players.forEach((p, i) => { p.id = i; }); },
            _humans: function () { return this.players.filter(p => !p.bot).length; },

            _sendConn: function (c, obj) {
                if (!c || !c.open) return false;
                try { c.send(Object.assign({}, obj, { g: gameId })); return true; } catch (e) { return false; }
            },
            _sendTo: function (p, obj) { return p && p.conn ? this._sendConn(p.conn, obj) : false; },

            _roster: function () {
                if (this.mode === 'host') {
                    for (const p of this.players) {
                        if (p.bot || p.id === this.me) continue;
                        const known = p._avSent || (p._avSent = {});
                        const list = this.players.map(q => {
                            const o = { id: q.id, name: q.name, bot: !!q.bot, left: !!q.left };
                            const av = q.bot ? '' : (q.av || '');
                            if (known[q.id] !== av) { o.av = av; known[q.id] = av; }
                            return o;
                        });
                        this._sendTo(p, { t: 'roster', you: p.id, phase: this.state === 'playing' ? 'playing' : 'lobby', players: list });
                    }
                }
                if (this.ov) this._draw();
                fire('roster');
            },

            push: function () {
                if (!this.isHost || this.state !== 'playing') return;
                for (const p of this.players) {
                    if (p.bot) continue;
                    let v;
                    try { v = H.viewFor ? H.viewFor(p.id) : null; } catch (e) { console.error(e); continue; }
                    if (p.id === this.me) fire2('view', v);
                    else this._sendTo(p, { t: 'view', d: v });
                }
            },

            _beginRound: function () {
                this.state = 'playing'; this.error = '';
                try { if (H.start) H.start(this.players, this); } catch (e) { console.error(e); }
                this._roster();
                this.push();
                this._closeOv();
            },
            startLocal: function (nBots) {
                this._teardownNet();
                const n = SOLO_ALONE ? 0 : Math.max(MIN - 1, Math.min(MAX - 1, nBots == null ? this._soloN : nBots));
                this.mode = 'local'; this.code = ''; this.me = 0;
                this.players = [{ id: 0, name: myName(), bot: false, av: myAvatar() }];
                for (let i = 0; i < n; i++) this._pushBot();
                this._beginRound();
            },
            startGame: function () {
                if (this.mode !== 'host' || this.state !== 'lobby' || this.players.length < MIN) return;
                this._beginRound();
            },
            again: function () {
                if (this.isHost) {
                    if (H.again && !H.again(this.me)) return;
                    this._beginRound();
                } else if (this.mode === 'guest') this._sendConn(this.conn, { t: 'again' });
            },
            act: function (d) {
                if (this.isHost) {
                    if (this.state !== 'playing') return;
                    try { if (H.act) H.act(this.me, d, this); } catch (e) { console.error(e); }
                    this.push();
                } else if (this.mode === 'guest') this._sendConn(this.conn, { t: 'act', d });
            },

            _pushBot: function () {
                const used = new Set(this.players.map(p => p.name));
                const nm = BOT_NAMES.map(n => '🤖 ' + n).find(n => !used.has(n)) || ('🤖 Bot ' + (this.players.length + 1));
                this.players.push({ id: this.players.length, name: nm, bot: true });
            },
            addBot: function () {
                if (this.mode !== 'host' || this.state !== 'lobby' || !BOTS || this.players.length >= MAX) return;
                this._pushBot(); this._roster();
            },
            removePlayer: function (i) {
                if (this.mode !== 'host' || this.state !== 'lobby' || i <= 0 || i >= this.players.length) return;
                const p = this.players[i];
                this.players.splice(i, 1); this._reindex();
                if (p.conn) { this._sendConn(p.conn, { t: 'full', why: 'kicked' }); const c = p.conn; p.conn = null; setTimeout(() => { try { c.close(); } catch (e) {  } }, 250); }
                this._roster();
            },
            _peerGone: function (p) {
                const i = this.players.indexOf(p); if (i < 0) return;
                if (this.state === 'lobby') { this.players.splice(i, 1); this._reindex(); this._roster(); return; }
                p.conn = null; p.bot = true; p.left = true;
                fire('left', p.id);
                this._roster(); this.push();
            },

            create: async function () {
                if (!this._ok()) return;
                this._teardownNet(); this.mode = 'host';
                for (let attempt = 0; attempt < 3; attempt++) {
                    this.code = Lite4.p2p.code();
                    this._set('connecting');
                    try {
                        const peer = await Lite4.p2p.make(PREFIX + this.code);
                        this.peer = peer;
                        const res = await new Promise((resolve) => {
                            peer.on('open', () => resolve('open'));
                            peer.on('error', (e) => resolve(e && e.type === 'unavailable-id' ? 'taken' : 'err:' + ((e && (e.type || e.message)) || '?')));
                            setTimeout(() => resolve('err:timeout'), 15000);
                        });
                        if (res === 'taken') { try { peer.destroy(); } catch (e) {  } this.peer = null; continue; }
                        if (res !== 'open') { this._teardownNet(); this.mode = 'idle'; this._set('idle', '❌ ' + res.slice(4)); return; }
                        peer.on('connection', (c) => this._hostConn(c));
                        peer.on('disconnected', () => { if (!peer.destroyed) { try { peer.reconnect(); } catch (e) {  } } });
                        peer.on('error', () => {  });
                        this.me = 0; this.players = [{ id: 0, name: myName(), bot: false, av: myAvatar() }];
                        this._set('lobby');
                        return;
                    } catch (e) { this._teardownNet(); this.mode = 'idle'; this._set('idle', '❌ PeerJS: ' + (e && e.message)); return; }
                }
                this._teardownNet(); this.mode = 'idle';
                this._set('idle', '❌ ' + tl('l.game_room.could_not_create_a_room_code'));
            },
            _hostConn: function (c) {
                let p = null;
                const kill = () => { try { c.close(); } catch (e) {  } };
                c.on('open', () => { setTimeout(() => { if (!p) kill(); }, 8000); });
                c.on('data', (m) => {
                    if (!m || typeof m !== 'object' || m.g !== gameId || typeof m.t !== 'string') return;
                    if (!p) {
                        if (m.t !== 'hello') return;
                        if (this.state !== 'lobby') { this._sendConn(c, { t: 'full', why: 'started' }); setTimeout(kill, 300); return; }
                        if (this.players.length >= MAX) { this._sendConn(c, { t: 'full', why: 'full' }); setTimeout(kill, 300); return; }
                        p = { id: this.players.length, name: this._uniqueName(cleanName(m.name)), bot: false, conn: c, av: cleanAv(m.av) };
                        this.players.push(p);
                        this._roster();
                        return;
                    }
                    if (this.players.indexOf(p) < 0) return;
                    if (m.t === 'act') {
                        if (this.state !== 'playing' || !m.d || typeof m.d !== 'object') return;
                        try { if (H.act) H.act(p.id, m.d, this); } catch (e) { console.error(e); }
                        this.push();
                    } else if (m.t === 'again') {
                        if (this.state !== 'playing') return;
                        if (H.again && !H.again(p.id)) return;
                        this._beginRound();
                    }
                });
                c.on('close', () => { if (p) this._peerGone(p); });
                c.on('error', () => {  });
            },

            join: async function (code) {
                code = String(code || '').trim().toLowerCase();
                if (!ID_RE.test(code)) { this._set('idle', tl('l.game_room.code_must_be_6_characters')); return; }
                if (!this._ok()) return;
                this._teardownNet(); this.mode = 'guest'; this.code = code; this.players = []; this.me = 0;
                this._set('connecting');
                const fail = (msg) => { this._teardownNet(); this.mode = 'idle'; this.code = ''; this._set('idle', msg); };
                try {
                    const peer = await Lite4.p2p.make();
                    this.peer = peer;
                    peer.on('error', (e) => {
                        if (this.state === 'lobby' || this.state === 'playing') return;
                        const t = e && e.type;
                        fail(t === 'peer-unavailable' ? tl('l.game_room.room_not_found') : '❌ ' + (t || (e && e.message) || '?'));
                    });
                    peer.on('open', () => {
                        const c = peer.connect(PREFIX + code, { reliable: true });
                        this.conn = c;
                        c.on('open', () => this._sendConn(c, { t: 'hello', name: myName(), av: myAvatar() }));
                        c.on('data', (m) => this._guestMsg(m));
                        c.on('close', () => {
                            if (this.mode !== 'guest' || this.conn !== c) return;
                            const was = this.state === 'lobby' || this.state === 'playing';
                            this.conn = null;
                            if (was) { this.state = 'closed'; this.error = tl('l.game_room.room_closed_disconnected'); if (this.ov) this._draw(); else this.open(); fire('closed'); }
                        });
                        c.on('error', () => {  });
                        setTimeout(() => { if (this.state === 'connecting') fail(tl('l.game_room.could_not_connect_timeout')); }, 20000);
                    });
                } catch (e) { fail('❌ PeerJS: ' + (e && e.message)); }
            },
            _guestMsg: function (m) {
                if (!m || typeof m !== 'object' || m.g !== gameId || typeof m.t !== 'string') return;
                if (m.t === 'full') {
                    const why = m.why === 'started' ? tl('l.game_room.the_game_has_already_started')
                        : m.why === 'kicked' ? tl('l.game_room.you_were_removed_from_the_room')
                            : tl('l.game_room.room_is_full');
                    this._teardownNet(); this.mode = 'idle'; this.code = ''; this._set('idle', why);
                } else if (m.t === 'roster') {
                    if (!Array.isArray(m.players) || m.players.length > 16 || !Number.isInteger(m.you)) return;
                    const old = this.players;
                    this.players = m.players.map((q, i) => ({ id: i, name: cleanName(q && q.name), bot: !!(q && q.bot), left: !!(q && q.left), av: (q && q.av !== undefined) ? cleanAv(q.av) : ((old[i] && old[i].av) || '') }));
                    this.me = m.you;
                    const was = this.state, st = m.phase === 'playing' ? 'playing' : 'lobby';
                    this.state = st; this.error = '';
                    if (st === 'playing' && was !== 'playing') this._closeOv();
                    if (this.ov) this._draw();
                    fire('roster');
                } else if (m.t === 'view') {
                    if (this.state !== 'playing') return;
                    fire2('view', m.d);
                }
            },

            _teardownNet: function () {
                try { if (this.conn) this.conn.close(); } catch (e) {  }
                try { for (const p of this.players) if (p.conn) p.conn.close(); } catch (e) {  }
                try { if (this.peer) this.peer.destroy(); } catch (e) {  }
                this.conn = null; this.peer = null;
            },
            leave: function () {
                this._teardownNet();
                this.mode = 'idle'; this.state = 'idle'; this.players = []; this.code = ''; this.error = ''; this.me = 0;
                fire('closed');
                if (this.ov) this._draw();
            },
            destroy: function () {
                this._gone = true; clearInterval(this._alive);
                this._teardownNet(); this._closeOv();
                this.mode = 'idle'; this.state = 'idle'; this.players = [];
                fire('destroy');
            },

            open: function () { if (!this.ov) this._mkOv(); this._draw(); },
            openLobby: function () { this.open(); },
            _closeOv: function () { if (this.ov) { this.ov.remove(); this.ov = null; } },
            _mkOv: function () {
                const ov = document.createElement('div');
                ov.className = 'groom-ov';
                const hd = this.container.querySelector('.window-header');
                const top = hd ? (hd.offsetTop + hd.offsetHeight) : 0;
                ov.style.cssText = 'position:absolute;top:' + top + 'px;left:0;right:0;bottom:0;z-index:60;background:rgba(5,8,18,.84);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;overflow:auto;';
                ov.addEventListener('mousedown', (e) => e.stopPropagation());
                ov.addEventListener('keydown', (e) => e.stopPropagation());
                this.container.appendChild(ov);
                this.ov = ov;
            },
            _draw: function () {
                const ov = this.ov; if (!ov) return;
                const btn = 'padding:8px 14px;border:0;border-radius:9px;cursor:pointer;font:600 13px system-ui;background:rgba(255,255,255,.14);color:#fff;';
                const pri = 'padding:9px 16px;border:0;border-radius:9px;cursor:pointer;font:700 13px system-ui;background:#00D4FF;color:#04202a;';
                const dis = 'opacity:.45;cursor:default;';
                const inp = 'padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);color:#fff;font:600 14px ui-monospace,Consolas,monospace;';
                const st = this.state, title = cfg.title || gameId;
                const playersHtml = () => {
                    const canEdit = this.mode === 'host' && st === 'lobby';
                    return `<div style="display:flex;flex-direction:column;gap:5px;width:100%;max-width:300px;">` + this.players.map((p, i) => {
                        const tag = i === 0 ? ` <span style="opacity:.55;font-size:11px;">(host)</span>` : '';
                        const you = i === this.me && this.mode !== 'idle' ? ` <span style="color:#7fe0ff;font-size:11px;">(${esc(tl('l.game_room.you'))})</span>` : '';
                        const x = canEdit && i > 0 ? `<button class="gr-rm" data-i="${i}" style="${btn}padding:2px 8px;" title="${esc(tl('l.game_room.remove'))}">✕</button>` : '';
                        const a = p.av || '', chip = a.indexOf('data:image/') === 0
                            ? `<span style="width:24px;height:24px;border-radius:50%;flex:none;background:url('${a}') center/cover;"></span>`
                            : `<span style="width:24px;height:24px;border-radius:50%;flex:none;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:14px;">${a ? esc(a) : (p.bot ? '🤖' : '👤')}</span>`;
                        return `<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:9px;background:rgba(255,255,255,.07);text-align:left;">${chip}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}${tag}${you}${p.left ? ' 🔌' : ''}</span>${x}</div>`;
                    }).join('') + `</div>`;
                };
                let body = '';
                if (st === 'idle' || st === 'closed') {
                    const opts = [];
                    for (let n = Math.max(MIN - 1, 1); n <= MAX - 1; n++) opts.push(`<option value="${n}" ${n === this._soloN ? 'selected' : ''}>${n} ${esc(tl('l.game_room.bot_s'))}</option>`);
                    const solo = SOLO_ALONE
                        ? `<button class="gr-solo" style="${pri}">🙋 ${esc(tl('l.game_room.play_solo'))}</button>`
                        : (BOTS ? `<div style="display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;"><button class="gr-solo" style="${pri}">🤖 ${esc(tl('l.game_room.vs_bots'))}</button><select class="gr-bots" style="${inp}font-size:13px;">${opts.join('')}</select></div>` : '');
                    body = `${solo}
                        <div style="opacity:.55;font-size:12px;">${esc(tl('l.game_room.or_with_friends_p2p'))}</div>
                        <div><button class="gr-create" style="${btn}">🏠 ${esc(tl('l.game_room.create_room'))}</button></div>
                        <div style="display:flex;gap:8px;justify-content:center;">
                        <input class="gr-code" maxlength="6" placeholder="${esc(tl('l.game_room.room_code'))}" style="${inp}width:112px;text-transform:lowercase;text-align:center;">
                        <button class="gr-join" style="${btn}">${esc(tl('l.game_room.join'))}</button></div>
                        <div style="opacity:.5;font-size:11.5px;">${esc(tl('l.game_room.min_max_players', { min: MIN, max: MAX }))}</div>`;
                } else if (st === 'connecting') {
                    body = `<div style="font-size:26px;">⏳</div><div style="opacity:.8;">${esc(tl('l.game_room.connecting'))}</div><button class="gr-leave" style="${btn}">${esc(tl('l.game_room.cancel'))}</button>`;
                } else if (st === 'lobby') {
                    const isHost = this.mode === 'host', ready = this.players.length >= MIN;
                    body = `<div style="opacity:.7;font-size:12px;">${esc(tl('l.game_room.room_code'))}</div>
                        <div style="font:700 30px ui-monospace,Consolas,monospace;letter-spacing:4px;">${esc(this.code)}</div>
                        <div style="display:flex;gap:8px;justify-content:center;"><button class="gr-copy" style="${btn}">📋 ${esc(tl('l.game_room.copy'))}</button></div>
                        ${playersHtml()}
                        <div style="opacity:.7;font-size:12px;">${esc(this.players.length)}/${MAX} ${esc(tl('l.game_room.players_2'))}${isHost && !ready ? ' · ' + esc(tl('l.game_room.at_least_min_needed', { min: MIN })) : ''}</div>
                        ${isHost ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                            ${BOTS ? `<button class="gr-addbot" style="${btn}${this.players.length >= MAX ? dis : ''}">🤖 + Bot</button>` : ''}
                            <button class="gr-start" style="${pri}${ready ? '' : dis}">▶ ${esc(tl('l.game_room.start'))}</button></div>`
                            : `<div style="opacity:.8;font-size:12.5px;">⏳ ${esc(tl('l.game_room.the_game_opens_when_the_host_starts'))}</div>`}
                        <button class="gr-leave" style="${btn}">${esc(tl('l.game_room.leave_room'))}</button>`;
                } else if (st === 'playing') {
                    body = `${this.code ? `<div style="font:700 22px ui-monospace,Consolas,monospace;letter-spacing:3px;">${esc(this.code)}</div>` : ''}
                        ${playersHtml()}
                        <button class="gr-leave" style="${btn}">${esc(this.mode === 'local' ? tl('l.game_room.back_to_menu') : tl('l.game_room.leave_room'))}</button>`;
                }
                const extra = (cfg.extra && (st === 'idle' || st === 'closed' || (st === 'lobby' && this.mode === 'host'))) ? cfg.extra(this) : '';
                const err = this.error ? `<div style="color:#ff9a9a;font-size:12.5px;">${esc(this.error)}</div>` : '';
                ov.innerHTML = `<div style="min-width:260px;max-width:350px;width:100%;padding:18px 20px;border-radius:16px;background:#12182b;border:1px solid rgba(255,255,255,.14);color:#fff;font:13px system-ui,sans-serif;display:flex;flex-direction:column;gap:11px;align-items:center;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);">
                    <b style="font-size:16px;">${esc(title)}</b>${extra}${body}${err}
                    <button class="gr-close" style="${btn}background:transparent;opacity:.7;font-weight:500;">${esc(tl('l.game_room.close'))}</button></div>`;
                const q = (c) => ov.querySelector(c);
                if (q('.gr-solo')) q('.gr-solo').onclick = () => { const sel = q('.gr-bots'); if (sel) this._soloN = +sel.value; this.startLocal(); };
                if (q('.gr-create')) q('.gr-create').onclick = () => this.create();
                if (q('.gr-join')) q('.gr-join').onclick = () => this.join(q('.gr-code').value);
                if (q('.gr-code')) q('.gr-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.join(e.target.value); });
                if (q('.gr-leave')) q('.gr-leave').onclick = () => this.leave();
                if (q('.gr-close')) q('.gr-close').onclick = () => this._closeOv();
                if (q('.gr-copy')) q('.gr-copy').onclick = () => { try { navigator.clipboard.writeText(this.code); } catch (e) {  } };
                if (q('.gr-addbot')) q('.gr-addbot').onclick = () => this.addBot();
                if (q('.gr-start')) q('.gr-start').onclick = () => this.startGame();
                ov.querySelectorAll('.gr-rm').forEach(b => { b.onclick = () => this.removePlayer(+b.dataset.i); });
                if (extra && cfg.extraBind) { try { cfg.extraBind(ov, this); } catch (e) { console.error(e); } }
            }
        };

        function fire2(n, a) { try { if (H[n]) H[n](a, s); } catch (e) { console.error(e); } }

        s._alive = setInterval(() => { if (container && !document.body.contains(container)) s.destroy(); }, 3000);
        return s;
    }

    return { make, cleanName };
})();
window.GameRoom = GameRoom;
