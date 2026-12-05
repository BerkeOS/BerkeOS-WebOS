
        const NOTIF_BURST_WINDOW_MS = 4000;
        const NOTIF_BURST_LIMIT = 3;
        const NOTIF_HISTORY_MAX = 100;
        const NOTIF_STORAGE_KEY = 'berkeos_notif_history';
        const NOTIF_DND_KEY = 'berkeos_dnd';
        let _notifRecentTimestamps = [];
        let _notifIdCounter = Date.now();
        const _notifActionHandlers = new Map();
        const _notifExpandedGroups = new Set();


        const NotifStyle = {
            KEY: 'berkeos_notif_style',
            defaults: { color: '#0A1928', opacity: 62, blur: 24, radius: 16, tintIcons: true },
            get() { try { return Object.assign({}, this.defaults, JSON.parse(localStorage.getItem(this.KEY) || '{}')); } catch (e) { return Object.assign({}, this.defaults); } },
            set(partial) { const n = Object.assign(this.get(), partial); try { localStorage.setItem(this.KEY, JSON.stringify(n)); } catch (e) {} this.apply(n); return n; },
            reset() { try { localStorage.removeItem(this.KEY); } catch (e) {} this.apply(this.defaults); },
            apply(cfg) {
                cfg = cfg || this.get();
                const m = /^#?([0-9a-f]{6})$/i.exec(cfg.color || '');
                const h = m ? m[1] : '0A1928';
                const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
                const root = document.documentElement;
                root.style.setProperty('--notif-bg', `rgba(${r},${g},${b},${Math.min(100, Math.max(0, cfg.opacity)) / 100})`);
                root.style.setProperty('--notif-blur', Math.max(0, cfg.blur) + 'px');
                root.style.setProperty('--notif-radius', cfg.radius + 'px');
            }
        };
        NotifStyle.apply();

        const NOTIF_EMOJI_ICON = {
            '📢': 'bell', '🔔': 'bell', '⚙️': 'settings', '⚙': 'settings', '❌': 'x', '✅': 'check', 'ℹ️': 'info', 'ℹ': 'info',
            '⚠️': 'alert', '⚠': 'alert', '❗': 'alert', '💾': 'save', '📷': 'camera', '🔓': 'unlock', '🔒': 'lock', '🎤': 'mic',
            '☁️': 'cloud', '☁': 'cloud', '🧹': 'broom', '🧠': 'bot', '🔗': 'link', '🔑': 'key', '📌': 'pin', '📅': 'calendar',
            '💬': 'message', '💡': 'bulb', '🏆': 'star', '⭐': 'star', '✨': 'zap', '⚡': 'zap', '🎬': 'video', '🎨': 'palette',
            '⏹️': 'stop', '↩️': 'undo', '📦': 'box', '📁': 'folder', '📄': 'file', '🖼️': 'image', '🗑️': 'trash', '📥': 'download',
            '📤': 'upload', '🔍': 'search', '📋': 'clipboard', '🎵': 'music', '🌐': 'globe', '🚀': 'rocket', '🎮': 'gamepad',
            '🖥️': 'monitor', '💻': 'terminal', '🛒': 'store', '🔄': 'refresh', '🕓': 'clock', '🏠': 'home', '🤖': 'bot', '❤️': 'heart'
        };
        window.NOTIF_EMOJI_ICON = NOTIF_EMOJI_ICON;
        const _packIsEmoji = () => { try { return typeof IconSettings === 'undefined' || IconSettings.get().pack === 'emoji'; } catch (e) { return true; } };
        const _EMOJI_RE = /(?![©®™‼⁉\u2190-\u21FF])\p{Extended_Pictographic}[\uFE0F\u200D]*|[\uFE0F\u200D\u20E3]/gu;
        const _isEmojiOnly = (str) => { const r = str.replace(_EMOJI_RE, '').trim(); return r === '' && /\p{Extended_Pictographic}/u.test(str); };
        function _emojiName(raw) {
            raw = String(raw || '').trim();
            const bare = raw.replace(/\uFE0F/g, '');
            let name = NOTIF_EMOJI_ICON[raw] || NOTIF_EMOJI_ICON[bare];
            if (!name && IconSettings.EMOJI_MAP) name = IconSettings.EMOJI_MAP[raw] || IconSettings.EMOJI_MAP[bare];
            return name || null;
        }
        function _nt(html) {
            if (_packIsEmoji()) return html;
            const out = String(html == null ? '' : html).replace(_EMOJI_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
            return out || html;
        }
        function _notifIconHtml(icon, size, title) {
            size = size || 22;
            try {
                if (_packIsEmoji()) return icon;
                const raw = String(icon || '').replace(/&[a-z#0-9]+;/gi, m => m).trim();
                let name = _emojiName(raw);
                if ((!name || raw === '📢') && title) {
                    const m = /^\s*(\p{Extended_Pictographic}\uFE0F?)/u.exec(String(title));
                    const tn = m && _emojiName(m[1]);
                    if (tn) name = tn;
                }
                if (name) { const h = IconSettings.render(name, { size }); if (h) return h; }
                if (_isEmojiOnly(raw)) return IconSettings.render('bell', { size });
                return icon;
            } catch (e) { return icon; }
        }
        function _uiIcon(emoji, name, size) {
            if (_packIsEmoji()) return emoji;
            try { return IconSettings.render(name, { size: size || 14 }) || ''; } catch (e) { return ''; }
        }

        const NotifDND = {
            state: { manual: false, schedule: false, start: '22:00', end: '07:00', fullscreen: false },
            load() {
                try {
                    const raw = JSON.parse(localStorage.getItem(NOTIF_DND_KEY) || 'null');
                    if (raw && typeof raw === 'object') {
                        this.state.manual = !!raw.manual;
                        this.state.schedule = !!raw.schedule;
                        this.state.fullscreen = !!raw.fullscreen;
                        if (/^\d\d:\d\d$/.test(raw.start)) this.state.start = raw.start;
                        if (/^\d\d:\d\d$/.test(raw.end)) this.state.end = raw.end;
                    }
                } catch (e) {  }
            },
            save() {
                try { localStorage.setItem(NOTIF_DND_KEY, JSON.stringify(this.state)); } catch (e) {}
                updateNotifBell();
            },
            _toMin(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; },
            inSchedule() {
                if (!this.state.schedule) return false;
                const d = new Date();
                const now = d.getHours() * 60 + d.getMinutes();
                const s = this._toMin(this.state.start), e = this._toMin(this.state.end);
                if (s === e) return false;
                return s < e ? (now >= s && now < e) : (now >= s || now < e);
            },
            fullscreenAppOpen() {
                if (!this.state.fullscreen) return false;
                return !!document.querySelector('.window[data-maximized="true"]:not(.minimized)');
            },
            focusActive() { return typeof FocusMode !== 'undefined' && FocusMode.isActive(); },
            isActive() { return this.state.manual || this.inSchedule() || this.fullscreenAppOpen() || this.focusActive(); },
            reason() {
                if (this.state.manual) return t('notif.dnd_reason_manual', 'Elle açık');
                if (this.inSchedule()) return t('notif.dnd_reason_schedule', 'Zamanlanmış') + ` (${this.state.start}–${this.state.end})`;
                if (this.fullscreenAppOpen()) return t('notif.dnd_reason_fullscreen', 'Tam ekran uygulama açık');
                if (this.focusActive()) return FocusMode.reasonText();
                return '';
            }
        };
        NotifDND.load();

        const NotifPrefs = {
            KEY: 'berkeos_notif_prefs',
            state: { muted: [], filter: 'all' },
            load() {
                try {
                    const k = (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(this.KEY) : this.KEY;
                    const raw = JSON.parse(localStorage.getItem(k) || 'null');
                    if (raw && Array.isArray(raw.muted)) this.state.muted = raw.muted.filter(x => typeof x === 'string').slice(0, 100);
                } catch (e) {}
            },
            save() {
                try {
                    const k = (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(this.KEY) : this.KEY;
                    localStorage.setItem(k, JSON.stringify({ muted: this.state.muted }));
                } catch (e) {}
            },
            isMuted(app) { return this.state.muted.includes(app); },
            toggleMute(app) {
                const i = this.state.muted.indexOf(app);
                if (i >= 0) this.state.muted.splice(i, 1); else this.state.muted.push(app);
                this.save();
            }
        };
        NotifPrefs.load();
        let _notifSnoozeOpen = null;

        function _inferNotifApp(title, options) {
            if (options && typeof options.app === 'string' && options.app) return options.app.slice(0, 40);
            try {
                const plain = String(title || '').toLowerCase();
                if (typeof BerkeDW !== 'undefined') {
                    const hit = BerkeDW.apps.find(a => a.name && a.name.length > 2 && plain.includes(String(a.name).toLowerCase()));
                    if (hit) return hit.id;
                }
            } catch (e) {}
            return 'system';
        }
        function _notifAppLabel(app) {
            if (app === 'system') return { icon: '⚙️', iconHtml: _notifIconHtml('⚙️', 14), name: t('notif.src_system', 'Sistem') };
            try { const a = BerkeDW.apps.find(x => x.id === app); if (a) return { icon: String(a.icon).startsWith('data:') ? '📦' : a.icon, iconHtml: (typeof AppIcons !== 'undefined' && AppIcons.has(a.id)) ? AppIcons.html(a.id, a.icon, 14) : '', name: a.name }; } catch (e) {}
            return { icon: '📦', iconHtml: _notifIconHtml('📦', 14), name: app };
        }
        function _isSnoozed(n) { return n.snoozedUntil && n.snoozedUntil > Date.now(); }

        function _scheduleSnoozeWake(entry) {
            const ms = Math.max(0, entry.snoozedUntil - Date.now());
            setTimeout(() => {
                if (!BerkeOS.store.notificationHistory.some(n => n.id === entry.id)) return;
                entry.snoozedUntil = 0;
                entry.read = false;
                entry.time = new Date();
                _persistNotifHistory();
                updateNotifBell();
                if (document.querySelector('.notif-panel')) { entry.read = true; renderNotificationPanel(); return; }
                if (!NotifDND.isActive() || entry.critical) _showToast(entry, _notifActionHandlers.get(entry.id) || []);
            }, ms);
        }
        function snoozeNotification(id, mins) {
            const entry = BerkeOS.store.notificationHistory.find(n => n.id === id);
            if (!entry) return;
            entry.snoozedUntil = Date.now() + Math.max(1, Number(mins) || 5) * 60000;
            entry.read = true;
            _notifSnoozeOpen = null;
            _persistNotifHistory();
            updateNotifBell();
            _scheduleSnoozeWake(entry);
            if (document.querySelector('.notif-panel')) renderNotificationPanel();
        }

        function _persistNotifHistory() {
            try {
                const slim = BerkeOS.store.notificationHistory.slice(-NOTIF_HISTORY_MAX).map(n => ({
                    id: n.id, title: n.title, message: n.message, icon: n.icon,
                    time: n.time instanceof Date ? n.time.getTime() : Date.now(), read: !!n.read,
                    app: n.app || 'system', critical: !!n.critical, snoozedUntil: n.snoozedUntil || 0
                }));
                localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(slim));
            } catch (e) {  }
        }

        function _loadNotifHistory() {
            try {
                const arr = JSON.parse(localStorage.getItem(NOTIF_STORAGE_KEY) || '[]');
                if (!Array.isArray(arr)) return;
                BerkeOS.store.notificationHistory = arr.slice(-NOTIF_HISTORY_MAX).map(n => ({
                    id: Number(n.id) || (++_notifIdCounter),
                    title: Security.sanitizeHtml(n.title),
                    message: Security.sanitizeHtml(n.message),
                    icon: Security.escapeHtml(Security.sanitizeHtml(n.icon)),
                    time: new Date(Number(n.time) || Date.now()),
                    read: true,
                    app: typeof n.app === 'string' ? n.app.slice(0, 40) : 'system',
                    critical: !!n.critical,
                    snoozedUntil: Number(n.snoozedUntil) || 0
                }));
            } catch (e) {  }
            BerkeOS.store.notificationHistory.forEach(n => {
                if (n.snoozedUntil && n.snoozedUntil > Date.now()) _scheduleSnoozeWake(n);
                else if (n.snoozedUntil) { n.snoozedUntil = 0; n.read = false; }
            });
        }

        function getUnreadNotifCount() {
            return BerkeOS.store.notificationHistory.filter(n => !n.read && !_isSnoozed(n)).length;
        }

        function updateNotifBell() {
            const badge = document.getElementById('notif-badge');
            if (!badge) return;
            const unread = getUnreadNotifCount();
            BerkeOS.store.notifCount = unread;
            badge.textContent = unread > 99 ? '99+' : unread;
            badge.style.display = unread > 0 ? 'flex' : 'none';
            const dot = document.getElementById('tray-overflow-dot');
            if (dot) dot.style.display = unread > 0 ? 'block' : 'none';
            const bell = document.querySelector('.notification-bell');
            if (bell) {
                bell.classList.toggle('dnd-on', NotifDND.isActive());
                const icon = bell.querySelector('.bell-icon');
                if (icon) icon.innerHTML = NotifDND.isActive() ? TrayIcons.bellOff : TrayIcons.bell;
            }
        }

        function _dismissToast(notif) {
            if (!notif || notif._closing) return;
            notif._closing = true;
            notif.classList.add('fade-out');
            setTimeout(() => notif.remove(), 300);
        }

        function showNotification(title, message, icon = '📢', silent = false, options = {}) {
            options = options || {};
            if (options.critical) options.urgent = true;
            const appId = _inferNotifApp(title, options);
            const muted = NotifPrefs.isMuted(appId) && !options.critical;
            const safeTitle = Security.escapeHtml(title);
            const safeMessage = Security.escapeAndNewlineToBr(message);
            const safeIcon = Security.escapeHtml(icon);
            const actions = Array.isArray(options.actions) ? options.actions.slice(0, 3) : [];

            const entry = {
                id: ++_notifIdCounter,
                title: safeTitle, message: safeMessage, icon: safeIcon,
                time: new Date(), read: false,
                app: appId, critical: !!options.critical, snoozedUntil: 0
            };
            BerkeOS.store.notificationHistory.push(entry);
            if (BerkeOS.store.notificationHistory.length > NOTIF_HISTORY_MAX) {
                const dropped = BerkeOS.store.notificationHistory.splice(0, BerkeOS.store.notificationHistory.length - NOTIF_HISTORY_MAX);
                dropped.forEach(d => _notifActionHandlers.delete(d.id));
            }
            if (actions.length) _notifActionHandlers.set(entry.id, actions);

            const panelOpen = !!document.querySelector('.notif-panel');
            if (panelOpen || muted) entry.read = true;

            _persistNotifHistory();
            updateNotifBell();
            if (panelOpen) renderNotificationPanel();

            if (silent || options.silent || panelOpen || muted) return entry.id;

            if (NotifDND.isActive() && !options.urgent) return entry.id;

            const now = Date.now();
            _notifRecentTimestamps = _notifRecentTimestamps.filter(ts => now - ts < NOTIF_BURST_WINDOW_MS);
            if (!actions.length && !options.urgent) {
                if (_notifRecentTimestamps.length >= NOTIF_BURST_LIMIT) return entry.id;
                _notifRecentTimestamps.push(now);
            }

            _showToast(entry, actions);
            _playNotifSound(!!options.urgent);
            return entry.id;
        }

        let _notifAudioCtx = null;
        function _playNotifSound(urgent) {
            try {
                if (typeof BootCore === 'undefined' || BootCore.readNs('sounds').notifSound !== true) return;
                if (localStorage.getItem('berkeos_disk_sound') === 'off') return;
                if (typeof Lite5 !== 'undefined' && Lite5.sound.active()) return;
                const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
                _notifAudioCtx = _notifAudioCtx || new AC();
                const ctx = _notifAudioCtx; if (ctx.state === 'suspended') ctx.resume();
                const vol = (typeof LiteStore !== 'undefined' && LiteStore.state && typeof LiteStore.state.volume === 'number') ? LiteStore.state.volume / 100 : 0.8;
                const g = ctx.createGain(); g.gain.value = 0.12 * vol; g.connect(ctx.destination);
                [urgent ? 880 : 660, urgent ? 660 : 880].forEach((f, i) => {
                    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g);
                    o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.1);
                });
            } catch (e) {  }
        }

        function _showToast(entry, actions) {
            const container = document.getElementById('notification-container');
            if (!container) return;
            const notif = document.createElement('div');
            notif.className = 'notification' + (actions.length ? ' has-actions' : '') + (entry.critical ? ' critical' : '');
            notif.innerHTML = `
                <span class="icon">${_notifIconHtml(entry.icon, 22, entry.title)}</span>
                <div class="content">
                    <div class="title">${_nt(entry.title)}</div>
                    <div class="message">${_nt(entry.message)}</div>
                    <div class="notif-actions"></div>
                </div>
                <span class="time">${entry.time.toLocaleTimeString(getCurrentLocale())}</span>
            `;
            const actionBox = notif.querySelector('.notif-actions');
            if (!actions.length) actionBox.remove();
            actions.forEach(a => {
                const btn = document.createElement('button');
                btn.className = 'notif-action-btn';
                btn.textContent = String(a.label || t('notif.action_ok', 'Tamam'));
                btn.onclick = (e) => {
                    e.stopPropagation();
                    runNotificationAction(entry.id, a);
                    if (!a.keep) _dismissToast(notif);
                };
                actionBox.appendChild(btn);
            });
            container.appendChild(notif);

            const lifetime = entry.critical ? 15000 : (actions.length ? 10000 : 5000);
            try { if (window.NotifFx) NotifFx.decorate(notif, entry, lifetime); } catch (e) {  }
            let timer = setTimeout(() => _dismissToast(notif), lifetime);
            notif.addEventListener('mouseenter', () => clearTimeout(timer));
            notif.addEventListener('mouseleave', () => { timer = setTimeout(() => _dismissToast(notif), 2500); });

            notif.onclick = () => {
                _markRead(entry.id);
                _dismissToast(notif);
            };
        }

        function runNotificationAction(id, action) {
            _markRead(id);
            if (action && action.snooze) {
                const entry = BerkeOS.store.notificationHistory.find(n => n.id === id);
                const acts = _notifActionHandlers.get(id) || [];
                const mins = Math.max(1, Number(action.snooze) || 5);
                if (entry) {
                    setTimeout(() => {
                        if (!BerkeOS.store.notificationHistory.some(n => n.id === id)) return;
                        entry.read = false;
                        entry.time = new Date();
                        _persistNotifHistory();
                        updateNotifBell();
                        if (document.querySelector('.notif-panel')) { entry.read = true; renderNotificationPanel(); return; }
                        if (!NotifDND.isActive()) _showToast(entry, acts);
                    }, mins * 60000);
                }
            }
            if (action && typeof action.onClick === 'function') {
                try { action.onClick(); } catch (e) { console.error('Bildirim eylemi hatası:', e); }
            }
        }

        function _markRead(id) {
            const n = BerkeOS.store.notificationHistory.find(x => x.id === id);
            if (n && !n.read) { n.read = true; _persistNotifHistory(); updateNotifBell(); }
        }

        function dismissNotification(id) {
            const h = BerkeOS.store.notificationHistory;
            const i = h.findIndex(n => n.id === id);
            if (i >= 0) h.splice(i, 1);
            _notifActionHandlers.delete(id);
            _persistNotifHistory();
            updateNotifBell();
        }

        function clearAllNotifications() {
            BerkeOS.store.notificationHistory.length = 0;
            _notifActionHandlers.clear();
            _notifExpandedGroups.clear();
            _persistNotifHistory();
            updateNotifBell();
            document.querySelectorAll('#notification-container .notification').forEach(_dismissToast);
        }

        function toggleDND() {
            if (!NotifDND.state.manual && NotifDND.focusActive()) { FocusMode.stop(); return; }
            NotifDND.state.manual = !NotifDND.state.manual;
            NotifDND.save();
            if (NotifDND.state.manual) {
                document.querySelectorAll('#notification-container .notification').forEach(_dismissToast);
            }
            if (document.querySelector('.notif-panel')) renderNotificationPanel();
        }

        function _relTime(date) {
            const diff = Math.round((date.getTime() - Date.now()) / 1000);
            const abs = Math.abs(diff);
            try {
                const rtf = new Intl.RelativeTimeFormat(getCurrentLocale(), { numeric: 'auto' });
                if (abs < 45) return rtf.format(0, 'second');
                if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
                if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
                return rtf.format(Math.round(diff / 86400), 'day');
            } catch (e) {
                return date.toLocaleTimeString(getCurrentLocale());
            }
        }

        function _dayLabel(date) {
            const startOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
            const days = Math.round((startOf(new Date()) - startOf(date)) / 86400000);
            if (days <= 0) return t('notif.today', 'Bugün');
            if (days === 1) return t('notif.yesterday', 'Dün');
            return date.toLocaleDateString(getCurrentLocale(), { day: 'numeric', month: 'long' });
        }

        function _notifItemHtml(n, inGroup) {
            const hasActions = _notifActionHandlers.has(n.id);
            const src = _notifAppLabel(n.app || 'system');
            const snoozeRow = _notifSnoozeOpen === n.id
                ? `<div class="notif-snooze-row">${[[5, '5 ' + t('notif.min', 'dk')], [30, '30 ' + t('notif.min', 'dk')], [60, '1 ' + t('notif.hour', 'sa')], [180, '3 ' + t('notif.hour', 'sa')]].map(([m, l]) => `<button data-snooze="${n.id}:${m}">${l}</button>`).join('')}</div>` : '';
            return `
                <div class="notif-item${n.read ? '' : ' unread'}${inGroup ? ' in-group' : ''}${n.critical ? ' critical' : ''}" data-id="${n.id}">
                    <span class="icon">${_notifIconHtml(n.icon, 22, n.title)}</span>
                    <div class="content">
                        <div class="title">${n.critical ? _notifIconHtml('❗', 14) + ' ' : ''}${_nt(n.title)}</div>
                        <div class="message">${_nt(n.message)}</div>
                        <div class="notif-src">${src.iconHtml || Security.escapeHtml(src.icon)} ${Security.escapeHtml(src.name)}</div>
                        ${hasActions ? '<div class="notif-actions" data-actions-for="' + n.id + '"></div>' : ''}
                        ${snoozeRow}
                    </div>
                    <div class="side">
                        <span class="time" title="${n.time.toLocaleString(getCurrentLocale())}">${_relTime(n.time)}</span>
                        <button class="notif-dismiss" data-snooze-menu="${n.id}" title="${t('notif.remind_later', 'Sonra hatırlat')}">⏰</button>
                        <button class="notif-dismiss" data-dismiss="${n.id}" title="${t('notif.dismiss', 'Kaldır')}">✕</button>
                    </div>
                </div>`;
        }

        function renderNotificationPanel() {
            const panel = document.querySelector('.notif-panel');
            if (!panel) return;
            const scrollTop = panel.querySelector('.notif-list')?.scrollTop || 0;
            const settingsOpen = panel.querySelector('.dnd-settings')?.classList.contains('open');
            const fullHistory = BerkeOS.store.notificationHistory;
            const visible = fullHistory.filter(n => !_isSnoozed(n));
            const flt = NotifPrefs.state.filter;
            const history = visible.filter(n => flt === 'all' ? true : (flt === 'critical' ? n.critical : (n.app || 'system') === flt));
            const dndActive = NotifDND.isActive();
            const s = NotifDND.state;
            const srcCounts = {};
            visible.forEach(n => { const a = n.app || 'system'; srcCounts[a] = (srcCounts[a] || 0) + 1; });
            const critCount = visible.filter(n => n.critical).length;
            const chip = (id, label, count, extra) => `<button class="notif-chip${flt === id ? ' on' : ''}" data-nfilter="${Security.escapeHtml(id)}">${label} <span>${count}</span>${extra || ''}</button>`;
            let chipsHtml = chip('all', t('notif.all', 'Tümü'), visible.length);
            if (critCount) chipsHtml += chip('critical', '❗ ' + t('notif.critical', 'Kritik'), critCount);
            Object.keys(srcCounts).forEach(a => { const l = _notifAppLabel(a); chipsHtml += chip(a, (l.iconHtml || Security.escapeHtml(l.icon)) + ' ' + Security.escapeHtml(l.name), srcCounts[a], NotifPrefs.isMuted(a) ? ' ' + _uiIcon('🔇', 'bellOff') : ''); });
            const muteBtn = (flt !== 'all' && flt !== 'critical')
                ? `<button class="notif-mute-btn" data-nmute="${Security.escapeHtml(flt)}">${NotifPrefs.isMuted(flt) ? _uiIcon('🔔', 'bell') + ' ' + t('notif.unmute', 'Bu uygulamanın sesini aç') : _uiIcon('🔇', 'bellOff') + ' ' + t('notif.mute', 'Bu uygulamayı sessize al')}</button>` : '';

            const sorted = history.slice().reverse();
            const groups = [];
            const byTitle = new Map();
            sorted.forEach(n => {
                const key = _dayLabel(n.time) + '|' + n.title;
                if (byTitle.has(key)) byTitle.get(key).items.push(n);
                else { const g = { key, day: _dayLabel(n.time), items: [n] }; byTitle.set(key, g); groups.push(g); }
            });

            let listHtml = '';
            if (!groups.length) {
                listHtml = `<div class="notif-empty">${t('notif.none_yet', 'Henüz bildirim yok')}</div>`;
            } else {
                let lastDay = null;
                groups.forEach(g => {
                    if (g.day !== lastDay) { listHtml += `<div class="notif-day">${Security.escapeHtml(g.day)}</div>`; lastDay = g.day; }
                    if (g.items.length === 1) {
                        listHtml += _notifItemHtml(g.items[0], false);
                    } else {
                        const open = _notifExpandedGroups.has(g.key);
                        const head = g.items[0];
                        const unread = g.items.filter(i => !i.read).length;
                        listHtml += `
                            <div class="notif-group${open ? ' open' : ''}" data-group="${Security.escapeHtml(g.key)}">
                                <div class="notif-group-head">
                                    <span class="icon">${_notifIconHtml(head.icon, 22, head.title)}</span>
                                    <div class="content">
                                        <div class="title">${_nt(head.title)} <span class="notif-count${unread ? ' unread' : ''}">${g.items.length}</span></div>
                                        <div class="message">${open ? '' : _nt(head.message)}</div>
                                    </div>
                                    <div class="side">
                                        <span class="time">${_relTime(head.time)}</span>
                                        <span class="chev">${open ? '▾' : '▸'}</span>
                                    </div>
                                </div>
                                ${open ? g.items.map(i => _notifItemHtml(i, true)).join('') : ''}
                            </div>`;
                    }
                });
            }

            panel.innerHTML = `
                <div class="header">
                    <h3>${t('notif.panel_title', '🔔 Bildirimler')}</h3>
                    <div class="header-actions">
                        <button class="dnd-toggle${dndActive ? ' on' : ''}" data-act="dnd" title="${t('notif.dnd', 'Rahatsız Etmeyin')}">${dndActive ? _uiIcon('🔕', 'bellOff', 16) : _uiIcon('🔔', 'bell', 16)}</button>
                        <button data-act="settings" title="${t('notif.dnd_settings', 'Rahatsız Etmeyin ayarları')}">⚙</button>
                        <button data-act="clear" title="${t('notif.clear_all', 'Tümünü temizle')}" ${fullHistory.length ? '' : 'disabled'}>🗑</button>
                        <button data-act="close" title="${t('notif.close', 'Kapat')}">✕</button>
                    </div>
                </div>
                ${dndActive ? `<div class="dnd-banner">${_uiIcon('🔕', 'bellOff')} ${t('notif.dnd_on', 'Rahatsız Etmeyin açık')} · ${Security.escapeHtml(NotifDND.reason())}</div>` : ''}
                <div class="dnd-settings${settingsOpen ? ' open' : ''}">
                    <label><input type="checkbox" data-dnd="manual" ${s.manual ? 'checked' : ''}> ${t('notif.dnd', 'Rahatsız Etmeyin')}</label>
                    <label><input type="checkbox" data-dnd="fullscreen" ${s.fullscreen ? 'checked' : ''}> ${t('notif.dnd_fullscreen', 'Tam ekran uygulama açıkken sessize al')}</label>
                    <label><input type="checkbox" data-dnd="schedule" ${s.schedule ? 'checked' : ''}> ${t('notif.dnd_schedule', 'Belirli saatlerde')}</label>
                    <div class="dnd-times">
                        <input type="time" data-dnd="start" value="${s.start}" ${s.schedule ? '' : 'disabled'}>
                        <span>–</span>
                        <input type="time" data-dnd="end" value="${s.end}" ${s.schedule ? '' : 'disabled'}>
                    </div>
                </div>
                <div class="notif-chips">${chipsHtml}</div>${muteBtn}
                <div class="notif-list">${listHtml}</div>
            `;

            panel.querySelectorAll('[data-actions-for]').forEach(box => {
                const id = Number(box.dataset.actionsFor);
                (_notifActionHandlers.get(id) || []).forEach(a => {
                    const btn = document.createElement('button');
                    btn.className = 'notif-action-btn';
                    btn.textContent = String(a.label || t('notif.action_ok', 'Tamam'));
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        runNotificationAction(id, a);
                        if (!a.keep) { dismissNotification(id); renderNotificationPanel(); }
                    };
                    box.appendChild(btn);
                });
            });

            const list = panel.querySelector('.notif-list');
            if (list) list.scrollTop = scrollTop;
        }

        function _bindNotificationPanel(panel) {
            panel.addEventListener('click', (e) => {
                const act = e.target.closest('[data-act]')?.dataset.act;
                if (act === 'close') return closeNotificationPanel();
                if (act === 'clear') { clearAllNotifications(); return renderNotificationPanel(); }
                if (act === 'dnd') return toggleDND();
                if (act === 'settings') { panel.querySelector('.dnd-settings')?.classList.toggle('open'); return; }

                const chipEl = e.target.closest('[data-nfilter]');
                if (chipEl) { NotifPrefs.state.filter = chipEl.dataset.nfilter; return renderNotificationPanel(); }
                const muteEl = e.target.closest('[data-nmute]');
                if (muteEl) { NotifPrefs.toggleMute(muteEl.dataset.nmute); return renderNotificationPanel(); }
                const sm = e.target.closest('[data-snooze-menu]');
                if (sm) { const id = Number(sm.dataset.snoozeMenu); _notifSnoozeOpen = (_notifSnoozeOpen === id) ? null : id; return renderNotificationPanel(); }
                const sn = e.target.closest('[data-snooze]');
                if (sn) { const [id, m] = sn.dataset.snooze.split(':').map(Number); return snoozeNotification(id, m); }

                const dis = e.target.closest('[data-dismiss]');
                if (dis) { dismissNotification(Number(dis.dataset.dismiss)); return renderNotificationPanel(); }

                const head = e.target.closest('.notif-group-head');
                if (head) {
                    const key = head.parentElement.dataset.group;
                    if (_notifExpandedGroups.has(key)) _notifExpandedGroups.delete(key); else _notifExpandedGroups.add(key);
                    return renderNotificationPanel();
                }
            });
            panel.addEventListener('change', (e) => {
                const k = e.target.dataset?.dnd;
                if (!k) return;
                if (e.target.type === 'checkbox') NotifDND.state[k] = e.target.checked;
                else if (/^\d\d:\d\d$/.test(e.target.value)) NotifDND.state[k] = e.target.value;
                NotifDND.save();
                renderNotificationPanel();
            });
        }

        let _notifPanelOutsideHandler = null;
        let _notifPanelTicker = null;

        function closeNotificationPanel() {
            document.querySelector('.notif-panel')?.remove();
            if (_notifPanelOutsideHandler) {
                document.removeEventListener('click', _notifPanelOutsideHandler);
                _notifPanelOutsideHandler = null;
            }
            clearInterval(_notifPanelTicker);
            _notifPanelTicker = null;
        }

        function showNotificationPanel() {
            if (document.querySelector('.notif-panel')) { closeNotificationPanel(); return; }

            document.querySelectorAll('#notification-container .notification').forEach(_dismissToast);

            const panel = document.createElement('div');
            panel.className = 'notif-panel';
            document.body.appendChild(panel);
            _bindNotificationPanel(panel);

            BerkeOS.store.notificationHistory.forEach(n => { n.read = true; });
            _persistNotifHistory();
            updateNotifBell();
            renderNotificationPanel();

            _notifPanelTicker = setInterval(() => {
                if (!document.querySelector('.notif-panel')) return closeNotificationPanel();
                if (panel.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
                renderNotificationPanel();
            }, 30000);

            setTimeout(() => {
                _notifPanelOutsideHandler = function(e) {
                    if (e.composedPath().includes(panel) || e.target.closest('.notification-bell')) return;
                    closeNotificationPanel();
                };
                document.addEventListener('click', _notifPanelOutsideHandler);
            }, 10);
        }

        _loadNotifHistory();
        document.addEventListener('DOMContentLoaded', updateNotifBell);
        if (document.readyState !== 'loading') updateNotifBell();
        BerkeIdle.every(updateNotifBell, 15000);
