'use strict';
(() => {
const { T, scene, std, mesh } = V, cache = {}, geo = (k, f) => cache[k] || (cache[k] = f());
const ball = (r = 1) => geo('s' + r, () => new T.SphereGeometry(r, 16, 12));
const tube = (a, b, h) => geo(['t', a, b, h].join(), () => new T.CylinderGeometry(a, b, h, 12));
const part = (g, m, p, x, y, z, sx = 1, sy = 1, sz = 1, shadow = true) => { const o = mesh(g, m, x, y, z, p); o.scale.set(sx, sy, sz); o.castShadow = shadow; return o; };
function loft(list, n) {
  const N = 24, pos = [], idx = [], pw = (v, w) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n) * w;
  list.forEach(([z, w, b, t]) => { for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pos.push(pw(Math.cos(a), w), (b + t) / 2 + pw(Math.sin(a), (t - b) / 2), z); } });
  for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
V.makeCar = color => {
  const g = new T.Group(), paint = g.paint = std(color, .16, .65, { envMapIntensity: 1 }), glass = std(0x172438, .04, .9, { envMapIntensity: 1.2 }), black = std(0x101014, .75), chrome = std(0xd5dae2, .18, 1);
  part(geo('body', () => loft([[-2.4, .05, .7, .8], [-2.35, .75, .52, .98], [-2, .98, .38, 1.1], [-1.2, 1.03, .36, 1.13], [0, .99, .36, 1.06], [1.1, 1.02, .36, 1.02], [2, .93, .4, .9], [2.4, .7, .48, .76], [2.48, .05, .6, .66]], 3.6)), paint, g, 0, 0, 0);
  part(geo('glass', () => loft([[-1.55, .05, 1.02, 1.08], [-1.15, .74, 1, 1.47], [-.55, .79, 1, 1.68], [.15, .78, 1, 1.63], [.75, .76, .98, 1.3], [1.08, .05, .98, 1.03]], 3)), glass, g, 0, 0, 0);
  part(geo('roof', () => loft([[-1.02, .05, 1.5, 1.52], [-.8, .62, 1.5, 1.63], [-.2, .68, 1.57, 1.695], [.25, .6, 1.52, 1.64], [.42, .05, 1.53, 1.55]], 2.8)), paint, g, 0, 0, 0);
  for (const s of [-1, 1]) {
    part(ball(), paint, g, s * 1.04, 1.18, .72, .13, .09, .17);
    part(ball(), new T.MeshBasicMaterial({ color: new T.Color(4, 3.6, 2.6) }), g, s * .58, .76, 2.34, .22, .09, .09, false);
    part(ball(), new T.MeshBasicMaterial({ color: new T.Color(2.6, .08, .06) }), g, s * .6, .88, -2.34, .27, .07, .07, false);
  }
  part(ball(), black, g, 0, .6, 2.36, .55, .12, .12); part(ball(), black, g, 0, .5, 0, .96, .14, 2.2);
  g.children.forEach(o => o.position.y -= .07);
  g.wheels = [];
  for (const [x, z] of [[-.93, 1.45], [.93, 1.45], [-.93, -1.45], [.93, -1.45]]) {
    const w = new T.Group(), spin = new T.Group(), s = Math.sign(x); w.position.set(x, .46, z);
    part(geo('tire', () => new T.TorusGeometry(.33, .14, 12, 28).rotateY(Math.PI / 2)), black, spin, 0, 0, 0);
    part(tube(.29, .29, .16), chrome, spin, s * .02, 0, 0).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; part(ball(), black, spin, s * .11, Math.sin(a) * .16, Math.cos(a) * .16, .02, .065, .065, false); }
    part(ball(), chrome, spin, s * .11, 0, 0, .05, .08, .08, false);
    part(geo('arch', () => new T.TorusGeometry(.53, .07, 8, 20, Math.PI).rotateY(Math.PI / 2)), black, g, s * .99, .46, z);
    w.add(spin); g.add(w); g.wheels.push({ w, spin, front: z > 0 });
  }
  scene.add(g); return g;
};
V.makePerson = shirt => {
  const g = new T.Group(), skin = std(0xb98a5c, .75, 0, { envMapIntensity: .1 }), top = std(shirt, .85), jeans = std(0x2c3a5c, .9), shoe = std(0x1b1b20, .5), ink = std(0x14100e, .4), hair = g.hair = std(0x2a1a10, .7);
  const torso = geo('torso', () => new T.LatheGeometry([[0, 0], [.21, 0], [.2, .18], [.25, .42], [.3, .58], [.26, .7], [.09, .76], [0, .77]].map(p => new T.Vector2(p[0], p[1])), 18));
  part(torso, top, g, 0, .93, 0, 1, 1, .66); part(ball(), jeans, g, 0, .95, 0, .22, .13, .15);
  part(tube(.075, .085, .14), skin, g, 0, 1.73, 0);
  part(ball(), skin, g, 0, 1.96, 0, .2, .235, .21);
  part(geo('hair', () => new T.SphereGeometry(1, 18, 10, 0, 6.3, 0, 1.45)), hair, g, 0, 1.99, -.015, .22, .235, .232).rotation.x = -.3;
  for (const s of [-1, 1]) {
    part(ball(), std(0xf4efe8, .3), g, s * .072, 1.985, .19, .035, .022, .018, false);
    part(ball(), ink, g, s * .07, 1.985, .207, .016, .017, .01, false);
    part(ball(), hair, g, s * .075, 2.035, .198, .05, .011, .014, false);
    part(ball(), skin, g, s * .2, 1.95, 0, .025, .055, .04, false);
  }
  part(ball(), skin, g, 0, 1.94, .208, .027, .045, .035, false);
  g.mouth = part(ball(), std(0x6e2a2a, .5), g, 0, 1.865, .188, .05, .011, .02, false);
  const limb = (x, y, len, r, m1, m2, end) => {
    const a = new T.Group(), b = new T.Group(); a.position.set(x, y, 0); b.position.y = -len / 2;
    part(ball(), m1, a, 0, 0, 0, r, r, r); part(tube(r, r * .8, len / 2), m1, a, 0, -len / 4, 0);
    part(ball(), m2, b, 0, 0, 0, r * .8, r * .8, r * .8); part(tube(r * .8, r * .6, len / 2), m2, b, 0, -len / 4, 0);
    if (end) part(ball(), shoe, b, 0, -len / 2, .05, .09, .065, .16); else part(ball(), skin, b, 0, -len / 2 - .03, 0, .055, .08, .045);
    a.add(b); g.add(a); return [a, b];
  };
  const limbs = g.limbs = [limb(-.12, .93, .9, .105, jeans, jeans, true), limb(.12, .93, .9, .105, jeans, jeans, true), limb(-.33, 1.55, .76, .08, top, skin), limb(.33, 1.55, .76, .08, top, skin)];
  g.walk = (p, amp) => limbs.forEach(([a, b], i) => { const s = Math.sin(p + (i === 1 || i === 2 ? Math.PI : 0)) * amp; a.rotation.x = s; a.rotation.z = i < 2 ? 0 : (i === 2 ? -.08 : .08); b.rotation.x = i < 2 ? Math.max(0, -s) : -.15 - Math.abs(s) * .6; });
  g.walk(0, 0); scene.add(g); return g;
};
})();
