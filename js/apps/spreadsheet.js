
const SSEngine = (function () {
    'use strict';
    const MAXR = 500, MAXC = 26;
    const colName = i => String.fromCharCode(65 + i);
    const colIndex = s => s.toUpperCase().charCodeAt(0) - 65;
    const ERR = (c) => ({ err: c });
    const isErr = v => v !== null && typeof v === 'object' && !Array.isArray(v) && 'err' in v;
    const REF_RE = /^(\$?)([A-Za-z])(\$?)(\d{1,3})/;

    function toNum(v) {
        if (isErr(v)) return v;
        if (v === '' || v === null || v === undefined) return 0;
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'number') return v;
        const n = parseRaw(String(v));
        return typeof n === 'number' ? n : ERR('#VALUE!');
    }
    function toStr(v) {
        if (isErr(v)) return v;
        if (v === null || v === undefined) return '';
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
        if (typeof v === 'number') return String(+v.toPrecision(12));
        return String(v);
    }
    function toBool(v) {
        if (isErr(v)) return v;
        if (typeof v === 'boolean') return v;
        if (typeof v === 'number') return v !== 0;
        const s = String(v).toUpperCase();
        if (s === 'TRUE') return true; if (s === 'FALSE' || s === '') return false;
        return ERR('#VALUE!');
    }
    function parseRaw(s) {
        const t = String(s).trim();
        if (t === '') return '';
        if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return parseFloat(t);
        if (/^[-+]?\d+,\d+$/.test(t)) return parseFloat(t.replace(',', '.'));
        if (/^[-+]?(\d+\.?\d*|\.\d+)%$/.test(t)) return parseFloat(t) / 100;
        const u = t.toUpperCase();
        if (u === 'TRUE') return true; if (u === 'FALSE') return false;
        return String(s);
    }

    function tokenize(src) {
        const out = []; let i = 0; const n = src.length;
        while (i < n) {
            const ch = src[i];
            if (/\s/.test(ch)) { i++; continue; }
            const rest = src.slice(i);
            let m;
            if ((m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(rest))) { out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
            if (ch === '"') {
                let j = i + 1, s = '';
                while (j < n) { if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += src[j++]; }
                if (j >= n) throw new Error('str');
                out.push({ t: 'str', v: s }); i = j + 1; continue;
            }
            if ((m = /^(?:'((?:[^']|'')+)'|([A-Za-z\u00C0-\u024F_][A-Za-z0-9\u00C0-\u024F_.]*))!(\$?[A-Za-z]\$?\d{1,3})(?::(\$?[A-Za-z]\$?\d{1,3}))?(?![A-Za-z0-9_(])/.exec(rest))) {
                const nm = m[1] !== undefined ? m[1].replace(/''/g, "'") : m[2];
                out.push(m[4] ? { t: 'range', a: m[3], b: m[4], sh: nm } : { t: 'ref', v: m[3], sh: nm }); i += m[0].length; continue;
            }
            if ((m = /^\$?[A-Za-z]\$?\d{1,3}(?::\$?[A-Za-z]\$?\d{1,3})?(?![A-Za-z0-9_(])/.exec(rest))) {
                const parts = m[0].split(':');
                if (parts.length === 2) out.push({ t: 'range', a: parts[0], b: parts[1] }); else out.push({ t: 'ref', v: parts[0] });
                i += m[0].length; continue;
            }
            if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) {
                const nxt = rest[m[0].length];
                out.push(nxt === '(' ? { t: 'fn', v: m[0].toUpperCase() } : { t: 'id', v: m[0].toUpperCase() });
                i += m[0].length; continue;
            }
            if ((m = /^(<=|>=|<>|[-+*\/^&=<>%(),;])/.exec(rest))) { out.push({ t: 'op', v: m[0] === ';' ? ',' : m[0] }); i += m[0].length; continue; }
            throw new Error('char');
        }
        return out;
    }

    function parse(src) {
        const tk = tokenize(src); let p = 0;
        const peek = () => tk[p], isOp = v => tk[p] && tk[p].t === 'op' && tk[p].v === v;
        function cmp() {
            let l = cat();
            while (tk[p] && tk[p].t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(tk[p].v)) { const op = tk[p++].v; l = ['bin', op, l, cat()]; }
            return l;
        }
        function cat() { let l = add(); while (isOp('&')) { p++; l = ['bin', '&', l, add()]; } return l; }
        function add() { let l = mul(); while (isOp('+') || isOp('-')) { const op = tk[p++].v; l = ['bin', op, l, mul()]; } return l; }
        function mul() { let l = unary(); while (isOp('*') || isOp('/')) { const op = tk[p++].v; l = ['bin', op, l, unary()]; } return l; }
        function unary() { if (isOp('-')) { p++; return ['neg', unary()]; } if (isOp('+')) { p++; return unary(); } return pow(); }
        function pow() { let l = post(); if (isOp('^')) { p++; return ['bin', '^', l, unary()]; } return l; }
        function post() { let l = prim(); while (isOp('%')) { p++; l = ['bin', '/', l, ['num', 100]]; } return l; }
        function prim() {
            const t = tk[p++]; if (!t) throw new Error('eof');
            if (t.t === 'num') return ['num', t.v];
            if (t.t === 'str') return ['str', t.v];
            if (t.t === 'ref') return ['ref', t.v, t.sh];
            if (t.t === 'range') return ['range', t.a, t.b, t.sh];
            if (t.t === 'id') { if (t.v === 'TRUE') return ['bool', true]; if (t.v === 'FALSE') return ['bool', false]; return ['err', '#NAME?']; }
            if (t.t === 'fn') {
                if (!isOp('(')) throw new Error('(');
                p++; const args = [];
                if (!isOp(')')) { for (;;) { args.push(cmp()); if (isOp(',')) { p++; continue; } break; } }
                if (!isOp(')')) throw new Error(')'); p++;
                return ['fn', t.v, args];
            }
            if (t.t === 'op' && t.v === '(') { const e = cmp(); if (!isOp(')')) throw new Error(')'); p++; return e; }
            throw new Error('tok');
        }
        const ast = cmp();
        if (p < tk.length) throw new Error('extra');
        return ast;
    }

    const astCache = new Map();
    function getAst(f) {
        if (astCache.has(f)) return astCache.get(f);
        let a; try { a = parse(f); } catch (e) { a = ['err', '#ERR!']; }
        if (astCache.size > 3000) astCache.clear();
        astCache.set(f, a); return a;
    }
    function flat(vals) {
        const out = [];
        for (const v of vals) { if (Array.isArray(v)) { for (const x of v) out.push(x); } else out.push(v); }
        return out;
    }
    function nums(vals, countText) {
        const out = [];
        for (const v of flat(vals)) {
            if (isErr(v)) return v;
            if (typeof v === 'number') out.push(v);
            else if (typeof v === 'boolean') { if (countText) out.push(v ? 1 : 0); }
            else if (v !== '' && countText) { const n = toNum(v); if (typeof n === 'number') out.push(n); else return n; }
        }
        return out;
    }
    function matchCrit(v, crit) {
        let c = crit, op = '=';
        if (typeof c === 'string') { const m = /^(<=|>=|<>|<|>|=)(.*)$/.exec(c); if (m) { op = m[1]; c = parseRaw(m[2]); } else c = parseRaw(c); }
        const a = typeof v === 'string' ? parseRaw(v) : v;
        if (typeof a === 'string' || typeof c === 'string') {
            const x = String(a).toLowerCase(), y = String(c).toLowerCase();
            return op === '=' ? x === y : op === '<>' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y;
        }
        return op === '=' ? a === c : op === '<>' ? a !== c : op === '<' ? a < c : op === '>' ? a > c : op === '<=' ? a <= c : a >= c;
    }
    const EPOCH = Date.UTC(1899, 11, 30);
    const toSerial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
    const fromSerial = (n) => new Date(EPOCH + Math.floor(n) * 86400000);
    const eqv = (x, y) => (typeof x === 'number' && typeof y === 'number') ? x === y : String(x).toLowerCase() === String(y).toLowerCase();
    const cmpv = (x, y) => { if (typeof x === 'number' && typeof y === 'number') return x - y; const a = String(x).toLowerCase(), b = String(y).toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; };
    const pad = (n, l) => String(n).padStart(l || 2, '0');
    function fmtDateTok(v, f) {
        const d = fromSerial(v), secs = Math.round((v - Math.floor(v)) * 86400), H = Math.floor(secs / 3600) % 24, Mi = Math.floor(secs / 60) % 60, S = secs % 60, Y = d.getUTCFullYear(), Mo = d.getUTCMonth() + 1, D = d.getUTCDate();
        const toks = f.match(/y{1,4}|m{1,4}|d{1,4}|h{1,2}|s{1,2}|[^ymdhs]+/gi) || [];
        return toks.map((t, i) => {
            const l = t.toLowerCase();
            if (/^y+$/.test(l)) return l.length <= 2 ? pad(Y % 100) : pad(Y, 4);
            if (/^d+$/.test(l)) return l.length === 1 ? String(D) : l.length === 2 ? pad(D) : d.toLocaleString(window.appLocale(), { weekday: l.length === 3 ? 'short' : 'long', timeZone: 'UTC' });
            if (/^h+$/.test(l)) return l.length === 1 ? String(H) : pad(H);
            if (/^s+$/.test(l)) return l.length === 1 ? String(S) : pad(S);
            if (/^m+$/.test(l)) {
                const prev = toks.slice(0, i).reverse().find(x => /^[a-z]+$/i.test(x)), next = toks.slice(i + 1).find(x => /^[a-z]+$/i.test(x)), isMin = (prev && /^h/i.test(prev)) || (next && /^s/i.test(next));
                if (isMin) return l.length === 1 ? String(Mi) : pad(Mi);
                return l.length === 1 ? String(Mo) : l.length === 2 ? pad(Mo) : d.toLocaleString(window.appLocale(), { month: l.length === 3 ? 'short' : 'long', timeZone: 'UTC' });
            }
            return t;
        }).join('');
    }
    function textFmt(v, f) {
        if (isErr(v)) return v; if (typeof v === 'string') { const p = parseRaw(v); if (typeof p !== 'number') return v; v = p; } if (typeof v !== 'number') return toStr(v);
        if (/[ymdhs]/i.test(f.replace(/\\./g, '').replace(/"[^"]*"/g, '')) && !/0|#/.test(f)) return fmtDateTok(v, f.replace(/\\(.)/g, '$1').replace(/"/g, ''));
        const pct = f.includes('%'), sci = /e\+0/i.test(f); let x = pct ? v * 100 : v; const dm = /\.([0#]+)/.exec(f), dec = dm ? dm[1].length : 0, grp = f.includes(',');
        if (sci) { const e = x.toExponential(dec).replace(/e([+-])(\d)$/, 'E$10$2').replace('e', 'E'); return e; }
        let s = x.toFixed(dec); if (grp) { const [ip, fp] = s.split('.'); s = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fp ? '.' + fp : ''); }
        const pre = (/^[^0#]*/.exec(f) || [''])[0].replace(/\\(.)/g, '$1').replace(/"/g, ''); const suf = (/[^0#.,%]*(%?)[^0#.,]*$/.exec(f) || [''])[0];
        return pre.replace(/[,.]/g, '') + s + (pct ? '%' : '') + (pct ? '' : suf.replace(/\\(.)/g, '$1').replace(/"/g, '').replace(/^%/, ''));
    }
    const FN = {
        SUM: a => { const n = nums(a); return isErr(n) ? n : n.reduce((s, x) => s + x, 0); },
        AVERAGE: a => { const n = nums(a); if (isErr(n)) return n; return n.length ? n.reduce((s, x) => s + x, 0) / n.length : ERR('#DIV/0!'); },
        MIN: a => { const n = nums(a); return isErr(n) ? n : (n.length ? Math.min(...n) : 0); },
        MAX: a => { const n = nums(a); return isErr(n) ? n : (n.length ? Math.max(...n) : 0); },
        COUNT: a => flat(a).filter(v => typeof v === 'number').length,
        COUNTA: a => flat(a).filter(v => v !== '' && v !== null).length,
        PRODUCT: a => { const n = nums(a); return isErr(n) ? n : n.reduce((s, x) => s * x, 1); },
        MEDIAN: a => { const n = nums(a); if (isErr(n)) return n; if (!n.length) return ERR('#NUM!'); n.sort((x, y) => x - y); const m = n.length >> 1; return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2; },
        ABS: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.abs(x); },
        SQRT: a => { const x = toNum(a[0]); return isErr(x) ? x : x < 0 ? ERR('#NUM!') : Math.sqrt(x); },
        INT: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.floor(x); },
        ROUND: a => { const x = toNum(a[0]), d = a.length > 1 ? toNum(a[1]) : 0; if (isErr(x)) return x; if (isErr(d)) return d; const f = Math.pow(10, d); return Math.round((x + Number.EPSILON) * f) / f; },
        ROUNDUP: a => { const x = toNum(a[0]), d = a.length > 1 ? toNum(a[1]) : 0; if (isErr(x)) return x; const f = Math.pow(10, d); return (x < 0 ? -1 : 1) * Math.ceil(Math.abs(x) * f - 1e-9) / f; },
        ROUNDDOWN: a => { const x = toNum(a[0]), d = a.length > 1 ? toNum(a[1]) : 0; if (isErr(x)) return x; const f = Math.pow(10, d); return (x < 0 ? -1 : 1) * Math.floor(Math.abs(x) * f + 1e-9) / f; },
        POWER: a => { const x = toNum(a[0]), y = toNum(a[1]); return isErr(x) ? x : isErr(y) ? y : Math.pow(x, y); },
        MOD: a => { const x = toNum(a[0]), y = toNum(a[1]); if (isErr(x)) return x; if (isErr(y)) return y; return y === 0 ? ERR('#DIV/0!') : x - y * Math.floor(x / y); },
        PI: () => Math.PI,
        IF: null, IFERROR: null,
        AND: a => { for (const v of flat(a)) { const b = toBool(v); if (isErr(b)) return b; if (!b) return false; } return true; },
        OR: a => { for (const v of flat(a)) { const b = toBool(v); if (isErr(b)) return b; if (b) return true; } return false; },
        NOT: a => { const b = toBool(a[0]); return isErr(b) ? b : !b; },
        CONCAT: a => flat(a).map(toStr).join(''),
        CONCATENATE: a => flat(a).map(toStr).join(''),
        LEN: a => toStr(a[0]).length,
        UPPER: a => toStr(a[0]).toUpperCase(),
        LOWER: a => toStr(a[0]).toLowerCase(),
        TRIM: a => toStr(a[0]).trim().replace(/\s+/g, ' '),
        LEFT: a => toStr(a[0]).slice(0, a.length > 1 ? Math.max(0, toNum(a[1])) : 1),
        RIGHT: a => { const s = toStr(a[0]), n = a.length > 1 ? Math.max(0, toNum(a[1])) : 1; return n ? s.slice(-n) : ''; },
        MID: a => { const s = toStr(a[0]), st = toNum(a[1]), n = toNum(a[2]); return s.substr(Math.max(0, st - 1), Math.max(0, n)); },
        TODAY: () => { const d = new Date(); return toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate()); },
        NOW: () => { const d = new Date(); return toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate()) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400; },
        DATE: a => { const y = toNum(a[0]), m = toNum(a[1]), d = toNum(a[2]); if (isErr(y)) return y; if (isErr(m)) return m; if (isErr(d)) return d; return toSerial(y, m, d); },
        YEAR: a => { const n = toNum(a[0]); return isErr(n) ? n : fromSerial(n).getUTCFullYear(); },
        MONTH: a => { const n = toNum(a[0]); return isErr(n) ? n : fromSerial(n).getUTCMonth() + 1; },
        DAY: a => { const n = toNum(a[0]); return isErr(n) ? n : fromSerial(n).getUTCDate(); },
        WEEKDAY: a => { const n = toNum(a[0]); if (isErr(n)) return n; const t = a.length > 1 ? toNum(a[1]) : 1, w = fromSerial(n).getUTCDay(); return t === 2 ? (w + 6) % 7 + 1 : t === 3 ? (w + 6) % 7 : w + 1; },
        HOUR: a => { const n = toNum(a[0]); return isErr(n) ? n : Math.floor(Math.round((n - Math.floor(n)) * 86400) / 3600) % 24; },
        MINUTE: a => { const n = toNum(a[0]); return isErr(n) ? n : Math.floor(Math.round((n - Math.floor(n)) * 86400) / 60) % 60; },
        SECOND: a => { const n = toNum(a[0]); return isErr(n) ? n : Math.round((n - Math.floor(n)) * 86400) % 60; },
        COUNTBLANK: a => flat(a).filter(v => v === '' || v === null || v === undefined).length,
        SUMIFS: a => { const s = flat([a[0]]), crit = []; for (let i = 1; i + 1 < a.length; i += 2) crit.push([flat([a[i]]), a[i + 1]]); let t = 0; s.forEach((x, j) => { if (typeof x === 'number' && crit.every(([r, c]) => matchCrit(r[j], c))) t += x; }); return t; },
        COUNTIFS: a => { const crit = []; for (let i = 0; i + 1 < a.length; i += 2) crit.push([flat([a[i]]), a[i + 1]]); const n = crit.length ? crit[0][0].length : 0; let t = 0; for (let j = 0; j < n; j++) if (crit.every(([r, c]) => matchCrit(r[j], c))) t++; return t; },
        AVERAGEIFS: a => { const s = flat([a[0]]), crit = []; for (let i = 1; i + 1 < a.length; i += 2) crit.push([flat([a[i]]), a[i + 1]]); let t = 0, k = 0; s.forEach((x, j) => { if (typeof x === 'number' && crit.every(([r, c]) => matchCrit(r[j], c))) { t += x; k++; } }); return k ? t / k : ERR('#DIV/0!'); },
        VLOOKUP: a => {
            const t = a[1]; if (!Array.isArray(t) || !t.cols) return ERR('#VALUE!'); const cols = t.cols, rows = t.length / cols, ci = toNum(a[2]); if (isErr(ci) || ci < 1 || ci > cols) return ERR('#REF!');
            const approx = a.length > 3 ? toBool(a[3]) : true; if (isErr(approx)) return approx; const key = Array.isArray(a[0]) ? a[0][0] : a[0];
            if (!approx) { for (let i = 0; i < rows; i++) if (eqv(t[i * cols], key)) return t[i * cols + ci - 1]; return ERR('#N/A'); }
            let best = -1; for (let i = 0; i < rows; i++) { if (cmpv(t[i * cols], key) <= 0) best = i; else break; } return best < 0 ? ERR('#N/A') : t[best * cols + ci - 1];
        },
        HLOOKUP: a => {
            const t = a[1]; if (!Array.isArray(t) || !t.cols) return ERR('#VALUE!'); const cols = t.cols, rows = t.length / cols, ri = toNum(a[2]); if (isErr(ri) || ri < 1 || ri > rows) return ERR('#REF!');
            const approx = a.length > 3 ? toBool(a[3]) : true; if (isErr(approx)) return approx; const key = Array.isArray(a[0]) ? a[0][0] : a[0];
            if (!approx) { for (let j = 0; j < cols; j++) if (eqv(t[j], key)) return t[(ri - 1) * cols + j]; return ERR('#N/A'); }
            let best = -1; for (let j = 0; j < cols; j++) { if (cmpv(t[j], key) <= 0) best = j; else break; } return best < 0 ? ERR('#N/A') : t[(ri - 1) * cols + best];
        },
        INDEX: a => {
            const t = a[0]; if (!Array.isArray(t)) return t; const cols = t.cols || t.length, rows = t.rows || 1; let r = toNum(a[1]), c = a.length > 2 ? toNum(a[2]) : null; if (isErr(r)) return r; if (c !== null && isErr(c)) return c;
            if (c === null) { if (rows === 1) { c = r; r = 1; } else if (cols === 1) c = 1; else c = 1; }
            if (r < 1 || c < 1 || r > rows || c > cols) return ERR('#REF!'); return t[(r - 1) * cols + (c - 1)];
        },
        MATCH: a => {
            const t = flat([a[1]]), ty = a.length > 2 ? toNum(a[2]) : 1, key = Array.isArray(a[0]) ? a[0][0] : a[0]; if (isErr(ty)) return ty;
            if (ty === 0) { for (let i = 0; i < t.length; i++) if (eqv(t[i], key)) return i + 1; return ERR('#N/A'); }
            let best = -1; for (let i = 0; i < t.length; i++) { const c = cmpv(t[i], key); if (ty > 0 ? c <= 0 : c >= 0) best = i; else break; } return best < 0 ? ERR('#N/A') : best + 1;
        },
        ISNUMBER: a => typeof (Array.isArray(a[0]) ? a[0][0] : a[0]) === 'number',
        ISTEXT: a => { const v = Array.isArray(a[0]) ? a[0][0] : a[0]; return typeof v === 'string' && v !== ''; },
        ISBLANK: a => { const v = Array.isArray(a[0]) ? a[0][0] : a[0]; return v === '' || v === null || v === undefined; },
        ISEVEN: a => { const n = toNum(a[0]); return isErr(n) ? n : Math.floor(Math.abs(n)) % 2 === 0; },
        ISODD: a => { const n = toNum(a[0]); return isErr(n) ? n : Math.floor(Math.abs(n)) % 2 === 1; },
        NA: () => ERR('#N/A'),
        SUBSTITUTE: a => { const t = toStr(a[0]), o = toStr(a[1]), n = toStr(a[2]); if (!o) return t; if (a.length > 3) { const k = toNum(a[3]); let i = -1, c = 0, from = 0; while ((i = t.indexOf(o, from)) >= 0) { if (++c === k) return t.slice(0, i) + n + t.slice(i + o.length); from = i + o.length; } return t; } return t.split(o).join(n); },
        FIND: a => { const i = toStr(a[1]).indexOf(toStr(a[0]), a.length > 2 ? toNum(a[2]) - 1 : 0); return i < 0 ? ERR('#VALUE!') : i + 1; },
        SEARCH: a => { const i = toStr(a[1]).toLowerCase().indexOf(toStr(a[0]).toLowerCase(), a.length > 2 ? toNum(a[2]) - 1 : 0); return i < 0 ? ERR('#VALUE!') : i + 1; },
        REPT: a => { const n = toNum(a[1]); return isErr(n) ? n : toStr(a[0]).repeat(Math.max(0, Math.min(1000, n | 0))); },
        VALUE: a => { const v = parseRaw(toStr(a[0])); return typeof v === 'number' ? v : ERR('#VALUE!'); },
        PROPER: a => toStr(a[0]).toLowerCase().replace(/(^|[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ])([a-zA-Zçğıöşü])/g, (m, p, c) => p + c.toLocaleUpperCase()),
        EXACT: a => toStr(a[0]) === toStr(a[1]),
        TEXTJOIN: a => { const d = toStr(a[0]), ign = toBool(a[1]); return flat(a.slice(2)).filter(v => !(ign === true && (v === '' || v === null))).map(toStr).join(d); },
        TEXT: a => textFmt(a[0], toStr(a[1])),
        LARGE: a => { const n = nums([a[0]]); const k = toNum(a[1]); if (isErr(n)) return n; n.sort((x, y) => y - x); return k >= 1 && k <= n.length ? n[k - 1] : ERR('#NUM!'); },
        SMALL: a => { const n = nums([a[0]]); const k = toNum(a[1]); if (isErr(n)) return n; n.sort((x, y) => x - y); return k >= 1 && k <= n.length ? n[k - 1] : ERR('#NUM!'); },
        VAR: a => { const n = nums(a); if (isErr(n)) return n; if (n.length < 2) return ERR('#DIV/0!'); const m = n.reduce((s, x) => s + x, 0) / n.length; return n.reduce((s, x) => s + (x - m) * (x - m), 0) / (n.length - 1); },
        STDEV: a => { const n = nums(a); if (isErr(n)) return n; if (n.length < 2) return ERR('#DIV/0!'); const m = n.reduce((s, x) => s + x, 0) / n.length; return Math.sqrt(n.reduce((s, x) => s + (x - m) * (x - m), 0) / (n.length - 1)); },
        CEILING: a => { const x = toNum(a[0]), s = a.length > 1 ? toNum(a[1]) : 1; return isErr(x) ? x : isErr(s) ? s : (s === 0 ? 0 : Math.ceil(x / s) * s); },
        FLOOR: a => { const x = toNum(a[0]), s = a.length > 1 ? toNum(a[1]) : 1; return isErr(x) ? x : isErr(s) ? s : (s === 0 ? 0 : Math.floor(x / s) * s); },
        TRUNC: a => { const x = toNum(a[0]), d = a.length > 1 ? toNum(a[1]) : 0; if (isErr(x)) return x; const f = Math.pow(10, d); return Math.trunc(x * f) / f; },
        SIGN: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.sign(x); },
        EXP: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.exp(x); },
        LN: a => { const x = toNum(a[0]); return isErr(x) ? x : x > 0 ? Math.log(x) : ERR('#NUM!'); },
        LOG10: a => { const x = toNum(a[0]); return isErr(x) ? x : x > 0 ? Math.log10(x) : ERR('#NUM!'); },
        LOG: a => { const x = toNum(a[0]), b = a.length > 1 ? toNum(a[1]) : 10; return isErr(x) ? x : isErr(b) ? b : (x > 0 && b > 0 && b !== 1 ? Math.log(x) / Math.log(b) : ERR('#NUM!')); },
        SIN: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.sin(x); }, COS: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.cos(x); },
        TAN: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.tan(x); }, ATAN: a => { const x = toNum(a[0]); return isErr(x) ? x : Math.atan(x); },
        RAND: () => Math.random(), RANDBETWEEN: a => { const lo = toNum(a[0]), hi = toNum(a[1]); return isErr(lo) ? lo : isErr(hi) ? hi : Math.floor(lo + Math.random() * (hi - lo + 1)); },
        CHOOSE: a => { const i = toNum(a[0]); if (isErr(i)) return i; return i >= 1 && i < a.length ? a[Math.floor(i)] : ERR('#VALUE!'); },
        ROWS: a => (Array.isArray(a[0]) ? (a[0].rows || a[0].length) : 1), COLUMNS: a => (Array.isArray(a[0]) ? (a[0].cols || 1) : 1),
        SUMPRODUCT: a => { const arrs = a.map(x => flat([x])); const n = arrs[0].length; if (arrs.some(x => x.length !== n)) return ERR('#VALUE!'); let t = 0; for (let i = 0; i < n; i++) { let p = 1; for (const x of arrs) p *= typeof x[i] === 'number' ? x[i] : 0; t += p; } return t; },
        PMT: a => { const r = toNum(a[0]), n = toNum(a[1]), pv = toNum(a[2]); if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pv)) return pv; return r === 0 ? -pv / n : -pv * r / (1 - Math.pow(1 + r, -n)); },
        FV: a => { const r = toNum(a[0]), n = toNum(a[1]), pm = toNum(a[2]), pv = a.length > 3 ? toNum(a[3]) : 0; return r === 0 ? -(pv + pm * n) : -(pv * Math.pow(1 + r, n) + pm * (Math.pow(1 + r, n) - 1) / r); },
        SUMIF: a => { const r = flat([a[0]]), c = a[1], s = a.length > 2 ? flat([a[2]]) : r; let t = 0; r.forEach((v, i) => { if (matchCrit(v, c)) { const x = s[i]; if (typeof x === 'number') t += x; } }); return t; },
        COUNTIF: a => flat([a[0]]).filter(v => matchCrit(v, a[1])).length,
        AVERAGEIF: a => { const r = flat([a[0]]), c = a[1], s = a.length > 2 ? flat([a[2]]) : r; let t = 0, k = 0; r.forEach((v, i) => { if (matchCrit(v, c)) { const x = s[i]; if (typeof x === 'number') { t += x; k++; } } }); return k ? t / k : ERR('#DIV/0!'); }
    };

    function makeCtx(sheet, book, shared) {
        shared = shared || new Map(); const cache = new Map(), stack = new Set();
        const other = (name) => { if (!book) return null; const nm = String(name).toLowerCase(); const sh = book.find(x => String(x.name).toLowerCase() === nm); if (!sh) return null; if (!shared.has(sh)) makeCtx(sh, book, shared); return shared.get(sh); };
        function cell(key) {
            if (cache.has(key)) return cache.get(key);
            if (stack.has(key)) return ERR('#CIRC!');
            const raw = sheet.data[key];
            if (raw === undefined || raw === '') return '';
            let v;
            if (typeof raw === 'string' && raw[0] === '=') {
                stack.add(key);
                try { v = ev(getAst(raw.slice(1))); } catch (e) { v = ERR('#ERR!'); }
                stack.delete(key);
                if (Array.isArray(v)) v = v.length ? v[0] : '';
            } else v = parseRaw(raw);
            cache.set(key, v); return v;
        }
        function rng(a, b, shName) {
            if (shName) { const o = other(shName); return o ? o.rng(a, b) : ERR('#REF!'); }
            const A = REF_RE.exec(a), B = REF_RE.exec(b); if (!A || !B) return ERR('#REF!');
            let c1 = colIndex(A[2]), c2 = colIndex(B[2]), r1 = +A[4], r2 = +B[4];
            if (c1 > c2) [c1, c2] = [c2, c1]; if (r1 > r2) [r1, r2] = [r2, r1];
            const out = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push(cell(colName(c) + r));
            out.rows = r2 - r1 + 1; out.cols = c2 - c1 + 1; return out;
        }
        function ev(n) {
            switch (n[0]) {
                case 'num': case 'str': case 'bool': return n[1];
                case 'err': return ERR(n[1]);
                case 'ref': { const m = REF_RE.exec(n[1]); if (!m) return ERR('#REF!'); if (n[2]) { const o = other(n[2]); return o ? o.cell(m[2].toUpperCase() + m[4]) : ERR('#REF!'); } return cell(m[2].toUpperCase() + m[4]); }
                case 'range': return rng(n[1], n[2], n[3]);
                case 'neg': { const x = toNum(ev(n[1])); return isErr(x) ? x : -x; }
                case 'bin': {
                    const op = n[1]; let l = ev(n[2]), r = ev(n[3]);
                    if (Array.isArray(l)) l = l[0]; if (Array.isArray(r)) r = r[0];
                    if (isErr(l)) return l; if (isErr(r)) return r;
                    if (op === '&') return toStr(l) + toStr(r);
                    if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
                        let a = l, b = r;
                        if (typeof a === 'string' && typeof b === 'string') { a = a.toLowerCase(); b = b.toLowerCase(); }
                        else if (typeof a !== typeof b) { const x = toNum(a), y = toNum(b); if (typeof x === 'number' && typeof y === 'number' && (typeof a !== 'string' || a === '') && (typeof b !== 'string' || b === '')) { a = x; b = y; } else { a = String(toStr(a)); b = String(toStr(b)); } }
                        return op === '=' ? a === b : op === '<>' ? a !== b : op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
                    }
                    const x = toNum(l), y = toNum(r); if (isErr(x)) return x; if (isErr(y)) return y;
                    switch (op) {
                        case '+': return x + y; case '-': return x - y; case '*': return x * y;
                        case '/': return y === 0 ? ERR('#DIV/0!') : x / y;
                        case '^': { const z = Math.pow(x, y); return Number.isFinite(z) ? z : ERR('#NUM!'); }
                    }
                    return ERR('#ERR!');
                }
                case 'fn': {
                    const name = n[1], args = n[2];
                    if (name === 'IF') {
                        if (args.length < 2) return ERR('#ERR!');
                        const c = toBool(ev(args[0])); if (isErr(c)) return c;
                        if (c) return ev(args[1]); return args.length > 2 ? ev(args[2]) : false;
                    }
                    if (name === 'ISERROR' || name === 'ISERR') { const v = ev(args[0]); return isErr(v); }
                    if (name === 'ISNA') { const v = ev(args[0]); return isErr(v) && v.err === '#N/A'; }
                    if (name === 'IFERROR') { const v = ev(args[0]); return isErr(v) ? (args.length > 1 ? ev(args[1]) : '') : v; }
                    const f = FN[name]; if (!f) return ERR('#NAME?');
                    const vals = args.map(ev);
                    for (const v of vals) if (isErr(v)) return v;
                    const r = f(vals);
                    return typeof r === 'number' && !Number.isFinite(r) ? ERR('#NUM!') : r;
                }
            }
            return ERR('#ERR!');
        }
        const self = { cell, rng }; shared.set(sheet, self); return self;
    }

    function shiftFormula(f, dr, dc) {
        if (typeof f !== 'string' || f[0] !== '=') return f;
        let out = '', i = 0;
        while (i < f.length) {
            if (f[i] === '"') { let j = i + 1; while (j < f.length && !(f[j] === '"' && f[j + 1] !== '"')) j += (f[j] === '"' ? 2 : 1); out += f.slice(i, j + 1); i = j + 1; continue; }
            if (f[i] === "'") { const j = f.indexOf("'", i + 1); if (j > 0) { out += f.slice(i, j + 1); i = j + 1; continue; } }
            const m = /^(\$?)([A-Za-z])(\$?)(\d{1,3})(?![A-Za-z0-9_(])/.exec(f.slice(i));
            const prev = i > 0 ? f[i - 1] : '';
            if (m && !/[A-Za-z0-9_.]/.test(prev)) {
                let c = colIndex(m[2]), r = +m[4];
                if (!m[1]) c += dc; if (!m[3]) r += dr;
                out += (c < 0 || c >= MAXC || r < 1 || r > MAXR) ? '#REF!' : (m[1] + colName(c) + m[3] + r);
                i += m[0].length; continue;
            }
            out += f[i++];
        }
        return out;
    }

    const CURR = { cur: 'TRY', usd: 'USD', eur: 'EUR' };
    function formatValue(v, nf) {
        if (isErr(v)) return v.err;
        if (v === '' || v === null || v === undefined) return '';
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
        if (typeof v === 'number') {
            if (nf && /^d\d$/.test(nf)) { const d = +nf.slice(1); return v.toLocaleString(window.appLocale(), { minimumFractionDigits: d, maximumFractionDigits: d }); }
            if (nf === 'pct') return (v * 100).toFixed(1).replace(/\.0$/, '') + '%';
            if (nf === 'p0') return Math.round(v * 100) + '%';
            if (nf === 'p2') return (v * 100).toFixed(2) + '%';
            if (CURR[nf]) return v.toLocaleString(window.appLocale(), { style: 'currency', currency: CURR[nf] });
            if (nf === 'date') return fmtDateTok(v, 'yyyy-mm-dd'); if (nf === 'date2') return fmtDateTok(v, 'dd.mm.yyyy');
            if (nf === 'time') return fmtDateTok(v, 'hh:mm:ss'); if (nf === 'dt') return fmtDateTok(v, 'yyyy-mm-dd hh:mm');
            if (nf === 'sci') return textFmt(v, '0.00E+00');
            return String(+v.toPrecision(12));
        }
        return String(v);
    }
    function parseCSV(text) {
        const t = text.replace(/^\uFEFF/, '');
        const first = t.split(/\r?\n/)[0] || '';
        const cnt = ch => first.split(ch).length - 1;
        const d = cnt('\t') >= cnt(';') && cnt('\t') >= cnt(',') && cnt('\t') > 0 ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
        const rows = []; let row = [], cur = '', q = false;
        for (let i = 0; i < t.length; i++) {
            const ch = t[i];
            if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
            else if (ch === '"') q = true;
            else if (ch === d) { row.push(cur); cur = ''; }
            else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
            else cur += ch;
        }
        if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
        return rows;
    }
    function toCSV(rows) {
        return rows.map(r => r.map(c => { const s = String(c); return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
    }
    return { MAXR, MAXC, colName, colIndex, makeCtx, shiftFormula, formatValue, parseCSV, toCSV, parseRaw, isErr, REF_RE, toSerial, fromSerial, textFmt };
})();

const Spreadsheet = {
    KEY: 'berkeos_spreadsheet_v2', OLD: 'berkeos_spreadsheet_data',
    sheets: [], active: 0, sel: { r: 1, c: 0 }, anchor: { r: 1, c: 0 }, undo: [], redo: [], clip: null, win: null, editing: false, _saveT: 0,
    _key() { return (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(this.KEY) : this.KEY; },
    newSheet(name) { return { name, rows: 30, cols: 12, data: {}, fmt: {}, merges: [], cw: {}, rh: {}, charts: [] }; },
    init() {
        this.sheets = []; this.active = 0;
        try {
            const j = JSON.parse(localStorage.getItem(this._key()) || 'null');
            if (j && Array.isArray(j.sheets) && j.sheets.length) {
                this.sheets = j.sheets.map(s => this.normSheet(s));
                this.active = Math.min(this.sheets.length - 1, j.active | 0);
            }
        } catch (e) {  }
        if (!this.sheets.length) {
            const s = this.newSheet(tl('l.spreadsheet.sheet_1'));
            try { const old = JSON.parse(localStorage.getItem(this.OLD) || 'null'); if (old && typeof old === 'object') s.data = old; } catch (e) { }
            this.sheets = [s];
        }
        this.undo = []; this.redo = []; this.sel = { r: 1, c: 0 }; this.anchor = { r: 1, c: 0 };
    },
    get sh() { return this.sheets[this.active]; },
    save() { this._ver = (this._ver || 0) + 1; clearTimeout(this._saveT); this._saveT = setTimeout(() => { try { localStorage.setItem(this._key(), JSON.stringify({ sheets: this.sheets, active: this.active })); } catch (e) { } }, 250); },
    snap() { this.undo.push(JSON.stringify([this.active, this.sheets])); if (this.undo.length > 60) this.undo.shift(); this.redo = []; },
    doUndo(redo) {
        const from = redo ? this.redo : this.undo, to = redo ? this.undo : this.redo;
        if (!from.length) return;
        to.push(JSON.stringify([this.active, this.sheets]));
        const [a, s] = JSON.parse(from.pop()); this.sheets = s; this.active = Math.min(a, s.length - 1); this.save(); this.render();
    },
    range() { const a = this.anchor, b = this.sel; return { r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r), c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c) }; },
    key(r, c) { return SSEngine.colName(c) + r; },
    setRaw(k, v) { const d = this.sh.data; if (v === '' || v == null) delete d[k]; else d[k] = String(v); },
    fmtOf(k) { return this.sh.fmt[k] || null; },
    setFmt(k, patch) { const f = Object.assign({}, this.sh.fmt[k] || {}, patch); for (const x in f) if (f[x] === '' || f[x] === false || f[x] == null) delete f[x]; if (Object.keys(f).length) this.sh.fmt[k] = f; else delete this.sh.fmt[k]; },
    eachSel(fn) { const g = this.range(); for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) fn(this.key(r, c), r, c); },
    applyFmt(patch) { this.snap(); this.eachSel(k => this.setFmt(k, typeof patch === 'function' ? patch(this.fmtOf(k) || {}) : patch)); this.save(); this.paint(); },
    toggleFmt(prop) { const f = this.fmtOf(this.key(this.sel.r, this.sel.c)) || {}; const v = !f[prop]; this.applyFmt({ [prop]: v }); },
    clearSel() { this.snap(); this.eachSel(k => this.setRaw(k, '')); this.save(); this.paint(); this.syncBar(); },
    setCell(r, c, v) { const k = this.key(r, c); if ((this.sh.data[k] || '') === String(v)) return; this.snap(); this.setRaw(k, v); this.save(); },
    copy(cut) {
        const g = this.range(), rows = [], tsv = [];
        for (let r = g.r1; r <= g.r2; r++) { const row = [], tr = []; for (let c = g.c1; c <= g.c2; c++) { const k = this.key(r, c); row.push({ raw: this.sh.data[k] || '', fmt: this.sh.fmt[k] || null }); const v = this._ctx().cell(k); tr.push(SSEngine.formatValue(v, null)); } rows.push(row); tsv.push(tr.join('\t')); }
        this.clip = { rows, r: g.r1, c: g.c1 };
        this._clipText = tsv.join('\n');
        try { navigator.clipboard && navigator.clipboard.writeText(tsv.join('\n')); } catch (e) { }
        if (cut) this.clearSel();
    },
    async paste() {
        let text = null; try { text = await navigator.clipboard.readText(); } catch (e) { }
        const g = this.range(); this.snap();
        if (this.clip && (text === null || text === '' || this._clipText === text)) {
            const dr = g.r1 - this.clip.r, dc = g.c1 - this.clip.c;
            this.clip.rows.forEach((row, i) => row.forEach((cl, j) => {
                const r = g.r1 + i, c = g.c1 + j; if (r > this.sh.rows || c >= this.sh.cols) return;
                const k = this.key(r, c); this.setRaw(k, SSEngine.shiftFormula(cl.raw, dr, dc)); if (cl.fmt) this.sh.fmt[k] = Object.assign({}, cl.fmt); else delete this.sh.fmt[k];
            }));
        } else if (text) {
            SSEngine.parseCSV(text.indexOf('\t') >= 0 ? text : text.replace(/\r?\n$/, '')).forEach((row, i) => row.forEach((v, j) => {
                const r = g.r1 + i, c = g.c1 + j; if (r > SSEngine.MAXR || c >= SSEngine.MAXC) return;
                if (r > this.sh.rows) this.sh.rows = Math.min(SSEngine.MAXR, r); if (c >= this.sh.cols) this.sh.cols = c + 1;
                this.setRaw(this.key(r, c), v);
            }));
        }
        this.save(); this.render();
    },
    fill(dir) {
        const g = this.range(); this.snap();
        if (dir === 'down') { for (let c = g.c1; c <= g.c2; c++) { const src = this.sh.data[this.key(g.r1, c)] || ''; for (let r = g.r1 + 1; r <= Math.max(g.r2, g.r1 + (g.r2 === g.r1 ? 1 : 0)); r++) { if (r > this.sh.rows) break; this.setRaw(this.key(r, c), SSEngine.shiftFormula(src, r - g.r1, 0)); const f = this.sh.fmt[this.key(g.r1, c)]; if (f) this.sh.fmt[this.key(r, c)] = Object.assign({}, f); } } }
        else { for (let r = g.r1; r <= g.r2; r++) { const src = this.sh.data[this.key(r, g.c1)] || ''; for (let c = g.c1 + 1; c <= Math.max(g.c2, g.c1 + (g.c2 === g.c1 ? 1 : 0)); c++) { if (c >= this.sh.cols) break; this.setRaw(this.key(r, c), SSEngine.shiftFormula(src, 0, c - g.c1)); } } }
        this.save(); this.paint(); this.syncBar();
    },
    sort(desc) {
        const g = this.range(), col = this.sel.c, sh = this.sh; this.snap();
        let last = 0; for (const k in sh.data) { const m = /^[A-Z](\d+)$/.exec(k); if (m) last = Math.max(last, +m[1]); }
        const r1 = g.r1 === g.r2 ? 1 : g.r1, r2 = g.r1 === g.r2 ? last : g.r2; if (r2 <= r1) return;
        const ctx = SSEngine.makeCtx(sh), rows = [];
        for (let r = r1; r <= r2; r++) { const cells = {}, fm = {}; for (let c = 0; c < sh.cols; c++) { const k = this.key(r, c); if (sh.data[k] !== undefined) cells[c] = sh.data[k]; if (sh.fmt[k]) fm[c] = sh.fmt[k]; } rows.push({ r, cells, fm, v: ctx.cell(this.key(r, col)) }); }
        const cmp = (a, b) => { const x = a.v, y = b.v; if (x === '' && y !== '') return 1; if (y === '' && x !== '') return -1; if (typeof x === 'number' && typeof y === 'number') return x - y; return String(SSEngine.formatValue(x)).localeCompare(String(SSEngine.formatValue(y)), undefined, { numeric: true }); };
        rows.sort((a, b) => desc ? -cmp(a, b) : cmp(a, b));
        for (let r = r1; r <= r2; r++) for (let c = 0; c < sh.cols; c++) { delete sh.data[this.key(r, c)]; delete sh.fmt[this.key(r, c)]; }
        rows.forEach((row, i) => { const r = r1 + i; for (const c in row.cells) sh.data[this.key(r, +c)] = SSEngine.shiftFormula(row.cells[c], r - row.r, 0); for (const c in row.fm) sh.fmt[this.key(r, +c)] = row.fm[c]; });
        this.save(); this.paint();
    },
    _ctx() { return SSEngine.makeCtx(this.sh, this.sheets); },
    exportCSV() {
        const sh = this.sh, ctx = this._ctx(); let lastR = 0, lastC = 0;
        for (const k in sh.data) { const m = /^([A-Z])(\d+)$/.exec(k); if (m) { lastR = Math.max(lastR, +m[2]); lastC = Math.max(lastC, SSEngine.colIndex(m[1]) + 1); } }
        const rows = []; for (let r = 1; r <= lastR; r++) { const row = []; for (let c = 0; c < lastC; c++) { const v = ctx.cell(this.key(r, c)); row.push(SSEngine.isErr(v) ? v.err : (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v)); } rows.push(row); }
        const blob = new Blob(['\uFEFF' + SSEngine.toCSV(rows)], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = (sh.name || 'sheet').replace(/[^\w\- ]+/g, '_') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    },
    importCSV(file) {
        const rd = new FileReader();
        rd.onload = () => {
            const rows = SSEngine.parseCSV(String(rd.result)); this.snap();
            const sh = this.newSheet(String(file.name || 'CSV').replace(/\.[^.]*$/, '').slice(0, 24) || 'CSV');
            rows.slice(0, SSEngine.MAXR).forEach((row, i) => row.slice(0, SSEngine.MAXC).forEach((v, j) => { if (v !== '') sh.data[this.key(i + 1, j)] = v; }));
            sh.rows = Math.min(SSEngine.MAXR, Math.max(30, rows.length + 5)); sh.cols = Math.min(SSEngine.MAXC, Math.max(12, Math.max(0, ...rows.map(r => r.length)) + 1));
            this.sheets.push(sh); this.active = this.sheets.length - 1; this.save(); this.render();
        };
        rd.readAsText(file);
    },
    file: null, dir: [], pending: null, chartSel: null, _mm: {},
    t(k) { return tl(k); },
    _pr(ref) {
        const p = String(ref || '').toUpperCase().replace(/\$/g, '').split(':'), m1 = /^([A-Z])(\d{1,3})$/.exec(p[0]), m2 = /^([A-Z])(\d{1,3})$/.exec(p[1] || p[0]); if (!m1 || !m2) return null;
        const c1 = SSEngine.colIndex(m1[1]), c2 = SSEngine.colIndex(m2[1]), r1 = +m1[2], r2 = +m2[2];
        return { c1: Math.min(c1, c2), c2: Math.max(c1, c2), r1: Math.min(r1, r2), r2: Math.max(r1, r2) };
    },
    refOf(g) { return this.key(g.r1, g.c1) + ':' + this.key(g.r2, g.c2); },
    normSheet(s) {
        const nm = String(s.name || 'Sayfa').slice(0, 24);
        const merges = Array.isArray(s.merges) ? s.merges.filter(x => typeof x === 'string' && this._pr(x)) : [];
        const cw = {}, rh = {}; if (s.cw && typeof s.cw === 'object') for (const k in s.cw) { const v = +s.cw[k]; if (v >= 24 && v <= 600) cw[k] = Math.round(v); } if (s.rh && typeof s.rh === 'object') for (const k in s.rh) { const v = +s.rh[k]; if (v >= 14 && v <= 400) rh[k] = Math.round(v); }
        const charts = (Array.isArray(s.charts) ? s.charts : []).filter(c => c && typeof c === 'object' && typeof c.range === 'string').map(c => ({ id: String(c.id || ('ch' + Math.random().toString(36).slice(2, 8))), type: String(c.type || 'column'), range: c.range, title: String(c.title || ''), hdr: c.hdr !== false, lbl: c.lbl !== false, dir: c.dir === 'rows' ? 'rows' : 'cols', legend: c.legend !== false, x: +c.x || 60, y: +c.y || 60, w: Math.max(200, +c.w || 480), h: Math.max(140, +c.h || 300) }));
        return { name: nm, rows: Math.min(SSEngine.MAXR, Math.max(10, s.rows | 0 || 30)), cols: Math.min(SSEngine.MAXC, Math.max(5, s.cols | 0 || 12)), data: (s.data && typeof s.data === 'object') ? s.data : {}, fmt: (s.fmt && typeof s.fmt === 'object') ? s.fmt : {}, merges, cw, rh, charts };
    },
    mergeMap() {
        const mm = {}; (this.sh.merges || []).forEach(ref => { const g = this._pr(ref); if (!g) return; const o = { r1: g.r1, c1: g.c1, r2: g.r2, c2: g.c2, ref }; for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) mm[r + ',' + c] = o; });
        return mm;
    },
    doMerge() {
        const g = this.range(), sh = this.sh, hit = (sh.merges || []).filter(m => { const x = this._pr(m); return x && x.r1 <= g.r2 && x.r2 >= g.r1 && x.c1 <= g.c2 && x.c2 >= g.c1; });
        const single = g.r1 === g.r2 && g.c1 === g.c2, exact = hit.length === 1 && (() => { const x = this._pr(hit[0]); return x.r1 === g.r1 && x.r2 === g.r2 && x.c1 === g.c1 && x.c2 === g.c2; })();
        this.snap();
        if (hit.length && (single || exact)) sh.merges = sh.merges.filter(m => !hit.includes(m));
        else {
            if (single) return;
            sh.merges = (sh.merges || []).filter(m => !hit.includes(m)); sh.merges.push(this.refOf(g));
            this.eachSel((k, r, c) => { if (r !== g.r1 || c !== g.c1) delete sh.data[k]; });
            this.sel = { r: g.r1, c: g.c1 }; this.anchor = Object.assign({}, this.sel);
        }
        this.save(); this.render();
    },
    applyBorder(kind) {
        const g = this.range(); this.snap();
        this.eachSel((k, r, c) => {
            const f = this.fmtOf(k) || {}; let bd = f.bd || '';
            const add = (s) => { for (const ch of s) if (!bd.includes(ch)) bd += ch; };
            if (kind === 'none') bd = '';
            else if (kind === 'all') add('tblr');
            else if (kind === 'outer') { if (r === g.r1) add('t'); if (r === g.r2) add('b'); if (c === g.c1) add('l'); if (c === g.c2) add('r'); }
            else if (kind === 'top') { if (r === g.r1) add('t'); } else if (kind === 'bottom') { if (r === g.r2) add('b'); }
            else if (kind === 'left') { if (c === g.c1) add('l'); } else if (kind === 'right') { if (c === g.c2) add('r'); }
            this.setFmt(k, { bd, bc: bd ? (f.bc || '#8a8fa3') : '' });
        });
        this.save(); this.paint();
    },
    colW(c) { return this.sh.cw[c] || 92; },
    setColW(c, w) { const sh = this.sh; w = Math.max(24, Math.min(600, Math.round(w))); if (w === 92) delete sh.cw[c]; else sh.cw[c] = w; },
    applyWidths() {
        const sh = this.sh, tb = this.el.grid.querySelector('table'); if (!tb) return; let total = 38; const cols = tb.querySelectorAll('col');
        for (let c = 0; c < sh.cols; c++) { total += this.colW(c); if (cols[c + 1]) cols[c + 1].style.width = this.colW(c) + 'px'; } tb.style.width = total + 'px';
    },
    autoFit(c) {
        const cv = document.createElement('canvas').getContext('2d'); cv.font = '13px sans-serif'; let w = 40; const ctx = this._ctx();
        for (let r = 1; r <= this.sh.rows; r++) { const k = this.key(r, c); if (this.sh.data[k] === undefined) continue; const f = this.sh.fmt[k] || {}, txt = SSEngine.formatValue(ctx.cell(k), f.nf); cv.font = (f.b ? 'bold ' : '') + (f.fs ? Math.round(f.fs * 1.333) : 13) + 'px sans-serif'; w = Math.max(w, cv.measureText(txt).width + 18); }
        this.snap(); this.setColW(c, Math.min(400, w)); this.save(); this.applyWidths(); this.layoutCharts();
    },
    gridDown(e) {
        const th = e.target.closest('th[data-col]'), rh = e.target.closest('td.rh');
        if (th) { const rc = th.getBoundingClientRect(); if (e.clientX > rc.right - 6) { const c = +th.dataset.col; this.snap(); const x0 = e.clientX, w0 = this.colW(c); const mv = (ev) => { this.setColW(c, w0 + ev.clientX - x0); this.applyWidths(); this.layoutCharts(); }; const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); this.save(); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); e.preventDefault(); return true; } }
        if (rh) { const rc = rh.getBoundingClientRect(); if (e.clientY > rc.bottom - 5) { const r = +rh.dataset.row, tr = rh.parentElement; this.snap(); const y0 = e.clientY, h0 = rc.height; const mv = (ev) => { const h = Math.max(14, Math.min(400, Math.round(h0 + ev.clientY - y0))); this.sh.rh[r] = h; tr.style.height = h + 'px'; this.layoutCharts(); }; const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); this.save(); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); e.preventDefault(); return true; } }
        if (this.chartSel) this.selectChart(null);
        return false;
    },
    toolAction(a) {
        const t = this.t.bind(this);
        switch (a) {
            case 'u': this.toggleFmt('u'); return true; case 's': this.toggleFmt('s'); return true; case 'wr': this.toggleFmt('wr'); return true;
            case 'mg': this.doMerge(); return true; case 'nofill': this.applyFmt({ bg: '' }); return true;
            case 'new': this.newBook(); return true; case 'open': this.el.body.querySelector('[data-f="xlsx"]').click(); return true;
            case 'save': this.saveFile(); return true; case 'dlx': this.downloadXlsx(); return true;
            case 'chart': this.chartDialog(null); return true;
        }
        return false;
    },
    bindExtra(body) {
        const tb = body.querySelector('.ss-tb');
        tb.addEventListener('change', e => {
            const t = e.target, s = t.dataset && t.dataset.s;
            if (s === 'fs') { this.applyFmt({ fs: t.value ? +t.value : '' }); this.el.grid.focus(); }
            else if (s === 'bd') { if (t.value) this.applyBorder(t.value); t.value = ''; this.el.grid.focus(); }
        });
        body.querySelector('[data-f="xlsx"]').addEventListener('change', e => { const f = e.target.files[0]; if (f) this.openLocal(f); e.target.value = ''; });
        this.el.grid.addEventListener('dblclick', e => { const th = e.target.closest('th[data-col]'); if (th) { const rc = th.getBoundingClientRect(); if (e.clientX > rc.right - 6) { this.autoFit(+th.dataset.col); } } });
        this.el.grid.addEventListener('mousemove', e => { const th = e.target.closest && e.target.closest('th[data-col]'), rh = e.target.closest && e.target.closest('td.rh'); let cur = ''; if (th && e.clientX > th.getBoundingClientRect().right - 6) cur = 'col-resize'; else if (rh && e.clientY > rh.getBoundingClientRect().bottom - 5) cur = 'row-resize'; this.el.grid.style.cursor = cur; });
        this.el.grid.addEventListener('mousedown', e => this.chartDown(e), true);
        this.el.grid.addEventListener('dblclick', e => { const ch = e.target.closest && e.target.closest('.ss-ch'); if (ch) { const c = this.sh.charts.find(x => x.id === ch.dataset.id); if (c) this.chartDialog(c); } });
    },
    modal(html, buttons) {
        const root = this.el.body.querySelector('.ss'), el = document.createElement('div'); el.className = 'ss-modal'; el.innerHTML = `<div class="ss-dlg">${html}<div class="ss-dbt"></div></div>`;
        const bx = el.querySelector('.ss-dbt'); buttons.forEach(b => { const x = document.createElement('button'); x.textContent = b.label; if (b.primary) x.className = 'pri'; x.onclick = async () => { if (b.onClick && (await b.onClick(el)) === false) return; el.remove(); }; bx.appendChild(x); });
        root.appendChild(el); const f = el.querySelector('input,select'); if (f) f.focus(); return el;
    },
    note(msg, ico) { try { if (typeof showNotification === 'function') showNotification(ico || '📊', msg, ico || '📊', true); } catch (e) { } },
    CH_COLORS: ['#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47', '#264478', '#9E480E', '#636363', '#997300'],
    CH_TYPES: { column: ['Sütun', 'Column', 'Säulen', 'Colonnes'], colstack: ['Yığılmış sütun', 'Stacked column', 'Gestapelte Säulen', 'Colonnes empilées'], bar: ['Çubuk', 'Bar', 'Balken', 'Barres'], line: ['Çizgi', 'Line', 'Linie', 'Courbe'], area: ['Alan', 'Area', 'Fläche', 'Aire'], pie: ['Pasta', 'Pie', 'Kreis', 'Secteurs'], doughnut: ['Halka', 'Doughnut', 'Ring', 'Anneau'], scatter: ['Dağılım (XY)', 'Scatter (XY)', 'Streuung (XY)', 'Nuage (XY)'] },
    currentRegion(r, c) {
        const d = this.sh.data, has = (rr, cc) => rr >= 1 && cc >= 0 && rr <= this.sh.rows && cc < this.sh.cols && d[this.key(rr, cc)] !== undefined && d[this.key(rr, cc)] !== '';
        if (!has(r, c)) return { r1: r, c1: c, r2: r, c2: c }; let g = { r1: r, c1: c, r2: r, c2: c }, ch = true;
        while (ch) { ch = false; for (let cc = g.c1 - 1; cc <= g.c2 + 1; cc++) { for (const rr of [g.r1 - 1, g.r2 + 1]) { if (has(rr, cc)) { if (rr < g.r1) g.r1 = rr; else g.r2 = rr; ch = true; } } } for (let rr = g.r1 - 1; rr <= g.r2 + 1; rr++) { for (const cc of [g.c1 - 1, g.c2 + 1]) { if (has(rr, cc)) { if (cc < g.c1) g.c1 = cc; else g.c2 = cc; ch = true; } } } }
        return g;
    },
    chartData(ch) {
        const g = this._pr(ch.range); if (!g) return null; const ctx = this._ctx(), M = [];
        const toN = v => typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : (typeof v === 'string' && v !== '' && isFinite(parseFloat(v.replace(',', '.'))) ? parseFloat(v.replace(',', '.')) : null);
        for (let r = g.r1; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) { const k = this.key(r, c); row.push({ v: ctx.cell(k), nf: (this.sh.fmt[k] || {}).nf }); } M.push(row); }
        let A = M; if (ch.dir === 'rows') { A = M[0].map((_, j) => M.map(r => r[j])); }
        const r0 = ch.hdr ? 1 : 0, c0 = ch.lbl ? 1 : 0, str = x => SSEngine.formatValue(x.v, x.nf);
        const cats = [], xs = []; for (let i = r0; i < A.length; i++) { cats.push(ch.lbl ? str(A[i][0]) : String(i - r0 + 1)); xs.push(ch.lbl ? toN(A[i][0].v) : null); }
        const series = []; for (let j = c0; j < (A[0] || []).length; j++) { const vals = []; for (let i = r0; i < A.length; i++) vals.push(toN(A[i][j].v)); series.push({ name: ch.hdr ? str(A[0][j]) : (this.t('l.spreadsheet.series') + (j - c0 + 1)), vals }); }
        return { cats, xs, series };
    },
    niceTicks(lo, hi) {
        if (hi === lo) { hi = lo + 1; } const span = hi - lo, raw = span / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
        const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, t = []; for (let v = a; v <= b + st / 2; v += st) t.push(+v.toFixed(10)); return t;
    },
    fmtTick(v) { const a = Math.abs(v); if (a >= 1e9) return +(v / 1e9).toFixed(2) + 'B'; if (a >= 1e6) return +(v / 1e6).toFixed(2) + 'M'; if (a >= 1e4) return +(v / 1e3).toFixed(1) + 'K'; return String(+v.toFixed(4)); },
    chartSVG(ch, W, H) {
        const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), D = this.chartData(ch), P = this.CH_COLORS, type = ch.type;
        let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Segoe UI,Arial,sans-serif"><rect width="${W}" height="${H}" fill="#ffffff"/>`;
        if (!D || !D.series.length || !D.cats.length) return s + `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#888" font-size="13">${esc(this.t('l.spreadsheet.invalid_data_range'))}</text></svg>`;
        const pie = type === 'pie' || type === 'doughnut', top = ch.title ? 38 : 14; if (ch.title) s += `<text x="${W / 2}" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#222">${esc(ch.title)}</text>`;
        const legendItems = pie ? D.cats.map((c, i) => ({ n: c, c: P[i % P.length] })) : D.series.map((se, i) => ({ n: se.name, c: P[i % P.length] })), showLeg = ch.legend !== false && (pie || D.series.length > 1);
        let legH = 0; if (showLeg) { let x = 12, y = H - 10, rows = 1; const items = []; legendItems.forEach(it => { const w = 22 + Math.min(it.n.length, 22) * 6.4; if (x + w > W - 8) { x = 12; rows++; } items.push({ it, x, row: rows }); x += w + 10; }); legH = rows * 18 + 6; items.forEach(o => { const yy = H - legH + (o.row - 1) * 18 + 14; s += `<rect x="${o.x}" y="${yy - 9}" width="11" height="11" rx="2" fill="${o.it.c}"/><text x="${o.x + 16}" y="${yy}" font-size="11" fill="#444">${esc(o.it.n.length > 22 ? o.it.n.slice(0, 21) + '…' : o.it.n)}</text>`; }); }
        const bottom = H - legH - 4;
        if (pie) {
            const se = D.series[0], vals = se.vals.map(v => Math.max(0, v || 0)), tot = vals.reduce((a, b) => a + b, 0) || 1, cx = W / 2, cy = (top + bottom) / 2, R = Math.max(20, Math.min(W - 30, bottom - top - 10) / 2), r0 = type === 'doughnut' ? R * 0.55 : 0; let a0 = -Math.PI / 2;
            vals.forEach((v, i) => { const a1 = a0 + v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, f = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
                if (v / tot > 0.9999) s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${P[i % P.length]}"/>`;
                else if (v > 0) { const [x0, y0] = f(R, a0), [x1, y1] = f(R, a1), [xi1, yi1] = f(r0, a1), [xi0, yi0] = f(r0, a0); s += `<path d="M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 ${big} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}${r0 ? `L${xi1.toFixed(2)} ${yi1.toFixed(2)}A${r0} ${r0} 0 ${big} 0 ${xi0.toFixed(2)} ${yi0.toFixed(2)}Z` : `L${cx} ${cy}Z`}" fill="${P[i % P.length]}" stroke="#fff" stroke-width="1.5"><title>${esc(D.cats[i])}: ${v} (${(v / tot * 100).toFixed(1)}%)</title></path>`; if (v / tot > 0.05) { const [lx, ly] = f((R + r0) / 2 + (r0 ? 0 : R * 0.1), (a0 + a1) / 2); s += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#fff" font-weight="600">${(v / tot * 100).toFixed(0)}%</text>`; } }
                a0 = a1; });
            return s + '</svg>';
        }
        const left = 54, right = 14, xl = 30, pl = left, pr = W - right, pt = top, pb = bottom - xl, pw = pr - pl, ph = pb - pt, n = D.cats.length, stacked = type === 'colstack', horiz = type === 'bar';
        if (pw < 30 || ph < 30) return s + '</svg>';
        let all = []; if (stacked) { for (let i = 0; i < n; i++) { let p = 0, q = 0; D.series.forEach(se => { const v = se.vals[i] || 0; if (v >= 0) p += v; else q += v; }); all.push(p, q); } } else D.series.forEach(se => se.vals.forEach(v => { if (v !== null) all.push(v); }));
        let sc = type === 'scatter' ? { xs: D.xs.map((x, i) => x === null ? i + 1 : x) } : null;
        let lo = Math.min(0, ...all), hi = Math.max(0, ...all); if (type === 'scatter' || type === 'line') { lo = Math.min(...all); hi = Math.max(...all); if (lo > 0 && lo < hi * 0.6) lo = 0; }
        if (!all.length) { lo = 0; hi = 1; } const T = this.niceTicks(lo, hi), vmin = T[0], vmax = T[T.length - 1];
        const yv = v => pb - (v - vmin) / (vmax - vmin || 1) * ph, xv = v => pl + (v - vmin) / (vmax - vmin || 1) * pw;
        T.forEach(t => { if (horiz) { const x = xv(t); s += `<line x1="${x}" y1="${pt}" x2="${x}" y2="${pb}" stroke="#e3e6ec"/><text x="${x}" y="${pb + 14}" text-anchor="middle" font-size="10" fill="#666">${this.fmtTick(t)}</text>`; } else { const y = yv(t); s += `<line x1="${pl}" y1="${y}" x2="${pr}" y2="${y}" stroke="#e3e6ec"/><text x="${pl - 6}" y="${y + 3.5}" text-anchor="end" font-size="10" fill="#666">${this.fmtTick(t)}</text>`; } });
        s += horiz ? `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pb}" stroke="#999"/>` : `<line x1="${pl}" y1="${pb}" x2="${pr}" y2="${pb}" stroke="#999"/>`;
        const band = (horiz ? ph : pw) / n, ns = D.series.length;
        if (type === 'scatter') {
            const xsn = sc.xs, xlo = Math.min(...xsn), xhi = Math.max(...xsn), XT = this.niceTicks(xlo, xhi), xa = XT[0], xb = XT[XT.length - 1], sx = v => pl + (v - xa) / (xb - xa || 1) * pw;
            XT.forEach(t => { const x = sx(t); s += `<line x1="${x}" y1="${pt}" x2="${x}" y2="${pb}" stroke="#f0f2f6"/><text x="${x}" y="${pb + 14}" text-anchor="middle" font-size="10" fill="#666">${this.fmtTick(t)}</text>`; });
            D.series.forEach((se, k) => se.vals.forEach((v, i) => { if (v === null) return; s += `<circle cx="${sx(xsn[i]).toFixed(1)}" cy="${yv(v).toFixed(1)}" r="4" fill="${P[k % P.length]}" fill-opacity=".85"><title>${esc(se.name)}: (${xsn[i]}, ${v})</title></circle>`; })); return s + '</svg>';
        }
        const maxLab = Math.max(3, Math.floor(band / 6.2)), rot = !horiz && (n > 8 || D.cats.some(c => c.length > maxLab));
        D.cats.forEach((c, i) => { const lab = esc(c.length > (rot ? 14 : maxLab) ? c.slice(0, (rot ? 13 : maxLab - 1)) + '…' : c); if (horiz) s += `<text x="${pl - 6}" y="${(pt + band * (i + 0.5) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#555">${lab}</text>`; else { const x = pl + band * (i + 0.5); s += rot ? `<text transform="translate(${x.toFixed(1)} ${pb + 12}) rotate(-35)" text-anchor="end" font-size="10" fill="#555">${lab}</text>` : `<text x="${x.toFixed(1)}" y="${pb + 14}" text-anchor="middle" font-size="10" fill="#555">${lab}</text>`; } });
        if (type === 'column' || type === 'colstack' || type === 'bar') {
            for (let i = 0; i < n; i++) {
                let pos = 0, neg = 0; D.series.forEach((se, k) => {
                    const v = se.vals[i]; if (v === null || v === undefined) return; const col = P[k % P.length], gw = band * 0.76 / (stacked ? 1 : ns), off = band * 0.12 + (stacked ? 0 : k * gw);
                    let a, b; if (stacked) { if (v >= 0) { a = pos; b = pos + v; pos = b; } else { a = neg; b = neg + v; neg = b; } } else { a = 0; b = v; }
                    if (horiz) { const x1 = xv(Math.min(a, b)), x2 = xv(Math.max(a, b)); s += `<rect x="${x1.toFixed(1)}" y="${(pt + band * i + off).toFixed(1)}" width="${Math.max(0.5, x2 - x1).toFixed(1)}" height="${gw.toFixed(1)}" fill="${col}"><title>${esc(se.name)} · ${esc(D.cats[i])}: ${v}</title></rect>`; }
                    else { const y1 = yv(Math.max(a, b)), y2 = yv(Math.min(a, b)); s += `<rect x="${(pl + band * i + off).toFixed(1)}" y="${y1.toFixed(1)}" width="${gw.toFixed(1)}" height="${Math.max(0.5, y2 - y1).toFixed(1)}" fill="${col}"><title>${esc(se.name)} · ${esc(D.cats[i])}: ${v}</title></rect>`; }
                });
            }
        } else {
            D.series.forEach((se, k) => {
                const col = P[k % P.length], pts = []; se.vals.forEach((v, i) => { if (v !== null) pts.push([pl + band * (i + 0.5), yv(v), v, i]); }); if (!pts.length) return;
                if (type === 'area') s += `<polygon points="${pts[0][0].toFixed(1)},${yv(0)} ${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} ${pts[pts.length - 1][0].toFixed(1)},${yv(0)}" fill="${col}" fill-opacity=".35"/>`;
                s += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>`;
                pts.forEach(p => { s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="#fff" stroke="${col}" stroke-width="2"><title>${esc(se.name)} · ${esc(D.cats[p[3]])}: ${p[2]}</title></circle>`; });
            });
        }
        return s + '</svg>';
    },
    chartDefaults(g) {
        const ctx = this._ctx(); const isS = (r, c) => { const v = ctx.cell(this.key(r, c)); return typeof v === 'string' && v !== ''; }, isN = (r, c) => typeof ctx.cell(this.key(r, c)) === 'number';
        const hdr = g.r2 > g.r1 && isS(g.r1, g.c1 + (g.c2 > g.c1 ? 1 : 0)) && isN(g.r1 + 1, g.c1 + (g.c2 > g.c1 ? 1 : 0));
        const lbl = g.c2 > g.c1 && isS(g.r1 + (hdr ? 1 : 0), g.c1) || (g.c2 > g.c1 && !isN(g.r1 + (hdr ? 1 : 0), g.c1));
        return { hdr: !!(hdr || (g.c2 > g.c1 && isS(g.r1, g.c1 + 1))), lbl: !!lbl };
    },
    chartDialog(ch) {
        const g0 = this.range(), g = (g0.r1 === g0.r2 && g0.c1 === g0.c2) ? this.currentRegion(g0.r1, g0.c1) : g0, isNew = !ch, d = isNew ? this.chartDefaults(g) : ch, t = this.t.bind(this);
        const opt = (v, sel) => Object.keys(this.CH_TYPES).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${L.apply(null, this.CH_TYPES[k])}</option>`).join('');
        const m = this.modal(`<h3>${isNew ? tl('l.spreadsheet.insert_chart') : tl('l.spreadsheet.edit_chart')}</h3>
<label class="ss-r"><span>${tl('l.spreadsheet.type')}</span><select data-k="type">${opt(null, isNew ? 'column' : ch.type)}</select></label>
<label class="ss-r"><span>${tl('l.spreadsheet.data_range')}</span><input type="text" data-k="range" value="${isNew ? this.refOf(g) : ch.range}"></label>
<label class="ss-r"><span>${tl('l.spreadsheet.title')}</span><input type="text" data-k="title" value="${isNew ? '' : String(ch.title).replace(/"/g, '&quot;')}"></label>
<label class="ss-r"><span>${tl('l.spreadsheet.series_in')}</span><select data-k="dir"><option value="cols"${d.dir !== 'rows' ? ' selected' : ''}>${tl('l.spreadsheet.columns')}</option><option value="rows"${d.dir === 'rows' ? ' selected' : ''}>${tl('l.spreadsheet.rows')}</option></select></label>
<label class="ss-c"><input type="checkbox" data-k="hdr" ${d.hdr ? 'checked' : ''}> ${tl('l.spreadsheet.first_row_column_holds_series_names')}</label>
<label class="ss-c"><input type="checkbox" data-k="lbl" ${d.lbl ? 'checked' : ''}> ${tl('l.spreadsheet.first_column_row_holds_categories')}</label>
<label class="ss-c"><input type="checkbox" data-k="legend" ${d.legend !== false ? 'checked' : ''}> ${tl('l.spreadsheet.legend')}</label>`,
            [{ label: tl('l.spreadsheet.cancel') }, { label: isNew ? tl('l.spreadsheet.insert') : tl('l.spreadsheet.apply'), primary: true, onClick: (el) => {
                const q = k => el.querySelector(`[data-k="${k}"]`), gr = this._pr(q('range').value); if (!gr) { q('range').style.outline = '2px solid #ff6b6b'; return false; }
                this.snap(); const o = { type: q('type').value, range: this.refOf(gr), title: q('title').value.trim(), dir: q('dir').value, hdr: q('hdr').checked, lbl: q('lbl').checked, legend: q('legend').checked };
                if (isNew) { const sc = this.el.grid; const ch2 = Object.assign({ id: 'ch' + Math.random().toString(36).slice(2, 8), x: sc.scrollLeft + 70, y: sc.scrollTop + 60, w: 480, h: 300 }, o); this.sh.charts.push(ch2); this.chartSel = ch2.id; } else Object.assign(ch, o);
                this.save(); this.renderCharts();
            } }]);
    },
    renderCharts() {
        const grid = this.el.grid; let layer = grid.querySelector('.ss-chl'); if (layer) layer.remove();
        layer = document.createElement('div'); layer.className = 'ss-chl'; grid.appendChild(layer); const t = this.t.bind(this);
        (this.sh.charts || []).forEach(ch => {
            const el = document.createElement('div'); el.className = 'ss-ch' + (this.chartSel === ch.id ? ' sel' : ''); el.dataset.id = ch.id; el.style.cssText = `left:${ch.x}px;top:${ch.y}px;width:${ch.w}px;height:${ch.h}px`;
            el.innerHTML = this.chartSVG(ch, ch.w, ch.h) + `<div class="tb"><button data-ca="edit" title="${tl('l.spreadsheet.edit')}">${ssIcon('edit')}</button><button data-ca="png" title="PNG">${ssIcon('img')}</button><button data-ca="del" title="${tl('l.spreadsheet.delete')}">${ssIcon('x')}</button></div><div class="rz"></div>`;
            layer.appendChild(el);
        });
    },
    updateCharts() {
        if (!this.el || !this.el.grid) return; const layer = this.el.grid.querySelector('.ss-chl'); if (!layer) return;
        (this.sh.charts || []).forEach(ch => { const el = layer.querySelector(`.ss-ch[data-id="${ch.id}"]`); if (!el) return; const svg = el.querySelector('svg'); if (svg) { const tmp = document.createElement('div'); tmp.innerHTML = this.chartSVG(ch, ch.w, ch.h); svg.replaceWith(tmp.firstChild); } });
    },
    layoutCharts() {  },
    selectChart(id) {
        this.chartSel = id; this.el.grid.querySelectorAll('.ss-ch').forEach(e => e.classList.toggle('sel', e.dataset.id === id));
    },
    chartDown(e) {
        const el = e.target.closest && e.target.closest('.ss-ch'); if (!el) return; const ch = this.sh.charts.find(x => x.id === el.dataset.id); if (!ch) return;
        if (this.editing) this.endEdit(true); e.stopPropagation(); e.preventDefault(); this.selectChart(ch.id); this.el.grid.focus();
        const btn = e.target.closest('[data-ca]'); if (btn) { const a = btn.dataset.ca; if (a === 'edit') this.chartDialog(ch); else if (a === 'png') this.chartPNG(ch); else if (a === 'del') this.deleteChart(ch.id); return; }
        const rz = e.target.closest('.rz'), x0 = e.clientX, y0 = e.clientY, o = { x: ch.x, y: ch.y, w: ch.w, h: ch.h }; let moved = false;
        const mv = (ev) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return; if (!moved) { this.snap(); moved = true; } if (rz) { ch.w = Math.max(200, o.w + dx); ch.h = Math.max(140, o.h + dy); } else { ch.x = Math.max(0, o.x + dx); ch.y = Math.max(0, o.y + dy); } el.style.left = ch.x + 'px'; el.style.top = ch.y + 'px'; el.style.width = ch.w + 'px'; el.style.height = ch.h + 'px'; if (rz) { const svg = el.querySelector('svg'); const tmp = document.createElement('div'); tmp.innerHTML = this.chartSVG(ch, ch.w, ch.h); svg.replaceWith(tmp.firstChild); } };
        const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); if (moved) this.save(); };
        window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    },
    deleteChart(id) { this.snap(); this.sh.charts = this.sh.charts.filter(c => c.id !== id); if (this.chartSel === id) this.chartSel = null; this.save(); this.renderCharts(); },
    chartPNG(ch) {
        const svg = this.chartSVG(ch, ch.w, ch.h), img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = ch.w * 2; c.height = ch.h * 2; const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0); c.toBlob(b => { if (b) this.dl(b, (ch.title || 'chart').replace(/[^\w\- ]+/g, '_') + '.png'); }, 'image/png'); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },
    dl(blob, name) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); },
    baseName() { return (this.file || this.sheets[0].name || 'Tablo').replace(/\.[^.]+$/, ''); },
    async buildXlsx() {
        const ctxs = {}; const evalCell = (si, k) => { ctxs[si] = ctxs[si] || SSEngine.makeCtx(this.sheets[si], this.sheets); return ctxs[si].cell(k); };
        return XlsxIO.build({ sheets: this.sheets, active: this.active }, { evalCell, title: this.baseName() });
    },
    async downloadXlsx() { try { const u8 = await this.buildXlsx(); this.dl(new Blob([u8], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), this.baseName().replace(/[\\/:*?"<>|]/g, '') + '.xlsx'); } catch (e) { console.warn(e); this.note(this.t('l.spreadsheet.export_failed'), ''); } },
    async saveFile() {
        try {
            const u8 = await this.buildXlsx(), url = DocIO.u8ToDataUrl(u8, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            if (this.file) { const dir = (typeof explorerResolveDirNode === 'function' ? explorerResolveDirNode(this.dir) : null) || VirtualFS.getCurrentDir(); if (dir && dir.children[this.file]) { const n = dir.children[this.file]; n.content = url; n.size = VirtualFS.formatSize(url.length); n.modified = new Date().toISOString(); VirtualFS.scheduleSave(); this.note(this.t('l.spreadsheet.saved') + this.file, '💾'); if (typeof renderExplorer === 'function') renderExplorer(); return; } }
            const name = prompt(this.t('l.spreadsheet.file_name'), this.baseName() + '.xlsx'); if (!name) return;
            const fn = /\.xlsx$/i.test(name) ? name : name + '.xlsx', dir = VirtualFS.getCurrentDir(), un = (dir && typeof archiveUniqueName === 'function') ? archiveUniqueName(dir, fn) : fn;
            if (VirtualFS.createFile(un, url)) { this.file = un; this.dir = VirtualFS.currentPath.slice(); this.note(this.t('l.spreadsheet.saved') + un, '💾'); if (typeof renderExplorer === 'function') renderExplorer(); } else this.note(this.t('l.spreadsheet.could_not_save'), '❌');
        } catch (e) { console.warn(e); this.note(this.t('l.spreadsheet.could_not_save'), ''); }
    },
    hasData() { return this.sheets.some(s => Object.keys(s.data).length > 0 || (s.charts && s.charts.length)); },
    newBook() {
        if (this.hasData() && !confirm(this.t('l.spreadsheet.close_the_current_workbook_unsaved_chang'))) return;
        this.snap(); this.sheets = [this.newSheet(this.t('l.spreadsheet.sheet_1'))]; this.active = 0; this.file = null; this.dir = []; this.sel = { r: 1, c: 0 }; this.anchor = { r: 1, c: 0 }; this.chartSel = null; this.save(); this.render();
    },
    loadBook(sheets, name, dir) {
        this.snap(); this.sheets = sheets.map(s => this.normSheet(s)); this.active = 0; this.file = name || null; this.dir = dir || []; this.sel = { r: 1, c: 0 }; this.anchor = { r: 1, c: 0 }; this.chartSel = null; this.save(); this.render();
    },
    async openBytes(u8, name, dir) {
        try { const book = await XlsxIO.parse(u8); this.loadBook(book.sheets, name, dir); if (book.warnings.length) this.note(book.warnings.join(' '), '⚠️'); else this.note(this.t('l.spreadsheet.opened') + name, '📊'); }
        catch (e) { console.warn(e); this.note(this.t('l.spreadsheet.could_not_open') + (e && e.message ? e.message : ''), ''); }
    },
    async openLocal(file) {
        if (/\.(csv|tsv|txt)$/i.test(file.name)) { this.importCSV(file); return; }
        if (this.hasData() && !confirm(this.t('l.spreadsheet.the_opened_file_will_replace_the_current'))) return;
        await this.openBytes(new Uint8Array(await file.arrayBuffer()), file.name, []);
    },
    async applyPending() {
        const p = this.pending; if (!p) return; this.pending = null; const ext = (p.filename.split('.').pop() || '').toLowerCase();
        if (ext === 'xlsx') { const u8 = (typeof p.content === 'string' && /^data:[^,]*,/.test(p.content)) ? DocIO.dataUrlToU8(p.content).bytes : new TextEncoder().encode(p.content || ''); await this.openBytes(u8, p.filename, p.dir); }
        else { const txt = (typeof p.content === 'string' && /^data:[^,]*,/.test(p.content)) ? new TextDecoder().decode(DocIO.dataUrlToU8(p.content).bytes) : (p.content || ''); const rows = SSEngine.parseCSV(txt), sh = this.newSheet(p.filename.replace(/\.[^.]*$/, '').slice(0, 24) || 'CSV'); rows.slice(0, SSEngine.MAXR).forEach((row, i) => row.slice(0, SSEngine.MAXC).forEach((v, j) => { if (v !== '') sh.data[this.key(i + 1, j)] = v; })); sh.rows = Math.min(SSEngine.MAXR, Math.max(30, rows.length + 5)); sh.cols = Math.min(SSEngine.MAXC, Math.max(12, Math.max(0, ...rows.map(r => r.length)) + 1)); this.loadBook([sh], null, []); }
    },
    css() {
        if (document.getElementById('ss-style')) return;
        const st = document.createElement('style'); st.id = 'ss-style';
        st.textContent = `.ss{display:flex;flex-direction:column;height:100%;color:#e8e8f0;font-size:13px;background:#1b1b22;position:relative}
.ss *{box-sizing:border-box}
.ss-tb{display:flex;gap:4px;padding:6px;flex-wrap:wrap;align-items:center;background:#24242e;border-bottom:1px solid #3a3a48}
.ss-tb button,.ss-tb select{background:#33333f;color:#e8e8f0;border:1px solid #444455;border-radius:5px;padding:4px 8px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:26px}
.ss-tb button:hover{background:#44445a}.ss-tb input[type=color]{width:26px;height:24px;padding:0;border:1px solid #444455;border-radius:5px;background:none;cursor:pointer}
.ss-tb .sep{width:1px;height:20px;background:#444455;margin:0 3px}.ss-tb button.pri{background:rgba(0,212,255,.18);border-color:rgba(0,212,255,.45);color:#00d4ff}
.ss-fb{display:flex;gap:6px;padding:4px 6px;background:#202029;border-bottom:1px solid #3a3a48;align-items:center}
.ss-nm{width:54px;text-align:center;background:#2c2c38;border-radius:4px;padding:3px;font-weight:700}
.ss-fx{flex:1;background:#14141a;color:#fff;border:1px solid #3a3a48;border-radius:4px;padding:4px 6px;font-family:inherit}
.ss-wrap{flex:1;overflow:auto;position:relative;outline:none}
.ss table{border-collapse:collapse;table-layout:fixed}
.ss th{position:sticky;top:0;background:#2b2b37;border:1px solid #3d3d4c;font-weight:600;z-index:2;height:22px;cursor:pointer;user-select:none}
.ss td.rh{position:sticky;left:0;background:#2b2b37;border:1px solid #3d3d4c;text-align:center;width:38px;min-width:38px;z-index:1;cursor:pointer;user-select:none;color:#aab}
.ss td.c{border:1px solid #33333f;height:22px;padding:0 5px;overflow:hidden;white-space:nowrap;text-overflow:clip;cursor:cell;background:#1b1b22;word-break:break-word}
.ss td.c.in{background:#2c3e66!important}.ss td.c.cur{outline:2px solid #00D4FF;outline-offset:-2px}
.ss td.c.er{color:#ff7b7b}
.ss-ed{position:absolute;z-index:5;box-sizing:border-box;background:#fff;color:#000;border:2px solid #00D4FF;padding:0 4px;font:inherit;outline:none}
.ss-st{display:flex;gap:10px;padding:4px 8px;background:#202029;border-top:1px solid #3a3a48;align-items:center;overflow-x:auto;white-space:nowrap}
.ss-tab{padding:3px 10px;border-radius:5px 5px 0 0;background:#2b2b37;cursor:pointer}.ss-tab.on{background:#00D4FF;color:#000;font-weight:700}
.ss-chl{position:absolute;left:0;top:0;width:0;height:0;z-index:4}
.ss-ch{position:absolute;background:#fff;border:1px solid #cfd3dc;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.45);cursor:move;user-select:none;overflow:hidden}
.ss-ch.sel{outline:2px solid #00D4FF}.ss-ch svg{display:block;width:100%;height:100%}
.ss-ch .tb{position:absolute;top:4px;right:4px;display:none;gap:3px}.ss-ch.sel .tb{display:flex}
.ss-ch .tb button{width:24px;height:24px;border:0;border-radius:5px;background:rgba(20,20,30,.8);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.ss-ch .rz{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#00D4FF 50%);display:none}.ss-ch.sel .rz{display:block}
.ss-modal{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:50}
.ss-dlg{background:#2b2b37;border:1px solid #4a4a5c;border-radius:12px;padding:16px;min-width:300px;max-width:94%;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.ss-dlg h3{margin:0 0 10px;font-size:14px}.ss-r{display:flex;align-items:center;gap:8px;margin:6px 0}.ss-r>span{width:96px;color:#aab}.ss-r input,.ss-r select{flex:1;min-width:0;background:#14141a;color:#fff;border:1px solid #3a3a48;border-radius:5px;padding:5px 7px}
.ss-c{display:flex;gap:6px;align-items:center;margin:5px 0;color:#ccd}
.ss-dbt{display:flex;gap:6px;justify-content:flex-end;margin-top:14px}.ss-dbt button{background:#33333f;color:#e8e8f0;border:1px solid #444455;border-radius:6px;padding:6px 14px;cursor:pointer}.ss-dbt button.pri{background:rgba(0,212,255,.2);border-color:rgba(0,212,255,.5);color:#00d4ff}`;
        document.head.appendChild(st);
    },
    build(win) {
        this.win = win; this.css();
        const body = win.querySelector('.window-body'); body.style.padding = '0'; body.style.overflow = 'hidden';
        const t = this.t.bind(this), T = (id, label, title, cls) => `<button data-a="${id}" title="${String(title || '').replace(/"/g, '&quot;')}"${cls ? ` class="${cls}"` : ''}>${label}</button>`, I = (n) => ssIcon(n);
        const opts = (arr) => arr.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('');
        body.innerHTML = `<div class="ss">
<div class="ss-tb">${T('new', tl('l.spreadsheet.new'))}${T('open', tl('l.spreadsheet.open_xlsx_csv'))}${T('save', tl('l.spreadsheet.save'), '', 'pri')}${T('dlx', '.xlsx ' + I('down'), tl('l.spreadsheet.download_as_excel_file'))}${T('imp', 'CSV ' + I('up'), tl('l.spreadsheet.import_csv'))}${T('exp', 'CSV ' + I('down'), tl('l.spreadsheet.download_csv'))}<span class="sep"></span>
${T('undo', I('undo'), tl('l.spreadsheet.undo_ctrl_z'))}${T('redo', I('redo'), tl('l.spreadsheet.redo_ctrl_y'))}<span class="sep"></span>
<select data-s="fs" title="${tl('l.spreadsheet.font_size')}"><option value="">${tl('l.spreadsheet.size')}</option>${[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36].map(n => `<option value="${n}">${n}</option>`).join('')}</select>
${T('b', '<b>B</b>', tl('l.spreadsheet.bold'))}${T('i', '<i>I</i>', tl('l.spreadsheet.italic'))}${T('u', '<u>U</u>', tl('l.spreadsheet.underline'))}${T('s', '<s>S</s>', tl('l.spreadsheet.strikethrough'))}
<input type="color" data-c="fg" value="#e8e8f0" title="${tl('l.spreadsheet.text_color')}"><input type="color" data-c="bg" value="#ffee99" title="${tl('l.spreadsheet.fill_color')}">${T('nofill', I('x'), tl('l.spreadsheet.no_fill'))}<span class="sep"></span>
${T('al', I('al'), tl('l.spreadsheet.left'))}${T('ac', I('ac'), tl('l.spreadsheet.center'))}${T('ar', I('ar'), tl('l.spreadsheet.right'))}${T('wr', I('wrap'), tl('l.spreadsheet.wrap_text'))}${T('mg', I('merge'), tl('l.spreadsheet.merge_unmerge_cells'))}
<select data-s="bd" title="${tl('l.spreadsheet.borders')}"><option value="">${tl('l.spreadsheet.borders')}</option>${opts([['all', tl('l.spreadsheet.all')], ['outer', tl('l.spreadsheet.outside')], ['top', tl('l.spreadsheet.top')], ['bottom', tl('l.spreadsheet.bottom')], ['left', tl('l.spreadsheet.left_2')], ['right', tl('l.spreadsheet.right_2')], ['none', tl('l.spreadsheet.none')]])}</select><input type="color" data-c="bc" value="#8a8fa3" title="${tl('l.spreadsheet.border_color')}">
<select data-s="nf" title="${tl('l.spreadsheet.number_format')}">${opts([['', '123 ' + tl('l.spreadsheet.auto')], ['d0', '1,235'], ['d1', '1,234.6'], ['d2', '1,234.57'], ['d3', '1,234.568'], ['p0', '12%'], ['pct', '12.3%'], ['p2', '12.35%'], ['cur', '₺ TL'], ['usd', '$ USD'], ['eur', '€ EUR'], ['date', tl('l.spreadsheet.date') + ' 2024-03-15'], ['date2', tl('l.spreadsheet.date') + ' 15.03.2024'], ['time', tl('l.spreadsheet.time')], ['dt', tl('l.spreadsheet.date_time')], ['sci', '1.23E+04'], ['txt', tl('l.spreadsheet.text')]])}</select>
<span class="sep"></span>${T('sa', 'A→Z', tl('l.spreadsheet.sort_ascending'))}${T('sd', 'Z→A', tl('l.spreadsheet.sort_descending'))}${T('fd', I('filld'), tl('l.spreadsheet.fill_down'))}${T('fr', I('fillr'), tl('l.spreadsheet.fill_right'))}
<span class="sep"></span>${T('ar+', I('plus') + ' ' + tl('l.spreadsheet.row'))}${T('ac+', I('plus') + ' ' + tl('l.spreadsheet.col'))}${T('chart', I('chart') + ' ' + tl('l.spreadsheet.chart'), tl('l.spreadsheet.insert_chart'), 'pri')}
<input type="file" accept=".csv,.tsv,.txt,text/csv" style="display:none" data-f="csv"><input type="file" accept=".xlsx" style="display:none" data-f="xlsx"></div>
<div class="ss-fb"><div class="ss-nm" data-n>A1</div><input class="ss-fx" data-fx spellcheck="false" placeholder="${tl('l.spreadsheet.value_or_formula_e_g_sum_a1_a5')}"></div>
<div class="ss-wrap" tabindex="0" data-grid></div>
<div class="ss-st"><span data-tabs></span><span style="flex:1"></span><span data-stat></span></div></div>`;
        this.wire(body); this.render(); this.applyPending();
    },
    wire(body) {
        const $ = s => body.querySelector(s), grid = $('[data-grid]'), fx = $('[data-fx]');
        this.el = { body, grid, fx, nm: $('[data-n]'), stat: $('[data-stat]'), tabs: $('[data-tabs]') };
        body.querySelector('.ss-tb').addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
            if (a === 'undo') this.doUndo(false); else if (a === 'redo') this.doUndo(true);
            else if (a === 'b') this.toggleFmt('b'); else if (a === 'i') this.toggleFmt('i');
            else if (a === 'al') this.applyFmt({ a: 'l' }); else if (a === 'ac') this.applyFmt({ a: 'c' }); else if (a === 'ar') this.applyFmt({ a: 'r' });
            else if (a === 'sa') this.sort(false); else if (a === 'sd') this.sort(true);
            else if (a === 'fd') this.fill('down'); else if (a === 'fr') this.fill('right');
            else if (a === 'ar+') { if (this.sh.rows < SSEngine.MAXR) { this.snap(); this.sh.rows = Math.min(SSEngine.MAXR, this.sh.rows + 10); this.save(); this.render(); } }
            else if (a === 'ac+') { if (this.sh.cols < SSEngine.MAXC) { this.snap(); this.sh.cols++; this.save(); this.render(); } }
            else if (a === 'exp') this.exportCSV(); else if (a === 'imp') $('[data-f="csv"]').click();
            else this.toolAction(a);
            if (!this.el.body.querySelector('.ss-modal')) grid.focus();
        });
        body.querySelector('.ss-tb').addEventListener('input', e => {
            const t = e.target; if (t.dataset.c) this.applyFmt({ [t.dataset.c]: t.value });
        });
        body.querySelector('[data-s="nf"]').addEventListener('change', e => { this.applyFmt({ nf: e.target.value }); grid.focus(); });
        $('[data-f="csv"]').addEventListener('change', e => { const f = e.target.files[0]; if (f) this.importCSV(f); e.target.value = ''; });
        let drag = false;
        grid.addEventListener('mousedown', e => {
            if (e.target.closest('.ss-ch')) return;
            if (this.editing) this.endEdit(true);
            if (this.gridDown(e)) return;
            const td = e.target.closest('td.c, th[data-col], td.rh'); if (!td) return;
            if (td.dataset.col !== undefined) { const c = +td.dataset.col; this.anchor = { r: 1, c }; this.sel = { r: this.sh.rows, c }; }
            else if (td.classList.contains('rh')) { const r = +td.dataset.row; this.anchor = { r, c: 0 }; this.sel = { r, c: this.sh.cols - 1 }; }
            else { const p = { r: +td.dataset.r, c: +td.dataset.c }; if (e.shiftKey) this.sel = p; else { this.sel = p; this.anchor = p; } drag = true; }
            this.paint(); this.syncBar(); grid.focus(); e.preventDefault();
        });
        grid.addEventListener('mouseover', e => { if (!drag) return; const td = e.target.closest('td.c'); if (td) { this.sel = { r: +td.dataset.r, c: +td.dataset.c }; this.paint(); this.syncBar(); } });
        window.addEventListener('mouseup', () => { drag = false; });
        grid.addEventListener('dblclick', e => { if (e.target.closest('td.c')) this.beginEdit(null); });
        fx.addEventListener('keydown', e => { if (e.key === 'Enter') { this.setCell(this.sel.r, this.sel.c, fx.value); this.paint(); this.move(1, 0); grid.focus(); e.preventDefault(); } else if (e.key === 'Escape') { this.syncBar(); grid.focus(); } e.stopPropagation(); });
        grid.addEventListener('keydown', e => this.onKey(e));
        grid.addEventListener('paste', e => { e.preventDefault(); this.paste(); });
        this.bindExtra(body);
    },
    onKey(e) {
        if (this.editing) return;
        const ctrl = e.ctrlKey || e.metaKey, k = e.key;
        if (ctrl) {
            const l = k.toLowerCase();
            if (l === 'z') { this.doUndo(e.shiftKey); e.preventDefault(); } else if (l === 'y') { this.doUndo(true); e.preventDefault(); }
            else if (l === 'c') { this.copy(false); e.preventDefault(); } else if (l === 'x') { this.copy(true); e.preventDefault(); }
            else if (l === 'v') { this.paste(); e.preventDefault(); } else if (l === 'b') { this.toggleFmt('b'); e.preventDefault(); } else if (l === 'i') { this.toggleFmt('i'); e.preventDefault(); }
            else if (l === 'd') { this.fill('down'); e.preventDefault(); } else if (l === 'r') { this.fill('right'); e.preventDefault(); }
            else if (l === 'a') { this.anchor = { r: 1, c: 0 }; this.sel = { r: this.sh.rows, c: this.sh.cols - 1 }; this.paint(); e.preventDefault(); }
            return;
        }
        const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
        if (mv) { this.move(mv[0], mv[1], e.shiftKey); e.preventDefault(); }
        else if (k === 'Tab') { this.move(0, e.shiftKey ? -1 : 1); e.preventDefault(); }
        else if (k === 'Enter') { this.move(e.shiftKey ? -1 : 1, 0); e.preventDefault(); }
        else if (k === 'F2') { this.beginEdit(null); e.preventDefault(); }
        else if (k === 'Delete' || k === 'Backspace') { if (this.chartSel) this.deleteChart(this.chartSel); else this.clearSel(); e.preventDefault(); }
        else if (k.length === 1 && !e.altKey) { this.beginEdit(k); e.preventDefault(); }
    },
    move(dr, dc, extend) {
        const sh = this.sh, mm = this._mm || {}; let r = this.sel.r, c = this.sel.c; const m = mm[r + ',' + c];
        if (m) { if (dr > 0) r = m.r2; else if (dr < 0) r = m.r1; if (dc > 0) c = m.c2; else if (dc < 0) c = m.c1; }
        r = Math.min(sh.rows, Math.max(1, r + dr)); c = Math.min(sh.cols - 1, Math.max(0, c + dc));
        const m2 = mm[r + ',' + c]; if (m2) { r = m2.r1; c = m2.c1; }
        this.sel = { r, c }; if (!extend) this.anchor = Object.assign({}, this.sel);
        this.paint(); this.syncBar(); this.scrollTo();
    },
    scrollTo() { const td = this.cellEl(this.sel.r, this.sel.c); if (td && td.scrollIntoView) td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); },
    cellEl(r, c) { return this.el.grid.querySelector(`td.c[data-r="${r}"][data-c="${c}"]`); },
    beginEdit(initial) {
        const td = this.cellEl(this.sel.r, this.sel.c); if (!td) return; this.editing = true;
        const ed = document.createElement('input'); ed.className = 'ss-ed'; ed.value = initial !== null ? initial : (this.sh.data[this.key(this.sel.r, this.sel.c)] || '');
        ed.style.left = td.offsetLeft + 'px'; ed.style.top = td.offsetTop + 'px'; ed.style.width = Math.max(td.offsetWidth, 120) + 'px'; ed.style.height = td.offsetHeight + 'px';
        this.el.grid.appendChild(ed); ed.focus(); if (initial === null) ed.select(); this._ed = ed;
        ed.addEventListener('input', () => { this.el.fx.value = ed.value; });
        ed.addEventListener('keydown', e => {
            if (e.key === 'Enter') { this.endEdit(true); this.move(e.shiftKey ? -1 : 1, 0); this.el.grid.focus(); e.preventDefault(); }
            else if (e.key === 'Tab') { this.endEdit(true); this.move(0, e.shiftKey ? -1 : 1); this.el.grid.focus(); e.preventDefault(); }
            else if (e.key === 'Escape') { this.endEdit(false); this.el.grid.focus(); e.preventDefault(); }
            e.stopPropagation();
        });
        ed.addEventListener('blur', () => { if (this.editing) this.endEdit(true); });
    },
    endEdit(commit) {
        if (!this.editing) return; this.editing = false; const ed = this._ed; this._ed = null;
        if (commit) this.setCell(this.sel.r, this.sel.c, ed.value);
        ed.remove(); this.paint(); this.syncBar();
    },
    syncBar() {
        const k = this.key(this.sel.r, this.sel.c); this.el.nm.textContent = k; this.el.fx.value = this.sh.data[k] || '';
        const f = this.fmtOf(k) || {}; const nf = this.el.body.querySelector('[data-s="nf"]'); if (nf) nf.value = f.nf || '';
        const g = this.range(); let sum = 0, cnt = 0;
        if (g.r1 !== g.r2 || g.c1 !== g.c2) { const ctx = this._ctx(); this.eachSel(kk => { const v = ctx.cell(kk); if (typeof v === 'number') { sum += v; cnt++; } }); }
        this.el.stat.textContent = cnt ? `${tl('l.spreadsheet.sum')}: ${+sum.toPrecision(12)} · ${tl('l.spreadsheet.avg')}: ${+(sum / cnt).toPrecision(8)} · ${tl('l.spreadsheet.count')}: ${cnt}` : '';
    },
    render() {
        const sh = this.sh, E = SSEngine; this.sel.r = Math.min(this.sel.r, sh.rows); this.sel.c = Math.min(this.sel.c, sh.cols - 1);
        this._mm = this.mergeMap(); const mm = this._mm; let total = 38; for (let c = 0; c < sh.cols; c++) total += this.colW(c);
        let h = `<table style="width:${total}px"><colgroup><col style="width:38px">` + Array.from({ length: sh.cols }, (_, c) => `<col style="width:${this.colW(c)}px">`).join('') + '</colgroup><tr><th style="left:0;z-index:3"></th>';
        for (let c = 0; c < sh.cols; c++) h += `<th data-col="${c}">${E.colName(c)}</th>`;
        h += '</tr>';
        for (let r = 1; r <= sh.rows; r++) {
            h += `<tr${sh.rh[r] ? ` style="height:${sh.rh[r]}px"` : ''}><td class="rh" data-row="${r}">${r}</td>`;
            for (let c = 0; c < sh.cols; c++) {
                const m = mm[r + ',' + c]; let extra = '';
                if (m) { if (m.r1 === r && m.c1 === c) { if (m.c2 > m.c1) extra += ` colspan="${Math.min(m.c2, sh.cols - 1) - m.c1 + 1}"`; if (m.r2 > m.r1) extra += ` rowspan="${Math.min(m.r2, sh.rows) - m.r1 + 1}"`; } else extra = ' style="display:none"'; }
                h += `<td class="c" data-r="${r}" data-c="${c}"${extra}></td>`;
            }
            h += '</tr>';
        }
        this.el.grid.innerHTML = h + '</table>';
        this.renderTabs(); this.paint(); this.syncBar(); this.renderCharts();
    },
    renderTabs() {
        const t = this.el.tabs; t.textContent = '';
        this.sheets.forEach((s, i) => {
            const b = document.createElement('span'); b.className = 'ss-tab' + (i === this.active ? ' on' : ''); b.textContent = s.name; b.title = tl('l.spreadsheet.double_click_rename');
            b.onclick = () => { if (i !== this.active) { this.active = i; this.sel = { r: 1, c: 0 }; this.anchor = { r: 1, c: 0 }; this.save(); this.render(); } };
            b.ondblclick = () => { const n = prompt(tl('l.spreadsheet.sheet_name'), s.name); if (n && n.trim()) { this.snap(); s.name = n.trim().slice(0, 24); this.save(); this.renderTabs(); } };
            t.appendChild(b);
        });
        const add = document.createElement('span'); add.className = 'ss-tab'; add.textContent = '＋'; add.onclick = () => { this.snap(); this.sheets.push(this.newSheet(tl('l.spreadsheet.sheet') + (this.sheets.length + 1))); this.active = this.sheets.length - 1; this.save(); this.render(); }; t.appendChild(add);
        if (this.sheets.length > 1) { const del = document.createElement('span'); del.className = 'ss-tab'; del.textContent = '🗑'; del.title = tl('l.spreadsheet.delete_sheet'); del.onclick = () => { if (confirm(tl('l.spreadsheet.delete_this_sheet'))) { this.snap(); this.sheets.splice(this.active, 1); this.active = Math.max(0, this.active - 1); this.save(); this.render(); } }; t.appendChild(del); }
    },
    paint() {
        const sh = this.sh, ctx = this._ctx(), g = this.range(), fm = (r, c) => (r < 1 || c < 0 || r > sh.rows || c >= sh.cols) ? null : sh.fmt[this.key(r, c)];
        this.el.grid.querySelectorAll('td.c').forEach(td => {
            const r = +td.dataset.r, c = +td.dataset.c, k = this.key(r, c), f = sh.fmt[k] || {}, raw = sh.data[k];
            const v = ctx.cell(k); let nf = f.nf; if (!nf && typeof raw === 'string' && raw[0] === '=') { if (/^=\s*(TODAY|DATE)\s*\(/i.test(raw)) nf = 'date'; else if (/^=\s*NOW\s*\(/i.test(raw)) nf = 'dt'; }
            const txt = SSEngine.formatValue(v, nf);
            if (td.textContent !== txt) td.textContent = txt;
            const num = typeof v === 'number'; const isE = SSEngine.isErr(v);
            td.className = 'c' + (r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2 ? ' in' : '') + (r === this.sel.r && c === this.sel.c ? ' cur' : '') + (isE ? ' er' : '');
            td.style.textAlign = f.a === 'l' ? 'left' : f.a === 'c' ? 'center' : f.a === 'r' ? 'right' : (num ? 'right' : 'left');
            td.style.fontWeight = f.b ? '700' : ''; td.style.fontStyle = f.i ? 'italic' : '';
            td.style.textDecoration = (f.u ? 'underline ' : '') + (f.s ? 'line-through' : ''); td.style.fontSize = f.fs ? Math.round(f.fs * 1.333) + 'px' : '';
            td.style.whiteSpace = f.wr ? 'normal' : ''; td.style.verticalAlign = f.va === 't' ? 'top' : f.va === 'b' ? 'bottom' : '';
            td.style.background = f.bg && !td.classList.contains('in') ? f.bg : ''; td.style.color = f.fg || '';
            const up = fm(r - 1, c), dn = fm(r + 1, c), lf = fm(r, c - 1), rt = fm(r, c + 1), has = (x, ch) => x && x.bd && x.bd.includes(ch), col = (x) => (x && x.bc) || '#8a8fa3';
            const side = (own, nb, ch, nch) => has(f, own) ? col(f) : has(nb, nch) ? col(nb) : '';
            const bt = side('t', up, 't', 'b'), bb = side('b', dn, 'b', 't'), bl = side('l', lf, 'l', 'r'), br = side('r', rt, 'r', 'l');
            td.style.borderTop = bt ? `1px solid ${bt}` : ''; td.style.borderBottom = bb ? `1px solid ${bb}` : ''; td.style.borderLeft = bl ? `1px solid ${bl}` : ''; td.style.borderRight = br ? `1px solid ${br}` : '';
            td.title = isE ? txt : '';
        });
        if ((sh.charts || []).length && this._chv !== this._ver) { this._chv = this._ver; if (!this._cq) this._cq = requestAnimationFrame(() => { this._cq = 0; this.updateCharts(); }); }
    }
};

function ssIcon(n) {
    const P = { undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>', al: '<path d="M3 6h18M3 12h12M3 18h16"/>', ac: '<path d="M3 6h18M6 12h12M4 18h16"/>', ar: '<path d="M3 6h18M9 12h12M5 18h16"/>', wrap: '<path d="M3 6h18M3 12h13a3 3 0 0 1 0 6h-4m0 0 2-2m-2 2 2 2M3 18h5"/>', merge: '<path d="M8 4H4v16h4M16 4h4v16h-4M9 12h6M11 9l-2 3 2 3M13 9l2 3-2 3"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="M12 4v12m0 0-5-5m5 5 5-5M5 21h14"/>', up: '<path d="M12 20V8m0 0-5 5m5-5 5 5M5 3h14"/>', filld: '<path d="M12 4v14m0 0-5-5m5 5 5-5M5 21h14"/>', fillr: '<path d="M4 12h14m0 0-5-5m5 5-5 5M21 5v14"/>' };
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
}

function setupSpreadsheet(win) {
    Spreadsheet.init();
    Spreadsheet.build(win);
}
function spreadsheetOpenFile(filename, dirPath, content) {
    Spreadsheet.pending = { filename, dir: (dirPath || []).slice(), content };
    const open = !!document.querySelector('.window[data-app="spreadsheet"]');
    openApp('spreadsheet');
    if (open && Spreadsheet.el && document.body.contains(Spreadsheet.el.body)) Spreadsheet.applyPending();
}
