
        const BootFlow = {
            _bootInterrupted: false,
            _stage2Timer: null,
            _onDone: null,

            start: function(onDone) {
                this._onDone = onDone;
                const bootScreen = document.getElementById('boot-screen');
                if (!bootScreen) { if (onDone) onDone(); return; }

                bootScreen.style.display = 'flex';
                bootScreen.style.opacity = '1';
                bootScreen.style.pointerEvents = 'auto';

                const totalMs = this._renderPostLog();
                this._initAdvancedBoot();
                this._wireKeyListener();

                let waitMs = Math.min(3800, Math.max(1800, totalMs + 400));
                if (this._prefs && this._prefs.bootTimeout) waitMs = Math.max(waitMs, this._prefs.bootTimeout * 1000);

                this._stage2Timer = setTimeout(() => {
                    if (this._bootInterrupted) return;
                    this._continueBoot();
                }, waitMs);

                if (this._startTarget) setTimeout(() => this._enter(this._startTarget), 60);
            },

            _machine: null,
            _prefs: null,
            _startTarget: null,
            _pendingRecovery: false,

            _initAdvancedBoot: function() {
                if (!window.BootCore) return;
                this._machine = BootCore.createMachine();
                this._prefs = BootCore.bootPrefs();
                this._pendingRecovery = false;
                this._startTarget = null;
                let resume = false, target = null;
                try {
                    resume = sessionStorage.getItem('berkeos_boot_resume') === '1';
                    target = sessionStorage.getItem('berkeos_boot_target');
                    sessionStorage.removeItem('berkeos_boot_resume');
                    sessionStorage.removeItem('berkeos_boot_target');
                } catch (e) {  }
                this._machine.goto('BOOT_MENU_WINDOW');
                this._renderHints();
                if (target === 'recovery') this._startTarget = 'RECOVERY';
                else if (target === 'options') this._startTarget = 'BOOT_OPTIONS';
                else if (!resume) {
                    const a = this._prefs.defaultAction;
                    if (a === 'setup') this._startTarget = 'ADVANCED_SETUP';
                    else if (a === 'options') this._startTarget = 'BOOT_OPTIONS';
                }
                if (!resume) {
                    let attempts = 0;
                    try {
                        attempts = parseInt(localStorage.getItem('berkeos_boot_attempts') || '0', 10) || 0;
                        localStorage.setItem('berkeos_boot_attempts', String(attempts + 1));
                    } catch (e) {  }
                    if (!target && attempts >= 3 && this._startTarget !== 'BOOT_OPTIONS') {
                        this._startTarget = 'BOOT_OPTIONS';
                        this._showNotice('boot.repeatFail');
                    }
                }
            },

            _t: function(key) { return (window.ASI18n && ASI18n.t) ? ASI18n.t(key) : key; },

            _renderHints: function() {
                const box = document.getElementById('bf-post-hint');
                if (!box) return;
                if (!this._prefs.bootHints) { box.style.display = 'none'; return; }
                box.textContent = '';
                BootCore.SHORTCUTS.filter(sc => sc.hint).forEach(sc => {
                    const wrap = document.createElement('span');
                    const k = document.createElement('span');
                    k.className = 'bf-key';
                    k.textContent = sc.key === 'Delete' ? 'DEL' : sc.key;
                    wrap.appendChild(k);
                    wrap.appendChild(document.createTextNode(' ' + this._t(sc.labelKey)));
                    box.appendChild(wrap);
                });
            },

            _showNotice: function(key) {
                const n = document.getElementById('bf-boot-notice');
                if (!n) return;
                n.textContent = this._t(key);
                n.hidden = false;
            },
            _hideNotice: function() {
                const n = document.getElementById('bf-boot-notice');
                if (n) n.hidden = true;
            },

            _continueBoot: function() {
                if (this._machine && !this._machine.goto('CONTINUE_BOOT') && this._machine.state !== 'RECOVERY') return;
                this._bootInterrupted = true;
                if (this._stage2Timer) clearTimeout(this._stage2Timer);
                this._removeKeyListener();
                this._hideNotice();
                const stagePost = document.getElementById('stage-post');
                if (stagePost) stagePost.classList.add('bf-fading-out');
                setTimeout(() => {
                    if (stagePost) stagePost.classList.add('bf-hidden');
                    this._goToBootAnim();
                }, 450);
            },

            _enter: function(action) {
                if (!this._machine || !this._machine.goto(action)) return;
                this._bootInterrupted = true;
                if (this._stage2Timer) clearTimeout(this._stage2Timer);
                this._removeKeyListener();
                if (action === 'ADVANCED_SETUP') {
                    this._showNotice('boot.enteringSetup');
                    setTimeout(() => { window.location.href = 'boot/advanced-setup/advanced-setup.html'; }, 250);
                } else if (action === 'FIRMWARE') {
                    setTimeout(() => { window.location.href = 'bios/index.html'; }, 120);
                } else if (action === 'BOOT_OPTIONS') {
                    this._showNotice('boot.enteringOptions');
                    setTimeout(() => {
                        this._hideNotice();
                        if (!window.BootOptions) { this._resumeFromOptions('continue'); return; }
                        BootOptions.open((c) => this._resumeFromOptions(c));
                    }, 200);
                } else if (action === 'RECOVERY') {
                    this._pendingRecovery = true;
                    this._showNotice('boot.enteringRecovery');
                    const stagePost = document.getElementById('stage-post');
                    if (stagePost) stagePost.classList.add('bf-fading-out');
                    setTimeout(() => {
                        this._hideNotice();
                        if (stagePost) stagePost.classList.add('bf-hidden');
                        this._goToBootAnim();
                    }, 700);
                }
            },

            _resumeFromOptions: function(choice) {
                try {
                    if (choice === 'safe') {
                        localStorage.setItem('berkeos_safe_next', '1');
                        window.location.reload();
                        return;
                    }
                    if (choice === 'startupOff') localStorage.setItem('berkeos_startup_apps', '[]');
                } catch (e) {  }
                if (choice === 'setup') { this._enter('ADVANCED_SETUP'); return; }
                if (choice === 'recovery') { this._enter('RECOVERY'); return; }
                this._bootInterrupted = false;
                this._continueBoot();
            },

            _CORE_LINES: function(hw) {
                return [
                    { tag: '[BOOT]', text: 'BerkeOS UEFI Firmware v7 ULTIMATE', cls: 'bf-info' },
                    { tag: '[CPU]',  text: 'CPU Check (' + hw.cores + ' çekirdek) ' + '.'.repeat(Math.max(3, 24 - String(hw.cores).length)) + ' OK', cls: 'bf-ok' },
                    { tag: '[MEM]',  text: 'RAM Test (' + hw.ramLabel + ') ' + '.'.repeat(Math.max(3, 30 - hw.ramLabel.length)) + ' OK', cls: 'bf-ok' },
                    { tag: '[NVMe]', text: 'NVMe Init: BERKE-SSD-' + hw.diskGB + 'GB .......... OK', cls: 'bf-ok' },
                    { tag: '[VGA]',  text: 'GPU Detected: ' + (function (g) {
                        g = String(g || '').replace(/^ANGLE\s*\(/i, '').replace(/\s*\(0x.*$/i, '').replace(/\)+$/, '').replace(/^([^,]+),\s*/, function (m, a) { return /intel|nvidia|amd|apple|qualcomm|arm/i.test(a) ? '' : m; });
                        return g.length > 26 ? g.slice(0, 25) + '…' : g;
                    })(hw.gpu) + ' ....... OK', cls: 'bf-ok' },
                    { tag: '[SEC]',  text: 'Secure Boot Verification ........... PASSED', cls: 'bf-ok' },
                    { tag: '[BOOT]', text: 'Locating boot device ............... BerkeOS-EFI', cls: 'bf-ok' }
                ];
            },

            _EXTRA_LINES_POOL: [
                { tag: '[SATA]',  text: 'SATA Port 0-3 Scan ................ OK', cls: 'bf-ok' },
                { tag: '[USB]',   text: 'USB Controller Init ............... OK', cls: 'bf-ok' },
                { tag: '[TPM]',   text: 'fTPM 2.0 Module .................... READY', cls: 'bf-ok' },
                { tag: '[NET]',   text: 'Network Interface .................. LINKED', cls: 'bf-ok' },
                { tag: '[ACPI]',  text: 'ACPI Tables Loaded .................. OK', cls: 'bf-ok' },
                { tag: '[AUDIO]', text: 'HD Audio Codec ...................... OK', cls: 'bf-ok' },
                { tag: '[BT]',    text: 'Bluetooth Radio ..................... OK', cls: 'bf-ok' },
                { tag: '[FAN]',   text: 'Fan Speed: ' + (1800 + Math.floor(Math.random() * 900)) + ' RPM ................ NOMINAL', cls: 'bf-ok' },
                { tag: '[TEMP]',  text: 'CPU Temp: ' + (32 + Math.floor(Math.random() * 12)) + '°C ..................... OK', cls: 'bf-ok' },
                { tag: '[CACHE]', text: 'L2/L3 Cache Integrity Check ......... OK', cls: 'bf-ok' },
                { tag: '[RTC]',   text: 'Real-Time Clock Sync ................ OK', cls: 'bf-ok' },
                { tag: '[PCIe]',  text: 'PCIe Lane Negotiation ............... OK', cls: 'bf-ok' }
            ],

            _detectHardware: function() {
                let cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8;
                let ramGB = (typeof navigator !== 'undefined' && navigator.deviceMemory) || null;
                let ramLabel = ramGB ? (ramGB * 1024) + 'MB' : '32768MB';
                const gpu = (typeof detectRealGPU === 'function' ? detectRealGPU(40) : null) || 'BerkeGFX RTX-Ω';
                const diskGB = [256, 512, 1024, 2048][Math.floor(Math.random() * 4)];
                return { cores: cores, ramLabel: ramLabel, gpu: gpu, diskGB: diskGB };
            },

            _renderPostLog: function() {
                const postLog = document.getElementById('bf-post-log');
                if (!postLog) return 0;
                postLog.innerHTML = '';

                const hw = this._detectHardware();
                const core = this._CORE_LINES(hw);
                const pool = this._EXTRA_LINES_POOL.slice();
                const pickCount = 4 + Math.floor(Math.random() * 4);
                for (let i = pool.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [pool[i], pool[j]] = [pool[j], pool[i]];
                }
                const extras = pool.slice(0, pickCount);

                const first = core.shift();
                const rest = core.concat(extras);
                for (let i = rest.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [rest[i], rest[j]] = [rest[j], rest[i]];
                }
                const lines = [first].concat(rest);

                let elapsed = 0;
                let delay = 0;
                lines.forEach((entry) => {
                    const div = document.createElement('div');
                    div.className = 'bf-line ' + (entry.cls || '');
                    div.style.animationDelay = delay + 'ms';
                    div.innerHTML =
                        '<span class="bf-t">[' + (delay / 1000).toFixed(3) + ']</span>' +
                        '<span class="bf-tag">' + entry.tag + '</span> ' + entry.text;
                    postLog.appendChild(div);
                    const jitter = Math.random() < 0.15
                        ? 140 + Math.random() * 180
                        : 45 + Math.random() * 90;
                    delay += jitter;
                    elapsed = delay;
                });
                return elapsed;
            },

            _keyHandler: null,
            _wireKeyListener: function() {
                this._bootInterrupted = false;
                this._keyHandler = (e) => {
                    if (this._bootInterrupted) return;
                    if (this._machine) {
                        const action = BootCore.resolveShortcut(this._machine, e);
                        if (action) { e.preventDefault(); this._enter(action); }
                        return;
                    }
                    if (e.key === 'Delete' || e.key === 'F2') {
                        e.preventDefault();
                        this._bootInterrupted = true;
                        if (this._stage2Timer) clearTimeout(this._stage2Timer);
                        this._removeKeyListener();
                        window.location.href = 'bios/index.html';
                    }
                };
                window.addEventListener('keydown', this._keyHandler);
            },
            _removeKeyListener: function() {
                if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
                this._keyHandler = null;
            },

            _goToBootAnim: function() {
                const stageBoot = document.getElementById('stage-bootanim');
                const audioEl = document.getElementById('bf-boot-audio');
                if (stageBoot) stageBoot.classList.remove('bf-hidden');

                if (audioEl && !(this._prefs && this._prefs.bootSound === false)) {
                    try {
                        audioEl.currentTime = 0;
                        audioEl.volume = 1;
                        const p = audioEl.play();
                        if (p && p.catch) p.catch(() => {  });
                    } catch (e) {  }
                }

                const animOff = !!(this._prefs && this._prefs.bootAnimation === false);
                let animMs = animOff ? 500 : 3500;
                if (!animOff && this._prefs && this._prefs.bootAnimStyle === 'neon' && typeof BootAnim !== 'undefined' && stageBoot) {
                    try {
                        const h = BootAnim.mount(stageBoot, 'neon');
                        if (h) animMs = h.duration;
                    } catch (e) { console.warn('Neon açılış animasyonu başlatılamadı, klasik kullanılıyor:', e); }
                }
                setTimeout(() => this._goToLogin(), animMs);
            },

            _clockTimer: null,
            _goToLogin: function() {
                const alreadyInstalled = localStorage.getItem('berkeos_installed') === 'true';
                if (!alreadyInstalled) {
                    this._goToDesktop();
                    return;
                }

                const stageBoot = document.getElementById('stage-bootanim');
                const stageLogin = document.getElementById('stage-login');
                if (stageBoot) stageBoot.classList.add('bf-hidden');
                if (stageLogin) stageLogin.classList.remove('bf-hidden');

                this._applyLoginBackground();

                if (typeof LockCover !== 'undefined' && LockCover.isOn() && stageLogin) {
                    try {
                        LockCover.show(stageLogin, () => {
                            const bgEl = document.getElementById('bf-login-bg');
                            if (bgEl && LockCover.lastBg) {
                                bgEl.style.backgroundImage = `url("${LockCover.lastBg}")`;
                                bgEl.classList.add('bf-login-bg-visible');
                            }
                            this._renderLockStyleLogin();
                        });
                        return;
                    } catch (e) { console.warn('Kilit ekranı gösterilemedi, doğrudan giriş açılıyor:', e); }
                }
                this._renderLockStyleLogin();
            },

            _paintClock: function() {
                const clockEl = document.getElementById('bf-lock-clock');
                if (!clockEl) return;
                const locale = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
                const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
                // Kilit ekranı düzenleyicisindeki saat ayarlarını açılış/giriş ekranında da kullan.
                // LockClock ayarları berkeos_lock_clock_v2 anahtarıyla localStorage'da saklanır.
                if (typeof LockClock !== 'undefined' && typeof LockClock.html === 'function') {
                    clockEl.innerHTML = LockClock.html(now, locale);
                    clockEl.classList.add('bf-lock-clock-custom');
                } else {
                    clockEl.classList.remove('bf-lock-clock-custom');
                    clockEl.innerHTML =
                        '<div class="bf-lock-time">' + now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) + '</div>' +
                        '<div class="bf-lock-date">' + now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }) + '</div>';
                }
            },

            _renderLockStyleLogin: function() {
                const authEl = document.getElementById('bf-lock-auth');
                if (!authEl) { this._goToDesktop(); return; }
                if (this._loginCleanup) { this._loginCleanup(); this._loginCleanup = null; }
                try { SystemUsers._ensureLoaded(); } catch (e) {}

                this._paintClock();
                if (this._clockTimer) clearInterval(this._clockTimer);
                this._clockTimer = setInterval(() => this._paintClock(), 15000);

                const username = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : 'Berke';
                const needPw = (typeof SystemUsers !== 'undefined') && SystemUsers.hasPassword(username) &&
                    (typeof IdleLock === 'undefined' || IdleLock.getRequirePassword());
                const tr = (typeof t === 'function') ? t : (key, fallback) => fallback;

                const doLogin = () => {
                    clearInterval(this._clockTimer);
                    this._clockTimer = null;
                    this._goToDesktop();
                };

                authEl.innerHTML = `
                    <div class="bf-lock-username"></div>
                `;
                authEl.querySelector('.bf-lock-username').textContent = SystemUsers.displayName(username);

                if (needPw) {
                    authEl.insertAdjacentHTML('beforeend', `
                        <input id="bf-login-password" class="bf-lock-pw-input" type="password" autocomplete="off">
                        <div id="bf-login-msg" class="bf-lock-msg"></div>
                        <div id="bf-login-switch-user" class="bf-lock-switch-user"></div>
                    `);
                    const input = authEl.querySelector('#bf-login-password');
                    const msg = authEl.querySelector('#bf-login-msg');
                    const sw = authEl.querySelector('#bf-login-switch-user');
                    input.placeholder = tr('lock.password_ph', 'Şifre');
                    sw.textContent = '👥 ' + tr('users.switch_title', 'Kullanıcı Değiştir');
                    sw.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen();
                    });

                    const tryLogin = () => {
                        if (SystemUsers.lockRemaining(username) > 0) { msg.textContent = SystemUsers.lockMessage(username); return; }
                        if (SystemUsers.verifyPassword(username, input.value)) { doLogin(); return; }
                        input.value = '';
                        const hint = SystemUsers.passwordHint(username);
                        msg.textContent = (SystemUsers.lockRemaining(username) > 0) ? SystemUsers.lockMessage(username) : tr('users.wrong_password', 'Yanlış şifre!');
                        if (hint) msg.textContent += ' 💡 ' + hint;
                    };
                    input.addEventListener('keydown', (e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') tryLogin();
                    });
                    if (typeof PasskeyLogin !== 'undefined') PasskeyLogin.attach(authEl, username, doLogin, msg);
                    input.focus();
                } else {
                    authEl.insertAdjacentHTML('beforeend', `<div class="bf-lock-hint"></div>`);
                    authEl.querySelector('.bf-lock-hint').textContent = tr('lock.hint', 'Devam etmek için tıkla veya bir tuşa bas');
                    const stageLogin = document.getElementById('stage-login');
                    const clickHandler = () => { cleanup(); doLogin(); };
                    const keyHandler = (e) => { if (e.key !== 'Enter' && e.key.length !== 1 && e.key !== ' ') return; cleanup(); doLogin(); };
                    const cleanup = () => {
                        stageLogin.removeEventListener('click', clickHandler);
                        document.removeEventListener('keydown', keyHandler);
                    };
                    this._loginCleanup = cleanup;
                    stageLogin.addEventListener('click', clickHandler);
                    document.addEventListener('keydown', keyHandler);
                }
            },


            _applyLoginBackground: function() {
                const bgEl = document.getElementById('bf-login-bg');
                if (!bgEl) return;
                try {
                    const prefix = (typeof SystemUsers !== 'undefined') ? SystemUsers.prefix() : '';
                    const url = localStorage.getItem(prefix + 'berkeos_wallpaper_url');
                    if (url) {
                        bgEl.style.backgroundImage = `url("${url}")`;
                        bgEl.classList.add('bf-login-bg-visible');
                    } else if (typeof VideoWallpaper !== 'undefined' && VideoWallpaper.getKind()) {
                        this._mountLoginVideo(bgEl);
                    } else {
                        const grad = (typeof CustomTheme !== 'undefined') ? CustomTheme.gradientFor(SystemUsers.getActiveUsername()) : '';
                        if (grad) { bgEl.style.backgroundImage = grad; bgEl.classList.add('bf-login-bg-visible'); }
                        else { bgEl.style.backgroundImage = 'none'; bgEl.classList.remove('bf-login-bg-visible'); }
                    }
                } catch (e) {  }
            },

            _mountLoginVideo: async function(bgEl) {
                try {
                    let src = '';
                    const kind = VideoWallpaper.getKind();
                    if (VideoWallpaper.video && VideoWallpaper.video.src) {
                        src = VideoWallpaper.video.src;
                    } else if (kind === 'file') {
                        const blob = await VideoWallpaper._get('current');
                        if (!blob) return;
                        src = this._loginVideoUrl = URL.createObjectURL(blob);
                    } else {
                        const u = localStorage.getItem(VideoWallpaper._key('src'));
                        if (u && /^https:/i.test(u)) src = u;
                    }
                    if (!src) return;
                    this._unmountLoginVideo();
                    const v = document.createElement('video');
                    v.id = 'bf-login-video';
                    v.src = src;
                    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
                    v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
                    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;';
                    bgEl.appendChild(v);
                    bgEl.classList.add('bf-login-bg-visible');
                    const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
                } catch (e) {  }
            },

            _unmountLoginVideo: function() {
                const v = document.getElementById('bf-login-video');
                if (v) { try { v.pause(); } catch (e) {} v.remove(); }
                if (this._loginVideoUrl) { URL.revokeObjectURL(this._loginVideoUrl); this._loginVideoUrl = null; }
            },

            _goToDesktop: function() {
                try { if (typeof LockCover !== 'undefined') LockCover.runPending(); } catch (e) {}
                const bootScreen = document.getElementById('boot-screen');
                const audioEl = document.getElementById('bf-boot-audio');

                this._fadeOutAudio(audioEl, 300);

                if (localStorage.getItem('berkeos_installed') !== 'true') {
                    let r = null;
                    try { if (typeof this._onDone === 'function') r = this._onDone(); } catch (e) { console.warn(e); }
                    Promise.resolve(r).catch(() => {}).then(() => {
                        if (bootScreen) {
                            bootScreen.style.transition = 'opacity 0.5s ease';
                            bootScreen.style.opacity = '0';
                        }
                        setTimeout(() => {
                            if (bootScreen) {
                                bootScreen.style.display = 'none';
                                bootScreen.style.pointerEvents = 'none';
                                bootScreen.style.transition = '';
                                this._unmountLoginVideo();
                            }
                            if (this._machine) this._machine.goto('BOOT_COMPLETE');
                            this._openPendingRecovery();
                        }, 520);
                    });
                    return;
                }

                if (bootScreen) bootScreen.style.opacity = '0';
                setTimeout(() => {
                    if (bootScreen) {
                        bootScreen.style.display = 'none';
                        bootScreen.style.pointerEvents = 'none';
                        this._unmountLoginVideo();
                    }
                    if (this._machine) this._machine.goto('BOOT_COMPLETE');
                    if (typeof this._onDone === 'function') this._onDone();
                    this._openPendingRecovery();
                }, 300);
            },

            _openPendingRecovery: function() {
                if (!this._pendingRecovery) return;
                this._pendingRecovery = false;
                setTimeout(() => {
                    try {
                        if (localStorage.getItem('berkeos_installed') === 'true' && typeof RecoveryMenu !== 'undefined') RecoveryMenu.open('manual');
                    } catch (e) { console.warn('Kurtarma açılamadı:', e); }
                }, 700);
            },

            _fadeOutAudio: function(audio, durationMs) {
                if (!audio || audio.paused) return;
                const steps = 10;
                const stepTime = durationMs / steps;
                const startVolume = audio.volume;
                let i = 0;
                const iv = setInterval(() => {
                    i++;
                    audio.volume = Math.max(0, startVolume * (1 - i / steps));
                    if (i >= steps) { clearInterval(iv); audio.pause(); }
                }, stepTime);
            }
        };

        window.BootFlow = BootFlow;
