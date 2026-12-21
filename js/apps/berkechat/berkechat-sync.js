(function () {
    const B = BerkeChat, L_ = BerkeChatLogic, ui = B.ui;

    Object.assign(B.STR, {
        pending: ['Bekliyor', 'Waiting', 'Wartet', 'En attente'],
        syncTag: ['eşitlendi', 'synced', 'synchronisiert', 'synchronisé'],
        syncDone: ['🔄 {n} kaçırılan mesaj eşitlendi', '🔄 {n} missed messages synced', '🔄 {n} verpasste Nachrichten synchronisiert', '🔄 {n} messages manqués synchronisés'],
        outboxDone: ['📨 {n} bekleyen mesaj gönderildi', '📨 {n} waiting messages delivered', '📨 {n} wartende Nachrichten zugestellt', '📨 {n} messages en attente envoyés']
    });

    const openIds = (s) => Object.keys(s.conns).filter(id => s.conns[id] && s.conns[id].open);

    const _sendText = B.sendText;
    B.sendText = function (raw) {
        const ok = _sendText.apply(this, arguments);
        const s = this.s;
        if (!ok || !s || openIds(s).length) return ok;
        const m = s.msgs[s.msgs.length - 1];
        if (m && m.mine && m.kind === 'text') {
            m.status = 'pending';
            ui.updateMsg(m);
            this.persist(true);
        }
        return ok;
    };

    B.flushPending = function (conn) {
        const s = this.s;
        if (!s || !conn || !conn.open) return 0;
        let n = 0;
        s.msgs.forEach(m => {
            if (m.mine && m.kind === 'text' && m.status === 'pending') {
                this.sendTo(conn, { type: 'msg', id: m.id, text: m.text });
                m.status = 'sent';
                ui.updateMsg(m);
                n++;
            }
        });
        if (n) {
            this.persist(true);
            this.addSys(this.tx('outboxDone', { n }));
        }
        return n;
    };

    B.syncAsk = function (conn) {
        const s = this.s;
        if (!s || !conn || !conn.open) return;
        s.syncSeen = s.syncSeen || {};
        if (s.syncSeen[conn.peer]) return;
        s.syncSeen[conn.peer] = true;
        s.syncAsked = s.syncAsked || {};
        s.syncAsked[conn.peer] = true;
        const ids = s.msgs.filter(m => m.kind === 'text' && !(m.mine && m.status === 'pending'))
            .slice(-L_.LIMITS.history).map(m => m.id);
        this.sendTo(conn, { type: 'sync-req', ids });
    };

    B.onPeerReady = function (conn) {
        const s = this.s;
        if (!s || !s.inChat || !conn || !conn.open) return;
        this.flushPending(conn);
        this.syncAsk(conn);
        if (typeof this.deskPeerReady === 'function') this.deskPeerReady(conn);
    };

    B.onSyncReq = function (conn, d) {
        const s = this.s;
        if (!s || !s.inChat || !Array.isArray(d.ids)) return;
        s.syncServed = s.syncServed || {};
        const now = Date.now();
        if (s.syncServed[conn.peer] && now - s.syncServed[conn.peer] < 10000) return;
        s.syncServed[conn.peer] = now;
        const have = new Set(d.ids.slice(0, L_.LIMITS.syncIds).filter(id => L_.isValidId(id)));
        const out = s.msgs.filter(m => m.kind === 'text' && m.text && !have.has(m.id) && !(m.mine && m.status === 'pending'))
            .slice(-L_.LIMITS.sync)
            .map(m => ({
                id: m.id, text: m.text, name: m.name || '', ts: m.ts || 0, time: m.time || '',
                avatar: L_.AVATARS.indexOf(m.avatar) >= 0 ? m.avatar : ''
            }));
        this.sendTo(conn, { type: 'sync-data', msgs: out });
    };

    B.onSyncData = function (conn, d) {
        const s = this.s;
        if (!s || !s.inChat || !s.syncAsked || !s.syncAsked[conn.peer] || !Array.isArray(d.msgs)) return;
        delete s.syncAsked[conn.peer];
        const seen = {};
        const add = [];
        d.msgs.slice(0, L_.LIMITS.sync).forEach(r => {
            if (!r || typeof r !== 'object' || !L_.isValidId(r.id) || seen[r.id] || this.findMsg(r.id)) return;
            const text = L_.cleanText(r.text);
            if (!text) return;
            seen[r.id] = true;
            add.push({
                id: r.id, from: 'sync', mine: false, kind: 'text', text,
                name: L_.cleanName(r.name) || this.tx('unknown'),
                avatar: L_.AVATARS.indexOf(r.avatar) >= 0 ? r.avatar : '👤',
                time: L_.cleanClock(r.time), ts: L_.cleanTs(r.ts, true),
                reactions: {}, status: 'sent', synced: true
            });
        });
        if (!add.length) return;
        s.msgs = L_.insertByTime(s.msgs, add);
        ui.renderAll();
        this.persist(true);
        this.addSys(this.tx('syncDone', { n: add.length }));
    };

    const _onData = B.onData;
    B.onData = function (conn, d) {
        const s = this.s;
        if (!s || !d || typeof d !== 'object' || typeof d.type !== 'string' || s.conns[conn.peer] !== conn) return _onData.apply(this, arguments);
        if (d.type === 'sync-req') return this.onSyncReq(conn, d);
        if (d.type === 'sync-data') return this.onSyncData(conn, d);
        const m0 = s.members[conn.peer], was = !!(m0 && m0.greeted);
        const r = _onData.apply(this, arguments);
        if (d.type === 'hello' && !was) this.onPeerReady(conn);
        return r;
    };

    const _onConnClose = B.onConnClose;
    B.onConnClose = function (conn) {
        const s = this.s;
        if (s && conn && !conn._replaced && s.conns[conn.peer] === conn) {
            if (s.syncSeen) delete s.syncSeen[conn.peer];
            if (s.syncAsked) delete s.syncAsked[conn.peer];
        }
        return _onConnClose.apply(this, arguments);
    };

    const _showChat = ui.showChat;
    ui.showChat = function () {
        const was = this.s && this.s.inChat;
        _showChat.apply(this, arguments);
        const s = this.s;
        if (!s || !s.inChat || was) return;
        Object.keys(s.conns).forEach(id => {
            const m = s.members[id];
            if (m && m.greeted) B.onPeerReady(s.conns[id]);
        });
    };
})();
