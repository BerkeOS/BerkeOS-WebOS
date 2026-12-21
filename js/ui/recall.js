(function () {
    'use strict';
    if (typeof window === 'undefined') {
    }

    const DIM = 768;
    const CHUNK = 360;
    const MAX_FILE_CHARS = 200000;
    const MAX_CHUNKS = 6000;
    const MIN_SCORE = 0.12;

    const TR = { 'İ': 'i', 'I': 'i', 'ı': 'i', 'Ç': 'c', 'ç': 'c', 'Ğ': 'g', 'ğ': 'g', 'Ö': 'o', 'ö': 'o', 'Ş': 's', 'ş': 's', 'Ü': 'u', 'ü': 'u' };
    const fold = s => String(s).replace(/[İIıÇçĞğÖöŞşÜü]/g, c => TR[c]).toLowerCase();

    const CONCEPTS = [
        'para butce maliyet fiyat ucret gider gelir fatura odeme money budget cost price expense invoice payment',
        'toplanti gorusme randevu sunum meeting call appointment presentation',
        'fikir plan taslak proje idea plan draft project',
        'ders okul odev sinav not ogrenci lesson school homework exam study student',
        'kod yazilim program hata script code software bug function',
        'resim foto fotograf gorsel grafik image photo picture chart graph',
        'muzik sarki ses melodi music song audio sound',
        'video film klip kayit movie clip record',
        'sifre parola giris hesap password login account',
        'oyun game puan skor score level',
        'liste yapilacak gorev todo task list checklist',
        'seyahat tatil yolculuk bilet travel trip holiday ticket flight',
        'yemek tarif mutfak yiyecek recipe food cooking meal',
        'saglik spor antrenman health sport workout fitness',
        'mail eposta mesaj email message letter mektup',
        'adres konum harita yol address location map route'
    ].map(s => s.split(' '));
    const CONCEPT_OF = {};
    CONCEPTS.forEach((grp, gi) => grp.forEach(w => { CONCEPT_OF[w] = gi; }));

    const STOP = new Set('ve ile bir bu su o da de mi mu icin ama gibi cok daha en the a an of to in on at is are was and or for with from that this it be as by my me i'.split(' '));

    function hash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
        return h >>> 0;
    }

    function features(text) {
        const f = new Map();
        const add = (key, w) => { const i = hash(key) % DIM; f.set(i, (f.get(i) || 0) + w); };
        const words = fold(text).match(/[a-z0-9]{2,}/g) || [];
        for (const w of words) {
            if (STOP.has(w)) continue;
            add('w:' + w, 1);
            if (CONCEPT_OF[w] !== undefined) add('c:' + CONCEPT_OF[w], 1.4);
            const p = '^' + w.slice(0, 40) + '$';
            for (let i = 0; i + 3 <= p.length; i++) add('t:' + p.substr(i, 3), 0.35);
        }
        return f;
    }

    function toVec(f, idf) {
        const v = new Float32Array(DIM);
        let n = 0;
        f.forEach((tf, i) => { const x = (1 + Math.log(tf)) * (idf ? idf[i] : 1); v[i] = x; n += x * x; });
        n = Math.sqrt(n) || 1;
        for (let i = 0; i < DIM; i++) v[i] /= n;
        return v;
    }

    function parseTime(q, now) {
        const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
        const DAY = 86400000, s = fold(q);
        let range = null, rest = q;
        const cut = re => { rest = rest.replace(re, ' '); };
        let m;
        if ((m = /\b(evvelki gun|evvelsi gun|day before yesterday)\b/.exec(s))) { range = [d0 - 2 * DAY, d0 - DAY]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(dunku|dun|yesterday)\b/.exec(s))) { range = [d0 - DAY, +d0]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(bugunku|bugun|today)\b/.exec(s))) { range = [+d0, +d0 + DAY]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(gecen hafta|last week)\b/.exec(s))) { range = [d0 - 14 * DAY, d0 - 0 * DAY]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(bu hafta|this week)\b/.exec(s))) { range = [d0 - 7 * DAY, +d0 + DAY]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(gecen ay|last month)\b/.exec(s))) { range = [d0 - 62 * DAY, +d0]; cut(new RegExp(m[0], 'i')); }
        else if ((m = /\b(bu ay|this month)\b/.exec(s))) { range = [d0 - 31 * DAY, +d0 + DAY]; cut(new RegExp(m[0], 'i')); }
        if (!range) { rest = q; }
        else {
            const words = m[0].split(' ').length;
            const toks = q.split(/\s+/); const fl = toks.map(fold);
            for (let i = 0; i + words <= toks.length; i++) {
                if (fl.slice(i, i + words).join(' ') === m[0]) { toks.splice(i, words); break; }
            }
            rest = toks.join(' ');
        }
        return { range, text: rest.trim() };
    }

    const state = { chunks: [], idf: null, sig: '', built: false, building: false, stats: { files: 0, clips: 0 } };

    function looksLikeText(c) {
        return typeof c === 'string' && c && c.length <= MAX_FILE_CHARS && !c.startsWith('data:') && c.indexOf('\u0000') === -1;
    }

    function collect(root, clips) {
        const items = [];
        const walk = (node, path) => {
            if (!node || node.type !== 'folder' || !node.children) return;
            for (const name of Object.keys(node.children)) {
                const ch = node.children[name];
                if (!ch) continue;
                if (ch.type === 'folder') { walk(ch, path.concat(name)); continue; }
                if (ch.type !== 'file' || !looksLikeText(ch.content)) continue;
                items.push({ kind: 'file', name, dirPath: path.slice(), content: ch.content,
                    time: Date.parse(ch.modified || ch.created || '') || 0 });
            }
        };
        walk(root, []);
        (clips || []).forEach(c => { if (c && c.text) items.push({ kind: 'clip', name: c.text.slice(0, 40), content: c.text, id: c.id, time: Date.parse(c.time || '') || 0 }); });
        return items;
    }

    function chunkText(text) {
        const out = []; let buf = '';
        for (const para of text.split(/\n{1,}/)) {
            if (!para.trim()) continue;
            if ((buf + ' ' + para).length > CHUNK && buf) { out.push(buf); buf = para; } else buf = buf ? buf + ' ' + para : para;
            while (buf.length > CHUNK * 1.6) { out.push(buf.slice(0, CHUNK)); buf = buf.slice(CHUNK); }
        }
        if (buf.trim()) out.push(buf);
        return out;
    }

    function buildIndex(items) {
        const chunks = [];
        for (const it of items) {
            const parts = chunkText(it.content);
            parts.forEach((p, i) => {
                if (chunks.length >= MAX_CHUNKS) return;
                chunks.push({ item: it, text: p, f: features((i === 0 && it.kind === 'file' ? it.name.replace(/[._-]/g, ' ') + ' ' : '') + p) });
            });
        }
        const df = new Float32Array(DIM);
        chunks.forEach(c => c.f.forEach((_, i) => { df[i] += 1; }));
        const N = Math.max(1, chunks.length);
        const idf = new Float32Array(DIM);
        for (let i = 0; i < DIM; i++) idf[i] = Math.log(1 + N / (1 + df[i]));
        chunks.forEach(c => { c.v = toVec(c.f, idf); c.f = null; });
        return { chunks, idf };
    }

    function search(index, query, now, limit) {
        const tm = parseTime(query, now || Date.now());
        const qtext = tm.range ? tm.text : query;
        const qf = features(qtext);
        const hasTerms = qf.size > 0;
        const qv = hasTerms ? toVec(qf, index.idf) : null;
        const folded = fold(qtext).match(/[a-z0-9]{2,}/g) || [];
        const best = new Map();
        for (const c of index.chunks) {
            const it = c.item;
            if (tm.range && !(it.time >= tm.range[0] && it.time < tm.range[1])) continue;
            let s;
            if (qv) {
                s = 0; const v = c.v;
                for (let i = 0; i < DIM; i++) s += v[i] * qv[i];
                const ft = fold(c.text);
                const exact = folded.filter(w => !STOP.has(w) && ft.indexOf(w) !== -1).length;
                s += 0.08 * exact;
            } else s = 0.2;
            if (s < MIN_SCORE) continue;
            const key = it.kind + ':' + (it.id || it.dirPath.join('/') + '/' + it.name);
            const cur = best.get(key);
            if (!cur || s > cur.score) best.set(key, { item: it, score: s, snippet: c.text, timeOnly: !qv });
        }
        const arr = [...best.values()];
        arr.sort((a, b) => b.score - a.score || b.item.time - a.item.time);
        return arr.slice(0, limit || 12);
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { fold, features, parseTime, collect, buildIndex, search, chunkText };
    }
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const esc = s => (window.Security && Security.escapeHtml) ? Security.escapeHtml(String(s)) :
        String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function signature(items) {
        let h = items.length;
        for (const it of items) h = (Math.imul(h, 31) + it.content.length + (it.time % 100003)) | 0;
        return String(h);
    }

    function ensureIndex() {
        return new Promise(resolve => {
            let items;
            try {
                if (typeof ClipboardHistory !== 'undefined' && ClipboardHistory.load) ClipboardHistory.load();
                items = collect(typeof VirtualFS !== 'undefined' ? VirtualFS.root : null,
                    typeof ClipboardHistory !== 'undefined' ? ClipboardHistory.items : []);
            } catch (e) { items = []; }
            const sig = signature(items);
            if (state.built && state.sig === sig) return resolve(state);
            if (state.building) return setTimeout(() => ensureIndex().then(resolve), 120);
            state.building = true;
            const run = () => {
                try {
                    const idx = buildIndex(items);
                    state.chunks = idx.chunks; state.idf = idx.idf; state.sig = sig; state.built = true;
                    state.stats = { files: items.filter(i => i.kind === 'file').length, clips: items.filter(i => i.kind === 'clip').length };
                } catch (e) { console.warn('Recall: indeks hatası', e); }
                state.building = false; resolve(state);
            };
            (window.requestIdleCallback || (f => setTimeout(f, 30)))(run, { timeout: 400 });
        });
    }

    function injectCss() {
        if (document.getElementById('recall-css')) return;
        const st = document.createElement('style'); st.id = 'recall-css';
        st.textContent = `
#recall-ov{position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 0%,rgba(0,0,0,.22),rgba(0,0,0,.55));backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);display:flex;align-items:flex-start;justify-content:center;padding-top:11vh;animation:rcf .18s ease-out}
@keyframes rcf{from{opacity:0}to{opacity:1}}
@keyframes rcp{from{opacity:0;transform:translateY(-10px) scale(.975)}to{opacity:1;transform:none}}
#recall-card{width:min(700px,92vw);max-height:72vh;display:flex;flex-direction:column;border-radius:22px;background:linear-gradient(180deg,rgba(40,44,62,.72),rgba(20,22,34,.84));color:#eef1ff;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 90px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.14);backdrop-filter:blur(34px) saturate(1.7);-webkit-backdrop-filter:blur(34px) saturate(1.7);overflow:hidden;font-family:inherit;animation:rcp .22s cubic-bezier(.2,.9,.3,1.1)}
#recall-head{display:flex;align-items:center;gap:12px;padding:16px 18px 12px}
.rc-logo{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:0 0 auto;background:linear-gradient(135deg,var(--accent-color,#00D4FF),#7a5cff);color:#04121a;box-shadow:0 6px 18px rgba(0,212,255,.28)}
.rc-logo svg{width:20px;height:20px}
#recall-in{flex:1;min-width:0;background:transparent;border:0;outline:0;color:inherit;font-size:18px;font-weight:500;letter-spacing:.1px}
#recall-in::placeholder{color:rgba(255,255,255,.4);font-weight:400}
.rc-kbd{font:600 10.5px ui-monospace,Consolas,monospace;padding:3px 7px;border-radius:6px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.6)}
#recall-meta{display:flex;gap:8px;flex-wrap:wrap;padding:0 18px 12px;border-bottom:1px solid rgba(255,255,255,.08)}
.rc-chip{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;padding:3px 10px 3px 8px;border-radius:999px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.7)}
.rc-chip svg{width:12px;height:12px}
.rc-chip.ok{background:rgba(80,220,150,.13);color:#8be9b5}
#recall-list{overflow-y:auto;padding:8px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.rc-item{display:flex;gap:12px;padding:11px 12px;border-radius:14px;cursor:pointer;border:1px solid transparent;transition:background .12s,border-color .12s}
.rc-item:hover{background:rgba(255,255,255,.06)}
.rc-item.sel{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.14);box-shadow:inset 3px 0 0 var(--accent-color,#00D4FF)}
.rc-ic{flex:0 0 auto;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.08);color:var(--accent-color,#00D4FF)}
.rc-ic.clip{color:#c4a8ff}
.rc-ic svg{width:18px;height:18px}
.rc-body{flex:1;min-width:0}
.rc-t{font-weight:600;font-size:14px;display:flex;gap:10px;align-items:center;justify-content:space-between}
.rc-t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rc-t small{font-weight:500;font-size:11px;opacity:.55;white-space:nowrap}
.rc-path{font-size:11px;opacity:.42;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rc-sn{font-size:12.5px;opacity:.8;margin-top:5px;line-height:1.5;max-height:3.9em;overflow:hidden}
.rc-sn mark{background:rgba(0,212,255,.26);color:#fff;font-weight:600;border-radius:4px;padding:0 3px}
.rc-bar{height:3px;border-radius:2px;background:rgba(255,255,255,.09);margin-top:8px;overflow:hidden}
.rc-bar i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,var(--accent-color,#00D4FF),#7a5cff)}
.rc-empty{padding:30px 20px 26px;text-align:center;opacity:.9;font-size:13.5px;line-height:1.6;color:rgba(255,255,255,.65)}
.rc-ex{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:14px}
.rc-ex button{font:inherit;font-size:12.5px;color:#eef1ff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:6px 14px;cursor:pointer;transition:background .12s,transform .12s}
.rc-ex button:hover{background:rgba(255,255,255,.16);transform:translateY(-1px)}
.rc-foot{display:flex;gap:16px;justify-content:center;padding:9px;border-top:1px solid rgba(255,255,255,.08);font-size:11px;color:rgba(255,255,255,.5)}
.rc-foot b{font:600 10px ui-monospace,Consolas,monospace;padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.09);margin-right:5px;color:rgba(255,255,255,.75)}
`;
        document.head.appendChild(st);
    }

    let results = [], sel = 0, tok = 0;

    function highlight(snippet, q) {
        const words = [...new Set((fold(q).match(/[a-z0-9]{3,}/g) || []).filter(w => !STOP.has(w)))];
        let out = esc(snippet.length > 220 ? snippet.slice(0, 220) + '…' : snippet);
        words.forEach(w => {
            const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
            out = out.replace(re, '<mark>$1</mark>');
        });
        return out;
    }

    function ago(ts) {
        if (!ts) return '';
        const d = Math.floor((Date.now() - ts) / 86400000);
        return d <= 0 ? T('bugün', 'today') : d === 1 ? T('dün', 'yesterday') : d + T(' gün önce', ' days ago');
    }

    const SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    const I = {
        search: SV + '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
        file: SV + '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
        clip: SV + '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
        lock: SV + '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
    };

    function paint(q) {
        const list = document.getElementById('recall-list'); if (!list) return;
        const meta = document.getElementById('recall-meta');
        meta.innerHTML = `<span class="rc-chip">${I.file}${state.stats.files}${esc(T(' dosya', ' files'))}</span><span class="rc-chip">${I.clip}${state.stats.clips}${esc(T(' pano kaydı', ' clips'))}</span><span class="rc-chip ok">${I.lock}${esc(T('Cihazda · veri dışarı çıkmaz', 'On-device · nothing leaves'))}</span>`;
        if (!q.trim()) {
            const ex = [T('dünkü bütçe notu', 'yesterday’s budget note'), T('geçen hafta yazdığım kod fikri', 'code idea from last week'), T('toplantı sunumu', 'meeting presentation')];
            list.innerHTML = `<div class="rc-empty"><div>${esc(T('Doğal cümleyle ara', 'Search in plain language'))}</div><div class="rc-ex">${ex.map(x => `<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;
            return;
        }
        if (!results.length) { list.innerHTML = `<div class="rc-empty">${esc(T('Eşleşme yok. Daha genel kelimeler dene.', 'No match. Try broader words.'))}</div>`; return; }
        const top = results[0].score || 1;
        list.innerHTML = results.map((r, i) => {
            const it = r.item, isF = it.kind === 'file';
            return `<div class="rc-item${i === sel ? ' sel' : ''}" data-i="${i}">
                <div class="rc-ic${isF ? '' : ' clip'}">${isF ? I.file : I.clip}</div>
                <div class="rc-body"><div class="rc-t"><span>${esc(isF ? it.name : T('Pano', 'Clipboard'))}</span><small>${esc(ago(it.time))}</small></div>
                ${isF ? `<div class="rc-path">${esc('C:\\BerkeOS\\' + it.dirPath.join('\\'))}</div>` : ''}
                <div class="rc-sn">${highlight(r.snippet, q)}</div>
                <div class="rc-bar"><i style="width:${Math.max(6, Math.min(100, Math.round(r.score / top * 100)))}%"></i></div></div></div>`;
        }).join('');
        const s = list.querySelector('.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    }

    function openResult(i) {
        const r = results[i]; if (!r) return;
        close();
        const it = r.item;
        if (it.kind === 'clip') {
            try { navigator.clipboard.writeText(it.content); if (typeof showNotification === 'function') showNotification('📋', T('Panoya kopyalandı', 'Copied to clipboard'), '📋', true); } catch (e) { }
            return;
        }
        try {
            VirtualFS.viewingTrash = false;
            VirtualFS.currentPath = it.dirPath.slice();
            explorerOpenFile(it.name);
        } catch (e) { console.warn('Recall: dosya açılamadı', e); }
    }

    function close() { const o = document.getElementById('recall-ov'); if (o) o.remove(); }

    function open(prefill) {
        if (document.getElementById('recall-ov')) { close(); return; }
        injectCss();
        const ov = document.createElement('div'); ov.id = 'recall-ov';
        ov.innerHTML = `<div id="recall-card" role="dialog" aria-label="Recall">
            <div id="recall-head"><span class="rc-logo">${I.search}</span>
            <input id="recall-in" autocomplete="off" spellcheck="false" placeholder="${esc(T('Berke Recall — ne hatırlamak istiyorsun?', 'Berke Recall — what do you want to remember?'))}"><span class="rc-kbd">Esc</span></div>
            <div id="recall-meta"></div><div id="recall-list"></div>
            <div class="rc-foot"><span><b>↑↓</b>${esc(T('seç', 'select'))}</span><span><b>Enter</b>${esc(T('aç', 'open'))}</span><span><b>Esc</b>${esc(T('kapat', 'close'))}</span></div></div>`;
        document.body.appendChild(ov);
        const input = ov.querySelector('#recall-in'), list = ov.querySelector('#recall-list');
        const run = async () => {
            const my = ++tok, q = input.value;
            await ensureIndex();
            if (my !== tok) return;
            results = q.trim() ? search(state, q, Date.now(), 12) : []; sel = 0; paint(q);
        };
        let tm = null;
        input.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 120); });
        input.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(results.length - 1, sel + 1); paint(input.value); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(input.value); }
            else if (e.key === 'Enter') { e.preventDefault(); openResult(sel); }
        });
        list.addEventListener('click', e => {
            const ex = e.target.closest('.rc-ex button'); if (ex) { input.value = ex.dataset.q; input.dispatchEvent(new Event('input')); input.focus(); return; }
            const el = e.target.closest('.rc-item'); if (el) openResult(Number(el.dataset.i));
        });
        ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
        if (prefill) input.value = prefill;
        input.focus();
        ensureIndex().then(() => { run(); });
    }

    window.Recall = { open, close, ensureIndex, search: q => ensureIndex().then(() => search(state, q, Date.now(), 12)),
        _core: { fold, features, parseTime, buildIndex, search } };

    document.addEventListener('keydown', e => {
        if (e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (e.key === 'm' || e.key === 'M')) {
            e.preventDefault(); open();
        }
    }, true);

    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('recall-ov')) { e.stopPropagation(); close(); } }, true);

    function hookPalette() {
        if (typeof CommandPalette === 'undefined' || CommandPalette._recall) return !!(typeof CommandPalette !== 'undefined');
        CommandPalette._recall = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () {
            const c = oc();
            c.push({ id: 'cmd:recall', group: 'commands', icon: '🧠', title: 'Berke Recall',
                keys: 'recall hafıza hatırla bul anlamsal semantic memory remember search ara ' + 'Berke Recall',
                run: () => open(), kb: 'Ctrl+Alt+M', sub: T('Doğal cümleyle dosya ve pano ara', 'Search files & clipboard in plain language') });
            return c;
        };
        return true;
    }
    let tries = 0;
    (function wait() { if (!hookPalette() && tries++ < 40) setTimeout(wait, 500); })();
})();
