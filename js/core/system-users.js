
        const RootAccess = {
            KEY: 'berkeos_root_secret_v1',

            _generate: function() {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
                const bytes = new Uint32Array(16);
                crypto.getRandomValues(bytes);
                let pass = '';
                for (let i = 0; i < 16; i++) pass += chars[bytes[i] % chars.length];
                return pass;
            },

            getPassword: function() {
                let pass = localStorage.getItem(this.KEY);
                if (!pass) { pass = this._generate(); localStorage.setItem(this.KEY, pass); }
                return pass;
            },

            verify: function(input) {
                return Security.constantTimeEqual(String(input || ''), this.getPassword());
            }
        };

        const SystemUsers = {

            USERS_KEY: 'berkeos_users_v1',
            ACTIVE_KEY: 'berkeos_active_user',
            _defaultUsers: [
                { name: 'Berke', role: 'Administrator', password: 'admin123', avatar: '👨‍💻', lastLogin: new Date()
                        .toISOString(), permissions: ['full'], created: '2026-08-26' },
                { name: 'Guest', role: 'Guest', password: '', avatar: '👤', lastLogin: null, permissions: ['read-only'],
                    created: '2026-08-26' },
                { name: 'Developer', role: 'Developer', password: 'dev2024', avatar: '👨‍💻', lastLogin: new Date()
                        .toISOString(), permissions: ['read-write', 'execute'], created: '2026-08-26' }
            ],
            users: [],
            _loaded: false,

            _ensureLoaded: function() {
                if (this._loaded) return;
                this._loaded = true;
                try {
                    const saved = JSON.parse(localStorage.getItem(this.USERS_KEY) || 'null');
                    this.users = Array.isArray(saved) && saved.length ? saved : this._defaultUsers.slice();
                } catch (e) {
                    this.users = this._defaultUsers.slice();
                }
                let migrated = false;
                this.users.forEach(u => {
                    if (u.password && !String(u.password).startsWith('h1$')) { u.password = this.hashPassword(u.password); migrated = true; }
                });
                if (migrated) { try { this._persist(); } catch (e) {} }
            },
            _persist: function() {
                localStorage.setItem(this.USERS_KEY, JSON.stringify(this.users));
            },

            getActiveUsername: function() {
                return localStorage.getItem(this.ACTIVE_KEY) || 'Berke';
            },

            prefix: function() {
                const u = this.getActiveUsername();
                return (u === 'Berke') ? '' : ('up_' + u + '_');
            },

            key: function(baseKey) {
                return this.prefix() + baseKey;
            },

            activeUser: function() {
                this._ensureLoaded();
                return this.find(this.getActiveUsername());
            },
            hasPermission: function(perm) {
                const user = this.activeUser();
                if (!user || !Array.isArray(user.permissions)) return false;
                return user.permissions.includes('full') || user.permissions.includes(perm);
            },
            canWrite: function() {
                return this.hasPermission('read-write');
            },
            isAdmin: function() {
                return this.hasPermission('full');
            },

            getAll: function() {
                this._ensureLoaded();
                return this.users.map(u => ({
                    ...u,
                    lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleString(getCurrentLocale()) : t('users.never_logged_in', 'Hiç giriş yapmadı')
                }));
            },

            find: function(username) {
                this._ensureLoaded();
                return this.users.find(u => u.name.toLowerCase() === (username || '').toLowerCase());
            },

            _sha256: function(str) {
                const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
                const bytes = Array.from(new TextEncoder().encode(String(str)));
                const bitLen = bytes.length * 8;
                bytes.push(0x80);
                while (bytes.length % 64 !== 56) bytes.push(0);
                for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 255);
                let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
                const rotr = (x, n) => (x >>> n) | (x << (32 - n));
                const w = new Array(64);
                for (let off = 0; off < bytes.length; off += 64) {
                    for (let i = 0; i < 16; i++) w[i] = (bytes[off+i*4] << 24) | (bytes[off+i*4+1] << 16) | (bytes[off+i*4+2] << 8) | bytes[off+i*4+3];
                    for (let i = 16; i < 64; i++) {
                        const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3);
                        const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10);
                        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
                    }
                    let [a,b,c,d,e,f,g,hh] = h;
                    for (let i = 0; i < 64; i++) {
                        const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
                        const ch = (e & f) ^ (~e & g);
                        const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
                        const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
                        const maj = (a & b) ^ (a & c) ^ (b & c);
                        const t2 = (S0 + maj) | 0;
                        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
                    }
                    h = [(h[0]+a)|0,(h[1]+b)|0,(h[2]+c)|0,(h[3]+d)|0,(h[4]+e)|0,(h[5]+f)|0,(h[6]+g)|0,(h[7]+hh)|0];
                }
                return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
            },
            hashPassword: function(pw, salt) {
                if (!salt) { const b = new Uint8Array(8); crypto.getRandomValues(b); salt = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join(''); }
                let d = salt + '|' + String(pw);
                for (let i = 0; i < 1500; i++) d = this._sha256(d + salt);
                return 'h1$' + salt + '$' + d;
            },
            _pwMatches: function(user, pw) {
                if (!user.password) return true;
                const stored = String(user.password);
                if (stored.startsWith('h1$')) {
                    const salt = stored.split('$')[1] || '';
                    return Security.constantTimeEqual(this.hashPassword(pw || '', salt), stored);
                }
                return Security.constantTimeEqual(stored, pw || '');
            },
            setPassword: function(username, pw) {
                this._ensureLoaded();
                const u = this.find(username); if (!u) return false;
                u.password = pw ? this.hashPassword(pw) : '';
                this._persist();
                this._clearFails(username);
                return true;
            },
            LOCK_KEY: 'berkeos_login_fails',
            _fails: function() { try { return JSON.parse(localStorage.getItem(this.LOCK_KEY) || '{}') || {}; } catch (e) { return {}; } },
            _saveFails: function(o) { try { localStorage.setItem(this.LOCK_KEY, JSON.stringify(o)); } catch (e) {} },
            _clearFails: function(username) { const o = this._fails(); if (o[username]) { delete o[username]; this._saveFails(o); } },
            _recordFail: function(username) {
                const o = this._fails(); const e = o[username] || { n: 0, until: 0 };
                e.n++;
                if (e.n >= 3) e.until = Date.now() + Math.min(30000, 2000 * (e.n - 2));
                o[username] = e; this._saveFails(o);
            },
            lockRemaining: function(username) {
                const e = this._fails()[username];
                return (e && e.until > Date.now()) ? (e.until - Date.now()) : 0;
            },
            lockMessage: function(username) {
                const sec = Math.ceil(this.lockRemaining(username) / 1000);
                return (typeof L === 'function') ? t('sysuser.too_many_wrong_attempts_wait', 'Çok fazla yanlış deneme. {sec} sn bekle.', {sec}) : `Locked ${sec}s`;
            },
            displayName: function(username) {
                const u = this.find(username);
                return (u && u.displayName) ? u.displayName : (u ? u.name : username);
            },
            passwordHint: function(username) {
                const u = this.find(username);
                return (u && u.passwordHint) ? String(u.passwordHint) : '';
            },

            create: function(username, data = {}) {
                this._ensureLoaded();
                if (!username || this.find(username)) return false;
                this.users.push({
                    name: username,
                    role: data.role || 'User',
                    password: data.password ? this.hashPassword(data.password) : '',
                    avatar: data.avatar || '👤',
                    lastLogin: null,
                    permissions: data.permissions || ['read-write'],
                    created: new Date().toISOString()
                });
                this._persist();
                return true;
            },

            delete: function(username) {
                this._ensureLoaded();
                if (username === 'Berke') {
                    showNotification(t('users.warning_title', '⚠️ Uyarı'), t('users.cannot_delete_berke', 'Berke kullanıcısı silinemez!'), '⚠️');
                    return false;
                }
                const index = this.users.findIndex(u => u.name.toLowerCase() === username.toLowerCase());
                if (index === -1) return false;
                const removedName = this.users[index].name;
                this.users.splice(index, 1);
                this._persist();
                this.purgeUserData(removedName);
                return true;
            },

            purgeUserData: async function(username) {
                if (!username || username === 'Berke' || username === this.getActiveUsername()) return;
                const prefix = 'up_' + username + '_';

                const dbKeys = [
                    'vfs_root', 'vfs_currentPath', 'vfs_broken', 'vfs_trash',
                    'vfs_kernel_seeded', 'vfs_names_sanitized_v1'
                ];
                for (const k of dbKeys) {
                    try { await BerkeDB.delete(prefix + k); } catch (e) {  }
                }

                const lsKeys = [
                    'berkeos_wallpaper_fit', 'berkeos_wallpaper_url', 'berkeos_wallpaper_solid',
                    'berkeos_music_playlist_meta', 'berkeos_alarms', 'berkeos_sticky_notes',
                    'berkeos_api_key_index', 'berkeos_api_keys_enc', 'berkeos_api_keys', 'berkeos_api_key',
                    'berkeos_api_keys_enc_openrouter', 'berkeos_api_key_index_openrouter', 'berkeos_openrouter_models',
                    'berkeos_youtube_api_key_enc', 'berkeos_youtube_data', 'berkeos_youtube_cache',
                    'berkeos_image_api_keys_enc', 'berkeos_image_api_keys', 'berkeos_image_api_key_index'
                ];
                for (const k of lsKeys) {
                    try { localStorage.removeItem(prefix + k); } catch (e) {  }
                }
            },

            update: function(username, data) {
                this._ensureLoaded();
                const user = this.find(username);
                if (!user) return false;
                Object.assign(user, data);
                this._persist();
                return true;
            },

            hasPassword: function(username) {
                this._ensureLoaded();
                const u = this.find(username);
                return !!(u && u.password);
            },

            verifyPassword: function(username, password) {
                this._ensureLoaded();
                const u = this.find(username);
                if (!u) return false;
                if (!u.password) return true;
                if (this.lockRemaining(u.name) > 0) return false;
                const ok = this._pwMatches(u, password);
                if (ok) this._clearFails(u.name); else this._recordFail(u.name);
                return ok;
            },

            login: function(username, password) {
                this._ensureLoaded();
                const user = this.find(username);
                if (!user) return { success: false, message: t('users.not_found', 'Kullanıcı bulunamadı!') };
                if (user.password) {
                    if (this.lockRemaining(user.name) > 0) return { success: false, message: this.lockMessage(user.name) };
                    if (!this._pwMatches(user, password)) {
                        this._recordFail(user.name);
                        const hint = this.passwordHint(user.name);
                        const base = this.lockRemaining(user.name) > 0 ? this.lockMessage(user.name) : t('users.wrong_password', 'Yanlış şifre!');
                        return { success: false, message: hint ? base + ' 💡 ' + hint : base };
                    }
                    this._clearFails(user.name);
                }
                user.lastLogin = new Date().toISOString();
                this._persist();
                localStorage.setItem(this.ACTIVE_KEY, username);
                BerkeOS.store.user = username;
                return { success: true, message: t('users.welcome_back', null, {username}), user: user };
            }
        };
