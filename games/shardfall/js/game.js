(function () {
  'use strict';
  const VK = window.VK, M = VK.M, W = VK.WEAPONS, Fx = VK.Fx, Body = VK.Body, AI = VK.AI, A = VK.Audio, t = k => VK.t(k);
  const $ = id => document.getElementById(id), clamp = VK.clamp, TAU = Math.PI * 2;
  const TEAMC = [[0.12, 0.55, 1.0], [1.0, 0.36, 0.1]];
  const NAMES = ['Arda', 'Zeynep', 'Kaan', 'Mert', 'Elif', 'Deniz', 'Cem', 'Ece', 'Baran', 'Selin', 'Onur', 'Ada', 'Yiğit', 'Mira', 'Tuna', 'Leyla', 'Rüzgar', 'Nehir'];
  const QL = [{ scale: 0.62, shadow: 0, bloom: 0, msaa: 0, fxaa: 1, taps: 4 }, { scale: 0.8, shadow: 0, bloom: 1, msaa: 0, fxaa: 1, taps: 4 }, { scale: 1, shadow: 1024, taps: 4, bloom: 1, msaa: 0, fxaa: 1 }, { scale: 1, shadow: 2048, taps: 9, bloom: 1, msaa: 2, fxaa: 1 }, { scale: 1, shadow: 2048, taps: 9, bloom: 1, msaa: 4, fxaa: 1 }];
  const tmpM = new Float32Array(16), camM = new Float32Array(16), gM = new Float32Array(16), pM = new Float32Array(16), stk = []; for (let i = 0; i < 6; i++) stk.push(new Float32Array(16));
  const hsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); }; return [f(0), f(8), f(4)]; };

  const G = VK.Game = {
    gfx: null, state: 'menu', world: null, actors: [], byId: new Map(), local: null, host: true, cfg: null, mode: 'dm', time: 0, pickups: [], grens: [], out: [], outTo: [],
    paused: false, nextId: 2, nextBot: 100, pathBudget: 0, diff: 1, cd: 0, matchT: 0, teamScore: [0, 0], wave: { n: 0, phase: 'break', t: 3, queue: 0, total: 0 }, ended: false, rng: Math.random,
    K: {}, mdx: 0, mdy: 0, locked: false, fire: false, adsHeld: false, fireEdge: false, view: { y: 0, p: 0, bob: 0, fov: 1.5, roll: 0, shake: 0, kick: 0 },
    lvl: 3, auto: true, ftAvg: 16, ftT: 0, lastLvlT: 0, snapT: 0, stT: 0, snapSeen: 0, feed: [], menuCam: 0, recAcc: 0, bloom: 0, frames: 0,

    init(canvas, gfx) { this.canvas = canvas; this.gfx = gfx; this.ov = $('ov'); this.octx = this.ov.getContext('2d'); this.mm = $('minimap'); this.mmx = this.mm.getContext('2d'); this._bindInput(); this.applyQuality(); this.menuWorld(); },
    applyQuality() {
      const q = VK.settings.quality; this.auto = q === 'auto'; if (!this.auto) this.lvl = ({ultralow:0,low:1,medium:2,high:3,ultra:4})[q] ?? 3; else this.lvl = Math.min(this.lvl, 3);
      this._setLvl(this.lvl);
    },
    _setLvl(l) { this.lvl = clamp(l, 0, 4); this.gfx.setQuality(QL[this.lvl]); Fx.quality = this.lvl >= 3 ? 1 : this.lvl === 2 ? 0.7 : 0.45; this.lastLvlT = performance.now(); },
    menuWorld() {
      const th = ['foundry', 'neon', 'frost'][Math.floor(Math.random() * 3)]; this._setWorld(Math.floor(Math.random() * 9999) + 1, th, ['core', 'maze', 'yard'][Math.floor(Math.random() * 3)]); this.state = 'menu'; this.actors = []; this.grens = []; this.local = null;
    },
    _setWorld(seed, theme, layout) {
      this.world = VK.Map.build(seed, theme, layout); this.gfx.setWorld(this.world); Fx.w = this.world; Fx.reset(); this.gfx.clearDecals();
      this.pickups = this.world.pickups.map(p => ({ id: p.id, type: p.type, x: p.x, y: p.y, z: p.z, active: true, t: 0 }));
    },
    mk(id, name, team, kind) {
      const a = { id, name, team, kind, isBot: kind === 'bot', alive: false, hp: 100, maxHp: 100, body: new Body(this.world), yaw: 0, pitch: 0, wep: 2, owned: W.map(() => 1), mags: W.map(w => w.mag), res: W.map(w => w.reserve), gren: 2, kills: 0, deaths: 0, score: 0, respawnT: 0, prot: 0, scale: 1, type: 'grunt', ph: 0, dead: 0, ping: 0, reloadT: 0, fireT: 0, fav: 2, flags: 0, tx: 0, ty: 0, tz: 0, tyaw: 0, tpitch: 0, killer: null, lastFire: -9, spd: 0, hue: (id * 0.137) % 1 };
      if (kind === 'bot') { a.res = W.map(() => Infinity); a.owned = W.map((w, i) => i < 4 ? 1 : 0); }
      this.actors.push(a); this.byId.set(id, a); return a;
    },
    hostile(a, b) { return this.mode === 'dm' ? a !== b : a.team !== b.team; },
    teamCol(a) { if (this.mode === 'dm') return hsl(a.hue, 0.85, 0.55); return TEAMC[a.team] || TEAMC[0]; },

    start(cfg, init) {
      Net_close_if(!init && !cfg.keepNet);
      this.cfg = cfg; this.mode = cfg.mode; this.host = !init; this.diff = cfg.diff == null ? 1 : cfg.diff; this.ended = false; this.paused = false; this.feed.length = 0; $('killfeed').innerHTML = '';
      this.actors = []; this.byId.clear(); this.grens = []; this.out = []; this.outTo = []; this.time = 0; this.teamScore = [0, 0]; this.wave = { n: 0, phase: 'break', t: 4, queue: 0, total: 0 }; this.snapSeen = 0;
      this._setWorld(cfg.seed, cfg.theme, cfg.layout); this.rng = VK.rng(cfg.seed + 99);
      const name = (VK.settings.name || '').trim().slice(0, 14) || 'Player';
      if (this.host) {
        const l = this.local = this.mk(1, name, 0, 'local'); this.nextId = 2; this.nextBot = 100;
        const nb = clamp(cfg.bots | 0, 0, 12); for (let i = 0; i < nb; i++) this.addBot();
        this.spawn(l); for (const a of this.actors) if (a.isBot) this.spawn(a);
        this.cd = 3.2; this._cdLast = 4; this.matchT = cfg.time || 300;
        if (this.mode === 'surv') { this.matchT = 0; for (const a of this.actors) if (a.isBot) this.removeActor(a); this.actors = this.actors.filter(a => !a.isBot); }
      } else {
        const l = this.local = this.mk(init.id, name, init.team, 'local'); this.nextId = 0; this.cd = 0; this.matchT = init.tm || 0;
        this.applyRoster(init.roster); l.alive = false; l.respawnT = 0;
        const sp = init.spawn; l.alive = true; l.body.place(sp[0], sp[1], sp[2]); l.yaw = sp[3]; l.pitch = 0; l.hp = 100; l.prot = 2;
      }
      this.view.y = 0; this.view.p = 0; this.view.shake = 0; this.recAcc = 0; this.reset_local(); this.state = 'playing'; this.deadT = 0;
      this.board = false; $('board').classList.add('hidden'); VK.UI && VK.UI.onStart && VK.UI.onStart(); this.rosterDirty = true;
    },
    reset_local() { const l = this.local; l.mags = W.map(w => w.mag); l.res = W.map(w => w.reserve); l.gren = 2; l.wep = 2; this.reloadT = 0; this.nextFire = 0; this.switchT = 0.4; this.adsK = 0; this.vm = { kick: 0, rx: 0, sx: 0, sy: 0, bob: 0, drop: 1 }; this.lastWep = 1; this.bloom = 0; this.recAcc = 0; this.stepT = 0; this.wasGround = true; },
    addBot(team, type) {
      const id = this.nextBot++; let nm = NAMES[Math.floor(this.rng() * NAMES.length)]; if (this.actors.some(a => a.name === nm)) nm += Math.floor(this.rng() * 90 + 10);
      let tm = 0; if (this.mode === 'tdm') { const c = [0, 0]; for (const a of this.actors) c[a.team]++; tm = c[0] <= c[1] ? 0 : 1; } else if (this.mode === 'surv') tm = 1; else tm = -1;
      if (team != null) tm = team;
      const a = this.mk(id, nm, tm, 'bot'); a.type = type || 'grunt'; a.fav = this.rng() < 0.4 ? 1 : 2; a.allowSniper = this.diff >= 2 && this.rng() < 0.3; a.owned[4] = a.allowSniper ? 1 : 0;
      if (a.type === 'heavy') { a.maxHp = 280; a.scale = 1.22; a.fav = 2; } else if (a.type === 'runner') { a.maxHp = 60; a.scale = 0.92; a.fav = 1; }
      a.hp = a.maxHp; a.wep = a.fav; a.mags = W.map(w => w.mag); AI.init(a, this.mode === 'surv' ? Math.min(2, 1 + (this.wave.n > 4 ? 1 : 0)) : this.diff); return a;
    },
    removeActor(a) { this.byId.delete(a.id); const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); },
    spawn(a) {
      const others = this.actors.filter(o => o.alive && o !== a); const sp = this.world.randomSpawn(this.rng, others);
      a.body.place(sp.x, sp.y, sp.z); a.yaw = sp.yaw; a.pitch = 0; a.alive = true; a.maxHp = a.isBot ? a.maxHp : 100; a.hp = a.maxHp; a.prot = a.isBot ? 1 : 2.2; a.dead = 0; a.reloadT = 0; a.killer = null; a.mags = W.map(w => w.mag); a.fireT = 0;
      if (a.kind !== 'bot') { a.res = W.map(w => w.reserve); a.gren = 2; } a.tx = sp.x; a.ty = sp.y; a.tz = sp.z; a.tyaw = sp.yaw;
      if (a.ai) { a.ai.path = null; a.ai.target = null; a.ai.goal = null; }
      if (a === this.local) { this.reset_local(); this.deadT = 0; }
      this.emit({ e: 'spawn', id: a.id, x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw });
      return sp;
    },
    applyRoster(list) {
      const seen = new Set();
      for (const r of list || []) {
        seen.add(r[0]); let a = this.byId.get(r[0]); if (!a) { a = this.mk(r[0], r[1], r[2], r[3] ? 'bot' : 'remote'); a.isBot = !!r[3]; a.res = W.map(() => 0); }
        a.name = r[1]; a.team = r[2]; a.isBot = !!r[3]; a.type = r[4] || 'grunt'; a.scale = a.type === 'heavy' ? 1.22 : a.type === 'runner' ? 0.92 : 1;
      }
      for (const a of this.actors.slice()) if (a !== this.local && !seen.has(a.id)) this.removeActor(a);
    },
    roster() { return this.actors.map(a => [a.id, a.name, a.team, a.isBot ? 1 : 0, a.type]); },

    _bindInput() {
      const K = this.K, cv = this.canvas;
      addEventListener('keydown', e => {
        if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
          try { parent.postMessage({ src: 'shardfall', type: 'fullscreen' }, '*'); } catch (err) {}
        }
      }, true);
      addEventListener('keydown', e => {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (this.state !== 'playing') return; const k = e.code; K[k] = true;
        if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].indexOf(k) >= 0 || k.startsWith('Digit')) e.preventDefault();
        if (k === 'Tab') { this.board = true; $('board').classList.remove('hidden'); this.renderBoard(); }
        if (e.repeat) return;
        if (k.startsWith('Digit')) { const n = +k.slice(5); if (n >= 1 && n <= W.length) this.switchTo(n - 1); }
        if (k === 'KeyR') this.reload(); if (k === 'KeyG') this.throwLocal(); if (k === 'KeyQ') this.switchTo(this.lastWep);
        if (k === 'F3') { VK.settings.showFps = !VK.settings.showFps; VK.saveSettings(); }
      });
      addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab') { this.board = false; $('board').classList.add('hidden'); } });
      addEventListener('blur', () => { for (const k in K) K[k] = false; this.fire = false; this.adsHeld = false; });
      document.addEventListener('pointerlockchange', () => {
        this.locked = document.pointerLockElement === cv;
        if (!this.locked && this.state === 'playing' && !this.ended && !this._ignoreUnlock) { if (VK.UI) VK.UI.pause(); }
        this._ignoreUnlock = false;
      });
      document.addEventListener('mousemove', e => { if (this.locked) { this.mdx += e.movementX; this.mdy += e.movementY; } });
      cv.addEventListener('mousedown', e => {
        if (this.state !== 'playing') return; A.resume();
        if (!this.locked && !this.paused) { this.lock(); return; }
        if (e.button === 0) { this.fire = true; this.fireEdge = true; } else if (e.button === 2) { this.adsHeld = true; }
      });
      addEventListener('mouseup', e => { if (e.button === 0) this.fire = false; else if (e.button === 2) this.adsHeld = false; });
      cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('wheel', e => { if (this.state === 'playing' && this.locked && this.local) { e.preventDefault(); const d = e.deltaY > 0 ? 1 : -1; let n = this.local.wep; for (let i = 0; i < W.length; i++) { n = (n + d + W.length) % W.length; if (this.local.owned[n]) break; } this.switchTo(n); } }, { passive: false });
    },
    lock() { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} },
    unlock() { this._ignoreUnlock = true; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} },

    frame(dtRaw) {
      const gfx = this.gfx; this.frames++;
      let dt = Math.min(dtRaw, 0.05);
      this.ftAvg += (dtRaw * 1000 - this.ftAvg) * 0.05; const now = performance.now();
      if (this.auto && now - this.lastLvlT > 2500 && this.frames > 60) {
        if (this.ftAvg > 24 && this.lvl > 0) this._setLvl(this.lvl - 1); else if (this.ftAvg < 11.5 && this.lvl < 4 && now - this.lastLvlT > 6000) this._setLvl(this.lvl + 1);
      }
      if (this.state === 'menu' || !this.local) { this.menuFrame(dt); return; }
      if (!this.paused || this.mpActive()) this.sim(dt); else Fx.update(0);
      this.render(dt);
      this.hud(dt);
    },
    mpActive() { return VK.Net.role !== null; },
    menuFrame(dt) {
      this.menuCam += dt * 0.12; Fx.update(dt); const gfx = this.gfx, a = this.menuCam, R = 26;
      gfx.begin(); gfx.fx.hurt = 0; gfx.fx.flash = 0; gfx.fx.low = 0; gfx.fx.ca = 0;
      const y = 7.5 + Math.sin(a * 1.7) * 1.8; const x = Math.sin(a) * R, z = Math.cos(a) * R;
      gfx.render({ x, y, z, yaw: Math.atan2(x, z), pitch: -0.2, roll: 0, fov: 1.25 }, performance.now() / 1000); this.octx.clearRect(0, 0, this.ov.width, this.ov.height);
    },
    sim(dt) {
      this.time += dt; this.pathBudget = 3;
      const L = this.local, host = this.host;
      if (this.cd > 0) { this.cd -= dt; const n = Math.ceil(this.cd); if (n !== this._cdLast) { this._cdLast = n; if (n > 0) { A.play('countdown'); this.centerMsg(String(n), 0.9); } else { A.play('go'); this.centerMsg(t('go'), 1.0); } } }
      const frozen = this.cd > 0;
      this.updateLocal(dt, frozen);
      if (host) {
        for (const a of this.actors) {
          if (a === L) continue;
          if (a.kind === 'remote') this.stepRemote(a, dt); else if (a.isBot) this.stepBot(a, dt, frozen);
          if (!a.alive) a.dead += dt;
        }
        this.updateGrens(dt); this.updatePickups(dt); this.updateMode(dt);
        this.snapT += dt; if (this.snapT >= 0.05 && VK.Net.role === 'host') { this.snapT = 0; this.sendSnap(); }
      } else {
        this.updateGrens(dt); this.interpActors(dt);
        this.stT += dt; if (this.stT >= 0.05) { this.stT = 0; this.sendState(); }
        if (this.snapSeen && this.time - this.snapSeen > 15) { this.snapSeen = 0; if (VK.UI && VK.UI.hostLost) VK.UI.hostLost(); else this.endNet(t('hostLeft')); return; }
      }
      for (const a of this.actors) { if (a.prot > 0) a.prot -= dt; if (!a.alive && a !== L && !host) a.dead += dt; }
      if (L.prot > 0 && L.alive) {  }
      Fx.update(dt); this.flush();
    },

    updateLocal(dt, frozen) {
      const L = this.local, b = L.body, K = this.K, v = this.view, S = VK.settings;
      const adsFov = this.adsK > 0.01 ? 1 - (1 - W[L.wep].zoom) * this.adsK : 1, sens = 0.0022 * S.sens * (L.alive ? adsFov : 1);
      if (L.alive && this.locked) { L.yaw -= this.mdx * sens; L.pitch -= this.mdy * sens * (S.invert ? -1 : 1); L.pitch = clamp(L.pitch, -1.50, 1.50); this.vm.sx += this.mdx * 0.00025; this.vm.sy += this.mdy * 0.00025; }
      this.mdx = this.mdy = 0; L.yaw = ((L.yaw % TAU) + TAU) % TAU;
      if (!L.alive) { this.deadT += dt; if (this.host && L.respawnT > 0) {  } this.vm.drop = Math.min(1, this.vm.drop + dt * 3); return; }
      const wd = W[L.wep], fw = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), st = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
      const sy = Math.sin(L.yaw), cy = Math.cos(L.yaw);
      let wx = -sy * fw + cy * st, wz = -cy * fw - sy * st; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
      const crouch = !!(K.KeyC || K.ControlLeft || K.ControlRight), sprint = !!(K.ShiftLeft || K.ShiftRight) && fw > 0 && !crouch && this.adsK < 0.3 && !this.fire && this.reloadT <= 0;
      this.sprinting = sprint && wl > 0.1;
      const mul = wd.move * (this.adsK > 0.5 ? 0.62 : 1);
      if (!frozen) b.step_(dt, wx, wz, !!K.Space, crouch, sprint, mul); else { b.vx = b.vz = 0; }
      if (b.onGround && !this.wasGround) { const lv = -b.landV; if (lv > 4) { A.play('land', null, clamp(lv / 14, 0.2, 1)); v.kick = Math.min(0.12, lv * 0.006); if (lv > 14) {  } } }
      this.wasGround = b.onGround;
      const sp = b.speed; if (b.onGround && sp > 1) { v.bob += dt * sp * 1.55; this.stepT -= dt * sp; if (this.stepT <= 0) { this.stepT = 3.3; A.play('step', null, clamp(sp / 8, 0.25, 0.6), 0.9 + Math.random() * 0.2); } } else v.bob += dt * 1.2;
      if (this.host) { const L2 = L; L2.tx = b.x; L2.ty = b.y; L2.tz = b.z; }
      const want = this.adsHeld && this.reloadT <= 0 && this.switchT <= 0 && !this.sprinting && this.locked ? 1 : 0;
      const prev = this.adsK; this.adsK += clamp(want - this.adsK, -dt * 7, dt * 7); if (wd.scope && prev < 0.85 && this.adsK >= 0.85) A.play('zoom', null, 0.5);
      if (this.switchT > 0) this.switchT -= dt; if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.finishReload(); }
      this.vm.drop += (Math.max(0, this.switchT > 0 ? 1 : 0) - this.vm.drop) * Math.min(1, dt * 10);
      if (this.nextFire > 0) this.nextFire -= dt;
      const canShoot = !frozen && this.locked && this.switchT <= 0 && !this.sprinting;
      if (canShoot && (this.fire && (wd.auto || this.fireEdge))) { if (this.reloadT > 0 && wd.pump && L.mags[L.wep] > 0) { this.reloadT = 0; } if (this.reloadT <= 0 && this.nextFire <= 0) this.shootLocal(); }
      this.fireEdge = false;
      if (!this.fire || !wd.auto) { const rec = Math.min(this.recAcc, this.recAcc * 5 * dt + 0.004 * dt); L.pitch -= rec; this.recAcc -= rec; }
      this.bloom = Math.max(0, this.bloom - dt * 2.2); this.vm.kick = Math.max(0, this.vm.kick - dt * 9); v.shake = Math.max(0, v.shake - dt * 3); v.kick = Math.max(0, v.kick - dt * 0.9);
      this.vm.sx *= Math.max(0, 1 - dt * 9); this.vm.sy *= Math.max(0, 1 - dt * 9);
      if (L.res[L.wep] !== Infinity && this.reloadT <= 0 && L.mags[L.wep] === 0 && L.res[L.wep] > 0 && this.nextFire <= 0 && !frozen) this.reload();
    },
    spreadNow() {
      const L = this.local, wd = W[L.wep], b = L.body; let s = wd.spread + (wd.adsSpread - wd.spread) * this.adsK; s *= 1 + Math.min(1.2, b.speed * 0.1) + (b.onGround ? 0 : 1.2); if (b.crouch) s *= 0.7; s += this.bloom * 0.5 * (1 - this.adsK * 0.6);
      return s * Math.PI / 180;
    },
    eyePos(a) { const b = a.body; return [b.x, b.y + (b.crouch ? 1.1 : 1.62) * a.scale, b.z]; },
    shootLocal() {
      const L = this.local, wd = W[L.wep], i = L.wep; if (L.mags[i] <= 0) { if (this.nextFire <= 0) { A.play('empty'); this.nextFire = 0.25; } return; }
      L.mags[i]--; this.nextFire = wd.interval; const e = this.eyePos(L), sp = this.spreadNow(); this.bloom = Math.min(3, this.bloom + 0.6);
      const ends = this.shoot(L, i, e[0], e[1], e[2], L.yaw, L.pitch, sp, true);
      if (!this.host) VK.Net.send('host', { t: 'shot', o: e, y: L.yaw, p: L.pitch, w: i, s: sp });
      const ads = 1 - this.adsK * 0.35, rp = wd.recoil * ads * Math.PI / 180, ry = (Math.random() - 0.5) * 2 * wd.recoilY * ads * Math.PI / 180;
      L.pitch += rp; this.recAcc += rp; L.yaw += ry; this.vm.kick = 1; this.view.kick = 0.02 * wd.recoil; this.view.shake = Math.min(1, this.view.shake + 0.1 * wd.recoil);
      L.lastFire = this.time; A.play(wd.snd, null, 0.95);
      this.muzzleFlash(wd);
      if (wd.pump) setTimeout(() => A.play('pump'), 280);
      if (!wd.auto) this.fire = this.fire && false || this.fire; void ends;
    },
    muzzleFlash(wd) {
      const m = this.vmMuzzle; if (!m) return; Fx.muzzle(m[0], m[1], m[2], wd.flash, true); this.gfx.light(m[0], m[1], m[2], 7, 3.4, 2.1, 0.8); this.flashT = 0.05; this.flashPos = m;
      const e = this.vmEject; if (e) { const r = this.gfx.right; Fx.casing(e[0], e[1], e[2], r[0], r[2]); }
    },
    reload() {
      const L = this.local; if (!L || !L.alive || this.reloadT > 0) return; const i = L.wep, wd = W[i]; if (L.mags[i] >= wd.mag || L.res[i] <= 0) return;
      this.reloadT = wd.reload; this.reloadTot = wd.reload; this.adsHeld && 0; A.play('reload_out'); setTimeout(() => { if (this.reloadT > 0) A.play('reload_in'); }, wd.reload * 500);
    },
    finishReload() { const L = this.local, i = L.wep, wd = W[i], need = wd.mag - L.mags[i], take = Math.min(need, L.res[i]); L.mags[i] += take; if (L.res[i] !== Infinity) L.res[i] -= take; A.play('reload_done'); },
    switchTo(n) {
      const L = this.local; if (!L || !L.alive || n === L.wep || !L.owned[n]) return; this.lastWep = L.wep; L.wep = n; this.reloadT = 0; this.switchT = 0.38; this.adsK = 0; this.nextFire = 0.1; A.play('swap'); VK.UI && VK.UI.hudDirty && VK.UI.hudDirty();
    },
    throwLocal() {
      const L = this.local; if (!L.alive || L.gren <= 0 || this.cd > 0 || this._gcd > this.time) return; this._gcd = this.time + 0.8; L.gren--; const e = this.eyePos(L), v = VK.GRENADE.speed;
      const cp = Math.cos(L.pitch + 0.12), dir = [-Math.sin(L.yaw) * cp, Math.sin(L.pitch + 0.12), -Math.cos(L.yaw) * cp], b = L.body;
      const vel = [dir[0] * v + b.vx * 0.6, dir[1] * v + 1.5, dir[2] * v + b.vz * 0.6], o = [e[0] + dir[0] * 0.5, e[1] - 0.15 + dir[1] * 0.5, e[2] + dir[2] * 0.5]; A.play('gren_throw');
      if (this.host) this.spawnGren(L.id, o, vel); else VK.Net.send('host', { t: 'gren', o, v: vel });
    },
    throwGrenade(a, tgt) {
      if (a.gren <= 0) return; a.gren--; const e = this.eyePos(a), dx = tgt.body.x - e[0], dz = tgt.body.z - e[2], d = Math.hypot(dx, dz), sp = Math.min(17, 8 + d * 0.55), vy = 4 + d * 0.28;
      this.spawnGren(a.id, [e[0] + dx / d * 0.5, e[1] - 0.1, e[2] + dz / d * 0.5], [dx / d * sp, vy, dz / d * sp]);
    }
  };
  function Net_close_if(c) { if (c) VK.Net.close(); }
  G._part2 = true;
})();
