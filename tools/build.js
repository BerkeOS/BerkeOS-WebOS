const fs = require('fs'), path = require('path');
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
(function cp(s, d) {
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(s)) {
    if (['dist', 'tools', 'node_modules', 'docs'].includes(f) && s === '.') continue;
    const sp = path.join(s, f), dp = path.join(d, f);
    fs.statSync(sp).isDirectory() ? cp(sp, dp) : fs.copyFileSync(sp, dp);
  }
})('.', out);
let html = fs.readFileSync('index.html', 'utf8');
const re = /[ \t]*<link rel="stylesheet" href="(css\/[^"\/]+\.css)">\n/g;
const files = []; let first = true;
html = html.replace(re, (m, f) => { files.push(f); if (first) { first = false; return '    <link rel="stylesheet" href="css/bundle.css">\n'; } return ''; });
fs.writeFileSync(path.join(out, 'css/bundle.css'), files.map(f => `/* ${f} */\n` + fs.readFileSync(f, 'utf8')).join('\n'));
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('CSS birleştirildi:', files.length, 'dosya -> css/bundle.css');
let esbuild = null; try { esbuild = require('esbuild'); } catch (e) {}
if (esbuild) {
  let n = 0, a = 0, b = 0;
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (!/vendor|cm6-build/.test(p)) walk(p); }
    else if (f.endsWith('.js')) { const s = fs.readFileSync(p, 'utf8'); const r = esbuild.transformSync(s, { minifyWhitespace: true, minifySyntax: true, charset: 'utf8' }); fs.writeFileSync(p, r.code); a += s.length; b += r.code.length; n++; } } })(out + '/js');
  console.log('JS küçültüldü:', n, 'dosya', a, '->', b);
} else console.log('esbuild yok: JS küçültme atlandı (npm i esbuild ile açılır).');
