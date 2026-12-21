const fs = require('fs');
const swPath = 'service-worker.js';
let sw = fs.readFileSync(swPath, 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const eager = new Set();
for (const m of html.matchAll(/<script[^>]+src="([^"#?]+)"/g)) if (!/^https?:/.test(m[1])) eager.add(m[1]);
for (const m of html.matchAll(/<link[^>]+href="([^"#?]+)"/g)) if (/stylesheet|icon|manifest/.test(m[0]) && !/^https?:/.test(m[1])) eager.add(m[1]);
const fixed = ['./', 'index.html', 'bios/index.html', 'manifest.json',
  'assets/icons/app-icon.webp', 'assets/icons/app-icon-192.webp', 'assets/icons/app-icon-maskable.webp', 'assets/icons/favicon.ico', 'assets/icons/logo.webp', 'assets/icons/logo-blue.webp', 'assets/icons/logo-red.webp',
  'assets/icons/folder.webp', 'assets/wallpapers/berkeos-gece.webp', 'bios/css/bios.css', 'bios/js/bios.js'];
fixed.forEach(f => eager.add(f));
const prev = new Set();
for (const m of sw.matchAll(/^\s*"([^"]+)",?\s*$/gm)) prev.add(m[1]);
const lm = fs.readFileSync('js/core/lazy-modules.js', 'utf8') + fs.readFileSync('js/core/lazy-css.js', 'utf8');
for (const m of lm.matchAll(/'((?:js|css)\/[^']+\.(?:js|css))'/g)) prev.add(m[1]);
try { fs.readdirSync('js/apps/lite4').filter(f => f.endsWith('.js')).forEach(f => prev.add('js/apps/lite4/' + f)); } catch (e) {}
try { fs.readdirSync('js/apps/next').filter(f => f.endsWith('.js')).forEach(f => prev.add('js/apps/next/' + f)); } catch (e) {}
try { const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(d + '/' + e.name) : prev.add(d + '/' + e.name)); walk('games/shardfall'); prev.add('assets/icons/apps/shardfall.svg'); } catch (e) {}
try { const walkW = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walkW(d + '/' + e.name) : prev.add(d + '/' + e.name)); walkW('apps/webos-studio'); } catch (e) {}
const exists = f => f === './' || fs.existsSync(f);
const core = [...eager].filter(exists);
const lazy = [...prev].filter(f => !eager.has(f) && exists(f) && !/logo(-blue|-red)?\.png$/.test(f));
const fmt = a => a.map(x => '    "' + x + '"').join(',\n');
sw = sw.replace(/const PRECACHE_URLS = \[[\s\S]*?\n\];\n/, '');
sw = sw.replace(/const CORE_URLS = \[[\s\S]*?\n\];\n+const LAZY_URLS = \[[\s\S]*?\n\];\n/, '');
sw = sw.replace(/(const CACHE_NAME = [^\n]*\n)/, `$1\n// ---- OTOMATİK ÜRETİLİR: node tools/gen-sw-lists.js ----\nconst CORE_URLS = [\n${fmt(core)}\n];\n\nconst LAZY_URLS = [\n${fmt(lazy)}\n];\n`);
fs.writeFileSync(swPath, sw);
console.log('CORE', core.length, 'LAZY', lazy.length);
