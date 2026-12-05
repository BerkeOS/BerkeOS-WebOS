(function () {
  'use strict';
  const VK = window.VK;
  const PEER_URLS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.0/dist/peerjs.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.0/peerjs.min.js'];
  function iceConfig() {
    const ice = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }, { urls: 'stun:stun.cloudflare.com:3478' }];
    try { const c = JSON.parse(localStorage.getItem('berke_turn') || '[]'); if (Array.isArray(c)) c.forEach(x => { if (x && typeof x.urls === 'string' && /^turns?:/i.test(x.urls)) ice.push(x); }); } catch (e) {  }
    return { iceServers: ice };
  }
  const MAX = 9;
  const AUTO_MAX = 20;
  const Net = VK.Net = {
    role: null, peer: null, conns: new Map(), code: '', hostConn: null, busy: false, onData: null, onClose: null, onJoin: null,
    load() {
      if (window.Peer) return Promise.resolve();
      return new Promise((res, rej) => {
        let i = 0;
        const next = () => {
          if (window.Peer) return res();
          if (i >= PEER_URLS.length) return rej(new Error('peerjs'));
          const sc = document.createElement('script'); sc.src = PEER_URLS[i++];
          sc.onload = () => window.Peer ? res() : next();
          sc.onerror = () => { try { sc.remove(); } catch (e) {} next(); };
          document.head.appendChild(sc);
        };
        next();
      });
    },
    errKey(e) {
      const ty = e && (e.type || e.message) || '';
      if (ty === 'peer-unavailable') return 'errRoom';
      if (ty === 'peerjs') return 'errLib';
      if (ty === 'timeout' || ty === 'ice') return 'errNat';
      if (/network|server-error|socket|disconnected/.test(ty)) return 'errServer';
      return 'errNet';
    },
    host(tries, fixed) {
      tries = tries || 0;
      return this.load().then(() => new Promise((res, rej) => {
        const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = fixed || ''; if (!fixed) for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)];
        const p = this.peer = new Peer('vk-' + c.toLowerCase(), { config: iceConfig() }); let done = false;
        const to = setTimeout(() => { if (!done) { done = true; try { p.destroy(); } catch (e) {} rej(new Error('timeout')); } }, 15000);
        p.on('open', () => { if (done) return; done = true; clearTimeout(to); this.role = 'host'; this.code = c; this._ka(true); res(c); });
        p.on('connection', conn => this._incoming(conn));
        p.on('disconnected', () => { try { if (this.role === 'host' && !p.destroyed) p.reconnect(); } catch (e) {} });
        p.on('error', e => { if (done) return; done = true; clearTimeout(to); try { p.destroy(); } catch (x) {} if (e.type === 'unavailable-id' && !fixed && tries < 4) this.host(tries + 1).then(res, rej); else rej(e); });
      }));
    },
    _incoming(conn) {
      conn.on('open', () => {
        if (this.conns.size >= MAX) { try { conn.send({ t: 'full' }); } catch (e) {} setTimeout(() => conn.close(), 300); return; }
        this.conns.set(conn.peer, conn);
      });
      conn.on('data', d => {
        if (!this.conns.has(conn.peer) && this.conns.size < MAX) this.conns.set(conn.peer, conn);
        if (this.onData) { try { this.onData(conn.peer, d); } catch (e) { console.error('[net] data', e); } }
      });
      const drop = () => { if (this.conns.get(conn.peer) === conn) { this.conns.delete(conn.peer); if (this.onClose) this.onClose(conn.peer); } };
      conn.on('close', drop); conn.on('error', drop);
    },
    join(code) {
      return this.load().then(() => new Promise((res, rej) => {
        const p = this.peer = new Peer(undefined, { config: iceConfig() }); let done = false;
        const to = setTimeout(() => { if (!done) { done = true; this.close(); rej(new Error('timeout')); } }, 25000);
        p.on('error', e => { if (done) return; done = true; clearTimeout(to); this.close(); rej(e); });
        p.on('open', () => {
          const conn = p.connect('vk-' + code.toLowerCase().trim(), { reliable: true, serialization: 'json' });
          const watch = setInterval(() => { try { const pc = conn.peerConnection; if (done) return clearInterval(watch); if (pc && (pc.iceConnectionState === 'failed')) { clearInterval(watch); done = true; clearTimeout(to); this.close(); rej(new Error('ice')); } } catch (e) {} }, 700);
          setTimeout(() => clearInterval(watch), 26000);
          conn.on('open', () => { if (done) return; done = true; clearTimeout(to); this.role = 'client'; this.hostConn = conn; this.code = code.toUpperCase(); res(); });
          conn.on('data', d => { if (d && d.t === 'full' && this._onFull) { this._onFull(); return; } if (this.onData) { try { this.onData('host', d); } catch (e) { console.error('[net] data', e); } } });
          const drop = () => { if (this.role === 'client' && this.onClose && !this._probing) this.onClose('host'); };
          conn.on('close', drop); conn.on('error', e => { if (!done) { done = true; clearTimeout(to); this.close(); rej(e); } else drop(); });
        });
      }));
    },
    async auto(progress) {
      this._probing = true; let race = 0;
      try {
        for (let n = 1; n <= AUTO_MAX; n++) {
          const code = 'HOST' + n; if (progress) progress(n);
          try { await this.join(code); }
          catch (e) {
            const ty = (e && (e.type || e.message)) || '';
            if (ty === 'peer-unavailable') {
              try { await this.host(0, code); return { role: 'host', n, code }; }
              catch (e2) { if (e2 && e2.type === 'unavailable-id' && ++race < 12) { n--; continue; } throw e2; }
            }
            if (ty === 'timeout' || ty === 'ice') { this.close(); continue; }
            throw e;
          }
          const full = await new Promise(res => { let d = false; const fin = v => { if (!d) { d = true; res(v); } }; this._onFull = () => fin(true); setTimeout(() => fin(false), 1500); });
          this._onFull = null;
          if (!full && this.role === 'client') return { role: 'client', n, code };
          this.close();
        }
        throw new Error('auto-full');
      } finally { this._probing = false; this._onFull = null; }
    },
    async migrate(code, stagger) {
      this._probing = true; const t0 = Date.now(), sleep = ms => new Promise(r => setTimeout(r, ms));
      try {
        await sleep(1200 + (stagger || 0));
        while (Date.now() - t0 < 60000) {
          try { await this.join(code); return { role: 'client', code }; }
          catch (e) {
            const ty = (e && (e.type || e.message)) || '';
            if (ty === 'peerjs') throw e;
            if (ty === 'peer-unavailable') {
              try { await this.host(0, code); return { role: 'host', code }; }
              catch (e2) { if (e2 && e2.type === 'unavailable-id') continue;  }
            }
          }
          await sleep(2000);
        }
        throw new Error('migrate-timeout');
      } finally { this._probing = false; }
    },
    _ka(on) { clearInterval(this._kat); this._kat = null; if (on) this._kat = setInterval(() => { if (this.role === 'host' && this.conns.size) this.bcast({ t: 'ka' }); }, 1000); },
    send(id, m) { try { const c = id === 'host' ? this.hostConn : this.conns.get(id); if (c && c.open !== false) { c.send(m); return true; } } catch (e) { console.error('[net] send', e); } return false; },
    bcast(m, except) { this.conns.forEach((c, id) => { if (id !== except) { try { c.send(m); } catch (e) {} } }); },
    count() { return this.conns.size; },
    close() { this._ka(false); this.role = null; this.code = ''; this.hostConn = null; this.conns.forEach(c => { try { c.close(); } catch (e) {} }); this.conns.clear(); try { if (this.peer) this.peer.destroy(); } catch (e) {} this.peer = null; }
  };
})();
