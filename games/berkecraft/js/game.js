(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const B = BC.B, CS = 16, H = 96, DEFS = BC.DEFS;
  const $ = id => document.getElementById(id);
  const t = (k, p) => BC.t(k, p);
  const rad = d => d * Math.PI / 180;

  const G = BC.Game = {
    state: 'boot', ui: null, settings: null,
    world: null, player: null, inv: null, mode: 'survival', meta: null, spawn: [0.5, 70, 0.5],
    pano: null, R: null,
    entities: [], particles: [],
    target: null, brk: null, breakCd: 0, placeCd: 0, swing: 0,
    dyn: new BC.Mesher.Buf(), lines: new BC.Mesher.Buf(), overlay: new BC.Mesher.Buf(), hand: new BC.Mesher.Buf(),
    last: 0, fps: 60, fpsAcc: 0, fpsN: 0, dbgT: 0, saveT: 0, debug: false,
    lastSpace: 0, lastW: 0, sprintLatch: false, loadTotal: 1, lockErrors: 0, _ignoreUnlock: false,

    init: function () {
      this.settings = BC.Save.settings;
      const canvas = $('gl'); this.canvas = canvas;
      try { this.R = new BC.Renderer(canvas); }
      catch (e) { document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:16px monospace;background:#222;z-index:99;text-align:center;padding:20px">' + BC.t('err.webgl') + '<br>' + String(e.message).replace(/</g, '&lt;') + '</div>'); throw e; }
      BC.Input.init(canvas);
      BC.Input.onKey = (c, e) => this.onKey(c, e);
      BC.Input.onMouseDown = b => this.onMouse(b);
      BC.Input.onLockChange = (locked) => {
        if (this.state !== 'playing') return;
        if (locked) { if (this.ui === 'ready' || this.ui === 'pause') this.setUI(null); return; }
        if (this._ignoreUnlock) { this._ignoreUnlock = false; return; }
        if (this.ui === null) this.setUI('pause');
      };
      BC.Input.onLockError = () => {
        this.lockErrors++;
        if (this.state === 'playing' && this.ui === null) this.setUI('ready');
        if (this.lockErrors >= 2) BC.Input.dragLook = true;
      };
      $('clicktoplay').onclick = () => { if (this.ui === 'ready') { BC.Audio.unlock(); this.setUI(null); } };
      this.applySettings();
      this.startPanorama();
      this.last = performance.now();
      requestAnimationFrame(n => this.loop(n));
    },

    applySettings: function () {
      const s = this.settings;
      BC.Audio.setVolume(s.volume / 100);
      if (this.R) this.R.cloudsOn = !!s.clouds;
    },

    makeWorld: function (seed, type) {
      const w = new BC.World(seed, type);
      w.onUnload = ch => this.R.freeChunk(ch);
      return w;
    },
    freeWorld: function (w) { if (!w) return; for (const ch of w.chunks.values()) this.R.freeChunk(ch); w.chunks.clear(); },
    build: function (w, ch) { return BC.Mesher.build(w, ch); },
    upload: function (ch, data) { this.R.uploadChunk(ch, data); },
    pump: function (w, x, z, rd, ms) { return w.pump(ms, x, z, rd, (ww, ch) => this.build(ww, ch), (ch, d) => this.upload(ch, d)); },
    rebuildNow: function (w) {
      for (const ch of w.chunks.values()) if (ch.dirty) {
        let ok = true; for (let dx = -1; dx <= 1 && ok; dx++) for (let dz = -1; dz <= 1; dz++) if (!w.getChunk(ch.cx + dx, ch.cz + dz)) { ok = false; break; }
        if (!ok) continue;
        const dx = ch.cx - Math.floor(this.player.pos[0] / CS), dz = ch.cz - Math.floor(this.player.pos[2] / CS);
        if (dx * dx + dz * dz > 9) continue;
        this.upload(ch, this.build(w, ch)); ch.dirty = false;
      }
    },

    startPanorama: function () {
      this.freeWorld(this.pano && this.pano.world);
      const w = this.makeWorld((Math.random() * 2147483647) | 0, 'normal');
      let best = 0, bx = 8, bz = 8;
      for (let i = 0; i < 12; i++) { const x = ((Math.random() * 400) | 0) - 200, z = ((Math.random() * 400) | 0) - 200, c = w.column(x, z); if (c.h > best && c.h < BC.SEA + 14) { best = c.h; bx = x; bz = z; } }
      this.pano = { world: w, x: bx + 0.5, z: bz + 0.5, y: Math.max(best, BC.SEA) + 14, yaw: Math.random() * 6.28 };
      BC.Sky.set(0.02);
      this.state = 'title';
    },

    startWorld: function (meta) {
      BC.Audio.unlock();
      this.meta = meta; this.mode = meta.mode;
      this.freeWorld(this.pano && this.pano.world); this.pano = null;
      this.freeWorld(this.world);
      const w = this.world = this.makeWorld(meta.seed, meta.type);
      const data = BC.Save.loadData(meta.id);
      if (data && data.edits) w.importEdits(data.edits);
      this.data = data;
      if (this.mpInit) { w.importEdits(this.mpInit.edits || {}); this.data = { spawn: this.mpInit.spawn }; }
      this.inv = new BC.Inventory();
      if (data && data.inv) this.inv.load(data.inv);
      else if (this.mode === 'creative') [B.GRASS, B.DIRT, B.STONE, B.PLANKS, B.GLASS, B.LOG, B.LAMP, B.SAND, B.BRICKS].forEach((id, i) => { this.inv.slots[i] = { id: id, n: 64 }; });
      this.player = new BC.Player(w); this.player.mode = this.mode;
      this.player.pos = [0.5, 120, 0.5];
      this.entities = []; this.particles = []; this.brk = null;
      if (data && data.time != null) { BC.Sky.days = data.days || 1; BC.Sky.set(data.time); } else { BC.Sky.days = 1; BC.Sky.set(0.04); }
      this.state = 'loading'; this.ui = null;
      BC.UI.tip = BC.randomTip(); BC.UI.show('s-loading'); BC.UI.setProgress(0);
      this.loadTotal = 0; this.loadStart = performance.now();
    },

    finishLoading: function () {
      const w = this.world, p = this.player, d = this.data;
      this.spawn = (d && d.spawn) ? d.spawn : w.findSpawn();
      if (d && d.player) {
        const q = d.player; p.pos = q.pos.slice(); p.yaw = q.yaw || 0; p.pitch = q.pitch || 0; p.health = q.health == null ? 20 : q.health; p.hunger = q.hunger == null ? 20 : q.hunger; p.flying = !!q.flying;
        let n = 0; while (p.collides(p.pos[0], p.pos[1], p.pos[2], 1.8) && n++ < 90) p.pos[1] += 1;
      } else { p.pos = this.spawn.slice(); }
      p.fallPeak = p.pos[1]; p.vel = [0, 0, 0];
      this.state = 'playing'; BC.UI.showHud(true);
      $('touch').classList.toggle('hidden', !BC.Input.touchMode);
      BC.Input.enabled = true;
      this.saveT = 0;
      if (BC.Input.touchMode) { this.setUI(null); BC.UI.toast(t('toast.touchHelp')); } else this.setUI('ready');
      this.saveNow(false);
      if (BC.Net && BC.Net.pendingHost) { BC.Net.pendingHost = false; BC.Net.host(); }
    },

    saveNow: function (loud) {
      if (!this.world || !this.meta || (BC.Net && BC.Net.client)) return;
      const p = this.player;
      const data = {
        edits: this.world.exportEdits(),
        player: { pos: p.pos.slice(), yaw: p.yaw, pitch: p.pitch, health: p.health, hunger: p.hunger, flying: p.flying },
        inv: this.inv.serialize(), time: BC.Sky.time, days: BC.Sky.days, spawn: this.spawn
      };
      const ok = BC.Save.saveData(this.meta.id, data);
      this.meta.played = Date.now(); this.meta.days = BC.Sky.days; BC.Save.updateMeta(this.meta);
      if (loud || !ok) BC.UI.toast(t(ok ? 'pause.saved' : 'pause.saveFail'));
      return ok;
    },

    quitToTitle: function () {
      this.saveNow(false); if (BC.Net) BC.Net.close();
      BC.Input.enabled = false; BC.Input.unlock();
      if (BC.InvUI.open) BC.InvUI.close();
      this.freeWorld(this.world); this.world = null; this.player = null;
      BC.UI.showHud(false); $('touch').classList.add('hidden'); $('clicktoplay').classList.add('hidden');
      this.ui = null;
      this.startPanorama();
      BC.UI.sigs = {}; BC.UI.show('s-title');
      $('splash').textContent = BC.randomSplash();
    },

    respawn: function () {
      const p = this.player; p.respawn(this.spawn); this.setUI(null);
      let n = 0; while (p.collides(p.pos[0], p.pos[1], p.pos[2], 1.8) && n++ < 90) p.pos[1] += 1;
    },

    setUI: function (name) {
      const prev = this.ui; this.ui = name;
      $('clicktoplay').classList.toggle('hidden', name !== 'ready');
      if (prev === 'inv' && name !== 'inv') BC.InvUI.close();
      if (name === null) { BC.UI.hideAll(); BC.Input.lock(); }
      else if (name === 'pause') {
        $('time-box').classList.toggle('hidden', this.mode !== 'creative'); BC.UI.show('s-pause'); BC.Input.unlock(); this.saveNow(false);
      } else if (name === 'inv') { this._ignoreUnlock = !!document.pointerLockElement; BC.Input.unlock(); BC.InvUI.show(this); }
      else if (name === 'death') { this._ignoreUnlock = !!document.pointerLockElement; BC.Input.unlock(); $('death-reason').textContent = t('death.' + (this.player.deathReason || 'fall')); BC.UI.show('s-death'); BC.Audio.death(); }
      else if (name === 'ready') { BC.UI.hideAll(); BC.Input.unlock(); }
    },
    resume: function () { this.setUI(null); },

    onKey: function (code, e) {
      if (this.state !== 'playing') return;
      const now = performance.now();
      if (this.ui === 'inv') { if (code === 'KeyE' || code === 'Escape') { this.setUI(null); } return; }
      if (this.ui === 'pause') { if (code === 'Escape') this.setUI(null); return; }
      if (this.ui !== null) return;
      if (code === 'Escape') { this.setUI('pause'); return; }
      if (code === 'KeyE') { this.setUI('inv'); return; }
      if (code === 'F3') { this.debug = !this.debug; $('debug').classList.toggle('hidden', !this.debug); return; }
      if (code === 'KeyQ') { const s = this.inv.held(); if (s && this.mode !== 'creative') { this.throwItem(s.id, 1); this.inv.useHeld(); } return; }
      if (code === 'KeyF' && this.mode === 'creative') { this.toggleFly(); return; }
      if (code === 'Space') { if (this.mode === 'creative' && now - this.lastSpace < 300) this.toggleFly(); this.lastSpace = now; }
      if (code === 'KeyW') { if (now - this.lastW < 280) this.sprintLatch = true; this.lastW = now; }
      const m = /^Digit([1-9])$/.exec(code); if (m) this.selectSlot(parseInt(m[1], 10) - 1);
    },
    toggleFly: function () { const p = this.player; p.flying = !p.flying; if (p.flying) p.vel[1] = 0; BC.UI.toast(t(p.flying ? 'toast.flyOn' : 'toast.flyOff')); },
    selectSlot: function (i) {
      this.inv.sel = ((i % 9) + 9) % 9;
      const s = this.inv.held(); BC.UI.itemName(s ? BC.name(s.id) : '');
    },
    onMouse: function (b) {
      if (this.state !== 'playing' || this.ui !== null) return;
      if (b === 2) { this.placeCd = 0.22; this.doPlace(); }
      else if (b === 1) this.pickBlock();
      else if (b === 0) { this.swing = 1; this.breakCd = 0; }
    },

    reach: function () { return this.mode === 'creative' ? 6 : 5; },
    eyePos: function () { const p = this.player; return [p.pos[0], p.eyeY(), p.pos[2]]; },
    lookDir: function () { const p = this.player, cp = Math.cos(p.pitch); return [-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp]; },

    breakInfo: function (d) {
      const held = this.inv.held(), hd = held ? DEFS[held.id] : null, tool = hd && !hd.isBlock && hd.tool ? hd : null;
      let harvest = true;
      if (d.tool === 'pickaxe' && d.tier > 0) harvest = !!(tool && tool.tool === 'pickaxe' && tool.tier >= d.tier);
      const mult = (tool && tool.tool === d.tool) ? BC.TOOL_SPEED[tool.tier] : 1;
      return { time: d.hardness * (harvest ? 1.5 : 5) / mult, harvest: harvest };
    },

    spawnParticles: function (x, y, z, d, n) {
      const tile = d.isBlock && !d.cross ? d.tiles[(Math.random() * 6) | 0] : d.icon, uv = BC.tileUV(tile);
      for (let i = 0; i < n; i++) {
        const su = Math.random() * 0.75, sv = Math.random() * 0.75;
        this.particles.push({ x: x + 0.1 + Math.random() * 0.8, y: y + 0.1 + Math.random() * 0.8, z: z + 0.1 + Math.random() * 0.8,
          vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3 + 0.5, vz: (Math.random() - 0.5) * 3, life: 0.5 + Math.random() * 0.5,
          u0: uv[0] + (uv[2] - uv[0]) * su, v0: uv[1] + (uv[3] - uv[1]) * sv, du: (uv[2] - uv[0]) * 0.25, dv: (uv[3] - uv[1]) * 0.25, size: 0.05 + Math.random() * 0.05 });
      }
      if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
    },

    breakBlock: function (x, y, z, harvest) {
      const w = this.world, id = w.getBlock(x, y, z), d = DEFS[id]; if (!d || d.hardness < 0) return;
      w.setBlock(x, y, z, 0); BC.Net.sendBlock(x, y, z, 0);
      this.spawnParticles(x, y, z, d, 14);
      BC.Audio.block(d.sound, 'break');
      if (this.mode === 'survival' && harvest) {
        let drop = d.drop;
        if (id === B.LEAVES) drop = Math.random() < 0.08 ? BC.I.APPLE : 0;
        if (drop) this.dropItem(drop, 1, x + 0.5, y + 0.4, z + 0.5);
      }
      const above = w.getBlock(x, y + 1, z);
      if (above && DEFS[above].cross) this.breakBlock(x, y + 1, z, true);
      this.rebuildNow(w);
    },

    doPlace: function () {
      const tg = this.target; if (!tg) return;
      const held = this.inv.held(); if (!held) return;
      const d = DEFS[held.id], p = this.player, w = this.world;
      this.swing = 1;
      if (d.food) {
        if (this.mode === 'survival' && p.hunger < 20) { p.hunger = Math.min(20, p.hunger + d.food); this.inv.useHeld(); BC.Audio.eat(); BC.UI.toast(t('toast.ate')); }
        return;
      }
      if (!d.isBlock) return;
      let x = tg.x + tg.nx, y = tg.y + tg.ny, z = tg.z + tg.nz;
      if (DEFS[tg.id].cross) { x = tg.x; y = tg.y; z = tg.z; }
      if (y < 0 || y >= H) return;
      const cur = w.getBlock(x, y, z);
      if (cur && cur !== B.WATER && !DEFS[cur].cross) return;
      if (d.solid) {
        const hh = p.height();
        if (x + 1 > p.pos[0] - 0.3 && x < p.pos[0] + 0.3 && z + 1 > p.pos[2] - 0.3 && z < p.pos[2] + 0.3 && y + 1 > p.pos[1] && y < p.pos[1] + hh) return;
      }
      if (d.cross) { const b = w.getBlock(x, y - 1, z); if (!b || !DEFS[b].solid) return; }
      w.setBlock(x, y, z, held.id); BC.Net.sendBlock(x, y, z, held.id);
      BC.Audio.block(d.sound, 'place');
      if (this.mode === 'survival') this.inv.useHeld();
      this.rebuildNow(w);
    },

    pickBlock: function () {
      if (this.mode !== 'creative' || !this.target) return;
      const id = this.target.id, inv = this.inv;
      for (let i = 0; i < 9; i++) if (inv.slots[i] && inv.slots[i].id === id) { this.selectSlot(i); return; }
      inv.slots[inv.sel] = { id: id, n: BC.maxStack(id) }; this.selectSlot(inv.sel);
    },

    dropItem: function (id, n, x, y, z) {
      this.entities.push({ id: id, n: n, x: x, y: y, z: z, vx: (Math.random() - 0.5) * 2, vy: 3, vz: (Math.random() - 0.5) * 2, age: 0, delay: 0.5, ph: Math.random() * 6.28 });
    },
    throwItem: function (id, n) {
      const e = this.eyePos(), d = this.lookDir();
      this.entities.push({ id: id, n: n, x: e[0], y: e[1] - 0.3, z: e[2], vx: d[0] * 5, vy: d[1] * 5 + 1.5, vz: d[2] * 5, age: 0, delay: 1.3, ph: 0 });
    },
    solidAt: function (x, y, z) { const id = this.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)); return id !== 0 && DEFS[id].solid; },
    updateEntities: function (dt) {
      const p = this.player, px = p.pos[0], py = p.pos[1] + 0.8, pz = p.pos[2];
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        e.age += dt; e.delay -= dt;
        if (e.age > 300 || e.y < -20) { this.entities.splice(i, 1); continue; }
        e.vy -= 22 * dt;
        let nx = e.x + e.vx * dt, ny = e.y + e.vy * dt, nz = e.z + e.vz * dt;
        if (this.solidAt(nx, e.y, e.z)) { e.vx *= -0.3; nx = e.x; }
        if (this.solidAt(e.x, e.y, nz)) { e.vz *= -0.3; nz = e.z; }
        if (!e.magnet && this.solidAt(nx, ny - 0.14, nz)) { ny = Math.floor(ny - 0.14) + 1.14; e.vy = 0; e.vx *= 0.8; e.vz *= 0.8; }
        else if (!e.magnet && this.solidAt(nx, ny + 0.1, nz)) { ny = e.y; e.vy = 0; }
        if (!e.magnet && this.solidAt(nx, ny, nz)) ny += dt * 3;
        e.magnet = false;
        e.x = nx; e.y = ny; e.z = nz;
        const dx = px - e.x, dy = py - e.y, dz = pz - e.z, d2 = dx * dx + dy * dy + dz * dz;
        if (e.delay <= 0 && d2 < 16) {
          const d = Math.sqrt(d2) || 1; e.vx = dx / d * 7; e.vy = dy / d * 7 + 1; e.vz = dz / d * 7; e.magnet = true;
          if (d2 < 1.2) {
            const left = this.inv.add(e.id, e.n);
            if (left < e.n) { BC.Audio.pickup(); }
            if (left === 0) this.entities.splice(i, 1); else e.n = left;
          }
        }
      }
    },

    tickPlay: function (dt) {
      const w = this.world, p = this.player, S = this.settings, I = BC.Input;
      const r = I.take();
      if (this.ui === null) {
        if (I.locked || I.dragLook || I.touchMode) {
          const k = 0.0022 * (S.sens / 50);
          p.yaw -= r.dx * k; p.pitch -= r.dy * k; p.pitch = Math.max(-1.55, Math.min(1.55, p.pitch));
        }
        if (r.wheel) this.selectSlot(this.inv.sel + r.wheel);
        let fwd = (I.down('KeyW') || I.down('ArrowUp') ? 1 : 0) - (I.down('KeyS') || I.down('ArrowDown') ? 1 : 0) - I.stick.y;
        const str = (I.down('KeyD') || I.down('ArrowRight') ? 1 : 0) - (I.down('KeyA') || I.down('ArrowLeft') ? 1 : 0) + I.stick.x;
        if (!I.down('KeyW')) this.sprintLatch = this.sprintLatch && fwd > 0.5;
        const sprint = I.down('ControlLeft') || I.down('ControlRight') || this.sprintLatch || (I.touchMode && Math.hypot(I.stick.x, I.stick.y) > 0.95);
        p.update(dt, { fwd: Math.max(-1, Math.min(1, fwd)), strafe: Math.max(-1, Math.min(1, str)), jump: I.down('Space'), sneak: I.down('ShiftLeft') || I.down('ShiftRight'), sprint: sprint });
        this.interact(dt);
        BC.Sky.update(dt, Math.max(60, S.dayLen * 60));
        this.updateEntities(dt);
        this.saveT += dt; if (this.saveT > 45) { this.saveT = 0; this.saveNow(false); }
      } else {
        this.target = null; this.brk = null;
      }
      while (p.events.length) {
        const ev = p.events.shift();
        if (ev === 'hurt') { BC.Audio.hurt(); } else if (ev === 'splash') BC.Audio.splash();
        else if (ev === 'land') BC.Audio.block('stone', 'hit');
        else if (ev.indexOf('step:') === 0) BC.Audio.block(ev.slice(5), 'step');
      }
      if (p.dead && this.ui !== 'death') this.setUI('death');
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const q = this.particles[i]; q.life -= dt; if (q.life <= 0) { this.particles.splice(i, 1); continue; }
        q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        if (this.solidAt(q.x, q.y, q.z)) { q.y -= q.vy * dt; q.vy = 0; q.vx *= 0.7; q.vz *= 0.7; }
      }
      this.swing = Math.max(0, this.swing - dt * 4.5);
      this.pump(w, p.pos[0], p.pos[2], S.renderDist, 7);
    },

    interact: function (dt) {
      const w = this.world, I = BC.Input, e = this.eyePos(), d = this.lookDir();
      const tg = w.raycast(e[0], e[1], e[2], d[0], d[1], d[2], this.reach());
      this.target = tg;
      if (I.mouse[2]) { this.placeCd -= dt; if (this.placeCd <= 0) { this.placeCd = 0.22; this.doPlace(); } }
      if (I.mouse[0] && tg) {
        const td = DEFS[tg.id];
        if (this.mode === 'creative') {
          this.breakCd -= dt;
          if (this.breakCd <= 0) { this.breakCd = 0.2; this.swing = 1; this.breakBlock(tg.x, tg.y, tg.z, false); }
        } else if (td.hardness < 0) {
          if (!this.brk || this.brk.warned !== true) { BC.UI.toast(t('toast.bedrock')); this.brk = { warned: true, x: -1e9 }; }
        } else {
          if (!this.brk || this.brk.x !== tg.x || this.brk.y !== tg.y || this.brk.z !== tg.z) this.brk = { x: tg.x, y: tg.y, z: tg.z, p: 0, hit: 0, noted: false };
          const bi = this.breakInfo(td);
          if (!bi.harvest && !this.brk.noted) { this.brk.noted = true; BC.UI.toast(t('toast.noHarvest')); }
          this.brk.p += bi.time <= 0.001 ? 1 : dt / bi.time;
          this.brk.hit -= dt;
          if (this.brk.hit <= 0) { this.brk.hit = 0.22; this.swing = Math.max(this.swing, 0.8); BC.Audio.block(td.sound, 'hit'); this.spawnParticles(tg.x, tg.y, tg.z, td, 2); }
          if (this.brk.p >= 1) { this.breakBlock(tg.x, tg.y, tg.z, bi.harvest); this.brk = null; }
        }
      } else { this.brk = null; if (!I.mouse[0]) this.breakCd = 0; }
    },

    buildDyn: function (yaw, now) {
      const b = this.dyn; b.reset(); BC.Net.drawPlayers(b);
      const T = BC.Mesher, rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
      for (const e of this.entities) {
        const d = DEFS[e.id], bob = Math.sin(now * 2.5 + e.ph) * 0.05, rot = now * 1.2 + e.ph;
        if (d.isBlock && !d.cross) T.pushCube(b, e.x, e.y + 0.14 + bob, e.z, 0.14, d, rot, 1, 1);
        else {
          const uv = BC.tileUV(d.icon), hs = 0.2, c = Math.cos(rot) * hs, s = Math.sin(rot) * hs, y = e.y + 0.22 + bob;
          const i0 = b.vert(e.x - c, y - hs, e.z - s, uv[0], uv[3], 1, 1, 0), i1 = b.vert(e.x + c, y - hs, e.z + s, uv[2], uv[3], 1, 1, 0);
          const i2 = b.vert(e.x + c, y + hs, e.z + s, uv[2], uv[1], 1, 1, 0), i3 = b.vert(e.x - c, y + hs, e.z - s, uv[0], uv[1], 1, 1, 0);
          b.tri(i0, i1, i2); b.tri(i0, i2, i3);
        }
      }
      for (const q of this.particles) {
        const sz = q.size, ax = rt[0] * sz, az = rt[2] * sz;
        const i0 = b.vert(q.x - ax, q.y - sz, q.z - az, q.u0, q.v0 + q.dv, 0.9, 1, 0), i1 = b.vert(q.x + ax, q.y - sz, q.z + az, q.u0 + q.du, q.v0 + q.dv, 0.9, 1, 0);
        const i2 = b.vert(q.x + ax, q.y + sz, q.z + az, q.u0 + q.du, q.v0, 0.9, 1, 0), i3 = b.vert(q.x - ax, q.y + sz, q.z - az, q.u0, q.v0, 0.9, 1, 0);
        b.tri(i0, i1, i2); b.tri(i0, i2, i3);
      }
    },
    buildTarget: function () {
      const L = this.lines, O = this.overlay; L.reset(); O.reset();
      const tg = this.target; if (!tg || this.ui !== null) return;
      const uv = BC.tileUV(BC.TILES.black), u = (uv[0] + uv[2]) / 2, v = (uv[1] + uv[3]) / 2, e = 0.003;
      const c = [];
      for (let i = 0; i < 8; i++) c.push(L.vert(tg.x + (i & 1 ? 1 + e : -e), tg.y + (i & 2 ? 1 + e : -e), tg.z + (i & 4 ? 1 + e : -e), u, v, 1, 1, 0));
      [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(p => { L.i[L.ni++] = c[p[0]]; L.i[L.ni++] = c[p[1]]; });
      if (this.brk && this.brk.p > 0 && this.brk.x === tg.x) {
        const st = Math.min(9, Math.floor(this.brk.p * 10));
        BC.Mesher.pushCube(O, tg.x + 0.5, tg.y + 0.5, tg.z + 0.5, 0.502, null, 0, 1, 1, BC.TILES['crack' + st]);
      }
    },
    buildHand: function (now) {
      const h = this.hand; h.reset();
      const s = this.inv && this.inv.held(); if (!s) return null;
      const d = DEFS[s.id], p = this.player, sw = Math.sin((1 - this.swing) * Math.PI) * (this.swing > 0 ? 1 : 0);
      const bobx = this.settings.bob ? Math.sin(p.bobT * 2.6) * 0.012 : 0, boby = this.settings.bob ? Math.abs(Math.sin(p.bobT * 2.6)) * 0.012 : 0;
      if (d.isBlock && !d.cross) BC.Mesher.pushCube(h, 0.46 + bobx, -0.4 + boby - sw * 0.1, -0.82 + sw * 0.05, 0.16, d, 0.6 - sw * 0.5, 1, 1);
      else {
        const uv = BC.tileUV(d.icon), cx = 0.42 + bobx, cy = -0.3 + boby - sw * 0.12, cz = -0.75, hs = d.tool ? 0.26 : 0.2, a = 0.5 - sw * 0.8;
        const co = Math.cos(a) * hs, si = Math.sin(a) * hs;
        const pts = [[-co + si, -si - co], [co + si, si - co], [co - si, si + co], [-co - si, -si + co]];
        const uvs = [[uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]];
        const ids = pts.map((q, i) => h.vert(cx + q[0], cy + q[1], cz, uvs[i][0], uvs[i][1], 1, 1, 0));
        h.tri(ids[0], ids[1], ids[2]); h.tri(ids[0], ids[2], ids[3]);
      }
      return h;
    },

    draw: function (w, pos, yaw, pitch, fovDeg, opts) {
      const R = this.R, S = this.settings, sky = BC.Sky.s;
      const rd = opts.rd, fogF = Math.max(36, rd * CS - 4);
      R.setCamera(pos, yaw, pitch, rad(fovDeg));
      let under = false, uc = null;
      if (opts.checkWater) {
        under = w.getBlock(Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2])) === B.WATER;
        if (under) { const k = 0.25 + 0.75 * sky.day; uc = [0.07 * k, 0.2 * k, 0.45 * k]; }
      }
      $('underwater').classList.toggle('hidden', !under);
      const sc = { sky: sky, dt: opts.dt, minL: 0.05 + 0.22 * S.brightness / 100, fogN: under ? 0.5 : fogF * 0.55, fogF: under ? 24 : fogF, under: under, underColor: uc };
      if (opts.entities) {
        this.buildDyn(yaw, opts.now); this.buildTarget();
        sc.dyn = this.dyn; sc.lines = this.lines; sc.overlay = this.overlay;
        const hd = this.buildHand(opts.now);
        if (hd && hd.ni && this.ui === null) { sc.hand = hd; sc.handVP = BC.M4.perspective(rad(70), R.w / R.h, 0.05, 10); }
      }
      R.render(w, sc);
    },

    loop: function (now) {
      requestAnimationFrame(n => this.loop(n));
      let dt = (now - this.last) / 1000; this.last = now; if (dt > 0.1) dt = 0.1; if (dt <= 0) return;
      this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc >= 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
      const S = this.settings;
      try {
        if (this.state === 'title' && this.pano) {
          const P = this.pano; P.yaw += dt * 0.045;
          BC.Sky.update(dt, 100);
          this.pump(P.world, P.x, P.z, 5, 10);
          this.draw(P.world, [P.x, P.y, P.z], P.yaw, -0.16, 78, { rd: 5, dt: dt, now: now / 1000 });
        } else if (this.state === 'loading') {
          const w = this.world, RD = 3;
          this.pump(w, 0.5, 0.5, RD, 24);
          const pend = w.queue.length + this.countDirty(w, RD);
          if (!this.loadTotal && w.queue.length) this.loadTotal = w.queue.length + 30;
          BC.UI.setProgress(this.loadTotal ? Math.max(0, Math.min(1, 1 - pend / this.loadTotal)) : 0);
          this.R.resize();
          if (this.loadTotal && pend === 0 && performance.now() - this.loadStart > 300) { this.finishLoading(); }
        } else if (this.state === 'playing') {
          this.tickPlay(dt); BC.Net.tick(dt);
          const p = this.player, pos = [p.pos[0], p.eyeY() + (S.bob ? p.bob : 0), p.pos[2]];
          this.draw(this.world, pos, p.yaw, p.pitch, S.fov * (1 + 0.1 * p.fov), { rd: S.renderDist, dt: dt, now: now / 1000, entities: true, checkWater: true });
          BC.UI.updateHud(this);
          this.dbgT -= dt;
          if (this.debug && this.dbgT <= 0) { this.dbgT = 0.25; this.updateDebug(); }
        }
        if (S.showFps && this.state !== 'title') this.showFps();
      } catch (err) { console.error(err); }
    },
    countDirty: function (w, rd) {
      let n = 0; const pcx = Math.floor(0.5 / CS), pcz = pcx;
      for (const ch of w.chunks.values()) if (ch.dirty) { const dx = ch.cx - pcx, dz = ch.cz - pcz; if (dx * dx + dz * dz <= (rd + 0.5) * (rd + 0.5)) n++; }
      return n;
    },
    showFps: function () { const el = $('clock-txt'); if (el && this.state === 'playing' && !this.debug) {  el.textContent = t('hud.day', { n: BC.Sky.days }) + '  ' + BC.Sky.clock() + '  •  ' + this.fps + ' FPS'; BC.UI.sigs.clock = null; } },
    updateDebug: function () {
      const p = this.player, tg = this.target, w = this.world;
      const col = w.column(Math.floor(p.pos[0]), Math.floor(p.pos[2]));
      const facing = ['s', 'e', 'n', 'w'][((Math.round(-p.yaw / (Math.PI / 2)) % 4) + 4) % 4];
      $('debug').textContent = 'BerkeCraft 1.0 — ' + this.fps + ' FPS\n' +
        'XYZ: ' + p.pos.map(v => v.toFixed(2)).join(' / ') + '\n' +
        t('dbg.chunk') + ': ' + Math.floor(p.pos[0] / CS) + ', ' + Math.floor(p.pos[2] / CS) + '  (' + w.chunks.size + ' ' + t('dbg.loaded') + ', ' + this.R.visible + ' ' + t('dbg.visible') + ')\n' +
        t('dbg.facing') + ': ' + t('dir.' + facing) + '  ' + t('dbg.biome') + ': ' + t('biome.' + ['plains', 'desert', 'snowy', 'forest', 'mountain'][col.biome]) + '\n' +
        t('dbg.time') + ': ' + BC.Sky.clock() + ' (' + t('hud.day', { n: BC.Sky.days }) + ')  ' + t('dbg.light') + ': ' + (BC.Sky.s.day * 100 | 0) + '%\n' +
        t('dbg.mode') + ': ' + t('mode.' + this.mode) + '  ' + t('dbg.seed') + ': ' + w.seed + '\n' +
        t('dbg.entities') + ': ' + this.entities.length + '  ' + t('dbg.particles') + ': ' + this.particles.length + '\n' +
        t('dbg.target') + ': ' + (tg ? BC.name(tg.id) + ' @ ' + tg.x + ', ' + tg.y + ', ' + tg.z : '-');
    }
  };
})();
