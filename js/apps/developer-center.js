const DevMode = {
    KEY: 'berkeos_developer_mode',
    isEnabled: function() { return localStorage.getItem(this.KEY) === 'true'; },
    setEnabled: function(v) {
        try { localStorage.setItem(this.KEY, v ? 'true' : 'false'); } catch (e) {}
    }
};

function toggleDeveloperMode(checked) {
    DevMode.setEnabled(checked);
    if (typeof showNotification === 'function') {
        showNotification(
            '🧑‍💻 ' + t('dev.dev_mode', 'Geliştirici Modu'),
            checked ? t('devmode.on', 'Geliştirici Merkezi ve gelişmiş teşhis araçları artık erişilebilir.')
                    : t('devmode.off', 'Geliştirici araçları gizlendi.'),
            '🧑‍💻', true
        );
    }
}

const DevConsoleCapture = {
    buffer: [],
    MAX: 300,
    _installed: false,
    install: function() {
        if (this._installed || typeof console === 'undefined') return;
        this._installed = true;
        ['log', 'warn', 'error', 'info'].forEach(level => {
            const original = console[level].bind(console);
            console[level] = (...args) => {
                this.buffer.push({ level, ts: Date.now(), text: args.map(a => {
                    try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (e) { return String(a); }
                }).join(' ') });
                if (this.buffer.length > this.MAX) this.buffer.shift();
                original(...args);
            };
        });
    }
};

const DeveloperCenter = {
    activeTab: 'system',
    TABS: [
        ['system', '🖥️', t('dev.tab_system', 'Sistem')],
        ['vfs', '📁', 'VFS'],
        ['apps', '🧩', t('dev.tab_apps', 'Uygulamalar')],
        ['windows', '🪟', t('dev.tab_windows', 'Pencereler')],
        ['events', '⚡', t('dev.tab_events', 'Olaylar')],
        ['performance', '📊', t('dev.tab_performance', 'Performans')],
        ['console', '📟', t('dev.tab_console', 'Konsol')],
        ['storage', '💾', t('dev.tab_storage', 'Depolama')],
        ['network', '🌐', t('dev.tab_network', 'Ağ')],
        ['ai', '🧠', 'AI/Agent']
    ],

    switchTab: function(id) {
        this.activeTab = id;
        this.render();
    },

    render: async function() {
        const host = document.getElementById('devcenter-content');
        const tabsHost = document.getElementById('devcenter-tabs');
        if (!host) return;
        if (tabsHost) {
            tabsHost.innerHTML = this.TABS.map(([id, icon, label]) => `
                <div class="settings-tab ${this.activeTab === id ? 'active' : ''}" onclick="DeveloperCenter.switchTab('${id}')">
                    <span class="settings-tab-icon">${icon}</span><span>${label}</span>
                </div>`).join('');
        }
        const renderers = {
            system: () => this.renderSystemTab(),
            vfs: () => this.renderVfsTab(),
            apps: () => this.renderAppsTab(),
            windows: () => this.renderWindowsTab(),
            events: () => this.renderEventsTab(),
            performance: () => this.renderPerformanceTab(),
            console: () => this.renderConsoleTab(),
            storage: () => this.renderStorageTab(),
            network: () => this.renderNetworkTab(),
            ai: () => this.renderAiTab()
        };
        host.innerHTML = await (renderers[this.activeTab] || renderers.system)();
    },

    renderSystemTab: function() {
        const esc = Security.escapeHtml;
        return `
            <div class="settings-section">
                <h4>🖥️ ${t('dev.system_h', 'Sistem Teşhisi')}</h4>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">BerkeOS</span><span class="perm-sub">v${esc(CONFIG?.version || '?')} - ${esc(CONFIG?.codename || '')}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.uptime', 'Çalışma süresi')}</span><span class="perm-sub">${typeof getBerkeOSUptime === 'function' ? esc(getBerkeOSUptime()) : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.dev_mode', 'Geliştirici Modu')}</span><span class="perm-sub">${DevMode.isEnabled() ? '✅ Açık' : '⬜ Kapalı'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">User Agent</span><span class="perm-sub" style="word-break:break-all;">${esc(navigator.userAgent)}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.lang', 'Dil')}</span><span class="perm-sub">${esc(typeof getCurrentLocale === 'function' ? getCurrentLocale() : navigator.language)}</span></div></div>
            </div>`;
    },

    renderVfsTab: function() {
        const esc = Security.escapeHtml;
        const items = (typeof VirtualFS !== 'undefined') ? VirtualFS.listDir() : [];
        const rows = items.map(it => `
            <div class="perm-row">
                <div class="perm-row-main">
                    <span class="perm-kind">${it.type === 'folder' ? '📁' : '📄'} ${esc(it.name)}</span>
                    <span class="perm-sub">${esc(it.size)} · ${esc(it.permissions || '')} · ${esc(it.modified || '')}</span>
                </div>
            </div>`).join('') || `<p class="gi-hint">${t('dev.vfs_empty', 'Bu klasör boş.')}</p>`;
        return `
            <div class="settings-section">
                <h4>📁 ${t('dev.vfs_h', 'VFS Inspector')}</h4>
                <p class="gi-hint">${t('dev.vfs_path', 'Geçerli yol:')} ${esc(typeof VirtualFS !== 'undefined' ? VirtualFS.getPathString() : '-')}</p>
                ${rows}
            </div>`;
    },

    renderAppsTab: async function() {
        const esc = Security.escapeHtml;
        const builtins = (typeof BerkeDW !== 'undefined' ? BerkeDW.apps : []).filter(a => !a.isPackage);
        const packages = (typeof AppPackageManager !== 'undefined') ? await AppPackageManager.getInstalledApps() : [];
        const winFor = (id) => document.querySelector(`.window[data-app="${id}"]`);
        const builtinRows = builtins.map(a => `
            <div class="perm-row">
                <div class="perm-row-main"><span class="perm-kind">${a.icon && a.icon.startsWith('data:') ? '🖼️' : a.icon} ${esc(a.name)}</span>
                <span class="perm-sub">${a.installed ? '✅' : '⬜'} ${esc(a.category || '')} ${winFor(a.id) ? '· 🪟 ' + t('dev.open_state', 'açık') : ''}</span></div>
            </div>`).join('');
        const pkgRows = packages.map(entry => `
            <div class="perm-row">
                <div class="perm-row-main"><span class="perm-kind">📦 ${esc(entry.manifest.name)}</span>
                <span class="perm-sub">v${esc(entry.manifest.version)} · id: ${esc(entry.manifest.id)} · ${winFor(entry.manifest.id) ? '🪟 ' + t('dev.open_state', 'açık') : '⬜ ' + t('dev.closed_state', 'kapalı')}</span></div>
            </div>`).join('') || `<p class="gi-hint">${t('dev.no_packages', 'Kurulu paket yok.')}</p>`;
        return `
            <div class="settings-section">
                <h4>🧩 ${t('dev.apps_builtin_h', 'Yerleşik Uygulamalar')} (${builtins.length})</h4>
                ${builtinRows}
            </div>
            <div class="settings-section">
                <h4>📦 ${t('dev.apps_packages_h', '.bko Paketleri')} (${packages.length})</h4>
                ${pkgRows}
            </div>`;
    },

    renderWindowsTab: function() {
        const esc = Security.escapeHtml;
        const wins = Array.from(document.querySelectorAll('.window'));
        const rows = wins.map(w => {
            const appId = w.dataset.app;
            const rect = { left: w.style.left, top: w.style.top, w: w.style.width, h: w.style.height };
            const state = w.classList.contains('minimized') ? 'minimized' : w.classList.contains('active') ? 'active' : 'background';
            return `
                <div class="perm-row">
                    <div class="perm-row-main">
                        <span class="perm-kind">🪟 ${esc(appId)}</span>
                        <span class="perm-sub">${state} · ${esc(rect.left)},${esc(rect.top)} · ${esc(rect.w)}×${esc(rect.h)} · z:${esc(w.style.zIndex || '-')}</span>
                    </div>
                </div>`;
        }).join('') || `<p class="gi-hint">${t('dev.no_windows', 'Açık pencere yok.')}</p>`;
        return `<div class="settings-section"><h4>🪟 ${t('dev.windows_h', 'Window Inspector')} (${wins.length})</h4>${rows}</div>`;
    },

    _eventLog: [],
    _eventListenerInstalled: false,
    _installEventCapture: function() {
        if (this._eventListenerInstalled) return;
        this._eventListenerInstalled = true;
        const push = (type, detail) => {
            this._eventLog.push({ type, detail, ts: Date.now() });
            if (this._eventLog.length > 40) this._eventLog.shift();
            if (this.activeTab === 'events') this.render();
        };
        document.addEventListener('click', (e) => {
            const tag = e.target.closest('[data-app], .window, .desktop-icon')?.className?.split(' ')[0] || e.target.tagName.toLowerCase();
            push('click', tag);
        }, { passive: true });
        document.addEventListener('keydown', (e) => push('keydown', e.key), { passive: true });
    },

    renderEventsTab: function() {
        this._installEventCapture();
        const esc = Security.escapeHtml;
        const rows = this._eventLog.slice().reverse().map(ev => `
            <div class="perm-row"><div class="perm-row-main">
                <span class="perm-kind">${ev.type === 'click' ? '🖱️' : '⌨️'} ${esc(ev.type)}</span>
                <span class="perm-sub">${esc(ev.detail)} · ${new Date(ev.ts).toLocaleTimeString()}</span>
            </div></div>`).join('') || `<p class="gi-hint">${t('dev.no_events', 'Henüz olay yakalanmadı — sayfayla etkileşime gir.')}</p>`;
        return `<div class="settings-section"><h4>⚡ ${t('dev.events_h', 'Event Monitor')}</h4><p class="gi-hint">${t('dev.events_hint', 'Bu sekme açıkken son tıklama/tuş olayları listelenir (en fazla 40).')}</p>${rows}</div>`;
    },

    renderPerformanceTab: function() {
        const h = (typeof hardware !== 'undefined') ? hardware : null;
        const esc = Security.escapeHtml;
        const mem = performance.memory
            ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)}MB / ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)}MB`
            : t('dev.mem_unavailable', 'Tarayıcı desteklemiyor');
        return `
            <div class="settings-section">
                <h4>📊 ${t('dev.perf_h', 'Performans')} <span class="gi-hint">(${t('dev.simulated', 'simüle edilmiş donanım değerleri')})</span></h4>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">CPU</span><span class="perm-sub">${h ? esc(h.cpu.model) + ' · %' + h.cpu.usage : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">RAM</span><span class="perm-sub">${h ? h.ram.used + '/' + h.ram.total + 'GB (%' + h.ram.usage + ')' : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">GPU</span><span class="perm-sub">${h ? esc(h.gpu.model) + ' · %' + h.gpu.usage : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.storage', 'Depolama')}</span><span class="perm-sub">${h ? h.storage.used + '/' + h.storage.total + 'GB' : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.js_heap', 'JS Heap (gerçek)')}</span><span class="perm-sub">${mem}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.open_windows', 'Açık pencere sayısı')}</span><span class="perm-sub">${document.querySelectorAll('.window').length}</span></div></div>
            </div>`;
    },

    renderConsoleTab: function() {
        DevConsoleCapture.install();
        const esc = Security.escapeHtml;
        const rows = DevConsoleCapture.buffer.slice(-100).reverse().map(l => `
            <div class="perm-row"><div class="perm-row-main">
                <span class="perm-kind" style="color:${l.level === 'error' ? '#ff9a9a' : l.level === 'warn' ? '#ffd479' : '#ccc'};">${l.level}</span>
                <span class="perm-sub" style="word-break:break-all;">${esc(l.text).slice(0, 500)}</span>
            </div></div>`).join('') || `<p class="gi-hint">${t('dev.console_empty', 'Henüz kayıt yok.')}</p>`;
        return `<div class="settings-section"><h4>📟 ${t('dev.console_h', 'Debug Console')}</h4><p class="gi-hint">${t('dev.console_hint', 'Sayfa açıldığından beri yakalanan console çıktısı (salt okunur — kod çalıştırılmaz).')}</p>${rows}</div>`;
    },

    renderStorageTab: async function() {
        const esc = Security.escapeHtml;
        let quota = t('dev.quota_unavailable', 'Tarayıcı desteklemiyor');
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const est = await navigator.storage.estimate();
                quota = `${(est.usage / 1048576).toFixed(1)}MB / ${(est.quota / 1048576).toFixed(0)}MB`;
            }
        } catch (e) {}
        const vfsSize = (typeof VirtualFS !== 'undefined') ? (JSON.stringify(VirtualFS.root).length / 1024).toFixed(1) + ' KB' : '-';
        let secretCount = t('dev.unknown', 'bilinmiyor');
        try {
            if (typeof SecureStorage !== 'undefined' && typeof SecureStorage.count === 'function') {
                secretCount = String(await SecureStorage.count());
            }
        } catch (e) {}
        return `
            <div class="settings-section">
                <h4>💾 ${t('dev.storage_h', 'Storage Inspector')}</h4>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.browser_quota', 'Tarayıcı depolama kotası')}</span><span class="perm-sub">${quota}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">VFS ${t('dev.tree_size', 'ağaç boyutu (tahmini)')}</span><span class="perm-sub">${vfsSize}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.secure_entries', 'Güvenli depoda kayıtlı öğe sayısı')}</span><span class="perm-sub">${esc(secretCount)} <span style="opacity:0.6;">(${t('dev.values_hidden', 'değerler gizli')})</span></span></div></div>
            </div>`;
    },

    renderNetworkTab: function() {
        const esc = Security.escapeHtml;
        const conn = navigator.connection || navigator.webkitConnection || null;
        const h = (typeof hardware !== 'undefined') ? hardware : null;
        return `
            <div class="settings-section">
                <h4>🌐 ${t('dev.network_h', 'Ağ Teşhisi')}</h4>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.online', 'Bağlantı durumu')}</span><span class="perm-sub">${navigator.onLine ? '✅ ' + t('advsettings.si_online', 'Çevrimiçi') : '❌ ' + t('advsettings.si_offline', 'Çevrimdışı')}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.sim_ip', 'Simüle IP (BerkeOS)')}</span><span class="perm-sub">${h ? esc(h.network.ip) : '-'}</span></div></div>
                ${conn ? `<div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.effective_type', 'Etkin bağlantı türü')}</span><span class="perm-sub">${esc(conn.effectiveType || '-')} · ${esc(String(conn.downlink || '-'))}Mb/s</span></div></div>` : ''}
            </div>`;
    },

    renderAiTab: function() {
        const esc = Security.escapeHtml;
        const ai = (typeof BerkeAI !== 'undefined') ? BerkeAI : null;
        const agent = (typeof BerkeAgent !== 'undefined') ? BerkeAgent : null;
        const task = agent && (agent.currentTask || agent.history[0]);
        const ctxSummary = (typeof AIContext !== 'undefined') ? AIContext.debugSummary() : { fileCount: 0 };
        const budget = (typeof AITokenManager !== 'undefined') ? AITokenManager.getEstimatedBudget() : '-';
        const used = (typeof AITokenManager !== 'undefined') ? AITokenManager.session.estimatedUsed : '-';
        return `
            <div class="settings-section">
                <h4>🧠 ${t('dev.ai_h', 'AI / Agent Teşhisi')}</h4>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.active_model', 'Aktif model')}</span><span class="perm-sub">${ai ? esc(ai.provider) + ' / ' + esc(ai.model || '-') : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.ai_mode', 'AI modu')}</span><span class="perm-sub">${ai ? esc(ai.activeMode) + ' (' + esc(ai.mode) + ')' : '-'}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.agent_state', 'Agent durumu')}</span><span class="perm-sub">${task ? esc(task.state) + (task.retries ? ` (retry ${task.retries})` : '') : t('dev.no_task', 'Aktif görev yok')}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.context_files', 'İndekslenen dosya sayısı (tahmini)')}</span><span class="perm-sub">${ctxSummary.fileCount}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.budget', 'Bağlam bütçesi (tahmini)')}</span><span class="perm-sub">~${budget} tok</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.used_session', 'Bu oturumda kullanılan (tahmini)')}</span><span class="perm-sub">~${used} tok</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('dev.total_cost', 'Toplam tahmini maliyet (mevcut sayaç)')}</span><span class="perm-sub">${ai ? '$' + Number(ai.totalCost || 0).toFixed(4) : '-'}</span></div></div>
            </div>`;
    }
};

function setupDeveloperCenter(win) {
    const body = win.querySelector('.window-body');
    body.style.padding = '0';
    if (!DevMode.isEnabled()) {
        body.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;padding:24px;text-align:center;">
                <span style="font-size:40px;">🧑‍💻</span>
                <h3 style="margin:0;">${t('dev.locked_title', 'Geliştirici Modu Kapalı')}</h3>
                <p class="gi-hint">${t('dev.locked_desc', 'Geliştirici Merkezi\'ni kullanmak için Ayarlar > Gelişmiş Ayarlar > Sistem\'den Geliştirici Modu\'nu aç.')}</p>
                <button class="btn-primary" onclick="DevMode.setEnabled(true); setupDeveloperCenter(this.closest('.window'));">${t('dev.enable_btn', '🧑‍💻 Geliştirici Modunu Aç')}</button>
            </div>`;
        return;
    }
    body.innerHTML = `
        <div class="settings-shell">
            <div class="settings-sidebar" id="devcenter-tabs"></div>
            <div class="settings-content" id="devcenter-content" style="padding:16px;overflow-y:auto;"></div>
        </div>`;
    DeveloperCenter.render();
}
