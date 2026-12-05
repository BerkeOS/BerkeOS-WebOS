(function () {
    'use strict';
    if (typeof window === 'undefined' || window.BerkeFlow) return;

    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let root = null, openCard = null;

    function schema() { return { trig: Automation.triggerTypes(), act: Automation.actionTypes() }; }

    function paramOpts(pp) {
        if (pp.t === 'app') return [['', '—']].concat(BerkeDW.apps.filter(a => a.installed !== false).map(a => [a.id, a.icon + ' ' + a.name]));
        if (pp.t === 'workspace') return [['', '—']].concat((Workspaces.ws || []).map(w => [w.name, '🧩 ' + w.name]));
        if (pp.t === 'group') return [['', '—']].concat((Workspaces.groups || []).map(g => [g.name, '🪟 ' + g.name]));
        if (pp.t === 'select') return pp.opts();
        return null;
    }
    function defaults(def) { const p = {}; (def.params || []).forEach(x => { p[x.k] = x.def != null ? x.def : ''; }); return p; }

    function summary(def, params) {
        const bits = (def.params || []).map(pp => {
            const v = params[pp.k]; if (v === '' || v == null) return '';
            const o = paramOpts(pp); if (o) { const m = o.find(x => String(x[0]) === String(v)); return m ? m[1] : v; }
            return v + (pp.label || '');
        }).filter(Boolean);
        return bits.join(' · ');
    }

    function editor(def, params, kind, ri, idx) {
        return (def.params || []).map(pp => {
            const id = `${kind}-${ri}-${idx}-${pp.k}`, v = params[pp.k] != null ? params[pp.k] : '', o = paramOpts(pp);
            let input;
            if (o) input = `<select data-k="${pp.k}">${o.map(x => `<option value="${esc(x[0])}"${String(x[0]) === String(v) ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select>`;
            else if (pp.t === 'number') input = `<input data-k="${pp.k}" type="number" min="${pp.min != null ? pp.min : ''}" max="${pp.max != null ? pp.max : ''}" value="${esc(v)}">`;
            else if (pp.t === 'time') input = `<input data-k="${pp.k}" type="time" value="${esc(v)}">`;
            else input = `<input data-k="${pp.k}" type="text" value="${esc(v)}">`;
            return `<label class="bf-f"><span>${esc(pp.k)}</span>${input}</label>`;
        }).join('');
    }

    function css() {
        return `<style>
.bf{height:100%;overflow:auto;background:radial-gradient(1200px 600px at 10% -10%,#1a2340,#0d101a);color:#e8ecff;padding:16px;font-size:13px}
.bf-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.bf button,.bf select,.bf input{font:inherit;color:inherit}
.bf button{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.15);border-radius:9px;padding:6px 12px;cursor:pointer}
.bf button:hover{background:rgba(255,255,255,.18)}.bf button.pri{background:var(--accent-color,#00D4FF);color:#00131a;font-weight:700;border:0}
#bf-ai{flex:1;min-width:180px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:7px 10px;outline:0}
.bf-flow{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:12px 14px;margin-bottom:14px}
.bf-fh{display:flex;gap:8px;align-items:center;margin-bottom:10px}
.bf-fh input.nm{flex:1;background:transparent;border:0;border-bottom:1px dashed rgba(255,255,255,.2);outline:0;font-weight:700;font-size:14px;padding:3px 0}
.bf-fh .meta{opacity:.5;font-size:11.5px}
.bf-row{display:flex;align-items:stretch;gap:0;overflow-x:auto;padding-bottom:6px}
.bf-node{flex:0 0 190px;border-radius:14px;padding:10px 12px;border:1px solid rgba(255,255,255,.14);background:rgba(20,24,38,.85);cursor:pointer;position:relative}
.bf-node.t{border-color:#ffb142;box-shadow:0 0 18px rgba(255,177,66,.2)}.bf-node.a{border-color:rgba(0,212,255,.5)}
.bf-node.open{outline:2px solid var(--accent-color,#00D4FF)}
.bf-nt{font-weight:700;margin-bottom:4px}.bf-ns{opacity:.65;font-size:11.5px;min-height:15px;overflow:hidden;text-overflow:ellipsis}
.bf-arrow{flex:0 0 34px;display:flex;align-items:center;justify-content:center;opacity:.7;font-size:20px}
.bf-ed{margin-top:10px;padding:10px;border-radius:12px;background:rgba(0,0,0,.28);display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}
.bf-f{display:flex;flex-direction:column;gap:3px;font-size:11px;opacity:.9}.bf-f input,.bf-f select{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:5px 8px;min-width:130px}
.bf-add{flex:0 0 auto;align-self:center;margin-left:6px}
.bf-empty{opacity:.55;padding:30px;text-align:center}.bf-msg{margin:0 0 10px;opacity:.85;min-height:16px}
</style>`;
    }

    function render() {
        if (!root || !root.isConnected) return;
        const S = schema(), rules = Automation.rules || [];
        const flows = rules.map((r, ri) => {
            const td = S.trig[r.when.type] || { icon: '❔', label: r.when.type, params: [] };
            const nodes = [`<div class="bf-node t${openCard === ri + ':t' ? ' open' : ''}" data-c="${ri}:t"><div class="bf-nt">${td.icon} ${esc(td.label)}</div><div class="bf-ns">${esc(summary(td, r.when.params || {}))}</div></div>`];
            r.do.forEach((a, ai) => {
                const ad = S.act[a.type] || { icon: '❔', label: a.type, params: [] };
                nodes.push('<div class="bf-arrow">➜</div>');
                nodes.push(`<div class="bf-node a${openCard === ri + ':' + ai ? ' open' : ''}" data-c="${ri}:${ai}"><div class="bf-nt">${ad.icon} ${esc(ad.label)}</div><div class="bf-ns">${esc(summary(ad, a.params || {}))}</div></div>`);
            });
            nodes.push(`<button class="bf-add" data-add="${ri}">＋ ${esc(T('Eylem', 'Action'))}</button>`);
            let ed = '';
            if (openCard && openCard.startsWith(ri + ':')) {
                const k = openCard.split(':')[1];
                if (k === 't') {
                    ed = `<div class="bf-ed" data-ed="${ri}:t"><label class="bf-f"><span>${esc(T('Tetikleyici', 'Trigger'))}</span><select data-type>${Object.keys(S.trig).map(t => `<option value="${t}"${t === r.when.type ? ' selected' : ''}>${esc(S.trig[t].icon + ' ' + S.trig[t].label)}</option>`).join('')}</select></label>${editor(td, r.when.params || {}, 't', ri, 0)}</div>`;
                } else {
                    const ai = +k, a = r.do[ai]; if (a) { const ad = S.act[a.type] || { params: [] };
                        ed = `<div class="bf-ed" data-ed="${ri}:${ai}"><label class="bf-f"><span>${esc(T('Eylem', 'Action'))}</span><select data-type>${Object.keys(S.act).map(t => `<option value="${t}"${t === a.type ? ' selected' : ''}>${esc(S.act[t].icon + ' ' + S.act[t].label)}</option>`).join('')}</select></label>${editor(ad, a.params || {}, 'a', ri, ai)}
                        <button data-mv="-1">◀</button><button data-mv="1">▶</button><button data-del>✖ ${esc(T('Sil', 'Delete'))}</button></div>`; }
                }
            }
            return `<div class="bf-flow" data-r="${ri}"><div class="bf-fh"><input class="nm" value="${esc(r.name)}" placeholder="${esc(T('Akış adı', 'Flow name'))}"><label><input type="checkbox" class="en"${r.enabled ? ' checked' : ''}> ${esc(T('Açık', 'On'))}</label><span class="meta">${r.runs || 0}× ${esc(T('çalıştı', 'ran'))}</span><button data-run>▶</button><button data-rm>🗑</button></div><div class="bf-row">${nodes.join('')}</div>${ed}</div>`;
        }).join('') || `<div class="bf-empty">${esc(T('Henüz akış yok. “＋ Yeni akış” ya da AI ile bir tane yazdır.', 'No flows yet. Add one or let AI write it.'))}</div>`;

        root.innerHTML = css() + `<div class="bf"><div class="bf-top"><button class="pri" id="bf-new">＋ ${esc(T('Yeni akış', 'New flow'))}</button><input id="bf-ai" placeholder="${esc(T('AI ile akış yaz: “şarj %15 altına düşünce güç tasarruf moduna geç ve bildirim ver”', 'AI flow: “when battery < 15% switch to saver and notify me”'))}"><button id="bf-aigo">✨ ${esc(T('Yaz', 'Write'))}</button></div><div class="bf-msg" id="bf-msg"></div>${flows}</div>`;
        bind();
    }

    function msg(t) { const m = root && root.querySelector('#bf-msg'); if (m) m.textContent = t || ''; }

    function bind() {
        const $ = s => root.querySelector(s);
        $('#bf-new').onclick = () => { const r = Automation.newRule(); r.name = T('Yeni akış', 'New flow'); Automation.upsert(r); openCard = null; render(); };
        $('#bf-aigo').onclick = aiWrite; $('#bf-ai').addEventListener('keydown', e => { if (e.key === 'Enter') aiWrite(); });
        root.querySelectorAll('.bf-flow').forEach(fl => {
            const ri = +fl.dataset.r, r = Automation.rules[ri]; if (!r) return;
            fl.querySelector('.nm').onchange = e => { r.name = e.target.value; Automation.upsert(r); };
            fl.querySelector('.en').onchange = e => { Automation.toggle(r.id, e.target.checked); };
            fl.querySelector('[data-rm]').onclick = () => { Automation.remove(r.id); openCard = null; render(); };
            const runB = fl.querySelector('[data-run]'); runB.onclick = () => { try { Automation.runById(r.id); msg('▶ ' + (r.name || '')); } catch (e) { msg(T('Elle çalıştırma desteklenmiyor', 'Manual run unavailable')); } };
            fl.querySelectorAll('.bf-node').forEach(n => n.onclick = () => { openCard = openCard === n.dataset.c ? null : n.dataset.c; render(); });
            fl.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { r.do.push({ type: 'notify', params: defaults(schema().act.notify) }); Automation.upsert(r); openCard = ri + ':' + (r.do.length - 1); render(); });
            const ed = fl.querySelector('.bf-ed');
            if (ed) {
                const S = schema(), [, k] = ed.dataset.ed.split(':');
                const target = k === 't' ? r.when : r.do[+k], defs = k === 't' ? S.trig : S.act;
                ed.querySelector('[data-type]').onchange = e => { target.type = e.target.value; target.params = defaults(defs[target.type]); Automation.upsert(r); render(); };
                ed.querySelectorAll('[data-k]').forEach(inp => inp.onchange = () => { target.params = target.params || {}; target.params[inp.dataset.k] = inp.type === 'number' ? +inp.value : inp.value; Automation.upsert(r); render(); });
                const del = ed.querySelector('[data-del]'); if (del) del.onclick = () => { r.do.splice(+k, 1); if (!r.do.length) r.do.push({ type: 'notify', params: defaults(S.act.notify) }); Automation.upsert(r); openCard = null; render(); };
                ed.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = +k, j = i + (+b.dataset.mv); if (j < 0 || j >= r.do.length) return; [r.do[i], r.do[j]] = [r.do[j], r.do[i]]; Automation.upsert(r); openCard = ri + ':' + j; render(); });
            }
        });
    }

    function validateRule(o) {
        const S = schema(); if (!o || !o.when || !S.trig[o.when.type] || !Array.isArray(o.do)) return null;
        const clean = (def, p) => { const out = defaults(def); (def.params || []).forEach(x => { if (p && p[x.k] != null) out[x.k] = x.t === 'number' ? Math.max(x.min != null ? x.min : -1e9, Math.min(x.max != null ? x.max : 1e9, +p[x.k] || 0)) : String(p[x.k]).slice(0, 200); }); return out; };
        const acts = o.do.filter(a => a && S.act[a.type]).slice(0, 8).map(a => ({ type: a.type, params: clean(S.act[a.type], a.params) }));
        if (!acts.length) return null;
        const r = Automation.newRule(); r.name = String(o.name || T('AI akışı', 'AI flow')).slice(0, 60);
        r.when = { type: o.when.type, params: clean(S.trig[o.when.type], o.when.params) }; r.do = acts; return r;
    }
    async function aiWrite() {
        const inp = root.querySelector('#bf-ai'), goal = inp.value.trim(); if (!goal) return;
        if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { msg('BerkeAI yok'); return; }
        const S = schema();
        const spec = (o) => Object.keys(o).map(k => k + '(' + (o[k].params || []).map(p => p.k + (p.t === 'select' ? '=' + p.opts().map(x => x[0]).join('|') : '')).join(',') + ')').join('; ');
        const sys = `Sadece JSON döndür: {"name":"...","when":{"type":"...","params":{}},"do":[{"type":"...","params":{}}]}. Tetikleyiciler: ${spec(S.trig)}. Eylemler: ${spec(S.act)}. Başka tür kullanma. 1 tetikleyici, 1-5 eylem.`;
        msg('⏳ …');
        try {
            const r = await BerkeAI.ask(goal, {}, null, null, { noTools: true, systemOverride: sys, maxTokens: 500, temperature: 0.1 });
            if (!r || !r.success) { msg('❌ ' + ((r && (r.message || r.error)) || 'AI')); return; }
            const m = /\{[\s\S]*\}/.exec(r.reply || ''); let rule = null; try { rule = validateRule(JSON.parse(m && m[0])); } catch (e) { }
            if (!rule) { msg(T('Geçerli akış üretilemedi, daha net yaz.', 'Could not build a valid flow; be more specific.')); return; }
            Automation.upsert(rule); inp.value = ''; openCard = null; render(); msg('✅ ' + rule.name);
        } catch (e) { msg('❌ ' + (e.message || e)); }
    }

    window.BerkeFlow = { render: body => { root = body; render(); }, validateRule };

    let tries = 0;
    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined' || typeof Automation === 'undefined') { if (tries++ < 60) setTimeout(reg, 400); return; }
        if (BerkeDW.apps.some(a => a.id === 'berkeflow')) return;
        BerkeDW.apps.push({ id: 'berkeflow', name: 'Berke Flow', icon: '🔀', category: 'Sistem', installed: true });
        LiteApps.register('berkeflow', { setup: (win, body) => { root = body; render(); }, teardown: () => { root = null; openCard = null; } });
    })();
    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._bf) return; CommandPalette._bf = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () { const c = oc(); c.push({ id: 'cmd:berkeflow', group: 'commands', icon: '🔀', title: 'Berke Flow', keys: 'flow akış otomasyon automation tetikleyici workflow', run: () => openApp('berkeflow'), sub: T('Görsel otomasyon akışları + AI', 'Visual automation flows + AI') }); return c; };
    })();
})();
