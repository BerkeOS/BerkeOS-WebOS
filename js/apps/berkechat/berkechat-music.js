(function () {
    const B = BerkeChat, L_ = BerkeChatLogic, ui = B.ui;
    const LISTEN_OPS = ['start', 'play', 'pause', 'seek', 'stop'];
    const MAX_T = 86400;

    Object.assign(B.STR, {
        songBtn: ['Şarkı paylaş', 'Share song', 'Song teilen', 'Partager un titre'],
        songNow: ['🎵 Şimdi çalıyor', '🎵 Now playing', '🎵 Läuft gerade', '🎵 En cours de lecture'],
        songNone: ['Paylaşılacak şarkı yok. Önce Müzik uygulamasında bir şarkı seç.', 'No song to share. Pick a song in the Music app first.', 'Kein Song zum Teilen. Wähle zuerst einen Song in der Musik-App.', 'Aucun titre à partager. Choisis d\'abord un titre dans l\'app Musique.'],
        songBig: ['Şarkı çok büyük (en çok {mb} MB). Link olarak paylaşılabilen şarkılar sorunsuz gider.', 'Song is too large (max {mb} MB). Songs with a web link can always be shared.', 'Song ist zu groß (max. {mb} MB). Songs mit Weblink lassen sich immer teilen.', 'Titre trop volumineux ({mb} Mo max). Les titres avec lien web se partagent toujours.'],
        songBad: ['Bu şarkı biçimi paylaşılamıyor', 'This song format cannot be shared', 'Dieses Songformat kann nicht geteilt werden', 'Ce format ne peut pas être partagé'],
        songNoPeer: ['Paylaşmak için odada biri bağlı olmalı', 'Someone must be connected to share', 'Zum Teilen muss jemand verbunden sein', 'Quelqu\'un doit être connecté pour partager'],
        songPlay: ['Dinle', 'Listen', 'Anhören', 'Écouter'],
        songPause: ['Durdur', 'Pause', 'Pause', 'Pause'],
        songSave: ['Müziğime ekle', 'Add to my music', 'Zu meiner Musik', 'Ajouter à ma musique'],
        songSaved: ['Müzik listene eklendi', 'Added to your music', 'Zu deiner Musik hinzugefügt', 'Ajouté à ta musique'],
        songListen: ['Birlikte dinle', 'Listen together', 'Gemeinsam hören', 'Écouter ensemble'],
        songLink: ['Bağlantı', 'Link', 'Link', 'Lien'],
        listenOn: ['Birlikte dinleniyor', 'Listening together', 'Gemeinsames Hören', 'Écoute à plusieurs'],
        listenBy: ['🎧 {name} birlikte dinlemeyi başlattı: {title}', '🎧 {name} started listening together: {title}', '🎧 {name} hat gemeinsames Hören gestartet: {title}', '🎧 {name} a lancé l\'écoute commune : {title}'],
        listenEnd: ['🎧 Birlikte dinleme bitti', '🎧 Listening together ended', '🎧 Gemeinsames Hören beendet', '🎧 Écoute commune terminée'],
        listenTap: ['Sesi başlatmak için ▶ düğmesine dokun', 'Tap ▶ to start the sound', 'Tippe auf ▶, um den Ton zu starten', 'Touche ▶ pour lancer le son'],
        listenFail: ['Şarkı çalınamadı', 'Could not play the song', 'Song konnte nicht abgespielt werden', 'Lecture impossible'],
        listenStop: ['Dinlemeyi bitir', 'Stop listening', 'Hören beenden', 'Arrêter l\'écoute']
    });

    const h = (tag, cls, text, attrs) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        if (attrs) Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
        return n;
    };
    const clampT = (t) => { t = Number(t); return isFinite(t) ? Math.min(MAX_T, Math.max(0, t)) : 0; };
    const mbLimit = () => Math.floor(L_.LIMITS.voiceB64 * 3 / 4 / 1048576 * 10) / 10;

    B.currentSong = function () {
        let tr = null;
        try { if (typeof window.musicCurrentTrack === 'function') tr = window.musicCurrentTrack(); } catch (e) {}
        let amp = null;
        try {
            const w = window.Webamp;
            const it = w && Array.isArray(w.list) ? w.list[w.idx] : null;
            if (it && typeof it.url === 'string') amp = { name: it.name, content: it.url, playing: !!(w.audio && !w.audio.paused) };
        } catch (e) {}
        if (amp && amp.playing) return amp;
        if (tr && tr.playing) return tr;
        return tr || amp;
    };

    B.songSource = function (m) { return m.dataUrl || m.url || ''; };

    B.shareSong = function () {
        const s = this.s;
        if (!s || !s.inChat) return false;
        if (!Object.keys(s.conns).some(id => s.conns[id] && s.conns[id].open)) { ui.toast(this.tx('songNoPeer')); return false; }
        const tr = this.currentSong();
        if (!tr || typeof tr.content !== 'string' || !tr.content) { ui.toast(this.tx('songNone')); return false; }
        const title = L_.cleanSongTitle(String(tr.name || '').replace(/\.[^.]+$/, '')) || '🎵';
        const msg = { type: 'song', id: this.newId(), title };
        if (tr.content.indexOf('data:') === 0) {
            if (!L_.songMime(tr.content)) { ui.toast(this.tx('songBad')); return false; }
            const url = L_.safeSongUrl(tr.content);
            if (!url) { ui.toast(this.tx('songBig', { mb: mbLimit() })); return false; }
            msg.dataUrl = url;
        } else {
            const url = L_.safeHttpsUrl(tr.content);
            if (!url) { ui.toast(this.tx('songBad')); return false; }
            msg.url = url;
        }
        this.addMessage({
            id: msg.id, from: 'me', mine: true, kind: 'song', title, dataUrl: msg.dataUrl || '', url: msg.url || '',
            name: s.profile.name, avatar: s.profile.avatar, time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent'
        });
        this.broadcast(msg);
        return true;
    };

    B.onSongMsg = function (conn, d) {
        const s = this.s, pid = conn.peer, mem = s.members[pid] || {};
        if (!L_.isValidId(d.id) || this.findMsg(d.id)) return;
        const title = L_.cleanSongTitle(d.title) || '🎵';
        const dataUrl = d.dataUrl ? L_.safeSongUrl(d.dataUrl) : null;
        const url = (!d.dataUrl && d.url) ? L_.safeHttpsUrl(d.url) : null;
        if (!dataUrl && !url) return;
        const m = this.addMessage({
            id: d.id, from: pid, mine: false, kind: 'song', title, dataUrl: dataUrl || '', url: url || '',
            name: mem.name || this.tx('unknown'), avatar: mem.avatar || '👤', time: this.timeNow(), ts: Date.now(), reactions: {}
        });
        if (!m) return;
        this.sendTo(conn, { type: 'read', msgId: d.id });
        ui.ding();
        if (ui.isBackground() && typeof LiteUI !== 'undefined') LiteUI.notify('🎵 ' + m.name, title, '🎵', true);
    };

    B.songCard = function (m) {
        const box = h('div', 'bc-song');
        box.dataset.id = m.id;
        const ic = h('div', 'bc-song-ic', '🎵');
        const info = h('div', 'bc-song-info');
        info.append(h('div', 'bc-song-t', m.title), h('div', 'bc-song-s', this.tx('songNow')));
        const btns = h('div', 'bc-song-btns');
        const play = h('button', 'lite-btn small primary', '▶ ' + this.tx('songPlay'), { type: 'button' });
        play.dataset.bc = 'song-play'; play.dataset.id = m.id;
        const lis = h('button', 'lite-btn small', '🎧 ' + this.tx('songListen'), { type: 'button' });
        lis.dataset.bc = 'song-listen'; lis.dataset.id = m.id;
        btns.append(play, lis);
        if (m.dataUrl && !m.mine) {
            const sv = h('button', 'lite-btn small', '➕ ' + this.tx('songSave'), { type: 'button' });
            sv.dataset.bc = 'song-save'; sv.dataset.id = m.id;
            btns.appendChild(sv);
        }
        box.append(ic, info, btns);
        return box;
    };

    B.songPreview = function (id, btn) {
        const m = this.findMsg(id);
        if (!m || m.kind !== 'song') return;
        const src = this.songSource(m);
        if (!src) return;
        let a = ui.audios[id];
        if (!a) {
            a = new Audio(src);
            ui.audios[id] = a;
            a.addEventListener('ended', () => { btn.textContent = '▶ ' + this.tx('songPlay'); });
        }
        if (a.paused) {
            Object.keys(ui.audios).forEach(k => { if (k !== id) { try { ui.audios[k].pause(); } catch (e) {} } });
            a.play().then(() => { btn.textContent = '⏸ ' + this.tx('songPause'); }).catch(() => ui.toast(this.tx('listenFail')));
        } else {
            a.pause();
            btn.textContent = '▶ ' + this.tx('songPlay');
        }
    };

    B.songSave = function (id) {
        const m = this.findMsg(id);
        if (!m || m.kind !== 'song' || !m.dataUrl) return;
        const mime = L_.songMime(m.dataUrl);
        if (!mime || typeof window.musicAddTrack !== 'function') return ui.toast(this.tx('songBad'));
        const base = (m.title || 'song').replace(/[\\/:*?"<>|]/g, '_').slice(0, 50) || 'song';
        window.musicAddTrack(base + '.' + L_.SONG_EXT[mime], [], m.dataUrl, false);
        ui.toast(this.tx('songSaved'));
    };

    B.listenBuildBar = function () {
        const tray = ui.root && ui.root.querySelector('.bc-tray');
        if (!tray || tray.querySelector('.bc-listen')) return;
        const bar = h('div', 'bc-listen bc-hidden');
        const ic = h('span', 'bc-listen-ic', '🎧');
        const info = h('div', 'bc-listen-info');
        const ti = h('div', 'bc-listen-t'), st = h('div', 'bc-listen-s');
        info.append(ti, st);
        const tog = h('button', 'bc-icon-btn', '▶', { type: 'button' });
        tog.dataset.bc = 'listen-toggle';
        const rng = h('input', 'bc-listen-rng', null, { type: 'range', min: '0', max: '1000', value: '0' });
        const stop = h('button', 'bc-icon-btn', '✕', { type: 'button', title: this.tx('listenStop') });
        stop.dataset.bc = 'listen-stop';
        bar.append(ic, info, tog, rng, stop);
        tray.insertBefore(bar, tray.firstChild);
        rng.addEventListener('change', () => {
            const l = this.s && this.s.listen;
            if (!l || !l.audio || !l.audio.duration) return;
            const t = l.audio.duration * Number(rng.value) / 1000;
            l.audio.currentTime = t;
            this.broadcast({ type: 'listen', op: 'seek', msgId: l.id, t });
        });
        this.lx = { bar, title: ti, status: st, toggle: tog, range: rng };
    };

    B.listenRefresh = function () {
        const l = this.s && this.s.listen, x = this.lx;
        if (!x) return;
        if (!l) { x.bar.classList.add('bc-hidden'); return; }
        x.bar.classList.remove('bc-hidden');
        x.title.textContent = l.title;
        x.status.textContent = this.tx('listenOn') + ' · ' + this.fmtDur(l.audio.currentTime || 0);
        x.toggle.textContent = l.audio.paused ? '▶' : '⏸';
        if (l.audio.duration && document.activeElement !== x.range) x.range.value = String(Math.round(l.audio.currentTime / l.audio.duration * 1000));
    };

    B.listenStart = function (m, t, fromRemote, by) {
        const s = this.s;
        if (!s || !m || m.kind !== 'song') return;
        const src = this.songSource(m);
        if (!src) return;
        this.listenStop(true);
        const audio = new Audio(src);
        const l = { id: m.id, title: m.title, audio, tick: null };
        s.listen = l;
        audio.addEventListener('ended', () => {
            if (this.s && this.s.listen === l) this.listenRefresh();
        });
        audio.addEventListener('loadedmetadata', () => { if (t) { try { audio.currentTime = clampT(t); } catch (e) {} } });
        l.tick = setInterval(() => { if (this.s && this.s.listen === l) this.listenRefresh(); }, 500);
        this.listenBuildBar();
        audio.play().catch(() => ui.toast(this.tx('listenTap')));
        if (!fromRemote) this.broadcast({ type: 'listen', op: 'start', msgId: m.id, t: 0 });
        else this.addSys(this.tx('listenBy', { name: by || this.tx('unknown'), title: m.title }));
        this.listenRefresh();
    };

    B.listenStop = function (silent, fromRemote) {
        const s = this.s;
        const l = s && s.listen;
        if (!l) return;
        clearInterval(l.tick);
        try { l.audio.pause(); } catch (e) {}
        s.listen = null;
        if (!silent) {
            if (!fromRemote) this.broadcast({ type: 'listen', op: 'stop', msgId: l.id });
            this.addSys(this.tx('listenEnd'));
        }
        this.listenRefresh();
    };

    B.listenToggle = function () {
        const l = this.s && this.s.listen;
        if (!l) return;
        if (l.audio.paused) {
            l.audio.play().catch(() => ui.toast(this.tx('listenFail')));
            this.broadcast({ type: 'listen', op: 'play', msgId: l.id, t: l.audio.currentTime });
        } else {
            l.audio.pause();
            this.broadcast({ type: 'listen', op: 'pause', msgId: l.id, t: l.audio.currentTime });
        }
        setTimeout(() => this.listenRefresh(), 30);
    };

    B.onListen = function (conn, d) {
        const s = this.s, pid = conn.peer;
        if (!s || !s.inChat || LISTEN_OPS.indexOf(d.op) < 0 || !L_.isValidId(d.msgId)) return;
        const mem = s.members[pid] || {};
        const t = clampT(d.t);
        const l = s.listen;
        if (d.op === 'start') {
            const m = this.findMsg(d.msgId);
            if (m && m.kind === 'song') this.listenStart(m, t, true, mem.name);
            return;
        }
        if (!l || l.id !== d.msgId) return;
        if (d.op === 'stop') { this.listenStop(false, true); return; }
        if (d.op === 'seek') { try { l.audio.currentTime = t; } catch (e) {} }
        else if (d.op === 'pause') { l.audio.pause(); if (Math.abs(l.audio.currentTime - t) > 1.5) { try { l.audio.currentTime = t; } catch (e) {} } }
        else if (d.op === 'play') {
            if (Math.abs(l.audio.currentTime - t) > 1.5) { try { l.audio.currentTime = t; } catch (e) {} }
            l.audio.play().catch(() => ui.toast(this.tx('listenTap')));
        }
        setTimeout(() => this.listenRefresh(), 30);
    };

    const _onData = B.onData;
    B.onData = function (conn, d) {
        const s = this.s;
        if (s && d && typeof d === 'object' && s.conns[conn.peer] === conn) {
            if (d.type === 'song') return this.onSongMsg(conn, d);
            if (d.type === 'listen') return this.onListen(conn, d);
        }
        return _onData.apply(this, arguments);
    };

    const _onClick = ui.onClick;
    ui.onClick = function (e) {
        const r = _onClick.apply(this, arguments);
        const t = e.target.closest && e.target.closest('[data-bc]');
        if (!t || !this.root || !this.root.contains(t)) return r;
        const a = t.dataset.bc, id = t.dataset.id;
        if (a === 'song-share') B.shareSong();
        else if (a === 'song-play') B.songPreview(id, t);
        else if (a === 'song-save') B.songSave(id);
        else if (a === 'song-listen') { const m = B.findMsg(id); if (m) B.listenStart(m, 0, false); }
        else if (a === 'listen-toggle') B.listenToggle();
        else if (a === 'listen-stop') B.listenStop(false);
        return r;
    };

    const _showChat = ui.showChat;
    ui.showChat = function () {
        const was = this.s && this.s.inChat;
        _showChat.apply(this, arguments);
        if (was || !this.root || !this.s || !this.s.inChat) return;
        const comp = this.root.querySelector('.bc-compose');
        if (comp && !comp.querySelector('[data-bc="song-share"]')) {
            const b = h('button', 'bc-icon-btn', '🎵', { type: 'button', title: B.tx('songBtn') });
            b.dataset.bc = 'song-share';
            const att = comp.querySelector('[data-bc="attach"]');
            comp.insertBefore(b, att ? att.nextSibling : comp.firstChild);
        }
        B.listenBuildBar();
    };

    const _leave = ui.leave;
    ui.leave = function () {
        B.listenStop(true);
        if (B.lx) B.lx.bar.classList.add('bc-hidden');
        return _leave.apply(this, arguments);
    };

    const _shutdown = B.shutdown;
    B.shutdown = function () {
        B.listenStop(true);
        return _shutdown.apply(this, arguments);
    };
})();
