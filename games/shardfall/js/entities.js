(function () {
  'use strict';
  const VK = window.VK, P = VK.PLAYER, W = VK.WEAPONS;
  const R = 0.36, STAND = 1.8, CROUCH = 1.15, STEP = 0.56, O = { top: 0, bot: 0 };

  class Body {
    constructor(w) { this.w = w; this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0; this.onGround = false; this.ch = STAND; this.crouch = false; this.step = 0; this.landV = 0; this.speed = 0; }
    place(x, y, z) { this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; this.ch = STAND; this.crouch = false; this.step = 0; }
    step_(dt, wx, wz, jump, wantCrouch, sprint, mul) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(this.vy), Math.hypot(this.vx, this.vz)) * dt / 0.22)), h = dt / n;
      for (let i = 0; i < n; i++) this._sub(h, wx, wz, jump && i === 0, wantCrouch, sprint, mul);
    }
    _sub(dt, wx, wz, jump, wantCrouch, sprint, mul) {
      const W_ = this.w;
      if (wantCrouch && !this.crouch) { this.crouch = true; this.ch = CROUCH; }
      else if (!wantCrouch && this.crouch && !W_.overlap(this.x, this.y, this.z, R * 0.98, STAND, null)) { this.crouch = false; this.ch = STAND; }
      const sp = (this.crouch ? P.crouch : sprint ? P.sprint : P.speed) * mul, g = this.onGround;
      let dvx = wx * sp - this.vx, dvz = wz * sp - this.vz; const len = Math.hypot(dvx, dvz), acc = (g ? ((wx || wz) ? 62 : 48) : 13) * dt;
      if (len > acc) { dvx *= acc / len; dvz *= acc / len; } this.vx += dvx; this.vz += dvz;
      if (jump && g) { this.vy = P.jump; this.onGround = false; }
      this.vy = Math.max(-45, this.vy - P.gravity * dt);
      this._mx(this.vx * dt); this._mz(this.vz * dt);
      const ny = this.y + this.vy * dt; this.onGround = false;
      if (W_.overlap(this.x, ny, this.z, R, this.ch, O)) {
        if (this.vy < 0) { this.landV = this.vy; this.y = O.top; this.onGround = true; } else this.y = O.bot - this.ch - 0.001; this.vy = 0;
      } else this.y = ny;
      this.speed = Math.hypot(this.vx, this.vz); if (this.step > 0) this.step = Math.max(0, this.step - dt * 3.2);
    }
    _try(nx, nz) {
      const W_ = this.w;
      if (!W_.overlap(nx, this.y, nz, R, this.ch, O)) { this.x = nx; this.z = nz; return true; }
      const lift = O.top - this.y;
      if (lift > 0 && lift <= STEP && (this.onGround || this.vy <= 0.5) && !W_.overlap(nx, this.y + lift + 0.01, nz, R, this.ch, null)) { this.x = nx; this.z = nz; this.y += lift + 0.01; this.step += lift; return true; }
      return false;
    }
    _mx(d) { if (!d) return; if (!this._try(this.x + d, this.z)) this.vx = 0; }
    _mz(d) { if (!d) return; if (!this._try(this.x, this.z + d)) this.vz = 0; }
  }
  VK.Body = Body; VK.BODY = { R, STAND, CROUCH };

  const MAXPART = 1800, pool = []; for (let i = 0; i < MAXPART; i++) pool.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, r: 1, g: 1, b: 1, a: 1, shape: 0, list: 0, grav: 0, drag: 0, stretch: 0, bounce: 0, rot: 0, vr: 0 });
  const Fx = VK.Fx = {
    n: 0, w: null, quality: 1, tracers: [],
    spawn(list, shape, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav, drag, stretch, bounce) {
      if (this.n >= MAXPART) return; const p = pool[this.n++];
      p.list = list; p.shape = shape; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.s0 = s0; p.s1 = s1; p.r = r; p.g = g; p.b = b; p.a = a; p.grav = grav || 0; p.drag = drag || 0; p.stretch = stretch || 0; p.bounce = bounce || 0; p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 2;
    },
    update(dt) {
      const w = this.w;
      for (let i = this.n - 1; i >= 0; i--) {
        const p = pool[i]; p.life -= dt;
        if (p.life <= 0) { const l = pool[this.n - 1]; pool[this.n - 1] = p; pool[i] = l; this.n--; continue; }
        p.vy -= p.grav * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
        const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt;
        if (p.bounce && w) { if (ny < 0.02 || w.overlap(nx, ny, nz, 0.02, 0.04, null)) { p.vy = Math.abs(p.vy) * p.bounce; p.vx *= 0.6; p.vz *= 0.6; p.y = Math.max(0.03, p.y); p.vr *= 0.5; if (p.vy < 0.5) p.vy = 0; continue; } }
        p.x = nx; p.y = ny; p.z = nz; p.rot += p.vr * dt;
      }
      for (let i = this.tracers.length - 1; i >= 0; i--) { const t = this.tracers[i]; t.age += dt; if (t.age > t.life) this.tracers.splice(i, 1); }
    },
    draw(g) {
      for (let i = 0; i < this.n; i++) {
        const p = pool[i], k = 1 - p.life / p.max, s = p.s0 + (p.s1 - p.s0) * k, a = p.a * (p.shape === 1 ? Math.min(1, p.life / p.max * 2.2) : (1 - k * k));
        g.part(p.list, p.x, p.y, p.z, s, p.r, p.g, p.b, a, p.vx, p.vy, p.vz, p.stretch, p.shape, p.rot);
      }
      for (const t of this.tracers) {
        const head = Math.min(1, t.age * 320 / t.dist), tail = Math.max(0, head - t.len / t.dist); if (head <= tail) continue;
        const a = 1 - t.age / t.life;
        g.tracer(t.ax + t.dx * tail, t.ay + t.dy * tail, t.az + t.dz * tail, 0.025, t.ax + t.dx * head, t.ay + t.dy * head, t.az + t.dz * head, t.r * 2.2, t.g * 2.2, t.b * 2.2, a);
      }
    },
    tracer(ax, ay, az, bx, by, bz, col, len) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1; if (this.tracers.length > 90) this.tracers.shift();
      this.tracers.push({ ax, ay, az, dx, dy, dz, dist: d, len: len || 1, r: col[0], g: col[1], b: col[2], age: 0, life: d / 320 + 0.06 });
    },
    muzzle(x, y, z, size, vm) {
      const l = vm ? 2 : 0; this.spawn(l, 3, x, y, z, 0, 0, 0, 0.055, 0.22 * size, 0.3 * size, 1.4, 0.8, 0.35, 1, 0, 0, 0);
      this.spawn(l, 0, x, y, z, 0, 0, 0, 0.07, 0.35 * size, 0.1, 1.2, 0.6, 0.2, 0.7, 0, 0, 0);
    },
    impact(x, y, z, nx, ny, nz, col) {
      const q = this.quality, c = col || [1, 0.75, 0.35];
      for (let i = 0; i < 6 * q; i++) this.spawn(0, 0, x, y, z, nx * 3 + (Math.random() - 0.5) * 5, ny * 3 + Math.random() * 3 + (Math.random() - 0.5) * 3, nz * 3 + (Math.random() - 0.5) * 5, 0.3 + Math.random() * 0.3, 0.05, 0.02, c[0] * 2, c[1] * 2, c[2] * 2, 1, 14, 0, 1.4, 0.3);
      this.spawn(0, 0, x + nx * 0.03, y + ny * 0.03, z + nz * 0.03, 0, 0, 0, 0.09, 0.18, 0.05, 1.6, 1.1, 0.5, 0.9, 0, 0, 0);
      for (let i = 0; i < 2; i++) this.spawn(1, 1, x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, nx * 0.8 + (Math.random() - 0.5) * 0.6, ny * 0.8 + 0.5 + Math.random() * 0.4, nz * 0.8 + (Math.random() - 0.5) * 0.6, 0.7, 0.12, 0.5, 0.45, 0.42, 0.4, 0.35, -0.3, 1.2, 0, 0);
    },
    spark(x, y, z, col, n, spd) { for (let i = 0; i < n * this.quality; i++) this.spawn(0, 0, x, y, z, (Math.random() - 0.5) * spd, Math.random() * spd * 0.8, (Math.random() - 0.5) * spd, 0.35 + Math.random() * 0.45, 0.06, 0.02, col[0] * 2.4, col[1] * 2.4, col[2] * 2.4, 1, 12, 0.5, 1.3, 0.3); },
    casing(x, y, z, rx, rz) { this.spawn(1, 0, x, y, z, rx * 2 + (Math.random() - 0.5), 1.5 + Math.random(), rz * 2 + (Math.random() - 0.5), 1.1, 0.018, 0.018, 1.0, 0.75, 0.3, 1, 14, 0, 0, 0.4); },
    explosion(x, y, z) {
      const q = this.quality;
      this.spawn(0, 2, x, y + 0.3, z, 0, 0, 0, 0.5, 0.5, 9, 1.6, 0.9, 0.45, 0.8, 0, 0, 0);
      for (let i = 0; i < 12; i++) this.spawn(0, 0, x + (Math.random() - 0.5), y + 0.4 + Math.random(), z + (Math.random() - 0.5), (Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7, 0.45 + Math.random() * 0.3, 1.6, 3.4, 2.4, 1.1, 0.35, 0.9, -1, 2, 0);
      for (let i = 0; i < 34 * q; i++) this.spawn(0, 0, x, y + 0.4, z, (Math.random() - 0.5) * 22, Math.random() * 16, (Math.random() - 0.5) * 22, 0.6 + Math.random() * 0.8, 0.09, 0.02, 3, 1.6, 0.6, 1, 16, 0.4, 1.8, 0.4);
      for (let i = 0; i < 12 * q; i++) this.spawn(1, 1, x + (Math.random() - 0.5) * 1.5, y + 0.5 + Math.random(), z + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.6 + Math.random(), 0.9, 3.2, 0.18, 0.17, 0.17, 0.7, -0.6, 1.5, 0, 0);
    },
    burst(x, y, z, col) { for (let i = 0; i < 18 * this.quality; i++) this.spawn(0, 0, x, y, z, (Math.random() - 0.5) * 7, Math.random() * 6, (Math.random() - 0.5) * 7, 0.6 + Math.random() * 0.5, 0.08, 0.02, col[0] * 2.5, col[1] * 2.5, col[2] * 2.5, 1, 10, 0.5, 1.2, 0.35); this.spawn(0, 2, x, y, z, 0, 0, 0, 0.35, 0.3, 3, col[0] * 1.5, col[1] * 1.5, col[2] * 1.5, 0.6, 0, 0, 0); },
    reset() { this.n = 0; this.tracers.length = 0; }
  };

  const DIFF = [
    { react: 0.55, aim: 5.5, turn: 5, dmg: 0.6, speed: 0.88, burst: 0.9 }, { react: 0.32, aim: 3.0, turn: 8, dmg: 0.85, speed: 0.97, burst: 1.3 }, { react: 0.16, aim: 1.4, turn: 12, dmg: 1.0, speed: 1.06, burst: 2.0 }];
  VK.DIFF = DIFF;
  const AI = VK.AI = {
    init(a, diff) { a.ai = { d: DIFF[Math.max(0, Math.min(2, diff))], path: null, pi: 0, think: Math.random() * 0.2, target: null, seen: 0, react: 0, lastX: 0, lastZ: 0, lastY: 0, lastT: -99, goal: null, repath: 0, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 1, fireT: 0, burst: 0, burstPause: 0, stuckT: 0, sx: a.body.x, sz: a.body.z, jumpT: 0, gcd: 6 + Math.random() * 8, alert: 0, aimYaw: a.yaw, aimPitch: 0, err: 0 }; },
    update(a, dt, G) {
      const ai = a.ai, b = a.body, w = G.world, now = G.time, d = ai.d, out = a.cmd || (a.cmd = { wx: 0, wz: 0, jump: false, crouch: false, sprint: false, fire: false });
      out.wx = out.wz = 0; out.jump = false; out.fire = false; out.sprint = false; out.crouch = false;
      ai.think -= dt; ai.repath -= dt; ai.strafeT -= dt; ai.fireT -= dt; ai.gcd -= dt; ai.jumpT -= dt;
      const ex = b.x, ey = b.y + 1.5, ez = b.z;
      if (ai.think <= 0) {
        ai.think = 0.12 + Math.random() * 0.06; let best = null, bd = 1e9;
        for (const o of G.actors) {
          if (o === a || !o.alive || o.prot > 0.5 || !G.hostile(a, o)) continue;
          const dx = o.body.x - ex, dz = o.body.z - ez, dist = Math.hypot(dx, dz); if (dist > 75) continue;
          const ang = Math.abs(VK.angDiff(a.yaw, Math.atan2(-dx, -dz))); if (ang > 1.75 && dist > 7) continue;
          if (!w.los(ex, ey, ez, o.body.x, o.body.y + 1.2 * o.scale, o.body.z)) continue;
          if (dist < bd) { bd = dist; best = o; }
        }
        if (best) { if (ai.target !== best) ai.react = 0; ai.target = best; ai.seen = now; ai.lastX = best.body.x; ai.lastY = best.body.y; ai.lastZ = best.body.z; ai.lastT = now; }
        else if (now - ai.seen > 0.35) { ai.target = null; ai.react = 0; }
        if (ai.target && !a.reloadT) { const dist = bd; const pick = dist > 45 && a.allowSniper ? 4 : dist < 7 ? 3 : dist < 22 ? (a.fav === 1 ? 1 : 2) : (a.fav === 1 ? 1 : 2); if (pick !== a.wep && a.owned[pick]) { a.wep = pick; a.mag = W[pick].mag; } }
        const low = a.hp < a.maxHp * 0.38; let want = null;
        if (low) { let bp = null, bdd = 1e9; for (const p of G.pickups) if (p.active && p.type === 'hp') { const dd = Math.hypot(p.x - b.x, p.z - b.z); if (dd < bdd) { bdd = dd; bp = p; } } if (bp) want = { x: bp.x, y: bp.y, z: bp.z }; }
        if (!want && ai.target) {
          const dist = bd, pref = W[a.wep].aiRange * 0.55;
          if (dist > pref + 8) want = { x: ai.target.body.x, y: ai.target.body.y, z: ai.target.body.z };
        } else if (!want && now - ai.lastT < 5 && ai.lastT > 0) want = { x: ai.lastX, y: ai.lastY, z: ai.lastZ };
        else if (!want && ai.alert > now) want = ai.alertPos;
        if (!want && (!ai.goal || Math.hypot(ai.goal.x - b.x, ai.goal.z - b.z) < 1.5)) { want = G.pickupGoal(a) || w.randomNavPoint(Math.random); }
        if (want && (ai.repath <= 0 || !ai.goal || Math.hypot(want.x - ai.goal.x, want.z - ai.goal.z) > 3) && G.pathBudget > 0) {
          G.pathBudget--; ai.goal = want; ai.repath = 1.2 + Math.random() * 0.8; ai.path = w.findPath(b.x, b.y, b.z, want.x, want.y, want.z); ai.pi = 0;
        }
        if (ai.target && ai.gcd <= 0 && G.diff >= 1 && bd > 9 && bd < 26 && a.gren > 0) { ai.gcd = 14 + Math.random() * 10; G.throwGrenade(a, ai.target); }
      }
      const tgt = ai.target; let wantYaw = a.yaw, wantPitch = 0;
      let mx = 0, mz = 0;
      if (tgt) {
        const tx = tgt.body.x, ty = tgt.body.y + 1.25 * tgt.scale, tz = tgt.body.z, dx = tx - ex, dz = tz - ez, dist = Math.hypot(dx, dz);
        const tv = Math.hypot(tgt.body.vx, tgt.body.vz), lead = Math.min(0.25, dist / 120);
        const px = tx + tgt.body.vx * lead - ex, pz = tz + tgt.body.vz * lead - ez, py = ty - ey;
        wantYaw = Math.atan2(-px, -pz); wantPitch = Math.atan2(py, Math.hypot(px, pz));
        ai.react += dt;
        const wd = W[a.wep], pref = wd.aiRange * 0.55;
        if (ai.strafeT <= 0) { ai.strafe = Math.random() < 0.5 ? -ai.strafe : ai.strafe; ai.strafeT = 0.6 + Math.random() * 1.4; if (Math.random() < 0.15) ai.jumpT = 0; }
        const f = dist < pref - 3 ? -1 : dist > pref + 8 ? 1 : 0; const fx = -dx / (dist || 1), fz = -dz / (dist || 1);
        const toX = dx / (dist || 1), toZ = dz / (dist || 1);
        mx = toX * f + -toZ * ai.strafe * 0.9; mz = toZ * f + toX * ai.strafe * 0.9; void fx; void fz;
        if (f > 0 && ai.path && ai.path.length) { const q = AI._follow(a, b); mx = q[0]; mz = q[1]; }
        if (a.type === 'runner' && Math.random() < 0.02) out.jump = true;
        const aimErrA = Math.abs(VK.angDiff(a.yaw, wantYaw)) + Math.abs(a.pitch - wantPitch);
        if (ai.react >= d.react && aimErrA < 0.09 + 0.14 * Math.min(1, 30 / Math.max(10, bd0(dist)))) {
          if (ai.burstPause > 0) ai.burstPause -= dt; else { out.fire = true; if (!wd.auto) {  } ai.burst += dt; if (ai.burst > d.burst * (0.6 + Math.random() * 0.8) && wd.auto) { ai.burstPause = 0.25 + Math.random() * 0.5; ai.burst = 0; } }
        }
        ai.err = d.aim * (1 + Math.min(1.5, tv * 0.12));
      } else if (ai.path && ai.pi < ai.path.length) {
        const q = AI._follow(a, b); mx = q[0]; mz = q[1]; out.sprint = true; wantYaw = Math.atan2(-mx, -mz); wantPitch = 0;
        if (mx === 0 && mz === 0) wantYaw = a.yaw;
      }
      const ml = Math.hypot(mx, mz); if (ml > 1e-3) { out.wx = mx / ml; out.wz = mz / ml; }
      ai.stuckT += dt; if (ai.stuckT > 1) { ai.stuckT = 0; if (Math.hypot(b.x - ai.sx, b.z - ai.sz) < 0.4 && ml > 0.1) { out.jump = true; ai.repath = 0; ai.strafe = -ai.strafe; ai.jumpT = 0; } ai.sx = b.x; ai.sz = b.z; }
      if (ai.path && ai.pi < ai.path.length) { const n = ai.path[ai.pi]; if (n.y > b.y + 0.7 && Math.hypot(n.x - b.x, n.z - b.z) < 1.2 && b.onGround) out.jump = true; }
      const ty = VK.angDiff(a.yaw, wantYaw), ms = d.turn * dt; a.yaw += Math.max(-ms * 2.2, Math.min(ms * 2.2, ty * Math.min(1, ms * 2)));
      a.pitch += (wantPitch - a.pitch) * Math.min(1, dt * d.turn);
      a.pitch = Math.max(-1.3, Math.min(1.3, a.pitch)); out.aimErr = ai.err * Math.PI / 180;
      return out;
    },
    _follow(a, b) {
      const ai = a.ai; if (!ai.path) return [0, 0];
      while (ai.pi < ai.path.length) { const n = ai.path[ai.pi]; if (Math.hypot(n.x - b.x, n.z - b.z) < 0.55 && Math.abs(n.y - b.y) < 1.1) ai.pi++; else break; }
      if (ai.pi >= ai.path.length) return [0, 0];
      const n = ai.path[ai.pi]; return [n.x - b.x, n.z - b.z];
    }
  };
  function bd0(d) { return d; }
})();
