(function () {
    const B = BerkeChat, L_ = BerkeChatLogic, ui = B.ui;
    const DESK_TYPES = ['desk-note', 'desk-del', 'desk-pad', 'desk-snap', 'desk-cur'];
    const KEY_PREFIX = 'berkechat_desk_';
    const GONE_MAX = 200;

    Object.assign(B.STR, {
        deskBtn: ['Ortak masaüstü', 'Shared desktop', 'Gemeinsamer Desktop', 'Bureau partagé'],
        deskTitle: ['🪟 Ortak masaüstü', '🪟 Shared desktop', '🪟 Gemeinsamer Desktop', '🪟 Bureau partagé'],
        deskEmpty: ['Boş masaüstü. Not ekle, defteri aç veya beyaz tahtayı başlat; herkeste aynı anda görünür.', 'Empty desktop. Add a note, open the notepad or start the whiteboard; everyone sees it live.', 'Leerer Desktop. Füge eine Notiz hinzu, öffne den Notizblock oder starte das Whiteboard; alle sehen es live.', 'Bureau vide. Ajoute une note, ouvre le bloc-notes ou lance le tableau blanc ; tout le monde le voit en direct.'],
        deskNote: ['Not', 'Note', 'Notiz', 'Note'],
        deskPad: ['Defter', 'Notepad', 'Notizblock', 'Bloc-notes'],
        deskPadTitle: ['📓 Ortak defter', '📓 Shared notepad', '📓 Gemeinsamer Notizblock', '📓 Bloc-notes partagé'],
        deskBoard: ['Tahta', 'Board', 'Tafel', 'Tableau'],
        deskSong: ['Şarkı', 'Song', 'Song', 'Titre'],
        deskClose: ['Kapat', 'Close', 'Schließen', 'Fermer'],
        deskColor: ['Rengi değiştir', 'Change color', 'Farbe ändern', 'Changer la couleur'],
        deskDelete: ['Notu sil', 'Delete note', 'Notiz löschen', 'Supprimer la note'],
        deskFull: ['En çok {n} not eklenebilir', 'At most {n} notes allowed', 'Höchstens {n} Notizen erlaubt', '{n} notes maximum'],
        deskNotePh: ['Yaz…', 'Write…', 'Schreiben…', 'Écrire…'],
        deskPadPh: ['Herkesin yazabildiği ortak defter…', 'A notepad everyone can write in…', 'Ein Notizblock, den alle beschreiben können…', 'Un bloc-notes où tout le monde peut écrire…'],
        deskLocal: ['Bu masaüstü yalnızca bu odaya aittir; dosyaların görünmez.', 'This desktop belongs to this room only; your files stay hidden.', 'Dieser Desktop gehört nur zu diesem Raum; deine Dateien bleiben unsichtbar.', 'Ce bureau appartient à ce salon ; tes fichiers restent invisibles.']
    });

    const h = (tag, cls, text, attrs) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        if (attrs) Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
        return n;
    };

    const newDesk = () => ({ notes: {}, gone: {}, pad: { text: '', v: 0 }, open: false, padOpen: false, curs: {}, timers: {}, saveT: null, curLast: 0, dirtyPad: null });

    B.deskKey = function () {
        const s = this.s;
        return s && s.roomId ? KEY_PREFIX + s.roomId : null;
    };

    B.deskLoad = function () {
        const s = this.s;
        s.desk = newDesk();
        const key = this.deskKey();
        if (!key || typeof LiteStore === 'undefined') return;
        const raw = LiteStore.get(key, null);
        if (!raw || typeof raw !== 'object') return;
        const now = Date.now();
        (Array.isArray(raw.notes) ? raw.notes : []).slice(0, L_.LIMITS.notes).forEach(r => {
            const n = L_.cleanNote(r, now);
            if (n) s.desk.notes[n.id] = n;
        });
        const p = L_.cleanPad(raw.pad, now);
        if (p) s.desk.pad = p;
        if (raw.gone && typeof raw.gone === 'object') {
            Object.keys(raw.gone).slice(0, GONE_MAX).forEach(id => {
                const v = Number(raw.gone[id]);
                if (L_.isValidId(id) && isFinite(v) && v > 0) s.desk.gone[id] = v;
            });
        }
    };

    B.deskSave = function () {
        const s = this.s, d = s && s.desk, key = this.deskKey();
        if (!d || !key || typeof LiteStore === 'undefined') return;
        clearTimeout(d.saveT);
        d.saveT = setTimeout(() => {
            if (this.s !== s) return;
            LiteStore.set(key, { notes: Object.keys(d.notes).map(id => d.notes[id]), pad: d.pad, gone: d.gone });
        }, 600);
    };

    B.deskPruneGone = function () {
        const d = this.s.desk, ids = Object.keys(d.gone);
        if (ids.length <= GONE_MAX) return;
        ids.sort((a, b) => d.gone[a] - d.gone[b]).slice(0, ids.length - GONE_MAX).forEach(id => { delete d.gone[id]; });
    };

    B.deskBuildUi = function () {
        const main = ui.root && ui.root.querySelector('.bc-main');
        if (!main || main.querySelector('.bc-desk')) return;
        const T = (k) => this.tx(k);
        const wrap = h('div', 'bc-desk bc-hidden');
        const bar = h('div', 'bc-desk-bar');
        bar.appendChild(h('div', 'bc-desk-title', T('deskTitle')));
        const mk = (label, act) => {
            const b = h('button', 'lite-btn small', label, { type: 'button' });
            b.dataset.bc = act;
            return b;
        };
        const tools = h('div', 'bc-desk-tools');
        tools.append(mk('📝 ' + T('deskNote'), 'desk-add'), mk('📓 ' + T('deskPad'), 'desk-pad'), mk('🎨 ' + T('deskBoard'), 'desk-wb'), mk('🎵 ' + T('deskSong'), 'song-share'));
        const close = h('button', 'bc-icon-btn', '✕', { type: 'button', title: T('deskClose') });
        close.dataset.bc = 'desk-close';
        bar.append(tools, close);
        const area = h('div', 'bc-desk-area');
        const hint = h('div', 'bc-desk-hint', T('deskEmpty'));
        const sub = h('div', 'bc-desk-sub', T('deskLocal'));
        const layer = h('div', 'bc-desk-cursors');
        const pad = h('div', 'bc-dpad bc-hidden');
        const ph = h('div', 'bc-dpad-h');
        const pc = h('button', 'bc-icon-btn', '✕', { type: 'button' });
        pc.dataset.bc = 'desk-pad';
        ph.append(h('span', null, T('deskPadTitle')), pc);
        const ta = h('textarea', 'bc-dpad-t', null, { maxlength: String(L_.LIMITS.padText), placeholder: T('deskPadPh'), spellcheck: 'false' });
        pad.append(ph, ta);
        area.append(hint, sub, layer, pad);
        wrap.append(bar, area);
        main.appendChild(wrap);
        this.dx = { wrap, area, hint, layer, pad, pading: ta, btn: null };

        let padT = null;
        ta.addEventListener('input', () => {
            clearTimeout(padT);
            padT = setTimeout(() => this.deskSetPad(ta.value), 300);
        });
        ta.addEventListener('blur', () => {
            const d = this.s && this.s.desk;
            if (d && d.dirtyPad !== null) { ta.value = d.dirtyPad; d.dirtyPad = null; }
        });
        area.addEventListener('pointermove', (e) => {
            const s = this.s, d = s && s.desk;
            if (!d || !d.open) return;
            const now = Date.now();
            if (now - d.curLast < 80) return;
            const r = area.getBoundingClientRect();
            if (!r.width || !r.height) return;
            d.curLast = now;
            this.broadcast({ type: 'desk-cur', x: L_.cleanPeerFrac((e.clientX - r.left) / r.width), y: L_.cleanPeerFrac((e.clientY - r.top) / r.height) });
        });
        const topBtns = ui.root.querySelector('.bc-top-btns');
        if (topBtns && !topBtns.querySelector('[data-bc="desk-open"]')) {
            const b = h('button', 'bc-icon-btn', '🪟', { type: 'button', title: T('deskBtn') });
            b.dataset.bc = 'desk-open';
            const anchor = topBtns.querySelector('[data-bc="wb-open"]');
            topBtns.insertBefore(b, anchor ? anchor.nextSibling : topBtns.firstChild);
            this.dx.btn = b;
        }
    };

    B.deskRenderAll = function () {
        const s = this.s, x = this.dx;
        if (!s || !s.desk || !x) return;
        x.area.querySelectorAll('.bc-dnote').forEach(n => n.remove());
        Object.keys(s.desk.notes).forEach(id => this.deskRenderNote(s.desk.notes[id]));
        x.pading.value = s.desk.pad.text;
        x.pad.classList.toggle('bc-hidden', !s.desk.padOpen);
        this.deskToggleHint();
    };

    B.deskToggleHint = function () {
        const s = this.s, x = this.dx;
        if (!s || !s.desk || !x) return;
        const empty = !Object.keys(s.desk.notes).length && !s.desk.pad.text && !s.desk.padOpen;
        x.hint.classList.toggle('bc-hidden', !empty);
    };

    B.deskRenderNote = function (n) {
        const x = this.dx;
        if (!x) return;
        let el = x.area.querySelector('.bc-dnote[data-id="' + n.id + '"]');
        if (!el) {
            el = h('div', 'bc-dnote');
            el.dataset.id = n.id;
            const head = h('div', 'bc-dnote-h');
            const dot = h('button', 'bc-dnote-dot', null, { type: 'button', title: this.tx('deskColor') });
            dot.dataset.bc = 'desk-color'; dot.dataset.id = n.id;
            const grip = h('div', 'bc-dnote-grip', '⋮⋮');
            const del = h('button', 'bc-icon-btn', '✕', { type: 'button', title: this.tx('deskDelete') });
            del.dataset.bc = 'desk-del'; del.dataset.id = n.id;
            head.append(dot, grip, del);
            const ta = h('textarea', 'bc-dnote-t', null, { maxlength: String(L_.LIMITS.noteText), placeholder: this.tx('deskNotePh'), spellcheck: 'false' });
            let tm = null;
            ta.addEventListener('input', () => {
                clearTimeout(tm);
                tm = setTimeout(() => this.deskEditNote(n.id, { text: ta.value }), 300);
            });
            this.deskBindDrag(head, el, n.id);
            el.append(head, ta);
            x.area.insertBefore(el, x.layer);
        }
        el.style.left = (n.x * 92) + '%';
        el.style.top = (n.y * 86) + '%';
        el.style.background = L_.NOTE_COLORS[n.c];
        const ta = el.querySelector('textarea');
        if (document.activeElement !== ta && ta.value !== n.text) ta.value = n.text;
        this.deskToggleHint();
    };

    B.deskBindDrag = function (head, el, id) {
        head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('[data-bc]')) return;
            const x = this.dx, d = this.s && this.s.desk;
            if (!x || !d || !d.notes[id]) return;
            e.preventDefault();
            try { head.setPointerCapture(e.pointerId); } catch (er) {}
            const r = x.area.getBoundingClientRect();
            const n0 = d.notes[id];
            const offX = e.clientX - r.left - n0.x * 0.92 * r.width, offY = e.clientY - r.top - n0.y * 0.86 * r.height;
            let last = 0;
            const move = (ev) => {
                const cur = d.notes[id];
                if (!cur) return;
                const nx = L_.cleanPeerFrac((ev.clientX - r.left - offX) / (r.width * 0.92));
                const ny = L_.cleanPeerFrac((ev.clientY - r.top - offY) / (r.height * 0.86));
                el.style.left = (nx * 92) + '%';
                el.style.top = (ny * 86) + '%';
                const now = Date.now();
                if (now - last > 100) { last = now; this.deskEditNote(id, { x: nx, y: ny }, true); }
                cur.x = nx; cur.y = ny;
            };
            const up = () => {
                head.removeEventListener('pointermove', move);
                head.removeEventListener('pointerup', up);
                head.removeEventListener('pointercancel', up);
                const cur = d.notes[id];
                if (cur) this.deskEditNote(id, { x: cur.x, y: cur.y });
            };
            head.addEventListener('pointermove', move);
            head.addEventListener('pointerup', up);
            head.addEventListener('pointercancel', up);
        });
    };

    B.deskAddNote = function () {
        const s = this.s, d = s && s.desk;
        if (!d) return;
        if (Object.keys(d.notes).length >= L_.LIMITS.notes) return ui.toast(this.tx('deskFull', { n: L_.LIMITS.notes }));
        const n = {
            id: this.newId(), x: 0.06 + Math.random() * 0.5, y: 0.08 + Math.random() * 0.45,
            c: Math.floor(Math.random() * L_.NOTE_COLORS.length), text: '', v: Date.now()
        };
        d.notes[n.id] = n;
        this.deskRenderNote(n);
        this.broadcast({ type: 'desk-note', note: n });
        this.deskSave();
        const ta = this.dx.area.querySelector('.bc-dnote[data-id="' + n.id + '"] textarea');
        if (ta) ta.focus();
    };

    B.deskEditNote = function (id, patch, skipSave) {
        const s = this.s, d = s && s.desk, n = d && d.notes[id];
        if (!n) return;
        if (patch.text != null) n.text = L_.cleanText(patch.text, L_.LIMITS.noteText);
        if (patch.x != null) n.x = L_.cleanPeerFrac(patch.x);
        if (patch.y != null) n.y = L_.cleanPeerFrac(patch.y);
        if (patch.c != null) n.c = patch.c;
        n.v = Math.max(Date.now(), n.v + 1);
        this.broadcast({ type: 'desk-note', note: n });
        if (!skipSave) this.deskSave();
    };

    B.deskCycleColor = function (id) {
        const d = this.s && this.s.desk, n = d && d.notes[id];
        if (!n) return;
        this.deskEditNote(id, { c: (n.c + 1) % L_.NOTE_COLORS.length });
        this.deskRenderNote(n);
    };

    B.deskDeleteNote = function (id) {
        const d = this.s && this.s.desk, n = d && d.notes[id];
        if (!n) return;
        const v = Math.max(Date.now(), n.v + 1);
        delete d.notes[id];
        d.gone[id] = v;
        this.deskPruneGone();
        const el = this.dx && this.dx.area.querySelector('.bc-dnote[data-id="' + id + '"]');
        if (el) el.remove();
        this.broadcast({ type: 'desk-del', id, v });
        this.deskToggleHint();
        this.deskSave();
    };

    B.deskSetPad = function (text) {
        const d = this.s && this.s.desk;
        if (!d) return;
        d.pad = { text: L_.cleanText(text, L_.LIMITS.padText), v: Math.max(Date.now(), d.pad.v + 1) };
        this.broadcast({ type: 'desk-pad', text: d.pad.text, v: d.pad.v });
        this.deskSave();
        this.deskToggleHint();
    };

    B.deskApplyNote = function (raw, now) {
        const d = this.s.desk;
        const n = L_.cleanNote(raw, now);
        if (!n) return false;
        if (d.gone[n.id] && d.gone[n.id] >= n.v) return false;
        const cur = d.notes[n.id];
        if (!cur && Object.keys(d.notes).length >= L_.LIMITS.notes) return false;
        if (!L_.mergeNote(cur, n)) return false;
        delete d.gone[n.id];
        d.notes[n.id] = n;
        this.deskRenderNote(n);
        return true;
    };

    B.deskApplyDel = function (id, v) {
        const d = this.s.desk;
        v = Number(v);
        if (!L_.isValidId(id) || !isFinite(v) || v <= 0 || v > Date.now() + 3600000) return false;
        const cur = d.notes[id];
        if (cur && v < cur.v) return false;
        if (d.gone[id] && d.gone[id] >= v) return false;
        delete d.notes[id];
        d.gone[id] = Math.round(v);
        this.deskPruneGone();
        const el = this.dx && this.dx.area.querySelector('.bc-dnote[data-id="' + id + '"]');
        if (el) el.remove();
        return true;
    };

    B.deskApplyPad = function (raw, now) {
        const d = this.s.desk, x = this.dx;
        const p = L_.cleanPad(raw, now);
        if (!p || p.v <= d.pad.v) return false;
        d.pad = p;
        if (x) {
            if (document.activeElement === x.pading) d.dirtyPad = p.text;
            else x.pading.value = p.text;
        }
        return true;
    };

    B.deskActivity = function () {
        const d = this.s && this.s.desk, x = this.dx;
        if (x && x.btn && d && !d.open) x.btn.classList.add('dot');
        this.deskToggleHint();
        this.deskSave();
    };

    B.onDeskData = function (conn, d) {
        const s = this.s, pid = conn.peer;
        if (!s || !s.inChat || !s.desk) return;
        const now = Date.now();
        let changed = false;
        if (d.type === 'desk-note') changed = this.deskApplyNote(d.note, now);
        else if (d.type === 'desk-del') changed = this.deskApplyDel(d.id, d.v);
        else if (d.type === 'desk-pad') changed = this.deskApplyPad({ text: d.text, v: d.v }, now);
        else if (d.type === 'desk-snap') {
            (Array.isArray(d.gone) ? d.gone : []).slice(0, GONE_MAX).forEach(g => { if (g && typeof g === 'object' && this.deskApplyDel(g.id, g.v)) changed = true; });
            (Array.isArray(d.notes) ? d.notes : []).slice(0, L_.LIMITS.notes).forEach(r => { if (this.deskApplyNote(r, now)) changed = true; });
            if (d.pad && this.deskApplyPad(d.pad, now)) changed = true;
        } else if (d.type === 'desk-cur') this.deskShowCursor(pid, L_.cleanPeerFrac(d.x), L_.cleanPeerFrac(d.y));
        if (changed) this.deskActivity();
    };

    B.deskShowCursor = function (pid, x, y) {
        const s = this.s, d = s && s.desk, dx = this.dx, mem = s && s.members[pid];
        if (!d || !dx || !d.open || !mem) return;
        let el = d.curs[pid];
        if (!el) {
            el = h('div', 'bc-dcur');
            const col = B.avatarColor(mem.avatar);
            el.style.setProperty('--cc', col);
            el.append(h('span', 'bc-dcur-a', '➤'), h('span', 'bc-dcur-n', mem.name || this.tx('unknown')));
            dx.layer.appendChild(el);
            d.curs[pid] = el;
        }
        el.style.left = (x * 100) + '%';
        el.style.top = (y * 100) + '%';
        el.classList.remove('bc-hidden');
        clearTimeout(d.timers[pid]);
        d.timers[pid] = setTimeout(() => { if (el) el.classList.add('bc-hidden'); }, 4000);
    };

    B.deskPeerReady = function (conn) {
        const s = this.s, d = s && s.desk;
        if (!d || !conn || !conn.open) return;
        const notes = Object.keys(d.notes).map(id => d.notes[id]);
        const gone = Object.keys(d.gone).slice(0, 50).map(id => ({ id, v: d.gone[id] }));
        if (!notes.length && !d.pad.text && !gone.length) return;
        this.sendTo(conn, { type: 'desk-snap', notes, gone, pad: d.pad });
    };

    B.deskOpen = function (open) {
        const s = this.s, d = s && s.desk, x = this.dx;
        if (!d || !x) return;
        d.open = open === undefined ? !d.open : !!open;
        x.wrap.classList.toggle('bc-hidden', !d.open);
        if (x.btn) { x.btn.classList.toggle('active', d.open); if (d.open) x.btn.classList.remove('dot'); }
        if (!d.open) Object.keys(d.curs).forEach(pid => { if (d.curs[pid]) d.curs[pid].classList.add('bc-hidden'); });
    };

    B.deskTogglePad = function () {
        const d = this.s && this.s.desk, x = this.dx;
        if (!d || !x) return;
        d.padOpen = !d.padOpen;
        x.pad.classList.toggle('bc-hidden', !d.padOpen);
        this.deskToggleHint();
        if (d.padOpen) x.pading.focus();
    };

    B.deskReset = function () {
        const s = this.s, d = s && s.desk, x = this.dx;
        if (d) {
            clearTimeout(d.saveT);
            Object.keys(d.timers).forEach(k => clearTimeout(d.timers[k]));
        }
        if (x) {
            x.wrap.classList.add('bc-hidden');
            x.area.querySelectorAll('.bc-dnote').forEach(n => n.remove());
            x.layer.textContent = '';
            x.pad.classList.add('bc-hidden');
            x.pading.value = '';
            if (x.btn) x.btn.classList.remove('active', 'dot');
        }
        if (s) s.desk = null;
    };

    const _onData = B.onData;
    B.onData = function (conn, d) {
        const s = this.s;
        if (s && d && typeof d === 'object' && DESK_TYPES.indexOf(d.type) >= 0 && s.conns[conn.peer] === conn) return this.onDeskData(conn, d);
        return _onData.apply(this, arguments);
    };

    const _onClick = ui.onClick;
    ui.onClick = function (e) {
        const r = _onClick.apply(this, arguments);
        const t = e.target.closest && e.target.closest('[data-bc]');
        if (!t || !this.root || !this.root.contains(t)) return r;
        const a = t.dataset.bc, id = t.dataset.id;
        if (a === 'desk-open') B.deskOpen();
        else if (a === 'desk-close') B.deskOpen(false);
        else if (a === 'desk-add') B.deskAddNote();
        else if (a === 'desk-pad') B.deskTogglePad();
        else if (a === 'desk-color') B.deskCycleColor(id);
        else if (a === 'desk-del') B.deskDeleteNote(id);
        else if (a === 'desk-wb') { B.deskOpen(false); B.openWhiteboard(); }
        return r;
    };

    const _showChat = ui.showChat;
    ui.showChat = function () {
        const was = this.s && this.s.inChat;
        _showChat.apply(this, arguments);
        if (was || !this.root || !this.s || !this.s.inChat) return;
        B.deskLoad();
        B.deskBuildUi();
        B.deskRenderAll();
    };

    const _leave = ui.leave;
    ui.leave = function () {
        B.deskReset();
        return _leave.apply(this, arguments);
    };
})();
