(function () {
    'use strict';

    const SPEECH_LANG = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
    const CFG_KEY = 'berkeos_voicechat_cfg';

    const V = {
        tr: {
            btn: 'Sesli konuşma', pick: 'Konuşma karakterini seç', start: 'Onayla ve Başlat',
            pick_hint: 'Bir karakter seçip başlat', listening: 'Dinliyorum…', thinking: 'Düşünüyor…',
            speaking: 'Konuşuyor… (kesmek için küreye dokun)', muted: 'Mikrofon kapalı', mute: 'Mikrofonu kapat', unmute: 'Mikrofonu aç',
            close: 'Kapat', change: 'Karakteri değiştir', settings: 'Ayarlar', silence: 'Sessizlik süresi (gönderme)', secs: 'sn',
            voice: 'Ses', auto: 'Otomatik', denied: 'Mikrofon izni verilmedi.', unsupported: 'Bu tarayıcı konuşma tanımayı desteklemiyor.',
            mic_err: 'Mikrofon hatası. Tekrar dene.', net_err: 'Konuşma tanıma servisine ulaşılamadı.', ai_err: 'Cevap alınamadı.',
            no_key: 'API anahtarı yok. Ayarlar > Yapay Zeka bölümünden ekle.', preview: 'Dinle'
        },
        en: {
            btn: 'Voice conversation', pick: 'Choose a conversation style', start: 'Confirm & Start',
            pick_hint: 'Pick a style and start', listening: 'Listening…', thinking: 'Thinking…',
            speaking: 'Speaking… (tap the orb to interrupt)', muted: 'Microphone off', mute: 'Mute microphone', unmute: 'Unmute microphone',
            close: 'Close', change: 'Change style', settings: 'Settings', silence: 'Silence before sending', secs: 's',
            voice: 'Voice', auto: 'Automatic', denied: 'Microphone permission was not granted.', unsupported: 'This browser does not support speech recognition.',
            mic_err: 'Microphone error. Try again.', net_err: 'Could not reach the speech recognition service.', ai_err: 'No reply received.',
            no_key: 'No API key. Add one in Settings > AI.', preview: 'Preview'
        },
        de: {
            btn: 'Sprachunterhaltung', pick: 'Wähle einen Gesprächsstil', start: 'Bestätigen & Starten',
            pick_hint: 'Stil wählen und starten', listening: 'Ich höre zu…', thinking: 'Denkt nach…',
            speaking: 'Spricht… (zum Unterbrechen die Kugel antippen)', muted: 'Mikrofon aus', mute: 'Mikrofon stummschalten', unmute: 'Mikrofon einschalten',
            close: 'Schließen', change: 'Stil ändern', settings: 'Einstellungen', silence: 'Stille vor dem Senden', secs: 's',
            voice: 'Stimme', auto: 'Automatisch', denied: 'Mikrofonzugriff wurde nicht erteilt.', unsupported: 'Dieser Browser unterstützt keine Spracherkennung.',
            mic_err: 'Mikrofonfehler. Versuche es erneut.', net_err: 'Spracherkennungsdienst nicht erreichbar.', ai_err: 'Keine Antwort erhalten.',
            no_key: 'Kein API-Schlüssel. Füge einen unter Einstellungen > KI hinzu.', preview: 'Anhören'
        },
        fr: {
            btn: 'Conversation vocale', pick: 'Choisis un style de conversation', start: 'Confirmer et démarrer',
            pick_hint: 'Choisis un style et démarre', listening: "Je t'écoute…", thinking: 'Réflexion…',
            speaking: 'Parle… (touche la sphère pour interrompre)', muted: 'Micro coupé', mute: 'Couper le micro', unmute: 'Activer le micro',
            close: 'Fermer', change: 'Changer de style', settings: 'Paramètres', silence: "Silence avant l'envoi", secs: 's',
            voice: 'Voix', auto: 'Automatique', denied: "L'accès au micro n'a pas été accordé.", unsupported: 'Ce navigateur ne prend pas en charge la reconnaissance vocale.',
            mic_err: 'Erreur de micro. Réessaie.', net_err: 'Service de reconnaissance vocale injoignable.', ai_err: 'Aucune réponse reçue.',
            no_key: "Pas de clé API. Ajoute-en une dans Paramètres > IA.", preview: 'Écouter'
        }
    };

    const CHARS = [
        { id: 'cheerful', emoji: '😄', color: '#ffb02e', rate: 1.12, pitch: 1.2, speed: 1.5,
          n: 'l.berkeai_voice.char_cheerful_name',
          d: 'l.berkeai_voice.char_cheerful_desc',
          trait: 'cheerful, upbeat and energetic' },
        { id: 'knowledgeable', emoji: '🎓', color: '#4da3ff', rate: 1.0, pitch: 1.0, speed: 1.0,
          n: 'l.berkeai_voice.char_knowledgeable_name',
          d: 'l.berkeai_voice.char_knowledgeable_desc',
          trait: 'knowledgeable, clear and informative' },
        { id: 'calm', emoji: '🌿', color: '#4CD97B', rate: 0.9, pitch: 0.92, speed: 0.6,
          n: 'l.berkeai_voice.char_calm_name',
          d: 'l.berkeai_voice.char_calm_desc',
          trait: 'calm, soothing and gentle' },
        { id: 'funny', emoji: '🤪', color: '#ff6b9d', rate: 1.15, pitch: 1.25, speed: 1.6,
          n: 'l.berkeai_voice.char_funny_name',
          d: 'l.berkeai_voice.char_funny_desc',
          trait: 'funny and witty, with a light joke' },
        { id: 'friendly', emoji: '🤗', color: '#a66cff', rate: 1.05, pitch: 1.1, speed: 1.1,
          n: 'l.berkeai_voice.char_friendly_name',
          d: 'l.berkeai_voice.char_friendly_desc',
          trait: 'warm and friendly, like a close friend' },
        { id: 'serious', emoji: '🧐', color: '#9aa2bd', rate: 0.95, pitch: 0.8, speed: 0.8,
          n: 'l.berkeai_voice.char_serious_name',
          d: 'l.berkeai_voice.char_serious_desc',
          trait: 'serious, professional and to the point' }
    ];

    const lang = () => (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr');
    const tx = (k) => (V[lang()] || V.tr)[k] || V.tr[k] || k;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    function h(tag, a, kids) {
        const e = document.createElement(tag);
        if (a) for (const k in a) {
            const v = a[k];
            if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k === 'html') e.innerHTML = v;
            else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v === true ? '' : v);
        }
        (kids || []).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }
    const SVG = {
        wave: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>',
        menu: '<svg viewBox="0 0 24 24"><path d="M4 9h16"/><path d="M4 15h11"/></svg>',
        sliders: '<svg viewBox="0 0 24 24"><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></svg>',
        mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>',
        micoff: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M3 3l18 18"/></svg>',
        close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
    };

    function loadCfg() {
        let c = {};
        try { c = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (e) {}
        return { silence: clamp(Number(c.silence) || 2, 1, 4), voice: c.voice || '', char: c.char || 'friendly' };
    }
    function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
    let cfg = loadCfg();

    function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    const rgb = (c, a) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')';
    const WHITE = [255, 255, 255];

    function plain(s) {
        return String(s || '')
            .replace(/```[\s\S]*?```/g, ' ')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
            .replace(/[*_`#>~|]/g, ' ')
            .replace(/\s+/g, ' ').trim();
    }

    const S = {
        open: false, root: null, ov: null, el: {}, opts: null,
        phase: 'pick', char: CHARS[4], muted: false, started: false,
        rec: null, paused: true, base: 0, lastLen: 0, heard: '', silTimer: null, fatal: false,
        stream: null, actx: null, analyser: null, buf: null, untrack: null,
        gen: 0, q: [], talking: false, askDone: true, hist: [],
        level: 0, pulse: 0, activity: 0, shift1: 0, shift2: 0, last: 0, raf: 0,
        col: [166, 108, 255], popOpen: false, netErr: 0
    };

    function charById(id) { return CHARS.find(c => c.id === id) || CHARS[4]; }

    function build() {
        const E = S.el = {};
        E.menuBtn = h('button', { class: 'bv-btn', type: 'button', title: tx('change'), html: SVG.menu, onclick: () => showPicker() });
        E.setBtn = h('button', { class: 'bv-btn', type: 'button', title: tx('settings'), html: SVG.sliders, onclick: (e) => { e.stopPropagation(); togglePop(); } });

        E.cards = CHARS.map(c => {
            const card = h('button', { class: 'bv-card', type: 'button', onclick: () => selectChar(c.id) }, [
                h('span', { class: 'bv-card-emoji', text: c.emoji }),
                h('span', { class: 'bv-card-name', text: tl(c.n) }),
                h('span', { class: 'bv-card-desc', text: tl(c.d) })
            ]);
            card.style.setProperty('--cc', c.color);
            card.dataset.id = c.id;
            return card;
        });
        E.pickTitle = h('div', { class: 'bv-pick-title', text: tx('pick') });
        E.startBtn = h('button', { class: 'bv-start', type: 'button', text: tx('start'), onclick: () => startSession() });
        E.pick = h('div', { class: 'bv-pick' }, [E.pickTitle, h('div', { class: 'bv-cards' }, E.cards), E.startBtn]);

        E.cloud1 = h('div', { class: 'bv-cloud bv-c1' });
        E.cloud2 = h('div', { class: 'bv-cloud bv-c2' });
        E.orb = h('div', { class: 'bv-orb' }, [E.cloud1, E.cloud2]);
        E.orbWrap = h('div', { class: 'bv-orbwrap', onclick: () => interrupt() }, [E.orb]);
        E.stage = h('div', { class: 'bv-stage' }, [E.orbWrap]);

        E.pill = h('div', { class: 'bv-pill' }, [h('span', { class: 'bv-pill-tx' })]);
        E.muteBtn = h('button', { class: 'bv-btn bv-btn-lg', type: 'button', title: tx('mute'), html: SVG.mic, onclick: () => toggleMute() });
        E.closeBtn = h('button', { class: 'bv-btn bv-btn-lg bv-close', type: 'button', title: tx('close'), html: SVG.close, onclick: () => close() });
        E.bottom = h('div', { class: 'bv-bottom' }, [E.pill, E.muteBtn, E.closeBtn]);

        E.pop = h('div', { class: 'bv-pop', hidden: true, onclick: (e) => e.stopPropagation() });

        S.ov = h('div', { class: 'bv' }, [
            h('div', { class: 'bv-top' }, [E.menuBtn, E.setBtn]),
            E.pick, E.stage, E.bottom, E.pop
        ]);
        S.ov.addEventListener('click', () => { if (S.popOpen) togglePop(false); });
    }

    function setPill(text, live) {
        const sp = S.el.pill && S.el.pill.firstChild; if (!sp) return;
        sp.textContent = text || '';
        S.el.pill.classList.toggle('live', !!live);
    }
    function setPhase(p) {
        S.phase = p;
        if (S.ov) S.ov.dataset.phase = p;
        if (p === 'listening') setPill(tx('listening'));
        else if (p === 'thinking') setPill(tx('thinking'));
        else if (p === 'speaking') setPill(tx('speaking'));
        else if (p === 'muted') setPill(tx('muted'));
        else if (p === 'pick') setPill(tx('pick_hint'));
    }
    function selectChar(id) {
        S.char = charById(id); cfg.char = S.char.id; saveCfg();
        S.el.cards.forEach(c => c.classList.toggle('sel', c.dataset.id === S.char.id));
        S.ov.style.setProperty('--cc', S.char.color);
    }
    function showPicker() {
        abortAll(); stopRec();
        S.started = false;
        S.ov.classList.remove('run');
        S.el.muteBtn.hidden = true; S.el.menuBtn.hidden = true;
        togglePop(false);
        setPhase('pick');
    }

    function togglePop(force) {
        const want = typeof force === 'boolean' ? force : !S.popOpen;
        S.popOpen = want; S.el.pop.hidden = !want;
        if (!want) return;
        const P = S.el.pop; P.textContent = '';
        const sv = h('span', { class: 'bv-val', text: cfg.silence.toFixed(1) + ' ' + tx('secs') });
        const rg = h('input', { type: 'range', min: '1', max: '4', step: '0.5', value: String(cfg.silence) });
        rg.addEventListener('input', () => { cfg.silence = Number(rg.value); sv.textContent = cfg.silence.toFixed(1) + ' ' + tx('secs'); saveCfg(); });
        const sel = h('select', {});
        sel.append(h('option', { value: '', text: tx('auto') }));
        voicesFor().forEach(v => { const o = h('option', { value: v.name, text: v.name }); if (v.name === cfg.voice) o.selected = true; sel.append(o); });
        sel.addEventListener('change', () => { cfg.voice = sel.value; saveCfg(); });
        P.append(
            h('label', {}, [h('span', { text: tx('silence') }), sv]), rg,
            h('label', {}, [h('span', { text: tx('voice') })]), sel
        );
    }
    function voicesFor() {
        try {
            const l = (SPEECH_LANG[lang()] || 'en-US').slice(0, 2).toLowerCase();
            return (speechSynthesis.getVoices() || []).filter(v => (v.lang || '').toLowerCase().startsWith(l));
        } catch (e) { return []; }
    }
    function pickVoice() {
        const vs = voicesFor();
        if (cfg.voice) { const f = vs.find(v => v.name === cfg.voice); if (f) return f; }
        return null;
    }

    async function ensureMic() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return 'unsupported';
        try {
            if (typeof AppPermissions !== 'undefined') {
                const a = await AppPermissions.request('berkeai', ['microphone']);
                if (!a.microphone) return 'denied';
            }
        } catch (e) {}
        if (S.stream || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'ok';
        try {
            S.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) {
                S.actx = new AC();
                const src = S.actx.createMediaStreamSource(S.stream);
                S.analyser = S.actx.createAnalyser(); S.analyser.fftSize = 512;
                S.buf = new Uint8Array(S.analyser.fftSize);
                src.connect(S.analyser);
            }
        } catch (e) {
            if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return 'denied';
        }
        try {
            if (typeof AppPermissions !== 'undefined' && AppPermissions.track) {
                S.untrack = AppPermissions.track('berkeai', 'microphone', { stop: () => close() });
            }
        } catch (e) {}
        return 'ok';
    }
    function dropAnalyser() {
        try { if (S.stream) S.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        try { if (S.actx) S.actx.close(); } catch (e) {}
        S.stream = null; S.actx = null; S.analyser = null; S.buf = null;
    }
    function micLevel() {
        if (!S.analyser) return 0;
        try {
            if (S.actx && S.actx.state === 'suspended') S.actx.resume();
            S.analyser.getByteTimeDomainData(S.buf);
            let sum = 0;
            for (let i = 0; i < S.buf.length; i++) { const v = (S.buf[i] - 128) / 128; sum += v * v; }
            return clamp(Math.sqrt(sum / S.buf.length) * 5, 0, 1);
        } catch (e) { return 0; }
    }

    function stopRec() {
        clearTimeout(S.silTimer); S.silTimer = null;
        const r = S.rec; S.rec = null; S.paused = true; S.lastLen = 0; S.base = 0;
        if (r) { r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch (e) {} }
    }
    function listen() {
        if (!S.open || !S.started) return;
        if (S.muted) { setPhase('muted'); return; }
        resumeRec();
    }
    function pauseRec() {
        S.paused = true;
        clearTimeout(S.silTimer); S.silTimer = null;
    }
    function resumeRec() {
        clearTimeout(S.silTimer); S.silTimer = null;
        S.heard = '';
        S.base = S.lastLen;
        S.paused = false;
        setPhase('listening');
        if (!S.rec) startRec();
    }
    function startRec() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR || S.fatal) return;
        const rec = new SR();
        rec.lang = SPEECH_LANG[lang()] || 'en-US';
        rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = (ev) => {
            S.lastLen = ev.results.length;
            if (S.paused || S.phase !== 'listening') return;
            let txt = '';
            for (let i = Math.min(S.base, ev.results.length); i < ev.results.length; i++) txt += ev.results[i][0].transcript;
            txt = txt.trim();
            if (!txt) return;
            S.netErr = 0; S.heard = txt; S.activity = 1;
            setPill(txt, true);
            clearTimeout(S.silTimer);
            S.silTimer = setTimeout(commit, cfg.silence * 1000);
        };
        rec.onerror = (ev) => {
            const er = ev && ev.error;
            if (er === 'not-allowed' || er === 'service-not-allowed') { S.fatal = true; setPill(tx('denied')); }
            else if (er === 'audio-capture') { dropAnalyser(); }
            else if (er === 'network') { S.netErr++; if (S.netErr >= 3) { S.fatal = true; setPill(tx('net_err')); } }
        };
        rec.onend = () => {
            if (S.rec !== rec) return;
            S.rec = null; S.lastLen = 0; S.base = 0;
            if (S.paused || S.phase !== 'listening' || !S.open || S.fatal) return;
            if (S.heard) { commit(); return; }
            setTimeout(() => { if (S.phase === 'listening' && S.open && !S.rec && !S.muted && !S.paused) startRec(); }, 250);
        };
        S.rec = rec; S.lastLen = 0; S.base = 0;
        try { rec.start(); } catch (e) { S.rec = null; setPill(tx('mic_err')); }
    }
    function commit() {
        clearTimeout(S.silTimer); S.silTimer = null;
        const text = (S.heard || '').trim();
        if (!text || S.phase !== 'listening') return;
        S.heard = '';
        pauseRec();
        ask(text);
    }

    function systemText() {
        return 'You are BerkeAI in a live spoken voice conversation. Answer in a ' + S.char.trait +
            ' way, briefly (1 to 3 short sentences). Output plain spoken text only: no markdown, lists, code, emojis or symbols. ' +
            "Always reply in the same language the user speaks.";
    }
    async function ask(text) {
        const gen = ++S.gen;
        S.q = []; S.talking = false; S.askDone = false;
        setPhase('thinking'); setPill(text, true);
        const base = (S.opts && S.opts.getBase && S.opts.getBase()) || {};
        const o = {
            mode: 'ai', provider: base.provider, model: base.model, temperature: 0.8, maxTokens: 350,
            reasoning: 'none', maxHistory: 8, history: S.hist.slice(-8), noTools: true, systemOverride: systemText()
        };
        const prompt = 'Reply in a ' + S.char.trait + ' way, briefly: ' + text;
        let buf = '', all = '';
        const onChunk = (d) => {
            if (gen !== S.gen) return;
            all += d; buf += d;
            buf = drain(buf, false);
        };
        let res;
        try { res = await BerkeAI.ask(prompt, {}, onChunk, null, o); }
        catch (e) { res = { success: false, error: 'EXC', message: String(e && e.message || e) }; }
        if (gen !== S.gen || !S.open) return;
        S.askDone = true;
        if (res && res.success) {
            const reply = res.reply || all || '';
            S.hist.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
            if (!all) buf = reply;
            drain(buf, true);
            if (!S.talking && !S.q.length) afterSpeech();
        } else {
            const e = res && res.error;
            setPill(e === 'API_KEY_MISSING' ? tx('no_key') : tx('ai_err'));
            setTimeout(() => { if (gen === S.gen && S.open) listen(); }, 1800);
        }
    }
    function drain(buf, final) {
        let m;
        for (;;) {
            m = buf.match(/^([\s\S]*?[.!?…]+["”')\]]*)\s+/) || buf.match(/^([^\n]+)\n+/);
            if (!m) break;
            enqueue(m[1]); buf = buf.slice(m[0].length);
        }
        if (!final && buf.length > 200) {
            const i = buf.lastIndexOf(', ');
            if (i > 60) { enqueue(buf.slice(0, i + 1)); buf = buf.slice(i + 2); }
        }
        if (final && buf.trim()) { enqueue(buf); buf = ''; }
        return buf;
    }

    function enqueue(s) {
        s = plain(s); if (!s) return;
        S.q.push(s);
        if (!S.talking) pump(S.gen);
    }
    function pump(gen) {
        if (gen !== S.gen || !S.open) return;
        if (!S.q.length) { S.talking = false; if (S.askDone) afterSpeech(); return; }
        if (!('speechSynthesis' in window)) { S.q = []; S.talking = false; afterSpeech(); return; }
        S.talking = true;
        if (S.phase !== 'speaking') { setPhase('speaking'); }
        const u = new SpeechSynthesisUtterance(S.q.shift());
        u.lang = SPEECH_LANG[lang()] || 'en-US';
        u.rate = S.char.rate; u.pitch = S.char.pitch;
        const v = pickVoice(); if (v) u.voice = v;
        u.onboundary = () => { S.pulse = 1; };
        u.onend = u.onerror = () => { if (gen === S.gen) pump(gen); };
        try { speechSynthesis.speak(u); } catch (e) { pump(gen); }
    }
    function afterSpeech() {
        if (!S.open || !S.started) return;
        setTimeout(() => { if (S.open && S.started && !S.talking && S.askDone && !S.q.length) listen(); }, 250);
    }
    function abortAll() {
        S.gen++; S.q = []; S.talking = false; S.askDone = true;
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    }
    function interrupt() {
        if (!S.started) return;
        if (S.phase === 'thinking') { try { BerkeAI.abortCurrent(); } catch (e) {} }
        if (S.phase === 'speaking' || S.phase === 'thinking') { abortAll(); listen(); }
    }
    function toggleMute() {
        if (!S.started) return;
        S.muted = !S.muted;
        S.el.muteBtn.innerHTML = S.muted ? SVG.micoff : SVG.mic;
        S.el.muteBtn.title = S.muted ? tx('unmute') : tx('mute');
        S.el.muteBtn.classList.toggle('off', S.muted);
        if (S.muted) { stopRec(); if (S.phase === 'listening') setPhase('muted'); }
        else if (S.phase === 'muted') listen();
    }

    async function startSession() {
        S.el.startBtn.disabled = true;
        const r = await ensureMic();
        S.el.startBtn.disabled = false;
        if (r !== 'ok') { setPill(tx(r === 'unsupported' ? 'unsupported' : 'denied')); return; }
        S.fatal = false; S.netErr = 0; S.muted = false; S.hist = []; S.started = true;
        S.el.muteBtn.hidden = false; S.el.menuBtn.hidden = false;
        S.el.muteBtn.innerHTML = SVG.mic; S.el.muteBtn.classList.remove('off');
        S.ov.classList.add('run');
        try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch (e) {}
        listen();
    }

    function frame(now) {
        if (!S.open) return;
        S.raf = requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - (S.last || now)) / 1000); S.last = now;
        const E = S.el, ph = S.phase, ch = S.char;
        let target = 0.04 + 0.03 * Math.sin(now / 900), spd = 0.6;
        if (ph === 'listening') {
            const ml = S.analyser ? micLevel() : 0;
            target = Math.max(target, ml, S.activity * 0.45); S.activity *= 0.93;
            spd = 0.8 + S.level * 3;
        } else if (ph === 'speaking') {
            target = 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(now / 95 + Math.sin(now / 370) * 3)) + S.pulse * 0.25 + Math.random() * 0.06;
            S.pulse *= 0.9; spd = 2;
        } else if (ph === 'thinking') {
            target = 0.1 + 0.08 * Math.sin(now / 350); spd = 1.3;
        } else if (ph === 'muted') { target = 0.02; spd = 0.3; }
        S.level += (target - S.level) * 0.22;

        const tc = hexRgb(ch.color);
        S.col = [S.col[0] + (tc[0] - S.col[0]) * 0.08, S.col[1] + (tc[1] - S.col[1]) * 0.08, S.col[2] + (tc[2] - S.col[2]) * 0.08];
        const c1 = S.col, c2 = mix(c1, WHITE, 0.55), c3 = mix(c1, WHITE, 0.88), c4 = mix(c1, WHITE, 0.72);
        const st = E.orb.style;
        st.background = 'linear-gradient(180deg,' + rgb(c1) + ' 0%,' + rgb(c2) + ' 36%,' + rgb(c3) + ' 52%,' + rgb(c4) + ' 76%,' + rgb(mix(c1, WHITE, 0.62)) + ' 100%)';
        st.boxShadow = '0 0 ' + Math.round(40 + S.level * 130) + 'px ' + rgb(c1, clamp(0.25 + S.level * 0.9, 0, 0.8));
        E.orbWrap.style.transform = 'scale(' + (1 + clamp(S.level, 0, 1.2) * 0.42).toFixed(3) + ')';

        const f = ch.speed * spd;
        S.shift1 += dt * 34 * f; S.shift2 -= dt * 21 * f;
        E.cloud1.style.backgroundPositionX = S.shift1.toFixed(1) + 'px';
        E.cloud2.style.backgroundPositionX = S.shift2.toFixed(1) + 'px';
    }

    function onKey(e) {
        if (!S.open) return;
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (S.popOpen) togglePop(false); else close(); }
    }

    function open(root, opts) {
        if (S.open || !root) return;
        cfg = loadCfg();
        S.opts = opts || {}; S.root = root; S.open = true; S.started = false; S.muted = false;
        S.char = charById(cfg.char);
        S.col = hexRgb(S.char.color).slice();
        build();
        root.append(S.ov);
        selectChar(S.char.id);
        S.el.muteBtn.hidden = true; S.el.menuBtn.hidden = true;
        setPhase('pick');
        document.addEventListener('keydown', onKey, true);
        S.last = 0; S.raf = requestAnimationFrame(frame);
    }
    function close() {
        if (!S.open) return;
        S.open = false;
        try { if (S.phase === 'thinking') BerkeAI.abortCurrent(); } catch (e) {}
        abortAll(); stopRec(); dropAnalyser();
        try { if (typeof S.untrack === 'function') S.untrack(); } catch (e) {}
        S.untrack = null;
        cancelAnimationFrame(S.raf);
        document.removeEventListener('keydown', onKey, true);
        if (S.ov) S.ov.remove();
        S.ov = null; S.el = {}; S.started = false; S.popOpen = false; S.hist = [];
    }

    window.BerkeAIVoice = { open: open, close: close, isOpen: () => S.open, label: () => tx('btn'), icon: SVG.wave };
})();
