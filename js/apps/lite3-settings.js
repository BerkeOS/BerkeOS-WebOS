const Lite3Settings = {
    host: null, capturing: null,
    esc: (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    render: function (body) {
        this.host = body;
        const SM = ShortcutManager, conf = SM.conf(), E = this.esc;
        const sec = 'background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:12px;margin:10px 0';
        const btn = 'padding:5px 10px;border:0;border-radius:6px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer';
        const acts = Object.keys(SM.ACTIONS).map(id => {
            const c = SM.comboOf(id);
            return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0"><span style="flex:1">${E(SM.ACTIONS[id].label())}</span><button data-cap="${id}" style="${btn};min-width:110px">${E(c || tl('l.lite3_settings.none'))}</button><button data-rst="${id}" style="${btn}" title="reset">↺</button></div>`;
        }).join('');
        const custom = conf.custom.map((c, i) => `<div style="display:flex;align-items:center;gap:8px;padding:4px 0"><b style="min-width:110px">${E(c.combo)}</b><span style="flex:1;opacity:.85">${E(c.target)}</span><button data-del="${i}" style="${btn}">✕</button></div>`).join('') || `<div style="opacity:.6;padding:4px 0">${E(tl('l.lite3_settings.no_custom_shortcuts_yet'))}</div>`;
        const accOn = AccentFromWallpaper.enabled();
        const sp = (typeof Spotlight !== 'undefined') ? Spotlight.conf() : { on: false, size: 320, strength: 22, color: 'white' };
        body.innerHTML = `<div style="height:100%;overflow:auto;padding:4px 16px 16px;color:#fff;font:14px system-ui,sans-serif;background:transparent">
          <div style="${sec}"><div style="font-weight:600;margin-bottom:6px">⌨️ ${E(tl('l.lite3_settings.shortcuts'))}</div>${acts}
            <div style="opacity:.6;font-size:12px;margin-top:6px">${E(tl('l.lite3_settings.click_a_button_then_press_the_new_co'))}</div></div>
          <div style="${sec}"><div style="font-weight:600;margin-bottom:6px">➕ ${E(tl('l.lite3_settings.custom_shortcuts'))}</div>${custom}
            <div style="display:flex;gap:6px;margin-top:8px"><button class="l3-newcap" style="${btn};min-width:110px">${E(tl('l.lite3_settings.combo'))}</button><input class="l3-target" placeholder="${E(tl('l.lite3_settings.app_id_name_address'))}" style="flex:1;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff"><button class="l3-add" style="${btn};background:var(--accent-color,#00D4FF);color:#000">＋</button></div><div class="l3-msg" style="min-height:16px;margin-top:4px;color:#ff9a9a;font-size:12px"></div></div>
          <div style="${sec}"><div style="font-weight:600;margin-bottom:6px">🎨 ${E(tl('l.lite3_settings.accent_color'))}</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="l3-acc" style="${btn}">${E(tl('l.lite3_settings.extract_from_wallpaper'))}</button><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="l3-acc-auto" ${accOn ? 'checked' : ''}> ${E(tl('l.lite3_settings.apply_automatically_at_startup'))}</label><span class="l3-sw" style="width:22px;height:22px;border-radius:50%;background:var(--accent-color,#00D4FF);border:2px solid #fff"></span></div><div class="l3-accmsg" style="font-size:12px;opacity:.7;margin-top:4px"></div></div>
          <div style="${sec}"><div style="font-weight:600;margin-bottom:6px">💡 ${E(tl('l.lite3_settings.spotlight_light'))}</div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="l3-sp-on" ${sp.on ? 'checked' : ''}> ${E(tl('l.lite3_settings.light_that_follows_the_mouse'))}</label>
              <select class="l3-sp-color" style="padding:5px;border-radius:6px;background:rgba(0,0,0,.4);color:#fff;border:1px solid rgba(255,255,255,.2)">${[['white', tl('l.lite3_settings.white')], ['warm', tl('l.lite3_settings.warm')], ['accent', tl('l.lite3_settings.accent')]].map(c => `<option value="${c[0]}" ${sp.color === c[0] ? 'selected' : ''}>${E(c[1])}</option>`).join('')}</select></div>
            <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span style="min-width:90px">${E(tl('l.lite3_settings.size'))}</span><input type="range" class="l3-sp-size" min="120" max="700" step="10" value="${sp.size}" style="flex:1"></div>
            <div style="display:flex;gap:8px;align-items:center;margin-top:4px"><span style="min-width:90px">${E(tl('l.lite3_settings.intensity'))}</span><input type="range" class="l3-sp-str" min="3" max="60" step="1" value="${sp.strength}" style="flex:1"></div>
            <div style="opacity:.6;font-size:12px;margin-top:6px">${E(tl('l.lite3_settings.the_light_is_drawn_above_the_wallpap'))}</div></div>
          <div style="${sec}"><div style="font-weight:600;margin-bottom:6px">🧩 ${E(tl('l.lite3_settings.widget_positions'))}</div>
            <button class="l3-wdnd-reset" style="${btn}">↺ ${E(tl('l.lite3_settings.back_to_default_layout'))}</button>
            <div style="opacity:.6;font-size:12px;margin-top:6px">${E(tl('l.lite3_settings.right_click_the_desktop_then_drag_wi'))}</div></div></div>`;
        const $ = (s) => body.querySelector(s);
        const capture = (done) => {
            if (this.capturing) return; SM._capturing = true;
            const h = (e) => {
                e.preventDefault(); e.stopPropagation();
                if (e.key === 'Escape') { end(null); return; }
                if (e.key === 'Delete' || e.key === 'Backspace') { end(''); return; }
                const c = SM.fromEvent(e); if (c) end(c);
            };
            const end = (v) => { document.removeEventListener('keydown', h, true); this.capturing = null; setTimeout(() => { SM._capturing = false; }, 50); done(v); };
            this.capturing = h; document.addEventListener('keydown', h, true);
        };
        body.querySelectorAll('[data-cap]').forEach(b => b.onclick = () => { b.textContent = '…'; capture((c) => { if (c !== null) { SM.conf().actions[b.dataset.cap] = c; SM.save(); } this.render(body); }); });
        body.querySelectorAll('[data-rst]').forEach(b => b.onclick = () => { delete SM.conf().actions[b.dataset.rst]; SM.save(); this.render(body); });
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { SM.conf().custom.splice(+b.dataset.del, 1); SM.save(); this.render(body); });
        let newCombo = '';
        const nc = $('.l3-newcap'); nc.onclick = () => { nc.textContent = '…'; capture((c) => { newCombo = c || ''; nc.textContent = newCombo || tl('l.lite3_settings.combo'); }); };
        $('.l3-target').addEventListener('keydown', e => e.stopPropagation());
        $('.l3-add').onclick = () => {
            const target = $('.l3-target').value.trim(), msg = $('.l3-msg');
            if (!newCombo || !target) { msg.textContent = tl('l.lite3_settings.a_combo_and_a_target_are_required'); return; }
            if (!newCombo.includes('+') && !/^F\d+$/.test(newCombo)) { msg.textContent = tl('l.lite3_settings.use_at_least_one_modifier_ctrl_alt_s'); return; }
            const r = RunDialog.resolve(target);
            if (!r || r.kind === 'none') { msg.textContent = tl('l.lite3_settings.target_not_found'); return; }
            const used = Object.keys(SM.ACTIONS).some(id => SM.comboOf(id) === newCombo) || SM.conf().custom.some(c => c.combo === newCombo);
            if (used) { msg.textContent = tl('l.lite3_settings.this_combo_is_already_in_use'); return; }
            SM.conf().custom.push({ combo: newCombo, target }); SM.save(); this.render(body);
        };
        $('.l3-acc').onclick = async () => { const r = await AccentFromWallpaper.apply(); $('.l3-accmsg').textContent = r ? r : tl('l.lite3_settings.could_not_extract_a_color'); $('.l3-sw').style.background = r || ''; };
        $('.l3-acc-auto').onchange = (e) => AccentFromWallpaper.setEnabled(e.target.checked);
        $('.l3-sp-on').onchange = (e) => { if (typeof Spotlight !== 'undefined') Spotlight.set({ on: e.target.checked }); };
        $('.l3-sp-color').onchange = (e) => { if (typeof Spotlight !== 'undefined') Spotlight.set({ color: e.target.value }); };
        $('.l3-sp-size').oninput = (e) => { if (typeof Spotlight !== 'undefined') Spotlight.set({ size: +e.target.value }); };
        $('.l3-sp-str').oninput = (e) => { if (typeof Spotlight !== 'undefined') Spotlight.set({ strength: +e.target.value }); };
        $('.l3-wdnd-reset').onclick = () => { if (typeof WidgetDnD !== 'undefined') WidgetDnD.reset(); };
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('lite3settings', { setup: (win, body) => Lite3Settings.render(body), teardown: () => Lite3Settings.teardown() });
