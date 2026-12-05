const SettingsBackup = (function () {
    const TYPE = 'settings-backup', VERSION = 1, MAX_VALUE = 1.5 * 1024 * 1024, MAX_FILE = 8 * 1024 * 1024;
    const PREV_KEY = 'berkeos_settings_prev_backup';
    const KEY_OK = /^berkeos[._][A-Za-z0-9_.\-]{1,120}$/;
    const DENY = [
        /_enc(_|$)/, /api_key/, /vault/, /passkey/, /root_secret/, /^berkeos_secure/, /users_v1/, /^berkeos_users/, /login_fails/, /boot_attempts/,
        /_cache(_|$)/, /openrouter_models/, /^berkeos_dynmodels_/, /^berkeos_scanmodels_/, /_history$/, /^berkeos_clipboard/, /^berkeos_youtube_(data|history|creator|cache)/,
        /cloud_meta/, /perm_log/, /sticky_notes/, /^berkeos_todos/, /spreadsheet/, /calendar_events/, /^berkeos_alarms/, /bookmarks/, /berkecoin/,
        /^berkeos_userbridge_inbox_/, /tokens_by_provider|cost_by_provider|total_tokens|total_cost/, /^berkeos_(session_clean|safe_next|boot_target|boot_resume|net_state)$/,
        /^berkeos_(installed|installed_packages|plugin_widgets|install_date|edition|active_user|user|bios_settings|dw_state|dw_history|music_playlist_meta)$/,
        /^berkeos_win_/, /^berkeos_widgets_/, /^berkeos_desktops$/, /^berkeos_icon_positions$/, /^berkeos_weather_loc$/, /^berkeos_notif_history$/, /^berkeos_settings_prev_backup$/, /^berkeos_auto_backup_(data|ts|list)$/
    ];
    const denied = (base) => DENY.some(r => r.test(base));
    const tt = (k, fb, vars) => (typeof t === 'function' ? t(k, fb, vars) : fb);

    function prefix() { try { return (typeof SystemUsers !== 'undefined') ? SystemUsers.prefix() : ''; } catch (e) { return ''; } }
    function username() { try { return (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : 'Berke'; } catch (e) { return 'Berke'; } }

    function collect() {
        const p = prefix(), out = { device: {}, user: {}, skipped: 0, big: 0 };
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i); if (!k) continue;
            let scope = null, base = k;
            if (p && k.indexOf(p) === 0 && KEY_OK.test(k.slice(p.length))) { scope = 'user'; base = k.slice(p.length); }
            else if (/^berkeos[._]/.test(k)) { scope = 'device'; }
            if (!scope || !KEY_OK.test(base)) continue;
            if (denied(base)) { out.skipped++; continue; }
            const v = localStorage.getItem(k);
            if (v == null) continue;
            if (v.length > MAX_VALUE) { out.big++; continue; }
            out[scope][base] = v;
        }
        return out;
    }

    function build() {
        const c = collect();
        return {
            data: {
                app: 'BerkeOS', type: TYPE, version: VERSION, created: new Date().toISOString(),
                lang: (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr', user: username(),
                device: c.device, user_scope: c.user
            },
            count: Object.keys(c.device).length + Object.keys(c.user).length, skipped: c.skipped, big: c.big
        };
    }

    function download(name, text) {
        const blob = new Blob([text], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    function notify(msg, icon) {
        if (typeof showNotification === 'function') showNotification(tt('settings.bk_title', 'Ayar yedeği'), msg, icon || '💾');
    }

    function exportAll() {
        const b = build();
        const day = new Date().toISOString().slice(0, 10);
        download('berkeos-settings-' + day + '.json', JSON.stringify(b.data, null, 2));
        notify(tt('settings.bk_exported', null, { n: b.count }) + (b.big ? ' ' + tt('settings.bk_big_skipped', null, { n: b.big }) : ''), '✅');
        return b;
    }

    function validate(text) {
        let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, reason: 'json' }; }
        if (!o || o.app !== 'BerkeOS' || o.type !== TYPE) return { ok: false, reason: 'type' };
        if (typeof o.version !== 'number' || o.version > VERSION) return { ok: false, reason: 'version' };
        const clean = (src) => {
            const r = {}; let n = 0;
            if (!src || typeof src !== 'object' || Array.isArray(src)) return { r, n };
            Object.keys(src).forEach(k => {
                const v = src[k];
                if (k === '__proto__' || !KEY_OK.test(k) || denied(k) || typeof v !== 'string' || v.length > MAX_VALUE) return;
                r[k] = v; n++;
            });
            return { r, n };
        };
        const d = clean(o.device), u = clean(o.user_scope);
        if (!d.n && !u.n) return { ok: false, reason: 'empty' };
        return { ok: true, device: d.r, user: u.r, count: d.n + u.n, created: o.created || '', from: o.user || '' };
    }

    function apply(v) {
        let undo = false;
        try { localStorage.removeItem(PREV_KEY); localStorage.setItem(PREV_KEY, JSON.stringify(build().data)); undo = true; } catch (e) {}
        const p = prefix();
        Object.keys(v.device).forEach(k => { try { localStorage.setItem(k, v.device[k]); } catch (e) {} });
        Object.keys(v.user).forEach(k => { try { localStorage.setItem(p + k, v.user[k]); } catch (e) {} });
        return undo;
    }

    function reloadSoon() { setTimeout(() => { try { location.reload(); } catch (e) {} }, 1300); }

    function importFile(file) {
        if (!file) return;
        if (file.size > MAX_FILE) { notify(tt('settings.bk_invalid', 'Geçersiz ayar dosyası.'), '⚠️'); return; }
        const rd = new FileReader();
        rd.onload = async () => {
            const v = validate(String(rd.result || ''));
            if (!v.ok) { notify(tt('settings.bk_invalid_' + v.reason, tt('settings.bk_invalid', 'Geçersiz ayar dosyası.')), '⚠️'); return; }
            let go = true;
            if (typeof osDialog === 'function') {
                const when = v.created ? new Date(v.created).toLocaleString() : '—';
                go = await osDialog({
                    icon: '💾', title: tt('settings.bk_confirm_title', 'Ayarlar içe aktarılsın mı?'),
                    message: tt('settings.bk_confirm_msg', null, { n: v.count, date: when }),
                    buttons: [{ label: tt('common.cancel', 'İptal'), value: false }, { label: tt('settings.bk_confirm_ok', 'İçe aktar'), value: true, variant: 'primary' }],
                    cancelValue: false
                });
            }
            if (!go) return;
            const undo = apply(v);
            notify(tt('settings.bk_applied', null, { n: v.count }) + (undo ? '' : ' ' + tt('settings.bk_no_undo', 'Geri alma kopyası saklanamadı.')), '✅');
            reloadSoon();
        };
        rd.onerror = () => notify(tt('settings.bk_invalid', 'Geçersiz ayar dosyası.'), '⚠️');
        rd.readAsText(file);
    }

    function pickAndImport() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.style.display = 'none';
        document.body.appendChild(inp);
        inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); importFile(f); });
        inp.click();
    }

    function hasUndo() { try { return !!localStorage.getItem(PREV_KEY); } catch (e) { return false; } }
    function undo() {
        let raw = null; try { raw = localStorage.getItem(PREV_KEY); } catch (e) {}
        const v = raw ? validate(raw) : { ok: false };
        if (!v.ok) { notify(tt('settings.bk_no_undo_data', 'Geri alınacak bir kopya yok.'), '⚠️'); return false; }
        const p = prefix();
        Object.keys(v.device).forEach(k => { try { localStorage.setItem(k, v.device[k]); } catch (e) {} });
        Object.keys(v.user).forEach(k => { try { localStorage.setItem(p + k, v.user[k]); } catch (e) {} });
        try { localStorage.removeItem(PREV_KEY); } catch (e) {}
        notify(tt('settings.bk_undone', 'Önceki ayarlar geri yüklendi.'), '✅');
        reloadSoon(); return true;
    }


    const AB_ON = 'berkeos_auto_backup', AB_LIST = 'berkeos_auto_backup_list', AB_EVERY = 24 * 3600 * 1000, AB_KEEP = 7;
    function autoOn() { try { return localStorage.getItem(AB_ON) === 'on'; } catch (e) { return false; } }
    function autoList() {
        try { const a = JSON.parse(localStorage.getItem(AB_LIST) || '[]'); return Array.isArray(a) ? a.filter(x => x && typeof x.ts === 'number' && typeof x.data === 'string') : []; } catch (e) { return []; }
    }
    function autoTime() { const l = autoList(); return l.length ? l[l.length - 1].ts : 0; }
    function autoRun(force) {
        if (!autoOn()) return false;
        if (!force && Date.now() - autoTime() < AB_EVERY) return false;
        const list = autoList(); list.push({ ts: Date.now(), data: JSON.stringify(build().data) });
        while (list.length > AB_KEEP) list.shift();
        for (;;) {
            try { localStorage.setItem(AB_LIST, JSON.stringify(list)); return true; } catch (e) { if (list.length <= 1) return false; list.shift(); }
        }
    }
    function setAuto(on) { try { localStorage.setItem(AB_ON, on ? 'on' : 'off'); if (!on) { localStorage.removeItem(AB_LIST); localStorage.removeItem('berkeos_auto_backup_data'); localStorage.removeItem('berkeos_auto_backup_ts'); } } catch (e) {} if (on) autoRun(true); }
    function autoRestore(ts) {
        const l = autoList(); const it = ts ? l.find(x => x.ts === +ts) : l[l.length - 1];
        const v = it ? validate(it.data) : { ok: false };
        if (!v.ok) { notify(tt('settings.bk_no_undo_data', 'Geri alınacak bir kopya yok.'), '⚠️'); return false; }
        apply(v);
        notify(tt('settings.bk_auto_restored', 'Otomatik yedek geri yüklendi. Yenileniyor…'), '✅');
        reloadSoon(); return true;
    }
    function autoRestoreSel() { const el = document.getElementById('bk-auto-sel'); return autoRestore(el ? el.value : 0); }
    function uiAuto(on) { setAuto(on); const s = document.getElementById('settings-backup-section'); if (s) s.outerHTML = renderSettings(); }
    function uiAutoNow() { autoRun(true); const s = document.getElementById('settings-backup-section'); if (s) s.outerHTML = renderSettings(); }
    setTimeout(() => autoRun(false), 6000);
    setInterval(() => autoRun(false), 3600 * 1000);

    function renderSettings() {
        const E = (s) => (typeof LiteUI !== 'undefined' ? LiteUI.esc(s) : s), ic = (n) => IconSettings.render(n, { size: 15 });
        const b = 'padding:9px 16px;font-size:13px;display:inline-flex;align-items:center;gap:6px;';
        return `<div class="settings-section" id="settings-backup-section">
            <h4 data-keys="yedek backup dışa içe aktar export import sicherung sauvegarde otomatik automatic">${IconSettings.render('database', { size: 16 })} ${E(tt('settings.bk_h', 'Ayar Yedeği'))}</h4>
            <div style="color:#888;font-size:11.5px;line-height:1.5;margin-bottom:10px;">${E(tt('settings.bk_desc', 'Tema, duvar kağıdı, canlı duvar kağıdı, görev çubuğu, Başlat, widget, kısayol, dil ve diğer tüm ayarları tek bir JSON dosyasına aktar; başka bir tarayıcıda ya da sıfırlamadan sonra geri yükle.'))}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-primary" style="${b}" onclick="SettingsBackup.exportAll()">${ic('download')} ${E(tt('settings.bk_export', 'Tüm ayarları dışa aktar'))}</button>
                <button class="btn-secondary" style="${b}" onclick="SettingsBackup.pickAndImport()">${ic('upload')} ${E(tt('settings.bk_import', 'Ayarları içe aktar'))}</button>
                ${hasUndo() ? `<button class="btn-secondary" style="${b}" onclick="SettingsBackup.undo()">${ic('refresh')} ${E(tt('settings.bk_undo', 'Son içe aktarmayı geri al'))}</button>` : ''}
            </div>
            <div style="color:#888;font-size:11.5px;line-height:1.5;margin-top:10px;">${E(tt('settings.bk_excluded', 'Yedeğe girmeyenler: şifreli API anahtarları (Groq, YouTube, görsel), parola kasası, passkey, hesaplar, dosyalar ve uygulama verileri (notlar, takvim, YouTube verisi, BerkeCoin). 1,5 MB üstü tek değerler (ör. fotoğraf duvar kağıdı) atlanır. İçe aktarınca sayfa yenilenir.'))}</div>
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.07);">
                <label data-sl="1" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;"><input type="checkbox" ${autoOn() ? 'checked' : ''} onchange="SettingsBackup.uiAuto(this.checked)"> ${ic('clock')} ${E(tt('settings.bk_auto', 'Günlük otomatik yedek'))}</label>
                <div style="color:#888;font-size:11.5px;line-height:1.5;margin-top:4px;">${E(tt('settings.bk_auto_desc', 'Ayarların son kopyası günde bir kez, son 7 kopya bu tarayıcıda saklanır; tarayıcı verisi silinirse işe yaramaz, bu yüzden dışa aktarmayı da unutma.'))}</div>
                ${autoOn() ? (() => { const l = autoList().slice().reverse(); return `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
                    <span style="color:#888;font-size:11.5px;">${E(l.length ? tt('settings.bk_auto_n', '{n} kopya', { n: l.length }) : tt('settings.bk_auto_none', 'Henüz yedek alınmadı'))}</span>
                    ${l.length ? `<select id="bk-auto-sel" style="background:rgba(255,255,255,0.06);color:#ddd;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:5px 8px;font-size:12px;">${l.map(x => `<option value="${x.ts}">${E(new Date(x.ts).toLocaleString())}</option>`).join('')}</select>
                    <button class="btn-secondary" style="padding:5px 12px;font-size:11.5px;" onclick="SettingsBackup.autoRestoreSel()">${E(tt('settings.bk_auto_restore', 'Yedekten geri yükle'))}</button>` : ''}
                    <button class="btn-secondary" style="padding:5px 12px;font-size:11.5px;" onclick="SettingsBackup.uiAutoNow()">${E(tt('settings.bk_auto_now', 'Şimdi yedekle'))}</button></div>`; })() : ''}
            </div>
        </div>`;
    }

    return { exportAll, importFile, pickAndImport, validate, build, collect, apply, undo, hasUndo, renderSettings, autoRun, autoRestore, autoRestoreSel, autoList, uiAuto, uiAutoNow, setAuto, autoOn, _denied: denied, FORMAT: TYPE, VERSION };
})();
if (typeof window !== 'undefined') window.SettingsBackup = SettingsBackup;
if (typeof module !== 'undefined' && module.exports) module.exports = SettingsBackup;
