(function () {
    'use strict';
    const B = window.B3D = window.B3D || {};
    const T = () => window.THREE;
    const PI = Math.PI;

    B.toSoup = function (g) {
        if (g.index) g = g.toNonIndexed();
        return { p: Float32Array.from(g.attributes.position.array), u: g.attributes.uv ? Float32Array.from(g.attributes.uv.array) : null };
    };
    B.weld = function (p) {
        const m = new Map(), n = p.length / 3, ids = new Int32Array(n), pos = [];
        for (let i = 0; i < n; i++) {
            const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
            const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
            let id = m.get(k);
            if (id === undefined) { id = pos.length / 3; m.set(k, id); pos.push(x, y, z); }
            ids[i] = id;
        }
        return { ids, n: pos.length / 3, pos: Float32Array.from(pos), map: m };
    };
    B.keyOf = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);

    B.normals = function (p, smooth, w) {
        const nt = p.length / 9, out = new Float32Array(p.length), fn = new Float32Array(nt * 3);
        for (let t = 0; t < nt; t++) {
            const o = t * 9;
            const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2];
            const bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
            fn[t * 3] = ay * bz - az * by; fn[t * 3 + 1] = az * bx - ax * bz; fn[t * 3 + 2] = ax * by - ay * bx;
        }
        const ang = smooth === true ? 180 : (+smooth || 0);
        const flat = () => { for (let t = 0; t < nt; t++) { let x = fn[t * 3], y = fn[t * 3 + 1], z = fn[t * 3 + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (let k = 0; k < 3; k++) { out[t * 9 + k * 3] = x; out[t * 9 + k * 3 + 1] = y; out[t * 9 + k * 3 + 2] = z; } } return out; };
        if (ang <= 0) return flat();
        w = w || B.weld(p);
        const cnt = new Int32Array(w.n + 1); for (let i = 0; i < w.ids.length; i++) cnt[w.ids[i] + 1]++; for (let i = 0; i < w.n; i++) cnt[i + 1] += cnt[i];
        const fill = Int32Array.from(cnt), faces = new Int32Array(w.ids.length); for (let i = 0; i < w.ids.length; i++) faces[fill[w.ids[i]]++] = (i / 3) | 0;
        const cosT = Math.cos(ang * Math.PI / 180), fl = new Float32Array(nt);
        for (let t = 0; t < nt; t++) fl[t] = Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1;
        for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
            const id = w.ids[t * 3 + k]; let x = 0, y = 0, z = 0;
            for (let q = cnt[id]; q < cnt[id + 1]; q++) { const f = faces[q]; const d = (fn[t * 3] * fn[f * 3] + fn[t * 3 + 1] * fn[f * 3 + 1] + fn[t * 3 + 2] * fn[f * 3 + 2]) / (fl[t] * fl[f]); if (d >= cosT - 1e-6) { x += fn[f * 3]; y += fn[f * 3 + 1]; z += fn[f * 3 + 2]; } }
            const l = Math.hypot(x, y, z) || 1; const o = t * 9 + k * 3; out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l;
        }
        return out;
    };
    B.autoUV = function (p, scale) {
        scale = scale || 1; const nt = p.length / 9, u = new Float32Array(nt * 6);
        for (let t = 0; t < nt; t++) {
            const o = t * 9;
            const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
            const nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
            for (let k = 0; k < 3; k++) {
                const x = p[o + k * 3], y = p[o + k * 3 + 1], z = p[o + k * 3 + 2];
                let s, v; if (nx >= ny && nx >= nz) { s = z; v = y; } else if (ny >= nz) { s = x; v = z; } else { s = x; v = y; }
                u[t * 6 + k * 2] = s * scale; u[t * 6 + k * 2 + 1] = v * scale;
            }
        }
        return u;
    };
    B.build = function (p, u, smooth, uvScale) {
        const T3 = T(), g = new T3.BufferGeometry();
        g.setAttribute('position', new T3.BufferAttribute(p, 3));
        g.setAttribute('normal', new T3.BufferAttribute(B.normals(p, smooth), 3));
        g.setAttribute('uv', new T3.BufferAttribute(u || B.autoUV(p, uvScale), 2));
        g.computeBoundingBox(); g.computeBoundingSphere();
        return g;
    };
    B.bbox = function (p) {
        const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
        if (!isFinite(mn[0])) return { mn: [0, 0, 0], mx: [0, 0, 0] };
        return { mn, mx };
    };
    B.merge = function (parts) {
        const arr = []; parts.forEach(pt => { const s = B.toSoup(pt.g).p; const v = new (T().Vector3)(); for (let i = 0; i < s.length; i += 3) { v.set(s[i], s[i + 1], s[i + 2]); if (pt.m) v.applyMatrix4(pt.m); arr.push(v.x, v.y, v.z); } });
        return Float32Array.from(arr);
    };

    const h3 = (x, y, z, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 17.31) * 43758.5453; return h - Math.floor(h); };
    const sm = t => t * t * (3 - 2 * t), lr = (a, b, t) => a + (b - a) * t;
    B.noise = function (x, y, z, s) {
        s = s || 0; const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
        const H = (a, b, c) => h3(xi + a, yi + b, zi + c, s);
        return lr(lr(lr(H(0, 0, 0), H(1, 0, 0), u), lr(H(0, 1, 0), H(1, 1, 0), u), v), lr(lr(H(0, 0, 1), H(1, 0, 1), u), lr(H(0, 1, 1), H(1, 1, 1), u), v), w);
    };
    B.fbm = function (x, y, z, s, oct) { let a = .5, f = 1, r = 0; for (let i = 0; i < (oct || 4); i++) { r += a * B.noise(x * f, y * f, z * f, s); a *= .5; f *= 2.03; } return r; };

    const P = (d, mn, mx, st, label) => [d, mn, mx, st, label];
    const lathe = (pts, seg) => new (T().LatheGeometry)(pts.map(q => new (T().Vector2)(q[0], q[1])), seg);
    const shapeExtrude = (shape, depth, bevel) => { const g = new (T().ExtrudeGeometry)(shape, { depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; };
    B.PRIMS = {
        cube: { name: 'Küp', ico: '▣', params: { w: P(1, .01, 50, .1, 'Genişlik'), h: P(1, .01, 50, .1, 'Yükseklik'), d: P(1, .01, 50, .1, 'Derinlik'), seg: P(1, 1, 24, 1, 'Bölme') }, make: q => new (T().BoxGeometry)(q.w, q.h, q.d, q.seg, q.seg, q.seg) },
        sphere: { name: 'Küre (UV)', ico: '●', params: { r: P(.5, .01, 25, .05, 'Yarıçap'), ws: P(32, 3, 96, 1, 'Yatay'), hs: P(16, 2, 64, 1, 'Dikey') }, make: q => new (T().SphereGeometry)(q.r, q.ws, q.hs) },
        icosphere: { name: 'İkosfer', ico: '⬢', params: { r: P(.5, .01, 25, .05, 'Yarıçap'), d: P(2, 0, 5, 1, 'Detay') }, make: q => new (T().IcosahedronGeometry)(q.r, q.d) },
        cylinder: { name: 'Silindir', ico: '▮', params: { r: P(.5, .01, 25, .05, 'Yarıçap'), h: P(1, .01, 50, .1, 'Yükseklik'), seg: P(32, 3, 96, 1, 'Kenar'), hs: P(1, 1, 24, 1, 'Dikey bölme') }, make: q => new (T().CylinderGeometry)(q.r, q.r, q.h, q.seg, q.hs) },
        cone: { name: 'Koni', ico: '▲', params: { r: P(.5, .01, 25, .05, 'Taban'), r2: P(0, 0, 25, .05, 'Uç yarıçapı'), h: P(1, .01, 50, .1, 'Yükseklik'), seg: P(32, 3, 96, 1, 'Kenar') }, make: q => new (T().CylinderGeometry)(q.r2, q.r, q.h, q.seg, 1) },
        torus: { name: 'Halka (Torus)', ico: '◎', params: { r: P(.5, .05, 25, .05, 'Büyük yarıçap'), t: P(.18, .01, 10, .01, 'Kalınlık'), rs: P(16, 3, 64, 1, 'Boru bölme'), ts: P(48, 3, 128, 1, 'Halka bölme') }, make: q => new (T().TorusGeometry)(q.r, q.t, q.rs, q.ts) },
        torusknot: { name: 'Torus düğümü', ico: '➰', params: { r: P(.5, .05, 10, .05, 'Yarıçap'), t: P(.15, .01, 3, .01, 'Kalınlık'), p: P(2, 1, 12, 1, 'P'), q: P(3, 1, 12, 1, 'Q') }, make: q => new (T().TorusKnotGeometry)(q.r, q.t, 128, 12, q.p, q.q) },
        plane: { name: 'Düzlem', ico: '▭', params: { w: P(2, .01, 200, .1, 'Genişlik'), h: P(2, .01, 200, .1, 'Derinlik'), sx: P(1, 1, 128, 1, 'Bölme X'), sy: P(1, 1, 128, 1, 'Bölme Y') }, make: q => { const g = new (T().PlaneGeometry)(q.w, q.h, q.sx, q.sy); g.rotateX(-PI / 2); return g; } },
        circle: { name: 'Daire', ico: '◯', params: { r: P(.5, .01, 50, .05, 'Yarıçap'), seg: P(32, 3, 128, 1, 'Kenar') }, make: q => { const g = new (T().CircleGeometry)(q.r, q.seg); g.rotateX(-PI / 2); return g; } },
        ring: { name: 'Disk / Halka', ico: '◌', params: { r1: P(.3, 0, 50, .05, 'İç'), r2: P(.5, .01, 50, .05, 'Dış'), seg: P(48, 3, 128, 1, 'Kenar') }, make: q => { const g = new (T().RingGeometry)(Math.min(q.r1, q.r2 - .001), q.r2, q.seg); g.rotateX(-PI / 2); return g; } },
        capsule: { name: 'Kapsül', ico: '💊', params: { r: P(.3, .01, 10, .05, 'Yarıçap'), h: P(.8, 0, 20, .1, 'Gövde'), seg: P(24, 4, 64, 1, 'Kenar') }, make: q => { const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI / 2 * i / n; pts.push([Math.cos(a) * q.r, Math.sin(a) * q.r - q.h / 2]); } for (let i = 0; i <= n; i++) { const a = PI / 2 * i / n; pts.push([Math.cos(a) * q.r, Math.sin(a) * q.r + q.h / 2]); } return lathe(pts, q.seg); } },
        pyramid: { name: 'Piramit', ico: '△', params: { r: P(.7, .01, 25, .05, 'Taban'), h: P(1, .01, 50, .1, 'Yükseklik') }, make: q => new (T().ConeGeometry)(q.r, q.h, 4, 1) },
        tetra: { name: 'Dörtyüzlü', ico: '◭', params: { r: P(.6, .01, 25, .05, 'Yarıçap') }, make: q => new (T().TetrahedronGeometry)(q.r) },
        octa: { name: 'Sekizyüzlü', ico: '◆', params: { r: P(.6, .01, 25, .05, 'Yarıçap') }, make: q => new (T().OctahedronGeometry)(q.r) },
        dodeca: { name: 'Onikiyüzlü', ico: '⬠', params: { r: P(.6, .01, 25, .05, 'Yarıçap') }, make: q => new (T().DodecahedronGeometry)(q.r) },
        arc: { name: 'Boru yayı', ico: '⌒', params: { r: P(.8, .05, 25, .05, 'Yay yarıçapı'), t: P(.1, .01, 5, .01, 'Boru'), a: P(180, 10, 360, 5, 'Açı °'), seg: P(24, 3, 64, 1, 'Bölme') }, make: q => new (T().TorusGeometry)(q.r, q.t, 12, q.seg, q.a * PI / 180) },
        helix: { name: 'Sarmal / Yay', ico: '🌀', params: { r: P(.4, .05, 10, .05, 'Yarıçap'), h: P(1.5, .1, 20, .1, 'Yükseklik'), turns: P(4, .5, 30, .5, 'Tur'), t: P(.05, .005, 1, .005, 'Tel kalınlığı') }, make: q => { class C extends (T().Curve) { getPoint(t, o) { const a = t * q.turns * PI * 2; return (o || new (T().Vector3)()).set(Math.cos(a) * q.r, t * q.h - q.h / 2, Math.sin(a) * q.r); } } return new (T().TubeGeometry)(new C(), Math.round(q.turns * 24), q.t, 8, false); } },
        gear: { name: 'Dişli', ico: '⚙', params: { teeth: P(12, 4, 60, 1, 'Diş'), r: P(.5, .05, 10, .05, 'Yarıçap'), th: P(.12, .01, 2, .01, 'Diş boyu'), d: P(.2, .01, 5, .01, 'Kalınlık'), hole: P(.15, 0, 5, .01, 'Delik') }, make: q => { const s = new (T().Shape)(), n = q.teeth; for (let i = 0; i < n; i++) { const a0 = i / n * PI * 2, st = PI * 2 / n; const pts = [[a0, q.r], [a0 + st * .15, q.r + q.th], [a0 + st * .45, q.r + q.th], [a0 + st * .6, q.r]]; pts.forEach((pp, j) => { const x = Math.cos(pp[0]) * pp[1], y = Math.sin(pp[0]) * pp[1]; (i === 0 && j === 0) ? s.moveTo(x, y) : s.lineTo(x, y); }); } if (q.hole > 0) { const h = new (T().Path)(); h.absarc(0, 0, q.hole, 0, PI * 2, true); s.holes.push(h); } const g = shapeExtrude(s, q.d); g.rotateX(-PI / 2); return g; } },
        star: { name: 'Yıldız', ico: '★', params: { n: P(5, 3, 24, 1, 'Köşe'), r1: P(.25, .01, 10, .01, 'İç'), r2: P(.5, .02, 10, .01, 'Dış'), d: P(.15, .01, 5, .01, 'Kalınlık'), bevel: P(.02, 0, .3, .005, 'Pah') }, make: q => { const s = new (T().Shape)(); for (let i = 0; i < q.n * 2; i++) { const a = i / (q.n * 2) * PI * 2 + PI / 2, r = i % 2 ? q.r1 : q.r2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = shapeExtrude(s, q.d, q.bevel); g.rotateX(-PI / 2); g.rotateX(PI / 2); return g; } },
        heart: { name: 'Kalp', ico: '♥', params: { s: P(1, .1, 10, .05, 'Boyut'), d: P(.3, .02, 5, .01, 'Kalınlık') }, make: q => { const s = new (T().Shape)(), k = q.s * .05; s.moveTo(0, -6 * k); s.bezierCurveTo(-3 * k, -3 * k, -10 * k, 0, -10 * k, 5 * k); s.bezierCurveTo(-10 * k, 11 * k, -3 * k, 12 * k, 0, 7 * k); s.bezierCurveTo(3 * k, 12 * k, 10 * k, 11 * k, 10 * k, 5 * k); s.bezierCurveTo(10 * k, 0, 3 * k, -3 * k, 0, -6 * k); return shapeExtrude(s, q.d, .04 * q.s); } },
        stairs: { name: 'Merdiven', ico: '🪜', params: { n: P(8, 2, 60, 1, 'Basamak'), w: P(1.2, .1, 20, .1, 'Genişlik'), sh: P(.2, .02, 2, .01, 'Yükseklik'), sd: P(.3, .05, 3, .01, 'Derinlik') }, make: q => { const parts = []; for (let i = 0; i < q.n; i++) { const g = new (T().BoxGeometry)(q.w, q.sh * (i + 1), q.sd); parts.push({ g, m: new (T().Matrix4)().makeTranslation(0, q.sh * (i + 1) / 2, i * q.sd) }); } const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts), 3)); return g; } },
        spiral: { name: 'Spiral merdiven', ico: '🌪', params: { n: P(16, 3, 80, 1, 'Basamak'), r: P(1, .2, 10, .05, 'Yarıçap'), sh: P(.18, .02, 2, .01, 'Adım yük.') }, make: q => { const parts = []; for (let i = 0; i < q.n; i++) { const g = new (T().BoxGeometry)(q.r, .06, .32); g.translate(q.r / 2, 0, 0); const m = new (T().Matrix4)().makeRotationY(i * .4).setPosition(0, i * q.sh, 0); const m2 = new (T().Matrix4)().makeRotationY(i * .4); m2.setPosition(0, i * q.sh, 0); parts.push({ g, m: m2 }); } parts.push({ g: new (T().CylinderGeometry)(.08, .08, q.n * q.sh + .3, 12), m: new (T().Matrix4)().makeTranslation(0, q.n * q.sh / 2, 0) }); const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts), 3)); return g; } },
        crystal: { name: 'Kristal', ico: '💎', params: { r: P(.3, .02, 10, .02, 'Yarıçap'), h: P(.8, .05, 20, .05, 'Gövde'), tip: P(.4, .02, 10, .02, 'Uç'), n: P(6, 3, 16, 1, 'Yüz') }, make: q => { const pts = [[0, -q.tip - q.h / 2], [q.r, -q.h / 2], [q.r, q.h / 2], [0, q.h / 2 + q.tip]]; return lathe(pts, q.n); } },
        rock: { name: 'Kaya', ico: '🪨', params: { r: P(.5, .05, 20, .05, 'Boyut'), rough: P(.35, 0, 1.5, .01, 'Pürüz'), seed: P(1, 0, 99, 1, 'Seed') }, make: q => { const g = new (T().IcosahedronGeometry)(q.r, 2); const p = g.attributes.position, v = new (T().Vector3)(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = B.fbm(v.x * 3, v.y * 3, v.z * 3, q.seed, 3); v.multiplyScalar(1 + (n - .5) * q.rough * 1.4); p.setXYZ(i, v.x, v.y * .85, v.z); } return g; } },
        terrain: { name: 'Arazi', ico: '⛰', params: { size: P(10, 1, 200, 1, 'Boyut'), seg: P(64, 4, 220, 1, 'Çözünürlük'), h: P(2, 0, 30, .1, 'Yükseklik'), sc: P(.35, .02, 3, .01, 'Ölçek'), seed: P(1, 0, 99, 1, 'Seed') }, make: q => { const g = new (T().PlaneGeometry)(q.size, q.size, q.seg, q.seg); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (B.fbm(p.getX(i) * q.sc, 0, p.getZ(i) * q.sc, q.seed, 5) - .35) * q.h); return g; } },
        tree: { name: 'Ağaç (low-poly)', ico: '🌲', params: { h: P(1.2, .2, 10, .1, 'Gövde'), r: P(.6, .1, 5, .05, 'Taç') }, make: q => { const parts = [{ g: new (T().CylinderGeometry)(.08, .12, q.h, 6), m: new (T().Matrix4)().makeTranslation(0, q.h / 2, 0) }]; for (let i = 0; i < 3; i++) parts.push({ g: new (T().ConeGeometry)(q.r * (1 - i * .25), q.r * 1.2, 7), m: new (T().Matrix4)().makeTranslation(0, q.h + i * q.r * .55, 0) }); const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts), 3)); return g; } },
        tower: { name: 'Kule', ico: '🏰', params: { n: P(5, 1, 30, 1, 'Kat'), w: P(1, .1, 10, .05, 'Taban'), h: P(.5, .05, 3, .05, 'Kat yük.'), taper: P(.85, .3, 1, .01, 'Daralma') }, make: q => { const parts = []; let w = q.w; for (let i = 0; i < q.n; i++) { parts.push({ g: new (T().BoxGeometry)(w, q.h, w), m: new (T().Matrix4)().makeTranslation(0, q.h * i + q.h / 2, 0) }); w *= q.taper; } const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts), 3)); return g; } },
        arrow: { name: 'Ok', ico: '➤', params: { l: P(1, .1, 20, .05, 'Uzunluk'), r: P(.06, .01, 2, .01, 'Kalınlık') }, make: q => { const parts = [{ g: new (T().CylinderGeometry)(q.r, q.r, q.l * .7, 12), m: new (T().Matrix4)().makeTranslation(0, q.l * .35, 0) }, { g: new (T().ConeGeometry)(q.r * 2.4, q.l * .3, 16), m: new (T().Matrix4)().makeTranslation(0, q.l * .85, 0) }]; const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts), 3)); return g; } },
        text: { name: '3D Metin (blok)', ico: '🔤', params: { text: P('BERKE', 0, 0, 0, 'Metin'), size: P(1, .1, 10, .1, 'Boyut'), d: P(.2, .02, 3, .01, 'Kalınlık'), res: P(18, 8, 48, 1, 'Çözünürlük') }, make: q => B.textGeo(q) }
    };
    B.textGeo = function (q) {
        const res = Math.round(q.res), cv = document.createElement('canvas'), cx = cv.getContext('2d');
        const txt = String(q.text || 'A'); cx.font = '900 ' + res + 'px Arial Black,Arial,sans-serif'; const w = Math.max(4, Math.ceil(cx.measureText(txt).width) + 2);
        cv.width = w; cv.height = res + 4; cx.font = '900 ' + res + 'px Arial Black,Arial,sans-serif'; cx.fillStyle = '#fff'; cx.textBaseline = 'top'; cx.fillText(txt, 1, 2);
        const d = cx.getImageData(0, 0, cv.width, cv.height).data, parts = [], k = q.size / res, H = cv.height;
        for (let y = 0; y < H; y++) { let x = 0; while (x < w) { if (d[(y * w + x) * 4 + 3] > 110) { let x2 = x; while (x2 < w && d[(y * w + x2) * 4 + 3] > 110) x2++; const g = new (T().BoxGeometry)((x2 - x) * k, k, q.d); parts.push({ g, m: new (T().Matrix4)().makeTranslation(((x + x2) / 2 - w / 2) * k, (H / 2 - y - .5) * k, 0) }); x = x2; } else x++; } }
        const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().BufferAttribute)(B.merge(parts.length ? parts : [{ g: new (T().BoxGeometry)(.1, .1, .1) }]), 3)); return g;
    };
    B.makePrim = function (type, params) {
        const def = B.PRIMS[type]; const q = {};
        for (const k in def.params) q[k] = params && params[k] !== undefined ? params[k] : def.params[k][0];
        const g = def.make(q); const s = B.toSoup(g); g.dispose();
        return { p: s.p, u: s.u, params: q };
    };

    B.subdivide = function (p) {
        const n = p.length / 9, o = new Float32Array(n * 36); let w = 0;
        const put = (a, b, c) => { for (const v of [a, b, c]) { o[w++] = v[0]; o[w++] = v[1]; o[w++] = v[2]; } };
        for (let t = 0; t < n; t++) {
            const i = t * 9, A = [p[i], p[i + 1], p[i + 2]], Bv = [p[i + 3], p[i + 4], p[i + 5]], C = [p[i + 6], p[i + 7], p[i + 8]];
            const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ab = m(A, Bv), bc = m(Bv, C), ca = m(C, A);
            put(A, ab, ca); put(ab, Bv, bc); put(ca, bc, C); put(ab, bc, ca);
        }
        return o;
    };
    B.subdivideSel = function (p, tris) {
        const n = p.length / 9, out = []; const S = new Set(tris);
        for (let t = 0; t < n; t++) { const sl = p.subarray(t * 9, t * 9 + 9); if (S.has(t)) out.push(...B.subdivide(sl)); else out.push(...sl); }
        return Float32Array.from(out);
    };
    B.smooth = function (p, iters, lam, mu, only) {
        const w = B.weld(p), n = w.n, nb = Array.from({ length: n }, () => new Set());
        for (let t = 0; t < w.ids.length; t += 3) for (let k = 0; k < 3; k++) { const a = w.ids[t + k], b = w.ids[t + (k + 1) % 3]; nb[a].add(b); nb[b].add(a); }
        const ec = new Map(); for (let t = 0; t < w.ids.length; t += 3) for (let k = 0; k < 3; k++) { const a = w.ids[t + k], b = w.ids[t + (k + 1) % 3], key = a < b ? a * 1e7 + b : b * 1e7 + a; ec.set(key, (ec.get(key) || 0) + 1); }
        const fix = new Uint8Array(n); ec.forEach((c, key) => { if (c === 1) { fix[Math.floor(key / 1e7)] = 1; fix[key % 1e7] = 1; } });
        const pos = Float32Array.from(w.pos), tmp = new Float32Array(pos.length);
        for (let it = 0; it < iters * 2; it++) {
            const f = it % 2 ? mu : lam; tmp.set(pos);
            for (let i = 0; i < n; i++) { if (fix[i] || (only && !only.has(i)) || !nb[i].size) continue; let x = 0, y = 0, z = 0; nb[i].forEach(j => { x += pos[j * 3]; y += pos[j * 3 + 1]; z += pos[j * 3 + 2]; }); const c = nb[i].size; tmp[i * 3] += f * (x / c - pos[i * 3]); tmp[i * 3 + 1] += f * (y / c - pos[i * 3 + 1]); tmp[i * 3 + 2] += f * (z / c - pos[i * 3 + 2]); }
            pos.set(tmp);
        }
        const o = new Float32Array(p.length); for (let i = 0; i < w.ids.length; i++) { const id = w.ids[i]; o[i * 3] = pos[id * 3]; o[i * 3 + 1] = pos[id * 3 + 1]; o[i * 3 + 2] = pos[id * 3 + 2]; }
        return o;
    };
    B.extrude = function (p, tris, dist, inset) {
        const w = B.weld(p), S = new Set(tris), nt = p.length / 9, out = Array.from(p), newSel = [];
        const vp = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        const ek = (a, b) => a < b ? a + '_' + b : b + '_' + a, ecount = new Map();
        tris.forEach(t => { for (let k = 0; k < 3; k++) { const a = w.ids[t * 3 + k], b = w.ids[t * 3 + (k + 1) % 3]; ecount.set(ek(a, b), (ecount.get(ek(a, b)) || 0) + 1); } });
        const nrm = [0, 0, 0], cen = [0, 0, 0]; let cn = 0;
        const fnrm = t => { const a = vp(t * 3), b = vp(t * 3 + 1), c = vp(t * 3 + 2); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return n.map(x => x / l); };
        const vn = new Map();
        tris.forEach(t => { const n = fnrm(t); for (let k = 0; k < 3; k++) { const id = w.ids[t * 3 + k]; const e = vn.get(id) || [0, 0, 0, 0]; e[0] += n[0]; e[1] += n[1]; e[2] += n[2]; e[3]++; vn.set(id, e); cen[0] += p[(t * 3 + k) * 3]; cen[1] += p[(t * 3 + k) * 3 + 1]; cen[2] += p[(t * 3 + k) * 3 + 2]; cn++; } });
        cen[0] /= cn; cen[1] /= cn; cen[2] /= cn;
        const off = id => { const e = vn.get(id), l = Math.hypot(e[0], e[1], e[2]) || 1; return [e[0] / l * dist, e[1] / l * dist, e[2] / l * dist]; };
        const move = (x, id) => { const o = off(id); let q = [x[0] + o[0], x[1] + o[1], x[2] + o[2]]; if (inset) q = [q[0] + (cen[0] - q[0]) * inset, q[1] + (cen[1] - q[1]) * inset, q[2] + (cen[2] - q[2]) * inset]; return q; };
        const res = []; for (let t = 0; t < nt; t++) if (!S.has(t)) res.push(...p.subarray(t * 9, t * 9 + 9));
        let base = res.length / 9;
        tris.forEach(t => {
            const ids = [0, 1, 2].map(k => w.ids[t * 3 + k]), pts = [0, 1, 2].map(k => vp(t * 3 + k)), np = pts.map((x, k) => move(x, ids[k]));
            res.push(...np[0], ...np[1], ...np[2]); newSel.push(res.length / 9 - 1);
            for (let k = 0; k < 3; k++) { const a = k, b = (k + 1) % 3; if (ecount.get(ek(ids[a], ids[b])) === 1) { res.push(...pts[a], ...pts[b], ...np[b], ...pts[a], ...np[b], ...np[a]); } }
        });
        return { p: Float32Array.from(res), sel: newSel };
    };
    B.deleteTris = function (p, tris) { const S = new Set(tris), o = []; for (let t = 0; t < p.length / 9; t++) if (!S.has(t)) o.push(...p.subarray(t * 9, t * 9 + 9)); return Float32Array.from(o); };
    B.flipTris = function (p, tris) { const q = Float32Array.from(p); (tris || Array.from({ length: p.length / 9 }, (_, i) => i)).forEach(t => { const o = t * 9; for (let k = 0; k < 3; k++) { const a = q[o + 3 + k]; q[o + 3 + k] = q[o + 6 + k]; q[o + 6 + k] = a; } }); return q; };
    B.mergeByDist = function (p, d) { const o = Float32Array.from(p), m = new Map(), q = 1 / Math.max(d, 1e-6); for (let i = 0; i < o.length; i += 3) { const k = Math.round(o[i] * q) + ',' + Math.round(o[i + 1] * q) + ',' + Math.round(o[i + 2] * q); const r = m.get(k); if (r) { o[i] = r[0]; o[i + 1] = r[1]; o[i + 2] = r[2]; } else m.set(k, [o[i], o[i + 1], o[i + 2]]); } const out = []; for (let t = 0; t < o.length / 9; t++) { const a = o.subarray(t * 9, t * 9 + 9); const eq = (i, j) => a[i] === a[j] && a[i + 1] === a[j + 1] && a[i + 2] === a[j + 2]; if (eq(0, 3) || eq(3, 6) || eq(0, 6)) continue; out.push(...a); } return Float32Array.from(out); };

    B.MODS = {
        subsurf: { name: 'Alt bölme (Subsurf)', ico: '◍', def: { lv: 2, sm: 1 }, ui: { lv: [1, 4, 1, 'Seviye'], sm: [0, 3, 1, 'Yumuşatma'] } },
        mirror: { name: 'Ayna', ico: '⇋', def: { ax: 0, merge: 0 }, ui: { ax: [0, 2, 1, 'Eksen (0=X 1=Y 2=Z)'] } },
        array: { name: 'Dizi', ico: '▦', def: { n: 3, x: 1.2, y: 0, z: 0, rot: 0, sc: 1 }, ui: { n: [1, 100, 1, 'Adet'], x: [-20, 20, .05, 'Aralık X'], y: [-20, 20, .05, 'Aralık Y'], z: [-20, 20, .05, 'Aralık Z'], rot: [-180, 180, 1, 'Dönme Y°'], sc: [.5, 1.5, .01, 'Ölçek/adım'] } },
        solidify: { name: 'Kalınlaştır (Kabuk)', ico: '▥', def: { th: .05 }, ui: { th: [-1, 1, .005, 'Kalınlık'] } },
        displace: { name: 'Yer değiştir (Gürültü)', ico: '≋', def: { st: .2, sc: 2, seed: 1 }, ui: { st: [-3, 3, .01, 'Güç'], sc: [.1, 20, .05, 'Ölçek'], seed: [0, 99, 1, 'Seed'] } },
        twist: { name: 'Bük (Twist)', ico: '🌀', def: { ax: 1, an: 90 }, ui: { ax: [0, 2, 1, 'Eksen'], an: [-720, 720, 1, 'Açı °'] } },
        bend: { name: 'Eğ (Bend)', ico: '⤴', def: { ax: 1, an: 60 }, ui: { ax: [0, 2, 1, 'Eksen'], an: [-300, 300, 1, 'Açı °'] } },
        taper: { name: 'Daralt (Taper)', ico: '⏷', def: { ax: 1, am: .6 }, ui: { ax: [0, 2, 1, 'Eksen'], am: [-1.5, 1.5, .01, 'Miktar'] } },
        wave: { name: 'Dalga', ico: '〰', def: { amp: .1, fr: 4, ph: 0, ax: 1 }, ui: { amp: [-2, 2, .01, 'Genlik'], fr: [.1, 30, .1, 'Frekans'], ph: [0, 6.28, .05, 'Faz'], ax: [0, 2, 1, 'Eksen'] } },
        spherify: { name: 'Küreleştir', ico: '◉', def: { f: .5, r: 0 }, ui: { f: [-1, 1.5, .01, 'Miktar'], r: [0, 20, .05, 'Yarıçap (0=oto)'] } },
        inflate: { name: 'Şişir', ico: '🎈', def: { am: .05 }, ui: { am: [-1, 1, .005, 'Miktar'] } },
        smooth: { name: 'Yumuşat (Smooth)', ico: '☁', def: { it: 3 }, ui: { it: [1, 30, 1, 'Tekrar'] } },
        decimate: { name: 'Sadeleştir (Voxel)', ico: '▒', def: { d: .1 }, ui: { d: [.01, 2, .01, 'Birleştirme mesafesi'] } },
        wireframe: { name: 'Tel kafes (kalınlaştırılmış)', ico: '🕸', def: { th: .02 }, ui: { th: [.002, .3, .002, 'Tel kalınlığı'] } }
    };
    B.applyMod = function (p, m) {
        const T3 = T(); let n = p.length;
        const out = () => Float32Array.from(p);
        const A = m.ax | 0, A1 = (A + 1) % 3, A2 = (A + 2) % 3;
        switch (m.t) {
            case 'subsurf': { let q = p; for (let l = 0; l < m.lv; l++) { q = B.subdivide(q); if (m.sm > 0 && q.length < 9 * 300000) q = B.smooth(q, m.sm, .6, -.63); } return q; }
            case 'mirror': { const q = new Float32Array(n * 2); q.set(p); for (let t = 0; t < n / 9; t++) { const o = t * 9; for (let k = 0; k < 3; k++) { const src = o + [0, 2, 1][k] * 3; for (let c = 0; c < 3; c++) q[n + o + k * 3 + c] = p[src + c] * (c === A ? -1 : 1); } } return m.merge ? B.mergeByDist(q, .001) : q; }
            case 'array': { const parts = [], M = new T3.Matrix4(), v = new T3.Vector3(), r = []; for (let i = 0; i < m.n; i++) { const s = Math.pow(m.sc, i); M.compose(new T3.Vector3(m.x * i, m.y * i, m.z * i), new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), m.rot * PI / 180 * i), new T3.Vector3(s, s, s)); for (let j = 0; j < n; j += 3) { v.set(p[j], p[j + 1], p[j + 2]).applyMatrix4(M); r.push(v.x, v.y, v.z); } } return Float32Array.from(r); }
            case 'solidify': { const w = B.weld(p), nm = B.normals(p, true, w), q = new Float32Array(n * 2); q.set(p); for (let t = 0; t < n / 9; t++) { const o = t * 9; for (let k = 0; k < 3; k++) { const src = o + [0, 2, 1][k] * 3; for (let c = 0; c < 3; c++) q[n + o + k * 3 + c] = p[src + c] - nm[src + c] * m.th; } } return q; }
            case 'displace': { const q = out(), nm = B.normals(p, true); for (let i = 0; i < n; i += 3) { const d = (B.fbm(p[i] * m.sc, p[i + 1] * m.sc, p[i + 2] * m.sc, m.seed, 3) - .5) * 2 * m.st; q[i] += nm[i] * d; q[i + 1] += nm[i + 1] * d; q[i + 2] += nm[i + 2] * d; } return q; }
            case 'twist': case 'bend': case 'taper': case 'wave': {
                const q = out(), bb = B.bbox(p), mn = bb.mn[A], mx = bb.mx[A], len = Math.max(mx - mn, 1e-6), c = (mn + mx) / 2;
                for (let i = 0; i < n; i += 3) {
                    const s = p[i + A] - c, t = (p[i + A] - mn) / len - .5, a = p[i + A1], b = p[i + A2];
                    if (m.t === 'twist') { const an = t * m.an * PI / 180, cs = Math.cos(an), sn = Math.sin(an); q[i + A1] = a * cs - b * sn; q[i + A2] = a * sn + b * cs; }
                    else if (m.t === 'taper') { const f = Math.max(.02, 1 + m.am * t * 2 * -1); q[i + A1] = a * f; q[i + A2] = b * f; }
                    else if (m.t === 'wave') { q[i + A1] = a + Math.sin(p[i + A] * m.fr + m.ph) * m.amp; q[i + A2] = b + Math.cos(p[i + A] * m.fr * .8 + m.ph) * m.amp * .5; }
                    else { const an = m.an * PI / 180; if (Math.abs(an) < 1e-4) continue; const R = len / an, th = s / R, d = a; q[i + A] = c + Math.sin(th) * (R - d); q[i + A1] = R - Math.cos(th) * (R - d); }
                }
                return q;
            }
            case 'spherify': { const q = out(); let R = m.r; if (!R) { for (let i = 0; i < n; i += 3) R += Math.hypot(p[i], p[i + 1], p[i + 2]); R /= (n / 3) || 1; } for (let i = 0; i < n; i += 3) { const l = Math.hypot(p[i], p[i + 1], p[i + 2]) || 1, k = R / l; for (let c = 0; c < 3; c++) q[i + c] = p[i + c] + (p[i + c] * k - p[i + c]) * m.f; } return q; }
            case 'inflate': { const q = out(), nm = B.normals(p, true); for (let i = 0; i < n; i++) q[i] += nm[i] * m.am; return q; }
            case 'smooth': return B.smooth(p, m.it, .5, -.53);
            case 'decimate': return B.mergeByDist(p, m.d);
            case 'wireframe': { const w = B.weld(p), seen = new Set(), parts = []; const th = m.th; for (let t = 0; t < w.ids.length; t += 3) for (let k = 0; k < 3; k++) { const a = w.ids[t + k], b = w.ids[t + (k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) continue; seen.add(key); const A3 = new T3.Vector3(w.pos[a * 3], w.pos[a * 3 + 1], w.pos[a * 3 + 2]), B3 = new T3.Vector3(w.pos[b * 3], w.pos[b * 3 + 1], w.pos[b * 3 + 2]), L = A3.distanceTo(B3); if (L < 1e-5) continue; const g = new T3.BoxGeometry(th, L, th), mm = new T3.Matrix4().compose(A3.clone().add(B3).multiplyScalar(.5), new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), B3.clone().sub(A3).normalize()), new T3.Vector3(1, 1, 1)); parts.push({ g, m: mm }); if (parts.length > 4000) break; } return B.merge(parts); }
        }
        return p;
    };
    B.evalMods = function (p, mods) { let q = p, topo = false; for (const m of mods || []) { if (m.off) continue; const q2 = B.applyMod(q, m); if (q2 !== q && q2.length !== q.length) topo = true; q = q2; if (q.length > 9 * 900000) break; } return { p: q, topo }; };

    B.csg = (function () {
        const EPS = 1e-5, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const lerpV = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        const mkPlane = (a, b, c) => { let n = cross(sub(b, a), sub(c, a)); const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; return { n, w: dot(n, a) }; };
        const mkPoly = v => ({ v, pl: mkPlane(v[0], v[1], v[2]) });
        function split(pl, poly, cf, cb, f, b) {
            let type = 0; const types = poly.v.map(v => { const t = dot(pl.n, v) - pl.w, ty = t < -EPS ? 2 : t > EPS ? 1 : 0; type |= ty; return ty; });
            if (type === 0) (dot(pl.n, poly.pl.n) > 0 ? cf : cb).push(poly);
            else if (type === 1) f.push(poly); else if (type === 2) b.push(poly);
            else {
                const F = [], Bk = [];
                for (let i = 0; i < poly.v.length; i++) {
                    const j = (i + 1) % poly.v.length, ti = types[i], tj = types[j], vi = poly.v[i], vj = poly.v[j];
                    if (ti !== 2) F.push(vi); if (ti !== 1) Bk.push(vi);
                    if ((ti | tj) === 3) { const t = (pl.w - dot(pl.n, vi)) / dot(pl.n, sub(vj, vi)), v = lerpV(vi, vj, t); F.push(v); Bk.push(v); }
                }
                if (F.length >= 3) f.push({ v: F, pl: poly.pl }); if (Bk.length >= 3) b.push({ v: Bk, pl: poly.pl });
            }
        }
        class Node {
            constructor(polys) { this.pl = null; this.f = null; this.b = null; this.polys = []; if (polys) this.build(polys); }
            invert() { this.polys.forEach(p => { p.v.reverse(); p.pl = { n: p.pl.n.map(x => -x), w: -p.pl.w }; }); if (this.pl) this.pl = { n: this.pl.n.map(x => -x), w: -this.pl.w }; if (this.f) this.f.invert(); if (this.b) this.b.invert(); const t = this.f; this.f = this.b; this.b = t; }
            clip(polys) { if (!this.pl) return polys.slice(); let f = [], b = []; polys.forEach(p => split(this.pl, p, f, b, f, b)); f = this.f ? this.f.clip(f) : f; b = this.b ? this.b.clip(b) : []; return f.concat(b); }
            clipTo(o) { this.polys = o.clip(this.polys); if (this.f) this.f.clipTo(o); if (this.b) this.b.clipTo(o); }
            all() { let r = this.polys.slice(); if (this.f) r = r.concat(this.f.all()); if (this.b) r = r.concat(this.b.all()); return r; }
            build(polys) { if (!polys.length) return; if (!this.pl) this.pl = polys[0].pl; const f = [], b = []; polys.forEach(p => split(this.pl, p, this.polys, this.polys, f, b)); if (f.length) { if (!this.f) this.f = new Node(); this.f.build(f); } if (b.length) { if (!this.b) this.b = new Node(); this.b.build(b); } }
        }
        const toPolys = p => { const r = []; for (let t = 0; t < p.length / 9; t++) { const o = t * 9, v = [[p[o], p[o + 1], p[o + 2]], [p[o + 3], p[o + 4], p[o + 5]], [p[o + 6], p[o + 7], p[o + 8]]]; const l = Math.hypot(...cross(sub(v[1], v[0]), sub(v[2], v[0]))); if (l > 1e-12) r.push(mkPoly(v)); } return r; };
        const toSoup = polys => { const o = []; polys.forEach(p => { for (let i = 2; i < p.v.length; i++) o.push(...p.v[0], ...p.v[i - 1], ...p.v[i]); }); return Float32Array.from(o); };
        return function (op, pa, pb) {
            const a = new Node(toPolys(pa)), b = new Node(toPolys(pb));
            if (op === 'union') { a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); }
            else if (op === 'subtract') { a.invert(); a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); a.invert(); }
            else { a.invert(); b.clipTo(a); b.invert(); a.clipTo(b); b.clipTo(a); a.build(b.all()); a.invert(); }
            return toSoup(a.all());
        };
    })();

    B.relief = function (img, size, height, seg) {
        const T3 = T(), cv = document.createElement('canvas'), n = seg; cv.width = n + 1; cv.height = n + 1; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, n + 1, n + 1);
        const d = cx.getImageData(0, 0, n + 1, n + 1).data, g = new T3.PlaneGeometry(size, size * (img.height / img.width || 1), n, n); g.rotateX(-PI / 2); const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) { const l = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; pos.setY(i, l * height); }
        return g;
    };
})();
