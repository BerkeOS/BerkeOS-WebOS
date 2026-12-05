const SmartFolders = {
    host: null, cur: null, KEY: 'smart_folders',
    presets: function () {
        return [
            { id: 'sf_recent', icon: '🕒', name: tl('l.smartfolders.changed_in_last_7_days'), days: 7 },
            { id: 'sf_img', icon: '🖼️', name: tl('l.smartfolders.images'), ext: 'png,jpg,jpeg,webp,gif,svg' },
            { id: 'sf_doc', icon: '📄', name: tl('l.smartfolders.documents'), ext: 'txt,md,docx,pdf,doc' },
            { id: 'sf_big', icon: '🐘', name: tl('l.smartfolders.large_files_500_kb'), minKB: 500 },
            { id: 'sf_code', icon: '💻', name: tl('l.smartfolders.code_files'), ext: 'js,ts,py,html,css,json,cpp,java' }
        ];
    },
    all: function () { return Lite4.get(this.KEY, null) || this.presets(); },
    save: function (l) { Lite4.set(this.KEY, l); },

    size: function (f) { return typeof f.content === 'string' ? f.content.length : 0; },
    run: function (r) {
        const out = [], now = Date.now();
        const exts = (r.ext || '').toLowerCase().split(/[\s,;.]+/).filter(Boolean);
        const tags = (r.tag || '').toLowerCase().split(/[\s,;#]+/).filter(Boolean);
        const q = (r.q || '').toLowerCase().trim(), ct = (r.content || '').toLowerCase().trim();
        const walk = (node, path) => {
            if (!node || !node.children || out.length >= 300) return;
            for (const [name, ch] of Object.entries(node.children)) {
                if (ch.type === 'folder') { if (!ch.locked && !(path.length === 0 && /^(Windows|System|\$)/i.test(name))) walk(ch, path.concat(name)); continue; }
                if (ch.type !== 'file') continue;
                if (q && !name.toLowerCase().includes(q)) continue;
                if (exts.length && !exts.includes((name.split('.').pop() || '').toLowerCase())) continue;
                if (tags.length) { const have = (ch.tags || []).map(x => x.toLowerCase()); if (!tags.every(w => have.some(h => h === w || h.startsWith(w)))) continue; }
                if (r.days && !(ch.modified && now - new Date(ch.modified).getTime() <= r.days * 864e5)) continue;
                const kb = this.size(ch) / 1024;
                if (r.minKB && kb < r.minKB) continue;
                if (r.maxKB && kb > r.maxKB) continue;
                if (ct) { const c = ch.content; if (typeof c !== 'string' || c.length > 400000 || /^data:/.test(c) || !c.toLowerCase().includes(ct)) continue; }
                out.push({ name, dirPath: path.slice(), ch });
            }
        };
        try { walk(VirtualFS.root, []); } catch (e) { console.error(e); }
        return out;
    },

    render: function (body) { this.host = body; this.cur = this.all()[0] && this.all()[0].id; this.draw(); },
    draw: function () {
        const body = this.host; if (!body) return;
        const list = this.all(), cur = list.find(x => x.id === this.cur) || list[0];
        const f = (k) => LiteUI.esc(cur && cur[k] != null ? cur[k] : '');
        body.innerHTML = `<div class="l4" style="flex-direction:row;gap:12px">
          <div style="width:210px;flex:none;display:flex;flex-direction:column;gap:6px"><h3>🗂️ ${tl('l.smartfolders.smart_folders')}</h3><div class="sf-list" style="display:flex;flex-direction:column;gap:4px"></div><button class="sf-new">➕ ${tl('l.smartfolders.new_folder')}</button></div>
          <div class="l4-grow" style="display:flex;flex-direction:column;gap:8px;min-width:0">${cur ? `
            <div class="l4-card" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px">
              <input class="sf-name" placeholder="${tl('l.berkestudio.name')}" value="${f('name')}" style="grid-column:1/-1">
              <input data-k="q" placeholder="${tl('l.smartfolders.name_contains')}" value="${f('q')}">
              <input data-k="ext" placeholder="${tl('l.smartfolders.ext_png_jpg')}" value="${f('ext')}">
              <input data-k="tag" placeholder="${tl('l.smartfolders.tag')}" value="${f('tag')}">
              <input data-k="content" placeholder="${tl('l.smartfolders.content_contains')}" value="${f('content')}">
              <input data-k="days" type="number" min="0" placeholder="${tl('l.smartfolders.last_n_days')}" value="${f('days')}">
              <input data-k="minKB" type="number" min="0" placeholder="min KB" value="${f('minKB')}"><input data-k="maxKB" type="number" min="0" placeholder="max KB" value="${f('maxKB')}">
              <button class="dng sf-del">🗑️ ${tl('l.smartfolders.delete_folder')}</button></div>
            <div class="l4-mut sf-count"></div><div class="sf-res l4-grow" style="overflow:auto"></div>` : ''}</div></div>`;
        const ls = body.querySelector('.sf-list');
        list.forEach(x => { const b = document.createElement('button'); b.style.textAlign = 'left'; if (cur && x.id === cur.id) b.classList.add('pri'); b.textContent = (x.icon || '🗂️') + ' ' + x.name; b.onclick = () => { this.cur = x.id; this.draw(); }; ls.appendChild(b); });
        body.querySelector('.sf-new').onclick = () => { const l = this.all(); const n = { id: LiteUI.uid('sf'), icon: '🗂️', name: tl('l.smartfolders.new_smart_folder') }; l.push(n); this.save(l); this.cur = n.id; this.draw(); };
        if (!cur) return;
        const upd = (fn) => { const l = this.all(), i = l.findIndex(x => x.id === cur.id); if (i < 0) return; fn(l[i]); this.save(l); };
        body.querySelector('.sf-name').onchange = e => { upd(x => x.name = e.target.value.slice(0, 60)); this.draw(); };
        body.querySelectorAll('input[data-k]').forEach(i => i.onchange = () => { upd(x => { const v = i.value.trim(); if (v === '') delete x[i.dataset.k]; else x[i.dataset.k] = i.type === 'number' ? +v : v; }); this.results(); });
        body.querySelector('.sf-del').onclick = () => { this.save(this.all().filter(x => x.id !== cur.id)); this.cur = null; this.render(this.host); };
        this.results();
    },
    results: function () {
        const body = this.host; if (!body) return;
        const cur = this.all().find(x => x.id === this.cur); if (!cur) return;
        const res = this.run(cur);
        body.querySelector('.sf-count').textContent = res.length + ' ' + tl('l.smartfolders.results') + (res.length >= 300 ? '+' : '');
        const el = body.querySelector('.sf-res'); el.innerHTML = '';
        res.slice(0, 300).forEach(r => {
            const d = document.createElement('div'); d.className = 'l4-card l4-row'; d.style.cssText = 'margin:3px 0;padding:6px 10px;cursor:pointer';
            d.innerHTML = `<span class="l4-grow">📄 ${LiteUI.esc(r.name)} <span class="l4-mut">${LiteUI.esc('C:\\' + r.dirPath.join('\\'))}</span></span><span class="l4-mut">${LiteUI.fmtSize(this.size(r.ch))}</span>`;
            d.onclick = () => { try { VirtualFS.viewingTrash = false; VirtualFS.currentPath = r.dirPath.slice(); explorerOpenFile(r.name); } catch (e) { LiteUI.notify('🗂️', String(e.message || e), '⚠️'); } };
            el.appendChild(d);
        });
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('smartfolders', { setup: (win, body) => SmartFolders.render(body), teardown: () => SmartFolders.teardown() });
