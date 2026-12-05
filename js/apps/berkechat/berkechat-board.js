Object.assign(BerkeChat, {
    WB_MAX_SEGS: 8000,
    WB_SYNC_SEGS: 5000,
    WB_BATCH_MAX: 200,
    WB_THROTTLE_MS: 16,

    wbNum: function(n) { n = Number(n); return isFinite(n) ? Math.min(1, Math.max(0, n)) : null; },
    wbColor: function(c) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : null; },
    wbSize: function(z) { z = Number(z); return isFinite(z) ? Math.min(40, Math.max(1, z)) : null; },
    wbCleanSeg: function(g) {
        if (!g || typeof g !== 'object') return null;
        const a = this.wbNum(g.prevX), b = this.wbNum(g.prevY), x = this.wbNum(g.x), y = this.wbNum(g.y);
        const color = this.wbColor(g.color), size = this.wbSize(g.size);
        if (a === null || b === null || x === null || y === null || !color || size === null) return null;
        return { prevX: a, prevY: b, x, y, color, size };
    },

    openWhiteboard: function() {
        const s = this.s; if (!s) return;
        if (s.wb) return this.ui.toast(this.tx('wbBusy'));
        if (s.wbInvite) return this.ui.toast(this.tx('wbBusy'));
        const ids = Object.keys(s.conns).filter(id => s.members[id] && s.members[id].name && s.conns[id].open);
        if (!ids.length) return this.ui.toast(this.tx('nobodyToCall'));
        this.wbStart(s.myId);
        this.broadcast({ type: 'whiteboard-open' });
    },
    wbStart: function(owner) {
        const s = this.s;
        s.wb = { owner, segs: [], buf: [], flushT: null, drawing: false, last: null, color: '#111111', size: 4, synced: owner === s.myId };
        this.ui.wbShow();
    },
    wbOnOpen: function(conn, pid) {
        const s = this.s, mem = s.members[pid];
        if (!mem || !mem.name || s.wbInvite) return;
        if (s.wb) {
            if (s.wb.owner !== s.myId) return;
            if (s.myId < pid) return;
            this.closeWhiteboard(true);
        }
        const dlg = this.ui.wbInviteDialog(mem);
        const inv = { pid, dlg }; s.wbInvite = inv;
        dlg.promise.then(ok => {
            if (s.wbInvite === inv) s.wbInvite = null;
            if (this.s !== s || !ok || s.wb || !s.conns[pid] || !s.conns[pid].open) return;
            this.wbStart(pid);
            this.sendTo(s.conns[pid], { type: 'whiteboard-join' });
        });
    },
    wbOnJoin: function(conn, pid) {
        const s = this.s;
        if (!s.wb || s.wb.owner !== s.myId || !s.members[pid]) return;
        this.sendTo(conn, { type: 'whiteboard-sync', segs: s.wb.segs.slice(-this.WB_SYNC_SEGS) });
    },
    wbOnSync: function(pid, d) {
        const s = this.s;
        if (!s.wb || s.wb.owner !== pid || s.wb.synced || !Array.isArray(d.segs)) return;
        s.wb.synced = true;
        d.segs.slice(0, this.WB_SYNC_SEGS).forEach(g => { const seg = this.wbCleanSeg(g); if (seg) this.drawLine(seg); });
    },

    drawLine: function(g) {
        const s = this.s; if (!s || !s.wb) return;
        const seg = this.wbCleanSeg(g); if (!seg) return;
        s.wb.segs.push(seg);
        if (s.wb.segs.length > this.WB_MAX_SEGS) s.wb.segs.splice(0, s.wb.segs.length - this.WB_MAX_SEGS);
        this.ui.wbPaint(seg);
    },
    wbLocalSeg: function(seg) {
        const s = this.s; if (!s || !s.wb) return;
        this.drawLine(seg);
        s.wb.buf.push(seg);
        if (!s.wb.flushT) s.wb.flushT = setTimeout(() => this.wbFlush(), this.WB_THROTTLE_MS);
    },
    wbFlush: function() {
        const s = this.s; if (!s || !s.wb) return;
        clearTimeout(s.wb.flushT); s.wb.flushT = null;
        while (s.wb.buf.length) this.broadcast({ type: 'draw', segs: s.wb.buf.splice(0, this.WB_BATCH_MAX) });
    },
    wbOnDraw: function(d) {
        const s = this.s; if (!s || !s.wb || !Array.isArray(d.segs)) return;
        d.segs.slice(0, this.WB_BATCH_MAX).forEach(g => { const seg = this.wbCleanSeg(g); if (seg) this.drawLine(seg); });
    },

    clearWhiteboard: function(remote) {
        const s = this.s; if (!s || !s.wb) return;
        s.wb.segs = []; s.wb.buf = [];
        this.ui.wbClear();
        if (!remote) this.broadcast({ type: 'clear' });
    },
    closeWhiteboard: function(silent) {
        const s = this.s; if (!s) return;
        if (s.wbInvite) { try { s.wbInvite.dlg.close(false); } catch (e) {} s.wbInvite = null; }
        if (!s.wb) return;
        clearTimeout(s.wb.flushT);
        s.wb = null;
        this.ui.wbHide();
        if (!silent) this.broadcast({ type: 'whiteboard-close' });
    },
    wbOnClose: function(pid) {
        const s = this.s;
        if (s.wbInvite && s.wbInvite.pid === pid) { try { s.wbInvite.dlg.close(false); } catch (e) {} s.wbInvite = null; }
        if (!s.wb) return;
        const onlyTwo = Object.keys(s.conns).length <= 1;
        if (pid === s.wb.owner || onlyTwo) {
            const m = s.members[pid];
            this.closeWhiteboard(true);
            this.ui.toast(this.tx('wbClosedBy', { name: (m && m.name) || this.tx('unknown') }));
        }
    }
});

Object.assign(BerkeChat.ui, {
    wbShow: function() {
        if (!this.root || this.el.wb) return;
        const B = BerkeChat, T = (k) => this.tx(k);
        const ov = document.createElement('div'); ov.className = 'bc-wb';
        const bar = document.createElement('div'); bar.className = 'bc-wb-bar';
        const ttl = document.createElement('b'); ttl.textContent = '🎨 ' + T('wbTitle');
        const color = document.createElement('input'); color.type = 'color'; color.value = '#111111'; color.className = 'bc-wb-color'; color.title = T('wbColor');
        const sw = document.createElement('div'); sw.className = 'bc-wb-sw';
        ['#111111', '#e53935', '#1e88e5', '#43a047', '#fdd835', '#ffffff'].forEach(c => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'bc-wb-swatch'; b.style.background = c; b.dataset.c = c;
            b.title = c === '#ffffff' ? T('wbEraser') : c; sw.appendChild(b);
        });
        const size = document.createElement('input'); size.type = 'range'; size.min = 1; size.max = 24; size.value = 4; size.className = 'bc-wb-size'; size.title = T('wbSize');
        const sp = document.createElement('span'); sp.className = 'grow';
        const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'lite-btn small'; clr.textContent = '🧹 ' + T('wbClear');
        const cls = document.createElement('button'); cls.type = 'button'; cls.className = 'lite-btn small danger'; cls.textContent = '✕ ' + T('wbClose');
        bar.append(ttl, color, sw, size, sp, clr, cls);
        const wrap = document.createElement('div'); wrap.className = 'bc-wb-cv';
        const cv = document.createElement('canvas'); wrap.appendChild(cv);
        ov.append(bar, wrap); this.root.appendChild(ov);
        this.el.wb = ov; this.wbCv = cv; this.wbCtx = cv.getContext('2d'); this.wbDpr = 1;

        const setColor = (c) => { color.value = c; const s = B.s; if (s && s.wb) s.wb.color = c; };
        color.addEventListener('input', () => setColor(color.value));
        sw.addEventListener('click', (e) => { const b = e.target.closest('.bc-wb-swatch'); if (b) setColor(b.dataset.c); });
        size.addEventListener('input', () => { const s = B.s; if (s && s.wb) s.wb.size = Number(size.value); });
        clr.addEventListener('click', () => B.clearWhiteboard(false));
        cls.addEventListener('click', () => B.closeWhiteboard(false));

        const pos = (e) => {
            const r = cv.getBoundingClientRect();
            return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
        };
        cv.addEventListener('pointerdown', (e) => {
            const s = B.s; if (!s || !s.wb) return;
            e.preventDefault();
            try { cv.setPointerCapture(e.pointerId); } catch (er) {}
            const p = pos(e); s.wb.drawing = true; s.wb.last = p;
            B.wbLocalSeg({ prevX: p.x, prevY: p.y, x: p.x, y: p.y, color: s.wb.color, size: s.wb.size });
        });
        cv.addEventListener('pointermove', (e) => {
            const s = B.s; if (!s || !s.wb || !s.wb.drawing) return;
            e.preventDefault();
            const p = pos(e), l = s.wb.last; s.wb.last = p;
            B.wbLocalSeg({ prevX: l.x, prevY: l.y, x: p.x, y: p.y, color: s.wb.color, size: s.wb.size });
        });
        const end = () => { const s = B.s; if (!s || !s.wb) return; s.wb.drawing = false; s.wb.last = null; B.wbFlush(); };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);

        this.wbFit();
        if (window.ResizeObserver) { this.wbRo = new ResizeObserver(() => this.wbFit()); this.wbRo.observe(wrap); }
    },
    wbFit: function() {
        const cv = this.wbCv; if (!cv || !cv.parentNode) return;
        const r = cv.parentNode.getBoundingClientRect(); if (!r.width || !r.height) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
        cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
        this.wbDpr = dpr; this.wbW = r.width; this.wbH = r.height;
        this.wbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.wbCtx.fillStyle = '#ffffff'; this.wbCtx.fillRect(0, 0, r.width, r.height);
        const s = BerkeChat.s;
        if (s && s.wb) s.wb.segs.forEach(g => this.wbPaint(g));
    },
    wbPaint: function(g) {
        const c = this.wbCtx; if (!c || !this.wbW) return;
        c.strokeStyle = g.color; c.fillStyle = g.color; c.lineCap = 'round'; c.lineJoin = 'round';
        const w = Math.max(1, g.size * this.wbW / 1000 * 1.6);
        c.lineWidth = w;
        if (g.prevX === g.x && g.prevY === g.y) { c.beginPath(); c.arc(g.x * this.wbW, g.y * this.wbH, w / 2, 0, Math.PI * 2); c.fill(); return; }
        c.beginPath(); c.moveTo(g.prevX * this.wbW, g.prevY * this.wbH); c.lineTo(g.x * this.wbW, g.y * this.wbH); c.stroke();
    },
    wbClear: function() {
        const c = this.wbCtx; if (!c || !this.wbW) return;
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, this.wbW, this.wbH);
    },
    wbHide: function() {
        if (this.wbRo) { try { this.wbRo.disconnect(); } catch (e) {} this.wbRo = null; }
        if (this.el && this.el.wb) { this.el.wb.remove(); this.el.wb = null; }
        this.wbCv = null; this.wbCtx = null;
    },
    wbInviteDialog: function(mem) {
        let resolve; const promise = new Promise(r => { resolve = r; });
        if (!this.root) { resolve(false); return { promise, close: () => {} }; }
        const ov = document.createElement('div'); ov.className = 'lite-modal-ov'; ov.style.position = 'absolute';
        const box = document.createElement('div'); box.className = 'lite-modal bc-in-dlg'; box.setAttribute('role', 'dialog');
        const av = document.createElement('div'); av.className = 'bc-call-av'; BerkeChat.setAv(av, mem.avatar || '👤');
        const tt = document.createElement('div'); tt.className = 'lite-modal-title'; tt.textContent = this.tx('wbInvite', { name: mem.name || this.tx('unknown') });
        const btns = document.createElement('div'); btns.className = 'lite-modal-btns';
        let done = false;
        const close = (v) => { if (done) return; done = true; ov.remove(); resolve(!!v); };
        const no = document.createElement('button'); no.className = 'lite-btn'; no.textContent = this.tx('decline'); no.onclick = () => close(false);
        const yes = document.createElement('button'); yes.className = 'lite-btn primary'; yes.textContent = this.tx('wbJoin'); yes.onclick = () => close(true);
        btns.append(no, yes); box.append(av, tt, btns); ov.appendChild(box); this.root.appendChild(ov); yes.focus();
        this.ding();
        return { promise, close };
    }
});
