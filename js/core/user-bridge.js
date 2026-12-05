
        const UserBridge = {
            CHANNEL_NAME: 'berkeos-userbridge',
            INBOX_KEY_PREFIX: 'berkeos_userbridge_inbox_',
            _channel: null,
            _tabId: null,

            get supported() {
                return typeof BroadcastChannel !== 'undefined';
            },
            get me() {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : 'Berke';
            },

            init: function() {
                if (!this.supported) return;
                this._channel = new BroadcastChannel(this.CHANNEL_NAME);
                this._tabId = 'ub_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
                this._channel.onmessage = (ev) => this._handle(ev.data);
                this._renderInboxBadge();
            },

            sendMessage: function(toUser, text) {
                if (!toUser || !text || !text.trim()) return false;
                const msg = {
                    kind: 'message',
                    id: 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                    from: this.me,
                    to: toUser,
                    text: text.trim(),
                    time: new Date().toISOString(),
                    tabId: this._tabId
                };
                this._deliver(msg);
                return true;
            },

            sendFile: function(toUser, filename, content, mime) {
                if (!toUser || !filename) return false;
                const msg = {
                    kind: 'file',
                    id: 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                    from: this.me,
                    to: toUser,
                    filename, content: content || '', mime: mime || 'text/plain',
                    time: new Date().toISOString(),
                    tabId: this._tabId
                };
                this._deliver(msg);
                return true;
            },

            _deliver: function(msg) {
                this._send(msg);
                this._storeInInbox(msg);
            },

            _send: function(payload) {
                if (!this._channel) return;
                try { this._channel.postMessage(payload); } catch (e) {  }
            },

            _handle: function(data) {
                if (!data || data.tabId === this._tabId) return;
                if (data.to !== this.me) return;
                if (data.kind === 'message') this._onIncomingMessage(data);
                else if (data.kind === 'file') this._onIncomingFile(data);
            },

            _inboxKey: function(username) { return this.INBOX_KEY_PREFIX + username; },

            _storeInInbox: function(msg) {
                try {
                    const key = this._inboxKey(msg.to);
                    const list = JSON.parse(localStorage.getItem(key) || '[]');
                    list.push(msg);
                    if (list.length > 200) list.shift();
                    localStorage.setItem(key, JSON.stringify(list));
                } catch (e) {  }
            },

            getInbox: function(username) {
                try { return JSON.parse(localStorage.getItem(this._inboxKey(username || this.me)) || '[]'); }
                catch (e) { return []; }
            },

            clearInbox: function(username) {
                try { localStorage.removeItem(this._inboxKey(username || this.me)); } catch (e) {}
                this._renderInboxBadge();
            },

            markRead: function(username) {
                try {
                    const key = this._inboxKey(username || this.me);
                    const list = JSON.parse(localStorage.getItem(key) || '[]').map(m => ({ ...m, read: true }));
                    localStorage.setItem(key, JSON.stringify(list));
                } catch (e) {}
                this._renderInboxBadge();
            },

            unreadCount: function(username) {
                return this.getInbox(username).filter(m => !m.read).length;
            },

            _onIncomingMessage: function(data) {
                this._renderInboxBadge();
                if (typeof showNotification === 'function') {
                    showNotification('💬 ' + data.from, data.text, '💬');
                }
            },

            _onIncomingFile: async function(data) {
                this._renderInboxBadge();
                try {
                    if (typeof VirtualFS !== 'undefined') {
                        const savedPath = VirtualFS.currentPath.slice();
                        VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'İndirilenler'];
                        if (!VirtualFS.getCurrentDir()) {
                            VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü'];
                        }
                        let finalName = data.filename, i = 1;
                        while (VirtualFS.getCurrentDir()?.children?.[finalName]) {
                            finalName = data.filename.replace(/(\.[^.]*)?$/, (m) => ` (${i++})${m || ''}`);
                        }
                        VirtualFS.createFile(finalName, data.content);
                        VirtualFS.currentPath = savedPath;
                        if (typeof renderDesktopIcons === 'function') renderDesktopIcons();
                    }
                } catch (e) {  }
                if (typeof showNotification === 'function') {
                    showNotification('📥 ' + data.from, (data.filename || 'Dosya') + ' gönderdi', '📥');
                }
            },

            _renderInboxBadge: function() {
                let el = document.getElementById('userbridge-tray-icon');
                const grid = document.getElementById('tray-overflow-grid');
                if (!grid) return;
                const count = this.unreadCount();
                if (!el) {
                    const cell = document.createElement('div');
                    cell.className = 'tray-overflow-cell';
                    cell.id = 'userbridge-tray-cell';
                    el = document.createElement('span');
                    el.className = 'tray-item';
                    el.id = 'userbridge-tray-icon';
                    cell.appendChild(el);
                    const label = document.createElement('span');
                    label.className = 'tray-overflow-label';
                    label.textContent = t('tray.messages', 'Mesajlar');
                    cell.appendChild(label);
                    cell.onclick = () => { (typeof UserBridge !== 'undefined') && UserBridge.openInboxUI(); if (typeof toggleTrayOverflow === 'function') toggleTrayOverflow(null, true); };
                    grid.appendChild(cell);
                }
                (function(el,n){el.setAttribute('data-icon',n);try{el.innerHTML=IconSettings.render(n,{size:16});}catch(e){}})(el,'message');
                el.style.display = 'inline-flex';
                el.title = count > 0 ? t('tray.msgs_unread', '{n} okunmamış kullanıcı mesajı', { n: count }) : t('tray.msgs_none', 'Kullanıcılar arası mesaj yok');
                el.style.opacity = count > 0 ? '1' : '0.35';
            },

            openInboxUI: function() {
                let overlay = document.getElementById('userbridge-modal');
                if (!overlay) {
                    overlay = document.createElement('div');
                    overlay.id = 'userbridge-modal';
                    overlay.className = 'ad-box-overlay';
                    document.body.appendChild(overlay);
                }
                overlay.classList.add('active');
                this.markRead();
                const users = (typeof SystemUsers !== 'undefined' ? SystemUsers.getAll() : [])
                    .filter(u => u.name !== this.me);
                const inbox = this.getInbox().slice().reverse();
                overlay.innerHTML = `
                    <div class="ad-box glass">
                        <div class="ad-header">
                            <div class="ad-title">💬 Kullanıcılar Arası Mesaj</div>
                            <button class="ad-close" onclick="document.getElementById('userbridge-modal').classList.remove('active')">✕</button>
                        </div>
                        <div class="ad-body ad-body-col">
                            <select id="ub-target-user">
                                ${users.map(u => `<option value="${Security.escapeHtml(u.name)}">${Security.escapeHtml(u.name)}</option>`).join('')}
                            </select>
                            <textarea id="ub-msg-text" placeholder="Mesaj yaz..." class="ad-code-area" style="min-height:60px;"></textarea>
                            <button class="ad-copy-btn" onclick="UserBridge._sendFromUI()">📤 Gönder</button>
                            <div class="ad-step-label" style="margin-top:10px;">Gelen Kutusu</div>
                            <div style="max-height:220px;overflow-y:auto;">
                                ${inbox.length ? inbox.map(m => `
                                    <div class="ad-status" style="text-align:left;">
                                        <b>${Security.escapeHtml(m.from)}</b> ${m.kind === 'file' ? '📎 ' + Security.escapeHtml(m.filename) : Security.escapeHtml(m.text)}
                                        <div style="opacity:.6;font-size:11px;">${new Date(m.time).toLocaleString()}</div>
                                    </div>`).join('') : '<div class="ad-status">Henüz mesaj yok.</div>'}
                            </div>
                        </div>
                    </div>
                `;
            },

            _sendFromUI: function() {
                const to = document.getElementById('ub-target-user')?.value;
                const text = document.getElementById('ub-msg-text')?.value;
                if (!to || !text || !text.trim()) return;
                this.sendMessage(to, text);
                document.getElementById('ub-msg-text').value = '';
                this.openInboxUI();
            }
        };

        window.UserBridge = UserBridge;

        if (typeof AirDrop !== 'undefined') {
            const origRenderHome = AirDrop._renderHome.bind(AirDrop);
            AirDrop._renderHome = function() {
                origRenderHome();
                const box = document.querySelector('#airdrop-modal .ad-header .ad-title');
                if (box && typeof SystemUsers !== 'undefined') {
                    box.textContent += ' — ' + SystemUsers.getActiveUsername() + ' olarak';
                }
            };
        }
