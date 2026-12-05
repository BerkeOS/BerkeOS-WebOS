(function () {
  'use strict';
  const VK = window.VK = window.VK || {};
  VK.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  VK.lerp = (a, b, t) => a + (b - a) * t;
  VK.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  };
  VK.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  const M = VK.M = {
    ident: o => { o.fill(0); o[0] = o[5] = o[10] = o[15] = 1; return o; },
    copy: (o, a) => { for (let i = 0; i < 16; i++) o[i] = a[i]; return o; },
    persp: (o, fov, asp, n, f) => {
      const t = 1 / Math.tan(fov / 2); o.fill(0);
      o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
    },
    ortho: (o, l, r, b, t, n, f) => {
      o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
      o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o;
    },
    mul: (o, a, b) => {
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    },
    view: (o, px, py, pz, yaw, pitch, roll) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const fx = -sy * cp, fy = sp, fz = -cy * cp;
      let rx = cy, ry = 0, rz = -sy;
      let ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
      if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const nrx = rx * c + ux * s, nry = ry * c + uy * s, nrz = rz * c + uz * s; ux = ux * c - rx * s; uy = uy * c - ry * s; uz = uz * c - rz * s; rx = nrx; ry = nry; rz = nrz; }
      o[0] = rx; o[4] = ry; o[8] = rz; o[12] = -(rx * px + ry * py + rz * pz);
      o[1] = ux; o[5] = uy; o[9] = uz; o[13] = -(ux * px + uy * py + uz * pz);
      o[2] = -fx; o[6] = -fy; o[10] = -fz; o[14] = fx * px + fy * py + fz * pz;
      o[3] = o[7] = o[11] = 0; o[15] = 1; return o;
    },
    camToWorld: (o, px, py, pz, yaw, pitch, roll) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const fx = -sy * cp, fy = sp, fz = -cy * cp;
      let rx = cy, ry = 0, rz = -sy;
      let ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
      if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const nrx = rx * c + ux * s, nry = ry * c + uy * s, nrz = rz * c + uz * s; ux = ux * c - rx * s; uy = uy * c - ry * s; uz = uz * c - rz * s; rx = nrx; ry = nry; rz = nrz; }
      o[0] = rx; o[1] = ry; o[2] = rz; o[3] = 0; o[4] = ux; o[5] = uy; o[6] = uz; o[7] = 0;
      o[8] = -fx; o[9] = -fy; o[10] = -fz; o[11] = 0; o[12] = px; o[13] = py; o[14] = pz; o[15] = 1; return o;
    },
    translate: (m, x, y, z) => { m[12] += m[0] * x + m[4] * y + m[8] * z; m[13] += m[1] * x + m[5] * y + m[9] * z; m[14] += m[2] * x + m[6] * y + m[10] * z; return m; },
    scale: (m, x, y, z) => { for (let i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } return m; },
    rotX: (m, a) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const a1 = m[4 + i], a2 = m[8 + i]; m[4 + i] = a1 * c + a2 * s; m[8 + i] = a2 * c - a1 * s; } return m; },
    rotY: (m, a) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const a0 = m[i], a2 = m[8 + i]; m[i] = a0 * c - a2 * s; m[8 + i] = a0 * s + a2 * c; } return m; },
    rotZ: (m, a) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const a0 = m[i], a1 = m[4 + i]; m[i] = a0 * c + a1 * s; m[4 + i] = a1 * c - a0 * s; } return m; },
    xform: (out, m, x, y, z) => { out[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; out[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; out[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; return out; }
  };

  const KEY = 'shardfall.settings.v1';
  try { [['vektor.settings.v1', KEY], ['vektor.stats.v1', 'shardfall.stats.v1']].forEach(([o, n]) => { const v = localStorage.getItem(o); if (v !== null && localStorage.getItem(n) === null) localStorage.setItem(n, v); }); } catch (e) {}
  const DEF = { sens: 1.0, fov: 90, quality: 'auto', vol: 0.7, name: '', invert: false, bobbing: true, showFps: false, cull: true, lang: '' };
  VK.settings = Object.assign({}, DEF);
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) Object.assign(VK.settings, s); } catch (e) {}
  VK.saveSettings = function () { try { localStorage.setItem(KEY, JSON.stringify(VK.settings)); } catch (e) {} };
  VK.stats = { kills: 0, deaths: 0, best: 0, games: 0, headshots: 0 };
  try { const s = JSON.parse(localStorage.getItem('shardfall.stats.v1') || 'null'); if (s) Object.assign(VK.stats, s); } catch (e) {}
  VK.saveStats = function () { try { localStorage.setItem('shardfall.stats.v1', JSON.stringify(VK.stats)); } catch (e) {} };
  VK.uid = () => Math.random().toString(36).slice(2, 8);
})();
