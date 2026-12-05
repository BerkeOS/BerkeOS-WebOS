const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games', 'archive');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i > -1 ? Number(args[i + 1]) : d; };
const sopt = (n, d) => { const i = args.indexOf('--' + n); return i > -1 ? args[i + 1] : d; };
const CONC = opt('concurrency', 16), TIMEOUT = opt('timeout', 15000), RETRIES = opt('retries', 2), DRY = args.includes('--dry');
const OUT = sopt('file', path.join(DIR, 'games.json'));
const REVIEW = path.join(path.dirname(OUT), 'games.review.json');
const UNSURE = path.join(path.dirname(OUT), 'games.unsure.json');

function embedBlocked(h) {
    const xfo = (h.get('x-frame-options') || '').toLowerCase();
    if (xfo.includes('deny') || xfo.includes('sameorigin')) return true;
    const csp = h.get('content-security-policy') || '';
    const m = csp.match(/frame-ancestors([^;]*)/i);
    if (m && !/(^|\s)\*(\s|$)/.test(m[1]) && !/https?:\/\/\*/.test(m[1])) return true;
    return false;
}
const GONE_RX = /There isn't a GitHub Pages site here|DEPLOYMENT_NOT_FOUND|No such app|Site not found|Page not found - GitHub Pages|this site can.?t be reached|Application Error|Project not found|The deployment could not be found/i;

async function once(url) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
        const res = await fetch(url, { redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 berkeos-game-archive-check' } });
        let body = '';
        try { body = (await res.text()).slice(0, 4000); } catch (e) {}
        if (res.status === 404 || res.status === 410) return { dead: 'HTTP ' + res.status };
        if (!res.ok) return { unsure: 'HTTP ' + res.status };
        const ct = res.headers.get('content-type') || '';
        if (ct && !/html/i.test(ct)) return { dead: 'HTML değil (' + ct.split(';')[0] + ')' };
        if (GONE_RX.test(body)) return { dead: 'sayfa yok ekranı' };
        return { ok: true, embed: !embedBlocked(res.headers) };
    } catch (e) {
        const code = (e.cause && e.cause.code) || '';
        if (code === 'ENOTFOUND' || code === 'ERR_INVALID_URL') return { dead: 'alan adı yok (' + code + ')' };
        return { unsure: e.name === 'AbortError' ? 'zaman aşımı' : 'bağlantı hatası ' + code };
    } finally { clearTimeout(t); }
}
async function check(url) {
    let r;
    for (let n = 0; n <= RETRIES; n++) {
        r = await once(url);
        if (!r.unsure) return r;
        await new Promise(s => setTimeout(s, 1500 * (n + 1)));
    }
    return r;
}

(async function () {
    const data = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    let review = { games: [] }; try { review = JSON.parse(fs.readFileSync(REVIEW, 'utf8')); } catch (e) {}
    const keep = [], dead = [], unsure = [];
    let i = 0, done = 0, ok = 0, noEmbed = 0;
    await Promise.all(Array.from({ length: CONC }, async () => {
        while (i < data.games.length) {
            const g = data.games[i++];
            const r = await check(g.play);
            if (r.dead) dead.push({ id: g.id, name: g.name, author: g.author, license: g.license, source: g.source, play: g.play, reason: 'ölü bağlantı: ' + r.dead });
            else if (r.unsure) { unsure.push({ id: g.id, name: g.name, play: g.play, reason: r.unsure }); keep.push(g); }
            else { g.playVerified = true; if (!r.embed) { g.embed = false; noEmbed++; } else delete g.embed; ok++; keep.push(g); }
            if (++done % 100 === 0) console.log('  ' + done + '/' + data.games.length);
        }
    }));
    keep.sort((a, b) => (b.stars || 0) - (a.stars || 0));
    console.log('\nToplam: ' + data.games.length);
    console.log('Çalışan: ' + ok + ' (iframe yasak, yeni sekmede açılır: ' + noEmbed + ')');
    console.log('Belirsiz (silinmedi): ' + unsure.length);
    console.log('Ölü (silinecek): ' + dead.length);
    dead.slice(0, 15).forEach(d => console.log('   - ' + d.name + '  [' + d.reason + ']'));
    if (DRY) { console.log('\n--dry: hiçbir dosya değiştirilmedi.'); return; }
    fs.copyFileSync(OUT, OUT + '.bak');
    fs.writeFileSync(OUT, JSON.stringify({ version: 1, generated: new Date().toISOString(), games: keep }));
    fs.writeFileSync(REVIEW, JSON.stringify({ version: 1, generated: new Date().toISOString(), games: (review.games || []).concat(dead) }, null, 1));
    fs.writeFileSync(UNSURE, JSON.stringify({ version: 1, generated: new Date().toISOString(), games: unsure }, null, 1));
    console.log('\nBitti. Yedek: ' + path.basename(OUT) + '.bak | silinenler: games.review.json | belirsizler: games.unsure.json');
    console.log('Belirsizler için betiği biraz sonra tekrar çalıştırabilirsin.');
})();
