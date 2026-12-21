Object.assign(BerkeChat, {
    peerConfig: function() {
        return {
            debug: 1,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                    { urls: 'stun:global.stun.twilio.com:3478' },
                    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
                    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
                    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
                ],
                iceCandidatePoolSize: 10
            }
        };
    },

    netAllowed: function() {
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('berkechat')) { this.ui.toast(this.tx('netBlocked')); return false; }
        return true;
    },

    loadPeerLib: function() {
        if (window.Peer) return Promise.resolve();
        if (this._libP) return this._libP;
        this._libP = new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = this.PEER_LIB_URL;
            sc.async = true;
            sc.onload = () => window.Peer ? resolve() : reject(new Error('Peer'));
            sc.onerror = () => reject(new Error('load'));
            document.head.appendChild(sc);
            setTimeout(() => reject(new Error('timeout')), 20000);
        }).catch(e => { this._libP = null; throw e; });
        return this._libP;
    },
    ensureNet: async function() {
        if (!this.netAllowed()) return false;
        try { await this.loadPeerLib(); return true; }
        catch (e) { this.ui.toast(this.tx('libFail')); return false; }
    },

    makePeer: function(fixedId) {
        const s = this.s;
        const peer = fixedId ? new window.Peer(fixedId, this.peerConfig()) : new window.Peer(this.peerConfig());
        s.peer = peer;
        peer.on('connection', c => this.setupConn(c, false));
        peer.on('call', call => this.onIncomingCall(call));
        peer.on('error', err => this.onPeerError(err));
        peer.on('disconnected', () => { if (!peer.destroyed) { try { peer.reconnect(); } catch (e) {} } });
        return peer;
    },

    createRoom: async function() {
        const s = this.s;
        if (!s || s.peer || s.connecting) return;
        s.connecting = true;
        const ok = await this.ensureNet();
        if (this.s !== s) return;
        s.connecting = false;
        if (!ok) return;
        s.isHost = true;
        s.step = 'host';
        this.ui.renderSetup();
        const peer = this.makePeer();
        peer.on('open', id => {
            s.myId = id; s.hostId = id; s.roomCode = id; s.createdHere = true;
            s.members[id] = { name: s.profile.name, avatar: s.profile.avatar, isMe: true, isHost: true, greeted: true };
            if (s.inChat) { this.ensureRoom(); this.ui.refreshRoomTitle(); }
            this.ui.setHostCode(id);
            this.ui.renderMembers(); this.ui.updateHeader();
        });
    },

    joinRoom: async function(code) {
        const s = this.s, L_ = BerkeChatLogic;
        if (!s || s.peer || s.connecting) return;
        code = String(code || '').trim();
        if (!code) return this.ui.toast(this.tx('enterCode'));
        if (!L_.isPeerCode(code)) return this.ui.toast(this.tx('codeBad'));
        s.connecting = true;
        const ok = await this.ensureNet();
        if (this.s !== s) return;
        s.connecting = false;
        if (!ok) return;
        s.isHost = false; s.hostId = code; s.roomCode = code;
        const peer = this.makePeer();
        peer.on('open', id => {
            s.myId = id;
            s.members[id] = { name: s.profile.name, avatar: s.profile.avatar, isMe: true, isHost: false, greeted: true };
            const c = peer.connect(code, { metadata: { name: s.profile.name, avatar: this.metaAvatar() }, reliable: true });
            this.setupConn(c, true);
            clearTimeout(s.joinTimer);
            s.joinTimer = setTimeout(() => {
                if (this.s === s && !s.inChat) { this.ui.toast(this.tx('roomNotFound')); this.resetNet(s.joinFallback || 'join'); }
            }, 20000);
        });
    },

    onPeerError: function(err) {
        const s = this.s; if (!s) return;
        const type = (err && err.type) || 'unknown';
        if (type === 'peer-unavailable') {
            if (!s.inChat) { this.ui.toast(this.tx('roomNotFound')); this.resetNet(s.joinFallback || 'join'); }
            return;
        }
        console.warn('BerkeChat peer error:', type);
        this.ui.toast(type === 'unavailable-id' ? this.tx('roomIdBusy') : this.tx('errPrefix', { e: type }));
        if (!s.inChat && ['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id', 'browser-incompatible'].indexOf(type) >= 0) {
            this.resetNet(s.isHost ? 'choice' : (s.joinFallback || 'join'));
        }
    },

    resetNet: function(step) {
        const s = this.s; if (!s) return;
        clearTimeout(s.joinTimer);
        Object.keys(s.conns).forEach(id => { try { s.conns[id]._replaced = true; s.conns[id].close(); } catch (e) {} });
        if (s.peer) { try { s.peer.destroy(); } catch (e) {} }
        s.peer = null; s.conns = {}; s.members = {}; s.myId = null; s.hostId = null; s.isHost = false; s.connecting = false;
        s.roomCode = null; s.roomId = null; s.createdHere = false; s.locked = false; s.known = {}; s.offline = false; s.joinFallback = 'join';
        s.step = step || 'choice';
        this.ui.renderSetup();
    },

    setupConn: function(conn, iAmJoiner) {
        const L_ = BerkeChatLogic;
        conn.on('open', () => {
            const s = this.s; if (!s || !s.peer) { try { conn.close(); } catch (e) {} return; }
            const pid = conn.peer;
            const verdict = L_.connDecision({ joiner: iAmJoiner, outgoing: !!conn._out, hasConn: !!s.conns[pid], known: !!s.known[pid], locked: s.locked, count: Object.keys(s.conns).length });
            if (verdict !== 'ok') {
                try { conn.send({ type: verdict === 'locked' ? 'locked' : 'full' }); } catch (e) {}
                setTimeout(() => { try { conn.close(); } catch (e) {} }, 300);
                return;
            }
            s.known[pid] = true;
            if (s.conns[pid] && s.conns[pid] !== conn) { s.conns[pid]._replaced = true; try { s.conns[pid].close(); } catch (e) {} }
            s.conns[pid] = conn;
            const m = s.members[pid] || (s.members[pid] = {});
            const md = conn.metadata || {};
            if (!m.name) { m.name = L_.cleanName(md.name); m.avatar = L_.cleanAvatar(md.avatar); }
            m.isHost = (pid === s.hostId);
            try { conn.send({ type: 'hello', name: s.profile.name, avatar: s.profile.avatar }); } catch (e) {}
            if (iAmJoiner && pid === s.hostId) { clearTimeout(s.joinTimer); this.ui.showChat(); }
            else if (s.isHost && !s.inChat) setTimeout(() => { if (this.s === s && !s.inChat) this.ui.showChat(); }, 400);
            this.ui.renderMembers(); this.ui.updateHeader();
        });
        conn.on('data', d => this.onData(conn, d));
        conn.on('close', () => this.onConnClose(conn));
        conn.on('error', e => console.warn('BerkeChat conn error:', e && e.type));
    },

    onConnClose: function(conn) {
        const s = this.s; if (!s) return;
        const pid = conn.peer;
        if (conn._replaced || s.conns[pid] !== conn) return;
        const m = s.members[pid];
        const name = (m && m.name) || this.tx('unknown');
        const wasGreeted = !!(m && m.greeted);
        delete s.conns[pid]; delete s.members[pid];
        if (!s.inChat) {
            if (!s.isHost && pid === s.hostId) { this.ui.toast(this.tx('roomNotFound')); this.resetNet(s.joinFallback || 'join'); }
            return;
        }
        if (wasGreeted) this.addSys(this.tx('left', { name }));
        if (pid === s.hostId && !s.isHost) {
            const cand = Object.keys(s.members).sort();
            if (cand.length) {
                s.hostId = cand[0]; s.isHost = (s.hostId === s.myId);
                Object.keys(s.members).forEach(id => { s.members[id].isHost = (id === s.hostId); });
                this.addSys(this.tx('newHost', { name: s.members[s.hostId].name || this.tx('unknown') }));
            }
        }
        this.ui.renderMembers(); this.ui.updateHeader();
    },

    broadcast: function(data) {
        const s = this.s; if (!s) return;
        Object.keys(s.conns).forEach(id => {
            const c = s.conns[id];
            if (c && c.open) { try { c.send(data); } catch (e) {} }
        });
    },
    sendTo: function(conn, data) { try { if (conn && conn.open) conn.send(data); } catch (e) {} },

    announce: function(newPeerId) {
        const s = this.s;
        Object.keys(s.conns).forEach(id => {
            if (id !== newPeerId && s.conns[id] && s.conns[id].open) this.sendTo(s.conns[id], { type: 'announce', peerId: newPeerId });
        });
    },

    onData: function(conn, d) {
        const s = this.s, L_ = BerkeChatLogic;
        if (!s || !d || typeof d !== 'object' || typeof d.type !== 'string') return;
        const pid = conn.peer;
        if (s.conns[pid] !== conn) return;
        const mem = s.members[pid] || {};

        switch (d.type) {
            case 'hello': {
                const m = s.members[pid] || (s.members[pid] = {});
                const first = !m.greeted;
                m.name = L_.cleanName(d.name) || this.tx('unknown');
                m.avatar = L_.cleanAvatar(d.avatar);
                m.isHost = (pid === s.hostId);
                m.greeted = true;
                if (first) {
                    this.addSys(this.tx('joined', { name: m.name }));
                    if (s.isHost) this.announce(pid);
                }
                this.ui.renderMembers(); this.ui.updateHeader();
                break;
            }
            case 'announce': {
                if (pid !== s.hostId || !L_.isPeerCode(d.peerId) || d.peerId === s.myId || s.conns[d.peerId]) break;
                if (Object.keys(s.conns).length >= L_.LIMITS.members - 1) { this.ui.toast(this.tx('roomFull', { n: L_.LIMITS.members })); break; }
                const c = s.peer.connect(d.peerId, { metadata: { name: s.profile.name, avatar: this.metaAvatar() }, reliable: true });
                c._out = true;
                this.setupConn(c, false);
                break;
            }
            case 'lock': {
                if (pid !== s.hostId || typeof d.locked !== 'boolean') break;
                if (s.locked !== d.locked) {
                    s.locked = d.locked;
                    this.addSys(this.tx(d.locked ? 'roomLockedSys' : 'roomUnlockedSys', { name: mem.name || this.tx('unknown') }));
                    this.ui.updateHeader(); this.ui.renderMembers();
                }
                break;
            }
            case 'locked':
                if (!s.inChat) { this.ui.toast(this.tx('roomLockedErr')); this.resetNet(s.joinFallback || 'join'); }
                break;
            case 'full':
                if (!s.inChat) { this.ui.toast(this.tx('roomFull', { n: L_.LIMITS.members })); this.resetNet(s.joinFallback || 'join'); }
                break;
            case 'msg': {
                const text = L_.cleanText(d.text);
                if (!text || !L_.isValidId(d.id) || this.findMsg(d.id)) break;
                const m = this.addMessage({ id: d.id, from: pid, mine: false, kind: 'text', text, name: mem.name || this.tx('unknown'), avatar: mem.avatar || '👤', time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
                this.sendTo(conn, { type: 'read', msgId: d.id });
                this.incomingFx(m);
                break;
            }
            case 'image': {
                const url = L_.safeImageUrl(d.dataUrl);
                if (!url || !L_.isValidId(d.id) || this.findMsg(d.id)) break;
                const m = this.addMessage({ id: d.id, from: pid, mine: false, kind: 'image', dataUrl: url, name: mem.name || this.tx('unknown'), avatar: mem.avatar || '👤', time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
                this.sendTo(conn, { type: 'read', msgId: d.id });
                this.incomingFx(m);
                break;
            }
            case 'voice': {
                const url = L_.safeAudioUrl(d.dataUrl);
                if (!url || !L_.isValidId(d.id) || this.findMsg(d.id)) break;
                const m = this.addMessage({ id: d.id, from: pid, mine: false, kind: 'voice', dataUrl: url, duration: L_.cleanDuration(d.duration), name: mem.name || this.tx('unknown'), avatar: mem.avatar || '👤', time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
                this.sendTo(conn, { type: 'read', msgId: d.id });
                this.incomingFx(m);
                break;
            }
            case 'typing':
                this.ui.showTyping(pid);
                break;
            case 'reaction': {
                const m = this.findMsg(d.msgId);
                if (m && L_.toggleReaction(m, d.emoji, pid)) this.ui.updateMsg(m);
                break;
            }
            case 'delete': {
                const m = this.findMsg(d.msgId);
                if (m && L_.isOwnedBy(m, pid)) this.removeMessage(m.id);
                break;
            }
            case 'edit': {
                const m = this.findMsg(d.msgId);
                const text = L_.cleanText(d.text);
                if (m && m.kind === 'text' && text && L_.isOwnedBy(m, pid)) this.applyEdit(m, text);
                break;
            }
            case 'read': {
                const m = this.findMsg(d.msgId);
                if (m && m.mine && m.status !== 'delivered') { m.status = 'delivered'; this.ui.updateMsg(m); }
                break;
            }
            case 'pin': {
                const m = this.findMsg(d.msgId);
                const text = m ? (m.kind === 'text' ? m.text : (m.kind === 'image' ? '🖼️ ' + this.tx('image') : (m.kind === 'song' ? '🎵 ' + m.title : '🎤'))) : L_.cleanText(d.text, L_.LIMITS.pin);
                if (text) this.setPinned({ id: L_.isValidId(d.msgId) ? d.msgId : null, text: text.slice(0, L_.LIMITS.pin) }, true);
                break;
            }
            case 'unpin':
                this.setPinned(null, true);
                break;
            case 'recording-notice':
                if (!mem.name) break;
                this.addSys(this.tx(d.on === false ? 'recNoticeOff' : 'recNoticeOn', { name: mem.name }));
                break;
            case 'whiteboard-open': this.wbOnOpen(conn, pid); break;
            case 'whiteboard-join': this.wbOnJoin(conn, pid); break;
            case 'whiteboard-sync': this.wbOnSync(pid, d); break;
            case 'draw': this.wbOnDraw(d); break;
            case 'clear': this.clearWhiteboard(true); break;
            case 'whiteboard-close': this.wbOnClose(pid); break;
        }
    },

    findMsg: function(id) {
        if (!BerkeChatLogic.isValidId(id) || !this.s) return null;
        for (let i = this.s.msgs.length - 1; i >= 0; i--) {
            const m = this.s.msgs[i];
            if (m.id === id && (m.kind === 'text' || m.kind === 'image' || m.kind === 'voice' || m.kind === 'song')) return m;
        }
        return null;
    },
    addMessage: function(m) {
        const s = this.s;
        if (m.kind !== 'sys' && m.kind !== 'ai' && this.findMsg(m.id)) return null;
        s.msgs.push(m);
        this.ui.addMsg(m);
        if (m.kind === 'text') this.persist();
        this.trimMsgs();
        return m;
    },
    trimMsgs: function() {
        const s = this.s;
        const drop = (m) => { const i = s.msgs.indexOf(m); if (i >= 0) s.msgs.splice(i, 1); this.ui.removeMsg(m.id); };
        while (s.msgs.length > 300) drop(s.msgs[0]);
        let media = s.msgs.filter(m => m.kind === 'image' || m.kind === 'voice' || m.kind === 'song');
        while (media.length > 30) { drop(media.shift()); }
    },
    addSys: function(text) {
        this.addMessage({ id: this.newId(), from: 'sys', kind: 'sys', text, ts: Date.now() });
    },
    removeMessage: function(id) {
        const s = this.s;
        const i = s.msgs.findIndex(m => m.id === id);
        if (i < 0) return;
        const m = s.msgs[i];
        s.msgs.splice(i, 1);
        this.ui.removeMsg(id);
        if (s.pinned && s.pinned.id === id) this.setPinned(null, true);
        if (s.editingId === id) this.ui.cancelEdit();
        if (m.kind === 'text') this.persist();
    },
    applyEdit: function(m, text) {
        m.text = text; m.edited = true;
        this.ui.updateMsg(m);
        if (this.s.pinned && this.s.pinned.id === m.id) this.setPinned({ id: m.id, text: text.slice(0, BerkeChatLogic.LIMITS.pin) }, true);
        this.persist();
    },
    incomingFx: function(m) {
        this.ui.ding();
        if (this.ui.isBackground() && typeof LiteUI !== 'undefined') {
            const body = m.kind === 'text' ? m.text.slice(0, 80) : (m.kind === 'image' ? '🖼️' : '🎤');
            LiteUI.notify('💬 ' + m.name, body, '💬', true);
        }
    },

    sendText: function(raw) {
        const s = this.s;
        const text = BerkeChatLogic.cleanText(raw);
        if (!text) return false;
        const id = this.newId();
        this.addMessage({ id, from: 'me', mine: true, kind: 'text', text, name: s.profile.name, avatar: s.profile.avatar, time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
        this.broadcast({ type: 'msg', id, text });
        return true;
    },
    editOwn: function(id, raw) {
        const m = this.findMsg(id);
        const text = BerkeChatLogic.cleanText(raw);
        if (!m || !m.mine || m.kind !== 'text' || !text) return false;
        this.applyEdit(m, text);
        this.broadcast({ type: 'edit', msgId: id, text });
        return true;
    },
    deleteOwn: function(id) {
        const m = this.findMsg(id);
        if (!m || !m.mine) return;
        this.broadcast({ type: 'delete', msgId: id });
        this.removeMessage(id);
    },
    react: function(id, emoji) {
        const m = this.findMsg(id);
        if (m && BerkeChatLogic.toggleReaction(m, emoji, 'me')) {
            this.broadcast({ type: 'reaction', msgId: id, emoji });
            this.ui.updateMsg(m);
        }
    },
    pinMsg: function(id) {
        const m = this.findMsg(id); if (!m) return;
        const text = m.kind === 'text' ? m.text : (m.kind === 'image' ? '🖼️ ' + this.tx('image') : (m.kind === 'song' ? '🎵 ' + m.title : '🎤'));
        this.setPinned({ id, text: text.slice(0, BerkeChatLogic.LIMITS.pin) }, false);
    },
    setPinned: function(p, fromRemote) {
        this.s.pinned = p;
        this.ui.renderPinned();
        if (!fromRemote) this.broadcast(p ? { type: 'pin', msgId: p.id, text: p.text } : { type: 'unpin' });
    },
    notifyTyping: function() {
        const s = this.s, now = Date.now();
        if (now - s.typingLast < 1500) return;
        s.typingLast = now;
        this.broadcast({ type: 'typing' });
    },
    clearHistory: function() {
        const s = this.s; if (!s) return;
        Object.keys(this.ui.audios).forEach(id => { try { this.ui.audios[id].pause(); } catch (e) {} });
        s.msgs = []; s.pinned = null; s.editingId = null;
        if (s.roomId) this.patchRoom(s.roomId, { msgs: [], updated: Date.now() });
        clearTimeout(this._pt);
        this.ui.cancelEdit(); this.ui.renderPinned(); this.ui.renderAll();
        this.addSys(this.tx('histCleared'));
        this.ui.toast(this.tx('histCleared'));
    },

    metaAvatar: function() { const a = this.s.profile.avatar; return BerkeChatLogic.isImageAvatar(a) ? '👤' : a; },

    reopenRoom: async function(id) {
        const s = this.s; if (!s || s.peer || s.connecting) return;
        const r = this.getRoom(id); if (!r) return;
        if (!r.code) return this.openOffline(id);
        const title = r.title || this.defaultTitle(r.created || Date.now());
        this.ui.toast(this.tx('connectingTo', { title }));
        s.joinFallback = 'choice';
        if (!r.host) return this.joinRoom(r.code);
        s.connecting = true;
        const ok = await this.ensureNet();
        if (this.s !== s) return;
        s.connecting = false;
        if (!ok) return;
        s.isHost = true; s.createdHere = true; s.roomCode = r.code; s.roomId = r.id;
        const peer = this.makePeer(r.code);
        peer.on('open', pid => {
            s.myId = pid; s.hostId = pid;
            s.members[pid] = { name: s.profile.name, avatar: s.profile.avatar, isMe: true, isHost: true, greeted: true };
            this.patchRoom(r.id, { updated: Date.now() });
            this.ui.showChat();
            this.ui.renderMembers(); this.ui.updateHeader();
        });
    },
    openOffline: function(id) {
        const s = this.s; if (!s || s.peer) return;
        const r = this.getRoom(id); if (!r) return;
        s.roomId = r.id; s.roomCode = r.code || null; s.offline = true;
        s.members.me = { name: s.profile.name, avatar: s.profile.avatar, isMe: true, isHost: false, greeted: true };
        this.ui.showChat();
    },

    setLocked: function(on) {
        const s = this.s; if (!s) return;
        if (!s.isHost) return this.ui.toast(this.tx('onlyHostLock'));
        on = !!on;
        if (s.locked === on) return;
        s.locked = on;
        this.broadcast({ type: 'lock', locked: on });
        this.addSys(this.tx(on ? 'roomLockedSys' : 'roomUnlockedSys', { name: s.profile.name }));
        this.ui.updateHeader(); this.ui.renderMembers();
    },

    shutdown: function() {
        const s = this.s; if (!s) return;
        try { this.persist(true); } catch (e) {}
        clearTimeout(s.joinTimer);
        try { this.endCall(true); } catch (e) {}
        try { this.closeWhiteboard(true); } catch (e) {}
        try { this.cancelRecording(true); } catch (e) {}
        Object.keys(s.conns).forEach(id => { try { s.conns[id]._replaced = true; s.conns[id].close(); } catch (e) {} });
        if (s.peer) { try { s.peer.destroy(); } catch (e) {} }
        Object.keys(s.typingTimers).forEach(k => clearTimeout(s.typingTimers[k]));
    }
});
