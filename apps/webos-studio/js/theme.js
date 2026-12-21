Aga.theme = (() => {
  const PATH = '/Documents/aga-theme.css';
  const SEED = ':root {\n  --accent: #5aa9ff;\n  --accent2: #8b6cff;\n}\n\n#topbar {\n  letter-spacing: .2px;\n}\n';
  let style = null;

  const apply = () => {
    if (!style) {
      style = document.createElement('style');
      style.id = 'aga-user-css';
      document.head.appendChild(style);
    }
    const css = Aga.fs.exists(PATH) ? Aga.fs.readText(PATH) : '';
    style.textContent = css || '';
  };

  const ensure = () => {
    if (!Aga.fs.exists(PATH)) Aga.fs.write(PATH, SEED);
  };

  const open = () => {
    ensure();
    Aga.launch('editor', { dir: '/Documents', path: PATH });
  };

  const start = () => {
    apply();
    Aga.bus.on('fs', Aga.debounce(e => { if (!e || !e.path || e.path === '/' || e.path === PATH) apply(); }, 200));
  };

  return { PATH, apply, ensure, open, start };
})();
