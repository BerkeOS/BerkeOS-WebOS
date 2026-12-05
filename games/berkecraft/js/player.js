(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const B = BC.B;

  const HALF = 0.3, HEIGHT = 1.8, EYE = 1.62;

  function Player(world) {
    this.world = world;
    this.pos = [0.5, 80, 0.5];
    this.vel = [0, 0, 0];
    this.yaw = 0; this.pitch = 0;
    this.onGround = false; this.inWater = false; this.headWater = false;
    this.flying = false; this.sprint = false; this.sneak = false;
    this.mode = 'survival';
    this.health = 20; this.hunger = 20; this.air = 15;
    this.dead = false; this.deathReason = '';
    this.fallPeak = 0; this.hurtT = 0; this.hungerAcc = 0; this.regenT = 0; this.starveT = 0; this.cactusT = 0; this.drownT = 0;
    this.stepDist = 0; this.bobT = 0; this.bob = 0;
    this.lastJump = -1; this.jumpHeld = false;
    this.fov = 0;
    this.events = [];
  }
  const P = Player.prototype;

  P.height = function () { return this.sneak && !this.flying ? 1.5 : HEIGHT; };
  P.eyeY = function () { return this.pos[1] + (this.sneak && !this.flying ? 1.27 : EYE); };

  function solidAt(world, x, y, z) {
    const id = world.getBlock(x, y, z);
    return id !== 0 && BC.DEFS[id].solid;
  }
  P.collides = function (x, y, z, h) {
    const w = this.world, x0 = Math.floor(x - HALF + 1e-4), x1 = Math.floor(x + HALF - 1e-4);
    const y0 = Math.floor(y + 1e-4), y1 = Math.floor(y + h - 1e-4), z0 = Math.floor(z - HALF + 1e-4), z1 = Math.floor(z + HALF - 1e-4);
    for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) for (let iz = z0; iz <= z1; iz++) if (solidAt(w, ix, iy, iz)) return true;
    return false;
  };

  P.moveAxis = function (axis, d, h) {
    if (!d) return false;
    const p = this.pos; let moved = 0; const sgn = d > 0 ? 1 : -1; let rem = Math.abs(d);
    while (rem > 1e-6) {
      const st = Math.min(rem, 0.2); p[axis] += sgn * st;
      if (this.collides(p[0], p[1], p[2], h)) {
        p[axis] -= sgn * st;
        let lo = 0, hi = st;
        for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; p[axis] += sgn * mid; if (this.collides(p[0], p[1], p[2], h)) hi = mid; else lo = mid; p[axis] -= sgn * mid; }
        p[axis] += sgn * lo;
        return true;
      }
      rem -= st; moved += st;
    }
    return false;
  };

  P.touching = function (id, pad) {
    const w = this.world, p = this.pos, h = this.height();
    const x0 = Math.floor(p[0] - HALF - pad), x1 = Math.floor(p[0] + HALF + pad), z0 = Math.floor(p[2] - HALF - pad), z1 = Math.floor(p[2] + HALF + pad);
    const y0 = Math.floor(p[1]), y1 = Math.floor(p[1] + h - 0.1);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (w.getBlock(x, y, z) === id) return true;
    return false;
  };

  P.damage = function (n, reason) {
    if (this.mode === 'creative' || this.dead || n <= 0 || this.hurtT > 0 && reason !== 'fall') return;
    this.health -= n; this.hurtT = 0.5; this.events.push('hurt');
    if (this.health <= 0) { this.health = 0; this.dead = true; this.deathReason = reason || 'fall'; }
  };

  P.respawn = function (spawn) {
    this.pos = spawn.slice(); this.vel = [0, 0, 0]; this.health = 20; this.hunger = 20; this.air = 15; this.dead = false; this.fallPeak = spawn[1]; this.flying = false;
  };

  P.update = function (dt, inp) {
    const w = this.world, p = this.pos, v = this.vel;
    if (!w.isLoaded(p[0], p[2])) return;
    if (this.hurtT > 0) this.hurtT -= dt;
    const creative = this.mode === 'creative';
    if (!creative) this.flying = false;

    this.sneak = !!inp.sneak && !this.flying;
    const h = this.height();
    const feet = w.getBlock(Math.floor(p[0]), Math.floor(p[1] + 0.1), Math.floor(p[2]));
    const waist = w.getBlock(Math.floor(p[0]), Math.floor(p[1] + 0.9), Math.floor(p[2]));
    const head = w.getBlock(Math.floor(p[0]), Math.floor(this.eyeY()), Math.floor(p[2]));
    const wasWater = this.inWater;
    this.inWater = feet === B.WATER || waist === B.WATER;
    this.headWater = head === B.WATER;
    if (this.inWater && !wasWater && v[1] < -3) this.events.push('splash');
    if (this.inWater) this.fallPeak = p[1];

    let fwd = inp.fwd, str = inp.strafe;
    const len = Math.hypot(fwd, str); if (len > 1) { fwd /= len; str /= len; }
    this.sprint = !!inp.sprint && fwd > 0.3 && !this.sneak && (creative || this.hunger > 6);
    let speed = 4.3;
    if (this.sprint) speed = 5.7;
    if (this.sneak) speed = 1.4;
    if (this.flying) speed = this.sprint ? 18 : 10.5;
    if (this.inWater && !this.flying) speed = 2.3;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const tx = (-sy * fwd + cy * str) * speed, tz = (-cy * fwd - sy * str) * speed;
    const accel = this.flying ? 10 : (this.onGround ? 14 : (this.inWater ? 6 : 3.2));
    const k = Math.min(1, accel * dt);
    v[0] += (tx - v[0]) * k; v[2] += (tz - v[2]) * k;

    if (this.flying) {
      let ty = 0; if (inp.jump) ty += 1; if (inp.sneak) ty -= 1;
      ty *= this.sprint ? 14 : 9;
      v[1] += (ty - v[1]) * Math.min(1, 9 * dt);
    } else if (this.inWater) {
      if (inp.jump) v[1] = Math.min(v[1] + 22 * dt, 3.6);
      else v[1] = Math.max(v[1] - 10 * dt, -2.6);
      if (inp.jump && !this.headWater && v[1] > 0 && !solidAt(w, Math.floor(p[0]), Math.floor(p[1] + h + 0.1), Math.floor(p[2]))) {  if (p[1] % 1 > 0.5 || waist !== B.WATER) v[1] = Math.max(v[1], 5.2); }
    } else {
      v[1] -= 30 * dt; if (v[1] < -55) v[1] = -55;
      if (inp.jump && this.onGround) { v[1] = 8.6; this.onGround = false; if (this.sprint) { v[0] *= 1.15; v[2] *= 1.15; } }
    }

    const wasGround = this.onGround;
    const px = p[0], pz = p[2];
    this.moveAxis(0, v[0] * dt, h) && (v[0] = 0);
    if (this.sneak && wasGround && !this.flying && !this.groundBelow(p[0], p[1], p[2], h)) { p[0] = px; v[0] = 0; }
    this.moveAxis(2, v[2] * dt, h) && (v[2] = 0);
    if (this.sneak && wasGround && !this.flying && !this.groundBelow(p[0], p[1], p[2], h)) { p[2] = pz; v[2] = 0; }
    const hitY = this.moveAxis(1, v[1] * dt, h);
    this.onGround = false;
    if (hitY) {
      if (v[1] < 0) {
        this.onGround = true;
        if (!creative && !this.inWater) {
          const fall = this.fallPeak - p[1];
          if (fall > 3.2) this.damage(Math.floor(fall - 3), 'fall');
        }
        if (v[1] < -6) this.events.push('land');
      }
      v[1] = 0;
    }
    if (this.onGround || this.flying || this.inWater) this.fallPeak = p[1];
    else if (p[1] > this.fallPeak) this.fallPeak = p[1];

    if (p[1] < -24) { if (creative) { p[1] = 90; v[1] = 0; } else { this.health = 0; this.dead = true; this.deathReason = 'void'; } }

    if (!creative && !this.dead) {
      const moving = Math.hypot(v[0], v[2]) > 0.5;
      this.hungerAcc += dt * (0.012 + (this.sprint && moving ? 0.07 : 0) + (inp.jump && !this.onGround ? 0.01 : 0));
      if (this.hungerAcc >= 1) { this.hungerAcc = 0; this.hunger = Math.max(0, this.hunger - 1); }
      if (this.hunger >= 18 && this.health < 20) { this.regenT += dt; if (this.regenT > 3.5) { this.regenT = 0; this.health = Math.min(20, this.health + 1); this.hunger = Math.max(0, this.hunger - 0.05); } }
      else this.regenT = 0;
      if (this.hunger <= 0) { this.starveT += dt; if (this.starveT > 4) { this.starveT = 0; if (this.health > 2) this.damage(1, 'hunger'); } } else this.starveT = 0;
      if (this.headWater) { this.air -= dt; if (this.air <= 0) { this.drownT += dt; if (this.drownT > 1) { this.drownT = 0; this.damage(2, 'drown'); } } }
      else { this.air = Math.min(15, this.air + dt * 5); this.drownT = 0; }
      this.cactusT -= dt;
      if (this.cactusT <= 0 && this.touching(B.CACTUS, 0.08)) { this.cactusT = 0.6; this.damage(1, 'cactus'); }
    } else { this.air = 15; }

    const hs = Math.hypot(v[0], v[2]);
    if (this.onGround && hs > 1) {
      this.stepDist += hs * dt;
      const stride = this.sprint ? 2.1 : 1.7;
      if (this.stepDist > stride) { this.stepDist = 0; const bid = w.getBlock(Math.floor(p[0]), Math.floor(p[1] - 0.2), Math.floor(p[2])); if (bid) this.events.push('step:' + BC.DEFS[bid].sound); }
      this.bobT += hs * dt * 1.9;
      this.bob = Math.sin(this.bobT * 2.6) * 0.035 * Math.min(1, hs / 4);
    } else { this.bob *= 0.9; }

    this.fov += ((this.sprint ? 1 : 0) - this.fov) * Math.min(1, 9 * dt);
  };

  P.groundBelow = function (x, y, z, h) {
    return this.collides(x, y - 0.6, z, 0.6) || this.collides(x, y - 0.1, z, 0.2) || this.collides(x, y - 0.5, z, 0.45);
  };

  BC.Player = Player;
})();
