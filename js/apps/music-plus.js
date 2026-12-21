(() => {
    const L = {
        tr: { more: 'Daha fazla', arch: 'Arşiv', disc: 'Keşfet', set: 'Ayarlar', name: 'Liste adı, Enter', empty: 'Bu liste boş. Kitaplıkta şarkının yanındaki + ile ekle.', none: 'Önce soldan bir liste oluştur.', del: 'Listeyi sil', search: 'İnternette şarkı ara, Enter', trend: 'Popüler', load: 'Yükleniyor…', err: 'Bağlanılamadı. İnterneti kontrol et.', add: 'Kitaplığa ekle', added: 'Eklendi', cover: 'Kapak stili', mix: 'Karışık', viz: 'Görselleştirici', auto: 'Sonraki şarkıya otomatik geç', rate: 'Çalma hızı', key: 'Audius API anahtarı (isteğe bağlı)' },
        en: { more: 'Load more', arch: 'Archive', disc: 'Discover', set: 'Settings', name: 'List name, Enter', empty: 'This list is empty. Add songs with + in the Library.', none: 'Create a list on the left first.', del: 'Delete list', search: 'Search songs online, Enter', trend: 'Trending', load: 'Loading…', err: 'Could not connect. Check your internet.', add: 'Add to library', added: 'Added', cover: 'Cover style', mix: 'Mixed', viz: 'Visualizer', auto: 'Autoplay next song', rate: 'Playback speed', key: 'Audius API key (optional)' },
        de: { more: 'Mehr laden', arch: 'Archiv', disc: 'Entdecken', set: 'Einstellungen', name: 'Listenname, Enter', empty: 'Diese Liste ist leer. Füge Titel mit + in der Bibliothek hinzu.', none: 'Erstelle zuerst links eine Liste.', del: 'Liste löschen', search: 'Online suchen, Enter', trend: 'Beliebt', load: 'Lädt…', err: 'Keine Verbindung. Prüfe dein Internet.', add: 'Zur Bibliothek', added: 'Hinzugefügt', cover: 'Cover-Stil', mix: 'Gemischt', viz: 'Visualisierung', auto: 'Nächsten Titel automatisch', rate: 'Tempo', key: 'Audius-API-Schlüssel (optional)' },
        fr: { more: 'Voir plus', arch: 'Archives', disc: 'Découvrir', set: 'Réglages', name: 'Nom de la liste, Entrée', empty: 'Liste vide. Ajoutez avec + dans la bibliothèque.', none: 'Créez d’abord une liste à gauche.', del: 'Supprimer la liste', search: 'Chercher en ligne, Entrée', trend: 'Tendances', load: 'Chargement…', err: 'Connexion impossible. Vérifiez internet.', add: 'Ajouter', added: 'Ajouté', cover: 'Style de pochette', mix: 'Mixte', viz: 'Visualiseur', auto: 'Lecture auto suivante', rate: 'Vitesse', key: 'Clé API Audius (facultative)' }
    };
    const T = k => (L[localStorage.getItem('berkeos_lang')] || L.tr)[k];
    const K = n => (typeof SystemUsers !== 'undefined') ? SystemUsers.key(n) : n;
    const read = (n, d) => { try { return JSON.parse(localStorage.getItem(K(n))) || d; } catch (e) { return d; } };
    const write = (n, v) => { try { localStorage.setItem(K(n), JSON.stringify(v)); } catch (e) {} };
    const E = x => Security.escapeHtml(String(x == null ? '' : x));
    const cfg = Object.assign({ cover: 'mix', viz: true, autoNext: true, rate: 1, key: '' }, read('berkeos_music_cfg', {}));
    const keyOf = tr => (tr.dirPath || []).join('/') + '/' + tr.name;
    const lists = () => read('berkeos_music_lists', []);
    const save = l => { write('berkeos_music_lists', l); renderMusic(); };
    const covers = new Map();
    let queue = null, creating = false;
    const disc = { q: '', items: null, busy: false, err: false, src: 'audius', genre: '', time: 'week', page: 0, more: false, req: 0 };
    const GENRES = ['Pop', 'Hip-Hop/Rap', 'Electronic', 'Rock', 'R&B/Soul', 'Lo-Fi', 'House', 'Jazz', 'Classical', 'Metal', 'Latin', 'Ambient'];
    const nameOf = x => String(x.title).replace(/[./\\]/g, ' ') + '.stream';

    function draw(name) {
        let h = 2166136261;
        for (const c of String(name)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
        const R = () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296);
        const S = 240, cv = document.createElement('canvas'); cv.width = cv.height = S;
        const g = cv.getContext('2d'), hue = R() * 360;
        const col = (d, l, a) => `hsla(${(hue + d) % 360},82%,${l}%,${a == null ? 1 : a})`;
        const bg = g.createLinearGradient(0, 0, S * R(), S);
        bg.addColorStop(0, col(0, 22)); bg.addColorStop(1, col(70, 48));
        g.fillStyle = bg; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 5; i++) {
            const x = R() * S, y = R() * S, r = 50 + R() * 100, b = g.createRadialGradient(x, y, 0, x, y, r);
            const d = R() * 200; b.addColorStop(0, col(d, 62, .75)); b.addColorStop(1, col(d, 62, 0));
            g.fillStyle = b; g.fillRect(0, 0, S, S);
        }
        const kinds = ['rings', 'waves', 'shards', 'orbit', 'horizon'];
        const kind = cfg.cover === 'mix' ? kinds[Math.floor(R() * 5)] : cfg.cover;
        const cx = 60 + R() * 120, cy = 60 + R() * 120;
        g.lineWidth = 2;
        if (kind === 'rings') for (let i = 1; i < 16; i++) { g.strokeStyle = col(180, 85, .6); const a = R() * 6.28; g.beginPath(); g.arc(cx, cy, i * 11, a, a + 2 + R() * 4); g.stroke(); }
        if (kind === 'waves') { const f = .02 + R() * .04, amp = 10 + R() * 22; for (let y = 20; y < S; y += 12) { g.strokeStyle = col(y, 82, .6); g.beginPath(); for (let x = 0; x <= S; x += 4) g.lineTo(x, y + Math.sin(x * f + y * .05) * amp * Math.sin(x / S * 3.14)); g.stroke(); } }
        if (kind === 'shards') for (let i = 0; i < 18; i++) { g.fillStyle = col(R() * 160, 40 + R() * 45, .55); g.beginPath(); g.moveTo(cx, cy); const a = R() * 6.28; g.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220); g.lineTo(cx + Math.cos(a + .3) * 220, cy + Math.sin(a + .3) * 220); g.fill(); }
        if (kind === 'orbit') { for (let i = 0; i < 7; i++) { const a = R() * 3.14, rx = 30 + i * 17; g.strokeStyle = col(160, 88, .5); g.beginPath(); g.ellipse(120, 120, rx, rx * .38, a, 0, 6.28); g.stroke(); g.fillStyle = col(i * 30, 80); g.beginPath(); g.arc(120 + Math.cos(a) * rx, 120 + Math.sin(a) * rx, 3 + R() * 6, 0, 6.28); g.fill(); } }
        if (kind === 'horizon') { const sun = g.createLinearGradient(0, 40, 0, 160); sun.addColorStop(0, col(60, 80)); sun.addColorStop(1, col(320, 55)); g.fillStyle = sun; g.beginPath(); g.arc(120, 115, 62, 0, 6.28); g.fill(); g.fillStyle = col(0, 10); g.fillRect(0, 150, S, 90); g.strokeStyle = col(180, 65, .8); for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(120 + i * 8, 150); g.lineTo(120 + i * 45, S); g.stroke(); } for (let y = 154, d = 5; y < S; y += d, d *= 1.35) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } }
        for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${R() * .12})`; g.fillRect(R() * S, R() * S, 1.5, 1.5); }
        return cv.toDataURL('image/jpeg', .82);
    }
    const coverStyle = name => {
        const k = cfg.cover + name;
        if (!covers.has(k)) covers.set(k, draw(name || 'BerkeOS'));
        return `background:url(${covers.get(k)}) center/cover`;
    };

    async function getJson(u) {
        const res = await fetch(u);
        if (!res.ok) throw new Error(res.status);
        return res.json();
    }

    async function load(q, next) {
        const req = ++disc.req;
        disc.page = next ? disc.page + 1 : 0;
        if (!next) disc.items = null;
        disc.q = q; disc.busy = true; disc.err = false; renderMusic();
        try {
            let found, more;
            if (disc.src === 'audius') {
                const u = new URL('https://api.audius.co/v1/tracks/' + (q ? 'search' : 'trending'));
                const p = { app_name: 'BerkeOS', limit: 50, offset: disc.page * 50, query: q, genre: disc.genre, time: q ? '' : disc.time, api_key: cfg.key };
                Object.entries(p).forEach(([k, v]) => { if (v !== '') u.searchParams.set(k, v); });
                const data = (await getJson(u)).data || [];
                more = data.length === 50;
                found = data.filter(x => x.is_streamable !== false && !x.is_stream_gated);
            } else {
                const words = (q + ' ' + disc.genre.split('/')[0]).replace(/[^\p{L}\p{N} ]/gu, ' ').trim();
                const u = new URL('https://archive.org/advancedsearch.php');
                u.searchParams.set('q', `mediatype:audio AND format:MP3 AND licenseurl:*creativecommons*${words ? ` AND (${words})` : ''}`);
                u.searchParams.append('fl[]', 'identifier');
                u.searchParams.append('fl[]', 'title');
                u.searchParams.append('sort[]', 'downloads desc');
                u.searchParams.set('rows', 50); u.searchParams.set('page', disc.page + 1); u.searchParams.set('output', 'json');
                const docs = (await getJson(u)).response.docs;
                more = docs.length === 50;
                found = docs.map(d => ({ id: d.identifier, title: d.title || d.identifier, ia: true }));
            }
            if (req !== disc.req) return;
            disc.items = next ? (disc.items || []).concat(found) : found;
            disc.more = more;
        } catch (e) {
            if (req !== disc.req) return;
            disc.err = true;
        }
        disc.busy = false; renderMusic();
    }

    async function add(n, play) {
        const x = disc.items && disc.items[n]; if (!x) return;
        let url, mark, name = nameOf(x);
        if (x.ia) {
            mark = `/cors/${encodeURIComponent(x.id)}/`;
            try {
                const meta = await getJson('https://archive.org/metadata/' + encodeURIComponent(x.id));
                const f = (meta.files || []).find(f => /\.mp3$/i.test(f.name));
                if (!f) throw new Error('mp3');
                url = 'https://archive.org' + mark + f.name.split('/').map(encodeURIComponent).join('/');
            } catch (e) { showNotification(T('disc'), T('err'), '⚠️', true); return; }
        } else {
            mark = `/tracks/${encodeURIComponent(x.id)}/`;
            url = `https://api.audius.co/v1${mark}stream?app_name=BerkeOS` + (cfg.key ? '&api_key=' + encodeURIComponent(cfg.key) : '');
        }
        let i = MusicState.playlist.findIndex(t => t.url && t.url.includes(mark));
        if (i < 0) {
            i = MusicState.playlist.push({ name, dirPath: [], url, content: url }) - 1;
            musicSavePlaylist();
        }
        queue = null;
        if (play) musicPlayIndex(i); else renderMusic();
    }
    const musicSavePlaylist = () => write('berkeos_music_playlist_meta', MusicState.playlist.map(t => ({ name: t.name, dirPath: t.dirPath, url: t.url })));

    const row = (title, style, click, buttons) => `<div class="mp-lrow mx-row" onclick="${click}"><span class="mp-th" style="${style}"></span><span class="mp-qt"><b>${E(title)}</b></span>${buttons}</div>`;
    const wrap = (head, body) => `<div class="mp-lib"><div class="mp-libh">${head}</div><div class="mp-scroll">${body}</div></div>`;

    function view(v) {
        if (v === 'discover') {
            if (!disc.items && !disc.busy) setTimeout(() => { if (!disc.items && !disc.busy && !disc.err) load(''); });
            const rows = (disc.items || []).map((x, n) => row(x.title, coverStyle(nameOf(x)), `MusicPlus.add(${n},true)`, `<button class="mp-pill" onclick="event.stopPropagation();MusicPlus.add(${n});this.textContent='${T('added')}'">${T('add')}</button>`)).join('');
            const status = disc.busy ? `<div class="mp-empty">${T('load')}</div>` : disc.err ? `<div class="mp-empty">${T('err')}</div>`
                : disc.more ? `<button class="mp-pill mx-more" onclick="MusicPlus.more()">${T('more')}</button>` : '';
            const chip = (on, txt, call) => `<button class="mp-pill${on ? ' primary' : ''}" onclick="${call}">${txt}</button>`;
            const chips = chip(disc.src === 'audius', 'Audius', "MusicPlus.pickSrc('src','audius')") + chip(disc.src === 'archive', T('arch'), "MusicPlus.pickSrc('src','archive')")
                + chip(!disc.genre, T('trend'), "MusicPlus.pickSrc('genre','')") + GENRES.map(g => chip(disc.genre === g, g, `MusicPlus.pickSrc('genre','${g}')`)).join('');
            return wrap(`<h2>${T('disc')}</h2><input class="mx-in" placeholder="${T('search')}" value="${E(disc.q)}" onkeydown="event.stopPropagation();if(event.key==='Enter')MusicPlus.load(this.value.trim())">`, `<div class="mx-chips">${chips}</div>${rows}${status}`);
        }
        if (v === 'settings') {
            const sel = (k, opts) => `<select onchange="MusicPlus.set('${k}',this.value)">${opts.map(([val, txt]) => `<option value="${val}"${String(cfg[k]) === String(val) ? ' selected' : ''}>${txt}</option>`).join('')}</select>`;
            const chk = k => `<input type="checkbox"${cfg[k] ? ' checked' : ''} onchange="MusicPlus.set('${k}',this.checked)">`;
            const line = (k, c) => `<label class="mx-set"><span>${T(k)}</span>${c}</label>`;
            return wrap(`<h2>${T('set')}</h2>`, line('cover', sel('cover', [['mix', T('mix')], ['rings', '◎'], ['waves', '≈'], ['shards', '◭'], ['orbit', '⊚'], ['horizon', '◒']])) + line('viz', chk('viz')) + line('auto', chk('autoNext')) + line('rate', sel('rate', [.75, 1, 1.25, 1.5].map(n => [n, n + '×']))) + line('key', `<input class="mx-in" type="password" value="${E(cfg.key)}" onchange="MusicPlus.set('key',this.value.trim())">`));
        }
        if (!v.startsWith('pl:')) return null;
        const list = lists().find(l => 'pl:' + l.id === v);
        if (!list) return null;
        const items = list.keys.map(k => MusicState.playlist.findIndex(t => keyOf(t) === k)).filter(i => i >= 0);
        return wrap(`<h2>${E(list.name)}</h2><span></span><button class="mp-pill" onclick="MusicPlus.drop('${list.id}')">${T('del')}</button>`,
            items.length ? items.map(i => row(musicDisplayName(MusicState.playlist[i].name), coverStyle(MusicState.playlist[i].name), `MusicPlus.play('${list.id}',${i})`, `<button class="mp-pill" onclick="event.stopPropagation();MusicPlus.toggle('${list.id}',${i})">−</button>`)).join('') : `<div class="mp-empty">${T('empty')}</div>`);
    }

    function toggle(id, i) {
        const l = lists(), x = l.find(a => a.id === id), tr = MusicState.playlist[i];
        if (!x || !tr) return;
        const k = keyOf(tr), at = x.keys.indexOf(k);
        if (at < 0) x.keys.push(k); else x.keys.splice(at, 1);
        save(l);
    }

    window.MusicPlus = {
        cfg, coverStyle, view, load, add, toggle,
        more() { if (!disc.busy) load(disc.q, true); },
        pickSrc(k, v) { disc[k] = v; load(disc.q); },
        nav: v => ['discover', 'settings'].map(n => `<button class="mp-nav${v === n ? ' on' : ''}" onclick="musicSetView('${n}')"><span>${n === 'discover' ? '✦ ' + T('disc') : '⚙ ' + T('set')}</span></button>`).join(''),
        lists: v => (creating ? `<input class="mx-in" id="mx-new" placeholder="${T('name')}" onkeydown="event.stopPropagation();if(event.key==='Enter')MusicPlus.create(this.value)">` : '')
            + lists().map(l => `<button class="mp-nav${v === 'pl:' + l.id ? ' on' : ''}" onclick="musicSetView('pl:${l.id}')"><span class="mp-th mx-mini" style="${coverStyle(l.name)}"></span><span>${E(l.name)}</span><small>${l.keys.length}</small></button>`).join(''),
        newList() { creating = !creating; renderMusic(); const i = document.getElementById('mx-new'); if (i) i.focus(); },
        create(name) { if (!name.trim()) return; creating = false; const id = 'l' + Date.now(); MusicState.view = 'pl:' + id; save([...lists(), { id, name: name.trim(), keys: [] }]); },
        drop(id) { if (queue === id) queue = null; MusicState.view = 'library'; save(lists().filter(l => l.id !== id)); },
        pick(i, btn) {
            document.querySelector('.mx-pop')?.remove();
            const pop = document.createElement('div'); pop.className = 'mx-pop';
            const k = keyOf(MusicState.playlist[i]), l = lists();
            pop.innerHTML = l.length ? l.map(x => `<button data-id="${x.id}">${x.keys.includes(k) ? '✓ ' : ''}${E(x.name)}</button>`).join('') : `<p>${T('none')}</p>`;
            const r = btn.getBoundingClientRect();
            pop.style.cssText = `left:${Math.max(8, r.right - 200)}px;top:${Math.min(r.bottom + 4, innerHeight - 220)}px`;
            pop.onclick = e => { e.stopPropagation(); const id = e.target.dataset.id; if (id) { pop.remove(); toggle(id, i); } };
            document.body.appendChild(pop);
            setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }));
        },
        play(id, i) { queue = id; musicPlayIndex(i); },
        step(d) {
            const view = MusicState.view || '';
            if (!view.startsWith('pl:') && view !== 'home') queue = null;
            const l = queue && lists().find(x => x.id === queue);
            if (!l) return false;
            const items = l.keys.map(k => MusicState.playlist.findIndex(t => keyOf(t) === k)).filter(i => i >= 0);
            if (!items.length) return false;
            let at = items.indexOf(MusicState.index) + d;
            if (MusicState.shuffle) at = Math.floor(Math.random() * items.length);
            musicPlayIndex(items[(at + items.length) % items.length]);
            return true;
        },
        set(k, v) {
            cfg[k] = k === 'rate' ? Number(v) : v;
            write('berkeos_music_cfg', cfg);
            if (k === 'rate' && MusicState.audioEl) MusicState.audioEl.playbackRate = cfg.rate;
            renderMusic();
        }
    };
})();
