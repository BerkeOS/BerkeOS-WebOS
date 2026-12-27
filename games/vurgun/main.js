'use strict';
(() => {
const { T, scene, U, R, std, mesh, box, blocks, winMats } = V;
const $ = id => document.getElementById(id), lang = new URLSearchParams(location.search).get('lang');
const L = ({
  tr: ['KEHRİBAR KÖRFEZİ', 'OYNA', 'Grafik', 'E: araca bin/in · WASD · Boşluk: fren/zıpla'],
  en: ['AMBER BAY', 'PLAY', 'Graphics', 'E: enter/exit · WASD · Space: brake/jump'],
  de: ['BERNSTEINBUCHT', 'SPIELEN', 'Grafik', 'E: ein-/aussteigen · WASD · Leertaste: Bremse/Sprung'],
  fr: ['BAIE D’AMBRE', 'JOUER', 'Graphismes', 'E : monter/descendre · WASD · Espace : frein/saut']
})[lang] || null, S = L || ['KEHRİBAR KÖRFEZİ', 'OYNA', 'Grafik', 'E · WASD · Space'];
const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const cam = new T.PerspectiveCamera(62, 1, .5, 1500);
const hemi = new T.HemisphereLight(0x8d9cff, 0x4a2a30, 1.1), sun = new T.DirectionalLight(0xff9a55, 2.4);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 300 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005;
[hemi.color, hemi.groundColor].forEach(c => c.convertSRGBToLinear()); scene.add(hemi, sun, sun.target);
const env = new T.Scene(); env.background = new T.Color(0x3a1c3c);
[[0xff8844, -40, 8, 10], [0xff2e93, 10, 12, -40], [0x27e6ff, 40, 6, 5], [0x8899ff, 0, 45, 0]].forEach(([c, x, y, z]) => { const m = mesh(box(22, 9, 22), new T.MeshBasicMaterial({ color: c }), x, y, z, env); m.lookAt(0, 0, 0); });
scene.environment = new T.PMREMGenerator(renderer).fromScene(env, .04).texture;
const { makeCar, makePerson } = V;
const car = makeCar(0xd8262f); car.position.set(40, .08, 26); let heading = -Math.PI / 2;
const hero = makePerson(0xe8e4dc); hero.visible = false;
const traffic = Array.from({ length: 18 }, (_, i) => { const c = makeCar([0x2b6fd6, 0xe8a628, 0x8c8f99, 0x1f9d7a, 0x6d3fd1][i % 5]); c.dir = i % 2 ? 1 : -1; c.position.set(R(590, -590), .08, c.dir > 0 ? 18.5 : 25.5); c.rotation.y = c.dir * Math.PI / 2; return c; });
const peds = Array.from({ length: 24 }, (_, i) => { const p = makePerson([0xff6b8a, 0x39c6c0, 0xffc94d, 0x8f7bff][i % 4]); p.position.set(R(300, -300), .2, i % 3 ? R(38, 32) : 11); p.dir = i % 2 ? 1 : -1; p.rotation.y = p.dir * Math.PI / 2; return p; });
const rp = new Float32Array(2400 * 6);
for (let i = 0; i < 2400; i++) { const x = R(70, -70), y = R(40), z = R(70, -70); rp.set([x, y, z, x + .08, y + .9, z], i * 6); }
const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3));
const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xaac4ff, transparent: true, opacity: 0, depthWrite: false })); rain.frustumCulled = false; scene.add(rain);
const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); qs.add(quad);
const rt = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
const main = renderer.capabilities.isWebGL2 ? new T.WebGLMultisampleRenderTarget(1, 1, { type: T.HalfFloatType }) : rt(), ba = rt(), bb = rt();
const pass = (frag, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + frag });
const blur = pass('uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-6;i<=6;i++){vec3 s=texture2D(t,v+d*float(i)).rgb;c+=max(s-th,0.)*exp(-float(i*i)/16.);}gl_FragColor=vec4(c/7.,1.);}', { t: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } });
const out = pass('uniform sampler2D t,b;uniform float k;void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*k;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.15)+vec3(-.01,0.,.025)*(1.-l);vec2 q=v-.5;gl_FragColor=vec4(c*(1.-dot(q,q)*.55),1.);}', { t: { value: main.texture }, b: { value: ba.texture }, k: { value: 1 } });
const draw = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, quadCam); };
let level = 3;
function quality() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, [.6, .8, 1, 1.35, 2][level]));
  renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  const s = renderer.getDrawingBufferSize(new T.Vector2()); main.setSize(s.x, s.y); ba.setSize(s.x >> 2, s.y >> 2); bb.setSize(s.x >> 2, s.y >> 2);
  sun.castShadow = level > 1; rg.setDrawRange(0, [0, 800, 1600, 3200, 4800][level]); peds.forEach((p, i) => p.userData.on = i < 6 + level * 4.5);
  $('gfx').textContent = S[2] + ': ' + (level + 1) + '/5';
}
$('gfx').onclick = () => { level = (level + 1) % 5; quality(); }; addEventListener('resize', quality);
const keys = {}; let playing = false, inCar = true, speed = 0, yaw = heading, vy = 0, phase = 0;
const vel = new T.Vector3();
const toggle = () => { if (inCar) { if (Math.abs(speed) > 4) return; inCar = false; hero.visible = true; hero.position.set(car.position.x + Math.cos(heading) * 2, .1, car.position.z - Math.sin(heading) * 2); yaw = heading; } else if (hero.position.distanceTo(car.position) < 5) { inCar = true; hero.visible = false; } };
const key = (k, v) => { if (k === 'e' && v && !keys.e && playing) toggle(); keys[k] = v; };
const map = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
for (const [ev, v] of [['keydown', true], ['keyup', false]]) addEventListener(ev, e => { const k = e.key.toLowerCase(); key(map[k] || k, v); if (k === ' ' || map[k]) e.preventDefault(); });
document.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = () => key(b.dataset.k, true); b.onpointerup = b.onpointerleave = b.onpointercancel = () => key(b.dataset.k, false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
$('sub').textContent = S[0]; $('play').textContent = S[1]; $('hint').textContent = S[3];
$('play').onclick = () => { playing = true; $('menu').className = 'off'; ['map', 'hud', 'pad'].forEach(i => $(i).classList.remove('off')); focus(); };
const hit = (x, z, r) => z > 36 || Math.abs(x) > 604 || z < -498 || blocks.some(b => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
const want = new T.Vector3(), look = new T.Vector3(), mc = $('map').getContext('2d');
function minimap(p, a) {
  mc.save(); mc.fillStyle = '#1c2430'; mc.fillRect(0, 0, 150, 150); mc.translate(75, 75); mc.scale(.8, .8); mc.translate(-p.x, -p.z);
  mc.fillStyle = '#1e7fa8'; mc.fillRect(p.x - 100, 40, 200, 200); mc.fillStyle = '#c9c2b8'; mc.fillRect(-600, 14, 1200, 16);
  for (let z = -40; z >= -460; z -= 60) mc.fillRect(-600, z - 6, 1200, 12); for (let x = -600; x <= 600; x += 60) mc.fillRect(x - 6, -500, 12, 514);
  if (V.mark) { const cl = v => Math.max(-80, Math.min(80, v)); mc.fillStyle = '#ffd54a'; mc.beginPath(); mc.arc(p.x + cl(V.mark.x - p.x), p.z + cl(V.mark.z - p.z), 7, 0, 7); mc.fill(); }
  mc.translate(p.x, p.z); mc.rotate(-a); mc.fillStyle = '#ff2e93'; mc.beginPath(); mc.moveTo(0, 10); mc.lineTo(-6, -7); mc.lineTo(6, -7); mc.fill(); mc.restore();
}
let last = performance.now(), time = 0, played = 0;
function frame(now) {
  requestAnimationFrame(frame); if (V.paused) { last = now; return; } const dt = Math.min((now - last) / 1000, .05); last = now; time += dt; if (playing) played += dt;
  const night = V.nightOverride ?? T.MathUtils.smoothstep(played, 15, 110); U.night.value = night; U.time.value = time;
  sun.intensity = 2.4 - night * 1.9; sun.color.setHex(0xff9a55).lerp(new T.Color(0x6f86ff), night).convertSRGBToLinear(); hemi.intensity = 1.1 - night * .4;
  winMats.forEach(m => m.emissiveIntensity = .25 + night * 1.3); scene.fog.color.setHex(0x9a4a55).lerp(new T.Color(0x1c0c2c), night).convertSRGBToLinear(); out.uniforms.k.value = .6 + night * .6;
  rain.material.opacity = T.MathUtils.smoothstep(played, 70, 95) * .35;
  if (playing && !V.cine && inCar) {
    const gas = (keys.w ? 1 : 0) - (keys.s ? 1 : 0), steer = (keys.a ? 1 : 0) - (keys.d ? 1 : 0);
    speed += gas * 24 * dt; speed *= Math.exp(-dt * (keys[' '] ? 2.5 : .5)); speed = T.MathUtils.clamp(speed, -12, 45);
    heading += steer * dt * 2.1 * T.MathUtils.clamp(speed / 14, -1, 1) * (keys[' '] ? 1.4 : 1);
    vel.lerp(want.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed), 1 - Math.exp(-dt * (keys[' '] ? 1.6 : 7)));
    const nx = car.position.x + vel.x * dt, nz = car.position.z + vel.z * dt;
    if (!hit(nx, nz, 1.8)) car.position.set(nx, .08, nz);
    else {
      const sx = !hit(nx, car.position.z, 1.8), sz = !hit(car.position.x, nz, 1.8);
      if (V.crash) V.crash(Math.abs(sx ? vel.z : sz ? vel.x : speed));
      if (sx) { car.position.x = nx; vel.z = 0; speed *= 1 - dt; } else if (sz) { car.position.z = nz; vel.x = 0; speed *= 1 - dt; } else { speed *= -.35; vel.multiplyScalar(-.35); } }
    car.rotation.set(0, heading, 0); car.wheels.forEach(w => { w.spin.rotation.x += speed * dt / .45; if (w.front) w.w.rotation.y = steer * .4; });
  } else if (playing && !V.cine) {
    yaw += ((keys.a ? 1 : 0) - (keys.d ? 1 : 0)) * dt * 2.6; const go = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    const nx = hero.position.x + Math.sin(yaw) * go * 7 * dt, nz = hero.position.z + Math.cos(yaw) * go * 7 * dt;
    if (!hit(nx, nz, .4)) { hero.position.x = nx; hero.position.z = nz; }
    if (keys[' '] && hero.position.y <= .1) vy = 6; vy -= 18 * dt; hero.position.y = Math.max(.1, hero.position.y + vy * dt);
    hero.rotation.y = yaw; phase += dt * 10 * Math.abs(go); hero.walk(phase, go ? .7 : 0);
  }
  traffic.forEach(c => { if (Math.abs(c.position.x + c.dir * 7 - car.position.x) > 6 || Math.abs(c.position.z - car.position.z) > 3) { c.position.x += c.dir * 13 * dt; c.wheels.forEach(w => w.spin.rotation.x += 29 * dt); if (c.position.x * c.dir > 600) c.position.x = -c.dir * 600; } });
  const me = inCar ? car : hero, a = inCar ? heading : yaw;
  if (!V.cine) traffic.forEach(c => c.visible = Math.abs(c.position.x - me.position.x) < 220 && Math.abs(c.position.z - me.position.z) < 160);
  peds.forEach((p, i) => { p.visible = p.userData.on && p.position.distanceTo(me.position) < 130; p.position.x += p.dir * 1.5 * dt; if (p.position.x * p.dir > 590) p.position.x *= -1; if (p.visible) p.walk(time * 5 + i, .5); });
  if (playing) {
    const d = inCar ? 9 + Math.abs(speed) * .07 : 5.5;
    want.set(me.position.x - Math.sin(a) * d, me.position.y + (inCar ? 3.6 : 3), me.position.z - Math.cos(a) * d);
    cam.position.lerp(want, 1 - Math.exp(-dt * (played < 3 ? 1.6 : 6))); look.set(me.position.x + Math.sin(a) * 4, me.position.y + 1.5, me.position.z + Math.cos(a) * 4);
  } else { const t = time * .08; cam.position.set(75 + Math.sin(t) * 25, 9 + Math.sin(t * 1.7) * 4, 58 + Math.cos(t) * 12); look.set(0, 8, 5); }
  cam.lookAt(look);
  if (V.tick) V.tick(dt, time);
  sun.target.position.copy(me.position); sun.position.set(me.position.x - 90, 38, me.position.z + 30);
  rain.position.set(me.position.x, -((time * 38) % 20), me.position.z);
  renderer.setRenderTarget(main); renderer.render(scene, cam);
  if (level > 0) { const u = blur.uniforms; u.t.value = main.texture; u.th.value = 1.1; u.d.value.set(1.6 / ba.width, 0); draw(blur, bb); u.t.value = bb.texture; u.th.value = 0; u.d.value.set(0, 1.6 / ba.height); draw(blur, ba); }
  else { renderer.setRenderTarget(ba); renderer.clear(); }
  draw(out, null);
  if (playing) { $('spd').textContent = inCar ? Math.round(Math.abs(speed) * 3.6) + ' km/h' : ''; minimap(me.position, a); }
}
V.game = { cam, makeCar, makePerson, car, traffic, peds, hero, vel, get speed() { return speed; }, set speed(v) { speed = v; }, get inCar() { return inCar; }, get playing() { return playing; } };
quality(); cam.position.set(75, 10, 68); requestAnimationFrame(frame);
})();
