'use strict';
(() => {
const { T, scene, std, mesh, box, blocks } = V, G = V.game, { car, hero } = G;
const $ = i => document.getElementById(i), lg = /lang=(en|de|fr)/.test(location.search) ? 1 : 0, t = s => s.split('|')[lg];
const who = { A: 'Aras', E: 'Elif', N: 'Nuri Reis', K: 'Karaca', B: 'Baba (kaset)|Dad (tape)' };
const M = [
['Eve Dönüş|Homecoming', ['N:Yedi yıl oldu Aras. Körfez aynı, sen değişmişsin.|Seven years, Aras. Same bay. Different man.', 'A:Babamın kaybolduğu gece gittim. Dönecek bir sebebim yoktu.|I left the night Dad vanished. I had nothing to come back to.', 'N:Artık var. Karaca kardeşinin evini alıyor. Limana gel.|You do now. Karaca is taking your sister’s house. Come to the harbor.'], [['go', 180, 24]]],
['Üç Kaset|Three Tapes', ['N:Baban süngerciydi. “Denizden payından fazlasını alan vurgun yer” derdi.|Your father dived for sponges. “Take more than your share,” he said, “and the sea strikes you.”', 'N:Üç kaset bıraktı. Sesini duymak istiyorsan topla.|He left three tapes. If you want to hear him, find them.'], [['go', 90, -40], ['go', -60, -100], ['go', -330, -280]]],
['Elif', ['B:Aras… ben dönemezsem, Elif’in elini bırakma.|Aras… if I don’t come back, don’t let go of Elif’s hand.', 'E:Abi? Adamları kapıda. Lütfen… bu sefer geç kalma!|Aras? His men are at the door. Please… don’t be late this time!'], [['go', -120, -40, 60]]],
['Paket|The Package', ['E:Yedi yıl her akşam limana baktım. Dönersin diye.|For seven years I watched the harbor every evening. In case you came.', 'A:Affet beni. Bu sefer kalıyorum.|Forgive me. This time I’m staying.', 'K:Ne duygusal. Ev borcu bu paketle kapanır. Polise yakalanma.|How touching. This package pays off the house. Don’t get caught.'], [['lose', 2], ['go', 480, -340]]],
['Defter|The Ledger', ['A:Paketin içinde balıkçıların parası vardı. Onları soydurdu bana.|That package was the fishermen’s money. He made me rob them.', 'N:Karaca her şeyi deftere yazar. Babanı da. Limandan al.|Karaca writes everything down. Your father too. Take the ledger from the port.'], [['foot', 270, 33], ['lose', 3]]],
['Son Dalış|The Last Dive', ['A:“Yusuf dalışta. Hava hortumu kesilecek.” …Baba.|“Yusuf is diving. Cut the air hose.” …Dad.', 'E:Çanta para dolu abi. Evimizi de ömrümüzü de kurtarır.|The bag is full of money. It could save the house. Save us.', 'N:Gün doğuyor. İskeleye gel. Ne yapacağını sen bileceksin.|The sun is coming up. Come to the pier. Only you can decide.'], [['foot', -240, 33]]]];
const END = [
['E:Elimizde hiçbir şey kalmadı.|We have nothing left.', 'A:İlk defa içim dolu.|For the first time, I feel full.', 'N:Baban yıllardır dipteydi oğlum. Bu sabah seninle yüzeye çıktı.|Your father has been down there for years, son. This morning he surfaced with you.'],
['A:Uzağa gideriz Elif. Kimse bulamaz.|We’ll go far away. No one will find us.', 'E:Babamın sözünü de mi burada bırakacağız?|Are we leaving Dad’s words behind too?', 'A:Vurgun dediği buymuş. İnsanı içinden vuruyor.|So this is what he meant. It strikes you from inside.']];
const LAST = 'B:Korkma oğlum. Yukarı yavaş çık. Acele edeni deniz affetmez.|Don’t be afraid, son. Come up slowly. The sea won’t forgive a rush.';
const actor = (shirt, hair) => { const p = G.makePerson(shirt); face(p, hair); p.visible = false; return p; };
function face(p, hair) { p.hair.color.setHex(hair).convertSRGBToLinear(); }
face(hero, 0x1b120c);
const cast = { E: actor(0xffc23d, 0x3a1c10), N: actor(0x2f6f73, 0xd8d8d8), K: actor(0x15131a, 0x08080a) };
const tuft = (p, y, z, sx, sy, sz) => mesh(new T.SphereGeometry(1, 16, 12), p.hair, 0, y, z, p).scale.set(sx, sy, sz);
tuft(cast.E, 1.82, -.13, .21, .32, .11); tuft(cast.N, 1.82, .13, .13, .09, .08);
const el = (css, parent = document.body) => { const d = document.createElement('div'); d.style.cssText = css; parent.appendChild(d); return d; };
const bars = [el('position:fixed;left:0;right:0;top:0;height:10vh;background:#000;display:none'), el('position:fixed;left:0;right:0;bottom:0;height:18vh;background:#000;display:none;text-align:center;font-size:17px;padding:2vh 8vw;box-sizing:border-box;cursor:pointer;z-index:5')];
const goalBox = el('position:fixed;left:14px;top:12px;font-weight:700;text-shadow:0 2px 6px #000'), choice = el('position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;z-index:6');
const beam = mesh(new T.CylinderGeometry(1.6, 1.6, 30, 20, 1, true), new T.MeshBasicMaterial({ color: new T.Color(3, 1.9, .3), transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), 0, 15, 0); beam.castShadow = false;
let i = 0, g = 0, lines = null, n = 0, age = 0, after, stars = 0, hide = 0, caught = 0, left = 0, base = new T.Vector3(), other = null, note = '', noteT = 0, on = false;
try { i = Math.min(5, +localStorage.getItem('vurgun.m') || 0); } catch (e) {}
const cops = [0, 1, 2].map(() => { const c = G.makeCar(0x10151f); mesh(box(1.5, .2, 1.9), std(0xf5f5f5, .2, .5), 0, 1.75, -.3, c); c.lamps = [-.4, .4].map((x, k) => mesh(box(.5, .22, .3), new T.MeshBasicMaterial({ color: k ? new T.Color(.2, .6, 6) : new T.Color(6, .2, .2) }), x, 1.95, -.3, c)); c.visible = false; return c; });
const solid = (x, z) => z > 36 || blocks.some(b => x > b[0] - 1.6 && x < b[1] + 1.6 && z > b[2] - 1.6 && z < b[3] + 1.6);
const street = z => z > -9 ? 22 : -40 - 60 * Math.max(0, Math.min(7, Math.round((-40 - z) / 60))), avenue = x => 60 * Math.round(x / 60);
function route(c, o) {
  const h = street(c.z), v = avenue(c.x), onH = Math.abs(c.z - h) < 8, onV = Math.abs(c.x - v) < 8;
  if (onH && h === street(o.z)) return { x: o.x, z: h };
  if (onV) return { x: v, z: v === avenue(o.x) ? o.z : street(o.z) };
  return onH ? { x: avenue(o.x), z: h } : { x: c.x, z: h };
}
V.route = route;
let grace = 0;
function wanted(k) { stars = k; hide = caught = 0; grace = 5; cops.forEach((c, j) => { c.visible = j < k; if (j < k) c.position.set(Math.max(-590, Math.min(590, car.position.x + (j % 2 ? -1 : 1) * (55 + j * 15))), .08, car.position.z > -9 ? 22 : -40 - 60 * Math.max(0, Math.min(7, Math.round((-40 - car.position.z) / 60)))); }); }
function play(list, done) { lines = list; n = age = 0; after = done; V.cine = true; beam.visible = false; wanted(0);
  G.speed = 0; G.vel.set(0, 0, 0); if (!saved) saved = hero.position.clone(); const p = G.inCar ? car.position : hero.position; base.set(p.x, .2, Math.min(33, p.z + 3.5)); hero.visible = true; hero.position.set(base.x - 1, .2, base.z); hero.rotation.y = Math.PI / 2 + .55;
  car.visible = false; G.traffic.forEach(c => c.visible = false); bars.forEach(b => b.style.display = 'block'); $('map').style.visibility = $('hud').style.visibility = 'hidden'; skipB.style.display = ''; cue(); }
function cue() { const s = lines[n][0]; if (other) other.visible = false; other = cast[s] || (s === 'A' ? cast[i > 2 && i !== 4 ? 'E' : 'N'] : null);
  if (other) { other.visible = true; other.position.set(base.x + 1, .2, base.z); other.rotation.y = -Math.PI / 2 - .55; } age = 0; }
function next() { if (!V.cine || !lines) return; if (age * 40 < t(lines[n].slice(2)).length) { age = 99; return; } if (++n < lines.length) return cue(); lines = null; V.cine = false; car.visible = true; G.traffic.forEach(c => c.visible = true); bars.forEach(b => b.style.display = 'none'); $('map').style.visibility = $('hud').style.visibility = ''; if (other) other.visible = false; hero.visible = !G.inCar; if (saved) { hero.position.copy(saved); saved = null; } skipB.style.display = 'none'; after(); }
let saved = null;
const skipB = document.createElement('button'); skipB.textContent = lg ? 'Skip ⏭' : 'Sahneyi geç ⏭'; skipB.style.cssText = 'position:fixed;right:10px;top:1vh;width:auto;padding:6px 12px;display:none;z-index:8'; skipB.onclick = () => { if (!lines) return; n = lines.length - 1; age = 99; next(); }; document.body.appendChild(skipB);
bars[1].onclick = next; addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) next(); });
function goal() { const q = M[i][2][g]; beam.visible = q[0] !== 'lose'; V.mark = beam.visible ? beam.position : null; if (beam.visible) beam.position.set(q[1], 15, q[2]); else wanted(q[1]); left = q[3] || 0; }
function start() { g = 0; V.nightOverride = i === 5 ? 0 : null; try { localStorage.setItem('vurgun.m', i); } catch (e) {} play(M[i][1], goal); }
function done() { if (++g < M[i][2].length) return goal(); V.reward?.(i); if (i < 5) { i++; return start(); }
  beam.visible = false; V.mark = null; V.cine = true; choice.style.display = 'flex'; }
['Parayı ailelere geri ver|Return the money', 'Parayı al ve git|Take it and leave'].forEach((s, k) => { const b = document.createElement('button'); b.textContent = t(s); choice.appendChild(b); b.onclick = () => { choice.style.display = 'none'; V.finale?.(k); play([...END[k], LAST], () => { V.ended?.(k); i = 0; on = false; V.nightOverride = 0; try { localStorage.removeItem('vurgun.m'); } catch (e) {} goalBox.textContent = 'VURGUN — ' + t('SON|THE END'); }); }; });
function fail(msg) { V.repair?.(); note = t(msg); noteT = 3; g = 0; wanted(0); goal(); }
const old = $('play').onclick; $('play').onclick = e => { old(e); if (!on && !V.guest && !V.free) { on = true; start(); } };
V.startFree = () => { V.free = true; V.nightOverride = 0; $('play').onclick(); goalBox.textContent = lg ? 'Free roam · N: day / night' : 'Serbest dünya · N: gündüz / gece'; };
const fb = document.createElement('button'); fb.textContent = lg ? 'FREE ROAM' : 'SERBEST DÜNYA'; fb.onclick = V.startFree; $('menu').appendChild(fb);
V.toggleNight = () => { if (V.free) V.nightOverride = V.nightOverride ? 0 : 1; };
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'n') V.toggleNight(); });
const eye = new T.Vector3(), aim = new T.Vector3();
const prev = V.tick;
V.tick = (dt, time) => {
  prev(dt, time);
  if (lines) {
    age += dt; const line = lines[n], s = line[0], text = t(line.slice(2)), talker = s === 'A' ? hero : cast[s];
    bars[1].textContent = t(who[s]) + ': ' + text.slice(0, age * 40 | 0) + '  ▸';
    [hero, other].forEach(p => { if (p) { p.walk(time * 1.4, .04); p.mouth.scale.y = .011; } });
    if (talker && age * 40 < text.length) talker.mouth.scale.y = .012 + Math.abs(Math.sin(time * 13)) * .03;
    if (talker) { talker.limbs[3][0].rotation.x = -.55 - Math.sin(time * 3) * .25; talker.limbs[3][1].rotation.x = -.8; }
    const d = age * .06, side = talker === hero ? -1 : 1;
    if (!talker) { eye.set(base.x - 4 + d * 3, 2.6, base.z - 4); aim.set(base.x, 2, base.z + 30); }
    else if (n === 0) { eye.set(base.x - 3 + d * 4, 2.3, base.z - 5 + d); aim.set(base.x, 1.5, base.z); }
    else { eye.set(base.x - side * (1.3 - d), 2.05, base.z - 1.9 + d); aim.set(base.x + side * .8, 1.8, base.z); }
    G.cam.position.copy(eye); G.cam.lookAt(aim); return;
  }
  if (!on || V.cine) return;
  const p = G.inCar ? car.position : hero.position, q = M[i][2][g];
  noteT -= dt; let info = '';
  if (q[0] === 'lose') { info = (G.inCar ? t('Polisi atlat|Lose the police') : t('Arabana bin (E) ve kaç|Get to your car (E) and run')) + ' ' + '★'.repeat(stars); if (!stars) return done(); }
  else {
    const d = Math.hypot(p.x - q[1], p.z - q[2]), mate = (V.others || []).some(o => (q[0] !== 'foot' || !o.car) && Math.hypot(o.x - q[1], o.z - q[2]) < 5); info = (q[0] === 'foot' ? t('Arabadan in (E), ışığa yürü|Get out (E), walk to the light') : t('Işığa git|Reach the light')) + ' · ' + (d | 0) + ' m';
    if (q[3]) { left -= dt; info += ' · ' + Math.ceil(left) + ' s'; if (left <= 0) return fail('Geç kaldın. Tekrar dene.|Too late. Try again.'); }
    if (mate || (d < 5 && (q[0] !== 'foot' || !G.inCar))) return done();
  }
  goalBox.textContent = (i + 1) + '/6 ' + t(M[i][0]) + ' — ' + (noteT > 0 ? note : info);
  if (!stars) return;
  let near = 1e9; grace -= dt;
  cops.slice(0, stars).forEach((c, j) => {
    const far = o => Math.hypot(o.x - c.position.x, o.z - c.position.z), goal = (V.others || []).reduce((a, o) => far(o) < far(a) ? o : a, p);
    const dx = goal.x - c.position.x, dz = goal.z - c.position.z, d = Math.hypot(dx, dz) || 1; near = Math.min(near, d);
    const w = route(c.position, goal), mx = w.x - c.position.x, mz = w.z - c.position.z, len = Math.hypot(mx, mz), step = Math.min(len, Math.max(0, d - 3), (24 + j * 3) * dt);
    if (step > 0 && grace <= 0) { c.position.x += mx / len * step; c.position.z += mz / len * step; c.rotation.y = Math.atan2(mx, mz); }
    c.lamps.forEach((l, k) => l.visible = (time * 6 | 0) % 2 === k);
  });
  hide = near > 60 ? hide + dt : 0; if (hide > 4) wanted(0);
  caught = cops.slice(0, stars).some(c => c.position.distanceTo(p) < 5) && (!G.inCar || Math.abs(G.speed) < 3) ? caught + dt : 0; if (caught > 2.5) fail('Yakalandın. Tekrar dene.|Busted. Try again.');
};
V.cops = cops;
const state = () => ({ free: !!V.free, i, g, stars: on ? stars : 0, line: lines ? lines[n] : '', cops: cops.map(c => [c.position.x, c.position.z, c.rotation.y]) });
function mirror(w) {
  if (w.free) { beam.visible = false; V.mark = null; goalBox.textContent = ''; bars[1].style.display = 'none'; cops.forEach(c => c.visible = false); return; }
  const q = M[w.i]?.[2][w.g]; if (!q) return;
  cops.forEach((c, j) => { c.visible = j < w.stars && !!w.cops[j]; if (c.visible) { c.position.set(w.cops[j][0], .08, w.cops[j][1]); c.rotation.y = w.cops[j][2]; c.lamps.forEach((l, k) => l.visible = (performance.now() / 160 | 0) % 2 === k); } });
  beam.visible = q[0] !== 'lose' && !w.line; V.mark = beam.visible ? beam.position : null; if (beam.visible) beam.position.set(q[1], 15, q[2]);
  goalBox.textContent = (w.i + 1) + '/6 ' + t(M[w.i][0]) + (q[0] === 'lose' ? ' — ' + '★'.repeat(w.stars) : '');
  bars[1].style.display = w.line ? 'block' : 'none'; if (w.line) bars[1].textContent = t(who[w.line[0]] || '') + ': ' + t(w.line.slice(2));
}
V.story = { state, mirror, next, clear: () => wanted(0), get done() { return !on; }, choose: () => { if (choice.style.display === 'flex') choice.children[0].onclick(); } };
})();
