const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'games', 'archive', 'games.json');
const CACHE = path.join(__dirname, '.discover-cache.json');
const TOKEN = process.env.GITHUB_TOKEN || '';
const MIN_STARS = +(process.env.MIN_STARS || 5);
const MAX_PAGES_MIT = +(process.env.MAX_PAGES_MIT || 10);
const MAX_PAGES_OTHER = +(process.env.MAX_PAGES_OTHER || 2);
const DELAY = TOKEN ? 2300 : 6800;

const TOPICS = ['html5-game', 'browser-game', 'javascript-game', 'phaser-game', 'canvas-game', 'web-game', 'threejs-game', 'pixijs-game'];
const LICENSES = ['mit', 'apache-2.0', 'bsd-3-clause', 'bsd-2-clause', 'cc0-1.0', 'unlicense', 'isc'];
const PERMISSIVE = new Set(['MIT', 'MIT-0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Apache-2.0', 'CC0-1.0', 'Unlicense', '0BSD', 'Zlib']);
const NO_ATTRIBUTION = new Set(['CC0-1.0', 'Unlicense', '0BSD', 'MIT-0']);
const NOT_GAME = /\b(engine|framework|library|libs?|boilerplate|starter|template|tutorials?|course|toolkit|sdk|plugin|generator|editor|wrapper|bindings?|cheat ?sheet|awesome|collection of|examples?|workshop|demo for|helper|tool|companion|manager|maker|journey|utility|utils?|replacement for|provides a|for developers)\b|\.js$/i;
const NON_WEB = /\b(python|pygame|pytorch|tensorflow|java|javafx|fxgl|rust|cargo|crate|c\+\+|cpp|ncurses|terminal|tui|cli|assembly|x86|unity|unreal|pico-?8|lua|love2d|kotlin|android|ios|swift|c#|csharp|dotnet|reinforcement|neural|genetic|deep learning|machine learning|ide|book|docs?|documentation|scripts?|dataset|json|api|npm|package|component|ui kit|asset pack|paint|drawing board|whiteboard|portfolio|resume|dashboard|admin|todo|calculator|weather|chat ?app)\b/i;
const BAD_HOST = /(^|\.)(github\.com|npmjs\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|medium\.com|dev\.to|discord\.(gg|com)|facebook\.com|linkedin\.com|reddit\.com|play\.google\.com|apps\.apple\.com|store\.steampowered\.com|chrome\.google\.com|addons\.mozilla\.org|crates\.io|pypi\.org|rubygems\.org|packagist\.org|hub\.docker\.com|readthedocs\.(io|org)|gitlab\.com|bitbucket\.org|itch\.io)$/i;
const BLOG_PATH = /\/(blog|posts?|articles?|docs?|wiki|20\d\d)\//i;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const loadCache = () => { try { return JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e) { return { done: {}, repos: {} }; } };
const saveCache = c => fs.writeFileSync(CACHE, JSON.stringify(c));

function playUrl(r) {
    if (r.h && /^https?:\/\//i.test(r.h)) {
        try { if (!BAD_HOST.test(new URL(r.h).hostname)) return r.h; } catch (e) {}
    }
    if (r.p) return 'https://' + r.o.toLowerCase() + '.github.io/' + r.n + '/';
    return '';
}
function reject(r) {
    if (!r.s || !PERMISSIVE.has(r.s)) return 'lisans';
    if ((r.st || 0) < MIN_STARS) return 'yıldız';
    const blob = r.n + ' ' + (r.d || '') + ' ' + (r.t || []).join(' ');
    if (NOT_GAME.test(blob)) return 'oyun değil';
    if (NON_WEB.test(blob)) return 'tarayıcı oyunu değil';
    const pu = playUrl(r);
    if (!pu) return 'oynanacak adres yok';
    if (BLOG_PATH.test(pu)) return 'blog/belge sayfası';
    return null;
}

async function search() {
    const cache = loadCache();
    for (const topic of TOPICS) for (const lic of LICENSES) {
        const key = topic + '|' + lic + '|all';
        if (cache.done[key]) continue;
        const maxPages = lic === 'mit' ? MAX_PAGES_MIT : MAX_PAGES_OTHER;
        for (let page = 1; page <= maxPages; page++) {
            const q = 'topic:' + topic + ' license:' + lic + ' archived:false fork:false stars:>=' + MIN_STARS;
            const url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&sort=stars&order=desc&per_page=100&page=' + page;
            const headers = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'berkeos-game-archive' };
            if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
            let data = null;
            for (let attempt = 0; attempt < 3 && !data; attempt++) {
                const res = await fetch(url, { headers });
                if (res.status === 403 || res.status === 429) { console.log('  (sınır doldu, 62 sn bekleniyor)'); await sleep(62000); continue; }
                data = res.ok ? await res.json() : { items: [] };
            }
            if (!data) { saveCache(cache); console.log('Arama durdu (sınır). Tekrar çalıştırırsan devam eder.'); return; }
            await sleep(DELAY);
            const items = data.items || [];
            items.forEach(r => {
                cache.repos[r.full_name] = { n: r.name, o: r.owner.login, s: r.license && r.license.spdx_id, d: r.description || '', t: (r.topics || []).slice(0, 5),
                    h: r.homepage || '', p: !!r.has_pages, st: r.stargazers_count, b: r.default_branch, u: r.updated_at };
            });
            console.log(topic.padEnd(16) + lic.padEnd(14) + 'sayfa ' + page + ': ' + items.length + ' (aday: ' + Object.keys(cache.repos).length + ')');
            if (items.length < 100) break;
        }
        cache.done[key] = 1; saveCache(cache);
    }
    console.log('Arama bitti. Şimdi: node tools/discover-games.js build');
}

function build() {
    const cache = loadCache();
    const db = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { version: 1, games: [] };
    if (process.argv.includes('--rebuild')) db.games = db.games.filter(g => !g.auto);
    const bySource = new Set(db.games.map(g => String(g.source).toLowerCase()));
    const usedIds = new Set(db.games.map(g => g.id));
    const today = new Date().toISOString().slice(0, 10);
    let added = 0;
    const entries = Object.entries(cache.repos).sort((a, b) => (b[1].st || 0) - (a[1].st || 0));
    for (const [full, r] of entries) {
        if (reject(r)) continue;
        const source = 'https://github.com/' + full;
        if (bySource.has(source.toLowerCase())) continue;
        let id = slug(r.n);
        if (usedIds.has(id)) id = slug(r.o + '-' + r.n);
        if (usedIds.has(id)) continue;
        usedIds.add(id); bySource.add(source.toLowerCase());
        db.games.push({
            id, name: /[A-Z]/.test(r.n) ? r.n.replace(/[-_]+/g, ' ') : r.n.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            author: r.o, license: r.s, attribution: !NO_ATTRIBUTION.has(r.s),
            source, licenseUrl: source,
            play: playUrl(r), playVerified: false, desc: (r.d || '').slice(0, 160), tags: (r.t || []).slice(0, 4),
            stars: r.st || 0, checked: today, auto: true
        });
        added++;
    }
    db.generated = new Date().toISOString();
    fs.writeFileSync(OUT, JSON.stringify(db));
    console.log('Önbellekte ' + entries.length + ' aday var; ' + added + ' oyun eklendi. games.json: ' + db.games.length + ' oyun (' + (fs.statSync(OUT).size / 1024 | 0) + ' KB).');
}

function stats() {
    const cache = loadCache(), why = {}; let ok = 0;
    Object.values(cache.repos).forEach(r => { const x = reject(r); if (x) why[x] = (why[x] || 0) + 1; else ok++; });
    console.log('Aday: ' + Object.keys(cache.repos).length + ' | uygun: ' + ok + ' | elenen:', why, '| tamamlanan sorgu:', Object.keys(cache.done).length);
}

const mode = process.argv[2];
if (mode === 'search') search().catch(e => { console.error(e.message); process.exit(1); });
else if (mode === 'build') build();
else if (mode === 'stats') stats();
else { console.log('Kullanım: node tools/discover-games.js search | build | stats'); process.exit(mode ? 1 : 0); }
