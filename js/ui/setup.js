
        let setupStep = 0;

        window.__setupCustomAvatar = null;
        function setupAvatarEmoji(v) {
            window.__setupCustomAvatar = null;
            AvatarUtil.apply(document.getElementById('setup-avatar-preview'), v);
            const r = document.getElementById('setup-avatar-reset'); if (r) r.classList.add('hidden');
        }
        async function setupAvatarUpload() {
            const err = document.getElementById('setup-avatar-err'); err.textContent = '';
            const url = await AvatarUtil.pick(code => { err.textContent = AvatarUtil.errorText(code); });
            if (!url) return;
            window.__setupCustomAvatar = url;
            AvatarUtil.apply(document.getElementById('setup-avatar-preview'), url);
            document.getElementById('setup-avatar-reset').classList.remove('hidden');
        }
        function setupAvatarReset() {
            setupAvatarEmoji(document.getElementById('setup-avatar').value || '👤');
        }
        window.setupAvatarEmoji = setupAvatarEmoji; window.setupAvatarUpload = setupAvatarUpload; window.setupAvatarReset = setupAvatarReset;

        const SETUP_LAST = 8;
        const SETUP_STEPS_SHOWN = 7;

        function goSetupStep(n, back) {
            if (n < 0 || n > SETUP_LAST) return;
            document.querySelectorAll('.setup-step-content').forEach(c => { c.style.display = 'none'; c.classList.remove('active'); });
            setupStep = n;
            const cont = document.getElementById('setup-container');
            if (cont) cont.classList.toggle('so-back', !!back);
            const cur = document.querySelector(`.setup-step-content[data-step="${setupStep}"]`);
            if (cur) cur.style.display = 'block';
            document.querySelectorAll('.setup-step').forEach((s, i) => {
                s.classList.remove('active', 'done');
                if (i === setupStep) s.classList.add('active');
                else if (i < setupStep) s.classList.add('done');
            });
            updateSetupBackArrow();
            if (setupStep === 2) { const ed = document.querySelector('#setup-edition-grid .setup-edition-card.selected'); if (ed) selectEdition(ed); }
            if (setupStep === 5) buildSetupThemeCards();
            if (setupStep === 6) mountSetupPacks();
            if (setupStep === 3) setTimeout(() => { const u = document.getElementById('setup-username'); if (u && setupStep === 3) u.focus(); }, 350);
            if (setupStep === SETUP_LAST) startFinishProgress();
        }
        function mountSetupPacks() {
            const host = document.getElementById('setup-pk-host'); if (!host) return;
            const go = () => { try { OfflinePacks.embedSetup(host); } catch (e) { host.textContent = String(e && e.message || e); } };
            if (window.OfflinePacks) return go();
            const sc = document.createElement('script'); sc.src = 'js/apps/offline-packs.js'; sc.onload = go;
            sc.onerror = () => { host.textContent = t('setup.pk_fail', 'Paket listesi yüklenemedi (internet?). Bu adımı atlayabilirsin.'); };
            document.head.appendChild(sc);
        }
        function setupNext() {
            if (setupStep === 6 && window.OfflinePacks && OfflinePacks.busy) { OfflinePacks.msg = t('setup.pk_wait', 'İndirme sürüyor, bitmesini bekle…'); OfflinePacks.paintSetup(); return; }
            if (setupStep < SETUP_LAST) goSetupStep(setupStep + 1, false);
        }
        function setupPrev() { if (setupStep > 0 && setupStep < SETUP_LAST) goSetupStep(setupStep - 1, true); }

        function updateSetupBackArrow() {
            const arrow = document.getElementById('setup-back-arrow');
            const cont = document.getElementById('setup-container');
            const hero = (setupStep === 0 || setupStep === SETUP_LAST);
            if (arrow) arrow.classList.toggle('hidden-nav', hero);
            if (cont) cont.classList.toggle('so-hero', hero);
            const cnt = document.getElementById('setup-count');
            if (cnt) cnt.textContent = hero ? '' : `${setupStep} / ${SETUP_STEPS_SHOWN}`;
            const nx = document.getElementById('setup-next');
            if (nx) {
                const lastReal = (setupStep === SETUP_STEPS_SHOWN);
                const lab = nx.querySelector('span');
                if (lab) lab.textContent = lastReal ? t('setup.install_btn', 'Kurulumu Başlat') : t('setup.next', 'İleri');
            }
        }

        document.addEventListener('keydown', (e) => {
            const scr = document.getElementById('setup-screen');
            if (!scr || !scr.classList.contains('active')) return;
            if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                if (setupStep === 0 || setupStep === SETUP_LAST) return;
                if (e.target.closest && e.target.closest('button')) return;
                e.preventDefault(); setupNext();
            } else if (e.key === 'Escape' && setupStep > 0 && setupStep < SETUP_LAST) { setupPrev(); }
        });

        const SETUP_EDITION_NAMES = { Home: 'Home', Pro: 'Pro', Workstation: 'Pro Workstation', Edu: 'Pro Edu', Education: 'Education', Enterprise: 'Enterprise', Christmas: 'Christmas', Forest: 'Forest', Sakura: 'Sakura', Halloween: 'Halloween', Ember: 'Ember' };
        const SETUP_EDITION_DESC = {
            Home: ['setup.ed_Home', 'Günlük kullanım için sade ve hızlı.'],
            Pro: ['setup.ed_Pro', 'Gelişmiş araçlar ve tam özelleştirme.'],
            Workstation: ['setup.ed_Workstation', 'Yoğun iş yükleri ve çoklu görev için.'],
            Edu: ['setup.ed_Edu', 'Eğitim kurumları için Pro özellikleri.'],
            Education: ['setup.ed_Education', 'Sınıf ve öğrenme odaklı sade deneyim.'],
            Enterprise: ['setup.ed_Enterprise', 'Kurumsal yönetim ve güvenlik özellikleri.'],
            Christmas: ['setup.ed_Christmas', 'Falling snow, warm red accent and a candy cane cursor.'],
            Forest: ['setup.ed_Forest', 'Fireflies, orange accent and a leaf cursor.'],
            Sakura: ['setup.ed_Sakura', 'Drifting cherry blossoms, pink accent and a petal cursor.'],
            Halloween: ['setup.ed_Halloween', 'Flying bats, purple accent and a pumpkin cursor.'],
            Ember: ['setup.ed_Ember', 'Rising sparks, ember accent and a flame cursor.']
        };
        function selectEdition(el) {
            document.querySelectorAll('#setup-edition-grid .setup-edition-card').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
            const ed = el.dataset.edition;
            const scr = document.getElementById('setup-screen');
            if (scr) { if (ed === 'Home') scr.removeAttribute('data-edition'); else scr.dataset.edition = ed; }
            const label = document.getElementById('setup-edition-label');
            if (label) label.textContent = 'BerkeOS ' + (SETUP_EDITION_NAMES[ed] || ed);
            const d = SETUP_EDITION_DESC[ed], dEl = document.getElementById('setup-edition-desc');
            if (dEl && d) dEl.textContent = t(d[0], d[1]);
        }
        window.selectEdition = selectEdition;

        function buildSetupThemeCards() {
            const grid = document.getElementById('setup-theme-grid'), sel = document.getElementById('setup-theme');
            if (!grid || !sel) return;
            if (grid.children.length) return;
            const fallback = ['#1d3a8a', '#5b6cf0'];
            [...sel.options].forEach(o => {
                const th = (typeof Themes !== 'undefined' && Themes[o.value]) ? Themes[o.value] : {};
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'so-th' + (o.value === sel.value ? ' selected' : ''); b.dataset.v = o.value;
                const sw = document.createElement('span'); sw.className = 'sw';
                sw.style.background = th.background || `linear-gradient(135deg, ${fallback[0]}, ${fallback[1]})`;
                if (th.taskbar) sw.style.setProperty('--tbc', th.taskbar);
                const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = o.textContent.replace(/^Berke/, '');
                b.append(sw, nm);
                b.addEventListener('click', () => {
                    sel.value = o.value;
                    grid.querySelectorAll('.so-th').forEach(x => x.classList.toggle('selected', x === b));
                });
                grid.appendChild(b);
            });
        }
        window.buildSetupThemeCards = buildSetupThemeCards;

        function setupInitUserStep() {
            const chips = document.getElementById('setup-avatar-chips'), sel = document.getElementById('setup-avatar');
            if (chips && sel) chips.addEventListener('click', (e) => {
                const b = e.target.closest('button[data-v]'); if (!b) return;
                sel.value = b.dataset.v; setupAvatarEmoji(b.dataset.v);
                chips.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
            });
            const reset = document.getElementById('setup-avatar-reset');
            if (reset) new MutationObserver(() => {
                if (!chips) return;
                const custom = !reset.classList.contains('hidden');
                chips.querySelectorAll('button').forEach(x => x.classList.toggle('on', !custom && x.dataset.v === sel.value));
            }).observe(reset, { attributes: true, attributeFilter: ['class'] });
            const lang = document.getElementById('setup-lang');
            const mark = () => document.querySelectorAll('.so-globe .chip').forEach(c => c.classList.toggle('on', lang && c.dataset.l === lang.value));
            if (lang) { lang.addEventListener('change', mark); setTimeout(mark, 0); const ob = new MutationObserver(mark); ob.observe(lang, { attributes: true }); window.__setupMarkLang = mark; }
            const ed = document.querySelector('#setup-edition-grid .setup-edition-card.selected'); if (ed) selectEdition(ed);
        }
        function setupTogglePw() {
            const i = document.getElementById('setup-password'), b = document.getElementById('setup-pw-eye');
            if (!i) return;
            i.type = (i.type === 'password') ? 'text' : 'password';
            if (b) b.classList.toggle('on', i.type === 'text');
        }
        window.setupTogglePw = setupTogglePw;
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupInitUserStep); else setupInitUserStep();

        function selectSetupTaskbar(el) {
            document.querySelectorAll('#setup-taskbar-grid .setup-edition-card').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
        }
        window.selectSetupTaskbar = selectSetupTaskbar;

        function selectSetupWall(el) {
            document.querySelectorAll('#setup-wall-grid .setup-edition-card').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
            const row = document.getElementById('setup-live-row');
            if (row) row.style.display = (el.dataset.wall === 'live') ? 'block' : 'none';
        }
        function selectSetupPower(el) {
            document.querySelectorAll('#setup-power-grid .setup-edition-card').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
        }
        window.selectSetupWall = selectSetupWall;
        window.selectSetupPower = selectSetupPower;

        function startFinishProgress() {
            let progress = 0;
            const bar = document.getElementById('setup-finish-progress');
            const text = document.getElementById('setup-finish-text');
            const btn = document.getElementById('setup-finish-btn');
            const msgs = [t('setup.msg_preparing', 'Sistem hazırlanıyor...'), t('setup.msg_ai_starting', 'BerkeAI başlatılıyor...'), t('setup.msg_hw_detect', 'Donanım tespit ediliyor...'),
                t('setup.msg_dw_loading', 'BerkeDW yükleniyor...'), t('setup.msg_theme_applying', 'Tema uygulanıyor...'), t('setup.msg_os_starting', 'BerkeOS başlatılıyor...')
            ];
            let idx = 0;
            const interval = setInterval(() => {
                progress += 2 + Math.random() * 3;
                if (progress > 100) progress = 100;
                bar.style.width = progress + '%';
                const pct = document.getElementById('setup-finish-pct'); if (pct) pct.textContent = Math.round(progress) + '%';
                if (idx < msgs.length) { text.textContent = msgs[idx];
                    idx++; }
                if (progress >= 100) {
                    clearInterval(interval);
                    text.textContent = t('setup.completed', '✅ Kurulum tamamlandı!');
                    btn.style.display = 'inline-block'; if (btn.parentNode) btn.parentNode.querySelector('.so-fmeta') && (btn.parentNode.querySelector('.so-fmeta').style.visibility = 'hidden');
                }
            }, 200);
        }

        async function detectSetupLanguage() {
            const langSelect = document.getElementById('setup-lang');
            if (!langSelect) return;

            const COUNTRY_LANG = { TR: 'tr', FR: 'fr', DE: 'de' };

            const guessFromBrowser = () => {
                const nl = (navigator.language || 'en').slice(0, 2).toLowerCase();
                return (nl === 'tr' || nl === 'fr' || nl === 'de') ? nl : 'en';
            };

            let lang = guessFromBrowser();

            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 3000);
                const res = await fetch('https://ipwho.is/', { signal: ctrl.signal });
                clearTimeout(timer);
                const data = await res.json();
                if (data && data.success !== false && data.country_code) {
                    lang = COUNTRY_LANG[data.country_code] || 'en';
                }
            } catch (e) {
            }

            langSelect.value = lang;
            setLanguagePreview(lang);
            if (window.__setupMarkLang) window.__setupMarkLang();
        }
        window.detectSetupLanguage = detectSetupLanguage;

        async function finishSetup() {
            console.log('finishSetup başladı...');

            const rawUsername = document.getElementById('setup-username').value || 'Berke';
            const username = Security.sanitizeName(rawUsername) || 'Berke';
            const avatar = window.__setupCustomAvatar || document.getElementById('setup-avatar').value || '👨‍💻';
            const password = document.getElementById('setup-password').value || '';

            SystemUsers._ensureLoaded();
            let activeAcc = SystemUsers.activeUser && SystemUsers.activeUser();
            if (activeAcc) {
                activeAcc.displayName = username;
                activeAcc.avatar = avatar;
                SystemUsers.setPassword(activeAcc.name, password);
                activeAcc.lastLogin = new Date().toISOString();
            } else {
                const user = SystemUsers.find(username);
                if (user) {
                    user.avatar = avatar;
                    SystemUsers.setPassword(user.name, password);
                    user.lastLogin = new Date().toISOString();
                } else {
                    SystemUsers.create(username, { avatar, password, role: 'Administrator' });
                }
            }
            if (activeAcc) BerkeOS.store.user = activeAcc.name;
            SystemUsers._persist();

            const lang = document.getElementById('setup-lang').value || 'tr';
            const region = document.getElementById('setup-region').value || 'tr';
            if (typeof SUPPORTED_LANGS !== 'undefined' && SUPPORTED_LANGS.includes(lang)) {
                localStorage.setItem('berkeos_lang', lang);
            }
            localStorage.setItem('berkeos_region', region);

            const editionCard = document.querySelector('#setup-edition-grid .setup-edition-card.selected');
            const edition = editionCard ? editionCard.dataset.edition : 'Home';
            localStorage.setItem('berkeos_edition', edition);

            const tbCard = document.querySelector('#setup-taskbar-grid .setup-edition-card.selected');
            const tbStyle = tbCard ? tbCard.dataset.taskbar : 'bar2';
            localStorage.setItem('berkeos_taskbar_style', (tbStyle === 'apple' || tbStyle === 'win11' || tbStyle === 'bar2' || tbStyle === 'aurora') ? tbStyle : 'berke');
            if (tbStyle === 'bar2' || tbStyle === 'apple') {
                try {
                    let mbc = JSON.parse(localStorage.getItem('berkeos_menubar') || 'null');
                    if (!mbc || typeof mbc !== 'object') mbc = {};
                    mbc.enabled = true;
                    localStorage.setItem('berkeos_menubar', JSON.stringify(mbc));
                    const ts = JSON.parse(localStorage.getItem('berkeos.settings.taskbar') || '{}');
                    if (ts && ts.position === 'top') { ts.position = 'bottom'; localStorage.setItem('berkeos.settings.taskbar', JSON.stringify(ts)); }
                } catch (e) {}
            }

            const KEEP_VISIBLE = ['explorer', 'dw', 'settings'];
            const SYSTEM_HIDDEN = ['terminal', 'personalization', 'berkeai'];
            if (typeof BerkeDW !== 'undefined') {
                BerkeDW.apps.forEach(app => {
                    if (app.id === 'recyclebin') { app.installed = true; app.visible = true; }
                    else if (KEEP_VISIBLE.includes(app.id)) { app.installed = true; app.visible = true; if (!app.installDate) app.installDate = new Date().toISOString(); }
                    else if (SYSTEM_HIDDEN.includes(app.id)) { app.installed = true; app.visible = false; }
                    else { app.installed = false; app.installDate = null; app.visible = true; }
                });
                BerkeDW.saveState();
            }
            try {
                const pins = JSON.stringify(KEEP_VISIBLE);
                localStorage.setItem('berkeos_apple_dock_pins', pins);
                localStorage.setItem('berkeos_w11_pins', pins);
                localStorage.setItem('berkeos_w11_start_pins', pins);
            } catch (e) {}
            localStorage.setItem('berkeos_tb_pins', JSON.stringify(KEEP_VISIBLE));
            localStorage.setItem('berkeos_install_date', new Date().toISOString());
            try { localStorage.removeItem('berkeos_icon_positions'); localStorage.setItem('berkeos_icons_compact_once', '1'); } catch (e) {}
            localStorage.setItem('berkeos_ai_enabled', 'true');
            localStorage.setItem('berkeos_google_integration', 'true');

            try {
                if (edition !== 'Home') throw 0;
                const FIRST_WALLPAPER = 'https://t.tutu.to/img/FR7I';
                const LOCAL_WALLPAPER = 'assets/wallpapers/berkeos-gece.webp';
                const wpUrlKey = wpKey('wallpaper_url');
                const useLocal = () => {
                    try {
                        if (localStorage.getItem(wpUrlKey) !== FIRST_WALLPAPER) return;
                        localStorage.setItem(wpUrlKey, LOCAL_WALLPAPER);
                        if (typeof applyWallpaperImage === 'function') applyWallpaperImage(LOCAL_WALLPAPER, false);
                    } catch (e) {}
                };
                if (navigator.onLine === false) {
                    localStorage.setItem(wpUrlKey, LOCAL_WALLPAPER);
                } else {
                    localStorage.setItem(wpUrlKey, FIRST_WALLPAPER);
                    const probe = new Image();
                    let done = false;
                    probe.onload = () => { done = true; };
                    probe.onerror = () => { done = true; useLocal(); };
                    setTimeout(() => { if (!done) { done = true; useLocal(); } }, 8000);
                    probe.src = FIRST_WALLPAPER;
                }
                localStorage.removeItem(wpKey('wallpaper_solid'));
            } catch (e) {}

            document.getElementById('start-username').textContent = username;
            AvatarUtil.apply(document.getElementById('start-avatar'), avatar);
            updateStartMenuUser();

            try {
                const g = id => { const e = document.getElementById(id); return !!(e && e.checked); };
                const acfg = { wake: g('setup-asst-wake'), hotkey: g('setup-asst-hotkey'), speak: g('setup-asst-speak') };
                if (window.BerkeAssistant && BerkeAssistant.setCfg) BerkeAssistant.setCfg(acfg);
                else { let o = {}; try { o = JSON.parse(localStorage.getItem('berkeos_assistant_cfg') || '{}'); } catch (e) {} localStorage.setItem('berkeos_assistant_cfg', JSON.stringify(Object.assign(o, acfg))); }
            } catch (e) { console.error('asistan ayarı yazılamadı:', e); }

            const theme = 'BerkeDefault';
            applyTheme(theme);
            try { if (typeof Themes !== 'undefined' && Themes[theme] && Themes[theme].settings) Object.keys(Themes[theme].settings).forEach(k => localStorage.setItem(k, String(Themes[theme].settings[k]))); } catch (e) {}

            try {
                const wCard = document.querySelector('#setup-wall-grid .setup-edition-card.selected');
                const pCard = document.querySelector('#setup-power-grid .setup-edition-card.selected');
                let wall = wCard ? wCard.dataset.wall : 'photo';
                const power = pCard ? pCard.dataset.power : 'performance';
                localStorage.setItem('berkeos_power_mode', (power === 'saver' || power === 'balanced') ? power : 'performance');
                if (power === 'saver' && wall === 'live') wall = 'plain';
                if (wall === 'live') {
                    const lm = document.getElementById('setup-live-mode');
                    localStorage.setItem(wpKey('wallpaper_mode'), (lm && lm.value) || 'aurora');
                    localStorage.setItem(wpKey('lw_hidebg'), 'on');
                } else {
                    localStorage.setItem(wpKey('wallpaper_mode'), 'off');
                    localStorage.setItem(wpKey('lw_hidebg'), 'off');
                }
                if (wall === 'plain') {
                    localStorage.removeItem(wpKey('wallpaper_url'));
                    localStorage.setItem(wpKey('wallpaper_solid'), 'linear-gradient(135deg, #0A0A1A, #1A1A3E, #0D1B2A, #2D1B0E)');
                }
            } catch (e) { console.error('duvar kağıdı/performans ayarı yazılamadı:', e); }
            try { if (window.EditionThemes) EditionThemes.onSetup(edition); } catch (e) { }

            const featWidgets = document.getElementById('feat-widgets');
            localStorage.setItem('berkeos_widgets_enabled', (!featWidgets || featWidgets.checked) ? 'true' : 'false');

            try {
                localStorage.setItem('berkeos_installed', 'true');
                localStorage.setItem('berkeos_welcome_pending', '1'); localStorage.removeItem('berkeos_welcome_done');
                localStorage.setItem('berkeos_user', username);
                try { if (typeof VirtualFS !== 'undefined' && VirtualFS.ensureHome) VirtualFS.ensureHome(); } catch (e) {}
                localStorage.setItem('berkeos_theme', theme);
                console.log('localStorage kaydedildi');
            } catch (e) {
                console.error('localStorage hatası:', e);
            }

            const finishText = document.getElementById('setup-finish-text');
            const finishBar = document.getElementById('setup-finish-progress');
            if (finishText) finishText.textContent = t('setup.rebooting', 'BerkeOS yeniden başlatılıyor...');
            if (finishBar) finishBar.style.width = '100%';
            setTimeout(() => location.reload(), 700);

            console.log('finishSetup tamamlandı, yeniden başlatılıyor!');
        }


        (function () {
            const LOC = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
            function update() {
                const tEl = document.getElementById('setup-wclock-time'), dEl = document.getElementById('setup-wclock-date');
                if (!tEl || !dEl) return;
                const sel = document.getElementById('setup-lang');
                const loc = LOC[(sel && sel.value) || 'tr'] || 'tr-TR';
                const now = new Date();
                try {
                    tEl.textContent = now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', hour12: false });
                    dEl.textContent = now.toLocaleDateString(loc, { day: 'numeric', month: 'long' });
                } catch (e) {  }
            }
            window.updateSetupWidgetClock = update;
            function init() {
                update();
                const sel = document.getElementById('setup-lang');
                if (sel) sel.addEventListener('change', update);
                setInterval(update, 1000);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
        })();
