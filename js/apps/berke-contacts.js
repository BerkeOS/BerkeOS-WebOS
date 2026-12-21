(function () {
    'use strict';
    if (typeof window === 'undefined' || window.BerkeContacts) return;

    const KEY = 'berkeos_contacts_v1';
    const T = (typeof window.WowT === 'function') ? window.WowT : (tr) => tr;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const key = () => ((typeof SystemUsers !== 'undefined' && SystemUsers.prefix) ? SystemUsers.prefix() : '') + KEY;
    const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
    const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
    const PHONE = /^[0-9+()\-\s.]{3,24}$/;
    const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#6366f1', '#a855f7', '#ec4899', '#14b8a6'];

    let list = [];
    function load() {
        try {
            const a = JSON.parse(localStorage.getItem(key()) || '[]');
            list = Array.isArray(a) ? a.map(clean).filter(Boolean) : [];
        } catch (e) { list = []; }
    }
    function save() {
        try { localStorage.setItem(key(), JSON.stringify(list)); } catch (e) { }
        try { window.dispatchEvent(new CustomEvent('berkecontacts:change')); } catch (e) { }
    }
    function clean(c) {
        if (!c || typeof c !== 'object') return null;
        const name = clip(c.name, 80).trim();
        if (!name) return null;
        const email = clip(c.email, 120).trim();
        const phone = clip(c.phone, 24).trim();
        return {
            id: typeof c.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c.id) ? c.id : uid(),
            name,
            email: EMAIL.test(email) ? email : '',
            phone: PHONE.test(phone) ? phone : '',
            org: clip(c.org, 80).trim(),
            note: clip(c.note, 500).trim(),
            fav: !!c.fav,
            group: clip(c.group, 30).trim(),
            created: Number.isFinite(+c.created) ? +c.created : Date.now()
        };
    }
    const color = n => COLORS[[...String(n)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORS.length];
    const initials = n => String(n).trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
    const sorted = () => list.slice().sort((a, b) => a.name.localeCompare(b.name, window.appLocale ? window.appLocale() : 'tr-TR'));

    function toVcf(arr) {
        const f = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[;,]/g, m => '\\' + m);
        return arr.map(c => ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + f(c.name), 'N:' + f(c.name) + ';;;;',
            c.org ? 'ORG:' + f(c.org) : '', c.phone ? 'TEL:' + c.phone : '', c.email ? 'EMAIL:' + c.email : '',
            c.note ? 'NOTE:' + f(c.note) : '', 'END:VCARD'].filter(Boolean).join('\r\n')).join('\r\n') + '\r\n';
    }
    function fromVcf(text) {
        const un = s => String(s).replace(/\\n/gi, '\n').replace(/\\([;,\\])/g, '$1');
        const out = [];
        const raw = String(text).replace(/\r\n[ \t]/g, '').split(/\r?\n/);
        let cur = null;
        raw.forEach(line => {
            const u = line.toUpperCase();
            if (u === 'BEGIN:VCARD') { cur = {}; return; }
            if (u === 'END:VCARD') { const c = cur && clean(cur); if (c) out.push(c); cur = null; return; }
            if (!cur) return;
            const i = line.indexOf(':'); if (i < 0) return;
            const k = line.slice(0, i).split(';')[0].toUpperCase(), v = line.slice(i + 1);
            if (k === 'FN') cur.name = un(v);
            else if (k === 'N' && !cur.name) cur.name = un(v).split(';').reverse().join(' ').trim();
            else if (k === 'TEL' && !cur.phone) cur.phone = v;
            else if (k === 'EMAIL' && !cur.email) cur.email = v;
            else if (k === 'ORG') cur.org = un(v).split(';').join(' ');
            else if (k === 'NOTE') cur.note = un(v);
        });
        return out;
    }
    function download(name, text, type) {
        const url = URL.createObjectURL(new Blob([text], { type }));
        const a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    const api = {
        list: () => sorted().map(c => Object.assign({}, c)),
        find: q => { q = String(q || '').toLowerCase(); return sorted().filter(c => (c.name + ' ' + c.email + ' ' + c.phone + ' ' + c.org).toLowerCase().includes(q)).map(c => Object.assign({}, c)); },
        byEmail: e => { e = String(e || '').toLowerCase(); const c = list.find(x => x.email.toLowerCase() === e); return c ? Object.assign({}, c) : null; },
        add: o => { const c = clean(Object.assign({}, o, { id: undefined })); if (!c) return null; list.push(c); save(); return c.id; },
        update: (id, o) => { const i = list.findIndex(c => c.id === id); if (i < 0) return false; const c = clean(Object.assign({}, list[i], o, { id })); if (!c) return false; list[i] = c; save(); return true; },
        remove: id => { const n = list.length; list = list.filter(c => c.id !== id); if (list.length !== n) save(); return list.length !== n; },
        importVcf: text => { const sig = c => (c.name + '|' + c.email + '|' + c.phone).toLowerCase(); const seen = new Set(list.map(sig)); const arr = fromVcf(text).filter(c => !seen.has(sig(c)) && seen.add(sig(c))); arr.forEach(c => { c.id = uid(); list.push(c); }); if (arr.length) save(); return arr.length; },
        exportVcf: () => toVcf(sorted())
    };
    window.BerkeContacts = api;
    load();
    window.addEventListener('storage', e => { if (e.key === key()) { load(); window.dispatchEvent(new CustomEvent('berkecontacts:change')); } });

    function render(body) {
        let q = '', sel = null, editing = null, onlyFav = false;
        const css = `<style>
.bc{display:flex;height:100%;background:#10131c;color:#e8ecff;font-size:13px}
.bc-l{flex:0 0 280px;display:flex;flex-direction:column;border-right:1px solid rgba(255,255,255,.08)}
.bc-t{display:flex;gap:6px;padding:10px}
.bc input,.bc textarea,.bc select{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:8px;color:inherit;padding:7px 9px;font:inherit;outline:none;width:100%;box-sizing:border-box}
.bc input:focus,.bc textarea:focus{border-color:var(--accent-color,#00D4FF)}
.bc button{background:rgba(255,255,255,.09);color:inherit;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:6px 11px;cursor:pointer;font:inherit}
.bc button:hover{background:rgba(255,255,255,.18)}.bc button.on{background:var(--accent-color,#00D4FF);color:#001018;border-color:transparent}
.bc-ls{flex:1;overflow:auto;padding:0 6px 10px}.bc-it{display:flex;gap:10px;align-items:center;padding:7px 8px;border-radius:10px;cursor:pointer}
.bc-it:hover{background:rgba(255,255,255,.06)}.bc-it.on{background:rgba(255,255,255,.12)}
.bc-av{flex:0 0 34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff}
.bc-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bc-sub{opacity:.55;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bc-r{flex:1;overflow:auto;padding:24px}.bc-big{display:flex;gap:16px;align-items:center;margin-bottom:18px}
.bc-big .bc-av{flex-basis:72px;height:72px;font-size:26px}.bc-big h2{margin:0;font-size:22px}
.bc-row{margin:10px 0}.bc-row small{display:block;opacity:.55;margin-bottom:2px}.bc-row a{color:var(--accent-color,#00D4FF);text-decoration:none}
.bc-f label{display:block;margin:10px 0 3px;opacity:.7;font-size:12px}.bc-e{opacity:.5;text-align:center;padding:40px 10px}
.bc-act{display:flex;gap:8px;margin-top:20px;flex-wrap:wrap}
</style>`;
        function draw() {
            const arr = sorted().filter(c => (!onlyFav || c.fav) && (!q || (c.name + ' ' + c.email + ' ' + c.phone + ' ' + c.org).toLowerCase().includes(q)));
            const cur = list.find(c => c.id === sel);
            const items = arr.length ? arr.map(c => `<div class="bc-it${c.id === sel ? ' on' : ''}" data-id="${esc(c.id)}"><div class="bc-av" style="background:${color(c.name)}">${esc(initials(c.name))}</div><div style="min-width:0"><div class="bc-nm">${c.fav ? '⭐ ' : ''}${esc(c.name)}</div><div class="bc-sub">${esc(c.email || c.phone || c.org)}</div></div></div>`).join('') : `<div class="bc-e">${esc(T('Kişi yok', 'No contacts'))}</div>`;
            let right;
            if (editing) {
                const e = editing;
                right = `<div class="bc-f"><h3 style="margin:0 0 6px">${esc(e.id ? T('Kişiyi düzenle', 'Edit contact') : T('Yeni kişi', 'New contact'))}</h3>
<label>${esc(T('Ad Soyad', 'Full name'))}</label><input id="bc-name" maxlength="80" value="${esc(e.name)}">
<label>${esc(T('Telefon', 'Phone'))}</label><input id="bc-phone" maxlength="24" value="${esc(e.phone)}">
<label>E-posta</label><input id="bc-email" maxlength="120" value="${esc(e.email)}">
<label>${esc(T('Kurum', 'Organization'))}</label><input id="bc-org" maxlength="80" value="${esc(e.org)}">
<label>${esc(T('Grup', 'Group'))}</label><input id="bc-group" maxlength="30" value="${esc(e.group)}">
<label>${esc(T('Not', 'Note'))}</label><textarea id="bc-note" rows="3" maxlength="500">${esc(e.note)}</textarea>
<div class="bc-act"><button class="on" data-a="save">${esc(T('Kaydet', 'Save'))}</button><button data-a="cancel">${esc(T('Vazgeç', 'Cancel'))}</button></div><div id="bc-err" style="color:#fca5a5;margin-top:8px"></div></div>`;
            } else if (cur) {
                right = `<div class="bc-big"><div class="bc-av" style="background:${color(cur.name)}">${esc(initials(cur.name))}</div><div><h2>${esc(cur.name)}</h2><div style="opacity:.6">${esc(cur.org)}${cur.org && cur.group ? ' · ' : ''}${esc(cur.group)}</div></div></div>
${cur.phone ? `<div class="bc-row"><small>${esc(T('Telefon', 'Phone'))}</small><a href="tel:${esc(cur.phone)}">${esc(cur.phone)}</a></div>` : ''}
${cur.email ? `<div class="bc-row"><small>E-posta</small><a href="mailto:${esc(cur.email)}">${esc(cur.email)}</a></div>` : ''}
${cur.note ? `<div class="bc-row"><small>${esc(T('Not', 'Note'))}</small><div style="white-space:pre-wrap">${esc(cur.note)}</div></div>` : ''}
<div class="bc-act"><button data-a="fav">${cur.fav ? '★' : '☆'} ${esc(T('Favori', 'Favorite'))}</button><button data-a="edit">✏️ ${esc(T('Düzenle', 'Edit'))}</button><button data-a="vcf1">⬇ vCard</button><button data-a="del">🗑 ${esc(T('Sil', 'Delete'))}</button></div>`;
            } else right = `<div class="bc-e">${esc(T('Bir kişi seç veya yeni ekle', 'Select a contact or add a new one'))}</div>`;
            body.innerHTML = css + `<div class="bc"><div class="bc-l"><div class="bc-t"><input id="bc-q" placeholder="${esc(T('Ara…', 'Search…'))}" value="${esc(q)}"><button data-a="new" title="${esc(T('Yeni kişi', 'New contact'))}">＋</button></div>
<div class="bc-t" style="padding-top:0"><button data-a="favs" class="${onlyFav ? 'on' : ''}">⭐</button><button data-a="imp">⬆ vCard</button><button data-a="exp">⬇ ${esc(T('Tümü', 'All'))}</button></div>
<div class="bc-ls">${items}</div></div><div class="bc-r">${right}</div></div>`;
            const qi = body.querySelector('#bc-q');
            qi.addEventListener('input', () => { q = qi.value.trim().toLowerCase(); const p = qi.selectionStart; draw(); const n = body.querySelector('#bc-q'); n.focus(); n.setSelectionRange(p, p); });
        }
        function pick(f) {
            const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.vcf,text/vcard,text/x-vcard'; inp.style.display = 'none';
            document.body.appendChild(inp);
            inp.addEventListener('change', () => {
                const file = inp.files && inp.files[0]; inp.remove();
                if (!file || file.size > 2000000) return;
                const r = new FileReader(); r.onload = () => f(String(r.result)); r.readAsText(file);
            });
            inp.click();
        }
        body.addEventListener('click', e => {
            const it = e.target.closest('.bc-it');
            if (it) { sel = it.dataset.id; editing = null; draw(); return; }
            const b = e.target.closest('[data-a]'); if (!b) return;
            const a = b.dataset.a, cur = list.find(c => c.id === sel);
            if (a === 'new') { editing = { id: '', name: '', phone: '', email: '', org: '', group: '', note: '' }; draw(); }
            else if (a === 'edit' && cur) { editing = Object.assign({}, cur); draw(); }
            else if (a === 'cancel') { editing = null; draw(); }
            else if (a === 'favs') { onlyFav = !onlyFav; draw(); }
            else if (a === 'fav' && cur) { api.update(cur.id, { fav: !cur.fav }); draw(); }
            else if (a === 'del' && cur) { if (confirm(T('Bu kişi silinsin mi?', 'Delete this contact?'))) { api.remove(cur.id); sel = null; draw(); } }
            else if (a === 'vcf1' && cur) download(cur.name.replace(/[^\p{L}\p{N} ._-]/gu, '') + '.vcf', toVcf([cur]), 'text/vcard');
            else if (a === 'exp') { if (list.length) download('berke-rehber.vcf', toVcf(sorted()), 'text/vcard'); }
            else if (a === 'imp') pick(t => { const n = api.importVcf(t); if (typeof showNotification === 'function') showNotification('📇', T('Rehber', 'Contacts'), n + ' ' + T('kişi eklendi', 'contacts added')); draw(); });
            else if (a === 'save' && editing) {
                const v = id => body.querySelector(id).value;
                const o = { name: v('#bc-name'), phone: v('#bc-phone'), email: v('#bc-email'), org: v('#bc-org'), group: v('#bc-group'), note: v('#bc-note') };
                const err = body.querySelector('#bc-err');
                if (!o.name.trim()) { err.textContent = T('Ad gerekli.', 'Name is required.'); return; }
                if (o.email.trim() && !EMAIL.test(o.email.trim())) { err.textContent = T('E-posta geçersiz.', 'Invalid email.'); return; }
                if (o.phone.trim() && !PHONE.test(o.phone.trim())) { err.textContent = T('Telefon geçersiz.', 'Invalid phone.'); return; }
                if (editing.id) api.update(editing.id, o); else sel = api.add(o);
                editing = null; draw();
            }
        });
        const onChange = () => { if (!editing && body.isConnected) draw(); };
        window.addEventListener('berkecontacts:change', onChange);
        draw();
    }

    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { setTimeout(reg, 300); return; }
        if (!BerkeDW.apps.some(a => a.id === 'contacts')) BerkeDW.apps.push({ id: 'contacts', name: T('Rehber', 'Contacts'), icon: '📇', category: 'Sistem', installed: true });
        LiteApps.register('contacts', { setup: (win, body) => render(body), teardown: () => { } });
    })();
})();
