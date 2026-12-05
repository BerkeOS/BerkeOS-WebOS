(function () {
    'use strict';
    const CTX = 3;
    let root = null, state = null;

    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const stateLabel = (s) => s.id === 'working' ? tl('l.git_diff_view.working_folder') : s.id + ' · ' + (s.label || '');

    function fileList(sa, sb) {
        const names = new Set([...Object.keys(sa.files), ...Object.keys(sb.files)]);
        const out = [];
        Array.from(names).sort().forEach(n => {
            const o = sa.files[n], w = sb.files[n];
            if (o === w) return;
            const ops = GitSim.diffOps(o || '', w || '');
            let add = 0, del = 0; ops.forEach(x => { if (x.t === '+') add++; else if (x.t === '-') del++; });
            out.push({ name: n, kind: o === undefined ? 'A' : (w === undefined ? 'D' : 'M'), ops, add, del });
        });
        return out;
    }

    function pairRows(ops) {
        const rows = []; let i = 0;
        while (i < ops.length) {
            if (ops[i].t === ' ') { rows.push({ l: ops[i], r: ops[i] }); i++; continue; }
            const dels = [], adds = [];
            while (i < ops.length && ops[i].t === '-') dels.push(ops[i++]);
            while (i < ops.length && ops[i].t === '+') adds.push(ops[i++]);
            const k = Math.max(dels.length, adds.length);
            for (let x = 0; x < k; x++) rows.push({ l: dels[x] || null, r: adds[x] || null });
        }
        return rows;
    }

    function cell(parent, text, other, sign) {
        if (other == null || other === text || !text) { parent.textContent = text; return; }
        let p = 0; while (p < text.length && p < other.length && text[p] === other[p]) p++;
        let q = 0; while (q < text.length - p && q < other.length - p && text[text.length - 1 - q] === other[other.length - 1 - q]) q++;
        const mid = text.slice(p, text.length - q);
        parent.appendChild(document.createTextNode(text.slice(0, p)));
        if (mid) parent.appendChild(el('mark', 'gdv-w' + sign, mid));
        parent.appendChild(document.createTextNode(text.slice(text.length - q)));
    }

    function sections(rows) {
        const keep = new Array(rows.length).fill(false);
        rows.forEach((r, i) => { if (r.l !== r.r || !r.l || (r.l && r.l.t !== ' ')) for (let k = Math.max(0, i - CTX); k <= Math.min(rows.length - 1, i + CTX); k++) keep[k] = true; });
        const out = []; let i = 0;
        while (i < rows.length) {
            if (keep[i]) { out.push({ rows: [rows[i]], hidden: false }); i++; continue; }
            const start = i; while (i < rows.length && !keep[i]) i++;
            out.push({ rows: rows.slice(start, i), hidden: true });
        }
        return out;
    }

    function renderDiff(box, f) {
        box.textContent = '';
        if (!f) { box.appendChild(el('div', 'gdv-empty', tl('l.git_diff_view.no_differences_between_these_two_version'))); return; }
        const rows = pairRows(f.ops);
        const split = state.mode === 'split';
        const table = el('div', 'gdv-table' + (split ? ' split' : ' unified'));
        const addRow = (r, parent) => {
            if (split) {
                const row = el('div', 'gdv-row');
                [['l', r.l, r.r, '-'], ['r', r.r, r.l, '+']].forEach(([side, ln, other, sg]) => {
                    const num = el('span', 'gdv-n', ln ? String(side === 'l' ? ln.a : ln.b) : '');
                    const code = el('span', 'gdv-c' + (ln ? (ln.t === '-' ? ' del' : ln.t === '+' ? ' add' : '') : ' gap'));
                    if (ln) cell(code, ln.s, (ln.t !== ' ' && other && other.t !== ' ') ? other.s : null, sg === '-' ? 'd' : 'a');
                    row.append(num, code);
                });
                parent.appendChild(row);
            } else {
                const emit = (ln, other) => {
                    if (!ln) return;
                    const row = el('div', 'gdv-row u');
                    row.appendChild(el('span', 'gdv-n', ln.a ? String(ln.a) : ''));
                    row.appendChild(el('span', 'gdv-n', ln.b ? String(ln.b) : ''));
                    row.appendChild(el('span', 'gdv-sg', ln.t === ' ' ? '' : ln.t));
                    const code = el('span', 'gdv-c' + (ln.t === '-' ? ' del' : ln.t === '+' ? ' add' : ''));
                    cell(code, ln.s, (ln.t !== ' ' && other && other.t !== ' ') ? other.s : null, ln.t === '-' ? 'd' : 'a');
                    row.appendChild(code); parent.appendChild(row);
                };
                if (r.l === r.r) emit(r.l, null); else { emit(r.l, r.r); emit(r.r, r.l); }
            }
        };
        sections(rows).forEach(sec => {
            if (!sec.hidden) { addRow(sec.rows[0], table); return; }
            const fold = el('div', 'gdv-fold', '⋯ ' + sec.rows.length + ' ' + tl('l.git_diff_view.unchanged_lines'));
            fold.onclick = () => { const frag = document.createDocumentFragment(); sec.rows.forEach(r => addRow(r, frag)); fold.replaceWith(frag); };
            table.appendChild(fold);
        });
        box.appendChild(table);
    }

    function render() {
        if (!root) return;
        const { states, a, b, mode } = state;
        const sa = states[a], sb = states[b];
        state.files = fileList(sa, sb);
        if (state.sel >= state.files.length) state.sel = 0;
        const side = root.querySelector('.gdv-side'), main = root.querySelector('.gdv-main');
        side.textContent = '';
        let totA = 0, totD = 0; state.files.forEach(f => { totA += f.add; totD += f.del; });
        root.querySelector('.gdv-sum').textContent = state.files.length + ' ' + tl('l.git_diff_view.files') + ' · +' + totA + ' −' + totD;
        state.files.forEach((f, i) => {
            const it = el('div', 'gdv-file' + (i === state.sel ? ' sel' : ''));
            it.append(el('span', 'gdv-k k' + f.kind, f.kind), el('span', 'gdv-fn', f.name), el('span', 'gdv-cnt', '+' + f.add + ' −' + f.del));
            it.title = f.name; it.onclick = () => { state.sel = i; render(); };
            side.appendChild(it);
        });
        if (!state.files.length) side.appendChild(el('div', 'gdv-empty', tl('l.git_diff_view.no_changes')));
        root.querySelectorAll('.gdv-mode button').forEach(bt => bt.classList.toggle('on', bt.dataset.m === mode));
        renderDiff(main, state.files[state.sel]);
    }

    function select(label, states, idx, onChange) {
        const s = el('select', 'gdv-sel');
        states.forEach((st, i) => { const o = el('option', null, stateLabel(st)); o.value = i; if (i === idx) o.selected = true; s.appendChild(o); });
        s.onchange = () => onChange(+s.value);
        const w = el('label', 'gdv-pick'); w.append(el('span', null, label), s);
        return w;
    }

    function build() {
        close();
        root = el('div'); root.id = 'gdv';
        const head = el('div', 'gdv-head');
        head.appendChild(el('b', null, '🧩 ' + tl('l.git_diff_view.git_diff')));
        const picks = el('div', 'gdv-picks'); head.appendChild(picks);
        const mode = el('div', 'gdv-mode');
        [['split', tl('l.git_diff_view.side_by_side')], ['unified', tl('l.git_diff_view.unified')]].forEach(([m, t]) => {
            const bt = el('button', null, t); bt.dataset.m = m; bt.onclick = () => { state.mode = m; try { localStorage.setItem('berkeos_gdv_mode', m); } catch (e) {} render(); }; mode.appendChild(bt);
        });
        head.appendChild(mode);
        head.appendChild(el('span', 'gdv-sum'));
        const x = el('button', 'gdv-x', '✕'); x.onclick = close; head.appendChild(x);
        const body = el('div', 'gdv-body'); body.append(el('div', 'gdv-side'), el('div', 'gdv-main'));
        root.append(head, body);
        const pk = () => {
            picks.textContent = '';
            picks.append(
                select(tl('l.git_diff_view.old'), state.states, state.a, (v) => { state.a = v; state.sel = 0; render(); }),
                select(tl('l.git_diff_view.new'), state.states, state.b, (v) => { state.b = v; state.sel = 0; render(); })
            );
        };
        state.pk = pk; pk();
        document.body.appendChild(root);
        head.addEventListener('mousedown', (e) => {
            if (e.target.closest('button, select, label')) return;
            const r = root.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
            root.style.transform = 'none'; root.style.left = r.left + 'px'; root.style.top = r.top + 'px';
            const mv = (ev) => { root.style.left = Math.max(0, Math.min(ev.clientX - ox, innerWidth - 80)) + 'px'; root.style.top = Math.max(0, Math.min(ev.clientY - oy, innerHeight - 40)) + 'px'; };
            const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
            document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
        });
        document.addEventListener('keydown', onKey, true);
    }
    function onKey(e) { if (e.key === 'Escape' && root) { e.stopPropagation(); close(); } }
    function close() { if (root) root.remove(); root = null; document.removeEventListener('keydown', onKey, true); }

    async function open(opts) {
        opts = opts || {};
        if (typeof GitSim === 'undefined') return { ok: false, message: 'GitSim yok' };
        const r = await GitSim.getStates();
        if (!r.ok) return r;
        const states = r.states;
        if (states.length < 2) return { ok: false, message: tl('l.git_diff_view.no_commits_yet') };
        let a = 1, b = 0;
        if (opts.show !== undefined) {
            let i = opts.show ? states.findIndex(s => s.id === opts.show || (s.id !== 'working' && s.id.startsWith(opts.show))) : 1;
            if (i < 1) return { ok: false, message: tl('l.git_diff_view.commit_not_found') + opts.show };
            b = i; a = Math.min(i + 1, states.length - 1);
            if (i === states.length - 1) a = -1;
            if (a === -1) { states.push({ id: 'empty', label: '', ts: '', files: {} }); a = states.length - 1; }
        }
        let mode = 'split'; try { mode = localStorage.getItem('berkeos_gdv_mode') === 'unified' ? 'unified' : 'split'; } catch (e) {}
        state = { states, a, b, mode, sel: 0, files: [] };
        if (opts.file) {  }
        build(); render();
        if (opts.file) { const i = state.files.findIndex(f => f.name === opts.file); if (i >= 0) { state.sel = i; render(); } }
        return { ok: true };
    }

    window.GitDiffView = { open, close, isOpen: () => !!root };
})();
