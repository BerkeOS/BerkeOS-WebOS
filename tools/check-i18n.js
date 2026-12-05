const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'js', 'i18n'), langs = ['tr', 'en', 'de', 'fr'];
const keys = {};
langs.forEach(l => { const s = fs.readFileSync(path.join(dir, l + '.js'), 'utf8'); keys[l] = new Set([...s.matchAll(/['"]((?:settings\.(?:lw|bk|yts)_|ctxcfg\.|context\.)[A-Za-z0-9_]+)['"]\s*:/g)].map(m => m[1])); });
const all = new Set([].concat(...langs.map(l => [...keys[l]])));
let bad = 0;
all.forEach(k => langs.forEach(l => { if (!keys[l].has(k)) { console.log('EKSİK', l, k); bad++; } }));
const used = new Set();
['js/ui/live-wallpaper.js', 'js/core/settings-backup.js', 'js/apps/settings.js', 'js/ui/context-menu.js', 'js/ui/desktop.js'].forEach(f => {
    const s = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    for (const m of s.matchAll(/'((?:settings\.(?:lw|bk|yts)_|ctxcfg\.|context\.)[A-Za-z0-9_]+)'/g)) used.add(m[1]);
});
used.forEach(k => { if (!all.has(k) && !k.endsWith('_')) { console.log('KODDA VAR, SÖZLÜKTE YOK', k); bad++; } });
console.log(all.size + ' anahtar, ' + used.size + ' kullanılan, sorun: ' + bad);
process.exit(bad ? 1 : 0);
