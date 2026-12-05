(function () {
    'use strict';
    const KEY = 'berkeos_passkeys_v1';

    const b64u = {
        enc: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
        dec: (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
    };
    function readAll() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
    function writeAll(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
    const supported = () => !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && crypto.subtle);
    const has = (u) => !!readAll()[u];
    const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

    function derToRaw(der) {
        const d = new Uint8Array(der);
        if (d[0] !== 0x30) return d;
        let o = 2; if (d[1] & 0x80) o = 2 + (d[1] & 0x7f);
        const rd = (n) => { if (d[o++] !== 0x02) throw new Error('DER'); let len = d[o++]; let v = d.slice(o, o + len); o += len; while (v.length > n && v[0] === 0) v = v.slice(1); const out = new Uint8Array(n); out.set(v, n - v.length); return out; };
        const r = rd(32), s = rd(32), raw = new Uint8Array(64); raw.set(r, 0); raw.set(s, 32); return raw;
    }
    async function importKey(spki, alg) {
        const data = b64u.dec(spki);
        if (alg === -7) return crypto.subtle.importKey('spki', data, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        return crypto.subtle.importKey('spki', data, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    }

    async function register(username) {
        if (!supported()) throw new Error(tl('l.passkey_login.passkeys_need_a_secure_context_https_loc'));
        const uid = new TextEncoder().encode('berkeos:' + username);
        const cred = await navigator.credentials.create({ publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rp: { name: 'BerkeOS', id: location.hostname },
            user: { id: uid, name: username, displayName: username },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' },
            attestation: 'none', timeout: 60000
        } });
        const r = cred.response;
        if (!r.getPublicKey || !r.getPublicKeyAlgorithm) throw new Error(tl('l.passkey_login.this_browser_does_not_expose_the_passkey'));
        const alg = r.getPublicKeyAlgorithm();
        if (alg !== -7 && alg !== -257) throw new Error('alg ' + alg);
        const all = readAll();
        all[username] = { id: b64u.enc(cred.rawId), spki: b64u.enc(r.getPublicKey()), alg, counter: 0, created: new Date().toISOString() };
        writeAll(all);
        return true;
    }

    async function verify(username) {
        const rec = readAll()[username];
        if (!rec) throw new Error(tl('l.passkey_login.no_passkey_for_this_user'));
        if (!supported()) throw new Error(tl('l.passkey_login.passkeys_need_a_secure_context'));
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        const a = await navigator.credentials.get({ publicKey: {
            challenge, rpId: location.hostname, userVerification: 'required', timeout: 60000,
            allowCredentials: [{ type: 'public-key', id: b64u.dec(rec.id) }]
        } });
        const r = a.response;
        const cd = JSON.parse(new TextDecoder().decode(r.clientDataJSON));
        if (cd.type !== 'webauthn.get' || cd.origin !== location.origin) return false;
        if (!eq(Array.from(b64u.dec(cd.challenge)), Array.from(challenge))) return false;
        const ad = new Uint8Array(r.authenticatorData);
        const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(location.hostname)));
        if (!eq(Array.from(ad.slice(0, 32)), Array.from(rpHash))) return false;
        if ((ad[32] & 0x01) === 0 || (ad[32] & 0x04) === 0) return false;
        const counter = (ad[33] << 24 | ad[34] << 16 | ad[35] << 8 | ad[36]) >>> 0;
        if (counter !== 0 && counter <= (rec.counter || 0)) return false;
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', r.clientDataJSON));
        const signed = new Uint8Array(ad.length + 32); signed.set(ad, 0); signed.set(hash, ad.length);
        const key = await importKey(rec.spki, rec.alg);
        const ok = rec.alg === -7
            ? await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(r.signature), signed)
            : await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, r.signature, signed);
        if (ok && counter !== 0) { const all = readAll(); if (all[username]) { all[username].counter = counter; writeAll(all); } }
        return !!ok;
    }

    function remove(username) { const all = readAll(); delete all[username]; writeAll(all); }

    function attach(container, username, onOk, msgEl) {
        if (!has(username) || !container) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pk-login-btn';
        b.textContent = '🔑 ' + tl('l.passkey_login.sign_in_with_passkey');
        b.addEventListener('click', async (e) => {
            e.stopPropagation(); b.disabled = true;
            try {
                if (typeof SystemUsers !== 'undefined' && SystemUsers.lockRemaining && SystemUsers.lockRemaining(username) > 0) { if (msgEl) msgEl.textContent = SystemUsers.lockMessage(username); return; }
                if (await verify(username)) onOk();
                else if (msgEl) msgEl.textContent = tl('l.passkey_login.passkey_could_not_be_verified');
            } catch (err) {
                if (msgEl) msgEl.textContent = (err && err.name === 'NotAllowedError') ? tl('l.passkey_login.cancelled') : String(err && err.message || err);
            } finally { b.disabled = false; }
        });
        container.appendChild(b);
    }

    function accountSectionHtml(username, hasPw) {
        const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const on = has(username), ok = supported();
        const st = on ? tl('l.passkey_login.linked') : tl('l.passkey_login.none');
        const btn = 'padding:6px 14px;font-size:12.5px;';
        return `<div class="settings-section" id="ac-passkey-sec">
            <h4>🔑 ${esc(tl('l.passkey_login.passkey_sign_in'))}</h4>
            <p class="settings-tab-desc">${esc(tl('l.passkey_login.unlock_with_fingerprint_pin_security_key'))}</p>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">
                <span style="color:#aaa;font-size:12.5px;">${esc(tl('l.passkey_login.status'))}: <b id="ac-pk-status" style="color:#fff;">${esc(st)}</b></span>
                ${hasPw ? `<input id="ac-pk-pw" type="password" autocomplete="off" placeholder="${esc(tl('l.passkey_login.current_password'))}" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:8px;color:#fff;font-size:12.5px;">` : ''}
                <button class="btn-secondary" style="${btn}" ${ok ? '' : 'disabled'} onclick="PasskeyLogin.uiAdd()">${esc(on ? tl('l.passkey_login.re_link') : tl('l.passkey_login.add_passkey'))}</button>
                ${on ? `<button class="btn-secondary" style="${btn}" onclick="PasskeyLogin.uiRemove()">✕ ${esc(tl('l.passkey_login.remove'))}</button>` : ''}
            </div>
            <div id="ac-pk-msg" style="min-height:16px;font-size:12px;margin-top:6px;color:#ff9a9a;">${ok ? '' : esc(tl('l.passkey_login.passkeys_are_unavailable_here_http_file'))}</div>
        </div>`;
    }
    function uiMsg(txt, good) { const m = document.getElementById('ac-pk-msg'); if (m) { m.textContent = txt; m.style.color = good ? '#7be495' : '#ff9a9a'; } }
    function uiUser() { return (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null; }
    async function uiAdd() {
        const u = uiUser(); if (!u) return;
        if (SystemUsers.hasPassword(u)) {
            const pw = (document.getElementById('ac-pk-pw') || {}).value || '';
            if (SystemUsers.lockRemaining(u) > 0) return uiMsg(SystemUsers.lockMessage(u));
            if (!SystemUsers.verifyPassword(u, pw)) return uiMsg(tl('l.passkey_login.wrong_password'));
        }
        try {
            await register(u);
            if (!(await verify(u))) { remove(u); return uiMsg(tl('l.passkey_login.verification_failed_removed')); }
            const sec = document.getElementById('ac-passkey-sec');
            if (sec) { sec.outerHTML = accountSectionHtml(u, SystemUsers.hasPassword(u)); uiMsg(tl('l.passkey_login.passkey_linked'), true); }
        } catch (e) { uiMsg((e && e.name === 'NotAllowedError') ? tl('l.passkey_login.cancelled') : String(e && e.message || e)); }
    }
    function uiRemove() {
        const u = uiUser(); if (!u) return;
        remove(u);
        const sec = document.getElementById('ac-passkey-sec');
        if (sec) { sec.outerHTML = accountSectionHtml(u, SystemUsers.hasPassword(u)); uiMsg(tl('l.passkey_login.passkey_removed'), true); }
    }

    window.PasskeyLogin = { supported, has, register, verify, remove, attach, accountSectionHtml, uiAdd, uiRemove };
})();
