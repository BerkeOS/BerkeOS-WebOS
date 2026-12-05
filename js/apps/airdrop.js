
const AirDrop = {
    VERSION: 2,
    ICE_SERVERS: (function () {
        let custom = [];
        try { const c = JSON.parse(localStorage.getItem('berke_turn') || '[]'); if (Array.isArray(c)) custom = c.filter(x => x && typeof x.urls === 'string' && /^turns?:/i.test(x.urls)); } catch (e) {  }
        return [
            { urls: 'stun:stun.l.google.com:19302' }
        ].concat(custom.length ? custom : [
            { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
            { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
        ]);
    })(),
    CHUNK_SIZE: 60 * 1024,
    VFS_MAX_FILE: 15 * 1024 * 1024,
    MAX_FILES: 5000,
    HIST_KEY: 'berkedrop_history',

    id: Math.random().toString(36).slice(2, 10),
    bc: null,
    peers: {},
    conn: null,
    pendingPc: null,
    inviteCode: '',
    answerCode: '',
    answerInput: '',
    joinInput: '',
    tab: 'send',
    transfers: {},
    _stats: {},
    _status: '',

    myName: function() {
        const u = (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) ? SystemUsers.getActiveUsername() : 'Berke';
        return u + ' · ' + this.id.slice(0, 4);
    },
    _fmt: function(b) { return LiteUI.fmtSize(b); },
    _safeName: function(n) {
        return String(n == null ? '' : n).replace(/[\u0000-\u001f\\/:*?"<>|]/g, '_').replace(/^\.+/, '_').slice(0, 120) || 'dosya';
    },
    _safePath: function(p) {
        return String(p || '').split(/[\\/]+/).filter(s => s && s !== '.' && s !== '..').map(s => this._safeName(s)).slice(0, 12);
    },

    init: function() {
        if (this.bc || typeof BroadcastChannel === 'undefined') return;
        this.bc = new BroadcastChannel('berkedrop-v2');
        this.bc.onmessage = (e) => this._onBC(e.data || {});
        const announce = () => { try { this.bc.postMessage({ t: 'presence', id: this.id, name: this.myName() }); } catch (e) {} };
        announce();
        setInterval(() => {
            announce();
            const now = Date.now();
            let changed = false;
            Object.keys(this.peers).forEach(k => { if (now - this.peers[k].seen > 25000) { delete this.peers[k]; changed = true; } });
            if (changed && this._isOpen()) this._refresh();
        }, 10000);
        window.addEventListener('pagehide', () => { try { this.bc.postMessage({ t: 'bye', id: this.id }); } catch (e) {} });
        this.checkInvite();
    },
    _isOpen: function() { const o = document.getElementById('airdrop-modal'); return !!(o && o.classList.contains('active')); },

    _onBC: function(m) {
        if (m.t === 'who') { this.bc.postMessage({ t: 'presence', id: this.id, name: this.myName() }); return; }
        if (m.t === 'presence' && m.id !== this.id) {
            const isNew = !this.peers[m.id];
            this.peers[m.id] = { name: String(m.name || '?').slice(0, 40), seen: Date.now() };
            if (isNew && this._isOpen()) this._refresh();
            return;
        }
        if (m.t === 'bye') { delete this.peers[m.id]; if (this._isOpen()) this._refresh(); return; }
        if (m.t === 'sig' && m.to === this.id) this._onSignal(m);
    },
    _sig: function(to, kind, data) { this.bc.postMessage({ t: 'sig', to, from: this.id, fromName: this.myName(), kind, data }); },

    connectPeer: async function(peerId) {
        if (this.conn && this.conn.state !== 'closed') { this._toast(tl('l.airdrop.a_connection_already_exists')); return; }
        const peer = this.peers[peerId];
        const c = this._newConn({ id: peerId, name: peer ? peer.name : '?' }, 'bc');
        this._setStatus(tl('l.airdrop.connecting'));
        c.pc.onicecandidate = (e) => { if (e.candidate) this._sig(peerId, 'ice', e.candidate.toJSON()); };
        c.dc = c.pc.createDataChannel('bd2', { ordered: true });
        this._setupChannel(c, c.dc);
        const offer = await c.pc.createOffer();
        await c.pc.setLocalDescription(offer);
        this._sig(peerId, 'offer', { sdp: offer.sdp, type: offer.type });
        this._connTimeout(c);
    },
    _onSignal: async function(m) {
        try {
            if (m.kind === 'offer') {
                if (this.conn && this.conn.state !== 'closed') { this._sig(m.from, 'busy', null); return; }
                const c = this._newConn({ id: m.from, name: String(m.fromName || '?').slice(0, 40) }, 'bc');
                this.peers[m.from] = this.peers[m.from] || { name: c.peer.name, seen: Date.now() };
                c.pc.onicecandidate = (e) => { if (e.candidate) this._sig(m.from, 'ice', e.candidate.toJSON()); };
                await c.pc.setRemoteDescription(m.data);
                await this._flushIce(c);
                const ans = await c.pc.createAnswer();
                await c.pc.setLocalDescription(ans);
                this._sig(m.from, 'answer', { sdp: ans.sdp, type: ans.type });
                this._connTimeout(c);
            } else if (m.kind === 'answer' && this.conn && this.conn.peer.id === m.from) {
                await this.conn.pc.setRemoteDescription(m.data);
                await this._flushIce(this.conn);
            } else if (m.kind === 'ice' && this.conn && this.conn.peer.id === m.from) {
                if (this.conn.pc.remoteDescription) await this.conn.pc.addIceCandidate(m.data).catch(() => {});
                else this.conn.iceQueue.push(m.data);
            } else if (m.kind === 'busy') {
                this._toast(tl('l.airdrop.the_other_side_is_busy'));
                this._dropConn('busy');
            }
        } catch (e) { console.warn('BerkeDrop sinyal hatası', e); this._dropConn('error'); }
    },
    _flushIce: async function(c) {
        while (c.iceQueue.length) { try { await c.pc.addIceCandidate(c.iceQueue.shift()); } catch (e) {} }
    },
    _connTimeout: function(c) {
        setTimeout(() => { if (this.conn === c && c.state === 'connecting') { this._setStatus(tl('l.airdrop.connection_timed_out'), 'err'); this._dropConn('timeout'); } }, 25000);
    },

    _newConn: function(peer, via) {
        if (this.conn) this._dropConn('replace', true);
        const pc = new RTCPeerConnection({ iceServers: this.ICE_SERVERS });
        const c = { pc, dc: null, peer, via, state: 'connecting', iceQueue: [] };
        this.conn = c;
        pc.ondatachannel = (e) => { c.dc = e.channel; this._setupChannel(c, e.channel); };
        pc.ontrack = (e) => { try { if (typeof BerkeRemote !== 'undefined') BerkeRemote.onTrack(c, e); } catch (er) { console.error(er); } };
        pc.onconnectionstatechange = () => {
            if (['failed', 'closed'].includes(pc.connectionState) && this.conn === c) this._dropConn('lost');
            else if (pc.connectionState === 'disconnected') setTimeout(() => { if (this.conn === c && pc.connectionState === 'disconnected') this._dropConn('lost'); }, 6000);
        };
        return c;
    },
    _setupChannel: function(c, dc) {
        dc.binaryType = 'arraybuffer';
        dc.bufferedAmountLowThreshold = 256 * 1024;
        dc.onopen = () => {
            c.state = 'open';
            dc.send(JSON.stringify({ t: 'hello', name: this.myName(), v: this.VERSION }));
            this._setStatus(tl('l.airdrop.connected') + c.peer.name, 'ok');
            this.pendingPc = null; this.inviteCode = ''; this.answerCode = '';
            this._refresh();
        };
        dc.onclose = () => { if (this.conn === c) this._dropConn('closed'); };
        dc.onmessage = (e) => this._onMessage(c, e.data);
    },
    _dropConn: function(reason, silent) {
        const c = this.conn;
        if (!c) return;
        try { if (typeof BerkeRemote !== 'undefined') BerkeRemote.reset(); } catch (e) {  }
        this.conn = null;
        try { c.dc && c.dc.close(); } catch (e) {}
        try { c.pc.close(); } catch (e) {}
        c.state = 'closed';
        Object.values(this.transfers).forEach(tr => {
            if (['sending', 'receiving', 'waiting', 'request'].includes(tr.status)) this._finish(tr, 'failed', tl('l.airdrop.connection_lost'));
        });
        if (!silent) {
            this._setStatus(tl('l.airdrop.connection_closed'));
            this._refresh();
        }
    },
    disconnect: function() { this._dropConn('user'); },
    _setStatus: function(msg, cls) { this._status = { msg, cls: cls || '' }; const el = document.getElementById('bd2-status'); if (el) { el.textContent = msg; el.className = 'bd2-status ' + (cls || ''); } },
    _toast: function(msg) { LiteUI.notify('📡 BerkeDrop', msg, '📡', true); },

    _b64u: {
        enc: function(u8) { let s = ''; u8.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
        dec: function(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
    },
    _pack: async function(obj) {
        const raw = new TextEncoder().encode(JSON.stringify(obj));
        if (typeof CompressionStream !== 'undefined') {
            const cs = new CompressionStream('deflate-raw');
            const w = cs.writable.getWriter(); w.write(raw); w.close();
            const z = new Uint8Array(await new Response(cs.readable).arrayBuffer());
            return 'BD2.z.' + this._b64u.enc(z);
        }
        return 'BD2.r.' + this._b64u.enc(raw);
    },
    _unpack: async function(code) {
        const m = /BD2\.([zr])\.([A-Za-z0-9_-]+)/.exec(String(code || ''));
        if (!m) throw new Error('bad code');
        let bytes = this._b64u.dec(m[2]);
        if (m[1] === 'z') {
            const ds = new DecompressionStream('deflate-raw');
            const w = ds.writable.getWriter(); w.write(bytes); w.close();
            bytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
        }
        const obj = JSON.parse(new TextDecoder().decode(bytes));
        if (!obj || obj.v !== 2 || typeof obj.s !== 'string' || !/^v=0/.test(obj.s)) throw new Error('bad payload');
        return obj;
    },
    _waitIce: function(pc) {
        return new Promise(res => {
            if (pc.iceGatheringState === 'complete') return res();
            const done = () => { pc.removeEventListener('icegatheringstatechange', chk); res(); };
            const chk = () => { if (pc.iceGatheringState === 'complete') done(); };
            pc.addEventListener('icegatheringstatechange', chk);
            setTimeout(done, 4000);
        });
    },
    createInvite: async function() {
        this._setStatus(tl('l.airdrop.preparing_connection_code'));
        const c = this._newConn({ id: 'manual', name: tl('l.airdrop.remote_device') }, 'manual');
        c.dc = c.pc.createDataChannel('bd2', { ordered: true });
        this._setupChannel(c, c.dc);
        const offer = await c.pc.createOffer();
        await c.pc.setLocalDescription(offer);
        await this._waitIce(c.pc);
        const code = await this._pack({ v: 2, t: 'offer', s: c.pc.localDescription.sdp, n: this.myName() });
        this.pendingPc = c;
        this.inviteCode = code;
        this._setStatus(tl('l.airdrop.code_ready_waiting_for_the_answer'));
        this._refresh();
        this._connTimeout(c);
    },
    applyAnswer: async function(code) {
        try {
            const obj = await this._unpack(code);
            if (obj.t !== 'answer' || !this.pendingPc || this.conn !== this.pendingPc) throw new Error('no pending');
            this.pendingPc.peer.name = String(obj.n || '?').slice(0, 40);
            await this.pendingPc.pc.setRemoteDescription({ type: 'answer', sdp: obj.s });
            this._setStatus(tl('l.airdrop.connecting'));
        } catch (e) { this._setStatus(tl('l.airdrop.invalid_answer_code'), 'err'); }
    },
    joinWithCode: async function(code) {
        try {
            const obj = await this._unpack(code);
            if (obj.t !== 'offer') throw new Error('not offer');
            this._setStatus(tl('l.airdrop.preparing_answer'));
            const c = this._newConn({ id: 'manual', name: String(obj.n || '?').slice(0, 40) }, 'manual');
            await c.pc.setRemoteDescription({ type: 'offer', sdp: obj.s });
            const ans = await c.pc.createAnswer();
            await c.pc.setLocalDescription(ans);
            await this._waitIce(c.pc);
            this.answerCode = await this._pack({ v: 2, t: 'answer', s: c.pc.localDescription.sdp, n: this.myName() });
            this._setStatus(tl('l.airdrop.give_the_answer_code_to_the_other_de'));
            this._refresh();
            this._connTimeout(c);
        } catch (e) { this._setStatus(tl('l.airdrop.invalid_code'), 'err'); }
    },
    _inviteUrl: function(code) {
        if (/^https?:$/.test(location.protocol)) return location.origin + location.pathname + '#bdrop=' + code;
        return code;
    },
    checkInvite: function() {
        const m = /[#&]bdrop=(BD2\.[zr]\.[A-Za-z0-9_-]+)/.exec(location.hash || '');
        if (!m) return;
        this._pendingJoin = m[1];
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        LiteBoot.onReady(() => {
            this.open();
            this.joinInput = this._pendingJoin;
            this._pendingJoin = null;
            this.joinWithCode(this.joinInput);
        });
    },
    scanQR: async function(target) {
        if (!('BarcodeDetector' in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this._toast(tl('l.airdrop.this_browser_cannot_scan_qr_with_the'));
            return;
        }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
        catch (e) { this._toast(tl('l.airdrop.camera_permission_denied')); return; }
        const ov = document.createElement('div');
        ov.className = 'lite-modal-ov';
        ov.innerHTML = `<div class="lite-modal"><div class="lite-modal-title">📷 ${tl('l.airdrop.scan_qr_code')}</div><video autoplay playsinline muted style="width:100%;border-radius:10px;background:#000"></video><div class="lite-modal-btns"><button class="lite-btn">${tl('l.airdrop.close')}</button></div></div>`;
        document.body.appendChild(ov);
        const video = ov.querySelector('video');
        video.srcObject = stream;
        const det = new BarcodeDetector({ formats: ['qr_code'] });
        let alive = true;
        const stop = () => { alive = false; stream.getTracks().forEach(t => t.stop()); ov.remove(); };
        ov.querySelector('button').onclick = stop;
        const loop = async () => {
            if (!alive) return;
            try {
                const codes = await det.detect(video);
                const hit = codes.map(c => c.rawValue).find(v => /BD2\.[zr]\./.test(v));
                if (hit) {
                    const code = /BD2\.[zr]\.[A-Za-z0-9_-]+/.exec(hit)[0];
                    stop();
                    if (target === 'answer') { this.answerInput = code; this.applyAnswer(code); }
                    else { this.joinInput = code; this.joinWithCode(code); }
                    return;
                }
            } catch (e) {}
            setTimeout(loop, 250);
        };
        loop();
    },

    _send: function(obj) { if (this.conn && this.conn.dc && this.conn.dc.readyState === 'open') this.conn.dc.send(JSON.stringify(obj)); },

    _onMessage: function(c, data) {
        if (typeof data !== 'string') { this._onChunk(c, data); return; }
        let m;
        try { m = JSON.parse(data); } catch (e) { return; }
        if (!m || typeof m.t !== 'string') return;
        switch (m.t) {
            case 'hello': c.peer.name = String(m.name || c.peer.name).slice(0, 40); this._setStatus(tl('l.airdrop.connected') + c.peer.name, 'ok'); this._refresh(); break;
            case 'offer': this._onOffer(c, m); break;
            case 'accept': { const tr = this.transfers[m.tid]; if (tr && tr.dir === 'out' && tr.status === 'waiting') this._startSending(tr); break; }
            case 'reject': { const tr = this.transfers[m.tid]; if (tr) this._finish(tr, 'rejected', tl('l.airdrop.rejected_by_the_other_side')); break; }
            case 'cancel': { const tr = this.transfers[m.tid]; if (tr) { tr.cancelled = true; this._finish(tr, 'cancelled', tl('l.airdrop.cancelled_by_the_other_side')); } break; }
            case 'file-start': this._onFileStart(m); break;
            case 'file-end': this._onFileEnd(m); break;
            case 'done': { const tr = this.transfers[m.tid]; if (tr && tr.dir === 'in') (tr.chain || Promise.resolve()).then(() => this._finishIncoming(tr)); break; }
            default:
                if (m.t.indexOf('rm-') === 0 && typeof BerkeRemote !== 'undefined') BerkeRemote.onMessage(c, m);
                else if (m.t.indexOf('pb-') === 0 && typeof PhoneBridge !== 'undefined') PhoneBridge.onMessage(c, m);
                break;
        }
    },

    queueSend: function(entries, kind, name) {
        if (!this.conn || this.conn.state !== 'open') { this._toast(tl('l.airdrop.connect_to_a_device_first')); return null; }
        if (!entries.length) return null;
        if (entries.length > this.MAX_FILES) { this._toast(tl('l.airdrop.too_many_files_max_max_files', { max_files: this.MAX_FILES })); return null; }
        const tid = LiteUI.uid('t');
        const files = entries.map((e, i) => ({ i, path: e.path, size: e.blob.size }));
        const total = files.reduce((a, f) => a + f.size, 0);
        const tr = { tid, dir: 'out', kind, name: name || entries[0].path, files, entries, total, sent: 0, status: 'waiting', started: 0, peer: this.conn.peer.name };
        this.transfers[tid] = tr;
        this._send({ t: 'offer', tid, kind, name: tr.name, files, total });
        this._refresh();
        return tr;
    },
    _startSending: async function(tr) {
        tr.status = 'sending';
        tr.started = Date.now();
        this._refresh();
        const dc = this.conn && this.conn.dc;
        try {
            for (const f of tr.files) {
                if (tr.cancelled) return;
                const blob = tr.entries[f.i].blob;
                this._send({ t: 'file-start', tid: tr.tid, i: f.i });
                for (let off = 0; off < blob.size; off += this.CHUNK_SIZE) {
                    if (tr.cancelled || !this.conn || dc.readyState !== 'open') throw new Error('aborted');
                    const buf = await blob.slice(off, off + this.CHUNK_SIZE).arrayBuffer();
                    while (dc.bufferedAmount > 1024 * 1024) {
                        await new Promise(r => { dc.onbufferedamountlow = () => { dc.onbufferedamountlow = null; r(); }; setTimeout(r, 1000); });
                        if (tr.cancelled || dc.readyState !== 'open') throw new Error('aborted');
                    }
                    dc.send(buf);
                    tr.sent += buf.byteLength;
                    this._tick(tr);
                }
                this._send({ t: 'file-end', tid: tr.tid, i: f.i });
            }
            this._send({ t: 'done', tid: tr.tid });
            this._finish(tr, 'done');
        } catch (e) {
            if (tr.status === 'sending') this._finish(tr, tr.cancelled ? 'cancelled' : 'failed', String(e.message || e));
        }
    },
    cancel: function(tid) {
        const tr = this.transfers[tid];
        if (!tr) return;
        tr.cancelled = true;
        this._send({ t: 'cancel', tid });
        if (tr.writer && tr.writer.abort) { try { tr.writer.abort(); } catch (e) {} }
        this._finish(tr, 'cancelled', tl('l.airdrop.cancelled_2'));
    },

    _onOffer: function(c, m) {
        if (typeof m.tid !== 'string' || !Array.isArray(m.files) || m.files.length < 1 || m.files.length > this.MAX_FILES) { this._send({ t: 'reject', tid: m.tid }); return; }
        const files = m.files.map((f, idx) => ({ i: idx, path: this._safePath(f.path).join('/'), size: Math.max(0, Number(f.size) || 0) })).filter(f => f.path);
        if (files.length !== m.files.length) { this._send({ t: 'reject', tid: m.tid }); return; }
        const total = files.reduce((a, f) => a + f.size, 0);
        const tr = { tid: m.tid, dir: 'in', kind: m.kind === 'folder' ? 'folder' : 'files', name: this._safeName(m.name), files, total, received: 0, status: 'request', peer: c.peer.name, mode: null, cur: null, done: [] };
        this.transfers[tr.tid] = tr;
        if (typeof PhoneBridge !== 'undefined' && PhoneBridge.shouldAutoAccept(tr)) {
            tr.bridge = true; tr.mode = 'vfs'; tr.status = 'receiving'; tr.started = Date.now();
            this._send({ t: 'accept', tid: tr.tid });
            this._refresh();
            return;
        }
        LiteUI.notify('📡 BerkeDrop', tl('l.airdrop.name_wants_to_send_you_n_file_s_v', { name: c.peer.name, n: files.length, v: this._fmt(total) }), '📡', false, { urgent: true });
        this.tab = 'send';
        this.open();
    },
    acceptTransfer: async function(tid, mode) {
        const tr = this.transfers[tid];
        if (!tr || tr.status !== 'request') return;
        try {
            if (mode === 'dir') {
                tr.dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
            } else if (mode === 'save') {
                tr.fileHandle = await window.showSaveFilePicker({ suggestedName: tr.files[0].path.split('/').pop() });
            }
        } catch (e) { return; }
        tr.mode = mode;
        tr.status = 'receiving';
        tr.started = Date.now();
        this._send({ t: 'accept', tid });
        this._refresh();
    },
    rejectTransfer: function(tid) {
        const tr = this.transfers[tid];
        if (!tr) return;
        this._send({ t: 'reject', tid });
        this._finish(tr, 'rejected', tl('l.airdrop.you_rejected'));
    },
    _onFileStart: function(m) {
        const tr = this.transfers[m.tid];
        if (!tr || tr.dir !== 'in' || tr.status !== 'receiving') return;
        const f = tr.files[m.i];
        if (!f) return;
        const cur = { f, got: 0, chunks: [], writer: null };
        tr.cur = cur;
        tr.chain = (tr.chain || Promise.resolve()).then(async () => {
            try {
                if (tr.mode === 'dir') {
                    const parts = f.path.split('/');
                    let dir = tr.dirHandle;
                    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p, { create: true });
                    const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
                    cur.writer = await fh.createWritable();
                } else if (tr.mode === 'save') {
                    cur.writer = await tr.fileHandle.createWritable();
                }
            } catch (e) { this._finish(tr, 'failed', 'Disk: ' + (e.message || e)); this._send({ t: 'cancel', tid: tr.tid }); }
        });
    },
    _onChunk: function(c, buf) {
        const tr = Object.values(this.transfers).find(t => t.dir === 'in' && t.status === 'receiving' && t.cur);
        if (!tr) return;
        const cur = tr.cur;
        if (cur.got + buf.byteLength > cur.f.size) { this._finish(tr, 'failed', 'size mismatch'); this._send({ t: 'cancel', tid: tr.tid }); return; }
        cur.got += buf.byteLength;
        tr.received += buf.byteLength;
        if (tr.mode === 'vfs') cur.chunks.push(buf);
        else tr.chain = tr.chain.then(async () => { if (cur.writer && !tr.finished) { try { await cur.writer.write(buf); } catch (e) {} } });
        this._tick(tr);
    },
    _onFileEnd: function(m) {
        const tr = this.transfers[m.tid];
        if (!tr || tr.dir !== 'in' || !tr.cur) return;
        const cur = tr.cur; tr.cur = null;
        tr.chain = (tr.chain || Promise.resolve()).then(async () => {
            try {
                if (cur.writer) { await cur.writer.close(); tr.done.push(cur.f.path); }
                else {
                    const blob = new Blob(cur.chunks);
                    if (tr.mode === 'vfs' && blob.size <= this.VFS_MAX_FILE) { await this._saveToVfs(tr, cur.f.path, blob); tr.done.push(cur.f.path); }
                    else { this._downloadBlob(blob, cur.f.path.split('/').pop()); tr.done.push(cur.f.path); tr.downloaded = true; }
                }
            } catch (e) { console.warn('BerkeDrop kayıt hatası', e); }
        });
    },
    _finishIncoming: function(tr) {
        if (tr.bridge && typeof PhoneBridge !== 'undefined') {
            this._finish(tr, 'done', 'Resimler/Telefon');
            PhoneBridge.onPhotosReceived(tr);
            return;
        }
        const where = tr.mode === 'vfs' ? tl('l.airdrop.berkeos_downloads') : tl('l.airdrop.to_device');
        this._finish(tr, 'done', where);
        LiteUI.notify('📥 BerkeDrop', tl('l.airdrop.n_file_s_received_where', { n: tr.done.length, where }), '📥', false);
    },
    _downloadBlob: function(blob, name) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = this._safeName(name);
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
    _downloadsDir: function() {
        const users = VirtualFS.root.children['Kullanıcılar'];
        const uname = (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) ? SystemUsers.getActiveUsername() : 'Berke';
        const home = (users && users.children && (users.children[VirtualFS.homeName()] || users.children[uname] || users.children['Berke'])) || null;
        if (!home) return null;
        if (!home.children['İndirilenler']) home.children['İndirilenler'] = { type: 'folder', children: {} };
        return home.children['İndirilenler'];
    },
    _blobToVfsContent: function(blob, name) {
        const textExts = ['txt', 'md', 'log', 'csv', 'json', 'js', 'css', 'html', 'htm', 'xml', 'ts', 'py', 'c', 'cpp', 'java', 'ini', 'yml', 'yaml'];
        const ext = (name.split('.').pop() || '').toLowerCase();
        return new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onerror = () => reject(r.error); r.onload = () => resolve(r.result);
            if (textExts.includes(ext) && blob.size < 2 * 1024 * 1024) r.readAsText(blob); else r.readAsDataURL(blob);
        });
    },
    _saveToVfs: async function(tr, path, blob) {
        let dir = (tr.bridge && typeof PhoneBridge !== 'undefined') ? PhoneBridge.targetDir() : this._downloadsDir();
        if (!dir) throw new Error('no downloads dir');
        const parts = path.split('/');
        for (const p of parts.slice(0, -1)) {
            if (!dir.children[p] || dir.children[p].type !== 'folder') dir.children[p] = { type: 'folder', children: {} };
            dir = dir.children[p];
        }
        let name = parts[parts.length - 1], base = name, n = 1;
        const dot = base.lastIndexOf('.');
        const stem = dot > 0 ? base.slice(0, dot) : base, ext = dot > 0 ? base.slice(dot) : '';
        while (dir.children[name]) name = `${stem} (${n++})${ext}`;
        const content = await this._blobToVfsContent(blob, name);
        const now = new Date().toISOString();
        dir.children[name] = { type: 'file', content, size: VirtualFS.formatSize(content.length), created: now, modified: now, permissions: 'rw-r--r--' };
        if (tr.bridge && typeof PhoneBridge !== 'undefined') (tr.saved = tr.saved || []).push({ path: PhoneBridge.targetPath(), name });
        VirtualFS.scheduleSave();
        if (typeof renderExplorer === 'function' && document.querySelector('.window[data-app="explorer"]')) { try { renderExplorer(); } catch (e) {} }
    },

    _finish: function(tr, status, note) {
        if (tr.finished) return;
        tr.finished = true;
        tr.status = status;
        tr.note = note || '';
        tr.endedAt = Date.now();
        if (tr.cur && tr.cur.writer) { try { tr.cur.writer.abort(); } catch (e) {} }
        if (status !== 'request') {
            const hist = this._history();
            hist.unshift({ dir: tr.dir, name: tr.name, count: tr.files.length, size: tr.total, peer: tr.peer, t: Date.now(), status, kind: tr.kind });
            LiteStore.set(this.HIST_KEY, hist.slice(0, 100));
        }
        if (tr.entries) tr.entries = null;
        this._refresh();
    },
    _history: function() { const h = LiteStore.get(this.HIST_KEY, []); return Array.isArray(h) ? h : []; },
    _tick: function(tr) {
        const now = Date.now();
        if (tr._lastTick && now - tr._lastTick < 120) return;
        tr._lastTick = now;
        const done = tr.dir === 'out' ? tr.sent : tr.received;
        const pct = tr.total ? Math.min(100, done / tr.total * 100) : 100;
        const el = document.getElementById('bd2-bar-' + tr.tid);
        if (el) el.style.width = pct.toFixed(1) + '%';
        const tx = document.getElementById('bd2-txt-' + tr.tid);
        if (tx) tx.textContent = this._progressText(tr);
    },
    _progressText: function(tr) {
        const done = tr.dir === 'out' ? tr.sent : tr.received;
        const secs = Math.max(0.001, (Date.now() - tr.started) / 1000);
        const speed = done / secs;
        const left = speed > 0 ? Math.max(0, (tr.total - done) / speed) : 0;
        const pct = tr.total ? Math.min(100, Math.round(done / tr.total * 100)) : 100;
        return `${pct}% · ${this._fmt(done)} / ${this._fmt(tr.total)} · ${this._fmt(speed)}/s · ${Math.ceil(left)} ${tl('l.airdrop.s')}`;
    },

    pickFiles: function() { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.onchange = () => this._sendFileList(i.files); i.click(); },
    pickFolder: function() { const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.onchange = () => this._sendFileList(i.files); i.click(); },
    _sendFileList: function(list) {
        const files = Array.from(list || []);
        if (!files.length) return;
        const isFolder = files[0].webkitRelativePath && files[0].webkitRelativePath.includes('/');
        const entries = files.map(f => ({ path: this._safePath(isFolder ? f.webkitRelativePath : f.name).join('/'), blob: f }));
        const name = isFolder ? files[0].webkitRelativePath.split('/')[0] : (files.length === 1 ? files[0].name : tl('l.airdrop.n_files', { n: files.length }));
        this.queueSend(entries, isFolder ? 'folder' : 'files', name);
    },
    _readEntry: async function(entry, prefix, out) {
        if (out.length > this.MAX_FILES) return;
        if (entry.isFile) { const file = await new Promise((res, rej) => entry.file(res, rej)); out.push({ path: prefix + entry.name, blob: file }); }
        else if (entry.isDirectory) {
            const reader = entry.createReader();
            let batch;
            do {
                batch = await new Promise((res, rej) => reader.readEntries(res, rej));
                for (const e of batch) await this._readEntry(e, prefix + entry.name + '/', out);
            } while (batch.length);
        }
    },
    onDrop: async function(dt) {
        const items = Array.from(dt.items || []).map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
        if (!items.length) { this._sendFileList(dt.files); return; }
        const out = [];
        for (const e of items) await this._readEntry(e, '', out);
        const folder = items.length === 1 && items[0].isDirectory;
        this.queueSend(out.map(o => ({ path: this._safePath(o.path).join('/'), blob: o.blob })), folder ? 'folder' : 'files', folder ? items[0].name : (out.length === 1 ? out[0].blob.name : tl('l.airdrop.n_files', { n: out.length })));
    },
    _vfsToBlob: function(node, name) {
        const c = node.content;
        if (typeof c === 'string' && c.startsWith('data:')) {
            const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(c);
            if (m) {
                if (m[2]) { const bin = atob(m[3]); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: m[1] }); }
                return new Blob([decodeURIComponent(m[3])], { type: m[1] });
            }
        }
        return new Blob([typeof c === 'string' ? c : ''], { type: 'text/plain' });
    },
    sendVfsItem: function(dirPath, name) {
        let node = VirtualFS.root;
        for (const s of dirPath) node = node && node.children && node.children[s];
        const item = node && node.children && node.children[name];
        if (!item) return;
        const out = [];
        const walk = (n, nm, prefix) => {
            if (out.length > this.MAX_FILES) return;
            if (n.type === 'file') out.push({ path: this._safePath(prefix + nm).join('/'), blob: this._vfsToBlob(n, nm) });
            else Object.keys(n.children || {}).forEach(k => walk(n.children[k], k, prefix + nm + '/'));
        };
        walk(item, name, '');
        this.open();
        if (!this.conn || this.conn.state !== 'open') {
            this._pendingVfs = { out, kind: item.type === 'folder' ? 'folder' : 'files', name };
            this._toast(tl('l.airdrop.connect_to_a_device_first_it_will_be'));
            return;
        }
        this.queueSend(out, item.type === 'folder' ? 'folder' : 'files', name);
    },

    open: function() {
        this.init();
        const inst = (typeof LiteTabs !== 'undefined') ? LiteTabs._inst.berkepublish : null;
        if (inst) { openApp('berkepublish'); inst.select('drop'); return; }
        openApp('airdrop');
    },
    mountEmbedded: function(host) {
        this.init();
        try { if (typeof LazyCss !== 'undefined') LazyCss.ensure(['airdrop']); } catch (e) {}
        host.innerHTML = '<div id="airdrop-modal" class="active ad-embedded"></div>';
        try { this.bc && this.bc.postMessage({ t: 'who' }); } catch (e) {}
        this._renderHome();
    },
    close: function() {
        const inst = (typeof LiteTabs !== 'undefined') ? LiteTabs._inst.berkepublish : null;
        if (inst) inst.select('publish');
    },
    _teardown: function() { this._dropConn('teardown'); },
    _refresh: function() { if (this._isOpen()) this._renderHome(); },

    _renderHome: function() {
        const overlay = document.getElementById('airdrop-modal');
        if (!overlay) return;
        const a = document.getElementById('bd2-answer'); if (a) this.answerInput = a.value;
        const j = document.getElementById('bd2-join'); if (j) this.joinInput = j.value;
        const E = LiteUI.esc;
        const c = this.conn;
        const connected = c && c.state === 'open';
        const st = this._status || { msg: connected ? '' : tl('l.airdrop.not_connected'), cls: '' };
        let body = '';

        if (connected) {
            body += `<div class="bd2-peer"><span style="font-size:22px">🟢</span><div style="flex:1"><div style="font-weight:600">${E(c.peer.name)}</div><div class="bd2-status ok">${tl('l.airdrop.connected_you_can_send_and_receive')}</div></div><button class="lite-btn small danger" onclick="AirDrop.disconnect()">${tl('l.airdrop.disconnect')}</button></div>`;
            if (typeof BerkeRemote !== 'undefined') body += BerkeRemote.panelHtml();
            if (typeof PhoneBridge !== 'undefined') body += PhoneBridge.panelHtml();
        } else {
            const peers = Object.keys(this.peers);
            body += `<div class="lite-h">${tl('l.airdrop.berkeos_windows_in_this_browser')}</div>`;
            if (!peers.length) body += `<div class="bd2-status">${tl('l.airdrop.nobody_here_open_berkeos_in_another')}</div>`;
            peers.forEach(id => { body += `<div class="bd2-peer" style="margin-bottom:6px"><span style="font-size:20px">💻</span><div style="flex:1">${E(this.peers[id].name)}</div><button class="lite-btn primary small" onclick="AirDrop.connectPeer('${id}')">${tl('l.airdrop.connect')}</button></div>`; });

            body += `<div class="lite-h">${tl('l.airdrop.another_device_qr_code')}</div>`;
            if (this.inviteCode) {
                body += `<div class="bd2-qr"><canvas id="bd2-qr-canvas"></canvas></div>
                    <div class="bd2-status" style="text-align:center">${tl('l.airdrop.scan_with_the_other_device_s_camera')}</div>
                    <textarea class="lite-input bd2-code" readonly onclick="this.select()">${E(this.inviteCode)}</textarea>
                    <div class="lite-toolbar"><button class="lite-btn small" onclick="navigator.clipboard.writeText(AirDrop.inviteCode);LiteUI.notify('📡','${tl('l.airdrop.copied')}','📋',true)">📋 ${tl('l.airdrop.copy')}</button></div>
                    <div class="lite-h">${tl('l.airdrop.answer_code_from_the_other_device')}</div>
                    <textarea class="lite-input bd2-code" id="bd2-answer" placeholder="BD2.z.…">${E(this.answerInput)}</textarea>
                    <div class="lite-toolbar"><button class="lite-btn primary small" onclick="AirDrop.applyAnswer(document.getElementById('bd2-answer').value)">✔ ${tl('l.airdrop.connect')}</button>
                    <button class="lite-btn small" onclick="AirDrop.scanQR('answer')">📷 ${tl('l.airdrop.scan_answer_qr')}</button>
                    <button class="lite-btn small danger" onclick="AirDrop.disconnect();AirDrop.inviteCode=''">✕</button></div>`;
            } else if (this.answerCode) {
                body += `<div class="bd2-qr"><canvas id="bd2-qr-canvas"></canvas></div>
                    <div class="bd2-status" style="text-align:center">${tl('l.airdrop.give_this_answer_code_to_the_sending')}</div>
                    <textarea class="lite-input bd2-code" readonly onclick="this.select()">${E(this.answerCode)}</textarea>
                    <div class="lite-toolbar"><button class="lite-btn small" onclick="navigator.clipboard.writeText(AirDrop.answerCode);LiteUI.notify('📡','${tl('l.airdrop.copied')}','📋',true)">📋 ${tl('l.airdrop.copy')}</button></div>`;
            } else {
                body += `<div class="lite-toolbar"><button class="lite-btn primary" onclick="AirDrop.createInvite()">📱 ${tl('l.airdrop.create_connection_qr')}</button></div>
                    <div class="lite-h">${tl('l.airdrop.or_join_with_a_code')}</div>
                    <textarea class="lite-input bd2-code" id="bd2-join" placeholder="BD2.z.…">${E(this.joinInput)}</textarea>
                    <div class="lite-toolbar"><button class="lite-btn small primary" onclick="AirDrop.joinWithCode(document.getElementById('bd2-join').value)">✔ ${tl('l.airdrop.join')}</button>
                    <button class="lite-btn small" onclick="AirDrop.scanQR('join')">📷 ${tl('l.airdrop.scan_qr')}</button></div>`;
            }
        }

        const tabs = [['send', IconSettings.render('upload',{size:14}), tl('l.airdrop.transfers_2')], ['hist', IconSettings.render('clock',{size:14}), tl('l.airdrop.history')]];
        let inner = '';
        if (this.tab === 'send') {
            if (connected) {
                inner += `<div class="bd2-drop" id="bd2-drop" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();this.classList.remove('over');AirDrop.onDrop(event.dataTransfer)">
                    <div style="font-size:30px">${IconSettings.render('folderOpen',{size:30})}</div><div>${tl('l.airdrop.drag_files_or_a_folder_here')}</div>
                    <div class="lite-toolbar" style="justify-content:center;margin:10px 0 0"><button class="lite-btn primary" onclick="AirDrop.pickFiles()">${IconSettings.render('file',{size:14})} ${tl('l.airdrop.choose_files')}</button><button class="lite-btn" onclick="AirDrop.pickFolder()">${IconSettings.render('folder',{size:14})} ${tl('l.airdrop.choose_folder')}</button></div></div>`;
            }
            const list = Object.values(this.transfers).sort((x, y) => (y.started || y.tid) > (x.started || x.tid) ? 1 : -1);
            inner += `<div class="lite-h">${tl('l.airdrop.transfers')}</div>`;
            if (!list.length) inner += `<div class="bd2-status">${tl('l.airdrop.no_transfers_yet')}</div>`;
            list.forEach(tr => inner += this._transferCard(tr));
        } else {
            const h = this._history();
            inner += `<div class="lite-toolbar"><button class="lite-btn small danger" onclick="LiteStore.set(AirDrop.HIST_KEY,[]);AirDrop._refresh()">🗑 ${tl('l.airdrop.clear_history')}</button></div>`;
            if (!h.length) inner += `<div class="bd2-status">${tl('l.airdrop.history_is_empty')}</div>`;
            h.forEach(x => {
                inner += `<div class="lite-row"><div style="font-size:20px">${IconSettings.render(x.dir === 'out' ? 'upload' : 'download',{size:20})}</div><div class="grow"><div class="t">${E(x.name)} ${x.kind === 'folder' ? IconSettings.render('folder',{size:12}) : ''}</div><div class="s">${x.count} ${tl('l.airdrop.file_s')} · ${this._fmt(x.size)} · ${E(x.peer || '')} · ${LiteUI.fmtTime(x.t)}</div></div><span class="lite-chip">${this._statusLabel(x.status)}</span></div>`;
            });
        }

        overlay.innerHTML = `
            <div class="ad-box glass" style="width:min(640px,94vw)">
                <div class="ad-header"><div class="ad-title">📡 ${tl('l.airdrop.berkedrop_2_0_send_to_a_nearby_devic')}</div><button class="ad-close" onclick="AirDrop.close()">✕</button></div>
                <div class="bd2">
                    ${body}
                    <div id="bd2-status" class="bd2-status ${st.cls}">${E(st.msg)}</div>
                </div>
                <div class="bd2-tabs">${tabs.map(([id, ic, lb]) => `<div class="lite-tab ${this.tab === id ? 'active' : ''}" onclick="AirDrop.tab='${id}';AirDrop._renderHome()">${ic} ${lb}</div>`).join('')}</div>
                <div class="bd2">${inner}</div>
                <div class="ad-note">${IconSettings.render('lock',{size:13})} ${tl('l.airdrop.files_never_touch_a_server_they_go_d')}</div>
            </div>`;

        const cv = document.getElementById('bd2-qr-canvas');
        const qrText = this.inviteCode ? this._inviteUrl(this.inviteCode) : this.answerCode;
        if (cv && qrText) {
            try { QRCode.draw(cv, qrText, { ecc: 'L', scale: 3, margin: 2 }); }
            catch (e) { try { QRCode.draw(cv, this.inviteCode || this.answerCode, { ecc: 'L', scale: 3, margin: 2 }); } catch (e2) { cv.parentNode.style.display = 'none'; } }
        }
        if (connected && this._pendingVfs) { const p = this._pendingVfs; this._pendingVfs = null; this.queueSend(p.out, p.kind, p.name); }
    },
    _statusLabel: function(s) {
        return { done: '✅ ' + tl('l.airdrop.done'), failed: '❌ ' + tl('l.airdrop.failed'), rejected: '⛔ ' + tl('l.airdrop.rejected'), cancelled: '🚫 ' + tl('l.airdrop.cancelled'),
            waiting: '⏳ ' + tl('l.airdrop.awaiting_approval'), sending: IconSettings.render('upload',{size:13}), receiving: IconSettings.render('download',{size:13}), request: IconSettings.render('bell',{size:13}) }[s] || s;
    },
    _transferCard: function(tr) {
        const E = LiteUI.esc;
        const isIn = tr.dir === 'in';
        let actions = '', prog = '';
        if (tr.status === 'request') {
            const canDir = typeof window.showDirectoryPicker === 'function';
            const canSave = typeof window.showSaveFilePicker === 'function' && tr.files.length === 1;
            const big = tr.files.some(f => f.size > this.VFS_MAX_FILE);
            actions = `<div class="lite-toolbar" style="margin:8px 0 0">
                <button class="lite-btn primary small" onclick="AirDrop.acceptTransfer('${tr.tid}','vfs')">✔ ${tl('l.airdrop.accept_berkeos_downloads')}</button>
                ${canSave ? `<button class="lite-btn small" onclick="AirDrop.acceptTransfer('${tr.tid}','save')">💾 ${tl('l.airdrop.save_to_device')}</button>` : ''}
                ${!canSave && canDir ? `<button class="lite-btn small" onclick="AirDrop.acceptTransfer('${tr.tid}','dir')">💾 ${tl('l.airdrop.save_to_a_folder_on_device')}</button>` : ''}
                <button class="lite-btn small danger" onclick="AirDrop.rejectTransfer('${tr.tid}')">✕ ${tl('l.airdrop.reject')}</button></div>
                ${big ? `<div class="bd2-status err">${tl('l.airdrop.files_over_15_mb_do_not_fit_inside_b')}</div>` : ''}`;
        } else if (['sending', 'receiving'].includes(tr.status)) {
            prog = `<div class="bd2-prog"><div id="bd2-bar-${tr.tid}" style="width:${tr.total ? Math.min(100, (isIn ? tr.received : tr.sent) / tr.total * 100) : 100}%"></div></div><div class="bd2-status" id="bd2-txt-${tr.tid}">${this._progressText(tr)}</div>`;
            actions = `<div class="lite-toolbar" style="margin:6px 0 0"><button class="lite-btn small danger" onclick="AirDrop.cancel('${tr.tid}')">✕ ${tl('l.airdrop.cancel')}</button></div>`;
        } else if (tr.status === 'waiting') {
            actions = `<div class="lite-toolbar" style="margin:6px 0 0"><button class="lite-btn small danger" onclick="AirDrop.cancel('${tr.tid}')">✕ ${tl('l.airdrop.cancel')}</button></div>`;
        }
        const shown = tr.files.slice(0, 4).map(f => E(f.path)).join(', ') + (tr.files.length > 4 ? ` +${tr.files.length - 4}` : '');
        return `<div class="lite-row" style="flex-direction:column;align-items:stretch"><div style="display:flex;gap:8px;align-items:center"><div style="font-size:20px">${IconSettings.render(isIn ? 'download' : 'upload',{size:20})}</div>
            <div class="grow"><div class="t">${E(tr.name)} ${tr.kind === 'folder' ? IconSettings.render('folder',{size:12}) : ''}</div><div class="s">${tr.files.length} ${tl('l.airdrop.file_s')} · ${this._fmt(tr.total)} · ${E(tr.peer || '')}</div><div class="s">${shown}</div></div>
            <span class="lite-chip">${this._statusLabel(tr.status)}</span></div>${prog}${actions}${tr.note && !['request', 'sending', 'receiving'].includes(tr.status) ? `<div class="bd2-status">${E(tr.note)}</div>` : ''}</div>`;
    }
};
window.AirDrop = AirDrop;
document.addEventListener('DOMContentLoaded', () => AirDrop.init());
