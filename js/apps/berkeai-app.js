(function () {
    'use strict';

    const T = (k, v) => (typeof t === 'function' ? t(k, k, v) : k);
    const LANG = () => (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
    const LANG_NAMES = { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français' };
    const SPEECH_LANG = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
    const ACCENTS = ['#00D4FF', '#8c7bff', '#4CD97B', '#ff9f43', '#ff6b9d', '#f5d547'];
    const THINK_LEVELS = ['none', 'low', 'medium', 'high', 'xhigh', 'max'];
    const MAX_ATT = 8 * 1024 * 1024;
    const TEXT_CLIP = 8000;

    const IC = {
        menu: '<svg viewBox="0 0 24 24"><path d="M4 9h16"/><path d="M4 15h11"/></svg>',
        edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
        plus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
        send: '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
        stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
        mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>',
        copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
        redo: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
        speak: '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
        trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
        gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
        search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
        close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
        back: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
        up: '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
        down: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
        voice: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>'
    };

    function h(tag, a, kids) {
        const e = document.createElement(tag);
        if (a) {
            for (const k in a) {
                const v = a[k];
                if (v == null || v === false) continue;
                if (k === 'class') e.className = v;
                else if (k === 'text') e.textContent = v;
                else if (k === 'html') e.innerHTML = v;
                else if (k === 'style' && typeof v === 'string') e.style.cssText = v;
                else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
                else if (k in e) { try { e[k] = v; } catch (er) { e.setAttribute(k, v); } }
                else e.setAttribute(k, v === true ? '' : v);
            }
        }
        (kids || []).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }
    const ic = (name, cls) => h('span', { class: cls || 'ic', html: IC[name] || '' });
    const fmtNum = (n) => (Number(n) || 0).toLocaleString(LANG() === 'tr' ? 'tr-TR' : LANG() === 'de' ? 'de-DE' : LANG() === 'fr' ? 'fr-FR' : 'en-US');
    const uid = () => 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    function toast(msg) { try { if (typeof showNotification === 'function') showNotification('🧠 BerkeAI', msg, '🧠'); } catch (e) {} }
    function hexToRgba(hex, a) {
        const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(0,212,255,' + a + ')';
        const n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }

    const CFG_KEY = 'berkeai_cfg';
    const DEFAULTS = {
        provider: '', models: {}, think: 'medium', style: 55, maxTokens: 2048, memory: 20,
        efficiency: false, chatBudget: 0,
        name: '', about: '', instr: '', tone: 'default', replyLang: 'auto',
        theme: 'auto', accent: ACCENTS[0], font: 'm', density: 'cozy',
        enterSend: true, stream: true, showTime: false, anim: true, tts: false, suggest: true, showReasoning: true,
        saveHistory: true
    };
    let cfg = Object.assign({}, DEFAULTS);
    function loadCfg() {
        let v = null;
        try { v = (window.LiteStore ? LiteStore.get(CFG_KEY, null) : JSON.parse(localStorage.getItem(CFG_KEY) || 'null')); } catch (e) {}
        cfg = Object.assign({}, DEFAULTS, (v && typeof v === 'object') ? v : {});
        if (!cfg.models || typeof cfg.models !== 'object') cfg.models = {};
        if (!THINK_LEVELS.includes(cfg.think)) cfg.think = 'medium';
        cfg.style = clamp(Number(cfg.style) || 0, 0, 100);
        cfg.maxTokens = clamp(Number(cfg.maxTokens) || 2048, 128, 32768);
        cfg.memory = clamp(Number(cfg.memory) || 20, 2, 60);
        cfg.chatBudget = Math.max(0, Number(cfg.chatBudget) || 0);
    }
    function saveCfg() {
        try { if (window.LiteStore) LiteStore.set(CFG_KEY, cfg); else localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
    }

    function providers() { return (typeof BerkeAI !== 'undefined' && BerkeAI.providers) ? BerkeAI.providers : {}; }
    function curProvider() {
        const P = providers();
        if (cfg.provider && P[cfg.provider]) return cfg.provider;
        return (P[BerkeAI.provider] ? BerkeAI.provider : Object.keys(P)[0]) || 'groq';
    }
    function modelList(p) {
        const P = providers();
        if (p === 'openrouter' && typeof BerkeAI.loadOpenRouterModels === 'function') { try { BerkeAI.loadOpenRouterModels(); } catch (e) {} }
        if ((p === 'groq' || p === 'gemini') && typeof BerkeAI.loadScannedModels === 'function') { try { BerkeAI.loadScannedModels(p); } catch (e) {} }
        return (P[p] && P[p].models) || [];
    }
    function curModel() {
        const p = curProvider(), list = modelList(p);
        const saved = cfg.models[p];
        if (saved && list.some(m => m.id === saved)) return saved;
        if (p === BerkeAI.provider && list.some(m => m.id === BerkeAI.model)) return BerkeAI.model;
        const def = providers()[p] && providers()[p].defaultModel;
        return (list.some(m => m.id === def) ? def : (list[0] && list[0].id)) || def || '';
    }
    function modelInfo() { const m = modelList(curProvider()).find(x => x.id === curModel()); return m || { id: curModel(), label: curModel(), vision: false }; }
    function modelLabel(id, p) { const m = modelList(p || curProvider()).find(x => x.id === id); return (m && m.label) || id; }
    function ctxLimit() {
        const m = modelInfo();
        const c = Number(m.ctx || m.context_length);
        if (c) return c;
        return { gemini: 1000000, groq: 131072, openrouter: 128000 }[curProvider()] || 32000;
    }
    const temperature = () => Math.round((0.1 + 1.1 * cfg.style / 100) * 100) / 100;
    const topP = () => Math.round((0.7 + 0.3 * cfg.style / 100) * 100) / 100;
    function modelSizeB() {
        const id = (curModel() + ' ' + modelLabel(curModel())).toLowerCase();
        const m = /(\d+(?:\.\d+)?)\s*b(?![a-z])/.exec(id);
        return m ? parseFloat(m[1]) : 0;
    }
    function levelCap() {
        const id = curModel().toLowerCase(), sz = modelSizeB();
        if (sz && sz <= 10) return 'medium';
        if (sz && sz <= 40) return 'high';
        if (/lite|mini|nano|tiny|small|instant/.test(id)) return 'high';
        return 'max';
    }
    function effLevel() {
        const cap = THINK_LEVELS.indexOf(levelCap()), want = THINK_LEVELS.indexOf(cfg.think);
        return THINK_LEVELS[Math.min(cap, want)];
    }
    const reasonBudget = () => (BerkeAI.reasoningBudget ? BerkeAI.reasoningBudget(effLevel()) : 0);

    const DB_KEY = 'berkeai_chats';
    let chats = [];
    const Store = {
        timer: null,
        async load() {
            let v = null;
            try { v = window.LiteDB ? await LiteDB.get(DB_KEY, []) : JSON.parse(localStorage.getItem(DB_KEY) || '[]'); } catch (e) {}
            chats = Array.isArray(v) ? v.filter(c => c && c.id && Array.isArray(c.messages)) : [];
            chats.forEach(c => { c.tokens = c.tokens || { prompt: 0, completion: 0, total: 0, requests: 0 }; });
        },
        persist(now) {
            clearTimeout(this.timer);
            const run = async () => {
                const out = chats.filter(c => !c.temp && c.messages.some(m => !m.eph)).slice(0, 200).map(c => ({
                    id: c.id, title: c.title, created: c.created, updated: c.updated, pinned: !!c.pinned, tokens: c.tokens,
                    messages: c.messages.filter(m => !m.eph).slice(-400).map(m => {
                        const o = Object.assign({}, m); delete o._att; delete o._el; return o;
                    })
                }));
                try { if (window.LiteDB) await LiteDB.set(DB_KEY, out); else localStorage.setItem(DB_KEY, JSON.stringify(out)); } catch (e) {}
            };
            if (now) return run();
            this.timer = setTimeout(run, 500);
        }
    };

    const renderMarkdown = (src, host) => { host.classList.add('aimd'); AIMarkdown.render(src, host); };
    const highlight = (root, term) => AIMarkdown.highlight(root, term);
    const copyText = (txt) => AIMarkdown.copyText(txt);

    const S = {
        mounted: false, win: null, root: null, el: {}, chat: null, busy: false, stick: true, query: '',
        marks: [], markIdx: 0, att: null, rec: null, untrackMic: null, popClose: null, docHandlers: [],
        settingsOpen: false, tab: 'model', session: { prompt: 0, completion: 0, requests: 0 }, speaking: false,
        refreshStats: null, run: null
    };

    function newChatObj() {
        return { id: uid(), title: '', created: Date.now(), updated: Date.now(), pinned: false, temp: !cfg.saveHistory, tokens: { prompt: 0, completion: 0, total: 0, requests: 0 }, messages: [] };
    }
    function chatTitle(c) { return c.title || T('bai.untitled'); }

    function applyLook() {
        const r = S.root; if (!r) return;
        let th = cfg.theme;
        if (th === 'auto') { th = (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.theme === 'BerkeLight') ? 'light' : 'dark'; }
        r.dataset.theme = th;
        r.dataset.font = cfg.font;
        r.dataset.dens = cfg.density;
        r.dataset.anim = cfg.anim ? 'on' : 'off';
        r.style.setProperty('--bai-accent', cfg.accent);
        r.style.setProperty('--bai-accent-soft', hexToRgba(cfg.accent, 0.16));
    }

    function build(body) {
        const E = S.el;
        E.menuBtn = h('button', { class: 'bai-ibtn', type: 'button', title: T('bai.menu'), html: IC.menu, onclick: () => toggleSide(true) });
        E.modelChip = h('button', { class: 'bai-model-chip', type: 'button', onclick: (e) => { e.stopPropagation(); openModelPop(); } });
        E.findNav = h('div', { class: 'bai-findnav', hidden: true }, [
            h('button', { type: 'button', html: IC.up, title: '↑', onclick: () => stepMark(-1) }),
            (E.findCount = h('span')),
            h('button', { type: 'button', html: IC.down, title: '↓', onclick: () => stepMark(1) })
        ]);
        E.newBtn = h('button', { class: 'bai-ibtn', type: 'button', title: T('bai.new_chat'), html: IC.edit, onclick: () => newChat(true) });
        E.voiceBtn = h('button', { class: 'bai-ibtn bai-voice-btn', type: 'button', title: (window.BerkeAIVoice ? BerkeAIVoice.label() : 'Voice'), html: IC.voice, onclick: () => openVoice() });
        const top = h('div', { class: 'bai-top' }, [E.menuBtn, h('div', { class: 'bai-top-mid' }, [E.modelChip]), E.findNav, E.newBtn, E.voiceBtn]);

        E.stream = h('div', { class: 'bai-stream' });
        E.col = h('div', { class: 'bai-col' });
        E.stream.append(E.col);
        E.stream.addEventListener('scroll', () => { S.stick = (E.stream.scrollHeight - E.stream.scrollTop - E.stream.clientHeight) < 90; });

        E.ta = h('textarea', { rows: 1, placeholder: T('bai.composer_ph'), spellcheck: false });
        E.ta.addEventListener('input', () => { autosize(); updateSend(); });
        E.ta.addEventListener('keydown', onKey);
        E.ta.addEventListener('paste', onPaste);
        E.atts = h('div', { class: 'bai-atts', hidden: true });
        E.micBtn = h('button', { class: 'bai-pill bai-mic', type: 'button', title: T('bai.mic'), onclick: toggleMic }, [ic('mic'), h('span', { class: 'lb', text: '' })]);
        E.micBtn.querySelector('.ic').style.cssText = 'display:inline-flex;width:16px;height:16px;';
        E.micBtn.querySelector('svg').style.cssText = 'width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;';
        E.micBtn.querySelector('.lb').remove();
        E.thinkBtn = h('button', { class: 'bai-pill', type: 'button', onclick: (e) => { e.stopPropagation(); openThinkPop(); } });
        E.effBtn = h('button', { class: 'bai-pill', type: 'button', onclick: toggleEfficiency });
        E.plusBtn = h('button', { class: 'bai-ibtn', type: 'button', title: T('bai.plus'), html: IC.plus, onclick: (e) => { e.stopPropagation(); openPlusPop(); } });
        E.sendBtn = h('button', { class: 'bai-send', type: 'button', title: T('bai.send'), html: IC.send, onclick: onSendClick });
        E.fileImg = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => onPickFile(E.fileImg) });
        E.fileAny = h('input', { type: 'file', accept: '.txt,.md,.js,.ts,.jsx,.tsx,.css,.html,.json,.csv,.py,.log,.xml,.yml,.yaml,.java,.c,.cpp,.cs,.go,.rs,.sh,.sql,.ini,.cfg,.bat,.php,.rb,.kt,.swift,.vue,.svg,text/*', hidden: true, onchange: () => onPickFile(E.fileAny) });
        E.comp = h('div', { class: 'bai-comp' }, [
            E.atts, E.ta,
            h('div', { class: 'bai-comp-row' }, [E.micBtn, E.thinkBtn, E.effBtn, h('span', { class: 'sp' }), E.plusBtn, E.sendBtn]),
            E.fileImg, E.fileAny
        ]);
        ['dragenter', 'dragover'].forEach(ev => E.comp.addEventListener(ev, (e) => { e.preventDefault(); E.comp.classList.add('drag'); }));
        ['dragleave', 'drop'].forEach(ev => E.comp.addEventListener(ev, (e) => { e.preventDefault(); E.comp.classList.remove('drag'); }));
        E.comp.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) readAttachment(f); });
        E.disc = h('div', { class: 'bai-disclaimer', text: T('bai.disclaimer') });
        E.compWrap = h('div', { class: 'bai-comp-wrap' }, [E.disc, E.comp]);

        E.main = h('div', { class: 'bai-main' }, [top, E.stream, E.compWrap]);

        E.scrim = h('div', { class: 'bai-scrim', onclick: () => toggleSide(false) });
        E.search = h('input', { type: 'text', placeholder: T('bai.search_ph'), spellcheck: false });
        E.search.addEventListener('input', () => { S.query = E.search.value.trim(); renderHistory(); applyQueryToChat(); });
        E.hist = h('div', { class: 'bai-hist' });
        E.side = h('div', { class: 'bai-side' }, [
            h('div', { class: 'bai-side-h' }, [
                h('div', { class: 'bai-brand' }, [h('span', { class: 'lg', text: '🧠' }), h('span', { text: T('bai.title') })]),
                h('button', { class: 'bai-ibtn', type: 'button', html: IC.close, title: T('bai.close'), onclick: () => toggleSide(false) })
            ]),
            h('button', { class: 'bai-side-new', type: 'button', onclick: () => newChat(true) }, [h('span', { html: IC.edit, style: 'display:inline-flex;width:17px;height:17px;' }), h('span', { text: T('bai.new_chat') })]),
            h('div', { class: 'bai-search' }, [h('span', { html: IC.search }), E.search]),
            E.hist,
            h('div', { class: 'bai-side-f' }, [
                h('button', { class: 'bai-set-btn', type: 'button', onclick: () => openSettings() }, [h('span', { html: IC.gear, style: 'display:inline-flex;' }), h('span', { text: T('bai.settings') })])
            ])
        ]);
        E.side.querySelectorAll('.bai-side-new svg, .bai-set-btn svg').forEach(s => { s.style.cssText = 'width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;'; });

        S.root = h('div', { class: 'bai' }, [E.main, E.scrim, E.side]);
        body.append(S.root);
        applyLook();
    }

    function toggleSide(open) {
        S.el.side.classList.toggle('open', !!open);
        S.el.scrim.classList.toggle('show', !!open);
        if (open) { renderHistory(); setTimeout(() => { try { S.el.search.focus(); } catch (e) {} }, 60); }
        closePop();
    }

    function dayBucket(ts) {
        const d = new Date(ts), now = new Date();
        const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
        const diff = Math.round((start(now) - start(d)) / 86400000);
        if (diff <= 0) return 'today';
        if (diff === 1) return 'yesterday';
        if (diff < 7) return 'week';
        return 'older';
    }
    function msgText(m) { return (m.text || '') + ' ' + (m.api || ''); }

    function renderHistory() {
        const box = S.el.hist; if (!box) return;
        box.textContent = '';
        const q = S.query.toLowerCase();
        let list = chats.filter(c => c.messages.some(m => !m.eph));
        list.sort((a, b) => b.updated - a.updated);
        const hits = {};
        if (q) {
            list = list.filter(c => {
                if (chatTitle(c).toLowerCase().includes(q)) { hits[c.id] = { n: 0, snip: '' }; }
                let n = 0, snip = '';
                c.messages.forEach(m => {
                    const low = (m.text || '').toLowerCase(); const ix = low.indexOf(q);
                    if (ix >= 0) { n++; if (!snip) snip = (m.text || '').slice(Math.max(0, ix - 20), ix + 50).replace(/\s+/g, ' '); }
                });
                if (n) hits[c.id] = { n, snip };
                return !!hits[c.id];
            });
        }
        if (!list.length) { box.append(h('div', { class: 'bai-empty-h', text: q ? T('bai.no_results') : T('bai.no_chats') })); return; }

        const groups = [];
        const pinned = list.filter(c => c.pinned);
        if (pinned.length) groups.push(['pinned', pinned]);
        ['today', 'yesterday', 'week', 'older'].forEach(b => {
            const g = list.filter(c => !c.pinned && dayBucket(c.updated) === b);
            if (g.length) groups.push([b, g]);
        });
        groups.forEach(([key, items]) => {
            box.append(h('div', { class: 'grp', text: T('bai.' + key) }));
            items.forEach(c => {
                const hit = hits[c.id];
                const row = h('div', { class: 'bai-hi' + (S.chat && S.chat.id === c.id ? ' cur' : '') }, [
                    c.pinned ? h('span', { class: 'pn', text: '📌' }) : null,
                    h('button', { class: 'tt', type: 'button', onclick: () => { openChat(c.id); toggleSide(false); } }, [
                        h('b', { text: chatTitle(c) }),
                        hit && hit.snip ? h('small', { text: '…' + hit.snip + '…' }) : (hit && hit.n ? h('small', { text: T('bai.matches', { n: hit.n }) }) : null)
                    ]),
                    h('button', { class: 'mn', type: 'button', text: '⋯', onclick: (e) => { e.stopPropagation(); openChatMenu(c, e.currentTarget); } })
                ]);
                box.append(row);
            });
        });
    }

    function openChatMenu(c, anchor) {
        popup(anchor, [
            { ic: '✏️', label: T('bai.rename'), run: async () => {
                const v = (window.LiteUI && LiteUI.ask) ? await LiteUI.ask({ title: T('bai.rename'), input: chatTitle(c), placeholder: T('bai.rename_prompt') }) : prompt(T('bai.rename_prompt'), chatTitle(c));
                if (v) { c.title = String(v).trim().slice(0, 80); c.updated = Date.now(); Store.persist(); renderHistory(); renderModelChip(); }
            } },
            { ic: '📌', label: c.pinned ? T('bai.unpin') : T('bai.pin'), run: () => { c.pinned = !c.pinned; Store.persist(); renderHistory(); } },
            { ic: '⬇️', label: T('bai.export_chat'), run: () => exportChatMd(c) },
            { sep: true },
            { ic: '🗑️', label: T('bai.delete'), run: async () => {
                const ok = (window.LiteUI && LiteUI.ask) ? await LiteUI.ask({ title: T('bai.delete'), message: T('bai.delete_chat_confirm'), okLabel: T('bai.delete') }) : confirm(T('bai.delete_chat_confirm'));
                if (ok) deleteChat(c.id);
            } }
        ], { right: true });
    }

    function deleteChat(id) {
        const i = chats.findIndex(c => c.id === id); if (i < 0) return;
        chats.splice(i, 1);
        Store.persist();
        if (S.chat && S.chat.id === id) newChat(false);
        renderHistory();
    }

    function download(name, text, mime) {
        try {
            const url = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' }));
            const a = h('a', { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { toast(String(e && e.message || e)); }
    }
    function exportChatMd(c) {
        const out = ['# ' + chatTitle(c), ''];
        c.messages.filter(m => !m.eph).forEach(m => {
            out.push('**' + (m.role === 'user' ? T('bai.you') : 'BerkeAI') + '**' + (m.ts ? ' — ' + new Date(m.ts).toLocaleString() : ''), '', m.text || '', '');
        });
        download((chatTitle(c).replace(/[^\w\-]+/g, '_').slice(0, 40) || 'berkeai') + '.md', out.join('\n'), 'text/markdown');
    }

    function closePop() {
        if (S.pop) { S.pop.remove(); S.pop = null; }
    }
    function popup(anchor, items, opts) {
        closePop(); opts = opts || {};
        const pop = h('div', { class: 'bai-pop' }, items.map(it => {
            if (it.sep) return h('div', { class: 'sep' });
            if (it.hd) return h('div', { class: 'hd', text: it.hd });
            return h('button', { class: 'it' + (it.sel ? ' sel' : ''), type: 'button', onclick: (e) => { e.stopPropagation(); closePop(); if (it.run) it.run(); } }, [
                h('span', { class: 'ic', text: it.ic || '' }),
                h('span', { class: 'tt' }, [h('b', { text: it.label }), it.sub ? h('small', { text: it.sub }) : null]),
                h('span', { class: 'ck', text: it.sel ? '✓' : '' })
            ]);
        }));
        S.root.append(pop);
        const rr = S.root.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
        pop.style.visibility = 'hidden';
        const pw = pop.offsetWidth, ph = pop.offsetHeight;
        let left = opts.center ? ar.left - rr.left + ar.width / 2 - pw / 2 : (opts.right ? ar.right - rr.left - pw : ar.left - rr.left);
        left = clamp(left, 8, Math.max(8, rr.width - pw - 8));
        let top = opts.up ? ar.top - rr.top - ph - 8 : ar.bottom - rr.top + 6;
        if (top < 8) top = ar.bottom - rr.top + 6;
        if (top + ph > rr.height - 8) top = Math.max(8, ar.top - rr.top - ph - 8);
        pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.visibility = '';
        pop.style.maxHeight = (rr.height - 16) + 'px'; pop.style.overflowY = 'auto';
        S.pop = pop;
        return pop;
    }

    function openThinkPop() {
        popup(S.el.thinkBtn, [{ hd: T('bai.r_think') }].concat(THINK_LEVELS.map(l => ({
            ic: { none: '⚡', low: '🌱', medium: '🧠', high: '🔥', xhigh: '🚀', max: '🌌' }[l],
            label: T('bai.lvl_' + l), sub: T('bai.lvl_' + l + '_d') + (THINK_LEVELS.indexOf(l) > THINK_LEVELS.indexOf(levelCap()) ? '\n⚠️ ' + T('bai.lvl_capped', { to: T('bai.lvl_' + levelCap()) }) : ''), sel: cfg.think === l,
            run: () => { cfg.think = l; saveCfg(); renderChips(); }
        }))), { up: true });
    }

    function openPlusPop() {
        popup(S.el.plusBtn, [
            { ic: '🖼️', label: T('bai.attach_image'), run: () => S.el.fileImg.click() },
            { ic: '📄', label: T('bai.attach_file'), run: () => S.el.fileAny.click() },
            { ic: '🖥️', label: T('bai.attach_screen'), run: captureScreen }
        ], { up: true, right: true });
    }

    function openModelPop() {
        const P = providers(), items = [];
        Object.keys(P).forEach(p => {
            const hasKey = (typeof ApiKeyManager !== 'undefined' && ApiKeyManager.getAll(p).length > 0);
            items.push({ hd: P[p].label + (hasKey ? '' : ' · 🔑✗') });
            const list = modelList(p);
            list.slice(0, 14).forEach(m => items.push({
                ic: m.vision ? '👁️' : '💬', label: m.label || m.id, sel: (p === curProvider() && m.id === curModel()),
                run: () => { cfg.provider = p; cfg.models[p] = m.id; saveCfg(); renderChips(); renderModelChip(); }
            }));
        });
        items.push({ sep: true }, { ic: '⚙️', label: T('bai.settings') + ' → ' + T('bai.tab_model'), run: () => openSettings('model') });
        popup(S.el.modelChip, items, { center: true });
    }

    function renderModelChip() {
        const c = S.el.modelChip; if (!c) return;
        c.textContent = '';
        c.append(
            h('span', { class: 'nm', text: T('bai.title') }),
            h('span', { class: 'sub', text: modelLabel(curModel()) }),
            h('span', { class: 'car', text: '▾' })
        );
        c.title = (providers()[curProvider()] || {}).label + ' · ' + curModel();
    }
    function renderChips() {
        const E = S.el;
        E.thinkBtn.textContent = '';
        const capped = effLevel() !== cfg.think;
        E.thinkBtn.append(h('span', { text: '🧠' }), h('span', { text: T('bai.think') + ': ' + T('bai.lvl_' + cfg.think) + (capped ? ' → ' + T('bai.lvl_' + effLevel()) : '') }), h('span', { class: 'car', text: '▾' }));
        E.thinkBtn.classList.toggle('on', cfg.think !== 'none');
        E.thinkBtn.title = capped ? T('bai.lvl_capped', { to: T('bai.lvl_' + effLevel()) }) : '';
        E.effBtn.textContent = '';
        E.effBtn.append(h('span', { text: '⚡' }), h('span', { text: T('bai.eff_chip') }));
        E.effBtn.classList.toggle('on', !!cfg.efficiency);
        E.effBtn.title = cfg.efficiency ? T('bai.eff_chip_on') : T('bai.eff_chip_off');
        E.ta.placeholder = T('bai.composer_ph');
        if (E.disc) E.disc.textContent = T('bai.disclaimer');
    }
    function toggleEfficiency() {
        cfg.efficiency = !cfg.efficiency; saveCfg(); renderChips();
        toast(cfg.efficiency ? T('bai.eff_chip_on') : T('bai.eff_chip_off'));
    }

    function scrollDown(force) {
        if (!force && !S.stick) return;
        const s = S.el.stream; s.scrollTop = s.scrollHeight;
    }
    function renderEmpty() {
        const name = (cfg.name || '').trim();
        const box = h('div', { class: 'bai-empty' }, [
            h('div', { class: 'logo', text: '🧠' }),
            h('h2', { text: name ? T('bai.hello', { name }) : T('bai.hello_anon') }),
            h('p', { text: T('bai.how_help') })
        ]);
        if (cfg.suggest) {
            const g = h('div', { class: 'bai-sugs' });
            ['bai.sug1', 'bai.sug2', 'bai.sug3', 'bai.sug4'].forEach(k => {
                g.append(h('button', { class: 'bai-sug', type: 'button', text: T(k), onclick: () => { S.el.ta.value = T(k); autosize(); updateSend(); sendMessage(); } }));
            });
            box.append(g);
        }
        return box;
    }

    function fmtTime(ts) { try { return new Date(ts).toLocaleTimeString(LANG(), { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

    function actBtn(icon, title, fn) { return h('button', { type: 'button', title, html: IC[icon], onclick: fn }); }

    function buildMsgEl(m, isLast) {
        const el = h('div', { class: 'bai-msg ' + (m.role === 'user' ? 'user' : 'ai') });
        m._el = el;
        if (m.role === 'user') {
            if (m.att && m.att.length) {
                const wrap = h('div', { class: 'bai-att' });
                m.att.forEach(a => {
                    if (a.kind === 'image' && m._att && m._att.dataUrl) wrap.append(h('img', { src: m._att.dataUrl, alt: a.name }));
                    else wrap.append(h('span', { class: 'bai-chip', text: (a.kind === 'image' ? '🖼️ ' : '📄 ') + a.name }));
                });
                el.append(wrap);
            }
            if (m.text) el.append(h('div', { class: 'bai-bub', text: m.text }));
            if (cfg.showTime) el.append(h('div', { class: 'bai-meta', text: fmtTime(m.ts) }));
            return el;
        }
        const bub = h('div', { class: 'bai-bub' });
        if (m.role === 'error') {
            bub.append(h('div', { class: 'bai-err', text: m.text }));
            if (m.retry) bub.firstChild.append(h('div', null, [h('button', { type: 'button', text: '↻ ' + T('bai.regenerate'), onclick: () => regenerate() })]));
            if (m.openSettings) bub.firstChild.append(h('div', null, [h('button', { type: 'button', text: '⚙️ ' + T('bai.settings'), onclick: () => openSettings('model') })]));
            el.append(bub); return el;
        }
        if (m.reasoning && cfg.showReasoning) {
            bub.append(h('details', { class: 'bai-think' }, [
                h('summary', { text: m.thinkSecs ? T('bai.thought_for', { s: m.thinkSecs }) : T('bai.reasoning_title') }),
                h('div', { class: 'tt', text: m.reasoning })
            ]));
        }
        if (m.tools && m.tools.length) {
            const card = h('div', { class: 'bai-tools' }, [h('div', { class: 'h', text: '🛠️ ' + T('bai.tools_ran', { n: m.tools.length }) })]);
            m.tools.forEach(tl => card.append(h('div', { class: 'r ' + (tl.ok ? 'ok' : 'fail'), text: tl.label })));
            bub.append(card);
        }
        const md = h('div', { class: 'bai-md' });
        renderMarkdown(m.text || T('bai.empty_reply'), md);
        bub.append(md);
        el.append(bub);
        const acts = h('div', { class: 'bai-acts' }, [
            actBtn('copy', T('bai.copy'), (e) => { const b = e.currentTarget; copyText(m.text || '').then(() => { b.style.color = 'var(--bai-ok)'; setTimeout(() => { b.style.color = ''; }, 1200); }).catch(() => {}); }),
            actBtn('speak', T('bai.read_aloud'), () => speak(m.text || '')),
            isLast ? actBtn('redo', T('bai.regenerate'), () => regenerate()) : null,
            actBtn('trash', T('bai.delete'), () => { removeMessage(m); })
        ]);
        el.append(acts);
        const meta = [];
        if (m.meta) {
            if (m.meta.model) meta.push(modelLabel(m.meta.model, m.meta.providerId) );
            if (m.meta.ms) meta.push((m.meta.ms / 1000).toFixed(1) + 's');
            if (m.meta.tokens) meta.push(T('bai.meta_tokens', { n: fmtNum(m.meta.tokens) }) + (m.meta.estimated ? ' (' + T('bai.tk_estimated') + ')' : ''));
        }
        if (cfg.showTime) meta.push(fmtTime(m.ts));
        if (meta.length) el.append(h('div', { class: 'bai-meta' }, meta.map(x => h('span', { text: x }))));
        return el;
    }

    function renderChat() {
        const col = S.el.col; col.textContent = '';
        const msgs = S.chat ? S.chat.messages : [];
        if (!msgs.length) { col.append(renderEmpty()); S.el.stream.style.display = 'flex'; S.el.stream.style.flexDirection = 'column'; col.style.margin = 'auto'; col.style.justifyContent = 'center'; }
        else {
            S.el.stream.style.display = ''; S.el.stream.style.flexDirection = ''; col.style.margin = ''; col.style.justifyContent = '';
            let lastAi = -1; msgs.forEach((m, i) => { if (m.role === 'ai') lastAi = i; });
            msgs.forEach((m, i) => col.append(buildMsgEl(m, i === lastAi && !S.busy)));
        }
        applyQueryToChat();
        scrollDown(true);
    }

    function removeMessage(m) {
        const i = S.chat.messages.indexOf(m); if (i < 0) return;
        S.chat.messages.splice(i, 1);
        S.chat.updated = Date.now();
        Store.persist(); renderChat(); renderHistory();
    }

    function applyQueryToChat() {
        const q = S.query;
        S.marks = []; S.markIdx = 0;
        S.el.col.querySelectorAll('mark').forEach(mk => { const p = mk.parentNode; p.replaceChild(document.createTextNode(mk.textContent), mk); p.normalize(); });
        if (q && S.chat) {
            S.el.col.querySelectorAll('.bai-bub').forEach(b => { highlight(b, q).forEach(mk => S.marks.push(mk)); });
        }
        S.el.findNav.hidden = !S.marks.length;
        if (S.marks.length) { S.el.findCount.textContent = '1/' + S.marks.length; focusMark(0); }
    }
    function focusMark(i) {
        if (!S.marks.length) return;
        S.marks.forEach(m => m.classList.remove('cur'));
        S.markIdx = (i + S.marks.length) % S.marks.length;
        const mk = S.marks[S.markIdx]; mk.classList.add('cur');
        S.el.findCount.textContent = (S.markIdx + 1) + '/' + S.marks.length;
        try { mk.scrollIntoView({ block: 'center', behavior: cfg.anim ? 'smooth' : 'auto' }); } catch (e) {}
    }
    function stepMark(d) { focusMark(S.markIdx + d); }

    function newChat(focus) {
        if (S.busy) return;
        if (S.chat && !S.chat.messages.some(m => !m.eph)) {  }
        else { S.chat = newChatObj(); chats.unshift(S.chat); }
        S.query = ''; if (S.el.search) S.el.search.value = '';
        clearAttachment(); renderChat(); renderHistory(); toggleSide(false);
        if (focus) { try { S.el.ta.focus(); } catch (e) {} }
    }
    function openChat(id) {
        if (S.busy) return;
        const c = chats.find(x => x.id === id); if (!c) return;
        if (S.chat && S.chat !== c && !S.chat.messages.some(m => !m.eph)) { const i = chats.indexOf(S.chat); if (i >= 0) chats.splice(i, 1); }
        S.chat = c; clearAttachment(); renderChat(); renderHistory();
    }

    function autosize() { const ta = S.el.ta; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 190) + 'px'; }
    function updateSend() {
        const b = S.el.sendBtn;
        if (S.busy) { b.classList.add('stop'); b.innerHTML = IC.stop; b.title = T('bai.stop'); b.disabled = false; return; }
        b.classList.remove('stop'); b.innerHTML = IC.send; b.title = T('bai.send');
        b.disabled = !(S.el.ta.value.trim() || S.att);
    }
    function onKey(e) {
        if (e.key === 'Escape') { closePop(); return; }
        if (e.key !== 'Enter' || e.isComposing) return;
        const send = cfg.enterSend ? !e.shiftKey : (e.ctrlKey || e.metaKey);
        if (send) { e.preventDefault(); if (!S.busy) sendMessage(); }
    }
    function onSendClick() { if (S.busy) { stopGeneration(); } else sendMessage(); }
    function stopGeneration() { try { BerkeAI.abortCurrent(); } catch (e) {} }

    function onPaste(e) {
        const items = (e.clipboardData && e.clipboardData.items) || [];
        for (const it of items) {
            if (it.kind === 'file' && it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) { e.preventDefault(); readAttachment(f); return; } }
        }
    }
    function onPickFile(inp) { const f = inp.files && inp.files[0]; inp.value = ''; if (f) readAttachment(f); }

    function readAttachment(file) {
        if (file.size > MAX_ATT) { toast(T('bai.file_too_big')); return; }
        const isImg = file.type.startsWith('image/');
        const rd = new FileReader();
        rd.onload = () => {
            if (isImg) setAttachment({ kind: 'image', dataUrl: rd.result, name: file.name || 'image.png' });
            else {
                const txt = String(rd.result || '');
                if (txt.slice(0, 3000).includes('\u0000')) { toast(T('bai.file_unreadable')); return; }
                setAttachment({ kind: 'text', text: txt, name: file.name });
            }
        };
        rd.onerror = () => toast(T('bai.file_unreadable'));
        if (isImg) rd.readAsDataURL(file); else rd.readAsText(file);
    }
    function setAttachment(a) { S.att = a; renderAttachment(); updateSend(); try { S.el.ta.focus(); } catch (e) {} }
    function clearAttachment() { S.att = null; if (S.el.atts) renderAttachment(); if (S.el.sendBtn) updateSend(); }
    function renderAttachment() {
        const box = S.el.atts; box.textContent = '';
        if (!S.att) { box.hidden = true; return; }
        box.hidden = false;
        const x = h('button', { class: 'x', type: 'button', text: '✕', title: T('bai.remove'), onclick: clearAttachment });
        if (S.att.kind === 'image') box.append(h('div', { class: 'th' }, [h('img', { src: S.att.dataUrl, alt: S.att.name }), x]));
        else box.append(h('span', { class: 'bai-chip' }, [h('span', { text: '📄 ' + S.att.name }), h('button', { class: 'x', type: 'button', text: '✕', onclick: clearAttachment })]));
    }

    async function captureScreen() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast(T('bai.no_screen_api')); return; }
        if (!modelInfo().vision) { toast(T('bai.need_vision')); return; }
        try {
            const allowed = await AppPermissions.request('berkeai', ['screen']);
            if (!allowed.screen) return;
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            const untrack = AppPermissions.track('berkeai', 'screen', { stream });
            const track = stream.getVideoTracks()[0];
            const video = document.createElement('video'); video.srcObject = stream; video.muted = true;
            await video.play(); await new Promise(r => setTimeout(r, 250));
            const cv = document.createElement('canvas'); cv.width = video.videoWidth; cv.height = video.videoHeight;
            cv.getContext('2d').drawImage(video, 0, 0);
            const dataUrl = cv.toDataURL('image/png');
            track.stop(); if (typeof untrack === 'function') untrack();
            setAttachment({ kind: 'image', dataUrl, name: 'screen_' + Date.now() + '.png' });
            toast(T('bai.screen_captured'));
        } catch (e) { toast(String(e && e.message || e)); }
    }

    async function toggleMic() {
        if (S.rec) { try { S.rec.stop(); } catch (e) {} return; }
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { toast(T('bai.mic_unsupported')); return; }
        try { const allowed = await AppPermissions.request('berkeai', ['microphone']); if (!allowed.microphone) return; } catch (e) {}
        const rec = new SR();
        rec.lang = SPEECH_LANG[LANG()] || 'en-US';
        rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
        const base = S.el.ta.value;
        const sep = base && !/\s$/.test(base) ? ' ' : '';
        let untrack = null;
        rec.onresult = (ev) => {
            let fin = '', interim = '';
            for (let i = 0; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript; }
            S.el.ta.value = base + sep + (fin + interim).trim(); autosize(); updateSend();
        };
        rec.onerror = (ev) => { if (ev.error !== 'no-speech' && ev.error !== 'aborted') toast(T('bai.mic_error')); };
        rec.onend = () => {
            if (typeof untrack === 'function') { try { untrack(); } catch (e) {} }
            S.rec = null; S.el.micBtn.classList.remove('rec'); S.el.micBtn.title = T('bai.mic');
        };
        try {
            untrack = AppPermissions.track('berkeai', 'microphone', { stop: () => { try { rec.abort(); } catch (e) {} } });
            rec.start(); S.rec = rec;
            S.el.micBtn.classList.add('rec'); S.el.micBtn.title = T('bai.mic_listening');
        } catch (e) { toast(T('bai.mic_error')); if (typeof untrack === 'function') untrack(); }
    }
    function stopMic() { if (S.rec) { try { S.rec.abort(); } catch (e) {} S.rec = null; } }

    function openVoice() {
        if (!window.BerkeAIVoice) { toast('Voice module not loaded'); return; }
        stopMic();
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); S.speaking = false; } catch (e) {}
        BerkeAIVoice.open(S.root, { getBase: () => ({ provider: curProvider(), model: curModel() }) });
    }

    function plain(t0) { return String(t0 || '').replace(/```[\s\S]*?```/g, ' ').replace(/[*_`#>~|]/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim(); }
    function speak(text) {
        if (!('speechSynthesis' in window)) return;
        if (S.speaking) { speechSynthesis.cancel(); S.speaking = false; return; }
        const u = new SpeechSynthesisUtterance(plain(text).slice(0, 1500));
        u.lang = SPEECH_LANG[LANG()] || 'en-US';
        u.onend = u.onerror = () => { S.speaking = false; };
        S.speaking = true; speechSynthesis.speak(u);
    }

    function personaText() {
        const p = [];
        if (cfg.name) p.push("User's name: " + cfg.name + '.');
        if (cfg.about) p.push('About the user: ' + cfg.about);
        if (cfg.tone && cfg.tone !== 'default') p.push(T('bai.tone_prompt_' + cfg.tone));
        if (cfg.replyLang && cfg.replyLang !== 'auto') p.push(T('bai.lang_prompt', { lang: LANG_NAMES[cfg.replyLang] || cfg.replyLang }));
        if (cfg.instr) p.push("User's custom instructions: " + cfg.instr);
        return p.join('\n');
    }
    function apiContentFor(text, att) {
        if (!att) return text;
        if (att.kind === 'text') {
            const clipped = att.text.length > TEXT_CLIP ? att.text.slice(0, TEXT_CLIP) + '\n...[kesildi]' : att.text;
            return text + '\n\n📎 ' + att.name + '\n```\n' + clipped + '\n```';
        }
        return (text ? text + '\n' : '') + '[🖼️ ' + att.name + ']';
    }
    function buildHistory(chat, upto) {
        const out = [];
        chat.messages.slice(0, upto).forEach(m => {
            if (m.role === 'user') out.push({ role: 'user', content: m.api || m.text || '' });
            else if (m.role === 'ai') out.push({ role: 'assistant', content: m.text || '' });
        });
        return out;
    }
    function budgetLeft() { return cfg.chatBudget > 0 ? cfg.chatBudget - (S.chat.tokens.total || 0) : Infinity; }

    function pushError(text, extra) {
        const m = Object.assign({ id: uid(), role: 'error', text, ts: Date.now(), eph: true }, extra || {});
        S.chat.messages.push(m); S.el.col.append(buildMsgEl(m)); scrollDown(true); return m;
    }

    async function sendMessage(prefill) {
        if (S.busy || !S.chat) return;
        const text = (prefill != null ? String(prefill) : S.el.ta.value).trim();
        const att = S.att;
        if (!text && !att) return;
        try { if (window.Lite4 && Lite4.timeline) Lite4.timeline.log('ai', (text || (att && att.name) || '').replace(/\s+/g, ' ').slice(0, 80)); } catch (e) {}
        if (budgetLeft() <= 0) { pushError(T('bai.err_budget', { used: fmtNum(S.chat.tokens.total), limit: fmtNum(cfg.chatBudget) })); return; }

        const um = { id: uid(), role: 'user', text, api: apiContentFor(text, att), ts: Date.now(), att: att ? [{ kind: att.kind, name: att.name }] : null, _att: att || null };
        S.chat.messages = S.chat.messages.filter(m => !m.eph);
        S.chat.messages.push(um);
        if (!S.chat.title) S.chat.title = (text || (att && att.name) || T('bai.untitled')).replace(/\s+/g, ' ').slice(0, 48);
        S.chat.updated = Date.now();
        if (prefill == null) { S.el.ta.value = ''; autosize(); }
        clearAttachment();
        S.query = ''; if (S.el.search) S.el.search.value = '';
        renderChat(); renderHistory(); renderModelChip();
        Store.persist();
        await runTurn(um);
    }

    async function regenerate() {
        if (S.busy || !S.chat) return;
        const msgs = S.chat.messages;
        let ui = -1; for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === 'user') { ui = i; break; }
        if (ui < 0) return;
        msgs.splice(ui + 1);
        renderChat(); await runTurn(msgs[ui]);
    }

    async function runTurn(um) {
        const chat = S.chat;
        const idx = chat.messages.indexOf(um);
        const prov = curProvider();
        try { if (typeof ApiKeyManager !== 'undefined') await ApiKeyManager.init(prov); } catch (e) {}
        const hasKey = (typeof ApiKeyManager !== 'undefined') && ApiKeyManager.getAll(prov).length > 0;
        if (!hasKey) { pushError(T('bai.err_no_key'), { openSettings: true }); return; }

        const el = h('div', { class: 'bai-msg ai' });
        const bub = h('div', { class: 'bai-bub' });
        const thinkBox = h('details', { class: 'bai-think', hidden: true }, [h('summary', { text: T('bai.reasoning_title') }), h('div', { class: 'tt' })]);
        const md = h('div', { class: 'bai-md' });
        const statTx = h('span', { class: 'tx', text: T('bai.st_prepare') });
        const statSec = h('span', { class: 'sec', text: '' });
        const status = h('div', { class: 'bai-status' }, [h('span', { class: 'bai-dots' }, [h('i'), h('i'), h('i')]), statTx, statSec]);
        bub.append(thinkBox, md, status); el.append(bub);
        if (S.el.col.querySelector('.bai-empty')) S.el.col.textContent = '';
        S.el.col.append(el); S.stick = true; scrollDown(true);

        S.busy = true; updateSend();
        const t0 = Date.now();
        let phase = 'analyzing', gotContent = false, gotReason = false, streamed = '', reasoning = '', thinkSecs = 0, frame = false;
        const setStatus = (ph, extra) => {
            phase = ph;
            statTx.textContent = ph === 'analyzing' ? T('bai.st_analyzing') : ph === 'thinking' ? T('bai.st_thinking') : ph === 'tool' ? T('bai.st_tool', { tool: extra || '' }) : T('bai.st_writing');
        };
        setStatus('analyzing');
        const timer = setInterval(() => {
            const s = Math.floor((Date.now() - t0) / 1000);
            statSec.textContent = s >= 1 ? T('bai.st_secs', { s }) : '';
            if (phase === 'analyzing' && !gotContent && !gotReason && effLevel() !== 'none' && (Date.now() - t0) > 1400) setStatus('thinking');
        }, 250);

        const usageAcc = { prompt: 0, completion: 0, estimated: false, n: 0 };
        const hist = buildHistory(chat, idx);
        const eff = !!cfg.efficiency || prov === 'local';
        const persona = personaText();
        const o = {
            mode: 'ai', provider: prov, model: curModel(), temperature: temperature(), topP: topP(),
            maxTokens: cfg.maxTokens, reasoning: effLevel(), maxHistory: cfg.memory, history: hist,
            onStatus: (name, a1) => { if (name === 'tool') setStatus('tool', a1); else if (name === 'analyzing' && !gotContent) setStatus('analyzing'); },
            onReasoning: (d) => {
                gotReason = true; reasoning += d;
                if (!gotContent && phase !== 'tool') setStatus('thinking');
                if (cfg.showReasoning) {
                    thinkBox.hidden = false; thinkBox.lastChild.textContent = reasoning.slice(-4000);
                }
            },
            onUsage: (u) => {
                usageAcc.prompt += Number(u.prompt_tokens) || 0; usageAcc.completion += Number(u.completion_tokens) || 0;
                usageAcc.estimated = usageAcc.estimated || !!u.estimated; usageAcc.n++;
            }
        };
        if (eff) {
            o.noTools = true;
            o.systemOverride = 'You are BerkeAI, a helpful AI assistant. Be concise.' + (persona ? '\n' + persona : '');
        } else {
            const lv = effLevel();
            const hint = lv === 'xhigh' ? T('bai.hint_xhigh') + ' ' + T('bai.hint_final') : lv === 'max' ? T('bai.hint_max') + ' ' + T('bai.hint_final') : '';
            const extra = [persona, hint].filter(Boolean).join('\n');
            if (extra) o.systemExtra = extra;
        }

        const onChunk = cfg.stream ? (d) => {
            if (!gotContent) { gotContent = true; if (gotReason || reasoning) thinkSecs = Math.max(1, Math.round((Date.now() - t0) / 1000)); }
            if (phase !== 'tool') setStatus('writing'); else setStatus('writing');
            streamed += d;
            if (frame) return; frame = true;
            requestAnimationFrame(() => { frame = false; if (!el.isConnected) return; renderMarkdown(streamed, md); scrollDown(); });
        } : null;

        let result;
        try {
            result = await BerkeAI.ask(um.text, {}, onChunk, um._att || null, o);
        } catch (e) {
            result = { success: false, error: 'EXC', title: T('bai.err_generic'), message: String(e && e.message || e) };
        }
        clearInterval(timer);
        S.busy = false;
        const secs = Math.round((Date.now() - t0) / 1000);

        if (usageAcc.n) {
            const tk = chat.tokens;
            tk.prompt += usageAcc.prompt; tk.completion += usageAcc.completion; tk.total = tk.prompt + tk.completion; tk.requests = (tk.requests || 0) + usageAcc.n;
            tk.last = { prompt: usageAcc.prompt, completion: usageAcc.completion, estimated: usageAcc.estimated };
            if (usageAcc.estimated) tk.estimated = true;
            S.session.prompt += usageAcc.prompt; S.session.completion += usageAcc.completion; S.session.requests += usageAcc.n;
        }

        el.remove();
        if (result && result.success) {
            const am = {
                id: uid(), role: 'ai', text: result.reply || '', ts: Date.now(),
                reasoning: (reasoning && cfg.showReasoning) ? reasoning.slice(-4000) : '', thinkSecs: thinkSecs || 0,
                tools: (result.actions || []).map(a => ({
                    label: (typeof BerkeAI.describeToolCall === 'function') ? BerkeAI.describeToolCall(a.name, a.args) : a.name,
                    ok: !!(a.result && a.result.ok)
                })),
                meta: { model: curModel(), providerId: prov, ms: result.duration || (Date.now() - t0), tokens: usageAcc.prompt + usageAcc.completion, estimated: usageAcc.estimated }
            };
            chat.messages.push(am);
            if (cfg.tts && am.text) speak(am.text);
        } else if (result && result.error === 'ABORTED') {
            if (streamed.trim()) chat.messages.push({ id: uid(), role: 'ai', text: streamed + '\n\n_' + T('bai.aborted') + '_', ts: Date.now(), meta: { model: curModel(), providerId: prov, ms: Date.now() - t0 } });
            else chat.messages.push({ id: uid(), role: 'error', text: T('bai.aborted'), ts: Date.now(), eph: true, retry: true });
        } else {
            let msg;
            const e = result && result.error;
            if (e === 'FIREWALL_BLOCKED') msg = '🛡️ ' + T('bai.fw_blocked');
            else if (e === 'API_KEY_MISSING') msg = T('bai.err_no_key');
            else if (e === 'BUSY') msg = T('bai.busy');
            else msg = '❌ ' + ((result && result.title) || T('bai.err_generic')) + '\n' + ((result && result.message) || '');
            chat.messages.push({ id: uid(), role: 'error', text: msg, ts: Date.now(), eph: true, retry: e !== 'API_KEY_MISSING' && e !== 'FIREWALL_BLOCKED', openSettings: e === 'API_KEY_MISSING' });
        }
        chat.updated = Date.now();
        Store.persist();
        if (S.mounted) { renderChat(); renderHistory(); updateSend(); if (S.refreshStats) S.refreshStats(); }
    }

    const TAB_IC = {
        model: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M16 7l3 3M14 9l2 2"/></svg>',
        person: '<svg viewBox="0 0 24 24"><path d="M12 22a10 10 0 1 1 10-10c0 3-2 4-4.5 4H15a2 2 0 0 0-1.5 3.3c.6.8.3 2.7-1.5 2.7Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16.5" cy="10" r="1"/></svg>',
        reply: '<svg viewBox="0 0 24 24"><path d="M3 6h9M16 6h5M3 12h3M10 12h11M3 18h11M18 18h3"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></svg>',
        token: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/></svg>',
        data: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
        about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/></svg>'
    };
    const TABS = [
        ['model', TAB_IC.model, 'bai.tab_model'], ['person', TAB_IC.person, 'bai.tab_person'], ['reply', TAB_IC.reply, 'bai.tab_reply'],
        ['token', TAB_IC.token, 'bai.tab_token'], ['data', TAB_IC.data, 'bai.tab_data'], ['about', TAB_IC.about, 'bai.tab_about']
    ];

    function openSettings(tab) {
        if (S.settingsOpen) { if (tab) { S.tab = tab; renderSettings(); } return; }
        S.settingsOpen = true; if (tab) S.tab = tab;
        toggleSide(false); closePop();
        const E = S.el;
        E.setView = h('div', { class: 'bai-set' });
        S.root.append(E.setView);
        renderSettings();
    }
    function closeSettings() {
        if (!S.settingsOpen) return;
        S.settingsOpen = false; S.refreshStats = null;
        if (S.llmUnsub) { try { S.llmUnsub(); } catch (e) {} S.llmUnsub = null; }
        if (S.el.setView) { S.el.setView.remove(); S.el.setView = null; }
        renderChips(); renderModelChip(); applyLook(); renderChat(); renderHistory();
    }

    function row(label, desc, control, col) {
        return h('div', { class: 'bai-row' + (col ? ' col' : '') }, [
            h('div', { class: 'lb' }, [h('b', { text: label }), desc ? h('small', { text: desc }) : null]),
            control
        ]);
    }
    function sw(key, onChange) {
        const inp = h('input', { type: 'checkbox', checked: !!cfg[key] });
        inp.addEventListener('change', () => { cfg[key] = inp.checked; saveCfg(); if (onChange) onChange(inp.checked); });
        return h('label', { class: 'bai-sw' }, [inp, h('i')]);
    }
    function sel(key, options, onChange) {
        const s = h('select', { class: 'bai-sel' }, options.map(([v, l]) => h('option', { value: v, text: l, selected: String(cfg[key]) === String(v) })));
        s.addEventListener('change', () => { cfg[key] = s.value; saveCfg(); if (onChange) onChange(s.value); });
        return s;
    }
    function seg(key, options, onChange) {
        const wrap = h('div', { class: 'bai-seg' });
        const draw = () => { wrap.textContent = ''; options.forEach(([v, l]) => wrap.append(h('button', { type: 'button', class: String(cfg[key]) === String(v) ? 'on' : '', text: l, onclick: () => { cfg[key] = v; saveCfg(); draw(); if (onChange) onChange(v); } }))); };
        draw(); return wrap;
    }
    function card(title, kids) { return h('div', { class: 'bai-card' }, [title ? h('h5', { text: title }) : null].concat(kids)); }

    function renderSettings() {
        const E = S.el, v = E.setView; if (!v) return;
        v.textContent = '';
        S.refreshStats = null;
        const nav = h('div', { class: 'bai-nav' }, TABS.map(([id, icn, key]) =>
            h('button', { type: 'button', class: S.tab === id ? 'on' : '', onclick: () => { S.tab = id; renderSettings(); } }, [h('span', { class: 'ic', html: icn }), h('span', { class: 'tx', text: T(key) })])));
        const pane = h('div', { class: 'bai-pane' });
        const inner = h('div', { class: 'bai-pane-in' });
        pane.append(inner);
        v.append(
            h('div', { class: 'bai-set-top' }, [
                h('button', { class: 'bai-ibtn', type: 'button', html: IC.back, title: T('bai.back'), onclick: closeSettings }),
                h('h3', { text: T('bai.settings') })
            ]),
            h('div', { class: 'bai-set-body' }, [nav, pane])
        );
        const fn = { model: tabModel, person: tabPerson, reply: tabReply, token: tabToken, data: tabData, about: tabAbout }[S.tab] || tabModel;
        fn(inner);
    }

    function setActiveKeyIndex(p, i) {
        try { localStorage.setItem(ApiKeyManager._k('berkeos_api_key_index', p), String(i)); } catch (e) {}
        const keys = ApiKeyManager.getAll(p);
        if (BerkeAI.provider === p && keys[i]) BerkeAI.apiKey = keys[i];
    }
    const maskKey = (k) => (k.length > 12 ? k.slice(0, 6) + '…' + k.slice(-4) : '••••••');


    const tx = (s) => (typeof s === 'string' && /^llm\./.test(s)) ? T(s) : (s || '');
    function localPanel(box) {
        if (typeof LocalLLM === 'undefined') { box.append(card(null, [h('div', { class: 'bai-help', text: 'LocalLLM yüklenemedi.' })])); return; }
        if (S.llmUnsub) { try { S.llmUnsub(); } catch (e) {} S.llmUnsub = null; }
        const LC = LocalLLM.cfg();
        let engId = LocalLLM.getEngine(LC.engine) ? LC.engine : 'endpoint';
        let models = [];
        const eng = () => LocalLLM.getEngine(engId);

        const chip = h('span', { class: 'bai-chip' });
        const bar = h('i'); const prog = h('div', { class: 'bai-prog' }, [bar]);
        const stTxt = h('div', { class: 'bai-help' });
        const drawStatus = () => {
            const st = LocalLLM.state;
            chip.textContent = st.status === 'ready' ? '🟢 ' + T('llm.st_ready', { m: st.modelLabel || st.modelId })
                : st.status === 'loading' ? '⏳ ' + T('llm.st_loading') : st.status === 'error' ? '🔴 ' + T('llm.st_error') : '⚪ ' + T('llm.st_idle');
            prog.style.display = st.status === 'loading' ? '' : 'none';
            bar.style.width = Math.round((st.progress || 0) * 100) + '%';
            stTxt.textContent = st.status === 'error' ? st.error : (st.status === 'loading' ? (st.text || '') : '');
            stTxt.style.color = st.status === 'error' ? 'var(--bai-danger)' : '';
            loadBtn.disabled = st.status === 'loading'; cancelBtn.style.display = st.status === 'loading' ? '' : 'none';
            unloadBtn.style.display = st.status === 'ready' ? '' : 'none';
        };

        const engSel = h('select', { class: 'bai-sel' });
        const fillEng = () => { engSel.textContent = ''; LocalLLM.listEngines().forEach(e => engSel.append(h('option', { value: e.id, text: tx(e.label), selected: e.id === engId }))); };
        const engDesc = h('small', { class: 'bai-help' });
        const fieldsBox = h('div', { style: 'display:flex;flex-direction:column;gap:10px;' });
        const modelSel = h('select', { class: 'bai-sel', style: 'flex:1;' });
        const listMsg = h('div', { class: 'bai-help' });

        const fillModels = () => {
            modelSel.textContent = '';
            if (!models.length) modelSel.append(h('option', { value: '', text: '—' }));
            models.forEach(m => modelSel.append(h('option', { value: m.id, text: m.label || m.id, selected: m.id === LC.model && LC.engine === engId })));
        };
        const refreshList = async (quiet) => {
            const e = eng(); if (!e) return;
            if (!e.listModels) { models = []; fillModels(); return; }
            if (!quiet) listMsg.textContent = '⏳ …';
            try {
                models = await e.listModels(LocalLLM.engineConfig(engId));
                fillModels();
                listMsg.textContent = quiet ? '' : T('llm.listed', { n: models.length });
            } catch (er) { models = []; fillModels(); listMsg.textContent = quiet ? '' : T('llm.list_fail', { e: String(er && er.message || er) }); }
        };

        const drawFields = () => {
            const e = eng(); fieldsBox.textContent = '';
            engDesc.textContent = e ? tx(e.desc) : '';
            if (!e) return;
            const adv = h('details', { class: 'bai-adv' }, [h('summary', { text: T('llm.advanced') })]);
            let advN = 0;
            (e.fields || []).forEach(f => {
                let ctl;
                if (f.type === 'file') {
                    ctl = h('input', { type: 'file', class: 'bai-input', accept: f.accept || '', multiple: !!f.multiple });
                    ctl.addEventListener('change', async () => {
                        const files = Array.from(ctl.files || []); if (!files.length) return;
                        try {
                            if (typeof e.onFile === 'function') await e.onFile(files, (n, p) => { listMsg.textContent = '💾 ' + T('llm.saving', { n: n + ' ' + Math.round(p * 100) + '%' }); });
                            listMsg.textContent = '✅ ' + T('llm.saved', { n: files.map(x => x.name).join(', ') });
                        } catch (er) { listMsg.textContent = String(er && er.message || er); }
                        ctl.value = ''; refreshList(true);
                    });
                } else if (f.type === 'checkbox') {
                    ctl = h('input', { type: 'checkbox', checked: !!LocalLLM.getField(engId, f) });
                    ctl.addEventListener('change', () => LocalLLM.setField(engId, f.key, ctl.checked));
                } else {
                    ctl = h('input', { class: 'bai-input', type: f.type === 'password' ? 'password' : f.type === 'number' ? 'number' : 'text', placeholder: tx(f.placeholder || ''), value: LocalLLM.getField(engId, f) == null ? '' : String(LocalLLM.getField(engId, f)), autocomplete: 'off', spellcheck: false });
                    ctl.addEventListener('change', () => { LocalLLM.setField(engId, f.key, f.type === 'number' ? (Number(ctl.value) || f.def) : ctl.value.trim()); if (f.key !== 'ctx') refreshList(true); });
                }
                const r = row(tx(f.label), f.help ? tx(f.help) : null, ctl, true);
                if (f.advanced) { adv.append(r); advN++; } else fieldsBox.append(r);
            });
            if (advN) fieldsBox.append(adv);
        };

        const loadBtn = h('button', { class: 'bai-btn pri', type: 'button', text: '▶ ' + T('llm.btn_load'), onclick: async () => {
            const e = eng(); const id = modelSel.value;
            if (!e) return;
            if (!id) { listMsg.textContent = T('llm.err_pick_model'); return; }
            try {
                await LocalLLM.load(engId, id);
                cfg.provider = 'local'; cfg.models.local = LocalLLM.state.engineId + '::' + LocalLLM.state.modelId; saveCfg(); renderChips(); renderModelChip();
            } catch (er) {  }
        } });
        const cancelBtn = h('button', { class: 'bai-btn', type: 'button', text: '✖ ' + T('llm.btn_cancel'), style: 'display:none;', onclick: () => LocalLLM.cancelLoad() });
        const unloadBtn = h('button', { class: 'bai-btn', type: 'button', text: '⏏ ' + T('llm.btn_unload'), style: 'display:none;', onclick: async () => { await LocalLLM.unload(); renderChips(); renderModelChip(); } });
        const listBtn = h('button', { class: 'bai-btn', type: 'button', text: '🔄 ' + T('llm.btn_list'), onclick: () => refreshList(false) });
        const delBtn = h('button', { class: 'bai-btn dng', type: 'button', text: '🗑 ' + T('llm.btn_delete'), onclick: async () => {
            const id = modelSel.value; if (!/^lib:/.test(id)) return;
            await LocalLLM.store.remove(id.slice(4)); refreshList(true);
        } });
        engSel.addEventListener('change', () => { engId = engSel.value; models = []; drawFields(); fillModels(); listMsg.textContent = ''; delBtn.style.display = engId === 'wllama' ? '' : 'none'; refreshList(true); });

        fillEng(); drawFields(); fillModels(); drawStatus();
        delBtn.style.display = engId === 'wllama' ? '' : 'none';

        box.append(card(T('llm.title'), [
            h('small', { class: 'bai-help', text: T('llm.intro') }),
            h('div', { class: 'bai-row' }, [h('div', { class: 'lb' }, [chip]), h('div', { class: 'bai-btns' }, [cancelBtn, unloadBtn])]),
            prog, stTxt,
            row(T('llm.engine'), null, engSel, true), engDesc,
            fieldsBox,
            row(T('llm.model'), null, h('div', { style: 'display:flex;gap:8px;align-items:center;' }, [modelSel, listBtn]), true),
            listMsg,
            h('div', { class: 'bai-btns' }, [loadBtn, delBtn]),
            h('small', { class: 'bai-help', text: T('llm.note_tools') })
        ]));

        const plBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px;' });
        const plMsg = h('div', { class: 'bai-msgline dim' });
        const drawPlugins = () => {
            plBox.textContent = '';
            const list = LocalLLM.listPlugins();
            if (!list.length) plBox.append(h('div', { class: 'bai-help', text: T('llm.plugin_none') }));
            list.forEach(p => plBox.append(h('div', { class: 'bai-key' }, [
                h('code', { text: p.name + (p.url ? ' · ' + p.url : '') }),
                h('button', { type: 'button', text: T('llm.plugin_remove'), onclick: () => { LocalLLM.removePlugin(p.id); if (engId === p.id) engId = 'endpoint'; fillEng(); drawFields(); drawPlugins(); } })
            ])));
        };
        const afterAdd = (id) => { plMsg.className = 'bai-msgline ok'; plMsg.textContent = T('llm.plugin_added', { id }); engId = id; fillEng(); drawFields(); fillModels(); drawPlugins(); refreshList(true); };
        const failAdd = (er) => { plMsg.className = 'bai-msgline bad'; plMsg.textContent = T('llm.plugin_fail', { e: String(er && er.message || er) }); };
        const urlInp = h('input', { class: 'bai-input', type: 'text', placeholder: T('llm.plugin_url_ph'), spellcheck: false });
        const fileInp = h('input', { type: 'file', accept: '.js,.mjs', style: 'display:none;' });
        fileInp.addEventListener('change', async () => {
            const f = fileInp.files && fileInp.files[0]; if (!f) return;
            if (!confirm(T('llm.plugin_warn'))) { fileInp.value = ''; return; }
            try { afterAdd(await LocalLLM.loadPluginFromCode(await f.text(), f.name)); } catch (er) { failAdd(er); }
            fileInp.value = '';
        });
        box.append(h('details', { class: 'bai-card' }, [
            h('summary', { text: T('llm.plugins'), style: 'cursor:pointer;font-weight:600;' }),
            h('small', { class: 'bai-help', text: T('llm.plugin_desc') }),
            plBox,
            h('div', { class: 'bai-keyadd' }, [urlInp, h('button', { class: 'bai-btn', type: 'button', text: T('llm.plugin_add_url'), onclick: async () => {
                const u = urlInp.value.trim(); if (!u) return;
                if (!confirm(T('llm.plugin_warn'))) return;
                try { afterAdd(await LocalLLM.loadPluginFromUrl(u)); urlInp.value = ''; } catch (er) { failAdd(er); }
            } })]),
            h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '📄 ' + T('llm.plugin_add_file'), onclick: () => fileInp.click() }), fileInp]),
            plMsg
        ]));
        drawPlugins();

        let lastStatus = LocalLLM.state.status;
        S.llmUnsub = LocalLLM.onChange(() => {
            if (!S.settingsOpen) return;
            drawStatus();
            if (lastStatus !== LocalLLM.state.status) { lastStatus = LocalLLM.state.status; try { renderChips(); renderModelChip(); } catch (e) {} }
        });
        LocalLLM.restorePlugins().then(() => { fillEng(); drawPlugins(); }).catch(() => {});
        refreshList(true);
    }

    function tabModel(box) {
        const P = providers();
        box.append(h('h4', { text: T('bai.tab_model') }));
        const provSel = h('select', { class: 'bai-sel' }, Object.keys(P).map(p => h('option', { value: p, text: P[p].label, selected: p === curProvider() })));
        provSel.addEventListener('change', () => { cfg.provider = provSel.value; saveCfg(); renderSettings(); });
        const modelSel = h('select', { class: 'bai-sel' }, modelList(curProvider()).map(m => h('option', { value: m.id, text: m.label || m.id, selected: m.id === curModel() })));
        const vis = h('small', { class: 'bai-help', text: modelInfo().vision ? '👁️ ' + T('bai.m_vision_yes') : '— ' + T('bai.m_vision_no') });
        modelSel.addEventListener('change', () => { cfg.models[curProvider()] = modelSel.value; saveCfg(); renderSettings(); });
        box.append(card(null, [
            row(T('bai.m_provider'), null, provSel),
            row(T('bai.m_model'), null, modelSel),
            vis,
            curProvider() === 'openrouter' ? h('small', { class: 'bai-help', text: T('bai.m_or_note') }) : null,
            (curProvider() === 'groq' || curProvider() === 'gemini') ? h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '🔎 ' + T('bai.m_scan'), onclick: async (e) => {
                const b = e.currentTarget; b.disabled = true; b.textContent = '⏳ ' + T('bai.m_scanning');
                let r; try { r = await BerkeAI.scanProviderModels(curProvider(), { liveTest: true }); } catch (er) { r = { success: false, message: String(er && er.message || er) }; }
                if (r.success) { toast(T('bai.m_scan_ok', { n: r.working + r.busy })); renderSettings(); }
                else { b.disabled = false; b.textContent = '🔎 ' + T('bai.m_scan'); toast(r.message || T('bai.m_refresh_fail')); }
            } })]) : null,
            (providers()[curProvider()] || {}).dynamic ? h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '🔄 ' + T('bai.m_refresh'), onclick: async (e) => {
                const b = e.currentTarget; b.disabled = true;
                const r = await BerkeAI.refreshProviderModels(curProvider());
                b.disabled = false;
                if (r.success) { toast(T('bai.m_refresh_ok', { n: r.count })); renderSettings(); } else toast(r.error === 'API_KEY_MISSING' ? T('bai.err_no_key') : T('bai.m_refresh_fail'));
            } })]) : null,
            h('small', { class: 'bai-help', text: '🔎 ' + T('bai.m_search_note') }),
            h('small', { class: 'bai-help', text: T('bai.m_own_note') })
        ]));

        const isLocal = curProvider() === 'local';
        if (isLocal) localPanel(box);

        const keysBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px;' });
        const msgLine = h('div', { class: 'bai-msgline dim' });
        const draw = async () => {
            const p = curProvider();
            try { await ApiKeyManager.init(p); } catch (e) {}
            const keys = ApiKeyManager.getAll(p), act = Math.min(ApiKeyManager.getActiveIndex(p), Math.max(keys.length - 1, 0));
            keysBox.textContent = '';
            if (!keys.length) keysBox.append(h('div', { class: 'bai-help', text: T('bai.m_key_none') }));
            keys.forEach((k, i) => {
                keysBox.append(h('div', { class: 'bai-key' }, [
                    h('code', { text: maskKey(k) }),
                    i === act ? h('span', { class: 'tag', text: T('bai.m_key_active') }) : h('button', { type: 'button', text: T('bai.m_key_use'), onclick: () => { setActiveKeyIndex(p, i); draw(); } }),
                    h('button', { type: 'button', text: T('bai.m_key_test'), onclick: async () => {
                        msgLine.className = 'bai-msgline dim'; msgLine.textContent = T('bai.m_key_testing');
                        const ok = await ApiKeyManager.test(k, p);
                        msgLine.className = 'bai-msgline ' + (ok ? 'ok' : 'bad'); msgLine.textContent = ok ? T('bai.m_key_ok') : T('bai.m_key_bad');
                    } }),
                    h('button', { type: 'button', text: T('bai.m_key_del'), onclick: () => {
                        const rest = keys.filter((_, j) => j !== i);
                        if (rest.length) { ApiKeyManager.saveAll(rest, p); setActiveKeyIndex(p, Math.min(act, rest.length - 1)); } else ApiKeyManager.clear(p);
                        draw();
                    } })
                ]));
            });
        };
        const addInp = h('input', { class: 'bai-input', type: 'password', placeholder: T('bai.m_key_ph'), autocomplete: 'off', spellcheck: false });
        const addBtn = h('button', { class: 'bai-btn pri', type: 'button', text: T('bai.m_key_add'), onclick: async () => {
            const val = addInp.value.trim(); if (!val) return;
            const p = curProvider(); await ApiKeyManager.init(p);
            const keys = ApiKeyManager.getAll(p), max = ApiKeyManager.maxKeysFor(p);
            if (keys.includes(val)) { addInp.value = ''; return; }
            if (max === 1) ApiKeyManager.saveAll([val], p);
            else if (keys.length >= max) { msgLine.className = 'bai-msgline bad'; msgLine.textContent = T('bai.m_key_full'); return; }
            else { const prev = ApiKeyManager.getActiveIndex(p); ApiKeyManager.saveAll(keys.concat([val]), p); setActiveKeyIndex(p, Math.min(prev, keys.length)); }
            addInp.value = ''; msgLine.className = 'bai-msgline ok'; msgLine.textContent = T('bai.m_key_added'); draw();
        } });
        addInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') addBtn.click(); });
        if (!isLocal) draw();
        if (!isLocal) box.append(card(T('bai.m_keys'), [
            keysBox,
            h('div', { class: 'bai-keyadd' }, [addInp, addBtn]),
            msgLine,
            h('small', { class: 'bai-help', text: T('bai.m_key_max', { n: ApiKeyManager.maxKeysFor(curProvider()) }) })
        ]));

        const accessBtn = h('button', { class: 'bai-btn', type: 'button' });
        const drawAccess = () => { accessBtn.textContent = BerkeAI.mode === 'root' ? T('bai.m_to_user') : T('bai.m_to_root'); };
        drawAccess();
        accessBtn.addEventListener('click', () => { BerkeAI.setMode(BerkeAI.mode === 'root' ? 'user' : 'root'); drawAccess(); accLbl.textContent = BerkeAI.mode === 'root' ? T('bai.m_access_root') : T('bai.m_access_user'); });
        const accLbl = h('span', { class: 'bai-chip', text: BerkeAI.mode === 'root' ? T('bai.m_access_root') : T('bai.m_access_user') });
        const fbInp = h('input', { type: 'checkbox', checked: !!BerkeAI.autoFallback });
        fbInp.addEventListener('change', () => { BerkeAI.autoFallback = fbInp.checked; try { localStorage.setItem('berkeos_ai_fallback', fbInp.checked); } catch (e) {} });
        box.append(card(null, [
            row(T('bai.m_fallback'), T('bai.m_fallback_d'), h('label', { class: 'bai-sw' }, [fbInp, h('i')])),
            row(T('bai.m_access'), T('bai.m_access_d'), h('div', { class: 'bai-btns' }, [accLbl, accessBtn]))
        ]));
        box.append(h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '⚙️ ' + T('bai.m_open_settings'), onclick: () => { openApp('settings'); setTimeout(() => { try { if (typeof switchSettingsTab === 'function') switchSettingsTab('ai'); } catch (e) {} }, 400); } })]));
    }

    function tabPerson(box) {
        box.append(h('h4', { text: T('bai.tab_person') }));
        const nameInp = h('input', { class: 'bai-input', type: 'text', value: cfg.name, placeholder: T('bai.p_name_ph'), maxLength: 40 });
        nameInp.addEventListener('input', () => { cfg.name = nameInp.value; saveCfg(); });
        const about = h('textarea', { class: 'bai-ta', placeholder: T('bai.p_about_ph'), maxLength: 600, value: cfg.about });
        about.addEventListener('input', () => { cfg.about = about.value; saveCfg(); });
        const instr = h('textarea', { class: 'bai-ta', placeholder: T('bai.p_instr_ph'), maxLength: 1500, value: cfg.instr });
        instr.addEventListener('input', () => { cfg.instr = instr.value; saveCfg(); });
        box.append(card(null, [
            row(T('bai.p_name'), null, nameInp, true),
            row(T('bai.p_about'), null, about, true),
            row(T('bai.p_instr'), T('bai.p_instr_d'), instr, true),
            row(T('bai.p_tone'), null, sel('tone', ['default', 'friendly', 'formal', 'concise', 'detailed', 'teacher', 'playful'].map(k => [k, T('bai.tone_' + k)]))),
            row(T('bai.p_lang'), null, sel('replyLang', [['auto', T('bai.lang_auto')]].concat(Object.keys(LANG_NAMES).map(k => [k, LANG_NAMES[k]]))))
        ]));
        const swatches = h('div', { class: 'bai-sws' });
        const drawSw = () => { swatches.textContent = ''; ACCENTS.forEach(c => swatches.append(h('button', { type: 'button', class: cfg.accent === c ? 'on' : '', style: 'background:' + c, onclick: () => { cfg.accent = c; saveCfg(); applyLook(); drawSw(); } }))); };
        drawSw();
        box.append(card(T('bai.p_theme'), [
            row(T('bai.p_theme'), null, seg('theme', [['auto', T('bai.theme_auto')], ['dark', T('bai.theme_dark')], ['light', T('bai.theme_light')]], applyLook)),
            row(T('bai.p_accent'), null, swatches),
            row(T('bai.p_font'), null, seg('font', [['s', T('bai.font_s')], ['m', T('bai.font_m')], ['l', T('bai.font_l')]], applyLook)),
            row(T('bai.p_density'), null, seg('density', [['compact', T('bai.dens_compact')], ['cozy', T('bai.dens_cozy')]], applyLook)),
            row(T('bai.p_anim'), null, sw('anim', applyLook))
        ]));
        box.append(card(null, [
            row(T('bai.p_enter'), null, sw('enterSend')),
            row(T('bai.p_stream'), null, sw('stream')),
            row(T('bai.p_reasoning_show'), null, sw('showReasoning')),
            row(T('bai.p_time'), null, sw('showTime')),
            row(T('bai.p_tts'), null, sw('tts', (on) => { if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); })),
            row(T('bai.p_suggest'), null, sw('suggest'))
        ]));
    }

    function tabReply(box) {
        box.append(h('h4', { text: T('bai.tab_reply') }));
        const val = h('div', { class: 'bai-help' });
        const lab = h('b', { style: 'display:block;' });
        const upd = () => { lab.textContent = cfg.style < 25 ? T('bai.r_precise') : cfg.style > 75 ? T('bai.r_creative') : T('bai.r_balanced'); val.textContent = T('bai.r_values', { t: temperature().toFixed(2), p: topP().toFixed(2) }); };
        const range = h('input', { class: 'bai-range', type: 'range', min: 0, max: 100, step: 1, value: cfg.style });
        range.addEventListener('input', () => { cfg.style = Number(range.value); saveCfg(); upd(); });
        upd();
        box.append(card(T('bai.r_style'), [
            h('div', { class: 'bai-row col' }, [lab, range, h('div', { class: 'bai-range-l' }, [h('span', { text: '🎯 ' + T('bai.r_precise') }), h('span', { text: '🎨 ' + T('bai.r_creative') })]), val, h('small', { class: 'bai-help', text: T('bai.r_style_d') })])
        ]));
        const lvls = h('div', { style: 'display:flex;flex-direction:column;gap:6px;' });
        const drawLv = () => {
            lvls.textContent = '';
            THINK_LEVELS.forEach(l => lvls.append(h('button', { type: 'button', class: 'bai-pop', style: 'position:static;max-width:none;width:100%;padding:0;box-shadow:none;border-color:' + (cfg.think === l ? 'var(--bai-accent)' : 'var(--bai-line)') + ';background:' + (cfg.think === l ? 'var(--bai-accent-soft)' : 'transparent') + ';text-align:left;', onclick: () => { cfg.think = l; saveCfg(); drawLv(); } }, [
                h('div', { class: 'it', style: 'pointer-events:none;' }, [
                    h('span', { class: 'ic', text: { none: '⚡', low: '🌱', medium: '🧠', high: '🔥', xhigh: '🚀', max: '🌌' }[l] }),
                    h('span', { class: 'tt' }, [h('b', { text: T('bai.lvl_' + l) }), h('small', { text: T('bai.lvl_' + l + '_d') })]),
                    h('span', { class: 'ck', text: cfg.think === l ? '✓' : '' })
                ])
            ])));
        };
        drawLv();
        box.append(card(T('bai.r_think'), [lvls, effLevel() !== cfg.think ? h('div', { class: 'bai-warn', text: '⚠️ ' + T('bai.lvl_capped', { to: T('bai.lvl_' + effLevel()) }) }) : null, h('small', { class: 'bai-help', text: T('bai.r_think_d') })]));
        const memLab = h('b', { text: String(cfg.memory) });
        const mem = h('input', { class: 'bai-range', type: 'range', min: 2, max: 60, step: 1, value: cfg.memory });
        mem.addEventListener('input', () => { cfg.memory = Number(mem.value); memLab.textContent = String(cfg.memory); saveCfg(); });
        box.append(card(null, [h('div', { class: 'bai-row col' }, [h('div', { class: 'lb' }, [h('b', { text: T('bai.r_memory') + ': ' }), memLab, h('small', { text: T('bai.r_memory_d') })]), mem])]));
    }

    function chatCost(tk) { return ((tk.prompt || 0) / 1e6 * 0.24) + ((tk.completion || 0) / 1e6 * 0.24); }
    function estCtxTokens() {
        if (!S.chat || typeof AITokenManager === 'undefined') return 0;
        const hist = buildHistory(S.chat, S.chat.messages.length).slice(-cfg.memory);
        return AITokenManager.estimateTokens(hist) + AITokenManager.estimateTokens(personaText()) + (cfg.efficiency ? 20 : 900);
    }

    function tabToken(box) {
        box.append(h('h4', { text: T('bai.tab_token') }));
        box.append(card(null, [
            row(T('bai.tk_eff'), null, sw('efficiency', () => { renderChips(); })),
            h('div', { class: 'bai-warn', text: '⚠️ ' + T('bai.tk_eff_d') })
        ]));
        const effLab = h('small', { class: 'bai-help' });
        const updEff = () => { const total = cfg.maxTokens + reasonBudget(); effLab.textContent = T('bai.tk_effective', { n: fmtNum(reasonBudget()), total: fmtNum(total) }); };
        const lim = h('input', { class: 'bai-input', type: 'number', min: 128, max: 32768, step: 128, value: cfg.maxTokens, style: 'width:120px;' });
        lim.addEventListener('change', () => { cfg.maxTokens = clamp(Number(lim.value) || 2048, 128, 32768); lim.value = cfg.maxTokens; saveCfg(); updEff(); });
        const limRange = h('input', { class: 'bai-range', type: 'range', min: 128, max: 16384, step: 128, value: Math.min(cfg.maxTokens, 16384) });
        limRange.addEventListener('input', () => { cfg.maxTokens = Number(limRange.value); lim.value = cfg.maxTokens; saveCfg(); updEff(); });
        const bud = h('input', { class: 'bai-input', type: 'number', min: 0, step: 1000, value: cfg.chatBudget, style: 'width:140px;' });
        bud.addEventListener('change', () => { cfg.chatBudget = Math.max(0, Number(bud.value) || 0); bud.value = cfg.chatBudget; saveCfg(); drawStats(); });
        updEff();
        box.append(card(null, [
            h('div', { class: 'bai-row col' }, [h('div', { class: 'bai-row' }, [h('div', { class: 'lb' }, [h('b', { text: T('bai.tk_reply_limit') })]), lim]), limRange, effLab]),
            row(T('bai.tk_budget'), T('bai.tk_budget_d') + ' (' + T('bai.tk_unlimited') + ': 0)', bud)
        ]));

        const statsBox = h('div');
        box.append(card(T('bai.tk_usage'), [statsBox]));
        const stat = (val, lab) => h('div', { class: 'bai-stat' }, [h('b', { text: val }), h('span', { text: lab })]);
        function drawStats() {
            statsBox.textContent = '';
            const c = S.chat, tk = c ? c.tokens : null;
            const grp1 = h('div', { class: 'bai-stats' });
            if (tk) {
                grp1.append(stat(fmtNum(tk.prompt), T('bai.tk_this_chat') + ' · ' + T('bai.tk_prompt')),
                    stat(fmtNum(tk.completion), T('bai.tk_this_chat') + ' · ' + T('bai.tk_completion')),
                    stat(fmtNum(tk.total) + (tk.estimated ? ' ~' : ''), T('bai.tk_this_chat') + ' · ' + T('bai.tk_total') + (tk.estimated ? ' (' + T('bai.tk_estimated') + ')' : '')),
                    stat(fmtNum(tk.requests || 0), T('bai.tk_requests')));
                if (tk.last) grp1.append(stat(fmtNum((tk.last.prompt || 0) + (tk.last.completion || 0)), T('bai.tk_last') + (tk.last.estimated ? ' (' + T('bai.tk_estimated') + ')' : '')));
                grp1.append(stat('$' + chatCost(tk).toFixed(4), T('bai.tk_cost') + ' · ' + T('bai.tk_this_chat')));
            } else grp1.append(h('div', { class: 'bai-help', text: T('bai.tk_no_chat') }));
            statsBox.append(grp1);
            if (tk && cfg.chatBudget > 0) {
                const pct = clamp(tk.total / cfg.chatBudget * 100, 0, 100);
                statsBox.append(h('div', { style: 'margin-top:12px;' }, [
                    h('div', { class: 'bai-range-l' }, [h('span', { text: T('bai.tk_budget') }), h('span', { text: fmtNum(tk.total) + ' / ' + fmtNum(cfg.chatBudget) })]),
                    h('div', { class: 'bai-bar' }, [h('i', { class: pct > 85 ? 'hot' : '', style: 'width:' + pct + '%' })])
                ]));
            }
            const ctx = ctxLimit(), est = estCtxTokens(), cp = clamp(est / ctx * 100, 0, 100);
            statsBox.append(h('div', { style: 'margin-top:12px;' }, [
                h('div', { class: 'bai-range-l' }, [h('span', { text: T('bai.tk_context') }), h('span', { text: '~' + fmtNum(est) + ' / ' + fmtNum(ctx) })]),
                h('div', { class: 'bai-bar' }, [h('i', { class: cp > 85 ? 'hot' : '', style: 'width:' + Math.max(cp, est ? 1 : 0) + '%' })])
            ]));
            const grp2 = h('div', { class: 'bai-stats', style: 'margin-top:14px;' }, [
                stat(fmtNum(BerkeAI.totalTokensUsed || 0), T('bai.tk_all')),
                stat('$' + (BerkeAI.totalCost || 0).toFixed(4), T('bai.tk_cost') + ' · ' + T('bai.tk_all')),
                stat(fmtNum(S.session.prompt + S.session.completion), T('bai.tk_usage') + ' · session')
            ]);
            statsBox.append(grp2);
            const byP = BerkeAI.tokensByProvider || {}; const keys = Object.keys(byP).filter(k => byP[k]);
            if (keys.length) statsBox.append(h('div', { class: 'bai-stats', style: 'margin-top:10px;' }, keys.map(k => stat(fmtNum(byP[k]), T('bai.tk_by_provider') + ' · ' + ((providers()[k] || {}).label || k)))));
            if (tk) statsBox.append(h('div', { class: 'bai-btns', style: 'margin-top:12px;' }, [h('button', { class: 'bai-btn', type: 'button', text: '↺ ' + T('bai.tk_reset_chat'), onclick: () => { c.tokens = { prompt: 0, completion: 0, total: 0, requests: 0 }; Store.persist(); drawStats(); } })]));
        }
        drawStats();
        S.refreshStats = drawStats;
    }

    function tabData(box) {
        box.append(h('h4', { text: T('bai.tab_data') }));
        const saved = chats.filter(c => !c.temp && c.messages.some(m => !m.eph)).length;
        const fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => {
            const f = fileIn.files && fileIn.files[0]; fileIn.value = ''; if (!f) return;
            const rd = new FileReader();
            rd.onload = () => {
                try {
                    const arr = JSON.parse(String(rd.result));
                    if (!Array.isArray(arr)) throw new Error('bad');
                    let n = 0;
                    arr.forEach(c => {
                        if (!c || !Array.isArray(c.messages) || !c.messages.length) return;
                        const msgs = c.messages.filter(m => m && (m.role === 'user' || m.role === 'ai') && typeof m.text === 'string').map(m => ({ id: uid(), role: m.role, text: m.text, api: typeof m.api === 'string' ? m.api : undefined, ts: Number(m.ts) || Date.now(), att: Array.isArray(m.att) ? m.att.map(a => ({ kind: a && a.kind === 'image' ? 'image' : 'text', name: String(a && a.name || '') })) : null, meta: m.meta && typeof m.meta === 'object' ? { model: String(m.meta.model || ''), providerId: String(m.meta.providerId || ''), ms: Number(m.meta.ms) || 0, tokens: Number(m.meta.tokens) || 0 } : undefined }));
                        if (!msgs.length) return;
                        chats.push({ id: uid(), title: String(c.title || '').slice(0, 80), created: Number(c.created) || Date.now(), updated: Number(c.updated) || Date.now(), pinned: !!c.pinned, tokens: { prompt: 0, completion: 0, total: 0, requests: 0 }, messages: msgs });
                        n++;
                    });
                    Store.persist(); renderHistory(); renderSettings(); toast(T('bai.d_imported', { n }));
                } catch (e) { toast(T('bai.d_import_bad')); }
            };
            rd.readAsText(f);
        } });
        box.append(card(null, [
            row(T('bai.d_save'), T('bai.d_save_d'), sw('saveHistory', (on) => { if (S.chat && !S.chat.messages.length) S.chat.temp = !on; Store.persist(); })),
            h('div', { class: 'bai-help', text: T('bai.d_count', { n: saved }) }),
            h('div', { class: 'bai-btns' }, [
                h('button', { class: 'bai-btn', type: 'button', text: '⬇️ ' + T('bai.d_export_all'), onclick: () => download('berkeai_chats.json', JSON.stringify(chats.filter(c => !c.temp && c.messages.some(m => !m.eph)).map(c => ({ title: c.title, created: c.created, updated: c.updated, pinned: !!c.pinned, messages: c.messages.filter(m => !m.eph).map(m => ({ role: m.role, text: m.text, api: m.api, ts: m.ts, att: m.att, meta: m.meta })) })), null, 2), 'application/json') }),
                h('button', { class: 'bai-btn', type: 'button', text: '⬆️ ' + T('bai.d_import'), onclick: () => fileIn.click() }),
                fileIn
            ])
        ]));
        box.append(card(null, [
            h('div', { class: 'bai-btns' }, [
                h('button', { class: 'bai-btn dng', type: 'button', text: '🗑️ ' + T('bai.d_clear'), onclick: async () => {
                    const ok = (window.LiteUI && LiteUI.ask) ? await LiteUI.ask({ title: T('bai.d_clear'), message: T('bai.d_clear_confirm'), okLabel: T('bai.delete') }) : confirm(T('bai.d_clear_confirm'));
                    if (!ok) return;
                    chats = []; S.chat = newChatObj(); chats.unshift(S.chat); Store.persist(true); renderHistory(); renderSettings();
                } }),
                h('button', { class: 'bai-btn', type: 'button', text: '↺ ' + T('bai.d_reset'), onclick: async () => {
                    const ok = (window.LiteUI && LiteUI.ask) ? await LiteUI.ask({ title: T('bai.d_reset'), message: T('bai.d_reset_confirm'), okLabel: T('bai.ok') }) : confirm(T('bai.d_reset_confirm'));
                    if (!ok) return;
                    cfg = Object.assign({}, DEFAULTS, { models: {} }); saveCfg(); applyLook(); renderChips(); renderModelChip(); renderSettings();
                } })
            ])
        ]));
        box.append(card(null, [
            h('div', { class: 'bai-help', text: '🔒 ' + T('bai.d_privacy') }),
            h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '🛡️ ' + T('bai.d_open_fw'), onclick: () => { openApp('settings'); setTimeout(() => { try { if (typeof switchSettingsTab === 'function') switchSettingsTab('security'); } catch (e) {} }, 400); } })])
        ]));
    }

    function tabAbout(box) {
        box.append(h('h4', { text: 'BerkeAI' }));
        box.append(card(null, [
            h('div', { class: 'bai-help', text: T('bai.a_desc') }),
            row(T('bai.a_version'), null, h('span', { class: 'bai-chip', text: 'v' + (BerkeAI.version || '7') + ' · UI 2' }))
        ]));
        const rel = h('ul', { class: 'bai-list' }, ['bai.a_rel_settings', 'bai.a_rel_fw', 'bai.a_rel_perm', 'bai.a_rel_term', 'bai.a_rel_voice'].map(k => h('li', { text: T(k) })));
        box.append(card(T('bai.a_related'), [rel]));
        box.append(h('div', { class: 'bai-btns' }, [h('button', { class: 'bai-btn', type: 'button', text: '⌨️ ' + T('bai.a_open_widget'), onclick: async () => {
            try { await switchAiModeInWidget('cli'); const w = document.getElementById('ai-widget'); if (w && !w.classList.contains('active')) toggleAI(); } catch (e) {}
        } })]));
    }

    function onDocClick(e) { if (S.pop && !S.pop.contains(e.target)) closePop(); }
    function onDocKey(e) {
        if (!S.mounted || e.key !== 'Escape') return;
        if (!S.win || !document.body.contains(S.win) || !S.win.classList.contains('active')) return;
        if (S.pop) { closePop(); return; }
        if (S.settingsOpen) { closeSettings(); return; }
        if (S.el.side.classList.contains('open')) toggleSide(false);
    }

    async function mount(win, body) {
        if (S.mounted) unmount();
        S.win = win; S.el = {}; S.busy = false; S.settingsOpen = false; S.query = ''; S.att = null; S.pop = null;
        loadCfg();
        try { if (typeof ApiKeyManager !== 'undefined') await ApiKeyManager.init(curProvider()); } catch (e) {}
        await Store.load();
        build(body);
        S.mounted = true;
        document.addEventListener('click', onDocClick, true);
        document.addEventListener('keydown', onDocKey, true);
        S.chat = newChatObj(); chats.unshift(S.chat);
        renderChips(); renderModelChip(); renderChat(); renderHistory(); updateSend();
        setTimeout(() => { try { S.el.ta.focus(); } catch (e) {} }, 80);
        consumePending();
    }

    function unmount() {
        if (!S.mounted) return;
        S.mounted = false;
        try { if (S.busy) BerkeAI.abortCurrent(); } catch (e) {}
        stopMic();
        try { if (window.BerkeAIVoice) BerkeAIVoice.close(); } catch (e) {}
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
        document.removeEventListener('click', onDocClick, true);
        document.removeEventListener('keydown', onDocKey, true);
        clearTimeout(Store.timer);
        chats = chats.filter(c => c.messages.some(m => !m.eph));
        Store.persist(true);
        S.root = null; S.el = {}; S.win = null; S.chat = null; S.refreshStats = null;
        const tg = document.getElementById('ai-toggle'); if (tg) tg.classList.remove('active');
    }

    function consumePending() {
        const p = window.__baiPending;
        if (!p || !S.mounted) return;
        window.__baiPending = null;
        if (S.busy) { S.el.ta.value = p.text; autosize(); updateSend(); return; }
        if (p.send) { if (S.chat && S.chat.messages.some(m => !m.eph)) newChat(false); sendMessage(p.text); }
        else { S.el.ta.value = p.text; autosize(); updateSend(); try { S.el.ta.focus(); } catch (e) {} }
    }

    window.BerkeAIApp = {
        consumePending: consumePending,
        newChat: () => { if (S.mounted) newChat(true); },
        ask: (text) => { if (S.mounted) { window.__baiPending = { text: String(text), send: true }; consumePending(); } },
        _md: renderMarkdown, _temperature: temperature, _topP: topP
    };

    LiteApps.register('berkeai', {
        setup: (win, body) => { mount(win, body); },
        teardown: () => unmount()
    });
})();
