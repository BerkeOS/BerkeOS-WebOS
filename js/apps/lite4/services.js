const ServicesApp = {
    host: null, sel: null, _h: null,
    TEMPLATE: '// Her dakika bildirim gönderen örnek servis\nsetInterval(() => {\n  notify("Merhaba", "Servis çalışıyor: " + new Date().toLocaleTimeString());\n}, 60000);\nlog("Servis başladı");\n',

    render: function (body) {
        this.host = body;
        this._h = () => this.draw(); Lite4.on('services', this._h); Lite4.on('servicelog', this._h);
        this.draw();
    },
    draw: function () {
        const body = this.host; if (!body) return;
        const S = Lite4.services, auto = S.enabled();
        body.innerHTML = `<div class="l4"><div class="l4-row"><h3>🧩 ${tl('l.services.service_manager')}</h3><span class="l4-grow"></span><button class="sv-new">➕ ${tl('l.services.new_service')}</button></div>
          <div class="sv-list"></div><div class="sv-ed"></div></div>`;
        const list = body.querySelector('.sv-list');
        S.all().forEach(s => {
            const run = S.isRunning(s.id);
            const r = document.createElement('div'); r.className = 'l4-card l4-row'; r.style.margin = '4px 0';
            r.innerHTML = `<span style="font-size:20px">${s.icon}</span><div class="l4-grow"><div>${LiteUI.esc(s.name)} <span class="l4-mut">${run ? '● ' + tl('l.services.running') : '○ ' + tl('l.services.stopped')}</span></div><div class="l4-mut">${LiteUI.esc(s.desc)}</div></div>
              <label class="l4-row l4-mut"><input type="checkbox" ${auto[s.id] ? 'checked' : ''}> ${tl('l.services.at_boot')}</label>
              <button class="${run ? 'dng' : 'pri'}">${run ? '⏹' : '▶'}</button>${s.kind === 'user' ? '<button class="sv-edit">✏️</button>' : ''}`;
            r.querySelector('input').onchange = e => S.setAuto(s.id, e.target.checked);
            r.querySelector('button').onclick = () => { run ? S.stop(s.id) : S.start(s.id); };
            const ed = r.querySelector('.sv-edit'); if (ed) ed.onclick = () => { this.sel = s.id; this.editor(); };
            list.appendChild(r);
        });
        body.querySelector('.sv-new').onclick = () => { const l = S.user(); const id = LiteUI.uid('usr'); l.push({ id, name: tl('l.services.new_service'), code: this.TEMPLATE }); S.saveUser(l); this.sel = id; this.draw(); };
        this.editor();
    },
    editor: function () {
        const box = this.host && this.host.querySelector('.sv-ed'); if (!box) return;
        const S = Lite4.services, u = S.user().find(x => x.id === this.sel);
        if (!u) { box.innerHTML = ''; return; }
        box.innerHTML = `<div class="l4-card" style="display:flex;flex-direction:column;gap:8px"><div class="l4-row"><input class="se-name l4-grow" value="${LiteUI.esc(u.name)}"><button class="pri se-save">💾 ${tl('l.services.save_restart')}</button><button class="dng se-del">🗑️</button></div>
          <textarea class="se-code" rows="9" spellcheck="false">${LiteUI.esc(u.code)}</textarea>
          <div class="l4-mut">${tl('l.services.log')}</div><pre class="se-log" style="margin:0;max-height:90px;overflow:auto;font:12px ui-monospace,monospace">${LiteUI.esc((Lite4._slog || {})[u.id] || '')}</pre></div>`;
        box.querySelector('.se-save').onclick = () => {
            const l = S.user(), i = l.findIndex(x => x.id === u.id); if (i < 0) return;
            l[i].name = box.querySelector('.se-name').value.trim().slice(0, 50) || u.name; l[i].code = box.querySelector('.se-code').value; S.saveUser(l);
            S.stop(u.id); S.start(u.id); this.draw();
        };
        box.querySelector('.se-del').onclick = () => { S.stop(u.id); S.setAuto(u.id, false); S.saveUser(S.user().filter(x => x.id !== u.id)); this.sel = null; this.draw(); };
    },
    teardown: function () {
        ['services', 'servicelog'].forEach(ev => { const a = Lite4._h[ev] || []; const i = a.indexOf(this._h); if (i >= 0) a.splice(i, 1); });
        this.host = null;
    }
};
LiteApps.register('services', { setup: (win, body) => ServicesApp.render(body), teardown: () => ServicesApp.teardown() });
