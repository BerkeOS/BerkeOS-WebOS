'use strict';
const V = (() => {
const T = THREE, scene = new T.Scene(), blocks = [], U = { time: { value: 0 }, night: { value: 0 } };
let seed = 7; const R = (a = 1, b = 0) => b + (seed = seed * 16807 % 2147483647) / 2147483647 * (a - b);
const std = (color, roughness = .8, metalness = 0, o = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ color, roughness, metalness, envMapIntensity: .4 }, o)); m.color.convertSRGBToLinear(); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
function instanced(g, m, list) {
  const im = new T.InstancedMesh(g, m, list.length), o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[4] || 0, p[3] || 0, 0); o.scale.setScalar(p[5] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true; im.frustumCulled = false; scene.add(im); return im;
}
const sky = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;uniform float night,time;
float h(vec2 v){return fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);
vec3 low=mix(vec3(1.,.36,.13),vec3(.28,.05,.24),night),mid=mix(vec3(.55,.19,.34),vec3(.07,.03,.17),night),top=mix(vec3(.05,.12,.33),vec3(.004,.006,.03),night);
vec3 c=mix(low,mid,smoothstep(0.,.18,y));c=mix(c,top,smoothstep(.12,.6,y));
float s=max(dot(d,normalize(vec3(-1.,.14,.3))),0.);c+=(vec3(9.,5.,2.)*pow(s,1400.)+vec3(1.,.45,.15)*pow(s,12.))*(1.-night);
vec2 q=d.xz/(y+.12)*2.+time*.01;float cl=smoothstep(.5,.85,n(q)*.6+n(q*2.7)*.3+n(q*7.)*.1)*smoothstep(.02,.2,y);
c=mix(c,mix(vec3(1.,.55,.4),vec3(.13,.07,.2),night),cl*.7);c*=.8;
c+=step(.997,h(floor(d.xz/(y+.2)*190.)))*night*(1.-cl)*y;gl_FragColor=vec4(c,1.);}` }));
sky.frustumCulled = false; sky.onBeforeRender = (r, s, c) => { sky.position.copy(c.position); sky.updateMatrixWorld(); sky.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, sky.matrixWorld); };
scene.add(sky); scene.fog = new T.FogExp2(0x9a4a55, .0028);
const sea = new T.Mesh(new T.PlaneGeometry(1600, 800, 200, 100).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U,
  vertexShader: `uniform float time;varying vec3 w,nn;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;
vec2 g=vec2(0.);float a[4];
vec2 k=vec2(.11,.07);p.y+=sin(dot(p.xz,k)+time)*.35;g+=k*cos(dot(p.xz,k)+time)*.35;
k=vec2(-.23,.31);p.y+=sin(dot(p.xz,k)+time*1.7)*.12;g+=k*cos(dot(p.xz,k)+time*1.7)*.12;
w=p;nn=vec3(-g.x,1.,-g.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform float time,night;varying vec3 w,nn;void main(){
vec2 q=w.xz;vec3 r1=vec3(0.);float fq=.35,am=.07,an=.3;for(int i=0;i<5;i++){vec2 k=vec2(cos(an),sin(an));float c0=cos(dot(q,k)*fq+time*(1.+fq)+sin(dot(q,vec2(-k.y,k.x))*fq*.6));r1.xz+=k*c0*am;fq*=1.7;am*=.8;an+=2.4;}
vec3 N=normalize(nn+r1),E=normalize(cameraPosition-w),F=reflect(-E,N);float f=.04+.96*pow(1.-max(dot(N,E),0.),4.);
vec3 sk=mix(mix(vec3(.95,.4,.2),vec3(.22,.06,.28),night),mix(vec3(.12,.16,.36),vec3(.01,.01,.05),night),clamp(F.y*2.5,0.,1.));
vec3 c=mix(mix(vec3(.01,.06,.09),vec3(.002,.008,.025),night),sk,f);
c+=vec3(6.,3.2,1.1)*pow(max(dot(F,normalize(vec3(-1.,.14,.3))),0.),220.)*(1.-night);
c+=vec3(.5,.08,.4)*night*smoothstep(.75,1.,sin(w.x*.21+N.x*30.))*smoothstep(220.,45.,w.z);
float fg=1.-exp(-pow(distance(w,cameraPosition)*.0024,2.));gl_FragColor=vec4(mix(c,mix(vec3(.5,.2,.22),vec3(.06,.02,.1),night),fg),1.);}` }));
sea.position.set(0, -1.6, 440); scene.add(sea);
mesh(box(1240, 4, 580), std(0x3a333c, .9), 0, -2.05, -250).castShadow = false;
const wet = std(0x15151c, .2, .55);
const paint = new T.MeshBasicMaterial({ color: 0xd8b25a }), roads = [[0, 22, 1220, 16]];
[-40, -100, -160, -220, -280, -340, -400, -460].forEach(z => roads.push([0, z, 1220, 12]));
for (let x = -600; x <= 600; x += 60) roads.push([x, -243, 12, 514]);
const dashes = [];
roads.forEach((r, i) => { mesh(box(r[2], .1, r[3]), wet, r[0], i ? .02 + (i > 3) * .005 : .04, r[1]).castShadow = false; });
for (let x = -600; x < 600; x += 6) dashes.push([x, .1, 22]);
instanced(box(3, .02, .25), paint, dashes);
mesh(box(1220, .25, 9), std(0x8d7a72, .7), 0, .1, 35);
const wins = [0, 1, 2].map(s => tex(128, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256); const dx = [15, 62, 11][s], dy = [12, 14, 40][s]; for (let y = 6; y < 250; y += dy) for (let x = 4; x < 124; x += dx) { if (R() < .5) continue; g.fillStyle = ['#ffd58a', '#ffb45e', '#9fe8ff', '#ff8ad0'][R() < .8 ? R() * 2 | 0 : 2 + R() * 2 | 0]; g.fillRect(x, y, [9, 56, 4][s], [7, 5, 33][s]); } }));
const winMats = wins.map(w => { w.wrapS = w.wrapT = T.RepeatWrapping; return std(0xffffff, .45, .25, { emissive: 0xffffff, emissiveMap: w }); });
const groups = {}, dummy = new T.Object3D(), shade = new T.Color();
function add(key, g, m, x, y, z, sx, sy, sz, color = 0xffffff, ry = 0) { (groups[key] = groups[key] || { g, m, list: [] }).list.push([x, y, z, sx, sy, sz, color, ry]); }
const wall = std(0xffffff, .8), roofMat = std(0xffffff, .6), dark = std(0xffffff, .5), lit = new T.MeshBasicMaterial({ color: new T.Color(1.2, .75, .4) });
const cube = box(1, 1, 1), tri = new T.CylinderGeometry(.01, .72, 1, 4).rotateY(Math.PI / 4), round = new T.CylinderGeometry(.5, .5, 1, 20), dome = new T.SphereGeometry(.5, 16, 8, 0, 6.3, 0, 1.57), crown = new T.SphereGeometry(.5, 10, 8);
const tall = {}; const skin = h => tall[h] || (tall[h] = (() => { const g = box(1, 1, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * h / 34); return g; })());
const pick = a => a[R(a.length) | 0];
const tints = [0xd98f7a, 0x7f9bc4, 0xe8cfa6, 0x8fbfae, 0xb59ad0, 0xc7c3cc, 0x6f7590, 0xd7a2b4], house = [0xf2e2c4, 0xe9a27c, 0x9fd0d8, 0xf3f0ea, 0xd9b4e0, 0xf6d36b], reds = [0xa8432f, 0x3d5a80, 0x5c4033, 0x2f6b55];
function tower(x, z, w, d, h, c, k, y = 0) { add('t' + h + k, skin(h), winMats[k], x, y + h / 2, z, w, h, d, c); add('cap', cube, roofMat, x, y + h + .3, z, w + .8, .6, d + .8, 0xbfb3aa); }
function lot(x, z, zone) {
  const k = R(3) | 0, c = pick(tints), front = z + 10.1, w = R(19, 14), d = R(19, 13);
  if (zone === 'house') {
    for (const dz of [-5, 5]) {
      const hw = R(12, 8), hh = R(7, 4), hz = z + dz, col = pick(house);
      add('wall', cube, wall, x, hh / 2, hz, hw, hh, 8, col); add('roof', tri, roofMat, x, hh + 1.8, hz, hw + 1, R(4.5, 2.5), 9, pick(reds));
      add('door', cube, dark, x + R(2, -2), 1.3, hz + 4.05, 1.4, 2.6, .2, 0x3a2416);
      for (const s of [-.3, .3]) add('glass', cube, lit, x + s * hw, hh * .6, hz + 4.05, 1.6, 1.3, .15);
    }
  } else if (zone === 'park') {
    add('grass', cube, wall, x, .2, z, 18, .4, 20, 0x3f7a4a);
    for (let i = 0; i < 6; i++) { const px = x + R(7, -7), pz = z + R(8, -8), s = R(5, 3); add('trunk', round, dark, px, 1.6, pz, .5, 3.2, .5, 0x5a3a24); add('tree', crown, wall, px, 3 + s / 2, pz, s, s * R(1.3, .9), s, pick([0x2f7d4f, 0x4c9a5a, 0x256b58])); }
  } else if (zone === 'shop') {
    const h = R(12, 7); add('wall', cube, wall, x, h / 2, z, w, h, 18, c); add('cap', cube, roofMat, x, h + .3, z, w + .8, .6, 18.8, 0x8a7a72);
    add('glass', cube, lit, x, 2, z + 9.1, w - 3, 3, .2); add('awn', cube, roofMat, x, 4.1, z + 10, w - 1, .3, 2.2, pick([0xc23b50, 0x1f8a8a, 0xe0a020]));
    for (let j = -w / 2 + 3; j < w / 2 - 1; j += 3.5) add('glass', cube, lit, x + j, h - 2.2, z + 9.1, 1.6, 2, .2);
  } else {
    const style = R(zone === 'core' ? 5 : 3) | 0, h = zone === 'core' ? pick([30, 42, 54, 66]) : pick([14, 20, 26]);
    if (style === 0) { tower(x, z, w, d, h, c, k); for (let y = 6; y < h - 3; y += 5) add('balc', cube, roofMat, x, y, z + d / 2 + .6, w * .85, .25, 1.3, 0xe8ded2); }
    else if (style === 1) { tower(x, z, w, d, h, c, k); tower(x, z, w * .7, d * .7, 14, c, k, h); add('spire', round, dark, x, h + 20, z, .5, 11, .5, 0x9999aa); }
    else if (style === 2) { add('r' + h, round, winMats[k], x, h / 2, z, w, h, w, c); add('dome', dome, roofMat, x, h, z, w, w * .7, w, pick(reds)); }
    else if (style === 3) { for (const s of [-1, 1]) tower(x + s * 5, z, 7, d, s > 0 ? h : h - 12, c, k); add('cap', cube, roofMat, x, h * .5, z, 4, 3, 5, 0x555566); }
    else { tower(x, z, w, d, h, c, k); add('roof', tri, roofMat, x, h + 6, z, w * .8, 11, d * .8, pick(tints)); }
    if (z > -80) add('glass', cube, lit, x, 2, z + d / 2 + .1, w - 3, 3, .2);
  }
  blocks.push([x - 9, x + 9, z - 10, z + 10]);
}
for (let x = -570; x < 600; x += 60) for (let z = -10; z > -500; z -= 60) for (const dx of [-12, 12]) {
  const core = Math.abs(x) < 210 && z < -40 && z > -250, edge = Math.abs(x) > 330 || z < -250;
  lot(x + dx, z, R() < .07 ? 'park' : z === -10 ? pick(['shop', 'shop', 'house', 'mid']) : core ? 'core' : edge ? pick(['house', 'house', 'mid']) : pick(['mid', 'shop', 'core']));
}
Object.values(groups).forEach(({ g, m, list }) => {
  const im = new T.InstancedMesh(g, m, list.length);
  list.forEach(([x, y, z, sx, sy, sz, c, ry], i) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.y = ry; dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, shade.setHex(c).convertSRGBToLinear()); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
});
const signs = ['KEHRİBAR', 'LİMAN 7', 'MERCAN', 'GECE', 'DALGA', 'YAKAMOZ'], cols = ['#ff2e93', '#27e6ff', '#ffb02e', '#8dff5a'];
const signMats = signs.map((s, i) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(256, 64, g => { g.font = '900 italic 40px system-ui'; g.textAlign = 'center'; g.shadowColor = g.fillStyle = g.strokeStyle = cols[i % 4]; g.shadowBlur = 14; g.fillText(s, 128, 46); g.lineWidth = 3; g.strokeRect(6, 6, 244, 52); }) }));
for (let x = -570, i = 0; x < 590; x += 30, i++) mesh(new T.PlaneGeometry(13, 3.3), signMats[i % 6], x + R(3, -3), R(10, 5), .2).castShadow = false;
const trunks = [], leaves = [], poles = [], bulbs = [];
for (let x = -595; x < 600; x += 17) {
  const h = R(10, 7), px = x + R(3, -3); trunks.push([px, h / 2, 33, 0, 0, h / 8]);
  for (let a = 0; a < 7; a++) leaves.push([px, h / 8 * 4 + h / 2, 33, a * .9 + R(.4), R(.35, -.25), h / 8]);
  poles.push([x + 8, 3.5, 12.5]); bulbs.push([x + 8, 7, 13]);
}
instanced(new T.LatheGeometry(Array.from({ length: 25 }, (_, i) => new T.Vector2(.38 - i * .007 + (i % 2) * .05, i / 3 - 4)), 10), std(0x6b4a34), trunks);
const lp = [], li = [], S = 18;
for (let i = 0; i <= S; i++) { const k = i / S, w = Math.sin(Math.PI * (k * .92 + .04)) * .85 * (i % 2 ? 1 : .45), y = k * 2 - k * k * 3.4, z = k * 4.6; lp.push(-w, y - w * .35, z + .25, 0, y, z, w, y - w * .35, z + .25); }
for (let i = 0; i < S; i++) for (const c of [0, 1]) { const a = i * 3 + c; li.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
const leaf = new T.BufferGeometry(); leaf.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); leaf.setIndex(li); leaf.computeVertexNormals();
instanced(leaf, std(0x2a8a52, .7, 0, { side: T.DoubleSide }), leaves);
instanced(new T.SphereGeometry(.28, 8, 6), std(0x5a3a1c, .8), leaves.filter((p, i) => i % 3 === 0).map(p => [p[0] + Math.sin(p[3]) * .35, p[1] - .35, p[2] + Math.cos(p[3]) * .35]));
instanced(new T.CylinderGeometry(.1, .14, 7, 6), std(0x222229, .4, .7), poles);
instanced(new T.SphereGeometry(.35, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(4, 2.4, 1) }), bulbs);
const hill = std(0x2b2338, 1);
for (let x = -750; x < 760; x += 75) { const h = R(80, 35); mesh(new T.ConeGeometry(R(100, 65), h, 9), hill, x, h / 2 - 3, R(-640, -720)).castShadow = false; }
const crane = std(0xc4472f, .5, .4);
for (const x of [210, 250, 290]) { for (const d of [-5, 5]) mesh(box(1.4, 30, 1.4), crane, x + d, 14, 46); mesh(box(12, 2, 3), crane, x, 29, 46); mesh(box(2, 1.6, 36), crane, x, 31, 58); }
for (let i = 0; i < 14; i++) mesh(box(9, 3.5, 4), std([0x2d7f9d, 0xb8552f, 0x6a8f4a][i % 3], .6, .3), 195 + (i % 7) * 16, 1.8 + (i > 6) * 3.5, 37);
const pink = new T.MeshBasicMaterial({ color: new T.Color(3, .25, 1.6) });
mesh(box(500, 1.5, 7), std(0x40384a), -80, 7, 190); mesh(box(500, .2, .2), pink, -80, 9, 186.4);
for (let x = -320; x < 170; x += 40) { mesh(box(3, 10, 5), std(0x5a5064), x, 2, 190); mesh(box(.4, 6, .4), pink, x, 3, 187); }
return { T, scene, U, R, std, mesh, box, tex, blocks, winMats };
})();
