const KanbanApp = {
    host: null, boardId: null, q: '', drag: null, timer: 0,
    PRI: { 0: ['⚪', '#9ca3af'], 1: ['🟡', '#eab308'], 2: ['🟠', '#f97316'], 3: ['🔴', '#ef4444'] },

    data: function () {
        let d = Lite6.get('kanban', null);
        if (!d || !Array.isArray(d.boards) || !d.boards.length) {
            const mk = (n, ids) => ({ id: LiteUI.uid('c'), name: n });
            const cols = [mk(tl('l.kanban.to_do')), mk(tl('l.kanban.in_progress')), mk(tl('l.kanban.done'))];
            d = { boards: [{ id: LiteUI.uid('b'), name: tl('l.kanban.my_tasks'), cols, cards: [] }] };
            Lite6.set('kanban', d);
        }
        return d;
    },
    save: function (d) { Lite6.set('kanban', d || this._d); },
    board: function () { const d = this._d = this.data(); return d.boards.find(b => b.id === this.boardId) || (this.boardId = d.boards[0].id, d.boards[0]); },

    render: function (body) {
        this.host = body;
        const E = Lite6.esc, d = this._d = this.data(), b = this.board();
        body.innerHTML = `<div class="l4 kb">
            <div class="l4-row"><h3>🗂️ ${E(tl('l.extras.to_do'))}</h3>
                <select class="kb-board">${d.boards.map(x => `<option value="${x.id}"${x.id === b.id ? ' selected' : ''}>${E(x.name)}</option>`).join('')}</select>
                <button class="kb-nb" title="${E(tl('l.kanban.new_board'))}">＋ ${E(tl('l.kanban.board'))}</button>
                <button class="kb-rb" title="${E(tl('l.kanban.rename_board'))}">✎</button>
                <button class="kb-db dng" title="${E(tl('l.kanban.delete_board'))}">🗑</button>
                <span class="l4-grow"></span>
                <input class="kb-q" placeholder="${E(tl('l.kanban.search'))}" style="width:150px" value="${E(this.q)}"></div>
            <div class="kb-sum l4-mut"></div>
            <div class="kb-cols" style="display:flex;gap:10px;flex:1;min-height:0;overflow:auto;align-items:stretch"></div></div>`;
        const q = (s) => body.querySelector(s);
        q('.kb-board').onchange = (e) => { this.boardId = e.target.value; this.render(body); };
        q('.kb-q').oninput = (e) => { this.q = e.target.value.toLowerCase(); this.draw(); };
        q('.kb-nb').onclick = async () => { const n = await LiteUI.ask({ title: tl('l.kanban.new_board'), input: '' }); if (!n) return; const nb = { id: LiteUI.uid('b'), name: n.slice(0, 40), cols: this.board().cols.map(c => ({ id: LiteUI.uid('c'), name: c.name })), cards: [] }; this._d.boards.push(nb); this.boardId = nb.id; this.save(); this.render(body); };
        q('.kb-rb').onclick = async () => { const bb = this.board(); const n = await LiteUI.ask({ title: tl('l.kanban.board_name'), input: bb.name }); if (!n) return; bb.name = n.slice(0, 40); this.save(); this.render(body); };
        q('.kb-db').onclick = () => { if (this._d.boards.length < 2) { LiteUI.notify('🗂️', tl('l.kanban.the_last_board_cannot_be_deleted')); return; } if (!confirm(tl('l.kanban.delete_this_board_and_all_its_cards'))) return; this._d.boards = this._d.boards.filter(x => x.id !== this.boardId); this.boardId = null; this.save(); this.render(body); };
        body.addEventListener('click', (e) => this.onClick(e));
        body.addEventListener('dblclick', (e) => { const c = e.target.closest('.kb-card'); if (c) this.editCard(c.dataset.id); });
        this.bindDrag(body);
        this.draw();
        clearInterval(this.timer); this.timer = setInterval(() => this.remind(), 60000); setTimeout(() => this.remind(), 2500);
    },

    due: function (c) { if (!c.due) return null; const d = new Date(c.due + 'T23:59:59'); const diff = Math.floor((d - new Date()) / 86400000); return { d, diff }; },
    draw: function () {
        if (!this.host) return;
        const E = Lite6.esc, b = this.board(), box = this.host.querySelector('.kb-cols'); if (!box) return;
        const match = (c) => !this.q || (c.title + ' ' + (c.note || '')).toLowerCase().includes(this.q);
        const doneCol = b.cols[b.cols.length - 1].id;
        let open = 0, over = 0, today = 0;
        b.cards.forEach(c => { if (c.col === doneCol) return; open++; const du = this.due(c); if (du) { if (du.diff < 0) over++; else if (du.diff === 0) today++; } });
        this.host.querySelector('.kb-sum').textContent = open + ' ' + tl('l.kanban.open_tasks') + (over ? ' · ⚠️ ' + over + ' ' + tl('l.kanban.overdue') : '') + (today ? ' · 📅 ' + today + ' ' + tl('l.kanban.today') : '');
        box.innerHTML = b.cols.map((col, ci) => {
            const cards = b.cards.filter(c => c.col === col.id && match(c)).sort((a, z) => (a.order || 0) - (z.order || 0));
            return `<div class="kb-col l4-card" data-col="${col.id}" style="min-width:230px;flex:1;display:flex;flex-direction:column;gap:8px;padding:10px;max-height:100%">
                <div class="l4-row"><b class="l4-grow kb-cname" data-col="${col.id}" title="${E(tl('l.kanban.double_click_to_rename'))}">${E(col.name)}</b><span class="l4-mut">${cards.length}</span>
                    <button data-a="add" data-col="${col.id}" title="${E(tl('l.kanban.add_card'))}" style="padding:2px 9px">＋</button></div>
                <div class="kb-drop" data-col="${col.id}" style="flex:1;min-height:60px;overflow:auto;display:flex;flex-direction:column;gap:7px">
                    ${cards.map(c => this.cardHtml(c, col.id === doneCol)).join('')}</div></div>`;
        }).join('');
        box.querySelectorAll('.kb-cname').forEach(n => n.ondblclick = async (ev) => { ev.stopPropagation(); const col = b.cols.find(x => x.id === n.dataset.col); const v = await LiteUI.ask({ title: tl('l.kanban.column_name'), input: col.name }); if (v) { col.name = v.slice(0, 30); this.save(); this.draw(); } });
    },
    cardHtml: function (c, done) {
        const E = Lite6.esc, p = this.PRI[c.pri || 0], du = this.due(c);
        const subs = (c.subs || []), sd = subs.filter(s => s.d).length;
        let dueTxt = '';
        if (du) {
            const late = !done && du.diff < 0, td = !done && du.diff === 0;
            dueTxt = `<span style="color:${late ? '#ff7b88' : td ? '#fbbf24' : 'inherit'}">📅 ${E(du.d.toLocaleDateString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined, { day: 'numeric', month: 'short' }))}${late ? ' ⚠️' : ''}</span>`;
        }
        return `<div class="kb-card" draggable="true" data-id="${c.id}" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-left:4px solid ${p[1]};border-radius:10px;padding:8px 10px;cursor:grab;${done ? 'opacity:.6' : ''}">
            <div style="${done ? 'text-decoration:line-through' : ''};font-weight:600;word-break:break-word">${E(c.title)}</div>
            ${c.note ? `<div class="l4-mut" style="margin-top:3px;white-space:pre-wrap;word-break:break-word;max-height:3.6em;overflow:hidden">${E(c.note)}</div>` : ''}
            <div class="l4-row" style="margin-top:6px;gap:10px;font-size:11.5px">${dueTxt}${subs.length ? `<span>☑ ${sd}/${subs.length}</span>` : ''}<span class="l4-grow"></span><span title="${E(tl('l.kanban.priority'))}">${p[0]}</span>
                <span data-a="edit" style="cursor:pointer;opacity:.7" title="${E(tl('l.kanban.edit'))}">✎</span></div></div>`;
    },
    onClick: function (e) {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'add') this.editCard(null, b.dataset.col);
        else if (b.dataset.a === 'edit') { const c = b.closest('.kb-card'); if (c) this.editCard(c.dataset.id); }
    },

    editCard: function (id, col) {
        const bd = this.board(), E = Lite6.esc;
        const card = id ? bd.cards.find(c => c.id === id) : { id: LiteUI.uid('k'), title: '', note: '', pri: 0, due: '', subs: [], col: col || bd.cols[0].id, order: Date.now() };
        if (!card) return;
        const subs = (card.subs || []).map(s => Object.assign({}, s));
        const ov = document.createElement('div'); ov.className = 'lite-modal-ov';
        const draw = () => {
            ov.innerHTML = `<div class="lite-modal l4" style="min-width:320px;max-width:420px;height:auto;overflow:visible;gap:8px" role="dialog">
                <div class="lite-modal-title">${E(id ? tl('l.kanban.edit_card') : tl('l.kanban.new_card'))}</div>
                <input class="kc-t" maxlength="120" placeholder="${E(tl('l.kanban.title'))}" value="${E(card.title)}">
                <textarea class="kc-n" rows="3" placeholder="${E(tl('l.kanban.note_optional'))}">${E(card.note || '')}</textarea>
                <div class="l4-row"><label class="l4-mut">${E(tl('l.kanban.due'))}</label><input type="date" class="kc-d" value="${E(card.due || '')}">
                    <label class="l4-mut">${E(tl('l.kanban.priority'))}</label><select class="kc-p">${[0, 1, 2, 3].map(p => `<option value="${p}"${(card.pri || 0) === p ? ' selected' : ''}>${this.PRI[p][0]} ${['—', tl('l.kanban.low'), tl('l.kanban.medium'), tl('l.kanban.high')][p]}</option>`).join('')}</select></div>
                <div class="l4-mut">${E(tl('l.kanban.subtasks'))}</div>
                <div class="kc-subs">${subs.map((s, i) => `<div class="l4-row" style="margin-bottom:4px"><input type="checkbox" data-si="${i}" ${s.d ? 'checked' : ''}><input class="l4-grow" data-st="${i}" value="${E(s.t)}"><span data-sd="${i}" style="cursor:pointer;opacity:.7">✕</span></div>`).join('')}</div>
                <div class="l4-row"><input class="kc-ns l4-grow" placeholder="${E(tl('l.kanban.add_subtask'))}"><button class="kc-as">＋</button></div>
                <div class="lite-modal-btns">${id ? `<button class="lite-btn" data-r="del" style="margin-right:auto;background:rgba(255,80,80,.3)">🗑 ${E(tl('l.berkestudio.delete'))}</button>` : ''}
                    <button class="lite-btn" data-r="cancel">${E(tl('l.berkestudio.cancel'))}</button>
                    <button class="lite-btn primary" data-r="ok">${E(tl('l.kanban.save'))}</button></div></div>`;
        };
        const sync = () => {
            ov.querySelectorAll('[data-si]').forEach(c => { subs[+c.dataset.si].d = c.checked; });
            ov.querySelectorAll('[data-st]').forEach(c => { subs[+c.dataset.st].t = c.value; });
        };
        draw();
        ov.addEventListener('click', (e) => {
            const sd = e.target.closest('[data-sd]');
            if (sd) { sync(); subs.splice(+sd.dataset.sd, 1); const t = ov.querySelector('.kc-t').value, n = ov.querySelector('.kc-n').value, dd = ov.querySelector('.kc-d').value, pp = ov.querySelector('.kc-p').value; card.title = t; card.note = n; card.due = dd; card.pri = +pp; draw(); return; }
            if (e.target.closest('.kc-as')) { const inp = ov.querySelector('.kc-ns'); if (!inp.value.trim()) return; sync(); subs.push({ t: inp.value.trim().slice(0, 100), d: false }); const t = ov.querySelector('.kc-t').value, n = ov.querySelector('.kc-n').value, dd = ov.querySelector('.kc-d').value, pp = ov.querySelector('.kc-p').value; card.title = t; card.note = n; card.due = dd; card.pri = +pp; draw(); ov.querySelector('.kc-ns').focus(); return; }
            const r = e.target.closest('[data-r]');
            if (r) {
                const act = r.dataset.r;
                if (act === 'cancel') ov.remove();
                else if (act === 'del') { bd.cards = bd.cards.filter(c => c.id !== card.id); this.save(); ov.remove(); this.draw(); }
                else if (act === 'ok') {
                    sync();
                    const t = ov.querySelector('.kc-t').value.trim();
                    if (!t) { ov.querySelector('.kc-t').focus(); return; }
                    card.title = t; card.note = ov.querySelector('.kc-n').value.trim(); card.due = ov.querySelector('.kc-d').value; card.pri = +ov.querySelector('.kc-p').value;
                    card.subs = subs.filter(s => s.t.trim()); delete card.notified;
                    if (!id) bd.cards.push(card);
                    this.save(); ov.remove(); this.draw();
                }
            } else if (e.target === ov) ov.remove();
        });
        ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') ov.remove(); if (e.key === 'Enter' && e.target.classList.contains('kc-ns')) { e.preventDefault(); ov.querySelector('.kc-as').click(); } });
        document.body.appendChild(ov);
        setTimeout(() => { const t = ov.querySelector('.kc-t'); if (t) t.focus(); }, 30);
    },

    bindDrag: function (body) {
        body.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('.kb-card'); if (!c) return; this.drag = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', c.dataset.id); } catch (er) {} c.style.opacity = '.4'; });
        body.addEventListener('dragend', (e) => { this.drag = null; this.draw(); });
        body.addEventListener('dragover', (e) => { const d = e.target.closest && e.target.closest('.kb-drop'); if (!d || !this.drag) return; e.preventDefault(); body.querySelectorAll('.kb-col').forEach(c => c.style.outline = ''); d.closest('.kb-col').style.outline = '2px dashed rgba(0,212,255,.7)'; });
        body.addEventListener('drop', (e) => {
            const d = e.target.closest && e.target.closest('.kb-drop'); if (!d || !this.drag) return;
            e.preventDefault(); this.moveCard(this.drag, d.dataset.col, e.clientY, d); this.drag = null;
        });
        let t = null;
        body.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'touch') return;
            const c = e.target.closest('.kb-card'); if (!c) return;
            t = { id: c.dataset.id, x: e.clientX, y: e.clientY, moved: false, el: c };
        });
        body.addEventListener('pointermove', (e) => { if (t && e.pointerType === 'touch' && (Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > 14)) { t.moved = true; t.el.style.opacity = '.5'; } });
        body.addEventListener('pointerup', (e) => {
            if (!t || e.pointerType !== 'touch') { t = null; return; }
            const cur = t; t = null;
            if (!cur.moved) return;
            const under = document.elementFromPoint(e.clientX, e.clientY), d = under && under.closest && under.closest('.kb-drop');
            if (d) this.moveCard(cur.id, d.dataset.col, e.clientY, d); else this.draw();
        });
    },
    moveCard: function (id, colId, y, dropEl) {
        const b = this.board(), c = b.cards.find(x => x.id === id); if (!c) return;
        const sibs = Array.from(dropEl.querySelectorAll('.kb-card')).filter(el => el.dataset.id !== id);
        let order = Date.now();
        for (let i = 0; i < sibs.length; i++) {
            const r = sibs[i].getBoundingClientRect();
            if (y < r.top + r.height / 2) { const sc = b.cards.find(x => x.id === sibs[i].dataset.id); order = (sc ? sc.order : 0) - 1; break; }
        }
        const wasDone = c.col === b.cols[b.cols.length - 1].id;
        c.col = colId; c.order = order;
        if (colId === b.cols[b.cols.length - 1].id && !wasDone) { try { Lite4.count('todo_done'); } catch (e) {} }
        this.save(); this.draw();
    },

    remind: function () { Lite6.kanbanRemind(); this._d = this.data(); this.draw(); },
    teardown: function () { clearInterval(this.timer); this.host = null; }
};
LiteApps.register('kanban', { setup: (win, body) => KanbanApp.render(body), teardown: () => KanbanApp.teardown() });
