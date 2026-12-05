(function () {
  'use strict';
  const VK = window.VK, G = VK.Game, W = VK.WEAPONS, Fx = VK.Fx, A = VK.Audio, AI = VK.AI, Net = VK.Net, t = k => VK.t(k), clamp = VK.clamp, TAU = Math.PI * 2, $ = id => document.getElementById(id);
  const TEAMC = [[0.12, 0.55, 1.0], [1.0, 0.36, 0.1]];
  const rayBox = (ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1, maxT) => {
    let t0 = 0, t1 = maxT;
    for (let k = 0; k < 3; k++) {
      const o = k === 0 ? ox : k === 1 ? oy : oz, d = k === 0 ? dx : k === 1 ? dy : dz, lo = k === 0 ? x0 : k === 1 ? y0 : z0, hi = k === 0 ? x1 : k === 1 ? y1 : z1;
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; } else { let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return -1; }
    } return t0;
  };
  const raySph = (ox, oy, oz, dx, dy, dz, cx, cy, cz, r, maxT) => { const lx = cx - ox, ly = cy - oy, lz = cz - oz, tc = lx * dx + ly * dy + lz * dz; if (tc < 0) return -1; const d2 = lx * lx + ly * ly + lz * lz - tc * tc; if (d2 > r * r) return -1; const th = Math.sqrt(r * r - d2), tt = tc - th; return tt >= 0 && tt <= maxT ? tt : -1; };

  Object.assign(G, {
    hitActor(a, ox, oy, oz, dx, dy, dz, maxT) {
      let best = null, bt = maxT, head = false;
      for (const v of this.actors) {
        if (v === a || !v.alive || !this.hostile(a, v)) continue; const b = v.body, s = v.scale, r = 0.4 * s, cr = b.crouch;
        if ((b.x - ox) * dx + (b.z - oz) * dz < -2) continue;
        const hy = b.y + (cr ? 1.0 : 1.55) * s, hr = 0.25 * s;
        const th = raySph(ox, oy, oz, dx, dy, dz, b.x, hy, b.z, hr, bt);
        if (th >= 0 && th < bt) { bt = th; best = v; head = true; }
        const tb = rayBox(ox, oy, oz, dx, dy, dz, b.x - r, b.y, b.z - r, b.x + r, b.y + (cr ? 0.85 : 1.36) * s, b.z + r, bt);
        if (tb >= 0 && tb < bt) { bt = tb; best = v; head = false; }
      }
      return best ? { v: best, t: bt, head } : null;
    },
    shoot(a, wi, ox, oy, oz, yaw, pitch, sp) {
      const wd = W[wi], w = this.world, sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), sp_ = Math.sin(pitch);
      const f = [-sy * cp, sp_, -cy * cp], r = [cy, 0, -sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const ends = []; const dm = a.isBot ? (a.ai.d.dmg * (a.type === 'heavy' ? 1.15 : 1)) : 1; let hitSomeone = false;
      const gen = a === this.local ? (this.vmMuzzle || [ox, oy - 0.15, oz]) : [ox + f[0] * 0.7, oy - 0.2 + f[1] * 0.7, oz + f[2] * 0.7];
      for (let p = 0; p < wd.pellets; p++) {
        const ang = Math.tan(sp * Math.sqrt(Math.random())), th = Math.random() * TAU, cs = Math.cos(th) * ang, sn = Math.sin(th) * ang;
        let dx = f[0] + r[0] * cs + u[0] * sn, dy = f[1] + r[1] * cs + u[1] * sn, dz = f[2] + r[2] * cs + u[2] * sn; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
        let tw = w.ray(ox, oy, oz, dx, dy, dz, wd.range), kind = 0, nx = 0, ny = 1, nz = 0;
        if (tw < 0) tw = wd.range; else { nx = w.nrm[0]; ny = w.nrm[1]; nz = w.nrm[2]; } if (tw >= wd.range) kind = 2;
        const h = this.hitActor(a, ox, oy, oz, dx, dy, dz, tw);
        let T = tw;
        if (h) {
          T = h.t; kind = 1; nx = -dx; ny = -dy; nz = -dz; hitSomeone = true;
          if (this.host) { const fo = wd.falloff, k = clamp(1 - (T - fo[0]) / (fo[1] - fo[0]), 0, 1), dmg = wd.dmg * (fo[2] + (1 - fo[2]) * k) * (h.head ? wd.head : 1) * dm; this.damage(h.v, dmg, a, h.head, wi, p === 0 || wd.pellets === 1); }
        }
        const ex = ox + dx * T, ey = oy + dy * T, ez = oz + dz * T; ends.push(ex, ey, ez, kind, nx, ny, nz);
        if (p < 4 || kind === 1) this.visShot(wd, gen, ex, ey, ez, kind, nx, ny, nz, p < 4);
      }
      if (a !== this.local) this.shotSound(a, wi, ox, oy, oz);
      a.lastFire = this.time; a.pingT = this.time + 2; void hitSomeone;
      if (this.host) this.emit({ e: 'shot', a: a.id, w: wi, o: [gen[0], gen[1], gen[2]], p: [ox, oy, oz], n: ends.slice(0, 28).map(v => Math.round(v * 100) / 100) });
      return ends;
    },
    visShot(wd, g, ex, ey, ez, kind, nx, ny, nz, tracer) {
      if (tracer && (kind !== 1 || true)) { const dx = ex - g[0], dy = ey - g[1], dz = ez - g[2]; if (dx * dx + dy * dy + dz * dz > 1) Fx.tracer(g[0], g[1], g[2], ex, ey, ez, wd.trace, wd.len); }
      if (kind === 0) { Fx.impact(ex, ey, ez, nx, ny, nz); this.gfx.decal(ex, ey, ez, nx, ny, nz, 0.07 + Math.random() * 0.06, Math.random() * 6.28, 0.85); }
      else if (kind === 1) Fx.spark(ex, ey, ez, [0.4, 0.9, 1.0], 5, 5);
    },
    shotSound(a, wi, x, y, z) { const wd = W[wi]; A.play(wd.snd, [x, y, z], 0.9, 0.95 + Math.random() * 0.1); },

    damage(v, amt, att, head, wi, notify) {
      if (!this.host || !v.alive || v.prot > 0 || this.cd > 0 || this.ended || amt <= 0) return;
      if (att && att !== v && !this.hostile(att, v)) return;
      v.hp -= amt; v.lastHit = this.time; if (att) { v.killer = att; }
      if (notify !== false) { if (att && att !== v) this.emit({ e: 'hit', v: v.id, a: att.id, d: Math.round(amt), h: head ? 1 : 0 }, att.id); this.emit({ e: 'hurt', v: v.id, a: att ? att.id : 0, d: Math.round(amt) }, v.id); if (v !== this.local && att !== this.local) this.emit({ e: 'flash', v: v.id }); }
      if (v.hp <= 0) this.kill(v, att, head, wi);
    },
    kill(v, att, head, wi) {
      v.alive = false; v.hp = 0; v.deaths++; v.dead = 0; v.killer = att;
      if (att && att !== v) { att.kills++; if (this.mode === 'tdm') this.teamScore[att.team]++; att.score += this.mode === 'surv' ? 100 + (head ? 25 : 0) : 1; } else if (att === v && this.mode !== 'surv') { v.score = Math.max(0, v.score - 1); }
      if (this.mode === 'dm') v.score = v.kills; v.respawnT = this.mode === 'surv' ? -1 : (v.isBot ? 3 + Math.random() * 2 : 3);
      this.emit({ e: 'kill', v: v.id, a: att ? att.id : 0, w: wi, h: head ? 1 : 0 });
    },

    stepBot(a, dt, frozen) {
      if (!a.alive) { if (a.respawnT > 0) { a.respawnT -= dt; if (a.respawnT <= 0 && this.mode !== 'surv') this.spawn(a); } else if (this.mode === 'surv' && a.dead > 5) this.removeActor(a); return; }
      if (frozen) return; const b = a.body, cmd = AI.update(a, dt, this), d = a.ai.d, sm = a.type === 'runner' ? 1.3 : a.type === 'heavy' ? 0.78 : 1;
      b.step_(dt, cmd.wx, cmd.wz, cmd.jump, cmd.crouch, cmd.sprint, d.speed * sm * W[a.wep].move); a.ph += b.speed * dt; a.spd = b.speed;
      a.fireT -= dt; const wd = W[a.wep];
      if (a.reloadT > 0) { a.reloadT -= dt; if (a.reloadT <= 0) a.mags[a.wep] = wd.mag; }
      else if (cmd.fire && a.fireT <= 0) {
        if (a.mags[a.wep] <= 0) a.reloadT = wd.reload; else {
          a.mags[a.wep]--; a.fireT = wd.interval * (wd.auto ? 1.15 : 1.7 + Math.random() * 0.8); const e = this.eyePos(a);
          this.shoot(a, a.wep, e[0], e[1], e[2], a.yaw, a.pitch, (cmd.aimErr || 0.03) + wd.spread * 0.2 * Math.PI / 180);
        }
      }
    },
    stepRemote(a, dt) {
      const b = a.body, k = Math.min(1, dt * 16), ox = b.x, oz = b.z;
      if (a.alive) { b.x += (a.tx - b.x) * k; b.y += (a.ty - b.y) * k; b.z += (a.tz - b.z) * k; a.yaw += VK.angDiff(a.yaw, a.tyaw) * k; a.pitch += (a.tpitch - a.pitch) * k; a.spd = Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, 1e-3); a.ph += a.spd * dt; b.vx = (b.x - ox) / Math.max(dt, 1e-3); b.vz = (b.z - oz) / Math.max(dt, 1e-3); }
      else if (a.respawnT > 0) { a.respawnT -= dt; if (a.respawnT <= 0 && this.mode !== 'surv') this.spawn(a); }
    },
    interpActors(dt) {
      for (const a of this.actors) {
        if (a === this.local) continue; const b = a.body, k = Math.min(1, dt * 14), ox = b.x, oz = b.z;
        if (!a.placed) { b.x = a.tx; b.y = a.ty; b.z = a.tz; a.yaw = a.tyaw; a.placed = true; }
        b.x += (a.tx - b.x) * k; b.y += (a.ty - b.y) * k; b.z += (a.tz - b.z) * k; a.yaw += VK.angDiff(a.yaw, a.tyaw) * k; a.pitch += (a.tpitch - a.pitch) * k;
        a.spd = Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, 1e-3); a.ph += a.spd * dt; b.vx = (b.x - ox) / Math.max(dt, 1e-3); b.vz = (b.z - oz) / Math.max(dt, 1e-3); b.crouch = !!(a.flags & 1);
      }
    },
    pickupGoal(a) {
      if (Math.random() > 0.35) return null; const c = this.pickups.filter(p => p.active && (p.type === 'hp' ? a.hp < a.maxHp : false)); if (!c.length) return null; const p = c[Math.floor(Math.random() * c.length)]; return { x: p.x, y: p.y, z: p.z };
    },

    spawnGren(owner, o, v) {
      const sp = Math.hypot(v[0], v[1], v[2]); if (sp > 22) { const k = 22 / sp; v = [v[0] * k, v[1] * k, v[2] * k]; }
      this.gid = (this.gid || 0) + 1; this.emit({ e: 'gren', id: this.gid, a: owner, o: [o[0], o[1], o[2]], v: [v[0], v[1], v[2]] });
    },
    updateGrens(dt) {
      const w = this.world;
      for (let i = this.grens.length - 1; i >= 0; i--) {
        const g = this.grens[i]; g.t += dt; g.vy -= 20 * dt; g.trail -= dt; if (g.trail <= 0) { g.trail = 0.05; Fx.spawn(1, 1, g.x, g.y, g.z, 0, 0.2, 0, 0.5, 0.06, 0.2, 0.5, 0.5, 0.5, 0.4, 0, 1, 0, 0); }
        const n = Math.ceil(Math.max(Math.abs(g.vx), Math.abs(g.vy), Math.abs(g.vz)) * dt / 0.2) || 1, h = dt / n;
        for (let s = 0; s < n; s++) {
          let nx = g.x + g.vx * h; if (w.overlap(nx, g.y - 0.11, g.z, 0.11, 0.22, null)) { g.vx *= -0.45; g.vz *= 0.85; g.vy *= 0.85; g.bounce = true; } else g.x = nx;
          let nz = g.z + g.vz * h; if (w.overlap(g.x, g.y - 0.11, nz, 0.11, 0.22, null)) { g.vz *= -0.45; g.vx *= 0.85; g.vy *= 0.85; g.bounce = true; } else g.z = nz;
          let ny = g.y + g.vy * h; if (w.overlap(g.x, ny - 0.11, g.z, 0.11, 0.22, null)) { if (g.vy < -1.5) g.bounce = true; g.vy *= -0.4; g.vx *= 0.88; g.vz *= 0.88; if (Math.abs(g.vy) < 0.8) g.vy = 0; } else g.y = ny;
        }
        if (g.bounce) { g.bounce = false; A.play('gren_bounce', [g.x, g.y, g.z], 0.7); }
        if (this.host && g.t >= VK.GRENADE.fuse) { this.explode(g); this.grens.splice(i, 1); }
        else if (!this.host && g.t > VK.GRENADE.fuse + 1.5) this.grens.splice(i, 1);
      }
    },
    explode(g) {
      this.emit({ e: 'boom', id: g.id, x: g.x, y: g.y, z: g.z }); const R = VK.GRENADE.radius, owner = this.byId.get(g.owner);
      for (const v of this.actors) {
        if (!v.alive) continue; const b = v.body, dx = b.x - g.x, dy = b.y + 1 - g.y, dz = b.z - g.z, d = Math.hypot(dx, dy, dz); if (d > R) continue;
        const vis = this.world.los(g.x, g.y + 0.1, g.z, b.x, b.y + 1.0, b.z); let k = (1 - d / R); k *= k * 0.4 + k * 0.6; let dmg = VK.GRENADE.dmg * k * (vis ? 1 : 0.35); if (v === owner) dmg *= 0.6;
        if (owner && v !== owner && !this.hostile(owner, v)) continue; this.damage(v, dmg, owner || null, false, 9, true);
      }
    },

    updatePickups(dt) {
      for (const p of this.pickups) {
        if (!p.active) { p.t -= dt; if (p.t <= 0) p.active = true; continue; }
        for (const a of this.actors) {
          if (!a.alive || a.kind === 'bot' && p.type === 'ammo') continue; const b = a.body; if (Math.abs(b.x - p.x) > 1.1 || Math.abs(b.z - p.z) > 1.1 || Math.abs(b.y - p.y) > 1.6) continue;
          if (p.type === 'hp') { if (a.hp >= a.maxHp) continue; a.hp = Math.min(a.maxHp, a.hp + 50); } 
          p.active = false; p.t = p.type === 'hp' ? 16 : 20; this.emit({ e: 'pk', i: p.id, a: a.id, k: p.type }); break;
        }
      }
    },

    updateMode(dt) {
      if (this.ended || this.cd > 0) return; const m = this.mode;
      for (const a of this.actors) if (a.kind !== 'bot' && !a.alive && a.respawnT > 0) { a.respawnT -= dt; if (a.respawnT <= 0 && m !== 'surv') this.spawn(a); }
      if (m === 'dm' || m === 'tdm') {
        this.matchT -= dt; const lim = m === 'dm' ? (this.cfg.limit || 20) : (this.cfg.limit || 30);
        let over = this.matchT <= 0; if (m === 'dm') { for (const a of this.actors) if (a.kills >= lim) over = true; } else if (this.teamScore[0] >= lim || this.teamScore[1] >= lim) over = true;
        if (over) this.endMatch();
      } else {
        const w = this.wave, bots = this.actors.filter(a => a.isBot && a.alive).length, humans = this.actors.filter(a => !a.isBot);
        if (w.phase === 'break') {
          w.t -= dt; if (w.t <= 0) {
            w.n++; w.phase = 'fight'; w.total = Math.min(44, 4 + w.n * 3); w.queue = w.total; w.spawnT = 0;
            for (const h of humans) { if (!h.alive) this.spawn(h); else { h.hp = Math.min(h.maxHp, h.hp + 35); h.res = h.res.map((r, i) => Math.min(W[i].reserve, r + W[i].mag)); } }
            this.emit({ e: 'wave', n: w.n });
          }
        } else {
          w.spawnT -= dt; const cap = Math.min(12, 5 + w.n);
          if (w.queue > 0 && bots < cap && w.spawnT <= 0) { const r = Math.random(), ty = w.n >= 3 && r < 0.18 ? 'heavy' : w.n >= 2 && r < 0.42 ? 'runner' : 'grunt'; const b = this.addBot(1, ty); this.spawn(b); this.rosterDirty = true; w.queue--; w.spawnT = 0.7; }
          if (w.queue === 0 && bots === 0) { w.phase = 'break'; w.t = 8; for (const h of humans) h.score += 50 * w.n; this.emit({ e: 'clear', n: w.n }); }
          if (humans.length && !humans.some(h => h.alive)) { this.endMatch(); }
        }
      }
      if (this.rosterDirty) { this.rosterDirty = false; if (Net.role === 'host') Net.bcast({ t: 'roster', list: this.roster() }); }
    },
    endMatch() {
      if (this.ended) return; this.ended = true; let win = -2;
      const rows = this.actors.map(a => [a.id, a.name, a.team, a.kills, a.deaths, a.score, a.isBot ? 1 : 0]).sort((x, y) => y[5] - x[5] || y[3] - x[3]);
      if (this.mode === 'dm') win = rows.length ? rows[0][0] : -2; else if (this.mode === 'tdm') win = this.teamScore[0] === this.teamScore[1] ? -1 : this.teamScore[0] > this.teamScore[1] ? 0 : 1; else win = -3;
      this.emit({ e: 'end', rows, win, ts: this.teamScore, wave: this.wave.n, mode: this.mode });
    },
    rematch() {
      if (!this.host) return; const cfg = Object.assign({}, this.cfg, { seed: Math.floor(Math.random() * 99999) + 1, keepNet: true }), peers = this.peerNames ? Array.from(this.peerNames.entries()) : [];
      this.peerMap = new Map(); this.start(cfg);
      for (const [pid, nm] of peers) if (Net.conns.has(pid)) this.addRemote(pid, nm);
      if (Net.role === 'host') Net.bcast({ t: 'roster', list: this.roster() });
      this.lock();
    },
    initMsg(a) { const sp = a.body; return { t: 'init', id: a.id, team: a.team, cfg: { mode: this.mode, layout: this.cfg.layout, theme: this.cfg.theme, seed: this.cfg.seed, diff: this.diff, time: this.cfg.time, limit: this.cfg.limit, bots: this.cfg.bots | 0 }, roster: this.roster(), spawn: [sp.x, sp.y, sp.z, a.yaw], tm: this.matchT }; },
    resendInit(pid, a) { Net.send(pid, this.initMsg(a)); },
    addRemote(pid, name) {
      this.peerMap = this.peerMap || new Map(); this.peerNames = this.peerNames || new Map(); this.peerNames.set(pid, name);
      let team = 0; if (this.mode === 'tdm') { const c = [0, 0]; for (const a of this.actors) if (a.team >= 0) c[a.team]++; team = c[0] <= c[1] ? 0 : 1; } else if (this.mode === 'dm') team = -1;
      const a = this.mk(this.nextId++, (name || 'Player').slice(0, 14), team, 'remote'); a.res = W.map(w => w.reserve); this.peerMap.set(pid, a.id);
      if (this.mode === 'tdm') {  }
      const sp = this.spawn(a); a.tx = sp.x; a.ty = sp.y; a.tz = sp.z; a.tyaw = sp.yaw;
      Net.send(pid, { t: 'init', id: a.id, team: a.team, cfg: { mode: this.mode, layout: this.cfg.layout, theme: this.cfg.theme, seed: this.cfg.seed, diff: this.diff, time: this.cfg.time, limit: this.cfg.limit, bots: this.cfg.bots | 0 }, roster: this.roster(), spawn: [sp.x, sp.y, sp.z, sp.yaw], tm: this.matchT });
      Net.bcast({ t: 'roster', list: this.roster() }); return a;
    },

    emit(ev, to) {
      if (to == null || (this.local && to === this.local.id)) this.handleEv(ev);
      if (this.host && Net.role === 'host') { if (to == null) this.out.push(ev); else if (!(this.local && to === this.local.id)) this.outTo.push([to, ev]); }
    },
    flush() {
      if (!this.host || Net.role !== 'host') { this.out.length = 0; this.outTo.length = 0; return; }
      if (this.out.length) { Net.bcast({ t: 'ev', ev: this.out }); this.out = []; }
      if (this.outTo.length) { const by = new Map(); for (const [id, ev] of this.outTo) { if (!by.has(id)) by.set(id, []); by.get(id).push(ev); } for (const [id, list] of by) { const pid = this.pidOf(id); if (pid) Net.send(pid, { t: 'ev', ev: list }); } this.outTo = []; }
    },
    pidOf(aid) { if (!this.peerMap) return null; for (const [p, id] of this.peerMap) if (id === aid) return p; return null; },
    sendSnap() {
      const arr = this.actors.map(a => { const b = a.body, fl = (b.crouch ? 1 : 0) | (this.time - a.lastFire < 0.15 ? 2 : 0) | (a.prot > 0 ? 8 : 0) | (a.reloadT > 0 ? 16 : 0); return [a.id, +b.x.toFixed(2), +b.y.toFixed(2), +b.z.toFixed(2), +a.yaw.toFixed(2), +a.pitch.toFixed(2), Math.round(a.hp), a.alive ? 1 : 0, a.wep, fl, a.kills, a.deaths, a.team, a.score]; });
      let mask = 0; this.pickups.forEach((p, i) => { if (p.active) mask |= (1 << i); });
      Net.bcast({ t: 'snap', a: arr, tm: Math.round(this.matchT), ts: this.teamScore, w: this.wave.n, ph: this.wave.phase === 'fight' ? 1 : 0, pk: mask, bl: this.actors.filter(a => a.isBot && a.alive).length + this.wave.queue, cd: Math.max(0, this.cd) });
    },
    sendState() { const L = this.local, b = L.body; Net.send('host', { t: 'st', x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), yaw: +L.yaw.toFixed(2), p: +L.pitch.toFixed(2), w: L.wep, f: (b.crouch ? 1 : 0) | (this.time - L.lastFire < 0.15 ? 2 : 0) | (this.reloadT > 0 ? 16 : 0) }); },
    onNetData(from, m) {
      if (!m || typeof m !== 'object') return;
      if (Net.role === 'host') {
        if (m.t === 'hello') {
          if (this.state !== 'playing') return;
          const known = this.peerMap && this.peerMap.get(from), ka = known && this.byId.get(known);
          if (ka) { this.resendInit(from, ka); return; }
          this.addRemote(from, String(m.name || 'Player')); this.toast(String(m.name || 'Player').slice(0, 14) + ' ' + t('joined')); return;
        }
        const aid = this.peerMap && this.peerMap.get(from), a = aid && this.byId.get(aid); if (!a) return;
        if (m.t === 'st') { if (!isFinite(m.x + m.y + m.z)) return; a.tx = m.x; a.ty = m.y; a.tz = m.z; a.tyaw = m.yaw; a.tpitch = m.p; a.wep = m.w | 0; a.flags = m.f | 0; a.body.crouch = !!(m.f & 1); }
        else if (m.t === 'shot' && a.alive && this.cd <= 0) { const wi = clamp(m.w | 0, 0, W.length - 1); let o = m.o || [a.body.x, a.body.y + 1.6, a.body.z]; if (Math.hypot(o[0] - a.body.x, o[2] - a.body.z) > 3 || Math.abs(o[1] - a.body.y) > 3) o = [a.body.x, a.body.y + 1.6, a.body.z]; this.shoot(a, wi, o[0], o[1], o[2], m.y, m.p, clamp(+m.s || 0.02, 0, 0.2)); }
        else if (m.t === 'gren' && a.alive && a.gren > 0 && this.cd <= 0) { a.gren--; this.spawnGren(a.id, m.o, m.v); }
      } else {
        if (m.t === 'ka') { this.snapSeen = this.time || 0.001; }
        else if (m.t === 'init') { VK.UI && VK.UI.onInit && VK.UI.onInit(m); }
        else if (m.t === 'roster') this.applyRoster(m.list);
        else if (m.t === 'snap') this.applySnap(m);
        else if (m.t === 'ev') { for (const ev of m.ev) this.handleEv(ev); }
        else if (m.t === 'full') { this.endNet(t('full')); }
      }
    },
    applySnap(m) {
      this.snapSeen = this.time; this.matchT = m.tm; this.teamScore = m.ts || [0, 0]; this.wave.n = m.w; this.wave.phase = m.ph ? 'fight' : 'break'; this.botsLeft = m.bl; if (m.cd > 0 && this.cd <= 0) this.cd = m.cd;
      this.pickups.forEach((p, i) => { p.active = !!(m.pk & (1 << i)); });
      for (const e of m.a) {
        let a = this.byId.get(e[0]); if (!a) { a = this.mk(e[0], '?', e[12], 'remote'); a.res = W.map(() => 0); }
        a.hp = e[6]; a.kills = e[10]; a.deaths = e[11]; a.team = e[12]; a.score = e[13]; a.maxHp = a.type === 'heavy' ? 280 : a.type === 'runner' ? 60 : 100;
        if (a === this.local) { if (!e[7] && a.alive) { a.alive = false; this.deadT = 0; } continue; }
        a.alive = !!e[7]; a.tx = e[1]; a.ty = e[2]; a.tz = e[3]; a.tyaw = e[4]; a.tpitch = e[5]; a.wep = e[8]; a.flags = e[9]; a.prot = e[9] & 8 ? 1 : 0; if (e[9] & 2) a.lastFire = this.time; if (a.alive) a.dead = 0;
      }
    },
    handleEv(ev) {
      const L = this.local, A_ = this.byId; if (!L) return;
      switch (ev.e) {
        case 'shot': {
          if (ev.a === L.id) return; const wd = W[ev.w], g = ev.o, n = ev.n; if (!wd) return;
          for (let i = 0, p = 0; i + 6 < n.length; i += 7, p++) this.visShot(wd, g, n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5], n[i + 6], p < 4);
          this.shotSound(null, ev.w, ev.p[0], ev.p[1], ev.p[2]); const a = A_.get(ev.a); if (a) { a.lastFire = this.time; a.pingT = this.time + 2; } break;
        }
        case 'hit': if (ev.a === L.id) { this.hitMark(ev.h); A.play(ev.h ? 'headshot' : 'hit', null, 0.9); } break;
        case 'hurt': if (ev.v === L.id) { const att = A_.get(ev.a); this.hurt(ev.d, att); } break;
        case 'flash': { const a = A_.get(ev.v); if (a) a.hitFlash = 0.1; break; }
        case 'kill': {
          const v = A_.get(ev.v), a = A_.get(ev.a); if (!v) return; v.alive = false; v.dead = 0; v.killer = a || null;
          if (ev.a && a && a !== v) { a.kills = a.kills; } this.addFeed(a, v, ev.w, ev.h);
          Fx.burst(v.body.x, v.body.y + 1, v.body.z, this.teamCol(v)); if (v !== L) A.play('death', [v.body.x, v.body.y, v.body.z], 0.5);
          if (v === L) { this.fire = false; this.adsHeld = false; this.adsK = 0; this.deadT = 0; A.play('death'); VK.stats.deaths++; VK.saveStats(); this.unlockLater = true; }
          if (a === L && v !== L) { A.play('kill', null, 0.8); VK.stats.kills++; if (ev.h) VK.stats.headshots++; VK.saveStats(); this.killFlash = 0.35; }
          break;
        }
        case 'spawn': {
          const a = A_.get(ev.id); if (!a) return; a.alive = true; a.hp = a.maxHp; a.dead = 0; a.prot = 2; a.body.place(ev.x, ev.y, ev.z); a.tx = ev.x; a.ty = ev.y; a.tz = ev.z; a.yaw = a.tyaw = ev.yaw; a.placed = true;
          if (a === L) { L.alive = true; L.body.place(ev.x, ev.y, ev.z); L.yaw = ev.yaw; L.pitch = 0; L.hp = 100; L.prot = 2.2; if (!this.host) this.reset_local(); this.deadT = 0; A.play('spawn', null, 0.6); }
          else if (a.isBot === false) A.play('spawn', [ev.x, ev.y, ev.z], 0.5); break;
        }
        case 'gren': { this.grens.push({ id: ev.id, owner: ev.a, x: ev.o[0], y: ev.o[1], z: ev.o[2], vx: ev.v[0], vy: ev.v[1], vz: ev.v[2], t: 0, trail: 0 }); break; }
        case 'boom': {
          const i = this.grens.findIndex(g => g.id === ev.id); if (i >= 0) this.grens.splice(i, 1); Fx.explosion(ev.x, ev.y, ev.z); this.gfx.light(ev.x, ev.y + 1, ev.z, 14, 6, 3.2, 1.2); this.boomLight = { x: ev.x, y: ev.y + 1, z: ev.z, t: 0.3 };
          this.gfx.decal(ev.x, 0.01, ev.z, 0, 1, 0, 1.6, Math.random() * 6, 0.7); A.play('boom', [ev.x, ev.y, ev.z], 1.3);
          if (L.alive) { const d = Math.hypot(L.body.x - ev.x, L.body.y + 1 - ev.y, L.body.z - ev.z); if (d < 20) { this.view.shake = Math.min(1.6, this.view.shake + (1 - d / 20) * 1.6); if (d < 6) this.flashFx = Math.max(this.flashFx || 0, 0.5 * (1 - d / 6)); } }
          break;
        }
        case 'pk': {
          const p = this.pickups.find(q => q.id === ev.i); if (p) { p.active = false; p.t = 18; }
          if (ev.a === L.id) { if (ev.k === 'ammo') { for (let i = 0; i < W.length; i++) L.res[i] = Math.min(W[i].reserve, L.res[i] + Math.ceil(W[i].mag * 1.5)); L.gren = Math.min(4, L.gren + 1); this.toast(t('pickupAmmo')); } else this.toast(t('pickupHp')); A.play('pickup', null, 0.7); }
          else if (p) A.play('pickup', [p.x, p.y, p.z], 0.4); break;
        }
        case 'wave': this.centerMsg(t('wave') + ' ' + ev.n, 2.2, true); A.play('horn', null, 0.8); break;
        case 'clear': this.centerMsg(t('waveClear'), 2.4, true); A.play('kill', null, 0.7); break;
        case 'end': this.onEnd(ev); break;
      }
    },
    onEnd(ev) {
      this.ended = true; this.fire = false; this.endInfo = ev; VK.stats.games++; const me = ev.rows.find(r => r[0] === this.local.id); if (me && me[5] > VK.stats.best) VK.stats.best = me[5]; VK.saveStats();
      this.unlock(); if (VK.UI) VK.UI.showEnd(ev);
    },
    endNet(msg) { Net.close(); this.state = 'menu'; this.local = null; this.unlock(); if (VK.UI) VK.UI.toMenu(msg); },
    toast(m) { if (VK.UI) VK.UI.toast(m); },
    centerMsg(m, s, big) { if (VK.UI) VK.UI.center(m, s, big); },
    hitMark(h) { if (VK.UI) VK.UI.hitMark(h); },
    hurt(d, att) {
      const L = this.local; this.hurtFx = Math.min(1, (this.hurtFx || 0) + d / 60); A.play('hurt', null, 0.7); this.view.shake = Math.min(1.2, this.view.shake + d / 60);
      if (att && VK.UI) { const dx = att.body.x - L.body.x, dz = att.body.z - L.body.z, sy = Math.sin(L.yaw), cy = Math.cos(L.yaw); const fwd = -sy * dx - cy * dz, rgt = cy * dx - sy * dz; VK.UI.dmgInd(Math.atan2(rgt, fwd) * 180 / Math.PI); }
    },
    addFeed(a, v, wi, head) { if (VK.UI) VK.UI.feed(a, v, wi, head, this); }
  });
})();
