(function () {
  'use strict';
  const BC = window.BC, $ = id => document.getElementById(id);
  const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.0/dist/peerjs.min.js';
  const ICE = { iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
  ] };
  const MAX = 8, t = (k, p) => BC.t(k, p);
  const toast = m => { try { BC.UI.toast(m); } catch (e) {} };

  const Net = BC.Net = {
    role: null,
    peer: null, conns: new Map(), players: new Map(), code: '', myId: '', sendT: 0,

    get client() { return this.role === 'client'; },

    load: function () {
      return new Promise((res, rej) => {
        if (window.Peer) return res();
        const s = document.createElement('script'); s.src = PEER_URL; s.onload = res; s.onerror = () => rej(new Error('PeerJS'));
        document.head.appendChild(s);
      });
    },
    status: function (m) { const e = $('mp-status'); if (e) e.textContent = m || ''; },

    host: function (tries) {
      const G = BC.Game; if (!G.world || this.role || this.busy) return;
      this.busy = true; tries = tries || 0;
      this.status(t('mp.connecting'));
      this.load().then(() => {
        const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = '';
        for (let i = 0; i < 6; i++) c += A[Math.floor(Math.random() * A.length)];
        const p = this.peer = new Peer('bc-' + c.toLowerCase(), { config: ICE });
        const to = setTimeout(() => { if (!this.role) { this.status(t('mp.timeout')); this.close(); } }, 15000);
        p.on('open', () => {
          clearTimeout(to); this.busy = false;
          this.role = 'host'; this.code = c; this.myId = 'host';
          this.status(t('mp.open', { c: c }));
          const b = $('mp-code'); if (b) b.textContent = c;
          const sh = $('mp-share'); if (sh) sh.classList.remove('hidden');
          this.badge();
          try { BC.UI.refreshMp(); } catch (e) {}
          toast(t('mp.openToast', { c: c }));
        });
        p.on('connection', conn => this.onConn(conn));
        p.on('disconnected', () => { try { if (this.role === 'host' && this.peer && !this.peer.destroyed) this.peer.reconnect(); } catch (e) {} });
        p.on('error', e => {
          clearTimeout(to);
          if (!this.role && e.type === 'unavailable-id' && tries < 4) { try { p.destroy(); } catch (x) {} this.peer = null; this.busy = false; return this.host(tries + 1); }
          this.status(t('mp.error', { e: e.type }));
          if (!this.role) this.close();
        });
      }).catch(() => { this.busy = false; this.status(t('mp.peerfail')); });
    },
    badge: function () {
      const b = $('mp-badge'); if (!b) return;
      if (this.role === 'host' && this.code) { b.textContent = t('mp.badge', { c: this.code }); b.classList.remove('hidden'); }
      else b.classList.add('hidden');
    },
    onConn: function (conn) {
      conn.on('open', () => {
        if (this.conns.size >= MAX) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
        const G = BC.Game, id = conn.peer;
        this.conns.set(id, conn);
        conn.send({ t: 'init', id: id, seed: G.meta.seed, type: G.meta.type, mode: G.mode, name: G.meta.name,
          edits: G.world.exportEdits(), time: BC.Sky.time, days: BC.Sky.days, spawn: G.spawn, host: this.localState() });
        this.players.forEach((s, pid) => conn.send({ t: 'p', id: pid, s: s }));
        toast(t('mp.joined'));
      });
      conn.on('data', d => this.onData(d, conn.peer));
      conn.on('close', () => this.drop(conn.peer));
      conn.on('error', () => this.drop(conn.peer));
    },
    drop: function (id) {
      if (!this.conns.delete(id) && this.role === 'host') return;
      this.players.delete(id);
      if (this.role === 'host') this.bcast({ t: 'left', id: id });
      toast(t('mp.left'));
    },

    join: function (code) {
      code = (code || '').trim().toLowerCase().replace(/^bc-/, '');
      if (!/^[a-z0-9]{6}$/.test(code)) return this.status(t('mp.invalid'));
      if (this.role) return;
      this.status(t('mp.connecting'));
      this.load().then(() => {
        const p = this.peer = new Peer(undefined, { config: ICE });
        const to = setTimeout(() => { this.status(t('mp.timeout')); this.close(); }, 20000);
        p.on('open', () => {
          const conn = p.connect('bc-' + code, { reliable: true });
          conn.on('open', () => { clearTimeout(to); this.conns.set('host', conn); this.role = 'client'; this.status(t('mp.waiting')); });
          conn.on('data', d => this.onData(d, 'host'));
          conn.on('close', () => { if (this.role) { toast(t('mp.closed')); BC.Game.quitToTitle(); } });
        });
        p.on('error', e => { clearTimeout(to); this.status(e.type === 'peer-unavailable' ? t('mp.notfound') : t('mp.error', { e: e.type })); this.close(); });
      }).catch(() => this.status(t('mp.peerfail')));
    },

    bcast: function (m, except) { this.conns.forEach((c, id) => { if (id !== except && c.open) c.send(m); }); },
    localState: function () { const p = BC.Game.player; return p ? [p.pos[0], p.pos[1], p.pos[2], p.yaw] : null; },

    onData: function (d, from) {
      if (!d || !d.t) return;
      const G = BC.Game;
      if (d.t === 'init' && this.role === 'client') {
        this.myId = d.id;
        G.mpInit = d;
        G.startWorld({ id: 'mp', name: d.name, mode: d.mode, type: d.type, seed: d.seed });
        this.players.set('host', d.host);
        BC.Sky.days = d.days || 1; BC.Sky.set(d.time || 0);
      } else if (d.t === 'full') { this.status(t('mp.full')); this.close(); }
      else if (d.t === 'b') {
        this.applyBlock(d.x, d.y, d.z, d.id);
        if (this.role === 'host') this.bcast(d, from);
      } else if (d.t === 'p') {
        if (this.role === 'host') { this.players.set(from, d.s); this.bcast({ t: 'p', id: from, s: d.s }, from); }
        else if (d.id !== this.myId) this.players.set(d.id, d.s);
      } else if (d.t === 'left') { this.players.delete(d.id); }
    },
    applyBlock: function (x, y, z, id) {
      const w = BC.Game.world; if (!w) return;
      if (w.setBlock(x, y, z, id)) { BC.Game.rebuildNow(w); return; }
      const cx = x >> 4, cz = z >> 4, key = w.key(cx, cz);
      if (w.chunks.has(key) || y < 0 || y >= BC.H) return;
      let m = w.edits.get(key); if (!m) { m = new Map(); w.edits.set(key, m); }
      m.set((y * 16 + (z & 15)) * 16 + (x & 15), id);
    },
    sendBlock: function (x, y, z, id) { if (this.role) this.bcast({ t: 'b', x: x, y: y, z: z, id: id }); },

    tick: function (dt) {
      if (!this.role) return;
      this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 0.08;
      const s = this.localState(); if (!s) return;
      if (this.role === 'host') this.bcast({ t: 'p', id: 'host', s: s });
      else this.bcast({ t: 'p', s: s });
    },

    drawPlayers: function (buf) {
      if (!this.role) return;
      const T_ = BC.Mesher, D = BC.DEFS, B = BC.B, skins = [B.PLANKS, B.SNOW, B.SAND, B.BRICKS || B.COBBLE];
      let i = 0;
      this.players.forEach((s, id) => {
        if (!s) return; const sk = D[skins[(i++) % skins.length]], hd = D[B.SAND];
        T_.pushCube(buf, s[0], s[1] + 0.55, s[2], 0.28, sk, s[3], 1, 1);
        T_.pushCube(buf, s[0], s[1] + 1.4, s[2], 0.22, hd, s[3], 1, 1);
      });
    },

    close: function () {
      this.role = null; this.code = ''; this.busy = false; this.pendingHost = false;
      this.conns.forEach(c => { try { c.close(); } catch (e) {} }); this.conns.clear(); this.players.clear();
      if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
      BC.Game.mpInit = null;
      const b = $('mp-code'); if (b) b.textContent = '';
      const sh = $('mp-share'); if (sh) sh.classList.add('hidden');
      this.badge();
    }
  };
})();
