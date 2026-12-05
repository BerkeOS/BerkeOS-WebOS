
const StickyNotes = {
    KEY: 'berkeos_sticky_notes',
    TRASH_DAYS: 7,
    colors: ['#FFF59D', '#FFAB91', '#A5D6A7', '#90CAF9', '#CE93D8', '#F48FB1', '#FFE082', '#B0BEC5'],
    sizes: [12, 13.5, 16, 19, 23, 28, 34],
    fonts: { sans: 'inherit', hand: "'Segoe Print','Bradley Hand','Comic Sans MS',cursive", serif: "Georgia,'Times New Roman',serif", mono: "Consolas,'Courier New',monospace" },
    inks: ['', '#ffffff', '#0b3d91', '#8b0000', '#0a5c36'],
    view: 'notes', query: '', win: null, panel: null,

    _key(suffix) {
        const k = this.KEY + (suffix || '');
        return (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(k) : k;
    },
    _norm(n) {
        const o = Object.assign({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 5), text: '', color: this.colors[0], pinned: false, list: false, items: [], size: 1, desk: false, x: null, y: null, w: 240, h: 220, font: 'sans', tc: '', op: 100, created: Date.now(), updated: Date.now() }, n || {});
        o.id = String(o.id); o.text = String(o.text || ''); o.size = Math.min(6, Math.max(0, o.size | 0));
        o.desk = !!o.desk; o.font = this.fonts[o.font] ? o.font : 'sans'; o.tc = /^#[0-9a-f]{6}$/i.test(o.tc) ? o.tc : '';
        o.op = Math.min(100, Math.max(30, parseInt(o.op) || 100));
        o.x = (o.x == null || isNaN(+o.x)) ? null : +o.x; o.y = (o.y == null || isNaN(+o.y)) ? null : +o.y; o.w = +o.w || 240; o.h = +o.h || 220;
        if (!this.colors.includes(o.color) && !/^#[0-9a-f]{6}$/i.test(o.color)) o.color = this.colors[0];
        o.items = Array.isArray(o.items) ? o.items.map(i => ({ t: String(i.t || ''), done: !!i.done })) : [];
        o.summary = String(o.summary || '').slice(0, 600);
        return o;
    },
    load() { try { const a = JSON.parse(localStorage.getItem(this._key()) || '[]'); return Array.isArray(a) ? a.map(n => this._norm(n)) : []; } catch (e) { return []; } },
    save(notes) { try { localStorage.setItem(this._key(), JSON.stringify(notes)); } catch (e) { } },
    loadTrash() {
        try {
            const a = JSON.parse(localStorage.getItem(this._key('_trash')) || '[]'); const lim = Date.now() - this.TRASH_DAYS * 864e5;
            return (Array.isArray(a) ? a : []).filter(n => (n.deleted || 0) > lim).map(n => Object.assign(this._norm(n), { deleted: n.deleted }));
        } catch (e) { return []; }
    },
    saveTrash(t) { try { localStorage.setItem(this._key('_trash'), JSON.stringify(t)); } catch (e) { } },
    sorted(notes) { return notes.slice().sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated)); },
    matches(n, q) {
        if (!q) return true; q = q.toLowerCase();
        return (n.text + ' ' + n.items.map(i => i.t).join(' ')).toLowerCase().includes(q);
    },
    rgba(hex, a) { const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex; const v = parseInt(m[1], 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; },
    toList(n) { n.items = n.text.split('\n').map(s => s.replace(/^\s*(\[[ xX]?\]|[-*•])\s*/, '').trim()).filter(Boolean).map(t => ({ t, done: false })); if (!n.items.length) n.items = [{ t: '', done: false }]; n.list = true; },
    toText(n) { n.text = n.items.map(i => (i.done ? '✔ ' : '') + i.t).filter(s => s.trim()).join('\n'); n.list = false; }
};

function setupStickyNotes(win) {
    StickyNotes.win = win; StickyNotes.view = 'notes'; StickyNotes.query = '';
    if (window.__snOpenPanel) { StickyNotes.panel = window.__snOpenPanel; window.__snOpenPanel = null; }
    renderStickyNotes();
}

function _snEsc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function _snFmt(ts) { try { return new Date(ts).toLocaleString(window.appLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

function renderStickyNotes(keepFocus) {
    const win = (StickyNotes.win && StickyNotes.win.isConnected) ? StickyNotes.win : document.querySelector('.window[data-app="stickynotes"]');
    if (!win) return;
    StickyNotes.win = win;
    if (window.__snOpenPanel) { StickyNotes.panel = window.__snOpenPanel; window.__snOpenPanel = null; }
    const body = win.querySelector('.window-body');
    body.style.padding = '12px'; body.style.overflow = 'auto';
    const S = StickyNotes, trash = S.view === 'trash';
    const all = S.load(), tr = S.loadTrash();
    const list = trash ? tr.slice().sort((a, b) => b.deleted - a.deleted) : S.sorted(all).filter(n => S.matches(n, S.query));
    const btn = 'padding:6px 12px;font-size:12.5px;';
    const head = `
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
            <input id="sn-search" value="${_snEsc(S.query)}" placeholder="🔍 ${tl('l.sticky_notes.search_notes')}" style="flex:1;min-width:120px;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.08);color:#fff;outline:none;" ${trash ? 'disabled' : ''}>
            <button onclick="stickyNoteAdd(false)" class="btn-primary" style="${btn}">📌 ${t('stickynotes.new', 'Yeni Not')}</button>
            <button onclick="stickyNoteAdd(true)" class="btn-secondary" style="${btn}">☑ ${tl('l.sticky_notes.checklist')}</button>
            <button onclick="stickyNoteView('${trash ? 'notes' : 'trash'}')" class="btn-secondary" style="${btn}">${trash ? '← ' + tl('l.sticky_notes.notes') : '🗑 ' + tl('l.sticky_notes.trash') + (tr.length ? ' (' + tr.length + ')' : '')}</button>
            <button onclick="stickyNotesExport()" class="btn-secondary" style="${btn}" title="${tl('l.sticky_notes.export')}">📥</button>
            <button onclick="document.getElementById('sn-import').click()" class="btn-secondary" style="${btn}" title="${tl('l.sticky_notes.import')}">📤</button>
            <input id="sn-import" type="file" accept=".json,application/json" style="display:none" onchange="stickyNotesImport(this.files[0]);this.value=''">
            ${trash && tr.length ? `<button onclick="stickyTrashEmpty()" class="btn-secondary" style="${btn}">${tl('l.sticky_notes.empty_trash')}</button>` : ''}
        </div>`;
    const empty = `<div style="grid-column:1/-1;text-align:center;color:#888;padding:50px 0;font-size:13px;">${trash ? '🗑 ' + tl('l.sticky_notes.trash_is_empty_notes_are_kept_trash_days', { trash_days: S.TRASH_DAYS }) : (S.query ? '🔍 ' + tl('l.sticky_notes.no_matching_notes') : '📌 ' + t('stickynotes.empty', 'Henüz not yok. Yukarıdan yeni bir not ekle.'))}</div>`;
    const card = n => {
        const fs = S.sizes[n.size], ink = n.tc || '#20202a', ff = S.fonts[n.font] || 'inherit';
        const dots = S.colors.map(c => `<span onclick="stickyNoteColor('${n.id}','${c}')" title="${c}" style="width:13px;height:13px;border-radius:50%;background:${c};border:1.5px solid ${c === n.color ? ink : 'rgba(0,0,0,.2)'};cursor:pointer;display:inline-block;"></span>`).join('');
        const tools = trash ? `
            <span onclick="stickyNoteRestore('${n.id}')" style="cursor:pointer;font-size:12px;color:${ink};">↩ ${tl('l.sticky_notes.restore')}</span>
            <span onclick="stickyNoteDelete('${n.id}', true)" style="cursor:pointer;color:rgba(0,0,0,.55);font-size:12px;">✕ ${tl('l.sticky_notes.delete_forever')}</span>` : `
            <span onclick="stickyNotePin('${n.id}')" title="${tl('l.sticky_notes.pin')}" style="cursor:pointer;font-size:13px;opacity:${n.pinned ? 1 : .35};">📌</span>
            <span onclick="stickyNoteToggleList('${n.id}')" title="${tl('l.sticky_notes.checklist_text')}" style="cursor:pointer;font-size:13px;opacity:${n.list ? 1 : .45};">☑</span>
            <span onclick="stickyNoteDesk('${n.id}')" title="${tl('l.sticky_notes.stick_to_desktop')}" style="cursor:pointer;font-size:13px;opacity:${n.desk ? 1 : .45};${n.desk ? 'filter:drop-shadow(0 0 3px rgba(0,0,0,.5));' : ''}">🖥</span>
            <span onclick="stickyNotePanel('${n.id}')" title="${tl('l.sticky_notes.customize')}" style="cursor:pointer;font-size:13px;opacity:${S.panel === n.id ? 1 : .55};">🎨</span>
            <span onclick="stickyNoteAI('${n.id}')" title="${tl('l.sticky_notes.summarize_with_ai')}" style="cursor:pointer;font-size:13px;opacity:${n.summary ? 1 : .55};">✨</span>
            <span onclick="stickyNoteSize('${n.id}',-1)" style="cursor:pointer;font-size:11px;font-weight:700;color:${ink};opacity:.6;">A−</span>
            <span onclick="stickyNoteSize('${n.id}',1)" style="cursor:pointer;font-size:14px;font-weight:700;color:${ink};opacity:.6;">A+</span>
            <span style="flex:1"></span>
            <span onclick="stickyNoteDelete('${n.id}')" title="${tl('l.berkestudio.delete')}" style="cursor:pointer;color:rgba(0,0,0,.45);font-size:13px;padding:0 3px;">✕</span>`;
        const content = trash ? `<div style="flex:1;font-size:${fs}px;line-height:1.4;color:${ink};white-space:pre-wrap;opacity:.7;overflow:hidden;max-height:140px;">${_snEsc(n.list ? n.items.map(i => (i.done ? '✔ ' : '☐ ') + i.t).join('\n') : n.text)}</div>`
            : n.list ? `<div style="flex:1;font-size:${fs}px;color:${ink};">${n.items.map((it, i) => `
                <div style="display:flex;gap:6px;align-items:flex-start;margin-bottom:3px;">
                    <input type="checkbox" ${it.done ? 'checked' : ''} onchange="stickyItemDone('${n.id}',${i},this.checked)" style="margin-top:3px;accent-color:${ink};">
                    <input value="${_snEsc(it.t)}" oninput="stickyItemEdit('${n.id}',${i},this.value)" onkeydown="stickyItemKey(event,'${n.id}',${i})" placeholder="…" style="flex:1;min-width:0;background:transparent;border:none;outline:none;color:${ink};font:inherit;${it.done ? 'text-decoration:line-through;opacity:.55;' : ''}">
                </div>`).join('')}
                <span onclick="stickyItemAdd('${n.id}')" style="cursor:pointer;font-size:12px;opacity:.6;">＋ ${tl('l.sticky_notes.item')}</span></div>`
            : `<textarea oninput="stickyNoteEdit('${n.id}', this.value)" placeholder="${t('stickynotes.placeholder', 'Notunu yaz...')}" style="flex:1;background:transparent;border:none;outline:none;resize:none;color:${ink};font-size:${fs}px;font-family:inherit;line-height:1.4;min-height:100px;">${_snEsc(n.text)}</textarea>`;
        const fbtn = (k, lbl) => `<span onclick="stickyNoteSet('${n.id}','font','${k}')" style="cursor:pointer;padding:2px 8px;border-radius:6px;font-family:${S.fonts[k]};font-size:13px;background:${n.font === k ? 'rgba(0,0,0,.22)' : 'rgba(0,0,0,.07)'};">${lbl}</span>`;
        const inkDots = S.inks.map(c => `<span onclick="stickyNoteSet('${n.id}','tc','${c}')" title="${c || 'auto'}" style="width:15px;height:15px;border-radius:50%;background:${c || '#20202a'};border:2px solid ${(n.tc || '') === c ? '#fff' : 'rgba(0,0,0,.25)'};outline:1px solid rgba(0,0,0,.35);cursor:pointer;display:inline-block;"></span>`).join('');
        const panel = (!trash && S.panel === n.id) ? `
            <div style="background:rgba(0,0,0,.1);border-radius:8px;padding:7px 8px;margin-bottom:6px;font-size:11.5px;display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;align-items:center;gap:8px;justify-content:space-between;"><span>${tl('l.berkestudio.color')}</span><input type="color" value="${/^#[0-9a-f]{6}$/i.test(n.color) ? n.color : '#FFF59D'}" onchange="stickyNoteColor('${n.id}',this.value)" style="width:34px;height:22px;border:0;padding:0;background:none;cursor:pointer;"></div>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;"><span style="margin-right:3px;">${tl('l.sticky_notes.font')}</span>${fbtn('sans', 'Aa')}${fbtn('hand', 'Aa')}${fbtn('serif', 'Aa')}${fbtn('mono', 'Aa')}</div>
                <div style="display:flex;align-items:center;gap:6px;"><span style="margin-right:3px;">${tl('l.berkestudio.text')}</span>${inkDots}</div>
                <div style="display:flex;align-items:center;gap:8px;"><span>${tl('l.sticky_notes.opacity')}</span><input type="range" min="30" max="100" value="${n.op}" oninput="stickyNoteOpacity('${n.id}',this.value)" style="flex:1;min-width:0;accent-color:${ink};"></div>
            </div>` : '';
        return `<div data-nid="${n.id}" style="background:${S.rgba(n.color, n.op / 100)};color:${ink};font-family:${ff};border-radius:10px;padding:8px 10px;min-height:170px;display:flex;flex-direction:column;box-shadow:0 4px 14px rgba(0,0,0,.3);${n.pinned && !trash ? 'outline:2px solid rgba(0,0,0,.25);' : ''}${n.desk && !trash ? 'border-bottom:3px solid rgba(0,0,0,.28);' : ''}">
            <div style="display:flex;gap:7px;align-items:center;margin-bottom:5px;flex-wrap:wrap;">${tools}</div>
            ${panel}
            ${(!trash && n.summary) ? `<div style="background:rgba(0,0,0,.09);border-radius:7px;padding:5px 7px;margin-bottom:5px;font-size:11.5px;line-height:1.35;color:${ink};">✨ ${_snEsc(n.summary)} <span onclick="stickyNoteAIClear('${n.id}')" title="${tl('l.sticky_notes.remove_summary')}" style="cursor:pointer;opacity:.55;">✕</span></div>` : ''}
            ${content}
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:6px;">
                <span style="display:flex;gap:4px;flex-wrap:wrap;${trash ? 'display:none;' : ''}">${dots}</span>
                <span style="font-size:10px;color:rgba(0,0,0,.5);white-space:nowrap;">${_snFmt(n.updated)}</span>
            </div></div>`;
    };
    body.innerHTML = head + `<div id="sticky-grid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(230px,1fr));gap:14px;">${list.length ? list.map(card).join('') : empty}</div>`;
    const s = body.querySelector('#sn-search');
    if (s) {
        s.addEventListener('input', () => { StickyNotes.query = s.value; const pos = s.selectionStart; renderStickyNotes(); const s2 = StickyNotes.win.querySelector('#sn-search'); if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); } });
    }
    if (keepFocus) { const el = body.querySelector(keepFocus); if (el) { el.focus(); if (el.setSelectionRange) { const l = el.value.length; el.setSelectionRange(l, l); } } }
}

function _snSyncDesk() { try { if (window.StickyDesk) StickyDesk.refresh(true); } catch (e) {  } }
function _snUpdate(id, fn, rerender, keepFocus) {
    const notes = StickyNotes.load(), n = notes.find(x => x.id === id);
    if (!n) return;
    fn(n); n.updated = Date.now(); StickyNotes.save(notes);
    _snSyncDesk();
    if (rerender) renderStickyNotes(keepFocus);
}
function stickyNoteAdd(list) {
    const notes = StickyNotes.load();
    const n = StickyNotes._norm({ color: StickyNotes.colors[notes.length % StickyNotes.colors.length] });
    if (list) { n.list = true; n.items = [{ t: '', done: false }]; }
    notes.unshift(n); StickyNotes.save(notes); StickyNotes.view = 'notes'; StickyNotes.query = '';
    renderStickyNotes(list ? '[data-nid="' + n.id + '"] input[type=text], [data-nid="' + n.id + '"] input:not([type])' : '[data-nid="' + n.id + '"] textarea');
}
function stickyNoteDesk(id) {
    _snUpdate(id, n => {
        n.desk = !n.desk;
        if (n.desk && (n.x == null || n.y == null)) {
            const k = StickyNotes.load().filter(m => m.desk && m.id !== n.id).length;
            n.x = Math.max(40, window.innerWidth - 560 - k * 26); n.y = 150 + k * 26;
        }
    }, true);
    if (typeof showNotification === 'function') { const n = StickyNotes.load().find(x => x.id === id); if (n && n.desk) showNotification('🖥', tl('l.sticky_notes.note_stuck_to_the_desktop'), '📌', true); }
}
function stickyNotePanel(id) { StickyNotes.panel = (StickyNotes.panel === id) ? null : id; renderStickyNotes(); }
function stickyNoteSet(id, k, v) { _snUpdate(id, n => { n[k] = v; }, true); }
function stickyNoteOpacity(id, v) {
    _snUpdate(id, n => { n.op = Math.min(100, Math.max(30, parseInt(v) || 100)); }, false);
    const n = StickyNotes.load().find(x => x.id === id), el = StickyNotes.win && StickyNotes.win.querySelector('[data-nid="' + id + '"]');
    if (n && el) el.style.background = StickyNotes.rgba(n.color, n.op / 100);
}
document.addEventListener('sticky-notes-changed', (e) => {
    if (!e.detail || e.detail.source !== 'desk') return;
    const w = StickyNotes.win;
    if (w && w.isConnected && !w.contains(document.activeElement)) renderStickyNotes();
});
function stickyNoteEdit(id, text) { _snUpdate(id, n => { n.text = text; }, false); }
function stickyNoteColor(id, c) { _snUpdate(id, n => { n.color = c; }, true); }
function stickyNotePin(id) { _snUpdate(id, n => { n.pinned = !n.pinned; }, true); }
function stickyNoteSize(id, d) { _snUpdate(id, n => { n.size = Math.min(6, Math.max(0, n.size + d)); }, true); }
function stickyNoteToggleList(id) { _snUpdate(id, n => { if (n.list) StickyNotes.toText(n); else StickyNotes.toList(n); }, true); }
function stickyItemEdit(id, i, v) { _snUpdate(id, n => { if (n.items[i]) n.items[i].t = v; }, false); }
function stickyItemDone(id, i, v) { _snUpdate(id, n => { if (n.items[i]) n.items[i].done = !!v; }, true); }
function stickyItemAdd(id) { _snUpdate(id, n => { n.items.push({ t: '', done: false }); }, true, '[data-nid="' + id + '"] > div:nth-child(2) > div:last-of-type input:not([type])'); }
function stickyItemKey(e, id, i) {
    if (e.key === 'Enter') { e.preventDefault(); _snUpdate(id, n => { n.items.splice(i + 1, 0, { t: '', done: false }); }, true, '[data-nid="' + id + '"] > div:nth-child(2) > div:nth-of-type(' + (i + 2) + ') input:not([type])'); }
    else if (e.key === 'Backspace' && e.target.value === '') {
        const n = StickyNotes.load().find(x => x.id === id);
        if (n && n.items.length > 1) { e.preventDefault(); _snUpdate(id, m => { m.items.splice(i, 1); }, true); }
    }
}
function stickyNoteDelete(id, forever) {
    if (forever) {
        if (!confirm(tl('l.sticky_notes.delete_this_note_permanently'))) return;
        StickyNotes.saveTrash(StickyNotes.loadTrash().filter(x => x.id !== id));
    } else {
        const notes = StickyNotes.load(), n = notes.find(x => x.id === id); if (!n) return;
        const empty = !n.text.trim() && !n.items.some(i => i.t.trim());
        StickyNotes.save(notes.filter(x => x.id !== id));
        if (!empty) { const t = StickyNotes.loadTrash(); n.deleted = Date.now(); t.push(n); StickyNotes.saveTrash(t.slice(-100)); }
    }
    _snSyncDesk(); renderStickyNotes();
}
function stickyNoteRestore(id) {
    const t = StickyNotes.loadTrash(), n = t.find(x => x.id === id); if (!n) return;
    delete n.deleted; n.updated = Date.now();
    StickyNotes.saveTrash(t.filter(x => x.id !== id)); const notes = StickyNotes.load(); notes.unshift(n); StickyNotes.save(notes);
    _snSyncDesk(); renderStickyNotes();
}
function stickyTrashEmpty() {
    if (!confirm(tl('l.sticky_notes.empty_the_trash'))) return;
    StickyNotes.saveTrash([]); renderStickyNotes();
}
function stickyNoteView(v) { StickyNotes.view = v; renderStickyNotes(); }
function stickyNotesExport() {
    const blob = new Blob([JSON.stringify({ app: 'berkeos-sticky-notes', version: 2, notes: StickyNotes.load() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'berkeos-notes.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function stickyNotesImport(file) {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
        try {
            const j = JSON.parse(String(rd.result)), arr = Array.isArray(j) ? j : j.notes;
            if (!Array.isArray(arr)) throw new Error('format');
            const cur = StickyNotes.load(), ids = new Set(cur.map(n => n.id)); let added = 0;
            arr.slice(0, 500).forEach(x => { const n = StickyNotes._norm(x); if (ids.has(n.id)) n.id = 'n' + Date.now() + Math.random().toString(36).slice(2, 6); cur.push(n); ids.add(n.id); added++; });
            StickyNotes.save(cur); _snSyncDesk(); renderStickyNotes();
            if (typeof showNotification === 'function') showNotification('📌', tl('l.sticky_notes.added_notes_imported', { added }), '📌', true);
        } catch (e) { if (typeof showNotification === 'function') showNotification('⚠️', tl('l.sticky_notes.invalid_notes_file'), '⚠️', true); }
    };
    rd.readAsText(file);
}

let _snAIBusy = false;
function _snNotify(title, msg, icon) { try { if (typeof showNotification === 'function') showNotification(title, msg, icon); } catch (e) {  } }
async function stickyNoteAI(id) {
    if (_snAIBusy) return;
    const n = StickyNotes.load().find(x => x.id === id); if (!n) return;
    const text = (n.list ? n.items.map(i => (i.done ? '[x] ' : '[ ] ') + i.t) : [n.text]).join('\n').trim();
    if (!text) { _snNotify('✨', tl('l.sticky_notes.write_something_in_the_note_first'), '✨'); return; }
    if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { _snNotify('⚠️', tl('l.sticky_notes.berkeai_is_unavailable'), '⚠️'); return; }
    _snAIBusy = true;
    _snNotify('⏳ ✨', tl('l.sticky_notes.berkeai_is_summarizing'), '⏳');
    const prompt = tl('l.sticky_notes.summarize_the_note_below_in_english') + text.slice(0, 4000);
    try {
        const r = await BerkeAI.ask(prompt, {});
        if (r && r.success && r.reply) _snUpdate(id, m => { m.summary = String(r.reply).trim().replace(/^["“”]+|["“”]+$/g, '').slice(0, 600); }, true);
        else _snNotify('❌ ✨', String((r && (r.message || r.error)) || tl('l.sticky_notes.no_ai_reply')), '❌');
    } catch (e) { _snNotify('❌ ✨', String(e.message || e), '❌'); }
    _snAIBusy = false;
}
function stickyNoteAIClear(id) { _snUpdate(id, m => { m.summary = ''; }, true); }
