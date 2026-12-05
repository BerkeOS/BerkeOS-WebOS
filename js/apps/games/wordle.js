const Wordle = {
    room: null, host: null, v: null, E: null, scores: [], lang: null, buf: '', msg: '', recvAt: 0, _pt: null, _tick: null, _kd: null,
    TR_WORDS: [
        'kalem','kitap','bahar','çiçek','güneş','deniz','bulut','orman','çınar','elmas','altın','gümüş','demir',
        'bakır','çocuk','hayat','sevgi','barış','dünya','araba','armut','aslan','ayran','balık','bebek','bilek',
        'biber','bahçe','çanta','çorba','dalga','dolap','duvar','ekmek','fırın','hamur','havuç','huzur','incir',
        'kahve','kalın','kapak','kazak','kemer','kirpi','köpek','kuzey','lamba','limon','makas','masal','meyve',
        'motor','mutlu','nehir','ördek','pamuk','pazar','perde','pilav','radyo','resim','salon','saray','sebze',
        'sepet','siyah','soğuk','sokak','sütlü','şarkı','şeker','tabak','tarla','tatlı','tavuk','tilki','torba',
        'tören','tuzlu','vapur','yarın','yemek','yeşil','zaman','akşam','bacak','balon','bıçak','bilgi','bölge',
        'buket','cadde','cevap','çatal','çekiç','çizgi','damla','düğme','duygu','fikir','fidan','gölge','gülüş',
        'gurur','hesap','kadın','kağıt','kanat','kemik','kesin','kolay','komşu','konak','korku','kovan','kubbe',
        'masum','mısır','nokta','örnek','rakip','sabah','sahil','sakin','sanat','saygı','sınıf','sihir','sınır',
        'tarih','tepsi','toplu','tuğla','vagon','yalan','yanıt','yarış','yatak','yüzük','zafer','balta','banka',
        'bayat','bölüm','çanak','çorap','damak','dikiş','düzen','ekran','evren','gönül','halka','hızlı','kader',
        'karar','kasap','kaşık','kavun','kayık','kuşak','maden','merak','nakış','nefes','sehpa','şapka','şehir',
        'tahta','takım','tatil','teyze','tuzak','yoğun','yolcu','yüzme','zarif','zirve'
    ],
    EN_WORDS: [
        'apple','beach','brain','bread','brick','chair','chalk','cloud','clock','coast','crane','crown','dance',
        'dream','earth','field','flame','fruit','ghost','glass','grape','grass','green','heart','horse','house',
        'juice','knife','lemon','light','lunch','magic','mango','money','mouse','music','night','ocean','olive',
        'paint','paper','party','pearl','phone','piano','pilot','plant','plate','queen','radio','river','robot',
        'salad','shirt','shoes','skate','sleep','smile','snake','solar','spice','spoon','storm','sugar','table',
        'tiger','toast','tooth','train','tulip','uncle','voice','water','whale','wheel','world','youth','zebra',
        'angel','arrow','badge','baker','bench','bible','black','blade','blank','blend','blind','block','blood',
        'board','boost','brave','break','brush','build','cabin','candy','carry','cargo','catch','cause','chain',
        'charm','chase','cheap','check','chess','chest','chief','child','chill','choir','civil','claim','class',
        'clean','clear','climb','close','coach','color','count','court','cover','craft','crash','cream','crowd',
        'cycle','daily','dealt','depth','dirty','doubt','draft','drama','drink','drive','eagle','early','elbow',
        'empty','enemy','enjoy','enter','equal','error','event','every','exact','exist','extra','faith','false',
        'fancy','fault','feast','fence','fever','fiber','final','flash','fleet','floor','focus','force','frame',
        'fresh','front','funny','giant','given','globe','glory','grace','grade','grand','grant','great','group',
        'guard','guess','guest','guide','habit','happy','harsh','heavy','hello','honey','honor','hotel','human',
        'humor','ideal','image','index','inner','irony','issue','ivory','jelly','joint','judge','kayak','knock',
        'label','large','laser','later','laugh','layer','learn','least','leave','legal','level','limit','local',
        'loose','lucky','maker','march','match','maybe','mayor','medal','metal','minor','model','moral','motor',
        'mount','movie','nerve','never','newly','noble','noise','north','novel','nurse','offer','often','order',
        'other','outer','owner','panel','patch','pause','peace','phase','pitch','place','plain','plane','point',
        'pound','power','press','price','pride','prime','print','prior','prize','proof','proud','pulse','punch',
        'quick','quiet','quite','quote','rapid','ratio','reach','ready','realm','refer','relax','reply','rider',
        'ridge','right','rival','rough','round','route','royal','rural','scale','scene','scope','score','sense',
        'serve','seven','shade','shake','shape','share','sharp','sheep','sheet','shelf','shell','shift','shine',
        'shock','shoot','short','shown','sight','silly','since','sixth','skill','slice','slide','small','smart',
        'smell','smoke','solid','solve','sorry','sound','south','space','spare','speak','speed','spend','split',
        'sport','staff','stage','stair','stamp','stand','start','state','steam','steel','steep','stick','still',
        'stock','stone','store','story','strip','study','stuff','style','sweet','swing','sword','taste','teach',
        'thank','theme','there','thick','thing','think','third','those','three','throw','tight','title','today',
        'topic','total','touch','tough','tower','trace','track','trade','trail','trial','tribe','trick','truck',
        'truly','trust','truth','twice','under','union','unity','until','upper','upset','urban','usage','usual',
        'valid','value','video','virus','visit','vital','vivid','waste','watch','while','white','whole','whose',
        'woman','women','worry','worse','worth','would','wound','write','wrong','young'
    ],
    ALPHA: { tr: 'abcçdefgğhıijklmnoöprsştuüvyz', en: 'abcdefghijklmnopqrstuvwxyz' },
    ROWS: { tr: ['ertyuıopğü', 'asdfghjklşi', 'zcvbnmöç'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] },
    GRACE_MS: 45000, TRIES: 6,

    curLang: function () { return this.lang || ((typeof getCurrentLang === 'function' && getCurrentLang() === 'tr') ? 'tr' : 'en'); },
    low: function (s, lang) { return String(s).toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en'); },
    up: function (s, lang) { return String(s).toLocaleUpperCase(lang === 'tr' ? 'tr' : 'en'); },

    feedback: function (guess, word) {
        const g = Array.from(guess), w = Array.from(word), res = new Array(g.length).fill('x'), rest = {};
        for (let i = 0; i < g.length; i++) { if (g[i] === w[i]) res[i] = 'g'; else rest[w[i]] = (rest[w[i]] || 0) + 1; }
        for (let i = 0; i < g.length; i++) { if (res[i] !== 'g' && rest[g[i]] > 0) { res[i] = 'y'; rest[g[i]]--; } }
        return res.join('');
    },
    start: function (players) {
        this.stopTimers();
        const n = players.length, lang = this.curLang(), list = lang === 'tr' ? this.TR_WORDS : this.EN_WORDS;
        if (this.scores.length !== n) this.scores = new Array(n).fill(0);
        this.E = {
            players, n, lang, word: list[Math.floor(Math.random() * list.length)], t0: Date.now(), over: false, winner: -1, graceOn: false,
            rows: players.map(() => ({ guesses: [], res: [], done: false, solved: false, t: 0 })), ranking: []
        };
    },
    stopTimers: function () { clearTimeout(this._pt); },
    act: function (pid, d) {
        const E = this.E; if (!E || E.over || !d || d.t !== 'guess') return;
        const row = E.rows[pid]; if (!row || row.done) return;
        const w = this.low(String(d.w == null ? '' : d.w), E.lang);
        const al = this.ALPHA[E.lang];
        if (Array.from(w).length !== 5 || !Array.from(w).every(c => al.indexOf(c) >= 0)) return;
        const res = this.feedback(w, E.word);
        row.guesses.push(w); row.res.push(res);
        if (res === 'ggggg') {
            row.solved = true; row.done = true; row.t = Date.now() - E.t0;
            if (E.n > 1 && !E.graceOn) {
                E.graceOn = true; E.graceEnd = Date.now() + this.GRACE_MS;
                this._pt = setTimeout(() => { if (this.E !== E || E.over) return; this.endRound(); if (this.room) this.room.push(); }, this.GRACE_MS);
            }
        } else if (row.guesses.length >= this.TRIES) row.done = true;
        if (E.rows.every(r => r.done)) this.endRound();
    },
    endRound: function () {
        const E = this.E; if (!E || E.over) return;
        E.over = true; this.stopTimers();
        const idx = E.rows.map((r, i) => i).sort((a, b) => {
            const A = E.rows[a], B = E.rows[b];
            if (A.solved !== B.solved) return A.solved ? -1 : 1;
            if (A.solved) return A.guesses.length - B.guesses.length || A.t - B.t;
            return B.guesses.length - A.guesses.length || a - b;
        });
        E.ranking = idx;
        const w = idx[0];
        if (E.rows[w].solved) {
            E.winner = w; this.scores[w] = (this.scores[w] || 0) + 1;
            if (E.n === 1 && this.room && this.room.mode === 'local') {
                GK.win(false, 'wordle');
                try { if (window.Lite5 && Lite5.games) Lite5.games.reportScore('wordle', Math.max(1, Math.round(E.rows[0].t / 1000)), { lower: true }); } catch (e) {  }
            }
        }
    },
    viewFor: function (pid) {
        const E = this.E; if (!E) return null;
        return {
            n: E.n, me: pid, lang: E.lang, names: E.players.map(p => p.name), left: E.players.map(p => !!p.left),
            mine: { guesses: E.rows[pid].guesses.slice(), res: E.rows[pid].res.slice() },
            rows: E.rows.map(r => ({ res: r.res.slice(), done: r.done, solved: r.solved, t: r.solved ? r.t : 0, n: r.guesses.length })),
            over: E.over, winner: E.winner, ranking: E.ranking.slice(), word: E.over ? E.word : null,
            el: Date.now() - E.t0, grace: E.graceOn && !E.over ? Math.max(0, Math.round((E.graceEnd - Date.now()) / 1000)) : -1, scores: this.scores.slice()
        };
    },

    ensureRoom: function () {
        if (this.room && !this.room._gone) return;
        const win = this.host.closest('.window') || this.host;
        this.room = GameRoom.make('wordle', win, {
            title: '🔤 Wordle ' + tl('l.wordle.race'), min: 2, max: 8, bots: false, soloAlone: true,
            hooks: {
                start: (pl) => { this.start(pl); },
                viewFor: (pid) => this.viewFor(pid),
                act: (pid, d) => this.act(pid, d),
                view: (v) => { const fresh = !this.v || (this.v.over && !v.over) || v.el < this.v.el - 1000; if (fresh) { this.buf = ''; this.msg = ''; } this.v = v; this.recvAt = Date.now(); this.draw(); },
                roster: () => this.draw(),
                again: () => !!(this.E && this.E.over),
                closed: () => { this.stopTimers(); this.E = null; this.v = null; this.scores = []; this.buf = ''; this.draw(); if (this.room) this.room.openLobby(); },
                destroy: () => { this.stopTimers(); }
            }
        });
    },
    act2: function (d) { if (this.room) this.room.act(d); },

    typeKey: function (k) {
        const v = this.v; if (!v || v.over || v.rows[v.me].done) return;
        const al = this.ALPHA[v.lang];
        if (k === 'ENTER') {
            if (Array.from(this.buf).length !== 5) { this.msg = tl('l.wordle.need_5_letters'); this.draw(); return; }
            const w = this.buf; this.buf = ''; this.msg = '';
            this.act2({ t: 'guess', w });
            return;
        }
        if (k === 'BACK') { this.buf = Array.from(this.buf).slice(0, -1).join(''); this.msg = ''; this.draw(); return; }
        const c = this.low(k, v.lang);
        if (Array.from(c).length === 1 && al.indexOf(c) >= 0 && Array.from(this.buf).length < 5) { this.buf += c; this.msg = ''; this.draw(); }
    },
    onKey: function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') { e.preventDefault(); this.typeKey('ENTER'); }
        else if (e.key === 'Backspace') { e.preventDefault(); this.typeKey('BACK'); }
        else if (e.key.length === 1) { e.preventDefault(); this.typeKey(e.key); }
    },

    TILE: { g: '#2f9e57', y: '#c9a227', x: '#3a3f5c', e: '#1d2240' },
    tile: function (ch, st, sz) {
        const bg = this.TILE[st] || this.TILE.e;
        return `<div style="width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center;border-radius:6px;background:${bg};${st === 'e' ? 'border:2px solid #3a4170;box-sizing:border-box;' : ''}font:800 ${Math.round(sz * .5)}px system-ui;color:#fff;">${GK.esc(ch)}</div>`;
    },
    fmt: function (ms) { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
    draw: function () {
        const box = this.host; if (!box || !box.isConnected) return;
        const v = this.v, r = this.room, E = GK.esc;
        const lang = v ? v.lang : this.curLang();
        const sel = r && r.isHost ? `<select class="w-lang" style="${GK.sel}"><option value="tr" ${this.curLang() === 'tr' ? 'selected' : ''}>🇹🇷 Türkçe</option><option value="en" ${this.curLang() === 'en' ? 'selected' : ''}>🇬🇧 English</option></select>` : '';
        const ctrl = `<b style="font-size:18px;">🔤 Wordle ${tl('l.wordle.race')}</b>
            <button class="w-room" style="${GK.btnOn}">🌐 ${tl('l.mafia.room_menu')}</button>
            ${v && v.over ? `<button class="w-again" style="${GK.btn}">🔄 ${tl('l.connect4.new_round')}</button>` : ''}${v ? sel : ''}`;
        if (!v) {
            box.innerHTML = GK.hero({
                from: '#2f9a63', to: '#0a2018', cls: 'w-room',
                icon: '<svg viewBox="0 0 24 24"><rect x="2" y="8.5" width="3.8" height="3.8" rx=".8" fill="#3fae5a" stroke="none"/><rect x="6.6" y="8.5" width="3.8" height="3.8" rx=".8" fill="#e0b341" stroke="none"/><rect x="11.2" y="8.5" width="3.8" height="3.8" rx=".8" fill="#5a607a" stroke="none"/><rect x="15.8" y="8.5" width="3.8" height="3.8" rx=".8" fill="#3fae5a" stroke="none"/><rect x="2" y="13.4" width="3.8" height="3.8" rx=".8"/><rect x="6.6" y="13.4" width="3.8" height="3.8" rx=".8"/><rect x="11.2" y="13.4" width="3.8" height="3.8" rx=".8"/><rect x="15.8" y="13.4" width="3.8" height="3.8" rx=".8"/></svg>',
                title: 'Wordle ' + tl('l.wordle.race'), tag: tl('l.wordle.find_the_same_5_letter_word_before_e'),
                chips: [tl('l.wordle.solo'), tl('l.tombala.2_8_players'), this.TRIES + ' ' + tl('l.wordle.tries')],
                steps: [tl('l.wordle.type_a_5_letter_word_and_press_b_enter_b', { tries: this.TRIES }),
                    tl('l.wordle.green_right_spot_yellow_wrong_spot_g'),
                    tl('l.wordle.fewest_tries_and_fastest_time_wins_t')],
                cta: tl('l.mafia.start_playing') });
            box.querySelector('.w-room').onclick = () => r.openLobby();
            return;
        }
        const me = v.me, mine = v.mine, myRow = v.rows[me];
        let rows = '';
        for (let i = 0; i < this.TRIES; i++) {
            let cells = '';
            const g = mine.guesses[i], rs = mine.res[i];
            const typing = i === mine.guesses.length && !myRow.done && !v.over ? Array.from(this.buf) : null;
            for (let c = 0; c < 5; c++) {
                if (g) cells += this.tile(this.up(Array.from(g)[c], lang), rs[c], 44);
                else if (typing) cells += this.tile(typing[c] ? this.up(typing[c], lang) : '', 'e', 44);
                else cells += this.tile('', 'e', 44);
            }
            rows += `<div style="display:flex;gap:5px;">${cells}</div>`;
        }
        const kst = {};
        mine.guesses.forEach((g, i) => Array.from(g).forEach((ch, c) => { const s = mine.res[i][c], o = kst[ch]; if (!o || (o === 'x') || (o === 'y' && s === 'g')) kst[ch] = s; }));
        const kb = this.ROWS[lang].map(row => `<div style="display:flex;gap:4px;justify-content:center;">${row.split('').map(ch => `<button class="w-k" data-k="${E(ch)}" style="min-width:30px;height:40px;border:0;border-radius:6px;cursor:pointer;font:700 13px system-ui;color:#fff;background:${kst[ch] ? this.TILE[kst[ch]] : '#4a5080'};">${E(this.up(ch, lang))}</button>`).join('')}</div>`).join('')
            + `<div style="display:flex;gap:6px;justify-content:center;"><button class="w-k" data-k="ENTER" style="${GK.btnOn}height:40px;">⏎ ${tl('l.wordle.enter')}</button><button class="w-k" data-k="BACK" style="${GK.btn}height:40px;">⌫</button></div>`;
        const others = v.n > 1 ? `<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;max-width:520px;">` + v.names.map((nm, i) => {
            if (i === me) return '';
            const rw = v.rows[i];
            let mini = '';
            for (let k = 0; k < this.TRIES; k++) {
                const rs = rw.res[k];
                mini += `<div style="display:flex;gap:2px;">${[0, 1, 2, 3, 4].map(c => `<div style="width:11px;height:11px;border-radius:2px;background:${rs ? this.TILE[rs[c]] : this.TILE.e};"></div>`).join('')}</div>`;
            }
            return `<div style="padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.07);font-size:11.5px;display:flex;flex-direction:column;gap:3px;align-items:center;"><div style="max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(nm)}${v.left[i] ? ' 🔌' : ''}${rw.solved ? ' ✅' : (rw.done ? ' ❌' : '')}</div>${mini}</div>`;
        }).join('') + `</div>` : '';
        let status;
        if (v.over) {
            status = v.winner < 0 ? `😿 ${tl('l.wordle.nobody_solved_it_word')} <b>${E(this.up(v.word, lang))}</b>`
                : (v.winner === me ? `🏆 ${tl('l.connect4.you_won')}` : `🎉 ${E(v.names[v.winner])} ${tl('l.wordle.won')}`) + ` ${tl('l.wordle.word')} <b>${E(this.up(v.word, lang))}</b>`;
        } else if (myRow.solved) status = `✅ ${tl('l.wordle.solved')} (${myRow.n}/${this.TRIES}, ${this.fmt(myRow.t)})${v.n > 1 ? ' · ' + tl('l.wordle.waiting_for_others') : ''}`;
        else if (myRow.done) status = `❌ ${tl('l.wordle.out_of_tries_waiting_for_others')}`;
        else status = this.msg ? E(this.msg) : `⏱ <span class="w-time">${this.fmt(this.elapsed())}</span>${v.grace >= 0 ? ' · ⏳ ' + tl('l.wordle.someone_solved_it_time_left') + ' <span class="w-grace">' + v.grace + '</span>s' : ''}`;
        let result = '';
        if (v.over) result = `<div style="width:100%;max-width:340px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.07);font-size:12.5px;">` + v.ranking.map((p, k) => { const rw = v.rows[p]; return `<div>${k + 1}. ${E(v.names[p])} — ${rw.solved ? rw.n + '/' + this.TRIES + ' · ' + this.fmt(rw.t) : '❌'}</div>`; }).join('') + `</div>`;
        const scoreLine = v.n > 1 ? v.names.map((nm, i) => `${E(nm)} <b>${v.scores[i] || 0}</b>`).join(' · ') : '';
        box.innerHTML = GK.frame({
            ctrl, status, label: r.label(),
            body: `<div style="display:flex;flex-direction:column;gap:5px;">${rows}</div>${result}${others}<div style="display:flex;flex-direction:column;gap:4px;width:100%;max-width:420px;">${kb}</div>`,
            foot: scoreLine ? `<div style="opacity:.7;">${tl('l.wordle.wins')}: ${scoreLine}</div>` : ''
        });
        box.querySelector('.w-room').onclick = () => r.openLobby();
        const ag = box.querySelector('.w-again'); if (ag) ag.onclick = () => r.again();
        const sl = box.querySelector('.w-lang'); if (sl) sl.onchange = () => { this.lang = sl.value; };
        box.querySelectorAll('.w-k').forEach(b => b.onclick = () => this.typeKey(b.dataset.k));
        if (!r.ov) box.focus();
    },
    elapsed: function () { const v = this.v; return v ? v.el + (Date.now() - this.recvAt) : 0; },
    render: function (body) {
        this.host = body; this.v = null; this.E = null; this.scores = []; this.buf = ''; this.msg = '';
        body.tabIndex = 0; body.style.outline = 'none';
        if (this._kd) body.removeEventListener('keydown', this._kd);
        this._kd = (e) => this.onKey(e);
        body.addEventListener('keydown', this._kd);
        const winEl = body.closest('.window');
        if (winEl) winEl.addEventListener('mousedown', (ev) => { if (!ev.target.closest('input,select,textarea')) setTimeout(() => { try { body.focus({ preventScroll: true }); } catch (e) {  } }, 0); });
        setTimeout(() => { try { body.focus({ preventScroll: true }); } catch (e) {  } }, 50);
        this.ensureRoom(); this.draw();
        clearInterval(this._tick);
        this._tick = setInterval(() => {
            if (!this.host || !this.host.isConnected) { clearInterval(this._tick); return; }
            const v = this.v; if (!v || v.over) return;
            const t = this.host.querySelector('.w-time'); if (t) t.textContent = this.fmt(this.elapsed());
            const g = this.host.querySelector('.w-grace'); if (g) g.textContent = Math.max(0, v.grace - Math.floor((Date.now() - this.recvAt) / 1000));
        }, 1000);
        this.room.openLobby();
    },
    teardown: function () {
        this.stopTimers(); clearInterval(this._tick);
        if (this.host && this._kd) this.host.removeEventListener('keydown', this._kd);
        if (this.room) { try { this.room.destroy(); } catch (e) {  } this.room = null; }
        this.host = null; this.v = null; this.E = null;
    }
};
LiteApps.register('wordle', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; Wordle.render(body); }, teardown: () => Wordle.teardown() });
