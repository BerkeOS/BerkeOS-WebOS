const ExtrasApp = {
    host: null,

    sw: function (key, on, label, desc) {
        const E = Lite6.esc;
        return `<div class="l4-card"><div class="l4-row"><div class="l4-grow"><b>${label}</b><div class="l4-mut">${desc}</div></div>
            <label class="ex-sw" style="position:relative;width:46px;height:26px;flex:none;cursor:pointer"><input type="checkbox" data-k="${key}" ${on ? 'checked' : ''} style="opacity:0;width:100%;height:100%;position:absolute;margin:0;cursor:pointer;z-index:2">
            <span style="position:absolute;inset:0;border-radius:99px;background:${on ? 'var(--accent-color,#00D4FF)' : 'rgba(255,255,255,.2)'};transition:.2s"></span>
            <span style="position:absolute;top:3px;left:${on ? 23 : 3}px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 2px 6px rgba(0,0,0,.4)"></span></label></div></div>`;
    },

    render: function (body) {
        this.host = body;
        const E = Lite6.esc, at = AutoTheme.cfg();
        const themes = (typeof Themes !== 'undefined') ? Object.keys(Themes) : [];
        const tsel = (id, v) => `<select data-k="${id}">${themes.map(t => `<option value="${t}"${t === v ? ' selected' : ''}>${E(t.replace(/^Berke/, ''))}</option>`).join('')}</select>`;
        const nperm = ('Notification' in window) ? Notification.permission : 'unsupported';
        const capc = Object.assign({ src: (typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'), dst: 'off' }, Lite6.get('captions', {}));
        const langOpts = (v, off) => (off ? `<option value="off"${v === 'off' ? ' selected' : ''}>${E(tl('l.extras.no_translation'))}</option>` : '') + [['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français']].map(x => `<option value="${x[0]}"${v === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('');
        const tlOn = (typeof Lite4 !== 'undefined' && Lite4.timeline) ? Lite4.timeline.enabled() : false;
        const stageOn = window.L6Stage ? L6Stage.isOn() : Lite6.get('stage_on', false);
        const miniOn = window.L6MiniPlayer ? L6MiniPlayer.isOn() : Lite6.get('miniplayer_on', false);

        body.innerHTML = `<div class="l4 ex">
            <div class="l4-row"><h3>✨ ${E(tl('l.extras.extras'))}</h3></div>

            ${this.sw('sysnotify', SysNotify.enabled(), '🔔 ' + E(tl('l.extras.system_notifications')),
                E(tl('l.extras.when_berkeos_is_in_the_background_no'))
                + (nperm === 'denied' ? '<br><span style="color:#ff7b88">' + E(tl('l.extras.notifications_are_blocked_for_this_s')) + '</span>' : nperm === 'unsupported' ? '<br><span style="color:#ff7b88">' + E(tl('l.extras.not_supported_by_this_browser')) + '</span>' : ''))}

            ${this.sw('autotheme', at.on, '🌗 ' + E(tl('l.extras.auto_theme')),
                E(tl('l.extras.different_themes_for_day_and_night_s')))}
            <div class="l4-card ex-at" style="${at.on ? '' : 'display:none'}">
                <div class="l4-row"><label class="l4-mut" style="width:90px">${E(tl('l.extras.day'))}</label>${tsel('at-day', at.dayTheme)}<label class="l4-mut" style="margin-left:10px">${E(tl('l.mafia.night'))}</label>${tsel('at-night', at.nightTheme)}</div>
                <div class="l4-row" style="margin-top:8px"><select data-k="at-mode"><option value="time"${at.mode === 'time' ? ' selected' : ''}>${E(tl('l.extras.by_time'))}</option><option value="sun"${at.mode === 'sun' ? ' selected' : ''}>${E(tl('l.extras.by_sun_needs_location'))}</option></select>
                    <span class="ex-times l4-row" style="${at.mode === 'time' ? '' : 'display:none'}"><input type="time" data-k="at-ds" value="${at.dayStart}"><span>→</span><input type="time" data-k="at-ns" value="${at.nightStart}"></span>
                    <span class="ex-sun l4-mut" style="${at.mode === 'sun' ? '' : 'display:none'}">${at.lat != null ? '📍 ' + at.lat + ', ' + at.lon : E(tl('l.extras.location_not_set'))}</span>
                    <button data-a="at-now">${E(tl('l.extras.apply_now'))}</button></div>
                <div class="ex-msg l4-mut" style="margin-top:6px"></div></div>

            ${this.sw('stage', stageOn, '🗂️ ' + E(tl('l.extras.stage_manager')),
                E(tl('l.extras.the_focused_window_stays_on_stage_ot')))}

            ${this.sw('captions', Lite6.get('captions_on', false) && window.L6Captions && L6Captions.isOn(), '💬 ' + E(tl('l.extras.live_captions_translation')),
                E(tl('l.extras.listens_to_the_microphone_and_shows')))}
            <div class="l4-card"><div class="l4-row"><label class="l4-mut">${E(tl('l.extras.spoken'))}</label><select data-k="cap-src">${langOpts(capc.src, false)}</select>
                <label class="l4-mut">${E(tl('l.extras.translate'))}</label><select data-k="cap-dst">${langOpts(capc.dst, true)}</select></div></div>

            ${this.sw('mini', miniOn, '🎵 ' + E(tl('l.extras.mini_player')),
                E(tl('l.extras.a_small_draggable_always_on_top_cont')))}

            ${this.sw('timeline', tlOn, '🧠 ' + E(tl('l.extras.activity_memory')),
                E(tl('l.extras.turns_on_timeline_recording_device_o')))}
            <div class="l4-row"><button data-open="timeline">🕒 ${E(tl('l.extras.open_timeline'))}</button></div>

            <div class="l4-card"><b>🚀 ${E(tl('l.extras.new_apps'))}</b>
                <div class="l4-row" style="margin-top:8px">
                    <button data-open="voicerec">🎙️ ${E(tl('l.extras.voice_recorder'))}</button>
                    <button data-open="kanban">🗂️ ${E(tl('l.extras.to_do'))}</button>
                    <button data-open="minitools">🧰 ${E(tl('l.extras.mini_tools'))}</button></div>
                <div class="l4-mut" style="margin-top:8px">🎨 ${E(tl('l.extras.folder_color_emoji_right_click_a_fol'))}</div></div>
        </div>`;

        body.onchange = (e) => this.onChange(e);
        body.onclick = (e) => {
            const o = e.target.closest('[data-open]'); if (o) { openApp(o.dataset.open); return; }
            const a = e.target.closest('[data-a]'); if (a && a.dataset.a === 'at-now') { AutoTheme.tick(true); this.msg(tl('l.extras.theme_applied')); }
        };
    },
    msg: function (t) { const m = this.host && this.host.querySelector('.ex-msg'); if (m) m.textContent = t || ''; },

    onChange: async function (e) {
        const k = e.target.dataset && e.target.dataset.k; if (!k) return;
        const on = e.target.type === 'checkbox' ? e.target.checked : null;
        const at = AutoTheme.cfg();
        switch (k) {
            case 'sysnotify': { if (on) { const ok = await SysNotify.enable(); if (!ok) e.target.checked = false; } else SysNotify.disable(); this.render(this.host); break; }
            case 'autotheme': { at.on = on; AutoTheme.save(at); if (on) AutoTheme.tick(true); this.render(this.host); break; }
            case 'at-day': at.dayTheme = e.target.value; AutoTheme.save(at); AutoTheme.tick(true); break;
            case 'at-night': at.nightTheme = e.target.value; AutoTheme.save(at); AutoTheme.tick(true); break;
            case 'at-ds': at.dayStart = e.target.value; AutoTheme.save(at); AutoTheme.tick(true); break;
            case 'at-ns': at.nightStart = e.target.value; AutoTheme.save(at); AutoTheme.tick(true); break;
            case 'at-mode': {
                at.mode = e.target.value;
                if (at.mode === 'sun' && at.lat == null) {
                    this.msg(tl('l.extras.getting_location'));
                    const p = await AutoTheme.locate();
                    if (p) { at.lat = p.lat; at.lon = p.lon; } else { at.mode = 'time'; this.msg(tl('l.extras.could_not_get_location_using_time_ba')); }
                }
                AutoTheme.save(at); AutoTheme.tick(true); const m = this.host.querySelector('.ex-msg'); const txt = m && m.textContent; this.render(this.host); if (txt) this.msg(txt); break;
            }
            case 'stage': await Lite6.run('stage', on ? 'enable' : 'disable'); this.render(this.host); break;
            case 'captions': await Lite6.run('captions', on ? 'start' : 'stop'); setTimeout(() => this.render(this.host), 300); break;
            case 'cap-src': { const c = Object.assign({ dst: 'off' }, Lite6.get('captions', {})); c.src = e.target.value; Lite6.set('captions', c); break; }
            case 'cap-dst': { const c = Object.assign({ src: 'tr' }, Lite6.get('captions', {})); c.dst = e.target.value; Lite6.set('captions', c); break; }
            case 'mini': await Lite6.run('miniplayer', on ? 'show' : 'hide'); this.render(this.host); break;
            case 'timeline': if (typeof Lite4 !== 'undefined') Lite4.timeline.setEnabled(on); this.render(this.host); break;
        }
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('extras', { setup: (win, body) => ExtrasApp.render(body), teardown: () => ExtrasApp.teardown() });
