
        const BerkeBookmarks = {
            load: function() {
                try { return JSON.parse(localStorage.getItem('berkeos_bookmarks') || '[]'); }
                catch (e) { return []; }
            },
            save: function(list) {
                try { localStorage.setItem('berkeos_bookmarks', JSON.stringify(list)); } catch (e) {}
            },
            isBookmarked: function(url) {
                return this.load().some(b => b.url === url);
            },
            add: function(title, url) {
                const list = this.load();
                if (!list.some(b => b.url === url)) {
                    list.push({ title: title || url, url });
                    this.save(list);
                }
                return list;
            },
            remove: function(url) {
                const list = this.load().filter(b => b.url !== url);
                this.save(list);
                return list;
            },
            toggle: function(title, url) {
                return this.isBookmarked(url) ? this.remove(url) : this.add(title, url);
            }
        };

        const BrowserTabs = {
            tabs: [],
            activeId: null,
            nextId: 1,

            init: function() {
                if (this.tabs.length) return;
                this.newTab('about:home', true);
            },

            titleFromUrl: function(url) {
                if (url === 'about:home') return t('browser.new_tab_title', 'Yeni sekme');
                try {
                    const u = new URL(url);
                    const m = /(^|\.)wikipedia\.org$/.test(u.hostname) && u.pathname.match(/\/wiki\/(.+)$/);
                    if (m) { try { return decodeURIComponent(m[1]).replace(/_/g, ' '); } catch (e) { return m[1]; } }
                    return u.hostname.replace('www.', '');
                }
                catch (e) { return url; }
            },

            newTab: function(url, activate = true) {
                const id = this.nextId++;
                const tab = { id, url, title: this.titleFromUrl(url), history: [url], historyIndex: 0 };
                this.tabs.push(tab);
                if (activate) this.activeId = id;
                return tab;
            },

            getActive: function() {
                return this.tabs.find(t => t.id === this.activeId);
            },

            closeTab: function(id) {
                const idx = this.tabs.findIndex(t => t.id === id);
                if (idx === -1) return 'noop';
                if (this.tabs.length === 1) return 'closeWindow';
                this.tabs.splice(idx, 1);
                if (this.activeId === id) {
                    this.activeId = this.tabs[Math.max(0, idx - 1)].id;
                }
                return 'closed';
            },

            switchTo: function(id) {
                this.activeId = id;
                renderBrowserUI();
            }
        };

        function browserNewTab() {
            BrowserTabs.newTab('about:home', true);
            renderBrowserUI();
        }

        function browserCloseTab(id, event) {
            if (event) event.stopPropagation();
            const result = BrowserTabs.closeTab(id);
            if (result === 'closeWindow') {
                closeWindow(document.querySelector('.window[data-app="browser"]'));
                return;
            }
            renderBrowserUI();
        }


        const BerkeProxy = {
            alive: null, _t: 0,
            base: function() { try { return (localStorage.getItem('berkeos_proxy_url') || 'http://localhost:3000').replace(/\/+$/, ''); } catch (e) { return 'http://localhost:3000'; } },
            enabled: function() { try { return localStorage.getItem('berkeos_proxy') !== 'off'; } catch (e) { return true; } },
            setEnabled: function(on) { try { localStorage.setItem('berkeos_proxy', on ? 'on' : 'off'); } catch (e) {} },
            usable: function() { return this.enabled() && this.alive === true && this.base() !== location.origin; },
            url: function(u) { return this.base() + '/p/' + u; },
            origin: function() { try { return new URL(this.base()).origin; } catch (e) { return ''; } },
            ping: function() {
                const now = Date.now();
                if (this._busy || (this.alive === false && now - this._t < 4000)) return Promise.resolve(this.alive);
                this._busy = true; this._t = now;
                const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                const to = setTimeout(() => { try { ac && ac.abort(); } catch (e) {} }, 1200);
                return fetch(this.base() + '/__ping', ac ? { signal: ac.signal, cache: 'no-store' } : { cache: 'no-store' })
                    .then(r => r.json()).then(j => !!(j && j.ok)).catch(() => false)
                    .then(ok => {
                        clearTimeout(to); this._busy = false;
                        const was = this.alive; this.alive = ok;
                        if (!ok && was === null) { const t0 = BrowserTabs.getActive(); if (t0 && t0.url === 'about:home') renderBrowserUI(); }
                        if (ok && was !== true && this.enabled()) { const t = BrowserTabs.getActive(); if (t && t.url !== 'about:home') renderBrowserUI(); }
                        return ok;
                    });
            }
        };
        function browserToggleProxy() {
            BerkeProxy.setEnabled(!BerkeProxy.enabled());
            BerkeProxy.ping().then(() => renderBrowserUI());
            renderBrowserUI();
        }
        window.addEventListener('message', (e) => {
            try {
                if (!e.data || e.data.berkeproxy !== 1 || e.origin !== BerkeProxy.origin()) return;
                const fr = document.getElementById('browser-frame');
                if (!fr || e.source !== fr.contentWindow) return;
                const url = String(e.data.url || '');
                if (!isSafeBrowserUrl(url)) return;
                const tab = BrowserTabs.getActive();
                if (!tab || tab.url === url) return;
                if (tab.history[tab.historyIndex] !== url) { tab.history = tab.history.slice(0, tab.historyIndex + 1); tab.history.push(url); tab.historyIndex = tab.history.length - 1; }
                browserSetActiveUrl(url);
                const inp = document.getElementById('browser-url'); if (inp && document.activeElement !== inp) inp.value = url;
            } catch (err) {}
        });

        function setupBrowser(win) {
            BrowserTabs.init();
            renderBrowserUI();
            BerkeProxy.ping();
        }

        const BW_ICON = {
            back: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
            forward: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
            reload: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
            home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
            star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
            plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
            close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
            menu: '<circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/>',
            lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
            warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v4"/><path d="M12 17.5h.01"/>',
            external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
            keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
            search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
            shuffle: '<path d="M3 7h3c5 0 6 10 11 10h4"/><path d="M3 17h3c1.5 0 2.7-.8 3.7-2"/><path d="M14 9c.8-1 1.8-2 3.5-2H21"/><path d="M18 4l3 3-3 3"/><path d="M18 14l3 3-3 3"/>',
            shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'
        };
        function bwIcon(name, size, fill) {
            return `<svg viewBox="0 0 24 24" width="${size || 18}" height="${size || 18}" fill="${fill || 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BW_ICON[name] || ''}</svg>`;
        }

        function bwFav(url, size) {
            let host = '';
            try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) {}
            if (!host) return `<span class="bw-fav" style="--s:${size}px;--h:195">${bwIcon('home', Math.round(size * 0.68))}</span>`;
            let hash = 0;
            for (const ch of host) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
            const off = typeof Firewall !== 'undefined' && Firewall.isBlocked('browser');
            const img = off ? '' : `<img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico" onerror="this.remove()">`;
            return `<span class="bw-fav" style="--s:${size}px;--h:${hash % 360}"><b>${Security.escapeHtml(host.charAt(0).toUpperCase())}</b>${img}</span>`;
        }

        function browserNormalize(raw) {
            raw = String(raw || '').trim();
            if (!raw) return '';
            if (/^https?:\/\//i.test(raw)) return raw;
            if (/^[^\s\/]+\.[a-z]{2,}([\/:?#]|$)/i.test(raw) || /^localhost(:\d+)?([\/?#]|$)/i.test(raw)) return 'https://' + raw;
            if (typeof BerkeProxy !== 'undefined' && BerkeProxy.usable()) {
                const gm = /^g\s+(.+)$/i.exec(raw);
                let pref = ''; try { pref = localStorage.getItem('berkeos_search') || ''; } catch (e) {}
                if (gm) return 'https://www.google.com/search?hl=tr&q=' + encodeURIComponent(gm[1]);
                if (pref === 'google') return 'https://www.google.com/search?hl=tr&q=' + encodeURIComponent(raw);
            }
            return 'https://duckduckgo.com/html/?q=' + encodeURIComponent(raw);
        }

        const BrowserHome = {
            items: [],
            build: function () {
                const base = [['DuckDuckGo', 'https://duckduckgo.com/html/'], ...((typeof BerkeProxy !== 'undefined' && BerkeProxy.usable()) ? [['Google', 'https://www.google.com/?hl=tr']] : []), [_bwTr('browser.site_wikipedia', 'Vikipedi'), 'https://www.wikipedia.org'], ['Archive.org', 'https://archive.org'], ['MDN', 'https://developer.mozilla.org']];
                const seen = new Set(base.map(b => b[1]));
                const list = base.map(b => ({ title: b[0], url: b[1] }));
                BerkeBookmarks.load().forEach(b => { if (b && b.url && !seen.has(b.url)) { seen.add(b.url); list.push({ title: b.title || b.url, url: b.url }); } });
                this.items = list.slice(0, 14);
                return this.items;
            }
        };

        function browserHomeGo(i) { const it = BrowserHome.items[i]; if (it) goToSite(it.url); }

        function browserHomeRandom() {
            if (typeof LockCover === 'undefined' || !LockCover.PLACES) return;
            const pool = LockCover._pool();
            const i = pool[Math.floor(Math.random() * pool.length)];
            const p = LockCover.PLACES[i];
            const lang = LockCover._lang() === 'tr' ? 'tr' : 'en';
            goToSite('https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(lang === 'tr' ? p[1] : p[0]));
        }

        function browserHome() {
            const tab = BrowserTabs.getActive();
            if (!tab || tab.url === 'about:home') return;
            tab.history = tab.history.slice(0, tab.historyIndex + 1);
            tab.history.push('about:home');
            tab.historyIndex = tab.history.length - 1;
            browserSetActiveUrl('about:home');
            renderBrowserUI();
        }

        function browserGoText(text) {
            if (Firewall.isBlocked('browser')) {
                showNotification(t('browser.blocked_title', '🛡️ Engellendi'), t('browser.blocked_msg', 'Güvenlik Duvarı ayarlarından Tarayıcı için ağ erişimi kapalı.'), '🛡️');
                return;
            }
            const url = browserNormalize(text);
            if (!url) return;
            if (!isSafeBrowserUrl(url)) {
                showNotification(t('browser.invalid_title', '⚠️ Geçersiz Adres'), t('browser.invalid_msg', 'Sadece http(s) adresleri açılabilir.'), '⚠️');
                return;
            }
            goToSite(url);
        }

        function browserToggleMenu(ev) {
            if (ev) ev.stopPropagation();
            const m = document.getElementById('bw-menu');
            if (!m) return;
            const open = m.classList.toggle('open');
            if (open) setTimeout(() => {
                const close = (e) => { if (!m.contains(e.target)) { m.classList.remove('open'); document.removeEventListener('click', close); } };
                document.addEventListener('click', close);
            }, 0);
        }
        function browserCloseMenu() { const m = document.getElementById('bw-menu'); if (m) m.classList.remove('open'); }

        function browserTabBarHtml() {
            BrowserTabs.init();
            const many = BrowserTabs.tabs.length > 1;
            const tabs = BrowserTabs.tabs.map(tb => `
                <div class="bw-tab ${tb.id === BrowserTabs.activeId ? 'active' : ''}" role="tab" tabindex="0" aria-selected="${tb.id === BrowserTabs.activeId}"
                     onclick="BrowserTabs.switchTo(${tb.id})" onauxclick="if(event.button===1)browserCloseTab(${tb.id},event)"
                     onkeydown="if(event.key==='Enter')BrowserTabs.switchTo(${tb.id})" title="${Security.escapeHtml(tb.url === 'about:home' ? tb.title : tb.url)}">
                    ${bwFav(tb.url, 16)}
                    <span class="bw-tab-t">${Security.escapeHtml(tb.title)}</span>
                    ${many ? `<button class="bw-tab-x" onclick="browserCloseTab(${tb.id}, event)" aria-label="${Security.escapeHtml(t('browser.close_tab', 'Sekmeyi kapat'))}">${bwIcon('close', 13)}</button>` : ''}
                </div>`).join('');
            return `<div class="bw-tabs" role="tablist">${tabs}<button class="bw-new" onclick="browserNewTab()" title="${Security.escapeHtml(t('browser.sc_newtab', 'Yeni sekme'))} (Ctrl+T)" aria-label="${Security.escapeHtml(t('browser.sc_newtab', 'Yeni sekme'))}">${bwIcon('plus', 16)}</button></div>`;
        }

        function renderBrowserUI() {
            const win = document.querySelector('.window[data-app="browser"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const tab = BrowserTabs.getActive();
            if (!tab) return;

            const blocked = typeof Firewall !== 'undefined' && Firewall.isBlocked('browser');
            const home = tab.url === 'about:home';
            const bookmarks = BerkeBookmarks.load();
            const isLocal = !!(tab.docs && tab.docs[tab.url]);
            const starred = !home && !isLocal && BerkeBookmarks.isBookmarked(tab.url);
            const canBack = tab.historyIndex > 0;
            const canFwd = tab.historyIndex < tab.history.length - 1;
            const E = Security.escapeHtml;
            const insecure = /^http:\/\//i.test(tab.url);

            const secureBadge = home
                ? `<span class="bw-sec">${bwIcon('search', 15)}</span>`
                : insecure
                    ? `<span class="bw-sec warn" title="${E(t('browser.insecure_hint', 'Bu bağlantı şifreli değil'))}">${bwIcon('warn', 15)}<span>${E(t('browser.insecure', 'Güvenli değil'))}</span></span>`
                    : `<span class="bw-sec" title="${E(t('browser.secure', 'Bağlantı güvenli'))}">${bwIcon('lock', 15)}</span>`;

            let content;
            if (blocked) {
                content = `<div class="bw-empty">${bwIcon('shield', 34)}<div style="font-size:14px;">${E(t('browser.blocked_msg', 'Güvenlik Duvarı ayarlarından Tarayıcı için ağ erişimi kapalı.'))}</div></div>`;
            } else if (home) {
                const items = BrowserHome.build();
                const tiles = items.map((it, i) => `<button class="bw-tile" onclick="browserHomeGo(${i})" title="${E(it.url)}">${bwFav(it.url, 36)}<span>${E(it.title)}</span></button>`).join('');
                const rnd = (typeof LockCover !== 'undefined' && LockCover.PLACES)
                    ? `<button class="bw-tile" onclick="browserHomeRandom()"><span class="bw-ico">${bwIcon('shuffle', 20)}</span><span>${E(t('browser.home_random', 'Rastgele yer'))}</span></button>` : '';
                content = `<div class="bw-view"><div class="bw-home"><div class="bw-home-in">
                        <h1>${E(t('browser.home_title', 'Nereye gidelim?'))}</h1>
                        <div class="bw-hsearch">${bwIcon('search', 18)}<input id="bw-home-q" type="text" spellcheck="false" autocomplete="off" placeholder="${E(t('browser.address_ph', 'Ara ya da adres yaz'))}" onkeydown="if(event.key==='Enter')browserGoText(this.value)"></div>
                        <div class="bw-tiles">${tiles}${rnd}</div>
                        <p class="bw-hint">${E(t('browser.iframe_hint', 'Bazı siteler güvenlik politikası nedeniyle içeride açılamaz — ↗ ile gerçek sekmede açabilirsin'))}</p>
                        ${(BerkeProxy.enabled() && BerkeProxy.alive === false) ? `<p class="bw-hint">${E(t('browser.proxy_hint', 'Her siteyi içeride açmak için BerkeOS klasöründeki BASLAT.bat dosyasına çift tıkla (BerkeProxy).'))}</p>` : ''}
                    </div></div></div>`;
            } else {
                const localDoc = tab.docs && tab.docs[tab.url];
                const frame = localDoc
                    ? `sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads" srcdoc="${E(localDoc.content)}"`
                    : wikipediaApiInfo(tab.url)
                    ? 'sandbox="allow-scripts"'
                    : `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads" src="${E(BerkeProxy.usable() ? BerkeProxy.url(tab.url) : tab.url)}"`;
                content = `<div class="bw-view"><iframe id="browser-frame" class="bw-frame" ${frame} onload="var r=this.closest('.bw');if(r)r.classList.remove('loading')"></iframe></div>`;
            }

            const marks = bookmarks.length ? `<div class="bw-marks">${bookmarks.map((b, i) => `
                <div class="bw-chip" role="button" tabindex="0" onclick="goToBookmarkAt(${i})" onkeydown="if(event.key==='Enter')goToBookmarkAt(${i})" title="${E(b.url)}">
                    ${bwFav(b.url, 14)}<span>${E(b.title)}</span>
                    <i class="bw-chip-x" role="button" aria-label="${E(t('common.remove', 'Kaldır'))}" onclick="event.stopPropagation();removeBookmarkAt(${i})">${bwIcon('close', 11)}</i>
                </div>`).join('')}</div>` : '';

            const ibtn = (cls, fn, icon, label, extra) => `<button class="${cls}" onclick="${fn}" title="${E(label)}" aria-label="${E(label)}" ${extra || ''}>${icon}</button>`;
            body.innerHTML = `
                <div class="bw ${(home || blocked) ? '' : 'loading'}">
                    ${browserTabBarHtml()}
                    <div class="bw-bar">
                        ${ibtn('bw-btn', 'browserBack()', bwIcon('back'), t('browser.back', 'Geri') + ' (Alt+←)', canBack ? '' : 'disabled')}
                        ${ibtn('bw-btn', 'browserForward()', bwIcon('forward'), t('browser.forward', 'İleri') + ' (Alt+→)', canFwd ? '' : 'disabled')}
                        ${ibtn('bw-btn', 'browserReload()', bwIcon('reload'), t('browser.reload', 'Yenile') + ' (Ctrl+R)')}
                        ${ibtn('bw-btn', 'browserHome()', bwIcon('home'), t('browser.home', 'Ana sayfa'), home ? 'disabled' : '')}
                        <div class="bw-omni">
                            ${secureBadge}
                            <input id="browser-url" class="bw-url" type="text" spellcheck="false" autocomplete="off" placeholder="${E(t('browser.address_ph', 'Ara ya da adres yaz'))}" value="${home ? '' : E(tab.url)}" onfocus="this.select()" onkeydown="if(event.key==='Enter')goToUrl()">
                            ${ibtn('bw-star' + (starred ? ' on' : ''), 'browserToggleBookmark()', bwIcon('star', 16, starred ? 'currentColor' : 'none'), t('browser.toggle_bookmark', 'Yer imlerine ekle/çıkar') + ' (Ctrl+D)', (home || isLocal) ? 'disabled' : '')}
                        </div>
                        ${ibtn('bw-btn', 'browserToggleMenu(event)', bwIcon('menu'), t('browser.menu', 'Menü'))}
                        <div class="bw-progress"></div>
                    </div>
                    ${marks}
                    ${content}
                    <div class="bw-menu" id="bw-menu" role="menu">
                        <button class="bw-mi" role="menuitem" onclick="browserCloseMenu();browserNewTab()">${bwIcon('plus', 16)}<span>${E(t('browser.sc_newtab', 'Yeni sekme'))}</span><kbd>Ctrl+T</kbd></button>
                        <button class="bw-mi" role="menuitem" onclick="browserCloseMenu();browserHome()">${bwIcon('home', 16)}<span>${E(t('browser.home', 'Ana sayfa'))}</span></button>
                        <button class="bw-mi" role="menuitem" onclick="browserCloseMenu();browserOpenNewTab()">${bwIcon('external', 16)}<span>${E(t('browser.open_real', 'Gerçek tarayıcıda aç'))}</span><kbd>Ctrl+Shift+O</kbd></button>
                        <button class="bw-mi" role="menuitem" onclick="browserCloseMenu();browserToggleProxy()">${bwIcon('shield', 16)}<span>${E(t('browser.proxy', 'BerkeProxy'))}: ${E(!BerkeProxy.enabled() ? t('common.off', 'Kapalı') : BerkeProxy.alive === true ? t('common.on', 'Açık') : t('browser.proxy_down', 'Çalışmıyor — BASLAT.bat çalıştır'))}</span></button>
                        <button class="bw-mi" role="menuitem" onclick="browserCloseMenu();browserShowShortcuts()">${bwIcon('keyboard', 16)}<span>${E(t('browser.shortcuts_title', 'Klavye Kısayolları'))}</span></button>
                        <div class="bw-mdl">
                            <label for="media-download-url">${E(t('browser.menu_download', 'Resim veya video indir'))}</label>
                            <div class="bw-mdl-row">
                                <input id="media-download-url" placeholder="${E(t('browser.download_placeholder', 'https://.../resim.jpg veya video.mp4'))}" onkeydown="if(event.key==='Enter')downloadMediaFromBrowser()">
                                <button onclick="downloadMediaFromBrowser()">${E(t('common.download', 'İndir'))}</button>
                            </div>
                            <div class="bw-mdl-st" id="media-download-status"></div>
                        </div>
                    </div>
                </div>
            `;
            if (!blocked && !home && wikipediaApiInfo(tab.url)) loadWikipediaFrame(tab.url);
            if (home && !blocked) setTimeout(() => { const q = document.getElementById('bw-home-q'); if (q && !document.querySelector('.bw input:focus')) q.focus(); }, 0);
        }

        function isSafeBrowserUrl(url) {
            try {
                const parsed = new URL(url);
                return parsed.protocol === 'http:' || parsed.protocol === 'https:';
            } catch (e) {
                return false;
            }
        }

        function wikipediaApiInfo(url) {
            try {
                const u = new URL(url);
                if (!/(^|\.)wikipedia\.org$/.test(u.hostname)) return null;
                let lang = u.hostname.split('.')[0];
                if (lang === 'www' || lang === 'wikipedia') lang = 'tr';
                let title = 'Anasayfa';
                const m = u.pathname.match(/\/wiki\/(.+)$/);
                if (m) title = decodeURIComponent(m[1].split('#')[0]);
                else if (lang === 'tr') title = 'Anasayfa';
                else title = 'Main_Page';
                return { lang, title, origin: `https://${lang}.wikipedia.org` };
            } catch (e) { return null; }
        }

        function _bwWinBg() { try { const v = getComputedStyle(document.documentElement).getPropertyValue('--window-bg-color').trim(); return v ? 'rgb(' + v + ')' : '#141428'; } catch (e) { return '#141428'; } }
        function _bwTr(k, fb) { try { const v = (typeof t === 'function') ? t(k, fb) : fb; return (v && v !== k) ? v : fb; } catch (e) { return fb; } }
        function loadWikipediaFrame(url) {
            const frame = document.getElementById('browser-frame');
            const info = wikipediaApiInfo(url);
            if (!frame || !info) return;
            frame.srcdoc = `<html><body style="background:${_bwWinBg()};display:flex;align-items:center;justify-content:center;height:100%;margin:0;font-family:system-ui,sans-serif;color:#9aa4b8;">⏳ ${Security.escapeHtml(_bwTr('browser.loading', 'Yükleniyor…'))}</body></html>`;
            fetch(`${info.origin}/api/rest_v1/page/html/${encodeURIComponent(info.title)}`)
                .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
                .then(html => {
                    html = html.replace(/(["'(\s,])\/\/(?=(?:[a-z0-9-]+\.)*(?:wikipedia|wikimedia)\.org)/gi, '$1https://');
                    const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">
                        <style>
                            body{font-family:sans-serif;color:#111;background:#fff;max-width:820px;margin:0 auto;padding:16px 20px 60px;line-height:1.6;}
                            img{max-width:100%;height:auto;}
                            a{color:#0645ad;}
                            table{max-width:100%;}
                        </style></head>
                        <body>${html}
                        <script>
                            document.addEventListener('click', function(e){
                                const a = e.target.closest('a[href]');
                                if (!a) return;
                                let href = a.getAttribute('href') || '';
                                // Parsoid çıktısı bağlantıları './Makale' biçiminde verir; '/wiki/Makale' da desteklenir
                                if (href.startsWith('./')) href = '/wiki/' + href.slice(2);
                                if (href.startsWith('/wiki/') && !href.includes(':')) {
                                    e.preventDefault();
                                    parent.postMessage({ berkeWikiNav: '${info.origin}' + href }, '*');
                                } else if (href.startsWith('#')) {
                                    /* sayfa içi bağlantı: varsayılan davranış */
                                } else {
                                    e.preventDefault();   // diğer bağlantılar çerçeveyi bozmasın
                                }
                            });
                        <\/script>
                        </body></html>`;
                    frame.srcdoc = doc;
                })
                .catch(err => {
                    frame.srcdoc = `<html><body style="background:${_bwWinBg()};display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;font-family:system-ui,sans-serif;color:#e6ebf5;height:100%;margin:0;text-align:center;padding:0 20px;box-sizing:border-box;">
                        <div style="font-size:34px;">🌐</div>
                        <div style="font-size:16px;font-weight:600;">${Security.escapeHtml(_bwTr('browser.wiki_error', 'Sayfa yüklenemedi'))}</div>
                        <div style="font-size:12px;color:#8b95aa;max-width:380px;">${Security.escapeHtml(_bwTr('browser.wiki_error_hint', 'İnternet bağlantını veya Güvenlik Duvarı ayarlarını kontrol et.'))} (${Security.escapeHtml(err.message)})</div>
                        <button onclick="parent.postMessage({berkeWikiRetry:true},'*')" style="margin-top:6px;padding:8px 18px;border:0;border-radius:10px;background:#19c3ff;color:#04121c;font-weight:600;cursor:pointer;">${Security.escapeHtml(_bwTr('browser.retry', 'Tekrar dene'))}</button>
                    </body></html>`;
                });
        }

        if (!window._berkeWikiNavWired) {
            window._berkeWikiNavWired = true;
            window.addEventListener('message', (e) => {
                const wf = document.getElementById('browser-frame');
                if (!wf || e.source !== wf.contentWindow) return;
                if (e.data && typeof e.data.berkeWikiNav === 'string') goToSite(e.data.berkeWikiNav);
                if (e.data && e.data.berkeWikiRetry) browserReload();
            });
        }

        if (!window._berkeBrowserShortcutsWired) {
            window._berkeBrowserShortcutsWired = true;
            document.addEventListener('keydown', (e) => {
                const win = document.querySelector('.window[data-app="browser"].focused');
                if (!win) return;
                const typingInAddressBar = document.activeElement && document.activeElement.id === 'browser-url';

                const k = e.key.toLowerCase();
                const ctrl = e.ctrlKey || e.metaKey;

                if (ctrl && k === 't' && !typingInAddressBar) {
                    e.preventDefault(); browserNewTab();
                } else if (ctrl && k === 'w' && !typingInAddressBar) {
                    e.preventDefault(); browserCloseTab(BrowserTabs.activeId);
                } else if (ctrl && k === 'tab') {
                    e.preventDefault();
                    const ids = BrowserTabs.tabs.map(t => t.id);
                    const idx = ids.indexOf(BrowserTabs.activeId);
                    const next = e.shiftKey ? (idx - 1 + ids.length) % ids.length : (idx + 1) % ids.length;
                    BrowserTabs.switchTo(ids[next]);
                } else if (ctrl && /^[1-9]$/.test(e.key)) {
                    e.preventDefault();
                    const n = parseInt(e.key, 10);
                    const target = n === 9 ? BrowserTabs.tabs[BrowserTabs.tabs.length - 1] : BrowserTabs.tabs[n - 1];
                    if (target) BrowserTabs.switchTo(target.id);
                } else if ((ctrl && k === 'l') || k === 'f6') {
                    e.preventDefault();
                    const input = document.getElementById('browser-url');
                    if (input) { input.focus(); input.select(); }
                } else if ((ctrl && k === 'r') || k === 'f5') {
                    e.preventDefault(); browserReload();
                } else if (e.altKey && e.key === 'ArrowLeft') {
                    e.preventDefault(); browserBack();
                } else if (e.altKey && e.key === 'ArrowRight') {
                    e.preventDefault(); browserForward();
                } else if (ctrl && k === 'd' && !typingInAddressBar) {
                    e.preventDefault(); browserToggleBookmark();
                } else if (ctrl && e.shiftKey && k === 'o') {
                    e.preventDefault(); browserOpenNewTab();
                }
            });
        }

        function browserSetActiveUrl(url) {
            const tab = BrowserTabs.getActive();
            if (!tab) return;
            tab.url = url;
            const ld = tab.docs && tab.docs[url];
            tab.title = ld ? ld.name : BrowserTabs.titleFromUrl(url);
            if (ld) return;
            try { if (window.Lite4 && Lite4.timeline) { const u = new URL(url); Lite4.timeline.log('web', u.hostname + (u.pathname !== '/' ? u.pathname : '').slice(0, 80)); } } catch (e) {}
        }

        function goToUrl() {
            const input = document.getElementById('browser-url');
            if (input) browserGoText(input.value);
        }

        function browserReload() {
            const tab = BrowserTabs.getActive();
            if (tab && tab.url === 'about:home') { renderBrowserUI(); return; }
            if (tab && tab.docs && tab.docs[tab.url]) { renderBrowserUI(); return; }
            if (tab && wikipediaApiInfo(tab.url)) { loadWikipediaFrame(tab.url); return; }
            const frame = document.getElementById('browser-frame');
            if (frame) frame.src = frame.src;
        }

        function browserOpenNewTab() {
            const tab = BrowserTabs.getActive();
            if (tab && tab.url !== 'about:home' && !/^file:/i.test(tab.url)) window.open(tab.url, '_blank', 'noopener');
        }

        function browserShowShortcuts() {
            const existing = document.querySelector('.browser-shortcuts-popup');
            if (existing) { existing.remove(); return; }
            const rows = [
                ['Ctrl+T', t('browser.sc_newtab', 'Yeni sekme')],
                ['Ctrl+W', t('browser.sc_closetab', 'Sekmeyi kapat')],
                ['Ctrl+Tab / Ctrl+Shift+Tab', t('browser.sc_switchtab', 'Sonraki / önceki sekme')],
                ['Ctrl+1…9', t('browser.sc_gototab', 'Sekmeye git (9 = son sekme)')],
                ['Ctrl+L / F6', t('browser.sc_focusaddress', 'Adres çubuğuna odaklan')],
                ['Ctrl+R / F5', t('browser.sc_reload', 'Sayfayı yenile')],
                ['Alt+←  /  Alt+→', t('browser.sc_backforward', 'Geri / İleri')],
                ['Ctrl+D', t('browser.sc_bookmark', 'Yer imlerine ekle/çıkar')],
                ['Ctrl+Shift+O', t('browser.sc_openreal', 'Gerçek tarayıcıda aç')]
            ];
            const popup = document.createElement('div');
            popup.className = 'browser-shortcuts-popup';
            popup.style.cssText = 'position:absolute;top:92px;right:16px;z-index:50;background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:12px 14px;box-shadow:0 12px 32px rgba(0,0,0,0.5);min-width:260px;';
            popup.innerHTML = `
                <div style="color:#fff;font-size:13px;font-weight:600;margin-bottom:8px;">⌨️ ${t('browser.shortcuts_title', 'Klavye Kısayolları')}</div>
                ${rows.map(([key, label]) => `
                    <div style="display:flex;justify-content:space-between;gap:14px;padding:3px 0;font-size:12px;">
                        <span style="color:#aaa;">${Security.escapeHtml(label)}</span>
                        <span style="color:#00D4FF;font-family:monospace;white-space:nowrap;">${Security.escapeHtml(key)}</span>
                    </div>
                `).join('')}
            `;
            const win = document.querySelector('.window[data-app="browser"]');
            (win || document.body).appendChild(popup);
            setTimeout(() => {
                document.addEventListener('click', function closeSc(e) {
                    if (!popup.contains(e.target) && !e.target.closest('[onclick="browserShowShortcuts()"]')) {
                        popup.remove();
                        document.removeEventListener('click', closeSc);
                    }
                });
            }, 10);
        }

        function browserOpenFile(filename, dirPath, content) {
            const url = 'file:///' + (dirPath || []).concat([filename]).map(encodeURIComponent).join('/');
            const apply = () => {
                let tab = BrowserTabs.getActive();
                if (!tab) return false;
                if (tab.url !== 'about:home') tab = BrowserTabs.newTab('about:home', true);
                tab.docs = tab.docs || {};
                tab.docs[url] = { name: filename, content: String(content || '') };
                tab.history = tab.history.slice(0, tab.historyIndex + 1);
                tab.history.push(url);
                tab.historyIndex = tab.history.length - 1;
                browserSetActiveUrl(url);
                renderBrowserUI();
                return true;
            };
            if (typeof openApp === 'function') openApp('browser');
            const go = (n) => {
                if (document.querySelector('.window[data-app="browser"]') && BrowserTabs.tabs.length && apply()) return;
                if (n > 0) setTimeout(() => go(n - 1), 150);
            };
            go(20);
        }

        function goToSite(url) {
            if (Firewall.isBlocked('browser')) {
                showNotification(t('browser.blocked_title', '🛡️ Engellendi'), t('browser.blocked_msg', 'Güvenlik Duvarı ayarlarından Tarayıcı için ağ erişimi kapalı.'), '🛡️');
                return;
            }
            if (!isSafeBrowserUrl(url)) {
                showNotification(t('browser.invalid_title', '⚠️ Geçersiz Adres'), t('browser.invalid_msg', 'Sadece http(s) adresleri açılabilir.'), '⚠️');
                return;
            }
            const tab = BrowserTabs.getActive();
            if (!tab) return;
            tab.history = tab.history.slice(0, tab.historyIndex + 1);
            tab.history.push(url);
            tab.historyIndex = tab.history.length - 1;
            browserSetActiveUrl(url);
            renderBrowserUI();
        }

        function goToBookmarkAt(index) {
            const bookmarks = BerkeBookmarks.load();
            const b = bookmarks[index];
            if (b) goToSite(b.url);
        }

        function removeBookmarkAt(index) {
            const bookmarks = BerkeBookmarks.load();
            const b = bookmarks[index];
            if (!b) return;
            BerkeBookmarks.remove(b.url);
            renderBrowserUI();
        }

        function browserToggleBookmark() {
            const tab = BrowserTabs.getActive();
            if (!tab || tab.url === 'about:home') return;
            BerkeBookmarks.toggle(tab.title || tab.url, tab.url);
            renderBrowserUI();
        }

        const _MEDIA_IMG_EXT = ['jpg','jpeg','png','gif','webp','svg','avif'];
        const _MEDIA_VID_EXT = ['mp4','webm','ogg','mov'];
        const _MEDIA_MAX_BYTES = 40 * 1024 * 1024;
        function _mediaExt(u) {
            try { const p = new URL(u).pathname; const e = (p.split('.').pop() || '').toLowerCase(); return /^[a-z0-9]{2,5}$/.test(e) ? e : ''; }
            catch (e) { return ''; }
        }
        async function _mediaFetchBlob(url) {
            const tryFetch = async (u) => {
                const c = new AbortController();
                const timer = setTimeout(() => c.abort(), 45000);
                try {
                    const res = await fetch(u, { signal: c.signal });
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return await res.blob();
                } finally { clearTimeout(timer); }
            };
            try { return await tryFetch(url); }
            catch (e1) {
                try { return await tryFetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url)); }
                catch (e2) { throw e1; }
            }
        }
        async function _mediaResolvePage(url) {
            const res = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent(url));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const html = (await res.json()).contents || '';
            const pick = (prop) => {
                const m = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + prop + '["\'][^>]+content=["\']([^"\']+)["\']', 'i'))
                       || html.match(new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']' + prop + '["\']', 'i'));
                return m ? m[1].replace(/&amp;/g, '&') : '';
            };
            return pick('og:video:secure_url') || pick('og:video') || pick('og:image:secure_url') || pick('og:image') || pick('twitter:image');
        }
        async function downloadMediaFromBrowser() {
            const input = document.getElementById('media-download-url');
            const status = document.getElementById('media-download-status');
            if (!input || !input.value) return;
            let url = input.value.trim();
            const setStatus = (msg, color) => { status.textContent = msg; status.style.color = color || '#888'; };
            if (!/^https?:\/\//i.test(url)) { setStatus('⚠️ ' + t('browser.need_https', 'Geçerli bir https:// adresi gir.'), '#FFB020'); return; }
            url = url.replace(/^http:\/\//i, 'https://');
            setStatus(t('browser.downloading', '⏳ İndiriliyor...'));
            try {
                let ext = _mediaExt(url);
                if (!_MEDIA_IMG_EXT.includes(ext) && !_MEDIA_VID_EXT.includes(ext)) {
                    setStatus('🔎 ' + t('browser.resolving', 'Sayfadan medya linki aranıyor...'));
                    const found = await _mediaResolvePage(url);
                    if (!found || !/^https?:\/\//i.test(found)) throw new Error(t('browser.direct_link_only', 'Bu sayfadan resim/video bulunamadı. Doğrudan dosya linki dene (.jpg, .png, .mp4 vb.)'));
                    url = found.replace(/^http:\/\//i, 'https://');
                    ext = _mediaExt(url) || 'jpg';
                    setStatus(t('browser.downloading', '⏳ İndiriliyor...'));
                }
                const blob = await _mediaFetchBlob(url);
                if (blob.size > _MEDIA_MAX_BYTES) throw new Error(t('browser.too_big', 'Dosya çok büyük (maks. 40 MB).'));
                const isVideo = _MEDIA_VID_EXT.includes(ext) || /^video\//i.test(blob.type);
                if (!isVideo && blob.type && !/^image\//i.test(blob.type)) throw new Error(t('browser.not_media', 'Bu link resim/video değil.'));
                if (!_MEDIA_IMG_EXT.includes(ext) && !_MEDIA_VID_EXT.includes(ext)) ext = isVideo ? 'mp4' : 'jpg';
                const dataUrl = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
                const filename = 'indirilen_' + Date.now() + '.' + ext;
                const savedPath = VirtualFS.currentPath;
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'İndirilenler'];
                VirtualFS.createFile(filename, dataUrl);
                VirtualFS.currentPath = savedPath;
                setStatus(t('browser.saved_to', null, {name: filename}), '#00D4FF');
                showNotification(t('browser.downloaded_title', '📥 İndirildi'), t('browser.downloaded_msg', null, {name: filename}), '📥');
                openMediaViewer(filename, dataUrl, isVideo ? 'video' : 'image');
            } catch (err) {
                let msg = err && err.message ? err.message : String(err);
                if (/failed to fetch|networkerror|aborted/i.test(msg)) msg = t('browser.net_blocked', 'Siteye ulaşılamadı (ağ, CORS veya zaman aşımı). Başka bir link dene.');
                setStatus(t('browser.download_failed', null, {error: msg}), '#FF4757');
            }
        }

        function browserBack() {
            const tab = BrowserTabs.getActive();
            if (tab && tab.historyIndex > 0) {
                tab.historyIndex--;
                browserSetActiveUrl(tab.history[tab.historyIndex]);
                renderBrowserUI();
            }
        }

        function browserForward() {
            const tab = BrowserTabs.getActive();
            if (tab && tab.historyIndex < tab.history.length - 1) {
                tab.historyIndex++;
                browserSetActiveUrl(tab.history[tab.historyIndex]);
                renderBrowserUI();
            }
        }
