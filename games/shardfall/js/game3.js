(function () {
  'use strict';
  const VK = window.VK, G = VK.Game, M = VK.M, W = VK.WEAPONS, Fx = VK.Fx, A = VK.Audio, t = k => VK.t(k), clamp = VK.clamp, $ = id => document.getElementById(id);
  const TEAMC = [[0.12, 0.55, 1.0], [1.0, 0.36, 0.1]];
  const stk = []; for (let i = 0; i < 8; i++) stk.push(new Float32Array(16));
  const camM = new Float32Array(16), gM = new Float32Array(16), pm = new Float32Array(16), vtmp = [0, 0, 0];
  const cache = {}; const setT = (id, v) => { if (cache[id] !== v) { cache[id] = v; const e = $(id); if (e) e.textContent = v; } };
  const setW = (id, v) => { if (cache[id] !== v) { cache[id] = v; const e = $(id); if (e) e.style.width = v; } };
  const ARM = [0.17, 0.18, 0.21];

  Object.assign(G, {
    render(dt) {
      const gfx = this.gfx, L = this.local, v = this.view, b = L.body, S = VK.settings, time = performance.now() / 1000, asp = gfx.W / gfx.H;
      gfx.begin(); let cam;
      const baseH = S.fov * Math.PI / 180, baseV = 2 * Math.atan(Math.tan(baseH / 2) / asp);
      if (L.alive) {
        const wd = W[L.wep], tgtEye = (b.crouch ? 1.1 : 1.62); this.eh = this.eh == null ? tgtEye : this.eh + (tgtEye - this.eh) * Math.min(1, dt * 12);
        const sf = clamp(b.speed / 6, 0, 1.2) * (b.onGround ? 1 : 0) * (S.bobbing ? 1 : 0), bobY = Math.sin(v.bob * 2) * 0.03 * sf * (1 - this.adsK * 0.7), bobX = Math.cos(v.bob) * 0.018 * sf;
        const sy = Math.sin(L.yaw), cy = Math.cos(L.yaw), strafe = b.vx * cy - b.vz * sy;
        const ox = cy * bobX, oz = -sy * bobX;
        const sh = v.shake * (Math.random() - 0.5) * 0.02;
        cam = { x: b.x + ox, y: b.y + this.eh + bobY - b.step * 0.9 - v.kick * 0.5 + sh, z: b.z + oz, yaw: L.yaw + sh, pitch: L.pitch + sh, roll: -strafe * 0.0042 + (Math.random() - 0.5) * 0.01 * v.shake + Math.sin(v.bob) * 0.003 * sf };
        const zoom = 1 - (1 - wd.zoom) * this.adsK; v.fov += ((baseV * zoom + (this.sprinting ? 0.07 : 0)) - v.fov) * Math.min(1, dt * 12); cam.fov = v.fov;
        L.prot > 0 && 0;
      } else {
        const k = this.killerCam(); cam = k; cam.fov = baseV;
      }
      v.fov = cam.fov; gfx.fx.hurt = this.hurtFx = Math.max(0, (this.hurtFx || 0) - dt * 1.4) + (L.alive && L.hp < 30 ? 0.0 : 0); gfx.fx.low = L.alive ? clamp((35 - L.hp) / 35, 0, 1) : 0.8; gfx.fx.flash = this.flashFx = Math.max(0, (this.flashFx || 0) - dt * 1.6);
      gfx.fx.ca = clamp(gfx.fx.hurt * 0.02 + (this.sprinting ? 0.004 : 0), 0, 0.04); if (L.alive && L.hp < 30) gfx.fx.hurt = Math.max(gfx.fx.hurt, 0.25 + Math.sin(time * 6) * 0.06);
      A.listener(cam.x, cam.y, cam.z, cam.yaw);
      for (const a of this.actors) if (a !== L) this.drawActor(a, time);
      this.drawPickups(time); this.drawGrens(time); if (L.alive) this.drawViewmodel(dt, cam, time);
      if (this.boomLight && this.boomLight.t > 0) { const bl = this.boomLight; bl.t -= dt; gfx.light(bl.x, bl.y, bl.z, 16, 6 * (bl.t / 0.3), 3 * (bl.t / 0.3), 1 * (bl.t / 0.3)); }
      if (this.flashT > 0) { this.flashT -= dt; if (this.vmMuzzle) gfx.light(this.vmMuzzle[0], this.vmMuzzle[1], this.vmMuzzle[2], 7, 3.4, 2.1, 0.8); }
      for (const a of this.actors) if (a !== L && a.alive && this.time - a.lastFire < 0.06) gfx.light(a.body.x, a.body.y + 1.4, a.body.z, 6, 2.6, 1.6, 0.6);
      Fx.draw(gfx);
      gfx.render(cam, time); this.cam = cam; this.drawOverlay();
    },
    killerCam() {
      const L = this.local, b = L.body, k = L.killer, tx = k && k !== L ? k.body.x : b.x - Math.sin(L.yaw), tz = k && k !== L ? k.body.z : b.z - Math.cos(L.yaw);
      let dx = b.x - tx, dz = b.z - tz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; const h = Math.min(this.deadT, 2.5);
      const cx = b.x + dx * 3.2, cy = b.y + 1.8 + h * 0.5, cz = b.z + dz * 3.2; const ex = b.x - cx, ey = b.y + 0.4 - cy, ez = b.z - cz;
      return { x: cx, y: cy, z: cz, yaw: Math.atan2(-ex, -ez), pitch: Math.atan2(ey, Math.hypot(ex, ez)), roll: 0.15 };
    },
    drawActor(a, time) {
      if (!a.alive && a.dead > 4.5) return; const b = a.body, gfx = this.gfx, L = this.local;
      const dx = b.x - L.body.x, dz = b.z - L.body.z; if (dx * dx + dz * dz > 95 * 95) return;
      const s = a.scale, col = this.teamCol(a), cr = b.crouch, m0 = stk[0], m1 = stk[1], m2 = stk[2];
      M.ident(m0); M.translate(m0, b.x, b.y, b.z); M.rotY(m0, a.yaw);
      let sink = 0; if (!a.alive) { const f = Math.min(1, a.dead * 2.6); M.rotX(m0, -f * 1.45); sink = Math.max(0, a.dead - 3.2) * 0.6; M.translate(m0, 0, -sink, 0); }
      const hipY = (0.86 - (cr ? 0.32 : 0)) * s, sw = a.alive ? Math.sin(a.ph * 1.5) * 0.75 * clamp(a.spd / 5, 0, 1) : 0, hit = (a.hitFlash > 0 ? (a.hitFlash -= 0.016, 2.2) : 0) + (a.prot > 0 && ((time * 12) | 0) % 2 ? 0.8 : 0);
      const dark = a.type === 'heavy' ? 0.7 : 1, ar = ARM[0] * dark, ag = ARM[1] * dark, ab = ARM[2] * dark, tr = ar + col[0] * 0.18, tg = ag + col[1] * 0.18, tb = ab + col[2] * 0.18;
      const part = (px, py, pz, sx, sy, sz, r, g, bb, e, rx, ry) => { M.copy(m1, m0); M.translate(m1, px * s, py, pz * s); if (ry) M.rotY(m1, ry); if (rx) M.rotX(m1, rx); M.scale(m1, sx * s, sy * s, sz * s); gfx.cube(m1, r, g, bb, e + hit); };
      for (let sd = -1; sd <= 1; sd += 2) {
        const ang = sd > 0 ? sw : -sw; M.copy(m2, m0); M.translate(m2, sd * 0.13 * s, hipY, 0); M.rotX(m2, ang + (cr ? -0.7 : 0)); M.translate(m2, 0, -0.4 * s, 0); M.scale(m2, 0.2 * s, 0.8 * s, 0.23 * s); gfx.cube(m2, ar, ag, ab, hit);
        M.copy(m2, m0); M.translate(m2, sd * 0.13 * s, hipY, 0); M.rotX(m2, ang + (cr ? -0.7 : 0)); M.translate(m2, 0, -0.74 * s, -0.03 * s); M.scale(m2, 0.22 * s, 0.14 * s, 0.3 * s); gfx.cube(m2, 0.07, 0.07, 0.08, hit);
        M.copy(m2, m0); M.translate(m2, sd * 0.13 * s, hipY, 0); M.rotX(m2, ang + (cr ? -0.7 : 0)); M.translate(m2, 0, -0.42 * s, -0.115 * s); M.scale(m2, 0.04 * s, 0.5 * s, 0.01 * s); gfx.cube(m2, col[0], col[1], col[2], 1.6 + hit);
      }
      part(0, hipY + 0.34 * s, 0, 0.52, 0.62, 0.3, tr, tg, tb, 0, 0.0);
      part(0, hipY + 0.44 * s, -0.155, 0.32, 0.1, 0.02, col[0], col[1], col[2], 2.4);
      part(0, hipY + 0.34 * s, 0.2, 0.36, 0.46, 0.12, ar * 0.7, ag * 0.7, ab * 0.7, 0);
      part(-0.31, hipY + 0.62 * s, 0, 0.18, 0.14, 0.26, col[0] * 0.5 + ar, col[1] * 0.5 + ag, col[2] * 0.5 + ab, 0.4);
      part(0.31, hipY + 0.62 * s, 0, 0.18, 0.14, 0.26, col[0] * 0.5 + ar, col[1] * 0.5 + ag, col[2] * 0.5 + ab, 0.4);
      M.copy(m2, m0); M.translate(m2, 0, hipY + 0.9 * s, 0); M.scale(m2, 0.38 * s, 0.4 * s, 0.38 * s); gfx.sphere(m2, ar * 1.2, ag * 1.2, ab * 1.2, hit);
      part(0, hipY + 0.92 * s, -0.17, 0.3, 0.1, 0.07, col[0], col[1], col[2], 3.2);
      const pit = a.alive ? a.pitch : 0, wd = W[a.wep] || W[2], armA = Math.PI / 2 + pit, sh = hipY + 0.58 * s;
      M.copy(m2, m0); M.translate(m2, 0.34 * s, sh, 0); M.rotX(m2, armA); M.translate(m2, 0, -0.27 * s, 0); M.scale(m2, 0.15 * s, 0.55 * s, 0.15 * s); gfx.cube(m2, ar, ag, ab, hit);
      M.copy(m2, m0); M.translate(m2, -0.3 * s, sh, 0); M.rotX(m2, armA); M.rotY(m2, -0.0); M.translate(m2, 0.12 * s, -0.27 * s, 0); M.scale(m2, 0.15 * s, 0.55 * s, 0.15 * s); gfx.cube(m2, ar, ag, ab, hit);
      const gl = wd.id === 'sniper' ? 1.0 : wd.id === 'shotgun' ? 0.85 : wd.id === 'pistol' ? 0.35 : 0.7;
      M.copy(m2, m0); M.translate(m2, 0.2 * s, sh - 0.02 * s, 0); M.rotX(m2, pit); M.translate(m2, 0, 0, -(0.32 * gl + 0.1) * s); M.scale(m2, 0.09 * s, 0.13 * s, 0.7 * gl * s); gfx.cube(m2, 0.1, 0.1, 0.12, hit);
      M.copy(m2, m0); M.translate(m2, 0.2 * s, sh + 0.05 * s, 0); M.rotX(m2, pit); M.translate(m2, 0, 0, -(0.65 * gl + 0.1) * s); M.scale(m2, 0.04 * s, 0.04 * s, 0.05 * s); gfx.cube(m2, col[0], col[1], col[2], 3);
      if (a.alive && a.hp < a.maxHp && a.prot <= 0 && this.mode !== 'dm' && !(a.team !== L.team)) {  }
    },
    drawPickups(time) {
      const gfx = this.gfx, m = stk[3], m2 = stk[4];
      for (const p of this.pickups) {
        if (!p.active) continue; const hp = p.type === 'hp', c = hp ? [0.2, 1.0, 0.4] : [1.0, 0.78, 0.2], by = p.y + 0.95 + Math.sin(time * 2.2 + p.id) * 0.1;
        M.ident(m); M.translate(m, p.x, by, p.z); M.rotY(m, time * 1.6); M.rotX(m, 0.5); M.scale(m, 0.34, 0.34, 0.34); gfx.cube(m, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 2.6);
        M.ident(m2); M.translate(m2, p.x, p.y + 0.04, p.z); M.scale(m2, 0.9, 0.06, 0.9); gfx.cube(m2, c[0], c[1], c[2], 1.6);
        gfx.part(0, p.x, p.y + 1.4, p.z, 0.22, c[0], c[1], c[2], 0.18, 0, 1, 0, 6, 0, 0);
      }
    },
    drawGrens(time) {
      const gfx = this.gfx, m = stk[5]; for (const g of this.grens) { M.ident(m); M.translate(m, g.x, g.y, g.z); M.scale(m, 0.2, 0.2, 0.2); const bl = ((g.t * 5) | 0) % 2 ? 2.4 : 0.2; gfx.sphere(m, 0.2, 0.3, 0.18, bl * 0.4); gfx.part(0, g.x, g.y + 0.12, g.z, 0.09, 1, 0.2, 0.1, bl > 1 ? 0.9 : 0.2, 0, 0, 0, 0, 0, 0); }
    },
    drawViewmodel(dt, cam, time) {
      const L = this.local, wd = W[L.wep], gfx = this.gfx, vm = this.vm, b = L.body; const ads = this.adsK;
      this.sprK = (this.sprK || 0) + ((this.sprinting ? 1 : 0) - (this.sprK || 0)) * Math.min(1, dt * 9);
      if (wd.scope && ads > 0.6) { this.vmMuzzle = [cam.x - Math.sin(cam.yaw) * 0.6, cam.y - 0.1, cam.z - Math.cos(cam.yaw) * 0.6]; this.vmEject = null; return; }
      M.camToWorld(camM, cam.x, cam.y, cam.z, cam.yaw, cam.pitch, cam.roll); M.copy(gM, camM);
      const h = wd.hip, a = wd.ads, k = ads, sf = clamp(b.speed / 6, 0, 1.2) * (b.onGround ? 1 : 0), bob = vm.bob = (vm.bob || 0) + dt * b.speed * 1.55, bx = Math.cos(bob) * 0.008 * sf * (1 - k * 0.8), by = Math.abs(Math.sin(bob)) * 0.012 * sf * (1 - k * 0.8);
      let px = h[0] + (a[0] - h[0]) * k - vm.sx * 0.9 + bx, py = h[1] + (a[1] - h[1]) * k + vm.sy * 0.9 - by - vm.drop * 0.38, pz = h[2] + (a[2] - h[2]) * k + vm.kick * wd.kick;
      M.translate(gM, px + this.sprK * -0.1, py - this.sprK * 0.06, pz);
      M.rotX(gM, vm.kick * wd.kick * 1.6 - vm.drop * 0.7 - this.sprK * 0.3); M.rotY(gM, this.sprK * 0.65 - vm.sx * 1.2); M.rotZ(gM, -vm.sx * 0.6 + this.sprK * 0.15);
      if (this.reloadT > 0) { const p = 1 - this.reloadT / (this.reloadTot || wd.reload), d = Math.sin(p * Math.PI), sm = Math.min(1, d * 1.6); M.translate(gM, 0.04 * sm, -0.16 * sm, 0.05 * sm); M.rotX(gM, -0.55 * sm); M.rotZ(gM, 0.45 * sm); }
      for (const p of wd.parts) { M.copy(pm, gM); M.translate(pm, p[0], p[1], p[2]); M.scale(pm, p[3], p[4], p[5]); gfx.vmCube(pm, p[6], p[7], p[8], p[9]); }
      const gl = [0.07, 0.07, 0.08], sl = [0.12, 0.13, 0.16];
      for (let i = 0; i < 2; i++) {
        const hp = wd.hands[i], sd = i === 0 ? 1 : -1; M.copy(pm, gM); M.translate(pm, hp[0], hp[1], hp[2]); M.scale(pm, 0.07, 0.075, 0.12); gfx.vmCube(pm, gl[0], gl[1], gl[2], 0);
        M.copy(pm, gM); M.translate(pm, hp[0] + (i === 0 ? 0.03 : -0.02), hp[1] - 0.03, hp[2] + 0.2); M.rotX(pm, 0.28); M.rotY(pm, sd * -0.12); M.scale(pm, 0.085, 0.085, 0.36); gfx.vmCube(pm, sl[0], sl[1], sl[2], 0);
        M.copy(pm, gM); M.translate(pm, hp[0] + (i === 0 ? 0.03 : -0.02), hp[1] - 0.03 + 0.012, hp[2] + 0.12); M.rotX(pm, 0.28); M.scale(pm, 0.088, 0.012, 0.1); gfx.vmCube(pm, TEAMC[0][0], TEAMC[0][1], TEAMC[0][2], 1.4);
      }
      M.xform(vtmp, gM, wd.muzzle[0], wd.muzzle[1], wd.muzzle[2]); this.vmMuzzle = [vtmp[0], vtmp[1], vtmp[2]]; M.xform(vtmp, gM, wd.eject[0], wd.eject[1], wd.eject[2]); this.vmEject = [vtmp[0], vtmp[1], vtmp[2]];
    },
    drawOverlay() {
      const c = this.octx, ov = this.ov; c.clearRect(0, 0, ov.width, ov.height); const L = this.local, VP = this.gfx.VP, w = ov.width, h = ov.height;
      if (L.alive || true) {
        c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center';
        for (const a of this.actors) {
          if (a === L || !a.alive) continue; const ally = this.mode !== 'dm' && a.team === L.team; const cl = this.teamCol(a);
          if (!ally && this.mode !== 'dm') continue; if (this.mode === 'dm') continue;
          const x = a.body.x, y = a.body.y + 2.15 * a.scale, z = a.body.z, cw = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (cw < 0.1) continue;
          const sx = (VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / cw * 0.5 + 0.5, sy = 1 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / cw * 0.5 + 0.5); if (sx < 0 || sx > 1 || sy < 0 || sy > 1) continue;
          const px = sx * w, py = sy * h; if (!this.world.los(this.cam.x, this.cam.y, this.cam.z, x, y - 0.3, z)) continue;
          const cs = 'rgb(' + (cl[0] * 255 | 0) + ',' + (cl[1] * 255 | 0) + ',' + (cl[2] * 255 | 0) + ')';
          c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(px - 26, py + 4, 52, 5); c.fillStyle = cs; c.fillRect(px - 25, py + 5, 50 * clamp(a.hp / a.maxHp, 0, 1), 3); c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText(a.name, px, py); c.shadowBlur = 0;
        }
      }
      const m = this.mmx, S = 160, cx = S / 2, cy = S / 2; m.clearRect(0, 0, S, S);
      if (this.mmWorld !== this.world) this.buildMini();
      m.save(); m.beginPath(); m.arc(cx, cy, cx - 2, 0, 6.283); m.clip(); m.fillStyle = 'rgba(6,10,18,.72)'; m.fillRect(0, 0, S, S);
      const yaw = L.alive ? L.yaw : (this.cam ? this.cam.yaw : 0), k = 2.2; m.translate(cx, cy); m.rotate(yaw); m.scale(k, k); m.translate(-L.body.x, -L.body.z); m.globalAlpha = 0.9; m.drawImage(this.mmCv, -36, -36, 72, 72); m.globalAlpha = 1;
      for (const a of this.actors) {
        if (a === L || !a.alive) continue; const ally = this.mode !== 'dm' && a.team === L.team, near = Math.hypot(a.body.x - L.body.x, a.body.z - L.body.z) < 13, ping = (a.pingT || 0) > this.time;
        if (!ally && !near && !ping) continue; m.fillStyle = ally ? '#33c3ff' : '#ff4a3a'; m.beginPath(); m.arc(a.body.x, a.body.z, 1.5, 0, 6.283); m.fill();
      }
      for (const p of this.pickups) if (p.active) { m.fillStyle = p.type === 'hp' ? '#43e873' : '#ffc83a'; m.fillRect(p.x - 0.9, p.z - 0.9, 1.8, 1.8); }
      m.restore(); m.save(); m.translate(cx, cy); m.fillStyle = '#fff'; m.beginPath(); m.moveTo(0, -7); m.lineTo(5, 6); m.lineTo(0, 3); m.lineTo(-5, 6); m.closePath(); m.fill(); m.restore();
      m.strokeStyle = 'rgba(120,220,255,.6)'; m.lineWidth = 2; m.beginPath(); m.arc(cx, cy, cx - 2, 0, 6.283); m.stroke();
    },
    buildMini() {
      const cv = this.mmCv = document.createElement('canvas'); cv.width = cv.height = 288; const c = cv.getContext('2d'), R = this.world.A + 4, k = 288 / (2 * R);
      for (const b of this.world.boxes) { if (!b.solid || b.y1 <= 0.2 || b.y0 < -0.5 && b.y1 <= 0.05) continue; const hgt = Math.min(1, b.y1 / 6); c.fillStyle = 'rgb(' + (60 + hgt * 140 | 0) + ',' + (90 + hgt * 120 | 0) + ',' + (120 + hgt * 110 | 0) + ')'; c.fillRect((b.x0 + R) * k, (b.z0 + R) * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); }
      this.mmWorld = this.world;
    },
    hud(dt) {
      const L = this.local, wd = W[L.wep], ui = VK.UI; if (!ui) return; const S = VK.settings;
      setT('hp-num', Math.max(0, Math.ceil(L.hp))); setW('hp-fill', clamp(L.hp / 100, 0, 1) * 100 + '%'); $('hp-fill').classList.toggle('low', L.hp < 30);
      setT('ammo-mag', L.mags[L.wep]); setT('ammo-res', L.res[L.wep] === Infinity ? '∞' : L.res[L.wep]); setT('wname', wd.name); setT('gren-n', L.gren);
      for (let i = 0; i < W.length; i++) { const e = $('ws' + i); if (e) { const on = i === L.wep ? 1 : 0; if (cache['ws' + i] !== on) { cache['ws' + i] = on; e.classList.toggle('on', !!on); } } }
      const rl = this.reloadT > 0; if (cache.rl !== rl) { cache.rl = rl; $('reload-msg').classList.toggle('hidden', !rl); }
      $('ammo-mag').classList.toggle('low', L.mags[L.wep] <= Math.ceil(wd.mag * 0.25));
      const gap = Math.round(6 + this.spreadNow() * 700 * (1 - this.adsK * 0.5)), ch = $('crosshair'); if (cache.gap !== gap) { cache.gap = gap; ch.style.setProperty('--gap', gap + 'px'); }
      const hideCh = L.alive && (this.adsK > 0.6 && wd.scope); ch.classList.toggle('hidden', !L.alive || hideCh); $('scope').classList.toggle('hidden', !(L.alive && wd.scope && this.adsK > 0.85));
      let top = '', sub = '';
      if (this.mode === 'dm') { const me = L.kills, best = Math.max(...this.actors.map(a => a.kills)); top = fmt(this.matchT); sub = L.kills + ' / ' + (this.cfg.limit || 20) + '  ·  ' + t('kills') + ' ' + best; }
      else if (this.mode === 'tdm') { top = fmt(this.matchT); sub = ''; setT('tb-blue', this.teamScore[0]); setT('tb-orange', this.teamScore[1]); }
      else { top = t('wave') + ' ' + Math.max(1, this.wave.n); sub = this.wave.phase === 'fight' ? '☠ ' + (this.host ? this.actors.filter(a => a.isBot && a.alive).length + (this.wave.queue || 0) : (this.botsLeft || 0)) : t('nextWave') + ' ' + (this.host ? Math.max(0, Math.ceil(this.wave.t)) : ''); }
      setT('tb-time', top); setT('tb-sub', sub); $('tb-teams').classList.toggle('hidden', this.mode !== 'tdm'); $('tb-sub').classList.toggle('hidden', this.mode === 'tdm');
      const dead = !L.alive && !this.ended; $('death').classList.toggle('hidden', !dead);
      if (dead) { setT('death-by', L.killer && L.killer !== L ? t('killedBy') + ': ' + L.killer.name : t('youDied')); const rs = this.host ? Math.max(0, Math.ceil(L.respawnT)) : null; setT('death-t', this.mode === 'surv' ? '' : (rs == null ? '…' : t('respawnIn') + ' ' + rs)); }
      $('lowhp').style.opacity = L.alive ? clamp((40 - L.hp) / 40, 0, 1) * 0.9 : 0;
      if (this.killFlash > 0) this.killFlash -= dt;
      const fp = $('fps'); fp.classList.toggle('hidden', !S.showFps); if (S.showFps && (this.frames % 20 === 0)) fp.textContent = Math.round(1000 / this.ftAvg) + ' FPS · ' + Math.round(this.gfx.rw) + 'x' + Math.round(this.gfx.rh) + ' · Q' + this.lvl + (this.auto ? 'A' : '');
      const rc = $('room'); const code = VK.Net.code; if (cache.room !== code) { cache.room = code; rc.textContent = code ? t('roomLabel') + ' ' + code : ''; rc.classList.toggle('hidden', !code); }
      if (this.board) this.renderBoard();
      if (this.unlockLater && !L.alive) { this.unlockLater = false; }
    },
    renderBoard() {
      const rows = this.actors.slice().sort((a, b) => b.score - a.score || b.kills - a.kills), L = this.local; let h = '<tr><th></th><th>' + t('ping') + '</th><th>' + t('kills') + '</th><th>' + t('deaths') + '</th><th>' + t('score') + '</th></tr>';
      for (const a of rows) { const c = this.teamCol(a), cs = 'rgb(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ')'; h += '<tr class="' + (a === L ? 'me' : '') + '"><td><i style="background:' + cs + '"></i></td><td>' + esc(a.name) + (a.isBot ? ' <small>BOT</small>' : '') + '</td><td>' + a.kills + '</td><td>' + a.deaths + '</td><td>' + a.score + '</td></tr>'; }
      const el = $('board-t'); if (cache.board !== h) { cache.board = h; el.innerHTML = h; }
    }
  });
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  VK.esc = esc;
})();
