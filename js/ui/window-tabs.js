(function () {
    'use strict';
    const KEY = 'berkeos_window_tabs';
    const DWELL = 400;
    const BLOCKED = ['explorer', 'settings'];
    const isBlocked = (id) => BLOCKED.includes(id);
    function warnBlocked() {
        const msg = tl('l.window_tabs.file_explorer_and_settings_do_not_suppor');
        try { if (window.LiteUI && LiteUI.notify) LiteUI.notify('🗂️', msg, '🗂️', true); } catch (e) {  }
    }
    const GEO_DATA = ['maximized', 'prevWidth', 'prevHeight', 'prevLeft', 'prevTop', 'snapZone', 'snapPrevW', 'snapPrevH'];

    let groups = [];
    let seq = 1;
    let busy = false;
    let saved = [];
    let restoring = true;

    const origBTF = window.bringToFront;
    const origMin = window.minimizeWindow;
    const origClose = window.closeWindow;

    const $win = (id) => document.querySelector('#window-container .window[data-app="' + id + '"]');
    const groupOf = (id) => groups.find(g => g.members.includes(id)) || null;
    const owner = (id) => (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.ownerOf(id) : 0;

    function persist() {
        try {
            const cur = groups.map(g => ({ members: g.members.slice(), active: g.active }));
            const pending = restoring ? saved.filter(s => !s.members.some(id => groupOf(id))) : [];
            const all = cur.concat(pending);
            if (all.length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY);
        } catch (e) {}
    }

    function syncGeometry(from, to) {
        if (!from || !to || from === to) return;
        const tr = to.style.transition;
        to.style.transition = 'none';
        ['left', 'top', 'width', 'height'].forEach(k => { to.style[k] = from.style[k]; });
        GEO_DATA.forEach(k => { if (from.dataset[k] !== undefined) to.dataset[k] = from.dataset[k]; else delete to.dataset[k]; });
        to.style.transform = 'none';
        const b = to.querySelector('.btn-maximize');
        if (b) b.textContent = to.dataset.maximized === 'true' ? '⧉' : '□';
        void to.offsetWidth;
        to.style.transition = tr;
    }

    function tabName(w, id) { const n = w && w.querySelector('.win-title-text'); return (n && n.textContent.trim()) || id; }

    function renderStrips(g) {
        g.members.forEach(id => {
            const w = $win(id); if (!w) return;
            const header = w.querySelector('.window-header'); if (!header) return;
            let strip = header.querySelector('.wt-strip');
            if (!strip) {
                strip = document.createElement('div');
                strip.className = 'wt-strip';
                const title = header.querySelector('.window-title');
                if (title && title.nextSibling) header.insertBefore(strip, title.nextSibling); else header.insertBefore(strip, header.firstChild);
                wireStrip(strip);
            }
            strip.textContent = '';
            g.members.forEach(mid => {
                const mw = $win(mid);
                const tab = document.createElement('div');
                tab.className = 'wt-tab' + (mid === g.active ? ' active' : '');
                tab.dataset.app = mid;
                tab.title = tabName(mw, mid);
                const ic = document.createElement('span'); ic.className = 'wt-ic';
                const src = mw && mw.querySelector('.win-icon');
                if (src) ic.appendChild(src.cloneNode(true));
                const tx = document.createElement('span'); tx.className = 'wt-tx'; tx.textContent = tabName(mw, mid);
                const x = document.createElement('button'); x.className = 'wt-x'; x.type = 'button'; x.textContent = '✕';
                x.title = tl('l.window_tabs.close_tab');
                tab.append(ic, tx, x);
                strip.appendChild(tab);
            });
            const gap = document.createElement('div'); gap.className = 'wt-gap'; strip.appendChild(gap);
            w.classList.add('wt-grouped');
        });
    }

    function wireStrip(strip) {
        strip.addEventListener('click', (e) => {
            const tab = e.target.closest('.wt-tab'); if (!tab) return;
            const id = tab.dataset.app;
            if (e.target.closest('.wt-x')) { e.stopPropagation(); const w = $win(id); if (w) window.closeWindow(w); return; }
            activate(id);
        });
        strip.addEventListener('dblclick', (e) => {
            const tab = e.target.closest('.wt-tab'); if (!tab || e.target.closest('.wt-x')) return;
            const w = $win(tab.dataset.app); if (!w) return;
            const r = w.getBoundingClientRect();
            detach(tab.dataset.app, r.left + 80, r.top + 60, false);
        });
        strip.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            const tab = e.target.closest('.wt-tab'); if (!tab) return;
            e.stopPropagation();
            if (e.target.closest('.wt-x')) return;
            const id = tab.dataset.app, sx = e.clientX, sy = e.clientY;
            const mv = (ev) => {
                if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
                end(); detach(id, ev.clientX, ev.clientY, true);
            };
            const end = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', end, true); };
            document.addEventListener('mousemove', mv, true);
            document.addEventListener('mouseup', end, true);
        });
    }

    function activate(appId, fromWin, focus) {
        const g = groupOf(appId), to = $win(appId);
        if (!g || !to) return;
        const from = fromWin || $win(g.active);
        if (from && from !== to) { syncGeometry(from, to); from.style.transform = 'none'; }
        g.active = appId;
        g.members.forEach(id => {
            const w = $win(id); if (!w) return;
            w.classList.add('wt-grouped');
            w.classList.toggle('wt-hidden', id !== appId);
        });
        to.classList.remove('minimized', 'closing');
        to.classList.add('active');
        if (to.style.display === 'none' && owner(appId) === VirtualDesktops.activeId) to.style.display = 'flex';
        busy = true;
        try { if (focus !== false && origBTF) origBTF(to); } finally { busy = false; }
        renderStrips(g);
        const tb = document.querySelector('.taskbar-app[data-app="' + appId + '"]'); if (tb) tb.classList.add('active');
        if (typeof updateDock === 'function') updateDock();
        persist();
    }

    function dissolve(g) {
        g.members.forEach(id => {
            const w = $win(id); if (!w) return;
            w.classList.remove('wt-grouped', 'wt-hidden', 'wt-drop-target', 'wt-armed');
            const s = w.querySelector('.wt-strip'); if (s) s.remove();
        });
        const i = groups.indexOf(g); if (i >= 0) groups.splice(i, 1);
        persist();
    }

    function stripOne(w) {
        w.classList.remove('wt-grouped', 'wt-hidden', 'wt-drop-target', 'wt-armed');
        const s = w.querySelector('.wt-strip'); if (s) s.remove();
    }

    function removeMember(appId, w) {
        const g = groupOf(appId); if (!g) return null;
        const idx = g.members.indexOf(appId);
        const wasActive = g.active === appId;
        g.members.splice(idx, 1);
        if (g.members.length) {
            if (wasActive) activate(g.members[Math.min(idx, g.members.length - 1)], w);
        }
        if (g.members.length < 2) dissolve(g); else { renderStrips(g); persist(); }
        return g;
    }

    function detach(appId, px, py, startDrag) {
        const g = groupOf(appId), w = $win(appId);
        if (!g || !w) return;
        const act = $win(g.active);
        if (act && act !== w) syncGeometry(act, w);
        w.classList.remove('wt-hidden');
        removeMember(appId, w);
        stripOne(w);
        if (w.dataset.maximized === 'true' && typeof maximizeWindow === 'function') maximizeWindow(w);
        w.style.transition = 'none';
        w.style.transform = 'none';
        const ww = w.offsetWidth || 600;
        w.style.left = Math.max(0, Math.min(px - ww * 0.3, window.innerWidth - ww)) + 'px';
        w.style.top = Math.max(0, Math.min(py - 18, window.innerHeight - 120)) + 'px';
        w.classList.add('active');
        if (origBTF) origBTF(w);
        if (typeof updateDock === 'function') updateDock();
        if (startDrag) {
            const hd = w.querySelector('.window-header');
            if (hd) hd.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: px, clientY: py, button: 0, view: window }));
        }
    }

    function merge(targetId, srcId) {
        const tw = $win(targetId), sw = $win(srcId);
        if (!tw || !sw || targetId === srcId) return false;
        if (owner(targetId) !== owner(srcId)) return false;
        const gS0 = groupOf(srcId);
        if (isBlocked(targetId) || isBlocked(srcId) || (gS0 && gS0.members.some(isBlocked))) { warnBlocked(); return false; }
        let gT = groupOf(targetId); const gS = groupOf(srcId);
        if (gT && gT === gS) return false;
        if (!gT) { gT = { id: 'g' + (seq++), members: [targetId], active: targetId }; groups.push(gT); }
        const incoming = gS ? gS.members.slice() : [srcId];
        const incActive = gS ? gS.active : srcId;
        if (gS) groups.splice(groups.indexOf(gS), 1);
        incoming.forEach(id => { if (!gT.members.includes(id)) gT.members.push(id); });
        activate(incActive, tw);
        return true;
    }

    function ungroupApp(appId) { const g = groupOf(appId); if (g) dissolve(g); }

    function cycle(dir) {
        const top = document.querySelector('#window-container .window.focused:not(.wt-hidden)');
        if (!top) return false;
        const g = groupOf(top.dataset.app); if (!g) return false;
        const i = g.members.indexOf(g.active);
        activate(g.members[(i + dir + g.members.length) % g.members.length]);
        return true;
    }

    window.bringToFront = function (win) {
        if (!busy && win && win.classList && win.classList.contains('wt-hidden')) { activate(win.dataset.app); return; }
        return origBTF.apply(this, arguments);
    };
    window.minimizeWindow = function (win) {
        if (win && win.classList && win.classList.contains('wt-hidden')) { activate(win.dataset.app); return; }
        return origMin.apply(this, arguments);
    };
    window.closeWindow = function (win) {
        try { if (win && win.dataset && groupOf(win.dataset.app)) removeMember(win.dataset.app, win); } catch (e) {}
        return origClose.apply(this, arguments);
    };

    function gc() {
        groups.slice().forEach(g => {
            g.members = g.members.filter(id => $win(id));
            if (g.members.length < 2) { dissolve(g); return; }
            if (!$win(g.active)) activate(g.members[0], null); else renderStrips(g);
        });
    }

    let drag = null;
    function findTarget(x, y, dragWin) {
        const list = document.elementsFromPoint(x, y);
        for (const el of list) {
            const hd = el.closest && el.closest('.window-header'); if (!hd) continue;
            const w = hd.closest('.window');
            if (!w || w === dragWin || w.classList.contains('wt-hidden') || w.classList.contains('minimized')) continue;
            if (owner(w.dataset.app) !== owner(dragWin.dataset.app)) continue;
            if (isBlocked(w.dataset.app) || isBlocked(dragWin.dataset.app)) { w.__wtBlocked = true; } else { w.__wtBlocked = false; }
            return w;
        }
        return null;
    }
    function clearMark(w) { if (w) w.classList.remove('wt-drop-target', 'wt-armed'); }

    document.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || !e.target.closest) { drag = null; return; }
        const h = e.target.closest('.window-header');
        if (!h || e.target.closest('.window-controls') || e.target.closest('.wt-tab')) { drag = null; return; }
        const win = h.closest('.window'); if (!win) { drag = null; return; }
        drag = { win, sx: e.clientX, sy: e.clientY, moved: false, target: null, armed: false, timer: 0 };
    }, true);
    document.addEventListener('mousemove', (e) => {
        if (!drag) return;
        if (!drag.moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return; drag.moved = true; }
        const t = findTarget(e.clientX, e.clientY, drag.win);
        if (t === drag.target) return;
        clearMark(drag.target); clearTimeout(drag.timer);
        drag.target = t; drag.armed = false;
        if (t) {
            if (t.__wtBlocked) {
                t.setAttribute('data-wt-label', tl('l.window_tabs.not_supported_for_this_app'));
                t.classList.add('wt-drop-target');
                return;
            }
            t.setAttribute('data-wt-label', tl('l.window_tabs.add_as_tab'));
            t.classList.add('wt-drop-target');
            drag.timer = setTimeout(() => { if (drag && drag.target === t) { drag.armed = true; t.classList.add('wt-armed'); } }, DWELL);
        }
    }, true);
    document.addEventListener('mouseup', () => {
        const d = drag; drag = null;
        if (!d) return;
        clearTimeout(d.timer);
        const t = d.target; clearMark(t);
        if (d.moved && t && t.__wtBlocked) { warnBlocked(); return; }
        if (d.moved && t && d.armed) {
            const tid = t.dataset.app, sid = d.win.dataset.app;
            setTimeout(() => merge(tid, sid), 0);
        }
    }, true);

    function menuItems(win) {
        const id = win.dataset.app, items = [];
        if (isBlocked(id)) return items;
        const g = groupOf(id);
        if (g) {
            items.push({ label: '⇱ ' + tl('l.window_tabs.detach_tab'), run: () => { const r = win.getBoundingClientRect(); detach(id, r.left + 90, r.top + 60, false); } });
            items.push({ label: '✂ ' + tl('l.window_tabs.ungroup_all'), run: () => ungroupApp(id) });
        }
        const others = Array.from(document.querySelectorAll('#window-container .window')).filter(w => w !== win && !w.classList.contains('wt-hidden') && owner(w.dataset.app) === owner(id) && !isBlocked(w.dataset.app) && (!g || !g.members.includes(w.dataset.app)));
        others.slice(0, 8).forEach(w => {
            items.push({ label: '🗂 ' + tl('l.window_tabs.add_as_tab_to') + tabName(w, w.dataset.app), run: () => merge(w.dataset.app, id) });
        });
        if (items.length) items.push('-');
        return items;
    }
    function hookMenu() {
        if (typeof AIContextMenu === 'undefined' || AIContextMenu.__wtHooked) return !!(typeof AIContextMenu !== 'undefined');
        const orig = AIContextMenu.windowItems;
        AIContextMenu.windowItems = function (win) {
            const items = orig.call(this, win);
            let extra = []; try { extra = menuItems(win); } catch (e) {}
            if (extra.length) items.splice(3, 0, ...extra);
            return items;
        };
        AIContextMenu.__wtHooked = true;
        return true;
    }

    function hookShortcuts() {
        if (typeof ShortcutManager === 'undefined' || ShortcutManager.ACTIONS.tabnext) return !!(typeof ShortcutManager !== 'undefined');
        ShortcutManager.ACTIONS.tabnext = { label: () => tl('l.window_tabs.next_tab'), def: 'Alt+PageDown', fn: () => cycle(1) };
        ShortcutManager.ACTIONS.tabprev = { label: () => tl('l.window_tabs.previous_tab'), def: 'Alt+PageUp', fn: () => cycle(-1) };
        return true;
    }

    function loadSaved() {
        try {
            const a = JSON.parse(localStorage.getItem(KEY) || '[]');
            if (Array.isArray(a)) saved = a.filter(g => g && Array.isArray(g.members)).map(g => ({ members: g.members.filter(x => typeof x === 'string'), active: String(g.active || '') })).filter(g => g.members.length > 1);
        } catch (e) { saved = []; }
    }
    function tryRestore() {
        saved.forEach(s => {
            if (s.members.some(id => groupOf(id))) return;
            const present = s.members.filter(id => !isBlocked(id) && $win(id) && owner(id) === owner(s.members[0]));
            if (present.length < 2) return;
            const g = { id: 'g' + (seq++), members: present, active: present.includes(s.active) ? s.active : present[0] };
            groups.push(g);
            activate(g.active, $win(g.active), false);
            s.done = true;
        });
        saved = saved.filter(s => !s.done);
    }

    function init() {
        loadSaved();
        const host = document.getElementById('window-container');
        if (host) new MutationObserver((ms) => {
            if (ms.some(m => Array.from(m.removedNodes).some(n => n.classList && n.classList.contains('window')))) gc();
        }).observe(host, { childList: true });
        let tries = 0;
        const iv = setInterval(() => {
            tries++;
            hookMenu(); hookShortcuts();
            if (saved.length) tryRestore();
            if (!saved.length || tries > 25) { restoring = false; if (tries > 25) saved = []; persist(); if (tries > 25 || !saved.length) clearInterval(iv); }
        }, 1500);
        setInterval(() => { if (!document.hidden && groups.length) groups.forEach(renderStrips); }, 2500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.WindowTabs = {
        group: (a, b) => merge(a, b), ungroup: ungroupApp, cycle,
        groupOf: (id) => { const g = groupOf(id); return g ? { members: g.members.slice(), active: g.active } : null; },
        groups: () => groups.map(g => ({ members: g.members.slice(), active: g.active })),
        activate: (id) => activate(id), detach: (id, x, y) => detach(id, x || 200, y || 120, false)
    };
})();
