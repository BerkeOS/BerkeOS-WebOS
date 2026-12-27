(function () {
  'use strict';
  const BC = window.BC, G = BC.Game, B = BC.B, I = BC.I, D = BC.DEFS, c = BC.atlas.getContext('2d'), rnd = BC.mulberry32(9001);
  let next = 180;
  const px = (x, y, col, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
  function tile(name, fn) {
    const i = next++;
    c.save(); c.translate((i % 16) * 16, (i / 16 | 0) * 16); fn(); c.restore();
    return (BC.TILES[name] = i);
  }
  const fill = cols => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, cols[rnd() * cols.length | 0]); };
  const spots = (col, n) => { for (let i = 0; i < n; i++) px(rnd() * 12 | 0, rnd() * 12 | 0, col, 3 + (rnd() * 2 | 0), 3); };
  const eyes = (a, b) => { px(2, 5, a, 4, 3); px(10, 5, a, 4, 3); px(4, 6, b, 2, 2); px(10, 6, b, 2, 2); };
  [
    ['sheep', ['#eeeae0', '#ddd8cc', '#f8f5ee'], ['#c9a98a', '#b99877'], () => { px(0, 0, '#eeeae0', 16, 3); eyes('#fff', '#222'); px(6, 11, '#8a5f55', 4, 2); }],
    ['pig', ['#eea4a4', '#e89696', '#f3b1b1'], ['#eea4a4', '#e89696'], () => { eyes('#fff', '#222'); px(4, 9, '#d66f7c', 8, 5); px(5, 11, '#7a2f3a', 2, 2); px(9, 11, '#7a2f3a', 2, 2); }],
    ['cow', ['#5a3b28', '#4f3322', '#65432e'], ['#5a3b28', '#4f3322'], () => { px(6, 0, '#eee', 4, 9); eyes('#fff', '#111'); px(3, 10, '#d9a89a', 10, 5); px(5, 12, '#5b3a34', 2, 2); px(9, 12, '#5b3a34', 2, 2); }],
    ['chicken', ['#fafafa', '#ececec'], ['#fafafa', '#f0f0f0'], () => { eyes('#222', '#000'); px(5, 8, '#f0a020', 6, 4); px(6, 12, '#d03030', 4, 3); }],
    ['zombie', ['#2e8f8a', '#287c78', '#35a09a'], ['#5f9148', '#54823f', '#6aa052'], () => { px(0, 0, '#2f4d22', 16, 3); eyes('#111', '#c33'); px(5, 11, '#23371a', 6, 2); }],
    ['spider', ['#2b2524', '#1f1a1a', '#3a302d'], ['#2b2524', '#3a302d'], () => { eyes('#e22', '#ff8'); px(6, 3, '#e22', 1, 2); px(9, 3, '#e22', 1, 2); px(5, 11, '#ddd', 1, 3); px(10, 11, '#ddd', 1, 3); }]
  ].forEach(m => {
    tile('m_' + m[0], () => { fill(m[1]); if (m[0] === 'cow') spots('#ece7df', 5); if (m[0] === 'zombie') spots('#245f5c', 3); });
    tile('m_' + m[0] + '_h', () => fill(m[2]));
    tile('m_' + m[0] + '_h_f', () => { fill(m[2]); m[3](); });
  });

  const NAMES = {
    31: ['Kiraz Yaprağı', 'Cherry Leaves', 'Kirschblätter', 'Feuilles de cerisier'],
    32: ['Sonbahar Yaprağı', 'Autumn Leaves', 'Herbstlaub', 'Feuilles d’automne'],
    130: ['Tahta Kılıç', 'Wooden Sword', 'Holzschwert', 'Épée en bois'],
    131: ['Taş Kılıç', 'Stone Sword', 'Steinschwert', 'Épée en pierre'],
    132: ['Demir Kılıç', 'Iron Sword', 'Eisenschwert', 'Épée en fer'],
    133: ['Elmas Kılıç', 'Diamond Sword', 'Diamantschwert', 'Épée en diamant'],
    134: ['Yay', 'Bow', 'Bogen', 'Arc'],
    135: ['Ok', 'Arrow', 'Pfeil', 'Flèche'],
    136: ['Elmalı Turta', 'Apple Pie', 'Apfelkuchen', 'Tarte aux pommes']
  };
  const oldName = BC.name;
  BC.name = id => NAMES[id] ? NAMES[id][Math.max(0, BC.LANGS.indexOf(BC.getLang()))] : oldName(id);

  [[31, 'cherry', ['#f4a9c8', '#ee8fb8', '#ffc4da', '#d9739f']], [32, 'autumn', ['#d9771f', '#c4521c', '#e8a02a', '#a93e18']]].forEach(l => {
    const t = tile(l[1], () => { fill(l[2]); for (let i = 0; i < 24; i++) c.clearRect(rnd() * 16 | 0, rnd() * 16 | 0, 1, 1); });
    D[l[0]] = Object.assign({}, D[B.LEAVES], { id: l[0], key: l[1], tiles: [t, t, t, t, t, t], icon: t });
    BC.CREATIVE_LIST.push(l[0]);
  });
  const line = (x, y, dx, dy, n, col) => { for (let i = 0; i < n; i++) px(x + dx * i, y + dy * i, col, 2, 1); };
  function item(id, key, draw, o) {
    const t = tile('i_' + key, draw);
    D[id] = Object.assign({ id: id, key: key, nameKey: 'i.' + key, isBlock: false, icon: t, cat: 'tools' }, o);
    BC.CREATIVE_LIST.push(id);
  }
  [['#b8945a', B.PLANKS], ['#9a9a9a', B.COBBLE], ['#e8e8e8', I.IRON], ['#4be6ef', I.DIAMOND]].forEach((m, i) => {
    item(130 + i, 'sword' + i, () => { line(6, 9, 1, -1, 8, m[0]); line(7, 9, 1, -1, 8, '#555'); line(3, 8, 1, 1, 6, '#5b4220'); line(2, 13, 1, -1, 3, '#8a6b3a'); }, { tool: 'sword', tier: i + 1 });
    BC.RECIPES.push([130 + i, 1, [[m[1], 2], [I.STICK, 1]]]);
  });
  item(134, 'bow', () => { line(3, 2, 1, 0, 7, '#8a5a2a'); line(9, 3, 1, 1, 4, '#8a5a2a'); line(12, 6, 0, 1, 8, '#8a5a2a'); line(3, 3, 1, 1, 10, '#ddd'); }, {});
  item(135, 'arrow', () => { line(3, 12, 1, -1, 9, '#8a6b3a'); px(11, 2, '#bbb', 3, 3); px(2, 11, '#eee', 2, 4); px(3, 13, '#eee', 3, 2); }, {});
  item(136, 'pie', () => { px(2, 8, '#b9772f', 12, 5); px(3, 6, '#e3a84e', 10, 3); for (let x = 3; x < 13; x += 3) px(x, 6, '#c0392b', 2, 2); }, { cat: 'food', food: 10 });
  BC.RECIPES.push([134, 1, [[I.STICK, 3], [B.WOOL_WHITE, 2]]], [135, 4, [[I.STICK, 1], [B.COBBLE, 1]]], [136, 1, [[I.APPLE, 3], [B.PLANKS, 1]]]);

  const gen = BC.World.prototype.generate;
  BC.World.prototype.generate = function (cx, cz) {
    const had = this.getChunk(cx, cz), ch = gen.call(this, cx, cz);
    if (had || this.type === 'flat') return ch;
    const ed = this.edits.get(ch.key);
    for (let k = 0; k < ch.blocks.length; k++) {
      if (ch.blocks[k] !== B.LEAVES || (ed && ed.has(k))) continue;
      const x = cx * 16 + (k & 15), z = cz * 16 + (k >> 4 & 15), v = this.nT.n2(x * 0.012 + 40, z * 0.012 - 40);
      if (v > 0.22) ch.blocks[k] = 31; else if (v < -0.22 && this.column(x, z).biome !== 2) ch.blocks[k] = 32;
    }
    return ch;
  };

  let shots = [], cool = 0;
  const interact = G.interact;
  G.interact = function (dt) {
    const held = this.inv.held();
    cool -= dt;
    if (!held || held.id !== 134 || !BC.Input.mouse[2]) return interact.call(this, dt);
    if (cool > 0 || (this.mode !== 'creative' && !this.inv.remove(135, 1))) return;
    cool = 0.6; this.swing = 1;
    const e = this.eyePos(), d = this.lookDir();
    shots.push({ x: e[0], y: e[1] - 0.15, z: e[2], vx: d[0] * 26, vy: d[1] * 26, vz: d[2] * 26, life: 3, w: this.world });
    BC.Audio.click();
  };
  const update = G.updateEntities;
  G.updateEntities = function (dt) {
    update.call(this, dt);
    shots = shots.filter(a => {
      if (a.w !== this.world) return false;
      for (let i = 0; i < 4; i++) {
        a.x += a.vx * dt / 4; a.y += a.vy * dt / 4; a.z += a.vz * dt / 4;
        const m = this.mobList().find(m => m.hp > 0 && Math.hypot(m.x - a.x, m.z - a.z) < m.k.s + 0.25 && a.y > m.y && a.y < m.y + (m.k.tall ? 1.6 : m.k.s * 2.8));
        if (m) {
          this.hurtMob(m, 6, a.vx, a.vz);
          return false;
        }
        const d = D[a.w.getBlock(Math.floor(a.x), Math.floor(a.y), Math.floor(a.z))];
        if (d && d.solid) return false;
      }
      a.vy -= 12 * dt;
      return (a.life -= dt) > 0;
    });
  };
  const dyn = G.buildDyn;
  G.buildDyn = function (yaw, now) {
    dyn.call(this, yaw, now);
    for (const a of shots) for (let i = 0; i < 4; i++) BC.Mesher.pushCube(this.dyn, a.x - a.vx * i * 0.006, a.y - a.vy * i * 0.006, a.z - a.vz * i * 0.006, 0.035, null, 0, 1, 1, BC.TILES[i ? 'planks' : 'stone']);
  };

  const btn = document.createElement('div');
  btn.className = 'tbtn sm'; btn.textContent = 'POV'; btn.style.right = '24px'; btn.style.top = '120px';
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); });
  document.getElementById('touch').appendChild(btn);
})();
