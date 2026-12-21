(function () {
    'use strict';

    const KEY = 'berkeos_lockcover_cfg';

    const P = {
        adjust: '<path d="M14 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M4 6l8 0"/><path d="M16 6l4 0"/><path d="M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M4 12l2 0"/><path d="M10 12l10 0"/><path d="M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M4 18l11 0"/><path d="M19 18l1 0"/>',
        x: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
        eye: '<path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/>',
        eyeOff: '<path d="M10.585 10.587a2 2 0 0 0 2.829 2.828"/><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87"/><path d="M3 3l18 18"/>',
        trash: '<path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/>',
        plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>',
        reset: '<path d="M19.95 11a8 8 0 1 0 -.5 4m.5 5v-5h-5"/>',
        clock: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 7v5l3 3"/>',
        text: '<path d="M4 20l3 0"/><path d="M14 20l7 0"/><path d="M6.9 15l6.9 0"/><path d="M10.2 6.3l5.8 13.7"/><path d="M5 20l6 -16l2 0l7 16"/>',
        hourglass: '<path d="M6.5 7h11"/><path d="M6.5 17h11"/><path d="M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1z"/><path d="M6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z"/>',
        chart: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M12 3v9h9"/>',
        sparkles: '<path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z"/>',
        quote: '<path d="M10 11h-4a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h3a1 1 0 0 1 1 1v6c0 2.667 -1.333 4.333 -4 5"/><path d="M19 11h-4a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h3a1 1 0 0 1 1 1v6c0 2.667 -1.333 4.333 -4 5"/>'
    };
    const ico = (n, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const BUILTIN = [
        { k: 'time', sel: '.lc-time',  base: '',                 nm: 'l.lock_cover_edit.clock',          fs: true,  weight: true },
        { k: 'date', sel: '.lc-date',  base: '',                 nm: 'l.lock_cover_edit.date',           fs: true,  weight: true },
        { k: 'cap',  sel: '#lc-cap',   base: '',                 nm: 'l.lock_cover_edit.location_title', weight: true },
        { k: 'fact', sel: '#lc-fact',  base: 'translateX(-50%)', nm: 'l.lock_cover_edit.info_sentence',  weight: true },
        { k: 'wx',   sel: '#lc-wx',    base: 'translateX(-50%)', nm: 'l.lock_cover_edit.weather',        weight: true },
        { k: 'sys',  sel: '#lc-sys',   base: '',                 nm: 'l.lock_cover_edit.wi_fi_battery', weight: true },
        { k: 'hint', sel: '#lc-hint',  base: 'translateX(-50%)', nm: 'l.lock_cover_edit.continue_hint',  weight: true }
    ];

    const PROVERB_COUNT = 12;
    function proverb(i) {
        return tl('l.lock_cover_edit.proverb_' + (((i || 0) % PROVERB_COUNT) + 1));
    }
    const TYPES = [
        { t: 'text',    ic: 'text',      nm: 'l.lock_cover_edit.text' },
        { t: 'count',   ic: 'hourglass', nm: 'l.lock_cover_edit.countdown' },
        { t: 'analog',  ic: 'clock',     nm: 'l.lock_cover_edit.analog_clock' },
        { t: 'year',    ic: 'chart',     nm: 'l.lock_cover_edit.year_progress' },
        { t: 'proverb', ic: 'quote',     nm: 'l.lock_cover_edit.proverb' },
        { t: 'ai',      ic: 'sparkles',  nm: 'l.lock_cover_edit.berkeai_quote_of_the_day', needsKey: true }
    ];

    function load() {
        try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && typeof c === 'object') return { el: c.el || {}, w: Array.isArray(c.w) ? c.w : [] }; } catch (e) {}
        return { el: {}, w: [] };
    }
    let cfg = load();
    function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
    const elCfg = k => (cfg.el[k] = cfg.el[k] || {});

    const css = document.createElement('style');
    css.id = 'lc-edit-css';
    css.textContent = `
    .lc-time { font-size: calc(clamp(72px, 12vw, 176px) * var(--lcs, 1)); }
    .lc-date { font-size: calc(clamp(18px, 2vw, 30px) * var(--lcs, 1)); }
    .lc .lc-off { display: none !important; }
    .lc-edit-btn { position: absolute; left: 18px; top: 18px; z-index: 6; width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer;
        background: rgba(20, 24, 32, .38); border: 1px solid rgba(255,255,255,.2); backdrop-filter: blur(10px) saturate(1.4); -webkit-backdrop-filter: blur(10px) saturate(1.4);
        box-shadow: 0 6px 20px rgba(0,0,0,.28); transition: background .15s, transform .15s; }
    .lc-edit-btn:hover { background: rgba(0, 150, 200, .55); transform: scale(1.06); }
    .lc-edit-btn.on { background: rgba(0, 170, 220, .7); }
    .lc-edit-panel { position: absolute; left: 18px; top: 70px; z-index: 6; width: min(320px, calc(100vw - 36px)); max-height: calc(100vh - 100px); overflow-y: auto; box-sizing: border-box; padding: 14px; border-radius: 16px; color: #fff; text-align: left; cursor: default;
        background: rgba(22, 26, 34, .62); border: 1px solid rgba(255,255,255,.18); backdrop-filter: blur(26px) saturate(1.6); -webkit-backdrop-filter: blur(26px) saturate(1.6); box-shadow: 0 16px 48px rgba(0,0,0,.45);
        font-size: 13px; animation: lcep-in .18s ease-out; scrollbar-width: thin; }
    @keyframes lcep-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
    .lc-edit-panel h4 { margin: 0 0 4px; font-size: 15px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; }
    .lc-edit-panel .lce-sub { opacity: .7; font-size: 12px; margin: 0 0 10px; line-height: 1.4; }
    .lc-edit-panel .lce-sec { margin: 12px 0 6px; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; opacity: .6; font-weight: 700; }
    .lce-iconbtn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; border: 0; color: #fff; background: transparent; cursor: pointer; padding: 0; }
    .lce-iconbtn:hover { background: rgba(255,255,255,.16); }
    .lce-row { display: flex; align-items: center; gap: 6px; padding: 4px 4px 4px 10px; border-radius: 9px; cursor: pointer; border: 1px solid transparent; }
    .lce-row:hover { background: rgba(255,255,255,.08); }
    .lce-row.sel { background: rgba(0,190,240,.2); border-color: rgba(0,200,250,.6); }
    .lce-row.off span.lce-name { opacity: .45; text-decoration: line-through; }
    .lce-name { flex: 1; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lce-ctl { margin-top: 8px; padding: 10px; border-radius: 10px; background: rgba(255,255,255,.07); display: grid; gap: 9px; }
    .lce-field { display: grid; grid-template-columns: 74px 1fr auto; align-items: center; gap: 8px; }
    .lce-field label { opacity: .8; font-size: 12px; }
    .lce-field input[type=range] { width: 100%; accent-color: #00c8f5; }
    .lce-field input[type=color] { width: 34px; height: 26px; padding: 0; border: 1px solid rgba(255,255,255,.3); border-radius: 6px; background: none; cursor: pointer; }
    .lce-field .lce-val { font-size: 11px; opacity: .7; min-width: 34px; text-align: right; }
    .lce-field input[type=text], .lce-field input[type=date] { grid-column: 2 / 4; width: 100%; box-sizing: border-box; padding: 6px 8px; border-radius: 7px; border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.3); color: #fff; font: inherit; color-scheme: dark; }
    .lce-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,.2); background: rgba(255,255,255,.1); color: #fff; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
    .lce-btn:hover { background: rgba(0,190,240,.35); border-color: rgba(0,200,250,.6); }
    .lce-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .lce-foot { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
    .lc-editing [data-lcw] { outline: 1px dashed rgba(255,255,255,.55); outline-offset: 4px; cursor: move; user-select: none; -webkit-user-select: none; touch-action: none; }
    .lc-editing [data-lcw].lcw-sel { outline: 2px solid #00c8f5; }
    .lc-editing .lc-hint { opacity: .8; }
    .lc-editing .lc-fact-link { pointer-events: none; }
    
    .lc-w { position: absolute; left: 50%; top: 40%; text-align: center; text-shadow: 0 0 3px rgba(0,0,0,.85), 0 1px 5px rgba(0,0,0,.8), 0 2px 16px rgba(0,0,0,.6); z-index: 2; }
    .lc-w-card { padding: 12px 18px; border-radius: 14px; background: rgba(14, 40, 56, .3); border: 1px solid rgba(255,255,255,.14); backdrop-filter: blur(6px) saturate(1.2); -webkit-backdrop-filter: blur(6px) saturate(1.2); box-shadow: 0 8px 24px rgba(0,0,0,.22); }
    .lc-w-text { font-size: 28px; font-weight: 600; max-width: min(80vw, 640px); line-height: 1.25; }
    .lc-w-count b { display: block; font-size: 34px; line-height: 1.1; }
    .lc-w-count span { font-size: 13px; opacity: .85; }
    .lc-w-year { min-width: 200px; }
    .lc-w-year .lcy-bar { height: 6px; border-radius: 4px; background: rgba(255,255,255,.25); margin-top: 8px; overflow: hidden; }
    .lc-w-year .lcy-bar i { display: block; height: 100%; background: currentColor; border-radius: 4px; }
    .lc-w-year b { font-size: 15px; }
    .lc-w-proverb { width: min(360px, 80vw); box-sizing: border-box; max-width: none; font-size: 15px; font-weight: 600; line-height: 1.45; font-style: italic; }
    .lc-w-ai { width: min(380px, 84vw); box-sizing: border-box; max-width: none; overflow-wrap: anywhere; }
    .lc-w-ai .lca-q { font-size: 17px; font-weight: 600; line-height: 1.45; }
    .lc-w-ai .lca-a { margin-top: 8px; font-size: 12.5px; opacity: .85; }
    .lc-w-ai .lca-tag { display: inline-flex; align-items: center; gap: 5px; margin-bottom: 8px; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; opacity: .75; }
    .lc-w[data-empty="1"] { display: none; }
    .lc-editing .lc-w[data-empty="1"] { display: block; opacity: .7; }
    .lce-btn[disabled] { opacity: .45; cursor: not-allowed; }
    .lce-btn[disabled]:hover { background: rgba(255,255,255,.1); border-color: rgba(255,255,255,.2); }
    .lce-msg { margin-top: 8px; padding: 8px 10px; border-radius: 8px; font-size: 12px; line-height: 1.4; background: rgba(255,170,60,.18); border: 1px solid rgba(255,170,60,.45); }
    .lc-w-analog { width: 130px; height: 130px; }
    .lc-w-analog svg { width: 100%; height: 100%; filter: drop-shadow(0 2px 8px rgba(0,0,0,.5)); }
    `;
    document.head.appendChild(css);

    let cover = null, panel = null, btn = null, sel = null, drag = null, ticker = null;
    let lastSel = 'time';
    let keyOk = null, notice = '', qBusy = null, failAt = 0;

    const nodeOf = id => cover && cover.querySelector(`[data-lcw="${id}"]`);
    const defOf = id => BUILTIN.find(b => b.k === id);
    const wOf = id => cfg.w.find(x => x.id === id);
    const stateOf = id => defOf(id) ? elCfg(id) : wOf(id);

    function applyOne(id) {
        const node = nodeOf(id), st = stateOf(id);
        if (!node || !st) return;
        const def = defOf(id);
        node.classList.toggle('lc-off', st.on === false);
        node.style.color = st.color || '';
        if (st.w) node.style.fontWeight = st.w; else node.style.fontWeight = '';
        const dx = +st.dx || 0, dy = +st.dy || 0, s = +st.s || 1;
        if (def && def.fs) {
            node.style.setProperty('--lcs', s);
            node.style.transform = (dx || dy) ? `translate(${dx}vw, ${dy}vh)` : '';
        } else {
            const base = def ? def.base : 'translate(-50%, -50%)';
            node.style.transform = (dx || dy || s !== 1 || base) ? `translate(${dx}vw, ${dy}vh) ${base} scale(${s})` : '';
        }
        watchFit(node); fit(node);
    }
    function fit(node) {
        try {
            node.style.translate = '';
            const r = node.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const m = 8, W = window.innerWidth, H = window.innerHeight;
            let sx = 0, sy = 0;
            if (r.width > W - 2 * m || r.left < m) sx = m - r.left; else if (r.right > W - m) sx = W - m - r.right;
            if (r.height > H - 2 * m || r.top < m) sy = m - r.top; else if (r.bottom > H - m) sy = H - m - r.bottom;
            if (sx || sy) node.style.translate = Math.round(sx) + 'px ' + Math.round(sy) + 'px';
        } catch (e) {}
    }
    function watchFit(node) {
        if (node._lcFit) return; node._lcFit = true;
        try { if (window.ResizeObserver) new ResizeObserver(() => fit(node)).observe(node); } catch (e) {}
    }
    window.addEventListener('resize', () => { try { cover && cover.querySelectorAll('[data-lcw]').forEach(fit); } catch (e) {} });
    function applyAll() {
        BUILTIN.forEach(b => applyOne(b.k));
        cfg.w.forEach(w => applyOne(w.id));
    }

    const QKEY = 'berkeos_lockcover_quote';
    const todayStr = () => { const d = (typeof NTPClock !== 'undefined' && NTPClock.now) ? NTPClock.now() : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const curLang = () => (window.LockCover && LockCover._lang) ? LockCover._lang() : 'tr';
    function readQ() { try { const q = JSON.parse(localStorage.getItem(QKEY) || 'null'); return q && typeof q === 'object' ? q : null; } catch (e) { return null; } }
    function writeQ(q) { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }

    async function groqKeys() {
        try {
            if (typeof ApiKeyManager === 'undefined') return [];
            if (ApiKeyManager.init) await ApiKeyManager.init('groq');
            return ApiKeyManager.getAll('groq').filter(k => k && String(k).trim());
        } catch (e) { return []; }
    }
    async function checkKey() { keyOk = (await groqKeys()).length > 0; return keyOk; }

    async function askGroq(messages) {
        const keys = await groqKeys();
        if (!keys.length) throw new Error('NOKEY');
        const model = (typeof BerkeAI !== 'undefined' && BerkeAI.providers && BerkeAI.providers.groq && BerkeAI.providers.groq.defaultModel) || 'openai/gpt-oss-20b';
        const body = { model, messages, temperature: 0.9, max_completion_tokens: 700 };
        if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
        let last = null;
        for (const key of keys) {
            const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
            try {
                const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST', signal: ctl.signal,
                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
                    body: JSON.stringify(body)
                });
                clearTimeout(to);
                if (r.status === 401 || r.status === 429) { last = new Error('HTTP ' + r.status); continue; }
                if (!r.ok) throw new Error('HTTP ' + r.status);
                const j = await r.json();
                const txt = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
                if (txt) return String(txt);
                last = new Error('empty');
            } catch (e) { clearTimeout(to); last = e; }
        }
        throw last || new Error('groq');
    }

    async function ensureQuote(force) {
        const lang = curLang(), day = todayStr(), c = readQ();
        if (!force && c && c.date === day && c.lang === lang && c.quote) return true;
        if (!force && Date.now() - failAt < 600000) return false;
        if (qBusy) return qBusy;
        qBusy = (async () => {
            const L = { nm: 'l.lock_cover_edit.english', de: 'German', fr: 'French' }[lang] || 'English';
            const hist = ((c && c.hist) || []).slice(-14);
            const sys = 'You write a "quote of the day" for a lock screen. Reply with ONLY a JSON object: {"quote":"...","author":"..."}. ' +
                'Write the quote in ' + L + '. It must be short (max 140 characters), uplifting or thoughtful, and suitable for all ages. ' +
                'Avoid politics and religion. Prefer a well-known quote or proverb you are CERTAIN about; if the author is not certain or it is a proverb, set author to "' + { nm: 'l.lock_cover_edit.proverb', de: 'Sprichwort', fr: 'Proverbe' }[lang] + '". Never invent an attribution.';
            const usr = 'Date: ' + day + '. Pick something different from these recent ones: ' + (hist.length ? hist.join(' | ') : '(none)');
            const out = await askGroq([{ role: 'system', content: sys }, { role: 'user', content: usr }]);
            let q = null, a = '';
            const m = out.match(/\{[\s\S]*\}/);
            try { const o = JSON.parse(m ? m[0] : out); q = o.quote || o.text; a = o.author || ''; } catch (e) { q = out.replace(/[{}"]/g, '').trim(); }
            q = String(q || '').replace(/\s+/g, ' ').trim();
            if (!q) throw new Error('empty quote');
            if (q.length > 220) q = q.slice(0, 217) + '…';
            writeQ({ date: day, lang, quote: q, author: String(a || '').slice(0, 60), hist: hist.concat([q.slice(0, 60)]).slice(-14) });
            return true;
        })().then(r => { qBusy = null; failAt = 0; return r; }, e => { qBusy = null; failAt = Date.now(); console.warn('[LockCover] günün sözü alınamadı', e && e.message); return false; });
        return qBusy;
    }

    const uid = () => 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e3).toString(36);

    function drawWidget(w) {
        let node = nodeOf(w.id);
        if (!node) {
            node = document.createElement('div');
            node.dataset.lcw = w.id;
            cover.appendChild(node);
        }
        node.className = 'lc-w lc-w-' + w.type + (['count', 'year', 'proverb', 'ai'].includes(w.type) ? ' lc-w-card' : '') + (sel === w.id ? ' lcw-sel' : '');
        const now = (typeof NTPClock !== 'undefined' && NTPClock.now) ? NTPClock.now() : new Date();
        if (w.type === 'text') {
            node.textContent = w.text || tl('l.lock_cover_edit.your_text');
        } else if (w.type === 'count') {
            const target = w.date ? new Date(w.date + 'T00:00:00') : null;
            let days = '—';
            if (target && !isNaN(target)) {
                const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                days = Math.round((target - a) / 86400000);
            }
            const unit = typeof days === 'number' ? (days < 0 ? tl('l.lock_cover_edit.days_ago') : tl('l.lock_cover_edit.days_left')) : tl('l.lock_cover_edit.pick_a_date');
            node.innerHTML = `<span>${esc(w.label || tl('l.lock_cover_edit.countdown'))}</span><b>${typeof days === 'number' ? Math.abs(days) : days}</b><span>${esc(unit)}</span>`;
        } else if (w.type === 'year') {
            const y = now.getFullYear(), start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1);
            const p = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
            node.innerHTML = `<b>${y} · %${p.toFixed(0)}</b><div class="lcy-bar"><i style="width:${p.toFixed(1)}%"></i></div>`;
        } else if (w.type === 'proverb') {
            node.textContent = '“' + proverb(w.idx) + '”';
        } else if (w.type === 'ai') {
            const c = readQ();
            if (c && c.quote) {
                node.removeAttribute('data-empty');
                node.innerHTML = `<div class="lca-tag">${ico('sparkles', 13)}BerkeAI</div><div class="lca-q">“${esc(c.quote)}”</div>${c.author ? `<div class="lca-a">— ${esc(c.author)}</div>` : ''}`;
            } else {
                node.dataset.empty = '1';
                node.innerHTML = `<div class="lca-tag">${ico('sparkles', 13)}BerkeAI</div><div class="lca-q">${esc(tl('l.lock_cover_edit.quote_of_the_day_is_loading'))}</div>`;
            }
        } else if (w.type === 'analog') {
            const h = now.getHours() % 12, m = now.getMinutes();
            const ha = (h + m / 60) * 30, ma = m * 6;
            let ticks = '';
            for (let i = 0; i < 12; i++) ticks += `<line x1="50" y1="6" x2="50" y2="${i % 3 === 0 ? 12 : 9}" transform="rotate(${i * 30} 50 50)" stroke="currentColor" stroke-width="${i % 3 === 0 ? 2.4 : 1.4}" stroke-linecap="round"/>`;
            node.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="rgba(14,40,56,.28)" stroke="currentColor" stroke-opacity=".5" stroke-width="1.5"/>${ticks}
                <line x1="50" y1="50" x2="50" y2="26" transform="rotate(${ha} 50 50)" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
                <line x1="50" y1="50" x2="50" y2="14" transform="rotate(${ma} 50 50)" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
                <circle cx="50" cy="50" r="2.8" fill="currentColor"/></svg>`;
        }
        applyOne(w.id);
    }
    async function addWidget(type) {
        if (type === 'ai') {
            if (cfg.w.some(x => x.type === 'ai')) return;
            if (!(await checkKey())) { notice = tl('l.lock_cover_edit.needs_a_working_groq_api_key_settings_ai'); return render(); }
            notice = tl('l.lock_cover_edit.getting_the_quote'); render();
            const ok = await ensureQuote(true);
            if (!ok) { notice = tl('l.lock_cover_edit.could_not_get_a_quote_check_your_groq_ap'); return render(); }
            notice = '';
        }
        const n = cfg.w.length;
        const w = { id: uid(), type, on: true, dx: 0, dy: ((n % 5) - 2) * 9, s: 1 };
        if (type === 'text') w.text = tl('l.lock_cover_edit.hello');
        if (type === 'count') { w.label = tl('l.lock_cover_edit.big_day'); const d = new Date(Date.now() + 30 * 864e5); w.date = d.toISOString().slice(0, 10); }
        if (type === 'proverb') w.idx = Math.floor(Math.random() * PROVERB_COUNT);
        cfg.w.push(w);
        save(); drawWidget(w); select(w.id);
    }
    function removeWidget(id) {
        cfg.w = cfg.w.filter(x => x.id !== id);
        const n = nodeOf(id); if (n) n.remove();
        if (sel === id) sel = null;
        save(); render();
    }

    function nameOf(id) {
        const d = defOf(id);
        if (d) return tl(d.nm);
        const w = wOf(id); const ty = w && TYPES.find(x => x.t === w.type);
        return ty ? tl(ty.nm) : id;
    }
    function render() {
        if (!panel) return;
        const rows = [];
        BUILTIN.forEach(b => rows.push({ id: b.k, builtin: true }));
        cfg.w.forEach(w => rows.push({ id: w.id, builtin: false }));
        let html = `<h4><span>${esc(tl('l.lock_cover_edit.customize_lock_screen'))}</span><button class="lce-iconbtn" data-act="close" title="${esc(tl('l.lock_cover_edit.close'))}">${ico('x')}</button></h4>
            <p class="lce-sub">${esc(tl('l.lock_cover_edit.drag_items_on_screen_to_move_them_pick_o'))}</p>
            <div class="lce-sec">${esc(tl('l.lock_cover_edit.items'))}</div>`;
        rows.forEach(r => {
            const st = stateOf(r.id) || {}; const off = st.on === false;
            html += `<div class="lce-row${sel === r.id ? ' sel' : ''}${off ? ' off' : ''}" data-id="${esc(r.id)}">
                <span class="lce-name">${esc(nameOf(r.id))}</span>
                <button class="lce-iconbtn" data-act="vis" data-id="${esc(r.id)}" title="${esc(off ? tl('l.lock_cover_edit.show') : tl('l.lock_cover_edit.hide'))}">${ico(off ? 'eyeOff' : 'eye')}</button>
                ${r.builtin ? '' : `<button class="lce-iconbtn" data-act="del" data-id="${esc(r.id)}" title="${esc(tl('l.lock_cover_edit.delete'))}">${ico('trash')}</button>`}
            </div>`;
            if (sel === r.id && stateOf(sel)) html += controls(sel);
        });
        html += `<div class="lce-sec">${esc(tl('l.lock_cover_edit.add_widget'))}</div><div class="lce-grid">` +
            TYPES.map(t => {
                const dis = (t.needsKey && keyOk === false) || (t.t === 'ai' && cfg.w.some(x => x.type === 'ai'));
                return `<button class="lce-btn" data-act="add" data-type="${t.t}"${dis ? ' disabled' : ''}${t.needsKey && keyOk === false ? ` title="${esc(tl('l.lock_cover_edit.needs_a_working_groq_api_key_settings_ai_tip'))}"` : ''} style="${t.t === 'ai' ? 'grid-column:1/3' : ''}">${ico(t.ic, 16)}${esc(tl(t.nm))}</button>`;
            }).join('') + `</div>${notice ? `<div class="lce-msg">${esc(notice)}</div>` : (keyOk === false ? `<div class="lce-msg">${esc(tl('l.lock_cover_edit.needs_a_working_groq_api_key_settings_ai'))}</div>` : '')}
            <div class="lce-foot"><button class="lce-btn" data-act="resetall">${ico('reset', 16)}${esc(tl('l.lock_cover_edit.reset_all'))}</button></div>`;
        panel.innerHTML = html;
    }
    function controls(id) {
        const st = stateOf(id), d = defOf(id);
        const type = d ? null : st.type;
        const hasWeight = d ? d.weight : (type === 'text' || type === 'proverb' || type === 'count' || type === 'year');
        const sc = Math.round((+st.s || 1) * 100);
        let h = `<div class="lce-ctl" data-ctl="${esc(id)}">`;
        if (id === 'time' && window.LockClock) {
            const c = LockClock.config();
            const chip = (attr, value, label, active) => `<button type="button" ${attr}="${esc(value)}" class="lce-btn" style="border-color:${active ? '#00c8f5' : 'rgba(255,255,255,.2)'};background:${active ? 'rgba(0,190,240,.25)' : 'rgba(255,255,255,.1)'}">${esc(label)}</button>`;
            h += `<div style="font-weight:700;font-size:12px">Saat tasarımı</div><div class="lce-grid">${Object.keys({ 'Kızıl':1,'Cam':1,'Dev ikili':1,'Sis':1,'Zarif':1,'Neon':1,'Tüy':1,'Retro':1,'Gün batımı':1 }).map(n => chip('data-clock-preset', n, n, false)).join('')}</div>`;
            h += `<div style="font-size:11px;opacity:.7;margin-top:4px">Yazı tipi</div><div class="lce-grid">${Object.entries({anton:'Kule',black:'Kalın',thin:'İnce',round:'Yuvarlak',serif:'Klasik',geo:'Geometrik'}).map(([k,n]) => chip('data-clock-font', k, n, c.font === k)).join('')}</div>`;
            h += `<div style="font-size:11px;opacity:.7;margin-top:4px">Görünüm</div><div class="lce-grid">${Object.entries({solid:'Dolu',glass:'Cam',outline:'Kontur',neon:'Neon',duo:'Gölge çizgi',dots:'Noktalı',stripes:'Şeritli',deep:'3B'}).map(([k,n]) => chip('data-clock-look', k, n, c.look === k)).join('')}</div>`;
            h += `<div class="lce-grid">${chip('data-clock-layout','row','Yan yana',c.layout==='row')}${chip('data-clock-layout','stack','Alt alta',c.layout==='stack')}</div>`;
            const cr = (k, label, min, max) => `<div class="lce-field"><label>${label}</label><input type="range" data-clock-field="${k}" min="${min}" max="${max}" value="${c[k]}"><span class="lce-val">${c[k]}</span></div>`;
            h += `<div class="lce-field"><label>Üst renk</label><input type="color" data-clock-field="c1" value="${esc(c.c1)}"><span></span></div><div class="lce-field"><label>Alt renk</label><input type="color" data-clock-field="c2" value="${esc(c.c2)}"><span></span></div>`;
            h += cr('w','Genişlik',60,240)+cr('h','Yükseklik',90,460)+cr('t','Kalınlık',-8,24)+cr('gap','Rakam aralığı',2,60)+cr('o1','Üst opaklık',0,100)+cr('o2','Alt opaklık',0,100)+cr('bg','Arka plan bulanıklığı',0,40);
            h += `<button class="lce-btn" type="button" data-clock-reset="1">${ico('reset',16)} Saat ayarlarını sıfırla</button><div style="font-size:11px;opacity:.65">Bu ayarlar kilit ekranına ve giriş ekranındaki saate birlikte uygulanır.</div>`;
        }
        if (type === 'text') h += `<div class="lce-field"><label>${esc(tl('l.lock_cover_edit.text'))}</label><input type="text" data-f="text" value="${esc(st.text || '')}" maxlength="120"></div>`;
        if (type === 'count') h += `<div class="lce-field"><label>${esc(tl('l.lock_cover_edit.label'))}</label><input type="text" data-f="label" value="${esc(st.label || '')}" maxlength="40"></div>
            <div class="lce-field"><label>${esc(tl('l.lock_cover_edit.date'))}</label><input type="date" data-f="date" value="${esc(st.date || '')}"></div>`;
        if (type === 'proverb') h += `<div class="lce-field"><label></label><button class="lce-btn" data-act="shuffle" style="grid-column:2/4">${ico('reset', 16)}${esc(tl('l.lock_cover_edit.another_proverb'))}</button></div>`;
        if (id !== 'time') {
            h += `<div class="lce-field"><label>${esc(tl('l.lock_cover_edit.colour'))}</label><input type="color" data-f="color" value="${esc(st.color || '#ffffff')}"><button class="lce-iconbtn" data-act="colorreset" title="${esc(tl('l.lock_cover_edit.default_colour'))}">${ico('reset', 15)}</button></div>
                <div class="lce-field"><label>${esc(tl('l.lock_cover_edit.size'))}</label><input type="range" data-f="s" min="40" max="300" step="5" value="${sc}"><span class="lce-val">${sc}%</span></div>`;
            if (hasWeight) h += `<div class="lce-field"><label>${esc(tl('l.lock_cover_edit.weight'))}</label><input type="range" data-f="w" min="300" max="900" step="100" value="${st.w || 600}"><span class="lce-val">${st.w || 600}</span></div>`;
        }
        h += `<button class="lce-btn" data-act="pos">${ico('reset', 16)}${esc(tl('l.lock_cover_edit.reset_position'))}</button></div>`;
        return h;
    }

    function select(id) {
        sel = id; if (id) lastSel = id;
        cover && cover.querySelectorAll('[data-lcw]').forEach(n => n.classList.toggle('lcw-sel', n.dataset.lcw === id));
        render();
    }

    function onPanelClick(e) {
        const clockBtn = e.target.closest('[data-clock-preset], [data-clock-font], [data-clock-look], [data-clock-layout], [data-clock-reset]');
        if (clockBtn && window.LockClock) {
            e.stopPropagation();
            if (clockBtn.dataset.clockPreset) LockClock.preset(clockBtn.dataset.clockPreset);
            else if (clockBtn.dataset.clockFont) LockClock.update({ font: clockBtn.dataset.clockFont });
            else if (clockBtn.dataset.clockLook) LockClock.update({ look: clockBtn.dataset.clockLook });
            else if (clockBtn.dataset.clockLayout) LockClock.update({ layout: clockBtn.dataset.clockLayout });
            else if (clockBtn.dataset.clockReset) LockClock.update({ font:'anton',look:'solid',layout:'row',c1:'#ff8f7a',c2:'#c8141f',w:118,h:300,t:0,gap:12,o1:100,o2:92,b1:0,b2:0,bg:10 });
            render(); return;
        }
        const a = e.target.closest('[data-act]');
        if (a) {
            e.stopPropagation();
            const act = a.dataset.act, id = a.dataset.id;
            if (act === 'close') return closePanel();
            if (act === 'vis') { const st = stateOf(id); st.on = st.on === false ? true : false; save(); applyOne(id); render(); return; }
            if (act === 'del') return removeWidget(id);
            if (act === 'add') return addWidget(a.dataset.type);
            if (act === 'resetall') { cfg = { el: {}, w: [] }; save(); cover.querySelectorAll('.lc-w').forEach(n => n.remove()); sel = null; applyAll(); render(); return; }
            if (act === 'pos') { const st = stateOf(sel); st.dx = 0; st.dy = 0; save(); applyOne(sel); return; }
            if (act === 'colorreset') { const st = stateOf(sel); delete st.color; save(); applyOne(sel); render(); return; }
            if (act === 'shuffle') { const w = wOf(sel); w.idx = ((w.idx || 0) + 1 + Math.floor(Math.random() * 5)) % PROVERB_COUNT; save(); drawWidget(w); return; }
        }
        const row = e.target.closest('.lce-row');
        if (row && !e.target.closest('button')) select(row.dataset.id);
    }
    function onPanelInput(e) {
        const cf = e.target.dataset && e.target.dataset.clockField;
        if (cf && sel === 'time' && window.LockClock) {
            const v = e.target.type === 'range' ? +e.target.value : e.target.value;
            LockClock.update({ [cf]: v });
            const val = e.target.parentNode.querySelector('.lce-val'); if (val) val.textContent = e.target.value;
            return;
        }
        const f = e.target.dataset && e.target.dataset.f;
        if (!f || !sel) return;
        const st = stateOf(sel), v = e.target.value;
        if (f === 'color') st.color = v;
        else if (f === 's') { st.s = (+v) / 100; const l = e.target.parentNode.querySelector('.lce-val'); if (l) l.textContent = v + '%'; }
        else if (f === 'w') { st.w = +v; const l = e.target.parentNode.querySelector('.lce-val'); if (l) l.textContent = v; }
        else st[f] = v;
        save();
        if (defOf(sel)) applyOne(sel); else drawWidget(st);
    }

    function onDown(e) {
        if (!cover || !cover.classList.contains('lc-editing')) return;
        if (e.target.closest('.lc-edit-panel, .lc-edit-btn')) return;
        const node = e.target.closest('[data-lcw]');
        if (!node) return;
        if (e.button != null && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        const id = node.dataset.lcw, st = stateOf(id);
        if (!st) return;
        if (sel !== id) select(id);
        drag = { id, x: e.clientX, y: e.clientY, dx: +st.dx || 0, dy: +st.dy || 0, moved: false };
        try { node.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function onMove(e) {
        if (!drag) return;
        const st = stateOf(drag.id);
        const ddx = (e.clientX - drag.x) / window.innerWidth * 100, ddy = (e.clientY - drag.y) / window.innerHeight * 100;
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
        st.dx = Math.round((drag.dx + ddx) * 10) / 10; st.dy = Math.round((drag.dy + ddy) * 10) / 10;
        applyOne(drag.id);
    }
    function onUp() { if (drag) { save(); drag = null; } }

    function openPanel() {
        if (!cover || panel) return;
        LockCover.editing = true;
        cover.classList.add('lc-editing');
        panel = document.createElement('div');
        panel.className = 'lc-edit-panel';
        ['click', 'wheel', 'touchstart', 'touchend', 'keydown', 'pointerdown', 'mousedown'].forEach(ev => panel.addEventListener(ev, e => e.stopPropagation(), ev === 'wheel' || ev.startsWith('touch') ? { passive: true } : false));
        panel.addEventListener('click', onPanelClick);
        panel.addEventListener('input', onPanelInput);
        cover.appendChild(panel);
        btn.classList.add('on');
        if (!sel) sel = lastSel;
        notice = '';
        select(sel);
        checkKey().then(() => { if (panel) render(); });
    }
    function closePanel() {
        if (!panel) return;
        panel.remove(); panel = null;
        if (cover) cover.classList.remove('lc-editing');
        if (btn) btn.classList.remove('on');
        if (window.LockCover) LockCover.editing = false;
        sel = null;
        cover && cover.querySelectorAll('[data-lcw]').forEach(n => n.classList.remove('lcw-sel'));
    }
    function onKeyEsc(e) { if (e.key === 'Escape' && panel) { e.preventDefault(); e.stopPropagation(); closePanel(); } }

    const API = {
        attach: function (coverEl) {
            cover = coverEl; panel = null; sel = null; drag = null;
            LockCover.editing = false;
            BUILTIN.forEach(b => { const n = cover.querySelector(b.sel); if (n) n.dataset.lcw = b.k; });
            btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lc-edit-btn';
            btn.title = tl('l.lock_cover_edit.customize_lock_screen');
            btn.setAttribute('aria-label', btn.title);
            btn.innerHTML = ico('adjust', 22);
            btn.addEventListener('click', e => { e.stopPropagation(); panel ? closePanel() : openPanel(); });
            ['wheel', 'touchstart', 'touchend', 'mousedown', 'pointerdown'].forEach(ev => btn.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
            cover.appendChild(btn);
            cfg = load();
            cfg.w.forEach(drawWidget);
            applyAll();
            if (cfg.w.some(x => x.type === 'ai')) ensureQuote(false).then(() => { if (cover) cfg.w.filter(x => x.type === 'ai').forEach(drawWidget); });
            cover.addEventListener('pointerdown', onDown, true);
            cover.addEventListener('pointermove', onMove);
            cover.addEventListener('pointerup', onUp);
            cover.addEventListener('pointercancel', onUp);
            document.addEventListener('keydown', onKeyEsc, true);
            clearInterval(ticker);
            ticker = setInterval(() => {
                if (!cover || !document.body.contains(cover)) { clearInterval(ticker); document.removeEventListener('keydown', onKeyEsc, true); return; }
                cfg.w.forEach(w => { if (w.type === 'analog' || w.type === 'count' || w.type === 'year') drawWidget(w); if (w.type === 'ai') ensureQuote(false).then(() => { if (cover) drawWidget(w); }); });
            }, 20000);
        },
        onCoverClick: function (e) {
            if (!e || e.type !== 'click') return;
            if (e.target.closest && e.target.closest('.lc-edit-panel, .lc-edit-btn, [data-lcw]')) return;
            closePanel();
        }
    };
    window.LockCoverEdit = API;
})();
