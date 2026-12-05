const FocusRooms = {
    KEY: 'rooms', host: null, _ctx: null, _node: null, active: null, _dndPrev: null,

    defaults: function () {
        return [
            { id: 'r_work', icon: '💼', name: tl('l.rooms.work'), apps: ['notepad', 'browser', 'calculator'], theme: '', dnd: true, focusMin: 50, sound: 'brown', closeOthers: false },
            { id: 'r_read', icon: '📚', name: tl('l.rooms.reading'), apps: ['pdfreader'], theme: '', dnd: true, focusMin: 30, sound: 'rain', closeOthers: true },
            { id: 'r_play', icon: '🎮', name: tl('l.rooms.play'), apps: ['music', 'youtube'], theme: '', dnd: false, focusMin: 0, sound: 'none', closeOthers: false }
        ];
    },
    list: function () { const l = Lite4.get(this.KEY, null); return l || this.defaults(); },
    save: function (l) { Lite4.set(this.KEY, l); },

    sound: function (kind) {
        this.stopSound();
        if (!kind || kind === 'none') return;
        try {
            const C = window.AudioContext || window.webkitAudioContext; const ctx = new C(); this._ctx = ctx;
            const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
            let last = 0;
            for (let i = 0; i < len; i++) {
                const w = Math.random() * 2 - 1;
                if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * 0.5;
            }
            const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
            const f = ctx.createBiquadFilter();
            if (kind === 'rain') { f.type = 'highpass'; f.frequency.value = 1200; } else if (kind === 'brown') { f.type = 'lowpass'; f.frequency.value = 900; } else { f.type = 'lowpass'; f.frequency.value = 6000; }
            const g = ctx.createGain(); g.gain.value = 0.12;
            src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(); this._node = src;
        } catch (e) { console.warn('Ortam sesi başlatılamadı', e); }
    },
    stopSound: function () { try { if (this._node) this._node.stop(); if (this._ctx) this._ctx.close(); } catch (e) {} this._node = null; this._ctx = null; },

    enter: function (idOrName) {
        const r = this.list().find(x => x.id === idOrName || (x.name || '').toLowerCase() === String(idOrName || '').toLowerCase());
        if (!r) { LiteUI.notify('🚪', tl('l.rooms.room_not_found') + idOrName, '⚠️'); return false; }
        if (this.active && this.active !== r.id) this.leave(true);
        if (r.closeOthers) document.querySelectorAll('#window-container .window').forEach(w => { if (!r.apps.includes(w.dataset.app) && w.dataset.app !== 'rooms' && typeof closeWindow === 'function') closeWindow(w); });
        r.apps.forEach(a => { try { openApp(a); } catch (e) {} });
        if (r.theme && typeof applyTheme === 'function' && typeof Themes !== 'undefined' && Themes[r.theme]) applyTheme(r.theme);
        if (r.dnd && typeof NotifDND !== 'undefined') { this._dndPrev = NotifDND.state.manual; NotifDND.state.manual = true; NotifDND.save(); }
        if (r.focusMin > 0 && typeof FocusMode !== 'undefined') FocusMode.start(r.focusMin);
        this.sound(r.sound);
        this.active = r.id; Lite4.set('active_room', r.id); Lite4.count('rooms'); Lite4.timeline.log('room', r.name);
        if (typeof Automation !== 'undefined') try { Automation.fire('room_entered', () => true); } catch (e) {}
        LiteUI.notify(r.icon + ' ' + r.name, tl('l.rooms.room_entered'), r.icon, true);
        this.draw(); return true;
    },
    leave: function (quiet) {
        if (!this.active) return;
        this.stopSound();
        if (this._dndPrev !== null && typeof NotifDND !== 'undefined') { NotifDND.state.manual = !!this._dndPrev; NotifDND.save(); }
        this._dndPrev = null;
        try { if (typeof FocusMode !== 'undefined' && FocusMode.isActive()) FocusMode.stop(false); } catch (e) {}
        this.active = null; Lite4.set('active_room', null);
        if (!quiet) LiteUI.notify('🚪', tl('l.rooms.left_the_room'), '🚪', true);
        this.draw();
    },
    fromWindows: function () {
        const apps = [...document.querySelectorAll('#window-container .window')].map(w => w.dataset.app).filter(a => a && a !== 'rooms');
        const name = prompt(tl('l.rooms.room_name'), tl('l.rooms.new_room'));
        if (!name) return;
        const l = this.list(); l.push({ id: LiteUI.uid('r'), icon: '🚪', name, apps, theme: '', dnd: false, focusMin: 0, sound: 'none', closeOthers: false });
        this.save(l); this.draw();
    },

    render: function (body) { this.host = body; this.active = Lite4.get('active_room', null) && this.active; this.draw(); },
    draw: function () {
        const body = this.host; if (!body) return;
        const rooms = this.list();
        const themes = (typeof Themes !== 'undefined') ? Object.keys(Themes) : [];
        const snd = [['none', tl('l.rooms.silent')], ['rain', tl('l.rooms.rain')], ['brown', tl('l.rooms.brown_noise')], ['white', tl('l.rooms.white_noise')]];
        body.innerHTML = `<div class="l4"><div class="l4-row"><h3>🚪 ${tl('l.rooms.focus_rooms')}</h3><span class="l4-grow"></span>
            <button class="fr-from">➕ ${tl('l.rooms.room_from_open_windows')}</button></div>
            <div class="l4-mut">${tl('l.rooms.entering_a_room_opens_its_apps_and_s')}</div>
            <div class="fr-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px"></div></div>`;
        const grid = body.querySelector('.fr-list');
        rooms.forEach((r, i) => {
            const on = this.active === r.id;
            const c = document.createElement('div'); c.className = 'l4-card';
            if (on) c.style.outline = '2px solid var(--accent-color,#00D4FF)';
            c.innerHTML = `<div class="l4-row"><span style="font-size:24px">${LiteUI.esc(r.icon)}</span><b class="l4-grow">${LiteUI.esc(r.name)}</b>
                <button class="pri fr-go">${on ? '⏹ ' + tl('l.rooms.leave') : '▶ ' + tl('l.rooms.enter')}</button></div>
              <div class="l4-mut" style="margin:6px 0">${r.apps.map(a => { const x = (BerkeDW.apps.find(z => z.id === a) || {}); return (x.icon || '📱') + ' ' + LiteUI.esc(x.name || a); }).join(' · ') || '—'}</div>
              <div class="l4-row"><select class="fr-snd">${snd.map(s => `<option value="${s[0]}" ${r.sound === s[0] ? 'selected' : ''}>🎧 ${s[1]}</option>`).join('')}</select>
              <select class="fr-th"><option value="">🎨 ${tl('l.rooms.theme_keep')}</option>${themes.map(t => `<option ${r.theme === t ? 'selected' : ''}>${LiteUI.esc(t)}</option>`).join('')}</select></div>
              <div class="l4-row" style="margin-top:6px"><label class="l4-row"><input type="checkbox" class="fr-dnd" ${r.dnd ? 'checked' : ''}> 🔕</label>
              <label class="l4-row">🎯 <input type="number" class="fr-min" min="0" max="480" value="${r.focusMin}" style="width:62px"> ${tl('l.berkeoyun.min')}</label>
              <label class="l4-row"><input type="checkbox" class="fr-co" ${r.closeOthers ? 'checked' : ''}> ${tl('l.rooms.close_others')}</label>
              <span class="l4-grow"></span><button class="dng fr-del">🗑️</button></div>`;
            const upd = (fn) => { const l = this.list(); fn(l[i]); this.save(l); };
            c.querySelector('.fr-go').onclick = () => on ? this.leave() : this.enter(r.id);
            c.querySelector('.fr-snd').onchange = e => upd(x => x.sound = e.target.value);
            c.querySelector('.fr-th').onchange = e => upd(x => x.theme = e.target.value);
            c.querySelector('.fr-dnd').onchange = e => upd(x => x.dnd = e.target.checked);
            c.querySelector('.fr-min').onchange = e => upd(x => x.focusMin = Math.max(0, Math.min(480, +e.target.value || 0)));
            c.querySelector('.fr-co').onchange = e => upd(x => x.closeOthers = e.target.checked);
            c.querySelector('.fr-del').onclick = () => { const l = this.list(); l.splice(i, 1); this.save(l); this.draw(); };
            grid.appendChild(c);
        });
        body.querySelector('.fr-from').onclick = () => this.fromWindows();
    },
    teardown: function () { this.host = null; }
};
window.FocusRooms = FocusRooms;
LiteApps.register('rooms', { setup: (win, body) => FocusRooms.render(body), teardown: () => FocusRooms.teardown() });
