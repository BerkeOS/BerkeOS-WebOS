const Whiteboard = {
    KEY: 'lite3_whiteboard',
    objs: [], redo: [], view: { x: 0, y: 0, s: 1 }, tool: 'pen', color: '#ffffff', width: 3, bg: 'dark',
    cur: null, host: null, cv: null, ctx: null, _ro: null, _save: null, _space: false, _pan: null, _ptrs: new Map(), _pinch: null,

    _color: function () { return this.color; },
    toWorld: function (px, py) { return { x: (px - this.view.x) / this.view.s, y: (py - this.view.y) / this.view.s }; },

    load: function () {
        try { const d = JSON.parse(localStorage.getItem(LiteStore.key(this.KEY)) || 'null'); if (d && Array.isArray(d.objs)) { this.objs = d.objs; if (d.view) this.view = d.view; if (d.bg) this.bg = d.bg; } } catch (e) {}
    },
    save: function () {
        clearTimeout(this._save);
        this._save = setTimeout(() => { try { localStorage.setItem(LiteStore.key(this.KEY), JSON.stringify({ objs: this.objs, view: this.view, bg: this.bg })); } catch (e) {} }, 400);
    },

    render: function (body) {
        this.host = body; this.load();
        body.innerHTML = `
        <div class="wb" style="display:flex;flex-direction:column;height:100%;color:#fff;font:13px system-ui,sans-serif">
          <div class="wb-bar" style="display:flex;flex-wrap:wrap;gap:4px;padding:6px;background:rgba(0,0,0,.35);align-items:center"></div>
          <div class="wb-stage" style="flex:1;position:relative;min-height:0;overflow:hidden"><canvas style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas></div>
        </div>`;
        const bar = body.querySelector('.wb-bar');
        const btn = (html, title, fn, id) => { const b = document.createElement('button'); b.innerHTML = html; b.title = title; if (id) b.dataset.t = id; b.style.cssText = 'padding:5px 9px;border:0;border-radius:6px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;font-size:14px'; b.onclick = fn; bar.appendChild(b); return b; };
        const tools = [['pen', '✏️', tl('l.whiteboard.pen')], ['line', '／', tl('l.whiteboard.line')], ['arrow', '➜', tl('l.whiteboard.arrow')], ['rect', '▭', tl('l.whiteboard.rectangle')], ['ellipse', '◯', tl('l.whiteboard.ellipse')], ['text', 'T', tl('l.whiteboard.text')], ['eraser', '🧽', tl('l.whiteboard.eraser')], ['hand', '✋', tl('l.whiteboard.hand_pan')]];
        tools.forEach(([id, ic, tt]) => btn(ic, tt, () => { this.tool = id; this._mark(); }, id));
        const col = document.createElement('input'); col.type = 'color'; col.value = this.color; col.title = tl('l.whiteboard.color'); col.style.cssText = 'width:34px;height:28px;border:0;background:none;cursor:pointer'; col.oninput = () => { this.color = col.value; }; bar.appendChild(col);
        const w = document.createElement('input'); w.type = 'range'; w.min = 1; w.max = 24; w.value = this.width; w.title = tl('l.whiteboard.width'); w.style.width = '80px'; w.oninput = () => { this.width = +w.value; }; bar.appendChild(w);
        btn('↶', tl('l.whiteboard.undo_ctrl_z'), () => this.undo());
        btn('↷', tl('l.whiteboard.redo_ctrl_y'), () => this.redoOp());
        btn('🎯', tl('l.whiteboard.reset_view'), () => { this.view = { x: 0, y: 0, s: 1 }; this.draw(); this.save(); });
        btn('◐', tl('l.whiteboard.toggle_background'), () => { this.bg = this.bg === 'dark' ? 'light' : (this.bg === 'light' ? 'grid' : 'dark'); this.draw(); this.save(); });
        btn('🖼️', tl('l.whiteboard.export_png'), () => this.exportPng());
        btn('🗑️', tl('l.whiteboard.clear_all'), () => { if (!this.objs.length) return; if (confirm(tl('l.whiteboard.clear_the_board'))) { this.objs = []; this.redo = []; this.draw(); this.save(); } });
        this._mark();

        this.cv = body.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
        const fit = () => { const r = this.cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1; this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d); this.draw(); };
        this._ro = new ResizeObserver(fit); this._ro.observe(this.cv.parentElement); fit();
        this._bind();
    },
    _mark: function () { if (!this.host) return; this.host.querySelectorAll('.wb-bar [data-t]').forEach(b => { b.style.background = b.dataset.t === this.tool ? 'var(--accent-color,#00D4FF)' : 'rgba(255,255,255,.12)'; b.style.color = b.dataset.t === this.tool ? '#000' : '#fff'; }); if (this.cv) this.cv.style.cursor = this.tool === 'hand' ? 'grab' : (this.tool === 'text' ? 'text' : 'crosshair'); },

    undo: function () { const o = this.objs.pop(); if (o) { this.redo.push(o); this.draw(); this.save(); } },
    redoOp: function () { const o = this.redo.pop(); if (o) { this.objs.push(o); this.draw(); this.save(); } },

    _bind: function () {
        const cv = this.cv;
        const pos = (e) => { const r = cv.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; };
        cv.addEventListener('pointerdown', (e) => {
            cv.setPointerCapture(e.pointerId);
            const { px, py } = pos(e); this._ptrs.set(e.pointerId, { px, py });
            if (this._ptrs.size === 2) { this.cur = null; const [a, b] = [...this._ptrs.values()]; this._pinch = { d: Math.hypot(a.px - b.px, a.py - b.py), s: this.view.s, mx: (a.px + b.px) / 2, my: (a.py + b.py) / 2, vx: this.view.x, vy: this.view.y }; return; }
            const pan = this.tool === 'hand' || e.button === 1 || this._space;
            if (pan) { this._pan = { px, py, vx: this.view.x, vy: this.view.y }; cv.style.cursor = 'grabbing'; return; }
            const p = this.toWorld(px, py);
            if (this.tool === 'text') { this._textAt(p, px, py); return; }
            if (this.tool === 'eraser') { this._erase(p); this.cur = { erasing: true }; return; }
            this.redo = [];
            this.cur = { t: this.tool, c: this.color, w: this.width, pts: [[p.x, p.y]], x1: p.x, y1: p.y, x2: p.x, y2: p.y };
        });
        cv.addEventListener('pointermove', (e) => {
            const { px, py } = pos(e);
            if (this._ptrs.has(e.pointerId)) this._ptrs.set(e.pointerId, { px, py });
            if (this._pinch && this._ptrs.size >= 2) {
                const [a, b] = [...this._ptrs.values()]; const d = Math.hypot(a.px - b.px, a.py - b.py);
                const ns = Math.min(8, Math.max(0.1, this._pinch.s * d / this._pinch.d));
                const wx = (this._pinch.mx - this._pinch.vx) / this._pinch.s, wy = (this._pinch.my - this._pinch.vy) / this._pinch.s;
                const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2;
                this.view = { s: ns, x: mx - wx * ns, y: my - wy * ns }; this.draw(); return;
            }
            if (this._pan) { this.view.x = this._pan.vx + (px - this._pan.px); this.view.y = this._pan.vy + (py - this._pan.py); this.draw(); return; }
            if (!this.cur) return;
            const p = this.toWorld(px, py);
            if (this.cur.erasing) { this._erase(p); return; }
            if (this.cur.t === 'pen') this.cur.pts.push([p.x, p.y]); else { this.cur.x2 = p.x; this.cur.y2 = p.y; }
            this.draw();
        });
        const end = (e) => {
            this._ptrs.delete(e.pointerId);
            if (this._ptrs.size < 2) this._pinch = null;
            if (this._pan) { this._pan = null; this._mark(); this.save(); return; }
            if (this.cur && !this.cur.erasing) {
                const o = this.cur; this.cur = null;
                const tiny = o.t !== 'pen' && Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 2;
                if (!tiny) { this.objs.push(o); this.save(); }
            } else this.cur = null;
            this.draw();
        };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
        cv.addEventListener('wheel', (e) => {
            e.preventDefault();
            const { px, py } = pos(e);
            if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) >= 1 && !e.deltaX) {
                const f = Math.exp(-e.deltaY * 0.0015), ns = Math.min(8, Math.max(0.1, this.view.s * f));
                const wx = (px - this.view.x) / this.view.s, wy = (py - this.view.y) / this.view.s;
                this.view = { s: ns, x: px - wx * ns, y: py - wy * ns };
            } else { this.view.x -= e.deltaX; this.view.y -= e.deltaY; }
            this.draw(); this.save();
        }, { passive: false });
        this._kd = (e) => {
            if (!document.body.contains(this.host)) return;
            const win = this.host.closest('.window'); if (!win || !win.classList.contains('active')) return;
            if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            if (e.code === 'Space') { this._space = true; e.preventDefault(); }
            if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); this.undo(); }
            if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redoOp(); }
        };
        this._ku = (e) => { if (e.code === 'Space') this._space = false; };
        document.addEventListener('keydown', this._kd); document.addEventListener('keyup', this._ku);
    },

    _textAt: function (p, px, py) {
        const stage = this.cv.parentElement;
        const inp = document.createElement('textarea');
        inp.style.cssText = `position:absolute;left:${px}px;top:${py}px;min-width:120px;min-height:34px;background:rgba(0,0,0,.5);color:${this.color};border:1px dashed #aaa;border-radius:4px;font:${Math.round(16 * this.view.s + 2)}px system-ui;outline:none;z-index:2`;
        stage.appendChild(inp); inp.focus();
        const done = (ok) => {
            if (!inp.parentNode) return;
            const v = inp.value.trim(); inp.remove();
            if (ok && v) { this.redo = []; this.objs.push({ t: 'text', c: this.color, w: this.width, x1: p.x, y1: p.y, text: v, size: 12 + this.width * 2 }); this.draw(); this.save(); }
        };
        inp.addEventListener('blur', () => done(true));
        inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(false); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(true); } });
    },

    _bbox: function (o) {
        if (o.t === 'pen') { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; o.pts.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; }
        if (o.t === 'text') { const lines = o.text.split('\n'); const w = Math.max(...lines.map(l => l.length)) * o.size * 0.6; return [o.x1, o.y1, o.x1 + w, o.y1 + lines.length * o.size * 1.25]; }
        return [Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.max(o.x1, o.x2), Math.max(o.y1, o.y2)];
    },
    _erase: function (p) {
        const tol = 10 / this.view.s;
        for (let i = this.objs.length - 1; i >= 0; i--) {
            const o = this.objs[i], [a, b, c, d] = this._bbox(o);
            if (p.x < a - tol || p.x > c + tol || p.y < b - tol || p.y > d + tol) continue;
            let hit = false;
            if (o.t === 'pen') hit = o.pts.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < tol + o.w);
            else if (o.t === 'text') hit = true;
            else if (o.t === 'line' || o.t === 'arrow') hit = this._segDist(p, o) < tol + o.w;
            else if (o.t === 'rect') hit = (Math.abs(p.x - o.x1) < tol || Math.abs(p.x - o.x2) < tol || Math.abs(p.y - o.y1) < tol || Math.abs(p.y - o.y2) < tol);
            else hit = true;
            if (hit) { this.objs.splice(i, 1); this.draw(); this.save(); return; }
        }
    },
    _segDist: function (p, o) {
        const dx = o.x2 - o.x1, dy = o.y2 - o.y1, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((p.x - o.x1) * dx + (p.y - o.y1) * dy) / l2));
        return Math.hypot(p.x - (o.x1 + t * dx), p.y - (o.y1 + t * dy));
    },

    _drawObj: function (x, o) {
        x.strokeStyle = o.c; x.fillStyle = o.c; x.lineWidth = o.w; x.lineCap = 'round'; x.lineJoin = 'round';
        if (o.t === 'pen') {
            const p = o.pts; x.beginPath(); x.moveTo(p[0][0], p[0][1]);
            if (p.length === 1) { x.lineTo(p[0][0] + 0.01, p[0][1]); }
            for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; x.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
            if (p.length > 1) x.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
            x.stroke();
        } else if (o.t === 'line' || o.t === 'arrow') {
            x.beginPath(); x.moveTo(o.x1, o.y1); x.lineTo(o.x2, o.y2); x.stroke();
            if (o.t === 'arrow') {
                const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L2 = 10 + o.w * 2;
                x.beginPath(); x.moveTo(o.x2, o.y2); x.lineTo(o.x2 - L2 * Math.cos(a - 0.45), o.y2 - L2 * Math.sin(a - 0.45)); x.moveTo(o.x2, o.y2); x.lineTo(o.x2 - L2 * Math.cos(a + 0.45), o.y2 - L2 * Math.sin(a + 0.45)); x.stroke();
            }
        } else if (o.t === 'rect') { x.strokeRect(Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.abs(o.x2 - o.x1), Math.abs(o.y2 - o.y1)); }
        else if (o.t === 'ellipse') { x.beginPath(); x.ellipse((o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2, Math.abs(o.x2 - o.x1) / 2, Math.abs(o.y2 - o.y1) / 2, 0, 0, Math.PI * 2); x.stroke(); }
        else if (o.t === 'text') { x.font = o.size + 'px system-ui, sans-serif'; x.textBaseline = 'top'; o.text.split('\n').forEach((ln, i) => x.fillText(ln, o.x1, o.y1 + i * o.size * 1.25)); }
    },
    _bgColor: function () { return this.bg === 'light' ? '#fafafa' : '#1b1e27'; },
    draw: function (target, view) {
        const ctx = target || this.ctx; if (!ctx) return;
        const cvs = ctx.canvas, d = target ? 1 : (window.devicePixelRatio || 1), v = view || this.view;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = this._bgColor(); ctx.fillRect(0, 0, cvs.width, cvs.height);
        if (this.bg === 'grid' || this.bg === 'light' && false) {  }
        if (this.bg === 'grid') {
            const g = 40 * v.s * d; if (g > 8) {
                ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.beginPath();
                const ox = ((v.x * d) % g + g) % g, oy = ((v.y * d) % g + g) % g;
                for (let x = ox; x < cvs.width; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, cvs.height); }
                for (let y = oy; y < cvs.height; y += g) { ctx.moveTo(0, y); ctx.lineTo(cvs.width, y); }
                ctx.stroke();
            }
        }
        ctx.setTransform(v.s * d, 0, 0, v.s * d, v.x * d, v.y * d);
        this.objs.forEach(o => this._drawObj(ctx, o));
        if (this.cur && !this.cur.erasing) this._drawObj(ctx, this.cur);
    },
    exportPng: function () {
        if (!this.objs.length) return;
        let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
        this.objs.forEach(o => { const bb = this._bbox(o), pad = o.w || 2; a = Math.min(a, bb[0] - pad); b = Math.min(b, bb[1] - pad); c = Math.max(c, bb[2] + pad); d = Math.max(d, bb[3] + pad); });
        const m = 24, W = Math.min(8000, Math.ceil(c - a + m * 2)), H = Math.min(8000, Math.ceil(d - b + m * 2));
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        this.draw(cv.getContext('2d'), { x: m - a, y: m - b, s: 1 });
        cv.toBlob((bl) => { const u = URL.createObjectURL(bl); const l = document.createElement('a'); l.href = u; l.download = 'whiteboard.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
    },
    teardown: function () {
        if (this._ro) this._ro.disconnect(); this._ro = null;
        document.removeEventListener('keydown', this._kd); document.removeEventListener('keyup', this._ku);
        this.host = null; this.cv = null; this.ctx = null; this.cur = null;
    }
};
LiteApps.register('whiteboard', { setup: (win, body) => Whiteboard.render(body), teardown: () => Whiteboard.teardown() });
