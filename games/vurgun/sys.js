'use strict';
(() => {
const G = V.game, { car, hero } = G, $ = i => document.getElementById(i), tr = !/lang=(en|de|fr)/.test(location.search);
const solid = (x, z) => z > 36 || Math.abs(x) > 604 || z < -498 || V.blocks.some(b => x > b[0] - 1.6 && x < b[1] + 1.6 && z > b[2] - 1.6 && z < b[3] + 1.6);
const street = z => z > -9 ? 22 : -40 - 60 * Math.max(0, Math.min(7, Math.round((-40 - z) / 60)));
function recall() { const p = (G.inCar ? car : hero).position; car.position.set(Math.max(-600, Math.min(600, p.x + (G.inCar ? 0 : 3))), .08, street(p.z)); G.speed = 0; G.vel.set(0, 0, 0); }
const menu = document.createElement('div');
menu.style.cssText = 'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:#10051fcc;z-index:9';
document.body.appendChild(menu);
const add = (a, b, fn, solo) => { const e = document.createElement('button'); e.textContent = tr ? a : b; e.onclick = () => { pause(false); fn(); }; menu.appendChild(e); if (solo) e.dataset.solo = 1; };
const forget = () => { try { localStorage.removeItem('vurgun.m'); } catch (e) {} };
add('Devam et', 'Resume', () => {});
add('Aracı yola getir (T)', 'Bring car to road (T)', recall);
add('Gündüz / gece (serbest mod)', 'Day / night (free roam)', () => V.toggleNight());
add('Ana menü', 'Main menu', () => location.reload(), true);
add('Yeni oyun', 'New game', () => { forget(); location.reload(); }, true);
add('Grafik seviyesi', 'Graphics level', () => $('gfx').click());
function pause(v) {
  if (v && (!G.playing || V.cine)) return;
  menu.style.display = v ? 'flex' : 'none'; V.paused = v && !V.online;
  menu.querySelectorAll?.('[data-solo]').forEach(e => e.style.display = V.online ? 'none' : '');
}
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') pause(menu.style.display !== 'flex'); else if (k === 't' && G.playing && !V.cine) recall(); }, true);
const pb = document.createElement('button'); pb.textContent = '❚❚'; pb.style.cssText = 'position:fixed;right:10px;top:10px;width:46px;padding:8px;display:none'; pb.onclick = () => pause(true); document.body.appendChild(pb);
addEventListener('pointerdown', () => focus()); addEventListener('contextmenu', e => e.preventDefault?.());
const prev = V.tick;
V.tick = (dt, time) => {
  prev(dt, time);
  pb.style.display = G.playing && !V.cine ? '' : 'none';
  if (!G.playing) return;
  if (solid(car.position.x, car.position.z)) recall();
  if (!G.inCar && !V.cine && solid(hero.position.x, hero.position.z)) hero.position.set(car.position.x, .1, car.position.z);
};
})();
