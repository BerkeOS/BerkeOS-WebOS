(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const $ = id => document.getElementById(id);
  const t = (k, p) => BC.t(k, p);

  function sprite(rows, colors, scale, outline) {
    const w = rows[0].length, h = rows.length, pad = outline ? 1 : 0;
    const cv = document.createElement('canvas'); cv.width = w + pad * 2; cv.height = h + pad * 2;
    const c = cv.getContext('2d');
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? rows[y][x] : '.';
    if (outline) for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (at(x, y) !== '.') continue;
      if (at(x + 1, y) !== '.' || at(x - 1, y) !== '.' || at(x, y + 1) !== '.' || at(x, y - 1) !== '.') { c.fillStyle = outline; c.fillRect(x + pad, y + pad, 1, 1); }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = rows[y][x]; if (ch !== '.' && colors[ch]) { c.fillStyle = colors[ch]; c.fillRect(x + pad, y + pad, 1, 1); } }
    const o = document.createElement('canvas'); o.width = cv.width * scale; o.height = cv.height * scale;
    const oc = o.getContext('2d'); oc.imageSmoothingEnabled = false; oc.drawImage(cv, 0, 0, o.width, o.height);
    return o.toDataURL();
  }
  const HEART = ['.XX...XX.', 'XSXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
  const heartSprite = (kind) => {
    const rows = HEART.map(r => r.split('').map((ch, x) => {
      if (kind === 0) return ch === '.' ? '.' : 'E';
      if (kind === 1) return ch === '.' ? '.' : (x < 5 ? ch : 'E');
      return ch;
    }).join(''));
    return sprite(rows, { X: '#e12626', S: '#ff9d9d', E: '#3b1a1a' }, 3, '#150505');
  };
  const MEAT = ['....XXX..', '...XXXXX.', '..XXXXXXX', '..XXXXXXX', '..XXXXXX.', '.BXXXXX..', 'BB.XX....', '.B.......'.replace('.B.', 'BB.'), 'B........'];
  const hungerSprite = (kind) => {
    const rows = MEAT.map(r => r.split('').map((ch, x) => {
      if (ch === '.') return '.';
      if (kind === 0) return 'E';
      if (kind === 1 && ch === 'X' && x >= 5) return 'E';
      return ch;
    }).join(''));
    return sprite(rows, { X: '#c8782a', B: '#f2efe6', E: '#3a2a18' }, 3, '#140b02');
  };
  const BUBBLE = ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXSXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..'];
  const bubbleSprite = () => sprite(BUBBLE, { X: '#4aa8ff', S: '#e6f6ff' }, 3, '#06203e');

  const FONT = {
    B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'],
    E: ['11111', '1....', '1....', '1111.', '1....', '1....', '11111'],
    R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'],
    K: ['1...1', '1..1.', '1.1..', '11...', '1.1..', '1..1.', '1...1'],
    C: ['.1111', '1....', '1....', '1....', '1....', '1....', '.1111'],
    A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'],
    F: ['11111', '1....', '1....', '1111.', '1....', '1....', '1....'],
    T: ['11111', '..1..', '..1..', '..1..', '..1..', '..1..', '..1..']
  };
  function drawLogo() {
    const cv = $('logo'), S = 9, gap = 1;
    const word = [['BERKE', ['#a9a9a9', '#f1f1f1', '#5a5a5a']], ['CRAFT', ['#58b83a', '#b6f07a', '#2c6a1a']]];
    const total = 10 * 5 + 9 * gap + 2;
    cv.width = total * S + 12; cv.height = 7 * S + 16;
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    let cx = 0, n = 0;
    for (const [txt, col] of word) {
      for (const ch of txt) {
        const g = FONT[ch];
        for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
          if (g[y][x] !== '1') continue;
          const X = (cx + x) * S + 4, Y = y * S + 4;
          c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(X + 5, Y + 6, S, S);
          c.fillStyle = col[0]; c.fillRect(X, Y, S, S);
          c.fillStyle = col[1]; c.fillRect(X, Y, S, 1); c.fillRect(X, Y, 1, S);
          c.fillStyle = col[2]; c.fillRect(X, Y + S - 1, S, 1); c.fillRect(X + S - 1, Y, 1, S);
          if ((x * 7 + y * 3 + n) % 5 === 0) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(X + 3, Y + 3, 3, 3); }
        }
        cx += 5 + gap; n++;
      }
      cx += 2;
    }
  }

  const SCREENS = ['s-title', 's-worlds', 's-create', 's-settings', 's-controls', 's-loading', 's-pause', 's-death', 's-inv', 's-mp'];
  const UI = {
    cur: null, prev: null, sigs: {},
    show: function (id) {
      this.prev = this.cur; this.cur = id;
      SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id));
      $('ui').classList.toggle('hidden', !id);
    },
    hideAll: function () { this.prev = this.cur; this.cur = null; SCREENS.forEach(s => $(s).classList.add('hidden')); $('ui').classList.add('hidden'); },

    init: function () {
      const G = () => BC.Game;
      const S = BC.Save.settings;
      drawLogo();
      document.documentElement.style.setProperty('--dirt', 'url(' + BC.iconURL(BC.B.DIRT, 64).replace(/\)/g, '%29') + ')');
      $('splash').textContent = BC.randomSplash();

      const lr = $('lang-row');
      BC.LANGS.forEach(l => {
        const b = document.createElement('button'); b.className = 'lang'; b.dataset.l = l; b.textContent = l.toUpperCase(); b.title = BC.LANG_NAMES[l];
        b.onclick = () => { BC.Audio.click(); this.setLang(l); };
        lr.appendChild(b);
      });
      this.markLang();
      BC.onLang(() => { this.markLang(); $('splash').textContent = BC.randomSplash(); this.renderControls(); this.renderWorlds(); this.renderSettings(); if (!$('s-mp').classList.contains('hidden')) { if (this.mpFrom !== 's-pause') this.fillMpWorlds(); this.refreshMp(); } BC.Net && BC.Net.badge(); if (BC.InvUI) BC.InvUI.relabel(); this.sigs = {}; });

      const click = (id, fn) => { $(id).onclick = () => { BC.Audio.click(); fn(); }; };
      click('b-play', () => { this.renderWorlds(); this.show('s-worlds'); });
      click('b-mp', () => { this.openMp('s-title'); });
      click('b-mp-join', () => BC.Net.join($('in-code').value));
      click('b-mp-host', () => this.hostRoom());
      click('b-mp-back', () => { if (this.mpFrom === 's-pause') this.show('s-pause'); else this.show('s-title'); });
      click('b-pause-mp', () => { this.openMp('s-pause'); });
      click('b-settings', () => { this.renderSettings(); this.show('s-settings'); this.settingsFrom = 's-title'; });
      click('b-controls', () => { this.renderControls(); this.show('s-controls'); this.controlsFrom = 's-title'; });
      click('b-quit', () => { try { parent.postMessage({ src: 'berkecraft', type: 'quit' }, '*'); } catch (e) {} });
      click('b-worlds-back', () => this.show('s-title'));
      click('b-newworld', () => { this.openCreate(); });
      click('b-create-back', () => { this.renderWorlds(); this.show('s-worlds'); });
      click('b-settings-done', () => { BC.Save.saveSettings(); this.show(this.settingsFrom || 's-title'); });
      click('b-controls-done', () => this.show(this.controlsFrom || 's-title'));
      click('b-resume', () => G().resume());
      click('b-pause-settings', () => { this.renderSettings(); this.settingsFrom = 's-pause'; this.show('s-settings'); });
      click('b-pause-controls', () => { this.renderControls(); this.controlsFrom = 's-pause'; this.show('s-controls'); });
      click('b-save', () => G().saveNow(true));
      click('b-savequit', () => G().quitToTitle());
      click('b-respawn', () => G().respawn());
      click('b-death-title', () => G().quitToTitle());
      document.querySelectorAll('#time-box .chip').forEach(b => { b.onclick = () => { BC.Audio.click(); BC.Sky.set(parseFloat(b.dataset.time)); G().sync = true; }; });

      document.querySelectorAll('#mode-cards .card').forEach(b => b.onclick = () => { BC.Audio.click(); document.querySelectorAll('#mode-cards .card').forEach(x => x.classList.toggle('sel', x === b)); });
      document.querySelectorAll('#type-chips .chip').forEach(b => b.onclick = () => { BC.Audio.click(); document.querySelectorAll('#type-chips .chip').forEach(x => x.classList.toggle('sel', x === b)); });
      click('b-create', () => {
        const name = ($('in-name').value || '').trim() || t('create.defaultName');
        const mode = document.querySelector('#mode-cards .card.sel').dataset.mode;
        const type = document.querySelector('#type-chips .chip.sel').dataset.type;
        let seedTxt = ($('in-seed').value || '').trim();
        const seed = seedTxt ? BC.seedFrom(seedTxt) : (Math.random() * 2147483647) | 0;
        const meta = BC.Save.create({ name: name, mode: mode, type: type, seed: seed });
        G().startWorld(meta);
      });

      this.buildStats();
      const hb = $('hotbar');
      for (let i = 0; i < 9; i++) {
        const d = document.createElement('div'); d.className = 'hslot'; d.innerHTML = '<img alt=""><span class="cnt"></span><span class="num">' + (i + 1) + '</span>';
        d.onmousedown = e => { e.stopPropagation(); };
        hb.appendChild(d);
      }
    },

    setLang: function (l) { BC.Save.settings.lang = l; BC.Save.saveSettings(); BC.setLang(l); },
    markLang: function () { document.querySelectorAll('#lang-row .lang').forEach(b => b.classList.toggle('sel', b.dataset.l === BC.getLang())); },

    openCreate: function () {
      $('in-name').value = ''; $('in-name').placeholder = t('create.defaultName'); $('in-seed').value = '';
      this.show('s-create');
      setTimeout(() => $('in-name').focus(), 30);
    },

    openMp: function (from) {
      this.mpFrom = from; BC.Net.status('');
      const ingame = from === 's-pause', N = BC.Net;
      $('mp-join-box').classList.toggle('hidden', ingame);
      $('mp-host-box').classList.toggle('hidden', ingame && N.client);
      $('mp-world-row').classList.toggle('hidden', ingame);
      if (!ingame) this.fillMpWorlds();
      this.refreshMp();
      if (N.role === 'host' && N.code) N.status(BC.t('mp.open', { c: N.code }));
      this.show('s-mp');
    },
    refreshMp: function () {
      const N = BC.Net, hosting = N.role === 'host', ingame = this.mpFrom === 's-pause';
      const b = $('b-mp-host'); if (!b) return;
      b.classList.toggle('hidden', hosting);
      b.setAttribute('data-i18n', ingame ? 'mp.hostOpen' : 'mp.host'); b.textContent = BC.t(ingame ? 'mp.hostOpen' : 'mp.host');
      $('mp-share').classList.toggle('hidden', !hosting);
      $('mp-code').textContent = hosting ? N.code : '';
    },
    fillMpWorlds: function () {
      const sel = $('mp-world'), prev = sel.value; sel.innerHTML = '';
      BC.Save.list().forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name + ' — ' + BC.t('mode.' + m.mode); sel.appendChild(o); });
      const n = document.createElement('option'); n.value = '__new'; n.textContent = BC.t('mp.newWorldOpt'); sel.appendChild(n);
      if (prev && Array.prototype.some.call(sel.options, o => o.value === prev)) sel.value = prev;
    },
    hostRoom: function () {
      const N = BC.Net, G = BC.Game;
      if (N.role || N.busy) return;
      if (this.mpFrom === 's-pause' && G.world) { N.host(); return; }
      let meta = null; const id = $('mp-world').value;
      if (id && id !== '__new') meta = BC.Save.list().find(m => m.id === id);
      if (!meta) meta = BC.Save.create({ name: BC.t('mp.newWorldName'), mode: 'creative', type: 'normal', seed: (Math.random() * 2147483647) | 0 });
      N.pendingHost = true; G.startWorld(meta);
    },

    renderWorlds: function () {
      const box = $('world-list'); box.innerHTML = '';
      const list = BC.Save.list();
      if (!list.length) { box.innerHTML = '<div class="empty">' + t('worlds.empty') + '</div>'; return; }
      list.forEach(m => {
        const d = document.createElement('div'); d.className = 'wcard';
        const when = m.played ? new Date(m.played).toLocaleString(BC.getLang()) : t('worlds.never');
        d.innerHTML = '<div class="wico ' + m.mode + '"></div><div class="winfo"><b></b><small></small><small class="dim"></small></div><div class="wbtns"></div>';
        d.querySelector('b').textContent = m.name;
        d.querySelectorAll('small')[0].textContent = t('mode.' + m.mode) + ' • ' + t('type.' + (m.type || 'normal')) + ' • ' + t('hud.day', { n: m.days || 1 });
        d.querySelectorAll('small')[1].textContent = t('worlds.played', { d: when });
        const play = document.createElement('button'); play.className = 'mc-btn green sm'; play.textContent = t('worlds.play');
        play.onclick = () => { BC.Audio.click(); BC.Game.startWorld(m); };
        const del = document.createElement('button'); del.className = 'mc-btn red sm'; del.textContent = t('worlds.delete');
        del.onclick = () => { BC.Audio.click(); if (confirm(t('worlds.confirmDelete', { name: m.name }))) { BC.Save.remove(m.id); this.renderWorlds(); } };
        d.querySelector('.wbtns').append(play, del);
        box.appendChild(d);
      });
    },

    renderSettings: function () {
      const S = BC.Save.settings, box = $('settings-list'); box.innerHTML = '';
      const add = (key, label, o) => {
        const row = document.createElement('div'); row.className = 'srow';
        if (o.type === 'range') {
          const lab = document.createElement('div'); lab.className = 'slab';
          const inp = document.createElement('input'); inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1; inp.value = S[key];
          const upd = () => { lab.textContent = t(label, { n: S[key] }); };
          inp.oninput = () => { S[key] = parseFloat(inp.value); upd(); if (BC.Game) BC.Game.applySettings(); };
          inp.onchange = () => BC.Save.saveSettings();
          upd(); row.append(lab, inp);
        } else if (o.type === 'toggle') {
          const b = document.createElement('button'); b.className = 'mc-btn sm full';
          const upd = () => { b.textContent = t(label, { v: S[key] ? t('on') : t('off') }); };
          b.onclick = () => { BC.Audio.click(); S[key] = !S[key]; upd(); BC.Save.saveSettings(); if (BC.Game) BC.Game.applySettings(); };
          upd(); row.appendChild(b);
        } else if (o.type === 'lang') {
          const b = document.createElement('button'); b.className = 'mc-btn sm full';
          const upd = () => { b.textContent = t('settings.language') + ': ' + BC.LANG_NAMES[BC.getLang()]; };
          b.onclick = () => { BC.Audio.click(); const i = (BC.LANGS.indexOf(BC.getLang()) + 1) % 4; this.setLang(BC.LANGS[i]); };
          upd(); row.appendChild(b);
        }
        box.appendChild(row);
      };
      add('lang', '', { type: 'lang' });
      add('renderDist', 'settings.renderDist', { type: 'range', min: 2, max: 12 });
      add('fov', 'settings.fov', { type: 'range', min: 55, max: 110 });
      add('sens', 'settings.sens', { type: 'range', min: 10, max: 200 });
      add('brightness', 'settings.brightness', { type: 'range', min: 0, max: 100 });
      add('volume', 'settings.volume', { type: 'range', min: 0, max: 100 });
      add('dayLen', 'settings.dayLength', { type: 'range', min: 2, max: 40 });
      add('clouds', 'settings.clouds', { type: 'toggle' });
      add('bob', 'settings.bob', { type: 'toggle' });
      add('showFps', 'settings.fps', { type: 'toggle' });
    },

    renderControls: function () {
      const k = name => t('key.' + name), space = k('space');
      const rows = [['W A S D', 'ctl.move'], [k('mouse'), 'ctl.look'], [space, 'ctl.jump'], [k('ctrl'), 'ctl.sprint'], [k('shift'), 'ctl.sneak'], [k('lmb'), 'ctl.break'], [k('rmb'), 'ctl.place'],
        [k('mmb'), 'ctl.pick'], ['1-9 / ' + t('ctl.scroll'), 'ctl.hotbar'], ['E', 'ctl.inv'], ['Q', 'ctl.drop'], ['F / ' + space + '×2', 'ctl.fly'], ['V', 'ctl.camera'], ['F3', 'ctl.debug'], ['ESC', 'ctl.pause']];
      const box = $('controls-list'); box.innerHTML = '';
      rows.forEach(r => {
        const d = document.createElement('div'); d.className = 'crow';
        const k = document.createElement('span'); k.className = 'key'; k.textContent = r[0];
        const v = document.createElement('span'); v.textContent = t(r[1]);
        d.append(k, v); box.appendChild(d);
      });
      const n = document.createElement('div'); n.className = 'tip'; n.textContent = t('ctl.touch'); box.appendChild(n);
    },

    buildStats: function () {
      this.sp = { h: [heartSprite(0), heartSprite(1), heartSprite(2)], f: [hungerSprite(0), hungerSprite(1), hungerSprite(2)], a: bubbleSprite() };
      const mk = (id, n) => { const el = $(id); el.innerHTML = ''; for (let i = 0; i < n; i++) el.appendChild(document.createElement('img')); };
      mk('hearts', 10); mk('hunger', 10); mk('air', 10);
      $('hunger').style.flexDirection = 'row-reverse';
    },
    updateHud: function (g) {
      const p = g.player, inv = g.inv, creative = g.mode === 'creative';
      $('stats').style.display = creative ? 'none' : '';
      if (!creative) {
        const sig = p.health + ':' + p.hunger.toFixed(0) + ':' + (p.hurtT > 0 ? 1 : 0) + ':' + Math.ceil(p.air);
        if (this.sigs.stats !== sig) {
          this.sigs.stats = sig;
          const hs = $('hearts').children, fs = $('hunger').children;
          for (let i = 0; i < 10; i++) {
            const hv = Math.floor(p.health) - i * 2; hs[i].src = this.sp.h[hv >= 2 ? 2 : (hv === 1 ? 1 : 0)];
            const fv = Math.floor(p.hunger) - i * 2; fs[i].src = this.sp.f[fv >= 2 ? 2 : (fv === 1 ? 1 : 0)];
          }
          const as = $('air').children, bubbles = p.air < 15 ? Math.ceil(p.air / 1.5) : 0;
          for (let i = 0; i < 10; i++) { as[i].src = this.sp.a; as[i].style.visibility = i < bubbles ? 'visible' : 'hidden'; }
        }
      }
      const sig2 = inv.sel + '|' + inv.slots.slice(0, 9).map(s => s ? s.id + ':' + s.n : '-').join(',');
      if (this.sigs.hot !== sig2) {
        this.sigs.hot = sig2;
        const slots = $('hotbar').children;
        for (let i = 0; i < 9; i++) {
          const s = inv.slots[i], el = slots[i], img = el.querySelector('img'), cnt = el.querySelector('.cnt');
          el.classList.toggle('sel', i === inv.sel);
          if (s) { img.style.visibility = 'visible'; img.src = BC.iconURL(s.id, 40); cnt.textContent = s.n > 1 ? s.n : ''; } else { img.style.visibility = 'hidden'; cnt.textContent = ''; }
        }
      }
      const sig3 = BC.Sky.clock() + g.sky_days;
      if (this.sigs.clock !== sig3) {
        this.sigs.clock = sig3;
        $('clock-txt').textContent = t('hud.day', { n: BC.Sky.days }) + '  ' + BC.Sky.clock();
        const ss = BC.Sky.s, day = ss.sunDir[1] > -0.05;
        $('clock-ico').className = day ? 'sun' : 'moon';
      }
      $('hurt').classList.toggle('hidden', !(p.hurtT > 0.25));
    },
    toast: function (txt) {
      const el = $('toast'); el.textContent = txt; el.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('show'), 2200);
    },
    itemName: function (txt) {
      const el = $('itemname'); el.textContent = txt || ''; el.classList.toggle('show', !!txt); clearTimeout(this._it); this._it = setTimeout(() => el.classList.remove('show'), 1600);
    },
    showHud: function (on) { $('hud').classList.toggle('hidden', !on); },
    setProgress: function (f) { $('load-bar').style.width = Math.round(f * 100) + '%'; $('load-tip').textContent = this.tip || ''; }
  };
  BC.UI = UI;
})();
