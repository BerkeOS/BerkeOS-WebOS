
const BerkeRemote = {
    role: null,
    ctl: false,
    stream: null,
    sender: null,
    _ui: null,
    _lastPtr: 0,
    _down: null,

    _conn: function () { const c = (typeof AirDrop !== 'undefined') && AirDrop.conn; return (c && c.state === 'open' && c.dc && c.dc.readyState === 'open') ? c : null; },
    _send: function (o) { try { const c = this._conn(); if (c) c.dc.send(JSON.stringify(o)); } catch (e) {  } },
    _peerName: function () { const c = this._conn(); return c ? String(c.peer && c.peer.name || '?') : '?'; },
    _esc: function (s) { return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); },

    panelHtml: function () {
        const busy = !!this.role;
        return `<div class="bd2-peer" style="margin-top:8px;flex-wrap:wrap">
            <div style="flex:1;min-width:180px"><div style="font-weight:600">${tl('l.berke_remote.remote_screen')}</div>
            <div class="bd2-status">${this.role === 'host' ? tl('l.berke_remote.you_are_sharing_your_screen') : this.role === 'viewer' ? tl('l.berke_remote.you_are_watching_the_other_screen') : tl('l.berke_remote.share_your_screen_or_ask_for_theirs')}</div></div>
            ${this.role === 'host' ? `<button class="lite-btn small danger" onclick="BerkeRemote.stop()">${tl('l.berke_remote.stop_sharing')}</button>` :
              `<button class="lite-btn primary small" ${busy ? 'disabled' : ''} onclick="BerkeRemote.startShare()">${tl('l.berke_remote.share_my_screen')}</button>
               <button class="lite-btn small" ${busy ? 'disabled' : ''} onclick="BerkeRemote.requestView()">${tl('l.berke_remote.ask_for_their_screen')}</button>`}
        </div>`;
    },
    _refresh: function () { try { if (typeof AirDrop !== 'undefined') AirDrop._refresh(); } catch (e) {  } },

    _ask: function (title, text, buttons) {
        return new Promise(resolve => {
            const ov = document.createElement('div');
            ov.id = 'berke-remote-ask';
            ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif';
            const box = document.createElement('div');
            box.style.cssText = 'background:#12182b;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:18px 20px;max-width:min(380px,92vw);box-shadow:0 20px 60px rgba(0,0,0,.6)';
            box.innerHTML = `<div style="font-weight:800;font-size:16px;margin-bottom:8px">${this._esc(title)}</div><div style="opacity:.85;font-size:13.5px;line-height:1.45;margin-bottom:14px">${this._esc(text)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"></div>`;
            const row = box.lastChild;
            buttons.forEach(([id, label, kind]) => {
                const b = document.createElement('button');
                b.textContent = label;
                b.style.cssText = 'padding:8px 14px;border-radius:9px;border:0;cursor:pointer;font:700 13px system-ui;color:#fff;background:' + (kind === 'ok' ? '#1d78e6' : kind === 'bad' ? '#c0392b' : 'rgba(255,255,255,.14)');
                b.onclick = () => { ov.remove(); resolve(id); };
                row.appendChild(b);
            });
            ov.appendChild(box);
            document.body.appendChild(ov);
        });
    },

    startShare: async function () {
        const c = this._conn();
        if (!c) return;
        if (this.role) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
            if (typeof LiteUI !== 'undefined') LiteUI.notify('BerkeRemote', tl('l.berke_remote.this_browser_does_not_support_screen'), '🖥️', true);
            return;
        }
        let stream;
        try {
            stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
        } catch (e) { return; }
        if (!this._conn()) { stream.getTracks().forEach(t => t.stop()); return; }
        this.role = 'host'; this.stream = stream; this.ctl = false;
        const track = stream.getVideoTracks()[0];
        try { track.contentHint = 'detail'; } catch (e) {  }
        track.onended = () => { if (this.role === 'host') this.stop(); };
        const pc = c.pc;
        try {
            this.sender = pc.addTrack(track, stream);
            try {
                const p = this.sender.getParameters(); p.encodings = p.encodings && p.encodings.length ? p.encodings : [{}];
                p.encodings[0].maxBitrate = 3000000; p.degradationPreference = 'balanced';
                this.sender.setParameters(p).catch(() => {});
            } catch (e) {  }
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            this._send({ t: 'rm-offer', sdp: pc.localDescription.sdp, w: innerWidth, h: innerHeight });
        } catch (e) { console.warn('BerkeRemote offer', e); this.stop(); return; }
        this._showBanner();
        this._refresh();
    },
    _showBanner: function () {
        this._hideBanner();
        const b = document.createElement('div');
        b.id = 'berke-remote-banner';
        b.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:2147482000;display:flex;align-items:center;gap:10px;padding:7px 8px 7px 14px;border-radius:30px;background:rgba(200,30,30,.94);color:#fff;font:700 13px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)';
        b.innerHTML = `<span id="berke-remote-state"></span><button style="padding:6px 14px;border:0;border-radius:20px;background:#fff;color:#a01818;font:800 12px system-ui;cursor:pointer">${tl('l.berke_remote.stop')}</button>`;
        b.lastChild.onclick = () => this.stop();
        document.body.appendChild(b);
        this._bannerText();
        const cur = document.createElement('div');
        cur.id = 'berke-remote-cursor';
        cur.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(255,80,80,.35);border:2px solid #ff5050;z-index:2147481000;pointer-events:none;display:none;box-shadow:0 0 12px rgba(255,80,80,.8)';
        document.body.appendChild(cur);
    },
    _bannerText: function () {
        const s = document.getElementById('berke-remote-state');
        if (s) s.textContent = (this.ctl ? tl('l.berke_remote.remote_control_on') : tl('l.berke_remote.sharing_screen')) + this._peerName();
    },
    _hideBanner: function () { ['berke-remote-banner', 'berke-remote-cursor'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); },

    onTrack: function (c, e) {
        if (!e.track || e.track.kind !== 'video') return;
        this.role = 'viewer'; this.ctl = false;
        this._openViewer(e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]));
        this._refresh();
    },
    requestView: function () { if (this._conn() && !this.role) this._send({ t: 'rm-req' }); },
    requestControl: function () { this._send({ t: 'rm-ctlreq' }); this._viewerNote(tl('l.berke_remote.waiting_for_control_permission')); },

    _viewerNote: function (txt) { const n = document.getElementById('brv-note'); if (n) { n.textContent = txt; n.style.opacity = txt ? '1' : '0'; clearTimeout(this._noteT); this._noteT = setTimeout(() => { n.style.opacity = '0'; }, 3500); } },

    _openViewer: function (stream) {
        this._closeViewer();
        const ov = document.createElement('div');
        ov.id = 'berke-remote-view';
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;background:#05070f;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#fff;touch-action:none;user-select:none;-webkit-user-select:none';
        ov.innerHTML = `<div id="brv-bar" style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(18,24,43,.96);flex-wrap:wrap;position:relative;z-index:2">
                <b style="font-size:14px;flex:1;min-width:120px">${this._esc(this._peerName())}</b>
                <button id="brv-ctl" class="brv-b">${tl('l.berke_remote.request_control')}</button>
                <button id="brv-kb" class="brv-b" style="display:none">${tl('l.berke_remote.keyboard')}</button>
                <button id="brv-fs" class="brv-b">${tl('l.berke_remote.fullscreen')}</button>
                <button id="brv-x" class="brv-b" style="background:#c0392b">${tl('l.airdrop.close')}</button></div>
            <div id="brv-stage" style="flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden">
                <video id="brv-video" autoplay playsinline muted style="max-width:100%;max-height:100%;background:#000;touch-action:none"></video>
                <div id="brv-cur" style="position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2px solid #4cf;background:rgba(0,200,255,.3);pointer-events:none;display:none"></div>
                <div id="brv-note" style="position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(0,0,0,.75);padding:7px 14px;border-radius:20px;font-size:13px;opacity:0;transition:opacity .25s;pointer-events:none"></div>
            </div>
            <input id="brv-in" autocomplete="off" autocapitalize="off" spellcheck="false" style="position:absolute;left:-1000px;top:0;opacity:0;width:10px">
            <style>.brv-b{padding:7px 12px;border:0;border-radius:9px;background:rgba(255,255,255,.14);color:#fff;font:700 12.5px system-ui;cursor:pointer}.brv-b:disabled{opacity:.4}</style>`;
        document.body.appendChild(ov);
        const v = ov.querySelector('#brv-video');
        v.srcObject = stream;
        v.play().catch(() => {});
        stream.onremovetrack = () => {  };
        ov.querySelector('#brv-x').onclick = () => this.stop();
        ov.querySelector('#brv-ctl').onclick = () => this.requestControl();
        ov.querySelector('#brv-fs').onclick = () => { try { (document.fullscreenElement ? document.exitFullscreen() : ov.requestFullscreen()); } catch (e) {  } };
        ov.querySelector('#brv-kb').onclick = () => { const i = ov.querySelector('#brv-in'); i.style.left = '0'; i.focus(); setTimeout(() => { i.style.left = '-1000px'; }, 50); };
        this._wireViewerInput(ov, v);
        this._ui = ov;
    },
    _closeViewer: function () { if (this._ui) { try { this._ui.querySelector('video').srcObject = null; } catch (e) {  } this._ui.remove(); this._ui = null; } },

    _norm: function (v, cx, cy) {
        const r = v.getBoundingClientRect();
        const vw = v.videoWidth || r.width, vh = v.videoHeight || r.height;
        const sc = Math.min(r.width / vw, r.height / vh), w = vw * sc, h = vh * sc;
        const ox = r.left + (r.width - w) / 2, oy = r.top + (r.height - h) / 2;
        return { x: Math.min(1, Math.max(0, (cx - ox) / w)), y: Math.min(1, Math.max(0, (cy - oy) / h)) };
    },
    _wireViewerInput: function (ov, v) {
        const stage = ov.querySelector('#brv-stage'), cur = ov.querySelector('#brv-cur'), inp = ov.querySelector('#brv-in');
        const ptrs = new Map(); let lpT = null, moved = false, lastMove = 0, twoY = null;
        const send = (o) => { if (this.ctl) this._send(o); };
        const showCur = (cx, cy) => { const r = stage.getBoundingClientRect(); cur.style.display = 'block'; cur.style.left = (cx - r.left) + 'px'; cur.style.top = (cy - r.top) + 'px'; };
        stage.addEventListener('pointerdown', (e) => {
            if (!this.ctl) { this._viewerNote(tl('l.berke_remote.view_only_request_control')); return; }
            try { stage.setPointerCapture(e.pointerId); } catch (er) {  }
            ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
            moved = false;
            if (ptrs.size === 2) { clearTimeout(lpT); twoY = null; return; }
            const n = this._norm(v, e.clientX, e.clientY);
            showCur(e.clientX, e.clientY);
            send({ t: 'rm-ptr', k: 'down', x: n.x, y: n.y, b: e.button === 2 ? 2 : 0 });
            if (e.pointerType === 'touch') lpT = setTimeout(() => { if (!moved) { send({ t: 'rm-ptr', k: 'ctx', x: n.x, y: n.y }); this._down = 'ctx'; } }, 650);
        });
        stage.addEventListener('pointermove', (e) => {
            const down = ptrs.has(e.pointerId);
            if (!this.ctl) return;
            if (down) { const p = ptrs.get(e.pointerId); if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) { moved = true; clearTimeout(lpT); } }
            if (ptrs.size >= 2) {
                const ys = [...ptrs.keys()].map(id => id === e.pointerId ? e.clientY : ptrs.get(id).y);
                const avg = (ys[0] + ys[1]) / 2;
                if (twoY != null) { const n = this._norm(v, e.clientX, e.clientY); send({ t: 'rm-ptr', k: 'wheel', x: n.x, y: n.y, dx: 0, dy: -(avg - twoY) * 2 }); }
                twoY = avg; const p = ptrs.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
                return;
            }
            const now = performance.now(); if (now - lastMove < 16) return; lastMove = now;
            const n = this._norm(v, e.clientX, e.clientY);
            showCur(e.clientX, e.clientY);
            send({ t: 'rm-ptr', k: 'move', x: n.x, y: n.y, d: down ? 1 : 0 });
        });
        const up = (e) => {
            if (!ptrs.has(e.pointerId)) return;
            ptrs.delete(e.pointerId); clearTimeout(lpT); twoY = null;
            if (!this.ctl) return;
            if (ptrs.size === 0) {
                const n = this._norm(v, e.clientX, e.clientY);
                if (this._down === 'ctx') { this._down = null; send({ t: 'rm-ptr', k: 'cancel' }); }
                else send({ t: 'rm-ptr', k: 'up', x: n.x, y: n.y, b: e.button === 2 ? 2 : 0 });
            }
        };
        stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
        stage.addEventListener('contextmenu', (e) => { e.preventDefault(); });
        stage.addEventListener('dblclick', (e) => { const n = this._norm(v, e.clientX, e.clientY); send({ t: 'rm-ptr', k: 'dbl', x: n.x, y: n.y }); });
        stage.addEventListener('wheel', (e) => { if (!this.ctl) return; e.preventDefault(); const n = this._norm(v, e.clientX, e.clientY); send({ t: 'rm-ptr', k: 'wheel', x: n.x, y: n.y, dx: e.deltaX, dy: e.deltaY }); }, { passive: false });
        ov.addEventListener('keydown', (e) => {
            if (!this.ctl || e.target === inp && e.key.length === 1) return;
            if (e.key === 'Escape' && document.fullscreenElement) return;
            e.preventDefault();
            if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) this._send({ t: 'rm-text', s: e.key });
            else this._send({ t: 'rm-key', k: 'down', key: e.key, code: e.code, sh: e.shiftKey, ct: e.ctrlKey, al: e.altKey, me: e.metaKey });
        });
        ov.addEventListener('keyup', (e) => { if (!this.ctl || e.key.length === 1 && !e.ctrlKey) return; this._send({ t: 'rm-key', k: 'up', key: e.key, code: e.code, sh: e.shiftKey, ct: e.ctrlKey, al: e.altKey, me: e.metaKey }); });
        inp.addEventListener('input', () => { if (!this.ctl) { inp.value = ''; return; } if (inp.value) this._send({ t: 'rm-text', s: inp.value.slice(0, 200) }); inp.value = ''; });
        ov.tabIndex = 0; ov.focus();
    },
    _setViewerCtl: function (on) {
        this.ctl = !!on;
        const b = document.getElementById('brv-ctl'), kb = document.getElementById('brv-kb');
        if (b) { b.textContent = on ? tl('l.berke_remote.control_on') : tl('l.berke_remote.request_control_2'); b.style.background = on ? '#1d78e6' : ''; }
        if (kb) kb.style.display = on ? '' : 'none';
        this._viewerNote(on ? tl('l.berke_remote.control_granted') : tl('l.berke_remote.control_off_view_only'));
    },

    onMessage: async function (c, m) {
        switch (m.t) {
            case 'rm-req': {
                if (this.role) { this._send({ t: 'rm-busy' }); return; }
                const r = await this._ask(tl('l.berke_remote.screen_share_request'),
                    this._peerName() + ' ' + tl('l.berke_remote.wants_to_see_your_screen_share_it'),
                    [['no', tl('l.berke_remote.decline'), 'bad'], ['yes', tl('l.berke_remote.share'), 'ok']]);
                if (r === 'yes') this.startShare(); else this._send({ t: 'rm-no' });
                break;
            }
            case 'rm-no': this._viewerNote(tl('l.berke_remote.request_declined')); if (typeof LiteUI !== 'undefined') LiteUI.notify('BerkeRemote', tl('l.berke_remote.request_declined'), '🖥️', true); break;
            case 'rm-busy': if (typeof LiteUI !== 'undefined') LiteUI.notify('BerkeRemote', tl('l.berke_remote.the_other_side_is_busy'), '🖥️', true); break;
            case 'rm-offer': {
                if (this.role === 'host') return;
                const pc = c.pc;
                try {
                    await pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp || '').slice(0, 200000) });
                    const ans = await pc.createAnswer();
                    await pc.setLocalDescription(ans);
                    this._send({ t: 'rm-answer', sdp: pc.localDescription.sdp });
                } catch (e) { console.warn('BerkeRemote answer', e); }
                break;
            }
            case 'rm-answer': {
                if (this.role !== 'host') return;
                try { await c.pc.setRemoteDescription({ type: 'answer', sdp: String(m.sdp || '').slice(0, 200000) }); } catch (e) { console.warn('BerkeRemote setAnswer', e); }
                break;
            }
            case 'rm-ctlreq': {
                if (this.role !== 'host') return;
                const r = await this._ask(tl('l.berke_remote.remote_control_request'),
                    this._peerName() + ' ' + tl('l.berke_remote.wants_to_control_berkeos_remotely_mo'),
                    [['no', tl('l.berke_remote.view_only'), ''], ['yes', tl('l.berke_remote.allow'), 'ok']]);
                this.ctl = r === 'yes'; this._send({ t: 'rm-ctl', on: this.ctl }); this._bannerText();
                break;
            }
            case 'rm-ctl': if (this.role === 'viewer') this._setViewerCtl(!!m.on); break;
            case 'rm-ptr': this._execPtr(m); break;
            case 'rm-text': this._execText(m); break;
            case 'rm-key': this._execKey(m); break;
            case 'rm-stop': this.reset(); this._refresh(); break;
        }
    },

    _pt: function (m) {
        const x = Number(m.x), y = Number(m.y);
        if (!isFinite(x) || !isFinite(y)) return null;
        return { px: Math.round(Math.min(1, Math.max(0, x)) * (innerWidth - 1)), py: Math.round(Math.min(1, Math.max(0, y)) * (innerHeight - 1)) };
    },
    _target: function (px, py) {
        const el = document.elementFromPoint(px, py) || document.body;
        if (el.closest && el.closest('#berke-remote-banner, #berke-remote-ask')) return null;
        return el;
    },
    _fire: function (el, type, px, py, extra) {
        const o = Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, screenX: px, screenY: py, button: 0, buttons: 0 }, extra || {});
        try {
            if (type.indexOf('pointer') === 0) el.dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 7, pointerType: 'mouse', isPrimary: true }, o)));
            else el.dispatchEvent(new MouseEvent(type, o));
        } catch (e) {  }
    },
    _cursor: function (px, py) { const c = document.getElementById('berke-remote-cursor'); if (c) { c.style.display = 'block'; c.style.left = px + 'px'; c.style.top = py + 'px'; } },
    _scrollParent: function (el) {
        while (el && el !== document.body && el !== document.documentElement) {
            const s = getComputedStyle(el);
            if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
            if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return el;
            el = el.parentElement;
        }
        return null;
    },
    _execPtr: function (m) {
        if (this.role !== 'host' || !this.ctl || !m || typeof m.k !== 'string') return;
        const now = performance.now();
        if (m.k === 'move' && now - this._lastPtr < 12) return;
        this._lastPtr = now;
        if (m.k === 'cancel') { this._dn = null; return; }
        const p = this._pt(m); if (!p) return;
        const { px, py } = p;
        this._cursor(px, py);
        const el = this._target(px, py); if (!el) return;
        const btn = m.b === 2 ? 2 : 0, btns = btn === 2 ? 2 : 1;
        switch (m.k) {
            case 'move': this._fire(el, 'pointermove', px, py, { buttons: m.d ? 1 : 0 }); this._fire(el, 'mousemove', px, py, { buttons: m.d ? 1 : 0 }); break;
            case 'down':
                this._dn = { x: px, y: py, el, btn };
                this._fire(el, 'pointerdown', px, py, { button: btn, buttons: btns }); this._fire(el, 'mousedown', px, py, { button: btn, buttons: btns });
                try { const f = el.closest && el.closest('input,textarea,select,[contenteditable="true"],button,a,[tabindex]'); if (f && f.focus) f.focus({ preventScroll: true }); } catch (e) {  }
                break;
            case 'up': {
                const d = this._dn; this._dn = null;
                this._fire(el, 'pointerup', px, py, { button: btn }); this._fire(el, 'mouseup', px, py, { button: btn });
                if (d && Math.hypot(px - d.x, py - d.y) < 14) {
                    if (btn === 2) this._fire(el, 'contextmenu', px, py, { button: 2, buttons: 2 });
                    else this._fire(el, 'click', px, py, { detail: 1 });
                }
                break;
            }
            case 'ctx': this._fire(el, 'contextmenu', px, py, { button: 2, buttons: 2 }); break;
            case 'dbl': this._fire(el, 'dblclick', px, py, { detail: 2 }); break;
            case 'wheel': {
                const dx = Math.max(-2000, Math.min(2000, Number(m.dx) || 0)), dy = Math.max(-2000, Math.min(2000, Number(m.dy) || 0));
                let prevented = false;
                try { const ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, deltaX: dx, deltaY: dy, deltaMode: 0 }); el.dispatchEvent(ev); prevented = ev.defaultPrevented; } catch (e) {  }
                if (!prevented) { const sp = this._scrollParent(el); if (sp) sp.scrollBy({ left: dx, top: dy, behavior: 'auto' }); }
                break;
            }
        }
    },
    _execText: function (m) {
        if (this.role !== 'host' || !this.ctl || typeof m.s !== 'string') return;
        const s = m.s.slice(0, 200), a = document.activeElement;
        if (!a || a === document.body) return;
        try { if (!document.execCommand('insertText', false, s) && 'value' in a) { a.value += s; a.dispatchEvent(new Event('input', { bubbles: true })); } } catch (e) {  }
    },
    _execKey: function (m) {
        if (this.role !== 'host' || !this.ctl || typeof m.key !== 'string' || m.key.length > 20) return;
        const a = document.activeElement || document.body;
        const init = { key: m.key, code: String(m.code || '').slice(0, 20), shiftKey: !!m.sh, ctrlKey: !!m.ct, altKey: !!m.al, metaKey: !!m.me, bubbles: true, cancelable: true, composed: true, view: window };
        let cancelled = false;
        try { cancelled = !a.dispatchEvent(new KeyboardEvent(m.k === 'up' ? 'keyup' : 'keydown', init)); } catch (e) {  }
        if (m.k === 'up' || cancelled) return;
        const editable = a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName);
        if (!editable) { if (m.key === 'Enter' && /^(BUTTON|A)$/.test(a.tagName)) a.click(); return; }
        try {
            if (m.key === 'Backspace') document.execCommand('delete');
            else if (m.key === 'Delete') document.execCommand('forwardDelete');
            else if (m.key === 'Enter') { if (a.tagName === 'TEXTAREA' || a.isContentEditable) document.execCommand('insertText', false, '\n'); }
            else if ((m.key === 'ArrowLeft' || m.key === 'ArrowRight') && typeof a.selectionStart === 'number') { const d = m.key === 'ArrowLeft' ? -1 : 1, p = Math.max(0, Math.min(a.value.length, (d < 0 ? a.selectionStart : a.selectionEnd) + d)); a.setSelectionRange(p, p); }
        } catch (e) {  }
    },

    stop: function () {
        this._send({ t: 'rm-stop' });
        this.reset();
        this._refresh();
    },
    reset: function () {
        if (this.stream) { try { this.stream.getTracks().forEach(t => t.stop()); } catch (e) {  } this.stream = null; }
        if (this.sender) { try { const c = this._conn(); if (c) c.pc.removeTrack(this.sender); } catch (e) {  } this.sender = null; }
        this._hideBanner(); this._closeViewer();
        const ask = document.getElementById('berke-remote-ask'); if (ask) ask.remove();
        this.role = null; this.ctl = false; this._dn = null;
    }
};
