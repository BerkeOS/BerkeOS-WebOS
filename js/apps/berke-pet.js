(function () {
    'use strict';
    const LANGS = ['tr', 'en', 'de', 'fr'];
    const LOGO = 'assets/icons/logo-blue.webp';
    const ACTS = ['sleep', 'book', 'news', 'article', 'code', 'rest'];
    const EMO = { sleep: '💤', book: '📖', news: '📰', article: '✍️', code: '💻', rest: '☕' };
    const LNAME = { tr: 'Turkish', en: 'English', de: 'German', fr: 'French' };

    const FALLBACK_LANG = 'en';
    const _dc = {};
    const guard = (o) => new Proxy(o, { get: (t, p) => (p in t ? t[p] : (typeof p === 'string' && p !== 'then' ? p : undefined)) });
    const getBundle = (lang) => {
        const I = (typeof I18N !== 'undefined') ? I18N : {};
        const sig = ['tr', 'en', lang].map(l => (I[l] ? 1 : 0)).join('');
        if (_dc[lang] && _dc[lang].sig === sig) return _dc[lang];
        const src = {}; ['tr', 'en', lang].forEach(l => { if (I[l]) Object.assign(src, I[l]); });
        const ui = {}, lines = {}; let pre = ['Hmm,'];
        Object.keys(src).forEach(k => {
            if (k.indexOf('pet.') !== 0) return; const r = k.slice(4), v = src[k];
            if (r.indexOf('line.') === 0) lines[r.slice(5)] = String(v).split('||');
            else if (r === 'pre') pre = String(v).split('||');
            else { const i = r.indexOf('.'); if (i < 0) ui[r] = v; else { const g = r.slice(0, i); (ui[g] = ui[g] || {})[r.slice(i + 1)] = v; } }
        });
        Object.keys(ui).forEach(k => { if (typeof ui[k] === 'object') ui[k] = guard(ui[k]); });
        return (_dc[lang] = { sig, T: guard(ui), lines, pre });
    };
    const osLang = () => { let l = FALLBACK_LANG; try { l = (typeof currentLang !== 'undefined' && currentLang) || localStorage.getItem('berkeos_lang') || FALLBACK_LANG; } catch (e) { } return LANGS.includes(l) ? l : FALLBACK_LANG; };
    const ensureLang = (lang) => { const need = [FALLBACK_LANG, lang].filter((x, i, a) => a.indexOf(x) === i); return Promise.all(need.map(l => (typeof loadI18nLang === 'function' && typeof I18N !== 'undefined' && !I18N[l]) ? loadI18nLang(l) : null)); };
    const FEM = /(?<!\bmale\b)(female|woman|girl|kad[ıi]n|yelda|emel|seda|filiz|zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|helena|katja|hedda|marie|am[eé]lie|julie|hortense|denise|[eé]loise|jenny|aria|ana|sonia|libby|maisie|vivienne|brigitte|katja|amala|elke|ingrid|petra|cosette|louise|claire)/i;
    const MALE = /((?<!fe)male|\bman\b|erkek|tolga|ahmet|david|mark|george|guy|stefan|hans|conrad|killian|paul|claude|henri|thomas|daniel|jorge|fred|alex|bernd|jan\b|christopher|ryan|antoine|remy|maurice|jean)/i;
    const voiceGender = (v) => { const n = v.name || ''; if (MALE.test(n) && !/female|woman|kad[ıi]n/i.test(n)) return 'm'; if (FEM.test(n)) return 'f'; return '?'; };
    const ACCS = { none: ['', 0], hat: ['🎩', 2], bow: ['🎀', 3], glasses: ['🕶️', 4], party: ['🥳', 5], crown: ['👑', 6] };
    const ACC_SVG = {
        hat: '<g transform="translate(300 66) rotate(30) scale(1.3)"><ellipse cx="0" cy="2" rx="80" ry="12" fill="#1f1f1f" stroke="#000" stroke-width="4"/><rect x="-47" y="-68" width="94" height="70" rx="6" fill="#2c2c2c" stroke="#000" stroke-width="4"/><rect x="-47" y="-26" width="94" height="17" fill="#d23b3b"/><ellipse cx="0" cy="-68" rx="47" ry="9" fill="#3b3b3b" stroke="#000" stroke-width="4"/></g>',
        bow: '<g transform="translate(286 336) rotate(-12) scale(1.15)"><path d="M0 0 L-64 -36 L-64 36 Z" fill="#ff4d6d" stroke="#8a1030" stroke-width="6" stroke-linejoin="round"/><path d="M0 0 L64 -36 L64 36 Z" fill="#ff4d6d" stroke="#8a1030" stroke-width="6" stroke-linejoin="round"/><circle r="16" fill="#d6204a" stroke="#8a1030" stroke-width="6"/></g>',
        glasses: '<g transform="translate(262 198) rotate(-8) scale(1.15)"><rect x="-100" y="-28" width="84" height="58" rx="24" fill="#111" stroke="#fff" stroke-width="6"/><rect x="16" y="-28" width="84" height="58" rx="24" fill="#111" stroke="#fff" stroke-width="6"/><path d="M-16 -6 q16 -14 32 0" stroke="#fff" stroke-width="7" fill="none"/><path d="M-84 -14 l22 -10 M32 -14 l22 -10" stroke="#8fd0ff" stroke-width="6" opacity=".75" stroke-linecap="round"/></g>',
        party: '<g transform="translate(300 66) rotate(30) scale(1.3)"><path d="M-50 4 L0 -124 L50 4 Z" fill="#ff6bd6" stroke="#9c1f86" stroke-width="6" stroke-linejoin="round"/><path d="M-32 -30 L32 -30 M-17 -70 L17 -70" stroke="#ffe14a" stroke-width="10" stroke-linecap="round"/><circle cx="0" cy="-128" r="14" fill="#ffe14a" stroke="#b89b00" stroke-width="5"/></g><circle cx="150" cy="40" r="7" fill="#ffe14a"/><circle cx="440" cy="60" r="7" fill="#5ad1ff"/><rect x="120" y="100" width="14" height="14" rx="3" fill="#ff6bd6" transform="rotate(20 127 107)"/><rect x="430" y="150" width="14" height="14" rx="3" fill="#7dff8a" transform="rotate(-25 437 157)"/><circle cx="105" cy="170" r="6" fill="#5ad1ff"/>',
        crown: '<g transform="translate(300 66) rotate(30) scale(1.3)"><path d="M-64 4 L-70 -60 L-35 -31 L0 -76 L35 -31 L70 -60 L64 4 Z" fill="#ffd54a" stroke="#b8860b" stroke-width="6" stroke-linejoin="round"/><rect x="-64" y="-8" width="128" height="16" rx="4" fill="#f5b800" stroke="#b8860b" stroke-width="5"/><circle cx="-70" cy="-64" r="8" fill="#ff5a5a"/><circle cx="0" cy="-80" r="9" fill="#ff5a5a"/><circle cx="70" cy="-64" r="8" fill="#ff5a5a"/><circle cx="0" cy="0" r="6" fill="#5ab0ff"/></g>'
    };
    const RISKY = /(\beval\s*\(|document\.cookie|XMLHttpRequest|\bfetch\s*\(|WebSocket|navigator\.sendBeacon|localStorage|indexedDB|\bimport\s*\()/i;
    const TONES = { thick: [0.5, 0.85], thin: [1.8, 1.1], robot: [0.1, 0.75], cute: [1.5, 1.15], girl: [1.7, 1.05], woman: [1.2, 1.0] };
    const PERS_AI = { calm: 'calm and gentle', energetic: 'very energetic and excited', sassy: 'sassy, teasing and a bit of a know-it-all but kind', shy: 'shy, soft-spoken and hesitant' };

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const uk = (k) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(k) : k;
    const rd = (k, d) => { try { const v = localStorage.getItem(uk(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
    const wr = (k, v) => { try { localStorage.setItem(uk(k), JSON.stringify(v)); } catch (e) { } };
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    const rint = (a, b) => a + Math.random() * (b - a);

    const DEF = {
        on: false, name: 'Berke', pers: 'calm', lang: 'auto', voice: true, vol: 70, tone: 'cute', size: 'l',
        talkMin: 3, talkMax: 8, bored: 15, sleepAfter: 25, sleepLen: 10, actMin: 1, actMax: 3,
        acts: { sleep: 1, book: 1, news: 1, article: 1, code: 1, rest: 1 }, newsMode: 'mixed', country: '',
        weather: false, react: true, model: '', modelAt: 0, autoSave: true, protect: true, keyMode: 'hours', keyEvery: 1, voiceName: '', pitch: 1, rate: 1,
        keys: [0, 1, 2, 3, 4].map(() => ({ key: '', from: 0, to: 24 }))
    };

    const Pet = {
        cfg: null, state: 'idle', stateUntil: 0, sleepReason: '', act: null, thought: '', root: null, bubbleEl: null, imgEl: null, badgeEl: null,
        lastInteract: Date.now(), nextTalk: 0, blockUntil: 0, lastApp: 0, lastBored: 0, chat: [], tab: 'chat', detail: null, showTrash: false, web: false, battSaid: 0, wxAt: 0, wxSaid: 0, offlineSaid: false,

        load() { this.st = Object.assign({ xp: 0, hunger: 80, fun: 80, acc: 'none', last: Date.now(), clicks: 0 }, rd('berkepet_state', {})); this.rem = rd('berkepet_rem', []); this.calls = []; this.errs = []; const c = rd('berkepet_cfg', {}); this.cfg = Object.assign({}, DEF, c); this.cfg.acts = Object.assign({}, DEF.acts, c.acts || {}); const ks = (c.keys || []).slice(0, 5); this.cfg.keys = DEF.keys.map((d, i) => Object.assign({}, d, ks[i] || {})); this.keysReady = false; this.loadKeys(); },
        save() { wr('berkepet_cfg', Object.assign({}, this.cfg, { keys: this.cfg.keys.map(k => ({ from: k.from, to: k.to, key: '' })) })); this.saveKeys(); },
        async saveKeys() {
            if (!this.keysReady) return; const arr = this.cfg.keys.map(k => k.key || '');
            try { if (typeof SecureStorage !== 'undefined') { wr('berkepet_keys', { enc: await SecureStorage.encrypt(JSON.stringify(arr)) }); return; } } catch (e) { }
            wr('berkepet_keys', { plain: arr });
        },
        async loadKeys() {
            const o = rd('berkepet_keys', null); let arr = null;
            try { if (o && o.enc) arr = JSON.parse(await SecureStorage.decrypt(o.enc)); else if (o && o.plain) arr = o.plain; } catch (e) { }
            const legacy = !o && this.cfg.keys.some(k => k.key);
            if (Array.isArray(arr)) arr.forEach((k, i) => { if (this.cfg.keys[i] && k) this.cfg.keys[i].key = k; });
            this.keysReady = true; if (legacy || (o && o.plain)) this.save();
            if (this.win() && this.tab === 'set') this.render();
        },
        saveSt() { wr('berkepet_state', this.st); }, saveRem() { wr('berkepet_rem', this.rem); },
        L() { return this.cfg.lang === 'auto' ? osLang() : (LANGS.includes(this.cfg.lang) ? this.cfg.lang : FALLBACK_LANG); },
        ensureLang() { return ensureLang(this.L()); },
        T() { return getBundle(this.L()).T; },
        items() { return rd('berkepet_items', []); }, saveItems(a) { wr('berkepet_items', a.slice(0, 40)); },
        stats() { const s = rd('berkepet_stats', {}); const d = new Date().toDateString(); return s.d === d ? s : { d, m: {} }; },
        addStat(a, min) { const s = this.stats(); s.m[a] = (s.m[a] || 0) + min; wr('berkepet_stats', s); },

        persona(t) {
            const p = this.cfg.pers, l = this.L();
            if (p === 'energetic') return t + ' ⚡';
            if (p === 'sassy') return rnd(getBundle(l).pre) + ' ' + t + ' 😏';
            if (p === 'shy') return '… ' + t + ' 🙈';
            return t;
        },
        line(k, rep) { const arr = getBundle(this.L()).lines[k] || ['...']; let s = rnd(arr); if (rep) for (const x in rep) s = s.replace('{' + x + '}', rep[x]); return this.persona(s); },
        say(text, opts) {
            opts = opts || {}; if (!this.cfg.on || !this.bubbleEl) return; if (this.prank && !opts.prank) return;
            const now = Date.now();
            if (!opts.now && now < (this._hold || 0)) {
                this._q = this._q || [];
                if (this._q.length >= 2) { const i = this._q.findIndex(x => !x.o.item); this._q.splice(i < 0 ? 0 : i, 1); }
                this._q.push({ text, o: opts }); this.schedSay(); return;
            }
            this.showSay(text, opts);
        },
        schedSay() { if (this._qt) return; this._qt = setTimeout(() => { this._qt = null; const n = (this._q || []).shift(); if (n) this.showSay(n.text, n.o); if ((this._q || []).length) this.schedSay(); }, Math.max(80, (this._hold || 0) - Date.now() + 60)); },
        showSay(text, opts) {
            let s = String(text).replace(/\s+/g, ' ').trim(); if (s.length > 90) s = s.slice(0, 87) + '…';
            this.bubbleEl.textContent = s; this.bubbleEl.dataset.item = opts.item || '';
            this.bubbleEl.classList.add('show');
            this._hold = Date.now() + Math.min(6500, Math.max(opts.silent === true ? 2000 : 2600, s.length * 65));
            clearTimeout(this._bt); this._bt = setTimeout(() => this.bubbleEl && this.bubbleEl.classList.remove('show'), Math.max(opts.ms || 6500, this._hold - Date.now()));
            if (opts.now) { this._q = []; }
            if (opts.silent !== true) this.speak(s, false, !!opts.now);
        },
        pickVoice() {
            try {
                const vs = speechSynthesis.getVoices(), lg = this.L(); if (this.cfg.voiceName) { const v = vs.find(x => x.name === this.cfg.voiceName); if (v) return v; }
                if (['girl', 'woman'].includes(this.cfg.tone)) {
                    const pool = vs.filter(x => x.lang.toLowerCase().replace('_', '-').startsWith(lg)); if (!pool.length) return null;
                    const sc = (v) => ({ f: 3, '?': 0, m: -5 }[voiceGender(v)]) + (/google/i.test(v.name) ? 1 : 0);
                    return pool.slice().sort((a, b) => sc(b) - sc(a))[0];
                }
            } catch (e) { } return null;
        },
        voiceHtml(c, T) {
            let vs = []; try { vs = speechSynthesis.getVoices(); } catch (e) { }
            const lg = this.L(), mine = vs.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lg)), other = vs.filter(v => mine.indexOf(v) < 0);
            const opt = (v) => '<option value="' + esc(v.name) + '"' + (v.name === c.voiceName ? ' selected' : '') + '>' + ({ f: '♀ ', m: '♂ ', '?': '' }[voiceGender(v)]) + esc(v.name) + '</option>';
            const f = mine.filter(v => voiceGender(v) === 'f').length;
            return '<label><span>' + esc(T.voiceSel) + '</span><select data-s="voiceName"><option value="">' + esc(T.voiceAuto) + '</option><optgroup label="' + esc(lg.toUpperCase()) + '">' + mine.map(opt).join('') + '</optgroup>' + (other.length ? '<optgroup label="…">' + other.map(opt).join('') + '</optgroup>' : '') + '</select></label>' +
                '<div style="font-size:11px;opacity:.72;margin:-2px 0 6px;line-height:1.4">' + esc(T.voiceInfo.replace('{n}', mine.length).replace('{f}', f)) + (f ? '' : ' ' + esc(T.voiceNoFem)) + ' ' + esc(T.voicePitchNote) + '</div>';
        },
        speak(s, force, interrupt) {
            if ((!this.cfg.voice && !force) || !('speechSynthesis' in window) || (this.state === 'sleep' && !force)) return;
            try {
                if (interrupt || speechSynthesis.pending) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.replace(/[^\p{L}\p{N}\s.,!?'-]/gu, ''));
                const tn = this.cfg.tone === 'custom' ? [this.cfg.pitch, this.cfg.rate] : (TONES[this.cfg.tone] || TONES.cute); u.pitch = tn[0]; u.rate = tn[1]; const vo = this.pickVoice(); if (vo) u.voice = vo; u.volume = Math.max(0, Math.min(1, this.cfg.vol / 100));
                u.lang = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' }[this.L()]; speechSynthesis.speak(u);
            } catch (e) { }
        },

        build() {
            if (document.getElementById('berkepet-root')) return;
            const st = document.createElement('style'); st.id = 'berkepet-css';
            st.textContent = `
#berkepet-root{position:fixed;right:16px;bottom:64px;z-index:9991;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;transition:bottom .3s}
#berkepet-root.hide{display:none}#berkepet-root.ovl{display:none}#berkepet-root.bpk #berkepet-img{filter:drop-shadow(0 0 16px rgba(255,40,50,.75))}
#berkepet-bubble{max-width:200px;padding:7px 11px;border-radius:14px 14px 4px 14px;background:rgba(15,25,45,.92);color:#eaf2ff;font:12px/1.35 system-ui,sans-serif;border:1px solid rgba(90,150,255,.5);box-shadow:0 4px 14px rgba(0,0,0,.4);opacity:0;transform:translateY(6px);transition:.25s;pointer-events:none;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#berkepet-bubble.show{opacity:1;transform:none;pointer-events:auto;cursor:pointer}
#berkepet-wrap{position:relative;pointer-events:auto;cursor:pointer;user-select:none}
#berkepet-img{display:block;object-fit:contain;filter:drop-shadow(0 0 14px rgba(30,110,255,.55));animation:bpb 3.2s ease-in-out infinite;-webkit-user-drag:none}
#berkepet-root.sleep #berkepet-img{filter:grayscale(.6) brightness(.7);animation:bpb 6s ease-in-out infinite}
#berkepet-root.busy #berkepet-img{animation:bpw .9s ease-in-out infinite}
#berkepet-acc{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}
#berkepet-wrap .bpp{position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);display:none;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.55));animation:bpt .5s ease-in-out infinite}
@keyframes bpt{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-1.5px)}}
#berkepet-badge{position:absolute;left:-6px;top:-4px;font-size:20px;filter:drop-shadow(0 2px 4px #000)}
@keyframes bpb{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes bpw{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-3px) rotate(2deg)}}`;
            document.head.appendChild(st);
            const r = document.createElement('div'); r.id = 'berkepet-root';
            r.innerHTML = '<div id="berkepet-bubble"></div><div id="berkepet-wrap"><img id="berkepet-img" src="' + LOGO + '" alt="" draggable="false"><svg class="bpp" data-p="code" viewBox="0 0 120 80" style="overflow:visible"><defs><radialGradient id="bpg"><stop offset="0" stop-color="#8fd0ff" stop-opacity=".8"/><stop offset="1" stop-color="#8fd0ff" stop-opacity="0"/></radialGradient></defs><ellipse cx="60" cy="4" rx="60" ry="26" fill="url(#bpg)"/><path d="M21 7 L99 7 L108 58 L12 58 Z" fill="#c4cfdc" stroke="#7f91a8" stroke-width="2.5" stroke-linejoin="round"/><path d="M21 7 L99 7 L100.5 13 L19.5 13 Z" fill="#e9eff6" opacity=".9"/><path d="M30 16 L52 16 L36 54 L18 54 Z" fill="#fff" opacity=".18"/><image href="' + LOGO + '" x="46" y="21" width="28" height="28" preserveAspectRatio="xMidYMid meet"/><rect x="9" y="56" width="102" height="8" rx="4" fill="#56647a" stroke="#3d4a5e" stroke-width="1.5"/><path d="M5 64 L115 64 L118 73 L2 73 Z" fill="#9fb0c4" stroke="#6f8199" stroke-width="2" stroke-linejoin="round"/><rect x="16" y="66" width="12" height="3.5" rx="1.5" fill="#56647a"/><rect x="33" y="66" width="12" height="3.5" rx="1.5" fill="#56647a"/><rect x="92" y="66" width="12" height="3.5" rx="1.5" fill="#56647a"/></svg><svg class="bpp" data-p="book" viewBox="0 0 120 76"><path d="M60 10 L8 16 L12 66 L60 62 Z" fill="#2a5db0" stroke="#173a73" stroke-width="2.5" stroke-linejoin="round"/><path d="M60 10 L112 16 L108 66 L60 62 Z" fill="#3470cc" stroke="#173a73" stroke-width="2.5" stroke-linejoin="round"/><path d="M60 8 L60 64" stroke="#173a73" stroke-width="4"/><path d="M14 22 L56 17 M14 30 L56 25" stroke="#e9dfc4" stroke-width="2" opacity=".75"/><path d="M106 22 L64 17 M106 30 L64 25" stroke="#e9dfc4" stroke-width="2" opacity=".75"/><image href="' + LOGO + '" x="76" y="30" width="22" height="22" preserveAspectRatio="xMidYMid meet" opacity=".85"/></svg><svg class="bpp" data-p="news" viewBox="0 0 120 76"><path d="M60 6 L6 12 L10 68 L60 64 Z" fill="#e8e6df" stroke="#9a978c" stroke-width="2" stroke-linejoin="round"/><path d="M60 6 L114 12 L110 68 L60 64 Z" fill="#f1efe8" stroke="#9a978c" stroke-width="2" stroke-linejoin="round"/><path d="M60 6 L60 64" stroke="#b5b2a6" stroke-width="2"/><rect x="16" y="16" width="36" height="26" rx="2" fill="#d4d1c6" stroke="#b5b2a6" stroke-width="1.5"/><rect x="68" y="16" width="36" height="26" rx="2" fill="#d4d1c6" stroke="#b5b2a6" stroke-width="1.5"/><path d="M16 50 H52 M16 56 H46 M68 50 H104 M68 56 H98" stroke="#b5b2a6" stroke-width="2.5"/></svg><svg class="bpp" data-p="article" data-w="0.62" viewBox="0 0 90 80"><rect x="10" y="10" width="70" height="62" rx="5" fill="#a8743c" stroke="#6b4421" stroke-width="2.5"/><rect x="30" y="3" width="30" height="13" rx="3" fill="#aab4c2" stroke="#6f7b8c" stroke-width="2"/><circle cx="45" cy="9.5" r="2.5" fill="#6f7b8c"/><image href="' + LOGO + '" x="34" y="30" width="22" height="22" preserveAspectRatio="xMidYMid meet" opacity=".85"/><g transform="rotate(30 74 56)"><rect x="70" y="34" width="8" height="32" fill="#f2c230" stroke="#9a7a10" stroke-width="1.5"/><polygon points="70,66 78,66 74,76" fill="#f1d9b5" stroke="#9a7a10" stroke-width="1"/></g></svg><svg class="bpp" data-p="rest" data-w="0.5" viewBox="0 0 76 80"><path d="M26 6 q-5 7 0 12 M38 2 q-5 8 0 14 M50 6 q-5 7 0 12" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/><rect x="8" y="28" width="42" height="42" rx="9" fill="#f4f1ea" stroke="#b9b2a2" stroke-width="2.5"/><ellipse cx="29" cy="28" rx="21" ry="5" fill="#6b3f1d" stroke="#b9b2a2" stroke-width="2"/><path d="M50 38 q17 0 17 14 q0 14 -17 14" fill="none" stroke="#b9b2a2" stroke-width="5" stroke-linecap="round"/></svg><svg id="berkepet-acc" viewBox="0 0 512 512"></svg><span id="berkepet-badge"></span></div>';
            document.body.appendChild(r);
            this.root = r; this.bubbleEl = r.querySelector('#berkepet-bubble'); this.imgEl = r.querySelector('#berkepet-img'); this.badgeEl = r.querySelector('#berkepet-badge'); this.accEl = r.querySelector('#berkepet-acc'); this.props = {}; r.querySelectorAll('.bpp').forEach(e => { this.props[e.dataset.p] = e; });
            r.querySelector('#berkepet-wrap').addEventListener('click', () => this.onClick());
            this.bubbleEl.addEventListener('click', () => { const id = this.bubbleEl.dataset.item; this.detail = id || null; if (id) this.tab = 'made'; this.openApp(); });
            window.addEventListener('resize', () => this.place());
            try {
                const nc = document.getElementById('notification-container'), re = document.getElementById('recovery-screen'), ob = new MutationObserver(() => this.place());
                if (nc) ob.observe(nc, { childList: true });
                if (re) ob.observe(re, { attributes: true, attributeFilter: ['class'] });
            } catch (e) { }
            this.apply();
        },
        apply() {
            if (!this.root) return; this.root.classList.toggle('hide', !this.cfg.on);
            const px = { s: 56, m: 84, l: 120 }[this.cfg.size] || 84; this.imgEl.style.width = px + 'px'; this.imgEl.style.height = px + 'px';
            this.root.classList.toggle('sleep', this.state === 'sleep' || this.state === 'blocked');
            this.root.classList.toggle('busy', this.state === 'busy');
            const cur = this.state === 'busy' && this.act ? this.act.type : null; const coding = !!(cur && this.props[cur]); Object.keys(this.props).forEach(k => { const e = this.props[k]; e.style.display = k === cur ? 'block' : 'none'; e.style.width = Math.round(px * (+e.dataset.w || 0.85)) + 'px'; });
            this.badgeEl.textContent = this.state === 'busy' && this.act && !coding ? EMO[this.act.type] : (this.state === 'sleep' || this.state === 'blocked' ? '💤' : '');
            this.accEl.innerHTML = ACC_SVG[this.st.acc] || ''; this.accEl.style.width = px + 'px'; this.accEl.style.height = px + 'px';
            this.place();
        },
        place() {
            if (!this.root || this.prank) return; let bottom = 16;
            ['#taskbar', '#apple-dock', '.apple-dock', '.win11-taskbar'].forEach(sel => {
                const el = document.querySelector(sel); if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
                const b = el.getBoundingClientRect(); if (b.height > 0 && b.top > window.innerHeight / 2) bottom = Math.max(bottom, window.innerHeight - b.top + 8);
            });
            const nc = document.getElementById('notification-container');
            if (nc && nc.children.length) { const nb = nc.getBoundingClientRect(); if (nb.height > 0) bottom = Math.max(bottom, window.innerHeight - nb.top + 8); }
            const re = document.getElementById('recovery-screen');
            this.root.classList.toggle('ovl', !!(re && re.classList.contains('active')));
            this.root.style.bottom = bottom + 'px';
        },
        onClick() {
            if (this.state === 'blocked') { this.say(this.line('limit'), { silent: true }); return; }
            this.touch(); if (this.state === 'sleep') { this.wake(); return; }
            this.st.clicks++; if (this.st.clicks % 5 === 0) this.addXp(1); this.say(this.line('click'), { now: true });
        },
        touch() { this.lastInteract = Date.now(); },
        openApp() { if (typeof openApp === 'function') openApp('berkepet'); setTimeout(() => this.render(), 120); },

        sleep(min, reason) { this.endAct(true); this.state = reason === 'limit' ? 'blocked' : 'sleep'; this.sleepReason = reason; this.stateUntil = Date.now() + min * 60000; this.apply(); this.renderHeader(); },
        wake() { if (this.sleepReason === 'bored') this.lastInteract = Date.now() - this.cfg.bored * 60000; this.state = 'idle'; this.sleepReason = ''; this.apply(); this.say(this.line('wake')); this.nextTalk = Date.now() + rint(this.cfg.talkMin, this.cfg.talkMax) * 60000; this.dream(); },
        endAct(abort) { if (this.act) { if (abort) this.act.abort = true; this.act = null; } if (this.state === 'busy') this.state = 'idle'; },

        pickActivity() {
            const on = ACTS.filter(a => this.cfg.acts[a]); if (!on.length) return;
            const type = rnd(on), min = Math.round(rint(this.cfg.actMin, this.cfg.actMax) * 10) / 10 || 1;
            if (type === 'sleep') { this.say(this.line('sleep')); this.sleep(Math.max(1, min), 'act'); this.addStat('sleep', min); return; }
            this.act = { type, min, end: Date.now() + min * 60000, done: false, result: null, abort: false };
            this.state = 'busy'; this.apply(); this.say(this.line(type)); this.addStat(type, min);
            this.thought = '';
            if (['book', 'news', 'article', 'code'].includes(type)) this.produce(this.act);
        },
        finishAct() {
            const a = this.act; if (!a) return; this.act = null; this.state = 'idle'; this.apply();
            if (a.result) {
                const it = a.result, T = this.T(); if (it.kind === 'code' && this.riskyCode(it.body)) it.warn = true; const items = this.items(); items.unshift(it); this.saveItems(items); this.addXp(5); this.achMade();
                if (this.cfg.autoSave && ['code', 'news', 'article', 'fact', 'dream'].includes(it.kind)) { const pth = this.saveFile(it); if (pth) it.file = pth; this.saveItems(items); }
                const msg = T.made1.replace('{t}', it.title);
                this.say((it.warn ? '⚠️ ' : '') + (it.kind === 'fact' ? (T.kinds.fact + ': ' + it.body) : msg), { item: it.id });
                if (typeof showNotification === 'function') try { showNotification('🐾 ' + this.cfg.name, msg, '🐾'); } catch (e) { }
                if (this.win()) this.render();
            } else if (a.type === 'rest') this.say(this.line('rest'));
        },


        level() { return Math.floor(Math.sqrt(this.st.xp / 20)) + 1; },
        addXp(n) {
            const before = this.level(); this.st.xp += n; this.saveSt(); const now = this.level();
            if (now > before) { this.say(this.line('levelup', { n: now })); }
            if (typeof Achievements !== 'undefined') {
                try {
                    Achievements.DEFS.pet_lv3 = Achievements.DEFS.pet_lv3 || { icon: '🐾', tr: 'Pet Dostu', en: 'Pet Friend', desc_tr: 'BerkeOS Pet 3. seviye', desc_en: 'BerkeOS Pet level 3' };
                    Achievements.DEFS.pet_lv6 = Achievements.DEFS.pet_lv6 || { icon: '👑', tr: 'Pet Efendisi', en: 'Pet Master', desc_tr: 'BerkeOS Pet 6. seviye', desc_en: 'BerkeOS Pet level 6' };
                    if (now >= 3) Achievements.unlock('pet_lv3'); if (now >= 6) Achievements.unlock('pet_lv6');
                } catch (e) { }
            }
            if (this.win()) this.renderHeader();
        },
        achMade() { try { if (typeof Achievements !== 'undefined') { Achievements.DEFS.pet_made = Achievements.DEFS.pet_made || { icon: '🎁', tr: 'İlk Hediye', en: 'First Gift', desc_tr: 'Pet\'in ilk eserini yaptı', desc_en: 'Pet made its first creation' }; Achievements.unlock('pet_made'); } } catch (e) { } },
        decay() {
            const now = Date.now(), el = (now - this.st.last) / 60000; if (el < 1) return; this.st.last = now;
            this.st.hunger = Math.max(0, this.st.hunger - el / 6); this.st.fun = Math.max(0, this.st.fun - el / 5); this.saveSt();
            if (this.st.hunger < 20 && now - (this._hs || 0) > 20 * 60000 && this.state === 'idle') { this._hs = now; this.say(this.line('hungry')); }
        },
        care(kind) {
            this.touch(); if (this.state === 'blocked') { this.say(this.line('limit'), { silent: true }); return; } if (this.state === 'sleep') this.wake();
            if (kind === 'feed') { this.st.hunger = Math.min(100, this.st.hunger + 35); this.say(this.line('fed'), { now: true }); }
            else if (kind === 'play') { this.st.fun = Math.min(100, this.st.fun + 35); this.say(this.line('played'), { now: true }); }
            else { this.st.fun = Math.min(100, this.st.fun + 10); this.say(this.line('loved'), { now: true }); }
            this.addXp(2); this.saveSt(); if (this.win()) this.renderHeader();
        },
        music() {
            this.touch(); this.say(this.line('music'));
            try {
                openApp('music');
                setTimeout(() => {
                    if (typeof MusicState !== 'undefined' && MusicState.playlist && MusicState.playlist.length && typeof musicPlayIndex === 'function') musicPlayIndex(Math.floor(Math.random() * MusicState.playlist.length));
                    else this.say('🎵 ' + this.T().noMusic, { silent: true });
                }, 900);
            } catch (e) { }
        },

        saveFile(it) {
            const T = this.T(); if (typeof VirtualFS === 'undefined') return null;
            const old = VirtualFS.currentPath.slice();
            try {
                const base = old[0] === 'Kullanıcılar' ? old.slice(0, 2) : null; if (!base) return null;
                VirtualFS.currentPath = base.concat(['Belgeler']); let d = VirtualFS.getCurrentDir();
                if (!d || d.type !== 'folder') { VirtualFS.currentPath = base.concat(['Masaüstü']); d = VirtualFS.getCurrentDir(); if (!d || d.type !== 'folder') return null; }
                VirtualFS.createFolder('BerkeOS Pet'); const dir = VirtualFS.currentPath.concat(['BerkeOS Pet']); VirtualFS.currentPath = dir;
                if (it.kind === 'fact' || it.kind === 'dream') {
                    const fnm = T[it.kind === 'fact' ? 'fileFacts' : 'fileDreams'] + '.md', entry = '## ' + new Date(it.at).toLocaleString(this.L()) + '\n\n' + it.body + '\n\n';
                    const cur = VirtualFS.readFile(fnm); let ok;
                    if (cur === null) ok = VirtualFS.createFile(fnm, '# ' + fnm.replace(/\.md$/, '') + '\n\n' + entry);
                    else ok = cur.indexOf(it.body) >= 0 ? true : VirtualFS.writeFile(fnm, cur + entry);
                    return ok ? dir.slice(-3).join('/') + '/' + fnm : null;
                }
                const ext = it.kind === 'code' ? '.html' : '.md'; const nm = (it.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || it.kind) + ' ' + new Date(it.at).toISOString().slice(0, 10) + '-' + it.id.slice(-3) + ext;
                const ok = VirtualFS.createFile(nm, it.body); return ok ? dir.slice(-3).join('/') + '/' + nm : null;
            } catch (e) { return null; } finally { try { VirtualFS.currentPath = old; } catch (e) { } }
        },

        warn(text) { this.say('⚠️ ' + text, { silent: true, ms: 9000, now: true }); try { if (typeof showNotification === 'function') showNotification('⚠️ ' + this.T().warnTitle, text, '⚠️'); } catch (e) { } },
        riskyCode(body) { const m = RISKY.exec(body || ''); return !!m; },
        async guard(msg) {
            const T = this.T(); if (!this.cfg.protect) return true;
            let user = null; try { user = (typeof SystemUsers !== 'undefined' && SystemUsers.activeUser) ? SystemUsers.activeUser() : null; } catch (e) { }
            const name = user && (user.name || user); const hasPw = !!(name && typeof SystemUsers !== 'undefined' && SystemUsers.hasPassword && SystemUsers.hasPassword(name));
            if (!hasPw) { if (typeof osDialog === 'function') return !!(await osDialog({ icon: '⚠️', title: T.warnTitle, message: msg || T.confirmSure, buttons: [{ label: T.cancel, value: false }, { label: T.ok, value: true, variant: 'danger' }], cancelValue: false })); return confirm(msg || T.confirmSure); }
            return new Promise(res => {
                const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147480000;display:flex;align-items:center;justify-content:center';
                o.innerHTML = '<div style="background:#14213a;color:#fff;padding:18px;border-radius:12px;width:290px;font:13px system-ui"><div style="font-weight:600;margin-bottom:6px">🔒 ' + esc(T.pw) + '</div><div style="opacity:.75;margin-bottom:8px">' + esc(msg || T.confirmSure) + '</div><input type="password" style="width:100%;box-sizing:border-box;padding:7px;border-radius:6px;border:1px solid #456;background:#0b1424;color:#fff"><div class="e" style="color:#ff8080;min-height:16px;margin:4px 0"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="c">' + esc(T.cancel) + '</button><button class="k">' + esc(T.ok) + '</button></div></div>';
                document.body.appendChild(o); const inp = o.querySelector('input'); inp.focus();
                const fin = (v) => { o.remove(); res(v); };
                const chk = () => { let ok = false; try { ok = SystemUsers.verifyPassword(name, inp.value); } catch (e) { } if (ok) fin(true); else { o.querySelector('.e').textContent = T.wrongPw; inp.value = ''; } };
                o.querySelector('.k').onclick = chk; o.querySelector('.c').onclick = () => fin(false); inp.onkeydown = (e) => { if (e.key === 'Enter') chk(); if (e.key === 'Escape') fin(false); };
            });
        },

        addRem(text, at) { this.rem.push({ id: 'r' + Date.now().toString(36), text: String(text).slice(0, 120), at, done: false }); this.rem.sort((a, b) => a.at - b.at); this.saveRem(); },
        checkRem() {
            const now = Date.now(); let ch = false;
            this.rem.forEach(r => { if (!r.done && r.at <= now) { r.done = true; ch = true; if (this.state === 'sleep' && this.sleepReason !== 'battery') { this.state = 'idle'; this.apply(); } this.say('⏰ ' + r.text, { ms: 12000, now: true }); try { if (typeof showNotification === 'function') showNotification('⏰ ' + this.T().remDue, r.text, '⏰'); } catch (e) { } } });
            if (ch) { this.rem = this.rem.filter(r => !r.done || now - r.at < 864e5); this.saveRem(); if (this.win() && this.tab === 'rem') this.render(); }
        },
        async parseRem(txt) {
            try {
                const nowS = new Date().toString();
                const j = await this.ai([{ role: 'system', content: 'Extract a reminder. Now is ' + nowS + '. Reply ONLY JSON: {"text":"what to remind","iso":"local ISO datetime YYYY-MM-DDTHH:MM"}. If no time can be determined reply {"text":"","iso":""}.' }, { role: 'user', content: txt }], { max: 150, temp: 0 });
                const m = /\{[\s\S]*\}/.exec(j); if (m) { const o = JSON.parse(m[0]); const at = new Date(o.iso).getTime(); if (o.text && at > Date.now() - 60000) return { text: o.text, at }; }
            } catch (e) { if (e && e.code === 'limit') this.onApiError(e); }
            const m = /(\d{1,2})[:.](\d{2})/.exec(txt); if (m) { const d = new Date(); d.setHours(+m[1], +m[2], 0, 0); if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1); return { text: txt.replace(m[0], '').replace(/hatırlat\w*|remind\w*|erinner\w*|rappel\w*/gi, '').trim() || txt, at: d.getTime() }; }
            return null;
        },
        listen(inp, btn) {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { this.say('🎤 ' + this.T().noMic, { silent: true }); return; }
            const r = new SR(); r.lang = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' }[this.L()]; r.interimResults = false; btn.textContent = '🔴';
            r.onresult = (e) => { inp.value = e.results[0][0].transcript; inp.dispatchEvent(new Event('voice')); }; r.onend = () => { btn.textContent = '🎤'; }; r.onerror = () => { btn.textContent = '🎤'; }; try { r.start(); } catch (e) { btn.textContent = '🎤'; }
        },

        usedList() { return rd('berkepet_used', []); },
        hasUsed(k) { return this.usedList().includes(k); },
        markUsed(k) { const u = this.usedList(); u.push(k); wr('berkepet_used', u.slice(-400)); },
        clearUsed(prefix) { wr('berkepet_used', this.usedList().filter(x => !x.startsWith(prefix))); },
        pickFresh(prefix, list) { let fresh = list.filter(x => !this.hasUsed(prefix + x)); if (!fresh.length) { this.clearUsed(prefix); fresh = list; } return rnd(fresh); },
        avoid() { return ''; },
        isDup(it) {
            const n = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 40);
            return this.items().concat(rd('berkepet_trash', [])).some(x => x.kind === it.kind && n(it.kind === 'fact' ? x.body : x.title) === n(it.kind === 'fact' ? it.body : it.title));
        },
        async produce(a) {
            const l = this.L(), T = getBundle(l).T;
            if (!this.pickKey()) { if (!this._hinted) { this._hinted = true; setTimeout(() => this.say(this.line('nokey')), 4000); } a.skip = true; return; }
            if (!navigator.onLine) { a.skip = true; return; }
            const tokens = Math.min(8000, Math.round(1200 + a.min * 1400)); const country = this.country();
            try {
                let txt, it;
                if (a.type === 'code') {
                    const idea = this.pickFresh('C:', ['snake game','memory card game','tic-tac-toe vs computer','typing speed test','pong','drawing board','pomodoro timer','quiz game','breakout','color mixer','minesweeper','to-do tracker','2048 sliding tiles','flappy bird clone','hangman','sudoku','whack-a-mole','simon says memory','tetris','connect four','rock paper scissors tournament','calculator','unit converter','reaction time tester','piano keyboard','dice roller','coin flip statistics','maze generator','stopwatch and lap timer','habit tracker','word guessing game','number guessing game','falling objects catcher','sliding puzzle','lights out puzzle','bouncing balls physics toy','clicker game','mood journal','budget tracker','flashcards study app','color palette generator','analog clock','space shooter','tower stacking game','checkers','reversi','snake with obstacles','trivia quiz','bmi calculator','random password generator']);
                    txt = await this.ai([{ role: 'system', content: 'You are an expert front-end developer. Write ONE complete single-file HTML app (inline CSS+JS, no external resources, responsive, polished, WORKING). Output format: first line exactly "TITLE: <short title in ' + LNAME[l] + '>", then the full code inside one ```html block. No other text.' }, { role: 'user', content: 'Build: ' + idea + '. UI text in ' + LNAME[l] + '.' + this.avoid('code') }], { max: tokens, temp: 0.7 });
                    const tm = /TITLE:\s*(.+)/i.exec(txt), cm = /```html\s*([\s\S]*?)```/i.exec(txt) || /(<!DOCTYPE[\s\S]*<\/html>)/i.exec(txt);
                    if (!cm) throw 0; it = { kind: 'code', key: 'C:' + idea, title: (tm ? tm[1] : idea).trim().slice(0, 60), body: cm[1].trim() };
                } else if (a.type === 'news') {
                    const mode = this.cfg.newsMode; let today = mode === 'today' || (mode === 'mixed' && Math.random() < 0.4); let ds, q; if (today && this.hasUsed('N:' + new Date().toISOString().slice(0, 10))) today = false;
                    if (today) { ds = new Date().toISOString().slice(0, 10); q = 'Use web search to find the LATEST real news for ' + country + ' (today ' + ds + '). Write a newspaper front page.'; }
                    else { const s = new Date(2000, 0, 1).getTime(), e = Date.now(); for (let i = 0; i < 40; i++) { ds = new Date(rint(s, e)).toISOString().slice(0, 10); if (!this.hasUsed('N:' + ds)) break; } q = 'Use web search to find REAL events that happened on or around ' + ds + ' (world news + ' + country + '). Write that day\'s newspaper edition.'; }
                    txt = await this.ai([{ role: 'system', content: 'You are a newspaper editor. Use ONLY facts found with web search; never invent. If you cannot verify something, leave it out. Write in ' + LNAME[l] + ' with Markdown: a masthead title line (# ), date, 5-8 sections with headlines and short paragraphs, and a short "sources" list. Keep within the token budget.' }, { role: 'user', content: q }], { max: tokens, search: true, temp: 0.4 });
                    it = { kind: 'news', key: 'N:' + ds, title: (today ? '' : ds + ' · ') + (/^#\s*(.+)/m.exec(txt) || [0, T.kinds.news + ' ' + ds])[1].slice(0, 60), body: txt };
                } else if (a.type === 'article') {
                    let topic = '';
                    txt = await this.ai([{ role: 'system', content: 'You write accurate, engaging articles. Use web search to verify facts; never invent facts or sources. Write in ' + LNAME[l] + ' using Markdown, starting with a "# Title" line, 500-900 words, ending with sources.' }, { role: 'user', content: 'Write the article about this topic: ' + (topic = this.pickFresh('A:', ['black holes','octopus intelligence','the history of the printing press','how vaccines work','volcanoes','the Silk Road','deep sea life','quantum computing basics','the invention of the internet','ancient Egyptian engineering','coral reefs','the human immune system','Mars exploration','the Ottoman Empire architecture','renewable energy','the history of chess','how airplanes fly','honeybees','the Great Library of Alexandria','climate and ocean currents','the history of coffee','dinosaur extinction','how GPS works','bioluminescence','the Byzantine Empire','artificial intelligence history','earthquakes and plate tectonics','the Renaissance','sleep science','migratory birds','the periodic table','the history of the bicycle','northern lights','tardigrades','the Roman aqueducts','the origin of languages','mushrooms and fungi networks','the Apollo program','glaciers','the history of mathematics','the Mongol Empire','how the heart works','the history of the telescope','supernovae','the Maya civilization','how batteries work','the Amazon rainforest','the history of the Olympic Games','the Pyramids of Giza','how the brain stores memories','the invention of electricity','Antarctica and its ecosystem','the Viking Age','the physics of rainbows','how solar panels work','the history of paper','the Hubble Space Telescope','the Cold War space race','the life of Leonardo da Vinci','the Industrial Revolution','how antibiotics were discovered','the Great Wall of China','the history of the telephone','black death and medieval Europe','how tides work','the human genome project','the history of aviation','the Sahara desert','the Mariana Trench','how photosynthesis works','the discovery of penicillin','ancient Greek philosophy','the Inca Empire','the physics of sound','how the eye sees color','the history of the railway','the Moon and its formation','the Galapagos Islands and evolution','the Hittites in Anatolia','Gobekli Tepe','the Seljuk Turks','Troy and the Trojan War','the history of Istanbul','how cheese is made','the science of chocolate','the history of tea','the history of the printing of money','the invention of the clock','the Antikythera mechanism','how a refrigerator works','the discovery of DNA structure','the periodic motion of pendulums','the theory of relativity explained simply','the Big Bang theory','dark matter and dark energy','exoplanets','the International Space Station','how rockets work','the history of the computer','the first programming languages','how the internet routes data','cryptography through history','the history of video games','the invention of the transistor','robotics basics','3D printing','how electric cars work','nuclear fusion research','wind energy','hydropower and dams','the water cycle','the ozone layer','rainforest biodiversity','the Great Barrier Reef','whales and their songs','how birds fly','elephants and memory','wolves and ecosystems','the life of ants','butterfly metamorphosis','sharks and their evolution','the Arctic tundra','savanna ecosystems','desert plants adaptations','bamboo and its uses','the history of agriculture','the Green Revolution','how bread and yeast work','the history of spices','the olive tree in the Mediterranean','the history of silk','the history of glass','the art of calligraphy','the history of music instruments','how the violin makes sound','jazz history','the Gothic cathedrals','Ottoman miniature art','the Hagia Sophia','the Colosseum in Rome','the Taj Mahal','Machu Picchu','Petra in Jordan','Cappadocia geology','Pamukkale travertines','Mount Everest','the Alps','the Nile river','the Amazon river','Lake Baikal','the Dead Sea','the Himalayas formation','the Ring of Fire','tsunamis','hurricanes and typhoons','tornadoes','lightning','the history of weather forecasting','the history of maps and cartography','the compass and navigation','Marco Polo travels','Ibn Battuta travels','Piri Reis and his map','the Age of Exploration','the Magna Carta','the French Revolution','the Roman Republic','Alexander the Great','Cleopatra and Ptolemaic Egypt','the Library of Celsus in Ephesus','the Rosetta Stone','the history of writing systems','the history of numbers and zero','Fibonacci and nature','the golden ratio','prime numbers','probability and everyday life','the science of dreams','the science of laughter','how vision illusions work','the human microbiome','the history of medicine','blood types','the sense of smell','why we yawn'])) + '.' + this.avoid('article') }], { max: Math.min(tokens, 4000), search: true, temp: 0.5 });
                    it = { kind: 'article', key: 'A:' + topic, title: (/^#\s*(.+)/m.exec(txt) || [0, T.kinds.article])[1].slice(0, 60), body: txt };
                } else {
                    txt = await this.ai([{ role: 'user', content: 'Give me ONE surprising, true fun fact in ' + LNAME[l] + ', max 2 short sentences, no preface.' + this.avoid('fact') }], { max: 200, temp: 0.9 });
                    it = { kind: 'fact', title: T.kinds.fact + ': ' + txt.trim().replace(/\s+/g, ' ').slice(0, 42) + (txt.trim().length > 42 ? '…' : ''), body: txt.trim() };
                }
                if (a.abort) return; if ((it.key && this.hasUsed(it.key)) || this.isDup(it)) { a.skip = true; return; } if (it.key) this.markUsed(it.key); it.id = 'i' + Date.now().toString(36); it.at = Date.now(); it.lang = l; a.result = it;
            } catch (e) { this.onApiError(e); }
        },
        async dream() {
            if (!this.pickKey() || !navigator.onLine || this.state === 'blocked') return;
            if (this.sleepReason === 'battery') return;
            try {
                const t = await this.ai([{ role: 'user', content: 'You are a pet that just woke up. Tell your short weird dream in ' + LNAME[this.L()] + ', 1-2 sentences.' }], { max: 160, temp: 1 });
                const it = { id: 'i' + Date.now().toString(36), kind: 'dream', title: this.T().kinds.dream + ': ' + t.trim().replace(/\s+/g, ' ').slice(0, 42) + (t.trim().length > 42 ? '…' : ''), body: t.trim(), at: Date.now(), lang: this.L() }; const items = this.items(); items.unshift(it); this.saveItems(items);
                if (this.cfg.autoSave) { const pth = this.saveFile(it); if (pth) { it.file = pth; this.saveItems(items); } }
                setTimeout(() => this.say('💭 ' + it.body, { item: it.id }), 3000);
            } catch (e) { this.onApiError(e); }
        },
        onApiError(e) {
            const code = e && e.code; if (code && code !== 'nokey' && code !== 'offline') { const n = Date.now(); this.errs = this.errs.filter(x => n - x < 600000); this.errs.push(n); if (this.errs.length === 3) this.warn(this.line('warnErr').replace(/ [⚡😏🙈]$/, '')); }
            if (code === 'limit') { this.sleep(5, 'limit'); this.say(this.line('limit'), { silent: true }); }
            else if (code === 'nokey' || code === 'offline') {  }
            else if (this.act) { this.act.skip = true; }
        },

        slotActive(s) { const h = new Date().getHours(), f = +s.from, t = +s.to; return f === t ? true : (f < t ? (h >= f && h < t) : (h >= f || h < t)); },
        pickKey() {
            const ks = this.cfg.keys.filter(k => k.key && k.key.trim()); if (!ks.length) return null;
            if (this.cfg.keyMode === 'rotate') { const step = Math.max(1, +this.cfg.keyEvery || 1) * 60000; return ks[Math.floor(Date.now() / step) % ks.length].key; }
            return (ks.find(k => this.slotActive(k)) || ks[0]).key;
        },
        async scanModel(key) {
            key = key || this.pickKey(); if (!key) throw { code: 'nokey' };
            const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + key } });
            if (!r.ok) throw { code: r.status === 401 || r.status === 429 ? 'limit' : 'http', status: r.status };
            const j = await r.json(), ids = (j.data || []).map(m => m.id);
            const m = ids.find(i => /gpt-oss-20b/i.test(i)) || ids.find(i => /gpt-oss/i.test(i)) || 'openai/gpt-oss-20b';
            this.cfg.model = m; this.cfg.modelAt = Date.now(); this.save(); return m;
        },
        async ai(messages, o) {
            o = o || {}; const key = this.pickKey(); if (!key) throw { code: 'nokey' }; if (!navigator.onLine) throw { code: 'offline' };
            if (Date.now() < this.blockUntil) throw { code: 'limit' };
            if (!this.cfg.model || Date.now() - this.cfg.modelAt > 864e5) { try { await this.scanModel(key); } catch (e) { if (e.code === 'limit') throw e; this.cfg.model = this.cfg.model || 'openai/gpt-oss-20b'; } }
            const nowt = Date.now(); this.calls = this.calls.filter(x => nowt - x < 3600000); this.calls.push(nowt); if (this.calls.length === 61) this.warn(this.line('warnRate').replace(/ [⚡😏🙈]$/, ''));
            const body = { model: this.cfg.model, messages, max_completion_tokens: o.max || 600, temperature: o.temp == null ? 0.8 : o.temp, reasoning_effort: 'low' };
            if (o.search) { body.tools = [{ type: 'browser_search' }]; body.tool_choice = 'auto'; }
            let r; try { r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body) }); } catch (e) { throw { code: 'offline' }; }
            if (!r.ok) { let m = ''; try { m = JSON.stringify(await r.json()); } catch (e) { } if ([401, 403, 413, 429].includes(r.status) || /token|rate|limit|quota/i.test(m) || r.status >= 500) { this.blockUntil = Date.now() + 300000; throw { code: 'limit', status: r.status }; } throw { code: 'http', status: r.status }; }
            const j = await r.json(); const c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content; if (!c) throw { code: 'empty' }; return String(c).replace(/【[^】]*】/g, '').replace(/[ \t]+([.,;:!?])/g, '$1');
        },
        country() {
            if (this.cfg.country.trim()) return this.cfg.country.trim();
            let reg = ''; try { reg = (navigator.language.split('-')[1] || '').toUpperCase(); } catch (e) { }
            if (!reg) reg = { tr: 'TR', en: 'US', de: 'DE', fr: 'FR' }[this.L()];
            try { return new Intl.DisplayNames([this.L()], { type: 'region' }).of(reg) || reg; } catch (e) { return reg; }
        },

        tick() {
            if (!this.cfg.on || this.prank) return; const now = Date.now(), c = this.cfg; this.checkRem(); this.decay();
            if (this.state === 'blocked' && now >= this.stateUntil) { this.state = 'idle'; this.apply(); this.say(this.line('wake')); }
            if (this.state === 'sleep') {
                if (this.sleepReason === 'battery') { this.battery(); }
                else if (now >= this.stateUntil) this.wake();
                return;
            }
            if (this.state === 'busy' && this.act && now >= this.act.end && (this.act.result || this.act.skip || !['book', 'news', 'article', 'code'].includes(this.act.type) || now > this.act.end + 90000)) this.finishAct();
            this.battery(); this.routine(); this.weather();
            const idle = (now - this.lastInteract) / 60000;
            if (idle >= c.sleepAfter && (this.state === 'idle' || this.state === 'busy')) { this.say(this.line('sleep')); this.sleep(c.sleepLen, 'bored'); return; }
            if (!this._nc) this._nc = now + rint(3, 6) * 60000;
            if (now >= this._nc) { this._nc = now + rint(3, 6) * 60000; if (Math.random() < 0.5) { this.thought = this.line('thought'); this.say('💭 ' + this.thought, { silent: true }); this.renderHeader(); } else if (this.state === 'idle') this.say(this.line('click')); }
            if (this.state !== 'idle') return;
            if (idle >= c.bored && now - this.lastBored > 6 * 60000) { this.lastBored = now; this.say(this.line('bored')); }
            if (!this.nextTalk) this.nextTalk = now + 4000;
            if (now >= this.nextTalk) { this.nextTalk = now + rint(c.talkMin, c.talkMax) * 60000; this.pickActivity(); }
        },
        battery() {
            if (!navigator.getBattery) return;
            navigator.getBattery().then(b => {
                const low = b.level <= 0.2 && !b.charging, now = Date.now();
                if (low && this.state !== 'sleep' && now - this.battSaid > 30 * 60000) { this.battSaid = now; this.say(this.line('lowbat')); this.sleep(60, 'battery'); }
                else if (this.state === 'sleep' && this.sleepReason === 'battery' && (b.charging || b.level > 0.3)) this.wake();
            }).catch(() => { });
        },
        routine() {
            const h = new Date().getHours(), d = new Date().toDateString(), r = rd('berkepet_routine', {}); let k = null, key = null;
            if (h >= 6 && h < 11) key = 'morning'; else if (h >= 21 && h < 24) key = 'night'; else if (h >= 0 && h < 5) key = 'late';
            if (key && r[key] !== d) { r[key] = d; wr('berkepet_routine', r); this.say(this.line(key)); }
        },
        weather() {
            if (!this.cfg.weather || !navigator.onLine || Date.now() - this.wxAt < 30 * 60000 || !navigator.geolocation) return; this.wxAt = Date.now();
            navigator.geolocation.getCurrentPosition(p => {
                fetch('https://api.open-meteo.com/v1/forecast?latitude=' + p.coords.latitude.toFixed(2) + '&longitude=' + p.coords.longitude.toFixed(2) + '&current=weather_code').then(r => r.json()).then(j => {
                    const c = j.current && j.current.weather_code; const rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
                    if (rain && Date.now() - this.wxSaid > 3 * 3600000) { this.wxSaid = Date.now(); this.say(this.line('rain')); }
                }).catch(() => { });
            }, () => { }, { timeout: 8000 });
        },
        hookOpenApp() {
            if (typeof openApp !== 'function' || window.__bpHooked) return; window.__bpHooked = true; const orig = openApp, self = this;
            window.openApp = function (id) {
                const r = orig.apply(this, arguments);
                try {
                    if (id === 'berkepet') { self.touch(); return r; }
                    self.touch(); const now = Date.now();
                    if (self.cfg.on && self.cfg.react && (self.state === 'idle' || self.state === 'busy') && now - self.lastApp > 45000 && Math.random() < 0.4) {
                        self.lastApp = now; const a = (typeof BerkeDW !== 'undefined' && BerkeDW.apps || []).find(x => x.id === id);
                        setTimeout(() => self.say(self.line('app', { app: a ? a.name : id })), 600);
                    }
                } catch (e) { } return r;
            };
        },
        isRoot() { try { return typeof BerkeAI !== 'undefined' && BerkeAI.mode === 'root' && (!BerkeAI.rootSession || Date.now() < BerkeAI.rootSession.expiry); } catch (e) { return false; } },
        prankConfirm() {
            if (this.prank || !this.isRoot()) return;
            const T = this.T(), P = T.prank, o = document.createElement('div');
            o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2147480000;display:flex;align-items:center;justify-content:center';
            o.innerHTML = '<div style="background:#2a0d12;color:#fff;padding:18px;border-radius:12px;width:310px;max-width:90vw;font:13px system-ui;border:1px solid #ff4a5a;box-shadow:0 0 30px rgba(255,60,80,.35)"><div style="font-weight:700;font-size:15px;margin-bottom:8px">⚠️ ' + esc(P.title) + '</div><div style="opacity:.88;line-height:1.5;margin-bottom:14px">' + esc(P.warn) + '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="c" style="background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer">' + esc(T.cancel) + '</button><button class="k" style="background:#d62839;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer">🤪 ' + esc(P.start) + '</button></div></div>';
            const close = () => { o.remove(); document.removeEventListener('keydown', kd, true); };
            const kd = (e) => { if (e.key === 'Escape') close(); };
            document.addEventListener('keydown', kd, true);
            o.querySelector('.c').onclick = close; o.querySelector('.k').onclick = () => { close(); this.prankRun(); };
            document.body.appendChild(o);
        },
        async prankRun() {
            if (this.prank || !this.isRoot()) return;
            const re = document.getElementById('recovery-screen'); if (re && re.classList.contains('active')) return;
            const T = this.T(), PT = T.prank, wait = (ms) => new Promise(r => setTimeout(r, ms));
            const S = { stop: false, items: [], nodes: [], anims: [], audio: null, wall: [], origSrc: this.imgEl.getAttribute('src'), done: false };
            this.prank = S; this.endAct(true); if (this.state === 'sleep' || this.state === 'blocked') { this.state = 'idle'; this.sleepReason = ''; }
            this.apply(); this.root.classList.remove('hide', 'ovl'); this.root.classList.add('bpk');
            const chk = () => { if (S.stop) throw 'stop'; };
            const A = (el, kf, op) => { const a = el.animate(kf, op); S.anims.push(a); return a; };
            const fin = (a) => a.finished.catch(() => { });
            const say = (t, ms) => this.say(t, { silent: true, now: true, prank: true, ms: ms || 2600 });
            const wrap = this.root.querySelector('#berkepet-wrap');
            const px = this.imgEl.offsetWidth || 84;
            const mouth = () => { const r = wrap.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 }; };
            const mk = (tag, css, par) => { const e = document.createElement(tag); e.style.cssText = css; (par || document.body).appendChild(e); S.nodes.push(e); return e; };
            mk('div', 'position:fixed;inset:0;z-index:9990;background:transparent;cursor:none');
            wrap.style.cursor = 'none';
            const mp0 = this._mp || { x: innerWidth * .5, y: innerHeight * .5 };
            const fake = mk('div', 'position:fixed;left:' + mp0.x + 'px;top:' + mp0.y + 'px;width:20px;height:28px;z-index:9993;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))');
            fake.innerHTML = '<svg width="20" height="28" viewBox="0 0 20 28"><path d="M1 1 L1 22 L6.5 17 L10.5 26 L14 24.5 L10 15.5 L17.5 15.5 Z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>';
            const mm = (e) => { fake.style.left = e.clientX + 'px'; fake.style.top = e.clientY + 'px'; };
            document.addEventListener('mousemove', mm, true);
            const svgNS = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(svgNS, 'svg'); svg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9991;pointer-events:none;overflow:visible'; document.body.appendChild(svg); S.nodes.push(svg);
            const stopNow = () => { S.stop = true; };
            const kd = (e) => { if (e.key === 'Escape') stopNow(); };
            document.addEventListener('keydown', kd, true); wrap.addEventListener('click', stopNow, true);
            const cleanup = () => {
                S.anims.forEach(a => { try { a.cancel(); } catch (e) { } });
                S.nodes.forEach(n => { try { n.remove(); } catch (e) { } });
                document.removeEventListener('keydown', kd, true); wrap.removeEventListener('click', stopNow, true); document.removeEventListener('mousemove', mm, true); wrap.style.cursor = '';
                try { if (S.audio) { S.audio.play().catch(() => { }); } } catch (e) { }
                this.imgEl.style.visibility = ''; this.accEl.style.visibility = ''; this.imgEl.setAttribute('src', S.origSrc);
                this.root.classList.remove('bpk'); this.prank = null; this.apply(); this.place();
            };
            S.cleanup = cleanup;
            const guardT = setTimeout(stopNow, 120000);
            try {
                const red = 'assets/icons/logo-red.webp'; await new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = red; });
                this.imgEl.setAttribute('src', red); this.imgEl.style.visibility = 'hidden'; this.accEl.style.visibility = 'hidden';
                say(PT.start1, 2200);
                const holder = mk('div', 'position:absolute;left:0;top:0;width:' + px + 'px;height:' + px + 'px;pointer-events:none;transform-origin:50% 55%', wrap);
                const mouthEl = mk('div', 'position:absolute;left:50%;top:10%;height:80%;width:0;transform:translateX(-50%)', holder);
                const tongue = mk('div', 'display:none', holder);
                const ddx = -1, ddy = 0, nnx = 0, nny = -1, cx0 = px / 2, cy0 = px * .55, hx0 = px * .82, BB = px * 2;
                const side = (sg) => 'polygon(' + [[cx0 - ddx * BB, cy0 - ddy * BB], [cx0 + ddx * BB, cy0 + ddy * BB], [cx0 + ddx * BB + sg * nnx * BB, cy0 + ddy * BB + sg * nny * BB], [cx0 - ddx * BB + sg * nnx * BB, cy0 - ddy * BB + sg * nny * BB]].map(q => q[0] + 'px ' + q[1] + 'px').join(',') + ')';
                const half = (clip) => { const im = mk('img', 'position:absolute;left:0;top:0;width:' + px + 'px;height:' + px + 'px;object-fit:contain;clip-path:' + clip + ';transform-origin:' + hx0 + 'px ' + cy0 + 'px;filter:drop-shadow(0 0 5px rgba(255,40,60,.45))', holder); im.src = red; im.draggable = false; return im; };
                const hl = half(side(-1)), hr = half(side(1));
                const open = (deg) => { const a = deg * .55; return { l: 'rotate(' + (-a) + 'deg)', r: 'rotate(' + a + 'deg)' }; };
                let cur = open(15);
                const setOpen = (deg, dur) => { const n = open(deg); const o = { duration: dur || 350, fill: 'forwards', easing: 'cubic-bezier(.3,1.5,.5,1)' };
                    A(hl, [{ transform: cur.l }, { transform: n.l }], o); A(hr, [{ transform: cur.r }, { transform: n.r }], o); cur = n; };
                A(hl, [{ transform: 'none' }, { transform: cur.l }], { duration: 450, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
                A(hr, [{ transform: 'none' }, { transform: cur.r }], { duration: 450, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
                A(mouthEl, [{ width: '0px' }, { width: Math.round(px * .36) + 'px' }], { duration: 450, fill: 'forwards' });
                await wait(300); chk();
                A(tongue, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)' }, { transform: 'scaleY(1)' }], { duration: 500, fill: 'forwards', easing: 'ease-out' });
                await wait(450); chk();
                A(tongue, [{ transform: 'scaleY(1) rotate(-7deg)' }, { transform: 'scaleY(1.06) rotate(7deg)' }], { duration: 260, direction: 'alternate', iterations: Infinity });
                await wait(900); chk();
                const chomp = () => { const c = open(3); A(hl, [{ transform: cur.l }, { transform: c.l }, { transform: cur.l }], { duration: 240 }); A(hr, [{ transform: cur.r }, { transform: c.r }, { transform: cur.r }], { duration: 240 });
                    A(wrap, [{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 240 }); };
                svg.style.zIndex = 9990;
                const ease = (t) => 1 - Math.pow(1 - t, 3);
                const tween = (dur, fn) => new Promise((res) => { const t0 = performance.now(); const f = (now) => { if (S.stop || !svg.isConnected) return res(); const k = Math.min(1, (now - t0) / dur); fn(k); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
                let aimTr = 'rotate(0deg) scaleX(1)';
                const aim = (tx, ty) => {
                    const m = mouth(), th = Math.atan2(ty - m.y, tx - m.x), toLeft = Math.cos(th) < 0; let d = (th - (toLeft ? Math.PI : 0)) * 180 / Math.PI; d = ((d + 540) % 360) - 180;
                    const nt = 'rotate(' + d + 'deg) scaleX(' + (toLeft ? 1 : -1) + ')'; A(holder, [{ transform: aimTr }, { transform: nt }], { duration: 150, fill: 'forwards', easing: 'ease-out' }); aimTr = nt;
                };
                const lick = (tx, ty, dur) => {
                    aim(tx, ty); const m = mouth(), dx = tx - m.x, dy = ty - m.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, bend = (Math.random() < .5 ? -1 : 1) * Math.min(70, len * .12);
                    const cxp = (m.x + tx) / 2 + nx * bend, cyp = (m.y + ty) / 2 + ny * bend;
                    const W0 = Math.max(7, px * .13), W1 = Math.max(4.5, px * .075);
                    const pt = (u) => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return { x: a * m.x + b * cxp + c * tx, y: a * m.y + b * cyp + c * ty }; };
                    const tg = (u) => { const x = 2 * (1 - u) * (cxp - m.x) + 2 * u * (tx - cxp), y = 2 * (1 - u) * (cyp - m.y) + 2 * u * (ty - cyp), l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
                    const g = document.createElementNS(svgNS, 'g'), body = document.createElementNS(svgNS, 'path'), mid = document.createElementNS(svgNS, 'path'), shine = document.createElementNS(svgNS, 'path');
                    const gid = 'bpg' + Math.random().toString(36).slice(2, 8), defs = document.createElementNS(svgNS, 'defs'), lg = document.createElementNS(svgNS, 'linearGradient');
                    lg.setAttribute('id', gid); lg.setAttribute('gradientUnits', 'userSpaceOnUse'); lg.setAttribute('x1', m.x); lg.setAttribute('y1', m.y); lg.setAttribute('x2', tx); lg.setAttribute('y2', ty);
                    [[0, 0], [Math.min(.3, px * .08 / len), 0], [Math.min(.5, px * .38 / len), 1], [1, 1]].forEach(o => { const st = document.createElementNS(svgNS, 'stop'); st.setAttribute('offset', o[0]); st.setAttribute('stop-color', '#ff4f7b'); st.setAttribute('stop-opacity', o[1]); lg.appendChild(st); });
                    defs.appendChild(lg); g.appendChild(defs); body.setAttribute('fill', 'url(#' + gid + ')'); body.setAttribute('stroke', 'none');
                    mid.setAttribute('fill', 'none'); mid.setAttribute('stroke', 'rgba(130,0,40,.55)'); mid.setAttribute('stroke-width', '1.4'); mid.setAttribute('stroke-linecap', 'round');
                    shine.setAttribute('fill', 'none'); shine.setAttribute('stroke', 'rgba(255,255,255,.4)'); shine.setAttribute('stroke-width', '1.6'); shine.setAttribute('stroke-linecap', 'round');
                    g.appendChild(body); g.appendChild(mid); g.appendChild(shine); svg.appendChild(g);
                    let ext = 0;
                    const draw = () => {
                        if (ext <= 0.002) { body.setAttribute('d', ''); mid.setAttribute('d', ''); shine.setAttribute('d', ''); return; }
                        const N = 26, L = [], R = [], C = [];
                        for (let i = 0; i <= N; i++) { const u = ext * i / N, p = pt(u), t = tg(u), n = { x: -t.y, y: t.x };
                            const w = (W0 + (W1 - W0) * (i / N)) / 2; C.push(p);
                            L.push({ x: p.x + n.x * w, y: p.y + n.y * w }); R.push({ x: p.x - n.x * w, y: p.y - n.y * w }); }
                        const we = W1 / 2;
                        let d = 'M' + L[0].x + ' ' + L[0].y; for (let i = 1; i <= N; i++) d += 'L' + L[i].x + ' ' + L[i].y;
                        d += 'A' + we + ' ' + we + ' 0 0 0 ' + R[N].x + ' ' + R[N].y;
                        for (let i = N - 1; i >= 0; i--) d += 'L' + R[i].x + ' ' + R[i].y; d += 'Z';
                        body.setAttribute('d', d);
                        const k0 = Math.floor(N * .12), k1 = Math.floor(N * .9); let md = 'M' + C[k0].x + ' ' + C[k0].y; for (let i = k0 + 1; i <= k1; i++) md += 'L' + C[i].x + ' ' + C[i].y; mid.setAttribute('d', md);
                        let sd = ''; for (let i = Math.floor(N * .15); i <= Math.floor(N * .8); i++) { const t = tg(ext * i / N), q = { x: C[i].x - t.y * W0 * .22, y: C[i].y + t.x * W0 * .22 }; sd += (sd ? 'L' : 'M') + q.x + ' ' + q.y; } shine.setAttribute('d', sd);
                    };
                    const shoot = tween(dur * .4, (k) => { ext = ease(k); draw(); });
                    return { shoot, retract: () => tween(dur, (k) => { ext = 1 - k * k; draw(); }).then(() => g.remove()) };
                };
                const eat = async (el, o) => {
                    o = o || {}; chk(); const r = el.getBoundingClientRect();
                    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
                    const m = mouth(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = m.x - cx, dy = m.y - cy, rot = (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 200), dur = o.dur || 380;
                    const L = lick(cx, cy, dur); await L.shoot; chk();
                    const kf = [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.03) rotate(' + rot + 'deg)', opacity: 0 }];
                    const a = A(el, kf, { duration: dur, easing: 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' });
                    S.items.push({ el, a, kf }); await Promise.all([fin(a), L.retract()]); chomp(); return true;
                };
                const eatAll = async (els) => {
                    els = els.filter(e => e && e.isConnected); const first = els.slice(0, 6), rest = els.slice(6);
                    for (const e of first) { await eat(e); await wait(40); }
                    for (let i = 0; i < rest.length; i += 4) { await Promise.all(rest.slice(i, i + 4).map((e, k) => wait(k * 60).then(() => eat(e, { dur: 300 })))); }
                };
                const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
                const $$ = (s) => Array.from(document.querySelectorAll(s)).filter(vis);
                say(PT.apps); setOpen(22);
                const wins = $$('.window').sort((a, b) => (parseInt(b.style.zIndex) || 0) - (parseInt(a.style.zIndex) || 0)).slice(0, 10);
                await eatAll(wins); await eatAll($$('#taskbar-apps > *')); await eatAll($$('#desktop-icons .desktop-icon[data-app]:not([data-vfs])'));
                chk(); say(PT.files);
                await eatAll($$('#desktop-icons .desktop-icon[data-vfs]'));
                chk(); say(PT.wall);
                const bgs = ['bg-container', 'desktop-watermark'].map(id => document.getElementById(id)).filter(e => e && vis(e));
                if (bgs.length) {
                    const m = mouth(), diag = Math.hypot(innerWidth, innerHeight), L = lick(innerWidth / 2, innerHeight / 2, 1300);
                    await L.shoot; chk();
                    const ps = bgs.map(b => { const r = b.getBoundingClientRect(), at = (m.x - r.left) + 'px ' + (m.y - r.top) + 'px';
                        const a = A(b, [{ clipPath: 'circle(' + diag + 'px at ' + at + ')' }, { clipPath: 'circle(0px at ' + at + ')' }], { duration: 1300, easing: 'ease-in', fill: 'forwards' }); S.items.push({ el: b, a, wall: at, diag }); return fin(a); });
                    await Promise.all(ps.concat([L.retract()])); chomp();
                }
                chk(); say(PT.music);
                try { if (typeof MusicState !== 'undefined' && MusicState.audioEl && !MusicState.audioEl.paused) { MusicState.audioEl.pause(); S.audio = MusicState.audioEl; } } catch (e) { }
                const mc = document.getElementById('widget-music-card');
                if (mc && vis(mc)) {
                    const r = mc.getBoundingClientRect(), m = mouth();
                    for (let i = 0; i < 7; i++) { const n = mk('div', 'position:fixed;z-index:9991;pointer-events:none;opacity:0;font-size:' + (16 + (i % 3) * 6) + 'px;left:' + (r.left + Math.random() * r.width) + 'px;top:' + (r.top + Math.random() * r.height) + 'px', document.body); n.textContent = ['🎵', '🎶', '♪'][i % 3];
                        const x0 = parseFloat(n.style.left), y0 = parseFloat(n.style.top); A(n, [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (m.x - x0) + 'px,' + (m.y - y0) + 'px) scale(.2)', opacity: 0 }], { duration: 700, delay: i * 70, fill: 'forwards', easing: 'ease-in' }); }
                    await eat(mc);
                }
                chk(); say(PT.widgets);
                await eatAll($$('#desktop-widgets > *').filter(e => !S.items.some(i => i.el === e)));
                await eatAll($$('#taskbar-clock, #taskbar .tray, #taskbar .system-tray, #taskbar .taskbar-tray'));
                chk(); say(PT.bar);
                await eatAll($$('#taskbar, #apple-dock, .apple-dock, .win11-taskbar'));
                chk(); say(PT.mouse); await wait(500); chk(); if (fake.isConnected) await eat(fake, { dur: 450 });
                chk(); await wait(500); say(PT.burp, 3000); setOpen(30, 300);
                A(wrap, [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1.3) rotate(-4deg)' }, { transform: 'scale(1.35) rotate(4deg)' }, { transform: 'scale(1)' }], { duration: 1100, easing: 'ease-out' });
                try { const AC = window.AudioContext || window.webkitAudioContext, c = new AC(), t = c.currentTime, o = c.createOscillator(), lf = c.createOscillator(), lg = c.createGain(), g = c.createGain();
                    o.type = 'sawtooth'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .9); lf.frequency.value = 28; lg.gain.value = 22; lf.connect(lg); lg.connect(o.frequency);
                    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + 1); o.connect(g); g.connect(c.destination); o.start(t); lf.start(t); o.stop(t + 1); lf.stop(t + 1); setTimeout(() => c.close(), 1400); } catch (e) { }
                const m2 = mouth(), big = mk('div', 'position:fixed;z-index:9991;pointer-events:none;left:' + (m2.x - 170) + 'px;top:' + (m2.y - px - 60) + 'px;width:200px;text-align:center;font:900 30px system-ui;color:#ffe14a;text-shadow:0 3px 0 #b3001b,0 0 14px #ff2a3a', document.body); big.textContent = PT.burp;
                A(big, [{ transform: 'scale(.2) rotate(-12deg)', opacity: 0 }, { transform: 'scale(1.25) rotate(4deg)', opacity: 1, offset: .3 }, { transform: 'scale(1) rotate(-3deg)', opacity: 1, offset: .8 }, { transform: 'scale(1.1) translateY(-14px)', opacity: 0 }], { duration: 1700, fill: 'forwards' });
                for (let i = 0; i < 8; i++) { const p = mk('div', 'position:fixed;z-index:9991;pointer-events:none;opacity:0;font-size:' + (22 + (i % 3) * 8) + 'px;left:' + m2.x + 'px;top:' + m2.y + 'px', document.body); p.textContent = '💨';
                    A(p, [{ transform: 'translate(0,0) scale(.3)', opacity: .95 }, { transform: 'translate(' + (-90 - Math.random() * 200) + 'px,' + ((Math.random() - .5) * 140 - 30) + 'px) scale(1.6)', opacity: 0 }], { duration: 1100, delay: i * 80, fill: 'forwards', easing: 'ease-out' }); }
                await wait(1500); chk();
                say(PT.back, 3400);
                const n = S.items.length, gap = Math.min(110, 1900 / Math.max(1, n)), outs = [];
                S.items.slice().reverse().forEach((it, i) => {
                    let a;
                    if (it.wall) a = A(it.el, [{ clipPath: 'circle(0px at ' + it.wall + ')' }, { clipPath: 'circle(' + it.diag + 'px at ' + it.wall + ')' }], { duration: 1200, delay: i * gap, fill: 'both', easing: 'ease-out' });
                    else a = A(it.el, [{ transform: it.kf[1].transform, opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 650, delay: i * gap, fill: 'both', easing: 'cubic-bezier(.2,.9,.3,1)' });
                    it.a.cancel(); outs.push(fin(a));
                });
                A(holder, [{ transform: aimTr }, { transform: 'rotate(0deg) scaleX(1)' }], { duration: 400, fill: 'forwards' }); aimTr = 'rotate(0deg) scaleX(1)'; setOpen(34, 260); A(tongue, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 400, delay: 200, fill: 'forwards' });
                await Promise.all(outs); await wait(200);
                try { if (S.audio) { S.audio.play().catch(() => { }); S.audio = null; } } catch (e) { }
                A(hl, [{ transform: cur.l }, { transform: 'none' }], { duration: 400, fill: 'forwards', easing: 'cubic-bezier(.3,1.5,.5,1)' }); A(hr, [{ transform: cur.r }, { transform: 'none' }], { duration: 400, fill: 'forwards', easing: 'cubic-bezier(.3,1.5,.5,1)' });
                A(mouthEl, [{ width: Math.round(px * .36) + 'px' }, { width: '0px' }], { duration: 400, fill: 'forwards' });
                await wait(500); S.done = true;
            } catch (e) { if (e !== 'stop') console.error('Pet şaka modu:', e); }
            clearTimeout(guardT);
            const stopped = S.stop && !S.done; cleanup();
            this.addXp(stopped ? 0 : 3); this.say(stopped ? PT.stopped : PT.end, { now: true, ms: 4500 });
        },

        start() {
            document.addEventListener('mousemove', (e) => { this._mp = { x: e.clientX, y: e.clientY }; }, { passive: true, capture: true });
            this.load(); this.ensureLang(); this.build(); this.hookOpenApp();
            try { speechSynthesis.onvoiceschanged = () => { if (this.win() && this.tab === 'set') this.render(); }; } catch (e) { }
            window.addEventListener('offline', () => { this.say(this.line('offline')); });
            window.addEventListener('online', () => { this.say(this.line('online')); });
            setInterval(() => { try { this.tick(); } catch (e) { } }, 5000);
            setInterval(() => this.place(), 3000);
            setTimeout(() => this.say(this.line('greet')), 1500);
        },

        win() { return document.querySelector('.window[data-app="berkepet"]'); },
        renderHeader() { const w = this.win(); if (!w) return; const h = w.querySelector('.bp-head'); if (h) h.innerHTML = this.headHtml(); },
        headHtml() {
            const T = this.T(), s = this.state; return '<img src="' + LOGO + '" style="width:34px;height:34px;object-fit:contain"><div style="flex:1;min-width:0"><b>' + esc(this.cfg.name) + '</b> <span style="opacity:.7;font-size:12px">· ' + esc(T.state[s] || '') + (this.act ? ' · ' + EMO[this.act.type] + ' ' + esc(T.acts[this.act.type]) : '') + '</span><div style="font-size:12px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (this.thought ? '💭 ' + esc(this.thought) : '') + '</div><div style="font-size:11px;opacity:.85">⭐ ' + esc(T.lvl) + ' ' + this.level() + ' · 🍖 ' + Math.round(this.st.hunger) + '% · 🎾 ' + Math.round(this.st.fun) + '%</div></div>';
        },
        render() {
            const w = this.win(); if (!w) return; const body = w.querySelector('.window-body'); if (!body) return; const T = this.T();
            if (!document.getElementById('bp-css')) { const s = document.createElement('style'); s.id = 'bp-css'; s.textContent = '.bp{display:flex;flex-direction:column;height:100%;color:#e8eefc;font:13px system-ui,sans-serif}.bp-head{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.1)}.bp-tabs{display:flex;gap:4px;padding:6px 8px}.bp-tabs button,.bp button.b{background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:6px 10px;cursor:pointer}.bp-tabs button.on,.bp button.b.on{background:rgba(40,110,255,.55)}.bp-main{flex:1;overflow:auto;padding:10px 12px}.bp input,.bp select,.bp textarea{background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:6px;padding:5px 7px;font:inherit}.bp label{display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap}.bp label>span:first-child{min-width:150px;opacity:.85}.bp h4{margin:14px 0 4px;font-size:13px;opacity:.9}.bp-msg{margin:6px 0;padding:7px 10px;border-radius:10px;max-width:85%;white-space:pre-wrap;word-break:break-word}.bp-me{background:rgba(40,110,255,.5);margin-left:auto}.bp-pet{background:rgba(255,255,255,.1)}.bp-it{display:flex;gap:8px;align-items:center;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);margin:5px 0;cursor:pointer}.bp-md h1,.bp-md h2,.bp-md h3{margin:10px 0 4px}.bp-md p{margin:6px 0;line-height:1.5}.bp-md a{color:#8cc0ff}.bp-md pre{white-space:pre-wrap}'; document.head.appendChild(s); }
            const tabs = [['chat', '💬 ' + T.chat], ['made', '📚 ' + T.made], ['rem', '⏰ ' + T.rem], ['set', '⚙️ ' + T.set], ['stat', '📊 ' + T.stat]];
            body.style.padding = '0'; body.style.overflow = 'hidden';
            body.innerHTML = '<div class="bp"><div class="bp-head">' + this.headHtml() + '</div><div class="bp-tabs">' + tabs.map(t => '<button data-tab="' + t[0] + '" class="' + (this.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div><div class="bp-main"></div></div>';
            body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { this.tab = b.dataset.tab; this.detail = null; this.touch(); this.render(); });
            const m = body.querySelector('.bp-main'); this['r_' + this.tab](m, T);
        },
        r_chat(m, T) {
            m.innerHTML = '<div id="bp-log" style="min-height:200px"></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button class="b" data-care="feed">🍖 ' + esc(T.feed) + '</button><button class="b" data-care="play">🎾 ' + esc(T.play) + '</button><button class="b" data-care="love">💗 ' + esc(T.love) + '</button><button class="b" id="bp-mus">🎵 ' + esc(T.music) + '</button>' + (this.isRoot() ? '<button class="b" id="bp-prank" style="background:rgba(214,40,57,.6)">🤪 ' + esc(T.prankBtn) + '</button>' : '') + '<button class="b" data-g="1">🎮 ' + esc(T.game) + '</button><button class="b" data-s="1">📖 ' + esc(T.story) + '</button><label style="margin:0"><input type="checkbox" id="bp-web" ' + (this.web ? 'checked' : '') + '><span style="min-width:0">🔎 ' + esc(T.web) + '</span></label></div><div style="display:flex;gap:6px"><input id="bp-in" style="flex:1" placeholder="' + esc(T.ph) + '"><button class="b" id="bp-mic" title="' + esc(T.mic) + '">🎤</button><button class="b on" id="bp-send">' + esc(T.send) + '</button></div>' + (this.pickKey() ? '' : '<div style="opacity:.7;margin-top:8px">' + esc(T.key_hint) + '</div>');
            const log = m.querySelector('#bp-log'), draw = () => { log.innerHTML = this.chat.map(x => '<div class="bp-msg ' + (x.r === 'u' ? 'bp-me' : 'bp-pet') + '">' + esc(x.t) + '</div>').join(''); m.scrollTop = m.scrollHeight; }; draw();
            const send = async (txt) => {
                txt = (txt || m.querySelector('#bp-in').value).trim(); if (!txt) return; m.querySelector('#bp-in').value = ''; this.touch(); this.chat.push({ r: 'u', t: txt }); draw();
                let rep; this.web = m.querySelector('#bp-web').checked; const T2 = this.T();
                if (this.state === 'sleep' && this.sleepReason !== 'limit') this.wake();
                try {
                    if (/hatırlat|remind|erinner|rappel/i.test(txt)) {
                    const pr = await this.parseRem(txt);
                    if (pr) { this.addRem(pr.text, pr.at); rep = T2.remSet + pr.text + ' — ' + new Date(pr.at).toLocaleString(this.L()); } else rep = T2.remFail;
                } else if (/müzik|muzik|music|musik|musique/i.test(txt)) { this.music(); rep = this.line('music'); }
                else {
                const hist = this.chat.slice(-16).map(x => ({ role: x.r === 'u' ? 'user' : 'assistant', content: x.t }));
                    rep = await this.ai([{ role: 'system', content: 'You are ' + this.cfg.name + ', a cute desktop pet living in BerkeOS. Personality: ' + PERS_AI[this.cfg.pers] + '. Reply in ' + LNAME[this.L()] + '. Be helpful and warm. Use web search only when asked about current facts.' }].concat(hist), { max: 1500, search: this.web });
                }
                } catch (e) { this.onApiError(e); rep = this.line(e && e.code === 'limit' ? 'limit' : (e && e.code === 'nokey' ? 'nokey' : 'offline')); }
                this.chat.push({ r: 'p', t: rep }); this.addXp(1); if (this.tab === 'chat' && log.isConnected) draw(); this.say(rep, { silent: true, now: true }); this.speak(rep.slice(0, 300), false, true);
            };
            m.querySelectorAll('[data-care]').forEach(b => b.onclick = () => { this.care(b.dataset.care); });
            m.querySelector('#bp-mus').onclick = () => this.music();
            const pk = m.querySelector('#bp-prank'); if (pk) pk.onclick = () => this.prankConfirm();
            m.querySelector('#bp-mic').onclick = (e) => this.listen(m.querySelector('#bp-in'), e.currentTarget);
            m.querySelector('#bp-in').addEventListener('voice', () => send());
            m.querySelector('#bp-send').onclick = () => send(); m.querySelector('#bp-in').onkeydown = (e) => { if (e.key === 'Enter') send(); };
            m.querySelector('[data-s]').onclick = async () => {
                this.touch(); this.chat.push({ r: 'u', t: '📖 ' + T.story }); draw(); let t;
                try { t = await this.ai([{ role: 'user', content: 'Invent a short original bedtime story (max 150 words) in ' + LNAME[this.L()] + '.' }], { max: 600, temp: 1 }); } catch (e) { this.onApiError(e); t = this.line('fact'); }
                this.chat.push({ r: 'p', t }); if (log.isConnected) draw();
            };
            m.querySelector('[data-g]').onclick = () => {
                const o = ['rock', 'paper', 'sci'], me = rnd(o); this.touch();
                m.querySelector('[data-g]').insertAdjacentHTML('afterend', '<span id="bp-rps"> ' + o.map(x => '<button class="b" data-p="' + x + '">' + { rock: '✊', paper: '✋', sci: '✌️' }[x] + '</button>').join(' ') + '</span>');
                m.querySelectorAll('[data-p]').forEach(bn => bn.onclick = () => { const u = bn.dataset.p, res = u === me ? T.draw : ((u === 'rock' && me === 'sci') || (u === 'paper' && me === 'rock') || (u === 'sci' && me === 'paper') ? T.win : T.lose); this.chat.push({ r: 'p', t: { rock: '✊', paper: '✋', sci: '✌️' }[me] + ' ' + T[me] + ' — ' + res }); const r = m.querySelector('#bp-rps'); if (r) r.remove(); draw(); });
            };
        },
        mdHtml(s) {
            let h = esc(String(s).replace(/【[^】]*】/g, '')).replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/^\s*[-*] (.*)$/gm, '<li>$1</li>').replace(/^---+$/gm, '<hr>');
            return h.split(/\n{2,}/).map(p => /^<(h\d|li|hr)/.test(p.trim()) ? p : '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('');
        },
        r_made(m, T) {
            const all = this.items(), trash = rd('berkepet_trash', []);
            if (this.detail) {
                const it = all.concat(trash).find(x => x.id === this.detail); if (!it) { this.detail = null; return this.r_made(m, T); }
                m.innerHTML = '<button class="b" id="bp-back">← ' + esc(T.back) + '</button> <b style="margin-left:8px">' + esc(it.title) + '</b><div style="margin:8px 0" id="bp-act"></div><div id="bp-view"></div>';
                m.querySelector('#bp-back').onclick = () => { this.detail = null; this.render(); };
                const view = m.querySelector('#bp-view'), act = m.querySelector('#bp-act');
                if (it.kind === 'code') {
                    act.innerHTML = '<button class="b on" data-v="prev">▶ ' + esc(T.prev) + '</button> <button class="b" data-v="code">' + esc(T.code) + '</button> <button class="b" data-v="copy">' + esc(T.copy) + '</button>';
                    const show = (v) => { view.innerHTML = v === 'prev' ? '<iframe sandbox="allow-scripts" style="width:100%;height:380px;border:0;border-radius:8px;background:#fff"></iframe>' : '<pre style="white-space:pre-wrap;word-break:break-all;background:rgba(0,0,0,.4);padding:10px;border-radius:8px;max-height:380px;overflow:auto;margin:0">' + esc(it.body) + '</pre>'; if (v === 'prev') view.querySelector('iframe').srcdoc = it.body; };
                    act.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === 'copy') { try { navigator.clipboard.writeText(it.body); b.textContent = T.copied; } catch (e) { } } else show(b.dataset.v); }); show('prev');
                } else view.innerHTML = '<div class="bp-md">' + this.mdHtml(it.body) + '</div>';
                if (it.warn) view.insertAdjacentHTML('beforebegin', '<div style="background:rgba(255,170,0,.15);border:1px solid rgba(255,170,0,.5);padding:7px 10px;border-radius:8px;margin-bottom:8px">⚠️ ' + esc(T.warnCode) + ' fetch / eval / cookie / storage</div>');
                if (['code', 'news', 'article', 'fact', 'dream'].includes(it.kind)) {
                    act.insertAdjacentHTML('beforeend', ' <button class="b" id="bp-file">💾 ' + esc(T.saveNow) + '</button>' + (it.file ? ' <span style="opacity:.7;font-size:11px">' + esc(it.file) + '</span>' : ''));
                    act.querySelector('#bp-file').onclick = (e) => { const pth = this.saveFile(it); if (pth) { it.file = pth; const arr = this.items(), i = arr.findIndex(x => x.id === it.id); if (i >= 0) { arr[i] = it; this.saveItems(arr); } e.target.textContent = '✅ ' + T.saved + pth; } else e.target.textContent = '❌ ' + T.saveFail; };
                }
                return;
            }
            const row = (it, tr) => '<div class="bp-it" data-id="' + it.id + '"><span style="font-size:20px">' + { code: '💻', news: '📰', article: '✍️', fact: '💡', dream: '🌙', story: '📖' }[it.kind] + '</span><div style="flex:1;min-width:0"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>' + esc(it.title) + '</b></div><div style="font-size:11px;opacity:.65">' + esc((T.kinds[it.kind] || '') + ' · ' + new Date(it.at).toLocaleString(this.L())) + '</div></div><button class="b" data-x="' + it.id + '">' + esc(tr ? T.restore : T.del) + '</button></div>';
            const list = this.showTrash ? trash : all;
            m.innerHTML = '<div style="margin-bottom:6px"><button class="b ' + (this.showTrash ? 'on' : '') + '" id="bp-tr">🗑️ ' + esc(T.trash) + ' (' + trash.length + ')</button>' + (this.showTrash && trash.length ? ' <button class="b" id="bp-et">' + esc(T.emptyTrash) + '</button>' : '') + '</div>' + (list.length ? list.map(i => row(i, this.showTrash)).join('') : '<div style="opacity:.6">' + esc(T.empty) + '</div>');
            m.querySelector('#bp-tr').onclick = () => { this.showTrash = !this.showTrash; this.render(); };
            const et = m.querySelector('#bp-et'); if (et) et.onclick = async () => { if (await this.guard(T.confirmSure)) { wr('berkepet_trash', []); this.render(); } };
            m.querySelectorAll('.bp-it').forEach(el => el.onclick = (e) => { if (e.target.closest('[data-x]')) return; this.detail = el.dataset.id; this.render(); });
            m.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
                const id = b.dataset.x;
                if (this.showTrash) { const t = trash.find(x => x.id === id); wr('berkepet_trash', trash.filter(x => x.id !== id)); const a = this.items(); a.unshift(t); this.saveItems(a); }
                else if (await this.guard(T.sure)) { const t = all.find(x => x.id === id); this.saveItems(all.filter(x => x.id !== id)); trash.unshift(t); wr('berkepet_trash', trash.slice(0, 30)); }
                this.render();
            });
        },
        r_set(m, T) {
            const c = this.cfg, opt = (obj, cur) => Object.keys(obj).map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(obj[k]) + '</option>').join('');
            const num = (id, v, a, b) => '<input type="number" data-n="' + id + '" value="' + v + '" min="' + a + '" max="' + b + '" style="width:64px">';
            m.innerHTML = '<label><span>' + esc(T.show) + '</span><input type="checkbox" data-c="on" ' + (c.on ? 'checked' : '') + '></label>' +
                '<label><span>' + esc(T.pname) + '</span><input data-s="name" value="' + esc(c.name) + '" maxlength="20"></label>' +
                '<label><span>' + esc(T.pers) + '</span><select data-s="pers">' + opt(T.personas, c.pers) + '</select></label>' +
                '<label><span>' + esc(T.lang) + '</span><select data-s="lang"><option value="auto"' + (c.lang === 'auto' ? ' selected' : '') + '>' + esc(T.auto) + '</option>' + opt({ tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français' }, c.lang) + '</select></label>' +
                '<label><span>' + esc(T.size) + '</span><select data-s="size">' + opt(T.sizes, c.size) + '</select></label>' +
                '<h4>🔊</h4><label><span>' + esc(T.voice) + '</span><input type="checkbox" data-c="voice" ' + (c.voice ? 'checked' : '') + '></label>' +
                '<label><span>' + esc(T.vol) + '</span><input type="range" min="0" max="100" data-n="vol" value="' + c.vol + '"> <b id="bp-v">' + c.vol + '</b></label>' +
                '<label><span>' + esc(T.tone) + '</span><select data-s="tone" id="bp-tone">' + opt(T.tones, c.tone) + '</select></label>' +
                this.voiceHtml(c, T) +
                '<label><span>' + esc(T.pitch) + '</span><input type="range" min="0.1" max="2" step="0.1" data-n="pitch" value="' + c.pitch + '"> <b id="bp-l-pitch">' + c.pitch + '</b></label>' +
                '<label><span>' + esc(T.rate) + '</span><input type="range" min="0.5" max="2" step="0.1" data-n="rate" value="' + c.rate + '"> <b id="bp-l-rate">' + c.rate + '</b> <button class="b" id="bp-vt">🔊 ' + esc(T.test) + '</button></label>' +
                '<h4>⏱️</h4><label><span>' + esc(T.talk) + '</span>' + esc(T.min) + ' ' + num('talkMin', c.talkMin, 1, 30) + ' ' + esc(T.max) + ' ' + num('talkMax', c.talkMax, 1, 30) + '</label>' +
                '<label><span>' + esc(T.bored) + '</span>' + num('bored', c.bored, 1, 240) + '</label><label><span>' + esc(T.sleepAfter) + '</span>' + num('sleepAfter', c.sleepAfter, 1, 480) + '</label><label><span>' + esc(T.sleepLen) + '</span>' + num('sleepLen', c.sleepLen, 1, 480) + '</label>' +
                '<label><span>' + esc(T.actDur) + '</span>' + esc(T.min) + ' ' + num('actMin', c.actMin, 1, 30) + ' ' + esc(T.max) + ' ' + num('actMax', c.actMax, 1, 30) + '</label><div style="font-size:11px;opacity:.65;margin:-2px 0 6px">' + esc(T.actHint) + '</div>' +
                '<h4>' + esc(T.act) + '</h4><div style="display:flex;gap:10px;flex-wrap:wrap">' + ACTS.map(a => '<label style="margin:0"><input type="checkbox" data-a="' + a + '" ' + (c.acts[a] ? 'checked' : '') + '><span style="min-width:0">' + EMO[a] + ' ' + esc(T.acts[a]) + '</span></label>').join('') + '</div>' +
                '<label><span>' + esc(T.newsMode) + '</span><select data-s="newsMode">' + opt({ random: T.random, today: T.today, mixed: T.mixed }, c.newsMode) + '</select></label>' +
                '<label><span>' + esc(T.country) + '</span><input data-s="country" value="' + esc(c.country) + '"></label>' +
                '<label><span>' + esc(T.weather) + '</span><input type="checkbox" data-c="weather" ' + (c.weather ? 'checked' : '') + '></label><label><span>' + esc(T.react) + '</span><input type="checkbox" data-c="react" ' + (c.react ? 'checked' : '') + '></label>' +
                '<h4>💾 / 🔒</h4><label><span>' + esc(T.autoSave) + '</span><input type="checkbox" data-c="autoSave" ' + (c.autoSave ? 'checked' : '') + '></label>' +
                '<label><span>' + esc(T.protect) + '</span><input type="checkbox" data-c="protect" ' + (c.protect ? 'checked' : '') + '></label>' +
                '<label><span>' + esc(T.acc) + '</span><select id="bp-acc">' + Object.keys(ACCS).map(k => '<option value="' + k + '"' + (k === this.st.acc ? ' selected' : '') + (this.level() < ACCS[k][1] ? ' disabled' : '') + '>' + (ACCS[k][0] || '') + ' ' + (k === 'none' ? esc(T.accNone) : esc(T.lvl) + ' ' + ACCS[k][1]) + '</option>').join('') + '</select></label>' +
                '<h4>🔑 ' + esc(T.keys) + '</h4>' +
                '<label><span>' + esc(T.keyMode) + '</span><select data-s="keyMode">' + opt({ hours: T.kmHours, rotate: T.kmRotate }, c.keyMode) + '</select> ' + num('keyEvery', c.keyEvery, 1, 60) + ' ' + esc(T.minutes) + '</label>' + c.keys.map((k, i) => '<label><span>' + esc(T.slot) + ' ' + (i + 1) + '</span><input type="password" data-k="' + i + '" value="' + esc(k.key) + '" placeholder="gsk_..." style="flex:1;min-width:140px"> ' + esc(T.from) + ' <input type="number" data-h="' + i + ':from" value="' + k.from + '" min="0" max="24" style="width:54px"> ' + esc(T.to) + ' <input type="number" data-h="' + i + ':to" value="' + k.to + '" min="0" max="24" style="width:54px"></label>').join('') +
                '<label><button class="b on" id="bp-scan">🔍 ' + esc(T.scan) + '</button><span id="bp-model" style="min-width:0">' + esc(T.model) + ': ' + esc(c.model || T.nomodel) + '</span></label><label><button class="b" id="bp-reset" style="border-color:#f66">⚠️ ' + esc(T.resetAll) + '</button></label>';
            m.querySelector('#bp-reset').onclick = async () => { if (await this.guard(T.confirmSure)) { ['cfg', 'keys', 'items', 'trash', 'stats', 'state', 'rem', 'routine', 'used'].forEach(k => localStorage.removeItem(uk('berkepet_' + k))); this.load(); this.apply(); this.render(); } };
            const ch = () => { this.save(); this.apply(); this.renderHeader(); };
            m.querySelectorAll('[data-c]').forEach(e => e.onchange = () => { c[e.dataset.c] = e.checked; ch(); });
            m.querySelectorAll('[data-s]').forEach(e => e.onchange = () => { c[e.dataset.s] = e.value; ch(); if (e.dataset.s === 'lang') this.ensureLang().then(() => { this.apply(); this.render(); }); });
            m.querySelectorAll('[data-a]').forEach(e => e.onchange = () => { c.acts[e.dataset.a] = e.checked ? 1 : 0; ch(); });
            m.querySelectorAll('[data-n]').forEach(e => e.oninput = () => { let v = +e.value; if (isNaN(v)) return; c[e.dataset.n] = v; if (e.dataset.n === 'vol') m.querySelector('#bp-v').textContent = v; const lab = m.querySelector('#bp-l-' + e.dataset.n); if (lab) lab.textContent = v; if (e.dataset.n === 'pitch' || e.dataset.n === 'rate') { c.tone = 'custom'; const ts = m.querySelector('#bp-tone'); if (ts) ts.value = 'custom'; } if (c.talkMax < c.talkMin) c.talkMax = c.talkMin; if (c.actMax < c.actMin) c.actMax = c.actMin; this.nextTalk = 0; this.save(); });
            m.querySelectorAll('[data-k]').forEach(e => e.onchange = () => { c.keys[+e.dataset.k].key = e.value.trim(); c.model = ''; this.save(); });
            m.querySelectorAll('[data-h]').forEach(e => e.onchange = () => { const [i, f] = e.dataset.h.split(':'); c.keys[+i][f] = Math.max(0, Math.min(24, +e.value || 0)); this.save(); });
            m.querySelector('#bp-vt').onclick = () => { try { this.save(); this.speak(this.line('greet').replace(/[⚡😏🙈]/g, ''), true, true); } catch (e) { } };
            m.querySelector('#bp-acc').onchange = (e) => { this.st.acc = e.target.value; this.saveSt(); this.apply(); };
            m.querySelector('#bp-scan').onclick = async () => { const lab = m.querySelector('#bp-model'); lab.textContent = '…'; try { const md = await this.scanModel(); lab.textContent = T.model + ': ' + md + ' ✅'; } catch (e) { lab.textContent = '❌ ' + (e.status || e.code || ''); } };
        },
        r_rem(m, T) {
            const list = this.rem.filter(r => !r.done);
            m.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap"><input id="bp-rt" placeholder="' + esc(T.remPh) + '" style="flex:1;min-width:140px"><input id="bp-rd" type="datetime-local"><button class="b on" id="bp-ra">' + esc(T.remAdd) + '</button></div><div style="margin-top:10px">' +
                (list.length ? list.map(r => '<div class="bp-it" style="cursor:default"><span>⏰</span><div style="flex:1"><b>' + esc(r.text) + '</b><div style="font-size:11px;opacity:.65">' + esc(new Date(r.at).toLocaleString(this.L())) + '</div></div><button class="b" data-rx="' + r.id + '">' + esc(T.del) + '</button></div>').join('') : '<div style="opacity:.6">' + esc(T.remEmpty) + '</div>') + '</div>';
            const dt = m.querySelector('#bp-rd'); const d0 = new Date(Date.now() + 3600000); d0.setMinutes(d0.getMinutes() - d0.getTimezoneOffset()); dt.value = d0.toISOString().slice(0, 16);
            m.querySelector('#bp-ra').onclick = () => { const t = m.querySelector('#bp-rt').value.trim(), at = new Date(dt.value).getTime(); if (!t || isNaN(at)) return; this.addRem(t, at); this.touch(); this.render(); };
            m.querySelectorAll('[data-rx]').forEach(b => b.onclick = () => { this.rem = this.rem.filter(r => r.id !== b.dataset.rx); this.saveRem(); this.render(); });
        },
        r_stat(m, T) {
            const s = this.stats(), items = this.items();
            const lines = Object.keys(s.m).map(a => EMO[a] + ' ' + T.acts[a] + ': ' + Math.round(s.m[a]) + ' ' + T.minutes);
            const share = T.shareHead + (lines.length ? lines.map(x => x.replace(/^\S+\s/, '')).join(', ') : '—');
            const lv = this.level(), need = lv * lv * 20, prev = (lv - 1) * (lv - 1) * 20, pct = Math.round((this.st.xp - prev) / (need - prev) * 100);
            let ach = ''; try { if (typeof Achievements !== 'undefined') { const got = Achievements.all(), ids = Object.keys(Achievements.DEFS).filter(i => /^pet_/.test(i)); ach = ids.map(i => '<div style="opacity:' + (got[i] ? 1 : .4) + '">' + Achievements.DEFS[i].icon + ' ' + esc(this.L() === 'tr' ? Achievements.DEFS[i].tr : Achievements.DEFS[i].en) + '</div>').join(''); } } catch (e) { }
            m.innerHTML = '<div style="margin-bottom:10px">⭐ ' + esc(T.lvl) + ' <b>' + lv + '</b> · ' + esc(T.xp) + ' ' + Math.round(this.st.xp) + '<div style="height:8px;background:rgba(255,255,255,.12);border-radius:5px;margin-top:4px"><div style="height:8px;width:' + Math.max(2, Math.min(100, pct)) + '%;background:#4a8cff;border-radius:5px"></div></div><div style="margin-top:6px">🍖 ' + esc(T.hunger) + ' ' + Math.round(this.st.hunger) + '% · 🎾 ' + esc(T.fun) + ' ' + Math.round(this.st.fun) + '%</div></div>' + (ach ? '<h4 style="margin-top:0">🏆 ' + esc(T.ach) + '</h4>' + ach : '') + '<h4>' + esc(T.today2) + '</h4>' + (lines.length ? lines.map(x => '<div>' + esc(x) + '</div>').join('') : '<div style="opacity:.6">' + esc(T.empty) + '</div>') + '<div style="margin:10px 0;padding:8px;background:rgba(255,255,255,.06);border-radius:8px">' + esc(share) + '</div><button class="b on" id="bp-sh">' + esc(T.share) + '</button><div style="opacity:.7;margin-top:12px">📚 ' + items.length + ' · ' + esc(T.model) + ': ' + esc(this.cfg.model || T.nomodel) + '</div>';
            m.querySelector('#bp-sh').onclick = (e) => { try { navigator.clipboard.writeText(share); e.target.textContent = T.copied; } catch (er) { } };
        }
    };

    window.BerkePet = Pet;
    const boot = () => { if (!Pet.root) { try { Pet.start(); } catch (e) { console.error('BerkePet', e); } } };
    window.setupBerkePet = function (win) { boot(); Pet.touch(); Pet.render(); };
    boot();
})();
