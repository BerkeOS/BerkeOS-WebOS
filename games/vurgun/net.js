'use strict';
(() => {
const G = V.game, $ = i => document.getElementById(i), tr = !/lang=(en|de|fr)/.test(location.search);
const send = m => window.parent.postMessage(m, location.protocol==='file:'?'*':location.origin);
let role = null, me = 0, players = [], world = null, age = 0, clock = 0, lastI = null;
const actors = new Map(), trail = [], COLORS = [0xd8262f, 0x1f6fe0, 0x12a67a, 0xf2b01e];
const b = document.createElement('button'); b.textContent = tr ? 'ÇOK OYUNCULU' : 'MULTIPLAYER'; b.onclick = () => send({ vurgun: 'lobby' }); $('menu').appendChild(b);
function actor(id) {
  if (!actors.has(id)) { const car = G.makeCar(COLORS[id % 4]), man = G.makePerson(COLORS[id % 4]); car.visible = man.visible = false; actors.set(id, { car, man }); }
  return actors.get(id);
}
addEventListener('message', e => {
  const d = e.data; if (e.source !== window.parent || !d) return;
  if (d.os === 'solo') { if (role === 'guest') return location.reload(); role = world = null; V.others = []; actors.forEach(a => a.car.visible = a.man.visible = false); }
  if (d.os !== 'net') return;
  role = d.role; me = d.me; players = d.players; world = d.world; age = 0; V.guest = role === 'guest';
  if (!G.playing) $('play').onclick();
  if (V.guest && world) { if (lastI !== null && world.i === lastI + 1) V.reward(lastI); lastI = world.i; }
});
function bot(k) { const p = trail[Math.max(0, trail.length - 1 - 8 * (k + 1))]; return p && { x: p.x, z: p.z, r: p.r, car: 1 }; }
const prev = V.tick;
V.tick = (dt, time) => {
  prev(dt, time); if (!G.playing) return;
  const self = G.inCar ? G.car : G.hero, pos = { x: self.position.x, z: self.position.z, r: self.rotation.y, car: G.inCar ? 1 : 0 };
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(pos.x - last.x, pos.z - last.z) > 1) { trail.push(pos); if (trail.length > 60) trail.shift(); }
  V.online = !!role;
  if (!role) return;
  age += dt; const others = []; let bots = 0;
  players.forEach(pl => {
    if (pl.id === me) return;
    const p = pl.bot ? (V.guest ? world?.bots[bots++] : bot(bots++)) : pl.pos, a = actor(pl.id);
    if (!p) return;
    const o = p.car === 0 ? a.man : a.car, k = Math.min(1, dt * 10);
    a.man.visible = o === a.man; a.car.visible = o === a.car;
    o.position.x += (p.x - o.position.x) * k; o.position.z += (p.z - o.position.z) * k; o.position.y = .08; o.rotation.y = p.r;
    if (o === a.man) a.man.walk(time * 8, .5);
    others.push({ x: p.x, z: p.z, car: p.car !== 0, bot: pl.bot });
  });
  V.others = V.guest ? [] : others.filter(o => !o.bot);
  if (V.guest && world) {
    V.nightOverride = world.night;
    G.traffic.forEach((c, j) => { if (world.tr[j] !== undefined) c.position.x = world.tr[j] + c.dir * 13 * Math.min(age, .3); });
    V.story.mirror(world);
  }
  clock += dt; if (clock < .1) return; clock = 0;
  let mine = null;
  if (role !== 'guest') mine = Object.assign(V.story.state(), { night: V.U.night.value, tr: G.traffic.map(c => c.position.x), bots: players.filter(p => p.bot).map((p, k) => bot(k)).filter(Boolean) });
  send({ vurgun: 'net', d: { pos, world: mine } });
};
})();
