
(function () {
    'use strict';
    const ID = 'explorer-drop-target';
    const st = document.createElement('style');
    st.textContent = `
    .exm-rect { position: fixed; z-index: 100000; pointer-events: none; box-sizing: border-box;
        border: 1px solid rgba(74,155,255,.95); background: rgba(74,155,255,.2); border-radius: 2px; }
    .exm-live { background: rgba(59,140,255,.28) !important; outline: 1px solid rgba(74,155,255,.55); }
    body.exm-dragging, body.exm-dragging * { user-select: none !important; -webkit-user-select: none !important; }
    `;
    document.head.appendChild(st);

    let drag = null;

    function items(box) { return Array.from(box.querySelectorAll('[data-explorer-name]')); }

    function boxPoint(box, cx, cy) {
        const r = box.getBoundingClientRect();
        return { x: cx - r.left + box.scrollLeft, y: cy - r.top + box.scrollTop };
    }

    function update(e) {
        const d = drag; if (!d) return;
        d.cx = e.clientX; d.cy = e.clientY;
        const box = d.box, br = box.getBoundingClientRect();
        const p = boxPoint(box, d.cx, d.cy);
        const x1 = Math.min(d.sx, p.x), x2 = Math.max(d.sx, p.x), y1 = Math.min(d.sy, p.y), y2 = Math.max(d.sy, p.y);
        const vx1 = Math.max(br.left, x1 - box.scrollLeft + br.left), vx2 = Math.min(br.right, x2 - box.scrollLeft + br.left);
        const vy1 = Math.max(br.top, y1 - box.scrollTop + br.top), vy2 = Math.min(br.bottom, y2 - box.scrollTop + br.top);
        d.rectEl.style.cssText = `left:${vx1}px;top:${vy1}px;width:${Math.max(0, vx2 - vx1)}px;height:${Math.max(0, vy2 - vy1)}px;`;
        const sel = new Set(d.base);
        items(box).forEach(el => {
            const r = el.getBoundingClientRect();
            const l = r.left - br.left + box.scrollLeft, t = r.top - br.top + box.scrollTop;
            const hit = !(l + r.width < x1 || l > x2 || t + r.height < y1 || t > y2);
            el.classList.toggle('exm-live', hit);
            if (hit) sel.add(el.getAttribute('data-explorer-name'));
        });
        d.sel = sel;
    }

    function autoscroll() {
        const d = drag; if (!d) return;
        const br = d.box.getBoundingClientRect(), edge = 36;
        let dy = 0;
        if (d.cy < br.top + edge) dy = -Math.ceil((br.top + edge - d.cy) / 3);
        else if (d.cy > br.bottom - edge) dy = Math.ceil((d.cy - (br.bottom - edge)) / 3);
        if (dy) { d.box.scrollTop += dy; update({ clientX: d.cx, clientY: d.cy }); }
        d.raf = requestAnimationFrame(autoscroll);
    }

    function finish(cancel) {
        const d = drag; if (!d) return;
        drag = null;
        cancelAnimationFrame(d.raf);
        document.body.classList.remove('exm-dragging');
        if (d.rectEl) d.rectEl.remove();
        d.box.querySelectorAll('.exm-live').forEach(el => el.classList.remove('exm-live'));
        if (cancel || typeof ExplorerSelection === 'undefined') return;
        const scroll = d.box.scrollTop;
        if (d.moved) {
            ExplorerSelection.names = d.sel || new Set(d.base);
            const arr = Array.from(ExplorerSelection.names);
            ExplorerSelection.anchor = arr.length ? arr[arr.length - 1] : null;
        } else if (!d.additive) {
            ExplorerSelection.clear();
            if (!d.hadSel) return;
        } else return;
        d.blockClick = true;
        try { if (typeof window.renderExplorer === 'function') window.renderExplorer(); } catch (e) { console.error(e); }
        const nb = document.getElementById(ID); if (nb) nb.scrollTop = scroll;
    }

    document.addEventListener('mousedown', function (e) {
        if (e.button !== 0 || !e.target.closest) return;
        const box = e.target.closest('#' + ID);
        if (!box || typeof ExplorerSelection === 'undefined') return;
        if (e.target.closest('[data-explorer-name], button, a, input, select, textarea, label, [onclick]')) return;
        if (!box.closest('.window[data-app="explorer"]')) return;
        if (box.classList.contains('is-home')) return;
        try { if (typeof VirtualFS !== 'undefined' && !VirtualFS.currentPath.length && !(typeof ExplorerRealState !== 'undefined' && ExplorerRealState.active)) return; } catch (err) {  }
        if (!box.querySelector('[data-explorer-name]')) return;
        const br = box.getBoundingClientRect();
        if (e.clientX > br.left + box.clientWidth || e.clientY > br.top + box.clientHeight) return;
        ExplorerSelection.sync();
        const additive = e.ctrlKey || e.metaKey || e.shiftKey;
        const p = boxPoint(box, e.clientX, e.clientY);
        drag = {
            box, sx: p.x, sy: p.y, cx: e.clientX, cy: e.clientY, startX: e.clientX, startY: e.clientY,
            moved: false, additive, hadSel: ExplorerSelection.names.size > 0,
            base: additive ? new Set(ExplorerSelection.names) : new Set(), sel: null, rectEl: null, raf: 0
        };
        e.preventDefault();
    }, true);

    document.addEventListener('mousemove', function (e) {
        if (!drag) return;
        if (!(e.buttons & 1)) { finish(true); return; }
        if (!drag.moved) {
            if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
            drag.moved = true;
            drag.rectEl = document.createElement('div');
            drag.rectEl.className = 'exm-rect';
            document.body.appendChild(drag.rectEl);
            document.body.classList.add('exm-dragging');
            drag.raf = requestAnimationFrame(autoscroll);
        }
        update(e);
    }, true);

    document.addEventListener('mouseup', function (e) { if (e.button === 0) finish(false); }, true);
    window.addEventListener('blur', function () { finish(true); });
    document.addEventListener('keydown', function (e) { if (drag && e.key === 'Escape') finish(true); }, true);
})();
