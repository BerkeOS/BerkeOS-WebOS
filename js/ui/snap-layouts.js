
        function getSnapPreviewEl() {
            let el = document.getElementById('snap-preview');
            if (!el) {
                el = document.createElement('div');
                el.id = 'snap-preview';
                document.body.appendChild(el);
            }
            return el;
        }

        function getSnapRect(zone) {
            const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
            const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
            const mb = (typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0;
            const L = ins.left, w = window.innerWidth - ins.left - ins.right, h = window.innerHeight - (reserved - 22) - mb;
            const tbT = document.documentElement.classList.contains('as-tb-top');
            const tt = (tbT ? (reserved - 22) : 0) + mb;
            if (typeof zone === 'string' && zone.indexOf('lay:') === 0) {
                const pr = zone.split(':'), lay = SNAP_LAYOUTS.find(l => l.id === pr[1]);
                const c = lay && lay.cells[+pr[2]];
                if (!c) return null;
                return { left: L + c[0] * w, top: tt + c[1] * h, width: c[2] * w, height: c[3] * h };
            }
            switch (zone) {
                case 'left': return { left: L, top: tt, width: w / 2, height: h };
                case 'right': return { left: L + w / 2, top: tt, width: w / 2, height: h };
                case 'maximize': return { left: 10 + L, top: (tbT ? reserved - 10 : 10) + mb, width: w - 20, height: window.innerHeight - reserved - mb };
                case 'tl': return { left: L, top: tt, width: w / 2, height: h / 2 };
                case 'tr': return { left: L + w / 2, top: tt, width: w / 2, height: h / 2 };
                case 'bl': return { left: L, top: tt + h / 2, width: w / 2, height: h / 2 };
                case 'br': return { left: L + w / 2, top: tt + h / 2, width: w / 2, height: h / 2 };
                case 'left-third': return { left: L, top: tt, width: w / 3, height: h };
                case 'right-third': return { left: L + 2 * w / 3, top: tt, width: w / 3, height: h };
            }
            return null;
        }

const SNAP_LAYOUTS = [
    { id: 'half',  cells: [[0, 0, 1/2, 1], [1/2, 0, 1/2, 1]] },
    { id: 't21',   cells: [[0, 0, 2/3, 1], [2/3, 0, 1/3, 1]] },
    { id: 't12',   cells: [[0, 0, 1/3, 1], [1/3, 0, 2/3, 1]] },
    { id: 't3',    cells: [[0, 0, 1/3, 1], [1/3, 0, 1/3, 1], [2/3, 0, 1/3, 1]] },
    { id: 'mix',   cells: [[0, 0, 1/2, 1], [1/2, 0, 1/2, 1/2], [1/2, 1/2, 1/2, 1/2]] },
    { id: 'quad',  cells: [[0, 0, 1/2, 1/2], [1/2, 0, 1/2, 1/2], [0, 1/2, 1/2, 1/2], [1/2, 1/2, 1/2, 1/2]] }
];
const SNAP_LEGACY = { left: 'half:0', right: 'half:1', tl: 'quad:0', tr: 'quad:1', bl: 'quad:2', br: 'quad:3', 'left-third': 't3:0', 'right-third': 't3:2' };

(function () {
    'use strict';

    const css = document.createElement('style');
    css.id = 'snap-layouts-css';
    css.textContent = `
    /* Akrilik önizleme: düz mavi değil, buzlu/yarı saydam cam */
    #snap-preview{position:fixed;z-index:99997;display:none;pointer-events:none;box-sizing:border-box;
        background:linear-gradient(135deg,rgba(255,255,255,.30),rgba(255,255,255,.10));
        -webkit-backdrop-filter:blur(26px) saturate(1.7) brightness(1.12);backdrop-filter:blur(26px) saturate(1.7) brightness(1.12);
        border:1px solid rgba(255,255,255,.45);border-radius:10px;
        box-shadow:0 10px 40px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.5),inset 0 0 0 1px rgba(255,255,255,.06);
        transition:all .15s ease-out}
    #snap-flyout{position:fixed;z-index:99998;left:50%;top:10px;transform:translate(-50%,-16px);opacity:0;pointer-events:none;
        display:flex;gap:10px;padding:10px;border-radius:14px;
        background:rgba(32,34,40,.58);-webkit-backdrop-filter:blur(30px) saturate(1.8);backdrop-filter:blur(30px) saturate(1.8);
        border:1px solid rgba(255,255,255,.16);box-shadow:0 14px 48px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.12);
        transition:opacity .16s ease,transform .2s cubic-bezier(.2,.9,.3,1.2)}
    #snap-flyout.open{opacity:1;transform:translate(-50%,0)}
    #snap-flyout .sf-group{position:relative;width:62px;height:42px}
    #snap-flyout .sf-cell{position:absolute;box-sizing:border-box;border-radius:4px;
        background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);transition:background .1s,border-color .1s,box-shadow .1s}
    #snap-flyout .sf-cell.hot{background:rgba(0,212,255,.75);border-color:rgba(255,255,255,.8);box-shadow:0 0 12px rgba(0,212,255,.55)}
    #snap-assist-back{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.18);animation:sa-in .15s ease-out}
    #snap-assist{position:fixed;z-index:99999;box-sizing:border-box;padding:14px;border-radius:12px;overflow:auto;
        background:rgba(28,30,36,.62);-webkit-backdrop-filter:blur(30px) saturate(1.7);backdrop-filter:blur(30px) saturate(1.7);
        border:1px solid rgba(255,255,255,.2);box-shadow:0 12px 44px rgba(0,0,0,.4);color:#fff;font-family:inherit;animation:sa-in .18s ease-out}
    #snap-assist .sa-title{font-size:13px;opacity:.8;margin:0 0 10px;text-align:center}
    #snap-assist .sa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:10px}
    #snap-assist .sa-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:14px 8px;border-radius:10px;cursor:pointer;
        background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);transition:background .12s,transform .12s,border-color .12s}
    #snap-assist .sa-card:hover{background:rgba(0,212,255,.28);border-color:rgba(0,212,255,.7);transform:translateY(-2px)}
    #snap-assist .sa-ico{font-size:30px;line-height:1;display:flex;align-items:center;justify-content:center;height:34px}
    #snap-assist .sa-name{font-size:12px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    @keyframes sa-in{from{opacity:0}to{opacity:1}}
    `;
    document.head.appendChild(css);

    const tbTop = () => document.documentElement.classList.contains('as-tb-top');
    const topOffset = () => {
        const mb = (typeof getMenubarHeight === 'function') ? getMenubarHeight() : 0;
        if (!tbTop()) return mb;
        const r = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
        return r - 22 + mb;
    };
    function cellKey(zone) {
        if (!zone) return null;
        if (SNAP_LEGACY[zone]) return SNAP_LEGACY[zone];
        if (zone.indexOf('lay:') === 0) return zone.slice(4);
        return null;
    }

    let flyout = null, open = false, hotZone = null;
    function buildFlyout() {
        flyout = document.createElement('div');
        flyout.id = 'snap-flyout';
        SNAP_LAYOUTS.forEach(l => {
            const g = document.createElement('div');
            g.className = 'sf-group';
            l.cells.forEach((c, i) => {
                const d = document.createElement('div');
                d.className = 'sf-cell';
                d.dataset.zone = 'lay:' + l.id + ':' + i;
                const gap = 2;
                d.style.cssText = `left:calc(${c[0] * 100}% + ${gap}px);top:calc(${c[1] * 100}% + ${gap}px);width:calc(${c[2] * 100}% - ${gap * 2}px);height:calc(${c[3] * 100}% - ${gap * 2}px)`;
                g.appendChild(d);
            });
            flyout.appendChild(g);
        });
        document.body.appendChild(flyout);
    }
    function setHot(zone) {
        if (zone === hotZone) return;
        hotZone = zone;
        flyout.querySelectorAll('.sf-cell').forEach(c => c.classList.toggle('hot', c.dataset.zone === zone));
    }
    function hide() {
        if (!flyout || !open) return;
        open = false; setHot(null);
        flyout.classList.remove('open');
    }

    function track(p) {
        if (!flyout) buildFlyout();
        const tt = topOffset();
        if (!open && p.y <= tt + 30) {
            open = true;
            flyout.style.top = (tt + 10) + 'px';
            flyout.classList.add('open');
        } else if (open && p.y > tt + 200) {
            hide();
        }
        if (!open) return null;
        let found = null;
        const cells = flyout.querySelectorAll('.sf-cell');
        for (const c of cells) {
            const r = c.getBoundingClientRect();
            if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) { found = c.dataset.zone; break; }
        }
        setHot(found);
        return found;
    }

    function placeWindow(w, zone) {
        if (w.classList.contains('minimized')) {
            w.classList.remove('minimized');
            w.style.display = 'flex';
            const tb = document.querySelector(`.taskbar-app[data-app="${w.dataset.app}"]`);
            if (tb) tb.classList.add('active');
        }
        if (w.dataset.maximized === 'true' && typeof maximizeWindow === 'function') maximizeWindow(w);
        if (!isWindowSnapped(w)) {
            const wr = w.getBoundingClientRect();
            w.dataset.snapPrevW = wr.width;
            w.dataset.snapPrevH = wr.height;
        }
        const r = getSnapRect(zone);
        if (!r) return;
        w.style.transition = 'all 0.35s cubic-bezier(0.34, 1.3, 0.64, 1)';
        w.dataset.snapZone = zone;
        w.style.left = r.left + 'px'; w.style.top = r.top + 'px';
        w.style.width = r.width + 'px'; w.style.height = r.height + 'px';
        if (typeof bringToFront === 'function') bringToFront(w);
        setTimeout(() => { w.style.transition = 'none'; }, 400);
        if (typeof updateDock === 'function') { try { updateDock(); } catch (e) {} }
    }

    let assistEls = [];
    function closeAssist() {
        assistEls.forEach(e => e.remove());
        assistEls = [];
        document.removeEventListener('keydown', onAssistKey, true);
    }
    function onAssistKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeAssist(); } }

    function otherWindows(except) {
        return Array.from(document.querySelectorAll('#window-container .window')).filter(w => {
            if (w === except) return false;
            if (w.style.display === 'none' && !w.classList.contains('minimized')) return false;
            if (w._vdWasVisible === false) return false;
            if (typeof VirtualDesktops !== 'undefined') {
                const owner = VirtualDesktops.ownerOf(w.dataset.app);
                if (owner !== null && owner !== VirtualDesktops.activeId) return false;
            }
            return true;
        });
    }

    function assist(win, zone) {
        closeAssist();
        const key = cellKey(zone);
        if (!key) return;
        const [lid, idxS] = key.split(':');
        const lay = SNAP_LAYOUTS.find(l => l.id === lid);
        if (!lay) return;
        let cands = otherWindows(win);
        const taken = new Set([+idxS]);
        cands = cands.filter(w => {
            const k = cellKey(w.dataset.snapZone || '');
            if (k && k.split(':')[0] === lid && isWindowSnapped(w)) { taken.add(+k.split(':')[1]); return false; }
            return true;
        });
        const remaining = lay.cells.map((_, i) => i).filter(i => !taken.has(i));
        if (!cands.length || !remaining.length) return;

        const step = () => {
            closeAssist();
            if (!cands.length || !remaining.length) return;
            const idx = remaining.shift();
            const cellZone = 'lay:' + lid + ':' + idx;
            const r = getSnapRect(cellZone);
            const back = document.createElement('div');
            back.id = 'snap-assist-back';
            back.addEventListener('mousedown', closeAssist);
            const box = document.createElement('div');
            box.id = 'snap-assist';
            const m = 8;
            box.style.cssText = `left:${r.left + m}px;top:${r.top + m}px;width:${r.width - m * 2}px;max-height:${r.height - m * 2}px`;
            const title = document.createElement('div');
            title.className = 'sa-title';
            title.textContent = (typeof t === 'function') ? t('windows.snap_assist', 'Bu alana yerleştirmek için bir pencere seç') : 'Bu alana yerleştirmek için bir pencere seç';
            const grid = document.createElement('div');
            grid.className = 'sa-grid';
            cands.forEach(w => {
                const appId = w.dataset.app;
                const app = (typeof BerkeDW !== 'undefined' && BerkeDW.apps) ? BerkeDW.apps.find(a => a.id === appId) : null;
                const nameEl = w.querySelector('.win-title-text');
                const name = (nameEl && nameEl.textContent) || (app && app.name) || appId;
                const card = document.createElement('div');
                card.className = 'sa-card';
                const ico = document.createElement('div');
                ico.className = 'sa-ico';
                const srcIco = w.querySelector('.win-icon');
                if (srcIco) ico.innerHTML = srcIco.innerHTML;
                else ico.textContent = (app && app.icon) || '📱';
                const ico2 = ico.querySelector('img,svg');
                if (ico2) { ico2.style.width = '32px'; ico2.style.height = '32px'; }
                const nm = document.createElement('div');
                nm.className = 'sa-name';
                nm.textContent = name;
                card.append(ico, nm);
                card.addEventListener('click', () => {
                    cands = cands.filter(x => x !== w);
                    placeWindow(w, cellZone);
                    setTimeout(step, 120);
                });
                grid.appendChild(card);
            });
            box.append(title, grid);
            document.body.append(back, box);
            assistEls = [back, box];
            document.addEventListener('keydown', onAssistKey, true);
        };
        step();
    }

    window.SnapLayouts = { track, hide, assist, closeAssist, placeWindow, isOpen: () => open };
})();
