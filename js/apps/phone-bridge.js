(function () {
    'use strict';

    const T = (k, f, v) => (typeof t === 'function' ? t(k, f, v) : (v ? String(f).replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m)) : f));
    const E = (s) => (typeof LiteUI !== 'undefined' && LiteUI.esc) ? LiteUI.esc(s)
        : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LSKEY = (b) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b;

    const IMG_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
    const MAX_AUTO_FILES = 30;
    const MAX_AUTO_FILE = 15 * 1024 * 1024;
    const MAX_AUTO_TOTAL = 150 * 1024 * 1024;
    const MAX_TEXT = 600, MAX_CLIP = 20000, LOG_MAX = 40;
    const QUICK = () => [T('pbr.q_ok', 'Tamam'), T('pbr.q_later', 'Biraz sonra döneceğim'), T('pbr.q_thanks', 'Teşekkürler')];

    const PB = {
        draft: '',
        rate: { t0: 0, n: 0 },

        cfg: (function () {
            try { return Object.assign({ autoAccept: true }, JSON.parse(localStorage.getItem(LSKEY('berkeos_phonebridge_cfg')) || '{}')); }
            catch (e) { return { autoAccept: true }; }
        })(),
        _saveCfg: function () { try { localStorage.setItem(LSKEY('berkeos_phonebridge_cfg'), JSON.stringify(this.cfg)); } catch (e) {} },
        log: (function () {
            try { const a = JSON.parse(localStorage.getItem(LSKEY('berkeos_phonebridge_log')) || '[]'); return Array.isArray(a) ? a.slice(-LOG_MAX) : []; }
            catch (e) { return []; }
        })(),
        _saveLog: function () {
            try {
                const safe = this.log.slice(-LOG_MAX).map(e => e.kind === 'clip'
                    ? { dir: e.dir, kind: 'clip', t: e.t, text: T('pbr.clip_logged', 'Pano metni ({n} karakter)', { n: (e.full || e.text || '').length }) }
                    : e);
                localStorage.setItem(LSKEY('berkeos_phonebridge_log'), JSON.stringify(safe));
            } catch (e) {}
        },
        _push: function (dir, kind, text, extra) {
            this.log.push(Object.assign({ dir, kind, text: String(text).slice(0, kind === 'clip' ? 300 : MAX_TEXT), t: Date.now(), full: kind === 'clip' ? String(text) : undefined }, extra || {}));
            if (this.log.length > LOG_MAX) this.log.splice(0, this.log.length - LOG_MAX);
            this._saveLog();
            this._refresh();
        },

        _ad: function () { return (typeof AirDrop !== 'undefined') ? AirDrop : null; },
        _conn: function () { const a = this._ad(); return a && a.conn && a.conn.state === 'open' && a.conn.dc && a.conn.dc.readyState === 'open' ? a.conn : null; },
        _send: function (o) { try { const c = this._conn(); if (c) { c.dc.send(JSON.stringify(o)); return true; } } catch (e) {} return false; },
        _peerName: function () { const c = this._conn(); return (c && c.peer && c.peer.name) || T('pbr.device', 'Diğer cihaz'); },
        _refresh: function () { try { const a = this._ad(); if (a) a._refresh(); } catch (e) {} },
        _limited: function () {
            const now = Date.now();
            if (now - this.rate.t0 > 60000) { this.rate.t0 = now; this.rate.n = 0; }
            return ++this.rate.n > 20;
        },

        shouldAutoAccept: function (tr) {
            if (!this.cfg.autoAccept || !this._conn() || !tr || !Array.isArray(tr.files)) return false;
            if (tr.files.length < 1 || tr.files.length > MAX_AUTO_FILES || tr.total > MAX_AUTO_TOTAL) return false;
            return tr.files.every(f => IMG_EXT.test(f.path) && f.size > 0 && f.size <= MAX_AUTO_FILE);
        },
        targetPath: function () {
            let user = 'Berke'; try { user = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
            const users = VirtualFS.root.children['Kullanıcılar'];
            const homeName = (users && users.children && (users.children[VirtualFS.homeName()] ? VirtualFS.homeName() : (users.children[user] ? user : 'Berke'))) || 'Berke';
            return ['Kullanıcılar', homeName, 'Resimler', 'Telefon'];
        },
        targetDir: function () {
            let n = VirtualFS.root;
            for (const seg of this.targetPath()) {
                if (!n.children[seg] || n.children[seg].type !== 'folder') n.children[seg] = { type: 'folder', children: {} };
                n = n.children[seg];
            }
            return n;
        },
        _nodeAt: function (path, name) {
            let n = VirtualFS.root;
            for (const seg of path) { n = n && n.children && n.children[seg]; }
            return n && n.children ? n.children[name] : null;
        },
        openSaved: function (path, name) {
            const node = this._nodeAt(path, name);
            if (node && node.type === 'file' && typeof photoViewerOpenFile === 'function') photoViewerOpenFile(name, path.slice(), node.content);
        },
        openFolder: function () {
            try { VirtualFS.currentPath = this.targetPath(); openApp('explorer'); if (typeof renderExplorer === 'function') setTimeout(() => { try { renderExplorer(); } catch (e) {} }, 250); } catch (e) {}
        },
        onPhotosReceived: function (tr) {
            const saved = (tr.saved || []).slice();
            const n = saved.length || (tr.done || []).length;
            if (!n) return;
            this._push('in', 'photo', T('pbr.photos_in', '{n} fotoğraf', { n }), { files: saved.slice(0, 6).map(s => s.name) });
            const first = saved[0];
            const actions = [];
            if (first) actions.push({ label: T('pbr.open', 'Aç'), onClick: () => PB.openSaved(first.path, first.name) });
            actions.push({ label: T('pbr.open_folder', 'Klasörü aç'), onClick: () => PB.openFolder() });
            try { showNotification('📷 ' + T('pbr.title', 'Telefon Köprüsü'), T('pbr.photos_from', '{name} cihazından {n} fotoğraf geldi (Resimler/Telefon).', { name: tr.peer || this._peerName(), n }), '📷', false, { actions }); } catch (e) {}
        },

        onMessage: function (c, m) {
            if (this._limited()) return;
            if (m.t === 'pb-msg') {
                const text = String(m.text || '').slice(0, MAX_TEXT).trim();
                if (!text) return;
                this._push('in', 'msg', text);
                const name = (c && c.peer && c.peer.name) || this._peerName();
                const quick = QUICK();
                try {
                    showNotification('📱 ' + name, text, '📱', false, { actions: [
                        { label: T('pbr.reply', 'Yanıtla'), onClick: () => PB.focusReply() },
                        { label: quick[0], onClick: () => PB.sendMessage(quick[0], 'reply') },
                        { label: quick[1], onClick: () => PB.sendMessage(quick[1], 'reply') }
                    ] });
                } catch (e) {}
                this._systemNotify(name, text);
            } else if (m.t === 'pb-clip') {
                const text = String(m.text || '').slice(0, MAX_CLIP);
                if (!text) return;
                this._push('in', 'clip', text);
                const name = (c && c.peer && c.peer.name) || this._peerName();
                try {
                    showNotification('📋 ' + name, T('pbr.clip_in', 'Pano metni geldi ({n} karakter)', { n: text.length }), '📋', false, { actions: [
                        { label: T('pbr.copy', 'Kopyala'), onClick: () => PB.copyClip(text) }
                    ] });
                } catch (e) {}
            }
        },
        _systemNotify: function (title, body) {
            try {
                if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
                    new Notification(title, { body, tag: 'berkeos-phonebridge' });
                    if (navigator.vibrate) navigator.vibrate(120);
                }
            } catch (e) {}
        },
        askNotifPermission: function () {
            try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(() => this._refresh()); } catch (e) {}
        },
        sendMessage: function (text, kind) {
            text = String(text || '').trim().slice(0, MAX_TEXT);
            if (!text) return false;
            if (!this._send({ t: 'pb-msg', text, kind: kind === 'reply' ? 'reply' : 'note' })) { this._toast(T('pbr.not_connected', 'Önce bir cihazla bağlan.')); return false; }
            this._push('out', 'msg', text);
            return true;
        },
        sendDraft: function () {
            const ok = this.sendMessage(this.draft, 'note');
            if (ok) { this.draft = ''; this._refresh(); }
        },
        focusReply: function () {
            try { const a = this._ad(); if (a) a.open(); } catch (e) {}
            setTimeout(() => { const i = document.getElementById('pbr-input'); if (i) i.focus(); }, 400);
        },
        sendClipboard: async function () {
            try {
                const txt = String(await navigator.clipboard.readText() || '').slice(0, MAX_CLIP);
                if (!txt) { this._toast(T('pbr.clip_empty', 'Pano boş.')); return; }
                if (this._send({ t: 'pb-clip', text: txt })) { this._push('out', 'clip', txt); this._toast(T('pbr.clip_sent', 'Pano gönderildi.')); }
                else this._toast(T('pbr.not_connected', 'Önce bir cihazla bağlan.'));
            } catch (e) { this._toast(T('pbr.clip_denied', 'Panoyu okuma izni verilmedi.')); }
        },
        copyClip: async function (text) {
            try { await navigator.clipboard.writeText(text); this._toast(T('pbr.copied', 'Kopyalandı.')); }
            catch (e) { this._toast(T('pbr.copy_fail', 'Kopyalanamadı; metni panelden seçip kopyala.')); }
        },
        copyLogClip: function (i) { const e = this.log[i]; if (e && e.full) this.copyClip(e.full); },
        _toast: function (msg) { try { LiteUI.notify('📱 ' + T('pbr.title', 'Telefon Köprüsü'), msg, '📱', true); } catch (e) {} },

        pickPhotos: function (camera) {
            if (!this._conn()) { this._toast(T('pbr.not_connected', 'Önce bir cihazla bağlan.')); return; }
            const i = document.createElement('input');
            i.type = 'file'; i.accept = 'image/*'; i.multiple = !camera;
            if (camera) i.setAttribute('capture', 'environment');
            i.onchange = () => {
                const files = Array.from(i.files || []).filter(f => f.type.startsWith('image/') || IMG_EXT.test(f.name));
                if (!files.length) return;
                const a = this._ad(); if (!a) return;
                a._sendFileList(files);
                this._push('out', 'photo', T('pbr.photos_out', '{n} fotoğraf gönderiliyor', { n: files.length }));
            };
            i.click();
        },

        panelHtml: function () {
            const touch = (navigator.maxTouchPoints || 0) > 0;
            const notifBtn = ('Notification' in window && Notification.permission === 'default')
                ? `<button class="lite-btn small" onclick="PhoneBridge.askNotifPermission()">${E(T('pbr.allow_notif', 'Bildirimlere izin ver'))}</button>` : '';
            const fmt = (ts) => { try { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
            const items = this.log.slice(-6).map((e, idx, arr) => {
                const realIdx = this.log.length - arr.length + idx;
                const who = e.dir === 'in' ? E(T('pbr.them', 'Karşı cihaz')) : E(T('pbr.me', 'Ben'));
                const icon = e.kind === 'photo' ? '📷' : e.kind === 'clip' ? '📋' : '💬';
                const act = (e.kind === 'clip' && e.dir === 'in' && e.full) ? ` <button class="lite-btn small" onclick="PhoneBridge.copyLogClip(${realIdx})">${E(T('pbr.copy', 'Kopyala'))}</button>` : '';
                return `<div style="display:flex;gap:6px;align-items:flex-start;font-size:12.5px;margin:3px 0;opacity:${e.dir === 'in' ? 1 : .75}">
                    <span>${icon}</span><div style="flex:1;min-width:0;word-break:break-word"><b>${who}</b> <span style="opacity:.55">${E(fmt(e.t))}</span><br>${E(e.text)}${act}</div></div>`;
            }).join('');
            const last = this.log[this.log.length - 1];
            const quick = (last && last.dir === 'in' && last.kind === 'msg')
                ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${QUICK().map((q, i) => `<button class="lite-btn small" onclick="PhoneBridge.sendMessage(PhoneBridge._q(${i}),'reply')">${E(q)}</button>`).join('')}</div>` : '';
            return `<div class="bd2-peer" style="margin-top:8px;flex-direction:column;align-items:stretch;gap:8px">
                <div><div style="font-weight:600">📱 ${E(T('pbr.title', 'Telefon Köprüsü'))}</div>
                <div class="bd2-status">${E(T('pbr.desc', 'Fotoğraf, mesaj ve pano gönder. Gelen fotoğraflar Resimler/Telefon klasörüne iner.'))}</div></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button class="lite-btn primary small" onclick="PhoneBridge.pickPhotos(false)">📷 ${E(T('pbr.send_photos', 'Fotoğraf gönder'))}</button>
                    ${touch ? `<button class="lite-btn small" onclick="PhoneBridge.pickPhotos(true)">📸 ${E(T('pbr.camera', 'Kamera'))}</button>` : ''}
                    <button class="lite-btn small" onclick="PhoneBridge.sendClipboard()">📋 ${E(T('pbr.send_clip', 'Panoyu gönder'))}</button>
                    <button class="lite-btn small" onclick="PhoneBridge.openFolder()">📁 ${E(T('pbr.open_folder', 'Klasörü aç'))}</button>
                    ${notifBtn}
                </div>
                <label style="display:flex;gap:8px;align-items:center;font-size:12.5px;cursor:pointer"><input type="checkbox" ${this.cfg.autoAccept ? 'checked' : ''} onchange="PhoneBridge.setAuto(this.checked)"> ${E(T('pbr.auto', 'Gelen fotoğrafları otomatik al (yalnızca görseller, 15 MB’a kadar)'))}</label>
                <div style="display:flex;gap:6px"><input class="lite-input" id="pbr-input" maxlength="${MAX_TEXT}" style="flex:1" value="${E(this.draft)}" placeholder="${E(T('pbr.msg_ph', 'Karşı cihaza mesaj yaz…'))}" oninput="PhoneBridge.draft=this.value" onkeydown="if(event.key==='Enter'){PhoneBridge.sendDraft();}">
                    <button class="lite-btn small primary" onclick="PhoneBridge.sendDraft()">${E(T('pbr.send', 'Gönder'))}</button></div>
                ${items ? `<div style="border-top:1px solid rgba(255,255,255,.08);padding-top:6px">${items}${quick}</div>` : ''}
            </div>`;
        },
        _q: function (i) { return QUICK()[i] || ''; },
        setAuto: function (on) { this.cfg.autoAccept = !!on; this._saveCfg(); }
    };

    window.PhoneBridge = PB;
})();
