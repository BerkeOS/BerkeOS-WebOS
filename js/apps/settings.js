
        let settingsActiveTab = 'home';

        function setupSettings(win) {
            const body = win.querySelector('.window-body');
            body.style.padding = '0';
            body.innerHTML = `
                <div class="settings-shell st-v2 st-v3" id="settings-shell">
                    <aside class="settings-sidebar" id="settings-sidebar"></aside>
                    <main class="st-main">
                        <div class="settings-content" id="settings-content"></div>
                    </main>
                </div>
            `;
            win.classList.add('st3-win');
            stMountHeaderSearch(win);
            stInitShell();
            renderSettingsSidebar();
            renderSettingsTab(settingsActiveTab);
            if (window.__pendingTab) { const tg = window.__pendingTab; window.__pendingTab = null; window.openSettingsTarget(tg); }
        }

        window.openSettingsTarget = function (tg) {
            if (tg === 'adv-device') { advancedActiveTab = 'device'; switchSettingsTab('advanced'); }
            else if (tg === 'adv-pwa') { advancedActiveTab = 'pwa'; switchSettingsTab('advanced'); }
            else if (tg === 'adv-about') { advancedActiveTab = 'about'; switchSettingsTab('advanced'); }
            else if (tg === 'security') switchSettingsTab('security');
            else if (tg === 'pers-center' || tg === 'pers-wall' || tg === 'pers-theme') {
                window.__pendingTab = (tg === 'pers-wall') ? 'wall' : (tg === 'pers-theme') ? 'theme' : null;
                switchSettingsTab('personalization', 'center');
            }
            else if (tg === 'pers-shortcuts') switchSettingsTab('personalization', 'shortcuts');
            else if (tg === 'sys-net') switchSettingsTab('system', 'net');
            else if (tg === 'sys-repair') switchSettingsTab('system', 'repair');
            else if (tg === 'sys-disk') {
                switchSettingsTab('system', 'main');
                setTimeout(() => { if (typeof openDiskCleanupWizard === 'function') openDiskCleanupWizard(); }, 120);
            }
        };

        const settingsSub = { personalization: 'main', system: 'main' };
        function settingsSubDefs(tabId) {
            if (tabId === 'personalization') return [
                ['main', tl('l.settings.general')],
                ['center', t('dwapp.personalization_center', 'Kişiselleştirme Merkezi')],
                ['shortcuts', tl('l.settings.shortcuts_look')]
            ];
            if (tabId === 'system') return [
                ['main', tl('l.settings.general')],
                ['net', t('dwapp.network_diagnostics', 'Ağ Tanılama')],
                ['repair', t('dwapp.system_repair_assistant', 'Sistem Onarım Asistanı')]
            ];
            return null;
        }
        function settingsSubStrip(tabId, sub) {
            const defs = settingsSubDefs(tabId); if (!defs) return '';
            return `<div class="settings-substrip st-seg" role="tablist">${defs.map(([id, label]) => {
                const on = sub === id;
                return `<button type="button" role="tab" aria-selected="${on}" class="st-seg-btn${on ? ' on' : ''}" onclick="switchSettingsTab('${tabId}','${id}')">${label}</button>`;
            }).join('')}</div>`;
        }
        function settingsRenderWithSubs(content, id, renderFn, wireFn) {
            const sub = settingsSub[id] || 'main';
            if (sub === 'main') { content.innerHTML = settingsSubStrip(id, sub) + renderFn(); wireFn(); return; }
            content.innerHTML = settingsSubStrip(id, sub) + '<div id="settings-sub-host"></div>';
            settingsMountSub(id, sub, content.querySelector('#settings-sub-host'));
        }
        function settingsMountSub(tabId, sub, host) {
            if (!host) return;
            host.style.cssText = 'height:min(660px,calc(100vh - 250px));min-height:380px;position:relative;overflow:hidden;border-radius:12px;';
            const alive = () => host.isConnected && settingsSub[tabId] === sub;
            const fail = (e) => { console.error('Ayarlar alt sekmesi yüklenemedi:', tabId, sub, e); if (host.isConnected) host.innerHTML = '<div style="padding:16px;color:#ff9a9a;">' + t('lazy.failed', 'Uygulama yüklenemedi.') + '</div>'; };
            host.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;opacity:.75;font-size:14px;">⏳ ' + t('lazy.loading', 'Yükleniyor…') + '</div>';
            const mountLite = (appId) => LazyLoader.ensure(appId).then(() => {
                if (!alive()) return;
                const def = LiteApps._reg[appId]; if (!def || def._lazyStub) throw new Error('kayıt yok: ' + appId);
                host.innerHTML = '<div data-embed-app="' + appId + '" style="height:100%;"><div class="window-body" style="height:100%;overflow:hidden;"></div></div>';
                def.setup(host, host.querySelector('.window-body'));
            }).catch(fail);
            if (tabId === 'personalization' && sub === 'center') {
                LazyLoader.ensure('personalization').then(() => {
                    if (!alive()) return;
                    host.innerHTML = '';
                    PersonalizationUI.render({ querySelector: () => host });
                }).catch(fail);
            } else if (tabId === 'personalization' && sub === 'shortcuts') {
                LazyLoader.ensure('lite3settings').then(() => {
                    if (!alive()) return;
                    host.innerHTML = '';
                    Lite3Settings.render(host);
                }).catch(fail);
            } else if (tabId === 'system' && sub === 'net') mountLite('netdiag');
            else if (tabId === 'system' && sub === 'repair') mountLite('repairassistant');
        }

        function initSettingsAccordion(content) {
            if (!content) return;
            content.querySelectorAll('.settings-section').forEach(section => {
                const h4 = section.querySelector(':scope > h4');
                if (!h4) return;
                if (!h4.querySelector('[data-icon],svg,img') && typeof IconSettings !== 'undefined' && IconSettings.fromEmoji) {
                    const first = h4.firstChild;
                    if (first && first.nodeType === 3) {
                        const hit = IconSettings.fromEmoji(first.nodeValue);
                        if (hit) {
                            const span = document.createElement('span');
                            span.className = 'app-icon';
                            span.setAttribute('data-icon', hit.name);
                            span.style.cssText = 'width:16px;height:16px;display:inline-flex;vertical-align:-3px;';
                            span.innerHTML = IconSettings.render(hit.name, { size: 16 });
                            first.nodeValue = first.nodeValue.slice(hit.len).replace(/^\s+/, '');
                            h4.insertBefore(span, first);
                        }
                    }
                }
                Array.from(section.children).forEach(child => {
                    if (child === h4) return;
                    if (child.dataset._prevDisplay === undefined) {
                        child.dataset._prevDisplay = child.style.display || '';
                    }
                    child.style.display = 'none';
                });
                section.classList.add('collapsed');
            });
            if (!content._accordionWired) {
                content._accordionWired = true;
                content.addEventListener('click', (e) => {
                    const h4 = e.target.closest('.settings-section > h4');
                    if (!h4) return;
                    const section = h4.closest('.settings-section');
                    const collapsing = !section.classList.contains('collapsed');
                    section.classList.toggle('collapsed', collapsing);
                    Array.from(section.children).forEach(child => {
                        if (child === h4) return;
                        if (collapsing) {
                            child.style.display = 'none';
                        } else {
                            child.style.display = child.dataset._prevDisplay || '';
                        }
                    });
                });
            }
        }

        function settingsTabsMeta() {
            return [
                ['home', 'home', tl('l.settings.home'), renderHomeTab],
                ['account', 'lock', t('setacct.my_account', 'Hesabım'), renderAccountTab],
                ['personalization', 'palette', t('settings.tab_personalization', 'Kişiselleştirme'), renderPersonalizationTab],
                ['advanced', 'wrench', t('settings.tab_advanced', 'Gelişmiş Ayarlar'), renderAdvancedTab],
                ['ai', 'bot', t('settings.tab_ai', 'Yapay Zeka'), renderAiTab],
                ['apps', 'puzzle', t('settings.tab_apps', 'Uygulamalar ve Oyunlar'), renderAppsTab],
                ['security', 'shield', t('settings.tab_security', 'Gizlilik ve Güvenlik'), renderSecurityTab],
                ['system', 'zap', t('settings.tab_system', 'Sistem ve Bakım'), renderSystemTab],
                ['language', 'globe', t('settings.tab_language', 'Dil ve Bölge'), renderLanguageTab]
            ];
        }

        let _settingsSearchIndex = null;
        function getSettingsSearchIndex() {
            if (_settingsSearchIndex) return _settingsSearchIndex;
            const index = [];
            settingsTabsMeta().forEach(([id, icon, label, fn]) => {
                index.push({ tabId: id, tabLabel: label, sectionText: label, isTabTitle: true });
                (settingsSubDefs(id) || []).forEach(([sid, slabel]) => { if (sid !== 'main') index.push({ tabId: id, tabLabel: label, sectionText: slabel, isTabTitle: true, sub: sid }); });
                let html = '';
                try { html = fn ? fn() : ''; } catch (e) { html = ''; }
                const tmp = document.createElement('div');
                tmp.innerHTML = html;
                tmp.querySelectorAll('.settings-section').forEach(sec => {
                    const h4 = sec.querySelector(':scope > h4'); if (!h4) return;
                    const text = h4.textContent.trim(); if (!text) return;
                    const keys = (h4.getAttribute('data-keys') || '').toLowerCase();
                    index.push({ tabId: id, tabLabel: label, sectionText: text, isTabTitle: false, keys });
                    sec.querySelectorAll('[data-sl]').forEach(el => {
                        const sl = el.textContent.replace(/\s+/g, ' ').trim();
                        if (sl && sl !== text) index.push({ tabId: id, tabLabel: label + ' › ' + text, sectionText: sl, target: text, isTabTitle: false, keys });
                    });
                });
            });
            return _settingsSearchIndex = index;
        }

        let settingsSearchQuery = '';

        function stCloseSearch() {
            const pop = document.getElementById('st-search-pop');
            if (pop) { pop.hidden = true; pop.innerHTML = ''; pop._results = null; }
            const inp = document.getElementById('settings-search-box');
            if (inp) inp.value = '';
            settingsSearchQuery = '';
        }

        function settingsSearchInput(value) {
            settingsSearchQuery = value;
            const pop = document.getElementById('st-search-pop');
            if (!pop) return;
            const q = String(value || '').trim().toLowerCase();
            if (!q) { pop.hidden = true; pop.innerHTML = ''; pop._results = null; return; }
            const results = getSettingsSearchIndex().filter(r =>
                r.sectionText.toLowerCase().includes(q) || r.tabLabel.toLowerCase().includes(q) || (r.keys && r.keys.includes(q))).slice(0, 40);
            pop._results = results;
            pop.innerHTML = results.length ? results.map((r, i) => `
                <button type="button" class="st-sr" data-i="${i}">
                    <span class="st-sr-ic">${stIco(r.isTabTitle ? 'apps' : 'search', 16)}</span>
                    <span class="st-sr-tx"><b>${Security.escapeHtml(r.sectionText)}</b>${r.isTabTitle ? '' : `<small>${Security.escapeHtml(r.tabLabel)}</small>`}</span>
                </button>`).join('') : `<div class="st-empty">${t('settings.search_no_results', 'Sonuç bulunamadı')}</div>`;
            pop.hidden = false;
        }

        function settingsSearchResultClick(tabId, sectionText, sub) {
            stCloseSearch();
            switchSettingsTab(tabId, sub);
            if (!sectionText) return;
            setTimeout(() => {
                const content = document.getElementById('settings-content');
                if (!content) return;
                const h4s = content.querySelectorAll('.settings-section > h4');
                for (const h4 of h4s) {
                    if (h4.textContent.trim() !== sectionText) continue;
                    const section = h4.closest('.settings-section');
                    section.classList.remove('collapsed');
                    Array.from(section.children).forEach(c => {
                        if (c !== h4) c.style.display = c.dataset._prevDisplay || '';
                    });
                    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    section.style.outline = '2px solid var(--st-accent, #8b5cf6)';
                    section.style.outlineOffset = '2px';
                    setTimeout(() => { section.style.outline = ''; section.style.outlineOffset = ''; }, 1400);
                    break;
                }
            }, 60);
        }

        async function settingsChangeAvatar(ev) {
            const u = SystemUsers.find(BerkeOS.store.user); if (!u) return;
            const e = ev || window.event;
            if (e && e.shiftKey) u.avatar = '👤';
            else {
                const url = await AvatarUtil.pick(code => showNotification('📷', AvatarUtil.errorText(code), '⚠️'));
                if (!url) return;
                u.avatar = url;
            }
            try { SystemUsers._persist(); } catch (err) { showNotification('📷', 'Kaydedilemedi (depolama dolu olabilir)', '⚠️'); return; }
            if (typeof updateStartMenuUser === 'function') updateStartMenuUser();
            renderSettingsSidebar();
        }
        window.settingsChangeAvatar = settingsChangeAvatar;

        const ST_ACCENT_KEY = 'berkeos_settings_accent';
        const ST_ACCENT_DEFAULT = '#8b5cf6';
        const ST_LOGO_HUE_BASE = 218;
        const ST_RECENT_KEY = 'berkeos_settings_recent';

        const ST_ICO = {
            home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
            user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
            brush: '<path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
            sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
            bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3.4" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M2 13v2M22 13v2"/>',
            apps: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
            shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3z"/><path d="m9 12 2 2 4-4"/>',
            monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
            globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
            cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
            memory: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 11v2M10 11v2M14 11v2M18 11v2M6 17v2M10 17v2M14 17v2M18 17v2"/>',
            hdd: '<path d="M3 14h18l-2-8a2 2 0 0 0-2-1.5H7A2 2 0 0 0 5 6l-2 8z"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 17h.01M11 17h.01"/>',
            gpu: '<rect x="2" y="6" width="20" height="11" rx="2"/><circle cx="9" cy="11.5" r="2.5"/><path d="M16 9.5h3M16 13.5h3M6 17v3M10 17v3"/>',
            wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0"/><circle cx="12" cy="19.3" r="1" fill="currentColor"/>',
            bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
            plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
            moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
            bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
            history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
            arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
            info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
            check: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
            gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
            search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
            chevron: '<path d="m6 9 6 6 6-6"/>',
            lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
            refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5"/>',
            db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'
        };
        function stIco(name, size) {
            const s = size || 20;
            return `<svg class="st-ico" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ST_ICO[name] || ''}</svg>`;
        }
        const ST_TAB_ICO = { home: 'home', account: 'user', personalization: 'brush', advanced: 'sliders', ai: 'bot', apps: 'apps', security: 'shield', system: 'monitor', language: 'globe' };

        function stGetAccent() {
            try { const v = localStorage.getItem(ST_ACCENT_KEY); if (v && /^#[0-9a-fA-F]{6}$/.test(v)) return v; } catch (e) {}
            return ST_ACCENT_DEFAULT;
        }
        function stHexHue(hex) {
            const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
            if (!d) return ST_LOGO_HUE_BASE;
            let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
            h *= 60; if (h < 0) h += 360;
            return h;
        }
        function stApplyAccent(hex) {
            const shell = document.getElementById('settings-shell'); if (!shell) return;
            const rgb = WindowTheme.hexToRgb(hex);
            const hue = Math.round(stHexHue(hex) - ST_LOGO_HUE_BASE) + 'deg';
            [shell, shell.closest('.window')].forEach(el => {
                if (!el) return;
                el.style.setProperty('--st-accent', hex);
                el.style.setProperty('--st-accent-rgb', rgb);
                el.style.setProperty('--st-logo-hue', hue);
            });
        }
        function stInitShell() { stApplyAccent(stGetAccent()); }

        function stMountHeaderSearch(win) {
            const hdr = win.querySelector('.window-header');
            if (!hdr || hdr.querySelector('.st-hdr-search')) return;
            const box = document.createElement('div');
            box.className = 'st-hdr-search';
            box.innerHTML = `
                <span class="st-hdr-ic">${stIco('search', 17)}</span>
                <input id="settings-search-box" type="text" autocomplete="off" spellcheck="false"
                       placeholder="${Security.escapeHtml(t('settings.search_placeholder', 'Ayarlarda ara...'))}">
                <div class="st-search-pop" id="st-search-pop" hidden></div>`;
            hdr.insertBefore(box, hdr.querySelector('.window-controls'));
            const inp = box.querySelector('input'), pop = box.querySelector('.st-search-pop');
            inp.addEventListener('input', () => settingsSearchInput(inp.value));
            inp.addEventListener('focus', () => { if (inp.value.trim()) settingsSearchInput(inp.value); });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') { stCloseSearch(); inp.blur(); }
                else if (e.key === 'Enter') { const f = pop.querySelector('.st-sr'); if (f) f.click(); }
            });
            pop.addEventListener('mousedown', (e) => e.preventDefault());
            pop.addEventListener('click', (e) => {
                const row = e.target.closest('.st-sr'); if (!row || !pop._results) return;
                const r = pop._results[Number(row.dataset.i)];
                if (r) settingsSearchResultClick(r.tabId, r.isTabTitle ? null : (r.target || r.sectionText), r.sub);
            });
            if (!window.__stSearchDocBound) {
                window.__stSearchDocBound = true;
                document.addEventListener('mousedown', (e) => {
                    if (!document.getElementById('st-search-pop')) return;
                    if (!e.target.closest || !e.target.closest('.st-hdr-search')) {
                        const p = document.getElementById('st-search-pop'); if (p && !p.hidden) { p.hidden = true; }
                    }
                }, true);
            }
        }

        function stRecentGet() {
            try { const a = JSON.parse(localStorage.getItem(ST_RECENT_KEY) || '[]'); return Array.isArray(a) ? a.filter(x => x && x.t) : []; } catch (e) { return []; }
        }
        function stRecentAdd(text) {
            if (!text) return;
            try {
                const a = stRecentGet();
                if (a[0] && a[0].t === text && Date.now() - a[0].ts < 60000) return;
                a.unshift({ t: String(text), ts: Date.now() });
                localStorage.setItem(ST_RECENT_KEY, JSON.stringify(a.slice(0, 20)));
            } catch (e) {}
        }
        function stRecentTime(ts) {
            const d = new Date(ts), now = new Date();
            const lang = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
            const hm = d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
            return d.toDateString() === now.toDateString() ? hm : d.toLocaleDateString(lang, { day: 'numeric', month: 'short' }) + ' ' + hm;
        }

        function stLogoSrc() { return 'assets/icons/logo.webp'; }
        function stVersionLabel() { return 'v' + String(CONFIG.version).split('.').slice(0, 2).join('.') + ' ' + CONFIG.codename; }

        function renderSettingsSidebar() {
            const el = document.getElementById('settings-sidebar');
            if (!el) return;
            const tabs = settingsTabsMeta();
            const esc = Security.escapeHtml;
            el.innerHTML = `
                <div class="st3-user" onclick="switchSettingsTab('account')" title="${esc(t('setacct.my_account', 'Hesabım'))}">
                    <span class="settings-user-avatar" id="settings-user-avatar" title="${esc(t('settings.avatar_change', 'Profil resmini değiştir'))}" onclick="event.stopPropagation(); settingsChangeAvatar(event)"></span>
                    <div class="st-user-text">
                        <div class="settings-user-name">${esc(SystemUsers.displayName(BerkeOS.store.user))}</div>
                        <div class="settings-user-sub">${tl('l.settings.berkeos_user')}</div>
                    </div>
                    <span class="st3-user-chev">${stIco('chevron', 16)}</span>
                </div>
                <nav class="st-tablist" role="tablist">
                    ${tabs.map(([id, , label]) => `
                        <button type="button" role="tab" aria-selected="${settingsActiveTab === id}" class="settings-tab${settingsActiveTab === id ? ' active' : ''}" title="${esc(label)}" onclick="switchSettingsTab('${id}')">
                            <span class="settings-tab-icon">${stIco(ST_TAB_ICO[id] || 'gear', 20)}</span><span class="st-tab-label">${esc(label)}</span>
                        </button>`).join('')}
                </nav>
                <button type="button" class="st3-brand" onclick="openSettingsTarget('adv-about')" title="${esc(tl('l.settings.about_this_system'))}">
                    <img src="${stLogoSrc()}" alt="BerkeOS" class="st3-logo" draggable="false">
                    <span class="st3-brand-tx">
                        <b>BerkeOS</b>
                        <span>${esc(stVersionLabel())}</span>
                        <small>${tl('l.settings.learn_more')}</small>
                    </span>
                </button>
            `;
            try { const _av = document.getElementById('settings-user-avatar'); if (_av) AvatarUtil.apply(_av, (SystemUsers.find(BerkeOS.store.user) || SystemUsers.activeUser() || {}).avatar); } catch (e) {}
        }

        function switchSettingsTab(id, sub) {
            const changed = id !== settingsActiveTab || (id in settingsSub && (sub || 'main') !== settingsSub[id]);
            settingsActiveTab = id;
            if (id in settingsSub) settingsSub[id] = sub || 'main';
            stCloseSearch();
            if (changed && id !== 'home') {
                const meta = settingsTabsMeta().find(m => m[0] === id);
                if (meta) {
                    const d = (sub && sub !== 'main') ? (settingsSubDefs(id) || []).find(x => x[0] === sub) : null;
                    stRecentAdd(meta[2] + (d ? ' › ' + d[1] : ''));
                }
            }
            renderSettingsSidebar();
            renderSettingsTab(id);
        }

        function renderSettingsTab(id) {
            const content = document.getElementById('settings-content');
            if (!content) return;
            if (id === 'home') { content.innerHTML = renderHomeTab(); wireHomeTab(); }
            else if (id === 'account') { content.innerHTML = renderAccountTab(); }
            else if (id === 'personalization') { settingsRenderWithSubs(content, id, renderPersonalizationTab, wirePersonalizationTab); }
            else if (id === 'advanced') { content.innerHTML = renderAdvancedTab(); wireAdvancedTab(); }
            else if (id === 'ai') { content.innerHTML = renderAiTab(); wireAiTab(); }
            else if (id === 'apps') { content.innerHTML = renderAppsTab(); wireAppsTab(); }
            else if (id === 'security') { content.innerHTML = renderSecurityTab(); wireSecurityTab(); }
            else if (id === 'system') { settingsRenderWithSubs(content, id, renderSystemTab, wireSystemTab); }
            else if (id === 'language') { content.innerHTML = renderLanguageTab(); wireLanguageTab(); }
            initSettingsAccordion(content);
            content.scrollTop = 0;
        }

        function renderLanguageTab() {
            const langNames = { tr: '🇹🇷 Türkçe', en: '🇬🇧 English', de: '🇩🇪 Deutsch', fr: '🇫🇷 Français' };
            const active = getCurrentLang();
            return `
                <h3>${IconSettings.render('globe', {size:22})} ${t('settings.tab_language', 'Dil ve Bölge')}</h3>
                <p class="settings-tab-desc">${t('settings.language_desc', 'BerkeOS arayüz dilini değiştir.')}</p>
                <div class="settings-section">
                    <h4>${IconSettings.render('globe', {size:16})} ${t('settings.language_label', 'Arayüz Dili')}</h4>
                    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                        ${SUPPORTED_LANGS.map(code => `
                            <button onclick="setLanguage('${code}')" style="padding:10px 18px;background:${active === code ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${active === code ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:10px;color:${active === code ? '#00D4FF' : '#ccc'};cursor:pointer;font-size:14px;">
                                ${langNames[code]}
                            </button>
                        `).join('')}
                    </div>
                    <div style="color:#888;font-size:11.5px;margin-top:12px;">${t('settings.language_note', 'Dil değişikliği için sistem yeniden başlatılır.')}</div>
                </div>
            `;
        }
        function wireLanguageTab() {}

        function renderKeyPoolRows(existingKeys, idPrefix) {
            let rows = '';
            for (let i = 0; i < 5; i++) {
                const val = existingKeys[i] || '';
                rows += `
                    <div class="key-pool-row">
                        <span class="key-pool-num">${i + 1}</span>
                        <input type="password" class="${idPrefix}-key-input" placeholder="${t('settings.api_key_n', null, {n: i + 1})}" value="${(window.Security && Security.escapeHtml) ? Security.escapeHtml(val) : String(val).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}">
                    </div>`;
            }
            return rows;
        }

        function stFmtBytes(b) {
            b = Number(b) || 0;
            if (b >= 1073741824) return (b / 1073741824).toFixed(b >= 10737418240 ? 0 : 1) + ' GB';
            if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
            return Math.max(0, Math.round(b / 1024)) + ' KB';
        }

        function stQuickItems() {
            const np = (typeof NetworkPanel !== 'undefined') ? NetworkPanel.state : { wifi: true, bluetooth: true, airplane: false, ssid: null };
            const dark = (BerkeOS.store && BerkeOS.store.theme) !== 'BerkeLight';
            const on = tl('l.settings.on'), off = tl('l.personalization.off');
            return [
                { id: 'wifi', ico: 'wifi', label: 'Wi-Fi', on: !!np.wifi, sub: np.wifi ? (np.ssid ? tl('l.settings.connected') + np.ssid : tl('l.airdrop.not_connected')) : off },
                { id: 'bt', ico: 'bluetooth', label: 'Bluetooth', on: !!np.bluetooth, sub: np.bluetooth ? on : off },
                { id: 'airplane', ico: 'plane', label: tl('l.settings.airplane_mode'), on: !!np.airplane, sub: np.airplane ? on : off },
                { id: 'dark', ico: 'moon', label: tl('l.settings.dark_mode'), on: dark, sub: dark ? on : off }
            ];
        }
        function stQuickHtml() {
            return stQuickItems().map(q => `
                <div class="st3-qs-row">
                    <span class="st3-qs-ic">${stIco(q.ico, 19)}</span>
                    <span class="st3-qs-tx"><b>${Security.escapeHtml(q.label)}</b><small>${Security.escapeHtml(q.sub)}</small></span>
                    <button type="button" class="st3-sw${q.on ? ' on' : ''}" role="switch" aria-checked="${q.on}" aria-label="${Security.escapeHtml(q.label)}" data-qs="${q.id}"><i></i></button>
                </div>`).join('');
        }
        function stQuickToggle(id) {
            const np = (typeof NetworkPanel !== 'undefined') ? NetworkPanel : null;
            const q = stQuickItems().find(x => x.id === id); if (!q) return;
            if (id === 'wifi' && np) np.setWifi(!np.state.wifi);
            else if (id === 'bt' && np) np.setBluetooth(!np.state.bluetooth);
            else if (id === 'airplane' && np) np.setAirplane(!np.state.airplane);
            else if (id === 'dark') applyTheme(BerkeOS.store.theme === 'BerkeLight' ? 'BerkeDark' : 'BerkeLight');
            stRecentAdd(q.label + ': ' + (q.on ? tl('l.personalization.off') : tl('l.settings.on')));
            stRefreshHomeBits();
        }
        function stRefreshHomeBits() {
            const list = document.getElementById('st3-qs-list');
            if (list) { list.innerHTML = stQuickHtml(); stWireQuick(list); }
            const rec = document.getElementById('st3-recent-body');
            if (rec) rec.innerHTML = stRecentBodyHtml();
        }
        function stWireQuick(list) {
            list.querySelectorAll('[data-qs]').forEach(b => { b.onclick = () => stQuickToggle(b.dataset.qs); });
        }

        let _stRecentOpen = false;
        function stRecentBodyHtml() {
            const all = stRecentGet();
            if (!all.length) return `<span class="st3-recent-empty">${tl('l.settings.your_most_recent_actions_will_appear')}</span>`;
            const rows = all.slice(0, _stRecentOpen ? 20 : 3);
            return `<ul class="st3-recent-list">${rows.map(r => `<li><span>${Security.escapeHtml(r.t)}</span><time>${Security.escapeHtml(stRecentTime(r.ts))}</time></li>`).join('')}</ul>`;
        }
        function stToggleRecent() {
            _stRecentOpen = !_stRecentOpen;
            const rec = document.getElementById('st3-recent-body');
            if (rec) rec.innerHTML = stRecentBodyHtml();
            const sec = document.getElementById('st3-recent');
            if (sec) sec.classList.toggle('open', _stRecentOpen);
            const lbl = document.getElementById('st3-recent-more');
            if (lbl) lbl.firstChild.nodeValue = _stRecentOpen ? tl('l.settings.show_less') : tl('l.settings.view_history');
        }
        function stClearRecent() {
            try { localStorage.removeItem(ST_RECENT_KEY); } catch (e) {}
            stRefreshHomeBits();
        }

        const ST_PRESETS = ['#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#84cc16', '#f59e0b', '#f97316', '#ef4444', '#ec4899'];
        function stSetAccent(hex) {
            if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
            try { if (hex.toLowerCase() === ST_ACCENT_DEFAULT) localStorage.removeItem(ST_ACCENT_KEY); else localStorage.setItem(ST_ACCENT_KEY, hex); } catch (e) {}
            stApplyAccent(hex);
            stMarkSwatch(hex);
        }
        window.stSetAccent = stSetAccent;
        function stMarkSwatch(hex) {
            document.querySelectorAll('#st3-swatches .st3-swatch[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === String(hex).toLowerCase()));
            const inp = document.getElementById('st3-color-input'); if (inp && inp.value.toLowerCase() !== String(hex).toLowerCase()) inp.value = hex;
        }
        function stPaintWallThumb() {
            const th = document.getElementById('st3-wall-thumb'); if (!th) return;
            const bg = document.getElementById('bg-container'); if (!bg) return;
            const cs = getComputedStyle(bg);
            if (cs.backgroundImage && cs.backgroundImage !== 'none') {
                th.style.backgroundImage = cs.backgroundImage;
                th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center';
                if (cs.backgroundColor) th.style.backgroundColor = cs.backgroundColor;
            }
        }

        function renderHomeTab() {
            const esc = Security.escapeHtml;
            const cores = navigator.hardwareConcurrency;
            const mem = navigator.deviceMemory;
            let gpu = null; try { gpu = (typeof detectRealGPU === 'function') ? detectRealGPU(80) : null; } catch (e) {}
            if (gpu) {
                const m = /^ANGLE \((.*)\)$/.exec(gpu); let g = m ? m[1] : gpu;
                const parts = g.split(',').map(x => x.trim()).filter(Boolean);
                if (parts.length > 1) g = parts[1];
                gpu = g.replace(/\s*(Direct3D\d*|OpenGL|Vulkan)[\s\S]*$/i, '').replace(/\(.*$/, '').trim().slice(0, 28) || null;
            }
            const ua = _parseRealUA();
            const unk = tl('l.settings.unknown');
            const calc = t('advsettings.si_calculating', 'Hesaplanıyor...');
            const sumCol = (ico, label, val, sub, id) => `
                <div class="st3-sum-col">
                    <span class="st3-sum-ic">${stIco(ico, 26)}</span>
                    <span class="st3-sum-k">${label}</span>
                    <b class="st3-sum-v"${id ? ` id="${id}"` : ''}>${val}</b>
                    <span class="st3-sum-s"${id ? ` id="${id}-sub"` : ''}>${sub}</span>
                </div>`;
            const feat = (ico, title, sub, act) => `
                <button type="button" class="st3-feat" onclick="${act}">
                    <span class="st3-feat-ic">${stIco(ico, 34)}</span>
                    <span class="st3-feat-tx"><b>${title}</b><small>${sub}</small></span>
                    <span class="st3-feat-go">${stIco('arrow', 17)}</span>
                </button>`;
            const installBtn = (typeof window.matchMedia === 'function' && !window.matchMedia('(display-mode: standalone)').matches)
                ? `<button type="button" class="st3-ghost" id="pwa-install-btn" onclick="(window.BerkeInstallPrompt ? installBerkeOSApp() : openSettingsTarget('adv-pwa'))">${t('settings.install_app', 'Uygulamayı Yükle')}</button>` : '';

            return `
                <div class="st3-home">
                    <section class="st3-top">
                        <div class="st3-hero">
                            <img class="st3-hero-logo st3-logo" src="${stLogoSrc()}" alt="BerkeOS" draggable="false">
                            <div class="st3-hero-tx">
                                <h1>${tl('l.settings.home')}</h1>
                                <p>${tl('l.settings.your_computer_is_ready_and_running')} <span class="st3-ok">${stIco('check', 22)}</span></p>
                            </div>
                        </div>
                        <aside class="st3-about">
                            <div class="st3-about-thumb" id="st3-wall-thumb"></div>
                            <div class="st3-about-tx">
                                <h2>BerkeOS ${esc(localStorage.getItem('berkeos_edition') || '')}</h2>
                                <div class="st3-about-ver">${esc(stVersionLabel())}</div>
                                <div class="st3-about-build">${tl('l.settings.version')}: Build ${esc(CONFIG.build)}</div>
                                <div class="st3-about-actions">
                                    <button type="button" class="st3-ghost" onclick="openSettingsTarget('adv-about')">${stIco('info', 16)} ${tl('l.settings.about_system')}</button>
                                    ${installBtn}
                                </div>
                            </div>
                        </aside>
                    </section>
                    <div class="st3-update update-check-box" id="update-check-result" hidden></div>

                    <div class="st3-body">
                        <div class="st3-col">
                            <section class="st3-card st3-summary">
                                <header class="st3-card-h">
                                    <span class="st3-h-ic">${stIco('monitor', 18)}</span>
                                    <h3>${tl('l.settings.system_summary')}</h3>
                                    <button type="button" class="st3-link" onclick="openSettingsTarget('adv-about')">${tl('l.settings.view_details')} ${stIco('arrow', 15)}</button>
                                </header>
                                <div class="st3-sum">
                                    ${sumCol('cpu', tl('l.settings.processor'), cores ? cores + ' ' + tl('l.settings.cores') : unk, esc(ua.os))}
                                    ${sumCol('memory', tl('l.settings.memory'), mem ? '≈ ' + mem + ' GB' : unk, tl('l.settings.reported_by_browser'))}
                                    ${sumCol('hdd', tl('l.device_center.storage'), calc, '', 'st3-sum-disk')}
                                    ${sumCol('gpu', tl('l.settings.graphics'), esc(gpu || unk), esc((screen.width || '?') + '×' + (screen.height || '?')))}
                                </div>
                            </section>

                            <h3 class="st3-sec-title"><span class="st3-star">★</span> ${tl('l.settings.featured_settings')}</h3>
                            <div class="st3-feats">
                                ${feat('brush', t('settings.tab_personalization', 'Kişiselleştirme'), tl('l.settings.customize_the_look'), "switchSettingsTab('personalization')")}
                                ${feat('globe', tl('l.settings.network_internet'), tl('l.settings.manage_your_connections'), "switchSettingsTab('system','net')")}
                                ${feat('shield', t('settings.tab_security', 'Gizlilik ve Güvenlik'), tl('l.settings.protect_your_data'), "switchSettingsTab('security')")}
                                ${feat('refresh', tl('l.settings.berkeos_update'), tl('l.settings.check_for_updates'), 'stCheckUpdates()')}
                            </div>
                            <section class="st3-card st3-color">
                                <header class="st3-card-h">
                                    <span class="st3-h-ic">${stIco('brush', 18)}</span>
                                    <h3>${tl('l.settings.settings_color')}</h3>
                                    <button type="button" class="st3-link" onclick="stSetAccent('${ST_ACCENT_DEFAULT}')">${tl('l.settings.reset')}</button>
                                </header>
                                <div class="st3-swatches" id="st3-swatches">
                                    ${ST_PRESETS.map(c => `<button type="button" class="st3-swatch" style="--c:${c}" data-c="${c}" title="${c}"></button>`).join('')}
                                    <label class="st3-swatch st3-custom" title="${esc(tl('l.settings.pick_a_custom_color'))}"><input type="color" id="st3-color-input" value="${stGetAccent()}"><span>+</span></label>
                                </div>
                            </section>
                        </div>

                        <div class="st3-col side">
                            <section class="st3-card st3-quick">
                                <header class="st3-card-h">
                                    <span class="st3-h-ic">${stIco('bolt', 18)}</span>
                                    <h3>${tl('l.settings.quick_settings')}</h3>
                                    <button type="button" class="st3-iconbtn" title="${esc(tl('l.settings.open_quick_actions'))}" onclick="if (typeof QuickActions !== 'undefined') QuickActions.open()">${stIco('gear', 18)}</button>
                                </header>
                                <div id="st3-qs-list">${stQuickHtml()}</div>
                            </section>

                            <section class="st3-card st3-storage">
                                <header class="st3-card-h">
                                    <span class="st3-h-ic">${stIco('db', 18)}</span>
                                    <h3>${tl('l.settings.storage')}</h3>
                                </header>
                                <div class="st3-stor">
                                    <div class="st3-ring" id="st3-ring">
                                        <svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" id="st3-ring-fg" cx="60" cy="60" r="50" stroke-dasharray="0 314.16"/></svg>
                                        <span id="st3-ring-pct">–</span>
                                    </div>
                                    <dl class="st3-stor-dl">
                                        <div><dt>${tl('l.device_center.total')}:</dt><dd id="st3-st-total">…</dd></div>
                                        <div><dt>${tl('l.settings.used')}:</dt><dd id="st3-st-used">…</dd></div>
                                        <div><dt>${tl('l.settings.free')}:</dt><dd id="st3-st-free">…</dd></div>
                                    </dl>
                                </div>
                                <button type="button" class="st3-link st3-stor-link" onclick="openSettingsTarget('sys-disk')">${tl('l.settings.storage_settings')} ${stIco('arrow', 15)}</button>
                            </section>
                        </div>
                    </div>

                    <section class="st3-card st3-recent" id="st3-recent">
                        <span class="st3-recent-ic">${stIco('history', 24)}</span>
                        <div class="st3-recent-main">
                            <h3>${tl('l.settings.recent_actions')}</h3>
                            <div id="st3-recent-body">${stRecentBodyHtml()}</div>
                        </div>
                        <div class="st3-recent-btns">
                            <button type="button" class="st3-ghost" id="st3-recent-more" onclick="stToggleRecent()">${tl('l.settings.view_history')}${stIco('arrow', 15)}</button>
                            <button type="button" class="st3-ghost st3-recent-clear" onclick="stClearRecent()">${tl('l.devtools.clear')}</button>
                        </div>
                    </section>
                </div>
            `;
        }

        function stCheckUpdates() {
            const box = document.getElementById('update-check-result');
            if (box) { box.hidden = false; box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
            stRecentAdd(tl('l.settings.checked_for_updates'));
            if (typeof window.checkForOSUpdates === 'function') window.checkForOSUpdates();
            const rec = document.getElementById('st3-recent-body'); if (rec) rec.innerHTML = stRecentBodyHtml();
        }
        window.stCheckUpdates = stCheckUpdates;
        window.stToggleRecent = stToggleRecent;
        window.stClearRecent = stClearRecent;

        function wireHomeTab() {
            stPaintWallThumb();
            stMarkSwatch(stGetAccent());
            const sw = document.getElementById('st3-swatches');
            if (sw) {
                sw.querySelectorAll('.st3-swatch[data-c]').forEach(b => { b.onclick = () => stSetAccent(b.dataset.c); });
                const ci = document.getElementById('st3-color-input');
                if (ci) { ci.oninput = () => stSetAccent(ci.value); }
            }
            const list = document.getElementById('st3-qs-list');
            if (list) stWireQuick(list);
            const unknown = () => {
                const t1 = document.getElementById('st3-sum-disk'); if (t1) t1.textContent = t('advsettings.si_unknown', 'Tespit edilemedi');
                ['st3-st-total', 'st3-st-used', 'st3-st-free'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = '–'; });
            };
            if (navigator.storage && navigator.storage.estimate) {
                navigator.storage.estimate().then(est => {
                    if (!document.getElementById('st3-ring')) return;
                    const quota = est.quota || 0, used = est.usage || 0, free = Math.max(0, quota - used);
                    const pct = quota ? Math.min(100, used / quota * 100) : 0;
                    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
                    set('st3-sum-disk', quota ? stFmtBytes(quota) : '?');
                    set('st3-sum-disk-sub', quota ? '(' + tl('l.settings.available') + stFmtBytes(free) + ')' : '');
                    set('st3-st-total', stFmtBytes(quota)); set('st3-st-used', stFmtBytes(used)); set('st3-st-free', stFmtBytes(free));
                    set('st3-ring-pct', (pct < 10 ? pct.toFixed(1) : Math.round(pct)) + '%');
                    const fg = document.getElementById('st3-ring-fg');
                    if (fg) fg.setAttribute('stroke-dasharray', (Math.max(pct, used ? 1.2 : 0) * 3.1416).toFixed(2) + ' 314.16');
                }).catch(unknown);
            } else unknown();
        }

        function renderAccountTab() { return (typeof AccountCenter !== 'undefined') ? AccountCenter.render() : ''; }

        function pwaState() {
            const standalone = (typeof window.matchMedia === 'function' && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches)) || window.navigator.standalone === true;
            const secure = window.isSecureContext && /^https?:$/.test(location.protocol);
            return {
                standalone, secure,
                sw: 'serviceWorker' in navigator,
                canPrompt: !!window.BerkeInstallPrompt,
                ua: navigator.userAgent
            };
        }
        function renderPwaPanel() {
            const st = pwaState();
            const ua = st.ua;
            const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
            const isFirefox = /Firefox\//.test(ua);
            const isSafariMac = /Safari\//.test(ua) && !/Chrome\/|Chromium\/|Edg\//.test(ua) && !isIOS;
            const row = (label, val, ok) => `<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:10px 12px;border-radius:8px;margin-top:8px;"><span>${label}</span><b style="color:${ok ? '#4ade80' : '#fbbf24'}">${val}</b></div>`;
            const yes = tl('l.settings.yes'), no = tl('l.settings.no');
            let hint = '';
            if (st.standalone) hint = tl('l.settings.berkeos_is_running_as_a_standalone_a');
            else if (!st.secure) hint = tl('l.settings.the_page_must_be_served_over_http_s');
            else if (st.canPrompt) hint = tl('l.settings.your_browser_is_ready_to_install_use');
            else if (isIOS) hint = tl('l.settings.ios_ipados_in_safari_tap_share_add_t');
            else if (isSafariMac) hint = tl('l.settings.safari_file_add_to_dock');
            else if (isFirefox) hint = tl('l.settings.firefox_desktop_does_not_support_pwa');
            else hint = tl('l.settings.the_browser_has_not_offered_install');
            const btnStyle = 'padding:10px 18px;font-size:13px;margin-top:12px;';
            return `
                <div class="settings-section">
                    <div style="font-weight:600;font-size:15px;display:flex;align-items:center;gap:8px;margin-bottom:6px;">${IconSettings.render('download', {size:16})} ${tl('l.settings.app_pwa')}</div>
                    <p style="color:#888;font-size:12px;">${tl('l.settings.install_berkeos_as_an_app_with_its_o')}</p>
                    <div id="pwa-status-rows">
                    ${row(tl('l.settings.running_as_standalone_app'), st.standalone ? yes : no, st.standalone)}
                    ${row(tl('l.settings.secure_context_http_https'), st.secure ? yes : no, st.secure)}
                    ${row('Service Worker', st.sw ? yes : no, st.sw)}
                    ${row(tl('l.settings.browser_offers_install'), st.canPrompt ? yes : no, st.canPrompt)}
                    </div>
                    <div style="color:#ccc;font-size:12.5px;line-height:1.5;margin-top:12px;background:rgba(255,255,255,0.04);padding:10px 12px;border-radius:8px;" id="pwa-hint">${hint}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button type="button" class="btn-primary" id="pwa-install-btn2" style="${btnStyle}${(st.canPrompt && !st.standalone) ? '' : 'opacity:.45;cursor:not-allowed;'}" ${(st.canPrompt && !st.standalone) ? '' : 'disabled'} onclick="installBerkeOSApp()">📲 ${t('settings.install_app', 'Uygulamayı Yükle')}</button>
                        <button type="button" class="btn-secondary" style="${btnStyle}" onclick="refreshPwaPanel()">🔄 ${tl('l.settings.refresh_status')}</button>
                        <button type="button" class="btn-secondary" style="${btnStyle}" onclick="clearPwaCache()">🗑️ ${tl('l.settings.clear_offline_cache')}</button>
                    </div>
                </div>`;
        }
        window.refreshPwaPanel = function () {
            const c = document.getElementById('settings-content');
            if (c && advancedActiveTab === 'pwa') { c.innerHTML = renderAdvancedTab(); wireAdvancedTab(); initSettingsAccordion(c); }
        };
        window.clearPwaCache = async function () {
            try {
                const keys = await caches.keys();
                await Promise.all(keys.filter(k => k.startsWith('berkeos-')).map(k => caches.delete(k)));
                showNotification('📲', tl('l.settings.offline_cache_cleared_it_is_rebuilt'), '✅');
            } catch (e) { showNotification('📲', tl('l.settings.could_not_clear_cache'), '⚠️'); }
        };
        window.addEventListener('beforeinstallprompt', () => setTimeout(window.refreshPwaPanel, 0));
        window.addEventListener('appinstalled', () => setTimeout(window.refreshPwaPanel, 0));

        async function installBerkeOSApp() {
            const promptEvent = window.BerkeInstallPrompt;
            if (!promptEvent) return;
            promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice.outcome === 'accepted') {
                showNotification(t('settings.install_app', '📲 Uygulamayı Yükle'), t('settings.install_done', 'BerkeOS bağımsız bir uygulama olarak kuruluyor.'), '📲', true);
            }
            window.BerkeInstallPrompt = null;
            const btn = document.getElementById('pwa-install-btn');
            if (btn) btn.style.display = 'none';
            if (typeof window.refreshPwaPanel === 'function') window.refreshPwaPanel();
        }

        const THEME_JSON_KEYS = [
            'berkeos_icon_size',
            'berkeos_taskbar_opacity', 'berkeos_taskbar_color', 'berkeos_taskbar_blur',
            'berkeos_selbox_accent', 'berkeos_selbox_opacity', 'berkeos_selbox_blur',
            'berkeos_musicwidget_accent', 'berkeos_musicwidget_opacity', 'berkeos_musicwidget_blur',
            'berkeos_musicwidget_radius', 'berkeos_musicwidget_width',
            'berkeos_musicwidget_cover1', 'berkeos_musicwidget_cover2', 'berkeos_musicwidget_cover3',
            'berkeos_clockwidget_accent', 'berkeos_clockwidget_opacity', 'berkeos_clockwidget_blur', 'berkeos_clockwidget_radius',
            'berkeos_weatherwidget_accent', 'berkeos_weatherwidget_opacity', 'berkeos_weatherwidget_blur',
            'berkeos_weatherwidget_radius', 'berkeos_weatherwidget_width',
            'berkeos_startmenu_accent', 'berkeos_startmenu_opacity', 'berkeos_startmenu_blur',
            'berkeos_startmenu_radius', 'berkeos_startmenu_columns', 'berkeos_startmenu_compact',
            'berkeos_window_theme'
        ];

        function themeKeys() {
            const extra = (typeof Lite5 !== 'undefined' && Lite5.PACK_KEYS) ? Lite5.PACK_KEYS : [];
            return Array.from(new Set(THEME_JSON_KEYS.concat(extra)));
        }

        function buildThemeJson() {
            const out = { _berkeosTheme: true, _version: 1 };
            themeKeys().forEach(k => {
                const v = localStorage.getItem(k);
                if (v !== null) out[k] = v;
            });
            return JSON.stringify(out, null, 2);
        }

        function exportThemeJson() {
            const ta = document.getElementById('theme-json-textarea');
            const status = document.getElementById('theme-json-status');
            if (ta) ta.value = buildThemeJson();
            if (status) { status.textContent = '✅ ' + t('settings.theme_json_exported', 'Güncel tema JSON\'ı yukarıda oluşturuldu.'); status.style.color = '#00FF88'; }
        }

        function copyThemeJson() {
            const ta = document.getElementById('theme-json-textarea');
            const status = document.getElementById('theme-json-status');
            if (!ta) return;
            if (!ta.value.trim()) exportThemeJson();
            ta.select();
            try {
                navigator.clipboard.writeText(ta.value).then(() => {
                    if (status) { status.textContent = '📋 ' + t('settings.theme_json_copied', 'Panoya kopyalandı.'); status.style.color = '#00D4FF'; }
                }).catch(() => document.execCommand('copy'));
            } catch (e) {
                try { document.execCommand('copy'); } catch (e2) {}
            }
        }

        function downloadThemeJson() {
            const json = buildThemeJson();
            const ta = document.getElementById('theme-json-textarea');
            if (ta) ta.value = json;
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'berkeos-tema.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        }

        function importThemeJson(rawJson) {
            const ta = document.getElementById('theme-json-textarea');
            const status = document.getElementById('theme-json-status');
            const src = (rawJson != null) ? rawJson : (ta ? ta.value : '');
            if (!src || !src.trim()) return;
            if (ta && rawJson != null) ta.value = rawJson;
            let data;
            try {
                data = JSON.parse(src);
            } catch (e) {
                if (status) { status.textContent = '⚠️ ' + t('settings.theme_json_invalid', 'Geçersiz JSON.'); status.style.color = '#FF4757'; }
                return;
            }
            if (!data || typeof data !== 'object') {
                if (status) { status.textContent = '⚠️ ' + t('settings.theme_json_invalid', 'Geçersiz JSON.'); status.style.color = '#FF4757'; }
                return;
            }
            if (data.berkeosThemePack === 1 && data.keys && typeof data.keys === 'object') data = data.keys;
            let applied = 0;
            themeKeys().forEach(k => {
                if (Object.prototype.hasOwnProperty.call(data, k) && (typeof data[k] === 'string' || typeof data[k] === 'number')) {
                    localStorage.setItem(k, String(data[k]));
                    applied++;
                }
            });
            if (!applied) {
                if (status) { status.textContent = '⚠️ ' + t('settings.theme_json_none_matched', 'Tanınan bir tema anahtarı bulunamadı.'); status.style.color = '#FF4757'; }
                return;
            }
            if (status) { status.textContent = t('settings.theme_json_applying', '✅ {count} ayar uygulanıyor, yeniden yükleniyor…', {count: applied}); status.style.color = '#00FF88'; }
            setTimeout(() => location.reload(), 600);
        }

        function loadThemeJsonFromFile(file) {
            const status = document.getElementById('theme-json-status');
            if (!file) return;
            if (!/\.json$/i.test(file.name) && file.type && file.type !== 'application/json') {
                if (status) { status.textContent = '⚠️ ' + t('settings.theme_json_invalid_file', 'Lütfen bir .json dosyası seç.'); status.style.color = '#FF4757'; }
                return;
            }
            const reader = new FileReader();
            reader.onload = () => importThemeJson(String(reader.result || ''));
            reader.onerror = () => {
                if (status) { status.textContent = '⚠️ ' + t('settings.theme_json_read_error', 'Dosya okunamadı.'); status.style.color = '#FF4757'; }
            };
            reader.readAsText(file);
        }

        function renderPersonalizationTab() {
            const imgKeys = ImageApiKeyManager.getAll();
            return `
                <h3>${IconSettings.render('palette', {size:22})} ${t('settings.tab_personalization', 'Kişiselleştirme')}</h3>
                <p class="settings-tab-desc">${t('settings.personalization_desc', 'Duvar kağıdı, tema ve görünüm ayarları.')}</p>

                ${typeof Brightness !== 'undefined' ? Brightness.settingsHtml() : ''}
                ${typeof CursorPacks !== 'undefined' ? CursorPacks.settingsHtml() : ''}
                ${typeof Lite4 !== 'undefined' && Lite4.pinSettingsHtml ? Lite4.pinSettingsHtml() : ''}
                ${typeof renderContextMenuSections === 'function' ? renderContextMenuSections() : ''}

                <div class="settings-section">
                    <h4>${IconSettings.render('image', {size:16})} ${t('settings.appearance_bg', 'Görünüm — Arka Plan')}</h4>
                    <div style="display:flex;gap:12px;margin-top:12px;flex-wrap:wrap;">
                        <button class="btn-secondary" style="padding:10px 18px;font-size:13px;" onclick="pickWallpaperPhoto()">🖼️ ${t('settings.browse_photo', 'Fotoğrafa Gözat')}</button>
                        <select id="bg-fit-select" onchange="applyWallpaperFit(this.value)" style="padding:10px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:10px;color:#fff;font-size:13px;outline:none;">
                            <option value="cover" ${(localStorage.getItem(wpKey('wallpaper_fit')) || 'cover') === 'cover' ? 'selected' : ''}>${t('settings.wallpaper_fit_fill', 'Doldur')}</option>
                            <option value="contain" ${localStorage.getItem(wpKey('wallpaper_fit')) === 'contain' ? 'selected' : ''}>${t('settings.wallpaper_fit_fit', 'Sığdır')}</option>
                            <option value="center" ${localStorage.getItem(wpKey('wallpaper_fit')) === 'center' ? 'selected' : ''}>${t('settings.wallpaper_fit_center', 'Ortala')}</option>
                        </select>
                    </div>

                    <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                            <span style="font-size:20px;">🪄</span>
                            <div>
                                <div style="color:#fff;font-size:14px;font-weight:600;">${t('settings.ai_wallpaper_title', 'AI Duvar Kağıdı')}</div>
                                <div style="color:#888;font-size:12px;">${t('settings.ai_wallpaper_desc', 'Bir istekle duvar kağıdını gerçek yapay zekayla oluştur (Pollinations.ai)')}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;">
                            <input type="text" id="ai-wallpaper-prompt" placeholder="${t('settings.ai_wallpaper_prompt_placeholder', 'ör. Gece güzel bir denizde tepe')}"
                                   style="flex:1;padding:10px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:10px;color:#fff;font-size:13px;outline:none;"
                                   onkeydown="if(event.key==='Enter') generateAiWallpaper()">
                            <button onclick="generateAiWallpaper()" class="btn-primary" style="padding:10px 16px;font-size:13px;">➤</button>
                        </div>
                        <div id="ai-wallpaper-status" style="margin-top:8px;font-size:12px;color:#888;">${t('settings.ai_wallpaper_status_default', 'Henüz seçim yapılmadı')}</div>

                        <details style="margin-top:14px;">
                            <summary style="cursor:pointer;color:#9db8ff;font-size:12.5px;">🔑 ${t('settings.own_image_api', 'Kendi görsel API anahtarınla üret (daha hızlı / limitsiz, opsiyonel)')}</summary>
                            <div style="margin-top:10px;">
                                <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.ai_wallpaper_key_note', 'enter.pollinations.ai üzerinden alınan anahtarlar. Birden fazla ekleyebilirsin — biri limite takılırsa otomatik sıradakine geçilir.')}</div>
                                <div id="image-key-pool-rows">${renderKeyPoolRows(imgKeys, 'image')}</div>
                                <button onclick="saveImageApiKeys()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;margin-top:8px;">${t('settings.ai_wallpaper_save_btn', '💾 Görsel API Anahtarlarını Kaydet')}</button>
                                <button onclick="ImageApiKeyManager.clear(); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12.5px;margin-top:8px;margin-left:6px;">${t('settings.ai_wallpaper_clear_btn', '🗑️ Temizle')}</button>
                                <div style="margin-top:6px;color:${imgKeys.length ? '#00FF88' : '#888'};font-size:11.5px;">${imgKeys.length ? `✅ ` + t('settings.ai_wallpaper_key_status', null, {count: imgKeys.length}) : t('settings.ai_wallpaper_no_key', 'Anahtar yok — ücretsiz (key gerektirmeyen) uç nokta kullanılacak.')}</div>
                            </div>
                        </details>
                    </div>

                    <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                            <span style="font-size:20px;">🚀</span>
                            <div>
                                <div style="color:#fff;font-size:14px;font-weight:600;">${t('settings.apod_title', "NASA — Günün Astronomi Fotoğrafı")}</div>
                                <div style="color:#888;font-size:12px;">${t('settings.apod_desc', 'NASA\'nın gerçek APOD arşivinden bugünün fotoğrafını duvar kağıdı yap')}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                            <button onclick="applyApodWallpaper()" class="btn-primary" style="padding:10px 16px;font-size:13px;">🌌 ${t('settings.apod_apply_btn', 'Bugünün Fotoğrafını Uygula')}</button>
                            <label style="display:flex;align-items:center;gap:6px;color:#aaa;font-size:12px;cursor:pointer;">
                                <input type="checkbox" id="apod-auto-checkbox" ${APODWallpaper.isAutoOn() ? 'checked' : ''} onchange="APODWallpaper.setAuto(this.checked)">
                                ${t('settings.apod_auto', 'Her gün otomatik güncelle')}
                            </label>
                        </div>
                        <div id="apod-status" style="margin-top:8px;font-size:12px;color:#888;">${t('settings.apod_status_default', 'Henüz uygulanmadı')}</div>
                    </div>

                    <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                            <span style="font-size:20px;">🏛️</span>
                            <div>
                                <div style="color:#fff;font-size:14px;font-weight:600;">${t('settings.museum_title', 'Müze Duvar Kağıdı')}</div>
                                <div style="color:#888;font-size:12px;">${t('settings.museum_desc', 'The Met veya Art Institute of Chicago\'nun gerçek, telifsiz koleksiyonundan rastgele bir eseri duvar kağıdı yap')}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                            <select id="museum-source-select" style="padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);color:#fff;font-size:12.5px;">
                                <option value="artic" ${MuseumWallpaper.getSource() === 'artic' ? 'selected' : ''}>${t('settings.museum_source_artic', 'Art Institute of Chicago')}</option>
                                <option value="met" ${MuseumWallpaper.getSource() === 'met' ? 'selected' : ''}>${t('settings.museum_source_met', 'The Met (New York)')}</option>
                            </select>
                            <button onclick="applyMuseumWallpaper()" class="btn-primary" style="padding:10px 16px;font-size:13px;">🖼️ ${t('settings.museum_apply_btn', 'Rastgele Eser Uygula')}</button>
                            <label style="display:flex;align-items:center;gap:6px;color:#aaa;font-size:12px;cursor:pointer;">
                                <input type="checkbox" id="museum-auto-checkbox" ${MuseumWallpaper.isAutoOn() ? 'checked' : ''} onchange="MuseumWallpaper.setAuto(this.checked)">
                                ${t('settings.museum_auto', 'Her gün otomatik güncelle')}
                            </label>
                        </div>
                        <div id="museum-status" style="margin-top:8px;font-size:12px;color:#888;">${t('settings.museum_status_default', 'Henüz uygulanmadı')}</div>
                    </div>

                    <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                            <span style="font-size:20px;">🌍</span>
                            <div>
                                <div style="color:#fff;font-size:14px;font-weight:600;">${t('settings.wikiwall_title', 'Vikipedi Fotoğrafları')}</div>
                                <div style="color:#888;font-size:12px;">${t('settings.wikiwall_desc', 'Vikipedi\'deki {count} ünlü yerden rastgele birinin fotoğrafını duvar kağıdı yap', { count: (typeof WikiWallpaper !== 'undefined' ? WikiWallpaper.count() : 117) })}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                            <select onchange="wikiSetCategory(this.value)" style="padding:9px 10px;font-size:13px;background:rgba(255,255,255,0.06);color:#fff;border:1px solid rgba(255,255,255,0.1);border-radius:8px;" title="${t('settings.wikiwall_cat_label', 'Kategori (kilit ekranı ve duvar kağıdı)')}">
                                ${['all', 'nature', 'historic', 'city', 'turkey'].map(c => `<option value="${c}" ${(typeof WikiWallpaper !== 'undefined' && WikiWallpaper.getCat() === c) ? 'selected' : ''}>${t('wikiwall.cat_' + c, { all: 'Tümü', nature: 'Doğa', historic: 'Tarihi Yerler', city: 'Şehir ve Yapılar', turkey: 'Türkiye' }[c])}</option>`).join('')}
                            </select>
                            <button id="wikiwall-btn" onclick="applyWikipediaWallpaper()" class="btn-primary" style="padding:10px 16px;font-size:13px;display:inline-flex;align-items:center;gap:6px;"><span style="display:inline-flex;">${IconSettings.render('shuffle', {size:15})}</span>${t('settings.wikiwall_apply_btn', 'Rastgele Uygula')}</button>
                            <button onclick="wikiSaveWallpaper()" class="btn-secondary" style="padding:10px 14px;font-size:13px;display:inline-flex;align-items:center;gap:6px;"><span style="display:inline-flex;">${IconSettings.render('save', {size:15})}</span>${t('settings.wikiwall_save_btn', 'Duvar Kağıdını Kaydet')}</button>
                            <label style="display:flex;align-items:center;gap:6px;color:#aaa;font-size:12px;cursor:pointer;">
                                <input type="checkbox" id="wikiwall-auto-checkbox" ${(typeof WikiWallpaper !== 'undefined' && WikiWallpaper.isAutoOn()) ? 'checked' : ''} onchange="WikiWallpaper.setAuto(this.checked)">
                                ${t('settings.wikiwall_auto', 'Her gün otomatik güncelle')}
                            </label>
                        </div>
                        <input type="text" id="wikiwall-search" autocomplete="off" oninput="wikiSearch(this.value)" placeholder="${Security.escapeHtml(t('settings.wikiwall_search_ph', 'Yer ara (ör. Kapadokya, Eiffel, Fuji)…'))}" style="display:block;width:100%;box-sizing:border-box;padding:9px 12px;font-size:13px;background:rgba(255,255,255,0.06);color:#fff;border:1px solid rgba(255,255,255,0.1);border-radius:8px;margin-top:10px;">
                        <div id="wikiwall-results" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;"></div>
                        <div id="wikiwall-status" style="margin-top:8px;font-size:12px;color:#888;">${t('settings.wikiwall_status_default', 'Henüz uygulanmadı')}</div>
                        <div style="margin-top:12px;color:#aaa;font-size:12px;">${t('settings.wikiwall_hist_title', 'Geçmiş — kilit ekranındaki son 10 fotoğraf')}</div>
                        <div id="wikiwall-hist" style="margin-top:6px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;"></div>
                        <img alt="" style="display:none" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" onload="renderWikiHistory()">
                    </div>

                    <div style="margin-top:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                            <span style="font-size:20px;">📷</span>
                            <div>
                                <div style="color:#fff;font-size:14px;font-weight:600;">${t('settings.unsplash_title', 'Unsplash')}</div>
                                <div style="color:#888;font-size:12px;">${t('settings.unsplash_desc', 'Unsplash\'ta ara, beğendiğini duvar kağıdı yap (ücretsiz API anahtarı gerekir)')}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                            <input type="password" id="unsplash-key" autocomplete="off" value="${Security.escapeHtml(typeof UnsplashWallpaper !== 'undefined' ? UnsplashWallpaper.getKey() : '')}" placeholder="${Security.escapeHtml(t('settings.unsplash_key_ph', 'Unsplash Access Key'))}" style="display:block;width:100%;box-sizing:border-box;padding:9px 12px;font-size:13px;background:rgba(255,255,255,0.06);color:#fff;border:1px solid rgba(255,255,255,0.1);border-radius:8px;flex:1;min-width:180px;width:auto;">
                            <button onclick="unsplashSaveKey()" class="btn-secondary" style="padding:10px 14px;font-size:13px;">${t('settings.unsplash_key_save', 'Anahtarı Kaydet')}</button>
                        </div>
                        <div style="margin-top:6px;font-size:11.5px;color:#777;">${t('settings.unsplash_help', 'Ücretsiz anahtar: unsplash.com/developers → New Application → Access Key. Yalnızca bu cihazda saklanır.')}</div>
                        <div style="display:flex;gap:8px;margin-top:10px;">
                            <input type="text" id="unsplash-q" autocomplete="off" onkeydown="if(event.key==='Enter')unsplashSearch()" placeholder="${Security.escapeHtml(t('settings.unsplash_search_ph', 'Fotoğraf ara (ör. dağ, gece, okyanus)…'))}" style="display:block;width:100%;box-sizing:border-box;padding:9px 12px;font-size:13px;background:rgba(255,255,255,0.06);color:#fff;border:1px solid rgba(255,255,255,0.1);border-radius:8px;flex:1;width:auto;">
                            <button id="unsplash-btn" onclick="unsplashSearch()" class="btn-primary" style="padding:10px 16px;font-size:13px;">${t('settings.unsplash_search_btn', 'Ara')}</button>
                        </div>
                        <div id="unsplash-status" style="margin-top:8px;font-size:12px;color:#888;"></div>
                        <div id="unsplash-results" style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;"></div>
                    </div>

                    <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
                        ${[['🖼️',t('settings.wallpaper_mode_photo','Fotoğraf')],['🌍','Spotlight'],['🎨',t('settings.wallpaper_mode_solid','Katı Renk')],['🪄','AI'],['🎬',t('settings.wallpaper_mode_video','Video')],['🖥️',t('settings.wallpaper_mode_slideshow','Slayt')]].map(([ic, label]) =>
                            `<button onclick="quickWallpaperMode('${label}')" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:10px;color:#aaa;cursor:pointer;font-size:11px;">
                                <span style="font-size:18px;">${ic}</span>${label}
                            </button>`
                        ).join('')}
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('palette', {size:16})} ${t('settings.theme_word', 'Tema')}</h4>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                        ${Object.keys(Themes).map(t =>
                            `<button onclick="applyTheme('${t}', true); switchSettingsTab('personalization');" style="padding:6px 14px;background:${BerkeOS.store.theme === t ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${BerkeOS.store.theme === t ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:8px;color:${BerkeOS.store.theme === t ? '#00D4FF' : '#aaa'};cursor:pointer;font-size:12px;">${t.replace('Berke', '')}</button>`
                        ).join('')}
                    </div>
                </div>

                ${typeof CustomTheme !== 'undefined' ? CustomTheme.renderSettings() : ''}

                ${typeof VideoWallpaper !== 'undefined' ? VideoWallpaper.renderSettings() : ''}

                ${typeof DeskFx !== 'undefined' ? DeskFx.renderSettings() : ''}

                ${typeof HexellsWallpaper !== 'undefined' ? HexellsWallpaper.renderSettings() : ''}

                ${typeof LiveWallpaper !== 'undefined' ? LiveWallpaper.renderSettings() : ''}


                <div class="settings-section" id="gyro-parallax-section">
                    <h4>${IconSettings.render('wrench', {size:16})} ${t('gyro.section_h', 'Jiroskop Parallax')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${t('gyro.section_desc', 'Cihazı eğdikçe duvar kağıdı ve arka plan katmanları hafifçe kayar (derinlik hissi). Jiroskop yoksa fare hareketiyle çalışır.')}</div>
                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;">
                        <input type="checkbox" id="gyro-parallax-checkbox" ${GyroParallax.enabled ? 'checked' : ''} onchange="GyroParallax.setEnabled(this.checked)">
                        ${t('gyro.toggle_label', "Jiroskop Parallax'ı Etkinleştir")}
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;">
                        <input type="checkbox" id="galaxy-interactive-checkbox" ${typeof GalaxyWallpaper !== 'undefined' && GalaxyWallpaper.isInteractive() ? 'checked' : ''} onchange="GalaxyWallpaper.setInteractive(this.checked)">
                        ${t('settings.galaxy_interactive_label', '3D Galaksi eğim/fare tepkisi (jiroskop yoksa fare/dokunma)')}
                    </label>
                    <div style="margin-top:14px;">
                        <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#ccc;">
                            <span>${t('settings.galaxy_follow_label', '3D Galaksi fare/dokunma takip gücü (jiroskop yokken)')}</span>
                            <span id="galaxy-follow-val" style="color:#00D4FF;">${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getFollow() : 100}%</span>
                        </label>
                        <input type="range" min="0" max="300" step="5" style="width:100%;margin-top:6px;"
                               value="${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getFollow() : 100}"
                               oninput="document.getElementById('galaxy-follow-val').textContent = GalaxyWallpaper.setFollow(this.value) + '%'">
                    </div>
                    ${typeof GalaxyWallpaper !== 'undefined' ? (() => {
                        const P = GalaxyWallpaper.getPose();
                        const row = (id, lab, min, max, val, suf) => `<div style="margin-top:8px;">
                            <label style="display:flex;justify-content:space-between;font-size:12.5px;color:#bbb;"><span>${lab}</span><span id="gpose-${id}-val" style="color:#00D4FF;">${val}${suf}</span></label>
                            <input type="range" id="gpose-${id}" min="${min}" max="${max}" step="1" value="${val}" style="width:100%;margin-top:4px;"
                                   oninput="GalaxyWallpaper.setPose({${id}: +this.value}); GalaxyWallpaper.syncPoseUI()">
                        </div>`;
                        return `<div id="galaxy-pose-section" style="margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
                            <div style="font-size:13px;color:#ccc;margin-bottom:4px;">📌 ${t('settings.galaxy_pose_title', 'Sabit poz (konum ve yön)')}</div>
                            <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.galaxy_pose_desc', 'Galaksi / kara delik burada belirlediğin konumda ve yönde durur. Eğim/fare/jiroskop kapalıysa tam orada sabit kalır; açıksa bu pozun etrafında hafifçe oynar.')}</div>
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;">
                                <input type="checkbox" id="gpose-on" ${P.on ? 'checked' : ''} onchange="GalaxyWallpaper.setPose({on: this.checked})">
                                ${t('settings.galaxy_pose_on', 'Sabit pozu kullan')}
                            </label>
                            ${row('x', t('settings.galaxy_pose_x', 'Konum — yatay (sol ↔ sağ)'), -50, 50, P.x, '%')}
                            ${row('y', t('settings.galaxy_pose_y', 'Konum — dikey (aşağı ↔ yukarı)'), -50, 50, P.y, '%')}
                            ${row('yaw', t('settings.galaxy_pose_yaw', 'Yön — sağa/sola döndür'), -180, 180, P.yaw, '°')}
                            ${row('pitch', t('settings.galaxy_pose_pitch', 'Yön — yukarıdan/yandan bakış'), -60, 60, P.pitch, '°')}
                            ${row('roll', t('settings.galaxy_pose_roll', 'Yön — yatır (yalpa)'), -180, 180, P.roll, '°')}
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:10px;">
                                <input type="checkbox" id="gpose-spin" ${P.spin ? 'checked' : ''} onchange="GalaxyWallpaper.setPose({spin: this.checked})">
                                ${t('settings.galaxy_pose_spin', 'Kendi kendine dönmeye devam etsin (kapalıysa tamamen sabit)')}
                            </label>
                            <button onclick="GalaxyWallpaper.resetPose(); GalaxyWallpaper.syncPoseUI()" style="margin-top:10px;padding:5px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#ccc;border-radius:6px;cursor:pointer;">${t('settings.galaxy_pose_reset', 'Pozu sıfırla')}</button>
                        </div>`;
                    })() : ''}
                    ${typeof GalaxyWallpaper !== 'undefined' ? (() => {
                        const names = { gargantua: 'Kara delik (Gargantua) — varsayılan', spiral: 'Spiral', barred: 'Çubuklu spiral', elliptical: 'Eliptik', ring: 'Halka', vortex: 'Girdap', collision: 'Çarpışan galaksiler', irregular: 'Düzensiz (kümeli)' };
                        const cur = GalaxyWallpaper.getType();
                        const opts = GalaxyWallpaper.TYPES.map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t('settings.galaxy_type_' + k, names[k])}</option>`).join('');
                        return `
                    <div style="margin-top:14px;">
                        <label style="display:block;font-size:13px;color:#ccc;margin-bottom:6px;">🌌 ${t('settings.galaxy_type_label', '3D Galaksi türü')}</label>
                        <select id="galaxy-type-select" style="width:100%;padding:6px 8px;background:rgba(255,255,255,0.05);color:#ddd;border:1px solid rgba(255,255,255,0.1);border-radius:6px;"
                                onchange="GalaxyWallpaper.setType(this.value)">${opts}</select>
                    </div>`;
                    })() : ''}
                    ${typeof GalaxyWallpaper !== 'undefined' ? (() => {
                        const H = GalaxyWallpaper.getBH();
                        return `
                    <div style="margin-top:14px;">
                        <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#ccc;">
                            <span style="display:flex;align-items:center;gap:8px;">
                                <input type="checkbox" id="gbh-on" ${H.on ? 'checked' : ''} onchange="GalaxyWallpaper.setBH({on: this.checked})">
                                ⚫ ${t('settings.galaxy_bh_label', 'Kara delik (galaksi merkezinde)')}
                            </span>
                            <span id="gbh-size-val" style="color:#00D4FF;">${H.size}%</span>
                        </label>
                        <input type="range" id="gbh-size" min="40" max="250" step="5" value="${H.size}" style="width:100%;margin-top:6px;"
                               oninput="document.getElementById('gbh-size-val').textContent = GalaxyWallpaper.setBH({size: +this.value}).size + '%'">
                    </div>`;
                    })() : ''}
                    ${typeof GalaxyWallpaper !== 'undefined' ? (() => {
                        const C = GalaxyWallpaper.getColor();
                        const names = { default: 'Varsayılan', aurora: 'Aurora', sunset: 'Gün batımı', fire: 'Ateş', ice: 'Buz', emerald: 'Zümrüt', violet: 'Mor', gold: 'Altın' };
                        const opts = Object.keys(GalaxyWallpaper.COLOR_PRESETS).map(k => `<option value="${k}">${t('settings.galaxy_preset_' + k, names[k])}</option>`).join('');
                        const sl = (id, lab, def, min, max, step, val, unit, key) => `
                        <div style="margin-top:8px;">
                            <label style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:#bbb;">
                                <span>${t('settings.galaxy_color_' + id, lab)}</span><span id="gcol-${id}-val" style="color:#00D4FF;">${val}${unit}</span>
                            </label>
                            <input type="range" id="gcol-${id}" min="${min}" max="${max}" step="${step}" value="${val}" style="width:100%;margin-top:4px;"
                                   oninput="document.getElementById('gcol-${id}-val').textContent = GalaxyWallpaper.setColor({${key}: +this.value}).${key} + '${unit}'">
                        </div>`;
                        return `
                    <div style="margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
                        <div style="font-size:13px;color:#ccc;margin-bottom:8px;">🎨 ${t('settings.galaxy_color_title', '3D Galaksi rengi')}</div>
                        <select id="gcol-preset" style="width:100%;padding:6px 8px;background:rgba(255,255,255,0.05);color:#ddd;border:1px solid rgba(255,255,255,0.1);border-radius:6px;"
                                onchange="GalaxyWallpaper.applyPreset(this.value); GalaxyWallpaper.syncColorUI()">
                            <option value="">${t('settings.galaxy_preset_custom', 'Özel')}</option>${opts}
                        </select>
                        ${sl('hue', 'Renk tonu kaydır', 0, -180, 180, 5, C.hue, '°', 'hue')}
                        ${sl('sat', 'Doygunluk', 100, 0, 200, 5, C.sat, '%', 'sat')}
                        ${sl('bright', 'Parlaklık', 100, 20, 250, 5, C.bright, '%', 'bright')}
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;font-size:12.5px;color:#bbb;">
                            <label style="display:flex;align-items:center;gap:8px;">
                                <input type="checkbox" id="gcol-mono" ${C.mono ? 'checked' : ''} onchange="GalaxyWallpaper.setColor({mono: this.checked})">
                                ${t('settings.galaxy_color_mono', 'Tek renk modu')}
                            </label>
                            <input type="color" id="gcol-tint" value="${C.tint}" style="width:40px;height:26px;border:none;background:none;padding:0;"
                                   oninput="GalaxyWallpaper.setColor({tint: this.value, mono: true}); document.getElementById('gcol-mono').checked = true">
                        </div>
                        <button onclick="GalaxyWallpaper.resetColor(); GalaxyWallpaper.syncColorUI()" style="margin-top:10px;padding:5px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#ccc;border-radius:6px;cursor:pointer;">${t('settings.galaxy_color_reset', 'Rengi sıfırla')}</button>
                    </div>`;
                    })() : ''}
                    <div style="margin-top:14px;">
                        <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#ccc;">
                            <span>${t('settings.galaxy_quality_label', 'Kara delik kalitesi (Gargantua)')}</span>
                            <span id="galaxy-quality-val" style="color:#00D4FF;">${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getGargQuality() : 65}%</span>
                        </label>
                        <input type="range" min="10" max="100" step="1" style="width:100%;margin-top:6px;"
                               value="${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getGargQuality() : 65}"
                               oninput="document.getElementById('galaxy-quality-val').textContent = GalaxyWallpaper.setGargQuality(this.value) + '%'">
                        <button onclick="const v = GalaxyWallpaper.resetGargQuality(); document.getElementById('galaxy-quality-val').textContent = v + '%'; this.previousElementSibling.value = v;" style="margin-top:6px;padding:5px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#aaa;cursor:pointer;font-size:11.5px;">${t('settings.galaxy_quality_reset', 'Otomatik (65%)')}</button>
                    </div>
                    <div style="margin-top:14px;">
                        <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#ccc;">
                            <span>${t('settings.galaxy_points_label', '3D Galaksi nokta sayısı')}</span>
                            <span id="galaxy-points-val" style="color:#00D4FF;">${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getPointCount() : 4000}</span>
                        </label>
                        <input type="range" min="1000" max="1000000" step="1000" style="width:100%;margin-top:6px;"
                               value="${typeof GalaxyWallpaper !== 'undefined' ? GalaxyWallpaper.getPointCount() : 4000}"
                               oninput="document.getElementById('galaxy-points-val').textContent = GalaxyWallpaper.setPointCount(this.value)">
                        <button onclick="const v = GalaxyWallpaper.resetPointCount(); document.getElementById('galaxy-points-val').textContent = v; this.previousElementSibling.value = v;" style="margin-top:6px;padding:5px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#aaa;cursor:pointer;font-size:11.5px;">${t('settings.galaxy_points_reset', 'Varsayılan (4000)')}</button>
                    </div>
                </div>

                ${typeof AppleDock !== 'undefined' ? AppleDock.renderSettings() : ''}

                ${typeof WinCtlStyle !== 'undefined' ? WinCtlStyle.renderSettings() : ''}


                ${typeof Menubar !== 'undefined' ? Menubar.renderSettings() : ''}

                <div class="settings-section">
                    <h4>${IconSettings.render('monitor', {size:16})} ${t('settings.desktop_taskbar_appearance', 'Masaüstü ve Görev Çubuğu Görünümü')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.appearance_desc_blur', 'İkon boyutunu ve görev çubuğunun cam (Aero) görünümünü canlı ayarla.')}</div>

                    <div class="appearance-row">
                        <label>📐 ${t('settings.icon_size', 'İkon Boyutu')} <span id="icon-size-val">${parseInt(localStorage.getItem('berkeos_icon_size')) || 42}px</span></label>
                        <input type="range" id="icon-size-slider" min="32" max="64" step="2"
                               value="${parseInt(localStorage.getItem('berkeos_icon_size')) || 42}">
                    </div>

                    <div class="appearance-row">
                        <label>🌫️ ${t('settings.taskbar_opacity', 'Görev Çubuğu Saydamlığı')} <span id="taskbar-opacity-val">${parseInt(localStorage.getItem('berkeos_taskbar_opacity')) || 40}%</span></label>
                        <input type="range" id="taskbar-opacity-slider" min="10" max="90" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_taskbar_opacity')) || 40}">
                    </div>

                    <div class="appearance-row">
                        <label>🎨 ${t('settings.taskbar_color', 'Görev Çubuğu Rengi')}</label>
                        <input type="color" id="taskbar-color-picker" value="${localStorage.getItem('berkeos_taskbar_color') || '#0A1928'}">
                    </div>

                    <div class="appearance-row">
                        <label>💧 ${t('settings.taskbar_blur', 'Bulanıklık (Blur)')} <span id="taskbar-blur-val">${parseInt(localStorage.getItem('berkeos_taskbar_blur')) || 16}px</span></label>
                        <input type="range" id="taskbar-blur-slider" min="0" max="30" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_taskbar_blur')) || 16}">
                    </div>

                    <button onclick="applyDesktopAppearance({iconSize:42, taskbarOpacity:40, taskbarColor:'#0A1928', taskbarBlur:16}); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:6px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                </div>

                <div class="settings-section">
                    <h4><span class="app-icon" data-icon="image" style="width:16px;height:16px;display:inline-flex;vertical-align:-3px;"></span> ${t('settings.icon_pack_h', 'Uygulama İkonları')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.icon_pack_desc', 'Uygulamalar içindeki simge paketini, rengini ve çizgi kalınlığını değiştir.')}</div>

                    <div class="appearance-row">
                        <label>${t('settings.icon_pack', 'Simge Paketi')}</label>
                        <div style="display:flex;gap:8px;">
                            <button onclick="IconSettings.set({pack:'lucide'}); switchSettingsTab('personalization');" class="btn-secondary" style="flex:1;padding:8px;font-size:12px;background:${IconSettings.get().pack==='lucide'?'rgba(0,212,255,0.15)':'rgba(255,255,255,0.04)'};border:1px solid ${IconSettings.get().pack==='lucide'?'rgba(0,212,255,0.3)':'rgba(255,255,255,0.06)'};color:${IconSettings.get().pack==='lucide'?'#00D4FF':'#aaa'};">Lucide</button>
                            <button onclick="IconSettings.set({pack:'tabler'}); switchSettingsTab('personalization');" class="btn-secondary" style="flex:1;padding:8px;font-size:12px;background:${IconSettings.get().pack==='tabler'?'rgba(0,212,255,0.15)':'rgba(255,255,255,0.04)'};border:1px solid ${IconSettings.get().pack==='tabler'?'rgba(0,212,255,0.3)':'rgba(255,255,255,0.06)'};color:${IconSettings.get().pack==='tabler'?'#00D4FF':'#aaa'};">Tabler</button>
                            <button onclick="IconSettings.set({pack:'emoji'}); switchSettingsTab('personalization');" class="btn-secondary" style="flex:1;padding:8px;font-size:12px;background:${IconSettings.get().pack==='emoji'?'rgba(0,212,255,0.15)':'rgba(255,255,255,0.04)'};border:1px solid ${IconSettings.get().pack==='emoji'?'rgba(0,212,255,0.3)':'rgba(255,255,255,0.06)'};color:${IconSettings.get().pack==='emoji'?'#00D4FF':'#aaa'};">${t('settings.icon_pack_emoji', 'Emoji (Klasik)')}</button>
                        </div>
                        <div style="color:#777;font-size:11px;margin-top:8px;">${t('settings.icon_pack_emoji_note', 'Emoji seçilirse renk ve çizgi kalınlığı ayarları uygulanmaz.')}</div>
                        <div style="display:flex;gap:14px;margin-top:10px;">
                            <span class="app-icon" data-icon="folder" style="width:22px;height:22px;"></span>
                            <span class="app-icon" data-icon="file" style="width:22px;height:22px;"></span>
                            <span class="app-icon" data-icon="trash" style="width:22px;height:22px;"></span>
                            <span class="app-icon" data-icon="settings" style="width:22px;height:22px;"></span>
                            <span class="app-icon" data-icon="lock" style="width:22px;height:22px;"></span>
                            <span class="app-icon" data-icon="star" style="width:22px;height:22px;"></span>
                        </div>
                    </div>

                    <div class="appearance-row">
                        <label>${t('settings.icon_stroke', 'Çizgi Kalınlığı')} <span id="icon-stroke-val">${IconSettings.get().strokeWidth || IconPacks[IconSettings.get().pack].strokeWidth}</span></label>
                        <input type="range" id="icon-stroke-slider" min="1" max="3" step="0.25"
                               value="${IconSettings.get().strokeWidth || IconPacks[IconSettings.get().pack].strokeWidth}">
                    </div>

                    <div class="appearance-row">
                        <label>${t('settings.icon_color', 'Simge Rengi')}</label>
                        <input type="color" id="icon-color-picker" value="${IconSettings.get().color || '#ffffff'}">
                    </div>

                    <button onclick="IconSettings.set({pack:'lucide', color:'', strokeWidth:null}); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:6px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('bell', {size:16})} ${t('settings.notif_style_h', 'Bildirim Görünümü')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.notif_style_desc', 'Bildirimlerin ve Bildirim Merkezi\'nin rengini, saydamlığını, blur miktarını ve köşe yuvarlaklığını ayarla. Bildirim simgeleri yukarıdaki ikon paketini (Lucide / Tabler / Emoji) kullanır.')}</div>

                    <div class="appearance-row">
                        <label>${t('settings.notif_color', 'Renk')}</label>
                        <input type="color" id="notif-color-picker" value="${NotifStyle.get().color}">
                    </div>
                    <div class="appearance-row">
                        <label>${t('settings.notif_opacity', 'Saydamlık')} <span id="notif-opacity-val">${NotifStyle.get().opacity}%</span></label>
                        <input type="range" id="notif-opacity-slider" min="10" max="100" step="1" value="${NotifStyle.get().opacity}">
                    </div>
                    <div class="appearance-row">
                        <label>${t('settings.notif_blur', 'Bulanıklık (Blur)')} <span id="notif-blur-val">${NotifStyle.get().blur}px</span></label>
                        <input type="range" id="notif-blur-slider" min="0" max="40" step="1" value="${NotifStyle.get().blur}">
                    </div>
                    <div class="appearance-row">
                        <label>${t('settings.notif_radius', 'Köşe Yuvarlaklığı')} <span id="notif-radius-val">${NotifStyle.get().radius}px</span></label>
                        <input type="range" id="notif-radius-slider" min="0" max="28" step="1" value="${NotifStyle.get().radius}">
                    </div>

                    <div style="display:flex;gap:8px;margin-top:6px;">
                        <button onclick="showNotification(t('settings.notif_preview_title', 'Önizleme'), t('settings.notif_preview_msg', 'Bildirim görünümü böyle olacak.'), 'ℹ️', false, {urgent:true})" class="btn-secondary" style="padding:8px 16px;font-size:12px;">${t('settings.notif_preview', 'Önizle')}</button>
                        <button onclick="NotifStyle.reset(); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('rocket', {size:16})} ${t('settings.startmenu_h', 'Başlat Menüsü')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.startmenu_desc', 'BerkeOS altbarındaki Başlat menüsünün vurgu rengini, saydamlığını, blur miktarını, köşe yuvarlaklığını ve düzenini canlı ayarla.')}</div>

                    <div class="appearance-row">
                        <label>🎨 ${t('settings.startmenu_accent', 'Vurgu Rengi')}</label>
                        <input type="color" id="startmenu-accent-picker" value="${localStorage.getItem('berkeos_startmenu_accent') || '#00D4FF'}">
                    </div>

                    <div class="appearance-row">
                        <label>🌫️ ${t('settings.startmenu_opacity', 'Saydamlık')} <span id="startmenu-opacity-val">${parseInt(localStorage.getItem('berkeos_startmenu_opacity')) || 78}%</span></label>
                        <input type="range" id="startmenu-opacity-slider" min="30" max="100" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_startmenu_opacity')) || 78}">
                    </div>

                    <div class="appearance-row">
                        <label>💧 ${t('settings.startmenu_blur', 'Bulanıklık (Blur)')} <span id="startmenu-blur-val">${parseInt(localStorage.getItem('berkeos_startmenu_blur')) || 42}px</span></label>
                        <input type="range" id="startmenu-blur-slider" min="0" max="60" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_startmenu_blur')) || 42}">
                    </div>

                    <div class="appearance-row">
                        <label>🔲 ${t('settings.startmenu_radius', 'Köşe Yuvarlaklığı')} <span id="startmenu-radius-val">${parseInt(localStorage.getItem('berkeos_startmenu_radius')) || 22}px</span></label>
                        <input type="range" id="startmenu-radius-slider" min="4" max="32" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_startmenu_radius')) || 22}">
                    </div>

                    <div class="appearance-row">
                        <label>▦ ${t('settings.startmenu_columns', "Uygulama Listesi Sütunu")}</label>
                        <select id="startmenu-columns-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;">
                            <option value="1" ${(parseInt(localStorage.getItem('berkeos_startmenu_columns')) || 2) === 1 ? 'selected' : ''}>1 (${t('settings.startmenu_columns_wide','geniş liste')})</option>
                            <option value="2" ${(parseInt(localStorage.getItem('berkeos_startmenu_columns')) || 2) === 2 ? 'selected' : ''}>2</option>
                            <option value="3" ${(parseInt(localStorage.getItem('berkeos_startmenu_columns')) || 2) === 3 ? 'selected' : ''}>3</option>
                        </select>
                    </div>

                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:10px;cursor:pointer;">
                        <input type="checkbox" id="startmenu-compact-checkbox" ${localStorage.getItem('berkeos_startmenu_compact') === 'true' ? 'checked' : ''}>
                        ${t('settings.startmenu_compact', 'Sıkışık Mod (daha küçük menü, daha az boşluk)')}
                    </label>

                    <button onclick="applyStartMenuAppearance({accent:'#00D4FF', opacity:78, blur:42, radius:22, columns:2, compact:false}); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:12px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                </div>

                ${typeof WidgetTheme !== 'undefined' ? WidgetTheme.section() : ''}

                <div class="settings-section">
                    <h4>📰 ${t('settings.news_h', 'Haber Paneli')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.news_desc', 'Alt+W widget panelinin sağındaki haberlerin kaynağı. Otomatik: arayüz dilindeki ülkenin RSS haberleri (anahtar gerekmez). Yapay Zeka: Berke AI web araması (Gemini/Groq/OpenRouter anahtarı gerekir).')}</div>
                    <div class="appearance-row">
                        <label>🗞️ ${t('settings.news_source', 'Haber Kaynağı')}</label>
                        <select id="news-mode-select" onchange="WidgetNews.onModeChange(this)">
                            <option value="auto" ${WidgetNews.getMode()==='auto'?'selected':''}>${t('settings.news_auto', 'Otomatik (dile göre RSS)')}</option>
                            <option value="ai" ${WidgetNews.getMode()==='ai'?'selected':''}>${t('settings.news_ai', 'Yapay Zeka (Berke AI)')}</option>
                        </select>
                    </div>
                    <div class="appearance-row">
                        <label>🌍 ${t('settings.news_country', 'Haber Ülkesi')}</label>
                        <select id="news-country-select" onchange="WidgetNews.setCountry(this.value)">
                            <option value="auto" ${WidgetNews.getCountrySetting()==='auto'?'selected':''}>${t('settings.news_country_auto', 'Otomatik (arayüz diline göre)')}</option>
                            ${Object.keys(WidgetNews.FEEDS_BY_COUNTRY).map(c => `<option value="${c}" ${WidgetNews.getCountrySetting()===c?'selected':''}>${WidgetNews.countryName(c)}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('box', {size:16})} ${t('settings.selbox_h', 'Seçim Kutusu')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.selbox_desc', 'Masaüstünde sürükleyerek çoklu seçim yaparken görünen mavi kutunun rengini, saydamlığını ve blur miktarını serbestçe (%0-100) ayarla — üst sınır yok.')}</div>

                    <div class="appearance-row">
                        <label>🎨 ${t('settings.selbox_accent', 'Renk')}</label>
                        <input type="color" id="selbox-accent-picker" value="${localStorage.getItem('berkeos_selbox_accent') || '#00AAFF'}">
                    </div>

                    <div class="appearance-row">
                        <label>🌫️ ${t('settings.selbox_opacity', 'Saydamlık')} <span id="selbox-opacity-val">${parseInt(localStorage.getItem('berkeos_selbox_opacity')) ?? 15}%</span></label>
                        <input type="range" id="selbox-opacity-slider" min="5" max="50" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_selbox_opacity')) ?? 15}">
                    </div>

                    <div class="appearance-row">
                        <label>💧 ${t('settings.selbox_blur', 'Bulanıklık (Blur)')} <span id="selbox-blur-val">${parseInt(localStorage.getItem('berkeos_selbox_blur')) || 0}px</span></label>
                        <input type="range" id="selbox-blur-slider" min="0" max="40" step="1"
                               value="${parseInt(localStorage.getItem('berkeos_selbox_blur')) || 0}">
                    </div>

                    <button onclick="applySelectionBoxAppearance({accent:'#00AAFF', opacity:15, blur:0}); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:12px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('palette', {size:16})} ${t('settings.lg_h', 'Liquid Glass')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.lg_desc', 'Pencereler, görev çubuğu, başlat menüsü, widgetlar ve menüler iOS 26 tarzı sıvı cama dönüşür. Mevcut renk ayarların cam rengi olarak kullanılır.')}${(window.LiquidGlass && !LiquidGlass.supportsRefraction()) ? '<br>' + t('settings.lg_nosupport', 'Bu tarayıcı cam kırılmasını desteklemiyor; blur + parlak kenar kullanılır (tam efekt için Chrome/Edge/Android).') : ''}</div>
                    <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-bottom:12px;">
                        <input type="checkbox" ${(LiquidGlass.current || LiquidGlass.DEFAULTS).on ? 'checked' : ''} onchange="LiquidGlass.update({on:this.checked})">
                        ${t('settings.lg_on', 'Liquid Glass\'ı aç')}
                    </label>
                    ${LiquidGlass.EXPERIMENTAL_REFRACT ? `
                    <div class="appearance-row">
                        <label>🔮 ${t('settings.lg_refract', 'Kırılma')} ${t('settings.lg_exp', '(deneysel)')} <span id="lg-refract-val">${(LiquidGlass.current || LiquidGlass.DEFAULTS).refract}</span></label>
                        <input type="range" min="0" max="100" step="1" value="${(LiquidGlass.current || LiquidGlass.DEFAULTS).refract}"
                               oninput="document.getElementById('lg-refract-val').textContent=this.value;LiquidGlass.update({refract:+this.value})">
                    </div>
                    ` : ''}
                    <div class="appearance-row">
                        <label>💧 ${t('settings.lg_blur', 'Bulanıklık (Blur)')} <span id="lg-blur-val">${(LiquidGlass.current || LiquidGlass.DEFAULTS).blur}px</span></label>
                        <input type="range" min="0" max="30" step="1" value="${(LiquidGlass.current || LiquidGlass.DEFAULTS).blur}"
                               oninput="document.getElementById('lg-blur-val').textContent=this.value+'px';LiquidGlass.update({blur:+this.value})">
                    </div>
                    <div class="appearance-row">
                        <label>🫧 ${t('settings.lg_clarity', 'Berraklık (düşük = daha renkli cam)')} <span id="lg-clarity-val">${(LiquidGlass.current || LiquidGlass.DEFAULTS).clarity}</span></label>
                        <input type="range" min="0" max="100" step="1" value="${(LiquidGlass.current || LiquidGlass.DEFAULTS).clarity}"
                               oninput="document.getElementById('lg-clarity-val').textContent=this.value;LiquidGlass.update({clarity:+this.value})">
                    </div>
                    <div class="appearance-row">
                        <label>🌈 ${t('settings.lg_aberr', 'Renk kırılması (kenarda gökkuşağı)')} <span id="lg-aberr-val">${(LiquidGlass.current || LiquidGlass.DEFAULTS).aberration}</span></label>
                        <input type="range" min="0" max="100" step="1" value="${(LiquidGlass.current || LiquidGlass.DEFAULTS).aberration}"
                               oninput="document.getElementById('lg-aberr-val').textContent=this.value;LiquidGlass.update({aberration:+this.value})">
                    </div>
                    <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-bottom:8px;">
                        <input type="checkbox" ${(LiquidGlass.current || LiquidGlass.DEFAULTS).specular ? 'checked' : ''} onchange="LiquidGlass.update({specular:this.checked})">
                        ${t('settings.lg_specular', 'Parlak kenar ve yansıma')}
                    </label>
                    <button onclick="LiquidGlass.reset(); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:6px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')}</button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('palette', {size:16})} ${t('settings.window_theme_h', 'Pencere Teması')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.window_theme_desc', 'Pencerelerin rengini, saydamlığını ve blur miktarını canlı ayarla. Bir şeyler ters giderse Ctrl+Shift+R ile anında varsayılana dönebilirsin.')}</div>

                    <div class="appearance-row">
                        <label>🎨 ${t('settings.window_color', 'Pencere Rengi')}</label>
                        <input type="color" id="window-color-picker" value="${(WindowTheme.current || WindowTheme.DEFAULTS).colorHex}">
                    </div>

                    <div class="appearance-row">
                        <label>🌫️ ${t('settings.window_opacity', 'Saydamlık')} <span id="window-opacity-val">${(WindowTheme.current || WindowTheme.DEFAULTS).opacity}%</span></label>
                        <input type="range" id="window-opacity-slider" min="10" max="100" step="1"
                               value="${(WindowTheme.current || WindowTheme.DEFAULTS).opacity}">
                    </div>

                    <div class="appearance-row">
                        <label>💧 ${t('settings.window_blur', 'Bulanıklık (Blur)')} <span id="window-blur-val">${(WindowTheme.current || WindowTheme.DEFAULTS).blur}px</span></label>
                        <input type="range" id="window-blur-slider" min="0" max="30" step="1"
                               value="${(WindowTheme.current || WindowTheme.DEFAULTS).blur}">
                    </div>

                    <div class="appearance-row" id="close-anim-row">
                        <label>✨ ${t('settings.close_anim', 'Pencere Kapatma Animasyonu')}</label>
                        <div style="color:#888;font-size:11.5px;margin:2px 0 8px;">${t('settings.close_anim_desc', 'Bir pencereyi kapatırken oynayan animasyon. Varsayılan: Klasik.')}<br>${t('settings.close_anim_fx_note', '✦ efektli seçenekler daha çok GPU kullanır; Enerji Tasarrufu modunda otomatik olarak sade animasyona geçer.')}</div>
                        <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
                            <div id="close-anim-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;flex:1;min-width:240px;">
                                ${Object.keys(CloseAnim.LIST).map(id => `<button type="button" data-ca="${id}" class="btn-secondary" style="padding:7px 8px;font-size:12px;border-radius:8px;${CloseAnim.get() === id ? 'outline:2px solid #00D4FF;' : ''}">${CloseAnim.isFx(id) ? '✦ ' : (id === 'random' ? '🎲 ' : '')}${CloseAnim.label(id)}${id === CloseAnim.DEFAULT ? ' ★' : ''}</button>`).join('')}
                            </div>
                            <div style="width:150px;height:96px;display:flex;align-items:center;justify-content:center;border:1px dashed rgba(255,255,255,.15);border-radius:10px;overflow:hidden;">
                                <div id="close-anim-preview" style="width:92px;height:58px;border-radius:8px;background:linear-gradient(135deg,rgba(0,212,255,.55),rgba(150,80,255,.55));border:1px solid rgba(255,255,255,.3);"></div>
                            </div>
                        </div>
                    </div>

                    <button onclick="WindowTheme.reset(); switchSettingsTab('personalization');" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:6px;">↺ ${t('settings.reset_default', 'Varsayılana Döndür')} <span style="opacity:0.6;">(Ctrl+Shift+R)</span></button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('box', {size:16})} ${t('settings.theme_json_h', 'Tema JSON (Dışa/İçe Aktar)')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('settings.theme_json_desc', 'Yaptığın tüm görünüm ayarlarını (blur, saydamlık, renkler, ikon boyutu, pencere/başlat menüsü/müzik/saat/hava durumu widget teması) tek bir JSON olarak dışa aktar. Başka bir cihazda "📂 Dosyadan Yükle" ile .json dosyasını seçip doğrudan uygulayabilirsin — kopyala/yapıştıra gerek yok; istersen yine de yapıştırıp elle içe aktarabilirsin.')}</div>
                    <textarea id="theme-json-textarea" placeholder="${t('settings.theme_json_placeholder', 'JSON burada görünecek / buraya yapıştır…')}" style="width:100%;min-height:110px;padding:10px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:10px;color:#cdefff;font-family:monospace;font-size:11.5px;resize:vertical;outline:none;box-sizing:border-box;"></textarea>
                    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                        <button onclick="exportThemeJson()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;">📤 ${t('settings.theme_json_export', 'Dışa Aktar')}</button>
                        <button onclick="copyThemeJson()" class="btn-secondary" style="padding:8px 16px;font-size:12.5px;">📋 ${t('settings.theme_json_copy', 'Kopyala')}</button>
                        <button onclick="downloadThemeJson()" class="btn-secondary" style="padding:8px 16px;font-size:12.5px;">💾 ${t('settings.theme_json_download', '.json indir')}</button>
                        <button onclick="document.getElementById('theme-json-file-input').click()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;background:rgba(0,212,255,0.15);border-color:rgba(0,212,255,0.3);color:#00D4FF;">📂 ${t('settings.theme_json_load_file', 'Dosyadan Yükle')}</button>
                        <input type="file" id="theme-json-file-input" accept="application/json,.json" style="display:none;" onchange="loadThemeJsonFromFile(this.files[0]); this.value='';">
                        <button onclick="importThemeJson()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;background:rgba(0,255,136,0.15);border-color:rgba(0,255,136,0.3);color:#00FF88;">📥 ${t('settings.theme_json_import', 'İçe Aktar ve Uygula (yapıştırılan)')}</button>
                    </div>
                    <div id="theme-json-status" style="margin-top:8px;font-size:12px;color:#888;"></div>
                </div>
                ${renderScreenSaverSection()}
            `;
        }

        let _wxResults = [];
        function _wxCurrentText() {
            const l = WeatherService.getLocation();
            if (!l) return t('wx.loc_none', 'Henüz konum seçilmedi (widget ilk açılışta konum izni ister).');
            const name = l.name || t('wx.my_location', 'Konumum');
            const mode = l.mode === 'manual' ? t('wx.mode_manual', 'Elle seçildi') : t('wx.mode_auto', 'Otomatik (tarayıcı konumu)');
            return `📍 ${name} · ${mode}`;
        }
        function renderWeatherSettingsSection() {
            const esc = Security.escapeHtml;
            return `
                <div class="settings-section">
                    <h4>${IconSettings.render('cloud', {size:16})} ${esc(t('wx.section', 'Hava Durumu'))}</h4>
                    <p style="color:#888;font-size:12px;">${esc(t('wx.section_desc', 'Widget, konumuna göre gerçek hava verisini (Open-Meteo) gösterir.'))}</p>
                    <div id="wx-current" style="background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;font-size:12.5px;margin-top:10px;">${esc(_wxCurrentText())}</div>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:8px;" onclick="weatherUseMyLocation()">📍 ${esc(t('wx.use_my_location', 'Konumumu kullan'))}</button>
                    <div style="display:flex;gap:8px;margin-top:10px;">
                        <input id="wx-search" type="text" maxlength="60" class="rp-input" placeholder="${esc(t('wx.search_ph', 'Şehir ara…'))}"
                               onkeydown="if(event.key==='Enter')weatherSearch()">
                        <button class="btn-primary" style="padding:8px 16px;font-size:12px;" onclick="weatherSearch()">${esc(t('wx.search', 'Ara'))}</button>
                    </div>
                    <div id="wx-results" class="rp-list" style="margin-top:8px;"></div>
                    <p style="color:#666;font-size:11px;margin-top:10px;">🔒 ${esc(t('wx.privacy_note', 'Konumun yaklaşık (~1 km) olarak Open-Meteo\'ya, otomatik modda şehir adı için ayrıca BigDataCloud\'a gönderilir. Güvenlik Duvarı\'ndan engelleyebilir, izni Gizlilik ve Güvenlik\'ten yönetebilirsin.'))}</p>
                </div>`;
        }
        async function weatherUseMyLocation() {
            const cur = document.getElementById('wx-current');
            if (cur) cur.textContent = t('wx.loading', 'Hava durumu yükleniyor…');
            await WeatherService.useAutoLocation();
            const c2 = document.getElementById('wx-current');
            if (c2) c2.textContent = WeatherService.state.error && !WeatherService.state.data
                ? '⚠️ ' + WeatherService._errorText(WeatherService.state.error) : _wxCurrentText();
        }
        async function weatherSearch() {
            const q = document.getElementById('wx-search')?.value || '';
            const host = document.getElementById('wx-results');
            if (!host) return;
            const esc = Security.escapeHtml;
            host.innerHTML = `<div class="rp-empty">${esc(t('wx.loading', 'Hava durumu yükleniyor…'))}</div>`;
            const r = await WeatherService.searchCity(q);
            if (!document.getElementById('wx-results')) return;
            _wxResults = r.results || [];
            if (r.error) { host.innerHTML = `<div class="rp-empty">${esc(WeatherService._errorText(r.error))}</div>`; return; }
            if (!_wxResults.length) { host.innerHTML = `<div class="rp-empty">${esc(t('wx.no_results', 'Sonuç bulunamadı.'))}</div>`; return; }
            host.innerHTML = _wxResults.map((p, i) => `
                <div class="rp-item">
                    <div class="rp-main">
                        <div class="rp-label">${esc(p.name)}</div>
                        <div class="rp-meta">${esc([p.admin1, p.country].filter(Boolean).join(', '))}</div>
                    </div>
                    <button class="btn-secondary rp-btn" data-wx-pick="${i}">${esc(t('wx.select', 'Seç'))}</button>
                </div>`).join('');
            host.querySelectorAll('[data-wx-pick]').forEach(b => b.onclick = () => {
                const place = _wxResults[Number(b.dataset.wxPick)];
                if (!place) return;
                WeatherService.setManualLocation(place);
                host.innerHTML = '';
                const cur = document.getElementById('wx-current');
                if (cur) cur.textContent = _wxCurrentText();
            });
        }

        function renderScreenSaverSection() {
            const esc = Security.escapeHtml;
            const curMin = ScreenSaver.getMinutes(), curType = ScreenSaver.getType();
            const minOpts = ScreenSaver.OPTIONS.map(m =>
                `<option value="${m}" ${curMin === m ? 'selected' : ''}>${m === 0 ? esc(t('settings.autolock_off', 'Kapalı')) : esc(t('settings.autolock_min', '{n} dk', { n: m }))}</option>`).join('');
            const typeOpts = ScreenSaver.TYPES.map(k =>
                `<option value="${k}" ${curType === k ? 'selected' : ''}>${esc(t(ScreenSaver.TYPE_LABELS[k][0], ScreenSaver.TYPE_LABELS[k][1]))}</option>`).join('');
            return `
                <div class="settings-section">
                    <h4>${IconSettings.render('monitor', {size:16})} ${esc(t('ss.title', 'Ekran Koruyucu'))}</h4>
                    <p style="color:#888;font-size:12px;">${esc(t('ss.desc', 'Boşta kalınca temanın rengiyle bir animasyon oynar. Herhangi bir tuş, tıklama veya fare hareketiyle kapanır.'))}</p>
                    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:10px;">
                        <span>${esc(t('ss.wait', 'Bekleme süresi'))}</span>
                        <select id="ss-min" class="perm-select">${minOpts}</select>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:8px;">
                        <span>${esc(t('ss.type', 'Animasyon'))}</span>
                        <select id="ss-type" class="perm-select">${typeOpts}</select>
                    </div>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:10px;" onclick="ScreenSaver.show({ type: document.getElementById('ss-type').value })">▶ ${esc(t('ss.preview', 'Önizle'))}</button>
                </div>`;
        }

        function wirePersonalizationTab() {
            if (typeof WidgetTheme !== 'undefined') WidgetTheme.wire();
            if (typeof wireContextMenuTab === 'function') wireContextMenuTab();
            if (typeof Brightness !== 'undefined') Brightness.wireSettings();
            if (typeof CursorPacks !== 'undefined') CursorPacks.wireSettings();
            if (typeof Lite4 !== 'undefined' && Lite4.pinWireSettings) Lite4.pinWireSettings();
            if (typeof AppleDock !== 'undefined') AppleDock.wireSettings();
            if (typeof CustomTheme !== 'undefined') CustomTheme.wireSettings();
            if (typeof DeskFx !== 'undefined') DeskFx.wireSettings();
            if (typeof Menubar !== 'undefined') Menubar.wireSettings();
            document.getElementById('ss-min')?.addEventListener('change', e => ScreenSaver.setMinutes(e.target.value));
            document.getElementById('ss-type')?.addEventListener('change', e => ScreenSaver.setType(e.target.value));
            const iconSlider = document.getElementById('icon-size-slider');
            const opacitySlider = document.getElementById('taskbar-opacity-slider');
            const colorPicker = document.getElementById('taskbar-color-picker');
            const blurSlider = document.getElementById('taskbar-blur-slider');
            if (!iconSlider) return;

            const liveApply = () => {
                applyDesktopAppearance({
                    iconSize: parseInt(iconSlider.value),
                    taskbarOpacity: parseInt(opacitySlider.value),
                    taskbarColor: colorPicker.value,
                    taskbarBlur: parseInt(blurSlider.value)
                });
            };

            iconSlider.addEventListener('input', () => {
                document.getElementById('icon-size-val').textContent = iconSlider.value + 'px';
                liveApply();
            });
            opacitySlider.addEventListener('input', () => {
                document.getElementById('taskbar-opacity-val').textContent = opacitySlider.value + '%';
                liveApply();
            });
            colorPicker.addEventListener('input', liveApply);
            blurSlider.addEventListener('input', () => {
                document.getElementById('taskbar-blur-val').textContent = blurSlider.value + 'px';
                liveApply();
            });

            const iconStrokeSlider = document.getElementById('icon-stroke-slider');
            const iconColorPicker = document.getElementById('icon-color-picker');
            iconStrokeSlider?.addEventListener('input', () => {
                document.getElementById('icon-stroke-val').textContent = iconStrokeSlider.value;
                IconSettings.set({ strokeWidth: parseFloat(iconStrokeSlider.value) });
            });
            iconColorPicker?.addEventListener('input', () => {
                IconSettings.set({ color: iconColorPicker.value });
            });

            const nfColor = document.getElementById('notif-color-picker');
            if (nfColor) {
                const nfOp = document.getElementById('notif-opacity-slider');
                const nfBl = document.getElementById('notif-blur-slider');
                const nfRa = document.getElementById('notif-radius-slider');
                nfColor.addEventListener('input', () => NotifStyle.set({ color: nfColor.value }));
                nfOp.addEventListener('input', () => { document.getElementById('notif-opacity-val').textContent = nfOp.value + '%'; NotifStyle.set({ opacity: parseInt(nfOp.value) }); });
                nfBl.addEventListener('input', () => { document.getElementById('notif-blur-val').textContent = nfBl.value + 'px'; NotifStyle.set({ blur: parseInt(nfBl.value) }); });
                nfRa.addEventListener('input', () => { document.getElementById('notif-radius-val').textContent = nfRa.value + 'px'; NotifStyle.set({ radius: parseInt(nfRa.value) }); });
            }

            const smAccent = document.getElementById('startmenu-accent-picker');
            const smOpacity = document.getElementById('startmenu-opacity-slider');
            const smBlur = document.getElementById('startmenu-blur-slider');
            const smRadius = document.getElementById('startmenu-radius-slider');
            const smColumns = document.getElementById('startmenu-columns-select');
            const smCompact = document.getElementById('startmenu-compact-checkbox');
            if (smAccent) {
                const smLiveApply = () => {
                    applyStartMenuAppearance({
                        accent: smAccent.value,
                        opacity: parseInt(smOpacity.value),
                        blur: parseInt(smBlur.value),
                        radius: parseInt(smRadius.value),
                        columns: parseInt(smColumns.value),
                        compact: smCompact.checked
                    });
                };
                smAccent.addEventListener('input', smLiveApply);
                smOpacity.addEventListener('input', () => {
                    document.getElementById('startmenu-opacity-val').textContent = smOpacity.value + '%';
                    smLiveApply();
                });
                smBlur.addEventListener('input', () => {
                    document.getElementById('startmenu-blur-val').textContent = smBlur.value + 'px';
                    smLiveApply();
                });
                smRadius.addEventListener('input', () => {
                    document.getElementById('startmenu-radius-val').textContent = smRadius.value + 'px';
                    smLiveApply();
                });
                smColumns.addEventListener('change', smLiveApply);
                smCompact.addEventListener('change', smLiveApply);
            }

            const wwAccent = document.getElementById('weatherwidget-accent-picker');
            const wwOpacity = document.getElementById('weatherwidget-opacity-slider');
            const wwBlur = document.getElementById('weatherwidget-blur-slider');
            const wwRadius = document.getElementById('weatherwidget-radius-slider');
            const wwWidth = document.getElementById('weatherwidget-width-slider');
            const wwFont = document.getElementById('weatherwidget-font-select');
            const wwTextColor = document.getElementById('weatherwidget-textcolor-picker');
            const wwCondColor = document.getElementById('weatherwidget-condcolor-picker');
            const wwTempSize = document.getElementById('weatherwidget-tempsize-slider');
            const wwIconSize = document.getElementById('weatherwidget-iconsize-slider');
            if (wwAccent) {
                const wwLiveApply = () => {
                    applyWeatherWidgetAppearance({
                        accent: wwAccent.value,
                        opacity: parseInt(wwOpacity.value),
                        blur: parseInt(wwBlur.value),
                        radius: parseInt(wwRadius.value),
                        width: parseInt(wwWidth.value),
                        font: wwFont.value,
                        textColor: wwTextColor.value,
                        condColor: wwCondColor.value,
                        tempSize: parseInt(wwTempSize.value),
                        iconSize: parseInt(wwIconSize.value)
                    });
                };
                wwAccent.addEventListener('input', wwLiveApply);
                wwOpacity.addEventListener('input', () => {
                    document.getElementById('weatherwidget-opacity-val').textContent = wwOpacity.value + '%';
                    wwLiveApply();
                });
                wwBlur.addEventListener('input', () => {
                    document.getElementById('weatherwidget-blur-val').textContent = wwBlur.value + 'px';
                    wwLiveApply();
                });
                wwRadius.addEventListener('input', () => {
                    document.getElementById('weatherwidget-radius-val').textContent = wwRadius.value + 'px';
                    wwLiveApply();
                });
                wwWidth.addEventListener('input', () => {
                    document.getElementById('weatherwidget-width-val').textContent = wwWidth.value + 'px';
                    wwLiveApply();
                });
                wwFont.addEventListener('change', wwLiveApply);
                wwTextColor.addEventListener('input', wwLiveApply);
                wwCondColor.addEventListener('input', wwLiveApply);
                wwTempSize.addEventListener('input', () => {
                    document.getElementById('weatherwidget-tempsize-val').textContent = wwTempSize.value + 'px';
                    wwLiveApply();
                });
                wwIconSize.addEventListener('input', () => {
                    document.getElementById('weatherwidget-iconsize-val').textContent = wwIconSize.value + 'px';
                    wwLiveApply();
                });
            }

            const selAccent = document.getElementById('selbox-accent-picker');
            const selOpacity = document.getElementById('selbox-opacity-slider');
            const selBlur = document.getElementById('selbox-blur-slider');
            if (selAccent) {
                const selLiveApply = () => {
                    applySelectionBoxAppearance({
                        accent: selAccent.value,
                        opacity: parseInt(selOpacity.value),
                        blur: parseInt(selBlur.value)
                    });
                };
                selAccent.addEventListener('input', selLiveApply);
                selOpacity.addEventListener('input', () => {
                    document.getElementById('selbox-opacity-val').textContent = selOpacity.value + '%';
                    selLiveApply();
                });
                selBlur.addEventListener('input', () => {
                    document.getElementById('selbox-blur-val').textContent = selBlur.value + 'px';
                    selLiveApply();
                });
            }

            const winColor = document.getElementById('window-color-picker');
            const winOpacity = document.getElementById('window-opacity-slider');
            const winBlur = document.getElementById('window-blur-slider');
            if (winColor) {
                winColor.addEventListener('input', () => WindowTheme.update({ colorHex: winColor.value }));
                winOpacity.addEventListener('input', () => {
                    document.getElementById('window-opacity-val').textContent = winOpacity.value + '%';
                    WindowTheme.update({ opacity: parseInt(winOpacity.value) });
                });
                winBlur.addEventListener('input', () => {
                    document.getElementById('window-blur-val').textContent = winBlur.value + 'px';
                    WindowTheme.update({ blur: parseInt(winBlur.value) });
                });
            }

            const caGrid = document.getElementById('close-anim-grid');
            if (caGrid) {
                const caPrev = document.getElementById('close-anim-preview');
                caGrid.addEventListener('click', (e) => {
                    const b = e.target.closest('button[data-ca]'); if (!b) return;
                    const id = CloseAnim.set(b.dataset.ca);
                    caGrid.querySelectorAll('button[data-ca]').forEach(x => { x.style.outline = (x.dataset.ca === id) ? '2px solid #00D4FF' : ''; });
                    CloseAnim.preview(caPrev, id);
                });
                if (caPrev) caPrev.addEventListener('click', () => CloseAnim.preview(caPrev));
            }
        }

        let advancedActiveTab = 'effects';
        function renderAdvancedTab() {
            const subtabs = [
                ['effects', t('advsettings.tab_effects', 'Efektler')],
                ['system', t('advsettings.tab_system', 'Sistem')],
                ['device', '🔌 ' + tl('l.device_center.device')],
                ['notif', '🔔 ' + t('advsettings.tab_notif', 'Bildirimler')],
                ['pwa', '📲 ' + tl('l.settings.app_pwa')],
                ['offline', '📦 ' + t('advsettings.tab_offline', 'Çevrimdışı Paketler')],
                ['other', tl('l.settings.others')],
                ['about', t('advsettings.tab_about', 'Hakkında')]
            ];
            return `
                <h3>${IconSettings.render('wrench', {size:22})} ${t('settings.tab_advanced', 'Gelişmiş Ayarlar')}</h3>
                <p class="settings-tab-desc">${t('advsettings.advanced_desc', 'Görsel efektler, sistem ayrıntıları ve sürüm bilgisi.')}</p>

                <div class="st-seg" role="tablist">
                    ${subtabs.map(([id, label]) => `
                        <button type="button" role="tab" aria-selected="${advancedActiveTab === id}" class="st-seg-btn${advancedActiveTab === id ? ' on' : ''}" onclick="switchAdvancedSubtab('${id}')">${label}</button>
                    `).join('')}
                </div>

                <div id="advanced-subcontent">${renderAdvancedSubcontent()}</div>
            `;
        }

        function renderDiskSoundSection() {
            return `
                <div class="settings-section" id="disk-sound-section">
                    <h4>${IconSettings.render('monitor', {size:16})} ${t('disksound.section_h', 'Disk Erişim Sesi')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${t('disksound.section_desc', 'Dosya oluşturma/silme/taşıma gibi işlemlerde kısa bir disk erişim sesi çalar.')}</div>
                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;">
                        <input type="checkbox" id="disk-sound-checkbox" ${SoundFX.enabled ? 'checked' : ''} onchange="SoundFX.setEnabled(this.checked)">
                        ${t('disksound.toggle_label', 'Disk Erişim Sesini Etkinleştir')}
                    </label>
                </div>
            `;
        }

        function renderAdvancedSubcontent() {
            const base = _renderAdvancedSubcontentBase();
            const L5 = typeof Lite5 !== 'undefined' ? Lite5 : null;
            if (advancedActiveTab === 'offline') return '<div id="adv-offline-host"></div>';
            if (advancedActiveTab === 'other') {
                return renderDiskSoundSection() + (L5 ? L5.renderSound() + L5.renderMacro() + L5.renderXP() : '') + renderWeatherSettingsSection();
            }
            return base;
        }

        function _renderAdvancedSubcontentBase() {
            if (advancedActiveTab === 'device') return '<div id="adv-device-host" style="min-height:300px;"></div>';
            if (advancedActiveTab === 'notif') return (typeof NotifFx !== 'undefined') ? NotifFx.renderSettings() : '';
            if (advancedActiveTab === 'pwa') return renderPwaPanel();
            if (advancedActiveTab === 'effects') {
                const radiusVal = (WindowTheme.current || WindowTheme.DEFAULTS).radius ?? WindowTheme.DEFAULTS.radius;
                return `
                    <div class="settings-section">
                        <h4>${IconSettings.render('zap', {size:16})} ${t('advsettings.effects_h', 'Efektler')}</h4>
                        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;">
                            <span>${t('advsettings.wobbly_label', 'Wobbly Windows (Jöle Pencere)')}</span>
                            <input type="checkbox" ${wobblyEnabled ? 'checked' : ''} onchange="toggleWobbly(this.checked)">
                        </div>
                        ${renderWobbleControls()}
                    </div>

                    <div class="settings-section">
                        <h4>${IconSettings.render('box', {size:16})} ${t('advsettings.corners_h', 'Pencere Köşeleri')}</h4>
                        <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${t('advsettings.corners_desc', 'Pencere köşelerini sert/düz ile tam oval arasında % olarak ayarla.')}</div>

                        <div style="display:flex;gap:8px;margin-bottom:10px;">
                            <button onclick="setWindowRadiusPreset(0)" style="flex:1;padding:10px 8px;background:${radiusVal <= 5 ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${radiusVal <= 5 ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:4px;color:${radiusVal <= 5 ? '#00D4FF' : '#aaa'};cursor:pointer;font-size:12px;">▭ ${t('advsettings.corners_sharp', 'Sert / Düz')}</button>
                            <button onclick="setWindowRadiusPreset(100)" style="flex:1;padding:10px 8px;background:${radiusVal >= 95 ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${radiusVal >= 95 ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:16px;color:${radiusVal >= 95 ? '#00D4FF' : '#aaa'};cursor:pointer;font-size:12px;">⬭ ${t('advsettings.corners_oval', 'Oval')}</button>
                        </div>

                        <div class="appearance-row">
                            <label>◻️ ${t('advsettings.corners_pct', 'Ovallik')} <span id="window-radius-val">${radiusVal}%</span></label>
                            <input type="range" id="window-radius-slider" min="0" max="100" step="1" value="${radiusVal}">
                        </div>
                    </div>
                `;
            }
            if (advancedActiveTab === 'system') {
                const sessionRestoreEnabled = (typeof SessionRestore !== 'undefined') ? SessionRestore.isEnabled() : true;
                return `
                    <div class="settings-section">
                        <h4>${IconSettings.render('zap', {size:16})} ${t('advsettings.system_h', 'Sistem')}</h4>
                        <p style="color:#888;font-size:12px;">${t('advsettings.system_p', 'Sistem kaynakları ve yapılandırma.')}</p>
                        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:10px;">
                            <span>${t('advsettings.session_restore_label', '🔄 Oturum Geri Yükleme (kaldığın yerden devam et)')}</span>
                            <input type="checkbox" ${sessionRestoreEnabled ? 'checked' : ''} onchange="toggleSessionRestore(this.checked)">
                        </div>
                        <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:8px;" onclick="clearSavedSession()">🗑️ ${t('advsettings.session_restore_clear', 'Kaydedilmiş Oturumu Temizle')}</button>
                    </div>
                    <div class="settings-section">
                        <h4>${IconSettings.render('terminal', {size:16})} ${t('advsettings.devmode_h', 'Geliştirici Modu')}</h4>
                        <p style="color:#888;font-size:12px;">${t('advsettings.devmode_p', 'Geliştirici Merkezi ve gelişmiş teşhis araçlarını açar. Güvenlik kontrollerini ASLA devre dışı bırakmaz.')}</p>
                        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:10px;">
                            <span>${t('advsettings.devmode_label', '🧑‍💻 Geliştirici Modu')}</span>
                            <input type="checkbox" ${(typeof DevMode !== 'undefined' && DevMode.isEnabled()) ? 'checked' : ''} onchange="toggleDeveloperMode(this.checked)">
                        </div>
                        ${(typeof DevMode !== 'undefined' && DevMode.isEnabled()) ? `<button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:8px;" onclick="if(typeof openApp==='function') openApp('devcenter')">🧑‍💻 ${t('advsettings.open_devcenter', 'Geliştirici Merkezini Aç')}</button>` : ''}
                    </div>
                    ${renderStartupAppsSection()}
                `;
            }
            return `
                <div class="settings-section">
                    <h4>${IconSettings.render('info', {size:16})} ${t('advsettings.about_h', 'Hakkında')}</h4>
                    <p style="color:#888;font-size:12px;">BerkeOS ${Security.escapeHtml(localStorage.getItem('berkeos_edition') || 'Pro')} v${CONFIG.version} - ${CONFIG.codename}</p>
                </div>
                ${renderRealSystemInfoHtml()}
            `;
        }

        function _parseRealUA() {
            const ua = navigator.userAgent || '';
            let os = 'Bilinmiyor';
            if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11';
            else if (/Windows NT/.test(ua)) os = 'Windows';
            else if (/Mac OS X/.test(ua)) os = 'macOS';
            else if (/Android/.test(ua)) os = 'Android';
            else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
            else if (/CrOS/.test(ua)) os = 'ChromeOS';
            else if (/Linux/.test(ua)) os = 'Linux';

            let browser = 'Bilinmiyor';
            if (/Edg\//.test(ua)) browser = 'Microsoft Edge';
            else if (/OPR\//.test(ua)) browser = 'Opera';
            else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) browser = 'Google Chrome';
            else if (/Firefox\//.test(ua)) browser = 'Mozilla Firefox';
            else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';
            return { os, browser };
        }

        function renderRealSystemInfoHtml() {
            const { os, browser } = _parseRealUA();
            const cores = navigator.hardwareConcurrency || '?';
            const ramGB = navigator.deviceMemory ? t('settings.ram_approx', '{n} GB (yaklaşık)', {n: navigator.deviceMemory}) : t('advsettings.si_ram_unknown', 'Tarayıcı bildirmiyor');
            const gpu = (typeof detectRealGPU === 'function' ? detectRealGPU(50) : null) || t('advsettings.si_unknown', 'Tespit edilemedi');
            const res = `${screen.width}×${screen.height} @ ${window.devicePixelRatio || 1}x`;
            const lang = navigator.language || '-';
            let tz = '-';
            try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '-'; } catch (e) {}
            const online = navigator.onLine ? '🟢 ' + t('advsettings.si_online', 'Çevrimiçi') : '🔴 ' + t('advsettings.si_offline', 'Çevrimdışı');
            const conn = (navigator.connection && navigator.connection.effectiveType) ? navigator.connection.effectiveType.toUpperCase() : t('advsettings.si_unknown', 'Tespit edilemedi');

            const rows = [
                ['💻', t('advsettings.si_os', 'İşletim Sistemi'), os],
                ['🌐', t('advsettings.si_browser', 'Tarayıcı'), browser],
                ['⚙️', t('advsettings.si_cpu', 'İşlemci Çekirdeği'), String(cores)],
                ['🧠', t('advsettings.si_ram', 'Bellek (RAM)'), ramGB],
                ['🎮', t('advsettings.si_gpu', 'Ekran Kartı'), gpu],
                ['🖼️', t('advsettings.si_res', 'Ekran Çözünürlüğü'), res],
                ['🗣️', t('advsettings.si_lang', 'Dil'), lang],
                ['🕒', t('advsettings.si_tz', 'Saat Dilimi'), tz],
                ['📶', t('advsettings.si_conn', 'Bağlantı'), online + ' · ' + conn]
            ];

            return `
                <div class="settings-section" id="real-sysinfo-section">
                    <h4>${IconSettings.render('monitor', {size:16})} ${t('advsettings.real_sysinfo_h', 'Gerçek Sistem Bilgisi')}</h4>
                    <p style="color:#888;font-size:11.5px;margin-bottom:10px;">${t('advsettings.real_sysinfo_desc', 'Bu bölüm BerkeOS\'un kurgusal donanımı değil, tarayıcı üzerinden GERÇEKTEN okunan cihaz bilgilerini gösterir.')}</p>
                    <div class="real-sysinfo-grid">
                        ${rows.map(([icon, label, val]) => `
                            <div class="real-sysinfo-row">
                                <span>${icon} ${Security.escapeHtml(label)}</span>
                                <b>${Security.escapeHtml(val)}</b>
                            </div>
                        `).join('')}
                        <div class="real-sysinfo-row">
                            <span>💾 ${t('advsettings.si_storage', 'Tarayıcı Depolaması')}</span>
                            <b id="real-sysinfo-storage">${t('advsettings.si_calculating', 'Hesaplanıyor...')}</b>
                        </div>
                        <div class="real-sysinfo-row">
                            <span>⏱️ ${t('advsettings.si_uptime', 'BerkeOS Çalışma Süresi')}</span>
                            <b id="real-sysinfo-uptime">${getBerkeOSUptime()}</b>
                        </div>
                    </div>
                </div>
            `;
        }

        function wireAdvancedTab() {
            if (typeof NotifFx !== 'undefined') NotifFx.wireSettings();
            if (typeof Lite5 !== 'undefined') Lite5.wireSettings();
            const ofHost = document.getElementById('adv-offline-host');
            if (ofHost) { loadLazyScript('js/apps/offline-packs.js').then(() => { if (ofHost.isConnected) OfflinePacks.embed(ofHost); }).catch(() => { ofHost.textContent = 'Yüklenemedi.'; }); return; }
            const dvHost = document.getElementById('adv-device-host');
            if (dvHost) { loadLazyScript('js/apps/device-center.js').then(() => { if (dvHost.isConnected) DeviceCenter.embed(dvHost); }).catch(() => {}); return; }
            const radiusSlider = document.getElementById('window-radius-slider');
            if (radiusSlider) {
                radiusSlider.addEventListener('input', function() {
                    const val = parseInt(this.value, 10);
                    const label = document.getElementById('window-radius-val');
                    if (label) label.textContent = val + '%';
                    WindowTheme.update({ radius: val });
                });
            }

            const section = document.getElementById('real-sysinfo-section');
            if (!section) return;

            if (navigator.storage && navigator.storage.estimate) {
                navigator.storage.estimate().then(est => {
                    const el = document.getElementById('real-sysinfo-storage');
                    if (!el) return;
                    const usedMB = ((est.usage || 0) / 1048576).toFixed(1);
                    const quotaGB = est.quota ? (est.quota / 1073741824).toFixed(1) + ' GB' : '?';
                    el.textContent = `${usedMB} MB / ${quotaGB}`;
                }).catch(() => {
                    const el = document.getElementById('real-sysinfo-storage');
                    if (el) el.textContent = t('advsettings.si_unknown', 'Tespit edilemedi');
                });
            } else {
                const el = document.getElementById('real-sysinfo-storage');
                if (el) el.textContent = t('advsettings.si_unknown', 'Tespit edilemedi');
            }

            clearInterval(window._realSysInfoUptimeTimer);
            window._realSysInfoUptimeTimer = setInterval(() => {
                const el = document.getElementById('real-sysinfo-uptime');
                if (!el || !document.body.contains(el)) { clearInterval(window._realSysInfoUptimeTimer); return; }
                el.textContent = getBerkeOSUptime();
            }, 30000);
        }

        window.switchAdvancedSubtab = function(id) {
            advancedActiveTab = id;
            const content = document.getElementById('settings-content');
            if (content) { content.innerHTML = renderAdvancedTab(); wireAdvancedTab(); initSettingsAccordion(content); }
        };

        window.setWindowRadiusPreset = function(val) {
            WindowTheme.update({ radius: val });
            const content = document.getElementById('settings-content');
            if (content) { content.innerHTML = renderAdvancedTab(); wireAdvancedTab(); initSettingsAccordion(content); }
        };

        function renderWobbleControls() {
            const c = WobbleCfg.get(), lim = WobbleCfg.limits;
            const row = (id, label, unit, val, dflt) => `
                <div style="margin-top:12px;">
                    <div style="display:flex;justify-content:space-between;font-size:13px;color:#ccc;">
                        <span>${label}</span><span><b id="wb-${id}-v">${val}</b>${unit}</span>
                    </div>
                    <input type="range" id="wb-${id}" min="${lim[id][0]}" max="${lim[id][1]}" step="1" value="${val}" style="width:100%;" oninput="setWobbleOpt('${id}', this.value)">
                    <div style="font-size:11px;color:#777;">${t('wobbly.default_hint', 'Varsayılan: {v}', { v: dflt + unit })}</div>
                </div>`;
            const ease = (id, label) => `<option value="${id}" ${c.easing === id ? 'selected' : ''} style="color:#000;">${label}</option>`;
            return `
                <div id="wb-panel" style="margin-top:12px;padding:12px;background:rgba(255,255,255,0.03);border-radius:8px;${wobblyEnabled ? '' : 'opacity:0.5;'}">
                    <div style="font-size:12px;color:#888;">${t('wobbly.intro', 'Pencereyi sürüklerken ne kadar eğileceğini ve bırakınca nasıl toparlanacağını ayarla.')}</div>
                    ${row('strength', t('wobbly.strength', 'Güç (elastiklik)'), '', c.strength, WobbleCfg.defaults.strength)}
                    ${row('maxAngle', t('wobbly.max_angle', 'En fazla eğilme'), '°', c.maxAngle, WobbleCfg.defaults.maxAngle)}
                    ${row('duration', t('wobbly.duration', 'Toparlanma süresi'), ' ms', c.duration, WobbleCfg.defaults.duration)}
                    <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;color:#ccc;">
                        <span>${t('wobbly.easing', 'Toparlanma tarzı')}</span>
                        <select onchange="setWobbleOpt('easing', this.value)" style="padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;font-size:12.5px;outline:none;">
                            ${ease('bouncy', t('wobbly.ease_bouncy', 'Zıplamalı'))}${ease('smooth', t('wobbly.ease_smooth', 'Yumuşak'))}${ease('elastic', t('wobbly.ease_elastic', 'Çok elastik'))}
                        </select>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap;">
                        <div id="wb-demo" style="width:120px;height:56px;border-radius:10px;background:linear-gradient(135deg,#00d4ff,#7c3aed);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:600;">${t('wobbly.demo', 'Test')}</div>
                        <button class="btn-secondary" style="padding:7px 14px;font-size:12.5px;" onclick="testWobble()">▶ ${t('wobbly.test', 'Test et')}</button>
                        <button class="btn-secondary" style="padding:7px 14px;font-size:12.5px;" onclick="resetWobbleOpts()">↺ ${t('wobbly.reset', 'Varsayılana dön')}</button>
                    </div>
                </div>`;
        }
        window.setWobbleOpt = function(key, val) {
            const c = WobbleCfg.set({ [key]: key === 'easing' ? val : Number(val) });
            const el = document.getElementById('wb-' + key + '-v'); if (el) el.textContent = c[key];
            if (key === 'easing') testWobble();
        };
        window.testWobble = function() { WobbleCfg.preview(document.getElementById('wb-demo')); };
        window.resetWobbleOpts = function() { WobbleCfg.reset(); advancedActiveTab = 'effects'; const c = document.getElementById('settings-content'); if (c) { c.innerHTML = renderAdvancedTab(); wireAdvancedTab(); initSettingsAccordion(c); } };

        window.toggleWobbly = function(enabled) {
            wobblyEnabled = enabled;
            localStorage.setItem('berkeos_wobbly_enabled', enabled);
            const wp = document.getElementById('wb-panel'); if (wp) wp.style.opacity = enabled ? '' : '0.5';
            showNotification(t('advsettings.settings_title', '⚙️ Ayarlar'), t('advsettings.wobbly_toggled', null, {state: enabled ? t('advsettings.enabled', 'açıldı') : t('advsettings.disabled', 'kapatıldı')}), '⚙️', true);
        };

        window.checkForOSUpdates = async function() {
            const box = document.getElementById('update-check-result');
            if (!box) return;
            box.innerHTML = `<div class="update-checking">🔄 ${t('update.checking', 'Güncellemeler denetleniyor...')}</div>`;

            const update = await UpdateManager.check();
            const box2 = document.getElementById('update-check-result');
            if (!box2) return;

            if (!update) {
                box2.innerHTML = `<div class="update-uptodate">✅ ${t('update.uptodate', 'Sisteminiz güncel.')}</div>`;
                return;
            }

            box2.innerHTML = `
                <div class="update-available">
                    <div><b>${Security.escapeHtml(UpdateManager.locTitle(update.title))}</b></div>
                    <div class="update-meta">v${update.version} &middot; ${update.size}</div>
                    <div class="update-notes">${Security.escapeHtml(UpdateManager.locNotes(update.notes))}</div>
                    <button class="btn-primary" style="margin-top:8px;padding:8px 16px;font-size:12.5px;" onclick="installOSUpdate('${update.version}')">⬇️ ${t('update.download_install', 'İndir ve Kur')}</button>
                </div>
            `;
        };

        window.installOSUpdate = async function(version) {
            const box = document.getElementById('update-check-result');
            if (!box) return;
            const update = UpdateManager.ROADMAP.find(u => u.version === version);
            if (!update) return;

            box.innerHTML = `
                <div class="update-progress">
                    <div class="update-progress-label">⬇️ ${t('update.downloading', '{title} indiriliyor...', {title: UpdateManager.locTitle(update.title)})}</div>
                    <div class="update-progress-bar"><div class="update-progress-fill" id="update-progress-fill"></div></div>
                </div>
            `;

            try {
                await UpdateManager.install(version, (pct, phase) => {
                    const fill = document.getElementById('update-progress-fill');
                    const label = document.querySelector('#update-check-result .update-progress-label');
                    if (fill) fill.style.width = pct + '%';
                    if (label) {
                        label.textContent = (phase === 'download')
                            ? `⬇️ ${t('update.downloading', '{title} indiriliyor...', {title: UpdateManager.locTitle(update.title)})} (${pct}%)`
                            : `⚙️ ${t('update.installing', 'Yükleniyor...')} (${pct}%)`;
                    }
                });
            } catch (e) {
                box.innerHTML = `<div class="update-checking">❌ ${t('update.failed', 'Güncelleme başarısız oldu.')}</div>`;
                return;
            }

            const box2 = document.getElementById('update-check-result');
            if (!box2) return;
            box2.innerHTML = `
                <div class="update-restart-required">
                    <div>✅ ${t('update.ready_restart', 'Güncelleme (v{version}) kuruldu. Değişikliklerin etkili olması için yeniden başlatma gerekiyor.', {version: update.version})}</div>
                    <button class="btn-primary" style="margin-top:8px;padding:8px 16px;font-size:12.5px;" onclick="systemAction('reboot')">🔄 ${t('update.restart_now', 'Şimdi Yeniden Başlat')}</button>
                </div>
            `;
        };


        function renderRestorePointsSection() {
            const esc = Security.escapeHtml;
            return `
                <div class="settings-section" id="rp-section">
                    <h4>${IconSettings.render('undo', {size:16})} ${esc(t('rp.title', 'Sistem Geri Yükleme Noktaları'))}</h4>
                    <p style="color:#888;font-size:12px;">${esc(t('rp.desc', 'Dosya sisteminin tamamının anlık kopyası. Güncelleme ve disk temizliği öncesinde otomatik alınır; BerkeRE\'den de geri dönülebilir.'))}</p>
                    <div style="display:flex;gap:8px;margin:10px 0;">
                        <input id="rp-name" type="text" maxlength="60" class="rp-input" placeholder="${esc(t('rp.name_ph', 'Nokta adı (isteğe bağlı)'))}">
                        <button class="btn-primary" style="padding:8px 16px;font-size:12px;white-space:nowrap;" onclick="createRestorePointFromUI()">＋ ${esc(t('rp.create', 'Nokta oluştur'))}</button>
                    </div>
                    <div id="rp-list" class="rp-list"></div>

                    <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.08);">
                        <div style="font-weight:600;font-size:13px;margin-bottom:4px;">💾 ${esc(t('rp.transfer_title', 'Cihazlar Arası Taşıma'))}</div>
                        <p style="color:#888;font-size:12px;margin:0 0 10px;">${esc(t('rp.transfer_desc', 'Tüm dosya sistemini gerçek bir .json dosyası olarak indir; başka bir tarayıcıda/cihazda o dosyayı yükleyerek aynı duruma dön. Sunucu kullanılmaz — dosya tamamen senin elinde kalır.'))}</p>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="exportBackupToFile()">📤 ${esc(t('rp.export', 'Dosyaya Aktar (.json indir)'))}</button>
                            <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="document.getElementById('rp-import-input').click()">📥 ${esc(t('rp.import', 'Dosyadan İçe Aktar'))}</button>
                            <input type="file" id="rp-import-input" accept="application/json,.json" style="display:none;" onchange="importBackupFromFile(this.files[0]); this.value='';">
                        </div>
                    </div>
                </div>`;
        }

        function _rpFormatSize(bytes) {
            if (!bytes) return '';
            return bytes < 1048576 ? (bytes / 1024).toFixed(0) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB';
        }

        async function refreshRestorePointList() {
            const host = document.getElementById('rp-list');
            if (!host) return;
            const esc = Security.escapeHtml;
            const index = (await BackupManager.listIndex()).slice().reverse();
            if (!document.getElementById('rp-list')) return;
            if (!index.length) {
                host.innerHTML = `<div class="rp-empty">${esc(t('rp.empty', 'Henüz geri yükleme noktası yok.'))}</div>`;
                return;
            }
            const typeLabel = { auto: t('rp.type_auto', 'Otomatik'), manual: t('rp.type_manual', 'Manuel'), 'pre-action': t('rp.type_pre', 'Güvenlik') };
            host.innerHTML = index.map(e => {
                const type = typeLabel[e.type] ? e.type : 'auto';
                return `
                    <div class="rp-item">
                        <div class="rp-main">
                            <div class="rp-label">${esc(e.label)}</div>
                            <div class="rp-meta"><span class="rp-badge rp-${type}">${esc(typeLabel[type])}</span> ${esc(new Date(e.date).toLocaleString(getCurrentLocale()))} ${e.size ? '· ' + esc(_rpFormatSize(e.size)) : ''}</div>
                        </div>
                        <button class="btn-secondary rp-btn" data-rp-restore="${esc(e.id)}">${esc(t('rp.restore', 'Geri Yükle'))}</button>
                        <button class="btn-secondary rp-btn rp-del" data-rp-delete="${esc(e.id)}" title="${esc(t('rp.delete', 'Sil'))}">🗑</button>
                    </div>`;
            }).join('');
            host.querySelectorAll('[data-rp-restore]').forEach(b => b.onclick = () => restoreFromPoint(b.dataset.rpRestore));
            host.querySelectorAll('[data-rp-delete]').forEach(b => b.onclick = () => deleteRestorePoint(b.dataset.rpDelete));
        }

        async function createRestorePointFromUI() {
            const input = document.getElementById('rp-name');
            const name = (input && input.value.trim()) || t('rp.default_name', 'Geri Yükleme Noktası');
            await BackupManager.create(name, 'manual');
            if (input) input.value = '';
            showNotification(t('rp.title', 'Sistem Geri Yükleme Noktaları'), t('rp.created', 'Geri yükleme noktası oluşturuldu.'), '⏪', true);
            refreshRestorePointList();
        }

        async function restoreFromPoint(id) {
            const ok = await osDialog({
                icon: '⚠️',
                title: t('rp.confirm_title', 'Bu noktaya dönülsün mü?'),
                message: t('rp.confirm_body', 'Bu noktadan sonra yapılan dosya değişiklikleri kaybolur. İşlem öncesi mevcut durumun bir güvenlik noktası alınır, böylece geri dönebilirsin. Sistem yeniden başlatılacak.'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('rp.confirm_yes', 'Evet, geri yükle'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;
            showNotification(t('rp.title', 'Sistem Geri Yükleme Noktaları'), t('rp.restoring', 'Geri yükleniyor…'), '⏪', true);
            const done = await BackupManager.restore(id);
            if (done) setTimeout(() => location.reload(), 900);
            else showNotification(t('common.error', '❌ Hata'), t('recovery.backup_not_found', 'Yedek bulunamadı.'), '❌');
        }

        async function exportBackupToFile() {
            try {
                const result = await BackupManager.exportToFile();
                showNotification(t('rp.transfer_title', '💾 Cihazlar Arası Taşıma'), t('rp.export_done', 'İndirildi: {file}', { file: result.fileName }), '📤', true);
            } catch (e) {
                console.error('BerkeOS: dışa aktarma hatası', e);
                showNotification(t('common.error', '❌ Hata'), t('rp.export_failed', 'Dışa aktarma başarısız oldu.'), '❌');
            }
        }

        async function importBackupFromFile(file) {
            if (!file) return;
            const ok = await osDialog({
                icon: '📥',
                title: t('rp.import_confirm_title', 'Bu dosyadan içe aktarılsın mı?'),
                message: t('rp.import_confirm_body', 'Mevcut dosya sisteminin yerini bu dosyadaki içerik alacak. İşlem öncesi mevcut durumun bir güvenlik noktası alınır, böylece geri dönebilirsin. Sistem yeniden başlatılacak.'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('rp.import_confirm_yes', 'Evet, içe aktar'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;

            showNotification(t('rp.transfer_title', '💾 Cihazlar Arası Taşıma'), t('rp.importing', 'İçe aktarılıyor…'), '📥', true);
            try {
                const result = await BackupManager.importFromFile(file);
                if (result.ok) {
                    setTimeout(() => location.reload(), 900);
                } else {
                    const reasons = {
                        invalid_json: t('rp.import_err_invalid', 'Dosya okunamadı — geçerli bir BerkeOS yedeği değil.'),
                        not_a_backup: t('rp.import_err_not_backup', 'Bu dosya bir BerkeOS yedeği değil.'),
                        newer_format: t('rp.import_err_newer', 'Bu yedek, bu BerkeOS sürümünden daha yeni bir formatta oluşturulmuş.')
                    };
                    showNotification(t('common.error', '❌ Hata'), reasons[result.reason] || t('rp.import_failed', 'İçe aktarma başarısız oldu.'), '❌');
                }
            } catch (e) {
                console.error('BerkeOS: içe aktarma hatası', e);
                showNotification(t('common.error', '❌ Hata'), t('rp.import_failed', 'İçe aktarma başarısız oldu.'), '❌');
            }
        }

        async function deleteRestorePoint(id) {
            const ok = await osDialog({
                icon: '🗑️',
                title: t('rp.delete_title', 'Bu nokta silinsin mi?'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('rp.delete', 'Sil'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;
            await BackupManager.remove(id);
            refreshRestorePointList();
        }

        function renderStartupAppsSection() {
            if (typeof StartupApps === 'undefined' || typeof BerkeDW === 'undefined') return '';
            const locked = id => typeof ADVANCED_ONLY_APPS !== 'undefined' && ADVANCED_ONLY_APPS.includes(id) &&
                (typeof isAdvancedMode === 'function' && !isAdvancedMode());
            const rows = BerkeDW.apps.filter(a => a.installed).map(a => {
                const isLocked = locked(a.id);
                return `
                    <label style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:8px 10px;border-radius:8px;${isLocked ? 'opacity:0.45;' : 'cursor:pointer;'}">
                        <span>${(typeof AppIcons !== 'undefined' && AppIcons.has(a.id)) ? AppIcons.html(a.id, a.icon, 16) : Security.escapeHtml(a.icon)} ${Security.escapeHtml(a.name)}${isLocked ? ' 🔒' : ''}</span>
                        <input type="checkbox" ${StartupApps.isEnabled(a.id) ? 'checked' : ''} ${isLocked ? 'disabled' : ''} onchange="toggleStartupApp('${Security.escapeHtml(a.id)}', this.checked)">
                    </label>`;
            }).join('');
            return `
                <div class="settings-section">
                    <h4>${IconSettings.render('rocket', {size:16})} ${t('advsettings.startup_h', 'Başlangıç Programları')}</h4>
                    <p style="color:#888;font-size:12px;">${t('advsettings.startup_p', 'İşaretlenen uygulamalar BerkeOS her açıldığında kendiliğinden başlar.')}</p>
                    <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px;max-height:260px;overflow-y:auto;">${rows}</div>
                </div>`;
        }

        window.toggleStartupApp = function(appId, enabled) {
            if (typeof StartupApps === 'undefined') return;
            StartupApps.set(appId, enabled);
        };

        window.toggleSessionRestore = function(enabled) {
            if (typeof SessionRestore === 'undefined') return;
            SessionRestore.setEnabled(enabled);
            showNotification(t('advsettings.settings_title', '⚙️ Ayarlar'), t('advsettings.session_restore_toggled', null, {state: enabled ? t('advsettings.enabled', 'açıldı') : t('advsettings.disabled', 'kapatıldı')}), '⚙️', true);
        };

        window.clearSavedSession = function() {
            if (typeof SessionRestore === 'undefined') return;
            BerkeDB.delete(SessionRestore.DB_KEY);
            showNotification(t('advsettings.settings_title', '⚙️ Ayarlar'), t('advsettings.session_restore_cleared', 'Kaydedilmiş oturum silindi.'), '🗑️', true);
        };

        function saveImageApiKeys() {
            const inputs = document.querySelectorAll('.image-key-input');
            const keys = Array.from(inputs).map(i => i.value);
            const count = ImageApiKeyManager.saveAll(keys);
            showNotification(t('settings.saved_title', '✅ Kaydedildi'), count ? t('settings.image_keys_saved', null, {count}) : t('settings.keys_cleared_free', 'Anahtarlar temizlendi, ücretsiz uç nokta kullanılacak.'), '✅');
            switchSettingsTab('personalization');
        }

        async function ytsLoad() {
            const box = document.getElementById('yts-box');
            if (!box) return;
            try {
                if (typeof LazyLoader !== 'undefined') await LazyLoader.ensure('youtube');
                if (typeof CrGroq === 'undefined' || typeof YtCreator === 'undefined') throw new Error('studio missing');
                await CrGroq.init();
            } catch (e) {
                box.textContent = t('settings.yts_unavailable', 'Studio ayarları yüklenemedi.');
                return;
            }
            ytsPaint();
        }

        function ytsPaint(msg) {
            const box = document.getElementById('yts-box');
            if (!box || typeof CrGroq === 'undefined') return;
            const esc = (s) => Security.escapeHtml(String(s == null ? '' : s));
            const d = YtCreator.get(), ch = d.channel;
            const own = CrGroq.own(), shared = CrGroq.hasShared() && !own;
            const on = !!ch && ch.aiOn !== false;
            const row = 'display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:10px;';
            box.style.color = '#ccc';
            box.innerHTML = `
                ${ch ? `<div style="color:#888;font-size:11.5px;">${esc(t('settings.yts_channel', null, {name: ch.name, n: d.videos.length}))}</div>`
                     : `<div style="color:#ffb86b;font-size:11.5px;">${esc(t('settings.yts_nochannel', 'Henüz kanalın yok. YouTube uygulamasında “Kanalım” bölümünden oluşturabilirsin.'))}</div>`}
                ${ch ? `<div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
                    <span style="width:44px;height:44px;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:#222;font-size:22px;">${(typeof ytOwnAvatar === 'function') ? ytOwnAvatar(ch.name, 'yt-av-fill') : ''}</span>
                    <span style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button onclick="ytsAvatarPick()" class="btn-secondary" style="padding:6px 12px;font-size:12px;">${IconSettings.render('image', {size:14})} ${esc(t('settings.yts_av_pick', 'Kanal resmi yükle'))}</button>
                        ${(typeof ytChannelAvatar === 'function' && ytChannelAvatar()) ? `<button onclick="ytsAvatarReset()" class="btn-secondary" style="padding:6px 12px;font-size:12px;">${IconSettings.render('refresh', {size:14})} ${esc(t('settings.yts_av_reset', 'Hesap resmine dön'))}</button>` : ''}
                    </span></div>
                    <div style="color:#888;font-size:11.5px;margin-top:4px;">${esc(t('settings.yts_av_desc', 'Yalnızca kanalında görünür; BerkeOS hesap resmini değiştirmez.'))}</div>` : ''}
                <label style="${row}${ch ? '' : 'opacity:.5;'}"><input type="checkbox" ${on ? 'checked' : ''} ${ch ? '' : 'disabled'} onchange="ytsToggleAi(this.checked)"> ${esc(t('settings.yts_ai', 'Yapay zekâ (Groq) yorumları'))}</label>
                <div style="color:#888;font-size:11.5px;margin:4px 0 0 24px;">${esc(t('settings.yts_ai_desc', 'Açıkken videolarına gelen yorumları Groq yazar; kapalıyken hazır şablonlar kullanılır.'))}</div>
                <div style="color:#888;font-size:11.5px;margin-top:10px;">${esc(CrGroq.statusText())}</div>
                <div class="key-pool-row" style="margin-top:8px;">
                    <span class="key-pool-num">${IconSettings.render('key', {size:14})}</span>
                    <input type="password" id="yts-key" autocomplete="off" placeholder="gsk_…" value="${esc(own)}">
                </div>
                ${shared ? `<div style="color:#888;font-size:11.5px;margin-top:4px;">${esc(t('settings.yts_shared', 'BerkeAI’de kayıtlı Groq anahtarı kullanılıyor; buraya ayrı bir anahtar girersen o geçerli olur.'))}</div>` : ''}
                <div class="btn-group" style="margin-top:8px;">
                    <button onclick="ytsSaveKey()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;">${IconSettings.render('save', {size:14})} ${esc(t('settings.yts_key_save', 'Kaydet ve dene'))}</button>
                    <button onclick="ytsClearKey()" class="btn-clear">${IconSettings.render('trash', {size:14})} ${esc(t('settings.yts_key_clear', 'Anahtarı sil'))}</button>
                </div>
                <div id="yts-msg" style="margin-top:6px;font-size:11.5px;color:#888;">${msg ? esc(msg) : ''}</div>
                ${ch ? `<div style="margin-top:16px;padding:12px;border:1px solid rgba(255,90,90,0.25);border-radius:10px;">
                    <div style="font-size:12.5px;color:#ff9a9a;font-weight:600;">${IconSettings.render('alert', {size:14})} ${esc(t('settings.yts_danger', 'Tehlikeli bölge'))}</div>
                    <div style="color:#888;font-size:11.5px;margin:6px 0 8px;">${esc(t('settings.yts_reset_desc', 'Kanalı, tüm videoları ve istatistikleri siler. BerkeCoin bakiyen etkilenmez.'))}</div>
                    <button onclick="ytsResetChannel()" class="btn-secondary" style="padding:7px 14px;font-size:12px;">${IconSettings.render('refresh', {size:14})} ${esc(t('settings.yts_reset', 'Kanalı sıfırla'))}</button>
                </div>` : ''}`;
        }

        function ytsMsg(text, color) {
            const el = document.getElementById('yts-msg');
            if (el) { el.textContent = text; el.style.color = color || '#888'; }
        }

        async function ytsAvatarPick() {
            try {
                const url = await AvatarUtil.pick(code => showNotification('📷', AvatarUtil.errorText(code), '⚠️'));
                if (!url) return;
                localStorage.setItem(ytChannelAvatarKey(), url);
            } catch (e) { showNotification('📷', t('settings.yts_av_fail', 'Kaydedilemedi (depolama dolu olabilir)'), '⚠️'); return; }
            ytsPaint();
        }
        function ytsAvatarReset() { try { localStorage.removeItem(ytChannelAvatarKey()); } catch (e) {} ytsPaint(); }
        window.ytsAvatarPick = ytsAvatarPick; window.ytsAvatarReset = ytsAvatarReset;
        function ytsToggleAi(on) {
            const ch = YtCreator.get().channel; if (!ch) return;
            ch.aiOn = !!on; YtCreator.save();
            if (on) { CrGroq.nextTry = 0; }
            ytsPaint();
        }

        async function ytsSaveKey() {
            const inp = document.getElementById('yts-key'); if (!inp) return;
            const key = inp.value.trim();
            if (!key) { ytsMsg(t('settings.yts_key_empty', 'Anahtar boş. Silmek için “Anahtarı sil”e bas.'), '#ff9a9a'); return; }
            ytsMsg(t('settings.yts_key_testing', 'Anahtar deneniyor…'), '#00D4FF');
            const res = await CrGroq.test(key);
            if (!document.getElementById('yts-box')) return;
            if (res === 'badkey') { ytsMsg(t('settings.yts_key_bad', 'Groq anahtarı geçersiz görünüyor (401/403). Kaydedilmedi.'), '#ff9a9a'); return; }
            await CrGroq.save(key);
            CrGroq.nextTry = 0;
            const v = YtCreator.get().videos.find(x => x.vis !== 'private');
            if (v) { try { YtCreator.refill(v); } catch (e) {} }
            ytsPaint(res === 'ok' ? t('settings.yts_key_ok', 'Anahtar çalışıyor ✔') : t('settings.yts_key_unverified', 'Kaydedildi ama doğrulanamadı (ağ/sunucu). Yorum üretilirken tekrar denenecek.'));
            ytsMsg(res === 'ok' ? t('settings.yts_key_ok', 'Anahtar çalışıyor ✔') : t('settings.yts_key_unverified', 'Kaydedildi ama doğrulanamadı (ağ/sunucu). Yorum üretilirken tekrar denenecek.'), res === 'ok' ? '#00FF88' : '#ffb86b');
        }

        async function ytsClearKey() {
            await CrGroq.save('');
            ytsPaint(t('settings.yts_key_cleared', 'Anahtar silindi.'));
            ytsMsg(t('settings.yts_key_cleared', 'Anahtar silindi.'), '#888');
        }

        async function ytsResetChannel() {
            const ok = await osDialog({
                icon: '⚠️', title: t('settings.yts_reset', 'Kanalı sıfırla'),
                message: t('settings.yts_reset_confirm', 'Kanal ve tüm videoların silinsin mi? Geri alınamaz.'),
                buttons: [{ label: t('common.cancel', 'İptal'), value: false }, { label: t('settings.yts_reset', 'Kanalı sıfırla'), value: true, variant: 'danger' }],
                cancelValue: false
            });
            if (!ok) return;
            const d = YtCreator.get();
            d.channel = null; d.videos = []; d.campaigns = []; d.offers = []; d.deals = []; d.lastTick = 0;
            YtCreator.save();
            try { if (typeof YoutubeApp !== 'undefined' && YoutubeApp.root && YoutubeApp.root.isConnected) YoutubeApp.go('mychannel', {}, true); } catch (e) {}
            ytsPaint(t('settings.yts_reset_done', 'Kanal sıfırlandı.'));
            ytsMsg(t('settings.yts_reset_done', 'Kanal sıfırlandı.'), '#00FF88');
        }

        function saveYoutubeApiKey() {
            const input = document.getElementById('youtube-key-input');
            if (!input) return;
            const ok = YoutubeApiKeyManager.save(input.value);
            showNotification(t('settings.saved_title', '✅ Kaydedildi'), ok ? t('settings.yt_key_saved_msg', 'YouTube API anahtarı kaydedildi.') : t('settings.key_cleared', 'Anahtar temizlendi.'), '✅');
            switchSettingsTab('ai');
        }

        function stAstStatusText(st) {
            const map = {
                listening: ['🟢', t('settings.ast_st_listening', 'Dinliyor — "BerkeAI" de')],
                paused: ['⏸️', t('settings.ast_st_paused', 'Duraklatıldı (başka bir mikrofon kullanımı, kilit ekranı veya arka plan sekmesi)')],
                blocked: ['🔒', t('settings.ast_st_blocked', 'Mikrofon izni yok — Gizlilik ve Güvenlik bölümünden izin ver')],
                error: ['⚠️', t('settings.ast_st_error', 'Konuşma tanıma servisine ulaşılamadı')],
                unsupported: ['🚫', t('settings.ast_st_unsupported', 'Bu tarayıcı konuşma tanımayı desteklemiyor (Chrome veya Edge kullan)')],
                nokey: ['🔒', t('settings.ast_st_nokey', 'Kilitli — önce Yapay Zeka bölümüne Groq API anahtarı ekle')],
                off: ['⚪', t('settings.ast_st_off', 'Kapalı')]
            };
            const m = map[st] || map.off;
            return m[0] + ' ' + m[1];
        }
        function renderAssistantSection() {
            if (!window.BerkeAssistant) return '';
            const c = BerkeAssistant.getCfg();
            const chk = (v) => v ? 'checked' : '';
            const row = (id, title, desc, on, key) => `
                <label class="st-ast-row">
                    <span class="st-ast-txt"><b>${title}</b><small>${desc}</small></span>
                    <input type="checkbox" id="${id}" ${chk(on)} onchange="stAssistantSet('${key}', this.checked)">
                </label>`;
            if (!window.__stAstSub) {
                window.__stAstSub = BerkeAssistant.onStatus((st) => {
                    const el = document.getElementById('st-ast-status');
                    if (el) el.textContent = stAstStatusText(st);
                    const cb = document.getElementById('st-ast-wake');
                    if (cb) cb.checked = BerkeAssistant.getCfg().wake;
                });
            }
            return `
                <div class="settings-section">
                    <h4>${IconSettings.render('mic', {size:16}) || '🎤'} ${t('settings.ast_title', 'BerkeAI Asistan (sesli)')}</h4>
                    <div class="st-ast">
                        <div class="st-ast-intro">${t('settings.ast_desc', '"BerkeAI" deyince ekranın altından Siri gibi bir panel çıkar; konuşursun, cevap yazıyla gelir ve sesli okunur. "Not defterini aç" gibi komutlar doğrudan çalışır.')}</div>
                        <label class="st-ast-row">
                            <span class="st-ast-txt"><b>${t('settings.ast_skin', 'Asistan görünümü')}</b><small>${t('settings.ast_skin_d', 'Panelin nasıl görüneceğini seç. Açık paneli anında değiştirir.')}</small></span>
                            <select id="st-ast-skin" onchange="stAssistantSet('skin', this.value)">
                                ${[['classic', t('settings.ast_skin_classic', 'Klasik kart')], ['siri', t('settings.ast_skin_siri', 'Siri (ortada büyük küre)')], ['spotlight', t('settings.ast_skin_spotlight', 'Spotlight (üstte arama çubuğu)')], ['wave', t('settings.ast_skin_wave', 'Dalga (hareketli çizgiler)')], ['bubble', t('settings.ast_skin_bubble', 'Baloncuk (sağ altta)')]].map(o => `<option value="${o[0]}" ${c.skin === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
                            </select>
                        </label>
                        ${row('st-ast-wake', t('settings.ast_wake', '"BerkeAI" uyandırma kelimesi'), t('settings.ast_wake_d', 'Sürekli mikrofon dinler; ses tarayıcının konuşma tanıma servisine (Chrome/Edge: Google) gönderilir. Yalnızca sen açarsan çalışır, kilit ekranında durur.'), c.wake, 'wake')}
                        <div class="st-ast-status" id="st-ast-status">${stAstStatusText(BerkeAssistant.wakeStatus())}</div>
                        ${row('st-ast-hotkey', t('settings.ast_hotkey', 'Klavye kısayolu: Alt + A'), t('settings.ast_hotkey_d', 'Paneli açar / kapatır. Görev çubuğundaki mikrofon simgesi de aynı paneli açar.'), c.hotkey, 'hotkey')}
                        ${row('st-ast-offline', t('settings.ast_offline', 'Çevrimdışı hazır cevaplar'), t('settings.ast_offline_d', 'İnternet yokken (veya bu açıkken) yalnızca Türkçe ve İngilizce çalışır: uygulama açma, saat, tarih ve kısa hazır cevaplar. Ses tanıma cihazda yapılır; tarayıcı desteklemiyorsa yazarak kullan.'), c.offline, 'offline')}
                        ${row('st-ast-speak', t('settings.ast_speak', 'Cevabı sesli oku'), t('settings.ast_speak_d', 'Kapalıyken cevap yalnızca yazıyla gösterilir.'), c.speak, 'speak')}
                        <div class="st-ast-slider">
                            <label for="st-ast-sil"><span>${t('settings.ast_silence', 'Sessizlik süresi (gönderme)')}</span> <b id="st-ast-sil-val">${Number(c.silence).toFixed(1)} sn</b></label>
                            <input type="range" id="st-ast-sil" min="0.8" max="4" step="0.2" value="${c.silence}" oninput="document.getElementById('st-ast-sil-val').textContent = Number(this.value).toFixed(1) + ' sn'; stAssistantSet('silence', this.value)">
                        </div>
                        <button type="button" class="btn-secondary" onclick="BerkeAssistant.open()">${t('settings.ast_try', 'Şimdi dene')}</button>
                    </div>
                </div>`;
        }
        async function stAssistantSet(key, val) {
            if (!window.BerkeAssistant) return;
            const ok = await BerkeAssistant.setCfg(key, val);
            if (key === 'wake') {
                const cb = document.getElementById('st-ast-wake'); if (cb) cb.checked = BerkeAssistant.getCfg().wake;
                const el = document.getElementById('st-ast-status'); if (el) el.textContent = stAstStatusText(BerkeAssistant.wakeStatus());
                if (!ok && val) { try { showNotification('🎤 BerkeAI', t('settings.ast_wake_fail', 'Uyandırma kelimesi açılamadı (Groq API anahtarı, mikrofon izni veya tarayıcı desteği yok).'), '🎤'); } catch (e) {} }
            }
        }

        function renderAiTab() {
            const mode = BerkeAI.activeMode || 'ai';
            const provider = BerkeAI.provider || 'groq';
            if (provider === 'openrouter') BerkeAI.loadOpenRouterModels();
            BerkeAI.loadScannedModels(provider);
            BerkeAI.loadDynamicModels(provider);
            const providerConf = BerkeAI.providers[provider];
            const keys = ApiKeyManager.getAll(provider);
            const ytKey = YoutubeApiKeyManager.get();
            let savedModel = localStorage.getItem(BerkeAI.modelStorageKey(mode, provider));
            if (!savedModel && mode === 'ai' && provider === 'groq') savedModel = localStorage.getItem('berkeos_model');
            if (!savedModel || !providerConf.models.some(m => m.id === savedModel)) savedModel = providerConf.defaultModel;
            const savedTemp = parseFloat(localStorage.getItem('berkeos_temperature')) || 0.7;
            const savedMaxTokens = parseInt(localStorage.getItem('berkeos_max_tokens')) || 2048;
            const savedMaxHistory = parseInt(localStorage.getItem('berkeos_max_history')) || 20;
            const status = ApiKeyManager.getStatus(provider);

            return `
                <h3>${IconSettings.render('bot', {size:22})} ${t('settings.tab_ai', 'Yapay Zeka')}</h3>
                <p class="settings-tab-desc">${t('settings.ai_desc', 'BerkeAI (Groq / Gemini / OpenRouter / NVIDIA / Hugging Face) API anahtarları, model ve sesli asistan ayarları.')}</p>

                ${renderAssistantSection()}

                ${(() => { try { return (window.BerkeAIPhotoSearch && BerkeAIPhotoSearch.renderSettings()) || ''; } catch (e) { console.error(e); return ''; } })()}

                ${(() => { try { return (window.LocalImage && LocalImage.UI && LocalImage.UI.renderSettings()) || ''; } catch (e) { console.error(e); return ''; } })()}

                <div class="settings-section">
                    <h4>${IconSettings.render('puzzle', {size:16})} ${t('settings.mode_title', 'İş / Mod')}</h4>
                    <div style="color:#888;font-size:11.5px;margin:4px 0 10px;">${t('settings.mode_desc', 'BerkeAI, Berke CLI ve Berke Agent birbirinden bağımsız sağlayıcı+model tercihi kullanır. Burada seçtiğin mod için aşağıdaki sağlayıcı/model ayarları geçerli olur.')}</div>
                    <div style="display:flex;gap:8px;">
                        ${Object.keys(BerkeAI.modes).map(m => `
                        <button onclick="switchAiMode('${m}')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${mode === m ? 'background:rgba(0,255,136,0.15);border:1px solid #00FF88;color:#00FF88;' : ''}">${BerkeAI.modes[m].icon} ${BerkeAI.modes[m].label}</button>
                        `).join('')}
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('bot', {size:16})} ${t('settings.provider_title', 'AI Sağlayıcı')}</h4>
                    <div style="color:#888;font-size:11.5px;margin:4px 0 10px;">${t('settings.provider_desc', "Groq, Gemini, OpenRouter, NVIDIA NIM veya Hugging Face'ten birini seç; BerkeAI seçtiğin sağlayıcıyı kullanır. Hepsinin kendi ayrı API anahtar havuzu vardır (Groq ve OpenRouter'da 5'e kadar anahtar, otomatik rotasyon).")}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button onclick="switchAiProvider('groq')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'groq' ? 'background:rgba(0,255,136,0.15);border:1px solid #00FF88;color:#00FF88;' : ''}">⚡ Groq</button>
                        <button onclick="switchAiProvider('gemini')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'gemini' ? 'background:rgba(66,133,244,0.15);border:1px solid #4285F4;color:#4285F4;' : ''}">✨ Gemini</button>
                        <button onclick="switchAiProvider('openrouter')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'openrouter' ? 'background:rgba(167,139,250,0.15);border:1px solid #A78BFA;color:#A78BFA;' : ''}">🌐 OpenRouter</button>
                        <button onclick="switchAiProvider('nvidia')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'nvidia' ? 'background:rgba(118,185,0,0.15);border:1px solid #76B900;color:#76B900;' : ''}">🟩 NVIDIA NIM</button>
                        <button onclick="switchAiProvider('huggingface')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'huggingface' ? 'background:rgba(255,210,30,0.15);border:1px solid #FFD21E;color:#FFD21E;' : ''}">🤗 Hugging Face</button>
                        <button onclick="switchAiProvider('pollinations')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'pollinations' ? 'background:rgba(255,120,200,0.15);border:1px solid #FF78C8;color:#FF78C8;' : ''}">🌸 Pollinations</button>
                        <button onclick="switchAiProvider('local')" class="btn-secondary" style="flex:1;padding:10px;font-size:13px;border-radius:10px;${provider === 'local' ? 'background:rgba(0,212,255,0.15);border:1px solid #00D4FF;color:#00D4FF;' : ''}">🧩 ${t('llm.title_short', 'Yerel (BYOM)')}</button>
                    </div>
                </div>
                ${provider === 'local' ? `<div class="settings-section"><div style="color:#aaa;font-size:12.5px;">${t('llm.settings_note')}</div></div>` : ''}

                <div class="settings-section" ${provider === 'local' ? 'style="display:none"' : ''}>
                    <h4>${IconSettings.render('key', {size:16})} ${t('settings.api_keys', 'API Anahtarları')} · ${providerConf.label} <span class="status-badge" id="api-status-badge"></span></h4>
                    <div style="color:#888;font-size:11.5px;margin:8px 0;">${provider === 'groq'
                        ? t('settings.groq_keys_desc', 'Groq API anahtarların. Birden fazla ekleyebilirsin (en fazla 5) — biri rate-limit\'e (429) takılınca otomatik olarak sıradakine geçilir, tek tek uğraşmana gerek kalmaz.')
                        : provider === 'openrouter'
                            ? t('settings.openrouter_keys_desc', 'OpenRouter API anahtarların (sk-or-v1-...). Birden fazla ekleyebilirsin (en fazla 5) — biri rate-limit\'e (429) takılınca otomatik olarak sıradakine geçilir. Anahtarı kaydettikten sonra aşağıdan "Modelleri Tara"ya bas.')
                            : provider === 'nvidia'
                                ? t('settings.nvidia_keys_desc', 'NVIDIA Build (NIM) API anahtarların (nvapi-...). build.nvidia.com üzerinden ücretsiz alınır; en fazla 5 anahtar. Kaydettikten sonra aşağıdan "Modelleri Yenile"ye bas.')
                                : provider === 'huggingface'
                                    ? t('settings.hf_keys_desc', 'Hugging Face erişim anahtarların (hf_...). "Inference Providers" iznine sahip bir token olmalı; en fazla 5 anahtar. Kaydettikten sonra aşağıdan "Modelleri Yenile"ye bas.')
                                    : provider === 'pollinations'
                                        ? t('settings.pollinations_keys_desc', 'Pollinations API anahtarların (sk_... / pk_...). enter.pollinations.ai/keys adresinden alınır; üretimler Pollen kredinden düşer (kredi bitince 402 hatası gelir). En fazla 5 anahtar. Kaydettikten sonra aşağıdan "Modelleri Yenile"ye bas: metin ve 🖼️ görsel modeller listelenir. Görsel model seçip sohbette bir şey yazınca görseli üretip sohbete koyar.')
                                        : t('settings.gemini_key_desc', 'Gemini API anahtarın (tek anahtar).')}</div>
                    <div id="${provider}-key-pool-rows">${provider === 'gemini'
                        ? `<div class="key-pool-row"><span class="key-pool-num">🔑</span><input type="password" class="gemini-key-input" placeholder="${t('settings.gemini_key_placeholder', 'Gemini API anahtarı')}" value="${Security.escapeHtml(keys[0] || '')}"></div>`
                        : renderKeyPoolRows(keys, provider)}</div>
                    <button onclick="saveProviderApiKeys('${provider}')" class="btn-primary" style="padding:8px 16px;font-size:12.5px;margin-top:8px;">💾 ${t('settings.save_keys_btn', 'Anahtarları Kaydet')}</button>
                    <div class="api-status" id="api-key-status" style="margin-top:8px;">${status.message}</div>

                    <div style="margin-top:16px;">
                        <label style="color:#888;font-size:13px;display:block;margin-bottom:4px;">🤖 ${t('settings.model', 'Model')} (${providerConf.label})</label>
                        <select id="api-model-select" style="width:100%;padding:10px 14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:10px;color:#fff;font-size:14px;outline:none;">
                            ${providerConf.models.map(m => `<option value="${Security.escapeHtml(m.id)}" ${savedModel === m.id ? 'selected' : ''}>${Security.escapeHtml(m.label)}${m.vision ? ' 👁️' : ''}</option>`).join('')}
                        </select>
                        ${providerConf.dynamic ? `
                        <div style="margin-top:10px;padding:10px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:10px;">
                            <button onclick="refreshDynModels('${provider}')" class="btn-primary" style="padding:8px 14px;font-size:12.5px;">🔄 ${t('settings.dyn_refresh_btn', 'Modelleri Yenile')}</button>
                            <div id="dyn-refresh-status" style="margin-top:8px;font-size:11.5px;color:#888;">${dynModelsSummary(provider)}</div>
                        </div>` : ''}
                        ${provider === 'openrouter' ? `
                        <div style="margin-top:10px;padding:10px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:10px;">
                            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                                <button id="or-scan-btn" onclick="runOpenRouterScan()" class="btn-primary" style="padding:8px 14px;font-size:12.5px;">🔎 ${t('settings.or_scan_btn', 'Modelleri Tara')}</button>
                                <label style="display:flex;align-items:center;gap:6px;color:#ccc;font-size:12px;cursor:pointer;">
                                    <input type="checkbox" id="or-scan-live" checked>
                                    ${t('settings.or_scan_live', 'Çalışıp çalışmadığını canlı test et (ücretsiz kotadan harcar)')}
                                </label>
                            </div>
                            <div id="or-scan-status" style="margin-top:8px;font-size:11.5px;color:#888;">${orScanSummaryHtml()}</div>
                        </div>` : ''}
                        ${(provider === 'groq' || provider === 'gemini') ? `
                        <div style="margin-top:10px;padding:10px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:10px;">
                            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                                <button id="scan-btn" onclick="runProviderScan('${provider}')" class="btn-primary" style="padding:8px 14px;font-size:12.5px;">🔎 ${t('settings.or_scan_btn', 'Modelleri Tara')}</button>
                                <label style="display:flex;align-items:center;gap:6px;color:#ccc;font-size:12px;cursor:pointer;">
                                    <input type="checkbox" id="scan-live" checked>
                                    ${t('settings.or_scan_live', 'Çalışıp çalışmadığını canlı test et (ücretsiz kotadan harcar)')}
                                </label>
                            </div>
                            <div id="scan-status" style="margin-top:8px;font-size:11.5px;color:#888;">${providerScanSummaryHtml(provider)}</div>
                        </div>` : ''}
                    </div>

                    <div class="param-group">
                        <div>
                            <label>🌡️ ${t('settings.temperature_label', 'Sıcaklık (0-2)')}</label>
                            <input type="range" id="api-temperature" min="0" max="2" step="0.1" value="${savedTemp}"
                                   oninput="document.getElementById('temp-value').textContent = this.value">
                            <div style="display:flex;justify-content:space-between;font-size:11px;color:#666;">
                                <span>${t('settings.temp_precise', 'Kesin')}</span>
                                <span id="temp-value">${savedTemp}</span>
                                <span>${t('settings.creative', 'Yaratıcı')}</span>
                            </div>
                        </div>
                        <div>
                            <label>📏 Max Token</label>
                            <select id="api-max-tokens" style="width:100%;padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:13px;outline:none;">
                                <option value="1024" ${savedMaxTokens === 1024 ? 'selected' : ''}>${t('settings.tokens_short', '1024 (Kısa)')}</option>
                                <option value="2048" ${savedMaxTokens === 2048 ? 'selected' : ''}>${t('settings.tokens_medium', '2048 (Orta)')}</option>
                                <option value="4096" ${savedMaxTokens === 4096 ? 'selected' : ''}>${t('settings.tokens_medlong', '4096 (Uzun)')}</option>
                                <option value="8192" ${savedMaxTokens === 8192 ? 'selected' : ''}>${t('settings.tokens_long', '8192 (Çok Uzun)')}</option>
                            </select>
                        </div>
                    </div>

                    <div class="param-group">
                        <div>
                            <label>💬 ${t('settings.history_label', 'Konuşma Geçmişi Limiti (mesaj)')}</label>
                            <input type="range" id="api-max-history" min="4" max="50" step="2" value="${savedMaxHistory}"
                                   oninput="document.getElementById('history-value').textContent = this.value">
                            <div style="display:flex;justify-content:space-between;font-size:11px;color:#666;">
                                <span>${t('settings.history_low', 'Az token')}</span>
                                <span id="history-value">${savedMaxHistory}</span>
                                <span>${t('settings.history_high', 'Uzun hafıza')}</span>
                            </div>
                        </div>
                    </div>

                    <div class="btn-group">
                        <button class="btn-test" onclick="testApiKey()">🔍 ${t('settings.test', 'Test Et')}</button>
                        <button class="btn-clear" onclick="clearApiKey()">🗑️ ${t('settings.clear_all', 'Tümünü Temizle')}</button>
                        <button class="btn-chat-clear" onclick="clearAIConversation()">🧹 ${t('settings.clear_chat', 'Konuşmayı Temizle')}</button>
                        <button class="btn-secondary" onclick="exportAIConversation()">💾 ${t('settings.export_chat', 'Sohbeti Dışa Aktar')}</button>
                    </div>

                    <div style="margin-top:12px;">
                        <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:12.5px;cursor:pointer;">
                            <input type="checkbox" id="ai-fallback-toggle" ${BerkeAI.autoFallback ? 'checked' : ''} onchange="localStorage.setItem('berkeos_ai_fallback', this.checked); BerkeAI.autoFallback = this.checked;">
                            🔀 ${t('settings.fallback_toggle', 'Aktif sağlayıcının anahtarları tükenirse diğerine otomatik geç (Groq → Gemini → OpenRouter → NVIDIA → Hugging Face)')}
                        </label>
                    </div>

                    <div class="token-usage">
                        <div class="row">
                            <span class="label">📊 ${t('settings.token_usage', 'Token Kullanımı')} (Toplam)</span>
                            <span class="value" id="api-token-usage">${BerkeAI.totalTokensUsed} tokens</span>
                        </div>
                        <div class="row" style="margin-top:4px;">
                            <span class="label">💰 ${t('settings.estimated_cost', 'Tahmini Maliyet')} (Toplam)</span>
                            <span class="cost" id="api-cost">$${BerkeAI.totalCost.toFixed(4)}</span>
                        </div>
                        <div class="row" style="margin-top:8px;border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;">
                            <span class="label">📊 ${providerConf.label} tokens</span>
                            <span class="value" id="api-token-usage-provider">${(BerkeAI.tokensByProvider && BerkeAI.tokensByProvider[provider]) || 0} tokens</span>
                        </div>
                        <div class="row" style="margin-top:4px;">
                            <span class="label">💰 ${providerConf.label} maliyet</span>
                            <span class="cost" id="api-cost-provider">$${((BerkeAI.costByProvider && BerkeAI.costByProvider[provider]) || 0).toFixed(4)}</span>
                        </div>
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('tv', {size:16})} ${t('settings.yt_section_title', 'YouTube')}</h4>
                    <div style="color:#888;font-size:11.5px;margin:8px 0;">
                        ${t('settings.yt_desc', 'YouTube uygulamasında arama yapabilmek için bir YouTube Data API v3 anahtarı gerekir.')}
                    </div>
                    <div class="key-pool-row">
                        <span class="key-pool-num">🔑</span>
                        <input type="password" id="youtube-key-input" placeholder="${t('settings.yt_key_placeholder', 'YouTube Data API v3 anahtarı')}" value="${Security.escapeHtml(ytKey)}">
                    </div>
                    <div class="btn-group" style="margin-top:8px;">
                        <button onclick="saveYoutubeApiKey()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;">💾 ${t('common.save', 'Kaydet')}</button>
                        <button class="btn-test" onclick="YoutubeApiKeyManager.test()">🔍 ${t('settings.test', 'Test Et')}</button>
                        <button class="btn-clear" onclick="YoutubeApiKeyManager.clear(); switchSettingsTab('ai');">🗑️ ${t('settings.clear_all', 'Tümünü Temizle')}</button>
                    </div>
                    <div style="margin-top:6px;color:${ytKey ? '#00FF88' : '#888'};font-size:11.5px;">${ytKey ? t('settings.yt_key_saved', '✅ Anahtar kayıtlı.') : t('settings.yt_key_missing', '⚠️ Anahtar yok — YouTube uygulamasında arama çalışmaz.')}</div>
                    <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.07);">
                        <div style="font-size:13px;color:#ddd;font-weight:600;">${IconSettings.render('youtube', {size:15})} ${t('settings.yts_h', 'YouTube Studio')}</div>
                        <div id="yts-box" style="margin-top:8px;color:#888;font-size:12px;">${t('settings.yts_loading', 'Studio ayarları yükleniyor…')}</div>
                    </div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('mic', {size:16})} ${t('settings.tts_section', 'Sesli Asistan')}</h4>
                    <div style="display:flex;align-items:center;gap:10px;margin-top:10px;">
                        <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;">
                            <input type="checkbox" id="tts-toggle" ${localStorage.getItem('berkeos_tts_enabled') === 'true' ? 'checked' : ''} onchange="localStorage.setItem('berkeos_tts_enabled', this.checked); setupAITTSObserver();">
                            ${t('settings.tts_toggle', 'BerkeAI yanıtlarını sesli oku (TTS)')}
                        </label>
                    </div>
                    <div style="color:#888;font-size:11.5px;margin-top:6px;">${t('settings.tts_desc', "Taskbar'daki 🎤 ikonuna basıp sesli komut verebilirsin.")}</div>
                </div>
            `;
        }

        function wireAiTab() {
            ytsLoad();
            try { if (window.BerkeAIPhotoSearch) BerkeAIPhotoSearch.wireSettings(); } catch (e) { console.error('Foto Arama ayarları:', e); }
            try { if (window.LocalImage && LocalImage.UI) LocalImage.UI.wireSettings(); } catch (e) { console.error('Görsel üretim ayarları:', e); }
            document.getElementById('api-model-select').addEventListener('change', function() {
                BerkeAI.setModel(this.value);
                updateAIStatus();
            });
            document.getElementById('api-temperature').addEventListener('input', function() {
                BerkeAI.temperature = parseFloat(this.value);
                localStorage.setItem('berkeos_temperature', this.value);
            });
            document.getElementById('api-max-tokens').addEventListener('change', function() {
                BerkeAI.maxTokens = parseInt(this.value);
                localStorage.setItem('berkeos_max_tokens', this.value);
            });
            document.getElementById('api-max-history').addEventListener('change', function() {
                localStorage.setItem('berkeos_max_history', this.value);
            });
            updateApiStatusBadge();
            updateAIStatus();
        }

        function saveGroqApiKeys() {
            saveProviderApiKeys('groq');
        }

        async function switchAiProvider(provider) {
            await ApiKeyManager.init(provider);
            BerkeAI.setProvider(provider);
            switchSettingsTab('ai');
        }

        async function switchAiMode(mode) {
            const savedProvider = localStorage.getItem(mode === 'ai' ? 'berkeos_provider' : 'berkeos_provider_' + mode) || BerkeAI.provider;
            await ApiKeyManager.init(savedProvider);
            BerkeAI.setMode(mode);
            switchSettingsTab('ai');
        }

        function orScanSummaryHtml() {
            const scan = BerkeAI.getOpenRouterScan();
            if (!scan) {
                return t('settings.or_scan_none', 'Henüz tarama yapılmadı. Anahtarını kaydettikten sonra "Modelleri Tara"ya bas.');
            }
            const busy = scan.models.filter(m => /⏳/.test(m.label)).length;
            const ok = scan.models.length - busy;
            const when = new Date(scan.ts).toLocaleString();
            return `✅ ${ok} ${t('settings.or_scan_working', 'çalışan model')}${busy ? ` (+${busy} ⏳ ${t('settings.or_scan_busy', 'meşgul/limitli')})` : ''}`
                + ` · ${scan.live ? t('settings.or_scan_live_done', 'canlı test edildi') : t('settings.or_scan_list_only', 'sadece listelendi')}`
                + ` · ${when}`;
        }

        function refreshOrModelSelect() {
            const sel = document.getElementById('api-model-select');
            if (!sel || BerkeAI.provider !== 'openrouter') return;
            const conf = BerkeAI.providers.openrouter;
            const cur = conf.models.some(m => m.id === BerkeAI.model) ? BerkeAI.model : conf.defaultModel;
            sel.innerHTML = conf.models.map(m =>
                `<option value="${Security.escapeHtml(m.id)}" ${cur === m.id ? 'selected' : ''}>${Security.escapeHtml(m.label)}${m.vision ? ' 👁️' : ''}</option>`
            ).join('');
        }

        async function runOpenRouterScan() {
            const btn = document.getElementById('or-scan-btn');
            const liveEl = document.getElementById('or-scan-live');
            const setStatus = (html, color) => {
                const el = document.getElementById('or-scan-status');
                if (el) { el.innerHTML = html; el.style.color = color || '#888'; }
            };
            if (btn) btn.disabled = true;
            setStatus('⏳ ' + t('settings.or_scan_listing', 'Model listesi çekiliyor...'), '#FFD700');

            let res;
            try {
                res = await BerkeAI.scanOpenRouterModels({
                    liveTest: liveEl ? liveEl.checked : true,
                    onProgress: (p) => {
                        if (p.phase === 'test') {
                            setStatus(`⏳ ${t('settings.or_scan_testing', 'Test ediliyor')} ${p.done}/${p.total} · ✅ ${p.working}${p.busy ? ` · ⏳ ${p.busy}` : ''}<br><span style="color:#666;">${Security.escapeHtml(p.current || '')}</span>`, '#FFD700');
                        }
                    }
                });
            } catch (e) {
                res = { success: false, message: e.message };
            }

            const btn2 = document.getElementById('or-scan-btn');
            if (btn2) btn2.disabled = false;

            if (!res.success) {
                setStatus('❌ ' + Security.escapeHtml(res.message), '#FF4757');
                showNotification(t('common.error', '❌ Hata'), res.message, '❌');
                return;
            }
            refreshOrModelSelect();
            const extra = [];
            if (res.busy) extra.push(`${res.busy} ⏳ ${t('settings.or_scan_busy', 'meşgul/limitli')}`);
            if (res.dead) extra.push(`${res.dead} ${t('settings.or_scan_dead', 'model yanıt vermedi')}`);
            if (res.skippedNoTools) extra.push(`${res.skippedNoTools} ${t('settings.or_scan_notools', 'model araç desteği olmadığı için elendi')}`);
            setStatus(`✅ ${res.working} ${t('settings.or_scan_working', 'çalışan model')}${res.live ? '' : ' (' + t('settings.or_scan_list_only', 'sadece listelendi') + ')'}${extra.length ? ' · ' + extra.join(' · ') : ''}`, '#00FF88');
            showNotification('🔎 OpenRouter', `${res.working} ${t('settings.or_scan_working', 'çalışan model')}`, '✅');
        }

        function providerScanSummaryHtml(provider) {
            const scan = BerkeAI.getProviderScan(provider);
            if (!scan) {
                return t('settings.or_scan_none', 'Henüz tarama yapılmadı. Anahtarını kaydettikten sonra "Modelleri Tara"ya bas.');
            }
            const busy = scan.models.filter(m => /⏳/.test(m.label)).length;
            const ok = scan.models.length - busy;
            return `✅ ${ok} ${t('settings.or_scan_working', 'çalışan model')}${busy ? ` (+${busy} ⏳ ${t('settings.or_scan_busy', 'meşgul/limitli')})` : ''}`
                + ` · ${scan.live ? t('settings.or_scan_live_done', 'canlı test edildi') : t('settings.or_scan_list_only', 'sadece listelendi')}`
                + ` · ${new Date(scan.ts).toLocaleString()}`;
        }

        function refreshScanModelSelect(provider) {
            const sel = document.getElementById('api-model-select');
            if (!sel || BerkeAI.provider !== provider) return;
            const conf = BerkeAI.providers[provider];
            const cur = conf.models.some(m => m.id === BerkeAI.model) ? BerkeAI.model : conf.defaultModel;
            sel.innerHTML = conf.models.map(m =>
                `<option value="${Security.escapeHtml(m.id)}" ${cur === m.id ? 'selected' : ''}>${Security.escapeHtml(m.label)}${m.vision ? ' 👁️' : ''}</option>`
            ).join('');
        }

        async function runProviderScan(provider) {
            const btn = document.getElementById('scan-btn');
            const liveEl = document.getElementById('scan-live');
            const setStatus = (html, color) => {
                const el = document.getElementById('scan-status');
                if (el) { el.innerHTML = html; el.style.color = color || '#888'; }
            };
            if (btn) btn.disabled = true;
            setStatus('⏳ ' + t('settings.or_scan_listing', 'Model listesi çekiliyor...'), '#FFD700');

            let res;
            try {
                res = await BerkeAI.scanProviderModels(provider, {
                    liveTest: liveEl ? liveEl.checked : true,
                    onProgress: (p) => {
                        if (p.phase === 'test') {
                            setStatus(`⏳ ${t('settings.or_scan_testing', 'Test ediliyor')} ${p.done}/${p.total} · ✅ ${p.working}${p.busy ? ` · ⏳ ${p.busy}` : ''}<br><span style="color:#666;">${Security.escapeHtml(p.current || '')}</span>`, '#FFD700');
                        }
                    }
                });
            } catch (e) {
                res = { success: false, message: e.message };
            }

            const btn2 = document.getElementById('scan-btn');
            if (btn2) btn2.disabled = false;

            if (!res.success) {
                setStatus('❌ ' + Security.escapeHtml(res.message), '#FF4757');
                showNotification(t('common.error', '❌ Hata'), res.message, '❌');
                return;
            }
            refreshScanModelSelect(provider);
            const extra = [];
            if (res.busy) extra.push(`${res.busy} ⏳ ${t('settings.or_scan_busy', 'meşgul/limitli')}`);
            if (res.dead) extra.push(`${res.dead} ${t('settings.or_scan_dead', 'model yanıt vermedi')}`);
            setStatus(`✅ ${res.working} ${t('settings.or_scan_working', 'çalışan model')}${res.live ? '' : ' (' + t('settings.or_scan_list_only', 'sadece listelendi') + ')'}${extra.length ? ' · ' + extra.join(' · ') : ''}`, '#00FF88');
            showNotification('🔎 ' + BerkeAI.providers[provider].label, `${res.working} ${t('settings.or_scan_working', 'çalışan model')}`, '✅');
        }

        function saveProviderApiKeys(provider) {
            const inputs = document.querySelectorAll(`.${provider}-key-input`);
            const keys = Array.from(inputs).map(i => i.value);
            const count = ApiKeyManager.saveAll(keys, provider);
            showNotification(t('settings.saved_title', '✅ Kaydedildi'), count ? t('settings.groq_keys_saved', null, {count}) : t('settings.keys_cleared_simple', 'Anahtarlar temizlendi.'), '✅');
            switchSettingsTab('ai');
            if (provider === 'openrouter' && count && !BerkeAI.getOpenRouterScan()) {
                setTimeout(runOpenRouterScan, 100);
            }
            if ((provider === 'groq' || provider === 'gemini') && count && !BerkeAI.getProviderScan(provider)) {
                setTimeout(() => runProviderScan(provider), 100);
            }
            if (BerkeAI.providers[provider] && BerkeAI.providers[provider].dynamic && count && !BerkeAI.getDynamicInfo(provider)) {
                setTimeout(() => refreshDynModels(provider), 150);
            }
        }

        function dynModelsSummary(provider) {
            const info = BerkeAI.getDynamicInfo(provider);
            if (!info) return Security.escapeHtml(t('settings.dyn_none', 'Henüz model listesi çekilmedi (varsayılan modeller kullanılıyor).'));
            return Security.escapeHtml(t('settings.dyn_summary', null, { count: info.models.length, date: new Date(info.ts).toLocaleString() }));
        }
        async function refreshDynModels(provider) {
            const st = document.getElementById('dyn-refresh-status');
            if (st) st.textContent = '⏳ ' + t('settings.dyn_loading', 'Yükleniyor…');
            const res = await BerkeAI.refreshProviderModels(provider);
            if (res.success) {
                showNotification('🔄 ' + BerkeAI.providers[provider].label, t('settings.dyn_ok', null, { count: res.count }), '✅');
                switchSettingsTab('ai');
            } else if (st) {
                st.textContent = '❌ ' + (res.error === 'API_KEY_MISSING' ? t('settings.dyn_need_key', 'Önce API anahtarı kaydet.') : t('settings.dyn_fail', null, { error: res.error }));
            }
        }

        function renderAppsTab() {
            return `
                <h3>${IconSettings.render('puzzle', {size:22})} ${t('settings.tab_apps', 'Uygulamalar ve Oyunlar')}</h3>
                <p class="settings-tab-desc">${t('settings.apps_tab_desc', 'Oyun kurulumu, eklentiler ve BerkeDW Market.')}</p>

                <div class="settings-section">
                    <h4>${IconSettings.render('gamepad', {size:16})} ${t('settings.game_installer_h', 'Oyun Kur')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.game_installer_desc', 'İnternetten bulduğun bir .js/.html oyun dosyasını yükleyip masaüstüne kur.')}</div>
                    <button onclick="GameInstaller.open()" class="btn-primary" style="padding:10px 18px;font-size:13px;">🎮 ${t('settings.open_game_installer', 'Oyun Kurulum Sihirbazını Aç')}</button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('box', {size:16})} ${t('settings.bko_h', '.bko Uygulama Paketleri')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.bko_desc', 'Üçüncü parti BerkeOS uygulama paketlerini kur/kaldır/güncelle. Paketler sandbox içinde çalışır.')}</div>
                    <button onclick="if(typeof AppPackageManager!=='undefined') AppPackageManager.promptInstallFromDisk();" class="btn-primary" style="padding:10px 18px;font-size:13px;margin-right:8px;">📦 ${t('settings.bko_install', 'Paket Kur (.bko)')}</button>
                    <button onclick="if(typeof openApp==='function') switchSettingsTab('security');" class="btn-secondary" style="padding:10px 18px;font-size:13px;">🔐 ${t('settings.open_privacy', 'Gizlilik Merkezini Aç')}</button>
                    <div id="bko-installed-list" style="margin-top:10px;"></div>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('store', {size:16})} BerkeDW Market</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.manage_apps_desc', 'Yüklü/kaldırılabilir uygulamaları yönet.')}</div>
                    <button onclick="openApp('dw')" class="btn-secondary" style="padding:10px 18px;font-size:13px;">🛒 ${t('settings.open_market', 'Market\'i Aç')}</button>
                </div>

                <div class="settings-section">
                    <h4>${IconSettings.render('puzzle', {size:16})} ${t('settings.plugin_store_h', 'Eklenti Mağazası')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.plugin_store_desc', 'Kendi HTML/JS widget\'ını yapıştır, masaüstüne eklensin.')}</div>
                    <input id="plugin-widget-name" placeholder="${t('settings.widget_name_placeholder', 'Widget adı')}" style="width:100%;padding:8px 12px;margin-bottom:6px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;">
                    <textarea id="plugin-widget-html" placeholder="<div style='color:white'>Merhaba!</div>" style="width:100%;height:70px;padding:8px 12px;margin-bottom:6px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12px;outline:none;resize:vertical;font-family:monospace;"></textarea>
                    <button onclick="pluginStoreAddWidget()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;margin-bottom:10px;">+ ${t('settings.plugin_add_widget_btn', 'Widget Ekle')}</button>
                    <div id="plugin-store-list"></div>
                </div>
            `;
        }
        function wireAppsTab() {
            renderPluginStoreSection();
            renderBkoInstalledList();
        }

        async function renderBkoInstalledList() {
            const host = document.getElementById('bko-installed-list');
            if (!host || typeof AppPackageManager === 'undefined') return;
            const esc = Security.escapeHtml;
            const apps = await AppPackageManager.getInstalledApps();
            host.innerHTML = apps.length
                ? apps.map(e => `
                    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:8px 10px;border-radius:8px;margin-top:6px;font-size:12px;">
                        <span>📦 ${esc(e.manifest.name)} <span style="opacity:0.6;">v${esc(e.manifest.version)}</span></span>
                        <button class="btn-secondary" style="padding:4px 10px;font-size:11px;" onclick="bkoRemove('${esc(e.manifest.id)}')">🗑️ ${t('common.remove', 'Kaldır')}</button>
                    </div>`).join('')
                : `<p style="color:#888;font-size:11.5px;margin-top:6px;">${t('settings.bko_empty', 'Kurulu paket yok.')}</p>`;
        }
        async function bkoRemove(id) {
            const res = await AppPackageManager.uninstallPackage(id);
            if (!res.ok && typeof showNotification === 'function') showNotification('❌', (res.errors || []).join(' '), '❌');
            renderBkoInstalledList();
        }

        function renderSecurityTab() {
            const esc = Security.escapeHtml;
            const curMin = IdleLock.getMinutes();
            const opts = IdleLock.OPTIONS.map(m =>
                `<option value="${m}" ${curMin === m ? 'selected' : ''}>${m === 0 ? esc(t('settings.autolock_off', 'Kapalı')) : esc(t('settings.autolock_min', '{n} dk', { n: m }))}</option>`
            ).join('');
            const activeUser = SystemUsers.getActiveUsername();
            const hasPw = SystemUsers.hasPassword(activeUser);
            return `
                <h3>${IconSettings.render('shield', {size:22})} ${t('settings.tab_security', 'Gizlilik ve Güvenlik')}</h3>
                <p class="settings-tab-desc">${t('settings.firewall_tab_desc', 'Güvenlik duvarı ve dosya koruması.')}</p>
                <div class="settings-section">
                    <h4>${IconSettings.render('lock', {size:16})} ${esc(t('settings.autolock_h', 'Otomatik Kilit'))}</h4>
                    <p style="color:#888;font-size:12px;">${esc(t('settings.autolock_desc', 'Belirli süre etkileşim olmazsa ekran kilitlenir. Video oynatılırken veya kamera/ekran kaydı sürerken kilitlenmez.'))}</p>
                    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:10px;">
                        <span>${esc(t('settings.autolock_h', 'Otomatik Kilit'))}</span>
                        <select id="autolock-select" class="perm-select">${opts}</select>
                    </div>
                    <label style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:8px;cursor:pointer;">
                        <span>${esc(t('settings.lock_require_pw', 'Kilit ekranında şifre iste'))}</span>
                        <input type="checkbox" id="lock-pw-checkbox" ${IdleLock.getRequirePassword() ? 'checked' : ''}>
                    </label>
                    ${(!hasPw && IdleLock.getRequirePassword()) ? `<p style="color:#FFB84D;font-size:11.5px;margin-top:8px;">⚠️ ${esc(t('settings.lock_no_pw_warn', 'Bu kullanıcının şifresi yok; kilit ekranı tıklamayla açılır.'))}</p>` : ''}
                </div>
                <div class="settings-section">
                    <h4>${IconSettings.render('lock', {size:16})} ${tl('l.settings.lock_screen')}</h4>
                    <p style="color:#888;font-size:12px;">${tl('l.settings.after_boot_a_lock_screen_with_the_cl')}</p>
                    <button onclick="lockScreen({auto:true});LockClock.edit()">🎨 Kilit ekranı saatini özelleştir</button>
                    <label style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:10px;cursor:pointer;">
                        <span>${tl('l.settings.show_lock_screen_at_startup')}</span>
                        <input type="checkbox" id="lockcover-on" ${typeof LockCover !== 'undefined' && LockCover.isOn() ? 'checked' : ''}>
                    </label>
                    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-top:8px;">
                        <span>${tl('l.settings.background')}</span>
                        <select id="lockcover-src" class="perm-select">
                            <option value="landmarks" ${typeof LockCover !== 'undefined' && LockCover.getSrc() === 'landmarks' ? 'selected' : ''}>${tl('l.settings.famous_places_daily_wikipedia')}</option>
                            <option value="wallpaper" ${typeof LockCover !== 'undefined' && LockCover.getSrc() === 'wallpaper' ? 'selected' : ''}>${tl('l.settings.my_desktop_wallpaper')}</option>
                        </select>
                    </div>
                </div>
                ${AppPermissions.renderPanelHtml()}
                ${typeof Lite5 !== 'undefined' ? Lite5.renderPrivacy() : ''}
                <div class="settings-section">
                    <h4>🔐 ${tl('l.settings.privacy_center_storage_files')}</h4>
                    <div id="pc-host" style="margin-top:8px;"></div>
                </div>
                <div class="settings-section">
                    <h4>${IconSettings.render('shield', {size:16})} ${t('settings.firewall_h', 'Güvenlik Duvarı')}</h4>
                    <div id="firewall-list" style="margin-top:10px;"></div>
                </div>
            `;
        }
        function wireSecurityTab() {
            renderFirewallSection();
            const pcHost = document.getElementById('pc-host');
            if (pcHost) loadLazyScript('js/apps/privacy-center.js').then(() => { if (pcHost.isConnected) setupPrivacyCenter({ querySelector: () => pcHost }); }).catch(() => {});
            AppPermissions.wirePanel(document.getElementById('settings-content'));
            if (typeof Lite5 !== 'undefined') Lite5.wirePrivacy();
            document.getElementById('autolock-select')?.addEventListener('change', e => IdleLock.setMinutes(e.target.value));
            document.getElementById('lockcover-on')?.addEventListener('change', e => { if (typeof LockCover !== 'undefined') LockCover.setOn(e.target.checked); });
            document.getElementById('lockcover-src')?.addEventListener('change', e => {
                if (typeof LockCover !== 'undefined') { LockCover.setSrc(e.target.value); try { localStorage.removeItem(LockCover.CACHE); } catch (err) {} }
            });
            document.getElementById('lock-pw-checkbox')?.addEventListener('change', e => {
                IdleLock.setRequirePassword(e.target.checked);
                switchSettingsTab('security');
            });
        }

        function renderSystemTab() {
            return `
                <h3>${IconSettings.render('zap', {size:22})} ${t('settings.tab_system', 'Sistem ve Bakım')}</h3>
                <p class="settings-tab-desc">${t('settings.power_tab_desc', 'Enerji modu ve disk bakımı.')}</p>
                <div class="settings-section">
                    <h4>${IconSettings.render('zap', {size:16})} ${t('settings.power_mode_h', 'Enerji / Performans Modu')}</h4>
                    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                        ${[['saver', t('settings.power_saver', '🔋 Enerji Tasarrufu')],['balanced', t('settings.power_balanced', '⚖️ Dengeli')],['performance', t('settings.power_performance', '⚡ Performans')]].map(([pid, label]) =>
                            `<button onclick="PowerModes.set('${pid}'); switchSettingsTab('system');" style="padding:8px 14px;background:${PowerModes.current === pid ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${PowerModes.current === pid ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:8px;color:${PowerModes.current === pid ? '#00D4FF' : '#aaa'};cursor:pointer;font-size:12px;">${label}</button>`
                        ).join('')}
                    </div>
                </div>
                <div class="settings-section">
                    <h4>${IconSettings.render('broom', {size:16})} ${t('settings.maintenance_h', 'Bakım')}</h4>
                    <button onclick="openDiskCleanupWizard()" class="btn-secondary" style="padding:10px 18px;font-size:13px;">🧹 ${t('diskcleanup.title', 'Disk Temizlik Sihirbazı')}</button>
                </div>
                ${typeof SettingsBackup !== 'undefined' ? SettingsBackup.renderSettings() : ''}
                ${renderRestorePointsSection()}
                <div class="settings-section">
                    <h4>${IconSettings.render('refresh', {size:16})} ${t('settings.recovery_h', 'Kurtarma')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.recovery_desc', 'Sistem onarımı, geri yükleme ve güncelleme günlüğü.')}</div>
                    <button onclick="RecoveryMenu.open('manual')" class="btn-secondary" style="padding:10px 18px;font-size:13px;">🛠️ ${t('settings.recovery_env', 'BerkeOS Kurtarma Ortamı')}</button>
                </div>
                <div class="settings-section">
                    <h4>${IconSettings.render('bot', {size:16})} ${t('settings.bios_h', 'UEFI BIOS')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:8px;">${t('settings.bios_desc', 'Açılışta F2/DEL tuşuna da basılabilir. CPU, GPU, sensör, ağ ve pil bilgilerini gerçek zamanlı gösterir.')}</div>
                    <div style="background:rgba(255,255,255,0.05);padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:10px;">
                        ${isAdvancedMode() ? '🛠️ ' + t('mode.advanced', 'Advanced Mode') : '🔒 ' + t('mode.ez', 'EZ Mode')}
                        <div style="color:#888;font-size:11.5px;margin-top:4px;">${t('mode.change_hint', 'Değiştirmek için: Yeniden Başlat → POST sırasında DEL/F2 (BIOS) → F7 (EZ/Advanced) → F10 (Kaydet ve Boot).')}</div>
                    </div>
                    <button onclick="location.href='bios/index.html'" class="btn-secondary" style="padding:10px 18px;font-size:13px;">🖥️ ${t('settings.bios_open', "UEFI BIOS'a Gir (F2)")}</button>
                </div>
            `;
        }
        function wireSystemTab() { refreshRestorePointList(); }

        function saveApiKey() {
            const input = document.getElementById('api-key-input');
            if (!input) return;
            ApiKeyManager.save(input.value.trim());
        }

        async function testApiKey() {
            const statusEl = document.getElementById('api-key-status');
            if (statusEl) { statusEl.innerHTML = t('settings.testing_inprogress', '⏳ Test ediliyor...'); statusEl.style.color = '#FFD700'; }

            const result = await ApiKeyManager.test(BerkeAI.apiKey, BerkeAI.provider);

            if (!statusEl) return;
            if (result) {
                statusEl.innerHTML = t('settings.api_key_valid', '✅ API anahtarı geçerli!');
                statusEl.style.color = '#00FF88';
            } else {
                statusEl.innerHTML = t('settings.api_key_invalid', '❌ API anahtarı geçersiz!');
                statusEl.style.color = '#FF4757';
            }
        }

        function clearApiKey() {
            if (confirm(t('settings.confirm_delete_keys', 'Tüm API anahtarlarını silmek istediğinize emin misiniz?'))) {
                ApiKeyManager.clear(BerkeAI.provider);
                if (settingsActiveTab === 'ai') switchSettingsTab('ai');
            }
        }

        function clearAIConversation() {
            if (confirm(t('settings.confirm_clear_history', 'Konuşma geçmişini temizlemek istediğinize emin misiniz?'))) {
                BerkeAI.clearHistory();
                const body = document.getElementById('ai-chat-body');
                if (body) {
                    body.innerHTML =
                        `<div class="msg ai">🧠 ${t('settings.history_cleared_msg', 'Konuşma geçmişi temizlendi. Yeni bir sohbet başlatabilirsin.')}</div>`;
                }
                showNotification(t('settings.cleared_title', '🧹 Temizlendi'), t('settings.history_cleared_short', 'Konuşma geçmişi temizlendi.'), '🧹');
            }
        }

        function exportAIConversation() {
            const history = BerkeAI.conversationHistory || [];
            if (history.length === 0) {
                showNotification(t('common.error', '❌ Hata'), t('settings.export_empty', 'Dışa aktarılacak bir konuşma yok.'), '❌');
                return;
            }
            const lines = [`# ${t('settings.export_md_title', 'BerkeAI Konuşma Geçmişi')}`, ``, `_${t('settings.export_md_meta', 'Sağlayıcı: {provider} · Model: {model} · {date}', {provider: BerkeAI.providers[BerkeAI.provider].label, model: BerkeAI.model, date: new Date().toLocaleString()})}_`, ``];
            history.forEach(msg => {
                const who = msg.role === 'user' ? t('settings.export_role_user', '🧑 Kullanıcı') : (msg.role === 'assistant' ? t('settings.export_role_ai', '🤖 BerkeAI') : msg.role);
                lines.push(`**${who}:**`, '', String(msg.content || ''), '');
            });
            const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `berkeai-sohbet-${Date.now()}.md`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            showNotification(t('settings.saved_title', '✅ Kaydedildi'), t('settings.export_done', 'Sohbet indirildi.'), '💾');
        }
