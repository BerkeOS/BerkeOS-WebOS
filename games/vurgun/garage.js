'use strict';
(() => {
const G = V.game, { car } = G, $ = i => document.getElementById(i), tr = !/lang=(en|de|fr)/.test(location.search);
const COLORS = [0xd8262f, 0x1f6fe0, 0xf2b01e, 0x12a67a, 0x7b3fe4, 0x111218, 0xf4f4f6, 0xff2e93], PRICE = 40;
let owned = [0], cur = 0, balance = null, open = false, fromMenu = false;
const send = m => window.parent.postMessage(m, location.protocol==='file:'?'*':location.origin);
const panel = document.createElement('div'), info = document.createElement('div'), row = document.createElement('div');
panel.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:14px;text-align:center;background:#10051fd9;display:none;z-index:7'; panel.append(info, row); document.body.appendChild(panel);
const button = (text, css, fn, to) => { const b = document.createElement('button'); b.textContent = text; b.style.cssText = css; b.onclick = fn; to.appendChild(b); return b; };
const swatches = COLORS.map((c, i) => button('', 'width:54px;height:44px;margin:5px;background:#' + c.toString(16).padStart(6, '0'), () => send({ vurgun: 'color', i }), row));
button(tr ? 'Kapat' : 'Close', 'width:auto', () => show(false), panel);
function draw() {
  car.paint.color.setHex(COLORS[cur]).convertSRGBToLinear();
  info.textContent = (tr ? 'GARAJ' : 'GARAGE') + (balance === null ? '' : ' · BerkeCoin: ' + balance);
  swatches.forEach((b, i) => { b.textContent = i === cur ? '✓' : owned.includes(i) ? '' : PRICE; b.style.textShadow = '0 1px 3px #000'; });
}
function show(v) {
  if (v === open || (v && V.cine)) return; open = v; V.cine = v; panel.style.display = v ? 'block' : 'none';
  if (v) { fromMenu = !G.playing; $('menu').classList.add('off'); draw(); } else if (fromMenu) $('menu').classList.remove('off');
}
button(tr ? 'GARAJ' : 'GARAGE', '', () => show(true), $('menu'));
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'escape') show(false); else if (k === 'g' && G.playing && G.inCar && Math.hypot(car.position.x + 60, car.position.z - 22) < 6) show(!open); });
addEventListener('message', e => {
  const d = e.data; if (e.source !== window.parent || !d || d.os !== 'state') return;
  balance = d.balance; owned = d.owned; cur = d.color; draw();
});
send({ vurgun: 'ready' });
V.reward = i => send({ vurgun: 'mission', i });
V.ended = k => send({ vurgun: 'end', k });
V.finale = k => {
  V.radioOff(); const ac = V.audio(); if (!ac) return;
  const at = ac.currentTime + .1, hz = n => 220 * 2 ** (n / 12), chords = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
  const tune = [12, 15, 19, 17, 15, 12, 8, 12, 10, 15, 19, 22, 17, 14, 10, 14];
  for (let r = 0; r < 2; r++) chords.forEach((c, b) => {
    const t = at + (r * 4 + b) * 3.2;
    c.forEach((n, j) => V.tone(hz(n), t + j * .08, 3.1, 'sine', .07)); V.tone(hz(c[0] - 12), t, 3, 'triangle', .1);
    for (let m = 0; m < 4; m++) V.tone(hz(tune[b * 4 + m] + (r && !k ? 3 : 0)), t + m * .8, 1.3, 'triangle', .08);
  });
  (k ? [0, 3, 7, 12] : [3, 7, 10, 15]).forEach((n, j) => V.tone(hz(n), at + 25.6 + j * .25, 5, 'sine', .1));
};
const prev = V.tick;
V.tick = (dt, time) => {
  prev(dt, time); if (!open) return;
  const a = time * .35, p = car.position; G.cam.position.set(p.x + Math.sin(a) * 7.5, 3.2, p.z + Math.cos(a) * 7.5); G.cam.lookAt(p.x, .4, p.z);
};
})();
