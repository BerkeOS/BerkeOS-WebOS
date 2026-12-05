const Collab = {
    host: null, peer: null, conns: [], isHost: false, code: '', me: '', doc: '', _tx: 0, _send: null, tab: 'doc', chat: [], files: [], scores: {},
    MAXF: 25 * 1024 * 1024,
    CHUNK: 48 * 1024, BIGMSG: 96 * 1024, WIRE: 120e6, MAXASM: 3, _cid: 0,

    render: function (body) {
        this.host = body;
        this.me = (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername && SystemUsers.getActiveUsername()) || 'Berke';
        body.innerHTML = '<div class="l4 cb-root"></div>';
        this.draw();
    },
    $: function (s) { return this.host && this.host.querySelector(s); },
    status: function (m) { const e = this.$('.cb-status'); if (e) e.textContent = m || ''; },

    draw: function () {
        const root = this.$('.cb-root'); if (!root) return;
        if (!this.peer) {
            root.innerHTML = `<div class="l4-row"><h3>🤝 ${tl('l.collab.collab_room_p2p')}</h3></div>
              <div class="l4-mut">${tl('l.collab.edit_one_document_together_chat_and')}</div>
              <div class="l4-card l4-row"><button class="pri cb-new">➕ ${tl('l.game_p2p.create_room')}</button></div>
              <div class="l4-card l4-row"><input class="cb-code" maxlength="6" placeholder="${tl('l.collab.6_char_room_code')}" style="width:170px;text-transform:lowercase"><button class="cb-join">🔗 ${tl('l.airdrop.join')}</button></div>
              <div class="cb-status l4-mut"></div>`;
            this.$('.cb-new').onclick = () => this.create();
            this.$('.cb-join').onclick = () => this.join(this.$('.cb-code').value.trim().toLowerCase());
            return;
        }
        root.innerHTML = `<div class="l4-row"><h3>🤝 ${tl('l.collab.room')}: <code style="user-select:all">${this.code}</code></h3><span class="l4-mut cb-peers"></span><span class="l4-grow"></span><button class="dng cb-leave">${tl('l.collab.leave')}</button></div>
          <div class="l4-tabs"><button data-t="doc">📝 ${tl('l.collab.document')}</button><button data-t="chat">💬 ${tl('l.collab.chat')}</button><button data-t="folder">📁 ${tl('l.collab.folder')}</button><button data-t="files">📎 ${tl('l.collab.files')}</button></div>
          <div class="cb-pane l4-grow" style="display:flex;flex-direction:column;min-height:180px"></div><div class="cb-status l4-mut"></div>`;
        this.$('.cb-leave').onclick = () => this.leave();
        root.querySelectorAll('.l4-tabs button').forEach(b => { b.onclick = () => { this.tab = b.dataset.t; this.pane(); }; });
        this.pane(); this.peers();
    },
    peers: function () { const e = this.$('.cb-peers'); if (e) e.textContent = '👥 ' + (this.conns.length + 1); },
    pane: function () {
        const p = this.$('.cb-pane'); if (!p) return;
        this.host.querySelectorAll('.l4-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === this.tab));
        if (this.tab === 'doc') {
            p.innerHTML = '<textarea class="cb-doc l4-grow" spellcheck="false" style="height:100%;min-height:180px"></textarea><div class="l4-row" style="margin-top:6px"><button class="cb-save">💾 ' + tl('l.collab.save_to_file') + '</button></div>';
            const ta = p.querySelector('.cb-doc'); ta.value = this.doc;
            ta.oninput = () => { this.doc = ta.value; clearTimeout(this._send); this._send = setTimeout(() => this.bcast({ t: 'doc', text: this.doc }), 120); };
            p.querySelector('.cb-save').onclick = () => { const n = 'ortak-' + this.code + '.txt'; try { VirtualFS.createFile(n, this.doc) ? LiteUI.notify('💾', n, '💾', true) : VirtualFS.writeFile(n, this.doc); } catch (e) {} };
        } else if (this.tab === 'chat') {
            p.innerHTML = '<div class="cb-log l4-grow" style="overflow:auto"></div><div class="l4-row"><input class="cb-msg l4-grow"><button class="pri cb-snd">➤</button></div>';
            const log = p.querySelector('.cb-log');
            log.innerHTML = this.chat.map(m => `<div><b>${LiteUI.esc(m.who)}:</b> ${LiteUI.esc(m.text)}</div>`).join(''); log.scrollTop = 1e9;
            const send = () => { const i = p.querySelector('.cb-msg'); const v = i.value.trim(); if (!v) return; i.value = ''; this.addChat(this.me, v); this.bcast({ t: 'chat', who: this.me, text: v }); };
            p.querySelector('.cb-snd').onclick = send; p.querySelector('.cb-msg').onkeydown = e => { if (e.key === 'Enter') send(); };
        } else if (this.tab === 'folder') {
            if (window.SharedFolder) SharedFolder.renderPane(p);
        } else {
            p.innerHTML = `<div class="l4-row"><input type="file" class="cb-file"><button class="pri cb-fs">📤 ${tl('l.berkestudio.send')}</button><span class="l4-mut">≤ 25 MB</span></div><div class="cb-fl l4-grow" style="overflow:auto;margin-top:8px"></div>`;
            const fl = p.querySelector('.cb-fl');
            const rend = () => { fl.innerHTML = ''; this.files.forEach(f => { const r = document.createElement('div'); r.className = 'l4-card l4-row'; r.style.margin = '3px 0'; r.innerHTML = `<span class="l4-grow">${LiteUI.esc(f.name)} <span class="l4-mut">(${LiteUI.fmtSize(f.size)} · ${LiteUI.esc(f.who)})</span></span><button>⬇️</button>`; r.querySelector('button').onclick = () => { const a = document.createElement('a'); a.href = f.data; a.download = f.name; a.click(); }; fl.appendChild(r); }); };
            rend();
            p.querySelector('.cb-fs').onclick = () => {
                const f = p.querySelector('.cb-file').files[0]; if (!f) return;
                if (f.size > this.MAXF) { this.status(tl('l.collab.file_over_25_mb')); return; }
                const rd = new FileReader(); rd.onload = () => { const m = { t: 'file', name: f.name, size: f.size, who: this.me, data: rd.result }; this.files.push(m); this.bcast(m); rend(); Lite4.count('shares'); }; rd.readAsDataURL(f);
            };
        }
    },
    setScores: function (who, items) {
        const num = (v) => (v == null || !isFinite(+v)) ? null : Math.max(-1e9, Math.min(1e9, +v));
        this.scores[who] = { ts: Date.now(), items: items.slice(0, 20).map(i => ({ id: String((i && i.id) || '').slice(0, 40), name: String((i && i.name) || '').slice(0, 40), high: num(i && i.high), low: num(i && i.low), wins: Math.max(0, Math.min(1e6, (+(i && i.wins)) | 0)), plays: Math.max(0, Math.min(1e6, (+(i && i.plays)) | 0)) })) };
        try { if (typeof GameHub !== 'undefined' && GameHub.host && GameHub.host.isConnected) GameHub.render(GameHub.host); } catch (e) {  }
    },
    shareScores: function () {
        if (!this.peer || !window.Lite5) return false;
        const items = Lite5.games.snapshot();
        this.setScores(this.me, items); this.bcast({ t: 'score', who: this.me, items });
        return true;
    },
    inRoom: function () { return !!(this.peer && this.code); },
    addChat: function (who, text) { this.chat.push({ who, text }); if (this.tab === 'chat') this.pane(); },

    applyDoc: function (text) {
        const ta = this.$('.cb-doc'); const old = this.doc; this.doc = text;
        if (!ta) return;
        let a = 0; while (a < old.length && a < text.length && old[a] === text[a]) a++;
        let b = 0; while (b < old.length - a && b < text.length - a && old[old.length - 1 - b] === text[text.length - 1 - b]) b++;
        const s = ta.selectionStart, e = ta.selectionEnd, delta = text.length - old.length, chEnd = old.length - b;
        ta.value = text;
        const mv = (pos) => pos <= a ? pos : (pos >= chEnd ? pos + delta : a);
        try { ta.setSelectionRange(Math.max(0, mv(s)), Math.max(0, mv(e))); } catch (x) {}
    },

    bcast: function (msg, except) { this.conns.forEach(c => { if (c !== except && c.open) { try { this.tx(c, msg); } catch (e) {} } }); },
    _dcOf: function (c) { return c.dataChannel || c._dc || null; },
    _big: function (m) { return !!m && typeof m === 'object' && ['content', 'data', 'text'].some(k => typeof m[k] === 'string' && m[k].length > this.BIGMSG); },
    tx: function (c, m) {
        if (!c) return Promise.resolve();
        if (!c.__q && !this._big(m)) { try { if (c.open) c.send(m); } catch (e) {} return Promise.resolve(); }
        const p = (c.__q || Promise.resolve()).then(() => this._txNow(c, m)).catch(() => {});
        c.__q = p;
        p.then(() => { if (c.__q === p) c.__q = null; });
        return p;
    },
    _txNow: async function (c, m) {
        if (!c.open) return;
        if (!this._big(m)) { c.send(m); return; }
        const s = JSON.stringify(m);
        if (s.length > this.WIRE) return;
        const n = Math.ceil(s.length / this.CHUNK), id = (++this._cid).toString(36) + Math.random().toString(36).slice(2, 6), dc = this._dcOf(c);
        for (let i = 0; i < n; i++) {
            if (!c.open) return;
            if (dc) { let g = 0; while (dc.bufferedAmount > 1024 * 1024 && dc.readyState === 'open' && g++ < 700) await new Promise(r => setTimeout(r, 30)); }
            else if (i % 8 === 7) await new Promise(r => setTimeout(r, 20));
            c.send({ t: 'cx', id, i, n, s: s.slice(i * this.CHUNK, (i + 1) * this.CHUNK) });
        }
    },
    _rxChunk: function (c, m) {
        const id = String(m.id || '').slice(0, 24), i = m.i | 0, n = m.n | 0;
        if (!id || typeof m.s !== 'string' || m.s.length > this.CHUNK + 8 || n < 1 || n * this.CHUNK > this.WIRE + this.CHUNK || i < 0 || i >= n) return;
        const st = c.__rx || (c.__rx = {});
        let a = st[id];
        if (!a) { if (i !== 0 || Object.keys(st).length >= this.MAXASM) return; a = st[id] = { n, parts: [], got: 0, t: 0 }; }
        if (a.n !== n || i !== a.got) { clearTimeout(a.t); delete st[id]; return; }
        a.parts.push(m.s); a.got++; clearTimeout(a.t);
        if (a.got < n) { a.t = setTimeout(() => { delete st[id]; }, 60000); return; }
        delete st[id];
        let msg; try { msg = JSON.parse(a.parts.join('')); } catch (e) { return; }
        if (msg && typeof msg === 'object' && msg.t !== 'cx') this.onData(c, msg);
    },
    onData: function (c, m) {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'cx') { this._rxChunk(c, m); return; }
        if (m.t === 'doc' && typeof m.text === 'string' && m.text.length < 2e6) { this.applyDoc(m.text); if (this.isHost) this.bcast(m, c); }
        else if (m.t === 'chat' && typeof m.text === 'string') { this.addChat(String(m.who || '?').slice(0, 30), m.text.slice(0, 2000)); if (this.isHost) this.bcast(m, c); }
        else if (m.t === 'file' && typeof m.data === 'string' && m.data.startsWith('data:') && m.data.length < this.MAXF * 1.5) {
            this.files.push({ name: String(m.name || 'file').slice(0, 120), size: +m.size || 0, who: String(m.who || '?').slice(0, 30), data: m.data }); if (this.tab === 'files') this.pane();
            LiteUI.notify('📎', String(m.name || ''), '📎', true); if (this.isHost) this.bcast(m, c);
        }
        else if (m.t === 'sf') { if (window.SharedFolder) SharedFolder.onMsg(c, m); }
        else if (m.t === 'score' && Array.isArray(m.items)) { this.setScores(String(m.who || '?').slice(0, 30), m.items); if (this.isHost) this.bcast(m, c); }
        else if (m.t === 'sync' && !this.isHost) { this.applyDoc(String(m.text || '')); this.chat = Array.isArray(m.chat) ? m.chat.slice(-100) : this.chat; }
    },
    wire: function (c) {
        c.on('open', () => { if (this.isHost) { this.tx(c, { t: 'sync', text: this.doc, chat: this.chat.slice(-100) }); this.addChat('•', tl('l.collab.someone_joined')); } this.peers(); if (window.SharedFolder) { if (this.isHost) SharedFolder.onPeerOpen(c); else SharedFolder.onHostOpen(c); } });
        c.on('data', m => this.onData(c, m));
        c.on('close', () => { this.conns = this.conns.filter(x => x !== c); this.peers(); if (window.SharedFolder) SharedFolder.onPeerClose(c); if (!this.isHost) { this.status(tl('l.game_p2p.disconnected')); } });
        this.conns.push(c);
    },
    ok: function () { if (!Lite4.p2p.allowed()) { this.status(tl('l.game_p2p.firewall_blocks_network')); return false; } return true; },
    create: async function () {
        if (!this.ok()) return;
        this.status('⏳'); this.code = Lite4.p2p.code(); this.isHost = true;
        try {
            const peer = await Lite4.p2p.make('berkeos-collab-' + this.code); this.peer = peer;
            peer.on('connection', c => this.wire(c));
            peer.on('open', () => { this.doc = Lite4._pendingRoomText || ''; Lite4._pendingRoomText = ''; this.draw(); if (window.SharedFolder) SharedFolder.start(true, this.code, this.me); });
            peer.on('error', e => { this.status('❌ ' + (e.type || e.message)); if (!peer.open) { this.peer = null; this.isHost = false; } });
        } catch (e) { this.peer = null; this.isHost = false; this.status('❌ PeerJS: ' + e.message); }
    },
    join: async function (code) {
        if (!/^[a-z0-9]{6}$/.test(code)) { this.status(tl('l.game_p2p.code_must_be_6_characters')); return; }
        if (!this.ok()) return;
        this.status('⏳'); this.code = code; this.isHost = false;
        try {
            const peer = await Lite4.p2p.make(); this.peer = peer;
            peer.on('open', () => { const c = peer.connect('berkeos-collab-' + code, { reliable: true }); if (window.SharedFolder) SharedFolder.start(false, code, this.me); this.wire(c); c.on('open', () => { this.draw(); }); setTimeout(() => { if (!c.open && this.peer === peer) { this.status(tl('l.collab.could_not_reach_room')); this.leave(true); } }, 15000); });
            peer.on('error', e => this.status('❌ ' + (e.type || e.message)));
        } catch (e) { this.peer = null; this.status('❌ PeerJS: ' + e.message); }
    },
    leave: function (keepMsg) {
        if (window.SharedFolder) SharedFolder.stop();
        try { this.conns.forEach(c => c.close()); if (this.peer) this.peer.destroy(); } catch (e) {}
        this.peer = null; this.conns = []; this.isHost = false; this.doc = ''; this.chat = []; this.files = []; this.scores = {};
        this.draw();
    },
    teardown: function () { this.leave(); this.host = null; }
};
LiteApps.register('collab', { setup: (win, body) => Collab.render(body), teardown: () => Collab.teardown() });
