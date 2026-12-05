const L6Captions = (function () {
    'use strict';
    let rec = null, on = false, el = null, styleEl = null, wantRun = false, restartT = 0, errCount = 0;
    let finalText = '', interim = '', trText = '', trQueue = Promise.resolve(), tr = null, trKey = '';
    const E = (s) => Lite6.esc(s);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    const LANGS = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
    const LNAME = { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français' };
    function cfg() { return Object.assign({ src: (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'), dst: 'off', size: 22 }, Lite6.get('captions', {})); }
    function save(c) { Lite6.set('captions', c); }

    const css = `
    #l6-cap{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);width:min(860px,92vw);z-index:99500;color:#fff;border-radius:18px;padding:10px 16px 12px;
        background:linear-gradient(160deg,rgba(14,18,30,.86),rgba(8,10,18,.9));border:1px solid rgba(255,255,255,.16);
        backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 18px 44px rgba(0,0,0,.55);font-family:system-ui,sans-serif}
    #l6-cap .c-bar{display:flex;align-items:center;gap:8px;font-size:11.5px;opacity:.75;margin-bottom:6px;cursor:grab}
    #l6-cap .c-dot{width:8px;height:8px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444;animation:l6cap 1.2s infinite}
    @keyframes l6cap{50%{opacity:.25}}
    #l6-cap select,#l6-cap button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:8px;font-size:11.5px;padding:3px 7px;cursor:pointer}
    #l6-cap select option{color:#000}
    #l6-cap .c-sp{flex:1}
    #l6-cap .c-txt{line-height:1.4;max-height:4.4em;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;min-height:1.4em}
    #l6-cap .c-fin{opacity:1}#l6-cap .c-int{opacity:.6}
    #l6-cap .c-tr{margin-top:6px;color:#7fe8ff;line-height:1.35;max-height:3.2em;overflow:hidden}
    #l6-cap .c-note{font-size:12px;opacity:.7;margin-top:4px}
    @media(min-width:1100px){#l6-cap{width:min(760px,calc(100vw - 760px))}}`;

    function build() {
        if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'l6-cap-style'; styleEl.textContent = css; document.head.appendChild(styleEl); }
        const c = cfg();
        el = document.createElement('div'); el.id = 'l6-cap';
        const opts = (sel, off) => (off ? `<option value="off"${sel === 'off' ? ' selected' : ''}>${E(tl('l.extras.no_translation'))}</option>` : '') +
            Object.keys(LANGS).map(k => `<option value="${k}"${sel === k ? ' selected' : ''}>${LNAME[k]}</option>`).join('');
        el.innerHTML = `
            <div class="c-bar"><span class="c-dot"></span><span>${E(tl('l.captions.live_captions'))}</span>
                <span class="c-sp"></span>
                <select data-k="src" title="${E(tl('l.captions.spoken_language'))}">${opts(c.src, false)}</select>
                <span>→</span>
                <select data-k="dst" title="${E(tl('l.captions.translate_to'))}">${opts(c.dst, true)}</select>
                <button data-a="size" title="Aa">Aa</button>
                <button data-a="clear" title="${E(tl('l.devtools.clear'))}">⌫</button>
                <button data-a="close" title="${E(tl('l.airdrop.close'))}">✕</button></div>
            <div class="c-txt" style="font-size:${c.size}px"><span class="c-fin"></span><span class="c-int"></span></div>
            <div class="c-tr" style="font-size:${Math.round(c.size * 0.82)}px"></div>
            <div class="c-note"></div>`;
        document.body.appendChild(el);
        el.addEventListener('change', (e) => {
            const k = e.target.dataset && e.target.dataset.k; if (!k) return;
            const cc = cfg(); cc[k] = e.target.value; save(cc);
            if (k === 'src' && rec) { try { rec.lang = LANGS[cc.src]; rec.stop(); } catch (er) {} }
            if (k === 'dst') { tr = null; trKey = ''; trText = ''; paint(); }
        });
        el.addEventListener('click', (e) => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const a = b.dataset.a;
            if (a === 'close') stop();
            else if (a === 'clear') { finalText = ''; interim = ''; trText = ''; paint(); }
            else if (a === 'size') { const cc = cfg(); cc.size = cc.size >= 36 ? 16 : cc.size + 4; save(cc); el.querySelector('.c-txt').style.fontSize = cc.size + 'px'; el.querySelector('.c-tr').style.fontSize = Math.round(cc.size * 0.82) + 'px'; }
        });
        const bar = el.querySelector('.c-bar');
        bar.addEventListener('pointerdown', (e) => {
            if (e.target.closest('select,button')) return;
            const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
            el.style.transform = 'none'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.bottom = 'auto';
            bar.setPointerCapture(e.pointerId);
            const mv = (ev) => { el.style.left = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ev.clientX - dx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 50, ev.clientY - dy)) + 'px'; };
            const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); };
            bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
        });
    }

    function note(msg) { if (el) el.querySelector('.c-note').textContent = msg || ''; }
    function paint() {
        if (!el) return;
        const tail = finalText.length > 220 ? '…' + finalText.slice(-220) : finalText;
        el.querySelector('.c-fin').textContent = tail + (tail && interim ? ' ' : '');
        el.querySelector('.c-int').textContent = interim;
        el.querySelector('.c-tr').textContent = trText;
    }

    async function getTranslator(src, dst) {
        const key = src + '>' + dst;
        if (tr && trKey === key) return tr;
        tr = null; trKey = key;
        if ('Translator' in window) {
            try {
                const av = await window.Translator.availability({ sourceLanguage: src, targetLanguage: dst });
                if (av !== 'unavailable') { tr = await window.Translator.create({ sourceLanguage: src, targetLanguage: dst }); return tr; }
            } catch (e) {  }
        }
        return null;
    }
    function translate(text) {
        const c = cfg(); if (c.dst === 'off' || c.dst === c.src || !text.trim()) return;
        trQueue = trQueue.then(async () => {
            try {
                const t = await getTranslator(c.src, c.dst);
                let out;
                if (t) out = await t.translate(text);
                else out = await Lite6.ai('Translate the following ' + LNAME[c.src] + ' speech into ' + LNAME[c.dst] + '. Reply with ONLY the translation, no quotes, no notes:\n\n' + text);
                trText = (trText + ' ' + out).trim();
                if (trText.length > 240) trText = '…' + trText.slice(-240);
                paint();
            } catch (e) { note(tl('l.captions.translation_failed') + (e.message || e)); }
        });
    }

    function start() {
        if (on) return;
        if (!SR) { LiteUI.notify('💬', tl('l.captions.this_browser_has_no_speech_recogniti'), '💬'); return; }
        on = true; wantRun = true; errCount = 0;
        finalText = interim = trText = '';
        build(); paint();
        note(tl('l.captions.listening_to_the_microphone_start_sp'));
        Lite6.set('captions_on', true);
        spawn();
    }
    function spawn() {
        if (!wantRun) return;
        rec = new SR();
        rec.continuous = true; rec.interimResults = true; rec.lang = LANGS[cfg().src] || 'tr-TR';
        rec.onresult = (ev) => {
            errCount = 0; note('');
            let it = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
                const r = ev.results[i], t = r[0].transcript;
                if (r.isFinal) { finalText = (finalText + ' ' + t).trim(); translate(t); } else it += t;
            }
            interim = it; paint();
        };
        rec.onerror = (e) => {
            if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wantRun = false; note(tl('l.voicerec.microphone_permission_was_denied')); }
            else if (e.error === 'no-speech' || e.error === 'aborted') {  }
            else { errCount++; note(tl('l.captions.recognition_error') + e.error); }
        };
        rec.onend = () => {
            rec = null; interim = ''; paint();
            if (wantRun && errCount < 6) { clearTimeout(restartT); restartT = setTimeout(spawn, 350); }
            else if (wantRun) { wantRun = false; on = false; }
        };
        try { rec.start(); } catch (e) { note(String(e.message || e)); }
    }
    function stop() {
        wantRun = false; on = false; clearTimeout(restartT);
        Lite6.set('captions_on', false);
        if (rec) { try { rec.onend = null; rec.stop(); } catch (e) {} rec = null; }
        if (el) { el.remove(); el = null; }
        tr = null; trKey = '';
    }
    return { start, stop, toggle: function () { on ? stop() : start(); return on; }, isOn: () => on, supported: () => !!SR };
})();
window.L6Captions = L6Captions;
