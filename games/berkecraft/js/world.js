(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const B = BC.B;

  const CS = 16, H = 96, SEA = 26;
  BC.CS = CS; BC.H = H; BC.SEA = SEA;

  function Noise(seed) {
    const r = BC.mulberry32(seed >>> 0), p = new Uint8Array(512), a = [];
    for (let i = 0; i < 256; i++) a[i] = i;
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = a[i & 255];
    this.p = p;
  }
  const G2 = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  Noise.prototype.n2 = function (x, y) {
    const p = this.p, xi = Math.floor(x), yi = Math.floor(y), X = xi & 255, Y = yi & 255;
    const xf = x - xi, yf = y - yi, u = fade(xf), v = fade(yf);
    const g = (h, dx, dy) => { const q = G2[h & 7]; return q[0] * dx + q[1] * dy; };
    const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
    const x1 = g(aa, xf, yf) + u * (g(ba, xf - 1, yf) - g(aa, xf, yf));
    const x2 = g(ab, xf, yf - 1) + u * (g(bb, xf - 1, yf - 1) - g(ab, xf, yf - 1));
    return (x1 + v * (x2 - x1)) * 1.1;
  };
  const G3 = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]];
  Noise.prototype.n3 = function (x, y, z) {
    const p = this.p, xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const X = xi & 255, Y = yi & 255, Z = zi & 255, xf = x - xi, yf = y - yi, zf = z - zi;
    const u = fade(xf), v = fade(yf), w = fade(zf);
    const g = (h, dx, dy, dz) => { const q = G3[h % 12]; return q[0] * dx + q[1] * dy + q[2] * dz; };
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, Bq = p[X + 1] + Y, BA = p[Bq] + Z, BB = p[Bq + 1] + Z;
    const l = (a, b, t) => a + t * (b - a);
    return l(l(l(g(p[AA], xf, yf, zf), g(p[BA], xf - 1, yf, zf), u), l(g(p[AB], xf, yf - 1, zf), g(p[BB], xf - 1, yf - 1, zf), u), v),
      l(l(g(p[AA + 1], xf, yf, zf - 1), g(p[BA + 1], xf - 1, yf, zf - 1), u), l(g(p[AB + 1], xf, yf - 1, zf - 1), g(p[BB + 1], xf - 1, yf - 1, zf - 1), u), v), w);
  };
  function fbm(n, x, z, oct) {
    let s = 0, a = 1, f = 1, tot = 0;
    for (let i = 0; i < oct; i++) { s += n.n2(x * f, z * f) * a; tot += a; a *= 0.5; f *= 2; }
    return s / tot;
  }
  function hash2(x, z, salt) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  BC.hash2 = hash2;

  function seedFrom(str) {
    str = String(str);
    if (/^-?\d+$/.test(str)) return parseInt(str, 10) | 0;
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return h | 0;
  }
  BC.seedFrom = seedFrom;

  const ckey = (cx, cz) => ((cx & 0xffff) << 16) | (cz & 0xffff);

  function World(seed, type) {
    this.seed = seed | 0;
    this.type = type || 'normal';
    const s = this.seed;
    this.nA = new Noise(s ^ 0x1111); this.nB = new Noise(s ^ 0x2222); this.nM = new Noise(s ^ 0x3333);
    this.nT = new Noise(s ^ 0x4444); this.nW = new Noise(s ^ 0x5555); this.nC1 = new Noise(s ^ 0x6666); this.nC2 = new Noise(s ^ 0x7777); this.nC3 = new Noise(s ^ 0x8888);
    this.chunks = new Map();
    this.edits = new Map();
    this.queue = [];
    this.lastPcx = 1e9; this.lastPcz = 1e9; this.lastRD = -1;
    this.meshQueue = [];
    this.onUnload = null;
  }
  const WP = World.prototype;

  WP.key = ckey;
  WP.getChunk = function (cx, cz) { return this.chunks.get(ckey(cx, cz)); };

  WP.column = function (wx, wz) {
    if (this.type === 'flat') return { h: SEA, biome: 0 };
    const mt = this.type === 'mountain';
    const c = fbm(this.nA, wx * 0.0035, wz * 0.0035, 3);
    const hills = fbm(this.nB, wx * 0.011 + 50, wz * 0.011 + 50, 4);
    const m = fbm(this.nM, wx * 0.0055 + 300, wz * 0.0055 + 300, 3);
    const mountain = smooth(mt ? -0.15 : 0.08, mt ? 0.3 : 0.55, m);
    let h = SEA + 3 + c * 11 + hills * 6 + mountain * ((mt ? 38 : 30) + hills * 14);
    h = Math.max(4, Math.min(H - 8, Math.floor(h)));
    const temp = fbm(this.nT, wx * 0.003 + 900, wz * 0.003 + 900, 2);
    const moist = fbm(this.nW, wx * 0.004 - 700, wz * 0.004 - 700, 2);
    let biome = 0;
    if (h > SEA + 28) biome = 4;
    else if (temp > 0.2 && moist < 0.08) biome = 1;
    else if (temp < -0.26) biome = 2;
    else if (moist > 0.16) biome = 3;
    return { h: h, biome: biome };
  };

  function treeAt(w, wx, wz, col) {
    if (col.h <= SEA + 1) return 0;
    const r = hash2(wx, wz, 4242);
    let p = 0;
    if (col.biome === 3) p = 0.02; else if (col.biome === 0) p = 0.0028; else if (col.biome === 2) p = 0.004; else if (col.biome === 4 && col.h < SEA + 34) p = 0.002;
    if (r >= p) return 0;
    return 4 + ((hash2(wx, wz, 77) * 3) | 0);
  }

  WP.generate = function (cx, cz) {
    const key = ckey(cx, cz);
    if (this.chunks.has(key)) return this.chunks.get(key);
    const blocks = new Uint8Array(CS * H * CS);
    const heights = new Uint8Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    const IDX = (x, y, z) => (y * CS + z) * CS + x;
    const flat = this.type === 'flat';

    const M = CS + 4, cols = new Array(M * M);
    for (let dz = 0; dz < M; dz++) for (let dx = 0; dx < M; dx++) cols[dz * M + dx] = this.column(x0 + dx - 2, z0 + dz - 2);

    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const wx = x0 + lx, wz = z0 + lz;
      const col = cols[(lz + 2) * M + lx + 2], h = col.h, biome = col.biome;
      let top = B.GRASS, fill = B.DIRT, fillDepth = 3;
      const beach = h <= SEA + 1 && h >= SEA - 4;
      if (biome === 1) { top = B.SAND; fill = B.SAND; fillDepth = 4; }
      else if (biome === 2) top = B.SNOW;
      else if (biome === 4) { top = h > SEA + 38 ? B.SNOW : B.STONE; fill = B.STONE; fillDepth = 3; }
      if (beach && biome !== 4 && !flat) { top = B.SAND; fill = B.SAND; fillDepth = 3; }
      if (h < SEA - 1 && !flat) { top = (hash2(wx >> 2, wz >> 2, 9) < 0.35) ? B.GRAVEL : B.SAND; fill = B.DIRT; }

      blocks[IDX(lx, 0, lz)] = B.BEDROCK;
      if (hash2(wx, wz, 5) < 0.5) blocks[IDX(lx, 1, lz)] = B.BEDROCK;
      for (let y = 1; y <= h; y++) {
        let id;
        if (y === h) id = top;
        else if (y > h - fillDepth) id = fill;
        else id = (biome === 1 && y > h - 8) ? B.SANDSTONE : B.STONE;
        if (y <= 1 && blocks[IDX(lx, y, lz)]) continue;
        if (!flat && y > 2 && y < h - 1 && id !== B.BEDROCK) {
          const a = this.nC1.n3(wx * 0.045, y * 0.07, wz * 0.045), b = this.nC2.n3(wx * 0.045 + 100, y * 0.07 + 50, wz * 0.045 + 100);
          let carve = Math.abs(a) < 0.055 && Math.abs(b) < 0.055;
          if (!carve && y < 32) carve = this.nC3.n3(wx * 0.022, y * 0.035, wz * 0.022) > 0.6;
          if (carve) id = 0;
        }
        if (id) blocks[IDX(lx, y, lz)] = id;
      }
      for (let y = h + 1; y <= SEA; y++) blocks[IDX(lx, y, lz)] = B.WATER;
    }

    const r = BC.mulberry32(hash2(cx, cz, this.seed) * 4294967296 >>> 0);
    const vein = (id, tries, ymin, ymax, size) => {
      for (let t = 0; t < tries; t++) {
        let x = (r() * CS) | 0, y = ymin + ((r() * (ymax - ymin)) | 0), z = (r() * CS) | 0;
        const n = size - 1 + ((r() * 3) | 0);
        for (let i = 0; i < n; i++) {
          if (x >= 0 && x < CS && z >= 0 && z < CS && y > 1 && y < H) { const k = IDX(x, y, z); if (blocks[k] === B.STONE) blocks[k] = id; }
          x += ((r() * 3) | 0) - 1; y += ((r() * 3) | 0) - 1; z += ((r() * 3) | 0) - 1;
        }
      }
    };
    if (!flat) {
      vein(B.COAL_ORE, 16, 4, 58, 6); vein(B.IRON_ORE, 9, 4, 42, 4); vein(B.GOLD_ORE, 3, 4, 22, 3); vein(B.DIAMOND_ORE, 2, 3, 14, 3);
      vein(B.GRAVEL, 5, 4, 50, 8);
    }

    if (!flat || true) for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const wx = x0 + lx, wz = z0 + lz, col = cols[(lz + 2) * M + lx + 2], h = col.h;
      if (h <= SEA || h >= H - 6) continue;
      const surf = blocks[IDX(lx, h, lz)], rr = hash2(wx, wz, 31);
      if (surf === B.GRASS) {
        const dens = col.biome === 3 ? 0.07 : 0.11;
        if (rr < dens) blocks[IDX(lx, h + 1, lz)] = B.TALLGRASS;
        else if (rr < dens + 0.012) blocks[IDX(lx, h + 1, lz)] = hash2(wx, wz, 32) < 0.5 ? B.ROSE : B.DANDELION;
      } else if (surf === B.SAND && col.biome === 1 && rr < 0.007) {
        const ch = 1 + ((hash2(wx, wz, 33) * 3) | 0);
        for (let i = 1; i <= ch; i++) blocks[IDX(lx, h + i, lz)] = B.CACTUS;
      }
    }

    for (let dz = 0; dz < M; dz++) for (let dx = 0; dx < M; dx++) {
      const col = cols[dz * M + dx], wx = x0 + dx - 2, wz = z0 + dz - 2;
      const th = treeAt(this, wx, wz, col);
      if (!th) continue;
      const lx = wx - x0, lz = wz - z0, base = col.h;
      const put = (x, y, z, id, replaceLeaves) => {
        const ix = x - x0, iz = z - z0;
        if (ix < 0 || ix >= CS || iz < 0 || iz >= CS || y < 0 || y >= H) return;
        const k = IDX(ix, y, iz), cur = blocks[k];
        if (cur === 0 || cur === B.TALLGRASS || cur === B.ROSE || cur === B.DANDELION || (replaceLeaves && cur === B.LEAVES)) blocks[k] = id;
      };
      for (let y = th - 2; y <= th + 1; y++) {
        const rad = y >= th ? 1 : 2;
        for (let ax = -rad; ax <= rad; ax++) for (let az = -rad; az <= rad; az++) {
          if (rad === 2 && Math.abs(ax) === 2 && Math.abs(az) === 2 && hash2(wx + ax, wz + az + y, 91) < 0.55) continue;
          if (y === th + 1 && Math.abs(ax) + Math.abs(az) > 1) continue;
          put(wx + ax, base + y, wz + az, B.LEAVES, false);
        }
      }
      for (let y = 1; y <= th; y++) put(wx, base + y, wz, B.LOG, true);
      void lx; void lz;
    }

    const ed = this.edits.get(key);
    if (ed) ed.forEach((id, idx) => { blocks[idx] = id; });

    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      let y = H - 1;
      for (; y >= 0; y--) { const id = blocks[IDX(x, y, z)]; if (id) { const d = BC.DEFS[id]; if (d.opaque || id === B.LEAVES) break; } }
      heights[z * CS + x] = y + 1;
    }
    const lamps = [];
    for (let i = 0; i < blocks.length; i++) if (blocks[i] === B.LAMP) lamps.push(i);

    const chunk = { cx: cx, cz: cz, key: key, blocks: blocks, heights: heights, lamps: lamps, dirty: true, mesh: null, version: 0 };
    this.chunks.set(key, chunk);
    return chunk;
  };

  WP.getBlock = function (x, y, z) {
    if (y < 0 || y >= H) return 0;
    const ch = this.chunks.get(ckey(x >> 4, z >> 4));
    if (!ch) return 0;
    return ch.blocks[(y * CS + (z & 15)) * CS + (x & 15)];
  };
  WP.isLoaded = function (x, z) { return this.chunks.has(ckey(Math.floor(x) >> 4, Math.floor(z) >> 4)); };
  WP.peek = function (x, y, z) {
    if (y < 0) return B.BEDROCK;
    if (y >= H) return 0;
    const ch = this.chunks.get(ckey(x >> 4, z >> 4));
    if (!ch) return -1;
    return ch.blocks[(y * CS + (z & 15)) * CS + (x & 15)];
  };

  function isBlocker(id) { if (!id) return false; const d = BC.DEFS[id]; return d.opaque || id === B.LEAVES; }

  WP.setBlock = function (x, y, z, id, noRecord) {
    if (y < 0 || y >= H) return false;
    const cx = x >> 4, cz = z >> 4, ch = this.chunks.get(ckey(cx, cz));
    if (!ch) return false;
    const lx = x & 15, lz = z & 15, idx = (y * CS + lz) * CS + lx, old = ch.blocks[idx];
    if (old === id) return false;
    ch.blocks[idx] = id;
    if (!noRecord) {
      let m = this.edits.get(ch.key); if (!m) { m = new Map(); this.edits.set(ch.key, m); }
      m.set(idx, id);
    }
    const hi = lz * CS + lx;
    if (isBlocker(id)) { if (y + 1 > ch.heights[hi]) ch.heights[hi] = y + 1; }
    else if (ch.heights[hi] === y + 1 && isBlocker(old)) {
      let yy = y - 1; for (; yy >= 0; yy--) if (isBlocker(ch.blocks[(yy * CS + lz) * CS + lx])) break;
      ch.heights[hi] = yy + 1;
    }
    if (old === B.LAMP) { const i = ch.lamps.indexOf(idx); if (i >= 0) ch.lamps.splice(i, 1); }
    if (id === B.LAMP) ch.lamps.push(idx);
    const wide = old === B.LAMP || id === B.LAMP;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const near = (dx === 0 || (dx < 0 ? lx <= 1 : lx >= 14)) && (dz === 0 || (dz < 0 ? lz <= 1 : lz >= 14));
      if (!wide && !near) continue;
      if (!wide && dx !== 0 && !(dx < 0 ? lx <= 1 : lx >= 14)) continue;
      const c2 = this.chunks.get(ckey(cx + dx, cz + dz)); if (c2) c2.dirty = true;
    }
    return true;
  };

  WP.ensureAround = function (px, pz, rd) {
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    if (pcx === this.lastPcx && pcz === this.lastPcz && rd === this.lastRD) return;
    this.lastPcx = pcx; this.lastPcz = pcz; this.lastRD = rd;
    const want = [];
    for (let dx = -rd - 1; dx <= rd + 1; dx++) for (let dz = -rd - 1; dz <= rd + 1; dz++) {
      const d = dx * dx + dz * dz;
      const cx = pcx + dx, cz = pcz + dz;
      if (!this.chunks.has(ckey(cx, cz))) want.push([cx, cz, d]);
    }
    want.sort((a, b) => a[2] - b[2]);
    this.queue = want;
    for (const [k, ch] of this.chunks) {
      const dx = ch.cx - pcx, dz = ch.cz - pcz;
      if (Math.abs(dx) > rd + 2 || Math.abs(dz) > rd + 2) { if (this.onUnload) this.onUnload(ch); this.chunks.delete(k); }
    }
  };

  WP.pump = function (budgetMs, px, pz, rd, buildFn, uploadFn) {
    const t0 = performance.now();
    this.ensureAround(px, pz, rd);
    while (this.queue.length && performance.now() - t0 < budgetMs * 0.5) {
      const q = this.queue.shift();
      if (!this.chunks.has(ckey(q[0], q[1]))) this.generate(q[0], q[1]);
    }
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    let best = [];
    for (const ch of this.chunks.values()) {
      if (!ch.dirty) continue;
      const dx = ch.cx - pcx, dz = ch.cz - pcz, d = dx * dx + dz * dz;
      if (d > (rd + 0.5) * (rd + 0.5)) continue;
      best.push([d, ch]);
    }
    if (best.length > 1) best.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < best.length && performance.now() - t0 < budgetMs; i++) {
      const ch = best[i][1];
      let ok = true;
      for (let dx = -1; dx <= 1 && ok; dx++) for (let dz = -1; dz <= 1; dz++) if (!this.chunks.has(ckey(ch.cx + dx, ch.cz + dz))) { ok = false; break; }
      if (!ok) continue;
      uploadFn(ch, buildFn(this, ch));
      ch.dirty = false;
    }
    return this.queue.length;
  };

  WP.pendingCount = function () {
    let n = this.queue.length;
    for (const ch of this.chunks.values()) if (ch.dirty) n++;
    return n;
  };

  WP.raycast = function (ox, oy, oz, dx, dy, dz, maxD) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e30, tdy = dy !== 0 ? Math.abs(1 / dy) : 1e30, tdz = dz !== 0 ? Math.abs(1 / dz) : 1e30;
    let tx = dx !== 0 ? ((dx > 0 ? x + 1 - ox : ox - x) * tdx) : 1e30;
    let ty = dy !== 0 ? ((dy > 0 ? y + 1 - oy : oy - y) * tdy) : 1e30;
    let tz = dz !== 0 ? ((dz > 0 ? z + 1 - oz : oz - z) * tdz) : 1e30;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 64; i++) {
      const id = this.getBlock(x, y, z);
      if (id && id !== B.WATER) return { x: x, y: y, z: z, nx: nx, ny: ny, nz: nz, id: id, dist: t };
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
      else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
      if (t > maxD) return null;
    }
    return null;
  };

  WP.exportEdits = function () {
    const out = {};
    this.edits.forEach((m, k) => { const arr = []; m.forEach((id, idx) => { arr.push(idx, id); }); out[k] = arr; });
    return out;
  };
  WP.importEdits = function (obj) {
    this.edits.clear();
    for (const k in obj) { const m = new Map(), a = obj[k]; for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); this.edits.set(parseInt(k, 10), m); }
  };

  WP.findSpawn = function () {
    for (let r = 0; r < 80; r += 2) {
      for (let a = 0; a < Math.max(1, r * 2); a++) {
        const ang = (a / Math.max(1, r * 2)) * Math.PI * 2, x = Math.round(Math.cos(ang) * r), z = Math.round(Math.sin(ang) * r);
        if (!this.isLoaded(x, z)) continue;
        for (let y = H - 1; y > 0; y--) {
          const id = this.getBlock(x, y, z);
          if (!id || id === B.TALLGRASS || id === B.ROSE || id === B.DANDELION) continue;
          if (id === B.GRASS || id === B.SAND || id === B.SNOW || id === B.DIRT || id === B.STONE) { if (y >= SEA) return [x + 0.5, y + 1, z + 0.5]; }
          break;
        }
      }
    }
    return [0.5, SEA + 20, 0.5];
  };

  BC.World = World;
})();
