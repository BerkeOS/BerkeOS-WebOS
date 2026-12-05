
const Bar2Start = (function () {
    'use strict';

    const LS_PINS = 'berkeos_b2_start_pins';
    const LS_RECENT = 'berkeos_b2_start_recent';
    const DEFAULT_PINS = ['explorer', 'browser', 'settings', 'terminal', 'calculator', 'music', 'dw', 'berkeai', 'webamp', 'recyclebin', 'photoviewer', 'paint'];

    const LS_CFG = 'berkeos_b2_start_cfg';
    const LS_AI = 'berkeos_b2_start_ai';
    const MAX_WIDGETS = 3;
    const AI_PROMPT_TR = 'Şu an saat {saat} ({gun}). Bu saate uygun, güzel, samimi ve çok kısa (en fazla 2 kısa cümle) bir Türkçe mesaj yaz. Sadece mesajı yaz; tırnak, başlık veya açıklama ekleme.';
    const defaultPrompt = () => tr('b2s.ai_prompt_default', AI_PROMPT_TR);
    const AI_EVERY = 60 * 60 * 1000;
    const DEFAULT_CFG = { custom: true, color: '#1e222c', opacity: 0, blur: 30, radius: 22, accent: '#6cb6ff', cols: 6,
                          card: 'compact', wMusic: true, wClock: true, wSys: true, wAi: false, aiPrompt: '' };
    const S = { cfg: Object.assign({}, DEFAULT_CFG), el: null, input: null, body: null, open: false, view: 'home', query: '', lock: false,
                pins: DEFAULT_PINS.slice(), ai: { busy: false, err: '' }, recent: [], files: [], recFiles: [], clockT: null };

    const $ = (id) => document.getElementById(id);
    const hostOk = () => { const c = document.body.classList; return !c.contains('taskbar-win11') && !c.contains('dock-apple'); };
    const isBar2Host = () => document.body.classList.contains('taskbar-bar2');
    const tr = (k, f, v) => (typeof t === 'function') ? t(k, f, v) : f;
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s))
        : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const apps = () => (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps : [];
    const appInfo = (id) => apps().find(a => a.id === id) || null;
    const visible = (a) => a && a.installed && a.visible !== false;
    const icon = (a, n) => (typeof Bar2Taskbar !== 'undefined' && Bar2Taskbar.iconHtml) ? Bar2Taskbar.iconHtml(a, n) : esc(a.icon || '📱');

    function loadJSON(k, fb) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
    function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function load() {
        const p = loadJSON(LS_PINS, null); if (Array.isArray(p)) S.pins = p.filter(x => typeof x === 'string');
        const r = loadJSON(LS_RECENT, null); if (Array.isArray(r)) S.recent = r.filter(x => typeof x === 'string').slice(0, 12);
        const c = loadJSON(LS_CFG, null); if (c && typeof c === 'object') S.cfg = Object.assign({}, DEFAULT_CFG, c);
    }
    function setCfg(patch) { Object.assign(S.cfg, patch); saveJSON(LS_CFG, S.cfg); applyLook(); buildWidgets(); paintSide(); }
    const LOOK_VARS = ['--b2s-panel', '--b2s-blur', '--b2s-r', '--b2s-acc', '--b2-r', '--b2-rin'];
    function applyLook() {
        if (!S.el) return;
        const st = S.el.style, c = S.cfg;
        st.setProperty('--b2s-cols', String(c.cols));
        S.el.classList.toggle('b2s-card-hidden', c.card === 'hidden');
        S.el.classList.toggle('b2s-card-full', c.card === 'full');
        if (!c.custom) { LOOK_VARS.forEach(v => st.removeProperty(v)); st.setProperty('--b2s-acc', c.accent); return; }
        const rgb = [1, 3, 5].map(i => parseInt(c.color.substr(i, 2), 16)).join(', ');
        st.setProperty('--b2s-panel', `rgba(${rgb}, ${(c.opacity / 100).toFixed(2)})`);
        st.setProperty('--b2s-blur', c.blur + 'px');
        st.setProperty('--b2s-r', c.radius + 'px');
        st.setProperty('--b2-r', (c.radius * 0.8).toFixed(1) + 'px');
        st.setProperty('--b2-rin', Math.min(14, c.radius * 0.55).toFixed(1) + 'px');
        st.setProperty('--b2s-acc', c.accent);
    }
    function noteRecent(id) {
        if (!appInfo(id)) return;
        S.recent = [id].concat(S.recent.filter(x => x !== id)).slice(0, 12);
        saveJSON(LS_RECENT, S.recent);
    }
    const pinStart = (id) => { if (!S.pins.includes(id)) { S.pins.push(id); saveJSON(LS_PINS, S.pins); render(); } };
    const unpinStart = (id) => { S.pins = S.pins.filter(x => x !== id); saveJSON(LS_PINS, S.pins); render(); };

    function recentFiles(n) {
        const out = [];
        try {
            if (typeof VirtualFS === 'undefined' || !VirtualFS.root) return out;
            const walk = (node, dir) => {
                if (!node || node.type !== 'folder' || !node.children) return;
                for (const [name, ch] of Object.entries(node.children)) {
                    if (ch.type === 'folder') { if (dir.length === 0 && name === 'Sistem') continue; walk(ch, dir.concat(name)); }
                    else if (!ch.systemFile && ch.modified) out.push({ name, type: 'file', dirPath: dir.slice(), pathString: 'C:\\BerkeOS\\' + dir.join('\\'), modified: new Date(ch.modified).getTime() || 0 });
                }
            };
            walk(VirtualFS.root, []);
        } catch (e) { return []; }
        return out.sort((a, b) => b.modified - a.modified).slice(0, n);
    }
    function fileIcon(f) {
        if (typeof globalSearchIcon === 'function') { try { return globalSearchIcon(f); } catch (e) {} }
        return f.type === 'folder' ? '📁' : '📄';
    }
    const fIc = (f) => { const x = String(fileIcon(f)); return /^\s*<svg[\s>]/i.test(x) ? x : esc(x); };
    function userInfo() {
        let name = '', avatar = '👤';
        try {
            name = (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.user) ? BerkeOS.store.user : '';
            const u = (typeof SystemUsers !== 'undefined' && name) ? SystemUsers.find(name) : null;
            if (u && u.avatar) avatar = u.avatar;
        } catch (e) {}
        return { name, avatar };
    }
    function greeting() {
        const h = new Date().getHours();
        if (h < 6) return tr('b2s.g_night', 'İyi geceler');
        if (h < 12) return tr('b2s.g_morning', 'Günaydın');
        if (h < 18) return tr('b2s.g_day', 'İyi günler');
        return tr('b2s.g_evening', 'İyi akşamlar');
    }

    const PW = {
        lock: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
        user: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>',
        sleep: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
        reboot: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
        power: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.5 6.8a8 8 0 1 0 11 0"/></svg>',
        search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
        chev: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
        back: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
    };

    function ensure() {
        if (S.el && document.body.contains(S.el)) return;
        const el = document.createElement('section');
        el.id = 'b2-start2';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', tr('taskbar.start', 'Başlat'));
        el.innerHTML = `
            <div class="b2s-main">
                <div class="b2s-search"><span class="b2s-sic">${PW.search}</span>
                    <input id="b2s-input" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(tr('b2s.search_ph', 'Uygulama, ayar ve belge ara'))}"></div>
                <div class="b2s-body" id="b2s-body"></div>
            </div>
            <aside class="b2s-side">
                <div class="b2s-card">
                    <span class="b2s-av" id="b2s-av">👤</span>
                    <div class="b2s-who">
                        <div class="b2s-hi" id="b2s-hi"></div>
                        <div class="b2s-un" id="b2s-un"></div>
                    </div>
                    <div class="b2s-time" id="b2s-time"></div>
                    <div class="b2s-date" id="b2s-date"></div>
                </div>
                <div class="b2s-widgets" id="b2s-widgets"></div>
                <div class="b2s-acts">
                    <button type="button" class="b2s-act" data-act="sys" data-a="lock">${PW.lock}<span>${esc(tr('start.lock', 'Kilitle'))}</span></button>
                    <button type="button" class="b2s-act" data-act="sys" data-a="switch">${PW.user}<span>${esc(tr('start.switch_user', 'Kullanıcı Değiştir'))}</span></button>
                    <button type="button" class="b2s-act" data-act="sys" data-a="sleep">${PW.sleep}<span>${esc(tr('start.sleep', 'Uyku'))}</span></button>
                    <button type="button" class="b2s-act" data-act="sys" data-a="reboot">${PW.reboot}<span>${esc(tr('start.restart', 'Yeniden Başlat'))}</span></button>
                    <button type="button" class="b2s-act danger" data-act="sys" data-a="shutdown">${PW.power}<span>${esc(tr('start.shutdown', 'Kapat'))}</span></button>
                </div>
            </aside>`;
        document.body.appendChild(el);
        S.el = el; applyLook(); S.input = el.querySelector('#b2s-input'); S.body = el.querySelector('#b2s-body');
        el.addEventListener('click', onClick);
        el.addEventListener('contextmenu', onContext);
        buildWidgets();
        S.input.addEventListener('input', () => {
            S.query = S.input.value;
            S.view = S.query.trim() ? 'search' : 'home';
            render();
        });
        S.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.shiftKey && window.QuickPeek) {
                const ff = S.body.querySelector('[data-act="file"]'); const pr = ff && S.files[+ff.dataset.idx];
                if (pr) { e.preventDefault(); QuickPeek.toggle({ name: pr.name, dirPath: pr.dirPath, type: pr.type }); return; }
            }
            if (e.key === 'Enter') { const f = S.body.querySelector('[data-act="open"], [data-act="file"]'); if (f) f.click(); }
        });
    }

    const tile = (a) => `<button type="button" class="b2s-tile" data-act="open" data-id="${esc(a.id)}" data-ctx="1"><span class="ic">${icon(a, 38)}</span><span class="nm">${esc(a.name)}</span></button>`;
    const row = (a) => `<button type="button" class="b2s-row" data-act="open" data-id="${esc(a.id)}" data-ctx="1"><span class="ic">${icon(a, 26)}</span><span class="nm">${esc(a.name)}</span></button>`;

    function homeHtml() {
        const pins = S.pins.map(appInfo).filter(visible);
        const rec = [];
        const seen = new Set();
        S.recent.forEach(id => { const a = appInfo(id); if (visible(a) && !seen.has(id) && rec.length < 6) { seen.add(id); rec.push({ app: a, sub: tr('w11.recent_used', 'Son kullanılan') }); } });
        S.recFiles = recentFiles(16 - rec.length);
        S.recFiles.forEach((f, i) => rec.push({ file: f, idx: i }));
        if (rec.length < 16) {
            try { apps().filter(visible).slice().sort((a, b) => a.name.localeCompare(b.name, 'tr')).forEach(a => {
                if (rec.length < 16 && !seen.has(a.id)) { seen.add(a.id); rec.push({ app: a, sub: tr('w11.suggested_app', 'Uygulama') }); }
            }); } catch (e) {}
        }
        return `
            <div class="b2s-h"><b>${esc(tr('w11.pinned', 'Sabitlenmiş'))}</b>
                <button type="button" class="b2s-more" data-act="all">${esc(tr('w11.all_apps', 'Tüm uygulamalar'))} ${PW.chev}</button></div>
            <div class="b2s-grid">${pins.map(tile).join('') || `<div class="b2s-empty">${esc(tr('w11.no_pins', 'Sabitlenmiş uygulama yok. Sağ tıklayıp sabitleyebilirsin.'))}</div>`}</div>
            <div class="b2s-h"><b>${esc(tr('w11.recommended', 'Önerilen'))}</b></div>
            <div class="b2s-rec">${rec.map(r => r.file ? `
                <button type="button" class="b2s-r" data-act="recfile" data-idx="${r.idx}"><span class="ic"><span class="emo">${fIc(r.file)}</span></span>
                    <span class="tx"><span class="t1">${esc(r.file.name)}</span><span class="t2">${esc(r.file.dirPath[r.file.dirPath.length - 1] || '')}</span></span></button>` : `
                <button type="button" class="b2s-r" data-act="open" data-id="${esc(r.app.id)}" data-ctx="1"><span class="ic">${icon(r.app, 28)}</span>
                    <span class="tx"><span class="t1">${esc(r.app.name)}</span><span class="t2">${esc(r.sub)}</span></span></button>`).join('')
                || `<div class="b2s-empty">${esc(tr('w11.no_recent', 'Uygulama açtıkça burada görünür.'))}</div>`}</div>`;
    }
    function allHtml() {
        const list = apps().filter(visible).slice().sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        let html = `<div class="b2s-h"><b>${esc(tr('w11.all_apps', 'Tüm uygulamalar'))}</b>
            <button type="button" class="b2s-more" data-act="back">${PW.back} ${esc(tr('w11.back', 'Geri'))}</button></div><div class="b2s-list">`;
        let L = '';
        list.forEach(a => {
            const l = (a.name.trim()[0] || '#').toLocaleUpperCase('tr');
            if (l !== L) { L = l; html += `<div class="b2s-letter">${esc(l)}</div>`; }
            html += row(a);
        });
        return html + '</div>';
    }
    function searchHtml() {
        const q = S.query.trim().toLocaleLowerCase('tr');
        const list = apps().filter(visible).filter(a => a.name.toLocaleLowerCase('tr').includes(q) || String(a.category || '').toLocaleLowerCase('tr').includes(q))
            .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        let files = [];
        try { if (typeof VirtualFS !== 'undefined' && VirtualFS.searchFiles) files = VirtualFS.searchFiles(S.query.trim()) || []; } catch (e) {}
        S.files = files.slice(0, 8);
        let html = `<div class="b2s-h"><b>${esc(tr('w11.best_match', 'En iyi eşleşmeler'))}</b></div><div class="b2s-list">` +
            (list.slice(0, 10).map(row).join('') || `<div class="b2s-empty">${esc(tr('taskbar.no_results', 'Sonuç bulunamadı'))}</div>`) + '</div>';
        if (S.files.length) html += `<div class="b2s-h"><b>${esc(tr('search.files_header', 'Dosyalar'))} (${files.length})</b></div><div class="b2s-list">` +
            S.files.map((f, i) => `<button type="button" class="b2s-row" data-act="file" data-idx="${i}"><span class="ic"><span class="emo">${fIc(f)}</span></span>
                <span class="nm">${esc(f.name)}<small>${esc(f.pathString || '')}</small></span></button>`).join('') + '</div>';
        return html;
    }
    function render() {
        if (!S.body) return;
        const keep = S.view === S._last ? S.body.scrollTop : 0;
        S.body.innerHTML = S.view === 'search' ? searchHtml() : (S.view === 'all' ? allHtml() : homeHtml());
        S.body.scrollTop = keep; S._last = S.view;
        fitRec();
    }
    function fitRec() {
        const b = S.body; if (!b || S.view !== 'home') return;
        const g = b.querySelector('.b2s-rec'); if (!g || !b.clientHeight) return;
        let it = g.querySelectorAll('.b2s-r'), guard = 40;
        while (b.scrollHeight > b.clientHeight + 1 && it.length > 2 && guard--) {
            it[it.length - 1].remove(); if (it.length > 1 && it.length % 2 === 0) it[it.length - 2].remove();
            it = g.querySelectorAll('.b2s-r');
        }
    }
    function paintSide() {
        if (!S.el) return;
        const u = userInfo();
        try { if (typeof AvatarUtil !== 'undefined') AvatarUtil.apply($('b2s-av'), u.avatar); } catch (e) {}
        $('b2s-hi').textContent = greeting();
        $('b2s-un').textContent = u.name || tr('w11.user', 'Kullanıcı');
        paintClock();
        paintWidgets();
    }
    function paintClock() {
        const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        const tm = $('b2s-time'), dt = $('b2s-date');
        if (tm) tm.textContent = now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
        if (dt) dt.textContent = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
    }


    const WI = {
        music: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
        prev: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
        next: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
        play: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
        spark: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>',
        refresh: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
        pause: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/></svg>'
    };

    function aiReady() {
        try {
            if (typeof BerkeAI === 'undefined') return false;
            if (typeof Firewall !== 'undefined' && Firewall.isBlocked && Firewall.isBlocked('assistant')) return false;
            if (BerkeAI.apiKey && String(BerkeAI.apiKey).trim()) return true;
            return typeof ApiKeyManager !== 'undefined' && ApiKeyManager.getAll(BerkeAI.provider).length > 0;
        } catch (e) { return false; }
    }
    function activeWidgets() {
        const c = S.cfg, out = [];
        if (c.wClock) out.push('clock');
        if (c.wMusic) out.push('music');
        if (c.wSys) out.push('sys');
        if (c.wAi && aiReady()) out.push('ai');
        return out.slice(0, MAX_WIDGETS);
    }
    const enabledCount = (c) => ['wClock', 'wMusic', 'wSys', 'wAi'].filter(k => c[k]).length;

    const AI_ANGLES = {
        tr: ['esprili', 'motive edici', 'sakin ve huzurlu', 'meraklı, küçük bir soru soran', 'kısa bir tavsiye veren', 'nostaljik', 'enerjik', 'minnettar', 'şakacı', 'sıcak ve içten'],
        en: ['witty', 'motivating', 'calm and peaceful', 'curious, asking a small question', 'giving a short tip', 'nostalgic', 'energetic', 'grateful', 'playful', 'warm and sincere'],
        de: ['witzig', 'motivierend', 'ruhig und friedlich', 'neugierig, mit einer kleinen Frage', 'mit einem kurzen Tipp', 'nostalgisch', 'energiegeladen', 'dankbar', 'verspielt', 'warm und herzlich'],
        fr: ['plein d’esprit', 'motivant', 'calme et paisible', 'curieux, avec une petite question', 'avec un court conseil', 'nostalgique', 'énergique', 'reconnaissant', 'joueur', 'chaleureux et sincère']
    };
    const AI_VARIETY = {
        tr: { tone: 'Bu sefer şu tonda yaz:', avoid: 'Önceki mesajın şuydu, ona benzeme:' },
        en: { tone: 'This time write in this tone:', avoid: 'Your previous message was this, do not repeat it:' },
        de: { tone: 'Schreibe diesmal in diesem Ton:', avoid: 'Deine vorherige Nachricht war diese, wiederhole sie nicht:' },
        fr: { tone: 'Cette fois, écris sur ce ton :', avoid: 'Ton message précédent était celui-ci, ne le répète pas :' }
    };
    const AI_THEMES = {
        tr: ['cesaret', 'sabır', 'umut', 'çalışkanlık', 'dostluk', 'sevgi', 'merak', 'başarı', 'huzur', 'zaman', 'hayal', 'özgürlük', 'şükür', 'değişim', 'disiplin', 'bilgelik', 'gülümseme', 'yeni başlangıç'],
        en: ['courage', 'patience', 'hope', 'hard work', 'friendship', 'love', 'curiosity', 'success', 'peace', 'time', 'dreams', 'freedom', 'gratitude', 'change', 'discipline', 'wisdom', 'smiling', 'new beginnings'],
        de: ['Mut', 'Geduld', 'Hoffnung', 'Fleiß', 'Freundschaft', 'Liebe', 'Neugier', 'Erfolg', 'Ruhe', 'Zeit', 'Träume', 'Freiheit'],
        fr: ['courage', 'patience', 'espoir', 'travail', 'amitié', 'amour', 'curiosité', 'succès', 'paix', 'temps', 'rêves', 'liberté']
    };
    function aiLang() {
        try { const l = String((typeof getCurrentLocale === 'function') ? getCurrentLocale() : 'tr').slice(0, 2).toLowerCase(); return AI_ANGLES[l] ? l : 'en'; } catch (e) { return 'tr'; }
    }
    function aiBuildPrompt(prev) {
        const d = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : 'tr-TR';
        const saat = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
        const gun = d.toLocaleDateString(loc, { weekday: 'long' });
        let p = String(S.cfg.aiPrompt || '').trim() || defaultPrompt();
        if (!/\{saat\}/.test(p)) p += ` (${saat})`;
        p = p.replace(/\{saat\}/g, saat).replace(/\{gun\}/g, gun);
        const lg = aiLang(), angles = AI_ANGLES[lg];
        const NO_TIME = {
            tr: 'ÖNEMLİ: Mesajın içinde saati, günü, tarihi veya "saat kaç" gibi zaman bilgisini ASLA yazma; sadece ruh halini/tonu buna göre ayarla.',
            en: 'IMPORTANT: NEVER mention the time, day or date in the message text; only let it shape the mood/tone.',
            de: 'WICHTIG: Erwähne Uhrzeit, Wochentag oder Datum NIEMALS im Nachrichtentext; lass sie nur die Stimmung/den Ton beeinflussen.',
            fr: 'IMPORTANT : ne mentionne JAMAIS l’heure, le jour ou la date dans le message ; laisse-les seulement influencer l’ambiance/le ton.'
        };
        p += ' ' + (NO_TIME[lg] || NO_TIME.en);
        p += ` ${AI_VARIETY[lg].tone} ${angles[Math.floor(Math.random() * angles.length)]}.`;
        const themes = AI_THEMES[lg] || AI_THEMES.en;
        p += ` (${lg === 'tr' ? 'Konu ipucu' : 'Theme hint'}: ${themes[Math.floor(Math.random() * themes.length)]})`;
        const prevs = (Array.isArray(prev) ? prev : (prev ? [prev] : [])).filter(Boolean).slice(-6);
        if (prevs.length) p += ` ${AI_VARIETY[lg].avoid} ` + prevs.map(x => `"${String(x).slice(0, 160)}"`).join(' / ');
        return p;
    }
    async function aiGenerate(force) {
        if (S.ai.busy || !S.cfg.wAi) return;
        if (!aiReady()) {
            if (force) { S.ai.err = tr('b2s.ai_nokey', 'BerkeAI için Ayarlar → Yapay Zeka bölümünden API anahtarı ekle.'); S.ai.errShow = true; paintAi(); }
            return;
        }
        const st = loadJSON(LS_AI, {}), now = Date.now();
        if (!force) {
            if (st.ts && now - st.ts < AI_EVERY) return;
            if (st.tried && now - st.tried < 10 * 60 * 1000) return;
        }
        S.ai.busy = true; S.ai.err = ''; S.ai.errShow = false;
        saveJSON(LS_AI, Object.assign({}, st, { tried: now }));
        paintAi();
        try {
            for (let w = 0; w < 100 && (BerkeAI._overrideActive || BerkeAI._inflight > 0); w++) await new Promise(r => setTimeout(r, 100));
            if (typeof ApiKeyManager !== 'undefined' && ApiKeyManager.init) await ApiKeyManager.init(BerkeAI.provider);
            const norm = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
            const ask = async (prev, temp) => {
                const sys = tr('b2s.ai_system', 'Sen BerkeOS masaüstündeki küçük, sıcakkanlı bir asistansın. Çok kısa ve samimi yazarsın.');
                const run = async (maxTokens, reasoning) => {
                    const o = { mode: 'ai', temperature: Math.min(temp, 1.2), maxTokens, reasoning, maxHistory: 0, history: [], noTools: true, systemOverride: sys };
                    try { return await BerkeAI.ask(aiBuildPrompt(prev), {}, null, null, o); }
                    catch (e) { return { success: false, message: String((e && e.message) || e) }; }
                };
                const isLimit = (r) => !!r && !r.success && /token|limit|length|exhaust|max_tokens/i.test(String(r.message || r.error || ''));
                let res = await run(2048, 'none');
                if (isLimit(res) || (res && res.success && !String(res.reply || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim())) res = await run(4096, 'low');
                if (!res || !res.success) {
                    const msg = res ? String(res.message || res.error || '') : '';
                    try { console.warn('[BerkeAI widget]', res && res.error, msg); } catch (e) { }
                    throw new Error(msg.replace(/\s+/g, ' ').slice(0, 60) || 'hata');
                }
                let t = String(res.reply || '').trim();
                t = t.replace(/<think>[\s\S]*?<\/think>/gi, '').trim().replace(/\s*#\d{3,}\s*$/, '').trim().replace(/^["“”']+|["“”']+$/g, '').trim().slice(0, 220);
                if (!t) throw new Error('boş cevap');
                return t;
            };
            const hist = (Array.isArray(st.hist) ? st.hist : []).concat(st.text ? [st.text] : []).filter((x, i, a) => x && a.indexOf(x) === i).slice(-6);
            const seen = new Set(hist.map(norm));
            let txt = '', temp = force ? 1.0 : 0.9;
            for (let i = 0; i < 3; i++) {
                txt = await ask(hist, temp);
                if (!seen.has(norm(txt))) break;
                temp = Math.min(1.4, temp + 0.15);
            }
            if (seen.has(norm(txt))) throw new Error('aynı mesaj');
            saveJSON(LS_AI, { text: txt, ts: Date.now(), hist: hist.concat([txt]).slice(-8) });
        } catch (e) {
            S.ai.err = tr('b2s.ai_err', 'Mesaj alınamadı. Daha sonra tekrar denenecek.') + (e && e.message ? ' (' + String(e.message).slice(0, 40) + ')' : '');
            S.ai.errShow = !!force;
        } finally { S.ai.busy = false; paintAi(); }
    }
    function paintAi() {
        const el = $('b2sw-ai'); if (!el) return;
        const st = loadJSON(LS_AI, {});
        const txt = S.ai.busy ? tr('b2s.ai_wait', 'Düşünüyorum…') : ((S.ai.errShow && S.ai.err) || st.text || S.ai.err || tr('b2s.ai_empty', 'Mesaj hazırlanıyor…'));
        if (el.textContent !== txt) el.textContent = txt;
        const tm = $('b2sw-ai-t');
        if (tm) tm.textContent = (st.ts && !S.ai.busy) ? new Date(st.ts).toLocaleTimeString((typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined, { hour: '2-digit', minute: '2-digit' }) : '';
    }
    let aiTimer = null;
    function startAiTimer() {
        if (aiTimer) return;
        aiTimer = setInterval(() => { if (document.body && hostOk()) aiGenerate(false); }, 60 * 1000);
    }

    function buildWidgets() {
        const host = $('b2s-widgets'); if (!host) return;
        const on = activeWidgets();
        let h = '';
        if (on.includes('clock')) h += `<div class="b2s-w b2s-w-clock"><div class="b2s-wt" id="b2sw-time"></div><div class="b2s-wd" id="b2sw-date"></div></div>`;
        if (on.includes('music')) h += `<div class="b2s-w b2s-w-music">
            <div class="b2s-wh">${WI.music}<span>${esc(tr('appname.music', 'Müzik'))}</span></div>
            <div class="b2s-mt" id="b2sw-mt"></div><div class="b2s-ma" id="b2sw-ma"></div>
            <div class="b2s-mc">
                <button type="button" data-act="m-prev" title="${esc(tr('music.prev', 'Önceki'))}">${WI.prev}</button>
                <button type="button" data-act="m-toggle" class="pl" id="b2sw-pl" title="${esc(tr('music.play_pause', 'Oynat/Duraklat'))}">${WI.play}</button>
                <button type="button" data-act="m-next" title="${esc(tr('music.next', 'Sonraki'))}">${WI.next}</button>
            </div>
            <div class="b2s-mp"><i id="b2sw-mp"></i></div></div>`;
        if (on.includes('ai')) h += `<div class="b2s-w b2s-w-ai">
            <div class="b2s-wh">${WI.spark}<span>BerkeAI</span><em id="b2sw-ai-t"></em>
                <button type="button" class="b2s-wr" data-act="ai-refresh" title="${esc(tr('b2s.ai_new', 'Yeni mesaj'))}">${WI.refresh}</button></div>
            <div class="b2s-aitx" id="b2sw-ai"></div></div>`;
        if (on.includes('sys')) h += `<div class="b2s-w b2s-w-sys" data-act="taskmgr" title="${esc(tr('sysmonitor.title', 'Sistem İzleme'))}">
            ${['cpu:CPU', 'ram:RAM'].map(x => { const [k, n] = x.split(':'); return `<div class="b2s-sr"><span>${n}</span><div class="b2s-sb"><i id="b2sw-${k}"></i></div><em id="b2sw-${k}v"></em></div>`; }).join('')}
        </div>`;
        host.innerHTML = h;
        host.style.display = h ? '' : 'none';
        S.on = on;
        paintWidgets(); paintAi();
    }
    function paintWidgets() {
        const on = S.on || activeWidgets();
        if (on.includes('clock')) {
            const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
            const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
            const a = $('b2sw-time'), b = $('b2sw-date');
            if (a) a.textContent = now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
            if (b) b.textContent = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
        }
        if (on.includes('music')) {
            let title = tr('music.playlist_empty', 'Çalma listesi boş'), sub = tr('music.add_song_short', 'Bir şarkı ekle'), playing = false, pct = 0;
            try {
                if (typeof MusicState !== 'undefined') {
                    const tk = MusicState.playlist && MusicState.playlist[MusicState.index];
                    if (tk) { title = (typeof musicDisplayName === 'function') ? musicDisplayName(tk.name) : tk.name; sub = tr('music.berkeos_music', 'BerkeOS Müzik'); }
                    const au = MusicState.audioEl;
                    playing = !!(MusicState.playing && au && !au.paused);
                    if (au && au.duration > 0) pct = Math.min(100, au.currentTime / au.duration * 100);
                }
            } catch (e) {}
            const mt = $('b2sw-mt'), ma = $('b2sw-ma'), pl = $('b2sw-pl'), mp = $('b2sw-mp');
            if (mt && mt.textContent !== title) mt.textContent = title;
            if (ma && ma.textContent !== sub) ma.textContent = sub;
            if (pl) { const w = playing ? 'p' : 'n'; if (pl.dataset.s !== w) { pl.dataset.s = w; pl.innerHTML = playing ? WI.pause : WI.play; } }
            if (mp) mp.style.width = pct.toFixed(1) + '%';
        }
        if (on.includes('sys') && typeof SystemMonitor !== 'undefined') {
            [['cpu', SystemMonitor.cpu], ['ram', SystemMonitor.ram]].forEach(([k, v]) => {
                const b = $('b2sw-' + k), l = $('b2sw-' + k + 'v');
                if (b) b.style.width = Math.max(0, Math.min(100, v)) + '%';
                if (l) l.textContent = Math.round(v) + '%';
            });
        }
    }

    function place() {
        if (!S.el) return;
        const tb = $('taskbar'), btn = document.querySelector('#taskbar .taskbar-start');
        if (isBar2Host() || !tb || !btn || !btn.getClientRects().length) { S.el.style.left = ''; S.el.style.bottom = ''; S.el.style.maxHeight = ''; return; }
        const m = 12, w = S.el.offsetWidth || Math.min(800, window.innerWidth - 28);
        const r = btn.getBoundingClientRect(), t = tb.getBoundingClientRect();
        const left = Math.max(m, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - m));
        const bottom = Math.max(8, Math.round(window.innerHeight - Math.min(t.top, window.innerHeight)) + 8);
        S.el.style.left = Math.round(left) + 'px';
        S.el.style.bottom = bottom + 'px';
        S.el.style.maxHeight = Math.max(280, window.innerHeight - bottom - 12) + 'px';
    }
    function openMenu(query) {
        if (!hostOk()) return;
        ensure();
        if (typeof Bar2Taskbar !== 'undefined') Bar2Taskbar.closeAll();
        S.open = true; S.view = 'home'; S.query = ''; S.input.value = '';
        if (typeof query === 'string' && query.trim()) { S.input.value = query; S.query = query; S.view = 'search'; }
        paintSide(); render(); aiGenerate(false);
        S.el.classList.add('on');
        place();
        render();
        const sb = $('b2-start'); if (sb) sb.classList.add('on');
        const sb1 = document.querySelector('#taskbar .taskbar-start'); if (sb1) sb1.classList.add('on');
        clearInterval(S.clockT); S.clockT = setInterval(() => { paintClock(); paintWidgets(); }, 1000);
        setTimeout(() => { if (S.open) { S.input.focus(); const n = S.input.value.length; S.input.setSelectionRange(n, n); } }, 30);
    }
    function closeMenu() {
        if (!S.open) return;
        S.open = false;
        if (S.el) S.el.classList.remove('on');
        const sb = $('b2-start'); if (sb) sb.classList.remove('on');
        const sb1 = document.querySelector('#taskbar .taskbar-start'); if (sb1) sb1.classList.remove('on');
        clearInterval(S.clockT); S.clockT = null;
        if (S.input) S.input.blur();
    }
    function toggle() { if (S.lock) return; if (S.open) closeMenu(); else openMenu(); }

    function launch(id) {
        closeMenu();
        const a = appInfo(id); if (!a) return;
        noteRecent(id);
        openApp(id);
        if (typeof Bar2Taskbar !== 'undefined') setTimeout(() => Bar2Taskbar.sync(), 120);
    }
    function openFile(idx, list) {
        const r = (list || S.files)[idx];
        if (!r || typeof VirtualFS === 'undefined') return;
        closeMenu();
        VirtualFS.viewingTrash = false;
        if (r.type === 'folder') { VirtualFS.currentPath = r.dirPath.concat(r.name); openApp('explorer'); setTimeout(() => { if (typeof renderExplorer === 'function') renderExplorer(); }, 150); }
        else { VirtualFS.currentPath = r.dirPath.slice(); if (typeof explorerOpenFile === 'function') explorerOpenFile(r.name); }
    }
    function runSystem(action, ev) {
        closeMenu();
        switch (action) {
            case 'lock': if (typeof lockScreen === 'function') lockScreen(); break;
            case 'switch': if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen(); break;
            default:
                S.lock = true;
                try { if (typeof systemAction === 'function') systemAction(action, ev); } finally { setTimeout(() => { S.lock = false; }, 80); }
        }
    }

    function onClick(e) {
        const el = e.target.closest('[data-act]'); if (!el) return;
        switch (el.dataset.act) {
            case 'open': launch(el.dataset.id); break;
            case 'file': {
                const pr = S.files[+el.dataset.idx];
                if (e.shiftKey && pr && window.QuickPeek) { QuickPeek.open({ name: pr.name, dirPath: pr.dirPath, type: pr.type }); break; }
                openFile(+el.dataset.idx); break;
            }
            case 'recfile': openFile(+el.dataset.idx, S.recFiles); break;
            case 'all': S.view = 'all'; S.query = ''; S.input.value = ''; render(); S.body.scrollTop = 0; break;
            case 'back': S.view = 'home'; render(); S.body.scrollTop = 0; break;
            case 'sys': runSystem(el.dataset.a, e); break;
            case 'm-prev': if (typeof musicPrev === 'function') musicPrev(); setTimeout(paintWidgets, 150); break;
            case 'm-next': if (typeof musicNext === 'function') musicNext(); setTimeout(paintWidgets, 150); break;
            case 'm-toggle': if (typeof musicToggle === 'function') musicToggle(); setTimeout(paintWidgets, 150); break;
            case 'ai-refresh': aiGenerate(true); break;
            case 'taskmgr': closeMenu(); openApp('taskmgr'); break;
        }
    }
    function onContext(e) {
        e.preventDefault();
        const el = e.target.closest('[data-ctx]'); if (!el || typeof Bar2Taskbar === 'undefined') return;
        const id = el.dataset.id, a = appInfo(id); if (!a) return;
        const pins = [S.pins.includes(id)
            ? { icon: 'unpin', label: tr('w11.ctx_unpin_start', 'Başlangıçtan kaldır'), fn: () => unpinStart(id) }
            : { icon: 'pin', label: tr('w11.ctx_pin_start', 'Başlangıca sabitle'), fn: () => pinStart(id) }];
        if (isBar2Host() || typeof BarOptions === 'undefined' || !BarOptions.getPins) {
            const onBar = Bar2Taskbar.getPins().includes(id);
            pins.push(onBar
                ? { icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => Bar2Taskbar.unpinTaskbar(id) }
                : { icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => Bar2Taskbar.pinTaskbar(id) });
        } else {
            const onBar = BarOptions.getPins().includes(id);
            pins.push(onBar
                ? { icon: 'unpin', label: tr('w11.ctx_unpin_tb', 'Görev çubuğundan kaldır'), fn: () => BarOptions.unpinBar(id) }
                : { icon: 'pin', label: tr('w11.ctx_pin_tb', 'Görev çubuğuna sabitle'), fn: () => BarOptions.pinBar(id) });
        }
        let rows;
        if (typeof AppMenu !== 'undefined') {
            rows = AppMenu.rows(id, { pin: pins });
            const first = rows.find(r => r.fn); if (first) first.fn = () => launch(id);
        } else rows = [{ label: tr('w11.ctx_open', 'Aç'), fn: () => launch(id) }].concat(pins);
        Bar2Taskbar.openCtx(e, rows);
    }

    document.addEventListener('mousedown', (e) => {
        if (!S.open || !S.el) return;
        if (S.el.contains(e.target) || e.target.closest('#b2-start') || e.target.closest('.taskbar-start') || e.target.closest('#b2-ctx') || e.target.closest('.taskbar-search')) return;
        closeMenu();
    }, true);
    document.addEventListener('keydown', (e) => {
        if (!S.open || e.key !== 'Escape') return;
        if (S.view !== 'home' || S.query) { S.view = 'home'; S.query = ''; S.input.value = ''; render(); } else closeMenu();
    }, true);


    function renderSettings() {
        const c = S.cfg;
        const chk = (id, label, on) => `<label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:8px;"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
        const sl = (id, label, v, min, max, unit) => `<div class="appearance-row"><label>${esc(label)} <span id="${id}-val">${v}${unit}</span></label><input type="range" id="${id}" min="${min}" max="${max}" step="1" value="${v}"></div>`;
        const opt = (v, label) => `<option value="${v}" style="color:#000;" ${c.card === v ? 'selected' : ''}>${esc(label)}</option>`;
        return `
            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:2px;">🪟 ${esc(tr('b2s.opts', 'Başlat 2 Görünümü'))}</div>
                <div style="color:#888;font-size:11.5px;">${esc(tr('b2s.opts_d', 'Kapalıyken Başlat menüsü Alt Bar 2\'nin renk/saydamlık/blur ayarlarını izler. Aşağıdaki bir ayarı değiştirince menüye özel görünüm otomatik açılır.'))}</div>
                ${chk('b2s-opt-custom', tr('b2s.custom', 'Başlat menüsüne özel görünüm kullan'), c.custom)}
                <div class="appearance-row" style="display:flex;align-items:center;gap:10px;margin-top:10px;">
                    <label style="flex:1;">${esc(tr('b2.color', 'Renk'))}</label>
                    <input type="color" id="b2s-opt-color" value="${c.color}" style="width:44px;height:28px;border:0;background:none;cursor:pointer;">
                </div>
                ${sl('b2s-opt-opacity', tr('b2.opacity', 'Saydamlık (opaklık)'), c.opacity, 0, 100, '%')}
                ${sl('b2s-opt-blur', tr('b2.blur', 'Bulanıklık'), c.blur, 0, 60, 'px')}
                ${sl('b2s-opt-radius', tr('b2.radius', 'Köşe yuvarlaklığı'), c.radius, 0, 40, 'px')}
                <div class="appearance-row" style="display:flex;align-items:center;gap:10px;">
                    <label style="flex:1;">${esc(tr('b2s.accent', 'Vurgu rengi'))}</label>
                    <input type="color" id="b2s-opt-accent" value="${c.accent}" style="width:44px;height:28px;border:0;background:none;cursor:pointer;">
                </div>
                ${sl('b2s-opt-cols', tr('b2s.cols', 'Sabitlenmiş ızgara sütunu'), c.cols, 4, 8, '')}
                <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
                    <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">🧩 ${esc(tr('b2s.side', 'Sağ Panel'))}</div>
                    <div class="appearance-row" style="display:flex;align-items:center;gap:10px;margin-top:8px;">
                        <label style="flex:1;">${esc(tr('b2s.card', 'Kullanıcı kartı'))}</label>
                        <select id="b2s-opt-card" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;">
                            ${opt('compact', tr('b2s.card_compact', 'Küçük (önerilen)'))}${opt('full', tr('b2s.card_full', 'Büyük (saatli)'))}${opt('hidden', tr('b2s.card_hidden', 'Gizle'))}
                        </select>
                    </div>
                    ${chk('b2s-opt-wmusic', tr('b2s.w_music', '🎵 Müzik widget\'ı'), c.wMusic)}
                    ${chk('b2s-opt-wclock', tr('b2s.w_clock', '🕒 Saat / tarih'), c.wClock)}
                    ${chk('b2s-opt-wsys', tr('b2s.w_sys', '📊 Sistem (CPU / RAM)'), c.wSys)}
                    <label style="display:flex;align-items:center;gap:8px;color:${aiReady() ? '#ccc' : '#777'};font-size:13px;cursor:${aiReady() ? 'pointer' : 'not-allowed'};margin-top:8px;">
                        <input type="checkbox" id="b2s-opt-wai" ${c.wAi && aiReady() ? 'checked' : ''} ${aiReady() ? '' : 'disabled'}> ✨ ${esc(tr('b2s.w_ai', 'BerkeAI widget\'ı (saatte bir kısa mesaj)'))}
                    </label>
                    <div id="b2s-wmax" style="color:#888;font-size:11.5px;margin-top:6px;">${esc(tr('b2s.w_max', 'En fazla {n} widget eklenebilir.').replace('{n}', MAX_WIDGETS))} ${aiReady() ? '' : esc(tr('b2s.ai_nokey', 'BerkeAI widget\'ı için Ayarlar → API Anahtarı bölümünden anahtar ekle.'))}</div>
                    <div style="margin-top:10px;">
                        <label style="display:block;color:#ccc;font-size:12.5px;margin-bottom:4px;">${esc(tr('b2s.ai_prompt', 'AI mesaj promptu'))} <span style="color:#888;">({saat} {gun})</span></label>
                        <textarea id="b2s-opt-aiprompt" rows="3" style="width:100%;box-sizing:border-box;padding:8px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#fff;font-size:12px;resize:vertical;outline:none;">${esc(c.aiPrompt || defaultPrompt())}</textarea>
                        <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
                            <button class="btn-secondary" style="padding:5px 12px;font-size:11.5px;" onclick="Bar2Start.aiRefresh()">✨ ${esc(tr('b2s.ai_now', 'Şimdi yeni mesaj al'))}</button>
                            <button class="btn-secondary" style="padding:5px 12px;font-size:11.5px;" onclick="Bar2Start.aiResetPrompt()">↺ ${esc(tr('b2s.ai_prompt_reset', 'Promptu sıfırla'))}</button>
                        </div>
                    </div>
                </div>
                <button class="btn-secondary" style="padding:6px 14px;font-size:12px;margin-top:12px;" onclick="Bar2Start.resetLook()">↺ ${esc(tr('b2s.reset', 'Başlat 2 ayarlarını sıfırla'))}</button>
            </div>`;
    }
    function wireSettings() {
        const $$ = (id) => document.getElementById(id);
        const custom = $$('b2s-opt-custom');
        const turnOn = () => { if (!S.cfg.custom) { S.cfg.custom = true; if (custom) custom.checked = true; } };
        if (custom) custom.addEventListener('change', () => setCfg({ custom: custom.checked }));
        [['b2s-opt-color', 'color'], ['b2s-opt-accent', 'accent']].forEach(([id, k]) => {
            const el = $$(id); if (el) el.addEventListener('input', () => { if (k === 'color') turnOn(); setCfg({ [k]: el.value }); });
        });
        [['b2s-opt-opacity', 'opacity', '%', 1], ['b2s-opt-blur', 'blur', 'px', 1], ['b2s-opt-radius', 'radius', 'px', 1], ['b2s-opt-cols', 'cols', '', 0]].forEach(([id, k, u, look]) => {
            const el = $$(id); if (!el) return;
            el.addEventListener('input', () => { const v = parseInt(el.value); $$(id + '-val').textContent = v + u; if (look) turnOn(); setCfg({ [k]: v }); });
        });
        const card = $$('b2s-opt-card'); if (card) card.addEventListener('change', () => setCfg({ card: card.value }));
        [['b2s-opt-wmusic', 'wMusic'], ['b2s-opt-wclock', 'wClock'], ['b2s-opt-wsys', 'wSys'], ['b2s-opt-wai', 'wAi']].forEach(([id, k]) => {
            const el = $$(id); if (!el) return;
            el.addEventListener('change', () => {
                if (el.checked && enabledCount(S.cfg) >= MAX_WIDGETS) {
                    el.checked = false;
                    const m = $$('b2s-wmax'); if (m) { m.style.color = '#ff8a8a'; m.textContent = tr('b2s.w_max_hit', 'En fazla {n} widget eklenebilir. Önce birini kapat.').replace('{n}', MAX_WIDGETS); }
                    return;
                }
                setCfg({ [k]: el.checked });
                if (k === 'wAi' && el.checked) aiGenerate(false);
            });
        });
        const ap = $$('b2s-opt-aiprompt'); if (ap) ap.addEventListener('change', () => setCfg({ aiPrompt: (ap.value.trim() === defaultPrompt()) ? '' : ap.value.trim() }));
    }

    load();
    startAiTimer();
    return { aiRefresh() { aiGenerate(true); }, aiResetPrompt() { setCfg({ aiPrompt: '' }); if (typeof Bar2Taskbar !== 'undefined' && Bar2Taskbar.refresh) Bar2Taskbar.refresh(); },
        renderSettings, wireSettings, getCfg: () => Object.assign({}, S.cfg),
        resetLook() { S.cfg = Object.assign({}, DEFAULT_CFG); saveJSON(LS_CFG, S.cfg); applyLook(); buildWidgets(); paintSide(); if (typeof Bar2Taskbar !== 'undefined' && Bar2Taskbar.refresh) Bar2Taskbar.refresh(); },
        pin: pinStart, unpin: unpinStart, isPinned: (id) => S.pins.includes(id),
        open: openMenu, close: closeMenu, place, toggle, isOpen: () => S.open, resetPins() { S.pins = DEFAULT_PINS.slice(); saveJSON(LS_PINS, S.pins); if (S.open) render(); } };
})();
window.Bar2Start = Bar2Start;
