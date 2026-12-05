
        function updateClock() {
            const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
            const locale = getCurrentLocale();
            const timeStr = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
            const dateStrShort = now.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
            const dateStrLong = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
            document.getElementById('clock-time').textContent = timeStr;
            document.getElementById('clock-date').textContent = dateStrShort;
            const wt = document.getElementById('widget-clock-time2');
            const wd = document.getElementById('widget-clock-date2');
            if (wt) wt.textContent = timeStr;
            if (wd) wd.textContent = dateStrLong;
        }

        function _activeStartButton() {
            const dockBtn = document.querySelector('#apple-dock-wrap .tile.launch');
            if (dockBtn && document.body.classList.contains('dock-apple') && dockBtn.getClientRects().length) return dockBtn;
            const b2 = document.getElementById('b2-start');
            if (b2 && document.body.classList.contains('taskbar-bar2') && b2.getClientRects().length) return b2;
            const a3 = document.getElementById('a3-orb');
            if (a3 && document.body.classList.contains('taskbar-aurora') && a3.getClientRects().length) return a3;
            return document.querySelector('.taskbar-start');
        }

        function _positionStartMenu(menu) {
            const btn = _activeStartButton();
            const margin = 12;
            if (!btn) {
                menu.style.left = margin + 'px';
                menu.style.bottom = '68px';
                menu.style.top = '';
                return;
            }
            const rect = btn.getBoundingClientRect();
            const menuWidth = menu.classList.contains('sm-compact') ? 400 : 460;
            let left = rect.left + (rect.width / 2) - (menuWidth / 2);
            left = Math.max(margin, Math.min(left, window.innerWidth - menuWidth - margin));
            menu.style.left = Math.round(left) + 'px';
            menu.style.top = '';
            menu.style.bottom = (window.innerHeight - rect.top + 8) + 'px';
        }

        function toggleStartMenu() {
            const menu = document.getElementById('start-menu');
            const opening = !menu.classList.contains('active');
            if (opening) _positionStartMenu(menu);
            menu.classList.toggle('active', opening);
            if (opening) {
                document.getElementById('start-search').focus();
                renderStartApps('');
                renderRecentApps();
            }
        }

        document.addEventListener('click', function(e) {
            const menu = document.getElementById('start-menu');
            const startBtn = document.querySelector('.taskbar-start');
            const appleLaunch = e.target.closest('#apple-dock-wrap .tile.launch');
            if (!menu.contains(e.target) && !startBtn.contains(e.target) && !e.target.closest('#b2-start') && !e.target.closest('.taskbar-search') && !appleLaunch) {
                menu.classList.remove('active');
            }
        });

        function renderStartApps(filter = '') {
            const container = document.getElementById('start-app-list');
            container.innerHTML = '';

            let apps = BerkeDW.apps.filter(a => !(a.installed && a.visible === false));
            if (filter) {
                apps = apps.filter(a =>
                    a.name.toLowerCase().includes(filter.toLowerCase()) ||
                    a.category.toLowerCase().includes(filter.toLowerCase())
                );
            }

            apps.sort((a, b) => {
                if (a.installed && !b.installed) return -1;
                if (!a.installed && b.installed) return 1;
                return a.name.localeCompare(b.name);
            });

            if (apps.length === 0) {
                container.innerHTML = `<div style="color:#666;text-align:center;padding:20px;">🔍 ${t('taskbar.no_results', 'Sonuç bulunamadı')}</div>`;
                return;
            }

            apps.forEach(app => {
                const div = document.createElement('div');
                div.className = 'app';
                div.dataset.appId = app.id;
                div.innerHTML = `
                    <span class="icon">${appIconHtml(app.id, app.icon, 22)}</span>
                    <span class="name">${app.name}</span>
                    ${app.installed ? '<span class="check">✓</span>' : '<span class="badge">📦</span>'}
                `;
                div.onclick = () => {
                    toggleStartMenu();
                    if (app.installed) {
                        openApp(app.id);
                    } else {
                        showNotification(t('taskbar.install_title', '📦 Yükle'), t('taskbar.app_loading', null, {name: app.name}), '📦');
                        BerkeDW.install(app.id);
                    }
                };
                container.appendChild(div);
            });
        }

        function renderRecentApps() {
            const container = document.getElementById('start-recent');
            if (!container) return;

            const recent = BerkeDW.apps
                .filter(a => a.installed && a.installDate && a.visible !== false)
                .sort((a, b) => new Date(b.installDate) - new Date(a.installDate))
                .slice(0, 5);

            if (recent.length === 0) {
                container.innerHTML = `<div style="color:#666;font-size:12px;padding:4px 8px;">${t('taskbar.no_apps_yet', 'Henüz uygulama yok')}</div>`;
                return;
            }

            container.innerHTML = recent.map(app => `
                <div class="item" onclick="openApp('${app.id}')">
                    <span class="icon">${appIconHtml(app.id, app.icon, 18)}</span>
                    ${app.name}
                </div>
            `).join('');
        }

        function filterStartMenu(value) {
            const menu = document.getElementById('start-menu');
            if (menu && !menu.classList.contains('active')) {
                menu.classList.add('active');
                renderRecentApps();
            }
            renderStartApps(value);
        }

        function updateStartMenuUser() {
            const user = SystemUsers.find(BerkeOS.store.user);
            if (user) {
                AvatarUtil.apply(document.getElementById('start-avatar'), user.avatar || '👤');
                document.getElementById('start-username').textContent = SystemUsers.displayName(BerkeOS.store.user);
                document.getElementById('start-role').textContent = user.role || 'User';
            }
        }

        function renderSafeModeBadge() {
            if (document.getElementById('safe-mode-badge')) return;
            const badge = document.createElement('div');
            badge.id = 'safe-mode-badge';
            badge.className = 'safe-mode-badge';
            badge.textContent = '🛡️ ' + t('taskbar.safemode_badge', 'Güvenli Mod — kapatmak için tıkla');
            badge.onclick = exitSafeMode;
            document.body.appendChild(badge);
        }

        async function exitSafeMode() {
            await BerkeDB.set('safe_mode', false);
            location.reload();
        }

        function lockScreen(opts) {
            if (document.getElementById('lock-screen-overlay')) return;
            opts = opts || {};
            if (typeof ScreenSaver !== 'undefined') ScreenSaver.hide();
            const menu = document.getElementById('start-menu');
            if (menu) menu.classList.remove('active');

            const needPw = (typeof IdleLock !== 'undefined') && IdleLock.requiresPassword();
            const username = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : '';

            const overlay = document.createElement('div');
            overlay.id = 'lock-screen-overlay';
            overlay.style.cssText = `
                position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;
                align-items:center;justify-content:center;gap:14px;color:#fff;
                background:rgba(5,8,15,0.25);backdrop-filter:blur(12px) brightness(0.8);
                -webkit-backdrop-filter:blur(12px) brightness(0.8);${needPw ? '' : 'cursor:pointer;'}
                user-select:none;
            `;
            overlay.innerHTML = `<div id="lock-clock" style="text-align:center;"></div><div id="lock-auth" style="display:flex;flex-direction:column;align-items:center;gap:10px;"></div>`;
            const clockEl = overlay.querySelector('#lock-clock');
            const authEl = overlay.querySelector('#lock-auth');

            function paint() {
                const locale = getCurrentLocale();
                const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
                clockEl.innerHTML = `
                    <div style="font-size:88px;font-weight:200;letter-spacing:2px;">${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</div>
                    <div style="font-size:20px;color:rgba(255,255,255,0.75);">${now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
                `;
            }
            paint();
            const tickId = setInterval(paint, 15000);

            let keyHandler = null;
            function unlock() {
                clearInterval(tickId);
                overlay.remove();
                if (keyHandler) document.removeEventListener('keydown', keyHandler);
                if (typeof IdleLock !== 'undefined') IdleLock._touch();
            }

            if (needPw) {
                authEl.innerHTML = `
                    <div style="margin-top:28px;font-size:14px;color:rgba(255,255,255,0.8);"></div>
                    <input id="lock-pw-input" type="password" autocomplete="off" style="width:240px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;font-size:14px;text-align:center;outline:none;">
                    <div id="lock-pw-msg" style="min-height:16px;font-size:12px;color:#ff6b6b;"></div>
                    <div id="lock-switch-user" style="cursor:pointer;font-size:12.5px;color:rgba(255,255,255,0.6);padding:6px 10px;border-radius:8px;"></div>
                `;
                const sw = authEl.querySelector('#lock-switch-user');
                sw.textContent = '👥 ' + t('users.switch_title', 'Kullanıcı Değiştir');
                sw.addEventListener('click', (e) => { e.stopPropagation(); openSwitchUserScreen(); });
                authEl.firstElementChild.textContent = username;
                const input = authEl.querySelector('#lock-pw-input');
                const msg = authEl.querySelector('#lock-pw-msg');
                input.placeholder = t('lock.password_ph', 'Şifre');
                input.addEventListener('keydown', (e) => {
                    e.stopPropagation();
                    if (e.key !== 'Enter') return;
                    if (SystemUsers.lockRemaining(username) > 0) { msg.textContent = SystemUsers.lockMessage(username); return; }
                    if (SystemUsers.verifyPassword(username, input.value)) { unlock(); return; }
                    input.value = '';
                    const hint = SystemUsers.passwordHint(username);
                    msg.textContent = (SystemUsers.lockRemaining(username) > 0) ? SystemUsers.lockMessage(username) : t('users.wrong_password', 'Yanlış şifre!');
                    if (hint) msg.textContent += ' 💡 ' + hint;
                });
                if (typeof PasskeyLogin !== 'undefined') PasskeyLogin.attach(authEl, username, unlock, msg);
                overlay.addEventListener('click', () => input.focus());
                document.body.appendChild(overlay);
                input.focus();
            } else {
                authEl.innerHTML = `<div style="margin-top:40px;font-size:13px;color:rgba(255,255,255,0.55);">${t('lock.hint', 'Kilidi açmak için tıkla veya bir tuşa bas')}</div>`;
                document.body.appendChild(overlay);
                keyHandler = unlock;
                overlay.addEventListener('click', unlock);
                document.addEventListener('keydown', keyHandler);
            }

            if (!opts.auto) {
                showNotification(t('lock.locked_title', '🔒 Kilitlendi'), t('lock.locked_msg', 'Ekran kilitlendi.'), '🔒', true);
            }
        }

        let _switchUserPending = null;
        let _switchUserNewAvatar = '🧑';


        function _suInjectStyle() {
            if (document.getElementById('su2-style')) return;
            const st = document.createElement('style');
            st.id = 'su2-style';
            st.textContent = `
            #switch-user-overlay{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;
                background:radial-gradient(1200px 700px at 50% 0%,rgba(0,150,255,.22),transparent 60%),radial-gradient(900px 600px at 100% 100%,rgba(150,60,255,.20),transparent 60%),rgba(6,9,18,.72);
                backdrop-filter:blur(34px) saturate(1.4) brightness(.75);-webkit-backdrop-filter:blur(34px) saturate(1.4) brightness(.75);
                animation:su2-fade .28s ease both;font-family:inherit;overflow:auto;padding:24px 16px;box-sizing:border-box}
            @keyframes su2-fade{from{opacity:0}to{opacity:1}}
            @keyframes su2-rise{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}
            @keyframes su2-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}
            #switch-user-overlay .su2-clock{position:absolute;top:28px;left:36px;line-height:1.05;text-shadow:0 2px 18px rgba(0,0,0,.4)}
            #switch-user-overlay .su2-time{font-size:54px;font-weight:300;letter-spacing:1px}
            #switch-user-overlay .su2-date{font-size:15px;opacity:.75;margin-top:4px}
            #switch-user-overlay .su2-title{font-size:26px;font-weight:600;letter-spacing:.3px;margin-bottom:6px;animation:su2-rise .4s ease both}
            #switch-user-overlay .su2-sub{font-size:13px;opacity:.6;margin-bottom:34px;animation:su2-rise .4s .05s ease both}
            #switch-user-overlay .su2-row{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;max-width:900px}
            #switch-user-overlay .su2-wrap{position:relative;animation:su2-rise .45s ease both}
            #switch-user-overlay .su2-card{cursor:pointer;width:158px;padding:22px 12px 16px;border-radius:22px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;
                background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.18);
                box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 14px 40px rgba(0,0,0,.35);transition:transform .22s cubic-bezier(.3,1.4,.5,1),background .2s,border-color .2s,box-shadow .2s}
            #switch-user-overlay .su2-card:hover{transform:translateY(-6px) scale(1.03);border-color:rgba(255,255,255,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 22px 50px rgba(0,0,0,.45)}
            #switch-user-overlay .su2-card.sel{border-color:rgba(0,212,255,.8);box-shadow:0 0 0 3px rgba(0,212,255,.25),0 22px 50px rgba(0,0,0,.45)}
            #switch-user-overlay .su2-card.act{background:linear-gradient(160deg,rgba(0,212,255,.28),rgba(90,80,255,.14))}
            #switch-user-overlay .su2-ring{width:96px;height:96px;border-radius:50%;padding:3px;display:flex;align-items:center;justify-content:center;
                background:conic-gradient(from 210deg,#00d4ff,#7a5cff,#ff5cc8,#00d4ff);box-shadow:0 8px 24px rgba(0,0,0,.35)}
            #switch-user-overlay .su2-ring>.su2-in{width:100%;height:100%;border-radius:50%;background:rgba(14,18,32,.9);display:flex;align-items:center;justify-content:center;overflow:hidden}
            #switch-user-overlay .su2-in .su-av{font-size:50px}
            #switch-user-overlay .su2-in .su-av.av-img{width:100%;height:100%;border-radius:50%;background-size:cover;background-position:center}
            #switch-user-overlay .su2-name{font-size:16px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
            #switch-user-overlay .su2-chip{font-size:11px;padding:2px 10px;border-radius:99px;background:rgba(255,255,255,.12);color:rgba(255,255,255,.8)}
            #switch-user-overlay .su2-badge{font-size:10.5px;color:#7fe8ff;display:flex;align-items:center;gap:5px;height:14px}
            #switch-user-overlay .su2-badge i{width:7px;height:7px;border-radius:50%;background:#37e08a;box-shadow:0 0 8px #37e08a;display:inline-block}
            #switch-user-overlay .su2-lock{font-size:11px;opacity:.55;height:14px}
            #switch-user-overlay .su2-del{position:absolute;top:-8px;right:-8px;z-index:2;width:26px;height:26px;border-radius:50%;background:rgba(255,70,70,.9);color:#fff;font-size:12px;
                display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transform:scale(.7);transition:.18s;box-shadow:0 4px 12px rgba(0,0,0,.4)}
            #switch-user-overlay .su2-wrap:hover .su2-del{opacity:1;transform:scale(1)}
            #switch-user-overlay .su2-add{border-style:dashed;background:rgba(255,255,255,.04);justify-content:center;min-height:196px;color:rgba(255,255,255,.7)}
            #switch-user-overlay .su2-plus{width:64px;height:64px;border-radius:50%;border:2px dashed rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:200}
            #switch-user-overlay .su2-panel{margin-top:30px;display:none;flex-direction:column;align-items:center;gap:12px;padding:18px 20px;border-radius:20px;min-width:310px;
                background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 16px 44px rgba(0,0,0,.4);animation:su2-rise .3s ease both}
            #switch-user-overlay .su2-panel.shake{animation:su2-shake .4s ease}
            #switch-user-overlay .su2-panel .lbl{font-size:13px;opacity:.75}
            #switch-user-overlay .su2-inrow{display:flex;gap:8px;width:100%}
            #switch-user-overlay .su2-inp{flex:1;min-width:0;padding:11px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.28);color:#fff;font-size:14px;outline:none;box-sizing:border-box;width:100%}
            #switch-user-overlay .su2-inp:focus{border-color:#00d4ff;box-shadow:0 0 0 3px rgba(0,212,255,.2)}
            #switch-user-overlay .su2-go{padding:0 18px;border-radius:12px;border:0;cursor:pointer;color:#fff;font-size:15px;font-weight:600;background:linear-gradient(135deg,#00b4ff,#6a5cff);box-shadow:0 6px 18px rgba(0,140,255,.4)}
            #switch-user-overlay .su2-go:hover{filter:brightness(1.12)}
            #switch-user-overlay .su2-err{color:#ff7b88;font-size:12.5px;min-height:15px}
            #switch-user-overlay .su2-emo{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
            #switch-user-overlay .su2-emo span{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;background:rgba(255,255,255,.08);border:2px solid transparent}
            #switch-user-overlay .su2-emo span.on{border-color:#00d4ff;background:rgba(0,212,255,.2)}
            #switch-user-overlay .su2-cancel{margin-top:26px;padding:8px 22px;border-radius:99px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:rgba(255,255,255,.8);font-size:13px;cursor:pointer;transition:.15s}
            #switch-user-overlay .su2-cancel:hover{background:rgba(255,255,255,.2)}
            @media(max-width:560px){#switch-user-overlay .su2-clock{display:none}#switch-user-overlay .su2-card{width:136px}}
            `;
            document.head.appendChild(st);
        }

        function openSwitchUserScreen() {
            if (document.getElementById('switch-user-overlay')) return;
            const menu = document.getElementById('start-menu');
            if (menu) menu.classList.remove('active');
            _suInjectStyle();
            _switchUserPending = null;

            const overlay = document.createElement('div');
            overlay.id = 'switch-user-overlay';
            overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeSwitchUserScreen(); });
            overlay._esc = (e) => { if (e.key === 'Escape') closeSwitchUserScreen(); };
            document.addEventListener('keydown', overlay._esc);

            const E = (x) => Security.escapeHtml(String(x == null ? '' : x));
            const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
            const tick = () => {
                const n = new Date();
                const tm = overlay.querySelector('.su2-time'), dt = overlay.querySelector('.su2-date');
                if (tm) tm.textContent = n.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
                if (dt) dt.textContent = n.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
            };

            function paint() {
                const users = SystemUsers.getAll();
                const activeUsername = SystemUsers.getActiveUsername();
                const emojis = ['🧑', '👩', '🧔', '🧑‍💻', '🦊', '🐱', '🐼', '🚀', '🎮', '🌙'];
                overlay.innerHTML = `
                    <div class="su2-clock"><div class="su2-time"></div><div class="su2-date"></div></div>
                    <div class="su2-title">${E(t('users.switch_title', 'Kullanıcı Değiştir'))}</div>
                    <div class="su2-sub">${E(tl('l.taskbar.choose_an_account_to_continue'))}</div>
                    <div class="su2-row">
                        ${users.map((u, i) => {
                            const isAct = u.name === activeUsername;
                            const canDel = (u.name !== 'Berke' && !isAct);
                            return `
                            <div class="su2-wrap" style="animation-delay:${i * 0.05}s">
                                ${canDel ? `<span class="su2-del" onclick="switchUserDelete('${Security.jsArg(u.name)}', event)" title="${E(t('users.delete_title', 'Kullanıcıyı sil'))}">✕</span>` : ''}
                                <div class="su2-card ${isAct ? 'act' : ''} ${_switchUserPending === u.name ? 'sel' : ''}" onclick="switchUserSelect('${Security.jsArg(u.name)}')">
                                    <div class="su2-ring"><div class="su2-in">${AvatarUtil.html(u.avatar, 'su-av')}</div></div>
                                    <div class="su2-name">${E(u.name)}</div>
                                    <span class="su2-chip">${E(u.role || '')}</span>
                                    ${isAct ? `<div class="su2-badge"><i></i>${E(tl('l.taskbar.active'))}</div>` : (u.password ? `<div class="su2-lock">🔒 ${E(tl('l.taskbar.password'))}</div>` : '<div class="su2-lock"></div>')}
                                </div>
                            </div>`;
                        }).join('')}
                        <div class="su2-wrap" style="animation-delay:${users.length * 0.05}s">
                            <div class="su2-card su2-add" onclick="switchUserAddNew()">
                                <div class="su2-plus">+</div>
                                <div class="su2-name" style="font-weight:500;font-size:14px;">${E(t('users.add_new', 'Yeni Kullanıcı'))}</div>
                            </div>
                        </div>
                    </div>
                    <div id="switch-user-pwbox" class="su2-panel">
                        <div class="lbl" id="switch-user-pwlbl"></div>
                        <div class="su2-inrow">
                            <input id="switch-user-password" class="su2-inp" type="password" autocomplete="off" placeholder="${E(t('users.password_placeholder', 'Şifre'))}" onkeydown="if(event.key==='Enter')switchUserConfirm()">
                            <button class="su2-go" onclick="switchUserConfirm()" title="${E(t('common.open', 'Aç'))}">➜</button>
                        </div>
                        <span id="switch-user-error" class="su2-err"></span>
                    </div>
                    <div id="switch-user-newbox" class="su2-panel">
                        <div class="lbl">${E(tl('l.taskbar.create_a_new_account'))}</div>
                        <div class="su2-emo">${emojis.map(e => `<span class="${e === _switchUserNewAvatar ? 'on' : ''}" onclick="switchUserPickAvatar('${e}')">${e}</span>`).join('')}</div>
                        <input id="switch-user-newname" class="su2-inp" type="text" maxlength="24" autocomplete="off" placeholder="${E(t('users.new_username_prompt', 'Yeni kullanıcı adı:').replace(/:\s*$/, ''))}" onkeydown="if(event.key==='Enter')document.getElementById('switch-user-newpw').focus()">
                        <div class="su2-inrow">
                            <input id="switch-user-newpw" class="su2-inp" type="password" autocomplete="new-password" placeholder="${E(tl('l.taskbar.password_optional'))}" onkeydown="if(event.key==='Enter')switchUserCreateSubmit()">
                            <button class="su2-go" onclick="switchUserCreateSubmit()" title="${E(tl('l.taskbar.create'))}">✓</button>
                        </div>
                        <span id="switch-user-newerr" class="su2-err"></span>
                    </div>
                    <div class="su2-cancel" onclick="closeSwitchUserScreen()">✕ ${E(t('common.cancel', 'İptal'))}</div>
                `;
                tick();
            }
            paint();
            window._switchUserPaint = paint;
            overlay._clock = setInterval(tick, 15000);
            document.body.appendChild(overlay);
        }

        function switchUserPickAvatar(a) {
            _switchUserNewAvatar = a;
            document.querySelectorAll('#switch-user-newbox .su2-emo span').forEach(el => el.classList.toggle('on', el.textContent === a));
        }

        function _suShake(id) {
            const el = document.getElementById(id); if (!el) return;
            el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        }

        function switchUserSelect(username) {
            _switchUserPending = username;
            const user = SystemUsers.find(username);
            if (!user || !user.password) {
                doSwitchUser(username, '');
                return;
            }
            document.querySelectorAll('#switch-user-overlay .su2-card').forEach(c => c.classList.remove('sel'));
            document.querySelectorAll('#switch-user-overlay .su2-card').forEach(c => { if (c.querySelector('.su2-name') && c.querySelector('.su2-name').textContent === username) c.classList.add('sel'); });
            const nb = document.getElementById('switch-user-newbox'); if (nb) nb.style.display = 'none';
            const box = document.getElementById('switch-user-pwbox');
            if (box) box.style.display = 'flex';
            const lbl = document.getElementById('switch-user-pwlbl');
            if (lbl) lbl.textContent = username + ' — ' + tl('l.taskbar.enter_your_password');
            const err = document.getElementById('switch-user-error'); if (err) err.textContent = '';
            const pwInput = document.getElementById('switch-user-password');
            if (pwInput) { pwInput.value = ''; pwInput.focus(); }
        }

        function switchUserConfirm() {
            const pw = document.getElementById('switch-user-password')?.value || '';
            doSwitchUser(_switchUserPending, pw);
        }

        function doSwitchUser(username, password) {
            const result = SystemUsers.login(username, password);
            if (!result.success) {
                const err = document.getElementById('switch-user-error');
                if (err) err.textContent = result.message;
                _suShake('switch-user-pwbox');
                const pi = document.getElementById('switch-user-password'); if (pi) { pi.select(); }
                return;
            }
            closeSwitchUserScreen();
            showNotification('👤 ' + t('users.switching_title', 'Kullanıcı Değiştiriliyor'), result.message, '👤', true);
            setTimeout(() => location.reload(), 300);
        }

        function switchUserDelete(username, event) {
            if (event) { event.stopPropagation(); event.preventDefault(); }
            if (!SystemUsers.isAdmin()) {
                showNotification(t('users.no_permission_title', '🔒 Yetki Yok'), t('users.no_permission_delete', 'Kullanıcı silmek için yönetici (Administrator) yetkisi gerekir.'), '🔒');
                return;
            }
            if (!confirm(t('users.delete_confirm', '\'{username}\' kullanıcısı ve giriş kaydı kalıcı olarak silinsin mi?', {username}))) return;
            const result = SystemUsers.delete(username);
            if (result && window._switchUserPaint) window._switchUserPaint();
        }

        function switchUserAddNew() {
            if (!SystemUsers.isAdmin()) {
                showNotification(t('users.no_permission_title', '🔒 Yetki Yok'), t('users.no_permission_create', 'Yeni kullanıcı oluşturmak için yönetici (Administrator) yetkisi gerekir.'), '🔒');
                return;
            }
            _switchUserPending = null;
            document.querySelectorAll('#switch-user-overlay .su2-card').forEach(c => c.classList.remove('sel'));
            const pb = document.getElementById('switch-user-pwbox'); if (pb) pb.style.display = 'none';
            const nb = document.getElementById('switch-user-newbox'); if (nb) nb.style.display = 'flex';
            const n = document.getElementById('switch-user-newname'); if (n) n.focus();
        }

        function switchUserCreateSubmit() {
            const username = (document.getElementById('switch-user-newname')?.value || '').trim();
            const password = document.getElementById('switch-user-newpw')?.value || '';
            const err = document.getElementById('switch-user-newerr');
            if (!username) { if (err) err.textContent = tl('l.taskbar.enter_a_username'); _suShake('switch-user-newbox'); return; }
            const created = SystemUsers.create(username, { password, role: 'User', avatar: _switchUserNewAvatar });
            if (!created) {
                if (err) err.textContent = t('users.name_taken', 'Bu kullanıcı adı zaten var.');
                _suShake('switch-user-newbox');
                return;
            }
            if (window._switchUserPaint) window._switchUserPaint();
        }

        function closeSwitchUserScreen() {
            const overlay = document.getElementById('switch-user-overlay');
            if (overlay) {
                if (overlay._clock) clearInterval(overlay._clock);
                if (overlay._esc) document.removeEventListener('keydown', overlay._esc);
                overlay.remove();
            }
            window._switchUserPaint = null;
            _switchUserPending = null;
        }

        function sleepSystem() {
            if (document.getElementById('sleep-overlay')) return;
            if (typeof ScreenSaver !== 'undefined') ScreenSaver.hide();
            const ov = document.createElement('div');
            ov.id = 'sleep-overlay';
            ov.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#000;color:#fff;opacity:0;transition:opacity .9s ease;user-select:none;cursor:default;';
            ov.innerHTML = `
                <div id="sleep-msg" style="display:flex;flex-direction:column;align-items:center;gap:18px;transition:opacity .8s ease;">
                    <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:.9"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
                    <div style="font-size:22px;font-weight:300;letter-spacing:.5px;">${t('taskbar.sleep_msg', 'Sistem uyku moduna alınıyor...')}</div>
                </div>`;
            document.body.appendChild(ov);
            requestAnimationFrame(() => requestAnimationFrame(() => { ov.style.opacity = '1'; }));

            let asleep = false, lastX = null, lastY = null, wakeT = 0;
            const wake = () => {
                clearTimeout(wakeT);
                ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'].forEach(ev => window.removeEventListener(ev, onInput, true));
                ov.remove();
                lockScreen();
            };
            const onInput = (e) => {
                if (!asleep) { e.stopPropagation(); e.preventDefault(); return; }
                if (e.type === 'mousemove') {
                    if (lastX === null) { lastX = e.clientX; lastY = e.clientY; return; }
                    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 4) return;
                }
                e.stopPropagation(); e.preventDefault();
                wake();
            };
            ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'].forEach(ev => window.addEventListener(ev, onInput, true));

            wakeT = setTimeout(() => {
                const msg = ov.querySelector('#sleep-msg'); if (msg) msg.style.opacity = '0';
                setTimeout(() => { ov.style.cursor = 'none'; asleep = true; lastX = lastY = null; }, 900);
            }, 2400);
        }
        window.sleepSystem = sleepSystem;

        function systemAction(action, event) {
            toggleStartMenu();
            switch (action) {
                case 'sleep':
                    sleepSystem();
                    break;
                case 'reboot':
                    if (event && event.shiftKey) {
                        RecoveryMenu.open('manual');
                        break;
                    }
                    showNotification(t('taskbar.restart_title', '🔄 Yeniden başlatma'), t('taskbar.restart_msg', 'Sistem yeniden başlatılıyor...'), '🔄');
                    document.querySelectorAll('.window').forEach(w => {
                        if (w.style.display !== 'none') closeWindow(w);
                    });
                    setTimeout(() => {
                        location.reload();
                    }, 1500);
                    break;
                case 'shutdown':
                    showNotification(t('taskbar.shutdown_title', '⏻ Kapatma'), t('taskbar.shutdown_msg', 'Sistem kapatılıyor...'), '⏻');
                    document.getElementById('desktop').style.opacity = '0';
                    setTimeout(() => {
                        document.getElementById('desktop').style.display = 'none';
                        document.getElementById('taskbar').style.display = 'none';
                        document.getElementById('dock').style.display = 'none';
                        document.getElementById('ai-toggle').style.display = 'none';
                        RecoveryMenu.open('shutdown');
                    }, 1500);
                    break;
            }
        }

        window.ppRangeFill = function (el) {
            const mn = parseFloat(el.min) || 0, mx = parseFloat(el.max) || 100;
            el.style.setProperty('--v', (((parseFloat(el.value) - mn) / ((mx - mn) || 1)) * 100).toFixed(1) + '%');
        };
        const PP_SVG = (inner) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
        function ppVolIcon(v) {
            const sp = '<path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor" stroke="none"/>';
            if (v <= 0) return PP_SVG(sp + '<path d="M16 9l5 6M21 9l-5 6"/>');
            if (v < 40) return PP_SVG(sp + '<path d="M15.5 9a4 4 0 010 6"/>');
            if (v < 75) return PP_SVG(sp + '<path d="M15.5 8.5a5 5 0 010 7"/>');
            return PP_SVG(sp + '<path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.2 5.8a8.6 8.6 0 010 12.4"/>');
        }

        function toggleVolume() {
            const existing = document.querySelector('.volume-slider');
            if (existing) { existing.remove(); return; }

            const slider = document.createElement('div');
            slider.className = 'volume-slider';
            const LS = (typeof LiteSys !== 'undefined') ? LiteSys : null;
            const curVol = LS ? LS.state.volume : 80;
            const presets = [0, 25, 50, 75, 100];
            slider.innerHTML = `
                <div class="pp-head">
                    <button type="button" class="pp-ic" id="vol-mute" title="${t('taskbar.mute', 'Sessiz')}">${ppVolIcon(curVol)}</button>
                    <div class="pp-ttl">${t('taskbar.volume_h', 'Ses Seviyesi')}</div>
                    <div class="pp-val"><span id="vol-label">${curVol}</span><small>%</small></div>
                </div>
                <input type="range" min="0" max="100" value="${curVol}" id="vol-slider">
                <div class="pp-chips">${presets.map(p => `<button type="button" class="pp-chip" data-p="${p}">${p}</button>`).join('')}</div>
                <div class="pp-sec">${tl('l.task_manager.apps')}</div>
                <div class="pp-mix" id="vol-mix"></div>
                <div class="pp-sec">${tl('l.taskbar.output_device')}</div>
                <select class="pp-sel" id="vol-dev"><option value="">${tl('l.personalization.default')}</option></select>
                <button type="button" class="pp-btn pp-test" id="vol-test">🔊 ${tl('l.taskbar.play_test_sound')}</button>
            `;
            document.body.appendChild(slider);

            const range = slider.querySelector('#vol-slider'), label = slider.querySelector('#vol-label'), mute = slider.querySelector('#vol-mute');
            let prev = curVol > 0 ? curVol : 50;
            const setVol = (v) => {
                label.textContent = v; mute.innerHTML = ppVolIcon(+v); window.ppRangeFill(range);
                if (LS) LS.set('volume', String(v));
                slider.querySelectorAll('.pp-chip').forEach(c => c.classList.toggle('on', +c.dataset.p === +v));
            };
            window.ppRangeFill(range);
            slider.querySelectorAll('.pp-chip').forEach(c => c.classList.toggle('on', +c.dataset.p === +curVol));
            range.addEventListener('input', () => { if (+range.value > 0) prev = +range.value; setVol(range.value); });
            slider.addEventListener('wheel', (e) => {
                if (e.target.closest('.pp-mix, .pp-sel')) return;
                e.preventDefault();
                range.value = Math.max(0, Math.min(100, +range.value + (e.deltaY < 0 ? 5 : -5)));
                if (+range.value > 0) prev = +range.value; setVol(range.value);
            }, { passive: false });
            mute.addEventListener('click', () => { range.value = (+range.value > 0) ? 0 : prev; setVol(range.value); });
            slider.querySelectorAll('.pp-chip').forEach(c => c.addEventListener('click', () => { range.value = c.dataset.p; if (+range.value > 0) prev = +range.value; setVol(range.value); }));

            const mix = slider.querySelector('#vol-mix');
            const esc = (x) => String(x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
            const renderMix = () => {
                if (!LS || !slider.isConnected) return;
                const apps = LS.activeApps();
                const sig = apps.map(a => a.id + ':' + a.name).join('|');
                if (mix.dataset.sig === sig) return;
                mix.dataset.sig = sig;
                if (!apps.length) { mix.innerHTML = `<div class="pp-empty">${tl('l.taskbar.no_app_is_playing_sound')}</div>`; return; }
                mix.innerHTML = apps.map(a => a.vol === null
                    ? `<div class="pp-app"><span>${esc(a.name)}</span><em>${tl('l.taskbar.master')}</em></div>`
                    : `<div class="pp-app"><span>${esc(a.name)}</span><input type="range" min="0" max="100" value="${a.vol}" data-id="${esc(a.id)}"><b>${a.vol}</b></div>`).join('');
                mix.querySelectorAll('input[type=range]').forEach(r => {
                    window.ppRangeFill(r);
                    r.addEventListener('input', () => { window.ppRangeFill(r); r.nextElementSibling.textContent = r.value; LS.setAppVol(r.dataset.id, r.value); });
                });
            };
            renderMix();
            const mixTimer = setInterval(() => { if (!slider.isConnected) clearInterval(mixTimer); else renderMix(); }, 1000);

            const dev = slider.querySelector('#vol-dev');
            if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices && HTMLMediaElement.prototype.setSinkId) {
                navigator.mediaDevices.enumerateDevices().then(list => {
                    list.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default').forEach((d, i) => {
                        const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || (tl('l.taskbar.device') + ' ' + (i + 1)); dev.appendChild(o);
                    });
                    if (LS) dev.value = LS.state.sink || '';
                }).catch(() => {});
                dev.addEventListener('change', () => { if (LS) LS.setSink(dev.value); });
            } else { dev.disabled = true; dev.title = tl('l.taskbar.not_supported_by_this_browser'); }

            slider.querySelector('#vol-test').addEventListener('click', () => {
                try {
                    const AC = window.AudioContext || window.webkitAudioContext, c = new AC(), o = c.createOscillator(), g = c.createGain();
                    o.type = 'sine'; o.frequency.value = 660; g.gain.value = 0.2;
                    o.connect(g); g.connect(c.destination); o.start();
                    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5); o.stop(c.currentTime + 0.5);
                    setTimeout(() => c.close(), 700);
                } catch (e) {}
            });

            setTimeout(() => {
                document.addEventListener('click', function closeVol(e) {
                    if (!slider.isConnected) { document.removeEventListener('click', closeVol); return; }
                    if (!slider.contains(e.target) && !e.target.closest('#volume-icon')) {
                        slider.remove();
                        document.removeEventListener('click', closeVol);
                    }
                });
            }, 10);
        }

        let wifiConnected = true;

        function toggleWifi() {
            if (typeof NetworkPanel !== 'undefined') NetworkPanel.toggle();
        }
        function setWifiConnected(v) { wifiConnected = !!v; }

        function toggleCalendar() {
            const existing = document.querySelector('.calendar-popup');
            if (existing) { existing.remove(); return; }

            const today = new Date();
            let vy = today.getFullYear(), vm = today.getMonth();
            const loc = getCurrentLocale();
            const dayNames = [t('calendar.day_mon','Pt'), t('calendar.day_tue','Sa'), t('calendar.day_wed','Ça'), t('calendar.day_thu','Pe'), t('calendar.day_fri','Cu'), t('calendar.day_sat','Ct'), t('calendar.day_sun','Pz')];
            const chev = (d) => PP_SVG(`<path d="${d}"/>`);

            const popup = document.createElement('div');
            popup.className = 'calendar-popup';

            const render = () => {
                const startOffset = (new Date(vy, vm, 1).getDay() + 6) % 7;
                const dim = new Date(vy, vm + 1, 0).getDate();
                const prevDim = new Date(vy, vm, 0).getDate();
                const cells = [];
                for (let i = 0; i < startOffset; i++) cells.push({ d: prevDim - startOffset + 1 + i, o: true });
                for (let d = 1; d <= dim; d++) cells.push({ d });
                for (let n = 1; cells.length % 7; n++) cells.push({ d: n, o: true });
                const isCur = vy === today.getFullYear() && vm === today.getMonth();
                const title = new Date(vy, vm, 1).toLocaleString(loc, { month: 'long', year: 'numeric' });
                popup.innerHTML = `
                    <div class="pp-cal-head">
                        <button type="button" class="pp-nav" data-a="prev">${chev('M15 18l-6-6 6-6')}</button>
                        <div class="pp-cal-title">${title}</div>
                        <button type="button" class="pp-nav" data-a="next">${chev('M9 18l6-6-6-6')}</button>
                    </div>
                    <div class="pp-wd">${dayNames.map(d => `<span>${d}</span>`).join('')}</div>
                    <div class="pp-grid">${cells.map((c, i) => `<button type="button" data-a="open" class="pp-day${c.o ? ' o' : ''}${i % 7 >= 5 ? ' we' : ''}${(!c.o && isCur && c.d === today.getDate()) ? ' today' : ''}">${c.d}</button>`).join('')}</div>
                    <div class="pp-foot">
                        ${isCur ? '' : `<button type="button" class="pp-btn" data-a="today">${t('taskbar.today', 'Bugün')}</button>`}
                        <button type="button" class="pp-btn pri" data-a="open">📅 ${t('taskbar.open_calendar_app', 'Takvim uygulamasını aç')}</button>
                    </div>`;
            };
            render();
            popup.addEventListener('click', (e) => {
                e.stopPropagation();
                const b = e.target.closest('[data-a]'); if (!b) return;
                const a = b.dataset.a;
                if (a === 'prev') { vm--; if (vm < 0) { vm = 11; vy--; } render(); }
                else if (a === 'next') { vm++; if (vm > 11) { vm = 0; vy++; } render(); }
                else if (a === 'today') { vy = today.getFullYear(); vm = today.getMonth(); render(); }
                else if (a === 'open') { openApp('calendar'); popup.remove(); }
            });
            document.body.appendChild(popup);

            setTimeout(() => {
                document.addEventListener('click', function closeCal(e) {
                    if (!popup.isConnected) { document.removeEventListener('click', closeCal); return; }
                    if (!popup.contains(e.target) && !e.target.closest('.clock')) {
                        popup.remove();
                        document.removeEventListener('click', closeCal);
                    }
                });
            }, 10);
        }

        function updateAIStatus() {
            const statusEl = document.getElementById('ai-api-status');
            const modelEl = document.getElementById('ai-model-info');
            const modeLabel = document.getElementById('ai-mode-label');
            const jobTitleEl = document.getElementById('ai-job-title');
            const jobSelectEl = document.getElementById('ai-job-mode-select');

            if (BerkeAI.apiKey && BerkeAI.apiKey.trim() !== '') {
                statusEl.textContent = '🔑 API: ✅ ' + t('taskbar.connected', 'Bağlı');
                statusEl.className = 'status-ok';
            } else {
                statusEl.textContent = '🔑 API: ❌ ' + t('taskbar.key_required', 'Anahtar gerekli');
                statusEl.className = 'status-error';
            }

            if (modeLabel) {
                modeLabel.textContent = BerkeAI.mode === 'root' ? '(Root)' : '(User)';
                modeLabel.className = BerkeAI.mode === 'root' ? 'mode-label root' : 'mode-label';
            }

            const activeMode = BerkeAI.activeMode || 'ai';
            const modeInfo = (BerkeAI.modes && BerkeAI.modes[activeMode]) ? BerkeAI.modes[activeMode] : { icon: '🧠', label: 'BerkeAI' };
            if (jobTitleEl) jobTitleEl.textContent = `${modeInfo.icon} ${modeInfo.label}`;
            if (jobSelectEl) {
                if (jobSelectEl.value !== activeMode) jobSelectEl.value = activeMode;
                const modeColors = {
                    ai:    { bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.15)' },
                    cli:   { bg: 'rgba(255,200,0,0.18)',    border: 'rgba(255,200,0,0.55)' },
                    agent: { bg: 'rgba(0,212,255,0.18)',    border: 'rgba(0,212,255,0.55)' }
                };
                const c = modeColors[activeMode] || modeColors.ai;
                jobSelectEl.style.background = c.bg;
                jobSelectEl.style.borderColor = c.border;
                jobSelectEl.style.fontWeight = activeMode === 'ai' ? 'normal' : '700';
            }

            if (modelEl) {
                const providerLabel = (BerkeAI.providers && BerkeAI.providers[BerkeAI.provider]) ? BerkeAI.providers[BerkeAI.provider].label : '';
                modelEl.textContent = `${modeInfo.icon} ${modeInfo.label} · ${providerLabel ? providerLabel + ' · ' : ''}${BerkeAI.model}`;
            }

            if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
        }

        function updateApiStatusBadge() {
            const badge = document.getElementById('api-status-badge');
            if (!badge) return;
            const status = ApiKeyManager.getStatus();

            if (status.status === 'valid') {
                badge.textContent = '✅ ' + status.message;
                badge.className = 'status-badge valid';
            } else if (status.status === 'missing') {
                badge.textContent = '❌ ' + status.message;
                badge.className = 'status-badge missing';
            } else {
                badge.textContent = '⚠️ ' + status.message;
                badge.className = 'status-badge invalid';
            }
        }

        function toggleTrayOverflow(e, forceClose) {
            if (e) e.stopPropagation();
            const panel = document.getElementById('tray-overflow-panel');
            const btn = document.getElementById('tray-overflow-btn');
            if (!panel) return;
            if (forceClose) {
                panel.classList.remove('active');
            } else {
                panel.classList.toggle('active');
                if (typeof trayUpdateDND === 'function') trayUpdateDND();
            }
            if (btn) btn.classList.toggle('active', panel.classList.contains('active'));
        }

        function trayToggleDND() {
            if (typeof NotifDND === 'undefined') return;
            NotifDND.state.manual = !NotifDND.state.manual;
            NotifDND.save();
            trayUpdateDND();
        }
        function trayUpdateDND() {
            const c = document.getElementById('tray-dnd-cell'); if (!c || typeof NotifDND === 'undefined') return;
            c.classList.toggle('tray-cell-on', !!NotifDND.state.manual);
        }
        document.addEventListener('DOMContentLoaded', trayUpdateDND);

        document.addEventListener('click', (e) => {
            const panel = document.getElementById('tray-overflow-panel');
            if (panel && panel.classList.contains('active') &&
                !panel.contains(e.target) && !e.target.closest('#tray-overflow-btn')) {
                panel.classList.remove('active');
                document.getElementById('tray-overflow-btn')?.classList.remove('active');
            }
        });

        let _showDesktopRestoreList = [];
        function showDesktop() {
            if (_showDesktopRestoreList.length) {
                _showDesktopRestoreList.forEach(win => {
                    if (document.body.contains(win)) win.classList.remove('minimized');
                });
                _showDesktopRestoreList = [];
                updateDock();
                return;
            }
            const openWindows = Array.from(document.querySelectorAll('.window:not(.minimized)'));
            if (!openWindows.length) return;
            _showDesktopRestoreList = openWindows;
            openWindows.forEach(win => minimizeWindow(win));
        }

        (function setupDesktopPeek() {
            const strip = document.getElementById('show-desktop-strip');
            if (!strip) return;
            let peekTimer = null;
            const PEEK_DELAY_MS = 350;
            const endPeek = () => { clearTimeout(peekTimer); peekTimer = null; document.body.classList.remove('desk-peek'); };
            strip.addEventListener('mouseenter', () => {
                clearTimeout(peekTimer);
                peekTimer = setTimeout(() => {
                    if (document.querySelector('.window:not(.minimized)')) document.body.classList.add('desk-peek');
                }, PEEK_DELAY_MS);
            });
            strip.addEventListener('mouseleave', endPeek);
            strip.addEventListener('click', endPeek);
            window.addEventListener('blur', endPeek);
        })();
