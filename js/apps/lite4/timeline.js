const TimelineApp = {
    host: null, q: '', type: 'all',
    ICON: { open: '🟢', close: '⚪', file: '📄', focus: '🎯', room: '🚪', note: '📝', web: '🌐', ai: '🤖' },

    render: function (body) {
        this.host = body;
        const on = Lite4.timeline.enabled();
        body.innerHTML = `<div class="l4">
          <div class="l4-row"><h3>🕒 ${tl('l.timeline.timeline')}</h3><span class="l4-grow"></span>
            <label class="l4-row"><input type="checkbox" class="tl-on" ${on ? 'checked' : ''}> ${tl('l.timeline.recording_on')}</label></div>
          <div class="l4-mut">🔒 ${tl('l.timeline.stored_only_on_this_device_last_2000')}</div>
          <div class="l4-row"><input class="tl-q l4-grow" placeholder="${tl('l.timeline.search_app_file_name')}">
            <select class="tl-type"><option value="all">${tl('l.timeline.all')}</option><option value="open">${tl('l.timeline.opened')}</option><option value="file">${tl('l.timeline.files')}</option><option value="focus">${tl('l.timeline.focus')}</option><option value="web">${tl('l.timeline.web')}</option><option value="ai">${tl('l.timeline.ai')}</option></select>
            <select class="tl-range"><option value="1">${tl('l.timeline.today')}</option><option value="7" selected>${tl('l.timeline.7_days')}</option><option value="30">${tl('l.timeline.30_days')}</option><option value="0">${tl('l.timeline.all_time')}</option></select>
            <button class="dng tl-clear">🗑️ ${tl('l.timeline.clear')}</button></div>
          <div class="l4-card tl-ai" style="display:flex;flex-direction:column;gap:6px">
            <div class="l4-row"><input class="tl-aq l4-grow" placeholder="🧠 ${tl('l.timeline.ask_berkeai_what_was_i_working_on_ye')}"><button class="pri tl-ask">${tl('l.timeline.ask')}</button></div>
            <div class="tl-ans" style="display:none;white-space:pre-wrap;line-height:1.45"></div>
            <div class="l4-mut" style="font-size:11px">${tl('l.timeline.the_entries_in_the_selected_range_ma')}</div></div>
          <div class="tl-sum l4-row"></div>
          <div class="tl-list l4-grow" style="overflow:auto"></div></div>`;
        const q = s => body.querySelector(s);
        q('.tl-on').onchange = e => { Lite4.timeline.setEnabled(e.target.checked); this.draw(); };
        q('.tl-q').oninput = e => { this.q = e.target.value.toLowerCase(); this.draw(); };
        q('.tl-type').onchange = e => { this.type = e.target.value; this.draw(); };
        q('.tl-range').onchange = () => this.draw();
        q('.tl-clear').onclick = () => { if (confirm(tl('l.timeline.delete_the_whole_timeline'))) { Lite4.timeline.clear(); this.draw(); } };
        const askAI = async () => {
            const qs = q('.tl-aq').value.trim(), ans = q('.tl-ans'); if (!qs) return;
            if (!Lite4.timeline.enabled() && !Lite4.timeline.list().length) { ans.style.display = 'block'; ans.textContent = tl('l.timeline.turn_on_recording_on_first_you_can_a'); return; }
            const days = +q('.tl-range').value, since = days ? Date.now() - days * 86400000 : 0;
            const ev = Lite4.timeline.list().filter(e => e.t >= since).slice(-250);
            if (!ev.length) { ans.style.display = 'block'; ans.textContent = tl('l.timeline.no_entries_in_the_selected_range'); return; }
            const pad = n => String(n).padStart(2, '0');
            const lines = ev.map(e => { const d = new Date(e.t); const lab = (e.type === 'open' || e.type === 'close') ? this.appName(e.label) : e.label; return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' ' + e.type + ' ' + lab; }).join('\n');
            const now = new Date();
            ans.style.display = 'block'; ans.textContent = '🧠 …';
            try {
                const out = await Lite6.ai('Şu an: ' + now.toString() + '\nAşağıda kullanıcının BerkeOS etkinlik kaydı var (tarih saat tür ayrıntı). Türler: open/close=uygulama açıldı/kapandı, file=dosya, focus=odak seansı, web=site, ai=BerkeAI\'ya sorulan, note=not.\nSADECE bu kayıta dayanarak kullanıcının sorusunu, sorunun yazıldığı dilde, kısa ve net cevapla. Kayıtta olmayan bir şeyi uydurma; yoksa "kayıtta yok" de.\n\nKAYIT:\n' + lines + '\n\nSORU: ' + qs);
                ans.textContent = out || '—';
            } catch (er) { ans.textContent = tl('l.timeline.berkeai_could_not_answer') + (er.message || er); }
        };
        q('.tl-ask').onclick = askAI;
        q('.tl-aq').onkeydown = e => { if (e.key === 'Enter') askAI(); };
        this.draw();
    },
    appName: function (id) { try { const a = BerkeDW.apps.find(x => x.id === id); return a ? a.name : id; } catch (e) { return id; } },
    draw: function () {
        if (!this.host) return;
        const days = +this.host.querySelector('.tl-range').value;
        const since = days ? Date.now() - days * 86400000 : 0;
        const all = Lite4.timeline.list().filter(e => e.t >= since);
        const list = all.filter(e => (this.type === 'all' || e.type === this.type) && (!this.q || (this.appName(e.label) + ' ' + e.label + ' ' + e.type).toLowerCase().includes(this.q))).reverse();
        const opens = {}; all.filter(e => e.type === 'open').forEach(e => opens[e.label] = (opens[e.label] || 0) + 1);
        const top = Object.entries(opens).sort((a, b) => b[1] - a[1]).slice(0, 5);
        this.host.querySelector('.tl-sum').innerHTML = top.length ? '<span class="l4-mut">' + tl('l.timeline.top') + '</span>' + top.map(([k, v]) => `<span class="l4-card" style="padding:3px 9px">${LiteUI.esc(this.appName(k))} ×${v}</span>`).join('') : '';
        const el = this.host.querySelector('.tl-list');
        if (!list.length) { el.innerHTML = `<div class="l4-mut" style="padding:20px;text-align:center">${Lite4.timeline.enabled() ? tl('l.timeline.nothing_yet') : tl('l.timeline.recording_is_off_turn_it_on_at_top_r')}</div>`; return; }
        let lastDay = '', html = '';
        list.slice(0, 600).forEach(e => {
            const d = new Date(e.t), day = d.toLocaleDateString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined, { weekday: 'long', day: 'numeric', month: 'long' });
            if (day !== lastDay) { html += `<div style="margin:10px 0 4px;font-weight:600;opacity:.8">${LiteUI.esc(day)}</div>`; lastDay = day; }
            const lab = e.type === 'open' || e.type === 'close' ? this.appName(e.label) : e.label;
            html += `<div class="l4-row l4-card" style="margin:3px 0;padding:6px 10px"><span style="width:20px">${this.ICON[e.type] || '•'}</span><span class="l4-grow">${LiteUI.esc(lab)}</span><span class="l4-mut">${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>`;
        });
        el.innerHTML = html;
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('timeline', { setup: (win, body) => TimelineApp.render(body), teardown: () => TimelineApp.teardown() });
