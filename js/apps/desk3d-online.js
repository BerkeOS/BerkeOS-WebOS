const Online3D = {
    role: null, peer: null, conns: new Map(), calls: new Map(), hostConn: null, code: '', myId: '', hostName: 'Host',
    names: new Map(), allow: new Set(), avatars: new Map(), hstream: null, stream: null, video: null, sharing: false, ctl: false, pendingReq: false,
    status: '', err: '', D: null, S: null, grp: null, rmesh: null, rframe: null, rtex: null, phTex: null, panelEl: null, _pt: 0, _lastPtr: 0, _down: false, _dn: null, _asks: {},
    RX: 0, RY: 3.1, RZ: -6.2, RW: 6.4, MAX: 7,
    PEER_URLS: ['https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.0/dist/peerjs.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.0/peerjs.min.js'],

    myName: function () { let n = ''; try { n = localStorage.getItem('berkeos_d3_name') || ''; } catch (e) {} if (!n) { n = 'Oyuncu' + (10 + Math.floor(Math.random() * 90)); this.setName(n); } return n; },
    setName: function (n) { n = String(n || '').trim().slice(0, 14) || 'Oyuncu'; try { localStorage.setItem('berkeos_d3_name', n); } catch (e) {} },
    ice: function () {
        const ice = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }, { urls: 'stun:stun.cloudflare.com:3478' }];
        try { const c = JSON.parse(localStorage.getItem('berke_turn') || '[]'); if (Array.isArray(c)) c.forEach(x => { if (x && typeof x.urls === 'string' && /^turns?:/i.test(x.urls)) ice.push(x); }); } catch (e) {}
        return { iceServers: ice };
    },
    load: function () {
        if (window.Peer) return Promise.resolve();
        return new Promise((res, rej) => { let i = 0; const next = () => {
            if (window.Peer) return res(); if (i >= this.PEER_URLS.length) return rej(new Error('peerjs'));
            const sc = document.createElement('script'); sc.src = this.PEER_URLS[i++]; sc.onload = () => window.Peer ? res() : next(); sc.onerror = () => { try { sc.remove(); } catch (e) {} next(); }; document.head.appendChild(sc); }; next(); });
    },
    errText: function (e) {
        const t = e && (e.type || e.message) || '';
        if (t === 'peer-unavailable') return 'Oda bulunamadı. Kodu kontrol et; oda sahibi odayı açık tutmalı.';
        if (t === 'peerjs') return 'PeerJS yüklenemedi. İnterneti / reklam engelleyiciyi kontrol et.';
        if (t === 'timeout') return 'Bağlantı kurulamadı (ağ/NAT engeli olabilir). Aynı Wi-Fi\'de dene ya da TURN ekle.';
        if (/network|server-error|socket|disconnected/.test(t)) return 'Eşleştirme sunucusuna ulaşılamadı. İnternetini kontrol et.';
        return 'Bağlantı kurulamadı: ' + (t || 'bilinmeyen hata');
    },
    changed: function () { if (this.panelEl && this.panelEl.style.display !== 'none') this.panel(this.panelEl); this.paintPlaceholder(); },
    send: function (c, m) { try { if (c && c.open !== false) { c.send(m); return true; } } catch (e) {} return false; },
    bcast: function (m, except) { this.conns.forEach((c, id) => { if (id !== except) this.send(c, m); }); },

    host: function () {
        this.err = ''; this.status = 'Oda açılıyor...'; this.changed();
        return this._host(0).then(c => { this.status = 'Oda açık'; this.attachNow(); this.changed(); return c; }).catch(e => { this.leave(); this.err = this.errText(e); this.changed(); });
    },
    _host: function (tries) {
        return this.load().then(() => new Promise((res, rej) => {
            const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)];
            const p = this.peer = new Peer('b3d-' + c.toLowerCase(), { config: this.ice() }); let done = false;
            const to = setTimeout(() => { if (!done) { done = true; try { p.destroy(); } catch (e) {} rej(new Error('timeout')); } }, 15000);
            p.on('open', () => { if (done) return; done = true; clearTimeout(to); this.role = 'host'; this.code = c; this.myId = 'host'; this.hostName = this.myName(); res(c); });
            p.on('connection', conn => this._incoming(conn));
            p.on('disconnected', () => { try { if (this.role === 'host' && !p.destroyed) p.reconnect(); } catch (e) {} });
            p.on('error', e => { if (done) return; done = true; clearTimeout(to); try { p.destroy(); } catch (x) {} if (e.type === 'unavailable-id' && tries < 4) this._host(tries + 1).then(res, rej); else rej(e); });
        }));
    },
    _incoming: function (conn) {
        conn.on('open', () => {
            if (this.conns.size >= this.MAX) { this.send(conn, { t: 'full' }); setTimeout(() => { try { conn.close(); } catch (e) {} }, 300); return; }
            this.conns.set(conn.peer, conn);
        });
        conn.on('data', d => { if (!this.conns.has(conn.peer) && this.conns.size < this.MAX) this.conns.set(conn.peer, conn); try { this.hostData(conn, d); } catch (e) { console.error('[online3d]', e); } });
        const drop = () => { if (this.conns.get(conn.peer) !== conn) return; this.conns.delete(conn.peer); this.names.delete(conn.peer); this.allow.delete(conn.peer); this.removeAvatar(conn.peer);
            const cl = this.calls.get(conn.peer); if (cl) { try { cl.close(); } catch (e) {} this.calls.delete(conn.peer); } this.bcast({ t: 'bye', id: conn.peer }); this.banner(); this.changed(); };
        conn.on('close', drop); conn.on('error', drop);
    },
    hostData: function (conn, m) {
        if (!m || typeof m !== 'object') return; const id = conn.peer;
        if (m.t === 'hi') {
            const nm = String(m.name || 'Misafir').slice(0, 14); this.names.set(id, nm);
            this.send(conn, { t: 'welcome', you: id, host: this.hostName, peers: Array.from(this.names.entries()).filter(e => e[0] !== id).map(e => ({ id: e[0], name: e[1] })), sharing: !!this.hstream });
            this.bcast({ t: 'join', id, name: nm }, id); this.ensureAvatar(id, nm);
            if (this.hstream) this.callTo(id); this.changed(); return;
        }
        if (!this.names.has(id)) return;
        if (m.t === 'pos') { if (![m.x, m.z, m.yaw].every(isFinite)) return; this.moveAvatar(id, m.x, m.z, m.yaw); this.bcast({ t: 'pos', id, x: m.x, z: m.z, yaw: m.yaw }, id); return; }
        if (m.t === 'ctlreq') { if (this.allow.has(id)) this.send(conn, { t: 'ctl', on: true }); else if (!this.hstream) this.send(conn, { t: 'ctl', on: false, why: 'Host henüz ekran paylaşmıyor.' }); else this.ask(id); return; }
        if (!this.allow.has(id)) return;
        if (m.t === 'ptr') this.execPtr(m); else if (m.t === 'text') this.execText(m); else if (m.t === 'key') this.execKey(m);
    },
    callTo: function (id) { try { if (!this.peer || !this.hstream || this.calls.has(id)) return; const c = this.peer.call(id, this.hstream); this.calls.set(id, c); c.on('close', () => this.calls.delete(id)); c.on('error', () => this.calls.delete(id)); } catch (e) { console.error('[online3d] call', e); } },
    share: function () {
        if (this.role !== 'host' || this.hstream) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { this.err = 'Bu tarayıcı ekran paylaşımını desteklemiyor (masaüstü Chrome/Edge kullan).'; this.changed(); return; }
        navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 20 }, audio: false, preferCurrentTab: true }).then(s => {
            this.hstream = s; const tr = s.getVideoTracks()[0]; if (tr) tr.onended = () => this.unshare();
            this.conns.forEach((c, id) => this.callTo(id)); this.bcast({ t: 'share', on: true }); this.err = ''; this.changed();
        }).catch(e => { this.err = 'Paylaşım başlatılamadı: ' + (e && e.name === 'NotAllowedError' ? 'izin verilmedi' : (e && e.message || e)); this.changed(); });
    },
    unshare: function () {
        if (this.hstream) { try { this.hstream.getTracks().forEach(t => t.stop()); } catch (e) {} } this.hstream = null;
        this.calls.forEach(c => { try { c.close(); } catch (e) {} }); this.calls.clear();
        this.allow.forEach(id => this.send(this.conns.get(id), { t: 'ctl', on: false })); this.allow.clear();
        this.bcast({ t: 'share', on: false }); this.banner(); this.changed();
    },
    setAllow: function (id, on) { if (on) this.allow.add(id); else this.allow.delete(id); this.send(this.conns.get(id), { t: 'ctl', on: !!on }); this.banner(); this.changed(); },
    ask: function (id) {
        if (this._asks[id]) return; const nm = this.names.get(id) || 'Misafir';
        const d = document.createElement('div'); d.id = 'b3d-ask'; d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483000;background:#1a0b2a;color:#f3d9ff;border:1px solid #ff3fd0;border-radius:12px;padding:12px 14px;font:14px system-ui;box-shadow:0 10px 40px rgba(0,0,0,.6);display:flex;gap:10px;align-items:center';
        d.innerHTML = '<span>🌐 <b></b> uygulamalarını kullanmak istiyor</span>'; d.querySelector('b').textContent = nm;
        const mk = (t, bg, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'border:0;border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer;background:' + bg + ';color:#1a0016'; b.onclick = () => { clearTimeout(tm); delete this._asks[id]; d.remove(); f(); }; d.appendChild(b); };
        const tm = setTimeout(() => { delete this._asks[id]; d.remove(); this.send(this.conns.get(id), { t: 'ctl', on: false, why: 'Host yanıt vermedi.' }); }, 30000);
        mk('İzin ver', '#7affb0', () => this.setAllow(id, true)); mk('Reddet', '#ff7a8a', () => this.send(this.conns.get(id), { t: 'ctl', on: false, why: 'Host reddetti.' }));
        this._asks[id] = d; document.body.appendChild(d);
    },
    banner: function () {
        let b = document.getElementById('b3d-banner');
        if (!this.allow.size) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement('div'); b.id = 'b3d-banner'; b.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483000;background:#c01840;color:#fff;border-radius:10px;padding:6px 12px;font:13px system-ui;display:flex;gap:10px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.5)'; document.body.appendChild(b); }
        b.innerHTML = '<span></span><button style="border:0;border-radius:6px;padding:3px 10px;cursor:pointer;font:inherit">Kontrolü kes</button>';
        b.firstChild.textContent = '🌐 ' + Array.from(this.allow).map(i => this.names.get(i) || '?').join(', ') + ' seni kontrol ediyor';
        b.querySelector('button').onclick = () => { Array.from(this.allow).forEach(i => this.setAllow(i, false)); };
    },

    execPtr: function (m) {
        if (typeof m.k !== 'string') return; const now = performance.now();
        if (m.k === 'move' && now - this._lastPtr < 12) return; this._lastPtr = now;
        const x = Number(m.x), y = Number(m.y); if (m.k === 'cancel' || !isFinite(x) || !isFinite(y)) return;
        const px = Math.round(Math.min(1, Math.max(0, x)) * (innerWidth - 1)), py = Math.round(Math.min(1, Math.max(0, y)) * (innerHeight - 1));
        const el = document.elementFromPoint(px, py) || document.body; if (el.closest && el.closest('#b3d-banner, #b3d-ask')) return;
        const btn = m.b === 2 ? 2 : 0, btns = btn === 2 ? 2 : 1, F = (type, ex) => this._fire(el, type, px, py, ex);
        switch (m.k) {
            case 'move': F('pointermove', { buttons: m.d ? 1 : 0 }); F('mousemove', { buttons: m.d ? 1 : 0 }); break;
            case 'down': this._dn = { x: px, y: py }; F('pointerdown', { button: btn, buttons: btns }); F('mousedown', { button: btn, buttons: btns });
                try { const f = el.closest && el.closest('input,textarea,select,[contenteditable="true"],button,a,[tabindex]'); if (f && f.focus) f.focus({ preventScroll: true }); } catch (e) {} break;
            case 'up': { const d = this._dn; this._dn = null; F('pointerup', { button: btn }); F('mouseup', { button: btn });
                if (d && Math.hypot(px - d.x, py - d.y) < 14) { if (btn === 2) F('contextmenu', { button: 2, buttons: 2 }); else F('click', { detail: 1 }); } break; }
            case 'dbl': F('dblclick', { detail: 2 }); break;
            case 'wheel': { const dx = Math.max(-2000, Math.min(2000, Number(m.dx) || 0)), dy = Math.max(-2000, Math.min(2000, Number(m.dy) || 0)); let pr = false;
                try { const ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, deltaX: dx, deltaY: dy, deltaMode: 0 }); el.dispatchEvent(ev); pr = ev.defaultPrevented; } catch (e) {}
                if (!pr) { let s = el; while (s && s !== document.body) { const cs = getComputedStyle(s); if (/(auto|scroll)/.test(cs.overflowY) && s.scrollHeight > s.clientHeight + 1) { s.scrollBy({ left: dx, top: dy, behavior: 'auto' }); break; } s = s.parentElement; } } break; }
        }
    },
    _fire: function (el, type, px, py, extra) {
        const o = Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, screenX: px, screenY: py, button: 0, buttons: 0 }, extra || {});
        try { if (type.indexOf('pointer') === 0) el.dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 7, pointerType: 'mouse', isPrimary: true }, o))); else el.dispatchEvent(new MouseEvent(type, o)); } catch (e) {}
    },
    execText: function (m) {
        if (typeof m.s !== 'string') return; const s = m.s.slice(0, 200), a = document.activeElement; if (!a || a === document.body) return;
        try { if (!document.execCommand('insertText', false, s) && 'value' in a) { a.value += s; a.dispatchEvent(new Event('input', { bubbles: true })); } } catch (e) {}
    },
    execKey: function (m) {
        if (typeof m.key !== 'string' || m.key.length > 20) return; const a = document.activeElement || document.body;
        const init = { key: m.key, code: String(m.code || '').slice(0, 20), shiftKey: !!m.sh, ctrlKey: !!m.ct, altKey: !!m.al, metaKey: !!m.me, bubbles: true, cancelable: true, composed: true, view: window };
        let cancelled = false; try { cancelled = !a.dispatchEvent(new KeyboardEvent(m.k === 'up' ? 'keyup' : 'keydown', init)); } catch (e) {}
        if (m.k === 'up' || cancelled) return;
        const editable = a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName);
        if (!editable) { if (m.key === 'Enter' && /^(BUTTON|A)$/.test(a.tagName)) a.click(); return; }
        try { if (m.key === 'Backspace') document.execCommand('delete'); else if (m.key === 'Delete') document.execCommand('forwardDelete'); else if (m.key === 'Enter' && (a.tagName === 'TEXTAREA' || a.isContentEditable)) document.execCommand('insertText', false, '\n'); } catch (e) {}
    },

    join: function (code) {
        code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, ''); if (code.length < 4) { this.err = 'Oda kodunu yaz.'; this.changed(); return; }
        this.err = ''; this.status = 'Bağlanılıyor...'; this.changed();
        return this.load().then(() => new Promise((res, rej) => {
            const p = this.peer = new Peer(undefined, { config: this.ice() }); let done = false;
            const to = setTimeout(() => { if (!done) { done = true; rej(new Error('timeout')); } }, 25000);
            p.on('error', e => { if (done) return; done = true; clearTimeout(to); rej(e); });
            p.on('call', call => { call.answer(); call.on('stream', s => this.setStream(s)); call.on('close', () => this.setStream(null)); });
            p.on('open', () => {
                const conn = p.connect('b3d-' + code, { reliable: true, serialization: 'json' });
                const watch = setInterval(() => { try { const pc = conn.peerConnection; if (done) return clearInterval(watch); if (pc && pc.iceConnectionState === 'failed') { clearInterval(watch); done = true; clearTimeout(to); rej(new Error('timeout')); } } catch (e) {} }, 700);
                setTimeout(() => clearInterval(watch), 26000);
                conn.on('open', () => { if (done) return; done = true; clearTimeout(to); this.role = 'guest'; this.hostConn = conn; this.code = code.toUpperCase(); this.send(conn, { t: 'hi', name: this.myName() }); res(); });
                conn.on('data', d => { try { this.guestData(d); } catch (e) { console.error('[online3d]', e); } });
                const drop = () => { if (this.role === 'guest') { this.leave(); this.err = 'Oda sahibi ayrıldı.'; this.changed(); } };
                conn.on('close', drop); conn.on('error', e => { if (!done) { done = true; clearTimeout(to); rej(e); } else drop(); });
            });
        })).then(() => { this.status = 'Bağlandı'; this.attachNow(); this.changed(); }).catch(e => { this.leave(); this.err = this.errText(e); this.changed(); });
    },
    guestData: function (m) {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'welcome') { this.myId = String(m.you || ''); this.hostName = String(m.host || 'Host').slice(0, 14); this.sharing = !!m.sharing; this.ensureAvatar('host', this.hostName); (m.peers || []).forEach(p => p && p.id && this.ensureAvatar(String(p.id), String(p.name || '?').slice(0, 14))); this.changed(); }
        else if (m.t === 'join') { this.ensureAvatar(String(m.id), String(m.name || '?').slice(0, 14)); this.changed(); }
        else if (m.t === 'bye') { this.removeAvatar(String(m.id)); this.changed(); }
        else if (m.t === 'pos') { if (String(m.id) !== this.myId && [m.x, m.z, m.yaw].every(isFinite)) this.moveAvatar(String(m.id), m.x, m.z, m.yaw); }
        else if (m.t === 'share') { this.sharing = !!m.on; if (!m.on) this.setStream(null); this.changed(); }
        else if (m.t === 'ctl') { this.ctl = !!m.on; this.pendingReq = false; if (!m.on && m.why) this.note(m.why); else this.note(m.on ? '✅ Kontrol izni verildi' : 'Kontrol kapandı'); this.changed(); }
        else if (m.t === 'full') { this.leave(); this.err = 'Oda dolu.'; this.changed(); }
    },
    setStream: function (s) {
        this.stream = s;
        if (this.video) { try { this.video.srcObject = null; } catch (e) {} this.video = null; }
        if (s) { const v = this.video = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = s; v.onloadedmetadata = () => { this.fitVideo(); }; const pl = v.play(); if (pl && pl.catch) pl.catch(() => {}); }
        this.applyTex();
    },
    canRemote: function () { return this.role === 'guest' && !!this.rmesh; },
    wantCtl: function () { if (this.role !== 'guest') return; if (!this.stream) { this.note(this.sharing ? 'Görüntü bekleniyor...' : 'Host henüz ekran paylaşmıyor.'); return; } if (this.ctl || this.pendingReq) return; this.pendingReq = true; this.send(this.hostConn, { t: 'ctlreq' }); this.note('Host\'tan kontrol izni bekleniyor...'); },
    note: function (msg) {
        const D = this.D; if (!D || !D.body) return; let n = D.body.querySelector('.d3-note');
        if (!n) { n = document.createElement('div'); n.className = 'd3-note'; n.style.cssText = 'position:absolute;top:44px;left:50%;transform:translateX(-50%);background:rgba(20,8,32,.92);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:10px;padding:6px 12px;font-size:13px;z-index:4;pointer-events:none'; D.body.appendChild(n); }
        n.textContent = msg; n.style.display = 'block'; clearTimeout(this._nt); this._nt = setTimeout(() => { n.style.display = 'none'; }, 3500);
    },
    leave: function () {
        this.unshareQuiet(); this.conns.forEach(c => { try { c.close(); } catch (e) {} }); this.conns.clear(); this.calls.clear();
        try { if (this.hostConn) this.hostConn.close(); } catch (e) {} try { if (this.peer) this.peer.destroy(); } catch (e) {}
        this.peer = null; this.hostConn = null; this.role = null; this.code = ''; this.myId = ''; this.names.clear(); this.allow.clear(); this.sharing = false; this.ctl = false; this.pendingReq = false; this.status = '';
        Array.from(this.avatars.keys()).forEach(id => this.removeAvatar(id)); this.setStream(null); this.banner(); Object.keys(this._asks).forEach(k => { try { this._asks[k].remove(); } catch (e) {} }); this._asks = {};
        if (this.D && this.D.rfocus) this.D.exitR(); this.applyTex(); this.changed();
    },
    unshareQuiet: function () { if (this.hstream) { try { this.hstream.getTracks().forEach(t => t.stop()); } catch (e) {} this.hstream = null; } },

    attachNow: function () { if (this.rmesh) { this.rmesh.visible = this.role === 'guest'; this.applyTex(); } },
    attach: function (D) {
        const T = THREE, S = D.S; this.D = D; this.S = S;
        this.grp = new T.Group(); S.scene.add(this.grp);
        const RH = this.RW * 9 / 16, g = this.rmesh = new T.Group();
        this.rframe = new T.Mesh(new T.BoxGeometry(this.RW + .3, RH + .3, .1), new T.MeshBasicMaterial({ color: 0xff3fd0 })); this.rframe.position.z = -.07; g.add(this.rframe);
        this.rscreen = new T.Mesh(new T.PlaneGeometry(this.RW, RH), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); g.add(this.rscreen);
        g.position.set(this.RX, this.RY, this.RZ); this.grp.add(g); this.rplane = new T.Plane(new T.Vector3(0, 0, 1), -this.RZ);
        this.rtex = null; this.phTex = null; this.applyTex(); this.fitVideo(); g.visible = this.role === 'guest';
        this.avatars.forEach((a, id) => { a.g = null; this.buildAvatar(id); });
        S.anim.push(() => this.tick());
    },
    detach: function () { this.rmesh = null; this.grp = null; this.D = null; this.S = null; this.rtex = null; this.phTex = null; this.avatars.forEach(a => { a.g = null; }); },
    paintPlaceholder: function () {
        if (!this.phTex || !this.phCv) return; const c = this.phCv, x = c.getContext('2d'); x.fillStyle = '#12061f'; x.fillRect(0, 0, c.width, c.height);
        x.strokeStyle = '#ff3fd0'; x.lineWidth = 6; x.strokeRect(10, 10, c.width - 20, c.height - 20); x.fillStyle = '#f3d9ff'; x.textAlign = 'center'; x.font = 'bold 54px system-ui';
        x.fillText('🌐 ' + this.hostName + ' ekranı', c.width / 2, c.height / 2 - 20); x.font = '34px system-ui'; x.fillStyle = '#ff9be8';
        x.fillText(this.sharing ? 'Görüntü bekleniyor...' : 'Host henüz ekran paylaşmıyor', c.width / 2, c.height / 2 + 40); this.phTex.needsUpdate = true;
    },
    applyTex: function () {
        if (!this.rscreen) return; const T = THREE, m = this.rscreen.material;
        if (this.video) { if (!this.rtex || this.rtex.image !== this.video) { this.rtex = new T.VideoTexture(this.video); this.rtex.minFilter = T.LinearFilter; this.rtex.generateMipmaps = false; } m.map = this.rtex; m.color.set(0xffffff); }
        else { if (!this.phTex) { this.phCv = document.createElement('canvas'); this.phCv.width = 1280; this.phCv.height = 720; this.phTex = new T.CanvasTexture(this.phCv); } m.map = this.phTex; this.paintPlaceholder(); }
        m.needsUpdate = true; if (this.rmesh) this.rmesh.visible = this.role === 'guest';
    },
    fitVideo: function () {
        if (!this.rmesh) return; const v = this.video, asp = v && v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9, RH = this.RW / asp, k = RH / (this.RW * 9 / 16);
        this.rscreen.scale.y = k; this.rframe.scale.y = (RH + .3) / (this.RW * 9 / 16 + .3); this.rmesh.position.y = Math.max(this.RY, RH / 2 + .6);
    },
    curH: function () { const v = this.video, asp = v && v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9; return this.RW / asp; },
    camTarget: function (cam) {
        if (!this.rmesh || this.role !== 'guest') return null; const T = THREE, tf = Math.tan(cam.fov * Math.PI / 360), H = this.curH(), y = this.rmesh.position.y;
        const D = Math.max(this.RW * 1.1 / (2 * tf * cam.aspect), H * 1.25 / (2 * tf));
        return { dp: new T.Vector3(this.RX, Math.max(1.8, y - .3), this.RZ + D), dl: new T.Vector3(this.RX, y, this.RZ) };
    },
    hitRemote: function (rc) { return !!(this.canRemote() && this.rmesh.visible && rc.intersectObject(this.rscreen, false).length); },
    _uv: function (rc) {
        const T = THREE, v = new T.Vector3(); if (!rc.ray.intersectPlane(this.rplane, v)) return null;
        const H = this.curH(), y0 = this.rmesh.position.y; return { u: (v.x - this.RX) / this.RW + .5, v: 1 - ((v.y - y0) / H + .5) };
    },
    rptr: function (kind, e, rc) {
        if (!this.canRemote()) return false; const q = this._uv(rc); if (!q) return false; const inside = q.u >= 0 && q.u <= 1 && q.v >= 0 && q.v <= 1, cl = a => Math.min(1, Math.max(0, a));
        const out = { t: 'ptr', x: cl(q.u), y: cl(q.v), b: e.button === 2 ? 2 : 0 };
        if (kind === 'down') { if (!inside) return false; if (!this.ctl) { this.wantCtl(); return true; } this._down = true; out.k = 'down'; }
        else if (kind === 'move') { if (!this._down) return true; out.k = 'move'; out.d = 1; }
        else if (kind === 'up') { if (!this._down) return true; this._down = false; out.k = 'up'; }
        else if (kind === 'wheel') { if (!inside) return false; if (!this.ctl) return true; out.k = 'wheel'; out.dx = 0; out.dy = Math.max(-1000, Math.min(1000, e.deltaY)); }
        else return false;
        this.send(this.hostConn, out); return true;
    },
    rkey: function (e, down) {
        if (!this.ctl) { if (down) this.wantCtl(); return; }
        if (down && e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { this.send(this.hostConn, { t: 'text', s: e.key }); return; }
        if (!down && e.key && e.key.length === 1 && !e.ctrlKey) return;
        this.send(this.hostConn, { t: 'key', k: down ? 'down' : 'up', key: String(e.key || '').slice(0, 20), code: String(e.code || '').slice(0, 20), sh: e.shiftKey, ct: e.ctrlKey, al: e.altKey, me: e.metaKey });
    },
    ensureAvatar: function (id, name) { let a = this.avatars.get(id); if (!a) { a = { name, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, tyaw: 0, g: null, fresh: true }; this.avatars.set(id, a); } a.name = name; if (this.grp && !a.g) this.buildAvatar(id); },
    removeAvatar: function (id) { const a = this.avatars.get(id); if (a && a.g && this.grp) { this.grp.remove(a.g); try { this.D && this.D.disposeObj(a.g); } catch (e) {} } this.avatars.delete(id); },
    moveAvatar: function (id, x, z, yaw) { const a = this.avatars.get(id); if (!a) return; a.tx = Math.max(-13, Math.min(13, x)); a.tz = Math.max(-13, Math.min(13, z)); a.tyaw = yaw; if (a.fresh) { a.x = a.tx; a.z = a.tz; a.yaw = yaw; a.fresh = false; } },
    buildAvatar: function (id) {
        const T = THREE, a = this.avatars.get(id); if (!a || !this.grp) return; let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; const col = new T.Color().setHSL(((h >>> 0) % 360) / 360, .75, .55);
        const g = new T.Group(), body = new T.Mesh(new T.CylinderGeometry(.26, .3, 1.0, 14), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35, roughness: .6 })); body.position.y = .62;
        const head = new T.Mesh(new T.SphereGeometry(.24, 16, 12), new T.MeshStandardMaterial({ color: 0xf3d9ff, emissive: 0x442266, emissiveIntensity: .4 })); head.position.y = 1.42;
        const visor = new T.Mesh(new T.BoxGeometry(.3, .09, .12), new T.MeshBasicMaterial({ color: 0x4dd2ff })); visor.position.set(0, 1.45, -.2);
        const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = 'bold 34px system-ui'; x.textAlign = 'center'; x.fillStyle = 'rgba(20,8,32,.8)'; x.fillRect(0, 8, 256, 48); x.fillStyle = '#fff'; x.fillText(a.name, 128, 45);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: false })); sp.scale.set(1.6, .4, 1); sp.position.y = 1.95;
        g.add(body, head, visor, sp); g.position.set(a.x, 0, a.z); g.rotation.y = a.yaw; this.grp.add(g); a.g = g;
    },
    tick: function () {
        const D = this.D; if (!D || !D.cam) return; const now = performance.now();
        this.avatars.forEach(a => { if (!a.g) return; a.x += (a.tx - a.x) * .25; a.z += (a.tz - a.z) * .25; let dy = a.tyaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * .25; a.g.position.set(a.x, 0, a.z); a.g.rotation.y = a.yaw; });
        if (this.role && now - this._pt > 100) {
            this._pt = now; const d = new THREE.Vector3(); D.cam.getWorldDirection(d); const m = { t: 'pos', x: +D.cam.position.x.toFixed(2), z: +D.cam.position.z.toFixed(2), yaw: +Math.atan2(-d.x, -d.z).toFixed(2) };
            if (this.role === 'host') { if (this.conns.size) this.bcast(Object.assign({ id: 'host' }, m)); } else this.send(this.hostConn, m);
        }
    },

    panel: function (el) {
        this.panelEl = el; el.innerHTML = '';
        const mk = (tag, css, txt, p) => { const n = document.createElement(tag); if (css) n.style.cssText = css; if (txt != null) n.textContent = txt; (p || el).appendChild(n); return n; };
        const BS = 'background:rgba(60,24,86,.9);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:8px;padding:6px 8px;font:inherit;cursor:pointer;margin:3px 3px 3px 0';
        const IN = 'background:#12061f;color:#f3d9ff;border:1px solid #7a3aa8;border-radius:8px;padding:6px 8px;font:inherit;width:100%;box-sizing:border-box;margin:3px 0';
        mk('div', 'font-weight:700;color:#ff9be8;margin-bottom:6px', '🌐 Online 3D oda');
        const nm = mk('input', IN); nm.placeholder = 'Adın'; nm.maxLength = 14; nm.value = this.myName(); nm.onchange = () => { this.setName(nm.value); nm.value = this.myName(); if (this.role === 'host') this.hostName = nm.value; };
        if (this.err) mk('div', 'color:#ff8a9a;margin:6px 0', this.err);
        if (!this.role) {
            mk('div', 'opacity:.75;margin:4px 0', this.status || 'Arkadaşınla aynı 3D odada buluş; host\'un ekranını/uygulamalarını paylaşabilir.');
            const b = mk('button', BS, '🏠 Oda aç (host)'); b.onclick = () => this.host();
            const cd = mk('input', IN + ';text-transform:uppercase;letter-spacing:3px;text-align:center'); cd.placeholder = 'ODA KODU'; cd.maxLength = 8;
            const j = mk('button', BS, '➡ Katıl'); j.onclick = () => this.join(cd.value); cd.onkeydown = e => { if (e.key === 'Enter') j.click(); e.stopPropagation(); }; cd.onkeyup = e => e.stopPropagation();
        } else if (this.role === 'host') {
            mk('div', 'font-size:11px;opacity:.7', 'Oda kodu'); const c = mk('div', 'font-size:26px;font-weight:800;letter-spacing:6px;color:#fff;margin-bottom:4px', this.code);
            const cp = mk('button', BS, '📋 Kopyala'); cp.onclick = () => { try { navigator.clipboard.writeText(this.code); cp.textContent = '✔ Kopyalandı'; } catch (e) {} };
            const sh = mk('button', BS + ';' + (this.hstream ? 'background:#c01840' : ''), this.hstream ? '⏹ Paylaşımı durdur' : '🖥 Ekranımı paylaş'); sh.onclick = () => (this.hstream ? this.unshare() : this.share());
            mk('div', 'opacity:.7;font-size:11px;margin:2px 0 6px', this.hstream ? '📡 Paylaşılıyor. Misafir kontrol isterse onay kutusu çıkar.' : 'Paylaşırken "Bu sekme"yi seç. Misafirler odalarında ekranını görür. (Gerçek masaüstüne geçince uygulamaların görünür.)');
            mk('div', 'font-weight:700;margin-top:6px', 'Oyuncular (' + this.names.size + '/' + this.MAX + ')');
            this.names.forEach((n, id) => { const r = mk('div', 'display:flex;align-items:center;justify-content:space-between;margin:3px 0'); mk('span', '', '👤 ' + n, r); const on = this.allow.has(id); const t = mk('button', BS + ';margin:0;' + (on ? 'background:#c01840' : ''), on ? 'Kontrolü kes' : 'Kontrol ver', r); t.disabled = !this.hstream; t.onclick = () => this.setAllow(id, !on); });
            if (!this.names.size) mk('div', 'opacity:.6', 'Henüz kimse yok. Kodu paylaş.');
            const q = mk('button', BS, '✖ Odayı kapat'); q.onclick = () => this.leave();
        } else {
            mk('div', '', '✅ ' + this.hostName + ' odasındasın (' + this.code + ')'); mk('div', 'opacity:.75;margin:4px 0', this.stream ? '📺 Host ekranı odada, ekrana tıkla/yaklaş.' : (this.sharing ? '⏳ Görüntü geliyor...' : 'Host henüz ekran paylaşmıyor.'));
            const go = mk('button', BS, '🖥 Host ekranına git'); go.disabled = !this.stream; go.onclick = () => { if (this.D) this.D.enterR(); };
            mk('div', 'font-weight:700;margin-top:6px', 'Odadakiler'); this.avatars.forEach(a => mk('div', '', '👤 ' + a.name));
            const q = mk('button', BS, '🚪 Ayrıl'); q.onclick = () => this.leave();
        }
    }
};
window.Online3D = Online3D;
