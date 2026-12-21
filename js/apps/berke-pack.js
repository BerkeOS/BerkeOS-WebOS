(function () {
    'use strict';
    if (typeof window === 'undefined' || window.BerkePack) return;

    const KEY = 'berkeos_packs_v1', MAX_PACKS = 40, MAX_BYTES = 60000, HASH = '#berkepack=';
    const T = (typeof window.WowT === 'function') ? window.WowT : (tr) => tr;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const isHex = v => /^#[0-9a-fA-F]{6}$/.test(String(v));
    const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').slice(0, n).trim();
    const key = () => ((typeof SystemUsers !== 'undefined' && SystemUsers.prefix) ? SystemUsers.prefix() : '') + KEY;
    const notify = (m, ic) => { if (typeof showNotification === 'function') showNotification(ic || '📦', 'BerkePack', m); };

    const GALLERY = [
        { name: 'Dracula', author: 'BerkeOS', theme: { bg1: '#282a36', bg2: '#44475a', taskbar: '#21222c', win: '#282a36', accent: '#bd93f9' } },
        { name: 'Nord', author: 'BerkeOS', theme: { bg1: '#2e3440', bg2: '#4c566a', taskbar: '#2e3440', win: '#3b4252', accent: '#88c0d0' } },
        { name: 'Sunset', author: 'BerkeOS', theme: { bg1: '#2b1055', bg2: '#d4506b', taskbar: '#1d0b3a', win: '#2b1055', accent: '#ffb86b' } },
        { name: 'Mint', author: 'BerkeOS', theme: { bg1: '#0b3d2e', bg2: '#1f7a5c', taskbar: '#0b2a20', win: '#12382c', accent: '#5eead4' } },
        { name: 'Rose', author: 'BerkeOS', theme: { bg1: '#3b0a24', bg2: '#8a2c55', taskbar: '#2a0718', win: '#3b0a24', accent: '#fb7185' } },
        { name: 'Daylight', author: 'BerkeOS', theme: { bg1: '#eef2f7', bg2: '#cfd8e3', taskbar: '#f5f7fa', win: '#ffffff', accent: '#2563eb' } },
        { name: 'Ocean', author: 'BerkeOS', theme: { bg1: '#031d44', bg2: '#04395e', taskbar: '#021428', win: '#062a52', accent: '#38bdf8' } },
        { name: 'Ember', author: 'BerkeOS', theme: { bg1: '#1c0b0b', bg2: '#7c2d12', taskbar: '#120606', win: '#2a1210', accent: '#fb923c' } }
    ];

    function sanitize(p) {
        if (!p || typeof p !== 'object' || !p.theme || typeof p.theme !== 'object') return null;
        const th = {};
        ['bg1', 'bg2', 'taskbar', 'win', 'accent'].forEach(k => { if (isHex(p.theme[k])) th[k] = p.theme[k]; });
        if (!th.bg1 || !th.bg2 || !th.accent) return null;
        ['taskbarA', 'winA'].forEach(k => { const n = +p.theme[k]; if (Number.isFinite(n)) th[k] = Math.max(10, Math.min(100, Math.round(n))); });
        const out = { name: clip(p.name, 40) || 'Pack', author: clip(p.author, 30), theme: th };
        const wp = typeof p.wallpaper === 'string' ? p.wallpaper.trim() : '';
        if (wp && wp.length <= 600 && !/^data:/i.test(wp) && typeof Security !== 'undefined' && Security.isSafeWallpaperSource(wp)) out.wallpaper = wp;
        return out;
    }

    function current(name, author) {
        let theme = {};
        try { theme = CustomTheme.get(); } catch (e) { return null; }
        const p = { name: name || 'My pack', author: author || '', theme };
        try {
            const w = localStorage.getItem((typeof wpKey === 'function' ? wpKey('wallpaper_url') : 'berkeos_wallpaper_url'));
            if (w) p.wallpaper = w;
        } catch (e) { }
        return sanitize(p);
    }

    function apply(p) {
        const c = sanitize(p); if (!c) return false;
        try {
            CustomTheme.set(Object.assign({}, c.theme, { useBg: true }), false);
            if (typeof applyTheme === 'function') applyTheme('BerkeCustom', true);
        } catch (e) { return false; }
        if (c.wallpaper && typeof applyWallpaperImage === 'function') { try { applyWallpaperImage(c.wallpaper, true); } catch (e) { } }
        return true;
    }

    const wrap = p => ({ app: 'BerkeOS', type: 'pack', version: 1, pack: p });
    function unwrap(o) { return o && o.app === 'BerkeOS' && o.type === 'pack' ? sanitize(o.pack) : sanitize(o); }
    function toB64(str) { const b = new TextEncoder().encode(str); let s = ''; b.forEach(n => { s += String.fromCharCode(n); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    function fromB64(b) {
        const s = atob(String(b).replace(/-/g, '+').replace(/_/g, '/'));
        const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        return new TextDecoder().decode(u);
    }
    const linkFor = p => location.origin + location.pathname + HASH + toB64(JSON.stringify(wrap(p)));

    let mine = [];
    function load() {
        try { const a = JSON.parse(localStorage.getItem(key()) || '[]'); mine = Array.isArray(a) ? a.map(sanitize).filter(Boolean).slice(0, MAX_PACKS) : []; } catch (e) { mine = []; }
    }
    function persist() { try { localStorage.setItem(key(), JSON.stringify(mine)); } catch (e) { } }
    load();

    function download(p) {
        const url = URL.createObjectURL(new Blob([JSON.stringify(wrap(p), null, 2)], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = (p.name.replace(/[^\p{L}\p{N}._-]+/gu, '-') || 'pack') + '.berkepack';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
    function readFile(f, cb) {
        if (!f || f.size > MAX_BYTES) { notify(T('Dosya çok büyük veya geçersiz.', 'File is too large or invalid.'), '⚠️'); return; }
        const r = new FileReader();
        r.onload = () => { try { const p = unwrap(JSON.parse(String(r.result))); if (!p) throw 0; cb(p); } catch (e) { notify(T('Geçersiz paket dosyası.', 'Invalid pack file.'), '⚠️'); } };
        r.readAsText(f);
    }
    function pick(cb) {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.berkepack,application/json'; inp.style.display = 'none';
        document.body.appendChild(inp);
        inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); readFile(f, cb); });
        inp.click();
    }
    function addMine(p) {
        mine = mine.filter(x => x.name !== p.name);
        mine.unshift(p); mine = mine.slice(0, MAX_PACKS); persist();
    }

    function swatch(p) {
        const t = p.theme;
        return `<div class="bp-sw" style="background:linear-gradient(135deg,${t.bg1},${t.bg2})"><i style="background:${t.accent}"></i><b style="background:${t.win || t.bg1}"></b></div>`;
    }

    function render(body) {
        let tab = 'gallery', shareFor = null;
        const css = `<style>
.bp{height:100%;display:flex;flex-direction:column;background:#10131c;color:#e8ecff;font-size:13px}
.bp-t{display:flex;gap:6px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);align-items:center;flex-wrap:wrap}
.bp button{background:rgba(255,255,255,.09);color:inherit;border:1px solid rgba(255,255,255,.15);border-radius:9px;padding:6px 12px;cursor:pointer;font:inherit}
.bp button:hover{background:rgba(255,255,255,.18)}.bp button.on{background:var(--accent-color,#00D4FF);color:#001018;border-color:transparent}
.bp input{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:8px;color:inherit;padding:6px 9px;font:inherit;outline:none;min-width:0}
.bp-g{flex:1;overflow:auto;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;align-content:start}
.bp-c{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px}
.bp-sw{height:84px;border-radius:10px;position:relative;overflow:hidden}.bp-sw i{position:absolute;left:10px;bottom:10px;width:26px;height:26px;border-radius:50%}
.bp-sw b{position:absolute;right:10px;top:10px;width:60px;height:38px;border-radius:8px;opacity:.9;border:1px solid rgba(255,255,255,.25)}
.bp-n{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-a{opacity:.55;font-size:11px}
.bp-r{display:flex;gap:5px;flex-wrap:wrap}.bp-r button{padding:4px 9px;font-size:12px}.bp-e{opacity:.5;padding:30px;text-align:center;grid-column:1/-1}
.bp-m{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:5}
.bp-box{background:#181c2a;border:1px solid rgba(255,255,255,.15);border-radius:16px;padding:18px;max-width:92%;text-align:center}
.bp-box canvas{background:#fff;border-radius:8px;max-width:260px;width:100%;image-rendering:pixelated}.bp-box input{width:100%;box-sizing:border-box;margin:8px 0}
</style>`;
        function card(p, src, i) {
            return `<div class="bp-c">${swatch(p)}<div><div class="bp-n">${esc(p.name)}</div><div class="bp-a">${esc(p.author || '')}</div></div>
<div class="bp-r"><button class="on" data-a="use" data-s="${src}" data-i="${i}">${esc(T('Uygula', 'Apply'))}</button>${src === 'mine' ? `<button data-a="share" data-i="${i}">🔗</button><button data-a="exp" data-i="${i}">⬇</button><button data-a="del" data-i="${i}">🗑</button>` : `<button data-a="save" data-i="${i}">＋</button>`}</div></div>`;
        }
        function draw() {
            const cards = tab === 'gallery' ? GALLERY.map((p, i) => card(sanitize(p), 'gal', i)).join('') : (mine.length ? mine.map((p, i) => card(p, 'mine', i)).join('') : `<div class="bp-e">${esc(T('Henüz paketin yok. Mevcut görünümü paket olarak kaydet.', 'No packs yet. Save your current look as a pack.'))}</div>`);
            let modal = '';
            if (shareFor) {
                modal = `<div class="bp-m" data-a="closem"><div class="bp-box" data-keep="1"><div class="bp-n" style="margin-bottom:8px">${esc(shareFor.name)}</div><canvas id="bp-qr"></canvas><input id="bp-link" readonly value="${esc(shareFor.link)}"><div class="bp-r" style="justify-content:center"><button data-a="copy">${esc(T('Bağlantıyı kopyala', 'Copy link'))}</button><button data-a="closem">${esc(T('Kapat', 'Close'))}</button></div><div class="bp-a" id="bp-note" style="margin-top:6px"></div></div></div>`;
            }
            body.innerHTML = css + `<div class="bp" style="position:relative"><div class="bp-t"><button data-a="tg" data-v="gallery" class="${tab === 'gallery' ? 'on' : ''}">🛍 ${esc(T('Galeri', 'Gallery'))}</button><button data-a="tg" data-v="mine" class="${tab === 'mine' ? 'on' : ''}">📦 ${esc(T('Paketlerim', 'My packs'))}</button><span style="flex:1"></span><input id="bp-name" maxlength="40" placeholder="${esc(T('Paket adı', 'Pack name'))}" style="width:140px"><button data-a="cur">💾 ${esc(T('Mevcut görünümü kaydet', 'Save current look'))}</button><button data-a="imp">⬆ .berkepack</button></div><div class="bp-g">${cards}</div>${modal}</div>`;
            if (shareFor) {
                const cv = body.querySelector('#bp-qr');
                try { QRCode.draw(cv, shareFor.link, { scale: 4, ecc: 'L' }); } catch (e) { cv.remove(); const n = body.querySelector('#bp-note'); if (n) n.textContent = T('Paket QR için fazla büyük; bağlantıyı veya dosyayı kullan.', 'Pack too large for QR; use the link or file.'); }
            }
        }
        body.onclick = e => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const a = b.dataset.a, i = +b.dataset.i;
            if (a === 'closem') { if (e.target.closest('[data-keep]') && b.dataset.a === 'closem' && !e.target.closest('button')) return; shareFor = null; draw(); return; }
            if (a === 'tg') { tab = b.dataset.v; draw(); }
            else if (a === 'use') { const p = b.dataset.s === 'gal' ? sanitize(GALLERY[i]) : mine[i]; if (p && apply(p)) notify(p.name + ' ' + T('uygulandı', 'applied'), '✅'); }
            else if (a === 'save') { const p = sanitize(GALLERY[i]); if (p) { addMine(p); notify(p.name + ' ' + T('paketlerine eklendi', 'added to your packs'), '📦'); } }
            else if (a === 'cur') {
                const n = clip(body.querySelector('#bp-name').value, 40) || T('Benim paketim', 'My pack');
                let au = ''; try { au = (typeof SystemUsers !== 'undefined' && SystemUsers.current) ? String((SystemUsers.current() || {}).name || '') : ''; } catch (er) { }
                const p = current(n, au);
                if (p) { addMine(p); tab = 'mine'; draw(); }
            }
            else if (a === 'imp') pick(p => { addMine(p); tab = 'mine'; draw(); notify(p.name + ' ' + T('içe aktarıldı', 'imported'), '📥'); });
            else if (a === 'exp' && mine[i]) download(mine[i]);
            else if (a === 'del' && mine[i]) { mine.splice(i, 1); persist(); draw(); }
            else if (a === 'share' && mine[i]) { shareFor = { name: mine[i].name, link: linkFor(mine[i]) }; draw(); }
            else if (a === 'copy' && shareFor) {
                const done = () => { const n = body.querySelector('#bp-note'); if (n) n.textContent = T('Kopyalandı.', 'Copied.'); };
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareFor.link).then(done, () => { });
                else { const inp = body.querySelector('#bp-link'); inp.select(); document.execCommand('copy'); done(); }
            }
        };
        draw();
    }

    function checkHash() {
        const h = location.hash || '';
        if (h.indexOf(HASH) !== 0) return;
        const raw = h.slice(HASH.length);
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
        if (!raw || raw.length > MAX_BYTES) return;
        let p = null;
        try { p = unwrap(JSON.parse(fromB64(raw))); } catch (e) { p = null; }
        if (!p) { notify(T('Paket bağlantısı geçersiz.', 'Invalid pack link.'), '⚠️'); return; }
        const msg = T('"' + p.name + '" paketi uygulansın mı?', 'Apply the "' + p.name + '" pack?') + (p.author ? '\n' + T('Yazar: ', 'Author: ') + p.author : '') + (p.wallpaper ? '\n' + T('Duvar kâğıdı da değişecek.', 'The wallpaper will change too.') : '');
        if (confirm(msg)) { addMine(p); apply(p); notify(p.name + ' ' + T('uygulandı', 'applied'), '✅'); }
    }

    window.BerkePack = { sanitize, current, apply, link: linkFor, checkHash };

    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { setTimeout(reg, 300); return; }
        if (!BerkeDW.apps.some(a => a.id === 'berkepack')) BerkeDW.apps.push({ id: 'berkepack', name: T('Paket Mağazası', 'Pack Store'), icon: '🛍️', category: 'Kişiselleştirme', installed: true });
        LiteApps.register('berkepack', { setup: (win, body) => render(body), teardown: () => { } });
    })();
})();
