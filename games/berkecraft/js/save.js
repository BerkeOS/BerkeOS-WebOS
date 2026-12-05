(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const KS = 'berkecraft:settings', KW = 'berkecraft:worlds', KD = 'berkecraft:w:';

  function get(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  const DEFAULTS = { lang: '', renderDist: 6, fov: 75, sens: 50, brightness: 50, volume: 70, clouds: true, dayLen: 10, bob: true, showFps: false };

  const Save = {
    settings: null,
    loadSettings: function () {
      const s = Object.assign({}, DEFAULTS, get(KS) || {});
      this.settings = s; return s;
    },
    saveSettings: function () { set(KS, this.settings); },

    list: function () {
      const l = get(KW) || [];
      return l.sort((a, b) => (b.played || 0) - (a.played || 0));
    },
    create: function (o) {
      const l = get(KW) || [];
      const id = 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
      const meta = { id: id, name: o.name, mode: o.mode, type: o.type, seed: o.seed, created: Date.now(), played: 0, days: 1 };
      l.push(meta); set(KW, l);
      return meta;
    },
    updateMeta: function (meta) {
      const l = get(KW) || [], i = l.findIndex(m => m.id === meta.id);
      if (i >= 0) l[i] = meta; else l.push(meta);
      return set(KW, l);
    },
    loadData: function (id) { return get(KD + id); },
    saveData: function (id, data) { return set(KD + id, data); },
    remove: function (id) {
      const l = (get(KW) || []).filter(m => m.id !== id); set(KW, l); del(KD + id);
    }
  };
  BC.Save = Save;
})();
