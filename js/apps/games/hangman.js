const Hangman = {
    LIVES: 6,
    WORDS: {
        tr: ['KİTAP', 'BİLGİSAYAR', 'ELMA', 'DENİZ', 'ÖĞRETMEN', 'ÇİÇEK', 'GÜNEŞ', 'ARABA', 'OKUL', 'KEDİ', 'MUTFAK', 'YILDIZ', 'TELEFON', 'ÇOCUK', 'ŞEHİR', 'BALIK', 'PENCERE', 'UÇAK', 'DAĞ', 'ÇİKOLATA'],
        en: ['BOOK', 'COMPUTER', 'APPLE', 'OCEAN', 'TEACHER', 'FLOWER', 'SUNSHINE', 'GUITAR', 'SCHOOL', 'KITTEN', 'KITCHEN', 'PLANET', 'TELEPHONE', 'PUZZLE', 'ISLAND', 'BRIDGE', 'WINDOW', 'ROCKET', 'MOUNTAIN', 'CHOCOLATE'],
        de: ['BUCH', 'COMPUTER', 'APFEL', 'MEER', 'LEHRER', 'BLUME', 'SONNE', 'GITARRE', 'SCHULE', 'KATZE', 'KUECHE', 'PLANET', 'TELEFON', 'RAETSEL', 'INSEL', 'BRUECKE', 'FENSTER', 'RAKETE', 'BERG', 'SCHOKOLADE'],
        fr: ['LIVRE', 'ORDINATEUR', 'POMME', 'OCEAN', 'PROFESSEUR', 'FLEUR', 'SOLEIL', 'GUITARE', 'ECOLE', 'CHATON', 'CUISINE', 'PLANETE', 'TELEPHONE', 'ENIGME', 'ILE', 'PONT', 'FENETRE', 'FUSEE', 'MONTAGNE', 'CHOCOLAT']
    },
    rounds: 0, phase: 'wait',
    setter: false,
    word: '', salt: '', alpha: '', n: 0, shown: [], tried: [], wrong: 0, replies: [],
    result: '', verdict: '', err: '', score: { me: 0, opp: 0 },
    host: null, net: null,

    online: function () { return !!(this.net && this.net.online); },
    lang: function () { try { return typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'; } catch (e) { return 'tr'; } },
    alphabet: function () {
        return this.lang() === 'tr' ? 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    },
    norm: function (w) {
        w = String(w || '').trim();
        if (this.lang() === 'tr') return w.toLocaleUpperCase('tr');
        return w.toUpperCase().replace(/ß/g, 'SS').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    },
    clearRound: function () {
        this.word = ''; this.salt = ''; this.n = 0; this.shown = []; this.tried = []; this.wrong = 0; this.replies = [];
        this.result = ''; this.verdict = ''; this.err = '';
    },
    startSolo: function () {
        this.clearRound();
        const list = this.WORDS[this.lang()] || this.WORDS.en;
        this.word = list[Math.floor(Math.random() * list.length)];
        this.alpha = this.alphabet(); this.n = this.word.length; this.shown = Array(this.n).fill('');
        this.phase = 'play'; this.setter = false;
    },
    startOnline: function (role) {
        this.clearRound(); this.rounds++;
        const hostSets = this.rounds % 2 === 1;
        this.setter = (role === 'host') === hostSets;
        this.phase = this.setter ? 'set' : 'wait';
    },

    submitWord: async function (raw) {
        const w = this.norm(raw), al = this.alphabet();
        if (w.length < 3 || w.length > 14 || [...w].some(ch => !al.includes(ch))) {
            this.err = tl('l.hangman.enter_a_314_letter_word_without_spac');
            this.draw(); return;
        }
        this.word = w; this.salt = GK.salt(); this.alpha = al; this.n = w.length; this.shown = Array(w.length).fill('');
        this.tried = []; this.wrong = 0; this.replies = []; this.err = '';
        const h = await GK.sha(w + '|' + this.salt);
        if (!this.host || !this.online()) return;
        this.net.send({ t: 'w', n: w.length, h, a: al });
        this.phase = 'play'; this.draw();
    },

    guess: function (ch) {
        if (this.phase !== 'play' || this.tried.includes(ch) || this.result) return;
        if (this.online()) {
            if (this.setter || this._pending) return;
            this._pending = ch; this.net.send({ t: 'g', ch }); this.draw();
        } else { this.apply(ch, this.positions(ch)); this.draw(); }
    },
    positions: function (ch) { const p = []; for (let i = 0; i < this.word.length; i++) if (this.word[i] === ch) p.push(i); return p; },
    apply: function (ch, pos) {
        this.tried.push(ch); this.replies.push({ ch, pos });
        if (pos.length) pos.forEach(i => { if (i >= 0 && i < this.n) this.shown[i] = ch; }); else this.wrong++;
        if (this.shown.every(Boolean)) this.end('GUESSED');
        else if (this.wrong >= this.LIVES) this.end('HANGED');
    },
    end: function (r) {
        this.result = r; this.phase = 'over'; this._pending = null;
        const iGuess = !this.online() || !this.setter;
        const iWon = r === 'GUESSED' ? iGuess : !iGuess;
        if (iWon) { this.score.me++; GK.win(this.online(), 'hangman'); } else this.score.opp++;
        if (!this.online() && r === 'HANGED') this.shown = this.word.split('');
    },
    onNet: async function (m) {
        if (m.t === 'w') {
            if (this.setter || this.phase !== 'wait') return;
            const n = Number(m.n); if (!Number.isInteger(n) || n < 1 || n > 20 || typeof m.h !== 'string' || typeof m.a !== 'string') return;
            this.n = n; this.hash = m.h; this.alpha = m.a.slice(0, 40); this.shown = Array(n).fill('');
            this.tried = []; this.wrong = 0; this.replies = []; this.phase = 'play'; this.draw();
        } else if (m.t === 'g') {
            if (!this.setter || this.phase !== 'play' || typeof m.ch !== 'string' || m.ch.length !== 1 || this.tried.includes(m.ch) || !this.alpha.includes(m.ch)) return;
            const pos = this.positions(m.ch);
            this.net.send({ t: 'a', ch: m.ch, pos });
            this.apply(m.ch, pos);
            if (this.phase === 'over') this.net.send({ t: 'rv', w: this.word, s: this.salt });
            this.draw();
        } else if (m.t === 'a') {
            if (this.setter || this.phase !== 'play' || m.ch !== this._pending || !Array.isArray(m.pos)) return;
            this._pending = null;
            this.apply(m.ch, m.pos.filter(i => Number.isInteger(i)));
            this.draw();
        } else if (m.t === 'rv') {
            if (this.setter || typeof m.w !== 'string' || typeof m.s !== 'string') return;
            const w = m.w.slice(0, 20);
            const okHash = (await GK.sha(w + '|' + m.s)) === this.hash;
            let consistent = w.length === this.n;
            if (consistent) for (const r of this.replies) { const real = []; for (let i = 0; i < w.length; i++) if (w[i] === r.ch) real.push(i); if (real.join() !== r.pos.slice().sort((a, b) => a - b).join()) { consistent = false; break; } }
            this.word = w; this.shown = w.split('');
            this.verdict = okHash && consistent ? '' : tl('l.hangman.opponent_may_have_lied_the_revealed');
            this.draw();
        }
    },
    again: function () {
        if (this.online()) { this.net.restart(); return; }
        this.startSolo(); this.draw();
    },
    openOnline: function () {
        GK.openOnline(this, 'hangman', {
            onStart: (info) => { this._pending = null; this.startOnline(info.role); this.draw(); },
            onMsg: (m) => { this.onNet(m); },
            onEnd: () => { this.phase = 'over'; this.result = 'LEFT'; this.draw(); },
            onState: () => this.draw()
        });
    },

    figure: function (k) {
        const part = (n, svg) => k >= n ? svg : '';
        return `<svg viewBox="0 0 120 130" width="130" height="140" style="stroke:#fff;stroke-width:3;fill:none;stroke-linecap:round;">
            <path d="M10 124H80M30 124V10H85V26" style="stroke:#8aa;"/>
            ${part(1, '<circle cx="85" cy="38" r="12"/>')}${part(2, '<path d="M85 50V82"/>')}${part(3, '<path d="M85 58L68 74"/>')}
            ${part(4, '<path d="M85 58L102 74"/>')}${part(5, '<path d="M85 82L70 106"/>')}${part(6, '<path d="M85 82L100 106" style="stroke:#ff7a7a;"/>')}</svg>`;
    },
    status: function () {
        const on = this.online();
        if (this.result === 'LEFT') return '🔌 ' + tl('l.battleship.opponent_left');
        if (this.phase === 'set') return '✍️ ' + tl('l.hangman.pick_a_word_for_your_opponent_to_gue');
        if (this.phase === 'wait') return '⏳ ' + tl('l.hangman.opponent_is_picking_a_word');
        if (this.phase === 'over') {
            const iGuess = !on || !this.setter;
            if (this.result === 'GUESSED') return iGuess ? '🏆 ' + tl('l.hangman.you_found_the_word') : '😿 ' + tl('l.hangman.opponent_found_your_word');
            return iGuess ? '😿 ' + tl('l.hangman.hanged_the_word_was') + ' ' + this.shown.join('') : '🏆 ' + tl('l.hangman.your_opponent_got_hanged');
        }
        if (on && this.setter) return '👀 ' + tl('l.hangman.opponent_is_guessing');
        return tl('l.hangman.pick_a_letter');
    },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const on = this.online();
        const word = `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">${Array.from({ length: this.n || 0 }, (_, i) => {
            const v = this.shown[i] || (on && this.setter && this.word ? this.word[i] : '');
            const ghost = !this.shown[i] && v;
            return `<div style="width:30px;height:38px;border-bottom:3px solid #7fe0ff;display:flex;align-items:center;justify-content:center;font:800 24px system-ui;${ghost ? 'opacity:.35;' : ''}${this.phase === 'over' && this.result === 'HANGED' && this.shown[i] === this.word[i] && !this.replies.some(r => r.pos.includes(i)) ? 'color:#ff9a9a;' : ''}">${GK.esc(v)}</div>`;
        }).join('')}</div>`;
        let pad = '';
        if (this.phase === 'set') {
            pad = `<div style="display:flex;gap:8px;"><input class="hm-word" maxlength="14" autocomplete="off" placeholder="${GK.esc(tl('l.hangman.word'))}" style="width:170px;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);color:#fff;font:700 15px system-ui;text-transform:uppercase;text-align:center;">
                <button class="hm-send" style="${GK.btnOn}">${tl('l.berkestudio.send')}</button></div>
                <div style="opacity:.6;font-size:11.5px;">🔐 ${tl('l.hangman.the_word_is_never_sent_only_an_encry')}</div>`;
        } else if (this.phase === 'play' && !(on && this.setter)) {
            const al = this.alpha || this.alphabet();
            pad = `<div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;max-width:400px;">${[...al].map(ch => {
                const used = this.tried.includes(ch), hit = used && this.replies.some(r => r.ch === ch && r.pos.length);
                return `<button data-ch="${ch}" ${used || this._pending ? 'disabled' : ''} style="width:34px;height:34px;border:0;border-radius:8px;cursor:${used ? 'default' : 'pointer'};font:700 14px system-ui;color:#fff;background:${hit ? 'rgba(80,200,120,.45)' : used ? 'rgba(255,90,90,.35)' : 'rgba(255,255,255,.12)'};opacity:${used ? .6 : 1};">${ch}</button>`;
            }).join('')}</div>`;
        } else if (this.phase === 'over' && this.result !== 'LEFT') {
            pad = `<button class="hm-again" style="${GK.btnOn}">🔄 ${tl('l.hangman.next_round')}</button>`;
        }
        const err = this.err ? `<div style="color:#ff9a9a;font-size:12.5px;">${GK.esc(this.err)}</div>` : '';
        const ver = this.verdict ? `<div style="color:#ffd24d;font-size:12.5px;max-width:380px;text-align:center;">${GK.esc(this.verdict)}</div>` : '';
        const label = this.net && this.net.label();
        box.innerHTML = GK.frame({
            ctrl: `<b style="font-size:18px;">${tl('l.berke_dw.hangman')}</b>
                <button class="g-new" style="${GK.btn}">🔄 ${tl('l.hangman.new_word')}</button>
                <button class="g-online" style="${GK.btnOn}">🌐 Online</button>`,
            status: this.status(), label,
            body: `${this.phase === 'play' || this.phase === 'over' ? this.figure(this.wrong) : ''}${word}${err}${ver}${pad}
                ${this.phase === 'play' || this.phase === 'over' ? `<div style="opacity:.75;font-size:12px;">${tl('l.hangman.lives_left')}: <b>${Math.max(0, this.LIVES - this.wrong)}</b></div>` : ''}`,
            foot: `${tl('l.chess.you')} <b>${this.score.me}</b> · ${on ? tl('l.chess.opponent') : 'BerkeAI'} <b>${this.score.opp}</b>`
        });
        box.querySelectorAll('button[data-ch]').forEach(b => b.onclick = () => this.guess(b.dataset.ch));
        const inp = box.querySelector('.hm-word'), send = box.querySelector('.hm-send');
        if (inp) { inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') this.submitWord(inp.value); }; inp.focus(); }
        if (send) send.onclick = () => this.submitWord(inp.value);
        const ag = box.querySelector('.hm-again'); if (ag) ag.onclick = () => this.again();
        box.querySelector('.g-new').onclick = () => { if (on) { if (this.phase === 'over') this.again(); } else this.again(); };
        box.querySelector('.g-online').onclick = () => this.openOnline();
    },
    render: function (body) {
        this.host = body; this.score = { me: 0, opp: 0 }; this.rounds = 0; this._pending = null;
        this.startSolo(); this.draw();
    },
    teardown: function () {
        if (this.net) { try { this.net.destroy(); } catch (e) {  } this.net = null; }
        this.host = null;
    }
};
LiteApps.register('hangman', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Hangman.render(body); }, teardown: () => Hangman.teardown() });
