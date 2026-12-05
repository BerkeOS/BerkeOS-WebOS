const Solitaire = {
    SUITS: ['♠', '♥', '♦', '♣'], RED: { '♥': 1, '♦': 1 },
    RANKS: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
    s: null, host: null, sel: null, hist: [], moves: 0, t0: 0, timer: null, won: false,
    net: null, opp: null, ended: false, _lastSent: '',

    newGame: function (seed) {
        const rnd = (seed != null && window.GameP2P) ? GameP2P.rng(seed) : Math.random;
        this.opp = seed != null ? { found: 0, done: false, moves: 0, time: 0 } : null;
        this.ended = false; this._lastSent = '';
        const deck = [];
        this.SUITS.forEach((su, si) => this.RANKS.forEach((r, ri) => deck.push({ su, r: ri + 1, up: false, id: si * 13 + ri })));
        for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
        const tab = [[], [], [], [], [], [], []];
        for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) { const cd = deck.pop(); cd.up = k === c; tab[c].push(cd); }
        this.s = { stock: deck, waste: [], found: [[], [], [], []], tab };
        this.sel = null; this.hist = []; this.moves = 0; this.won = false; this.t0 = Date.now();
    },
    snap: function () { this.hist.push(JSON.stringify(this.s)); if (this.hist.length > 200) this.hist.shift(); },
    undo: function () { if (this.ended) return; const h = this.hist.pop(); if (h) { this.s = JSON.parse(h); this.sel = null; this.moves = Math.max(0, this.moves - 1); this.draw(); } },
    isRed: function (c) { return !!this.RED[c.su]; },
    canTab: function (card, col) { const t = this.s.tab[col], top = t[t.length - 1]; if (!top) return card.r === 13; return top.up && this.isRed(top) !== this.isRed(card) && top.r === card.r + 1; },
    canFound: function (card, fi) { const f = this.s.found[fi], top = f[f.length - 1]; if (!top) return card.r === 1; return top.su === card.su && card.r === top.r + 1; },

    cards: function (src) {
        const s = this.s;
        if (src.k === 'waste') return s.waste.length ? [s.waste[s.waste.length - 1]] : [];
        if (src.k === 'found') { const f = s.found[src.i]; return f.length ? [f[f.length - 1]] : []; }
        return s.tab[src.col].slice(src.idx);
    },
    remove: function (src, n) {
        const s = this.s;
        if (src.k === 'waste') s.waste.pop(); else if (src.k === 'found') s.found[src.i].pop(); else { s.tab[src.col].splice(src.idx, n); const t = s.tab[src.col]; if (t.length && !t[t.length - 1].up) t[t.length - 1].up = true; }
    },
    move: function (src, dst) {
        if (this.ended) return false;
        const cs = this.cards(src); if (!cs.length || !cs[0].up) return false;
        let ok = false;
        if (dst.k === 'tab' && !(src.k === 'tab' && src.col === dst.col)) ok = this.canTab(cs[0], dst.col);
        else if (dst.k === 'found' && cs.length === 1) { ok = this.canFound(cs[0], dst.i); }
        if (!ok) return false;
        this.snap(); this.remove(src, cs.length);
        if (dst.k === 'tab') this.s.tab[dst.col].push(...cs); else this.s.found[dst.i].push(cs[0]);
        this.moves++; this.checkWin(); return true;
    },
    auto: function (src) {
        const cs = this.cards(src); if (cs.length !== 1 || !cs[0].up) return false;
        for (let i = 0; i < 4; i++) if (this.move(src, { k: 'found', i })) return true;
        return false;
    },
    draw1: function () {
        if (this.ended) return;
        const s = this.s; this.snap();
        if (s.stock.length) { const c = s.stock.pop(); c.up = true; s.waste.push(c); }
        else { s.stock = s.waste.reverse().map(c => (c.up = false, c)); s.waste = []; }
        this.moves++;
    },
    checkWin: function () {
        if (this.s.found.every(f => f.length === 13)) {
            if (!this.won) {
                try { if (window.Lite5) { Lite5.games.reportWin('solitaire'); Lite5.games.reportScore('solitaire', Math.max(1, Math.round((Date.now() - this.t0) / 1000)), { lower: true }); } } catch (e) {  }
            }
            this.won = true; clearInterval(this.timer);
            this._netSync(true);
        }
    },

    _foundCount: function () { return this.s.found.reduce((n, f) => n + f.length, 0); },
    _netSync: function (force) {
        if (!this.net || !this.net.online || !this.opp) return;
        const m = { t: 'p', found: this._foundCount(), moves: this.moves, done: !!this.won, time: this.won ? Math.max(1, Math.round((Date.now() - this.t0) / 1000)) : 0 };
        const key = JSON.stringify(m);
        if (!force && key === this._lastSent) return;
        this._lastSent = key; this.net.send(m);
    },
    newOrRestart: function () {
        if (this.net && this.net.online) { this.net.restart(); return; }
        this.newGame(); this.draw();
    },
    openOnline: function () {
        const body = this.host; if (!body) return;
        const win = body.closest('.window') || body;
        const go = () => {
            if (!this.net || this.net._gone || this.net.container !== win) {
                if (this.net) { try { this.net.destroy(); } catch (e) {} }
                this.net = GameP2P.attach('solitaire', win, {
                    onStart: (info) => { this.newGame(info.seed); this.draw(); this._netSync(true); },
                    onMsg: (m) => {
                        if (m.t !== 'p' || !this.opp) return;
                        const f = Number(m.found), mv = Number(m.moves);
                        if (!Number.isInteger(f) || f < 0 || f > 52) return;
                        this.opp.found = f; this.opp.moves = Number.isFinite(mv) ? Math.max(0, Math.min(1e6, mv)) : 0;
                        this.opp.time = Math.max(0, Math.min(1e6, Number(m.time) || 0));
                        if (m.done && f === 52 && !this.opp.done) {
                            this.opp.done = true;
                            if (!this.won) this.ended = true;
                        }
                        this.draw();
                    },
                    onEnd: () => { if (this.opp) this.opp.left = true; this.draw(); },
                    onState: () => this.draw()
                });
            }
            this.net.open();
        };
        if (window.GameP2P) go();
        else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => {});
    },

    label: function (c) { return this.RANKS[c.r - 1] + c.su; },
    el: function (c, cls) {
        const d = document.createElement('div'); d.className = 'sol-card ' + (cls || '');
        const base = 'position:absolute;width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.1);box-sizing:border-box;user-select:none;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.45);font-family:system-ui,sans-serif;';
        if (!c.up) {
            d.style.cssText = base + 'background:#1f3f94;border:calc(var(--cw)*.04) solid #fff;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.16) 0 calc(var(--cw)*.05),transparent calc(var(--cw)*.05) calc(var(--cw)*.1)),repeating-linear-gradient(-45deg,rgba(255,255,255,.1) 0 calc(var(--cw)*.05),transparent calc(var(--cw)*.05) calc(var(--cw)*.1));';
            return d;
        }
        const red = this.isRed(c), su = c.su + '\uFE0E', rk = this.RANKS[c.r - 1], face = c.r >= 11;
        d.style.cssText = base + `background:linear-gradient(#fff,#f0f0f5);color:${red ? '#d32f2f' : '#14141c'};border:1px solid rgba(0,0,0,.28);`;
        const corner = (rot) => `<div style="position:absolute;${rot ? 'right' : 'left'}:calc(var(--cw)*.08);${rot ? 'bottom' : 'top'}:calc(var(--cw)*.04);display:flex;flex-direction:column;align-items:center;line-height:1;${rot ? 'transform:rotate(180deg);' : ''}"><b style="font-size:calc(var(--cw)*${rk === '10' ? '.25' : '.29'});font-weight:800">${rk}</b><span style="font-size:calc(var(--cw)*.24)">${su}</span></div>`;
        d.innerHTML = corner(false) + corner(true) +
            `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-top:calc(var(--cw)*.12)">${face ? `<b style="font-size:calc(var(--cw)*.62);font-family:Georgia,serif;opacity:.92">${rk}</b>` : `<span style="font-size:calc(var(--cw)*${c.r === 1 ? '.78' : '.56'})">${su}</span>`}</div>`;
        return d;
    },
    slot: function (x, y, txt, onclick) {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute;left:${x};top:${y};width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.1);border:2px dashed rgba(255,255,255,.28);background:rgba(0,0,0,.12);box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.42);font-size:calc(var(--cw)*.42);`;
        d.textContent = txt || ''; if (onclick) { d.style.cursor = 'pointer'; d.onclick = onclick; } return d;
    },
    draw: function () {
        const box = this.host && this.host.querySelector('.sol-board'); if (!box) return;
        const cont = box.parentElement, cwPx = Math.max(46, Math.min(cont.clientWidth * 0.115, 200));
        const unit = (t) => t.reduce((h, cd, i) => h + (i < t.length - 1 ? (cd.up ? 0.42 : 0.42 * 0.45) : 0), 0);
        const maxU = Math.max(0, ...this.s.tab.map(unit)), fixedPx = 2.8 * cwPx + 40;
        const kOff = maxU ? Math.min(1, Math.max(0.42, (cont.clientHeight - fixedPx) / (maxU * cwPx))) : 1;
        box.style.setProperty('--offk', kOff.toFixed(3));
        box.style.height = Math.max(cont.clientHeight, fixedPx + maxU * cwPx * kOff) + 'px';
        box.innerHTML = ''; const s = this.s, colX = (i) => `calc(${i} * (var(--cw) + var(--gap)) + var(--gap))`, top2 = 'calc(var(--ch) + 26px)';
        const st = this.slot(colX(0), '10px', s.stock.length ? '' : '↻', () => { this.draw1(); this.sel = null; this.draw(); }); box.appendChild(st);
        if (s.stock.length) { const c = this.el({ up: false }); c.style.left = colX(0); c.style.top = '10px'; c.style.cursor = 'pointer'; c.onclick = () => { this.draw1(); this.sel = null; this.draw(); }; box.appendChild(c); }
        box.appendChild(this.slot(colX(1), '10px'));
        if (s.waste.length) {
            const c = s.waste[s.waste.length - 1], e = this.el(c); e.style.left = colX(1); e.style.top = '10px'; e.style.cursor = 'grab';
            this.bind(e, { k: 'waste' }); if (this.sel && this.sel.k === 'waste') e.style.outline = '3px solid #ffd54f'; box.appendChild(e);
        }
        for (let i = 0; i < 4; i++) {
            const f = s.found[i]; box.appendChild(this.slot(colX(3 + i), '10px', f.length ? '' : this.SUITS[i], () => this.clickDst({ k: 'found', i })));
            if (f.length) { const e = this.el(f[f.length - 1]); e.style.left = colX(3 + i); e.style.top = '10px'; this.bind(e, { k: 'found', i }); box.appendChild(e); }
        }
        for (let c = 0; c < 7; c++) {
            const t = s.tab[c], slot = this.slot(colX(c), top2, '', () => this.clickDst({ k: 'tab', col: c })); box.appendChild(slot);
            t.forEach((card, idx) => {
                const e = this.el(card); e.style.left = colX(c); e.style.top = `calc(${top2} + ${idx} * var(--off) + ${t.slice(0, idx).filter(x => !x.up).length} * (var(--off) * -0.55))`;
                if (card.up) { e.style.cursor = 'grab'; this.bind(e, { k: 'tab', col: c, idx }); if (this.sel && this.sel.k === 'tab' && this.sel.col === c && idx >= this.sel.idx) e.style.outline = '3px solid #ffd54f'; }
                box.appendChild(e);
            });
        }
        const info = this.host.querySelector('.sol-info');
        let extra = '';
        const online = !!(this.net && this.net.online && this.opp);
        if (online) {
            extra = ' · 🌐 ' + tl('l.chess.opponent') + ': ' + this.opp.found + '/52' + (this.opp.done ? ' ✅ ' + this.opp.time + tl('l.airdrop.s') : '');
            if (this.ended && !this.won) extra += ' · 😿 ' + tl('l.solitaire.opponent_finished_first');
        } else if (this.opp && this.opp.left) extra = ' · 🔌 ' + tl('l.battleship.opponent_left');
        else if (this.net && this.net.label()) extra = ' · ' + this.net.label();
        info.textContent = (this.won ? tl('l.connect4.you_won') + ' · ' : '') + tl('l.solitaire.moves') + ': ' + this.moves + extra;
        this._netSync();
    },
    clickDst: function (dst) { if (this.sel) { this.move(this.sel, dst); this.sel = null; this.draw(); } },
    bind: function (el, src) {
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.sel) {
                const dst = src.k === 'tab' ? { k: 'tab', col: src.col } : src.k === 'found' ? { k: 'found', i: src.i } : null;
                if (dst && this.move(this.sel, dst)) { this.sel = null; this.draw(); return; }
            }
            this.sel = src; this.draw();
        });
        el.addEventListener('dblclick', (e) => { e.stopPropagation(); this.sel = null; if (this.auto(src)) this.draw(); });
        el.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            const cs = this.cards(src); if (!cs.length) return;
            const sx = e.clientX, sy = e.clientY; let drag = null, els = null;
            const board = this.host.querySelector('.sol-board');
            const mv = (ev) => {
                if (!drag && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
                if (!drag) { drag = true; els = src.k === 'tab' ? [...board.children].filter(x => x.classList.contains('sol-card') && x.__s && x.__s.col === src.col && x.__s.idx >= src.idx) : [el]; els.forEach(x => { x.style.zIndex = 99; x.style.pointerEvents = 'none'; x.style.transition = 'none'; x._ox = x.offsetLeft; x._oy = x.offsetTop; }); }
                els.forEach(x => { x.style.left = (x._ox + ev.clientX - sx) + 'px'; x.style.top = (x._oy + ev.clientY - sy) + 'px'; });
            };
            const up = (ev) => {
                document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
                if (!drag) return;
                els.forEach(x => x.style.pointerEvents = 'none');
                const under = document.elementFromPoint(ev.clientX, ev.clientY);
                let dst = null; const r = board.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, cw = el.offsetWidth, gap = cw * 0.15;
                const colIdx = Math.floor((px - gap / 2) / (cw + gap));
                if (py < cw * 1.4 + 20 && colIdx >= 3 && colIdx <= 6) dst = { k: 'found', i: colIdx - 3 };
                else if (py >= cw * 1.4 + 20 && colIdx >= 0 && colIdx <= 6) dst = { k: 'tab', col: colIdx };
                if (!(dst && this.move(src, dst))) {  }
                this.sel = null; this.draw();
            };
            document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
        });
        el.__s = src;
    },
    render: function (body) {
        this.host = body; if (!this.s) this.newGame();
        const bt = 'padding:.45em 1em;border:1px solid rgba(255,255,255,.18);border-radius:.8em;cursor:pointer;background:rgba(255,255,255,.1);color:#fff;font:600 1em system-ui,sans-serif;';
        body.innerHTML = `<div style="height:100%;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 35%,#168a58 0%,#0f5b3a 60%,#08301f 100%);color:#fff;font:13px system-ui,sans-serif">
            <div style="display:flex;gap:8px;align-items:center;padding:8px 12px;background:rgba(0,0,0,.28);flex-wrap:wrap"><button class="sol-new" style="${bt}background:linear-gradient(#2fb7ff,#1d78e6);">${tl('l.battleship.new_game')}</button><button class="sol-undo" style="${bt}">${tl('l.solitaire.undo')}</button><button class="sol-online" style="${bt}background:rgba(0,212,255,.16);color:#7fe0ff;">Online</button><span class="sol-info" style="margin-left:auto;font-weight:600"></span></div>
            <div style="flex:1;min-height:0;overflow:auto;position:relative;container-type:size"><div class="sol-board" style="position:relative;width:100%;max-width:calc(var(--cw)*8.4);margin:0 auto;--cw:max(46px,min(11.5cqw,200px));--ch:calc(var(--cw)*1.4);--gap:calc(var(--cw)*.15);--off:calc(var(--cw)*.42*var(--offk,1))"></div></div></div>`;
        body.querySelector('.sol-new').onclick = () => this.newOrRestart();
        body.querySelector('.sol-online').onclick = () => this.openOnline();
        body.querySelector('.sol-undo').onclick = () => this.undo();
        const cont = body.querySelector('.sol-board').parentElement;
        try { if (this._ro) this._ro.disconnect(); this._ro = new ResizeObserver(() => { if (body.isConnected) this.draw(); }); this._ro.observe(cont); } catch (e) {  }
        this.draw();
    },
    teardown: function () { if (this._ro) { try { this._ro.disconnect(); } catch (e) {} this._ro = null; } clearInterval(this.timer); if (this.net) { try { this.net.destroy(); } catch (e) {} this.net = null; } this.opp = null; this.host = null; }
};
LiteApps.register('solitaire', { setup: (win, body) => { body.style.overflow = 'hidden'; Solitaire.render(body); }, teardown: () => Solitaire.teardown() });
