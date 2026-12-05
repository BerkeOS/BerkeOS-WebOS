(function () {
  'use strict';
  const BC = window.BC;
  const S = BC.Save.loadSettings();

  const q = new URLSearchParams(location.search).get('lang');
  let lang = (q && BC.LANGS.indexOf(q) >= 0) ? q : (S.lang && BC.LANGS.indexOf(S.lang) >= 0 ? S.lang : '');
  if (!lang) { const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); lang = BC.LANGS.indexOf(n) >= 0 ? n : 'en'; }
  BC.setLang(lang);

  BC.UI.init();
  BC.Game.init();
  BC.UI.show('s-title');

  addEventListener('message', e => {
    const d = e.data; if (!d || d.src !== 'berkeos') return;
    if (d.type === 'lang' && BC.LANGS.indexOf(d.lang) >= 0 && d.lang !== BC.getLang() && !q) BC.setLang(d.lang);
  });
  addEventListener('beforeunload', () => { try { if (BC.Game.state === 'playing') BC.Game.saveNow(false); } catch (e) {} });
  document.addEventListener('visibilitychange', () => { try { if (document.hidden && BC.Game.state === 'playing') BC.Game.saveNow(false); } catch (e) {} });
  try { parent.postMessage({ src: 'berkecraft', type: 'ready' }, '*'); } catch (e) {}
  window.BC_READY = true;
})();
