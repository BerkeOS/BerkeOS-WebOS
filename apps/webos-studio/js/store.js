Aga.settings = (() => {
  const KEY = 'agaos.settings.v1';
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  const defaults = {
    lang: ['tr', 'en', 'de', 'fr'].includes(nav) ? nav : 'en',
    userName: 'Aga',
    accent: '#5aa9ff',
    wallpaper: { mode: 'generated', value: 'neon', dim: 0.08, blur: 0 },
    dockSize: 56,
    dockMagnify: true,
    widgetsVisible: true,
    widgets: { music: true, system: true, weather: true },
    city: { name: 'İstanbul', lat: 41.01, lon: 28.98 },
    clock24: true,
    pinned: ['files', 'browser', 'editor', 'source', 'music', 'photos', 'notes', 'calc', 'apps', 'settings', 'terminal'],
    desktop: ['computer', 'trash', 'browser', 'editor', 'source', 'terminal', 'music', 'apps', 'projects', 'settings', 'photos'],
    iconPos: {},
    customApps: [],
    recent: [],
    volume: 0.7,
    filesView: 'grid'
  };
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
  const merged = {};
  for (const k in defaults) {
    const d = defaults[k];
    const v = data[k];
    merged[k] = v === undefined ? d : (d && typeof d === 'object' && !Array.isArray(d) ? Object.assign({}, d, v) : v);
  }
  const save = Aga.debounce(() => {
    try { localStorage.setItem(KEY, JSON.stringify(merged)); } catch (e) { }
  }, 200);
  return {
    get: k => merged[k],
    set(k, v, silent) {
      merged[k] = v;
      save();
      if (!silent) Aga.bus.emit('settings', { key: k });
    },
    patch(k, part) {
      merged[k] = Object.assign({}, merged[k], part);
      save();
      Aga.bus.emit('settings', { key: k });
    },
    reset() {
      try { localStorage.removeItem(KEY); } catch (e) { }
    }
  };
})();
