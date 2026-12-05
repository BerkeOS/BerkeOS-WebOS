(function () {
    'use strict';

    const FUNCS = {
        sin: [1, (d, x) => Math.sin(d ? x * Math.PI / 180 : x)], cos: [1, (d, x) => Math.cos(d ? x * Math.PI / 180 : x)], tan: [1, (d, x) => Math.tan(d ? x * Math.PI / 180 : x)],
        asin: [1, (d, x) => { const r = Math.asin(x); return d ? r * 180 / Math.PI : r; }], acos: [1, (d, x) => { const r = Math.acos(x); return d ? r * 180 / Math.PI : r; }], atan: [1, (d, x) => { const r = Math.atan(x); return d ? r * 180 / Math.PI : r; }],
        sinh: [1, (d, x) => Math.sinh(x)], cosh: [1, (d, x) => Math.cosh(x)], tanh: [1, (d, x) => Math.tanh(x)],
        ln: [1, (d, x) => Math.log(x)], log: [1, (d, x) => Math.log10(x)], log2: [1, (d, x) => Math.log2(x)],
        sqrt: [1, (d, x) => Math.sqrt(x)], cbrt: [1, (d, x) => Math.cbrt(x)], abs: [1, (d, x) => Math.abs(x)], exp: [1, (d, x) => Math.exp(x)],
        floor: [1, (d, x) => Math.floor(x)], ceil: [1, (d, x) => Math.ceil(x)], round: [1, (d, x) => Math.round(x)], fact: [1, (d, x) => fact(x)]
    };
    const CONSTS = { pi: Math.PI, e: Math.E };
    function fact(n) {
        if (n < 0 || n !== Math.floor(n) || n > 170) return NaN;
        let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
    }
    function compile(src) {
        const text = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\s+/g, '').toLowerCase();
        if (!text) throw new Error('empty');
        let pos = 0;
        const peek = () => text[pos];
        function number() {
            const m = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+(?![a-z]))?/.exec(text.slice(pos));
            if (!m) throw new Error('number expected');
            pos += m[0].length; const v = parseFloat(m[0]); return () => v;
        }
        function primary() {
            const ch = peek();
            if (ch === '(') {
                pos++; const v = expr(); if (peek() !== ')') throw new Error('missing )'); pos++; return v;
            }
            if (/[0-9.]/.test(ch || '')) return number();
            const m = /^[a-z][a-z0-9]*/.exec(text.slice(pos));
            if (!m) throw new Error('unexpected ' + (ch || 'end'));
            let name = m[0];
            if (!(name in FUNCS) && !(name in CONSTS) && name !== 'x' && name !== 'ans') {
                const cand = [...Object.keys(FUNCS), ...Object.keys(CONSTS), 'x', 'ans'].filter(k => name.startsWith(k)).sort((a, b) => b.length - a.length)[0];
                if (!cand) throw new Error('unknown ' + name);
                name = cand;
            }
            pos += name.length;
            if (name in FUNCS) {
                if (peek() !== '(') throw new Error('( expected');
                pos++; const a = expr(); if (peek() !== ')') throw new Error('missing )'); pos++;
                const f = FUNCS[name][1]; return (v, d) => f(d, a(v, d));
            }
            if (name in CONSTS) { const c = CONSTS[name]; return () => c; }
            if (name === 'x') return v => v.x;
            return v => v.ans;
        }
        function postfix() {
            let a = primary();
            while (peek() === '!') { pos++; const p = a; a = (v, d) => fact(p(v, d)); }
            while (peek() === '%' && !/[0-9a-z(.]/.test(text[pos + 1] || '')) { pos++; const p = a; a = (v, d) => p(v, d) / 100; }
            return a;
        }
        function power() {
            const base = postfix();
            if (peek() === '^') { pos++; const ex = unary(); return (v, d) => Math.pow(base(v, d), ex(v, d)); }
            return base;
        }
        function unary() {
            if (peek() === '-') { pos++; const a = unary(); return (v, d) => -a(v, d); }
            if (peek() === '+') { pos++; return unary(); }
            return power();
        }
        function term() {
            let a = unary();
            for (;;) {
                const c = peek();
                if (c === '*' || c === '/' || c === '%') {
                    pos++; const b = unary(), p = a;
                    a = c === '*' ? (v, d) => p(v, d) * b(v, d) : c === '/' ? (v, d) => p(v, d) / b(v, d) : (v, d) => { const y = b(v, d); return p(v, d) % y; };
                } else if (c === '(' || (c && /[a-z]/.test(c))) {
                    const b = power(), p = a; a = (v, d) => p(v, d) * b(v, d);
                } else return a;
            }
        }
        function expr() {
            let a = term();
            while (peek() === '+' || peek() === '-') {
                const op = text[pos++], b = term(), p = a;
                a = op === '+' ? (v, d) => p(v, d) + b(v, d) : (v, d) => p(v, d) - b(v, d);
            }
            return a;
        }
        const fn = expr();
        if (pos !== text.length) throw new Error('unexpected ' + text[pos]);
        return fn;
    }
    function evaluate(src, vars, deg) {
        const r = compile(src)(vars || { x: 0, ans: 0 }, !!deg);
        if (!isFinite(r)) throw new Error('not finite');
        return Math.round(r * 1e12) / 1e12;
    }
    window.calcEvaluate = (s) => evaluate(s, { x: 0, ans: CalcApp.ans }, false);

    function progEval(src, base, bits) {
        const text = src.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        if (!text) return 0n;
        const mask = (1n << BigInt(bits)) - 1n;
        const sgn = v => { v &= mask; return (v >> BigInt(bits - 1)) ? v - (1n << BigInt(bits)) : v; };
        let pos = 0;
        const digit = new RegExp('^[' + '0123456789ABCDEF'.slice(0, base) + ']+', 'i');
        function primary() {
            const c = text[pos];
            if (c === '(') { pos++; const v = bor(); if (text[pos] !== ')') throw new Error('missing )'); pos++; return v; }
            const m = digit.exec(text.slice(pos)); if (!m) throw new Error('number expected');
            pos += m[0].length;
            let v = 0n; for (const ch of m[0].toUpperCase()) v = v * BigInt(base) + BigInt(parseInt(ch, 16));
            return v;
        }
        function un() {
            const c = text[pos];
            if (c === '-') { pos++; return -un(); }
            if (c === '~') { pos++; return ~un(); }
            if (c === '+') { pos++; return un(); }
            return primary();
        }
        function mul() {
            let a = un();
            while (text[pos] === '*' || text[pos] === '/' || text[pos] === '%') {
                const o = text[pos++], b = un();
                if (o === '*') a = a * b; else { if (b === 0n) throw new Error('div0'); a = o === '/' ? a / b : a % b; }
            }
            return a;
        }
        function add() { let a = mul(); while (text[pos] === '+' || text[pos] === '-') { const o = text[pos++], b = mul(); a = o === '+' ? a + b : a - b; } return a; }
        function shift() {
            let a = add();
            while ((text[pos] === '<' && text[pos + 1] === '<') || (text[pos] === '>' && text[pos + 1] === '>')) {
                const left = text[pos] === '<'; pos += 2; const b = add();
                if (b < 0n || b > 4096n) throw new Error('shift');
                a = left ? a << b : a >> b;
            }
            return a;
        }
        function band() { let a = shift(); while (text[pos] === '&') { pos++; a &= shift(); } return a; }
        function bxor() { let a = band(); while (text[pos] === '^') { pos++; a ^= band(); } return a; }
        function bor() { let a = bxor(); while (text[pos] === '|') { pos++; a |= bxor(); } return a; }
        const r = bor();
        if (pos !== text.length) throw new Error('unexpected ' + text[pos]);
        return sgn(r);
    }

    const UNITS = {
        length: { n: 'l.calculator.length', u: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, nmi: 1852 } },
        mass: { n: 'l.calculator.mass', u: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237, oz: 0.028349523125, st: 6.35029318 } },
        area: { n: 'l.calculator.area', u: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, ha: 1e4, dönüm: 1000, 'ft²': 0.09290304, 'in²': 0.00064516, ac: 4046.8564224, 'mi²': 2589988.110336 } },
        volume: { n: 'l.calculator.volume', u: { L: 1, mL: 0.001, 'm³': 1000, 'gal(US)': 3.785411784, 'qt(US)': 0.946352946, 'cup(US)': 0.2365882365, 'fl oz(US)': 0.0295735295625, 'ft³': 28.316846592 } },
        speed: { n: 'l.calculator.speed', u: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, kn: 1852 / 3600, 'ft/s': 0.3048 } },
        time: { n: 'l.calculator.time', u: { s: 1, ms: 0.001, dk: 60, sa: 3600, gün: 86400, hafta: 604800, 'yıl(365g)': 31536000 } },
        data: { n: 'l.calculator.data', u: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: 0.125, 'kB(1000)': 1000, 'MB(1000)': 1e6, 'GB(1000)': 1e9 } },
        temp: { n: 'l.calculator.temperature', u: { '°C': 1, '°F': 1, K: 1 } }
    };
    function convert(cat, from, to, v) {
        if (cat === 'temp') {
            const c = from === '°C' ? v : from === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
            return to === '°C' ? c : to === '°F' ? c * 9 / 5 + 32 : c + 273.15;
        }
        const u = UNITS[cat].u; return v * u[from] / u[to];
    }
    function fmt(n) {
        if (!isFinite(n)) return '—';
        const a = Math.abs(n);
        if (a !== 0 && (a >= 1e15 || a < 1e-9)) return n.toExponential(8).replace(/\.?0+e/, 'e');
        return String(parseFloat(n.toPrecision(12)));
    }

    function h(tag, a, kids) {
        const e = document.createElement(tag);
        if (a) for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
        (kids || []).forEach(c => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }
    const CSS = `.cx{display:flex;flex-direction:column;height:100%;color:#fff;background:rgba(0,0,0,.3);font-size:14px}
    .cx-tabs{display:flex;gap:2px;padding:6px 8px 0;border-bottom:1px solid rgba(255,255,255,.1);flex-wrap:wrap}
    .cx-tabs button{background:none;border:0;border-bottom:2px solid transparent;color:inherit;opacity:.65;padding:6px 10px;cursor:pointer;font-size:13px}
    .cx-tabs button.on{opacity:1;border-color:#00d4ff}
    .cx-pane{flex:1;display:flex;flex-direction:column;padding:12px;min-height:0;overflow:auto}
    .cx-disp{background:rgba(0,0,0,.5);border:0;border-radius:8px;color:#fff;font-size:28px;padding:14px;text-align:right;outline:0;font-family:inherit;width:100%;box-sizing:border-box}
    .cx-sub{font-size:12px;opacity:.6;text-align:right;min-height:16px;padding:2px 6px}
    .cx-grid{display:grid;gap:7px;margin-top:10px}
    .cx-grid button,.cx-btn{padding:12px 4px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.07);border-radius:8px;color:#fff;font-size:16px;cursor:pointer}
    .cx-grid button:hover,.cx-btn:hover{background:rgba(255,255,255,.15)} .cx-grid button:disabled{opacity:.25;cursor:default}
    .cx-grid button.op{background:rgba(0,212,255,.18)} .cx-grid button.eq{background:rgba(0,212,255,.45)} .cx-grid button.fn{font-size:13px;background:rgba(255,255,255,.04)}
    .cx select,.cx input.cx-in{background:rgba(0,0,0,.4);color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:7px;font-size:14px;outline:0}
    .cx-row{display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap}
    .cx-base{display:flex;justify-content:space-between;gap:10px;padding:6px 10px;border-radius:6px;cursor:pointer;font-family:Consolas,monospace;font-size:14px}
    .cx-base.on{background:rgba(0,212,255,.18)} .cx-base b{opacity:.6;width:32px} .cx-base span{word-break:break-all;text-align:right}`;

    const CalcApp = {
        body: null, mode: 'std', expr: '', ans: 0, justEval: false, deg: true,
        pbase: 16, pbits: 64, pexpr: '', gview: { cx: 0, cy: 0, s: 40 }, gfun: ['sin(x)', 'x^2/4', ''], _gh: null,

        render(body) {
            if (!document.getElementById('cx-css')) { const s = document.createElement('style'); s.id = 'cx-css'; s.textContent = CSS; document.head.appendChild(s); }
            this.body = body; body.textContent = '';
            const root = h('div', { class: 'cx' }), tabs = h('div', { class: 'cx-tabs' });
            [['std', tl('l.calculator.standard')], ['sci', tl('l.calculator.scientific')], ['prog', tl('l.calculator.programmer')], ['unit', tl('l.calculator.units')], ['fx', tl('l.calculator.currency')], ['graph', tl('l.calculator.graph')]].forEach(([id, n]) => {
                const b = h('button', { type: 'button', text: n, 'data-m': id }); b.onclick = () => { this.mode = id; this.draw(); }; tabs.append(b);
            });
            this.pane = h('div', { class: 'cx-pane' }); root.append(tabs, this.pane); body.append(root); this.tabs = tabs;
            this.draw();
        },
        draw() {
            this._stopGraph();
            this.tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === this.mode));
            this.pane.textContent = '';
            ({ std: () => this.drawCalc(false), sci: () => this.drawCalc(true), prog: () => this.drawProg(), unit: () => this.drawUnit(), fx: () => this.drawFx(), graph: () => this.drawGraph() })[this.mode]();
        },

        drawCalc(sci) {
            const P = this.pane, disp = h('input', { class: 'cx-disp', id: 'calc-display', value: this.expr || '0', spellcheck: 'false', autocomplete: 'off' });
            this.disp = disp; this.sub = h('div', { class: 'cx-sub' });
            disp.addEventListener('input', () => { this.expr = disp.value === '0' ? '' : disp.value; this.justEval = false; this.preview(); });
            disp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); this.press('='); } });
            P.append(disp, this.sub);
            if (sci) {
                const r = h('div', { class: 'cx-row' });
                const dr = h('button', { type: 'button', class: 'cx-btn', text: this.deg ? 'DEG' : 'RAD', style: 'padding:5px 12px;font-size:12px' });
                dr.onclick = () => { this.deg = !this.deg; dr.textContent = this.deg ? 'DEG' : 'RAD'; this.preview(); };
                r.append(dr, h('span', { text: tl('l.calculator.angle_unit_trig'), style: 'font-size:12px;opacity:.6' })); P.append(r);
                const g = h('div', { class: 'cx-grid', style: 'grid-template-columns:repeat(5,1fr)' });
                [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['asin', 'asin('], ['acos', 'acos('], ['atan', 'atan('], ['ln', 'ln('], ['log', 'log('], ['√', 'sqrt('], ['∛', 'cbrt('], ['x²', '^2'], ['xʸ', '^'], ['n!', '!'], ['π', 'pi'], ['e', 'e'], ['|x|', 'abs('], ['exp', 'exp('], ['Ans', 'ans'], ['%', '%'], ['1/x', '1/(']].forEach(([l, v]) => { const b = h('button', { type: 'button', class: 'fn', text: l }); b.onclick = () => this.press(v); g.append(b); });
                P.append(g);
            }
            const g2 = h('div', { class: 'cx-grid', style: 'grid-template-columns:repeat(4,1fr)' });
            ['C', '(', ')', '⌫', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+'].forEach(l => {
                const b = h('button', { type: 'button', text: l, class: l === '=' ? 'eq' : '÷×−+'.includes(l) || 'C⌫'.includes(l) ? 'op' : '' }); b.onclick = () => this.press(l); g2.append(b);
            });
            P.append(g2); this.preview();
        },
        preview() {
            if (!this.sub) return; this.sub.textContent = '';
            if (!this.expr || this.justEval) return;
            try { const v = evaluate(this.expr, { x: 0, ans: this.ans }, this.deg); if (/[^0-9.\-]/.test(this.expr.replace(/\s/g, ''))) this.sub.textContent = '= ' + fmt(v); } catch (e) { }
        },
        press(v) {
            const d = this.disp; if (!d) return;
            if (v === 'C') { this.expr = ''; this.justEval = false; d.value = '0'; this.sub.textContent = ''; return; }
            if (v === '⌫') { if (d.value === t('calc.error', 'Hata')) this.expr = ''; this.expr = this.expr.replace(/(sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|ln|log2|log|sqrt|cbrt|abs|exp|ans|pi)\($|(?:ans|pi)$|.$/, ''); this.justEval = false; d.value = this.expr || '0'; this.preview(); return; }
            if (v === '=') {
                if (!this.expr) return;
                try { const r = evaluate(this.expr, { x: 0, ans: this.ans }, this.deg); this.ans = r; d.value = String(r); this.expr = String(r); this.justEval = true; this.sub.textContent = ''; }
                catch (e) { d.value = t('calc.error', 'Hata'); this.expr = ''; this.justEval = false; }
                return;
            }
            if (this.justEval && /^[0-9.(]|^[a-z]/.test(v)) this.expr = '';
            this.justEval = false; this.expr += v; d.value = this.expr; this.preview();
        },

        drawProg() {
            const P = this.pane, ctl = h('div', { class: 'cx-row' });
            const bits = h('select'); [8, 16, 32, 64].forEach(b => bits.append(h('option', { value: b, text: b + ' bit', selected: b === this.pbits ? '' : null })));
            bits.onchange = () => { this.pbits = +bits.value; this.pupdate(); };
            ctl.append(bits, h('span', { text: tl('l.calculator.signed_two_s_complement'), style: 'font-size:12px;opacity:.6' }));
            this.pdisp = h('input', { class: 'cx-disp', value: this.pexpr, spellcheck: 'false', autocomplete: 'off', style: 'font-family:Consolas,monospace' });
            this.pdisp.oninput = () => { this.pexpr = this.pdisp.value; this.pupdate(); };
            this.pdisp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.ppress('='); } };
            this.pinfo = h('div', { class: 'cx-sub' });
            this.prows = h('div', { style: 'margin-top:6px' });
            [[16, 'HEX'], [10, 'DEC'], [8, 'OCT'], [2, 'BIN']].forEach(([b, n]) => {
                const r = h('div', { class: 'cx-base', 'data-b': b }, [h('b', { text: n }), h('span')]);
                r.onclick = () => this.psetBase(b); this.prows.append(r);
            });
            P.append(ctl, this.pdisp, this.pinfo, this.prows);
            const g = h('div', { class: 'cx-grid', style: 'grid-template-columns:repeat(6,1fr)' });
            this.pbtn = [];
            ['A', 'B', 'C', 'D', 'E', 'F', '<<', '>>', '(', ')', '%', '⌫', '7', '8', '9', '÷', '&', 'AC', '4', '5', '6', '×', '|', '^', '1', '2', '3', '−', '~', '=', '0', '00', 'FF', '+'].forEach(l => {
                const b = h('button', { type: 'button', text: l, class: l === '=' ? 'eq' : /[<>()%÷×&|^−~+⌫]|AC/.test(l) ? 'op' : '' });
                if (/^[0-9A-F]$/.test(l)) { b.dataset.d = l; this.pbtn.push(b); }
                b.onclick = () => this.ppress(l); g.append(b);
            });
            P.append(g); this.psetBase(this.pbase);
        },
        psetBase(b) {
            try { if (this.pexpr.trim()) { const v = progEval(this.pexpr, this.pbase, this.pbits); this.pexpr = v.toString(b).toUpperCase(); this.pdisp.value = this.pexpr; } } catch (e) { }
            this.pbase = b;
            this.pbtn.forEach(x => { x.disabled = parseInt(x.dataset.d, 16) >= b; });
            this.prows.querySelectorAll('.cx-base').forEach(r => r.classList.toggle('on', +r.dataset.b === b));
            this.pupdate();
        },
        ppress(l) {
            const d = this.pdisp;
            if (l === 'AC') this.pexpr = '';
            else if (l === '⌫') this.pexpr = this.pexpr.slice(0, -1);
            else if (l === '=') { try { const v = progEval(this.pexpr, this.pbase, this.pbits); this.pexpr = v.toString(this.pbase).toUpperCase(); } catch (e) { this.pinfo.textContent = '⚠ ' + tl('l.calculator.invalid_expression'); return; } }
            else this.pexpr += l;
            d.value = this.pexpr; this.pupdate();
        },
        pupdate() {
            let v = null; this.pinfo.textContent = '';
            if (this.pexpr.trim()) { try { v = progEval(this.pexpr, this.pbase, this.pbits); } catch (e) { this.pinfo.textContent = '…'; } }
            const rows = this.prows.querySelectorAll('.cx-base');
            const un = v === null ? null : BigInt.asUintN(this.pbits, v);
            rows.forEach(r => {
                const b = +r.dataset.b; let s = '—';
                if (v !== null) {
                    if (b === 10) s = v.toString(10);
                    else { s = un.toString(b).toUpperCase(); if (b === 2) s = s.padStart(this.pbits, '0').replace(/(.{4})(?=.)/g, '$1 '); if (b === 16) s = s.padStart(this.pbits / 4, '0'); }
                }
                r.querySelector('span').textContent = s;
            });
        },

        drawUnit() {
            const P = this.pane, cat = h('select'); Object.keys(UNITS).forEach(k => cat.append(h('option', { value: k, text: tl(UNITS[k].n) })));
            const a = h('input', { class: 'cx-in', type: 'text', inputmode: 'decimal', value: '1', style: 'flex:1;min-width:90px' }), b = h('input', { class: 'cx-in', type: 'text', readonly: '', style: 'flex:1;min-width:90px' });
            const ua = h('select'), ub = h('select');
            const fill = () => { [ua, ub].forEach(s => { s.textContent = ''; Object.keys(UNITS[cat.value].u).forEach(u => s.append(h('option', { value: u, text: u }))); }); ub.selectedIndex = Math.min(1, ub.options.length - 1); go(); };
            const go = () => { const v = parseFloat(a.value.replace(',', '.')); b.value = isNaN(v) ? '' : fmt(convert(cat.value, ua.value, ub.value, v)); };
            cat.onchange = fill; [ua, ub].forEach(s => s.onchange = go); a.oninput = go;
            const sw = h('button', { type: 'button', class: 'cx-btn', text: '⇅', title: tl('l.calculator.swap') }); sw.onclick = () => { const t1 = ua.value; ua.value = ub.value; ub.value = t1; go(); };
            P.append(h('div', { class: 'cx-row' }, [cat]), h('div', { class: 'cx-row' }, [a, ua]), h('div', { class: 'cx-row', style: 'justify-content:center' }, [sw]), h('div', { class: 'cx-row' }, [b, ub]),
                h('div', { class: 'cx-sub', style: 'text-align:left;display:none', text: tl('l.calculator.no_currency_converter_live_rates_need_in') }));
            fill();
        },

        drawFx() {
            const P = this.pane, KEY = 'lite3_fx_cache';
            const FALLBACK = { EUR: 1, USD: 1.08, GBP: 0.85, TRY: 36, JPY: 165, CHF: 0.95, CAD: 1.47, AUD: 1.65, CNY: 7.8, INR: 90, RUB: 100, SEK: 11.5, NOK: 11.7, PLN: 4.3, BRL: 5.5 };
            let data = null; try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
            let rates = data && data.rates ? data.rates : FALLBACK;
            const a = h('input', { class: 'cx-in', type: 'text', inputmode: 'decimal', value: '100', style: 'flex:1;min-width:90px' });
            const b = h('input', { class: 'cx-in', type: 'text', readonly: '', style: 'flex:1;min-width:90px' });
            const ua = h('select'), ub = h('select');
            const status = h('div', { class: 'cx-sub', style: 'text-align:left' });
            const fill = () => {
                const keep = [ua.value, ub.value];
                [ua, ub].forEach(s => { s.textContent = ''; Object.keys(rates).sort().forEach(c => s.append(h('option', { value: c, text: c }))); });
                ua.value = keep[0] && rates[keep[0]] ? keep[0] : 'USD'; ub.value = keep[1] && rates[keep[1]] ? keep[1] : 'TRY'; go();
            };
            const go = () => {
                const v = parseFloat(a.value.replace(',', '.'));
                if (isNaN(v) || !rates[ua.value] || !rates[ub.value]) { b.value = ''; return; }
                b.value = (v / rates[ua.value] * rates[ub.value]).toLocaleString(window.appLocale(), { maximumFractionDigits: 4 });
            };
            const note = (live, ts) => {
                status.textContent = live
                    ? tl('l.calculator.live_rates_ecb') + (ts || '')
                    : (data
                        ? tl('l.calculator.offline_last_saved_rates') + (data.date || '')
                        : tl('l.calculator.offline_approximate_fixed_rates_not'));
            };
            const load = () => {
                status.textContent = tl('l.calculator.fetching_rates');
                const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 8000);
                fetch('https://api.frankfurter.dev/v1/latest?base=EUR', { signal: ctrl.signal, cache: 'no-store' })
                    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
                    .then(j => {
                        if (!j || !j.rates) throw new Error('bad');
                        rates = Object.assign({ EUR: 1 }, j.rates); data = { rates, date: j.date };
                        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
                        fill(); note(true, j.date);
                    })
                    .catch(() => { note(false); })
                    .finally(() => clearTimeout(to));
            };
            a.oninput = go; ua.onchange = go; ub.onchange = go;
            const sw = h('button', { type: 'button', class: 'cx-btn', text: '⇅', title: tl('l.calculator.swap') });
            sw.onclick = () => { const t1 = ua.value; ua.value = ub.value; ub.value = t1; go(); };
            const rf = h('button', { type: 'button', class: 'cx-btn', text: '⟳', title: tl('l.calculator.refresh') }); rf.onclick = load;
            P.append(h('div', { class: 'cx-row' }, [a, ua]), h('div', { class: 'cx-row', style: 'justify-content:center;gap:10px' }, [sw, rf]), h('div', { class: 'cx-row' }, [b, ub]), status);
            fill(); note(false); load();
        },

        drawGraph() {
            const P = this.pane, cv = h('canvas', { style: 'width:100%;height:260px;flex:none;background:rgba(0,0,0,.45);border-radius:8px;touch-action:none;cursor:grab' });
            const cols = ['#00d4ff', '#ff7a59', '#9be564'], ins = [];
            const box = h('div', { style: 'margin-top:8px' });
            this.gfun.forEach((f, i) => {
                const inp = h('input', { class: 'cx-in', type: 'text', value: f, placeholder: 'f' + (i + 1) + '(x) = …', spellcheck: 'false', style: 'flex:1;border-left:4px solid ' + cols[i] });
                inp.oninput = () => { this.gfun[i] = inp.value; this.plot(); }; ins.push(inp); box.append(h('div', { class: 'cx-row' }, [h('span', { text: 'y' + (i + 1) + ' =' }), inp]));
            });
            const row = h('div', { class: 'cx-row' }); const rs = h('button', { type: 'button', class: 'cx-btn', text: tl('l.calculator.reset'), style: 'padding:6px 12px;font-size:13px' });
            rs.onclick = () => { this.gview = { cx: 0, cy: 0, s: 40 }; this.plot(); };
            this.gerr = h('span', { style: 'font-size:12px;color:#ff9a9a' }); this.gpos = h('span', { style: 'font-size:12px;opacity:.7;margin-left:auto' });
            row.append(rs, this.gerr, this.gpos);
            P.append(cv, row, box, h('div', { class: 'cx-sub', style: 'text-align:left', text: tl('l.calculator.drag_pan_wheel_pinch_zoom_radians_used_f') }));
            this.cv = cv;
            const v = this.gview; let drag = null; const pts = new Map(); let pinch = 0;
            cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy }; cv.style.cursor = 'grabbing'; });
            cv.addEventListener('pointermove', e => {
                const r = cv.getBoundingClientRect();
                this.gpos.textContent = 'x=' + fmt((e.clientX - r.left - r.width / 2) / v.s + v.cx) + '  y=' + fmt(-(e.clientY - r.top - r.height / 2) / v.s + v.cy);
                if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
                if (pts.size === 2) { const [p, q] = [...pts.values()], dist = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (pinch) { v.s = Math.min(4000, Math.max(2, v.s * dist / pinch)); this.plot(); } pinch = dist; return; }
                if (drag) { v.cx = drag.cx - (e.clientX - drag.x) / v.s; v.cy = drag.cy + (e.clientY - drag.y) / v.s; this.plot(); }
            });
            const up = e => { pts.delete(e.pointerId); pinch = 0; drag = null; cv.style.cursor = 'grab'; };
            cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
            cv.addEventListener('wheel', e => { e.preventDefault(); v.s = Math.min(4000, Math.max(2, v.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); this.plot(); }, { passive: false });
            this._gh = new ResizeObserver(() => this.plot()); this._gh.observe(cv);
            this.plot();
        },
        _stopGraph() { if (this._gh) { this._gh.disconnect(); this._gh = null; } this.cv = null; },
        plot() {
            const cv = this.cv; if (!cv || !cv.isConnected) return;
            const dpr = window.devicePixelRatio || 1, W = Math.max(50, cv.clientWidth), H = Math.max(50, cv.clientHeight);
            if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
            const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
            const v = this.gview, X = x => W / 2 + (x - v.cx) * v.s, Y = y => H / 2 - (y - v.cy) * v.s;
            const raw = 60 / v.s, p10 = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 5, 10].map(m => m * p10).find(s => s >= raw) || p10 * 10;
            c.lineWidth = 1; c.font = '10px sans-serif'; c.fillStyle = 'rgba(255,255,255,.5)';
            for (let gx = Math.ceil((v.cx - W / 2 / v.s) / step) * step; gx <= v.cx + W / 2 / v.s; gx += step) { const px = Math.round(X(gx)) + .5; c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, H); c.stroke(); if (Math.abs(gx) > step / 2) c.fillText(fmt(gx), px + 2, Math.min(H - 3, Math.max(10, Y(0) + 11))); }
            for (let gy = Math.ceil((v.cy - H / 2 / v.s) / step) * step; gy <= v.cy + H / 2 / v.s; gy += step) { const py = Math.round(Y(gy)) + .5; c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(0, py); c.lineTo(W, py); c.stroke(); if (Math.abs(gy) > step / 2) c.fillText(fmt(gy), Math.min(W - 28, Math.max(2, X(0) + 3)), py - 2); }
            c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(0, Math.round(Y(0)) + .5); c.lineTo(W, Math.round(Y(0)) + .5); c.moveTo(Math.round(X(0)) + .5, 0); c.lineTo(Math.round(X(0)) + .5, H); c.stroke();
            const cols = ['#00d4ff', '#ff7a59', '#9be564']; let err = '';
            this.gfun.forEach((src, i) => {
                if (!src.trim()) return;
                let f; try { f = compile(src.replace(/^\s*y\s*=/i, '')); } catch (e) { err = 'y' + (i + 1) + ': ' + tl('l.calculator.invalid_expression'); return; }
                c.strokeStyle = cols[i]; c.lineWidth = 2; c.beginPath(); let prev = null;
                for (let px = 0; px <= W; px++) {
                    const x = (px - W / 2) / v.s + v.cx; let y; try { y = f({ x, ans: this.ans }, false); } catch (e) { y = NaN; }
                    const py = Y(y);
                    if (!isFinite(y) || Math.abs(py) > 1e5) { prev = null; continue; }
                    if (prev === null || Math.abs(py - prev) > H * 1.5) c.moveTo(px, py); else c.lineTo(px, py);
                    prev = py;
                }
                c.stroke();
            });
            this.gerr.textContent = err;
        },
        teardown() { this._stopGraph(); this.body = this.pane = this.disp = null; }
    };
    window.CalcApp = CalcApp;
    window.CalcMath = { compile, evaluate, progEval, convert, UNITS };
    LiteApps.register('calculator', { setup: (win, body) => CalcApp.render(body), teardown: () => CalcApp.teardown() });
})();

function setupCalculator(win) {
    const body = win.querySelector('.window-body');
    if (body) { body.style.padding = '0'; body.style.overflow = 'hidden'; CalcApp.render(body); }
}
