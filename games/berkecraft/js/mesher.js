(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const B = BC.B, CS = 16, H = 96;
  const FLOATS = 8;

  function Buf() { this.v = new Float32Array(1 << 17); this.i = new Uint32Array(1 << 16); this.nv = 0; this.ni = 0; }
  Buf.prototype.reset = function () { this.nv = 0; this.ni = 0; };
  Buf.prototype.vert = function (x, y, z, u, v, sh, sky, em) {
    if ((this.nv + 1) * FLOATS > this.v.length) { const n = new Float32Array(this.v.length * 2); n.set(this.v); this.v = n; }
    const o = this.nv * FLOATS, a = this.v;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = u; a[o + 4] = v; a[o + 5] = sh; a[o + 6] = sky; a[o + 7] = em;
    return this.nv++;
  };
  Buf.prototype.tri = function (a, b, c) {
    if (this.ni + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; }
    this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = c;
  };
  Buf.prototype.out = function () { return { v: this.v.slice(0, this.nv * FLOATS), i: this.i.slice(0, this.ni), n: this.ni }; };

  const bo = new Buf(), bw = new Buf();

  const FACES = [
    { n: [1, 0, 0], a: 0, ta: 2, tb: 1, sh: 0.74 },
    { n: [-1, 0, 0], a: 0, ta: 2, tb: 1, sh: 0.74 },
    { n: [0, 1, 0], a: 1, ta: 0, tb: 2, sh: 1.0 },
    { n: [0, -1, 0], a: 1, ta: 0, tb: 2, sh: 0.5 },
    { n: [0, 0, 1], a: 2, ta: 0, tb: 1, sh: 0.88 },
    { n: [0, 0, -1], a: 2, ta: 0, tb: 1, sh: 0.88 }
  ];
  const AO = [0.52, 0.7, 0.86, 1.0];
  const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const SKY_DARK = 0.34;

  function texU(f, px, pz) {
    switch (f) { case 0: return 1 - pz; case 1: return pz; case 4: return px; case 5: return 1 - px; default: return px; }
  }

  const occ = new Uint8Array(9), sky = new Float32Array(9);
  const lampList = [];

  BC.Mesher = {
    FLOATS: FLOATS,
    build: function (world, chunk) {
      bo.reset(); bw.reset();
      const blocks = chunk.blocks, DEFS = BC.DEFS, cx = chunk.cx, cz = chunk.cz;
      const x0 = cx * CS, z0 = cz * CS;
      const nb = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) nb.push(world.chunks.get(world.key(cx + dx, cz + dz)));
      const chunkAt = (x, z) => nb[(((z >> 4) - cz + 1) * 3) + ((x >> 4) - cx + 1)];
      lampList.length = 0;
      for (let k = 0; k < 9; k++) {
        const c = nb[k]; if (!c || !c.lamps.length) continue;
        for (let q = 0; q < c.lamps.length; q++) { const idx = c.lamps[q]; lampList.push(c.cx * CS + (idx & 15) + 0.5, ((idx >> 8) | 0) + 0.5, c.cz * CS + ((idx >> 4) & 15) + 0.5); }
      }
      const hasLamps = lampList.length > 0;
      const lampAt = (x, y, z) => {
        let m = 0;
        for (let q = 0; q < lampList.length; q += 3) {
          const dx = lampList[q] - x, dy = lampList[q + 1] - y, dz = lampList[q + 2] - z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 56) { const l = 1 - Math.sqrt(d2) / 7.5; if (l > m) m = l; }
        }
        return m;
      };
      const peekB = (x, y, z) => {
        if (y < 0) return B.BEDROCK; if (y >= H) return 0;
        const c = chunkAt(x, z); if (!c) return -1;
        return c.blocks[(y * CS + (z & 15)) * CS + (x & 15)];
      };
      const skyAt = (x, y, z) => {
        const c = chunkAt(x, z); if (!c) return 1;
        return y >= c.heights[(z & 15) * CS + (x & 15)] ? 1 : SKY_DARK;
      };
      const vec = [0, 0, 0];

      for (let y = 0; y < H; y++) {
        for (let lz = 0; lz < CS; lz++) {
          for (let lx = 0; lx < CS; lx++) {
            const id = blocks[(y * CS + lz) * CS + lx];
            if (!id) continue;
            const d = DEFS[id], wx = x0 + lx, wz = z0 + lz;

            if (d.cross) {
              const uv = BC.tileUV(d.tiles[4]), s = skyAt(wx, y, wz);
              const em = hasLamps ? lampAt(wx + 0.5, y + 0.5, wz + 0.5) : 0;
              const q = (ax, az, bx, bz) => {
                const i0 = bo.vert(wx + ax, y, wz + az, uv[0], uv[3], 0.95, s, em);
                const i1 = bo.vert(wx + bx, y, wz + bz, uv[2], uv[3], 0.95, s, em);
                const i2 = bo.vert(wx + bx, y + 1, wz + bz, uv[2], uv[1], 1, s, em);
                const i3 = bo.vert(wx + ax, y + 1, wz + az, uv[0], uv[1], 1, s, em);
                bo.tri(i0, i1, i2); bo.tri(i0, i2, i3);
              };
              q(0.12, 0.12, 0.88, 0.88); q(0.88, 0.12, 0.12, 0.88);
              continue;
            }

            const out = d.alpha === 2 ? bw : bo;
            for (let f = 0; f < 6; f++) {
              const F = FACES[f], nx = F.n[0], ny = F.n[1], nz = F.n[2];
              const nid = peekB(wx + nx, y + ny, wz + nz);
              if (nid < 0) continue;
              if (nid > 0) { const nd = DEFS[nid]; if (nd.opaque || nid === id) continue; }
              const uv = BC.tileUV(d.tiles[f]);

              const ox = wx + nx, oy = y + ny, oz = wz + nz;
              const ta = F.ta, tb = F.tb;
              for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
                const sx = ox + (ta === 0 ? du : 0) + (tb === 0 ? dv : 0);
                const sy = oy + (ta === 1 ? du : 0) + (tb === 1 ? dv : 0);
                const sz = oz + (ta === 2 ? du : 0) + (tb === 2 ? dv : 0);
                const k = (dv + 1) * 3 + du + 1;
                const bid = peekB(sx, sy, sz);
                occ[k] = (bid > 0 && DEFS[bid].opaque) ? 1 : 0;
                sky[k] = skyAt(sx, sy, sz);
              }
              const ao = [0, 0, 0, 0], sk = [0, 0, 0, 0], idx = [0, 0, 0, 0];
              const base = F.n[F.a] > 0 ? 1 : 0;
              for (let c = 0; c < 4; c++) {
                const i = CORNERS[c][0], j = CORNERS[c][1], du = i ? 1 : -1, dv = j ? 1 : -1;
                const s1 = occ[(1) * 3 + du + 1], s2 = occ[(dv + 1) * 3 + 1], cc = occ[(dv + 1) * 3 + du + 1];
                ao[c] = (s1 && s2) ? 0 : 3 - (s1 + s2 + cc);
                let sum = sky[4], cnt = 1;
                if (!s1) { sum += sky[3 + du + 1]; cnt++; }
                if (!s2) { sum += sky[(dv + 1) * 3 + 1]; cnt++; }
                if (!cc && !(s1 && s2)) { sum += sky[(dv + 1) * 3 + du + 1]; cnt++; }
                sk[c] = sum / cnt;
              }
              const lowerWater = d.alpha === 2 && peekB(wx, y + 1, wz) !== B.WATER;
              for (let c = 0; c < 4; c++) {
                vec[F.a] = base; vec[ta] = CORNERS[c][0]; vec[tb] = CORNERS[c][1];
                let px = vec[0], py = vec[1], pz = vec[2];
                if (lowerWater && py === 1) py = 0.88;
                let em = d.emit ? 1 : 0;
                if (hasLamps && !em) em = lampAt(wx + px, y + py, wz + pz) * 0.95;
                const u = texU(f, px, pz), vv = (f === 2 || f === 3) ? pz : 1 - py;
                idx[c] = out.vert(wx + px, y + py, wz + pz, uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * vv, F.sh * AO[ao[c]], sk[c], em);
              }
              if (ao[0] + ao[2] > ao[1] + ao[3]) { out.tri(idx[0], idx[1], idx[2]); out.tri(idx[0], idx[2], idx[3]); }
              else { out.tri(idx[1], idx[2], idx[3]); out.tri(idx[1], idx[3], idx[0]); }
            }
          }
        }
      }
      return { o: bo.out(), w: bw.out() };
    },

    pushCube: function (buf, cx, cy, cz, hs, def, rotY, bright, sky, tileOverride) {
      const cs = Math.cos(rotY), sn = Math.sin(rotY), vec = [0, 0, 0];
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], uv = BC.tileUV(tileOverride != null ? tileOverride : def.tiles[f]), base = F.n[F.a] > 0 ? 1 : 0, idx = [0, 0, 0, 0];
        for (let c = 0; c < 4; c++) {
          vec[F.a] = base; vec[F.ta] = CORNERS[c][0]; vec[F.tb] = CORNERS[c][1];
          const px = vec[0], py = vec[1], pz = vec[2];
          const lx = (px - 0.5) * 2 * hs, lz = (pz - 0.5) * 2 * hs;
          const u = texU(f, px, pz), vv = (f === 2 || f === 3) ? pz : 1 - py;
          idx[c] = buf.vert(cx + lx * cs - lz * sn, cy + (py - 0.5) * 2 * hs, cz + lx * sn + lz * cs,
            uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * vv, F.sh * bright, sky, 0);
        }
        buf.tri(idx[0], idx[1], idx[2]); buf.tri(idx[0], idx[2], idx[3]);
      }
    },
    Buf: Buf
  };
})();
