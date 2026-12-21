(function () {
    const B = BerkeChat, L_ = BerkeChatLogic;
    const X_TYPES = ['poll-start', 'poll-vote', 'poll-close', 'meeting-scheduled', 'caption'];
    const KEY_MEETINGS = 'p2p_meetings', KEY_ANALYSES = 'p2p_analyses', KEY_POLLS = 'p2p_polls';

    Object.assign(B.STR, {
        pollBtn: ['Anket', 'Poll', 'Umfrage', 'Sondage'],
        pollNew: ['Yeni anket', 'New poll', 'Neue Umfrage', 'Nouveau sondage'],
        pollQ: ['Soru', 'Question', 'Frage', 'Question'],
        pollOpt: ['Seçenek {n}', 'Option {n}', 'Option {n}', 'Option {n}'],
        pollAddOpt: ['+ Seçenek ekle', '+ Add option', '+ Option hinzufügen', '+ Ajouter une option'],
        pollDur: ['Süre (saniye)', 'Duration (seconds)', 'Dauer (Sekunden)', 'Durée (secondes)'],
        pollStart: ['Anketi Başlat', 'Start poll', 'Umfrage starten', 'Lancer le sondage'],
        pollBusy: ['Zaten aktif bir anket var', 'A poll is already active', 'Es läuft bereits eine Umfrage', 'Un sondage est déjà actif'],
        pollInvalid: ['Soru ve en az 2 seçenek gerekli', 'A question and at least 2 options are required', 'Frage und mindestens 2 Optionen erforderlich', 'Une question et au moins 2 options sont requises'],
        pollStarted: ['📊 {name} bir anket başlattı', '📊 {name} started a poll', '📊 {name} hat eine Umfrage gestartet', '📊 {name} a lancé un sondage'],
        pollEnded: ['📊 Anket sona erdi', '📊 The poll has ended', '📊 Die Umfrage ist beendet', '📊 Le sondage est terminé'],
        pollVotes: ['{n} oy', '{n} votes', '{n} Stimmen', '{n} votes'],
        pollTotal: ['Toplam {n} oy', '{n} votes in total', 'Insgesamt {n} Stimmen', '{n} votes au total'],
        pollEndNow: ['Şimdi bitir', 'End now', 'Jetzt beenden', 'Terminer'],
        pollResults: ['Sonuçlar', 'Results', 'Ergebnisse', 'Résultats'],
        pollWinner: ['Kazanan', 'Winner', 'Gewinner', 'Gagnant'],
        pollTie: ['Berabere', 'Tie', 'Unentschieden', 'Égalité'],
        pollNoVotes: ['Oy kullanılmadı', 'No votes cast', 'Keine Stimmen abgegeben', 'Aucun vote'],
        pollBy: ['{name} tarafından', 'by {name}', 'von {name}', 'par {name}'],
        meetBtn: ['Toplantı planla', 'Schedule meeting', 'Meeting planen', 'Planifier une réunion'],
        meetPanel: ['Kişiler ve Gruplar', 'People & Groups', 'Kontakte & Gruppen', 'Contacts et groupes'],
        pplGroups: ['Gruplar', 'Groups', 'Gruppen', 'Groupes'],
        pplContacts: ['Kişiler', 'Contacts', 'Kontakte', 'Contacts'],
        pplNoGroups: ['Kayıtlı grup yok', 'No saved groups', 'Keine gespeicherten Gruppen', 'Aucun groupe enregistré'],
        pplNoContacts: ['Rehberde kişi yok', 'No contacts yet', 'Keine Kontakte', 'Aucun contact'],
        pplCurrent: ['Şu an buradasın', 'You are here', 'Du bist hier', 'Vous êtes ici'],
        pplOpen: ['Gir', 'Open', 'Öffnen', 'Ouvrir'],
        pplMsgs: ['{n} mesaj', '{n} messages', '{n} Nachrichten', '{n} messages'],
        meetNew: ['Yeni toplantı', 'New meeting', 'Neues Meeting', 'Nouvelle réunion'],
        meetTitle: ['Başlık', 'Title', 'Titel', 'Titre'],
        meetDesc: ['Açıklama', 'Description', 'Beschreibung', 'Description'],
        meetDate: ['Tarih', 'Date', 'Datum', 'Date'],
        meetTime: ['Saat', 'Time', 'Uhrzeit', 'Heure'],
        meetDur: ['Süre (dakika)', 'Duration (minutes)', 'Dauer (Minuten)', 'Durée (minutes)'],
        meetCreate: ['Planla', 'Schedule', 'Planen', 'Planifier'],
        meetInvalid: ['Başlık, tarih ve saat gerekli', 'Title, date and time are required', 'Titel, Datum und Uhrzeit erforderlich', 'Titre, date et heure requis'],
        meetPast: ['Gelecekte bir zaman seç', 'Pick a time in the future', 'Wähle eine Zeit in der Zukunft', 'Choisis une heure future'],
        meetScheduled: ['📅 {name} toplantı planladı: {title}', '📅 {name} scheduled a meeting: {title}', '📅 {name} hat ein Meeting geplant: {title}', '📅 {name} a planifié une réunion : {title}'],
        meetMine: ['📅 Toplantı planlandı: {title}', '📅 Meeting scheduled: {title}', '📅 Meeting geplant: {title}', '📅 Réunion planifiée : {title}'],
        meetSoon: ['⏰ 5 dakika sonra toplantı: {title}', '⏰ Meeting in 5 minutes: {title}', '⏰ Meeting in 5 Minuten: {title}', '⏰ Réunion dans 5 minutes : {title}'],
        meetStarted: ['📅 Toplantı başladı: {title}', '📅 Meeting started: {title}', '📅 Meeting hat begonnen: {title}', '📅 La réunion a commencé : {title}'],
        meetJoin: ['Katıl', 'Join', 'Beitreten', 'Rejoindre'],
        meetNone: ['Planlanmış toplantı yok', 'No scheduled meetings', 'Keine geplanten Meetings', 'Aucune réunion planifiée'],
        meetLive: ['Şimdi', 'Live', 'Läuft', 'En cours'],
        meetSoonLbl: ['Yakında', 'Soon', 'Gleich', 'Bientôt'],
        meetEnded: ['Bitti', 'Ended', 'Beendet', 'Terminée'],
        meetMin: ['{n} dk', '{n} min', '{n} Min.', '{n} min'],
        meetBy: ['Planlayan: {name}', 'By {name}', 'Von {name}', 'Par {name}'],
        meetJoinAsk: ['Nasıl katılmak istersin?', 'How do you want to join?', 'Wie möchtest du beitreten?', 'Comment veux-tu rejoindre ?'],
        capBtn: ['Canlı altyazı', 'Live captions', 'Live-Untertitel', 'Sous-titres en direct'],
        capNeedCall: ['Altyazı için önce bir arama başlat', 'Start a call first to use captions', 'Starte zuerst einen Anruf für Untertitel', 'Démarre d\'abord un appel pour les sous-titres'],
        capUnsupported: ['Tarayıcınız altyazıyı desteklemiyor', 'Your browser does not support captions', 'Ihr Browser unterstützt keine Untertitel', 'Votre navigateur ne prend pas en charge les sous-titres'],
        capOn: ['💬 Altyazı açık', '💬 Captions on', '💬 Untertitel an', '💬 Sous-titres activés'],
        capOff: ['Altyazı kapalı', 'Captions off', 'Untertitel aus', 'Sous-titres désactivés'],
        capDenied: ['Altyazı için mikrofon / konuşma tanıma izni gerekli', 'Microphone / speech recognition permission needed for captions', 'Mikrofon-/Spracherkennungsberechtigung erforderlich', 'Autorisation micro / reconnaissance vocale requise'],
        capNet: ['Konuşma tanıma hizmetine ulaşılamadı', 'Could not reach the speech recognition service', 'Spracherkennungsdienst nicht erreichbar', 'Service de reconnaissance vocale inaccessible'],
        capLang: ['Altyazı dili', 'Caption language', 'Untertitelsprache', 'Langue des sous-titres'],
        capFromPeer: ['💬 {name} canlı altyazıyı açtı', '💬 {name} turned on live captions', '💬 {name} hat Live-Untertitel aktiviert', '💬 {name} a activé les sous-titres'],
        anBtn: ['Görüşme analizi', 'Conversation analysis', 'Gesprächsanalyse', 'Analyse de la conversation'],
        anReadyMsg: ['🧠 Görüşme analizi hazır. Göndermeden önce onayını isteyeceğim — 🧠 düğmesine bas.', '🧠 Conversation analysis is ready. I will ask for your OK before sending — press the 🧠 button.', '🧠 Gesprächsanalyse bereit. Vor dem Senden frage ich nach — drücke auf 🧠.', '🧠 L\'analyse est prête. Je demanderai ton accord avant l\'envoi — appuie sur 🧠.'],
        anNoData: ['Analiz için altyazı kaydı yok. Aramada 💬 altyazıyı aç.', 'No caption data to analyse. Turn on 💬 captions during a call.', 'Keine Untertiteldaten. Aktiviere 💬 im Anruf.', 'Aucune donnée de sous-titres. Active 💬 pendant un appel.'],
        anWarnTitle: ['⚠️ Görüşme metni yapay zekaya gönderilecek', '⚠️ The call transcript will be sent to the AI', '⚠️ Das Gesprächsprotokoll wird an die KI gesendet', '⚠️ La transcription sera envoyée à l\'IA'],
        anWarnBody: ['Aşağıdaki metin internet üzerinden {provider} ({host}) sağlayıcısına gönderilir. Karşı tarafın söyledikleri de dahildir. Ses ve görüntü gönderilmez. Göndermeden önce kontrol et.', 'The text below is sent over the internet to {provider} ({host}). It includes what the other person said. Audio and video are not sent. Check it before sending.', 'Der folgende Text wird über das Internet an {provider} ({host}) gesendet, inklusive der Aussagen der anderen Person. Audio und Video werden nicht gesendet. Prüfe ihn vor dem Senden.', 'Le texte ci-dessous est envoyé via Internet à {provider} ({host}), y compris ce que l\'autre personne a dit. Ni audio ni vidéo ne sont envoyés. Vérifie avant d\'envoyer.'],
        anNames: ['Konuşan adlarını ekle', 'Include speaker names', 'Sprechernamen mitsenden', 'Inclure les noms des intervenants'],
        anSend: ['Analiz et', 'Analyse', 'Analysieren', 'Analyser'],
        anThinking: ['AI düşünüyor…', 'AI is thinking…', 'KI denkt nach…', 'L\'IA réfléchit…'],
        anSummary: ['Özet', 'Summary', 'Zusammenfassung', 'Résumé'],
        anTopics: ['Ana konular', 'Key topics', 'Hauptthemen', 'Sujets principaux'],
        anDecisions: ['Kararlar', 'Decisions', 'Entscheidungen', 'Décisions'],
        anActions: ['Görevler', 'Action items', 'Aufgaben', 'Tâches'],
        anSentiment: ['Duygu analizi', 'Sentiment', 'Stimmung', 'Sentiment'],
        anDuration: ['Konuşma süresi', 'Talk time', 'Sprechzeit', 'Temps de parole'],
        anNone: ['Yok', 'None', 'Keine', 'Aucun'],
        anTotal: ['Toplam: {t}', 'Total: {t}', 'Gesamt: {t}', 'Total : {t}'],
        anEstimate: ['Konuşan başına süre altyazı zamanlamasından tahmin edilir.', 'Per-speaker time is estimated from caption timing.', 'Die Zeit pro Sprecher wird aus den Untertiteln geschätzt.', 'Le temps par intervenant est estimé d\'après les sous-titres.'],
        sentPositive: ['😊 Pozitif', '😊 Positive', '😊 Positiv', '😊 Positif'],
        sentNeutral: ['😐 Nötr', '😐 Neutral', '😐 Neutral', '😐 Neutre'],
        sentNegative: ['☹️ Negatif', '☹️ Negative', '☹️ Negativ', '☹️ Négatif'],
        anSaved: ['Analiz kaydedildi: {path}', 'Analysis saved: {path}', 'Analyse gespeichert: {path}', 'Analyse enregistrée : {path}'],
        anSavedLocal: ['Analiz kaydedildi', 'Analysis saved', 'Analyse gespeichert', 'Analyse enregistrée'],
        anFail: ['Analiz başarısız: {e}', 'Analysis failed: {e}', 'Analyse fehlgeschlagen: {e}', 'Échec de l\'analyse : {e}'],
        anBadReply: ['Yapay zeka cevabı okunamadı', 'Could not read the AI reply', 'KI-Antwort nicht lesbar', 'Réponse de l\'IA illisible'],
        anFileTitle: ['BerkeChat görüşme analizi', 'BerkeChat conversation analysis', 'BerkeChat Gesprächsanalyse', 'Analyse de conversation BerkeChat']
    });

    const T = (k, v) => B.tx(k, v);
    const loc = () => { try { return typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR'; } catch (e) { return 'tr-TR'; } };
    const appLang = () => { try { return typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'; } catch (e) { return 'tr'; } };
    const h = (tag, cls, text, attrs) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        if (attrs) Object.keys(attrs).forEach(k => { if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); });
        return e;
    };
    const store = {
        get: (k, d) => (typeof LiteStore !== 'undefined' ? LiteStore.get(k, d) : d),
        set: (k, v) => { if (typeof LiteStore !== 'undefined') LiteStore.set(k, v); }
    };
    const fmtWhen = (ts) => { try { return new Date(ts).toLocaleString(loc(), { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return String(ts); } };

    const _newState = B.newState;
    B.newState = function () {
        const st = _newState.apply(this, arguments);
        st.poll = null;
        st.cap = { on: false, rec: null, lang: null, lastSend: 0, utStart: 0, clearT: null, restartT: null, announced: false };
        st.transcript = [];
        st.callInfo = null;
        st.lastCall = null;
        st.meetT = null; st.meetNotified = {}; st.analysisBusy = false;
        return st;
    };

    const _onData = B.onData;
    B.onData = function (conn, d) {
        const s = this.s;
        if (s && d && typeof d === 'object' && X_TYPES.indexOf(d.type) >= 0) {
            if (s.conns[conn.peer] !== conn) return;
            try { this.extrasOnData(conn, conn.peer, d); } catch (e) { console.warn('BerkeChat extras:', e && e.message); }
            return;
        }
        return _onData.apply(this, arguments);
    };
    const _shutdown = B.shutdown;
    B.shutdown = function () { try { this.extrasShutdown(); } catch (e) {} return _shutdown.apply(this, arguments); };
    const _endCall = B.endCall;
    B.endCall = function (silent) {
        const s = this.s, had = !!(s && s.call), info = s && s.callInfo;
        if (s) this.stopCaption(true);
        const r = _endCall.apply(this, arguments);
        if (s && had && info) { s.callInfo = null; try { this.afterCall(info, !!silent); } catch (e) {} }
        return r;
    };

    Object.assign(B, {
        extrasOnData: function (conn, pid, d) {
            const mem = this.s.members[pid];
            if (!mem || !mem.name) return;
            switch (d.type) {
                case 'poll-start': this.onPollStart(pid, mem, d); break;
                case 'poll-vote': this.onPollVote(pid, d); break;
                case 'poll-close': this.onPollClose(pid, d); break;
                case 'meeting-scheduled': this.onMeeting(pid, mem, d); break;
                case 'caption': this.onCaption(pid, mem, d); break;
            }
        },
        extrasShutdown: function () {
            const s = this.s; if (!s) return;
            this.stopCaption(true);
            this.pollStopTimers();
            clearInterval(s.meetT); s.meetT = null;
        },
        extrasReset: function () {
            const x = this.xel; if (!x) return;
            x.pollDisplay.classList.add('bc-hidden'); x.pollDisplay.textContent = '';
            x.capOverlay.textContent = ''; x.capBtn.classList.remove('active');
            x.anBtn.classList.add('bc-hidden'); x.banner.textContent = '';
            ui.root.classList.remove('meet-open');
            ['pollModal', 'meetingModal', 'analysisModal', 'meetJoinModal'].forEach(id => { const m = ui.root.querySelector('#' + id); if (m) m.remove(); });
        },

        xModal: function (id, title, wide) {
            const old = ui.root.querySelector('#' + id); if (old) old.remove();
            const ov = h('div', 'lite-modal-ov bc-x-ov', null, { id });
            const box = h('div', 'lite-modal bc-x-modal' + (wide ? ' wide' : ''), null, { role: 'dialog', 'aria-modal': 'true' });
            box.appendChild(h('div', 'lite-modal-title', title));
            ov.appendChild(box);
            ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov._close && ov._close(); });
            ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') ov._close && ov._close(); });
            ov._close = () => ov.remove();
            ui.root.appendChild(ov);
            return { ov, box };
        },
        openPollCreator: function () {
            const s = this.s; if (!s || !s.inChat) return;
            if (s.poll && !s.poll.closed) return ui.toast(T('pollBusy'));
            if (!Object.keys(s.conns).some(id => s.conns[id].open)) return ui.toast(T('nobodyToCall'));
            const { ov, box } = this.xModal('pollModal', '📊 ' + T('pollNew'));
            const q = h('input', 'lite-input', null, { maxlength: L_.POLL.qMax, placeholder: T('pollQ') });
            const optWrap = h('div', 'bc-x-opts');
            const addOpt = () => {
                if (optWrap.children.length >= L_.POLL.maxOpts) return;
                optWrap.appendChild(h('input', 'lite-input', null, { maxlength: L_.POLL.optMax, placeholder: T('pollOpt', { n: optWrap.children.length + 1 }) }));
            };
            addOpt(); addOpt();
            const more = h('button', 'lite-btn small', T('pollAddOpt'), { type: 'button' });
            more.onclick = () => { addOpt(); if (optWrap.children.length >= L_.POLL.maxOpts) more.disabled = true; };
            const dur = h('input', 'lite-input', null, { type: 'number', min: L_.POLL.minSec, max: L_.POLL.maxSec, value: L_.POLL.defSec });
            const btns = h('div', 'lite-modal-btns');
            const cancel = h('button', 'lite-btn', T('cancel')); cancel.onclick = () => ov._close();
            const go = h('button', 'lite-btn primary', T('pollStart'));
            go.onclick = () => {
                const opts = Array.prototype.map.call(optWrap.children, i => i.value);
                if (this.startPoll(q.value, opts, dur.value)) ov._close();
            };
            btns.append(cancel, go);
            box.append(h('label', 'bc-lbl', T('pollQ')), q, h('label', 'bc-lbl', T('pollOpt', { n: '' }).trim()), optWrap, more, h('label', 'bc-lbl', T('pollDur')), dur, btns);
            q.focus();
        },
        startPoll: function (question, options, duration) {
            const s = this.s; if (!s) return false;
            if (s.poll && !s.poll.closed) { ui.toast(T('pollBusy')); return false; }
            const p = L_.cleanPoll({ pollId: this.newId(), question, options, duration });
            if (!p) { ui.toast(T('pollInvalid')); return false; }
            this.pollBegin(p, s.myId, s.profile.name);
            this.broadcast({ type: 'poll-start', pollId: p.pollId, question: p.question, options: p.options, duration: p.duration, creator: s.profile.name });
            return true;
        },
        pollBegin: function (p, creatorId, creatorName) {
            const s = this.s;
            this.pollStopTimers();
            s.poll = { pollId: p.pollId, question: p.question, options: p.options, duration: p.duration, creatorId, creatorName,
                votes: {}, endsAt: Date.now() + p.duration * 1000, closed: false, timer: null, tick: null };
            const poll = s.poll;
            poll.timer = setTimeout(() => this.closePoll(poll.pollId, false), p.duration * 1000 + 50);
            poll.tick = setInterval(() => {
                if (this.s !== s || s.poll !== poll || poll.closed) return;
                const t = this.xel && this.xel.pollDisplay.querySelector('.bc-poll-time');
                if (t) t.textContent = '⏱ ' + this.fmtDur(Math.max(0, Math.ceil((poll.endsAt - Date.now()) / 1000)));
            }, 500);
            this.addSys(T('pollStarted', { name: creatorName }));
            this.renderPoll(poll);
        },
        pollStopTimers: function () {
            const p = this.s && this.s.poll; if (!p) return;
            clearTimeout(p.timer); clearInterval(p.tick); p.timer = p.tick = null;
        },
        onPollStart: function (pid, mem, d) {
            const s = this.s, p = L_.cleanPoll(d); if (!p) return;
            const cur = s.poll;
            if (cur && !cur.closed) {
                if (cur.creatorId !== s.myId) return;
                if (s.myId < pid) return;
                this.pollStopTimers();
            }
            this.pollBegin(p, pid, mem.name);
        },
        votePoll: function (pollId, optionIndex) {
            const s = this.s, p = s && s.poll;
            if (!p || p.closed || p.pollId !== pollId) return;
            const i = L_.cleanVoteIndex(optionIndex, p.options.length); if (i < 0) return;
            p.votes[s.myId] = i;
            this.broadcast({ type: 'poll-vote', pollId, optionIndex: i, voter: s.profile.name });
            this.renderPoll(p);
        },
        onPollVote: function (pid, d) {
            const p = this.s.poll;
            if (!p || p.closed || p.pollId !== d.pollId) return;
            const i = L_.cleanVoteIndex(d.optionIndex, p.options.length); if (i < 0) return;
            p.votes[pid] = i;
            this.renderPoll(p);
        },
        closePoll: function (pollId, byRemote) {
            const s = this.s, p = s && s.poll;
            if (!p || p.closed || p.pollId !== pollId) return;
            p.closed = true; this.pollStopTimers();
            if (!byRemote && p.creatorId === s.myId) this.broadcast({ type: 'poll-close', pollId });
            this.addSys(T('pollEnded'));
            this.renderPoll(p);
            const counts = L_.pollCounts(p.votes, p.options.length);
            const list = store.get(KEY_POLLS, []); list.push({ q: p.question, options: p.options, counts, ts: Date.now() });
            store.set(KEY_POLLS, list.slice(-20));
        },
        onPollClose: function (pid, d) {
            const p = this.s.poll;
            if (p && p.creatorId === pid && p.pollId === d.pollId) this.closePoll(d.pollId, true);
        },
        renderPoll: function (p) {
            const s = this.s, box = this.xel && this.xel.pollDisplay; if (!box || !p) return;
            box.classList.remove('bc-hidden'); box.textContent = '';
            const total = Object.keys(p.votes).length;
            const counts = L_.pollCounts(p.votes, p.options.length);
            const win = p.closed ? L_.pollWinners(counts) : [];
            const mine = p.votes[s.myId];
            const head = h('div', 'bc-poll-head');
            head.append(h('span', 'bc-poll-ic', '📊'), h('span', 'bc-poll-q', p.question));
            const left = Math.max(0, Math.ceil((p.endsAt - Date.now()) / 1000));
            head.appendChild(h('span', 'bc-poll-time', p.closed ? T('pollResults') : '⏱ ' + this.fmtDur(left)));
            if (p.closed) { const x = h('button', 'bc-icon-btn', '✕'); x.dataset.bc = 'poll-dismiss'; x.style.cssText = 'width:24px;height:24px'; head.appendChild(x); }
            box.appendChild(head);
            box.appendChild(h('div', 'bc-poll-by', T('pollBy', { name: p.creatorName })));
            p.options.forEach((opt, i) => {
                const pct = total ? Math.round(counts[i] * 100 / total) : 0;
                const row = h(p.closed ? 'div' : 'button', 'bc-poll-opt' + (mine === i ? ' mine' : '') + (win.indexOf(i) >= 0 ? ' win' : ''));
                if (!p.closed) { row.dataset.bc = 'poll-vote'; row.dataset.arg = String(i); row.type = 'button'; }
                const bar = h('span', 'bc-poll-bar'); const fill = h('i', 'c' + (i % 6)); fill.style.width = pct + '%'; bar.appendChild(fill);
                row.append(bar, h('span', 'bc-poll-lbl', (mine === i ? '✓ ' : '') + opt), h('span', 'bc-poll-cnt', counts[i] + ' · ' + pct + '%'));
                box.appendChild(row);
            });
            const foot = h('div', 'bc-poll-foot');
            let txt = T('pollTotal', { n: total });
            if (p.closed) txt += ' · ' + (win.length === 0 ? T('pollNoVotes') : (win.length > 1 ? T('pollTie') : T('pollWinner') + ': ' + p.options[win[0]]));
            foot.appendChild(h('span', null, txt));
            if (!p.closed && p.creatorId === s.myId) { const e = h('button', 'lite-btn small', T('pollEndNow')); e.dataset.bc = 'poll-end'; foot.appendChild(e); }
            box.appendChild(foot);
        },

        loadMeetings: function () { return L_.cleanMeetingList(store.get(KEY_MEETINGS, []), Date.now()); },
        saveMeetings: function (list) { store.set(KEY_MEETINGS, list); },
        openMeetingCreator: function () {
            const s = this.s; if (!s || !s.inChat) return;
            const { ov, box } = this.xModal('meetingModal', '📅 ' + T('meetNew'));
            const pad = n => String(n).padStart(2, '0');
            const nx = new Date(Date.now() + 3600000); nx.setMinutes(0, 0, 0);
            const title = h('input', 'lite-input', null, { maxlength: L_.MEET.titleMax });
            const desc = h('textarea', 'lite-input', null, { maxlength: L_.MEET.descMax, rows: 2 });
            const date = h('input', 'lite-input', null, { type: 'date', value: nx.getFullYear() + '-' + pad(nx.getMonth() + 1) + '-' + pad(nx.getDate()) });
            const time = h('input', 'lite-input', null, { type: 'time', value: pad(nx.getHours()) + ':00' });
            const dur = h('input', 'lite-input', null, { type: 'number', min: L_.MEET.minDur, max: L_.MEET.maxDur, value: L_.MEET.defDur });
            const row = h('div', 'bc-x-row'); row.append(date, time);
            const btns = h('div', 'lite-modal-btns');
            const cancel = h('button', 'lite-btn', T('cancel')); cancel.onclick = () => ov._close();
            const go = h('button', 'lite-btn primary', T('meetCreate'));
            go.onclick = () => { if (this.scheduleMeeting(title.value, desc.value, date.value, time.value, dur.value)) ov._close(); };
            btns.append(cancel, go);
            box.append(h('label', 'bc-lbl', T('meetTitle')), title, h('label', 'bc-lbl', T('meetDesc')), desc,
                h('label', 'bc-lbl', T('meetDate') + ' / ' + T('meetTime')), row, h('label', 'bc-lbl', T('meetDur')), dur, btns);
            title.focus();
        },
        scheduleMeeting: function (title, desc, date, time, duration) {
            const s = this.s; if (!s) return false;
            const start = L_.parseLocalDateTime(date, time);
            const m = start == null ? null : L_.cleanMeeting({ id: this.newId(), title, desc, start, duration });
            if (!m) { ui.toast(T('meetInvalid')); return false; }
            if (m.start < Date.now() - 60000) { ui.toast(T('meetPast')); return false; }
            m.from = s.profile.name;
            this.storeMeeting(m);
            this.broadcast({ type: 'meeting-scheduled', meeting: { id: m.id, title: m.title, desc: m.desc, start: m.start, duration: m.duration } });
            this.addSys(T('meetMine', { title: m.title }));
            ui.toast(T('meetMine', { title: m.title }));
            return true;
        },
        storeMeeting: function (m) {
            const list = this.loadMeetings();
            if (!list.some(x => x.id === m.id)) list.push(m);
            this.saveMeetings(list.sort((a, b) => a.start - b.start).slice(-L_.MEET.keep));
            this.addMeetingToCalendar(m);
            this.renderMeetings();
        },
        onMeeting: function (pid, mem, d) {
            const m = L_.cleanMeeting(d.meeting); if (!m) return;
            if (this.loadMeetings().some(x => x.id === m.id)) return;
            m.from = mem.name;
            this.storeMeeting(m);
            this.addSys(T('meetScheduled', { name: mem.name, title: m.title }));
            ui.toast(T('meetScheduled', { name: mem.name, title: m.title }));
        },
        addMeetingToCalendar: function (m) {
            const d = new Date(m.start), pad = n => String(n).padStart(2, '0');
            const dateKey = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
            const time = pad(d.getHours()) + ':' + pad(d.getMinutes());
            try {
                if (window.CalendarAPI && typeof window.CalendarAPI.addEvent === 'function') {
                    window.CalendarAPI.addEvent({ id: 'ev_bc_' + m.id, title: m.title, date: dateKey, time, duration: m.duration, description: m.desc, source: 'berkechat' });
                    return;
                }
            } catch (e) {  }
            try {
                const ev = JSON.parse(localStorage.getItem('berkeos_calendar_events') || '{}');
                const day = Array.isArray(ev[dateKey]) ? ev[dateKey] : (ev[dateKey] = []);
                if (day.some(x => x && x.id === 'ev_bc_' + m.id)) return;
                day.push({ id: 'ev_bc_' + m.id, title: '💬 ' + m.title, time, color: '#00D4FF' });
                localStorage.setItem('berkeos_calendar_events', JSON.stringify(ev));
            } catch (e) {}
        },
        renderMeetings: function () {
            const list = this.xel && this.xel.meetList; if (!list) return;
            list.textContent = '';
            const items = this.loadMeetings(), now = Date.now();
            if (!items.length) { list.appendChild(h('div', 'bc-meet-empty', T('meetNone'))); return; }
            items.forEach(m => {
                const ph = L_.meetingPhase(m, now);
                const c = h('div', 'bc-meet-card ' + ph);
                const top = h('div', 'bc-meet-top');
                top.appendChild(h('div', 'bc-meet-title', m.title));
                const del = h('button', 'bc-icon-btn', '✕', { title: T('del'), style: 'width:22px;height:22px;font-size:11px' }); del.dataset.bc = 'meet-del'; del.dataset.id = m.id; top.appendChild(del);
                c.appendChild(top);
                c.appendChild(h('div', 'bc-meet-when', '🗓 ' + fmtWhen(m.start) + ' · ' + T('meetMin', { n: m.duration })));
                if (m.desc) c.appendChild(h('div', 'bc-meet-desc', m.desc));
                const foot = h('div', 'bc-meet-foot');
                if (m.from) foot.appendChild(h('span', 'bc-meet-by', T('meetBy', { name: m.from })));
                foot.appendChild(h('span', 'bc-meet-tag', ph === 'live' ? T('meetLive') : ph === 'soon' ? T('meetSoonLbl') : ph === 'ended' ? T('meetEnded') : ''));
                c.appendChild(foot);
                if (ph !== 'ended') { const j = h('button', 'lite-btn small primary', '📞 ' + T('meetJoin')); j.dataset.bc = 'meet-join'; j.dataset.id = m.id; c.appendChild(j); }
                list.appendChild(c);
            });
        },
        checkUpcomingMeetings: function () {
            const s = this.s; if (!s) return;
            const now = Date.now();
            this.loadMeetings().forEach(m => {
                const ph = L_.meetingPhase(m, now), n = s.meetNotified[m.id] || (s.meetNotified[m.id] = {});
                if (ph === 'soon' && !n.soon) {
                    n.soon = true; ui.toast(T('meetSoon', { title: m.title }));
                    if (typeof LiteUI !== 'undefined' && ui.isBackground()) LiteUI.notify('📅 ' + m.title, T('meetSoon', { title: m.title }), '📅', true);
                } else if (ph === 'live' && !n.live) {
                    n.live = true;
                    if (now - m.start < 10 * 60000) {
                        ui.toast(T('meetStarted', { title: m.title })); this.addSys(T('meetStarted', { title: m.title })); this.showMeetBanner(m);
                        if (typeof LiteUI !== 'undefined' && ui.isBackground()) LiteUI.notify('📅 ' + m.title, T('meetStarted', { title: m.title }), '📅', true);
                    }
                }
            });
            this.renderMeetings();
        },
        showMeetBanner: function (m) {
            const bn = this.xel.banner; bn.textContent = '';
            const row = h('div', 'bc-meet-banner');
            const j = h('button', 'lite-btn small primary', '📞 ' + T('meetJoin')); j.dataset.bc = 'meet-join'; j.dataset.id = m.id;
            const x = h('button', 'bc-icon-btn', '✕', { style: 'width:24px;height:24px' }); x.dataset.bc = 'banner-close';
            row.append(h('span', 'grow', '📅 ' + T('meetStarted', { title: m.title }).replace(/^📅\s*/, '')), j, x);
            bn.appendChild(row);
            clearTimeout(bn._t); bn._t = setTimeout(() => { bn.textContent = ''; }, 120000);
        },
        joinMeeting: function (id) {
            const s = this.s; if (!s) return;
            const m = this.loadMeetings().find(x => x.id === id); if (!m) return;
            if (s.call) return ui.toast(T('inCall'));
            if (!Object.keys(s.conns).some(k => s.conns[k].open)) return ui.toast(T('nobodyToCall'));
            const { ov, box } = this.xModal('meetJoinModal', '📅 ' + m.title);
            box.appendChild(h('div', 'lite-modal-msg', T('meetJoinAsk')));
            const btns = h('div', 'lite-modal-btns');
            const c = h('button', 'lite-btn', T('cancel')); c.onclick = () => ov._close();
            const v = h('button', 'lite-btn primary', '📞 ' + T('voiceCall')); v.onclick = () => { ov._close(); this.xel.banner.textContent = ''; this.callButton('voice'); };
            const w = h('button', 'lite-btn primary', '📹 ' + T('videoCall')); w.onclick = () => { ov._close(); this.xel.banner.textContent = ''; this.callButton('video'); };
            btns.append(c, v, w); box.appendChild(btns);
        },
        deleteMeeting: function (id) {
            this.saveMeetings(this.loadMeetings().filter(m => m.id !== id));
            this.renderMeetings();
        },
        renderPeople: function () {
            const box = this.xel && this.xel.peopleList; if (!box) return;
            box.textContent = '';
            const sec = (t) => box.appendChild(h('div', 'bc-lbl bc-ppl-h', t));
            const s = this.s;
            sec('🗂️ ' + T('pplGroups'));
            const rooms = this.loadRooms();
            if (!rooms.length) box.appendChild(h('div', 'bc-ppl-empty', T('pplNoGroups')));
            rooms.forEach(r => {
                const cur = s && s.roomId === r.id;
                const row = h('div', 'bc-ppl-row' + (cur ? ' cur' : ''));
                const ic = h('div', 'bc-ppl-ic', (r.host ? '👑' : '👥'));
                const g = h('div', 'grow');
                g.append(h('div', 'nm', r.title || this.defaultTitle(r.created || Date.now())), h('div', 'sb', cur ? T('pplCurrent') : T('pplMsgs', { n: (r.msgs || []).length })));
                row.append(ic, g);
                if (!cur) { const b = h('button', 'lite-btn small', T('pplOpen')); b.dataset.bc = 'ppl-open'; b.dataset.id = r.id; row.appendChild(b); }
                box.appendChild(row);
            });
            sec('📇 ' + T('pplContacts'));
            const api = window.BerkeContacts;
            if (!api) {
                box.appendChild(h('div', 'bc-ppl-empty', T('pplNoContacts')));
                if (window.LazyLoader && LazyLoader.ensure && !this._pplTried) { this._pplTried = true; Promise.resolve(LazyLoader.ensure('contacts')).then(() => { if (this.s && this.xel) this.renderPeople(); }).catch(() => {}); }
                return;
            }
            const cs = api.list();
            if (!cs.length) { box.appendChild(h('div', 'bc-ppl-empty', T('pplNoContacts'))); return; }
            const byGroup = {};
            cs.forEach(c => { (byGroup[c.group || ''] = byGroup[c.group || ''] || []).push(c); });
            Object.keys(byGroup).sort((a, b) => (a === '' ? 1 : 0) - (b === '' ? 1 : 0) || a.localeCompare(b)).forEach(gn => {
                if (gn) box.appendChild(h('div', 'bc-ppl-gh', gn));
                byGroup[gn].forEach(c => {
                    const row = h('div', 'bc-ppl-row');
                    const av = h('div', 'bc-ppl-ic', String(c.name).trim().slice(0, 1).toUpperCase());
                    const g = h('div', 'grow');
                    g.append(h('div', 'nm', (c.fav ? '⭐ ' : '') + c.name), h('div', 'sb', c.phone || c.email || c.org || ''));
                    row.append(av, g); box.appendChild(row);
                });
            });
        },
        toggleMeetingsPanel: function (open) {
            const r = ui.root, on = (open === undefined) ? !r.classList.contains('meet-open') : !!open;
            if (on) { r.classList.remove('side-open'); ui.el.tSide && ui.el.tSide.classList.remove('active'); this.renderPeople(); }
            r.classList.toggle('meet-open', on);
            this.xel.meetBtn.classList.toggle('active', on);
        },

        capSupported: function () { return window.SpeechRecognition || window.webkitSpeechRecognition || null; },
        toggleCaption: function () {
            const s = this.s; if (!s) return;
            if (s.cap.on) return this.stopCaption(false);
            if (!s.call) return ui.toast(T('capNeedCall'));
            this.startCaptionRecognition(s.cap.lang || L_.appLangToCap(appLang()));
        },
        startCaptionRecognition: function (lang) {
            const s = this.s, SR = this.capSupported();
            if (!SR) return ui.toast(T('capUnsupported'));
            if (!s || !s.call) return ui.toast(T('capNeedCall'));
            lang = L_.cleanCapLang(lang); s.cap.lang = lang;
            if (s.cap.rec) { try { s.cap.rec.onend = null; s.cap.rec.abort(); } catch (e) {} }
            let rec;
            try { rec = new SR(); } catch (e) { return ui.toast(T('capUnsupported')); }
            rec.lang = lang; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
            rec.onresult = (ev) => {
                if (this.s !== s || !s.cap.on || s.muted) return;
                for (let i = ev.resultIndex; i < ev.results.length; i++) {
                    const r = ev.results[i], text = L_.cleanText(r[0] && r[0].transcript, L_.CAP.textMax);
                    if (!text) continue;
                    if (!s.cap.utStart) s.cap.utStart = Date.now();
                    if (r.isFinal) {
                        const dur = L_.cleanDurMs(Date.now() - s.cap.utStart); s.cap.utStart = 0;
                        this.displayCaption(text, s.profile.name, true);
                        this.pushTranscript(s.profile.name, true, text, dur);
                        this.broadcastCaption(text, true, dur);
                    } else {
                        this.displayCaption(text, s.profile.name, false);
                        this.broadcastCaption(text, false, 0);
                    }
                }
            };
            rec.onerror = (e) => {
                const er = e && e.error;
                if (er === 'not-allowed' || er === 'service-not-allowed') { this.stopCaption(true); ui.toast(T('capDenied')); }
                else if (er === 'network') { this.stopCaption(true); ui.toast(T('capNet')); }
                else if (er === 'language-not-supported') { this.stopCaption(true); ui.toast(T('capUnsupported')); }
            };
            rec.onend = () => {
                if (this.s !== s || !s.cap.on || !s.call) return;
                clearTimeout(s.cap.restartT);
                s.cap.restartT = setTimeout(() => { if (this.s === s && s.cap.on && s.call) { try { rec.start(); } catch (e) {} } }, 250);
            };
            try { rec.start(); } catch (e) { return ui.toast(T('capDenied')); }
            s.cap.rec = rec; s.cap.on = true;
            this.xel.capBtn.classList.add('active'); this.xel.capLang.value = lang;
            ui.toast(T('capOn'));
        },
        stopCaption: function (silent) {
            const s = this.s; if (!s || !s.cap) return;
            const was = s.cap.on;
            s.cap.on = false; clearTimeout(s.cap.restartT); clearTimeout(s.cap.clearT); s.cap.utStart = 0;
            if (s.cap.rec) { try { s.cap.rec.onend = null; s.cap.rec.onresult = null; s.cap.rec.abort(); } catch (e) {} s.cap.rec = null; }
            if (this.xel) { this.xel.capBtn.classList.remove('active'); if (!was || !s.call) this.xel.capOverlay.textContent = ''; }
            if (was && !silent) ui.toast(T('capOff'));
        },
        changeCaptionLang: function (lang) {
            const s = this.s; if (!s) return;
            s.cap.lang = L_.cleanCapLang(lang);
            if (s.cap.on) this.startCaptionRecognition(s.cap.lang);
        },
        displayCaption: function (text, speaker, final) {
            const s = this.s, ov = this.xel && this.xel.capOverlay; if (!s || !ov) return;
            ov.textContent = '';
            const line = h('div', 'bc-cap-line' + (final ? '' : ' interim'));
            line.append(h('b', 'bc-cap-who', speaker + ': '), document.createTextNode(text));
            ov.appendChild(line);
            clearTimeout(s.cap.clearT);
            s.cap.clearT = setTimeout(() => { if (this.s === s && ov) ov.textContent = ''; }, L_.CAP.ttlMs);
        },
        broadcastCaption: function (text, final, dur) {
            const s = this.s; if (!s || !s.call) return;
            const now = Date.now();
            if (!final && now - s.cap.lastSend < 300) return;
            s.cap.lastSend = now;
            this.sendTo(s.conns[s.call.peerId], { type: 'caption', text, lang: s.cap.lang, speaker: s.profile.name, final: !!final, dur: dur || 0 });
        },
        onCaption: function (pid, mem, d) {
            const s = this.s;
            if (!s.call || s.call.peerId !== pid) return;
            const text = L_.cleanText(d.text, L_.CAP.textMax); if (!text) return;
            if (!s.cap.announced) { s.cap.announced = true; this.addSys(T('capFromPeer', { name: mem.name })); }
            const final = d.final === true;
            this.displayCaption(text, mem.name, final);
            if (final) this.pushTranscript(mem.name, false, text, L_.cleanDurMs(d.dur));
        },
        pushTranscript: function (who, mine, text, dur) {
            const s = this.s;
            s.transcript.push({ who, mine, text, dur, ts: Date.now() });
            if (s.transcript.length > L_.CAP.maxLines) s.transcript.splice(0, s.transcript.length - L_.CAP.maxLines);
            try { if (typeof BerkeAI !== 'undefined' && Array.isArray(BerkeAI.transcript)) BerkeAI.transcript.push(text); } catch (e) {}
        },

        afterCall: function (info, silent) {
            const s = this.s;
            const lines = s.transcript.filter(l => l.ts >= info.start);
            s.cap.announced = false;
            if (!lines.length) return;
            s.lastCall = { start: info.start, end: Date.now(), type: info.type, peerName: info.peerName, lines };
            if (this.xel) this.xel.anBtn.classList.remove('bc-hidden');
            if (!silent && s.inChat) this.addSys(T('anReadyMsg'));
        },
        analyzeConversation: async function () {
            const s = this.s; if (!s || s.analysisBusy) return;
            const lc = s.lastCall;
            if (!lc || !lc.lines.length) return ui.toast(T('anNoData'));
            const { ov, box } = this.xModal('analysisModal', '🧠 ' + T('anBtn'), true);
            const av = this.aiAvail();
            if (!av.ok) {
                box.appendChild(h('div', 'bc-ai-warn', T(av.why)));
                const b = h('div', 'lite-modal-btns'); const ok = h('button', 'lite-btn primary', T('ok')); ok.onclick = () => ov._close(); b.appendChild(ok); box.appendChild(b);
                return;
            }
            box.appendChild(h('div', 'bc-ai-warn', T('anWarnBody', { provider: av.provider, host: av.host || '?' })));
            const lab = h('label', 'bc-ai-opt'); const chk = h('input', null, null, { type: 'checkbox' }); chk.checked = true;
            lab.append(chk, document.createTextNode(' ' + T('anNames'))); box.appendChild(lab);
            const sum = h('div', 'bc-x-sum'); const pre = h('pre', 'bc-ai-pre');
            box.append(sum, pre);
            const refresh = () => {
                const data = this.prepareAnalysisData(chk.checked);
                const json = JSON.stringify(data.messages, null, 1);
                sum.textContent = T('aiPayload') + ' · ' + data.lines.length + ' · ' + LiteUI.fmtSize(new Blob([json]).size);
                pre.textContent = json;
            };
            chk.onchange = refresh; refresh();
            const btns = h('div', 'lite-modal-btns');
            const cancel = h('button', 'lite-btn', T('cancel')); cancel.onclick = () => ov._close();
            const go = h('button', 'lite-btn primary', '🧠 ' + T('anSend'));
            go.onclick = async () => {
                const data = this.prepareAnalysisData(chk.checked);
                box.textContent = ''; box.appendChild(h('div', 'lite-modal-title', '🧠 ' + T('anBtn')));
                box.appendChild(h('div', 'bc-x-think', T('anThinking')));
                s.analysisBusy = true;
                try {
                    const result = await this.callBerkeAIForAnalysis(data);
                    if (this.s !== s || !ov.isConnected) return;
                    const path = this.saveAnalysis(result, data);
                    this.renderAnalysis(result, data, box, ov, path);
                } catch (e) {
                    if (this.s === s && ov.isConnected) {
                        box.textContent = ''; box.appendChild(h('div', 'lite-modal-title', '🧠 ' + T('anBtn')));
                        box.appendChild(h('div', 'bc-ai-warn', T('anFail', { e: String(e && e.message || e).slice(0, 160) })));
                        const b = h('div', 'lite-modal-btns'); const ok = h('button', 'lite-btn primary', T('ok')); ok.onclick = () => ov._close(); b.appendChild(ok); box.appendChild(b);
                    }
                } finally { s.analysisBusy = false; }
            };
            btns.append(cancel, go); box.appendChild(btns);
        },
        prepareAnalysisData: function (includeNames) {
            const lc = this.s.lastCall;
            const lang = appLang();
            const lines = lc.lines.map(l => ({ who: l.who, mine: l.mine, text: l.text, dur: l.dur }));
            return {
                lines, lang,
                meta: { type: lc.type, peer: lc.peerName, start: lc.start, totalSec: Math.max(1, Math.round((lc.end - lc.start) / 1000)), speakers: L_.speakerStats(lines) },
                messages: L_.buildAnalysisMessages({ lines, includeNames: !!includeNames, lang })
            };
        },
        callBerkeAIForAnalysis: async function (data) {
            const ai = BerkeAI;
            const body = { model: ai.model, messages: data.messages, temperature: 0.3, max_tokens: 1200 };
            const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 60000));
            const resp = await Promise.race([ai.fetchGroqWithRotation(body), timeout]);
            if (!resp) throw new Error('no response');
            if (!resp.ok) {
                let dd = ''; try { dd = (await resp.json()).error.message; } catch (e) {}
                throw new Error('HTTP ' + resp.status + (dd ? ': ' + String(dd).slice(0, 120) : ''));
            }
            const j = await resp.json();
            const c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
            const result = L_.parseAnalysis(String(c || ''));
            if (!result) throw new Error(T('anBadReply'));
            return result;
        },
        renderAnalysis: function (r, data, box, ov, path) {
            box.textContent = '';
            box.appendChild(h('div', 'lite-modal-title', '🧠 ' + T('anBtn')));
            const body = h('div', 'bc-an-body');
            const card = (cls, ic, title, node) => { const c = h('section', 'bc-an-card ' + cls); c.appendChild(h('h4', null, ic + ' ' + title)); c.appendChild(node); body.appendChild(c); };
            const ul = (arr) => { if (!arr.length) return h('p', 'bc-an-none', T('anNone')); const u = h('ul'); arr.forEach(x => u.appendChild(h('li', null, x))); return u; };
            card('sum', '📝', T('anSummary'), h('p', null, r.summary));
            card('top', '🏷️', T('anTopics'), ul(r.topics));
            card('dec', '✅', T('anDecisions'), ul(r.decisions));
            card('act', '📌', T('anActions'), ul(r.actions.map(a => (a.who ? a.who + ': ' : '') + a.task)));
            const sent = h('div'); sent.appendChild(h('p', 'bc-an-sent ' + r.sentiment, T(r.sentiment === 'positive' ? 'sentPositive' : r.sentiment === 'negative' ? 'sentNegative' : 'sentNeutral')));
            if (r.sentimentNote) sent.appendChild(h('p', null, r.sentimentNote));
            card('sen', '🎭', T('anSentiment'), sent);
            const dur = h('div'); dur.appendChild(h('p', null, T('anTotal', { t: this.fmtDur(data.meta.totalSec) })));
            const maxS = Math.max.apply(null, data.meta.speakers.map(x => x.sec).concat([1]));
            data.meta.speakers.forEach(sp => {
                const row = h('div', 'bc-an-sp'); const bar = h('span', 'bc-poll-bar'); const f = h('i', 'c0'); f.style.width = Math.round(sp.sec * 100 / maxS) + '%'; bar.appendChild(f);
                row.append(h('span', 'bc-an-spn', sp.name), bar, h('span', 'bc-an-spt', this.fmtDur(sp.sec))); dur.appendChild(row);
            });
            dur.appendChild(h('p', 'bc-an-note', T('anEstimate')));
            card('dur', '⏱️', T('anDuration'), dur);
            box.appendChild(body);
            if (path) box.appendChild(h('div', 'bc-an-path', T('anSaved', { path })));
            const b = h('div', 'lite-modal-btns'); const ok = h('button', 'lite-btn primary', T('wbClose')); ok.onclick = () => ov._close(); b.appendChild(ok); box.appendChild(b);
        },
        saveAnalysis: function (r, data) {
            const s = this.s, now = Date.now();
            const entry = Object.assign({ id: this.newId(), ts: now, type: data.meta.type, peer: data.meta.peer, totalSec: data.meta.totalSec, speakers: data.meta.speakers }, r);
            const list = store.get(KEY_ANALYSES, []); list.unshift(entry);
            store.set(KEY_ANALYSES, list.slice(0, L_.ANALYSIS.keep));
            const pad = n => String(n).padStart(2, '0'), d = new Date(now);
            const who = ((s.profile && s.profile.name) || 'kullanici').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 20) || 'kullanici';
            const fname = `analiz_${who}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.txt`;
            const txt = [
                T('anFileTitle') + ' — ' + fmtWhen(now), '',
                '## ' + T('anSummary'), r.summary, '',
                '## ' + T('anTopics'), r.topics.map(x => '- ' + x).join('\n') || T('anNone'), '',
                '## ' + T('anDecisions'), r.decisions.map(x => '- ' + x).join('\n') || T('anNone'), '',
                '## ' + T('anActions'), r.actions.map(a => '- ' + (a.who ? a.who + ': ' : '') + a.task).join('\n') || T('anNone'), '',
                '## ' + T('anSentiment'), r.sentiment + (r.sentimentNote ? ' — ' + r.sentimentNote : ''), '',
                '## ' + T('anDuration'), T('anTotal', { t: this.fmtDur(data.meta.totalSec) }),
                data.meta.speakers.map(x => '- ' + x.name + ': ' + this.fmtDur(x.sec)).join('\n')
            ].join('\n');
            let path = null;
            try { path = this.saveTextToVfs('Analizler', fname, txt, (s.profile && s.profile.name) || 'Kullanıcı'); } catch (e) { path = null; }
            ui.toast(path ? T('anSaved', { path }) : T('anSavedLocal'));
            return path;
        },
        saveTextToVfs: function (folder, fname, text, userName) {
            if (typeof VirtualFS === 'undefined' || !VirtualFS.root) return null;
            if (typeof VirtualFS._canWrite === 'function' && !VirtualFS._canWrite()) return null;
            const safe = (typeof Security !== 'undefined' && Security.sanitizeName) ? Security.sanitizeName(userName) : userName;
            const parts = ['Kullanıcılar', (()=>{ let w = safe || 'Kullanıcı'; try { if (typeof VirtualFS.homeName === 'function' && (w === 'Berke' || (typeof SystemUsers !== 'undefined' && w === SystemUsers.getActiveUsername()))) w = VirtualFS.homeName(); } catch (e) {} return w; })(), folder];
            let node = VirtualFS.root;
            parts.forEach(p => {
                if (!node.children[p]) node.children[p] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
                node = node.children[p];
            });
            node.children[fname] = { type: 'file', content: text, size: VirtualFS.formatSize(text.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--' };
            VirtualFS.scheduleSave();
            return 'C:\\BerkeOS\\' + parts.join('\\') + '\\' + fname;
        },

        extrasClick: function (a, arg, id) {
            const s = this.s;
            switch (a) {
                case 'poll-open': this.openPollCreator(); return true;
                case 'poll-vote': if (s.poll) this.votePoll(s.poll.pollId, Number(arg)); return true;
                case 'poll-end': if (s.poll && s.poll.creatorId === s.myId) this.closePoll(s.poll.pollId, false); return true;
                case 'poll-dismiss': this.xel.pollDisplay.classList.add('bc-hidden'); return true;
                case 'meet-open': this.openMeetingCreator(); return true;
                case 'ppl-open': {
                    const rid = id;
                    if (!rid || !this.getRoom(rid)) return true;
                    ui.leave();
                    setTimeout(() => { if (BerkeChat.s && !BerkeChat.s.inChat) BerkeChat.reopenRoom(rid); }, 60);
                    return true;
                }
                case 'meet-panel': this.toggleMeetingsPanel(); return true;
                case 'meet-panel-close': this.toggleMeetingsPanel(false); return true;
                case 'meet-join': this.joinMeeting(id); return true;
                case 'meet-del': this.deleteMeeting(id); return true;
                case 'banner-close': this.xel.banner.textContent = ''; return true;
                case 'caption-toggle': this.toggleCaption(); return true;
                case 'analysis-open': this.analyzeConversation(); return true;
            }
            return false;
        }
    });

    const ui = B.ui;
    const _mount = ui.mount;
    ui.mount = function (win, body) {
        _mount.apply(this, arguments);
        const el = this.el, x = B.xel = {};
        const mk = (ic, a, key, tkey, hidden) => { const b = h('button', 'bc-icon-btn' + (hidden ? ' bc-hidden' : ''), ic, { title: T(tkey) }); b.dataset.bc = a; x[key] = b; return b; };
        el.tWb.after(mk('📊', 'poll-open', 'pollBtn', 'pollBtn'), mk('📅', 'meet-open', 'meetNewBtn', 'meetBtn'), mk('📇', 'meet-panel', 'meetBtn', 'meetPanel'), mk('🧠', 'analysis-open', 'anBtn', 'anBtn', true));
        const aside = h('aside', 'bc-side bc-meet', null, { id: 'meetingsPanel' });
        const hd = h('div', 'bc-side-h'); hd.append(h('span', null, '📇 ' + T('meetPanel')));
        const cl = h('button', 'bc-icon-btn', '✕', { style: 'width:24px;height:24px' }); cl.dataset.bc = 'meet-panel-close';
        const hb = h('span', null, null, { style: 'display:flex;gap:2px' }); hb.append(cl); hd.appendChild(hb);
        x.meetList = h('div', 'bc-hidden'); x.peopleList = h('div', 'bc-members bc-people-list'); aside.append(hd, x.peopleList, x.meetList);
        el.side.after(aside);
        x.pollDisplay = h('div', 'bc-poll bc-hidden', null, { id: 'pollDisplay' });
        el.msgs.parentNode.insertBefore(x.pollDisplay, el.msgs);
        x.banner = h('div', 'bc-meet-banner-wrap'); el.chat.querySelector('.bc-bars').appendChild(x.banner);
        x.capBtn = h('button', 'bc-call-btn', '💬', { title: T('capBtn') }); x.capBtn.dataset.bc = 'caption-toggle';
        el.callMute.before(x.capBtn);
        x.capLang = h('select', 'bc-cap-lang', null, { title: T('capLang') });
        [['tr-TR', 'TR'], ['en-US', 'EN'], ['de-DE', 'DE'], ['fr-FR', 'FR']].forEach(([v, t]) => x.capLang.appendChild(h('option', null, t, { value: v })));
        x.capLang.value = L_.appLangToCap(appLang());
        x.capLang.addEventListener('change', () => B.changeCaptionLang(x.capLang.value));
        el.callEnd.before(x.capLang);
        x.capOverlay = h('div', 'bc-caption', null, { id: 'captionOverlay', 'aria-live': 'polite' });
        el.call.appendChild(x.capOverlay);
    };
    const _onClick = ui.onClick;
    ui.onClick = function (e) {
        const t = e.target.closest && e.target.closest('[data-bc]');
        if (t && this.root && this.root.contains(t) && this.s && B.xel) {
            let handled = false;
            try { handled = B.extrasClick(t.dataset.bc, t.dataset.arg, t.dataset.id); } catch (err) { console.warn('BerkeChat extras click:', err && err.message); }
            if (handled) return;
        }
        return _onClick.apply(this, arguments);
    };
    const _openSide = ui.openSide;
    ui.openSide = function (open) {
        if (open !== false && this.root) this.root.classList.remove('meet-open');
        if (B.xel && B.xel.meetBtn && open !== false) B.xel.meetBtn.classList.remove('active');
        return _openSide.apply(this, arguments);
    };
    const _showChat = ui.showChat;
    ui.showChat = function () {
        const was = this.s && this.s.inChat;
        _showChat.apply(this, arguments);
        const s = this.s;
        if (s && s.inChat && !was && !s.meetT) {
            B.renderMeetings(); B.checkUpcomingMeetings();
            s.meetT = setInterval(() => { if (B.s === s) B.checkUpcomingMeetings(); }, 30000);
        }
    };
    const _showCall = ui.showCall;
    ui.showCall = function (mem, type, outgoing) {
        _showCall.apply(this, arguments);
        const s = this.s;
        if (s && !s.callInfo) s.callInfo = { start: Date.now(), type, peerId: s.call && s.call.peerId, peerName: (mem && mem.name) || '' };
        s.cap.announced = false;
    };
    const _leave = ui.leave;
    ui.leave = function () { _leave.apply(this, arguments); B.extrasReset(); };
})();
