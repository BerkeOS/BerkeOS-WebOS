(function () {
  'use strict';
  const BC = window.BC, G = BC.Game, B = BC.B, I = BC.I, W = BC.World.prototype, H = BC.H, SEA = BC.SEA;
  const gen = W.generate;
  W.generate = function (cx, cz) {
    const had = this.getChunk(cx, cz), ch = gen.call(this, cx, cz);
    if (had || this.type === 'flat') return ch;
    const b = ch.blocks, ed = this.edits.get(ch.key), r = BC.mulberry32((BC.hash2(cx, cz, this.seed + 99) * 4294967296) >>> 0);
    const at = (x, y, z) => (y * 16 + z) * 16 + x;
    const set = (x, y, z, id) => { const k = at(x, y, z); if (!(ed && ed.has(k))) b[k] = id; };
    if (r() < 0.22) {
      const ox = 6 + (r() * 4 | 0), oz = 6 + (r() * 4 | 0), oy = 8 + (r() * 10 | 0), R = 5 + (r() * 2 | 0);
      for (let x = ox - R; x <= ox + R; x++) for (let z = oz - R; z <= oz + R; z++) for (let y = oy - 4; y <= oy + 4; y++) {
        const d = (x - ox) ** 2 + (z - oz) ** 2 + ((y - oy) * 1.6) ** 2;
        if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 2 && d < R * R && b[at(x, y, z)] !== B.WATER && b[at(x, y + 1, z)] !== B.WATER) set(x, y, z, 0);
      }
      for (let n = 0; n < 4; n++) {
        const x = ox - 2 + n, z = oz - 2 + (r() * 5 | 0);
        for (let y = oy - 5; y < oy; y++) if (b[at(x, y, z)] && !b[at(x, y + 1, z)]) { set(x, y + 1, z, B.LAMP); break; }
      }
    }
    const x = 4 + (r() * 8 | 0), z = 4 + (r() * 8 | 0), col = this.column(cx * 16 + x, cz * 16 + z), h = col.h;
    if (h > SEA + 1 && h < H - 18 && (col.biome === 2 || col.biome === 3) && r() < 0.8 && b[at(x, h, z)]) {
      const pine = col.biome === 2, th = pine ? 8 : 10;
      for (let y = 3; y <= th + 1; y++) {
        const rad = pine ? (y > th - 1 ? 0 : 1 + ((th - y) % 2) + (y < 5 ? 1 : 0)) : (y < th - 3 ? -1 : y > th - 1 ? 2 : 3);
        for (let ax = -rad; ax <= rad; ax++) for (let az = -rad; az <= rad; az++) if (ax * ax + az * az <= rad * rad + 1 && !b[at(x + ax, h + y, z + az)]) set(x + ax, h + y, z + az, B.LEAVES);
      }
      for (let y = 1; y <= th; y++) set(x, h + y, z, B.LOG);
    }
    for (let zz = 0; zz < 16; zz++) for (let xx = 0; xx < 16; xx++) {
      let y = H - 1;
      for (; y >= 0; y--) { const id = b[at(xx, y, zz)]; if (id && (BC.DEFS[id].opaque || id === B.LEAVES)) break; }
      ch.heights[zz * 16 + xx] = y + 1;
    }
    ch.lamps.length = 0;
    for (let i = 0; i < b.length; i++) if (b[i] === B.LAMP) ch.lamps.push(i);
    return ch;
  };

  const KINDS = {
    sheep: { t: 'm_sheep', f: 'm_sheep_h', s: 0.34, hp: 8, drop: B.WOOL_WHITE },
    pig: { t: 'm_pig', f: 'm_pig_h', s: 0.32, hp: 8, drop: I.APPLE },
    cow: { t: 'm_cow', f: 'm_cow_h', s: 0.4, hp: 10, drop: I.APPLE },
    chicken: { t: 'm_chicken', f: 'm_chicken_h', s: 0.18, hp: 4, drop: I.APPLE },
    zombie: { t: 'm_zombie', f: 'm_zombie_h', s: 0.3, hp: 14, drop: I.IRON, bad: true, tall: true },
    spider: { t: 'm_spider', f: 'm_spider_h', s: 0.3, hp: 10, drop: I.COAL, bad: true }
  };
  let mobs = [], world = null, spawnT = 0, third = false, uid = 0;
  const N = BC.Net;

  function ground(w, x, y, z) {
    for (let yy = Math.floor(y) + 1; yy > y - 6; yy--) {
      const d = BC.DEFS[w.getBlock(Math.floor(x), yy, Math.floor(z))];
      if (d && d.solid) return yy + 1;
    }
    return null;
  }
  function spawn(g) {
    const p = g.player.pos, a = Math.random() * 6.283, d = 14 + Math.random() * 16;
    const x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d, w = g.world;
    if (!w.isLoaded(x, z)) return;
    let y = H - 2;
    while (y > 1 && !w.getBlock(Math.floor(x), y, Math.floor(z))) y--;
    if (w.getBlock(Math.floor(x), y, Math.floor(z)) === B.WATER) return;
    const bad = BC.Sky.s.day < 0.35;
    const names = Object.keys(KINDS).filter(n => !!KINDS[n].bad === bad);
    if (mobs.filter(m => !!m.k.bad === bad).length >= 6) return;
    const k = KINDS[names[Math.random() * names.length | 0]];
    mobs.push({ i: ++uid, n: Object.keys(KINDS).find(n => KINDS[n] === k), k: k, x: x, y: y + 1, z: z, a: a, hp: k.hp, t: 0, cd: 0, flash: 0, walk: 0 });
  }
  G.mobList = () => mobs;
  function bite(g, m, dt) {
    const p = g.player;
    m.cd -= dt;
    if (m.k.bad && g.mode !== 'creative' && !p.dead && m.cd <= 0 && Math.hypot(p.pos[0] - m.x, p.pos[2] - m.z) < 1.2 && Math.abs(p.pos[1] - m.y) < 1.5) { m.cd = 1.2; p.damage(2, 'mob'); }
  }
  function step(g, dt) {
    if (world !== g.world) { world = g.world; mobs = []; }
    if (N.client) { for (const m of mobs) { m.flash -= dt; bite(g, m, dt); } return; }
    const p = g.player, w = g.world;
    const all = [{ x: p.pos[0], z: p.pos[2], safe: g.mode === 'creative' || p.dead }];
    N.players.forEach(q => { if (q) all.push({ x: q[0], z: q[2], safe: g.mode === 'creative' }); });
    spawnT -= dt;
    if (spawnT <= 0) { spawnT = 1.5; spawn(g); }
    mobs = mobs.filter(m => m.hp > 0 && all.some(q => Math.hypot(m.x - q.x, m.z - q.z) < 56) && !(m.k.bad && BC.Sky.s.day > 0.7));
    for (const m of mobs) {
      let dx = 0, dz = 0, d = 18, hunt = false;
      if (m.k.bad) for (const q of all) {
        const n = Math.hypot(q.x - m.x, q.z - m.z);
        if (!q.safe && n < d) { d = n; dx = q.x - m.x; dz = q.z - m.z; hunt = true; }
      }
      m.t -= dt; m.flash -= dt;
      if (hunt) m.a = Math.atan2(-dx, dz);
      else if (m.t <= 0) { m.t = 2 + Math.random() * 4; m.a = Math.random() * 6.283; m.idle = Math.random() < 0.4; }
      const sp = hunt ? (d > 0.9 ? 2.4 : 0) : (m.idle ? 0 : 0.8);
      const nx = m.x - Math.sin(m.a) * sp * dt, nz = m.z + Math.cos(m.a) * sp * dt, gy = ground(w, nx, m.y, nz);
      if (gy !== null && gy - m.y <= 1.05 && w.getBlock(Math.floor(nx), Math.floor(gy), Math.floor(nz)) !== B.WATER) { m.x = nx; m.z = nz; m.y += (gy - m.y) * Math.min(1, dt * 10); m.walk += sp * dt * 5; }
      else m.t = 0;
      bite(g, m, dt);
    }
  }
  const drop = (m, id) => G.entities.push({ id: id, n: 1, x: m.x, y: m.y + 0.5, z: m.z, vx: 0, vy: 2, vz: 0, age: 0, delay: 0.5, ph: 0 });
  function wound(m, dmg, dx, dz) {
    m.hp -= dmg; m.flash = 0.2; m.idle = false; m.t = 2; m.a = Math.atan2(-dx, dz);
    return m.hp <= 0;
  }
  G.hurtMob = (m, dmg, dx, dz) => {
    if (N.client) { m.flash = 0.2; N.bcast({ t: 'hit', i: m.i, d: dmg, x: dx, z: dz }); }
    else if (wound(m, dmg, dx, dz)) drop(m, m.k.drop);
  };
  const update = G.updateEntities;
  G.updateEntities = function (dt) { update.call(this, dt); step(this, dt); };
  let sendT = 0;
  const tick = N.tick;
  N.tick = function (dt) {
    tick.call(this, dt);
    if (this.role !== 'host') return;
    if (G.ui !== null) step(G, dt);
    sendT -= dt;
    if (sendT > 0) return;
    sendT = 0.1;
    this.bcast({ t: 'm', l: mobs.map(m => [m.i, m.n, m.x, m.y, m.z, m.a, m.flash, m.walk]) });
  };
  const data = N.onData;
  N.onData = function (d, from) {
    if (d && d.t === 'm' && this.client) {
      const old = new Map(mobs.map(m => [m.i, m]));
      world = G.world;
      mobs = d.l.filter(v => KINDS[v[1]]).map(v => Object.assign(old.get(v[0]) || { i: v[0], n: v[1], k: KINDS[v[1]], cd: 0, hp: 1 }, { x: v[2], y: v[3], z: v[4], a: v[5], flash: v[6], walk: v[7] }));
    } else if (d && d.t === 'hit' && this.role === 'host') {
      const m = mobs.find(m => m.i === d.i && m.hp > 0), c = this.conns.get(from);
      if (m && wound(m, Math.max(0, Math.min(16, +d.d || 0)), +d.x || 0, +d.z || 0) && c) c.send({ t: 'loot', k: m.n, x: m.x, y: m.y, z: m.z });
    } else if (d && d.t === 'loot' && this.client) {
      if (KINDS[d.k]) drop(d, KINDS[d.k].drop);
    } else data.call(this, d, from);
  };

  function box(buf, m, rx, ry, rz, hs, tile, light) {
    const c = Math.cos(m.a), s = Math.sin(m.a);
    const t = BC.TILES[tile], f = BC.TILES[tile + '_f'];
    BC.Mesher.pushCube(buf, m.x + rx * c - rz * s, m.y + ry, m.z + rx * s + rz * c, hs, { tiles: [t, t, t, t, f === undefined ? t : f, t] }, m.a, light, 1);
  }
  const dyn = G.buildDyn;
  G.buildDyn = function (yaw, now) {
    dyn.call(this, yaw, now);
    for (const m of mobs) {
      const k = m.k, s = k.s, sw = Math.sin(m.walk) * s * 0.35, l = m.flash > 0 ? 1.8 : 1, leg = s * 0.3;
      if (k.tall) {
        box(this.dyn, m, -0.13, 0.3, sw, 0.13, 'wool_black', l); box(this.dyn, m, 0.13, 0.3, -sw, 0.13, 'wool_black', l);
        box(this.dyn, m, 0, 0.82, 0, 0.27, k.t, l); box(this.dyn, m, 0, 1.33, 0, 0.23, k.f, l);
        box(this.dyn, m, -0.38, 0.95, 0.22, 0.1, k.f, l); box(this.dyn, m, 0.38, 0.95, 0.22, 0.1, k.f, l);
      } else {
        for (let i = 0; i < 4; i++) box(this.dyn, m, (i & 1 ? 1 : -1) * s * 0.65, leg, (i & 2 ? 1 : -1) * s * 0.75 + (i === 0 || i === 3 ? sw : -sw), leg, k.t, l);
        box(this.dyn, m, 0, s * 1.4, -s * 0.3, s, k.t, l); box(this.dyn, m, 0, s * 2, s * 1.05, s * 0.62, k.f, l);
      }
    }
    if (third) {
      const p = this.player, me = { x: p.pos[0], y: p.pos[1], z: p.pos[2], a: p.yaw + Math.PI };
      box(this.dyn, me, -0.13, 0.3, 0, 0.13, 'wool_blue', 1); box(this.dyn, me, 0.13, 0.3, 0, 0.13, 'wool_blue', 1);
      box(this.dyn, me, 0, 0.85, 0, 0.27, 'wool_red', 1); box(this.dyn, me, 0, 1.38, 0, 0.24, 'sandstone_top', 1);
    }
  };

  const interact = G.interact;
  G.interact = function (dt) {
    const e = this.eyePos(), d = this.lookDir();
    let hit = null, best = this.reach();
    for (const m of mobs) {
      const cy = m.y + (m.k.tall ? 0.9 : m.k.s * 1.5) - e[1], vx = m.x - e[0], vz = m.z - e[2], t = vx * d[0] + cy * d[1] + vz * d[2];
      if (t > 0 && t < best && Math.hypot(vx - d[0] * t, cy - d[1] * t, vz - d[2] * t) < (m.k.tall ? 0.6 : m.k.s * 1.7)) { hit = m; best = t; }
    }
    const wall = hit && this.world.raycast(e[0], e[1], e[2], d[0], d[1], d[2], best);
    if (!hit || wall || !BC.Input.mouse[0]) return interact.call(this, dt);
    this.target = null; this.brk = null;
    if (hit.flash > -0.2) return;
    const held = this.inv.held(), def = held && BC.DEFS[held.id];
    hit.flash = 0.2; this.swing = 1;
    BC.Audio.block('cloth', 'hit');
    G.hurtMob(hit, 3 + (def && def.tier ? def.tier * 2 : 0), d[0], d[2]);
  };

  const draw = G.draw;
  G.draw = function (w, pos, yaw, pitch, fov, o) {
    if (third && o.entities) {
      const cp = Math.cos(pitch), d = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
      const hit = w.raycast(pos[0], pos[1], pos[2], -d[0], -d[1], -d[2], 4.5), n = hit ? Math.max(0.3, hit.dist - 0.3) : 4;
      pos = [pos[0] - d[0] * n, pos[1] - d[1] * n, pos[2] - d[2] * n];
    }
    return draw.call(this, w, pos, yaw, pitch, fov, o);
  };
  const hand = G.buildHand;
  G.buildHand = function (now) { return third ? null : hand.call(this, now); };
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && G.state === 'playing' && G.ui === null) third = !third; });

  const PRESETS = [
    { n: ['Düşük', 'Low', 'Niedrig', 'Faible'], v: { renderDist: 3, clouds: false, bob: false } },
    { n: ['Orta', 'Medium', 'Mittel', 'Moyenne'], v: { renderDist: 6, clouds: true, bob: true } },
    { n: ['Ultra', 'Ultra', 'Ultra', 'Ultra'], v: { renderDist: 11, clouds: true, bob: true } }
  ];
  const settings = BC.UI.renderSettings;
  BC.UI.renderSettings = function () {
    settings.call(this);
    const S = BC.Save.settings, li = Math.max(0, BC.LANGS.indexOf(BC.getLang())), btn = document.createElement('button');
    const i = PRESETS.findIndex(p => p.v.renderDist === S.renderDist && p.v.clouds === S.clouds);
    btn.className = 'mc-btn sm full';
    btn.textContent = ['Kalite', 'Quality', 'Qualität', 'Qualité'][li] + ': ' + (i < 0 ? ['Özel', 'Custom', 'Eigene', 'Perso'][li] : PRESETS[i].n[li]);
    btn.onclick = () => { BC.Audio.click(); Object.assign(S, PRESETS[(i + 1) % 3].v); BC.Save.saveSettings(); G.applySettings(); this.renderSettings(); };
    const row = document.createElement('div'); row.className = 'srow'; row.appendChild(btn);
    document.getElementById('settings-list').prepend(row);
  };
})();
