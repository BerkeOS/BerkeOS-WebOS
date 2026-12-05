(function () {
    'use strict';

    const CFG_KEY = 'berkeos_assistant_cfg';
    const DEF = { wake: false, hotkey: true, speak: true, silence: 1.6, offline: false, skin: 'classic' };
    const SKINS = ['classic', 'siri', 'spotlight', 'wave', 'bubble'];
    const LANGS = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    const D = {
        tr: {
            title: 'BerkeAI', listening: 'Dinliyorum…', thinking: 'Düşünüyor…', speaking: 'Konuşuyor…', muted: 'Mikrofon kapalı',
            hint: 'Bir şey sor ya da "Not defterini aç" de', ph: 'Yaz veya konuş…', send: 'Gönder', mute: 'Mikrofonu kapat', unmute: 'Mikrofonu aç',
            close: 'Kapat', denied: 'Mikrofon izni verilmedi. Yazarak devam edebilirsin.', unsupported: 'Bu tarayıcı konuşma tanımayı desteklemiyor. Yazarak devam edebilirsin.',
            mic_err: 'Mikrofon hatası.', net_err: 'Konuşma tanıma servisine ulaşılamadı.', ai_err: 'Cevap alınamadı.',
            no_key: 'Groq API anahtarı yok. Ayarlar > Yapay Zeka bölümünden ekle.', locked: 'Kilitli: BerkeAI Asistan için Ayarlar > Yapay Zeka bölümüne Groq API anahtarı ekle.', locked_ph: 'Groq anahtarı gerekli',
            scr_fail: 'Ekranı göremedim. Ekran paylaşım iznini vermeyi dene.', off_note: 'Şu an internetsiz, hazır cevaplarla çalışıyor.', off_unknown: 'İnternet yokken bunu yapamam. Uygulama açabilir, saati ve tarihi söyleyebilirim.',
            off_nostt: 'İnternetsiz ses tanıma bu tarayıcıda yok. Yazarak komut verebilirsin.', off_nopack: 'Çevrimdışı ses tanıma için dil paketi gerekli. Yazarak devam edebilirsin.',
            c_time: 'Saat {t}.', c_date: 'Bugün {d}.', c_hello: 'Merhaba! Nasıl yardımcı olabilirim?', c_how: 'İyiyim, teşekkürler! Sen nasılsın?', c_thanks: 'Rica ederim!',
            c_who: 'Ben BerkeAI, BerkeOS asistanıyım.', c_help: 'İnternetsiz uygulama açabilir, saati ve tarihi söyleyebilirim. Örneğin: not defterini aç.', opening: '{app} açılıyor.', wake_on: 'BerkeAI dinlemede',
            wake_blocked: 'Uyandırma kelimesi için mikrofon izni gerekli.', wake_err: 'Uyandırma kelimesi servisine ulaşılamadı, kapatıldı.'
        },
        en: {
            title: 'BerkeAI', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Speaking…', muted: 'Microphone off',
            hint: 'Ask something or say "Open Notepad"', ph: 'Type or speak…', send: 'Send', mute: 'Mute microphone', unmute: 'Unmute microphone',
            close: 'Close', denied: 'Microphone permission was not granted. You can type instead.', unsupported: 'This browser does not support speech recognition. You can type instead.',
            mic_err: 'Microphone error.', net_err: 'Could not reach the speech recognition service.', ai_err: 'No reply received.',
            no_key: 'No Groq API key. Add one in Settings > AI.', locked: 'Locked: add a Groq API key in Settings > AI to use the BerkeAI Assistant.', locked_ph: 'Groq key required',
            scr_fail: "I couldn't see the screen. Try allowing screen sharing.", off_note: 'Offline now — running with ready-made answers.', off_unknown: "I can't do that without internet. I can open apps and tell the time and date.",
            off_nostt: 'Offline speech recognition is not available in this browser. You can type commands.', off_nopack: 'Offline speech recognition needs a language pack. You can type instead.',
            off_other: 'BerkeAI is currently running in English (offline, ready-made answers).',
            c_time: "It's {t}.", c_date: 'Today is {d}.', c_hello: 'Hello! How can I help?', c_how: "I'm good, thanks! How are you?", c_thanks: "You're welcome!",
            c_who: "I'm BerkeAI, the BerkeOS assistant.", c_help: 'Offline I can open apps and tell the time and date. For example: open Notepad.', opening: 'Opening {app}.', wake_on: 'BerkeAI is listening',
            wake_blocked: 'The wake word needs microphone permission.', wake_err: 'Could not reach the wake word service, turned off.'
        },
        de: {
            title: 'BerkeAI', listening: 'Ich höre zu…', thinking: 'Denkt nach…', speaking: 'Spricht…', muted: 'Mikrofon aus',
            hint: 'Frag etwas oder sag "Öffne Rechner"', ph: 'Tippen oder sprechen…', send: 'Senden', mute: 'Mikrofon stummschalten', unmute: 'Mikrofon einschalten',
            close: 'Schließen', denied: 'Mikrofonzugriff nicht erteilt. Du kannst tippen.', unsupported: 'Dieser Browser unterstützt keine Spracherkennung. Du kannst tippen.',
            mic_err: 'Mikrofonfehler.', net_err: 'Spracherkennungsdienst nicht erreichbar.', ai_err: 'Keine Antwort erhalten.',
            no_key: 'Kein Groq-API-Schlüssel. Füge einen unter Einstellungen > KI hinzu.', locked: 'Gesperrt: Füge unter Einstellungen > KI einen Groq-API-Schlüssel hinzu.', locked_ph: 'Groq-Schlüssel nötig', opening: '{app} wird geöffnet.', wake_on: 'BerkeAI hört zu',
            wake_blocked: 'Das Aktivierungswort braucht Mikrofonzugriff.', wake_err: 'Aktivierungswort-Dienst nicht erreichbar, ausgeschaltet.'
        },
        fr: {
            title: 'BerkeAI', listening: "Je t'écoute…", thinking: 'Réflexion…', speaking: 'Parle…', muted: 'Micro coupé',
            hint: 'Pose une question ou dis "Ouvre le Bloc-notes"', ph: 'Écris ou parle…', send: 'Envoyer', mute: 'Couper le micro', unmute: 'Activer le micro',
            close: 'Fermer', denied: "L'accès au micro n'a pas été accordé. Tu peux écrire.", unsupported: 'Ce navigateur ne prend pas en charge la reconnaissance vocale. Tu peux écrire.',
            mic_err: 'Erreur de micro.', net_err: 'Service de reconnaissance vocale injoignable.', ai_err: 'Aucune réponse reçue.',
            no_key: "Pas de clé API Groq. Ajoutes-en une dans Paramètres > IA.", locked: "Verrouillé : ajoute une clé API Groq dans Paramètres > IA.", locked_ph: 'Clé Groq requise', opening: 'Ouverture de {app}.', wake_on: 'BerkeAI écoute',
            wake_blocked: "Le mot d'activation nécessite l'accès au micro.", wake_err: "Service du mot d'activation injoignable, désactivé."
        }
    };

    const APPS = [
        [['not defteri', 'notepad', 'bloc-notes'], 'notepad', 'Not Defteri'],
        [['hesap makinesi', 'calculator', 'rechner', 'calculatrice'], 'calculator', 'Hesap Makinesi'],
        [['tarayıcı', 'tarayici', 'browser', 'internet', 'navigateur'], 'browser', 'Tarayıcı'],
        [['dosya gezgini', 'gezgin', 'explorer', 'file explorer', 'dateien'], 'explorer', 'Dosya Gezgini'],
        [['ayarlar', 'settings', 'einstellungen', 'paramètres', 'parametres'], 'settings', 'Ayarlar'],
        [['müzik', 'muzik', 'music', 'musik', 'musique'], 'music', 'Müzik'],
        [['terminal'], 'terminal', 'Terminal'],
        [['görev yöneticisi', 'gorev yoneticisi', 'task manager'], 'taskmgr', 'Görev Yöneticisi'],
        [['takvim', 'calendar', 'kalender', 'calendrier'], 'calendar', 'Takvim'],
        [['paint', 'boya', 'fotoğraf editörü', 'photo editor'], 'paint', 'Fotoğraf Editörü'],
        [['sunum','slayt','presentation','slides'], 'presentation', 'Sunum'],
        [['kod editörü', 'kod editoru', 'code editor'], 'codeeditor', 'Kod Editörü'],
        [['fotoğraf', 'fotograf', 'resim görüntüleyici', 'photo viewer'], 'photoviewer', 'Fotoğraflar'],
        [['yapışkan not', 'yapiskan not', 'sticky notes'], 'stickynotes', 'Yapışkan Notlar'],
        [['mağaza', 'magaza', 'market', 'berkedw'], 'dw', 'BerkeDW'],
        [['satranç', 'satranc', 'chess', 'schach', 'échecs'], 'chess', 'Satranç'],
        [['berkeoyun', 'oyunlar', 'games'], 'berkeoyun', 'BerkeOyun']
    ];
    const OPEN_VERBS = ['aç', 'ac', 'açar mısın', 'açarmısın', 'açar mı', 'açarmı', 'açabilir misin', 'açabilirmisin', 'açabilir mi', 'açıver', 'açıyor musun', 'açalım', 'açın', 'açmanı', 'açsana', 'başlat', 'baslat', 'çalıştır', 'calistir', 'open', 'launch', 'start', 'öffne', 'öffnen', 'starte', 'ouvre', 'ouvrir', 'lance'];

    const OPEN_VERB = new RegExp('(?:^|\\s)(?:' + OPEN_VERBS.map(v => fold(v)).join('|') + ')(?=\\s|$)');
    const lang = () => { try { return (typeof getCurrentLang === 'function' && getCurrentLang()) || 'tr'; } catch (e) { return 'tr'; } };
    const isOffline = () => (typeof navigator !== 'undefined' && navigator.onLine === false) || !!(typeof cfg !== 'undefined' && cfg.offline);
    const ulang = () => { const l = lang(); return (isOffline() && l !== 'tr' && l !== 'en') ? 'en' : l; };
    const tx = (k, vars) => {
        let s = (D[ulang()] || D.en)[k] || D.en[k] || k;
        if (vars) Object.keys(vars).forEach(v => { s = s.replace('{' + v + '}', vars[v]); });
        return s;
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    async function hasGroqKey() {
        try {
            if (typeof ApiKeyManager === 'undefined') return false;
            if (ApiKeyManager.init) await ApiKeyManager.init('groq');
            return ApiKeyManager.getAll('groq').some(k => k && String(k).trim());
        } catch (e) { return false; }
    }

    function loadCfg() {
        try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); }
    }
    let cfg = loadCfg();
    function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }

    const A = {
        open: false, phase: 'idle', hist: [], stream: null, actx: null, an: null, buf: null,
        rec: null, paused: true, heard: '', silT: null, idleT: null, gen: 0, q: [], talking: false, askDone: true,
        muted: false, locked: false, level: 0, act: 0, raf: 0, el: null, fatal: false, netErr: 0, lastLen: 0, base: 0, untrack: null, turns: 0
    };
    const W = {
        rec: null, status: 'off', untrack: null, blocked: false, netErr: 0, fast: 0, startedAt: 0,
        others: new Set(), hitT: 0, resumeT: 0, locked: false
    };
    const listeners = new Set();
    function setWakeStatus(s) { if (W.status === s) return; W.status = s; listeners.forEach(f => { try { f(s); } catch (e) {} }); }

    function fold(str) {
        let o = '';
        for (const ch of String(str || '')) {
            let c = (ch === 'I' || ch === '\u0130' || ch === '\u0131') ? 'i' : ch.toLowerCase();
            if (c.length !== ch.length) c = ch;
            if (/[\u2019'`\u00b4.,!?;:"\u201c\u201d()\-]/.test(c)) c = ' ';
            o += c;
        }
        return o;
    }
    const WAKE_RE = /(?:^|\s)(?:(?:hey|hay|hi|selam|merhaba|ok|okay|ey)\s{1,2})?berke\s{0,2}(?:a\s?i|ai|ay|ey\s?ay|e\s?ay|eay|yapay\s{0,2}zeka|yapay\s{0,2}zek\u00e2|ei\s?ay)(?=\s|$)|(?:^|\s)(?:hey|hay|hi|ey|ok|okay)\s{1,2}berke(?=\s|$)/;
    function matchWake(raw) {
        const f = fold(raw);
        const m = WAKE_RE.exec(f);
        if (!m) return null;
        return { rest: String(raw).slice(m.index + m[0].length).replace(/^[\s,.:;!?-]+/, '').trim() };
    }

    function isLocked() {
        try {
            const tb = document.getElementById('taskbar');
            if (!tb) return true;
            const cs = getComputedStyle(tb);
            if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return true;
            const pw = document.querySelectorAll('input[type=password]');
            for (let i = 0; i < pw.length; i++) { if (pw[i].offsetParent !== null) return true; }
        } catch (e) {}
        return false;
    }

    function patchSR() {
        const ctors = [window.SpeechRecognition, window.webkitSpeechRecognition].filter((c, i, a) => c && a.indexOf(c) === i);
        ctors.forEach(C => {
            if (!C.prototype || C.prototype.__bkPatched) return;
            const orig = C.prototype.start;
            C.prototype.start = function () {
                if (this.__bk) return orig.apply(this, arguments);
                const self = this, args = arguments;
                W.others.add(self);
                const done = () => { if (W.others.delete(self)) wakeMaybeResume(); };
                try { self.addEventListener('end', done); self.addEventListener('error', () => setTimeout(done, 60)); } catch (e) {}
                if (W.rec) {
                    wakeStop('other');
                    setTimeout(() => {
                        try { orig.apply(self, args); } catch (e) { done(); try { self.dispatchEvent(new Event('error')); } catch (_) {} }
                    }, 240);
                    return;
                }
                try { return orig.apply(self, args); } catch (e) { done(); throw e; }
            };
            C.prototype.__bkPatched = true;
        });
    }

    function wakeCanRun() {
        return !!(SR && cfg.wake && !W.blocked && !A.open && W.others.size === 0 && !document.hidden && !W.locked);
    }

    function wakeStart() {
        if (!SR) { setWakeStatus('unsupported'); return; }
        if (!cfg.wake) { setWakeStatus('off'); return; }
        if (W.rec) return;
        if (!wakeCanRun()) { if (W.status !== 'blocked' && W.status !== 'error') setWakeStatus('paused'); return; }
        const rec = new SR();
        rec.__bk = true;
        rec.lang = LANGS[ulang()] || 'en-US';
        if (isOffline() && 'processLocally' in rec) rec.processLocally = true;
        rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 3;
        rec.onresult = (ev) => {
            W.netErr = 0;
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
                const r = ev.results[i];
                for (let j = 0; j < r.length; j++) {
                    const m = matchWake(r[j].transcript);
                    if (m) { wakeHit(m.rest, r.isFinal); return; }
                }
            }
        };
        rec.onerror = (ev) => {
            const er = ev && ev.error;
            if (er === 'not-allowed' || er === 'service-not-allowed') {
                W.blocked = true; setWakeStatus('blocked');
                try { showNotification('🎤 BerkeAI', tx('wake_blocked'), '🎤'); } catch (e) {}
            } else if (er === 'network') {
                W.netErr++;
                if (W.netErr >= 4) {
                    W.blocked = true; setWakeStatus('error');
                    try { showNotification('🎤 BerkeAI', tx('wake_err'), '🎤'); } catch (e) {}
                }
            } else if (er === 'audio-capture') { setWakeStatus('error'); }
        };
        rec.onend = () => {
            if (W.rec !== rec) return;
            W.rec = null; wakeUntrack();
            const quick = Date.now() - W.startedAt < 1500;
            W.fast = quick ? Math.min(W.fast + 1, 5) : 0;
            if (wakeCanRun()) {
                clearTimeout(W.resumeT);
                W.resumeT = setTimeout(wakeStart, quick ? Math.min(8000, 400 * Math.pow(2, W.fast)) : 250);
            } else if (W.status === 'listening') setWakeStatus('paused');
        };
        W.rec = rec; W.startedAt = Date.now();
        try {
            rec.start();
            setWakeStatus('listening');
            try {
                if (typeof AppPermissions !== 'undefined' && AppPermissions.track) {
                    W.untrack = AppPermissions.track('berkeai', 'microphone', { stop: () => { cfg.wake = false; saveCfg(); wakeStop('user'); setWakeStatus('off'); } });
                }
            } catch (e) {}
        } catch (e) { W.rec = null; setWakeStatus('error'); }
    }
    function wakeUntrack() { try { if (typeof W.untrack === 'function') W.untrack(); } catch (e) {} W.untrack = null; }
    function wakeStop(why) {
        clearTimeout(W.hitT); W.hitT = 0; clearTimeout(W.resumeT);
        const r = W.rec; W.rec = null; wakeUntrack();
        if (r) { r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch (e) {} }
        if (why !== 'keep') setWakeStatus(cfg.wake && SR ? (W.blocked ? W.status : 'paused') : (SR ? 'off' : 'unsupported'));
    }
    function wakeMaybeResume() {
        clearTimeout(W.resumeT);
        if (!cfg.wake) return;
        W.resumeT = setTimeout(wakeStart, 380);
    }
    function wakeHit(rest, final) {
        clearTimeout(W.hitT);
        if (A.open) return;
        if (final) { W.hitT = 0; wakeTrigger(rest); return; }
        W.hitT = setTimeout(() => { W.hitT = 0; wakeTrigger(rest); }, rest ? 1400 : 650);
    }
    function wakeTrigger(rest) {
        if (A.open || !cfg.wake) return;
        wakeStop('trigger');
        open({ initial: rest, source: 'wake' });
    }

    function h(tag, attrs, kids) {
        const e = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(k => {
            if (k === 'class') e.className = attrs[k];
            else if (k === 'text') e.textContent = attrs[k];
            else if (k === 'html') e.innerHTML = attrs[k];
            else e.setAttribute(k, attrs[k]);
        });
        (kids || []).forEach(c => c && e.append(c));
        return e;
    }
    const IC = {
        mic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
        micoff: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M9 9v2a3 3 0 0 0 5 2.2M15 9.3V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.3M19 11a7 7 0 0 1-.6 2.8M12 18v3"/></svg>',
        x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
    };

    function build() {
        const E = {};
        E.glow = h('div', { class: 'bk-ast-glow' });
        E.orb = h('div', { class: 'bk-ast-orb' });
        E.orbWrap = h('div', { class: 'bk-ast-orbwrap' }, [E.orb]);
        E.wave = h('div', { class: 'bk-ast-wave', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () => h('span')));
        E.status = h('div', { class: 'bk-ast-status' });
        E.you = h('div', { class: 'bk-ast-you' });
        E.reply = h('div', { class: 'bk-ast-reply' });
        E.input = h('input', { class: 'bk-ast-input', type: 'text', placeholder: tx('ph'), autocomplete: 'off', 'aria-label': tx('ph') });
        E.sendBtn = h('button', { class: 'bk-ast-btn bk-ast-send', type: 'submit', title: tx('send'), html: IC.send });
        E.form = h('form', { class: 'bk-ast-form' }, [E.input, E.sendBtn]);
        E.muteBtn = h('button', { class: 'bk-ast-btn', type: 'button', title: tx('mute'), html: IC.mic });
        E.closeBtn = h('button', { class: 'bk-ast-btn', type: 'button', title: tx('close'), html: IC.x });
        E.body = h('div', { class: 'bk-ast-body' }, [E.status, E.you, E.reply, E.form]);
        E.actions = h('div', { class: 'bk-ast-actions' }, [E.muteBtn, E.closeBtn]);
        E.card = h('div', { class: 'bk-ast-card' }, [E.wave, E.orbWrap, E.body, E.actions]);
        E.root = h('div', { class: 'bk-ast', role: 'dialog', 'aria-label': tx('title'), 'data-phase': 'idle', 'data-skin': SKINS.includes(cfg.skin) ? cfg.skin : 'classic' }, [E.glow, E.card]);
        E.closeBtn.addEventListener('click', () => close());
        E.muteBtn.addEventListener('click', toggleMute);
        E.form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const v = E.input.value.trim(); if (!v) return;
            E.input.value = '';
            interrupt(true); stopRec(); ask(v);
        });
        E.input.addEventListener('focus', () => clearIdle());
        E.orbWrap.addEventListener('click', () => { if (A.phase === 'speaking' || A.phase === 'thinking') interrupt(); });
        A.el = E;
        return E;
    }

    function place() {
        const E = A.el; if (!E) return;
        let bottom = 22;
        try {
            const tb = document.getElementById('taskbar');
            if (tb) {
                const r = tb.getBoundingClientRect();
                if (r.height > 0 && r.top > window.innerHeight / 2) bottom = Math.round(window.innerHeight - r.top + 14);
            }
        } catch (e) {}
        E.card.style.bottom = (E.root.dataset.skin === 'classic' || E.root.dataset.skin === 'wave') ? bottom + 'px' : '';
    }

    function setPhase(p) {
        A.phase = p;
        const E = A.el; if (!E) return;
        E.root.dataset.phase = p;
        const map = { listening: 'listening', thinking: 'thinking', speaking: 'speaking', muted: 'muted' };
        E.status.textContent = map[p] ? tx(map[p]) : '';
        if (p === 'listening' && !E.you.textContent && !E.reply.textContent) E.status.textContent = tx('listening');
    }
    function setYou(t, live) { if (!A.el) return; A.el.you.textContent = t || ''; A.el.you.classList.toggle('live', !!live); }
    function setReply(t) { if (!A.el) return; A.el.reply.textContent = t || ''; A.el.reply.scrollTop = A.el.reply.scrollHeight; }
    function setNote(t) { if (!A.el) return; A.el.status.textContent = t; }

    function clearIdle() { clearTimeout(A.idleT); A.idleT = null; }
    function armIdle(ms) {
        clearIdle();
        A.idleT = setTimeout(() => { if (A.open && (A.phase === 'listening' || A.phase === 'muted' || A.phase === 'idle')) close(); }, ms);
    }

    async function ensureMic() {
        if (!SR) return 'unsupported';
        try {
            if (typeof AppPermissions !== 'undefined') {
                const a = await AppPermissions.request('berkeai', ['microphone']);
                if (!a.microphone) return 'denied';
            }
        } catch (e) {}
        if (A.stream || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'ok';
        try {
            A.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) {
                A.actx = new AC();
                const src = A.actx.createMediaStreamSource(A.stream);
                A.an = A.actx.createAnalyser(); A.an.fftSize = 512;
                A.buf = new Uint8Array(A.an.fftSize);
                src.connect(A.an);
            }
        } catch (e) {
            if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return 'denied';
        }
        try {
            if (typeof AppPermissions !== 'undefined' && AppPermissions.track) {
                A.untrack = AppPermissions.track('berkeai', 'microphone', { stop: () => close() });
            }
        } catch (e) {}
        return 'ok';
    }
    function dropMic() {
        try { if (A.stream) A.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        try { if (A.actx) A.actx.close(); } catch (e) {}
        A.stream = A.actx = A.an = A.buf = null;
        try { if (typeof A.untrack === 'function') A.untrack(); } catch (e) {}
        A.untrack = null;
    }
    function micLevel() {
        if (!A.an) return 0;
        try {
            if (A.actx && A.actx.state === 'suspended') A.actx.resume();
            A.an.getByteTimeDomainData(A.buf);
            let sum = 0;
            for (let i = 0; i < A.buf.length; i++) { const v = (A.buf[i] - 128) / 128; sum += v * v; }
            return clamp(Math.sqrt(sum / A.buf.length) * 5, 0, 1);
        } catch (e) { return 0; }
    }
    function frame(now) {
        if (!A.open || !A.el) return;
        A.raf = requestAnimationFrame(frame);
        let target = 0.05 + 0.03 * Math.sin(now / 800);
        if (A.phase === 'listening') { target = Math.max(target, micLevel(), A.act * 0.5); A.act *= 0.93; }
        else if (A.phase === 'speaking') target = 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(now / 95 + Math.sin(now / 370) * 3)) + Math.random() * 0.05;
        else if (A.phase === 'thinking') target = 0.12 + 0.08 * Math.sin(now / 320);
        else if (A.phase === 'muted') target = 0.02;
        A.level += (target - A.level) * 0.22;
        A.el.root.style.setProperty('--bk-lvl', A.level.toFixed(3));
    }

    function stopRec() {
        clearTimeout(A.silT); A.silT = null;
        const r = A.rec; A.rec = null; A.paused = true; A.lastLen = 0; A.base = 0;
        if (r) { r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch (e) {} }
    }
    function listen() {
        if (!A.open) return;
        if (A.muted) { setPhase('muted'); return; }
        if (!SR || A.fatal) { setPhase('idle'); return; }
        clearTimeout(A.silT); A.silT = null;
        A.heard = ''; A.base = A.lastLen; A.paused = false;
        setPhase('listening');
        armIdle(A.turns ? 14000 : 10000);
        if (!A.rec) startRec();
    }
    function startRec() {
        if (!SR || A.fatal) return;
        const rec = new SR();
        rec.__bk = true;
        rec.lang = LANGS[ulang()] || 'en-US';
        if (isOffline()) {
            if ('processLocally' in rec) rec.processLocally = true;
            else { A.fatal = true; setNote(tx('off_nostt')); return; }
        }
        rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = (ev) => {
            A.lastLen = ev.results.length;
            if (A.paused || A.phase !== 'listening') return;
            let txt = '';
            for (let i = Math.min(A.base, ev.results.length); i < ev.results.length; i++) txt += ev.results[i][0].transcript;
            txt = txt.trim();
            if (!txt) return;
            A.netErr = 0; A.heard = txt; A.act = 1;
            clearIdle(); setYou(txt, true); setReply('');
            clearTimeout(A.silT);
            A.silT = setTimeout(commit, cfg.silence * 1000);
        };
        rec.onerror = (ev) => {
            const er = ev && ev.error;
            if (er === 'not-allowed' || er === 'service-not-allowed') { A.fatal = true; setNote(tx('denied')); }
            else if (er === 'network') { A.netErr++; if (A.netErr >= 3) { A.fatal = true; setNote(tx('net_err')); } }
            else if (er === 'language-not-supported') { A.fatal = true; setNote(tx('off_nopack')); }
            else if (er === 'audio-capture') { setNote(tx('mic_err')); }
        };
        rec.onend = () => {
            if (A.rec !== rec) return;
            A.rec = null; A.lastLen = 0; A.base = 0;
            if (A.paused || A.phase !== 'listening' || !A.open || A.fatal) return;
            if (A.heard) { commit(); return; }
            setTimeout(() => { if (A.phase === 'listening' && A.open && !A.rec && !A.muted && !A.paused) startRec(); }, 250);
        };
        A.rec = rec; A.lastLen = 0; A.base = 0;
        try { rec.start(); } catch (e) { A.rec = null; setNote(tx('mic_err')); }
    }
    function commit() {
        clearTimeout(A.silT); A.silT = null;
        const text = (A.heard || '').trim();
        if (!text || A.phase !== 'listening') return;
        A.heard = '';
        A.paused = true;
        ask(text);
    }
    function toggleMute() {
        A.muted = !A.muted;
        const E = A.el; if (!E) return;
        E.muteBtn.innerHTML = A.muted ? IC.micoff : IC.mic;
        E.muteBtn.title = A.muted ? tx('unmute') : tx('mute');
        E.muteBtn.classList.toggle('off', A.muted);
        if (A.muted) { stopRec(); clearIdle(); if (A.phase === 'listening') setPhase('muted'); }
        else if (A.phase === 'muted') listen();
    }

    function localIntent(text) {
        const n = fold(text);
        if (!OPEN_VERB.test(n)) return null;
        for (let i = 0; i < APPS.length; i++) {
            if (APPS[i][0].some(k => n.includes(fold(k)))) {
                const app = APPS[i];
                return {
                    reply: tx('opening', { app: app[2] }),
                    run: () => { try { if (typeof openApp === 'function') openApp(app[1]); } catch (e) {} }
                };
            }
        }
        return null;
    }

    async function offlineSkill(text) {
        const n = asciiFold(text);
        const tr = ulang() === 'tr';
        const rawn = String(text).toLowerCase().replace(/\u00e7/g, 'c').replace(/\u015f/g, 's').replace(/\u011f/g, 'g').replace(/\u00f6/g, 'o').replace(/\u00fc/g, 'u').replace(/\u0131/g, 'i').trim();
        let m = /(?:hesapla|hesap et|calculate|compute|what is|kac eder)\s*:?\s*(.+)$/.exec(rawn) || /^([0-9(][0-9+\-*/%^().,\sx]*)$/.exec(rawn);
        if (m) { const r = calcSafe(m[1]); if (r != null) return tr ? 'Sonuç ' + r + '.' : 'The result is ' + r + '.'; }
        if (/\b(pil|batarya|battery|sistem bilgi|system info)/.test(n)) {
            const o = await sysInfo(); const bits = [];
            if (o.battery_pct != null) bits.push(tr ? 'Pil yüzde ' + o.battery_pct + (o.charging ? ', şarjda' : '') : 'Battery ' + o.battery_pct + ' percent' + (o.charging ? ', charging' : ''));
            if (o.cpu_cores) bits.push(tr ? o.cpu_cores + ' işlemci çekirdeği' : o.cpu_cores + ' CPU cores');
            bits.push(tr ? o.open_windows + ' açık pencere' : o.open_windows + ' open windows');
            return bits.join(', ') + '.';
        }
        if (/(tum pencereleri|butun pencereleri|all windows).*(kapat|close)|(kapat|close).*(tum pencere|all windows)/.test(n)) { toolWindows({ action: 'close', target: 'all' }); return tr ? 'Tüm pencereleri kapattım.' : 'Closed all windows.'; }
        if (/(pencereyi|bunu|this window|it).*(kapat|close)|^(kapat|close)$/.test(n)) { toolWindows({ action: 'close', target: 'active' }); return tr ? 'Pencereyi kapattım.' : 'Closed the window.'; }
        if (/(pencereyi|bunu|this window|it).*(kucult|minimi)|^(kucult|minimize)$/.test(n)) { toolWindows({ action: 'minimize', target: 'active' }); return tr ? 'Pencereyi küçülttüm.' : 'Minimized the window.'; }
        return null;
    }

    function cannedReply(text) {
        const n = fold(text).replace(/\u00e7/g, 'c').replace(/\u015f/g, 's').replace(/\u011f/g, 'g').replace(/\u00f6/g, 'o').replace(/\u00fc/g, 'u').replace(/\u0131/g, 'i');
        const L = LANGS[ulang()] || 'en-US', now = new Date();
        const has = (re) => re.test(n);
        if (has(/saat kac|saati soyle|what time|time is it|the time/)) return tx('c_time', { t: now.toLocaleTimeString(L, { hour: '2-digit', minute: '2-digit' }) });
        if (has(/bugun gunlerden|bugunun tarihi|tarih ne|ayin kaci|what day|what date|today s date|date today/)) return tx('c_date', { d: now.toLocaleDateString(L, { dateStyle: 'full' }) });
        if (has(/nasilsin|how are you/)) return tx('c_how');
        if (has(/tesekkur|sag ol|thank/)) return tx('c_thanks');
        if (has(/sen kimsin|adin ne|who are you|your name/)) return tx('c_who');
        if (has(/ne yapabilirsin|yardim|what can you do|help/)) return tx('c_help');
        if (has(/(^| )(merhaba|selam|hello|hi|hey)( |$)/)) return tx('c_hello');
        return null;
    }

    function plain(s) {
        return String(s || '').replace(/```[\s\S]*?```/g, ' ').replace(/`([^`]*)`/g, '$1')
            .replace(/[*_#>~]+/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
    }
    function systemText() {
        let now = '';
        try { now = new Date().toLocaleString(LANGS[lang()] || 'en-US', { dateStyle: 'full', timeStyle: 'short' }); } catch (e) {}
        return 'You are BerkeAI, the voice assistant built into BerkeOS, a desktop operating system running in the browser. ' +
            'The user is talking to you by voice. Answer in a friendly way, briefly (1 to 3 short sentences). ' +
            'Output plain spoken text only: no markdown, lists, code, emojis or symbols. ' +
            'Always reply in the same language the user speaks. ' + (now ? 'Current date and time: ' + now + '. ' : '') + (memFacts().length ? 'Things the user asked you to remember: ' + memFacts().join('; ') + '. ' : '') +
            'You cannot control the computer yourself; opening apps is handled by the system.';
    }


    const TOOL_MODEL = 'openai/gpt-oss-20b';
    const asciiFold = (t) => fold(t).replace(/\u00e7/g, 'c').replace(/\u015f/g, 's').replace(/\u011f/g, 'g').replace(/\u00f6/g, 'o').replace(/\u00fc/g, 'u').replace(/\u0131/g, 'i');
    const RE_TOOLS = /\b(?:hava|weather|forecast|sicaklik|temperature|tema|theme|karanlik mod|dark mode|sarki|muzik|music|song|zamanlayici|timer|hatirlat|remind|dakika sonra|minutes? (?:later|from now)|not al|not et|notu? (?:ekle|yaz)|take a note|add a note|sesi? (?:kis|ac|yukselt|azalt)|volume|dosya|file|ekran|screen|pencere|window|kapat|close|minimi|kucult|pil\b|batarya|battery|sistem|system|hesapla|calculate|kac eder|yuzde|percent|cevir|convert|translate|alarm|takvim|calendar|etkinlik|pano|clipboard|ozetle|ozet|summar|hatirla|remember|unut|forget|defterine yaz|write to)/;
    const RE_SEARCH = /\b(?:ara|arar|arasana|arastir\w*|internetten|haber\w*|guncel\w*|son dakika|news|latest|search|look up|google|kim kazandi|who won|dolar|euro|bitcoin|borsa|fiyat\w*|kac tl|skor|mac sonuc\w*)\b/;

    const RE_SCREEN = /(?:ekran\w*\s+(?:ne var|neler var|bak|acikla|anlat|goster|oku)|ekrana bak|ekranda ne|what(?:'?s| is) on (?:my |the )?screen|describe (?:my |the )?screen|look at (?:my |the )?screen|read (?:my |the )?screen)/;
    function toolRoute(text) {
        const n = asciiFold(text);
        if (RE_SCREEN.test(n.replace(/'/g, ''))) return 'screen';
        if (RE_TOOLS.test(n)) return 'tools';
        if (RE_SEARCH.test(n)) return 'search';
        return null;
    }

    async function groqPost(body) {
        let keys = [];
        try { if (ApiKeyManager.init) await ApiKeyManager.init('groq'); keys = ApiKeyManager.getAll('groq').filter(k => k && String(k).trim()); } catch (e) {}
        if (!keys.length) { const er = new Error('NOKEY'); er.code = 'NOKEY'; throw er; }
        let last = null;
        for (const key of keys) {
            const ctrl = new AbortController();
            A.abortTools = ctrl;
            const to = setTimeout(() => ctrl.abort(), 25000);
            try {
                const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST', signal: ctrl.signal,
                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
                    body: JSON.stringify(body)
                });
                clearTimeout(to);
                if (r.status === 401 || r.status === 429) { last = new Error('HTTP ' + r.status); continue; }
                if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 160)); }
                return await r.json();
            } catch (e) { clearTimeout(to); last = e; if (e && e.name === 'AbortError') break; }
        }
        throw last || new Error('groq');
    }

    async function toolWeather(a) {
        const city = String((a && a.city) || '').trim();
        if (!city) return JSON.stringify({ error: 'city required' });
        const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=' + (ulang() === 'tr' ? 'tr' : 'en') + '&name=' + encodeURIComponent(city))).json();
        const loc = g && g.results && g.results[0];
        if (!loc) return JSON.stringify({ error: 'city not found' });
        const w = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + loc.latitude + '&longitude=' + loc.longitude +
            '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2')).json();
        const c = w.current || {}, d = w.daily || {};
        return JSON.stringify({
            place: loc.name + (loc.country ? ', ' + loc.country : ''),
            temp_c: c.temperature_2m, feels_like_c: c.apparent_temperature, humidity_pct: c.relative_humidity_2m, wind_kmh: c.wind_speed_10m,
            wmo_weather_code: c.weather_code,
            today_max_c: d.temperature_2m_max && d.temperature_2m_max[0], today_min_c: d.temperature_2m_min && d.temperature_2m_min[0],
            rain_chance_today_pct: d.precipitation_probability_max && d.precipitation_probability_max[0],
            tomorrow_max_c: d.temperature_2m_max && d.temperature_2m_max[1], tomorrow_min_c: d.temperature_2m_min && d.temperature_2m_min[1]
        });
    }
    function toolTheme(a) {
        const names = (typeof Themes !== 'undefined') ? Object.keys(Themes) : [];
        const want = asciiFold(String((a && a.name) || '')).replace(/[^a-z0-9]/g, '');
        const hit = names.find(n => asciiFold(n).replace(/[^a-z0-9]/g, '') === want) || names.find(n => asciiFold(n).replace(/[^a-z0-9]/g, '').includes(want) && want.length > 2);
        if (!hit) return JSON.stringify({ error: 'unknown theme', available: names });
        try { applyTheme(hit); } catch (e) { return JSON.stringify({ error: String(e && e.message) }); }
        return JSON.stringify({ ok: true, theme: hit });
    }
    function toolMusic(a) {
        const act = String((a && a.action) || '');
        try {
            if (act === 'play_pause') { if (typeof musicToggle === 'function') musicToggle(); }
            else if (act === 'next') musicNext();
            else if (act === 'previous') musicPrev();
            else if (act === 'volume') musicSetVolume(Math.max(0, Math.min(1, Number(a.value) / 100)));
            else return JSON.stringify({ error: 'unknown action' });
        } catch (e) { return JSON.stringify({ error: String(e && e.message) }); }
        return JSON.stringify({ ok: true, action: act });
    }
    function toolTimer(a) {
        const min = Math.max(0.1, Math.min(180, Number(a && a.minutes) || 0));
        if (!min) return JSON.stringify({ error: 'minutes required' });
        const label = String((a && a.label) || '').slice(0, 80) || (ulang() === 'tr' ? 'Zamanlayıcı bitti' : 'Timer finished');
        const t = { id: 't' + Date.now(), at: Date.now() + Math.round(min * 60000), label };
        lsSet(TMR_KEY, (lsGet(TMR_KEY, []) || []).concat([t]));
        armTimer(t);
        return JSON.stringify({ ok: true, minutes: min, label, note: 'survives page reload' });
    }

    const MEM_KEY = 'berkeos_ast_memory', TMR_KEY = 'berkeos_ast_timers';
    const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    const memFacts = () => (lsGet(MEM_KEY, []) || []).filter(x => typeof x === 'string').slice(0, 20);

    function toolRemember(a) {
        const f = String((a && a.fact) || '').trim().slice(0, 160);
        if (!f) return JSON.stringify({ error: 'fact required' });
        const m = memFacts(); if (!m.includes(f)) m.push(f);
        lsSet(MEM_KEY, m.slice(-20));
        return JSON.stringify({ ok: true, saved: f });
    }
    function toolForget(a) {
        const q = asciiFold(String((a && a.fact) || ''));
        let m = memFacts();
        if (!q || q === 'all' || q === 'hepsi' || q === 'hepsini') { lsSet(MEM_KEY, []); return JSON.stringify({ ok: true, cleared: m.length }); }
        const keep = m.filter(x => !asciiFold(x).includes(q));
        lsSet(MEM_KEY, keep);
        return JSON.stringify({ ok: true, removed: m.length - keep.length });
    }

    function walkVfs(node, path, out, depth) {
        if (!node || !node.children || depth > 12) return out;
        for (const [name, ch] of Object.entries(node.children)) {
            const p = path ? path + '/' + name : name;
            out.push({ name, path: p, type: ch.type, node: ch });
            if (ch.type === 'folder') walkVfs(ch, p, out, depth + 1);
        }
        return out;
    }
    function toolSearchFiles(a) {
        const q = asciiFold(String((a && a.query) || '')).trim();
        if (!q) return JSON.stringify({ error: 'query required' });
        if (typeof VirtualFS === 'undefined' || !VirtualFS.root) return JSON.stringify({ error: 'file system unavailable' });
        const hits = walkVfs(VirtualFS.root, '', [], 0).filter(e => asciiFold(e.name).includes(q)).slice(0, 8);
        return JSON.stringify({ count: hits.length, results: hits.map(h => ({ path: h.path, type: h.type })) });
    }
    function toolOpenFile(a) {
        const path = String((a && a.path) || '');
        const e = walkVfs(VirtualFS.root, '', [], 0).find(x => x.path === path && x.type === 'file');
        if (!e) return JSON.stringify({ error: 'file not found' });
        const segs = path.split('/'); const filename = segs.pop();
        if (/\.(txt|md|log|json|csv|js|css|html?|xml|ini|cfg)$/i.test(filename) && typeof notepadOpenFile === 'function') {
            notepadOpenFile(filename, segs, typeof e.node.content === 'string' ? e.node.content : '');
            return JSON.stringify({ ok: true, opened: path, app: 'notepad' });
        }
        try { openApp('explorer'); } catch (er) {}
        return JSON.stringify({ ok: true, opened_explorer: true, note: 'this file type is not opened directly' });
    }
    function toolOpenApp(a) {
        const id = String((a && a.app) || '');
        const hit = APPS.find(x => x[1] === id);
        if (!hit) return JSON.stringify({ error: 'unknown app', available: APPS.map(x => x[1]) });
        try { openApp(id); } catch (e) { return JSON.stringify({ error: String(e && e.message) }); }
        return JSON.stringify({ ok: true, opened: hit[2] });
    }

    const winList = () => Array.from(document.querySelectorAll('.window')).filter(w => w.dataset && w.dataset.app);
    function toolWindows(a) {
        const act = String((a && a.action) || ''), target = String((a && a.target) || 'active');
        let wins = winList();
        if (target === 'active') wins = wins.filter(w => w.classList.contains('active')).slice(0, 1);
        else if (target !== 'all') wins = wins.filter(w => w.dataset.app === target);
        if (act === 'list') return JSON.stringify({ open: winList().map(w => w.dataset.app) });
        if (!wins.length) return JSON.stringify({ ok: true, affected: 0 });
        try {
            wins.forEach(w => { if (act === 'close') closeWindow(w); else if (act === 'minimize') minimizeWindow(w); });
        } catch (e) { return JSON.stringify({ error: String(e && e.message) }); }
        return JSON.stringify({ ok: true, affected: wins.length, action: act });
    }

    async function sysInfo() {
        const o = {};
        try { if (navigator.getBattery) { const b = await navigator.getBattery(); o.battery_pct = Math.round(b.level * 100); o.charging = !!b.charging; } } catch (e) {}
        if (navigator.hardwareConcurrency) o.cpu_cores = navigator.hardwareConcurrency;
        if (navigator.deviceMemory) o.device_memory_gb_approx = navigator.deviceMemory;
        try { if (navigator.storage && navigator.storage.estimate) { const s = await navigator.storage.estimate(); o.storage_used_mb = Math.round((s.usage || 0) / 1048576); o.storage_quota_mb = Math.round((s.quota || 0) / 1048576); } } catch (e) {}
        o.online = navigator.onLine;
        o.screen = screen.width + 'x' + screen.height;
        o.open_windows = winList().length;
        return o;
    }
    async function toolSystemInfo() { return JSON.stringify(await sysInfo()); }

    function calcSafe(expr) {
        let e = String(expr || '').toLowerCase().replace(/,/g, '.').replace(/\u00d7|x(?=\s*\d)/g, '*').replace(/\u00f7/g, '/').replace(/\^/g, '**').trim();
        e = e.replace(/(\d+(?:\.\d+)?)\s*%\s*(?:of|nin|nın|in|ın|un|ün)?\s*(\d+(?:\.\d+)?)/g, '($1/100*$2)');
        if (!/^[0-9+\-*/%().\s]+$/.test(e) || e.length > 120) return null;
        const v = mathParse(e);
        return (typeof v === 'number' && isFinite(v)) ? Math.round(v * 1e9) / 1e9 : null;
    }
    function mathParse(src) {
        const t = src.replace(/\s+/g, ''); let i = 0;
        const peek = () => t[i];
        function num() {
            if (peek() === '(') { i++; const v = add(); if (peek() !== ')') throw 0; i++; return v; }
            const m = /^\d+(?:\.\d+)?|^\.\d+/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]);
        }
        function unary() { if (peek() === '-') { i++; return -unary(); } if (peek() === '+') { i++; return unary(); } return pow(); }
        function pow() { const b = num(); if (t.slice(i, i + 2) === '**') { i += 2; return Math.pow(b, unary()); } return b; }
        function mul() {
            let v = unary();
            for (;;) {
                if (t.slice(i, i + 2) === '**') break;
                const c = peek();
                if (c === '*') { i++; v *= unary(); } else if (c === '/') { i++; v /= unary(); } else if (c === '%') { i++; v %= unary(); } else break;
            }
            return v;
        }
        function add() { let v = mul(); for (;;) { const c = peek(); if (c === '+') { i++; v += mul(); } else if (c === '-') { i++; v -= mul(); } else break; } return v; }
        try { const v = add(); return i === t.length ? v : null; } catch (er) { return null; }
    }
    const UNITS = { km: ['len', 1000], m: ['len', 1], cm: ['len', 0.01], mm: ['len', 0.001], mi: ['len', 1609.344], mile: ['len', 1609.344], ft: ['len', 0.3048], foot: ['len', 0.3048], inch: ['len', 0.0254], in: ['len', 0.0254],
        kg: ['mass', 1000], g: ['mass', 1], lb: ['mass', 453.59237], oz: ['mass', 28.349523], l: ['vol', 1], litre: ['vol', 1], liter: ['vol', 1], ml: ['vol', 0.001], gal: ['vol', 3.785411784],
        c: ['temp'], f: ['temp'], k: ['temp'] };
    function unitConvert(value, from, to) {
        from = String(from).toLowerCase().replace(/[^a-z]/g, ''); to = String(to).toLowerCase().replace(/[^a-z]/g, '');
        const a = UNITS[from], b = UNITS[to], v = Number(value);
        if (!a || !b || a[0] !== b[0] || !isFinite(v)) return null;
        if (a[0] === 'temp') { const c = from === 'c' ? v : from === 'f' ? (v - 32) * 5 / 9 : v - 273.15; return to === 'c' ? c : to === 'f' ? c * 9 / 5 + 32 : c + 273.15; }
        return v * a[1] / b[1];
    }
    function toolCalc(a) {
        if (a && a.from_unit && a.to_unit) {
            const r = unitConvert(a.value, a.from_unit, a.to_unit);
            return r == null ? JSON.stringify({ error: 'cannot convert' }) : JSON.stringify({ result: Math.round(r * 1e6) / 1e6, unit: a.to_unit });
        }
        const r = calcSafe(a && a.expression);
        return r == null ? JSON.stringify({ error: 'invalid expression' }) : JSON.stringify({ result: r });
    }

    function toolAlarm(a) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String((a && a.time) || '').trim());
        if (!m || +m[1] > 23 || +m[2] > 59) return JSON.stringify({ error: 'time must be HH:MM (24h)' });
        try {
            const list = ClockApp.loadAlarms();
            list.push({ id: 'a' + Date.now(), hour: +m[1], minute: +m[2], label: String((a && a.label) || '').slice(0, 60), enabled: true });
            ClockApp.saveAlarms(list);
        } catch (e) { return JSON.stringify({ error: 'clock unavailable' }); }
        return JSON.stringify({ ok: true, time: m[1].padStart(2, '0') + ':' + m[2] });
    }
    function toolCalendar(a) {
        const d = String((a && a.date) || '').trim(), title = String((a && a.title) || '').trim().slice(0, 100);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !title) return JSON.stringify({ error: 'date YYYY-MM-DD and title required' });
        const ev = lsGet('berkeos_calendar_events', {}) || {};
        (ev[d] = ev[d] || []).push({ id: 'ev_' + Date.now() + '_' + Math.floor(Math.random() * 1000), title, time: String((a && a.time) || '').slice(0, 5), color: '#00D4FF' });
        lsSet('berkeos_calendar_events', ev);
        return JSON.stringify({ ok: true, date: d, title });
    }
    function toolWriteNotepad(a) {
        const text = String((a && a.text) || '').slice(0, 5000);
        if (!text) return JSON.stringify({ error: 'text required' });
        if (typeof notepadOpenFile !== 'function') return JSON.stringify({ error: 'notepad unavailable' });
        const name = (String((a && a.filename) || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 40) || 'BerkeAI Notu') + (/\.\w+$/.test((a && a.filename) || '') ? '' : '.txt');
        notepadOpenFile(name, [], text);
        return JSON.stringify({ ok: true, notepad_tab: name });
    }
    async function toolClipboard() {
        try { const t = await navigator.clipboard.readText(); return JSON.stringify({ text: String(t || '').slice(0, 4000) }); }
        catch (e) { return JSON.stringify({ error: 'clipboard permission denied or empty' }); }
    }

    function armTimer(t) {
        const ms = Math.max(0, t.at - Date.now());
        setTimeout(() => {
            lsSet(TMR_KEY, (lsGet(TMR_KEY, []) || []).filter(x => x.id !== t.id));
            try { showNotification('\u23f1\ufe0f BerkeAI', t.label, '\u23f1\ufe0f'); } catch (e) {}
            try { if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(t.label)); } catch (e) {}
        }, ms);
    }
    function rearmTimers() {
        const list = (lsGet(TMR_KEY, []) || []).filter(t => t && t.at && t.label);
        lsSet(TMR_KEY, list);
        list.forEach(armTimer);
    }
    setTimeout(rearmTimers, 3000);

    async function captureScreenJpeg() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) throw new Error('getDisplayMedia unsupported');
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false, preferCurrentTab: true });
        try {
            const v = document.createElement('video'); v.srcObject = stream; v.muted = true;
            await v.play();
            await new Promise(r => setTimeout(r, 350));
            const w = v.videoWidth, h = v.videoHeight, sc = Math.min(1, 1280 / Math.max(w, h));
            const c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
            return c.toDataURL('image/jpeg', 0.7);
        } finally { try { stream.getTracks().forEach(t => t.stop()); } catch (e) {} }
    }
    async function toolDescribeScreen(a) {
        let img;
        try { img = await captureScreenJpeg(); } catch (e) { return JSON.stringify({ error: 'screen capture was not allowed or is unsupported' }); }
        const q = String((a && a.question) || '').slice(0, 300) || 'Describe what is on this screen briefly.';
        const content = [{ type: 'text', text: q + ' Answer in the language of the question, in at most 3 short sentences.' }, { type: 'image_url', image_url: { url: img } }];
        let lastErr;
        for (const model of ['qwen/qwen3.6-27b', 'qwen/qwen3.8-27b']) {
            try {
                const j = await groqPost({ model, messages: [{ role: 'user', content }], max_completion_tokens: 400, temperature: 0.3 });
                const txt = cleanCite(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
                if (txt) return JSON.stringify({ description: txt });
            } catch (e) { lastErr = e; }
        }
        return JSON.stringify({ error: 'vision model failed' });
    }

    async function toolNote(a) {
        const text = String((a && a.text) || '').trim().slice(0, 1000);
        if (!text) return JSON.stringify({ error: 'text required' });
        try {
            if (typeof StickyNotes === 'undefined' && typeof LazyLoader !== 'undefined') await LazyLoader.load({ scripts: ['js/apps/sticky-notes.js'] });
            const notes = StickyNotes.load();
            const n = StickyNotes._norm({ text, color: StickyNotes.colors[notes.length % StickyNotes.colors.length] });
            notes.unshift(n); StickyNotes.save(notes);
        } catch (e) { return JSON.stringify({ error: 'sticky notes unavailable' }); }
        return JSON.stringify({ ok: true, saved: text });
    }

    function toolDefs() {
        const themes = (typeof Themes !== 'undefined') ? Object.keys(Themes) : [];
        return [
            { type: 'function', function: { name: 'get_weather', description: 'Get current weather and a short forecast for a city. If the user gives no city, ask which city instead of guessing.',
                parameters: { type: 'object', properties: { city: { type: 'string', description: 'City name, e.g. Istanbul' } }, required: ['city'] } } },
            { type: 'function', function: { name: 'set_theme', description: 'Change the BerkeOS desktop color theme.',
                parameters: { type: 'object', properties: { name: { type: 'string', description: 'Theme name', enum: themes.length ? themes : undefined } }, required: ['name'] } } },
            { type: 'function', function: { name: 'music_control', description: 'Control the music player: play_pause, next, previous, or volume (0-100).',
                parameters: { type: 'object', properties: { action: { type: 'string', enum: ['play_pause', 'next', 'previous', 'volume'] }, value: { type: 'number', description: 'Volume 0-100, only for volume' } }, required: ['action'] } } },
            { type: 'function', function: { name: 'set_timer', description: 'Start a countdown timer / reminder that shows a notification when it ends.',
                parameters: { type: 'object', properties: { minutes: { type: 'number' }, label: { type: 'string', description: 'What to remind the user about' } }, required: ['minutes'] } } },
            { type: 'function', function: { name: 'open_app', description: 'Open a BerkeOS app.', parameters: { type: 'object', properties: { app: { type: 'string', enum: APPS.map(x => x[1]) } }, required: ['app'] } } },
            { type: 'function', function: { name: 'search_files', description: 'Search the user\'s virtual files and folders by name.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
            { type: 'function', function: { name: 'open_file', description: 'Open a text file found with search_files (use its exact path).', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } } },
            { type: 'function', function: { name: 'manage_windows', description: 'List, close or minimize open windows. target: active, all, or an app id.', parameters: { type: 'object', properties: { action: { type: 'string', enum: ['list', 'close', 'minimize'] }, target: { type: 'string' } }, required: ['action'] } } },
            { type: 'function', function: { name: 'system_info', description: 'Real device info: battery, CPU cores, memory, storage, network, open windows. Not live CPU usage.', parameters: { type: 'object', properties: {} } } },
            { type: 'function', function: { name: 'calculate', description: 'Do math (expression like 12*(3+4) or 15% of 240) or convert units (km, mi, kg, lb, c, f, l, ...).', parameters: { type: 'object', properties: { expression: { type: 'string' }, value: { type: 'number' }, from_unit: { type: 'string' }, to_unit: { type: 'string' } } } } },
            { type: 'function', function: { name: 'set_alarm', description: 'Add an alarm to the Clock app. time is 24h HH:MM.', parameters: { type: 'object', properties: { time: { type: 'string' }, label: { type: 'string' } }, required: ['time'] } } },
            { type: 'function', function: { name: 'add_calendar_event', description: 'Add a calendar event. date is YYYY-MM-DD, time optional HH:MM.', parameters: { type: 'object', properties: { date: { type: 'string' }, title: { type: 'string' }, time: { type: 'string' } }, required: ['date', 'title'] } } },
            { type: 'function', function: { name: 'write_to_notepad', description: 'Open Notepad with a new tab containing the given text (dictation, drafts, summaries).', parameters: { type: 'object', properties: { text: { type: 'string' }, filename: { type: 'string' } }, required: ['text'] } } },
            { type: 'function', function: { name: 'read_clipboard', description: 'Read the text currently in the clipboard (to summarize, translate or fix it).', parameters: { type: 'object', properties: {} } } },
            { type: 'function', function: { name: 'describe_screen', description: 'Look at the screen and answer a question about it. The browser asks the user for permission.', parameters: { type: 'object', properties: { question: { type: 'string' } } } } },
            { type: 'function', function: { name: 'remember', description: 'Remember a lasting fact or preference about the user (only when they ask to remember something).', parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] } } },
            { type: 'function', function: { name: 'forget', description: 'Forget a remembered fact, or everything if fact is "all".', parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] } } },
            { type: 'function', function: { name: 'add_note', description: 'Save a short sticky note for the user.',
                parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } } }
        ];
    }
    const TOOL_IMPL = { open_app: toolOpenApp, search_files: toolSearchFiles, open_file: toolOpenFile, manage_windows: toolWindows, system_info: toolSystemInfo, calculate: toolCalc, set_alarm: toolAlarm, add_calendar_event: toolCalendar, write_to_notepad: toolWriteNotepad, read_clipboard: toolClipboard, describe_screen: toolDescribeScreen, remember: toolRemember, forget: toolForget, get_weather: toolWeather, set_theme: toolTheme, music_control: toolMusic, set_timer: toolTimer, add_note: toolNote };

    const cleanCite = (s) => String(s || '').replace(/\u3010[^\u3011]*\u3011/g, '').replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim();

    async function askTools(text, route, gen) {
        if (route === 'screen') {
            try {
                const r = JSON.parse(await toolDescribeScreen({ question: text }));
                return r.description || tx('scr_fail');
            } catch (e) { return tx('scr_fail'); }
        }
        const sys = 'You are BerkeAI, the voice assistant of BerkeOS. Answer in the same language as the user, in 1-3 short spoken sentences, no markdown, no lists, no emojis. ' +
            'Today is ' + new Date().toLocaleDateString(LANGS[ulang()] || 'en-US', { dateStyle: 'full' }) + ' (' + new Date().toISOString().slice(0, 10) + '). Use tools when they help, chain several tools for multi-step requests, then confirm briefly what you did. Never claim an action succeeded unless the tool result says ok.' +
            (memFacts().length ? ' Things the user asked you to remember: ' + memFacts().join('; ') + '.' : '');
        const msgs = [{ role: 'system', content: sys }];
        (A.hist || []).slice(-6).forEach(m => msgs.push(m));
        msgs.push({ role: 'user', content: text });
        try {
            let reply = '';
            if (route === 'search') {
                const j = await groqPost({ model: TOOL_MODEL, messages: msgs, tools: [{ type: 'browser_search' }], tool_choice: 'auto', reasoning_effort: 'low', max_completion_tokens: 700, temperature: 0.7 });
                reply = cleanCite(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
            } else {
                const tools = toolDefs();
                for (let i = 0; i < 4; i++) {
                    if (gen !== A.gen || !A.open) return undefined;
                    const j = await groqPost({ model: TOOL_MODEL, messages: msgs, tools, tool_choice: 'auto', reasoning_effort: 'low', max_completion_tokens: 500, temperature: 0.6 });
                    const m = j.choices && j.choices[0] && j.choices[0].message;
                    if (!m) break;
                    if (m.tool_calls && m.tool_calls.length) {
                        msgs.push({ role: 'assistant', content: m.content || '', tool_calls: m.tool_calls });
                        for (const tc of m.tool_calls) {
                            let out;
                            try {
                                const fn = TOOL_IMPL[tc.function && tc.function.name];
                                const args = JSON.parse((tc.function && tc.function.arguments) || '{}');
                                out = fn ? await fn(args) : JSON.stringify({ error: 'unknown tool' });
                            } catch (e) { out = JSON.stringify({ error: String(e && e.message || e) }); }
                            msgs.push({ role: 'tool', tool_call_id: tc.id, content: String(out) });
                        }
                        continue;
                    }
                    reply = cleanCite(m.content);
                    break;
                }
            }
            return reply || null;
        } catch (e) {
            if (e && e.code === 'NOKEY') return tx('no_key');
            return null;
        }
    }

    async function ask(text) {
        if (A.locked) { setReply(tx('locked')); return; }
        const gen = ++A.gen;
        A.q = []; A.talking = false; A.askDone = false; A.turns++;
        clearIdle();
        setYou(text, false); setReply('');
        setPhase('thinking');

        const intent = localIntent(text);
        if (intent) {
            setReply(intent.reply);
            try { intent.run(); } catch (e) {}
            A.askDone = true;
            if (cfg.speak) { enqueue(intent.reply); A.closeAfter = true; if (!A.talking && !A.q.length) afterSpeech(); }
            else setTimeout(() => close(), 1400);
            return;
        }
        if (isOffline()) {
            const reply = (await offlineSkill(text)) || cannedReply(text) || tx('off_unknown');
            setReply(reply);
            A.askDone = true;
            if (cfg.speak) { enqueue(reply); if (!A.talking && !A.q.length) afterSpeech(); }
            else { setPhase('idle'); setTimeout(() => { if (A.open && gen === A.gen) listen(); }, 300); }
            return;
        }
        const route = toolRoute(text);
        if (route) {
            setPhase('thinking'); setReply('');
            const out = await askTools(text, route, gen);
            if (gen !== A.gen || !A.open) return;
            if (out) {
                setReply(out);
                A.hist.push({ role: 'user', content: text }, { role: 'assistant', content: out });
                A.askDone = true;
                if (cfg.speak) { enqueue(out); if (!A.talking && !A.q.length) afterSpeech(); }
                else { setPhase('idle'); setTimeout(() => { if (A.open && gen === A.gen) listen(); }, 300); }
                return;
            }
        }
        if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { setReply(tx('ai_err')); A.askDone = true; setPhase('idle'); armIdle(6000); return; }

        const o = {
            mode: 'ai', provider: 'groq', noFallback: true, model: ((BerkeAI.providers || {}).groq || {}).defaultModel,
            temperature: 0.8, maxTokens: 350, reasoning: 'none', maxHistory: 8,
            history: A.hist.slice(-8), noTools: true, systemOverride: systemText()
        };
        const prompt = 'Reply briefly: ' + text;
        let buf = '', all = '';
        const onChunk = (d) => {
            if (gen !== A.gen) return;
            all += d; buf += d;
            setReply(plain(all));
            if (cfg.speak) buf = drain(buf, false);
        };
        let res;
        try { res = await BerkeAI.ask(prompt, {}, onChunk, null, o); }
        catch (e) { res = { success: false, error: 'EXC', message: String(e && e.message || e) }; }
        if (gen !== A.gen || !A.open) return;
        A.askDone = true;
        if (res && res.success) {
            const reply = res.reply || all || '';
            A.hist.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
            setReply(plain(reply));
            if (cfg.speak) {
                if (!all) buf = reply;
                drain(buf, true);
                if (!A.talking && !A.q.length) afterSpeech();
            } else { setPhase('idle'); setTimeout(() => { if (A.open && gen === A.gen) listen(); }, 300); }
        } else {
            const e = res && res.error;
            setReply(e === 'API_KEY_MISSING' ? tx('no_key') : tx('ai_err'));
            setPhase('idle');
            setTimeout(() => { if (gen === A.gen && A.open) listen(); }, 2200);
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
        A.q.push(s);
        if (!A.talking) pump(A.gen);
    }
    function pump(gen) {
        if (gen !== A.gen || !A.open) return;
        if (!A.q.length) { A.talking = false; if (A.askDone) afterSpeech(); return; }
        if (!('speechSynthesis' in window)) { A.q = []; A.talking = false; afterSpeech(); return; }
        A.talking = true;
        if (A.phase !== 'speaking') setPhase('speaking');
        const u = new SpeechSynthesisUtterance(A.q.shift());
        u.lang = LANGS[lang()] || 'en-US';
        u.onend = u.onerror = () => { if (gen === A.gen) pump(gen); };
        try { speechSynthesis.speak(u); } catch (e) { pump(gen); }
    }
    function afterSpeech() {
        if (!A.open) return;
        setTimeout(() => {
            if (!A.open || A.talking || !A.askDone || A.q.length) return;
            if (A.closeAfter) { close(); return; }
            listen();
        }, 250);
    }
    function interrupt(silent) {
        if (A.phase === 'thinking') { try { BerkeAI.abortCurrent(); } catch (e) {} }
        A.gen++; A.q = []; A.talking = false; A.askDone = true; A.closeAfter = false;
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
        if (!silent && (A.phase === 'speaking' || A.phase === 'thinking')) listen();
    }

    async function open(o) {
        o = o || {};
        if (A.open) {
            if (o.initial) { interrupt(true); stopRec(); ask(o.initial); }
            return;
        }
        wakeStop('keep');
        if (cfg.wake && !W.blocked) setWakeStatus('paused');
        A.open = true; A.locked = false; A.hist = []; A.turns = 0; A.muted = false; A.fatal = false; A.netErr = 0; A.heard = '';
        A.closeAfter = false; A.lastLen = 0; A.base = 0; A.paused = true; A.level = 0;
        const E = build();
        document.body.append(E.root);
        place();
        requestAnimationFrame(() => requestAnimationFrame(() => { if (A.el) A.el.root.classList.add('show'); }));
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', place);
        setPhase('idle');
        if (!o.initial) setNote(tx('hint'));
        A.raf = requestAnimationFrame(frame);

        if (isOffline()) {
            try { showNotification('🎤 BerkeAI', (lang() === 'tr' || lang() === 'en') ? tx('off_note') : tx('off_other'), '🎤'); } catch (e) {}
            try { if (SR && SR.install) SR.install({ langs: [LANGS[ulang()]], processLocally: true }); } catch (e) {}
        }
        if (!isOffline() && !(await hasGroqKey())) {
            if (!A.open) return;
            A.locked = true; A.fatal = true;
            setNote(tx('locked'));
            try { E.input.disabled = true; E.input.placeholder = tx('locked_ph'); } catch (e) {}
            armIdle(9000);
            return;
        }
        if (!A.open) return;

        const r = await ensureMic();
        if (!A.open) { dropMic(); return; }
        if (r !== 'ok') {
            A.fatal = true;
            setNote(tx(r === 'unsupported' ? 'unsupported' : 'denied'));
            try { E.input.focus(); } catch (e) {}
            if (o.initial) ask(o.initial);
            else armIdle(20000);
            return;
        }
        try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch (e) {}
        setTimeout(() => {
            if (!A.open) return;
            if (o.initial) ask(o.initial); else listen();
        }, o.source === 'wake' ? 320 : 120);
    }
    function close() {
        if (!A.open) return;
        A.open = false;
        clearIdle();
        try { if (A.phase === 'thinking') BerkeAI.abortCurrent(); } catch (e) {}
        A.gen++; A.q = []; A.talking = false; A.askDone = true;
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
        stopRec(); dropMic();
        cancelAnimationFrame(A.raf);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', place);
        const E = A.el; A.el = null; A.hist = []; A.phase = 'idle';
        if (E) { E.root.classList.remove('show'); setTimeout(() => E.root.remove(), 320); }
        wakeMaybeResume();
    }
    function toggle() { if (A.open) close(); else open(); }
    function onKey(e) {
        if (!A.open) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }

    async function setCfg(key, val) {
        if (!(key in DEF)) return false;
        if (key === 'wake') {
            if (val) {
                if (!SR) { setWakeStatus('unsupported'); return false; }
                if (!(await hasGroqKey())) { cfg.wake = false; saveCfg(); setWakeStatus('nokey'); return false; }
                try {
                    if (typeof AppPermissions !== 'undefined') {
                        const a = await AppPermissions.request('berkeai', ['microphone']);
                        if (!a.microphone) { cfg.wake = false; saveCfg(); setWakeStatus('off'); return false; }
                    }
                } catch (e) {}
                W.blocked = false; W.netErr = 0; W.fast = 0;
                cfg.wake = true; saveCfg();
                wakeStart();
                return true;
            }
            cfg.wake = false; saveCfg(); wakeStop(); setWakeStatus(SR ? 'off' : 'unsupported');
            return true;
        }
        if (key === 'silence') val = clamp(Number(val) || DEF.silence, 0.8, 4);
        if (key === 'skin') {
            val = SKINS.includes(val) ? val : 'classic';
            cfg.skin = val; saveCfg();
            if (A.el) { A.el.root.dataset.skin = val; place(); }
            return true;
        }
        cfg[key] = (typeof DEF[key] === 'boolean') ? !!val : val;
        saveCfg();
        return true;
    }

    function init() {
        patchSR();
        document.addEventListener('keydown', (e) => {
            if (!cfg.hotkey) return;
            if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyA') {
                if (window.ShortcutManager && ShortcutManager.isRebound('assistant')) return;
                if (isLocked()) return;
                e.preventDefault(); e.stopPropagation();
                toggle();
            }
        }, true);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) wakeStop();
            else wakeMaybeResume();
        });
        setInterval(() => {
            const lk = isLocked();
            if (lk === W.locked) return;
            W.locked = lk;
            if (lk) { if (A.open) close(); wakeStop(); } else wakeMaybeResume();
        }, 2500);
        W.locked = isLocked();
        setWakeStatus(!SR ? 'unsupported' : (cfg.wake ? 'paused' : 'off'));
        if (cfg.wake) wakeMaybeResume();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.BerkeAssistant = {
        open: open, close: close, toggle: toggle, isOpen: () => A.open,
        supported: () => !!SR,
        getCfg: () => Object.assign({}, cfg),
        setCfg: setCfg,
        wakeStatus: () => W.status,
        onStatus: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
        matchWake: matchWake,
        hasKey: hasGroqKey
    };
})();
