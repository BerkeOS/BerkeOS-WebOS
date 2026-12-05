(function () {
  'use strict';
  const VK = window.VK, A = 32;
  const THEMES = {
    foundry: {
      sunDir: [-0.55, 0.36, -0.5], sunCol: [3.1, 2.15, 1.35], skyAmb: [0.58, 0.62, 0.8], gndAmb: [0.34, 0.27, 0.22],
      skyTop: [0.10, 0.17, 0.36], skyHor: [1.0, 0.56, 0.3], skyGnd: [0.18, 0.13, 0.12], fogCol: [0.85, 0.5, 0.32], fogD: 0.011,
      stars: 0.12, clouds: 0.6, exposure: 1.0, bloom: 0.55,
      tint: { floor: [1.0, 0.92, 0.84], wall: [0.8, 0.78, 0.78], crate: [0.9, 0.75, 0.5], steel: [0.62, 0.66, 0.72] },
      trimA: [1.0, 0.45, 0.12], trimB: [0.15, 0.8, 1.0]
    },
    neon: {
      sunDir: [0.4, 0.5, 0.6], sunCol: [0.5, 0.55, 1.1], skyAmb: [0.16, 0.18, 0.34], gndAmb: [0.07, 0.05, 0.12],
      skyTop: [0.012, 0.014, 0.05], skyHor: [0.30, 0.08, 0.38], skyGnd: [0.03, 0.02, 0.06], fogCol: [0.16, 0.07, 0.22], fogD: 0.014,
      stars: 1.0, clouds: 0.0, exposure: 1.05, bloom: 0.95,
      tint: { floor: [0.5, 0.5, 0.6], wall: [0.42, 0.42, 0.56], crate: [0.5, 0.45, 0.6], steel: [0.4, 0.42, 0.58] },
      trimA: [1.0, 0.1, 0.7], trimB: [0.1, 0.95, 1.0]
    },
    frost: {
      sunDir: [0.45, 0.62, 0.35], sunCol: [3.0, 2.85, 2.6], skyAmb: [0.72, 0.8, 0.95], gndAmb: [0.5, 0.54, 0.6],
      skyTop: [0.18, 0.38, 0.75], skyHor: [0.75, 0.86, 0.98], skyGnd: [0.55, 0.6, 0.68], fogCol: [0.7, 0.8, 0.92], fogD: 0.01,
      stars: 0, clouds: 1.0, exposure: 0.95, bloom: 0.4,
      tint: { floor: [1.05, 1.08, 1.12], wall: [0.9, 0.94, 1.0], crate: [0.62, 0.72, 0.85], steel: [0.78, 0.84, 0.92] },
      trimA: [0.1, 0.7, 1.0], trimB: [1.0, 0.55, 0.1]
    }
  };
  VK.THEMES = THEMES;

  function build(seed, themeId, layout) {
    layout = layout || 'core';
    const th = THEMES[themeId] || THEMES.foundry, rnd = VK.rng(seed * 7919 + 13);
    const boxes = [];
    const add = (x0, y0, z0, x1, y1, z1, l, c, e, o) => {
      const b = { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), l: l, c: c || [1, 1, 1], e: e || 0, solid: true, face: false };
      if (o) Object.assign(b, o); boxes.push(b); return b;
    };
    const T = th.tint, trimA = th.trimA, trimB = th.trimB;
    const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

    add(-A - 4, -1, -A - 4, A + 4, 0, A + 4, 0, T.floor, 0, { solid: true });
    const WH = 9;
    add(-A - 3, 0, -A - 3, A + 3, WH, -A, 1, T.wall);
    add(-A - 3, 0, A, A + 3, WH, A + 3, 1, T.wall);
    add(-A - 3, 0, -A, -A, WH, A, 1, T.wall);
    add(A, 0, -A, A + 3, WH, A, 1, T.wall);
    const dec = (x0, y0, z0, x1, y1, z1, c, e) => add(x0, y0, z0, x1, y1, z1, 3, c, e, { solid: false });
    dec(-A, WH - 1.2, -A - 0.06, A, WH - 0.9, -A, trimA, 2.4); dec(-A, WH - 1.2, A, A, WH - 0.9, A + 0.06, trimA, 2.4);
    dec(-A - 0.06, WH - 1.2, -A, -A, WH - 0.9, A, trimA, 2.4); dec(A, WH - 1.2, -A, A + 0.06, WH - 0.9, A, trimA, 2.4);
    dec(-A, 0.0, -A - 0.05, A, 0.18, -A, trimB, 1.6); dec(-A, 0.0, A, A, 0.18, A + 0.05, trimB, 1.6);
    dec(-A - 0.05, 0.0, -A, -A, 0.18, A, trimB, 1.6); dec(A, 0.0, -A, A + 0.05, 0.18, A, trimB, 1.6);
    for (let i = -24; i <= 24; i += 12) {
      add(i - 0.6, 0, -A, i + 0.6, WH, -A + 0.5, 4, mulc(T.steel, 0.8)); add(i - 0.6, 0, A - 0.5, i + 0.6, WH, A, 4, mulc(T.steel, 0.8));
      add(-A, 0, i - 0.6, -A + 0.5, WH, i + 0.6, 4, mulc(T.steel, 0.8)); add(A - 0.5, 0, i - 0.6, A, WH, i + 0.6, 4, mulc(T.steel, 0.8));
    }

    const PH = 2.7;
    if (layout !== 'maze') {
    add(-7, 0, -7, 7, PH, 7, 5, T.steel);
    dec(-7, PH - 0.02, -7, 7, PH + 0.0, -6.8, trimB, 1.4);
    for (let s = -1; s <= 1; s += 2) {
      for (let k = 0; k < 6; k++) {
        const z0 = 12 - k, z1 = 13 - k, h = 0.45 * (k + 1);
        if (s > 0) add(-2, 0, z0, 2, h, z1, 4, T.steel); else add(-2, 0, -z1, 2, h, -z0, 4, T.steel);
      }
      if (s > 0) dec(-2, 0.0, 13, 2, 0.06, 13.06, trimA, 2); else dec(-2, 0.0, -13.06, 2, 0.06, -13, trimA, 2);
    }
    const para = (x0, z0, x1, z1) => add(x0, PH, z0, x1, PH + 1.0, z1, 1, T.wall);
    para(-7, -7, -2, -6.6); para(2, -7, 7, -6.6); para(-7, 6.6, -2, 7); para(2, 6.6, 7, 7);
    para(-7, -6.6, -6.6, 6.6); para(6.6, -6.6, 7, 6.6);
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) {
      add(x - 0.5, PH, z - 0.5, x + 0.5, PH + 5.2, z + 0.5, 4, T.steel);
      dec(x - 0.52, PH + 1.2, z - 0.52, x + 0.52, PH + 1.5, z + 0.52, trimA, 2.6);
      dec(x - 0.52, PH + 4.2, z - 0.52, x + 0.52, PH + 4.5, z + 0.52, trimB, 2.6);
    }
    add(-1.3, PH, -1.3, 1.3, PH + 0.7, 1.3, 4, T.steel);
    add(-0.9, PH + 0.7, -0.9, 0.9, PH + 3.6, 0.9, 1, T.wall);
    dec(-0.95, PH + 1.1, -0.95, 0.95, PH + 1.35, 0.95, trimA, 3.2); dec(-0.95, PH + 2.0, -0.95, 0.95, PH + 2.25, 0.95, trimB, 3.2); dec(-0.95, PH + 2.9, -0.95, 0.95, PH + 3.15, 0.95, trimA, 3.2);
    add(-1.3, PH + 3.6, -1.3, 1.3, PH + 4.0, 1.3, 4, T.steel);
    dec(-0.4, PH + 4.0, -0.4, 0.4, PH + 4.9, 0.4, trimB, 4.2);
    add(3.2, PH, 3.2, 4.4, PH + 1.2, 4.4, 2, T.crate, 0, { face: true });
    add(-4.4, PH, -4.4, -3.2, PH + 1.2, -3.2, 2, T.crate, 0, { face: true });

    }

    const qBoxes = [];
    const qadd = (x0, y0, z0, x1, y1, z1, l, c, e, o) => { const b = add(x0, y0, z0, x1, y1, z1, l, c, e, o); boxes.pop(); qBoxes.push(b); return b; };
    if (layout === 'core') {
    const WT = 0.6, BH = 3.4, bx0 = 15, bx1 = 26;
    qadd(bx0, 0, bx0, bx0 + WT, BH, 19, 1, T.wall); qadd(bx0, 0, 22.4, bx0 + WT, BH, bx1, 1, T.wall);
    qadd(bx0, 3.0, 19, bx0 + WT, BH, 22.4, 6, [1, 1, 1], 0);
    qadd(bx0, 0, bx0, 20, BH, bx0 + WT, 1, T.wall); qadd(23.4, 0, bx0, bx1, BH, bx0 + WT, 1, T.wall);
    qadd(20, 3.0, bx0, 23.4, BH, bx0 + WT, 6, [1, 1, 1], 0);
    qadd(bx1 - WT, 0, bx0, bx1, BH, bx1, 1, T.wall); qadd(bx0, 0, bx1 - WT, bx1, BH, bx1, 1, T.wall);
    qadd(bx0, BH - 0.2, bx0, bx1, BH + 0.2, bx1, 5, T.steel);
    qadd(bx0, BH + 0.2, bx1 - 0.3, bx1, BH + 1.1, bx1, 1, T.wall); qadd(bx1 - 0.3, BH + 0.2, bx0, bx1, BH + 1.1, bx1, 1, T.wall);
    qadd(bx0, BH + 0.2, bx0, 16, BH + 1.1, bx1, 1, T.wall);
    qadd(19, BH + 0.2, bx0, bx1, BH + 1.1, bx0 + 0.3, 1, T.wall);
    for (let k = 0; k < 8; k++) { const z0 = 7 + k, z1 = z0 + 1; qadd(16, 0, z0, 19, 0.45 * (k + 1), z1, 4, T.steel); }
    qadd(20, 0, 20, 21.6, 1.5, 21.6, 2, T.crate, 0, { face: true });
    qadd(23.2, 0, 17.5, 25.4, 1.1, 18.0, 1, T.wall);
    qadd(17.0, 0, 23.4, 17.5, 1.1, 25.4, 1, T.wall);
    qadd(bx0 - 0.06, 0, 18.8, bx0, 3.0, 19.0, 3, trimA, 2.6, { solid: false }); qadd(bx0 - 0.06, 0, 22.4, bx0, 3.0, 22.6, 3, trimA, 2.6, { solid: false });
    qadd(19.8, 0, bx0 - 0.06, 20, 3.0, bx0, 3, trimB, 2.6, { solid: false }); qadd(23.4, 0, bx0 - 0.06, 23.6, 3.0, bx0, 3, trimB, 2.6, { solid: false });
    qadd(bx0, BH - 0.4, 19, bx0 + 0.1, BH - 0.3, 22.4, 3, trimB, 2.6, { solid: false });
    qadd(20, BH - 0.28, 20, 22, BH - 0.2, 22, 3, [1, 1, 1], 3.0, { solid: false });
    qadd(bx1 - 0.03, 0, bx0 + 2, bx1, 0.2, bx1 - 2, 3, trimA, 1.6, { solid: false });
    qadd(bx0 + 2, 0, bx1 - 0.03, bx1 - 2, 0.2, bx1, 3, trimB, 1.6, { solid: false });
    qadd(10.5, 0, 4.5, 11.1, 1.1, 8.5, 6, [1, 1, 1]); qadd(4.5, 0, 10.5, 8.5, 1.1, 11.1, 6, [1, 1, 1]);
    qadd(8.5, 0, 24, 8.5 + 0.7, 4.2, 29, 1, T.wall); qadd(8.4, 3.0, 24, 8.6 + 0.7, 3.25, 29, 3, trimA, 2.2, { solid: false });
    qadd(28.5, 0, 8.5, 29.5, 5, 9.5, 4, T.steel); qadd(28.45, 3.2, 8.45, 29.55, 3.5, 9.55, 3, trimB, 2.8, { solid: false });
    } else if (layout === 'maze') {
      const MW = (x0, z0, x1, z1) => { qadd(x0, 0, z0, x1, 3.2, z1, 1, T.wall); qadd(x0, 3.2, z0, x1, 3.35, z1, 4, T.steel); qadd(x0 - 0.04, 2.2, z0 - 0.04, x1 + 0.04, 2.4, z1 + 0.04, 3, ((x0 + z0) | 0) % 2 ? trimA : trimB, 2.2, { solid: false }); };
      MW(9, 3, 10, 14); MW(15, 12, 16, 30); MW(4, 20, 12, 21); MW(21, 3, 22, 16); MW(18, 24, 30, 25); MW(17, 8, 27, 9); MW(8, 26, 9, 30);
      qadd(3, 0, 3, 5, 1.1, 5, 6, [1, 1, 1]); qadd(11.5, 0, 17, 13.5, 1.3, 19, 2, T.crate, 0, { face: true });
    } else {
      const TH = 0.45 * 11;
      qadd(20, 0, 24, 28, TH, 30, 5, T.steel); qadd(20, TH, 24, 28, TH + 0.9, 24.3, 1, T.wall); qadd(20, TH, 29.7, 28, TH + 0.9, 30, 1, T.wall); qadd(27.7, TH, 24.3, 28, TH + 0.9, 29.7, 1, T.wall); qadd(20, TH, 24.3, 20.3, TH + 0.9, 29.7, 1, T.wall);
      for (let k = 0; k < 11; k++) qadd(21, 0, 13 + k, 24, 0.45 * (k + 1), 14 + k, 4, T.steel);
      qadd(23.9, TH + 0.9, 28.9, 25.1, TH + 3.5, 30, 4, T.steel); qadd(23.85, TH + 2.6, 28.85, 25.15, TH + 2.9, 30, 3, trimB, 2.8, { solid: false });
      qadd(8, 0, 6, 8.6, 1.2, 14, 1, T.wall); qadd(14, 0, 6, 22, 1.2, 6.6, 6, [1, 1, 1]); qadd(6, 0, 19, 14, 1.2, 19.6, 1, T.wall); qadd(28.5, 0, 12, 29.5, 4.5, 13, 4, T.steel); qadd(28.45, 3, 11.95, 29.55, 3.3, 13.05, 3, trimA, 2.8, { solid: false });
      qadd(14, 0, 24, 16, 1.4, 26, 2, T.crate, 0, { face: true });
    }

    const quadFree = (x0, z0, x1, z1, m) => {
      for (const b of qBoxes) if (b.solid && b.y1 > 0.05 && x1 + m > b.x0 && x0 - m < b.x1 && z1 + m > b.z0 && z0 - m < b.z1) return false;
      return true;
    };
    let placed = 0, tries = 0;
    while (placed < 9 && tries++ < 120) {
      const s = 1.3 + rnd() * 1.1, x = 3.5 + rnd() * 24.5, z = 3.5 + rnd() * 24.5;
      if (x < 10 && z < 10) continue;
      if (!quadFree(x - s / 2, z - s / 2, x + s / 2, z + s / 2, 1.7)) continue;
      const hh = s * (0.8 + rnd() * 0.5);
      qadd(x - s / 2, 0, z - s / 2, x + s / 2, hh, z + s / 2, 2, T.crate, 0, { face: true });
      if (rnd() < 0.4) { const s2 = s * 0.62; qadd(x - s2 / 2 + 0.1, hh, z - s2 / 2, x + s2 / 2 + 0.1, hh + s2 * 0.9, z + s2 / 2, 2, mulc(T.crate, 0.9), 0, { face: true }); }
      placed++;
    }
    const rot = (b, k) => { let x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1; for (let i = 0; i < k; i++) { const nx0 = -z1, nx1 = -z0, nz0 = x0, nz1 = x1; x0 = nx0; x1 = nx1; z0 = nz0; z1 = nz1; } return Object.assign({}, b, { x0, x1, z0, z1 }); };
    for (let k = 0; k < 4; k++) for (const b of qBoxes) boxes.push(rot(b, k));

    const solid = boxes.filter(b => b.solid && b.y1 > 0.05 && b.y0 < 1.9 && b.y0 > -0.5 || b.solid && b.y0 <= 0.05 && b.y1 > 0.05);
    const isFree = (x, z, r) => { for (const b of solid) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return false; return Math.abs(x) < A - 1 && Math.abs(z) < A - 1; };
    const rotp = (p, k) => { let x = p[0], z = p[1]; for (let i = 0; i < k; i++) { const nx = -z, nz = x; x = nx; z = nz; } return [x, z]; };
    const spawns = [], pickups = [];
    for (const p of [[6, 27], [27, 6], [12.5, 29.5], [29.5, 12.5], [12, 21], [21, 12], [20.5, 20.5], [29, 29], [5.5, 19]]) for (let k = 0; k < 4; k++) { const q = rotp(p, k); if (isFree(q[0], q[1], 0.7)) spawns.push({ x: q[0], y: 0, z: q[1], yaw: Math.atan2(q[0], q[1]) + Math.PI }); }
    for (const s of spawns) s.yaw = Math.atan2(s.x, s.z);
    let pid = 0;
    for (const p of [[11.5, 11.5], [9, 21]]) for (let k = 0; k < 4; k++) { const q = rotp(p, k); if (isFree(q[0], q[1], 0.5)) pickups.push({ id: pid++, type: p[0] === 11.5 ? 'hp' : 'ammo', x: q[0], y: 0, z: q[1] }); }
    if (layout === 'maze') pickups.push({ id: pid++, type: 'hp', x: 0, y: 0, z: 2 }, { id: pid++, type: 'ammo', x: 2, y: 0, z: 0 }, { id: pid++, type: 'ammo', x: 0, y: 0, z: -2 }, { id: pid++, type: 'hp', x: -2, y: 0, z: 0 });
    else pickups.push({ id: pid++, type: 'hp', x: 0, y: PH, z: 4.6 }, { id: pid++, type: 'ammo', x: 0, y: PH, z: -4.6 }, { id: pid++, type: 'ammo', x: 4.8, y: PH, z: 0 }, { id: pid++, type: 'hp', x: -4.8, y: PH, z: 0 });
    if (layout !== 'maze') spawns.push({ x: 5.5, y: PH, z: 5.5, yaw: 0.8 }, { x: -5.5, y: PH, z: -5.5, yaw: 3.9 });

    const wd = new World(boxes, spawns, pickups, th, themeId, seed); wd.layout = layout; return wd;
  }

  class World {
    constructor(boxes, spawns, pickups, theme, themeId, seed) {
      this.boxes = boxes; this.spawns = spawns; this.pickups = pickups; this.theme = theme; this.themeId = themeId; this.seed = seed; this.A = A;
      const cb = boxes.filter(b => b.solid); this.cb = cb; const n = cb.length;
      const d = this.d = new Float32Array(n * 6);
      cb.forEach((b, i) => { d[i * 6] = b.x0; d[i * 6 + 1] = b.y0; d[i * 6 + 2] = b.z0; d[i * 6 + 3] = b.x1; d[i * 6 + 4] = b.y1; d[i * 6 + 5] = b.z1; });
      this.n = n; this.nrm = [0, 0, 0];
      this._buildNav();
    }
    overlap(x, y, z, r, h, out) {
      const d = this.d, n = this.n; let hit = false, top = -1e9, bot = 1e9;
      const x0 = x - r, x1 = x + r, z0 = z - r, z1 = z + r, y1 = y + h;
      for (let i = 0, j = 0; i < n; i++, j += 6) {
        if (x1 > d[j] && x0 < d[j + 3] && y1 > d[j + 1] && y < d[j + 4] && z1 > d[j + 2] && z0 < d[j + 5]) {
          hit = true; if (d[j + 4] > top) top = d[j + 4]; if (d[j + 1] < bot) bot = d[j + 1];
        }
      }
      if (out) { out.top = top; out.bot = bot; }
      return hit;
    }
    ray(ox, oy, oz, dx, dy, dz, maxT) {
      const d = this.d, n = this.n; let best = maxT, nx = 0, ny = 0, nz = 0, found = false;
      const ix = Math.abs(dx) > 1e-9 ? 1 / dx : 1e9, iy = Math.abs(dy) > 1e-9 ? 1 / dy : 1e9, iz = Math.abs(dz) > 1e-9 ? 1 / dz : 1e9;
      for (let i = 0, j = 0; i < n; i++, j += 6) {
        let t0 = 0, t1 = best, ax = -1, sg = 0, ok = true;
        let a = (d[j] - ox) * ix, b = (d[j + 3] - ox) * ix, s = -1; if (a > b) { const t = a; a = b; b = t; s = 1; }
        if (Math.abs(dx) <= 1e-9) { if (ox < d[j] || ox > d[j + 3]) continue; } else { if (a > t0) { t0 = a; ax = 0; sg = s; } if (b < t1) t1 = b; if (t0 > t1) continue; }
        a = (d[j + 1] - oy) * iy; b = (d[j + 4] - oy) * iy; s = -1; if (a > b) { const t = a; a = b; b = t; s = 1; }
        if (Math.abs(dy) <= 1e-9) { if (oy < d[j + 1] || oy > d[j + 4]) continue; } else { if (a > t0) { t0 = a; ax = 1; sg = s; } if (b < t1) t1 = b; if (t0 > t1) continue; }
        a = (d[j + 2] - oz) * iz; b = (d[j + 5] - oz) * iz; s = -1; if (a > b) { const t = a; a = b; b = t; s = 1; }
        if (Math.abs(dz) <= 1e-9) { if (oz < d[j + 2] || oz > d[j + 5]) continue; } else { if (a > t0) { t0 = a; ax = 2; sg = s; } if (b < t1) t1 = b; if (t0 > t1) continue; }
        if (ok && t1 >= 0 && t0 < best && t0 >= 0) { best = t0; found = true; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; }
      }
      if (!found) return -1; this.nrm[0] = nx; this.nrm[1] = ny; this.nrm[2] = nz; return best;
    }
    los(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); if (l < 0.01) return true;
      return this.ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05) < 0;
    }
    randomSpawn(rnd, avoid) {
      let best = null, bd = -1; const n = this.spawns.length;
      for (let i = 0; i < Math.min(8, n); i++) {
        const s = this.spawns[Math.floor(rnd() * n)]; let md = 1e9;
        if (avoid) for (const a of avoid) { const b = a.body || a; md = Math.min(md, Math.hypot(b.x - s.x, b.z - s.z)); }
        if (md > bd) { bd = md; best = s; }
      }
      return best || this.spawns[0];
    }

    _buildNav() {
      const N = A * 2, K = 4, R = 0.4; this.N = N; this.K = K;
      const hs = this.navH = new Float32Array(N * N * K).fill(-99), cnt = this.navC = new Uint8Array(N * N);
      const d = this.d, n = this.n, tmp = [];
      for (let cz = 0; cz < N; cz++) for (let cx = 0; cx < N; cx++) {
        const x = -A + cx + 0.5, z = -A + cz + 0.5, x0 = x - R, x1 = x + R, z0 = z - R, z1 = z + R; tmp.length = 0;
        const ov = [];
        for (let i = 0, j = 0; i < n; i++, j += 6) if (x1 > d[j] && x0 < d[j + 3] && z1 > d[j + 2] && z0 < d[j + 5]) ov.push(j);
        const cands = [];
        for (const j of ov) { const top = d[j + 4]; if (top >= 0 && top <= 6.5 && cands.indexOf(top) < 0) cands.push(top); }
        cands.sort((a, b) => a - b); let c = 0;
        for (const h of cands) {
          let ok = true; for (const j of ov) { if (d[j + 1] < h + 1.75 && d[j + 4] > h + 0.12) { ok = false; break; } }
          if (ok && c < K) hs[(cz * N + cx) * K + (c++)] = h;
        }
        cnt[cz * N + cx] = c;
      }
      this._g = new Float32Array(N * N * K); this._par = new Int32Array(N * N * K); this._stamp = new Uint32Array(N * N * K); this._st = 0; this._closed = new Uint32Array(N * N * K);
      this._heap = [];
    }
    nodeAt(x, y, z) {
      const N = this.N, K = this.K, cx = Math.floor(x + A), cz = Math.floor(z + A);
      let best = -1, bd = 1e9;
      for (let ddz = -1; ddz <= 1; ddz++) for (let ddx = -1; ddx <= 1; ddx++) {
        const X = cx + ddx, Z = cz + ddz; if (X < 0 || Z < 0 || X >= N || Z >= N) continue;
        const c = this.navC[Z * N + X];
        for (let k = 0; k < c; k++) {
          const h = this.navH[(Z * N + X) * K + k], dd = Math.abs(h - y) * 2 + Math.hypot(X + 0.5 - A - x, Z + 0.5 - A - z) * (ddx || ddz ? 1.5 : 1);
          if (dd < bd) { bd = dd; best = (Z * N + X) * K + k; }
        }
      }
      return best;
    }
    findPath(sx, sy, sz, gx, gy, gz) {
      const N = this.N, K = this.K, s = this.nodeAt(sx, sy, sz), g = this.nodeAt(gx, gy, gz); if (s < 0 || g < 0) return null;
      if (s === g) return [{ x: gx, y: gy, z: gz }];
      const st = ++this._st, G = this._g, P = this._par, S = this._stamp, C = this._closed, heap = this._heap; heap.length = 0;
      const gc = (g / K) | 0, gX = gc % N, gZ = (gc / N) | 0, gh = this.navH[g];
      const hf = (cell, h) => { const X = cell % N, Z = (cell / N) | 0, dx = Math.abs(X - gX), dz = Math.abs(Z - gZ); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) + Math.abs(h - gh) * 0.3; };
      const push = (node, f) => { heap.push([f, node]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; const t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } } return top; };
      G[s] = 0; S[s] = st; P[s] = -1; push(s, hf((s / K) | 0, this.navH[s]));
      let iter = 0, found = false;
      while (heap.length && iter++ < 9000) {
        const cur = pop()[1]; if (C[cur] === st) continue; C[cur] = st;
        if (cur === g) { found = true; break; }
        const cell = (cur / K) | 0, cX = cell % N, cZ = (cell / N) | 0, h1 = this.navH[cur];
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue; const X = cX + dx, Z = cZ + dz; if (X < 0 || Z < 0 || X >= N || Z >= N) continue;
          const nc = Z * N + X, c = this.navC[nc];
          for (let k = 0; k < c; k++) {
            const h2 = this.navH[nc * K + k], dh = h2 - h1; if (dh > 0.6 || dh < -3.6) continue;
            if (dx && dz) {
              if (!this._pass(cX + dx, cZ, h1, h2) || !this._pass(cX, cZ + dz, h1, h2)) continue;
            }
            const node = nc * K + k, ng = G[cur] + (dx && dz ? 1.414 : 1) + (dh < -0.7 ? -dh * 1.5 : 0) + (dh > 0.1 ? 0.3 : 0);
            if (S[node] !== st || ng < G[node]) { S[node] = st; G[node] = ng; P[node] = cur; push(node, ng + hf(nc, h2)); }
          }
        }
      }
      if (!found) return null;
      const out = []; let c = g; while (c !== -1 && c !== s) { const cell = (c / K) | 0; out.push({ x: -A + (cell % N) + 0.5, y: this.navH[c], z: -A + ((cell / N) | 0) + 0.5 }); c = P[c]; }
      out.reverse(); if (out.length) { out[out.length - 1].x = gx; out[out.length - 1].z = gz; } return out;
    }
    _pass(X, Z, h1, h2) { const N = this.N, K = this.K; if (X < 0 || Z < 0 || X >= N || Z >= N) return false; const c = this.navC[Z * N + X]; for (let k = 0; k < c; k++) { const h = this.navH[(Z * N + X) * K + k]; if (Math.abs(h - h1) <= 0.6 || Math.abs(h - h2) <= 0.6) return true; } return false; }
    randomNavPoint(rnd) {
      const N = this.N, K = this.K;
      for (let i = 0; i < 40; i++) { const cx = Math.floor(rnd() * N), cz = Math.floor(rnd() * N), c = this.navC[cz * N + cx]; if (c) { const k = Math.floor(rnd() * c); return { x: -A + cx + 0.5, y: this.navH[(cz * N + cx) * K + k], z: -A + cz + 0.5 }; } }
      return { x: 0, y: 0, z: 0 };
    }
  }
  VK.Map = { build, A, THEMES };
})();
