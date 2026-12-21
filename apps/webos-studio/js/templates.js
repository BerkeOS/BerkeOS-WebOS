Aga.templates = (() => {
  const t = (k, v) => Aga.t(k, v);

  const page = (title, body, extra) => [
    '<!doctype html>',
    '<html lang="' + Aga.lang + '">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>' + Aga.esc(title) + '</title>',
    '<link rel="stylesheet" href="css/style.css">',
    '</head>',
    '<body>',
    body,
    '<script src="js/main.js"></script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');

  const baseCss = [
    '* { box-sizing: border-box; margin: 0; }',
    'body {',
    '  min-height: 100vh;',
    '  display: grid;',
    '  place-items: center;',
    '  font-family: system-ui, "Segoe UI", sans-serif;',
    '  color: #eef2ff;',
    '  background: radial-gradient(1200px 700px at 80% 10%, #6a2fd0 0%, transparent 60%), linear-gradient(160deg, #070a2e, #101a6b 60%, #1b0f4d);',
    '}',
    '.card {',
    '  width: min(92vw, 520px);',
    '  padding: 36px;',
    '  border-radius: 24px;',
    '  text-align: center;',
    '  background: rgba(255, 255, 255, 0.07);',
    '  border: 1px solid rgba(160, 190, 255, 0.28);',
    '  backdrop-filter: blur(18px);',
    '  box-shadow: 0 30px 80px rgba(0, 0, 20, 0.5);',
    '}',
    'h1 { font-size: 34px; margin-bottom: 10px; }',
    'p { color: #b9c6f5; line-height: 1.6; margin-bottom: 22px; }',
    'button {',
    '  border: 0;',
    '  cursor: pointer;',
    '  padding: 12px 22px;',
    '  border-radius: 14px;',
    '  font-size: 15px;',
    '  font-weight: 600;',
    '  color: #fff;',
    '  background: linear-gradient(135deg, #4da3ff, #8b6cff);',
    '  box-shadow: 0 10px 30px rgba(77, 163, 255, 0.35);',
    '}',
    'button:active { transform: scale(0.97); }',
    ''
  ].join('\n');

  const build = (kind, name) => {
    if (kind === 'welcome') {
      return {
        'index.html': page(name,
          '<main class="card">\n  <h1>' + Aga.esc(t('tpl.welcomeTitle')) + '</h1>\n  <p>' + Aga.esc(t('tpl.welcomeText')) + '</p>\n  <p id="clock"></p>\n  <button id="count">' + Aga.esc(t('tpl.counter')) + ': 0</button>\n</main>'),
        'css/style.css': baseCss + '#clock { font-size: 28px; font-weight: 700; color: #fff; }\n',
        'js/main.js': [
          'const label = ' + JSON.stringify(t('tpl.counter')) + ';',
          'const btn = document.getElementById("count");',
          'const clock = document.getElementById("clock");',
          'let n = 0;',
          'btn.addEventListener("click", () => {',
          '  n++;',
          '  btn.textContent = label + ": " + n;',
          '});',
          'const tick = () => { clock.textContent = new Date().toLocaleTimeString(); };',
          'tick();',
          'setInterval(tick, 1000);',
          ''
        ].join('\n')
      };
    }
    if (kind === 'todo') {
      return {
        'index.html': page(name,
          '<main class="card">\n  <h1>' + Aga.esc(t('tpl.todoTitle')) + '</h1>\n  <form id="form">\n    <input id="text" placeholder="' + Aga.esc(t('tpl.todoPlaceholder')) + '" autocomplete="off">\n    <button>' + Aga.esc(t('tpl.todoAdd')) + '</button>\n  </form>\n  <ul id="list"></ul>\n</main>'),
        'css/style.css': baseCss + [
          '#form { display: flex; gap: 10px; margin-bottom: 18px; }',
          'input { flex: 1; padding: 12px 14px; border-radius: 12px; border: 1px solid rgba(160, 190, 255, 0.35); background: rgba(8, 12, 50, 0.6); color: #fff; font-size: 15px; outline: none; }',
          'ul { list-style: none; padding: 0; text-align: left; display: grid; gap: 8px; }',
          'li { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.07); cursor: pointer; }',
          'li.done span { text-decoration: line-through; opacity: 0.5; }',
          'li i { margin-left: auto; opacity: 0.6; font-style: normal; }',
          ''
        ].join('\n'),
        'js/main.js': [
          'const form = document.getElementById("form");',
          'const input = document.getElementById("text");',
          'const list = document.getElementById("list");',
          'let items = [];',
          'const render = () => {',
          '  list.innerHTML = "";',
          '  items.forEach((it, i) => {',
          '    const li = document.createElement("li");',
          '    if (it.done) li.className = "done";',
          '    const s = document.createElement("span");',
          '    s.textContent = it.text;',
          '    const x = document.createElement("i");',
          '    x.textContent = "x";',
          '    x.addEventListener("click", e => { e.stopPropagation(); items.splice(i, 1); render(); });',
          '    li.addEventListener("click", () => { it.done = !it.done; render(); });',
          '    li.append(s, x);',
          '    list.append(li);',
          '  });',
          '};',
          'form.addEventListener("submit", e => {',
          '  e.preventDefault();',
          '  const v = input.value.trim();',
          '  if (!v) return;',
          '  items.push({ text: v, done: false });',
          '  input.value = "";',
          '  render();',
          '});',
          'render();',
          ''
        ].join('\n')
      };
    }
    if (kind === 'clock') {
      return {
        'index.html': page(name, '<main class="card">\n  <h1 id="time">--:--:--</h1>\n  <p id="date"></p>\n</main>'),
        'css/style.css': baseCss + '#time { font-size: 64px; letter-spacing: 2px; font-variant-numeric: tabular-nums; }\n',
        'js/main.js': [
          'const time = document.getElementById("time");',
          'const date = document.getElementById("date");',
          'const tick = () => {',
          '  const d = new Date();',
          '  time.textContent = d.toLocaleTimeString();',
          '  date.textContent = d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });',
          '};',
          'tick();',
          'setInterval(tick, 1000);',
          ''
        ].join('\n')
      };
    }
    return {
      'index.html': page(name, '<main class="card">\n  <h1>' + Aga.esc(name) + '</h1>\n  <p>' + Aga.esc(t('tpl.blankText')) + '</p>\n</main>'),
      'css/style.css': baseCss,
      'js/main.js': 'document.title = ' + JSON.stringify(name) + ';\n'
    };
  };

  const readme = () => [
    '# AgaOS',
    '',
    'TR: AgaOS tarayicida calisan bir web isletim sistemidir. Dosyalar sayfa yenilense de saklanir. Projeler klasorunde HTML, CSS ve JS dosyalari olusturup duzenleyebilir, ZIP olarak disa aktarabilirsin.',
    '',
    'EN: AgaOS is a web operating system that runs in your browser. Files persist across reloads. Create and edit HTML, CSS and JS files in the Projects folder and export them as a ZIP.',
    '',
    'DE: AgaOS ist ein Web-Betriebssystem im Browser. Dateien bleiben nach dem Neuladen erhalten. Erstelle und bearbeite HTML-, CSS- und JS-Dateien im Ordner Projekte und exportiere sie als ZIP.',
    '',
    'FR: AgaOS est un systeme d exploitation web dans votre navigateur. Les fichiers sont conserves apres rechargement. Creez et modifiez des fichiers HTML, CSS et JS dans le dossier Projets et exportez-les en ZIP.',
    ''
  ].join('\n');

  return { build, readme, kinds: ['blank', 'todo', 'clock'] };
})();
