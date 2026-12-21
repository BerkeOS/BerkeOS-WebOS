BerkeChat.EMOJIS = ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩',
    '😘','😋','😛','😜','🤪','🤑','🤗','🤭','🤔','🤐','😐','😑','😶','😏','😒','🙄',
    '😬','😌','😔','😪','😴','😷','🤒','🤕','🤢','🥵','🥶','🥴','😵','🤯','🤠','🥳',
    '😎','🤓','🧐','😕','😟','🙁','😮','😲','😳','🥺','😨','😰','😢','😭','😱','😖',
    '😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','💀','💩','🤡','👻','👽','🤖',
    '❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💕','💞','💓','💗','💖','💯','💥',
    '👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','✋','👋','🤝','🙏',
    '💪','🧠','👀','🔥','⭐','🌟','✨','⚡','🎉','🎊','🎈','🎁','🏆','🥇','🎯','🚀'];

BerkeChat.ui = {
    root: null, win: null, el: {}, nodes: {}, audios: {}, ro: null, ac: null,
    toastT: null, menu: null, search: { matches: [], idx: -1 }, pressT: null, narrow: null,

    get B() { return BerkeChat; },
    get s() { return BerkeChat.s; },
    tx: function(k, v) { return BerkeChat.tx(k, v); },

    mount: function(win, body) {
        this.win = win; this.nodes = {}; this.audios = {}; this.narrow = null; this.menu = null;
        try {
            if (!localStorage.getItem('berkeos_win_' + BerkeChat.APP_ID)) {
                win.style.width = Math.min(880, window.innerWidth - 40) + 'px';
                win.style.height = Math.min(600, window.innerHeight - 120) + 'px';
            }
        } catch (e) {}
        body.innerHTML = `
        <div class="bc-app" data-el="root">
          <div class="bc-setup" data-el="setup"></div>
          <div class="bc-chat bc-hidden" data-el="chat">
            <div class="bc-top">
              <div class="bc-top-av" data-el="topAv">💬</div>
              <div class="bc-top-info"><div class="bc-top-name" data-el="topName"></div><div class="bc-top-status" data-el="topStatus"></div></div>
              <div class="bc-top-btns">
                <button class="bc-icon-btn" data-bc="call" data-arg="voice" data-el="tVoice">📞</button>
                <button class="bc-icon-btn" data-bc="call" data-arg="video" data-el="tVideo">📹</button>
                <button class="bc-icon-btn" data-bc="call" data-arg="screen" data-el="tScreen">🖥️</button>
                <button class="bc-icon-btn" data-bc="wb-open" data-el="tWb">🎨</button>
                <button class="bc-icon-btn" data-bc="search" data-el="tSearch">🔍</button>
                <button class="bc-icon-btn" data-bc="side" data-el="tSide">👥<span class="bc-badge" data-el="badge">1</span></button>
                <button class="bc-icon-btn" data-bc="rename-room" data-el="tRename">✏️</button>
                <button class="bc-icon-btn bc-hidden" data-bc="toggle-lock" data-el="tLock">🔓</button>
                <button class="bc-icon-btn" data-bc="clear-history" data-el="tClear">🧹</button>
                <button class="bc-icon-btn" data-bc="leave" data-el="tLeave">🚪</button>
              </div>
            </div>
            <div class="bc-bars">
              <div class="bc-search bc-hidden" data-el="searchBar">
                <input class="lite-input" data-el="searchInput" autocomplete="off">
                <span class="bc-search-info" data-el="searchInfo"></span>
                <button class="bc-icon-btn" data-bc="search-prev">↑</button><button class="bc-icon-btn" data-bc="search-next">↓</button><button class="bc-icon-btn" data-bc="search-close">✕</button>
              </div>
              <div class="bc-pinned bc-hidden" data-el="pinned"><span>📌</span><span class="bc-pin-text" data-el="pinnedText"></span><button class="bc-icon-btn" data-bc="unpin" style="width:24px;height:24px">✕</button></div>
            </div>
            <div class="bc-main">
              <div class="bc-thread">
                <div class="bc-msgs" data-el="msgs"></div>
                <button class="bc-goend" data-el="goend">⌄</button>
                <div class="bc-typing" data-el="typing"></div>
                <div class="bc-tray">
                  <div class="bc-imgprev bc-hidden" data-el="imgPrev"><img data-el="imgPrevImg" alt=""><button class="bc-icon-btn" data-bc="img-cancel">✕</button></div>
                  <div class="bc-editbar bc-hidden" data-el="editBar"><div class="grow"><b data-el="editLbl"></b><div class="bc-edit-prev" data-el="editPrev"></div></div><button class="bc-icon-btn" data-bc="edit-cancel">✕</button></div>
                  <div class="bc-recbar bc-hidden" data-el="recBar"><span class="bc-rec-dot"></span><span class="grow"><span data-el="recLbl"></span> <span data-el="recTime">0:00</span></span><button class="lite-btn small" data-bc="rec-cancel" data-el="recCancel"></button><button class="lite-btn small primary" data-bc="rec-send" data-el="recSend"></button></div>
                  <div class="bc-aihint bc-hidden" data-el="aiHint" data-bc="ai-suggest"></div>
                </div>
                <div class="bc-compose">
                  <button class="bc-icon-btn" data-bc="emoji">😀</button>
                  <button class="bc-icon-btn" data-bc="attach">📎</button>
                  <input class="lite-input bc-input" data-el="input" autocomplete="off" maxlength="${BerkeChatLogic.LIMITS.text}">
                  <button class="lite-btn primary bc-send bc-hidden" data-bc="send" data-el="sendBtn">➤</button>
                  <button class="bc-icon-btn bc-mic" data-bc="mic" data-el="micBtn">🎤</button>
                </div>
                <div class="bc-emoji bc-hidden" data-el="emojiPanel"></div>
              </div>
              <aside class="bc-side" data-el="side">
                <div class="bc-side-h"><span data-el="sideTitle"></span><button class="bc-icon-btn" data-bc="side-close" style="width:24px;height:24px">✕</button></div>
                <div class="bc-members" data-el="members"></div>
                <div class="bc-side-foot bc-hidden" data-el="sideFoot"><div class="bc-lbl" style="margin-top:0" data-el="sideCodeLbl"></div><div class="bc-codebox" data-el="sideCode"></div><button class="lite-btn small" style="margin-top:8px;width:100%" data-bc="copy-code" data-el="sideCopy"></button></div>
              </aside>
            </div>
            <div class="bc-call bc-hidden" data-el="call">
              <video class="bc-remote" data-el="remoteVideo" autoplay playsinline></video>
              <video class="bc-local" data-el="localVideo" autoplay playsinline muted></video>
              <div class="bc-call-av" data-el="callAv"></div><div class="bc-call-name" data-el="callName"></div><div class="bc-call-status" data-el="callStatus"></div>
              <div class="bc-call-btns">
                <button class="bc-call-btn" data-bc="mute" data-el="callMute">🎤</button>
                <button class="bc-call-btn bc-call-vbtn" data-bc="cam" data-el="callCam">📹</button>
                <button class="bc-call-btn bc-call-sbtn" data-bc="screen-toggle" data-el="callScreen" id="vScreenBtn">🖥️</button>
                <button class="bc-call-btn" data-bc="rec-call" data-el="callRec" id="recCallBtn">⏺️</button>
                <button class="bc-call-btn end" data-bc="end-call" data-el="callEnd">📵</button>
              </div>
            </div>
            <div class="bc-lightbox bc-hidden" data-el="lightbox" data-bc="lightbox-close"><img data-el="lightboxImg" alt=""></div>
          </div>
          <div class="bc-toast" data-el="toast"></div>
          <input type="file" hidden data-el="file" accept="image/png,image/jpeg,image/gif,image/webp">
        </div>`;
        this.root = body.querySelector('[data-el="root"]');
        this.el = {};
        this.root.querySelectorAll('[data-el]').forEach(n => { this.el[n.dataset.el] = n; });
        if (this.el.msgs && this.el.goend) {
            const ms = this.el.msgs, ge = this.el.goend;
            ms.addEventListener('scroll', () => ge.classList.toggle('show', ms.scrollHeight - ms.scrollTop - ms.clientHeight > 220));
            ge.addEventListener('click', () => { ms.scrollTop = ms.scrollHeight; });
        }
        this.el.root = this.root;

        const T = (k) => this.tx(k);
        this.el.tVoice.title = T('voiceCall'); this.el.tVideo.title = T('videoCall'); this.el.tScreen.title = T('shareScreen'); this.el.tWb.title = T('wbOpen'); this.el.tSearch.title = T('search');
        this.el.tSide.title = T('members'); this.el.tClear.title = T('clearHistory'); this.el.tLeave.title = T('leave');
        this.el.tRename.title = T('roomRename'); this.el.tLock.title = T('lockRoom');
        this.el.searchInput.placeholder = T('searchPh');
        this.el.input.placeholder = T('msgPh');
        this.el.editLbl.textContent = '✏️ ' + T('editing');
        this.el.recLbl.textContent = T('recording');
        this.el.recCancel.textContent = T('cancel'); this.el.recSend.textContent = T('send');
        this.el.sideCodeLbl.textContent = T('roomCode'); this.el.sideCopy.textContent = '📋 ' + T('copyCode');
        this.el.callMute.title = T('mute'); this.el.callCam.title = T('camera'); this.el.callScreen.title = T('pauseScreen'); this.el.callRec.title = T('callRec'); this.el.callEnd.title = T('endCall');
        this.el.sendBtn.title = T('send');
        BerkeChat.EMOJIS.forEach(e => { const sp = document.createElement('span'); sp.textContent = e; sp.dataset.bc = 'emoji-add'; sp.dataset.arg = e; this.el.emojiPanel.appendChild(sp); });

        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('contextmenu', (e) => {
            const row = e.target.closest('.bc-msg'); if (!row || !row.dataset.id) return;
            e.preventDefault(); this.openMenu(row.dataset.id, e.clientX, e.clientY);
        });
        this.root.addEventListener('dblclick', (e) => {
            const row = e.target.closest('.bc-msg'); if (!row || !row.dataset.id || e.target.closest('button,.bc-react,.bc-img,.bc-play')) return;
            this.openMenu(row.dataset.id, e.clientX, e.clientY);
        });
        this.root.addEventListener('touchstart', (e) => {
            const row = e.target.closest('.bc-msg'); if (!row || !row.dataset.id) return;
            const t = e.touches[0]; clearTimeout(this.pressT);
            this.pressT = setTimeout(() => this.openMenu(row.dataset.id, t.clientX, t.clientY), 600);
        }, { passive: true });
        ['touchend', 'touchmove', 'touchcancel'].forEach(ev => this.root.addEventListener(ev, () => clearTimeout(this.pressT), { passive: true }));
        this.el.input.addEventListener('input', () => this.onInput());
        this.el.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.doSend(); } else if (e.key === 'Escape' && BerkeChat.s.editingId) this.cancelEdit(); });
        this.el.searchInput.addEventListener('input', () => this.doSearch());
        this.el.searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.searchStep(e.shiftKey ? -1 : 1); else if (e.key === 'Escape') this.closeSearch(); });
        this.el.file.addEventListener('change', (e) => { BerkeChat.pickImageFile(e.target.files[0]); e.target.value = ''; });
        this.el.msgs.addEventListener('dragover', (e) => e.preventDefault());
        this.el.msgs.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) BerkeChat.pickImageFile(f); });
        if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.onResize()); this.ro.observe(this.root); }
        this.onResize();
        this.renderSetup();
    },
    unmount: function() {
        if (this.ro) { try { this.ro.disconnect(); } catch (e) {} this.ro = null; }
        Object.keys(this.audios).forEach(id => { try { this.audios[id].pause(); } catch (e) {} });
        clearTimeout(this.toastT); clearTimeout(this.pressT);
        if (this.ac) { try { this.ac.close(); } catch (e) {} this.ac = null; }
        this.root = null; this.win = null; this.el = {}; this.nodes = {}; this.audios = {}; this.menu = null;
    },
    onResize: function() {
        if (!this.root) return;
        const narrow = this.root.clientWidth < 620;
        if (narrow !== this.narrow) {
            this.narrow = narrow;
            this.root.classList.toggle('bc-narrow', narrow);
            this.openSide(!narrow);
        }
    },
    openSide: function(open) {
        if (!this.root) return;
        const on = (open === undefined) ? !this.root.classList.contains('side-open') : !!open;
        this.root.classList.toggle('side-open', on);
        this.el.tSide && this.el.tSide.classList.toggle('active', on);
    },
    isBackground: function() {
        const w = this.win;
        return !w || document.hidden || w.classList.contains('minimized') || !w.classList.contains('active');
    },
    toast: function(text) {
        if (!this.el.toast) return;
        this.el.toast.textContent = text; this.el.toast.classList.add('show');
        clearTimeout(this.toastT); this.toastT = setTimeout(() => { if (this.el.toast) this.el.toast.classList.remove('show'); }, 2600);
    },
    ding: function() {
        try {
            if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)();
            const ctx = this.ac; if (ctx.state === 'suspended') ctx.resume();
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination); o.frequency.value = 820;
            g.gain.setValueAtTime(0.1, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
            o.start(); o.stop(ctx.currentTime + 0.18);
        } catch (e) {}
    },

    renderSetup: function() {
        const s = this.s, B = BerkeChat, T = (k) => this.tx(k), el = this.el.setup;
        if (!el) return;
        if (s.inChat) { this.el.setup.classList.add('bc-hidden'); this.el.chat.classList.remove('bc-hidden'); return; }
        this.el.chat.classList.add('bc-hidden'); el.classList.remove('bc-hidden');
        const head = `<div class="bc-logo">💬</div><h1>BerkeChat</h1><div class="bc-sub"></div>`;
        let html = '';
        if (s.step === 'name') {
            html = head + `<label class="bc-lbl"></label><input class="lite-input" data-el="nameInput" maxlength="${BerkeChatLogic.LIMITS.name}" autocomplete="off">
                <label class="bc-lbl" data-k="pickAvatar"></label><div class="bc-avs" data-el="avGrid"></div>
                <div class="bc-av-up"><button class="lite-btn small" data-bc="av-upload" data-el="avUp"></button><button class="lite-btn small" data-bc="av-remove" data-el="avRm"></button></div>
                <button class="lite-btn primary wide" data-bc="name-next"></button><div class="bc-info"></div>`;
        } else if (s.step === 'choice') {
            html = head + `<button class="lite-btn primary wide" data-bc="create"></button><button class="lite-btn wide" data-bc="show-join"></button><button class="lite-btn small wide" data-bc="edit-profile"></button><div class="bc-info"></div><div class="bc-rooms-wrap" data-el="roomsWrap"></div>`;
        } else if (s.step === 'host') {
            html = head + `<label class="bc-lbl"></label><div class="bc-codebox" data-el="hostCode"></div>
                <button class="lite-btn primary wide" data-bc="copy-code"></button><button class="lite-btn wide" data-bc="start-host"></button>
                <button class="lite-btn wide" data-bc="to-choice"></button><div class="bc-info"></div>`;
        } else {
            html = head + `<label class="bc-lbl"></label><input class="lite-input" data-el="codeInput" autocomplete="off" spellcheck="false">
                <button class="lite-btn primary wide" data-bc="join"></button><button class="lite-btn wide" data-bc="to-choice"></button>`;
        }
        el.innerHTML = `<div class="bc-card">${html}</div>`;
        const card = el.firstChild, sub = card.querySelector('.bc-sub'); sub.textContent = T('subtitle');
        const lbls = card.querySelectorAll('.bc-lbl'), info = card.querySelector('.bc-info');
        const setBtn = (act, key, icon) => { const b = card.querySelector('[data-bc="' + act + '"]'); if (b) b.textContent = (icon ? icon + ' ' : '') + T(key); };
        if (s.step === 'name') {
            lbls[0].textContent = T('yourName'); lbls[1].textContent = T('pickAvatar'); info.textContent = T('turnInfo'); setBtn('name-next', 'continue', '');
            const ni = card.querySelector('[data-el="nameInput"]'); ni.placeholder = T('namePh'); ni.value = s.profile.name;
            ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.nameNext(); });
            this.el.avGrid = card.querySelector('[data-el="avGrid"]');
            this.el.avUp = card.querySelector('[data-el="avUp"]'); this.el.avRm = card.querySelector('[data-el="avRm"]');
            this.el.avUp.textContent = T('avUpload'); this.el.avRm.textContent = '✕ ' + T('avRemove');
            this.renderAvGrid();
            setTimeout(() => ni.focus(), 30);
        } else if (s.step === 'choice') {
            info.textContent = T('createHint'); setBtn('create', 'createRoom', '🏠'); setBtn('show-join', 'joinRoom', '🚪'); setBtn('edit-profile', 'editProfile', '✏️');
            this.renderRoomList(card.querySelector('[data-el="roomsWrap"]'));
        } else if (s.step === 'host') {
            lbls[0].textContent = T('roomCode'); info.textContent = T('hostHint');
            setBtn('copy-code', 'copyCode', '📋'); setBtn('start-host', 'startChat', '💬'); setBtn('to-choice', 'back', '←');
            this.el.hostCode = card.querySelector('[data-el="hostCode"]');
            this.el.hostCode.textContent = s.myId || T('loading');
        } else {
            lbls[0].textContent = T('codeLabel'); setBtn('join', 'connect', ''); setBtn('to-choice', 'back', '←');
            const ci = card.querySelector('[data-el="codeInput"]'); ci.placeholder = T('codePh');
            ci.addEventListener('keydown', (e) => { if (e.key === 'Enter') BerkeChat.joinRoom(ci.value); });
            setTimeout(() => ci.focus(), 30);
        }
    },
    renderAvGrid: function() {
        const s = this.s, grid = this.el.avGrid; if (!s || !grid) return;
        grid.innerHTML = '';
        const mk = (val, arg) => {
            const sp = document.createElement('span'); sp.dataset.bc = 'avatar'; sp.dataset.arg = arg;
            if (val === s.profile.avatar) sp.className = 'sel';
            BerkeChat.setAv(sp, val); return sp;
        };
        if (s.profile.custom) grid.appendChild(mk(s.profile.custom, '__custom'));
        BerkeChatLogic.AVATARS.forEach(a => grid.appendChild(mk(a, a)));
        if (this.el.avRm) this.el.avRm.classList.toggle('bc-hidden', !s.profile.custom);
    },
    renderRoomList: function(wrap) {
        if (!wrap) return;
        const B = BerkeChat, rooms = B.loadRooms(); wrap.innerHTML = '';
        if (!rooms.length) return;
        const h = document.createElement('div'); h.className = 'bc-lbl'; h.textContent = '🗂️ ' + this.tx('savedRooms'); wrap.appendChild(h);
        const list = document.createElement('div'); list.className = 'bc-rooms'; wrap.appendChild(list);
        rooms.forEach(r => {
            const row = document.createElement('div'); row.className = 'bc-room';
            const info = document.createElement('div'); info.className = 'bc-room-info';
            const t = document.createElement('div'); t.className = 'bc-room-t'; t.textContent = (r.host ? '👑 ' : '') + (r.title || B.defaultTitle(r.created || Date.now()));
            const m = document.createElement('div'); m.className = 'bc-room-m';
            let d = ''; try { d = new Date(r.updated || r.created).toLocaleDateString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR'); } catch (e) {}
            m.textContent = this.tx('roomMeta', { n: r.msgs.length, date: d });
            info.append(t, m); row.appendChild(info);
            const add = (txt, bc, title, cls) => { const b = document.createElement('button'); b.className = cls || 'bc-icon-btn'; b.textContent = txt; b.title = title || txt; b.dataset.bc = bc; b.dataset.id = r.id; row.appendChild(b); };
            if (r.code) add(this.tx('roomEnter'), 'room-enter', this.tx('roomEnter'), 'lite-btn small primary');
            add('📖', 'room-offline', this.tx('roomOffline'));
            add('✏️', 'room-rename', this.tx('roomRename'));
            add('🗑️', 'room-delete', this.tx('roomDelete'));
            list.appendChild(row);
        });
    },
    renameRoomDialog: function(id, inChat) {
        const B = BerkeChat, r = id ? B.getRoom(id) : null; if (!r) return;
        const s = this.s;
        LiteUI.ask({ title: this.tx('roomRenameTitle'), input: r.title || B.defaultTitle(r.created || Date.now()), placeholder: this.tx('roomNamePh') }).then(val => {
            if (val === null || B.s !== s) return;
            const title = BerkeChatLogic.cleanRoomTitle(val) || B.defaultTitle(r.created || Date.now());
            B.patchRoom(id, { title });
            this.toast('✅ ' + this.tx('roomRenamed'));
            if (inChat) this.refreshRoomTitle(); else this.renderSetup();
        });
    },
    refreshRoomTitle: function() {
        const s = this.s, B = BerkeChat; if (!s || !this.el.topName) return;
        const r = s.roomId ? B.getRoom(s.roomId) : null;
        this.el.topName.textContent = (r && r.title) || this.tx('groupChat');
    },
    updateLockBtn: function() {
        const s = this.s, b = this.el.tLock; if (!s || !b) return;
        b.classList.toggle('bc-hidden', !(s.isHost && !s.offline));
        b.textContent = s.locked ? '🔒' : '🔓';
        b.title = this.tx(s.locked ? 'unlockRoom' : 'lockRoom');
        b.classList.toggle('active', !!s.locked);
    },
    setHostCode: function(id) { if (this.el.hostCode && this.s.step === 'host') this.el.hostCode.textContent = id; },
    nameNext: function() {
        const s = this.s, ni = this.el.setup.querySelector('[data-el="nameInput"]');
        const name = BerkeChatLogic.cleanName(ni ? ni.value : s.profile.name);
        if (!name) return this.toast(this.tx('enterName'));
        s.profile.name = name; BerkeChat.saveProfile();
        s.step = 'choice'; this.renderSetup();
    },

    showChat: function() {
        const s = this.s, B = BerkeChat;
        if (!this.root || s.inChat) return;
        s.inChat = true;
        B.ensureRoom();
        const pre = [], hist = B.loadHistory();
        if (hist.length) { pre.push.apply(pre, hist); pre.push({ id: B.newId(), from: 'sys', kind: 'sys', divider: true, text: this.tx('prevSession') }); }
        pre.push({ id: B.newId(), from: 'sys', kind: 'sys', text: this.tx('welcome') });
        s.msgs = pre.concat(s.msgs);
        this.el.setup.classList.add('bc-hidden'); this.el.chat.classList.remove('bc-hidden');
        B.setAv(this.el.topAv, s.profile.avatar); this.refreshRoomTitle();
        this.root.classList.toggle('offline', !!s.offline);
        this.el.sideTitle.textContent = '👥 ' + this.tx('members');
        this.renderAll(); this.renderMembers(); this.updateHeader(); this.renderPinned();
        setTimeout(() => this.el.input && this.el.input.focus(), 50);
    },
    renderAll: function() {
        this.el.msgs.innerHTML = ''; this.nodes = {};
        this.s.msgs.forEach(m => this.el.msgs.appendChild(this.buildNode(m)));
        Array.prototype.forEach.call(this.el.msgs.querySelectorAll('.bc-msg'), n => this.group(n, true));
        this.scrollEnd(true);
    },
    group: function(n, solo) {
        if (!n || !n.classList || !n.classList.contains('bc-msg')) return;
        const same = (a, b) => a && b && a.classList.contains('bc-msg') && b.classList.contains('bc-msg') && a.dataset.from === b.dataset.from;
        const p = n.previousElementSibling, x = n.nextElementSibling;
        n.classList.toggle('cont', same(p, n));
        n.classList.toggle('tail', !same(n, x));
        if (solo) return;
        if (p && p.classList.contains('bc-msg')) p.classList.toggle('tail', !same(p, n));
        if (x && x.classList.contains('bc-msg')) x.classList.toggle('cont', same(n, x));
    },
    scrollEnd: function(force) {
        const c = this.el.msgs; if (!c) return;
        const near = c.scrollHeight - c.scrollTop - c.clientHeight < 140;
        if (force || near) c.scrollTop = c.scrollHeight;
    },
    updateHeader: function() {
        const s = this.s; if (!this.el.topStatus) return;
        const n = Object.keys(s.conns).length;
        let st = s.offline ? this.tx('offlineBanner') : (n ? this.tx('nOnline', { n }) : this.tx('waiting'));
        if (s.locked && !s.offline) st += ' · ' + this.tx('roomClosedTag');
        this.el.topStatus.textContent = st;
        this.el.topStatus.classList.toggle('online', n > 0 && !s.offline);
        this.updateLockBtn();
        this.el.badge.textContent = Object.keys(s.members).filter(id => s.members[id].name).length || 1;
    },

    avatarChip: function(avatar, extraClass) {
        const d = document.createElement('div'), c = BerkeChat.avatarColor(avatar);
        d.className = 'bc-msg-av' + (extraClass ? ' ' + extraClass : '');
        d.setAttribute('data-emoji-ok', '1');
        if (BerkeChatLogic.isImageAvatar(avatar)) BerkeChat.setAv(d, avatar);
        else { d.style.background = c + '26'; d.style.color = c; d.textContent = avatar || '👤'; }
        return d;
    },
    buildNode: function(m) {
        let n;
        if (m.kind === 'sys') {
            n = document.createElement('div'); n.className = 'bc-sys' + (m.divider ? ' divider' : ''); n.textContent = m.text;
        } else if (m.kind === 'ai') {
            n = document.createElement('div'); n.className = 'bc-aicard'; this.fillAi(n, m);
        } else {
            n = document.createElement('div'); n.className = 'bc-msg ' + (m.mine ? 'mine' : 'them') + (m.old ? ' old' : ''); n.dataset.id = m.id;
            n.appendChild(this.avatarChip(m.avatar));
            const main = document.createElement('div'); main.className = 'bc-msg-main';
            n.dataset.from = (m.mine ? 'me' : (m.from || '') + '|' + (m.name || ''));
            const head = document.createElement('div'); head.className = 'bc-msg-head';
            const nm = document.createElement('span'); nm.className = 'bc-msg-name'; nm.textContent = m.mine ? m.name + ' · ' + this.tx('you') : m.name; nm.style.color = m.mine ? 'var(--lt-accent)' : BerkeChat.avatarColor(m.avatar);
            head.appendChild(nm);
            const tm = document.createElement('span'); tm.className = 'bc-time'; tm.textContent = m.time || '';
            const ed = document.createElement('span'); ed.className = 'bc-edited';
            const st = document.createElement('span'); st.className = 'bc-status';
            const more = document.createElement('button'); more.className = 'bc-more'; more.textContent = '⋯'; more.dataset.bc = 'menu'; more.dataset.id = m.id;
            const bodyEl = document.createElement('div'); bodyEl.className = 'bc-msg-body';
            if (m.kind === 'text') { const t = document.createElement('div'); t.className = 'bc-text'; t.textContent = m.text; bodyEl.appendChild(t); }
            else if (m.kind === 'image') { const img = document.createElement('img'); img.className = 'bc-img'; img.src = m.dataUrl; img.alt = ''; img.dataset.bc = 'lightbox'; bodyEl.appendChild(img); n.classList.add('media'); }
            else if (m.kind === 'voice') bodyEl.appendChild(this.buildVoice(m));
            else if (m.kind === 'song') { bodyEl.appendChild(BerkeChat.songCard(m)); n.classList.add('media'); }
            const meta = document.createElement('span'); meta.className = 'bc-meta'; meta.append(tm, ed, st);
            const bubble = document.createElement('div'); bubble.className = 'bc-bubble'; bubble.append(bodyEl, meta);
            const row = document.createElement('div'); row.className = 'bc-row'; row.append(bubble, more);
            const rc = document.createElement('div'); rc.className = 'bc-reacts';
            main.append(head, row, rc); n.appendChild(main);
            this.fillMeta(n, m);
        }
        this.nodes[m.id] = n;
        return n;
    },
    fillMeta: function(n, m) {
        const ed = n.querySelector('.bc-edited'), st = n.querySelector('.bc-status'), rc = n.querySelector('.bc-reacts');
        if (ed) ed.textContent = (m.edited ? '· ' + this.tx('edited') : '') + (m.synced ? (m.edited ? ' ' : '· ') + '↺ ' + this.tx('syncTag') : '');
        if (st) {
            if (m.mine && (!m.old || m.status === 'pending')) {
                const k = m.status === 'delivered' ? 'delivered' : (m.status === 'pending' ? 'pending' : 'sent');
                st.textContent = '· ' + (k === 'pending' ? '⏳ ' : '') + this.tx(k);
                st.classList.toggle('delivered', k === 'delivered'); st.classList.toggle('pending', k === 'pending');
            }
            else st.textContent = '';
        }
        if (rc) {
            rc.innerHTML = '';
            Object.keys(m.reactions || {}).forEach(emoji => {
                const who = m.reactions[emoji]; if (!who.length) return;
                const c = document.createElement('span'); c.className = 'bc-react' + (who.indexOf('me') >= 0 ? ' me' : '');
                c.textContent = emoji + (who.length > 1 ? ' ' + who.length : ''); c.dataset.bc = 'react'; c.dataset.id = m.id; c.dataset.arg = emoji;
                rc.appendChild(c);
            });
        }
    },
    buildVoice: function(m) {
        const box = document.createElement('div'); box.className = 'bc-voice';
        const play = document.createElement('button'); play.className = 'bc-play'; play.textContent = '▶'; play.dataset.bc = 'voice-play'; play.dataset.id = m.id;
        const wave = document.createElement('div'); wave.className = 'bc-wave';
        let seed = 0; for (let i = 0; i < m.id.length; i++) seed = (seed * 31 + m.id.charCodeAt(i)) >>> 0;
        for (let i = 0; i < 28; i++) { seed = (seed * 1103515245 + 12345) >>> 0; const b = document.createElement('i'); b.style.height = (4 + (seed >>> 16) % 19) + 'px'; wave.appendChild(b); }
        const dur = document.createElement('span'); dur.className = 'bc-dur'; dur.textContent = BerkeChat.fmtDur(m.duration);
        box.append(play, wave, dur);
        return box;
    },
    playVoice: function(id, btn) {
        const m = BerkeChat.findMsg(id); if (!m || m.kind !== 'voice') return;
        let a = this.audios[id];
        if (!a) {
            a = new Audio(m.dataUrl); this.audios[id] = a;
            const bars = btn.parentNode.querySelectorAll('.bc-wave i');
            a.addEventListener('timeupdate', () => { const p = a.duration ? a.currentTime / a.duration : 0; bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < p)); });
            a.addEventListener('ended', () => { btn.textContent = '▶'; bars.forEach(b => b.classList.remove('on')); });
        }
        if (a.paused) { Object.keys(this.audios).forEach(k => { if (k !== id) { try { this.audios[k].pause(); } catch (e) {} } }); a.play().catch(() => {}); btn.textContent = '⏸'; }
        else { a.pause(); btn.textContent = '▶'; }
    },
    fillAi: function(n, m) {
        n.innerHTML = '';
        const head = document.createElement('div'); head.className = 'bc-ai-head';
        const t = document.createElement('span'); t.textContent = '🤖 BerkeAI';
        const pv = document.createElement('span'); pv.className = 'bc-ai-priv'; pv.textContent = '🔒 ' + this.tx('aiPrivate');
        head.append(t, pv);
        const q = document.createElement('div'); q.className = 'bc-ai-q'; q.textContent = m.q;
        const a = document.createElement('div'); a.className = 'bc-ai-a' + (m.state === 'error' ? ' error' : '');
        if (m.state === 'wait') { a.textContent = this.tx('aiThinking').replace(/…$/, ''); a.classList.add('bc-dots'); } else a.textContent = m.a;
        n.append(head, q, a);
        if (m.info) { const i = document.createElement('div'); i.className = 'bc-ai-meta'; i.textContent = m.info; n.appendChild(i); }
        if (m.state !== 'wait') {
            const act = document.createElement('div'); act.className = 'bc-ai-actions';
            const mk = (txt, bc, primary) => { const b = document.createElement('button'); b.className = 'lite-btn small' + (primary ? ' primary' : ''); b.textContent = txt; b.dataset.bc = bc; b.dataset.id = m.id; act.appendChild(b); };
            if (m.state === 'ok') { mk('📤 ' + this.tx('aiShare'), 'ai-share', true); mk('📋 ' + this.tx('copy'), 'ai-copy'); }
            mk('🗑️ ' + this.tx('del'), 'ai-dismiss');
            n.appendChild(act);
        }
    },
    addMsg: function(m) {
        if (!this.root || !this.s.inChat || !this.el.msgs) return;
        const c = this.el.msgs, near = c.scrollHeight - c.scrollTop - c.clientHeight < 140;
        const nn = this.buildNode(m); c.appendChild(nn); this.group(nn);
        if (m.mine || m.kind === 'ai' || near) { c.scrollTop = c.scrollHeight; }
    },
    updateMsg: function(m) {
        const n = this.nodes[m.id]; if (!n || !this.root) return;
        if (m.kind === 'ai') { this.fillAi(n, m); this.scrollEnd(false); return; }
        if (m.kind === 'text') { const t = n.querySelector('.bc-text'); if (t && !n.dataset.hl) t.textContent = m.text; }
        this.fillMeta(n, m);
    },
    removeMsg: function(id) {
        const n = this.nodes[id];
        if (n) { const p = n.previousElementSibling, x = n.nextElementSibling; n.remove(); delete this.nodes[id]; if (p) this.group(p); if (x) this.group(x); }
        if (this.audios[id]) { try { this.audios[id].pause(); } catch (e) {} delete this.audios[id]; }
    },

    renderMembers: function() {
        const s = this.s, list = this.el.members; if (!list) return;
        list.innerHTML = '';
        const ids = Object.keys(s.members).filter(id => s.members[id].name);
        ids.sort((a, b) => (s.members[a].isMe ? -1 : 0) - (s.members[b].isMe ? -1 : 0) || (s.members[b].isHost ? 1 : 0) - (s.members[a].isHost ? 1 : 0) || s.members[a].name.localeCompare(s.members[b].name));
        ids.forEach(id => {
            const m = s.members[id], online = m.isMe || !!s.conns[id];
            const row = document.createElement('div'); row.className = 'bc-member';
            row.appendChild(this.avatarChip(m.avatar));
            const g = document.createElement('div'); g.className = 'grow';
            const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = m.name;
            if (m.isMe) { const y = document.createElement('span'); y.className = 'bc-you'; y.textContent = this.tx('you'); nm.appendChild(y); }
            const sb = document.createElement('div'); sb.className = 'sb'; sb.textContent = m.isHost ? '👑 ' + this.tx('host') : (online ? '🟢 ' + this.tx('online') : '⚫ ' + this.tx('offline'));
            g.append(nm, sb); row.appendChild(g);
            if (!m.isMe && s.conns[id]) {
                [['voice', '📞', 'voiceCall'], ['video', '📹', 'videoCall'], ['screen', '🖥️', 'shareScreen']].forEach(([type, ic, tk]) => {
                    const b = document.createElement('button'); b.className = 'bc-icon-btn'; b.textContent = ic; b.title = this.tx(tk);
                    b.dataset.bc = 'call-member'; b.dataset.arg = type; b.dataset.id = id; row.appendChild(b);
                });
            }
            list.appendChild(row);
        });
        if (this.el.badge) this.el.badge.textContent = ids.length || 1;
        const foot = this.el.sideFoot;
        if (s.isHost && s.myId) { foot.classList.remove('bc-hidden'); this.el.sideCode.textContent = s.myId; } else foot.classList.add('bc-hidden');
        this.updateLockBtn();
    },
    showTyping: function(pid) {
        const s = this.s, m = s.members[pid]; if (!m || !this.el.typing) return;
        this.el.typing.textContent = this.tx('typing', { name: m.name || this.tx('unknown') });
        clearTimeout(s.typingTimers[pid]);
        s.typingTimers[pid] = setTimeout(() => { if (this.el.typing) this.el.typing.textContent = ''; }, 2500);
    },

    renderPinned: function() {
        const p = this.s.pinned;
        if (!this.el.pinned) return;
        this.el.pinned.classList.toggle('bc-hidden', !p);
        this.el.pinnedText.textContent = p ? p.text : '';
    },
    openMenu: function(id, x, y) {
        const m = BerkeChat.findMsg(id); if (!m) return;
        this.closeMenu();
        const menu = document.createElement('div'); menu.className = 'bc-menu';
        const reacts = document.createElement('div'); reacts.className = 'bc-menu-reacts'; reacts.setAttribute('data-emoji-ok', '1');
        BerkeChatLogic.REACTIONS.forEach(r => { const sp = document.createElement('span'); sp.textContent = r; sp.dataset.bc = 'react'; sp.dataset.id = id; sp.dataset.arg = r; reacts.appendChild(sp); });
        menu.appendChild(reacts);
        const add = (label, bc, cls) => { const b = document.createElement('button'); b.textContent = label; b.dataset.bc = bc; b.dataset.id = id; if (cls) b.className = cls; menu.appendChild(b); };
        if (m.kind === 'text') add('📋 ' + this.tx('copy'), 'msg-copy');
        add('📌 ' + this.tx('pin'), 'msg-pin');
        if (m.mine && m.kind === 'text' && !m.old) add('✏️ ' + this.tx('edit'), 'msg-edit');
        if (m.mine) add('🗑️ ' + this.tx('del'), 'msg-del', 'danger');
        this.root.appendChild(menu);
        const r = this.root.getBoundingClientRect(), mr = menu.getBoundingClientRect();
        let left = x - r.left, top = y - r.top;
        if (left + mr.width > r.width - 6) left = r.width - mr.width - 6;
        if (top + mr.height > r.height - 6) top = r.height - mr.height - 6;
        menu.style.left = Math.max(6, left) + 'px'; menu.style.top = Math.max(6, top) + 'px';
        this.menu = menu;
    },
    closeMenu: function() { if (this.menu) { this.menu.remove(); this.menu = null; } },
    toggleSearch: function() {
        const bar = this.el.searchBar, open = bar.classList.contains('bc-hidden');
        if (open) { bar.classList.remove('bc-hidden'); this.el.tSearch.classList.add('active'); this.el.searchInput.focus(); } else this.closeSearch();
    },
    clearHighlights: function() {
        Object.keys(this.nodes).forEach(id => {
            const n = this.nodes[id]; n.style.display = '';
            if (n.dataset.hl) { delete n.dataset.hl; const m = this.s.msgs.find(x => x.id === id); const t = n.querySelector('.bc-text'); if (m && t) t.textContent = m.text; }
        });
    },
    closeSearch: function() {
        this.el.searchBar.classList.add('bc-hidden'); this.el.tSearch.classList.remove('active');
        this.el.searchInput.value = ''; this.el.searchInfo.textContent = '';
        this.search = { matches: [], idx: -1 }; this.clearHighlights();
    },
    doSearch: function() {
        const q = this.el.searchInput.value.trim().toLowerCase();
        this.clearHighlights(); this.search = { matches: [], idx: -1 };
        if (!q) { this.el.searchInfo.textContent = ''; return; }
        this.s.msgs.forEach(m => {
            const n = this.nodes[m.id]; if (!n) return;
            if (m.kind !== 'text' || m.text.toLowerCase().indexOf(q) < 0) { n.style.display = 'none'; return; }
            this.search.matches.push(n); n.dataset.hl = '1';
            const t = n.querySelector('.bc-text'); t.textContent = '';
            const low = m.text.toLowerCase(); let i = 0, j;
            while ((j = low.indexOf(q, i)) >= 0) {
                if (j > i) t.appendChild(document.createTextNode(m.text.slice(i, j)));
                const mk = document.createElement('mark'); mk.textContent = m.text.slice(j, j + q.length); t.appendChild(mk);
                i = j + q.length;
            }
            if (i < m.text.length) t.appendChild(document.createTextNode(m.text.slice(i)));
        });
        this.el.searchInfo.textContent = this.search.matches.length ? this.tx('nResults', { n: this.search.matches.length }) : this.tx('noResults');
        if (this.search.matches.length) { this.search.idx = 0; this.focusMatch(); }
    },
    searchStep: function(d) {
        const S = this.search; if (!S.matches.length) return;
        S.idx = (S.idx + d + S.matches.length) % S.matches.length; this.focusMatch();
    },
    focusMatch: function() {
        const n = this.search.matches[this.search.idx]; if (!n) return;
        n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 900);
        n.scrollIntoView({ block: 'center' });
    },

    onInput: function() {
        const s = this.s, v = this.el.input.value, B = BerkeChat;
        const ai = !s.editingId && BerkeChatLogic.parseAiCommand(v);
        const has = v.trim().length > 0 || !!s.pendingImage;
        this.el.sendBtn.classList.toggle('bc-hidden', !has);
        this.el.micBtn.classList.toggle('bc-hidden', has);
        this.el.sendBtn.classList.toggle('ai', !!ai);
        this.el.sendBtn.textContent = ai ? '🤖' : '➤';
        this.el.input.classList.toggle('ai', !!ai);
        const hint = this.el.aiHint;
        if (ai) { hint.classList.remove('bc-hidden', 'suggest'); hint.textContent = '🤖 ' + this.tx('aiHint'); }
        else if (!s.editingId && /^\s*@a?$/i.test(v)) { hint.classList.remove('bc-hidden'); hint.classList.add('suggest'); hint.textContent = '🤖 ' + this.tx('aiSuggest'); }
        else hint.classList.add('bc-hidden');
        if (v.trim() && !ai && !s.editingId) B.notifyTyping();
    },
    doSend: async function() {
        const s = this.s, B = BerkeChat, inp = this.el.input;
        if (s.editingId) {
            const text = inp.value;
            if (!BerkeChatLogic.cleanText(text)) return;
            B.editOwn(s.editingId, text); this.cancelEdit(); return;
        }
        if (s.pendingImage) { B.sendPendingImage(); this.onInput(); return; }
        const text = inp.value;
        if (!text.trim()) return;
        if (BerkeChatLogic.parseAiCommand(text)) {
            if (s.aiBusy) return;
            s.aiBusy = true;
            let r;
            try { r = await B.handleAiCommand(text); } finally { if (B.s === s) s.aiBusy = false; }
            if (B.s === s && r === 'done') { inp.value = ''; this.onInput(); }
            return;
        }
        if (B.sendText(text)) { inp.value = ''; this.onInput(); inp.focus(); }
    },
    startEdit: function(id) {
        const s = this.s, m = BerkeChat.findMsg(id); if (!m || !m.mine || m.kind !== 'text') return;
        s.editingId = id; this.el.input.value = m.text;
        this.el.editBar.classList.remove('bc-hidden');
        this.el.editPrev.textContent = m.text.slice(0, 60) + (m.text.length > 60 ? '…' : '');
        this.onInput(); this.el.input.focus();
    },
    cancelEdit: function() {
        const s = this.s; if (!s) return;
        s.editingId = null; if (!this.el.input) return;
        this.el.input.value = ''; this.el.editBar.classList.add('bc-hidden'); this.onInput(); this.el.input.focus();
    },
    showImagePreview: function(url) {
        if (!this.el.imgPrev) return;
        this.el.imgPrev.classList.toggle('bc-hidden', !url);
        this.el.imgPrevImg.src = url || '';
        this.onInput();
    },
    setRecording: function(on) {
        if (!this.el.recBar) return;
        this.el.recBar.classList.toggle('bc-hidden', !on); this.el.micBtn.classList.toggle('rec', !!on);
        if (!on) this.el.recTime.textContent = '0:00';
    },
    setRecTime: function(sec) { if (this.el.recTime) this.el.recTime.textContent = BerkeChat.fmtDur(sec); },

    showCall: function(mem, type, outgoing) {
        const s = this.s, c = this.el.call; if (!c) return;
        c.classList.remove('bc-hidden'); c.classList.toggle('video', type === 'video' || type === 'screen'); c.classList.toggle('pending', true);
        c.classList.toggle('screen', type === 'screen'); c.classList.toggle('sharing', type === 'screen' && !!outgoing);
        BerkeChat.setAv(this.el.callAv, (mem && mem.avatar) || '👤'); this.el.callName.textContent = (mem && mem.name) || this.tx('unknown');
        this.el.callStatus.textContent = outgoing ? this.tx('calling') : this.tx('inCall');
        this.el.localVideo.srcObject = (type === 'video' || (type === 'screen' && outgoing)) ? s.localStream : null;
        this.updateCallButtons();
    },
    setRemoteStream: function(stream, type) {
        this.el.remoteVideo.srcObject = stream;
        const p = this.el.remoteVideo.play(); if (p && p.catch) p.catch(() => {});
        const sharing = this.el.call.classList.contains('sharing');
        this.el.call.classList.remove('pending'); this.el.callStatus.textContent = this.tx(sharing ? 'sharingScreen' : 'inCall');
    },
    hideCall: function() {
        const c = this.el.call; if (!c) return;
        c.classList.add('bc-hidden'); c.classList.remove('video', 'pending', 'screen', 'sharing');
        this.el.remoteVideo.srcObject = null; this.el.localVideo.srcObject = null;
    },
    setCallRec: function(on, sec) {
        if (!this.el.callRec) return;
        this.el.callRec.classList.toggle('recording', !!on);
        if (on) this.el.callStatus.textContent = '⏺ ' + BerkeChat.fmtDur(sec || 0);
        else if (this.el.call && !this.el.call.classList.contains('pending')) this.el.callStatus.textContent = this.tx(this.el.call.classList.contains('sharing') ? 'sharingScreen' : 'inCall');
    },
    updateCallButtons: function() {
        const s = this.s; if (!this.el.callMute) return;
        this.el.callMute.classList.toggle('active', !!s.muted); this.el.callCam.classList.toggle('active', !s.camOn);
        if (this.el.callScreen) this.el.callScreen.classList.toggle('active', s.screenOn === false);
    },
    incomingDialog: function(mem, type) {
        let resolve; const promise = new Promise(r => { resolve = r; });
        if (!this.root) { resolve(false); return { promise, close: () => {} }; }
        const ov = document.createElement('div'); ov.className = 'lite-modal-ov'; ov.style.position = 'absolute';
        const box = document.createElement('div'); box.className = 'lite-modal bc-in-dlg'; box.setAttribute('role', 'dialog');
        const av = document.createElement('div'); av.className = 'bc-call-av'; BerkeChat.setAv(av, mem.avatar || '👤');
        const tt = document.createElement('div'); tt.className = 'lite-modal-title'; tt.textContent = this.tx(type === 'video' ? 'incomingVideo' : (type === 'screen' ? 'incomingScreen' : 'incomingVoice'), { name: mem.name || this.tx('unknown') });
        const btns = document.createElement('div'); btns.className = 'lite-modal-btns';
        let done = false;
        const close = (v) => { if (done) return; done = true; ov.remove(); resolve(!!v); };
        const no = document.createElement('button'); no.className = 'lite-btn danger'; no.textContent = this.tx('decline'); no.onclick = () => close(false);
        const yes = document.createElement('button'); yes.className = 'lite-btn primary'; yes.textContent = this.tx('accept'); yes.onclick = () => close(true);
        btns.append(no, yes); box.append(av, tt, btns); ov.appendChild(box); this.root.appendChild(ov); yes.focus();
        this.ding();
        return { promise, close };
    },

    onClick: function(e) {
        const s = this.s, B = BerkeChat; if (!s) return;
        if (this.menu && !this.menu.contains(e.target)) this.closeMenu();
        const ep = this.el.emojiPanel;
        if (ep && !ep.classList.contains('bc-hidden') && !ep.contains(e.target) && !e.target.closest('[data-bc="emoji"]')) ep.classList.add('bc-hidden');
        const t = e.target.closest('[data-bc]'); if (!t || !this.root.contains(t)) return;
        const a = t.dataset.bc, arg = t.dataset.arg, id = t.dataset.id;
        switch (a) {
            case 'avatar': s.profile.avatar = (arg === '__custom') ? s.profile.custom : arg; this.renderAvGrid(); break;
            case 'av-upload': AvatarUtil.pick(code => this.toast(this.tx({ type: 'avErrType', size: 'avErrSize', big: 'avErrBig' }[code] || 'avErrDecode'))).then(url => {
                if (!url || B.s !== s) return;
                s.profile.custom = url; s.profile.avatar = url; B.saveProfile(); this.renderAvGrid();
            }); break;
            case 'av-remove': if (BerkeChatLogic.isImageAvatar(s.profile.avatar)) s.profile.avatar = BerkeChatLogic.AVATARS[0]; s.profile.custom = ''; B.saveProfile(); this.renderAvGrid(); break;
            case 'room-enter': B.reopenRoom(id); break;
            case 'room-offline': B.openOffline(id); break;
            case 'room-rename': this.renameRoomDialog(id, false); break;
            case 'room-delete': { const r = B.getRoom(id); if (!r) break;
                LiteUI.ask({ title: this.tx('roomDelete'), message: this.tx('roomDelConfirm', { title: r.title || B.defaultTitle(r.created || Date.now()) }), okLabel: this.tx('del') }).then(ok => {
                    if (ok && B.s === s) { B.deleteRoom(id); this.toast(this.tx('roomDeleted')); this.renderSetup(); } });
                break; }
            case 'rename-room': this.renameRoomDialog(s.roomId, true); break;
            case 'toggle-lock': B.setLocked(!s.locked); break;
            case 'name-next': this.nameNext(); break;
            case 'edit-profile': s.step = 'name'; this.renderSetup(); break;
            case 'create': B.createRoom(); break;
            case 'show-join': s.step = 'join'; this.renderSetup(); break;
            case 'to-choice': if (s.peer) B.resetNet('choice'); else { s.step = 'choice'; this.renderSetup(); } break;
            case 'join': { const ci = this.el.setup.querySelector('[data-el="codeInput"]'); B.joinRoom(ci ? ci.value : ''); break; }
            case 'start-host': this.showChat(); this.toast(this.tx('hostHint')); break;
            case 'copy-code': this.copyCode(); break;
            case 'call': B.callButton(arg); break;
            case 'call-member': B.startCall(id, arg); break;
            case 'search': this.toggleSearch(); break;
            case 'search-prev': this.searchStep(-1); break;
            case 'search-next': this.searchStep(1); break;
            case 'search-close': this.closeSearch(); break;
            case 'side': this.openSide(); break;
            case 'side-close': this.openSide(false); break;
            case 'clear-history': LiteUI.ask({ title: this.tx('clearHistory'), message: this.tx('histConfirm'), okLabel: this.tx('del') }).then(ok => { if (ok && B.s === s) B.clearHistory(); }); break;
            case 'leave': this.leave(); break;
            case 'unpin': B.setPinned(null, false); break;
            case 'emoji': ep.classList.toggle('bc-hidden'); break;
            case 'emoji-add': this.el.input.value += arg; this.el.input.focus(); this.onInput(); break;
            case 'attach': this.el.file.click(); break;
            case 'img-cancel': B.cancelImage(); break;
            case 'edit-cancel': this.cancelEdit(); break;
            case 'send': this.doSend(); break;
            case 'mic': B.toggleRecording(); break;
            case 'rec-cancel': B.cancelRecording(); break;
            case 'rec-send': B.stopRecording(true); break;
            case 'ai-suggest': if (this.el.aiHint.classList.contains('suggest')) { this.el.input.value = '@ai '; this.el.input.focus(); this.onInput(); } break;
            case 'ai-share': B.shareAiAnswer(id); break;
            case 'ai-copy': { const m = B.findMsgAny(id); if (m) this.copyText(m.a, false); break; }
            case 'ai-dismiss': { const i = s.msgs.findIndex(x => x.id === id); if (i >= 0) s.msgs.splice(i, 1); this.removeMsg(id); break; }
            case 'menu': { const r = t.getBoundingClientRect(); this.openMenu(id, r.left, r.bottom); break; }
            case 'react': B.react(id, arg); this.closeMenu(); break;
            case 'msg-copy': { const m = B.findMsg(id); if (m) this.copyText(m.text, false); this.closeMenu(); break; }
            case 'msg-pin': B.pinMsg(id); this.closeMenu(); break;
            case 'msg-edit': this.closeMenu(); this.startEdit(id); break;
            case 'msg-del': this.closeMenu(); LiteUI.ask({ title: this.tx('del'), message: this.tx('delConfirm'), okLabel: this.tx('del') }).then(ok => { if (ok && B.s === s) B.deleteOwn(id); }); break;
            case 'voice-play': this.playVoice(id, t); break;
            case 'lightbox': this.el.lightboxImg.src = t.src; this.el.lightbox.classList.remove('bc-hidden'); break;
            case 'lightbox-close': this.el.lightbox.classList.add('bc-hidden'); this.el.lightboxImg.src = ''; break;
            case 'mute': B.toggleMute(); break;
            case 'cam': B.toggleCamera(); break;
            case 'screen-toggle': B.toggleScreenShare(); break;
            case 'rec-call': B.toggleCallRecording(); break;
            case 'wb-open': B.openWhiteboard(); break;
            case 'end-call': B.endCall(); break;
        }
    },
    copyCode: function() {
        const code = this.s.myId;
        if (!code) return this.toast(this.tx('codeNotReady'));
        this.copyText(code, true);
    },
    copyText: function(text, isCode) {
        const ok = () => this.toast(isCode ? '✅ ' + this.tx('copied') : '✅ ' + this.tx('copy'));
        const fb = () => {
            const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
            document.body.appendChild(ta); ta.select();
            let good = false; try { good = document.execCommand('copy'); } catch (e) {}
            ta.remove(); good ? ok() : this.toast(this.tx('copyFail'));
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok).catch(fb); else fb();
    },
    leave: function() {
        const B = BerkeChat, old = B.s;
        B.persist(true);
        B.shutdown();
        const fresh = B.newState(); fresh.profile = old.profile; fresh.step = 'choice';
        B.s = fresh; this.nodes = {}; this.audios = {}; this.search = { matches: [], idx: -1 };
        if (this.el.msgs) this.el.msgs.innerHTML = '';
        this.root.classList.remove('offline'); this.closeSearch(); this.closeMenu(); this.hideCall(); this.wbHide(); this.setRecording(false); this.showImagePreview(null); this.renderPinned();
        this.el.typing.textContent = ''; this.el.input.value = ''; this.el.editBar.classList.add('bc-hidden'); this.el.aiHint.classList.add('bc-hidden');
        this.renderSetup();
    }
};

BerkeChat.mount = function(win, body) {
    this.s = this.newState();
    this.s.profile = this.loadProfile();
    if (this.s.profile.name) this.s.step = 'choice';
    this.ensurePermApp();
    this.ui.mount(win, body);
};
BerkeChat.teardown = function() {
    if (!this.s) return;
    try { this.persist(true); } catch (e) {}
    this.shutdown();
    this.ui.unmount();
    this.s = null;
};
LiteApps.register('berkechat', {
    setup: (win, body) => BerkeChat.mount(win, body),
    teardown: () => BerkeChat.teardown()
});
