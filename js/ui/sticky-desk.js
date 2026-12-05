(function () {
    'use strict';
    var KEY = 'berkeos_sticky_notes';
    var SIZES = [12, 13.5, 16, 19, 23, 28, 34];
    var FONTS = { sans: 'inherit', hand: "'Segoe Print','Bradley Hand','Comic Sans MS',cursive", serif: "Georgia,'Times New Roman',serif", mono: "Consolas,'Courier New',monospace" };
    var layer = null, sig = '', zTop = 1, drag = null;

    function key() { var k = KEY; try { if (typeof SystemUsers !== 'undefined' && SystemUsers.key) return SystemUsers.key(k); } catch (e) {  } return k; }
    function load() { try { var a = JSON.parse(localStorage.getItem(key()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function save(a) { try { localStorage.setItem(key(), JSON.stringify(a)); } catch (e) {  } }
    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function rgba(hex, a) {
        var m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex || '#FFF59D';
        var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function signature() {
        return key() + '|' + JSON.stringify(load().filter(function (n) { return n.desk; }).map(function (n) {
            return [n.id, n.color, n.font, n.tc, n.op, n.size, n.list, n.x, n.y, n.w, n.h, n.list ? n.items : n.text];
        }));
    }
    function patch(id, fn) {
        var a = load(), n = a.find(function (x) { return String(x.id) === id; }); if (!n) return null;
        fn(n); n.updated = Date.now(); save(a); sig = signature();
        try { document.dispatchEvent(new CustomEvent('sticky-notes-changed', { detail: { source: 'desk', id: id } })); } catch (e) {  }
        return n;
    }

    function ensureLayer() {
        var d = document.getElementById('desktop'); if (!d) return null;
        if (!layer || !layer.isConnected) {
            if (!document.getElementById('sticky-desk-css')) {
                var st = document.createElement('style'); st.id = 'sticky-desk-css'; st.textContent = CSS; document.head.appendChild(st);
            }
            layer = document.createElement('div'); layer.id = 'sticky-desk'; d.appendChild(layer);
            ['mousedown', 'pointerdown', 'contextmenu', 'dblclick'].forEach(function (ev) { layer.addEventListener(ev, function (e) { e.stopPropagation(); }); });
            layer.addEventListener('pointerdown', onDown);
            layer.addEventListener('click', onClick);
            layer.addEventListener('input', onInput);
            layer.addEventListener('change', onChange);
            layer.addEventListener('keydown', onKey);
        }
        return layer;
    }

    function noteEl(n, idx) {
        var vw = window.innerWidth, vh = window.innerHeight;
        var w = clamp(+n.w || 240, 160, 640), h = clamp(+n.h || 220, 120, 720);
        var x = (n.x == null) ? 90 + idx * 28 : +n.x, y = (n.y == null) ? 130 + idx * 28 : +n.y;
        x = clamp(x, 0, Math.max(0, vw - 80)); y = clamp(y, 0, Math.max(0, vh - 90));
        var el = document.createElement('div');
        el.className = 'sd-note'; el.dataset.nid = n.id;
        var op = clamp((n.op == null ? 100 : +n.op), 30, 100) / 100;
        el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:' + rgba(n.color, op) +
            ';color:' + (n.tc || '#20202a') + ';font-family:' + (FONTS[n.font] || FONTS.sans) + ';font-size:' + SIZES[clamp(n.size | 0, 0, 6)] + 'px;z-index:' + (++zTop);
        var body;
        if (n.list) {
            var items = (Array.isArray(n.items) && n.items.length) ? n.items : [{ t: '', done: false }];
            body = '<div class="sd-body">' + items.map(function (it, i) {
                return '<div class="sd-row"><input type="checkbox" data-i="' + i + '" ' + (it.done ? 'checked' : '') + '>' +
                    '<input type="text" data-i="' + i + '" value="' + esc(it.t || '') + '" placeholder="…" style="' + (it.done ? 'text-decoration:line-through;opacity:.55;' : '') + '"></div>';
            }).join('') + '<span class="sd-add" data-a="add">＋ ' + tl('l.sticky_desk.item') + '</span></div>';
        } else {
            body = '<div class="sd-body"><textarea placeholder="' + esc(tl('l.sticky_desk.write_your_note')) + '">' + esc(n.text || '') + '</textarea></div>';
        }
        el.innerHTML =
            '<div class="sd-bar">' +
                '<span class="sd-btn" data-a="dec" title="A−">A−</span><span class="sd-btn" data-a="inc" title="A+">A+</span>' +
                '<span class="sd-btn" data-a="list" title="' + esc(tl('l.sticky_desk.checklist_text')) + '">☑</span>' +
                '<span class="sd-sp"></span>' +
                '<span class="sd-btn" data-a="style" title="' + esc(tl('l.sticky_desk.customize_color_font_opacity')) + '">🎨</span>' +
                '<span class="sd-btn" data-a="unpin" title="' + esc(tl('l.sticky_desk.remove_from_desktop_note_is_kept')) + '">✕</span>' +
            '</div>' + body + '<i class="sd-rs" data-a="resize"></i>';
        return el;
    }

    function render(force) {
        var host = ensureLayer(); if (!host) return;
        if (!force && host.contains(document.activeElement) && document.activeElement !== host) return;
        var s = signature(); if (!force && s === sig && host.childElementCount) return;
        sig = s;
        var notes = load().filter(function (n) { return n.desk; });
        host.textContent = '';
        notes.forEach(function (n, i) { host.appendChild(noteEl(n, i)); });
    }

    function noteOf(t) { var el = t.closest && t.closest('.sd-note'); return el ? { el: el, id: el.dataset.nid } : null; }

    function onClick(e) {
        var b = e.target.closest('[data-a]'); if (!b) return;
        var o = noteOf(b); if (!o) return;
        var a = b.dataset.a;
        if (a === 'dec' || a === 'inc') { patch(o.id, function (n) { n.size = clamp((n.size | 0) + (a === 'inc' ? 1 : -1), 0, 6); }); render(true); }
        else if (a === 'list') {
            patch(o.id, function (n) {
                if (n.list) { n.text = (n.items || []).map(function (i) { return (i.done ? '✔ ' : '') + i.t; }).filter(function (s) { return s.trim(); }).join('\n'); n.list = false; }
                else { n.items = String(n.text || '').split('\n').map(function (s) { return s.replace(/^\s*(\[[ xX]?\]|[-*•])\s*/, '').trim(); }).filter(Boolean).map(function (t) { return { t: t, done: false }; }); if (!n.items.length) n.items = [{ t: '', done: false }]; n.list = true; }
            }); render(true);
        }
        else if (a === 'add') { patch(o.id, function (n) { n.items = n.items || []; n.items.push({ t: '', done: false }); }); render(true); var ins = layer.querySelectorAll('.sd-note[data-nid="' + o.id + '"] input[type=text]'); if (ins.length) ins[ins.length - 1].focus(); }
        else if (a === 'unpin') { patch(o.id, function (n) { n.desk = false; }); render(true); }
        else if (a === 'style') { window.__snOpenPanel = o.id; if (typeof openApp === 'function') openApp('stickynotes'); try { if (typeof renderStickyNotes === 'function') renderStickyNotes(); } catch (er) {  } }
    }
    function onInput(e) {
        var o = noteOf(e.target); if (!o) return;
        if (e.target.tagName === 'TEXTAREA') patch(o.id, function (n) { n.text = e.target.value; });
        else if (e.target.type === 'text') { var i = +e.target.dataset.i; patch(o.id, function (n) { if (n.items && n.items[i]) n.items[i].t = e.target.value; }); }
    }
    function onChange(e) {
        if (e.target.type !== 'checkbox') return;
        var o = noteOf(e.target); if (!o) return; var i = +e.target.dataset.i;
        patch(o.id, function (n) { if (n.items && n.items[i]) n.items[i].done = e.target.checked; }); render(true);
    }
    function onKey(e) {
        if (e.target.type !== 'text') return;
        var o = noteOf(e.target); if (!o) return; var i = +e.target.dataset.i;
        if (e.key === 'Enter') { e.preventDefault(); patch(o.id, function (n) { n.items.splice(i + 1, 0, { t: '', done: false }); }); render(true); var r = layer.querySelectorAll('.sd-note[data-nid="' + o.id + '"] input[type=text]'); if (r[i + 1]) r[i + 1].focus(); }
        else if (e.key === 'Backspace' && e.target.value === '') {
            var n0 = load().find(function (x) { return String(x.id) === o.id; });
            if (n0 && n0.items && n0.items.length > 1) { e.preventDefault(); patch(o.id, function (n) { n.items.splice(i, 1); }); render(true); var r2 = layer.querySelectorAll('.sd-note[data-nid="' + o.id + '"] input[type=text]'); var f = r2[Math.max(0, i - 1)]; if (f) f.focus(); }
        }
    }

    function onDown(e) {
        var o = noteOf(e.target); if (!o) return;
        o.el.style.zIndex = ++zTop;
        var rs = e.target.closest('.sd-rs'), bar = e.target.closest('.sd-bar');
        if (!rs && !(bar && !e.target.closest('.sd-btn'))) return;
        e.preventDefault();
        drag = { id: o.id, el: o.el, mode: rs ? 'rs' : 'mv', sx: e.clientX, sy: e.clientY, l: o.el.offsetLeft, t: o.el.offsetTop, w: o.el.offsetWidth, h: o.el.offsetHeight };
        o.el.classList.add('drag');
        window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    }
    function onMove(e) {
        if (!drag) return;
        var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, s = drag.el.style;
        if (drag.mode === 'mv') { s.left = clamp(drag.l + dx, 0, window.innerWidth - 80) + 'px'; s.top = clamp(drag.t + dy, 0, window.innerHeight - 90) + 'px'; }
        else { s.width = clamp(drag.w + dx, 160, 640) + 'px'; s.height = clamp(drag.h + dy, 120, 720) + 'px'; }
    }
    function onUp() {
        if (!drag) return;
        var d = drag; drag = null; d.el.classList.remove('drag');
        window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
        patch(d.id, function (n) { n.x = d.el.offsetLeft; n.y = d.el.offsetTop; n.w = d.el.offsetWidth; n.h = d.el.offsetHeight; });
    }

    var CSS =
        '#sticky-desk{position:absolute;inset:0;pointer-events:none;z-index:4}' +
        '.sd-note{position:absolute;pointer-events:auto;display:flex;flex-direction:column;box-sizing:border-box;border-radius:8px 8px 12px 12px;overflow:hidden;box-shadow:0 12px 28px rgba(0,0,0,.35),0 2px 5px rgba(0,0,0,.2);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}' +
        '.sd-note.drag{box-shadow:0 18px 40px rgba(0,0,0,.45);cursor:grabbing}' +
        '.sd-bar{display:flex;align-items:center;gap:9px;padding:5px 9px;min-height:26px;box-sizing:border-box;background:rgba(0,0,0,.07);cursor:grab;user-select:none;touch-action:none;font-size:12px}' +
        '.sd-bar .sd-btn,.sd-bar .sd-sp{transition:opacity .15s}' +
        '.sd-btn{cursor:pointer;font-weight:700;opacity:0}' +
        '.sd-note:hover .sd-btn,.sd-note:focus-within .sd-btn,.sd-note.drag .sd-btn{opacity:.6}' +
        '.sd-note .sd-btn:hover{opacity:1}' +
        '.sd-sp{flex:1}' +
        '.sd-body{flex:1;min-height:0;overflow:auto;padding:6px 11px 12px}' +
        '.sd-body textarea{display:block;width:100%;height:100%;box-sizing:border-box;background:transparent;border:0;outline:0;resize:none;color:inherit;font:inherit;line-height:1.4;padding:0}' +
        '.sd-body textarea::placeholder,.sd-body input::placeholder{color:inherit;opacity:.45}' +
        '.sd-row{display:flex;gap:6px;align-items:flex-start;margin-bottom:3px}' +
        '.sd-row input[type=checkbox]{margin-top:4px;accent-color:currentColor}' +
        '.sd-row input[type=text]{flex:1;min-width:0;background:transparent;border:0;outline:0;color:inherit;font:inherit}' +
        '.sd-add{cursor:pointer;font-size:.85em;opacity:.55}.sd-add:hover{opacity:1}' +
        '.sd-rs{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;opacity:0;background:linear-gradient(135deg,transparent 52%,rgba(0,0,0,.4) 52%);touch-action:none;transition:opacity .15s}' +
        '.sd-note:hover .sd-rs{opacity:1}';

    window.StickyDesk = { refresh: function (force) { render(force !== false); }, render: render };

    function boot() {
        render(true);
        var d = document.getElementById('desktop');
        if (d && window.MutationObserver) new MutationObserver(function () { if (getComputedStyle(d).display !== 'none') render(false); }).observe(d, { attributes: true, attributeFilter: ['style', 'class'] });
        document.addEventListener('sticky-notes-changed', function (e) { if (!e.detail || e.detail.source !== 'desk') render(true); });
        window.addEventListener('resize', function () { render(true); });
        window.addEventListener('storage', function () { render(false); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
