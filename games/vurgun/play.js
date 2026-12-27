'use strict';
(() => {
const { T, scene, std, mesh, box } = V, G = V.game, { car, traffic, peds, hero } = G;
let damage = 0, cool = 0, station = 0, ac = null, engine, eg, beat = 0, nextAt = 0, clock = 0;
V.repair = () => { damage = 0; };
V.crash = v => { if (cool > 0 || v < 5) return; cool = .6; damage = Math.min(100, damage + v * .7); noise(.25, Math.min(.5, v / 60)); };
const bar = document.createElement('div'), fill = document.createElement('div');
bar.style.cssText = 'width:150px;height:8px;background:#0008;border:1px solid #fff6;border-radius:5px;overflow:hidden;margin-left:auto'; fill.style.cssText = 'height:100%'; bar.appendChild(fill);
const tune = document.createElement('div'); document.getElementById('hud').append(tune, bar);
const smoke = Array.from({ length: 14 }, (_, i) => { const s = mesh(new T.SphereGeometry(.35, 7, 5), new T.MeshBasicMaterial({ color: 0x555560, transparent: true, depthWrite: false })); s.castShadow = false; s.t = i / 14; return s; });
const ring = mesh(new T.TorusGeometry(3.4, .22, 8, 40), new T.MeshBasicMaterial({ color: new T.Color(.3, 3, 1.2) }), -60, .3, 22); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
const boats = [[120, 75, 1, 9, 6], [-60, 110, -1, 9, 5], [10, 60, -1, 3, 16], [90, 140, 1, 9, 4], [-150, 66, 1, 3, 14]].map(([x, z, dir, len, spd]) => {
  const g = new T.Group(), white = std(0xf2f0ee, .2, .4), w = len / 3;
  const hull = new T.CylinderGeometry(w / 2, w / 3, len * .7, 12).rotateZ(Math.PI / 2); hull.scale(1, .6, 1); mesh(hull, white, 0, 0, 0, g);
  mesh(new T.ConeGeometry(w / 2, len * .3, 12).rotateZ(-Math.PI / 2).scale(1, .6, 1), white, len / 2, 0, 0, g);
  mesh(box(len * .25, w * .35, w * .6), std(0x0a1420, .05, .9), -len * .05, w * .4, 0, g);
  mesh(box(len * 1.6, .05, w * .5), new T.MeshBasicMaterial({ color: 0xbfd8e8, transparent: true, opacity: .25, depthWrite: false }), -len * 1.1, -.4, 0, g);
  g.position.set(x, -.9, z); g.rotation.y = dir > 0 ? 0 : Math.PI; g.userData = { dir, spd }; scene.add(g); return g;
});
const FM = [null, { n: 'Mercan FM', bpm: 100, root: 110, s: [0, 3, 7, 10, 12, 10, 7, 3], w: 'triangle' }, { n: 'Gece 88', bpm: 84, root: 87.3, s: [0, 7, 12, 16, 14, 12, 7, 4], w: 'sine' }, { n: 'Liman Bass', bpm: 124, root: 65.4, s: [0, 0, 12, 0, 3, 0, 10, 7], w: 'square' }];
function tone(f, at, dur, type, vol, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g); g.connect(ac.destination); o.start(at); o.stop(at + dur); }
function noise(dur, vol) { if (!ac) return; const b = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(ac.destination); s.start(); }
function audio() { if (ac) return ac.resume(); ac = new AudioContext(); engine = ac.createOscillator(); eg = ac.createGain(); const lp = ac.createBiquadFilter(); engine.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 380; eg.gain.value = 0; engine.connect(lp); lp.connect(eg); eg.connect(ac.destination); engine.start(); }
const nextStation = () => { if (!G.playing) return; audio(); station = (station + 1) % FM.length; if (ac) nextAt = ac.currentTime + .05; };
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r' && !e.repeat) nextStation(); else if (G.playing) audio(); });
const rb = document.createElement('button'); rb.textContent = '♪'; rb.onpointerdown = nextStation; document.getElementById('pad').firstElementChild.appendChild(rb);
document.getElementById('play').addEventListener?.('click', audio);
function radio() {
  const f = FM[station]; if (!ac || !f) return;
  while (nextAt < ac.currentTime + .2) {
    const step = 60 / f.bpm / 2, i = beat % 8, chord = [1, .84, .75, .89][Math.floor(beat / 16) % 4], hz = n => f.root * chord * 2 ** (n / 12);
    if (i % 2 === 0) tone(130, nextAt, .16, 'sine', .22, 40);
    if (i === 2 || i === 6) noise(.06, .08);
    tone(hz(f.s[i]) * 2, nextAt, step * .9, f.w, .045);
    if (i % 4 === 0 || i === 3) tone(hz(0), nextAt, step * 1.6, 'triangle', .12);
    nextAt += step; beat++;
  }
}
V.tone = tone; V.audio = () => { audio(); return ac; }; V.radioOff = () => { station = 0; };
V.tick = (dt, time) => {
  clock = time; cool -= dt;
  const driving = G.inCar && G.playing && !V.cine, p = car.position;
  if (driving) {
    traffic.forEach(c => {
      const dx = p.x - c.position.x, dz = p.z - c.position.z, ox = 4.4 - Math.abs(dx), oz = 2.1 - Math.abs(dz);
      if (ox <= 0 || oz <= 0) return;
      V.crash(Math.abs(G.speed) + 6); G.speed *= .6;
      if (ox < oz) { const s = Math.sign(dx) || 1; c.position.x -= s * ox; G.vel.x = s * 5; }
      else { const s = Math.sign(dz) || 1; p.z += s * oz * .5; c.position.z -= s * oz * .5; G.vel.z = s * 4; }
    });
    const top = 45 - damage * .12; if (G.speed > top) G.speed = top;
    if (Math.abs(G.speed) > 4) peds.forEach(k => { const dx = k.position.x - p.x, dz = k.position.z - p.z; if (dx * dx + dz * dz < 36) { k.position.z += (Math.sign(dz) || 1) * 8 * dt; k.position.x += Math.sign(dx) * 4 * dt; } });
    if (Math.hypot(p.x + 60, p.z - 22) < 4 && Math.abs(G.speed) < 6) damage = Math.max(0, damage - 40 * dt);
  }
  traffic.forEach(c => { const lane = c.dir > 0 ? 18.5 : 25.5; c.position.z += (lane - c.position.z) * Math.min(1, dt * .8); });
  ring.scale.setScalar(1 + Math.sin(time * 4) * .06);
  smoke.forEach(s => { s.visible = damage > 45; if (!s.visible) return; s.t += dt * .8; if (s.t > 1) { s.t = 0; s.position.set(p.x + Math.sin(car.rotation.y) * 1.8, 1.1, p.z + Math.cos(car.rotation.y) * 1.8); } s.position.y += dt * 2.2; s.position.x += dt * .7; s.scale.setScalar(.5 + s.t * 2.2); s.material.opacity = (1 - s.t) * damage / 160; });
  boats.forEach((b, i) => { const u = b.userData; b.position.x += u.dir * u.spd * dt; if (b.position.x * u.dir > 330) b.position.x = -330 * u.dir; b.position.y = -.9 + Math.sin(time * 1.8 + i) * .18; b.rotation.z = Math.sin(time * 1.3 + i) * .04; });
  if (ac) { engine.frequency.setTargetAtTime(45 + Math.abs(G.speed) * 3.2, ac.currentTime, .05); eg.gain.setTargetAtTime(driving ? .035 : 0, ac.currentTime, .1); }
  radio();
  tune.textContent = station ? '♪ ' + FM[station].n : '♪ R';
  fill.style.width = 100 - damage + '%'; fill.style.background = damage > 60 ? '#ff4060' : '#5dff9a';
};
})();
