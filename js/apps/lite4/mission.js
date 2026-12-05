const MissionControl = {
    el: null, q: '',
    toggle: function () { this.el ? this.close() : this.open(); },
    close: function () { if (this.el) { document.removeEventListener('keydown', this._kd, true); this.el.remove(); this.el = null; this.q = ''; } },
    name: function (appId) { try { const a = BerkeDW.apps.find(x => x.id === appId); return a ? a.name : appId; } catch (e) { return appId; } },
    icon: function (appId) { try { const a = BerkeDW.apps.find(x => x.id === appId); return a ? a.icon : '📱'; } catch (e) { return '📱'; } },

    open: function () {
        const ov = this.el = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147482000;background:rgba(10,12,20,.82);backdrop-filter:blur(14px);color:#fff;font:14px system-ui,sans-serif;display:flex;flex-direction:column;padding:18px 24px;gap:14px;overflow:auto;animation:l4mc .18s ease-out';
        if (!document.getElementById('l4-mc-kf')) { const s = document.createElement('style'); s.id = 'l4-mc-kf'; s.textContent = '@keyframes l4mc{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}.l4-mc-tile{transition:transform .15s}.l4-mc-tile:hover{transform:scale(1.03)}'; document.head.appendChild(s); }
        document.body.appendChild(ov);
        this._kd = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); } };
        document.addEventListener('keydown', this._kd, true);
        ov.addEventListener('mousedown', e => { if (e.target === ov) this.close(); });
        this.draw();
    },
    draw: function () {
        const ov = this.el; if (!ov) return;
        const VD = VirtualDesktops, wins = [...document.querySelectorAll('#window-container .window')];
        const by = {}; wins.forEach(w => { const o = VD.ownerOf(w.dataset.app); (by[o] = by[o] || []).push(w); });
        ov.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input class="mc-q" placeholder="🔎 ${tl('l.mission.filter_windows')}" value="${LiteUI.esc(this.q)}" style="padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);color:#fff;width:230px">
            <span style="flex:1"></span><span style="opacity:.6;font-size:12px">F3 · Esc</span></div>
            <div class="mc-desks" style="display:flex;gap:10px;flex-wrap:wrap"></div><div class="mc-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;align-content:start"></div>`;
        const qi = ov.querySelector('.mc-q');
        qi.oninput = () => { this.q = qi.value.toLowerCase(); this.draw(); ov.querySelector('.mc-q').focus(); const v = ov.querySelector('.mc-q'); v.setSelectionRange(v.value.length, v.value.length); };
        setTimeout(() => qi.focus(), 30);

        const desks = ov.querySelector('.mc-desks');
        VD.desktops.forEach(d => {
            const n = (by[d.id] || []).length, on = d.id === VD.activeId;
            const c = document.createElement('div');
            c.style.cssText = 'padding:8px 14px;border-radius:10px;cursor:pointer;background:' + (on ? 'var(--accent-color,#00D4FF)' : 'rgba(255,255,255,.1)') + ';color:' + (on ? '#000' : '#fff');
            c.textContent = '🖥️ ' + d.name + ' · ' + n; c.dataset.id = d.id;
            c.onclick = () => { VD.switchTo(d.id); this.draw(); };
            c.ondragover = e => { e.preventDefault(); c.style.outline = '2px dashed #fff'; };
            c.ondragleave = () => { c.style.outline = ''; };
            c.ondrop = e => { e.preventDefault(); const app = e.dataTransfer.getData('text/plain'); if (app) { VD.moveApp(app, d.id); this.draw(); } };
            desks.appendChild(c);
        });
        const add = document.createElement('div'); add.textContent = '＋'; add.style.cssText = 'padding:8px 14px;border-radius:10px;cursor:pointer;background:rgba(255,255,255,.1)'; add.onclick = () => { VD.add(); this.draw(); }; desks.appendChild(add);

        const grid = ov.querySelector('.mc-grid');
        let shown = 0;
        VD.desktops.forEach(d => {
            (by[d.id] || []).forEach(w => {
                const app = w.dataset.app, title = (w.querySelector('.win-title-text') || {}).textContent || this.name(app);
                if (this.q && !(title + ' ' + app).toLowerCase().includes(this.q)) return;
                shown++;
                const t = document.createElement('div'); t.className = 'l4-mc-tile'; t.draggable = true;
                t.style.cssText = 'background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px';
                t.ondragstart = e => e.dataTransfer.setData('text/plain', app);
                const min = w.classList.contains('minimized') || w.style.display === 'none';
                t.innerHTML = `<div style="display:flex;align-items:center;gap:6px"><span>${this.icon(app)}</span><b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${LiteUI.esc(title)}</b><span style="opacity:.6;font-size:11px">${min ? '─' : ''}${d.id !== VD.activeId ? ' 🖥️' + LiteUI.esc(d.name) : ''}</span><button class="mc-x" title="${tl('l.airdrop.close')}" style="border:0;border-radius:6px;background:rgba(255,80,80,.35);color:#fff;cursor:pointer">✕</button></div>
                    <div class="mc-pv" style="height:150px;border-radius:8px;overflow:hidden;background:#0b0d14;position:relative;display:flex;align-items:center;justify-content:center"></div>`;
                const pv = t.querySelector('.mc-pv');
                if (!min && d.id === VD.activeId && w.offsetWidth > 0) {
                    try {
                        const cl = w.cloneNode(true); cl.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); cl.querySelectorAll('.resize-handle,.l4-pin').forEach(x => x.remove());
                        const W = w.offsetWidth, H = w.offsetHeight, sc = Math.min(230 / W, 150 / H);
                        cl.style.cssText = `position:absolute;left:50%;top:50%;margin:0;width:${W}px;height:${H}px;transform:translate(-50%,-50%) scale(${sc});pointer-events:none;opacity:1;animation:none;display:flex`;
                        pv.appendChild(cl);
                    } catch (e) { pv.textContent = this.icon(app); }
                } else { pv.innerHTML = `<span style="font-size:44px;opacity:.7">${this.icon(app)}</span>`; }
                t.onclick = (e) => {
                    if (e.target.closest('.mc-x')) return;
                    if (d.id !== VD.activeId) VD.switchTo(d.id);
                    this.close(); openApp(app);
                };
                t.querySelector('.mc-x').onclick = (e) => { e.stopPropagation(); closeWindow(w); setTimeout(() => this.draw(), 350); };
                grid.appendChild(t);
            });
        });
        if (!shown) grid.innerHTML = `<div style="opacity:.6;grid-column:1/-1;text-align:center;padding:40px">${tl('l.mission.no_open_windows')}</div>`;
    }
};
window.MissionControl = MissionControl;
