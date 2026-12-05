
        const PM_ITERATIONS = 250000;
        const PM_SALT_KEY = 'berkeos_vault_salt';
        const PM_BLOB_KEY = 'berkeos_vault_blob';

        const PasswordVault = {
            unlocked: false,
            key: null,
            entries: [],
            searchQuery: '',
            editingId: null,
            revealed: new Set()
        };

        async function pmDeriveKey(password, saltB64) {
            const saltBytes = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
            const baseKey = await crypto.subtle.importKey(
                'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']
            );
            return crypto.subtle.deriveKey(
                { name: 'PBKDF2', salt: saltBytes, iterations: PM_ITERATIONS, hash: 'SHA-256' },
                baseKey,
                { name: 'AES-GCM', length: 256 },
                false,
                ['encrypt', 'decrypt']
            );
        }

        async function pmEncrypt(key, obj) {
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const plaintext = new TextEncoder().encode(JSON.stringify(obj));
            const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
            return {
                iv: btoa(String.fromCharCode(...iv)),
                data: btoa(String.fromCharCode(...new Uint8Array(ciphertext)))
            };
        }

        async function pmDecrypt(key, blob) {
            const iv = Uint8Array.from(atob(blob.iv), c => c.charCodeAt(0));
            const ciphertext = Uint8Array.from(atob(blob.data), c => c.charCodeAt(0));
            const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
            return JSON.parse(new TextDecoder().decode(plaintext));
        }

        function setupPasswordManager(win) {
            renderPasswordManager();
        }

        function renderPasswordManager(errorMsg) {
            const win = document.querySelector('.window[data-app="passwordmanager"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const hasVault = !!localStorage.getItem(PM_SALT_KEY);

            if (!hasVault) {
                body.innerHTML = pmCenteredCard(`
                    <span style="font-size:44px;">🔐</span>
                    <h3 style="color:#fff;margin:12px 0 4px;">${t('pm.create_vault_title', 'Şifre Kasası Oluştur')}</h3>
                    <p style="color:#888;font-size:12px;margin-bottom:16px;text-align:center;max-width:280px;">
                        ${t('pm.create_vault_desc', 'Girdiğin ana şifre hiçbir yerde saklanmaz. Unutursan, kasadaki tüm kayıtlar kalıcı olarak kaybolur.')}
                    </p>
                    <input id="pm-new-pass" type="password" placeholder="${t('pm.set_master', 'Ana şifre belirle')}" style="${pmInputStyle()}">
                    <input id="pm-new-pass2" type="password" placeholder="${t('pm.repeat_master', 'Ana şifreyi tekrar gir')}" style="${pmInputStyle()}">
                    ${errorMsg ? `<div style="color:#FF6B6B;font-size:12px;margin-top:6px;">${Security.escapeHtml(errorMsg)}</div>` : ''}
                    <button onclick="pmCreateVault()" style="${pmPrimaryBtnStyle()}">${t('pm.create_vault_btn', 'Kasayı Oluştur')}</button>
                `);
                return;
            }

            if (!PasswordVault.unlocked) {
                body.innerHTML = pmCenteredCard(`
                    <span style="font-size:44px;">🔒</span>
                    <h3 style="color:#fff;margin:12px 0 16px;">${t('pm.vault_locked', 'Kasa Kilitli')}</h3>
                    <input id="pm-unlock-pass" type="password" placeholder="${t('pm.master_password', 'Ana şifre')}" style="${pmInputStyle()}" onkeydown="if(event.key==='Enter') pmUnlock()">
                    ${errorMsg ? `<div style="color:#FF6B6B;font-size:12px;margin-top:6px;">${Security.escapeHtml(errorMsg)}</div>` : ''}
                    <button onclick="pmUnlock()" style="${pmPrimaryBtnStyle()}">${t('pm.unlock_btn', 'Kilidi Aç')}</button>
                    <div onclick="pmResetVault()" style="margin-top:14px;color:#666;font-size:11px;cursor:pointer;text-decoration:underline;">${t('pm.forgot_reset', 'Şifremi unuttum, kasayı sıfırla')}</div>
                `);
                setTimeout(() => document.getElementById('pm-unlock-pass')?.focus(), 50);
                return;
            }

            const q = PasswordVault.searchQuery.toLowerCase();
            const filtered = PasswordVault.entries.filter(en =>
                !q || en.site.toLowerCase().includes(q) || en.username.toLowerCase().includes(q)
            );

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:rgba(0,0,0,0.15);">
                    <div style="display:flex;align-items:center;gap:8px;padding:10px 14px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(255,255,255,0.06);">
                        <input placeholder="${t('pm.search', '🔍 Ara...')}" value="${Security.escapeHtml(PasswordVault.searchQuery)}" oninput="pmSearch(this.value)"
                               style="flex:1;padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#fff;font-size:13px;outline:none;">
                        <button onclick="pmOpenEditor()" style="${pmActionBtnStyle('rgba(0,212,255,0.15)', '#00D4FF')}">${t('pm.new_btn', '+ Yeni')}</button>
                        <button onclick="pmAudit()" style="${pmActionBtnStyle()}">${tl('l.password_manager.audit')}</button>
                        <button onclick="pmLock()" style="${pmActionBtnStyle()}">${t('pm.lock_btn', '🔒 Kilitle')}</button>
                    </div>
                    <div style="flex:1;overflow-y:auto;padding:10px;">
                        ${filtered.length === 0
                            ? `<div style="color:#666;text-align:center;padding:40px;">${t('pm.no_entries', 'Kayıt yok — "+ Yeni" ile ekle')}</div>`
                            : filtered.map(en => pmEntryRow(en)).join('')}
                    </div>
                </div>
                <div id="pm-editor-overlay"></div>
            `;
        }

        function pmAuditAnalyze(entries) {
            const COMMON = ['123456', '12345678', '123456789', 'password', 'qwerty', 'qwerty123', 'abc123', '111111', 'iloveyou', 'admin', 'letmein', 'welcome', 'parola', 'sifre', 'şifre', '1q2w3e4r', 'asdfgh', 'master'];
            const weakReasons = (en) => {
                const p = en.password, r = [];
                if (p.length < 8) r.push(tl('l.password_manager.shorter_than_8_characters'));
                const classes = [/[a-zçğıöşü]/, /[A-ZÇĞİÖŞÜ]/, /\d/, /[^\w\sçğıöşüÇĞİÖŞÜ]/].filter(x => x.test(p)).length;
                if (p.length >= 8 && classes < 2) r.push(tl('l.password_manager.only_one_character_type'));
                if (p.length < 12 && classes < 3 && p.length >= 8) r.push(tl('l.password_manager.short_and_simple'));
                if (COMMON.includes(p.toLowerCase()) || /^(.)\1+$/.test(p) || /^(0123|1234|2345|abcd|qwer)/i.test(p)) r.push(tl('l.password_manager.very_common_guessable'));
                if (en.username && p.toLowerCase().includes(en.username.toLowerCase()) && en.username.length > 2) r.push(tl('l.password_manager.contains_the_username'));
                return r;
            };
            const byPw = {}; entries.forEach(e => { (byPw[e.password] = byPw[e.password] || []).push(e); });
            const now = Date.now(), YEAR = 365 * 864e5;
            const items = entries.map(e => {
                const issues = [], w = weakReasons(e);
                if (w.length) issues.push(['weak', tl('l.password_manager.weak') + w.join(', ')]);
                if (byPw[e.password].length > 1) issues.push(['reuse', tl('l.password_manager.reused_with') + byPw[e.password].filter(x => x !== e).map(x => x.site).join(', ')]);
                const ref = Date.parse(e.changed || e.created || ''); if (ref && now - ref > YEAR) issues.push(['old', tl('l.password_manager.older_than_1_year')]);
                return { e, issues };
            });
            return items;
        }
        function pmAudit() {
            const items = pmAuditAnalyze(PasswordVault.entries), bad = items.filter(i => i.issues.length), esc = Security.escapeHtml;
            const score = items.length ? Math.round(100 * (items.length - bad.length) / items.length) : 100;
            const ov = document.getElementById('pm-editor-overlay'); if (!ov) return;
            const rows = bad.map(i => `<div style="padding:8px;margin-bottom:6px;background:rgba(255,255,255,0.05);border-radius:8px;"><div style="color:#fff;font-weight:600;font-size:13px;">${esc(i.e.site)} <span style="color:#888;font-weight:400;">${esc(i.e.username)}</span> <span onclick="pmCloseEditor();pmOpenEditor('${i.e.id}')" style="cursor:pointer;float:right;">✏️</span></div>${i.issues.map(x => `<div style="color:${x[0] === 'old' ? '#ffd166' : '#ff9a9a'};font-size:12px;">• ${esc(x[1])}</div>`).join('')}</div>`).join('');
            ov.innerHTML = `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:5;"><div style="width:min(440px,92%);max-height:85%;overflow:auto;background:#1c2230;border-radius:12px;padding:16px;">
                <div style="display:flex;align-items:center;margin-bottom:8px;"><h3 style="color:#fff;margin:0;flex:1;">🛡️ ${tl('l.password_manager.password_audit')}</h3><span onclick="pmCloseEditor()" style="cursor:pointer;color:#fff;">✕</span></div>
                <div style="color:${score >= 80 ? '#9be564' : score >= 50 ? '#ffd166' : '#ff9a9a'};font-size:28px;font-weight:700;">${score}/100</div>
                <div style="color:#aaa;font-size:12px;margin-bottom:10px;">${items.length} ${tl('l.password_manager.entries')} · ${bad.length} ${tl('l.password_manager.with_issues')}. ${tl('l.password_manager.no_breach_lookup_no_network_is_used')}</div>
                ${rows || `<div style="color:#9be564;padding:16px;text-align:center;">✅ ${tl('l.password_manager.no_issues_found')}</div>`}</div></div>`;
        }

        function pmEntryRow(en) {
            const revealed = PasswordVault.revealed.has(en.id);
            return `
                <div style="display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:6px;background:rgba(255,255,255,0.04);border-radius:8px;">
                    <span style="font-size:20px;">🔑</span>
                    <div style="flex:1;min-width:0;">
                        <div style="color:#fff;font-size:13px;font-weight:600;">${Security.escapeHtml(en.site)}</div>
                        <div style="color:#888;font-size:12px;">${Security.escapeHtml(en.username)}</div>
                        <div style="color:#666;font-size:12px;font-family:monospace;">${revealed ? Security.escapeHtml(en.password) : '••••••••'}</div>
                    </div>
                    <span onclick="pmToggleReveal('${en.id}')" title="${t('pm.show_hide', 'Göster/Gizle')}" style="cursor:pointer;font-size:15px;">${revealed ? '🙈' : '👁️'}</span>
                    <span onclick="pmCopy('${en.id}')" title="${t('pm.copy_password', 'Şifreyi kopyala')}" style="cursor:pointer;font-size:15px;">📋</span>
                    <span onclick="pmOpenEditor('${en.id}')" title="${t('pm.edit', 'Düzenle')}" style="cursor:pointer;font-size:15px;">✏️</span>
                    <span onclick="pmDeleteEntry('${en.id}')" title="Sil" style="cursor:pointer;font-size:15px;color:#FF6B6B;">🗑️</span>
                </div>
            `;
        }

        function pmCenteredCard(innerHtml) {
            return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:rgba(0,0,0,0.15);padding:20px;">${innerHtml}</div>`;
        }
        function pmInputStyle() {
            return 'width:220px;padding:9px 12px;margin-top:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;font-size:13px;outline:none;';
        }
        function pmPrimaryBtnStyle() {
            return 'margin-top:14px;padding:9px 20px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.3);border-radius:8px;color:#00D4FF;cursor:pointer;font-size:13px;';
        }
        function pmActionBtnStyle(bg = 'rgba(255,255,255,0.06)', color = '#ccc') {
            return `padding:6px 12px;background:${bg};border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:${color};cursor:pointer;font-size:12px;white-space:nowrap;`;
        }

        async function pmCreateVault() {
            const p1 = document.getElementById('pm-new-pass')?.value || '';
            const p2 = document.getElementById('pm-new-pass2')?.value || '';
            if (p1.length < 4) return renderPasswordManager(t('pm.master_too_short', 'Ana şifre en az 4 karakter olmalı.'));
            if (p1 !== p2) return renderPasswordManager(t('pm.passwords_mismatch', 'Şifreler eşleşmiyor.'));

            const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
            const key = await pmDeriveKey(p1, salt);
            const blob = await pmEncrypt(key, []);

            localStorage.setItem(PM_SALT_KEY, salt);
            localStorage.setItem(PM_BLOB_KEY, JSON.stringify(blob));

            PasswordVault.unlocked = true;
            PasswordVault.key = key;
            PasswordVault.entries = [];
            showNotification(t('pm.vault_created', '🔐 Kasa Oluşturuldu'), t('pm.vault_ready', 'Şifre kasan hazır.'), '🔐');
            renderPasswordManager();
        }

        async function pmUnlock() {
            const pwd = document.getElementById('pm-unlock-pass')?.value || '';
            if (!pwd) return;
            const salt = localStorage.getItem(PM_SALT_KEY);
            const blobRaw = localStorage.getItem(PM_BLOB_KEY);
            if (!salt || !blobRaw) return;

            try {
                const key = await pmDeriveKey(pwd, salt);
                const entries = await pmDecrypt(key, JSON.parse(blobRaw));
                PasswordVault.unlocked = true;
                PasswordVault.key = key;
                PasswordVault.entries = entries;
                renderPasswordManager();
            } catch (err) {
                renderPasswordManager(t('pm.wrong_password', 'Yanlış şifre.'));
            }
        }

        function pmLock() {
            PasswordVault.unlocked = false;
            PasswordVault.key = null;
            PasswordVault.entries = [];
            PasswordVault.revealed.clear();
            renderPasswordManager();
        }

        function pmResetVault() {
            if (!confirm(t('pm.reset_confirm', 'Kasadaki TÜM kayıtlar kalıcı olarak silinecek. Emin misin?'))) return;
            localStorage.removeItem(PM_SALT_KEY);
            localStorage.removeItem(PM_BLOB_KEY);
            PasswordVault.unlocked = false;
            PasswordVault.key = null;
            PasswordVault.entries = [];
            showNotification(t('pm.vault_reset', '🔐 Kasa Sıfırlandı'), t('pm.vault_intro', 'Yeni bir kasa oluşturabilirsin.'), '🔐');
            renderPasswordManager();
        }

        async function pmSaveVault() {
            if (!PasswordVault.key) return;
            const blob = await pmEncrypt(PasswordVault.key, PasswordVault.entries);
            localStorage.setItem(PM_BLOB_KEY, JSON.stringify(blob));
        }

        function pmSearch(value) {
            PasswordVault.searchQuery = value;
            renderPasswordManager();
        }

        function pmToggleReveal(id) {
            if (PasswordVault.revealed.has(id)) PasswordVault.revealed.delete(id);
            else PasswordVault.revealed.add(id);
            renderPasswordManager();
        }

        async function pmCopy(id) {
            const en = PasswordVault.entries.find(e => e.id === id);
            if (!en) return;
            try {
                await navigator.clipboard.writeText(en.password);
                showNotification(t('pm.copied', '📋 Kopyalandı'), t('pm.password_copied', 'Şifre panoya kopyalandı.'), '📋', true);
            } catch (err) {
                showNotification('❌ Hata', t('pm.copy_failed', 'Panoya kopyalanamadı.'), '❌');
            }
        }

        function pmDeleteEntry(id) {
            const en = PasswordVault.entries.find(e => e.id === id);
            if (!en) return;
            if (!confirm(t('pwmanager.delete_confirm', null, {site: en.site}))) return;
            PasswordVault.entries = PasswordVault.entries.filter(e => e.id !== id);
            pmSaveVault();
            renderPasswordManager();
        }

        function pmGeneratePassword() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
            let pwd = '';
            const randomValues = crypto.getRandomValues(new Uint32Array(16));
            for (let i = 0; i < 16; i++) pwd += chars[randomValues[i] % chars.length];
            const input = document.getElementById('pm-edit-password');
            if (input) input.value = pwd;
        }

        function pmOpenEditor(id) {
            PasswordVault.editingId = id || null;
            const en = id ? PasswordVault.entries.find(e => e.id === id) : null;
            const overlay = document.getElementById('pm-editor-overlay');
            if (!overlay) return;

            overlay.innerHTML = `
                <div style="position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:5;">
                    <div style="width:300px;background:rgba(24,24,40,0.98);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:18px;">
                        <h3 style="color:#fff;margin:0 0 12px;font-size:15px;">${en ? t('pm.edit_entry', 'Kaydı Düzenle') : t('pm.new_entry', 'Yeni Kayıt')}</h3>
                        <input id="pm-edit-site" placeholder="${t('pm.site_name', 'Site / Uygulama adı')}" value="${en ? Security.escapeHtml(en.site) : ''}" style="${pmInputStyle()};width:100%;box-sizing:border-box;margin-top:0;">
                        <input id="pm-edit-username" placeholder="${t('pm.username_email', 'Kullanıcı adı / E-posta')}" value="${en ? Security.escapeHtml(en.username) : ''}" style="${pmInputStyle()};width:100%;box-sizing:border-box;">
                        <div style="display:flex;gap:6px;">
                            <input id="pm-edit-password" placeholder="${t('pm.password', 'Şifre')}" value="${en ? Security.escapeHtml(en.password) : ''}" style="${pmInputStyle()};flex:1;box-sizing:border-box;">
                            <button onclick="pmGeneratePassword()" title="${t('pm.generate_random', 'Rastgele oluştur')}" style="${pmActionBtnStyle()};margin-top:8px;">🎲</button>
                        </div>
                        <textarea id="pm-edit-notes" placeholder="Not (opsiyonel)" style="${pmInputStyle()};width:100%;box-sizing:border-box;height:50px;resize:none;font-family:inherit;">${en ? Security.escapeHtml(en.notes || '') : ''}</textarea>
                        <div style="display:flex;gap:8px;margin-top:14px;">
                            <button onclick="pmCloseEditor()" style="${pmActionBtnStyle()};flex:1;">${t('common.cancel', 'İptal')}</button>
                            <button onclick="pmSaveEntry()" style="${pmActionBtnStyle('rgba(0,212,255,0.15)', '#00D4FF')};flex:1;">Kaydet</button>
                        </div>
                    </div>
                </div>
            `;
        }

        function pmCloseEditor() {
            const overlay = document.getElementById('pm-editor-overlay');
            if (overlay) overlay.innerHTML = '';
            PasswordVault.editingId = null;
        }

        function pmSaveEntry() {
            const site = document.getElementById('pm-edit-site')?.value.trim() || '';
            const username = document.getElementById('pm-edit-username')?.value.trim() || '';
            const password = document.getElementById('pm-edit-password')?.value || '';
            const notes = document.getElementById('pm-edit-notes')?.value.trim() || '';
            if (!site || !password) {
                showNotification('⚠️ Eksik Bilgi', t('pm.site_password_required', 'Site adı ve şifre zorunlu.'), '⚠️');
                return;
            }

            if (PasswordVault.editingId) {
                const en = PasswordVault.entries.find(e => e.id === PasswordVault.editingId);
                if (en) { if (en.password !== password) en.changed = new Date().toISOString(); en.site = site; en.username = username; en.password = password; en.notes = notes; }
            } else {
                PasswordVault.entries.push({
                    id: 'pw_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                    site, username, password, notes,
                    created: new Date().toISOString()
                });
            }

            pmSaveVault();
            pmCloseEditor();
            showNotification(t('pm.saved', '🔐 Kaydedildi'), `${site} kasaya kaydedildi.`, '🔐', true);
            renderPasswordManager();
        }
