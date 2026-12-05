(function () {
  'use strict';
  const BC = window.BC = window.BC || {};

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  BC.mulberry32 = mulberry32;

  const TILE = 16, GRID = 16, ATLAS = TILE * GRID;
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = ATLAS;
  const actx = atlas.getContext('2d');
  const TILES = {};
  let tileCount = 0;
  const rnd = mulberry32(20240607);

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * f | 0));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * f | 0));
    const b = Math.max(0, Math.min(255, (n & 255) * f | 0));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function tile(name, fn) {
    const i = tileCount++;
    const tx = (i % GRID) * TILE, ty = ((i / GRID) | 0) * TILE;
    actx.save();
    actx.translate(tx, ty);
    actx.beginPath(); actx.rect(0, 0, TILE, TILE); actx.clip();
    fn(actx);
    actx.restore();
    TILES[name] = i;
    return i;
  }
  const P = (c, x, y, col, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
  function noiseFill(c, cols) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(c, x, y, cols[(rnd() * cols.length) | 0]);
  }
  function blobs(c, n, col, maxw) {
    for (let i = 0; i < n; i++) {
      const x = (rnd() * 13) | 0, y = (rnd() * 13) | 0, w = 1 + ((rnd() * maxw) | 0), h = 1 + ((rnd() * 2) | 0);
      P(c, x, y, col, w, h);
    }
  }

  tile('grass_top', c => noiseFill(c, ['#5d9b3a', '#66a843', '#559133', '#6aae46', '#5a983a']));
  tile('dirt', c => noiseFill(c, ['#866043', '#8d6849', '#7a563b', '#926c4c', '#6f4e35']));
  tile('grass_side', c => {
    noiseFill(c, ['#866043', '#8d6849', '#7a563b', '#926c4c', '#6f4e35']);
    const g = ['#5d9b3a', '#66a843', '#559133', '#6aae46'];
    for (let x = 0; x < 16; x++) {
      const d = 3 + ((rnd() * 3) | 0);
      for (let y = 0; y < d; y++) P(c, x, y, g[(rnd() * g.length) | 0]);
    }
  });
  tile('stone', c => { noiseFill(c, ['#7d7d7d', '#868686', '#747474', '#808080', '#6e6e6e']); blobs(c, 5, '#6a6a6a', 2); });
  tile('cobble', c => {
    const seeds = []; for (let i = 0; i < 9; i++) seeds.push([rnd() * 16, rnd() * 16, 0.82 + rnd() * 0.3]);
    const near = (x, y) => {
      let b = 0, bd = 1e9;
      for (let i = 0; i < seeds.length; i++) {
        let dx = Math.abs(x - seeds[i][0]); if (dx > 8) dx = 16 - dx;
        let dy = Math.abs(y - seeds[i][1]); if (dy > 8) dy = 16 - dy;
        const d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; }
      }
      return b;
    };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const k = near(x, y);
      const edge = near(x + 1, y) !== k || near(x, y + 1) !== k;
      P(c, x, y, edge ? '#505050' : shade('#808080', seeds[k][2] + (rnd() - 0.5) * 0.08));
    }
  });
  tile('log_side', c => {
    const cols = ['#5c4423', '#6b4f2a', '#4f3a1d', '#745730', '#654a27'];
    for (let x = 0; x < 16; x++) {
      const base = cols[(rnd() * cols.length) | 0];
      for (let y = 0; y < 16; y++) P(c, x, y, rnd() < 0.2 ? cols[(rnd() * cols.length) | 0] : base);
    }
  });
  tile('log_top', c => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      let col = '#b8945a';
      if (d > 6.6) col = '#5c4423';
      else if (Math.abs(d - 4.5) < 0.6 || Math.abs(d - 2) < 0.6) col = '#a07c46';
      P(c, x, y, rnd() < 0.1 ? '#c4a26a' : col);
    }
  });
  tile('leaves', c => {
    noiseFill(c, ['#2f7a28', '#38862f', '#2a6e23', '#3f9236', '#34802b']);
    for (let i = 0; i < 26; i++) { const x = (rnd() * 16) | 0, y = (rnd() * 16) | 0; c.clearRect(x, y, 1, 1); }
  });
  tile('sand', c => noiseFill(c, ['#dbd3a0', '#e3dcae', '#d3cb97', '#e8e1b6', '#d9d09b']));
  tile('planks', c => {
    P(c, 0, 0, '#a9814a', 16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (rnd() < 0.35) P(c, x, y, rnd() < 0.5 ? '#b38a52' : '#9c7642');
    for (let r = 0; r < 4; r++) { P(c, 0, r * 4 + 3, '#7e5c30', 16, 1); const off = (r % 2) * 8 + 4; P(c, off, r * 4, '#7e5c30', 1, 3); }
  });
  tile('bedrock', c => noiseFill(c, ['#2b2b2b', '#363636', '#222222', '#404040', '#1a1a1a']));
  tile('water', c => {
    c.fillStyle = 'rgba(40,90,220,0.74)'; c.fillRect(0, 0, 16, 16);
    for (let i = 0; i < 40; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(110,160,255,0.55)' : 'rgba(20,60,190,0.5)'; c.fillRect((rnd() * 16) | 0, (rnd() * 16) | 0, 2, 1); }
  });
  tile('snow', c => noiseFill(c, ['#f4f8fb', '#ffffff', '#e9f0f6', '#f0f4f8']));
  tile('snow_side', c => {
    noiseFill(c, ['#866043', '#8d6849', '#7a563b', '#926c4c', '#6f4e35']);
    for (let x = 0; x < 16; x++) { const d = 4 + ((rnd() * 3) | 0); for (let y = 0; y < d; y++) P(c, x, y, rnd() < 0.2 ? '#e4ecf3' : '#fafcff'); }
  });
  tile('cactus_side', c => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) P(c, x, y, (x === 0 || x === 15) ? '#1f5a22' : (x % 4 === 2 ? '#2b7a2f' : '#33893a'));
    for (let i = 0; i < 14; i++) P(c, 1 + ((rnd() * 14) | 0), (rnd() * 16) | 0, '#0f3a12');
  });
  tile('cactus_top', c => {
    P(c, 0, 0, '#1f5a22', 16, 16); P(c, 1, 1, '#3a9a42', 14, 14); P(c, 7, 2, '#2b7a2f', 2, 12); P(c, 2, 7, '#2b7a2f', 12, 2);
  });
  tile('glass', c => {
    c.fillStyle = 'rgba(190,230,245,0.18)'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = 'rgba(225,245,250,0.95)';
    c.fillRect(0, 0, 16, 1); c.fillRect(0, 15, 16, 1); c.fillRect(0, 0, 1, 16); c.fillRect(15, 0, 1, 16);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 5; i++) c.fillRect(2 + i, 4 + i - 2 > 0 ? 4 + i - 2 : 1, 1, 1);
    c.fillRect(3, 7, 1, 1); c.fillRect(4, 8, 1, 1); c.fillRect(11, 12, 1, 1); c.fillRect(12, 13, 1, 1);
  });
  function ore(name, col, lite) {
    tile(name, c => {
      noiseFill(c, ['#7d7d7d', '#868686', '#747474', '#808080', '#6e6e6e']);
      for (let i = 0; i < 6; i++) {
        const x = 1 + ((rnd() * 12) | 0), y = 1 + ((rnd() * 12) | 0);
        P(c, x, y, col, 2, 2); P(c, x + 1, y + 1, col, 1, 1); if (rnd() < 0.6) P(c, x, y, lite, 1, 1);
      }
    });
  }
  ore('coal_ore', '#1c1c1c', '#3a3a3a');
  ore('iron_ore', '#d6a98c', '#f0cfb6');
  ore('gold_ore', '#f4d21f', '#fff59a');
  ore('diamond_ore', '#43dfe9', '#c8fcff');
  tile('gravel', c => { noiseFill(c, ['#8a8383', '#7a7474', '#9a9393', '#6e6868', '#857e7e']); blobs(c, 9, '#5d5858', 2); blobs(c, 5, '#aaa3a3', 2); });
  tile('sandstone_side', c => {
    noiseFill(c, ['#d8c98a', '#dccf92', '#d2c383', '#d9cc8e']);
    P(c, 0, 3, '#c0b074', 16, 1); P(c, 0, 12, '#c0b074', 16, 1); P(c, 0, 4, '#e6da9f', 16, 1);
  });
  tile('sandstone_top', c => noiseFill(c, ['#dccf92', '#e2d69b', '#d8cb8c', '#e0d398']));
  tile('bricks', c => {
    P(c, 0, 0, '#b9b0a8', 16, 16);
    for (let r = 0; r < 4; r++) {
      const off = (r % 2) * 4;
      for (let x = -4; x < 16; x += 8) {
        const bx = x + off;
        for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 7; xx++) {
          const X = bx + xx; if (X < 0 || X > 15) continue;
          P(c, X, r * 4 + yy, rnd() < 0.3 ? '#a94c3a' : '#9b4332');
        }
      }
    }
  });
  tile('tallgrass', c => {
    const g = ['#4f8f2f', '#5fa23a', '#437d28', '#6ab044'];
    for (let i = 0; i < 7; i++) {
      const x = 1 + ((rnd() * 14) | 0), h = 6 + ((rnd() * 8) | 0), lean = rnd() < 0.5 ? -1 : 1;
      for (let y = 0; y < h; y++) {
        const xx = x + (y > h * 0.6 ? lean * (y - h * 0.6) / 3 | 0 : 0);
        P(c, xx, 15 - y, g[(rnd() * g.length) | 0]);
      }
    }
  });
  function flower(name, petal, center) {
    tile(name, c => {
      for (let y = 7; y < 16; y++) P(c, 7, y, '#3f7d2a');
      P(c, 6, 11, '#4f9a35', 1, 1); P(c, 5, 12, '#4f9a35', 1, 1); P(c, 8, 13, '#4f9a35', 1, 1); P(c, 9, 12, '#4f9a35', 1, 1);
      P(c, 6, 3, petal, 3, 4); P(c, 5, 4, petal, 5, 2); P(c, 7, 4, center, 1, 2);
    });
  }
  flower('rose', '#d62d2d', '#7b0f0f');
  flower('dandelion', '#f6d51e', '#c79a00');
  tile('lamp', c => {
    P(c, 0, 0, '#8a5a1a', 16, 16); P(c, 1, 1, '#f2c44a', 14, 14);
    P(c, 7, 1, '#8a5a1a', 2, 14); P(c, 1, 7, '#8a5a1a', 14, 2);
    P(c, 2, 2, '#fff2a8', 5, 5); P(c, 9, 2, '#fff2a8', 5, 5); P(c, 2, 9, '#fff2a8', 5, 5); P(c, 9, 9, '#fff2a8', 5, 5);
  });
  const WOOL = { white: '#e6e6e6', red: '#ae2f27', blue: '#3b44a8', green: '#5a7a16', yellow: '#f0bd22', black: '#1e1d22' };
  Object.keys(WOOL).forEach(k => tile('wool_' + k, c => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(c, x, y, shade(WOOL[k], 0.9 + rnd() * 0.18));
  }));

  (function () {
    const r = mulberry32(777), segs = [];
    for (let b = 0; b < 7; b++) {
      let x = 8, y = 8, a = r() * Math.PI * 2;
      for (let s = 0; s < 9; s++) { const nx = x + Math.cos(a) * 1.6, ny = y + Math.sin(a) * 1.6; segs.push([x, y, nx, ny]); x = nx; y = ny; a += (r() - 0.5) * 1.1; }
    }
    for (let st = 0; st < 10; st++) {
      tile('crack' + st, c => {
        const n = Math.floor(segs.length * (st + 1) / 10);
        c.fillStyle = 'rgba(0,0,0,0.62)';
        for (let i = 0; i < n; i++) { const s = segs[i]; c.fillRect(Math.round(s[0]), Math.round(s[1]), 1, 1); c.fillRect(Math.round(s[2]), Math.round(s[3]), 1, 1); }
      });
    }
  })();
  tile('white', c => P(c, 0, 0, '#ffffff', 16, 16));
  tile('black', c => P(c, 0, 0, '#000000', 16, 16));

  const MAT = {
    wood: ['#b8945a', '#d6b47c', '#8a6a3a'], stone: ['#8c8c8c', '#b4b4b4', '#5d5d5d'],
    iron: ['#d4d4d4', '#ffffff', '#9a9a9a'], diamond: ['#4be6ef', '#c4fdff', '#1d9ea8']
  };
  const HANDLE = ['#7a5a2e', '#5b4220'];
  function rows(c, list, col) { list.forEach(r => { P(c, r[0], r[1], col, r[2] - r[0] + 1, 1); }); }
  function handle(c, y0, y1) { for (let y = y0; y <= y1; y++) { P(c, 7, y, HANDLE[0]); P(c, 8, y, HANDLE[1]); } }
  function toolIcon(kind, mat) {
    const m = MAT[mat];
    tile('i_' + kind + '_' + mat, c => {
      if (kind === 'pick') {
        handle(c, 4, 14);
        rows(c, [[5, 1, 10], [3, 2, 12], [2, 3, 4], [11, 3, 13], [2, 4, 3], [12, 4, 13]], m[0]);
        rows(c, [[5, 1, 10]], m[1]); rows(c, [[2, 4, 2], [13, 4, 13]], m[2]); P(c, 7, 2, m[2], 2, 1);
      } else if (kind === 'axe') {
        handle(c, 3, 14);
        rows(c, [[8, 2, 11], [8, 3, 12], [8, 4, 13], [9, 5, 13], [9, 6, 12], [9, 7, 11], [5, 3, 6], [5, 4, 6], [5, 5, 6]], m[0]);
        rows(c, [[8, 2, 11]], m[1]); rows(c, [[13, 4, 13], [12, 6, 12], [11, 7, 11]], m[2]);
      } else {
        handle(c, 6, 14);
        rows(c, [[6, 1, 9], [5, 2, 10], [5, 3, 10], [5, 4, 10], [6, 5, 9], [7, 6, 8]], m[0]);
        rows(c, [[6, 1, 9]], m[1]); rows(c, [[10, 3, 10], [10, 4, 10], [9, 5, 9]], m[2]);
      }
    });
  }
  ['wood', 'stone', 'iron', 'diamond'].forEach(m => { toolIcon('pick', m); toolIcon('axe', m); toolIcon('shovel', m); });
  tile('i_stick', c => { for (let i = 0; i < 11; i++) { P(c, 3 + i, 13 - i, '#8a6b3a'); P(c, 4 + i, 13 - i, '#6b5128'); } P(c, 12, 3, '#a58450'); });
  tile('i_apple', c => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = (x - 8) * (x - 8) / 22 + (y - 9.5) * (y - 9.5) / 20;
      if (d < 1) P(c, x, y, d > 0.7 ? '#a01818' : (x < 7 && y < 9 ? '#ee4444' : '#d02828'));
    }
    P(c, 8, 3, '#6b4a20', 1, 3); P(c, 9, 3, '#3f9a30', 2, 1); P(c, 6, 7, '#ff9a9a', 1, 2);
  });
  tile('i_coal', c => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = (x - 8) * (x - 8) + (y - 8.5) * (y - 8.5) + (rnd() - 0.5) * 14;
      if (d < 26) P(c, x, y, d < 8 ? '#2b2b2b' : (rnd() < 0.2 ? '#444' : '#1d1d1d'));
    }
    P(c, 6, 6, '#555', 1, 1);
  });
  function ingot(name, a, b, d) {
    tile(name, c => {
      for (let y = 5; y <= 11; y++) for (let x = 2 + (y - 5); x < 12 + (y - 5) - 2 && x < 15; x++) P(c, x, y, y < 7 ? b : (y > 9 ? d : a));
      P(c, 3, 5, b, 6, 1); P(c, 8, 11, d, 5, 1);
    });
  }
  ingot('i_iron', '#d6d6d6', '#f6f6f6', '#9a9a9a');
  ingot('i_gold', '#f6d44a', '#fff4a0', '#c79a1a');
  tile('i_diamond', c => {
    const row = (y, x0, x1, col) => P(c, x0, y, col, x1 - x0 + 1, 1);
    row(3, 5, 10, '#c4fdff'); row(4, 4, 11, '#6beff6'); row(5, 3, 12, '#4be6ef'); row(6, 2, 13, '#4be6ef');
    row(7, 3, 12, '#37cfd9'); row(8, 4, 11, '#2db9c4'); row(9, 5, 10, '#27a8b2'); row(10, 6, 9, '#1d9ea8'); row(11, 7, 8, '#1d9ea8');
    row(6, 4, 6, '#c4fdff'); P(c, 6, 4, '#ffffff', 1, 1);
  });

  BC.TILES = TILES;
  BC.atlas = atlas;
  BC.TILE_PX = TILE; BC.ATLAS_GRID = GRID; BC.ATLAS_PX = ATLAS;
  BC.tileUV = function (idx) {
    const e = 0.02 / ATLAS;
    const u0 = (idx % GRID) * TILE / ATLAS, v0 = ((idx / GRID) | 0) * TILE / ATLAS, s = TILE / ATLAS;
    return [u0 + e, v0 + e, u0 + s - e, v0 + s - e];
  };

  const B = {
    AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, COBBLE: 4, LOG: 5, LEAVES: 6, SAND: 7, PLANKS: 8, BEDROCK: 9, WATER: 10, SNOW: 11,
    CACTUS: 12, GLASS: 13, COAL_ORE: 14, IRON_ORE: 15, GOLD_ORE: 16, DIAMOND_ORE: 17, GRAVEL: 18, SANDSTONE: 19, BRICKS: 20,
    TALLGRASS: 21, ROSE: 22, DANDELION: 23, LAMP: 24, WOOL_WHITE: 25, WOOL_RED: 26, WOOL_BLUE: 27, WOOL_GREEN: 28, WOOL_YELLOW: 29, WOOL_BLACK: 30
  };
  const I = { STICK: 100, APPLE: 101, COAL: 102, IRON: 103, GOLD: 104, DIAMOND: 105 };
  const MATS = ['wood', 'stone', 'iron', 'diamond'];
  MATS.forEach((m, i) => { I['PICK_' + m.toUpperCase()] = 110 + i; I['AXE_' + m.toUpperCase()] = 114 + i; I['SHOVEL_' + m.toUpperCase()] = 118 + i; });
  BC.B = B; BC.I = I;

  const defs = new Array(256).fill(null);
  function T(n) { return TILES[n]; }
  function block(id, key, tiles, o) {
    const t = Array.isArray(tiles) ? tiles : [tiles, tiles, tiles, tiles, tiles, tiles];
    const tl = t.map(T);
    defs[id] = Object.assign({
      id: id, key: key, nameKey: 'b.' + key, isBlock: true, tiles: tl, icon: tl[4],
      solid: true, opaque: true, alpha: 0, cross: false, hardness: 1, tool: null, tier: 0, drop: id, emit: 0, sound: 'stone', cat: 'building'
    }, o || {});
  }
  const sides = (top, bottom, side) => [side, side, top, bottom, side, side];
  block(B.GRASS, 'grass', sides('grass_top', 'dirt', 'grass_side'), { hardness: 0.6, tool: 'shovel', drop: B.DIRT, sound: 'grass', cat: 'nature' });
  block(B.DIRT, 'dirt', 'dirt', { hardness: 0.5, tool: 'shovel', sound: 'gravel', cat: 'nature' });
  block(B.STONE, 'stone', 'stone', { hardness: 1.5, tool: 'pickaxe', tier: 1, drop: B.COBBLE });
  block(B.COBBLE, 'cobble', 'cobble', { hardness: 2, tool: 'pickaxe', tier: 1 });
  block(B.LOG, 'log', sides('log_top', 'log_top', 'log_side'), { hardness: 2, tool: 'axe', sound: 'wood', cat: 'nature' });
  block(B.LEAVES, 'leaves', 'leaves', { hardness: 0.2, alpha: 1, opaque: false, sound: 'grass', drop: 0, cat: 'nature' });
  block(B.SAND, 'sand', 'sand', { hardness: 0.5, tool: 'shovel', sound: 'sand', cat: 'nature' });
  block(B.PLANKS, 'planks', 'planks', { hardness: 2, tool: 'axe', sound: 'wood' });
  block(B.BEDROCK, 'bedrock', 'bedrock', { hardness: -1, cat: 'hidden' });
  block(B.WATER, 'water', 'water', { solid: false, opaque: false, alpha: 2, hardness: -1, cat: 'hidden', drop: 0 });
  block(B.SNOW, 'snow', 'snow', { hardness: 0.3, tool: 'shovel', sound: 'cloth', cat: 'nature' });
  block(B.CACTUS, 'cactus', sides('cactus_top', 'cactus_top', 'cactus_side'), { hardness: 0.4, sound: 'cloth', cat: 'nature', opaque: false, alpha: 0 });
  block(B.GLASS, 'glass', 'glass', { hardness: 0.3, alpha: 1, opaque: false, sound: 'glass', drop: 0 });
  block(B.COAL_ORE, 'coal_ore', 'coal_ore', { hardness: 3, tool: 'pickaxe', tier: 1, drop: I.COAL, cat: 'ores' });
  block(B.IRON_ORE, 'iron_ore', 'iron_ore', { hardness: 3, tool: 'pickaxe', tier: 2, drop: I.IRON, cat: 'ores' });
  block(B.GOLD_ORE, 'gold_ore', 'gold_ore', { hardness: 3, tool: 'pickaxe', tier: 3, drop: I.GOLD, cat: 'ores' });
  block(B.DIAMOND_ORE, 'diamond_ore', 'diamond_ore', { hardness: 3.5, tool: 'pickaxe', tier: 3, drop: I.DIAMOND, cat: 'ores' });
  block(B.GRAVEL, 'gravel', 'gravel', { hardness: 0.6, tool: 'shovel', sound: 'gravel', cat: 'nature' });
  block(B.SANDSTONE, 'sandstone', sides('sandstone_top', 'sandstone_top', 'sandstone_side'), { hardness: 0.8, tool: 'pickaxe', tier: 1 });
  block(B.BRICKS, 'bricks', 'bricks', { hardness: 2, tool: 'pickaxe', tier: 1 });
  const plant = (id, key, tn) => block(id, key, tn, { solid: false, opaque: false, alpha: 1, cross: true, hardness: 0, sound: 'grass', cat: 'nature', drop: id === B.TALLGRASS ? 0 : id });
  plant(B.TALLGRASS, 'tallgrass', 'tallgrass'); plant(B.ROSE, 'rose', 'rose'); plant(B.DANDELION, 'dandelion', 'dandelion');
  block(B.LAMP, 'lamp', 'lamp', { hardness: 0.3, emit: 1, sound: 'glass' });
  Object.keys(WOOL).forEach((k, i) => block(B.WOOL_WHITE + i, 'wool_' + k, 'wool_' + k, { hardness: 0.8, sound: 'cloth' }));

  function item(id, key, tileName, o) {
    defs[id] = Object.assign({ id: id, key: key, nameKey: 'i.' + key, isBlock: false, icon: T(tileName), cat: 'food' }, o || {});
  }
  item(I.STICK, 'stick', 'i_stick');
  item(I.APPLE, 'apple', 'i_apple', { food: 4 });
  item(I.COAL, 'coal', 'i_coal');
  item(I.IRON, 'iron', 'i_iron');
  item(I.GOLD, 'gold', 'i_gold');
  item(I.DIAMOND, 'diamond', 'i_diamond');
  MATS.forEach((m, i) => {
    item(110 + i, 'pick_' + m, 'i_pick_' + m, { tool: 'pickaxe', tier: i + 1, cat: 'tools' });
    item(114 + i, 'axe_' + m, 'i_axe_' + m, { tool: 'axe', tier: i + 1, cat: 'tools' });
    item(118 + i, 'shovel_' + m, 'i_shovel_' + m, { tool: 'shovel', tier: i + 1, cat: 'tools' });
  });

  BC.DEFS = defs;
  BC.def = id => defs[id] || null;
  BC.isBlockId = id => id > 0 && id < 100;
  BC.name = id => { const d = defs[id]; return d ? BC.t(d.nameKey) : '?'; };
  BC.TOOL_SPEED = [1, 2, 4, 6, 8];

  BC.CREATIVE_LIST = [];
  for (let i = 1; i < 256; i++) { const d = defs[i]; if (d && d.cat !== 'hidden') BC.CREATIVE_LIST.push(i); }

  BC.RECIPES = [
    [B.PLANKS, 4, [[B.LOG, 1]]],
    [I.STICK, 4, [[B.PLANKS, 2]]],
    [B.STONE, 1, [[B.COBBLE, 1]]],
    [B.GLASS, 4, [[B.SAND, 4]]],
    [B.SANDSTONE, 1, [[B.SAND, 4]]],
    [B.BRICKS, 4, [[B.COBBLE, 4]]],
    [B.LAMP, 2, [[I.COAL, 1], [B.GLASS, 2]]]
  ];
  const headMat = { wood: B.PLANKS, stone: B.COBBLE, iron: I.IRON, diamond: I.DIAMOND };
  MATS.forEach((m, i) => {
    BC.RECIPES.push([110 + i, 1, [[headMat[m], 3], [I.STICK, 2]]]);
    BC.RECIPES.push([114 + i, 1, [[headMat[m], 3], [I.STICK, 2]]]);
    BC.RECIPES.push([118 + i, 1, [[headMat[m], 1], [I.STICK, 2]]]);
  });

  const iconCache = {};
  BC.iconURL = function (id, size) {
    size = size || 40;
    const key = id + ':' + size;
    if (iconCache[key]) return iconCache[key];
    const d = defs[id]; if (!d) return '';
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const sx = (idx) => (idx % GRID) * TILE, sy = (idx) => ((idx / GRID) | 0) * TILE;
    if (!d.isBlock || d.cross) {
      c.drawImage(atlas, sx(d.icon), sy(d.icon), TILE, TILE, 0, 0, size, size);
    } else {
      const k = size / 16;
      const face = (idx, a, b, cc, dd, e, f, dark) => {
        c.save(); c.setTransform(a * k, b * k, cc * k, dd * k, e * k, f * k);
        c.drawImage(atlas, sx(idx), sy(idx), TILE, TILE, 0, 0, 16, 16);
        if (dark) { c.fillStyle = 'rgba(0,0,0,' + dark + ')'; c.fillRect(0, 0, 16, 16); }
        c.restore();
      };
      const s = 1 / 16 * 16;
      face(d.tiles[2], 0.5, 0.25, -0.5, 0.25, 8, 0, 0);
      face(d.tiles[4], 0.5, 0.25, 0, 0.5, 0, 4, 0.18);
      face(d.tiles[0], 0.5, -0.25, 0, 0.5, 8, 8, 0.34);
    }
    return (iconCache[key] = cv.toDataURL());
  };
})();
