
const PersonalizationUI = {
    tab: 'auto',

    esc: function (s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    slotLabels: function () {
        return {
            morning: '🌅 ' + tl('l.personalization.morning_0612'),
            day: '☀️ ' + tl('l.personalization.day_1218'),
            evening: '🌇 ' + tl('l.personalization.evening_1823'),
            night: '🌙 ' + tl('l.personalization.night_2306')
        };
    },

    cursorName: function (id) {
        const m = {
            'default': tl('l.personalization.default'),
            'neon': tl('l.personalization.neon'),
            'pink': tl('l.personalization.pink'),
            'lime': tl('l.personalization.lime'),
            'dark': tl('l.personalization.dark'),
            'light': tl('l.personalization.light')
        };
        return m[id] || id;
    },
    clickName: function (id) {
        const m = {
            'off': tl('l.personalization.off'),
            'soft': tl('l.personalization.soft'),
            'mech': tl('l.personalization.mechanical'),
            'bubble': tl('l.personalization.bubble'),
            'retro': tl('l.personalization.retro_8_bit')
        };
        return m[id] || id;
    },

    btn: 'padding:8px 12px;background:rgba(255,255,255,0.1);border:none;border-radius:6px;color:#fff;cursor:pointer;',
    sel: 'padding:6px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#fff;',

    render: function (win) {
        const body = win.querySelector('.window-body');
        if (!body) return;
        if (window.__pendingTab === 'wall' || window.__pendingTab === 'theme') { this.tab = window.__pendingTab; }
        window.__pendingTab = null;
        const tabs = [
            ['auto', '🕒 ' + tl('l.personalization.auto_theme')],
            ['feel', '🖱️ ' + tl('l.personalization.cursor_sound')],
            ['pack', '📦 ' + tl('l.personalization.theme_pack')],
            ['wall', '🖼️ ' + tl('l.personalization.wallpaper')],
            ['theme', '🎨 ' + tl('l.personalization.window_theme')]
        ];
        const tabBar = tabs.map(t => '<button data-tab="' + t[0] + '" style="' + this.btn + (this.tab === t[0] ? 'background:var(--accent-color,#00D4FF);color:#000;' : '') + '">' + t[1] + '</button>').join('');
        body.innerHTML = '<div style="padding:16px;color:#fff;display:flex;flex-direction:column;gap:14px;height:100%;box-sizing:border-box;overflow:auto;">' +
            '<h3 style="margin:0;">🎛️ ' + tl('l.personalization.personalization_center') + '</h3>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' + tabBar + '</div>' +
            '<div id="pz-content"></div></div>';
        body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { this.tab = b.dataset.tab; this.render(win); });
        const box = body.querySelector('#pz-content');
        if (this.tab === 'auto') this.renderAuto(box);
        else if (this.tab === 'feel') this.renderFeel(box);
        else if (this.tab === 'wall') this.embed(box, 'js/apps/wallpaper-editor.js', shim => setupWallpaperEditor(shim));
        else if (this.tab === 'theme') this.embed(box, 'js/apps/theme-creator.js', shim => setupThemeCreator(shim));
        else this.renderPack(box, win);
    },

    embed: function (box, src, fn) {
        box.innerHTML = '<div style="opacity:.6;">…</div>';
        loadLazyScript(src).then(() => {
            if (!box.isConnected) return;
            box.innerHTML = '';
            const host = document.createElement('div');
            box.appendChild(host);
            fn({ querySelector: s => (s === '.window-body' ? host : host.querySelector(s)) });
        }).catch(() => { box.textContent = '⚠️'; });
    },

    renderAuto: function (box) {
        const cfg = Personalization.getAuto();
        const names = Object.keys(typeof Themes !== 'undefined' ? Themes : {});
        const labels = this.slotLabels();
        const rows = Personalization.SLOTS.map(sl =>
            '<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' + labels[sl] +
            '<select data-slot="' + sl + '" style="' + this.sel + '">' +
            names.map(n => '<option value="' + this.esc(n) + '"' + (cfg.map[sl] === n ? ' selected' : '') + '>' + this.esc(n.replace('Berke', '')) + '</option>').join('') +
            '</select></label>').join('');
        box.innerHTML = '<label style="display:flex;align-items:center;gap:8px;margin-bottom:10px;"><input type="checkbox" id="pz-auto-on"' + (cfg.enabled ? ' checked' : '') + '> ' +
            tl('l.personalization.change_theme_automatically_by_time_o') + '</label>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' + rows + '</div>' +
            '<p style="opacity:.6;font-size:12px;margin-top:10px;">' + tl('l.personalization.if_you_pick_a_theme_manually_it_stay') + '</p>';
        const save = () => {
            const map = {};
            box.querySelectorAll('[data-slot]').forEach(s => map[s.dataset.slot] = s.value);
            Personalization.setAuto({ enabled: box.querySelector('#pz-auto-on').checked, map: map });
        };
        box.querySelector('#pz-auto-on').onchange = save;
        box.querySelectorAll('[data-slot]').forEach(s => s.onchange = save);
    },

    renderFeel: function (box) {
        const curCursor = Personalization._get(Personalization.KEY_CURSOR, 'default');
        const curClick = Personalization._get(Personalization.KEY_CLICK, 'off');
        const chip = (attr, id, label, active) => '<button ' + attr + '="' + id + '" style="' + this.btn + (active ? 'outline:2px solid var(--accent-color,#00D4FF);' : '') + '">' + this.esc(label) + '</button>';
        box.innerHTML = '<div style="margin-bottom:6px;">' + tl('l.personalization.cursor_pack') + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">' +
            Object.keys(Personalization.CURSORS).map(id => chip('data-cursor', id, this.cursorName(id), id === curCursor)).join('') + '</div>' +
            '<div style="margin-bottom:6px;">' + tl('l.personalization.click_sound') + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
            Object.keys(Personalization.CLICKS).map(id => chip('data-click', id, this.clickName(id), id === curClick)).join('') + '</div>' +
            '<label style="display:flex;align-items:center;gap:10px;">' + tl('l.personalization.volume') +
            '<input type="range" id="pz-vol" min="0" max="1" step="0.05" value="' + Personalization.getClickVolume() + '" style="flex:1;"></label>';
        box.querySelectorAll('[data-cursor]').forEach(b => b.onclick = () => { Personalization.applyCursor(b.dataset.cursor); this.renderFeel(box); });
        box.querySelectorAll('[data-click]').forEach(b => b.onclick = () => { Personalization.setClick(b.dataset.click); this.renderFeel(box); });
        box.querySelector('#pz-vol').onchange = e => { Personalization._set(Personalization.KEY_CLICK_VOL, e.target.value); Personalization.playClick(); };
    },

    renderPack: function (box, win) {
        box.innerHTML = '<label style="display:block;margin-bottom:6px;">' + tl('l.personalization.pack_name') + '</label>' +
            '<input id="pz-name" maxlength="40" value="' + this.esc(tl('l.personalization.my_theme_pack')) + '" style="' + this.sel + 'width:100%;box-sizing:border-box;margin-bottom:10px;">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">' +
            '<button id="pz-exp-file" style="' + this.btn + '">📥 ' + tl('l.personalization.download_as_file') + '</button>' +
            '<button id="pz-exp-code" style="' + this.btn + '">📋 ' + tl('l.personalization.copy_share_code') + '</button></div>' +
            '<div style="margin-bottom:6px;">' + tl('l.personalization.import_paste_code_or_choose_file') + '</div>' +
            '<textarea id="pz-code" rows="4" placeholder="BOS1:..." style="' + this.sel + 'width:100%;box-sizing:border-box;font-family:monospace;"></textarea>' +
            '<div style="display:flex;gap:8px;margin-top:8px;">' +
            '<button id="pz-imp-code" style="' + this.btn + '">✅ ' + tl('l.personalization.apply_from_code') + '</button>' +
            '<input type="file" id="pz-file" accept=".json,.berketheme" style="display:none">' +
            '<button id="pz-imp-file" style="' + this.btn + '">📤 ' + tl('l.personalization.apply_from_file') + '</button></div>' +
            '<p id="pz-msg" style="font-size:12px;opacity:.8;min-height:16px;margin-top:10px;"></p>';
        const msg = (m) => { box.querySelector('#pz-msg').textContent = m; };
        const pack = () => Personalization.buildPack(box.querySelector('#pz-name').value);
        box.querySelector('#pz-exp-file').onclick = () => {
            const blob = new Blob([JSON.stringify(pack(), null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = url; a.download = 'berkeos-themepack.json'; a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        box.querySelector('#pz-exp-code').onclick = () => {
            const code = Personalization.toCode(pack());
            box.querySelector('#pz-code').value = code;
            const done = () => msg(tl('l.personalization.code_copied_send_it_to_a_friend_via'));
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, () => msg(tl('l.personalization.could_not_copy_copy_the_code_from_th')));
            else msg(tl('l.personalization.copy_the_code_from_the_box'));
        };
        const apply = (text) => {
            let parsed;
            try { parsed = Personalization.parsePack(text); }
            catch (e) { msg(tl('l.personalization.invalid_theme_pack')); return; }
            msg(tl('l.personalization.applying_name_the_page_will_reload', { name: parsed.name }));
            Personalization.applyPack(parsed);
        };
        box.querySelector('#pz-imp-code').onclick = () => apply(box.querySelector('#pz-code').value);
        box.querySelector('#pz-imp-file').onclick = () => box.querySelector('#pz-file').click();
        box.querySelector('#pz-file').onchange = e => {
            const f = e.target.files[0];
            if (!f) return;
            if (f.size > 200000) { msg(tl('l.personalization.file_is_too_large')); return; }
            const r = new FileReader();
            r.onload = ev => apply(ev.target.result);
            r.readAsText(f);
        };
    }
};

function setupPersonalization(win) {
    PersonalizationUI.render(win);
}
