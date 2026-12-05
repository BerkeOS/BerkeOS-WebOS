const AccountCenter = (function () {
    'use strict';
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s)) : String(s);
    const user = () => SystemUsers.activeUser();
    const MIN_PW = 4;

    function fmtDate(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return esc(iso);
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        return d.toLocaleDateString(loc, { year: 'numeric', month: 'long', day: 'numeric' });
    }
    function fmtDateTime(iso) {
        if (!iso) return t('acct.never_signed_in', 'Hiç giriş yapmadı');
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        return d.toLocaleString(loc);
    }
    function styleName(v) {
        return ({ apple: 'Apple', win11: 'Windows 11', bar2: 'BerkeOS Bar 2', aurora: 'BerkeOS Aurora', berke: 'BerkeOS' })[v] || 'BerkeOS';
    }

    function render() {
        const u = user();
        if (!u) return `<h3>👤 ${esc(t('acct.my_account', 'Hesabım'))}</h3>`;
        const installISO = localStorage.getItem('berkeos_install_date') || u.created || '';
        const theme = (BerkeOS.store && BerkeOS.store.theme) || localStorage.getItem('berkeos_theme') || '—';
        const edition = localStorage.getItem('berkeos_edition') || 'Pro';
        const hasPw = !!u.password;
        let tbStyle = 'berke'; try { tbStyle = localStorage.getItem('berkeos_taskbar_style') || 'berke'; } catch (e) {}
        const info = [
            [t('acct.username', 'Kullanıcı adı'), esc(u.name)],
            [t('acct.account_type', 'Hesap türü'), esc(u.role || '—')],
            [t('acct.installed_on', 'Kurulma tarihi'), esc(fmtDate(installISO))],
            [t('acct.last_signin', 'Son giriş'), esc(fmtDateTime(u.lastLogin))],
            [t('acct.theme', 'Tema'), esc(theme)],
            [t('acct.edition', 'Sürüm'), 'BerkeOS ' + esc(edition)],
            [t('acct.taskbar', 'Alt bar'), esc(styleName(tbStyle))],
            [t('acct.password', 'Şifre'), esc(hasPw ? t('acct.set', 'Ayarlı') : t('acct.none', 'Yok'))]
        ];
        const inp = (id, ph) => `<input type="password" id="${id}" placeholder="${esc(ph)}" autocomplete="off" style="width:100%;box-sizing:border-box;padding:9px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;font-size:13px;outline:none;margin-top:8px;">`;
        return `
            <h3>👤 ${esc(t('acct.my_account', 'Hesabım'))}</h3>
            <p class="settings-tab-desc">${esc(t('acct.your_account_details_profile_picture', 'Hesap bilgilerin, profil resmin ve şifren.'))}</p>
            <div class="settings-section">
                <h4>${IconSettings.render('star', { size: 16 })} ${esc(t('acct.profile', 'Profil'))}</h4>
                <div style="display:flex;align-items:center;gap:16px;margin-top:12px;flex-wrap:wrap;">
                    <div class="ac-avatar">${AvatarUtil.html(u.avatar, 'ac-av')}</div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        <div style="color:#fff;font-size:16px;font-weight:600;">${esc(u.displayName || u.name)}</div>
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                            <input id="ac-dname" value="${esc(u.displayName || '')}" maxlength="24" placeholder="${esc(t('acct.display_name', 'Görünen ad'))}" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;font-size:12.5px;outline:none;width:150px;">
                            <button class="btn-secondary" style="padding:6px 12px;font-size:12.5px;" onclick="AccountCenter.saveDisplayName()">✓ ${esc(t('acct.save_name', 'Adı kaydet'))}</button>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            <button class="btn-secondary" style="padding:6px 14px;font-size:12.5px;" onclick="AccountCenter.changeAvatar()">📷 ${esc(t('acct.change_picture', 'Resmi değiştir'))}</button>
                            <button class="btn-secondary" style="padding:6px 14px;font-size:12.5px;" onclick="AccountCenter.removeAvatar()">✕ ${esc(t('acct.remove_picture', 'Resmi kaldır'))}</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="settings-section">
                <h4>${IconSettings.render('folder', { size: 16 })} ${esc(t('acct.account_info', 'Hesap Bilgileri'))}</h4>
                <div class="settings-info-grid" style="margin-top:10px;">
                    ${info.map(([k, v]) => `<div class="settings-info-card"><div class="settings-info-key">${esc(k)}</div><div class="settings-info-val">${v}</div></div>`).join('')}
                </div>
            </div>
            ${(typeof PasskeyLogin !== 'undefined' && hasPw) ? PasskeyLogin.accountSectionHtml(u.name, hasPw) : ''}
            <div class="settings-section">
                <h4>${IconSettings.render('lock', { size: 16 })} ${esc(t('acct.change_password', 'Şifre Değiştir'))}</h4>
                <p style="color:#888;font-size:12px;margin:6px 0 0;">${esc(hasPw ? t('acct.you_must_enter_your_current', 'Şifreni değiştirmek için önce şu anki şifreni girmelisin.') : t('acct.you_have_no_password_yet', 'Henüz şifren yok. Aşağıdan bir şifre belirleyebilirsin.'))}</p>
                <div style="max-width:360px;">
                    ${hasPw ? inp('ac-old', t('acct.current_password', 'Şu anki şifre')) : ''}
                    ${inp('ac-new', t('acct.new_password', 'Yeni şifre'))}
                    ${inp('ac-new2', t('acct.repeat_new_password', 'Yeni şifre (tekrar)'))}
                    <div id="ac-msg" style="min-height:18px;margin-top:8px;font-size:12.5px;"></div>
                    <button class="btn-primary" style="padding:8px 18px;margin-top:6px;" onclick="AccountCenter.changePassword()">${esc(t('acct.update_password', 'Şifreyi Güncelle'))}</button>
                </div>
            </div>
            <div class="settings-section">
                <h4>${IconSettings.render('lock', { size: 16 })} ${esc(t('acct.password_hint', 'Şifre İpucu'))}</h4>
                <p style="color:#888;font-size:12px;margin:6px 0 0;">${esc(t('acct.shown_on_the_signin_screen', 'Şifreni yanlış girince giriş ekranında gösterilir. Şifrenin kendisini yazma!'))}</p>
                <div style="display:flex;gap:8px;margin-top:10px;max-width:420px;">
                    <input id="ac-hint" value="${esc(u.passwordHint || '')}" maxlength="60" style="flex:1;padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;font-size:13px;outline:none;">
                    <button class="btn-secondary" style="padding:8px 14px;font-size:12.5px;" onclick="AccountCenter.saveHint()">${esc(t('acct.save', 'Kaydet'))}</button>
                </div>
            </div>
            <div class="settings-section">
                <h4>${IconSettings.render('download', { size: 16 })} ${esc(t('acct.settings_backup', 'Ayar Yedeği'))}</h4>
                <p style="color:#888;font-size:12px;margin:6px 0 0;">${esc(t('acct.download_or_restore_your_theme', 'Tema, görünüm, alt bar ve uygulama ayarlarını JSON olarak indir veya geri yükle. Şifre ve API anahtarları yedeğe girmez.'))}</p>
                <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                    <button class="btn-primary" style="padding:8px 16px;" onclick="AccountCenter.exportBackup()">📥 ${esc(t('acct.download_backup', 'Yedeği İndir'))}</button>
                    <button class="btn-secondary" style="padding:8px 16px;" onclick="AccountCenter.importBackup()">📤 ${esc(t('acct.restore_from_backup', 'Yedekten Geri Yükle'))}</button>
                </div>
                <div id="ac-bk-msg" style="min-height:18px;margin-top:8px;font-size:12.5px;"></div>
            </div>
            <div class="settings-section">
                <h4>${IconSettings.render('trash', { size: 16 })} ${esc(t('acct.delete_account', 'Hesabı Sil'))}</h4>
                ${u.name === 'Berke'
                    ? `<p style="color:#888;font-size:12px;margin:6px 0 0;">${esc(t('acct.the_main_administrator_account_berke', 'Ana yönetici hesabı (Berke) silinemez.'))}</p>`
                    : `<p style="color:#ff9b9b;font-size:12px;margin:6px 0 0;">${esc(t('acct.all_files_and_settings_of', 'Bu hesabın tüm dosyaları ve ayarları kalıcı olarak silinir. Geri alınamaz.'))}</p>
                       <div style="max-width:360px;">
                           ${hasPw ? inp('ac-del-pw', t('acct.enter_your_password', 'Şifreni gir')) : ''}
                           <div id="ac-del-msg" style="min-height:18px;margin-top:8px;font-size:12.5px;color:#ff6b6b;"></div>
                           <button class="btn-secondary" style="padding:8px 16px;margin-top:6px;border-color:#ff6b6b;color:#ff9b9b;" onclick="AccountCenter.deleteAccount()">🗑️ ${esc(t('acct.delete_account_permanently', 'Hesabı Kalıcı Olarak Sil'))}</button>
                       </div>`}
            </div>`;
    }

    const msg = (text, ok) => { const el = document.getElementById('ac-msg'); if (el) { el.style.color = ok ? '#4ade80' : '#ff6b6b'; el.textContent = text; } };

    function changePassword() {
        const u = user(); if (!u) return;
        const old = (document.getElementById('ac-old') || {}).value || '';
        const n1 = document.getElementById('ac-new').value, n2 = document.getElementById('ac-new2').value;
        if (u.password && !SystemUsers.verifyPassword(u.name, old)) return msg(t('acct.current_password_is_wrong', 'Şu anki şifre yanlış.'), false);
        if (n1.length < MIN_PW) return msg(t('acct.the_new_password_must_be', 'Yeni şifre en az {MIN_PW} karakter olmalı.', {MIN_PW}), false);
        if (n1 !== n2) return msg(t('acct.the_new_passwords_do_not', 'Yeni şifreler eşleşmiyor.'), false);
        if (u.password && n1 === old) return msg(t('acct.the_new_password_cannot_be', 'Yeni şifre eskisiyle aynı olamaz.'), false);
        try { SystemUsers.setPassword(u.name, n1); }
        catch (e) { return msg(t('acct.could_not_save_storage_may', 'Kaydedilemedi (depolama dolu olabilir).'), false); }
        ['ac-old', 'ac-new', 'ac-new2'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        msg(t('acct.password_updated', '✅ Şifre güncellendi.'), true);
        if (typeof showNotification === 'function') showNotification(t('acct.password_changed', '🔐 Şifre değişti'), t('acct.your_account_password_was_updated', 'Hesap şifren güncellendi.'), '🔐');
    }

    function afterAvatar() {
        try { SystemUsers._persist(); } catch (e) { if (typeof showNotification === 'function') showNotification('📷', t('acct.storage_full', 'Kaydedilemedi (depolama dolu olabilir).'), '⚠️'); return false; }
        if (typeof updateStartMenuUser === 'function') updateStartMenuUser();
        if (typeof renderSettingsSidebar === 'function') renderSettingsSidebar();
        if (typeof switchSettingsTab === 'function') switchSettingsTab('account');
        return true;
    }
    async function changeAvatar() {
        const u = user(); if (!u) return;
        const url = await AvatarUtil.pick(code => showNotification('📷', AvatarUtil.errorText(code), '⚠️'));
        if (!url) return;
        u.avatar = url; afterAvatar();
    }
    function removeAvatar() { const u = user(); if (!u) return; u.avatar = '👤'; afterAvatar(); }


    function saveDisplayName() {
        const u = user(); if (!u) return;
        const v = (document.getElementById('ac-dname').value || '').trim().slice(0, 24);
        const clean = (typeof Security !== 'undefined' && Security.sanitizeName) ? Security.sanitizeName(v) : v;
        SystemUsers.update(u.name, { displayName: clean || '' });
        if (typeof updateStartMenuUser === 'function') updateStartMenuUser();
        if (typeof renderSettingsSidebar === 'function') renderSettingsSidebar();
        if (typeof switchSettingsTab === 'function') switchSettingsTab('account');
    }
    function saveHint() {
        const u = user(); if (!u) return;
        const v = (document.getElementById('ac-hint').value || '').trim().slice(0, 60);
        SystemUsers.update(u.name, { passwordHint: v });
        if (typeof showNotification === 'function') showNotification('💡', t('acct.password_hint_saved', 'Şifre ipucu kaydedildi.'), '💡');
    }

    const SECRET_RE = /api_?key|token|secret|_enc|password|users_v1|login_fails|active_user|root_/i;
    function prefix() { return SystemUsers.prefix(); }
    function backupKeys() {
        const pre = prefix(), keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (SECRET_RE.test(k)) continue;
            if (pre ? k.startsWith(pre + 'berkeos_') : (k.startsWith('berkeos_'))) keys.push(k);
            else if (pre && k.startsWith('berkeos_')) keys.push(k);
        }
        return keys;
    }
    function exportBackup() {
        const u = user(); if (!u) return;
        const data = {};
        backupKeys().forEach(k => { data[k] = localStorage.getItem(k); });
        const out = { app: 'BerkeOS', type: 'settings-backup', version: 1, user: u.name, date: new Date().toISOString(), data };
        const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const el = document.createElement('a'); el.href = url; el.download = 'berkeos-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(el); el.click(); el.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        const m = document.getElementById('ac-bk-msg'); if (m) { m.style.color = '#4ade80'; m.textContent = t('acct.p1_settings_backed_up', '✅ {p1} ayar yedeklendi.', {p1: Object.keys(data).length}); }
    }
    function importBackup() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.style.display = 'none';
        document.body.appendChild(inp);
        inp.addEventListener('change', () => {
            const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
            const m = document.getElementById('ac-bk-msg');
            const fail = (txt) => { if (m) { m.style.color = '#ff6b6b'; m.textContent = txt; } };
            if (f.size > 2 * 1024 * 1024) return fail(t('acct.file_too_large', 'Dosya çok büyük.'));
            const r = new FileReader();
            r.onload = () => {
                let o; try { o = JSON.parse(r.result); } catch (e) { return fail(t('acct.invalid_backup_file', 'Geçersiz yedek dosyası.')); }
                if (!o || o.type !== 'settings-backup' || !o.data || typeof o.data !== 'object') return fail(t('acct.this_is_not_a_berkeos', 'Bu bir BerkeOS ayar yedeği değil.'));
                const pre = prefix(); let n = 0;
                Object.keys(o.data).forEach(k => {
                    if (typeof o.data[k] !== 'string' || SECRET_RE.test(k)) return;
                    let key = k;
                    const mm = /^up_[^_]+_(berkeos_.*)$/.exec(k);
                    if (mm) key = pre + mm[1];
                    else if (k.startsWith('berkeos_') && pre && /wallpaper|theme|dw_state/.test(k)) key = pre + k;
                    if (!key.startsWith('berkeos_') && !key.startsWith('up_')) return;
                    try { localStorage.setItem(key, o.data[k]); n++; } catch (e) {}
                });
                if (m) { m.style.color = '#4ade80'; m.textContent = t('acct.n_settings_restored_restarting', '✅ {n} ayar geri yüklendi. Yeniden başlatılıyor...', {n}); }
                setTimeout(() => location.reload(), 900);
            };
            r.readAsText(f);
        });
        inp.click();
    }

    function deleteAccount() {
        const u = user(); const m = document.getElementById('ac-del-msg');
        if (!u || u.name === 'Berke') return;
        const bad = (txt) => { if (m) m.textContent = txt; };
        if (u.password) {
            const pw = (document.getElementById('ac-del-pw') || {}).value || '';
            if (SystemUsers.lockRemaining(u.name) > 0) return bad(SystemUsers.lockMessage(u.name));
            if (!SystemUsers.verifyPassword(u.name, pw)) return bad(t('acct.wrong_password', 'Şifre yanlış.'));
        }
        const go = () => {
            const name = u.name;
            localStorage.setItem(SystemUsers.ACTIVE_KEY, 'Berke');
            SystemUsers.delete(name);
            setTimeout(() => location.reload(), 600);
        };
        const q = t('acct.this_account_will_be_permanently', 'Bu hesap kalıcı olarak silinecek. Emin misin?');
        if (window.confirm(q)) go();
    }

    return { render, wire() {}, changePassword, changeAvatar, removeAvatar, saveDisplayName, saveHint, exportBackup, importBackup, deleteAccount };
})();
window.AccountCenter = AccountCenter;
