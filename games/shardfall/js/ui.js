(function () {
  'use strict';
  const VK = window.VK, G = VK.Game, Net = VK.Net, A = VK.Audio, W = VK.WEAPONS, t = k => VK.t(k), $ = id => document.getElementById(id), S = VK.settings, esc = s => VK.esc ? VK.esc(s) : s;
  const q = new URLSearchParams(location.search);
  let setup = { layout: 'core', mode: 'dm', theme: 'foundry', bots: 6, diff: 1, mp: false }, gfx, tmr = 0, cmT = 0, curScreen = 's-title', prevScreen = 's-title';

  const UI = VK.UI = {
    show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden')); if (id) { $(id).classList.remove('hidden'); prevScreen = curScreen; curScreen = id; } $('hud').classList.toggle('hidden', id !== null); },
    onStart() { UI.show(null); G.paused = false; $('s-end').classList.add('hidden'); document.title = 'SHARDFALL'; },
    pause() { if (G.ended) return; UI.show('s-pause'); $('hud').classList.remove('hidden'); G.paused = Net.role === null; $('pause-room').textContent = Net.code ? t('roomLabel') + ' ' + Net.code : ''; for (const k in G.K) G.K[k] = false; G.fire = false; G.adsHeld = false; },
    resume() { UI.show(null); G.paused = false; A.resume(); G.lock(); },
    hostLost() {
      if (UI._migrating) return;
      const code = Net.code;
      if (!code || G.state !== 'playing' || G.ended || !G.local) { G.endNet(t('hostLeft')); return; }
      UI._migrating = true; Net.close(); UI.toast(t('hostMig'));
      Net.migrate(code, ((G.local.id | 0) % 10) * 300).then(r => {
        if (r.role === 'host') { UI._migrating = false; G.peerMap = new Map(); G.peerNames = new Map(); G.start(Object.assign({}, G.cfg, { keepNet: true })); G.lock(); UI.toast(t('youHost') + ': ' + r.code); }
        else helloLoop();
      }).catch(() => { UI._migrating = false; G.endNet(t('hostLeft')); });
    },
    toMenu(msg) { Net.close(); G.menuWorld(); G.state = 'menu'; G.paused = false; UI.show('s-title'); renderStats(); if (msg) UI.err(msg); },
    err(m) { $('err-msg').textContent = m; $('s-err').classList.remove('hidden'); },
    toast(m) { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tmr); tmr = setTimeout(() => e.classList.remove('on'), 1800); },
    center(m, s, big) { const e = $('cmsg'); e.textContent = m; e.classList.remove('on'); e.classList.toggle('big', !!big); void e.offsetWidth; e.style.setProperty('--d', (s || 1.4) + 's'); e.classList.add('on'); },
    hitMark(head) { const e = $('hitmark'); e.classList.remove('on', 'head'); void e.offsetWidth; if (head) e.classList.add('head'); e.classList.add('on'); },
    dmgInd(deg) { const d = document.createElement('div'); d.className = 'di'; d.style.transform = 'rotate(' + deg + 'deg)'; const c = $('dmg-ind'); if (c.children.length > 4) c.removeChild(c.firstChild); c.appendChild(d); setTimeout(() => d.remove(), 1100); },
    feed(a, v, wi, head, g) {
      const f = $('killfeed'), d = document.createElement('div'), me = g.local && (a === g.local || v === g.local); d.className = 'kf' + (me ? ' me' : '');
      const nm = wi === 9 ? t('grenade').toUpperCase() : (W[wi] ? W[wi].name : '');
      const col = x => { if (!x) return ''; const c = g.teamCol(x); return 'style="color:rgb(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ')"'; };
      d.innerHTML = (a && a !== v ? '<span ' + col(a) + '>' + esc(a.name) + '</span><em>' + nm + (head ? ' <b class="hs">◎</b>' : '') + '</em>' : '<em>☠</em>') + '<span ' + col(v) + '>' + esc(v.name) + '</span>';
      f.appendChild(d); while (f.children.length > 5) f.removeChild(f.firstChild); setTimeout(() => d.remove(), 6000);
    },
    onInit(m) {
      if (G.state === 'playing' && !G.host && !UI._migrating) return;
      const c = m.cfg; try { G.start({ mode: c.mode, layout: c.layout, theme: c.theme, seed: c.seed, diff: c.diff, time: c.time, limit: c.limit, bots: c.bots | 0, keepNet: true }, m); G.lock(); UI._migrating = false; UI._initSeq = (UI._initSeq | 0) + 1; } catch (e) { console.error('[shardfall] init', e); Net.close(); G.state = 'menu'; UI.toMenu(t('errNet')); }
    },
    showEnd(ev) {
      const rows = ev.rows; let title = '', sub = '';
      if (ev.mode === 'surv') { title = t('gameOver'); sub = t('wave') + ' ' + ev.wave; }
      else if (ev.mode === 'tdm') { title = ev.win < 0 ? t('timeUp') : (ev.win === 0 ? t('blue') : t('orange')) + ' ' + t('win'); sub = ev.ts[0] + ' — ' + ev.ts[1]; }
      else { const w = rows.find(r => r[0] === ev.win); title = w ? w[1] + ' ' + t('win') : t('timeUp'); sub = ''; }
      $('end-title').textContent = title; $('end-sub').textContent = sub;
      let h = '<tr><th></th><th>' + t('ping') + '</th><th>' + t('kills') + '</th><th>' + t('deaths') + '</th><th>' + t('score') + '</th></tr>';
      rows.forEach((r, i) => { h += '<tr class="' + (r[0] === G.local.id ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r[1]) + (r[6] ? ' <small style="opacity:.6">BOT</small>' : '') + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td><td>' + r[5] + '</td></tr>'; });
      $('end-table').innerHTML = h; $('e-again').classList.toggle('hidden', !G.host); UI.show('s-end'); $('hud').classList.remove('hidden');
    }
  };

  function renderStats() { const s = VK.stats; $('stats').innerHTML = t('stats') + '<br>' + t('totalKills') + ': <b>' + s.kills + '</b> · ' + t('totalDeaths') + ': <b>' + s.deaths + '</b> · ' + t('heads') + ': <b>' + s.headshots + '</b><br>' + t('matches') + ': <b>' + s.games + '</b> · ' + t('bestScore') + ': <b>' + s.best + '</b>'; }
  function selGroup(id, val) { document.querySelectorAll('#' + id + ' [data-v]').forEach(e => e.classList.toggle('sel', e.getAttribute('data-v') == val)); }
  function bindGroup(id, key, cast) { document.querySelectorAll('#' + id + ' [data-v]').forEach(e => e.addEventListener('click', () => { A.play('click', null, 0.6); setup[key] = cast ? cast(e.getAttribute('data-v')) : e.getAttribute('data-v'); selGroup(id, setup[key]); })); }
  function cfgNow() { const m = setup.mode; return { mode: m, theme: setup.theme, layout: setup.layout, bots: m === 'surv' ? 0 : setup.bots, diff: setup.diff, seed: Math.floor(Math.random() * 99999) + 1, time: m === 'tdm' ? 360 : 300, limit: m === 'dm' ? 20 : 30 }; }
  function openSetup(mp) { setup.mp = mp; $('setup-title').textContent = mp ? t('host') : t('play'); selGroup('modes', setup.mode); selGroup('themes', setup.theme); selGroup('layouts', setup.layout); selGroup('diffs', setup.diff); UI.show('s-setup'); }
  const mpStatus = (m, err) => { const e = $('mp-status'); e.textContent = m || ''; e.classList.toggle('err', !!err); };

  function boot() {
    VK.setLang((q.get('lang') && VK.LANGS.indexOf(q.get('lang')) >= 0) ? q.get('lang') : (S.lang || (VK.LANGS.indexOf((navigator.language || 'en').slice(0, 2)) >= 0 ? (navigator.language || 'en').slice(0, 2) : 'en')));
    try { gfx = new VK.Gfx($('gl')); } catch (e) { console.error(e); UI.show('s-err'); $('err-msg').textContent = t('webgl'); $('err-ok').classList.add('hidden'); return; }
    const resize = () => { const dpr = Math.min(window.devicePixelRatio || 1, 1.75), w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr)); $('ov').width = w; $('ov').height = h; gfx.resize(w, h); };
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); }); resize();
    G.init($('gl'), gfx);
    const clk = (id, fn) => $(id).addEventListener('click', () => { A.resume(); A.play('click', null, 0.6); fn(); });
    clk('b-play', () => openSetup(false)); clk('b-multi', () => { mpStatus(''); $('join-box').classList.add('hidden'); UI.show('s-mp'); });
    clk('b-settings', () => { loadSettings(); UI.show('s-settings'); }); clk('b-howto', () => UI.show('s-howto')); clk('howto-back', () => UI.show('s-title'));
    clk('b-quit', () => { try { parent.postMessage({ src: 'shardfall', type: 'quit' }, '*'); } catch (e) {} });
    clk('setup-back', () => UI.show(setup.mp ? 's-mp' : 's-title')); clk('mp-back', () => UI.show('s-title'));
    bindGroup('modes', 'mode'); bindGroup('layouts', 'layout'); bindGroup('themes', 'theme'); bindGroup('diffs', 'diff', Number);
    $('bots').addEventListener('input', e => { setup.bots = +e.target.value; $('bots-v').textContent = setup.bots; });
    clk('setup-go', () => {
      const cfg = cfgNow();
      if (!setup.mp) { Net.close(); G.start(cfg); G.lock(); return; }
      mpStatus(t('connecting')); UI.show('s-mp'); hookNet();
      Net.host().then(code => { G.start(Object.assign(cfg, { keepNet: true })); G.lock(); UI.toast(t('roomOpen') + ': ' + code); }).catch(e => { Net.close(); mpStatus(t(Net.errKey(e)), true); });
    });
    clk('mp-host', () => openSetup(true)); clk('mp-join', () => { $('join-box').classList.remove('hidden'); $('join-code').focus(); });
    $('join-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    $('join-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('join-go').click(); });
    clk('join-go', () => {
      const code = $('join-code').value.trim(); if (code.length < 4) return; mpStatus(t('connecting')); hookNet();
      Net.join(code).then(helloLoop).catch(e => mpStatus(t(Net.errKey(e)), true));
    });
    clk('mp-auto', () => {
      mpStatus(t('autoTry') + ' Host1…'); hookNet();
      Net.auto(n => mpStatus(t('autoTry') + ' Host' + n + '…')).then(r => {
        if (r.role === 'host') { G.start(Object.assign(cfgNow(), { keepNet: true })); G.lock(); UI.toast(t('roomOpen') + ': ' + r.code); }
        else helloLoop();
      }).catch(e => { Net.close(); mpStatus(t(e && e.message === 'auto-full' ? 'autoFull' : Net.errKey(e)), true); });
    });
    const sv = (id, key, fmt, cast) => $(id).addEventListener('input', e => { S[key] = cast(e.target); $(id + '-v') && ($(id + '-v').textContent = fmt(S[key])); VK.saveSettings(); if (key === 'vol') A.setVol(S.vol); });
    sv('set-sens', 'sens', v => v.toFixed(2), e => +e.value); sv('set-fov', 'fov', v => v + '°', e => +e.value); sv('set-vol', 'vol', v => Math.round(v * 100) + '%', e => +e.value);
    $('set-name').addEventListener('input', e => { S.name = e.target.value; VK.saveSettings(); });
    $('set-q').addEventListener('change', e => { S.quality = e.target.value; VK.saveSettings(); G.applyQuality(); });
    $('set-bob').addEventListener('change', e => { S.bobbing = e.target.checked; VK.saveSettings(); }); $('set-inv').addEventListener('change', e => { S.invert = e.target.checked; VK.saveSettings(); }); $('set-cull').addEventListener('change', e => { S.cull = e.target.checked; VK.saveSettings(); }); $('set-fps').addEventListener('change', e => { S.showFps = e.target.checked; VK.saveSettings(); });
    clk('set-back', () => UI.show(G.state === 'playing' ? 's-pause' : 's-title')); clk('err-ok', () => $('s-err').classList.add('hidden'));
    clk('p-resume', () => UI.resume()); clk('p-settings', () => { loadSettings(); UI.show('s-settings'); }); clk('p-leave', () => UI.toMenu());
    clk('e-menu', () => UI.toMenu()); clk('e-again', () => { G.rematch ? (G.cfg && G.host ? G.rematch() : 0) : 0; });
    addEventListener('message', e => { const d = e.data; if (!d || d.src !== 'berkeos') return; if (d.type === 'lang' && VK.LANGS.indexOf(d.lang) >= 0 && !q.get('lang')) { VK.setLang(d.lang); renderStats(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'playing' && !G.ended && Net.role === null) UI.pause(); });
    $('bots').value = setup.bots; renderStats(); UI.show('s-title'); A.setVol(S.vol);
    try { parent.postMessage({ src: 'shardfall', type: 'ready' }, '*'); } catch (e) {}
    let last = performance.now(), warned = false, lastRaf = last, ilast = last;
    setInterval(() => { const n = performance.now(); if (Net.role !== null && G.state === 'playing' && n - lastRaf > 250) { const dt = Math.min(0.1, (n - ilast) / 1000); ilast = n; try { G.frame(dt); } catch (e) {} } else ilast = n; }, 40);
    (function loop(now) { lastRaf = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now; try { G.frame(dt); } catch (e) { if (!warned) { warned = true; console.error(e); } } requestAnimationFrame(loop); })(last);
    window.VK_READY = true;
  }
  function helloLoop() {
        const hello = { t: 'hello', name: ((S.name || '').trim() || 'Player').slice(0, 14) }; mpStatus(t('connecting'));
    let tries = 0; const seq0 = UI._initSeq | 0; const tick = () => {
      if (!Net.role) return;
      if ((UI._initSeq | 0) !== seq0) return;
      if (++tries > 16) { if (UI._migrating) { UI._migrating = false; G.endNet(t('hostLeft')); } else { Net.close(); mpStatus(t('errNet'), true); } return; }
      Net.send('host', hello); setTimeout(tick, 1000);
    }; tick();
  }
  function loadSettings() { $('set-name').value = S.name || ''; $('set-sens').value = S.sens; $('set-sens-v').textContent = (+S.sens).toFixed(2); $('set-fov').value = S.fov; $('set-fov-v').textContent = S.fov + '°'; $('set-vol').value = S.vol; $('set-vol-v').textContent = Math.round(S.vol * 100) + '%'; $('set-q').value = S.quality; $('set-bob').checked = !!S.bobbing; $('set-inv').checked = !!S.invert; $('set-fps').checked = !!S.showFps; $('set-cull').checked = S.cull !== false; }
  function hookNet() {
    Net.onData = (from, m) => G.onNetData(from, m);
    Net.onClose = id => {
      if (Net.role === 'host') { const aid = G.peerMap && G.peerMap.get(id), a = aid && G.byId.get(aid); if (a) { UI.toast(a.name + ' ' + t('left')); G.removeActor(a); G.peerMap.delete(id); if (G.peerNames) G.peerNames.delete(id); G.rosterDirty = true; } }
      else if (Net.role === 'client') UI.hostLost();
    };
  }
  window.addEventListener('DOMContentLoaded', boot);
})();
