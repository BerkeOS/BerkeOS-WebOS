
        function legacyDjb2Hash(str) {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                hash = ((hash << 5) - hash) + str.charCodeAt(i);
                hash |= 0;
            }
            return hash.toString(36);
        }

        const FileCrypto = {
            ITERATIONS: 250000,

            randomSaltB64: function() {
                const salt = crypto.getRandomValues(new Uint8Array(16));
                return btoa(String.fromCharCode(...salt));
            },

            deriveHash: async function(password, saltB64) {
                const saltBytes = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
                const passKey = await crypto.subtle.importKey(
                    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
                );
                const bits = await crypto.subtle.deriveBits(
                    { name: 'PBKDF2', salt: saltBytes, iterations: this.ITERATIONS, hash: 'SHA-256' },
                    passKey,
                    256
                );
                return btoa(String.fromCharCode(...new Uint8Array(bits)));
            },

            createLock: async function(password) {
                const salt = this.randomSaltB64();
                const hash = await this.deriveHash(password, salt);
                const keySalt = this.randomSaltB64();
                return { v: 2, salt, hash, keySalt };
            },

            deriveAesKey: async function(password, keySaltB64) {
                const saltBytes = Uint8Array.from(atob(keySaltB64), c => c.charCodeAt(0));
                const passKey = await crypto.subtle.importKey(
                    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']
                );
                return crypto.subtle.deriveKey(
                    { name: 'PBKDF2', salt: saltBytes, iterations: this.ITERATIONS, hash: 'SHA-256' },
                    passKey,
                    { name: 'AES-GCM', length: 256 },
                    false,
                    ['encrypt', 'decrypt']
                );
            },

            encryptString: async function(aesKey, plaintext) {
                const iv = crypto.getRandomValues(new Uint8Array(12));
                const ctBuf = await crypto.subtle.encrypt(
                    { name: 'AES-GCM', iv },
                    aesKey,
                    new TextEncoder().encode(plaintext)
                );
                return JSON.stringify({
                    v: 1,
                    iv: btoa(String.fromCharCode(...iv)),
                    ct: btoa(String.fromCharCode(...new Uint8Array(ctBuf)))
                });
            },

            decryptString: async function(aesKey, encryptedJson) {
                const payload = JSON.parse(encryptedJson);
                const iv = Uint8Array.from(atob(payload.iv), c => c.charCodeAt(0));
                const ctBytes = Uint8Array.from(atob(payload.ct), c => c.charCodeAt(0));
                const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ctBytes);
                return new TextDecoder().decode(ptBuf);
            },

            verify: async function(password, lockRecord) {
                if (!lockRecord) return { ok: false, needsUpgrade: false };

                if (lockRecord.v === 2 && lockRecord.salt && lockRecord.hash) {
                    const candidate = await this.deriveHash(password, lockRecord.salt);
                    const ok = Security.constantTimeEqual(candidate, lockRecord.hash);
                    return { ok, needsUpgrade: false };
                }

                if (typeof lockRecord === 'string') {
                    const ok = Security.constantTimeEqual(legacyDjb2Hash(password), lockRecord);
                    return { ok, needsUpgrade: ok };
                }

                return { ok: false, needsUpgrade: false };
            }
        };

        VirtualFS.unlockedPaths = new Set();

        async function explorerEncryptFolder(name) {
            const password = prompt(t('explorer.encrypt_prompt', { name: name }));
            if (password) {
                if (await VirtualFS.encryptFolder(name, password)) {
                    showNotification(t('explorer.encrypted_title'), t('explorer.encrypted_msg', { name: name }), '🔒', true);
                    renderExplorer();
                }
            }
        }

        async function explorerDecryptFolder(name) {
            const password = prompt(t('explorer.decrypt_prompt', { name: name }));
            if (password) {
                if (await VirtualFS.decryptFolder(name, password)) {
                    showNotification(t('explorer.decrypted_title'), t('explorer.decrypted_msg', { name: name }), '🔓', true);
                    renderExplorer();
                } else {
                    showNotification(t('explorer.wrong_password_title'), t('explorer.wrong_password_msg'), '❌', true);
                }
            }
        }

        async function explorerCheckLock(name, targetPathArr) {
            const dir = VirtualFS.getCurrentDir();
            const node = dir && dir.children[name];
            if (!node || !node.locked) return true;

            const pwd = prompt(t('explorer.locked_prompt', { name: name }));
            if (pwd === null) return false;

            const ok = await VirtualFS.decryptFolder(name, pwd);
            if (ok) {
                VirtualFS.unlockedPaths.add(targetPathArr.join('/'));
                return true;
            }
            showNotification(t('explorer.wrong_password_title'), t('explorer.cannot_open_locked'), '❌');
            return false;
        }
