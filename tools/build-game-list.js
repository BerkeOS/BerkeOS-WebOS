const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(__dirname, 'game-sources.txt');
const OUT_DIR = path.join(ROOT, 'games', 'archive');
const TOKEN = process.env.GITHUB_TOKEN || '';

const PERMISSIVE = new Set(['MIT', 'MIT-0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Apache-2.0', 'CC0-1.0', 'Unlicense', '0BSD', 'Zlib']);
const NO_ATTRIBUTION = new Set(['CC0-1.0', 'Unlicense', '0BSD', 'MIT-0']);

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function gh(url) {
    const headers = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'berkeos-game-archive' };
    if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 429) { API_LIMITED = true; return null; }
    if (!res.ok) return null;
    return res.json();
}

let API_LIMITED = false;

const LICENSE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING', 'LICENCE', 'license.txt', 'license'];
function classifyLicense(t) {
    const x = t.replace(/\s+/g, ' ');
    if (/Permission is hereby granted, free of charge/i.test(x)) return /without restriction/i.test(x) && /No attribution|MIT-0/i.test(x) ? 'MIT-0' : 'MIT';
    if (/Redistribution and use in source and binary forms/i.test(x)) return /Neither the name/i.test(x) ? 'BSD-3-Clause' : 'BSD-2-Clause';
    if (/Apache License,? Version 2\.0/i.test(x)) return 'Apache-2.0';
    if (/This is free and unencumbered software released into the public domain/i.test(x)) return 'Unlicense';
    if (/CC0 1\.0 Universal|Creative Commons Legal Code.*CC0/i.test(x)) return 'CC0-1.0';
    if (/Permission to use, copy, modify, and\/or distribute this software for any purpose with or without fee/i.test(x)) return 'ISC';
    if (/zlib License|This software is provided 'as-is'/i.test(x)) return 'Zlib';
    if (/GNU AFFERO GENERAL PUBLIC LICENSE/i.test(x)) return 'AGPL-3.0';
    if (/GNU LESSER GENERAL PUBLIC LICENSE/i.test(x)) return 'LGPL';
    if (/GNU GENERAL PUBLIC LICENSE\s*Version 3/i.test(x)) return 'GPL-3.0';
    if (/GNU GENERAL PUBLIC LICENSE\s*Version 2/i.test(x)) return 'GPL-2.0';
    if (/Mozilla Public License/i.test(x)) return 'MPL-2.0';
    if (/Attribution-NonCommercial/i.test(x)) return 'CC-BY-NC';
    if (/Attribution-ShareAlike/i.test(x)) return 'CC-BY-SA';
    return null;
}
async function rawLicense(owner, repo) {
    for (const f of LICENSE_FILES) {
        const url = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/HEAD/' + f;
        try {
            const r = await fetch(url);
            if (r.ok) {
                const spdx = classifyLicense((await r.text()).slice(0, 6000));
                return { spdx: spdx || 'UNKNOWN', url: 'https://github.com/' + owner + '/' + repo + '/blob/HEAD/' + f };
            }
        } catch (e) {  }
    }
    return null;
}

function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

(async function main() {
    const lines = fs.readFileSync(SRC, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const ok = [], review = [], missing = [];

    for (const line of lines) {
        const [repoPart, playOverride] = line.split('|').map(s => s.trim());
        const [owner, repo] = repoPart.split('/');
        if (!owner || !repo) { missing.push(line); continue; }

        let info = await gh('https://api.github.com/repos/' + owner + '/' + repo);
        await sleep(150);
        let rawLic = null;
        if (!info && API_LIMITED) {
            rawLic = await rawLicense(owner, repo);
            if (!rawLic) { missing.push(repoPart); console.warn('! LICENSE bulunamadı (API sınırlı): ' + repoPart); }
            info = { name: repo, owner: { login: owner }, html_url: 'https://github.com/' + owner + '/' + repo, license: rawLic ? { spdx_id: rawLic.spdx } : null,
                     homepage: '', has_pages: true, description: '', topics: [], archived: false, _raw: true };
            if (!rawLic) { review.push({ id: slug(repo), name: repo, author: owner, license: 'NONE', source: info.html_url, reason: 'LICENSE dosyası bulunamadı' }); continue; }
        } else if (!info) { missing.push(repoPart); console.warn('! bulunamadı: ' + repoPart); continue; }

        const spdx = info.license && info.license.spdx_id ? info.license.spdx_id : null;
        const permissive = !!spdx && PERMISSIVE.has(spdx);

        let play = playOverride || '';
        if (!play && info.homepage && /^https?:\/\//i.test(info.homepage)) play = info.homepage;
        if (!play && info.has_pages) play = 'https://' + owner.toLowerCase() + '.github.io/' + repo + '/';

        const entry = {
            id: slug(repo),
            name: /[A-Z]/.test(info.name) ? info.name.replace(/[-_]+/g, ' ') : info.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            author: info.owner.login,
            license: spdx || 'NONE',
            attribution: !(spdx && NO_ATTRIBUTION.has(spdx)),
            source: info.html_url,
            play: play || null,
            playVerified: false,
            desc: info.description || '',
            tags: (info.topics || []).slice(0, 4),
            assetsNote: 'Sanat/müzik ayrı lisanslı olabilir; yayından önce kaynak repoyu kontrol et.',
            checked: new Date().toISOString().slice(0, 10)
        };

        if (permissive && !info.archived && entry.play) {
            if (info._raw) { entry.licenseUrl = rawLic.url; }
            else {
                const lic = await gh('https://api.github.com/repos/' + owner + '/' + repo + '/license');
                await sleep(150);
                entry.licenseUrl = (lic && lic.html_url) || info.html_url;
            }
            ok.push(entry);
            console.log('+ ' + spdx.padEnd(13) + ' ' + owner + '/' + repo);
        } else {
            entry.reason = !spdx ? 'lisans yok / tanınmadı'
                : !permissive ? 'izin verici değil (' + spdx + ') — şartlarını oku'
                : info.archived ? 'repo arşivlenmiş'
                : 'oynanacak adres bulunamadı';
            review.push(entry);
            console.log('? ' + (spdx || 'NONE').padEnd(13) + ' ' + owner + '/' + repo + '  -> ' + entry.reason);
        }
    }

    fs.mkdirSync(OUT_DIR, { recursive: true });
    const stamp = new Date().toISOString();
    fs.writeFileSync(path.join(OUT_DIR, 'games.json'), JSON.stringify({ version: 1, generated: stamp, games: ok }, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'games.review.json'), JSON.stringify({ version: 1, generated: stamp, games: review }, null, 2));
    console.log('\nHazır: ' + ok.length + ' oyun games.json, ' + review.length + ' oyun games.review.json' + (missing.length ? ', ' + missing.length + ' bulunamadı' : ''));
})().catch(e => { console.error(e.message); process.exit(1); });
