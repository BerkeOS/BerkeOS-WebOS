
const AppPermissions = {
    KEY: 'berkeos_app_permissions',
    LAST_KEY: 'berkeos_app_permissions_last',

    KINDS: {
        camera:     { icon: '📷', key: 'perm.kind_camera',     fb: 'Kamera' },
        microphone: { icon: '🎤', key: 'perm.kind_microphone', fb: 'Mikrofon' },
        screen:     { icon: '🖥️', key: 'perm.kind_screen',     fb: 'Ekran' },
        location:   { icon: '📍', key: 'perm.kind_location',   fb: 'Konum' }
    },

    APPS: {
        camera:         { key: 'perm.app_camera',         fb: 'Kamera',          icon: '📷', kinds: ['camera', 'microphone'] },
        screenrecorder: { key: 'perm.app_screenrecorder', fb: 'Ekran Kaydedici', icon: '🎥', kinds: ['screen'] },
        snipping:       { key: 'perm.app_snipping',       fb: 'Ekran Yakalama',  icon: '✂️', kinds: ['screen'] },
        berkeai:        { key: 'perm.app_berkeai',        fb: 'BerkeAI (Ekran Görme, Sesle Yazma)', icon: '🧠', kinds: ['screen', 'microphone'] },
        voice:          { key: 'perm.app_voice',          fb: 'Sesli Komut',     icon: '🎙️', kinds: ['microphone'] },
        youtube:        { key: 'perm.app_youtube',        fb: 'YouTube (Sesli Arama)', icon: '📺', kinds: ['microphone'] },
        weather:        { key: 'perm.app_weather',        fb: 'Hava Durumu',     icon: '🌤️', kinds: ['location'] }
    },

    _active: [],
    _seq: 0,
    _poll: null,

    _storageKey: function(base) {
        return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(base) : base;
    },
    _read: function(base) {
        try {
            const v = JSON.parse(localStorage.getItem(this._storageKey(base)) || '{}');
            return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
        } catch (e) { return {}; }
    },
    _write: function(base, obj) {
        try { localStorage.setItem(this._storageKey(base), JSON.stringify(obj)); } catch (e) {}
    },

    appName: function(appId) {
        const a = this.APPS[appId];
        return a ? t(a.key, a.fb) : String(appId);
    },
    kindName: function(kind) {
        const k = this.KINDS[kind];
        return k ? t(k.key, k.fb) : String(kind);
    },

    get: function(appId, kind) {
        const v = (this._read(this.KEY)[appId] || {})[kind];
        return (v === 'allow' || v === 'deny') ? v : 'ask';
    },

    LOG_KEY: 'berkeos_perm_log',
    _log: function(appId, kind, ev) {
        const log = this._readLog();
        log.push({ t: Date.now(), a: appId, k: kind, e: ev });
        while (log.length > 200) log.shift();
        try { localStorage.setItem(this._storageKey(this.LOG_KEY), JSON.stringify(log)); } catch (e) {}
    },
    _readLog: function() {
        try { const v = JSON.parse(localStorage.getItem(this._storageKey(this.LOG_KEY)) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    },
    clearLog: function() { try { localStorage.removeItem(this._storageKey(this.LOG_KEY)); } catch (e) {} },

    set: function(appId, kind, value) {
        if (!this.APPS[appId] || !this.KINDS[kind]) return;
        this._log(appId, kind, value === 'allow' ? 'allow' : value === 'deny' ? 'deny' : 'ask');
        const all = this._read(this.KEY);
        all[appId] = all[appId] || {};
        if (value === 'allow' || value === 'deny') all[appId][kind] = value;
        else delete all[appId][kind];
        this._write(this.KEY, all);
        if (value === 'deny') this.stopActive(appId, kind);
    },

    resetAll: function() {
        this._write(this.KEY, {});
    },

    resetApp: function(appId) {
        const all = this._read(this.KEY);
        if (!(appId in all)) return false;
        delete all[appId];
        this._write(this.KEY, all);
        return true;
    },

    registerDynamicApp: function(appId, name, icon, kinds) {
        const validKinds = (kinds || []).filter(k => this.KINDS[k]);
        if (!validKinds.length) return;
        this.APPS[appId] = { key: null, fb: String(name || appId), icon: icon || '📦', kinds: validKinds };
    },
    unregisterDynamicApp: function(appId) {
        delete this.APPS[appId];
        const all = this._read(this.KEY);
        if (all[appId]) { delete all[appId]; this._write(this.KEY, all); }
        const last = this._read(this.LAST_KEY);
        if (last[appId]) { delete last[appId]; this._write(this.LAST_KEY, last); }
    },

    lastUsed: function(appId, kind) {
        const ts = (this._read(this.LAST_KEY)[appId] || {})[kind];
        return ts ? new Date(ts) : null;
    },

    _markUsed: function(appId, kind) {
        this._log(appId, kind, 'use');
        const all = this._read(this.LAST_KEY);
        all[appId] = all[appId] || {};
        all[appId][kind] = Date.now();
        this._write(this.LAST_KEY, all);
    },

    request: async function(appId, kinds) {
        const result = {};
        const toAsk = [];
        kinds.forEach(k => {
            const s = this.get(appId, k);
            if (s === 'allow') result[k] = true;
            else if (s === 'deny') result[k] = false;
            else toAsk.push(k);
        });

        if (toAsk.length) {
            const choice = await osDialog({
                icon: '🔐',
                title: t('perm.prompt_title', '{app} erişim istiyor', { app: this.appName(appId) }),
                message: t('perm.prompt_body', '{app} şunları kullanmak istiyor:', { app: this.appName(appId) }),
                lines: toAsk.map(k => `${this.KINDS[k].icon} ${this.kindName(k)}`),
                buttons: [
                    { label: t('perm.deny_once', 'Reddet'), value: 'deny' },
                    { label: t('perm.allow_once', 'Bir kez izin ver'), value: 'once' },
                    { label: t('perm.allow_always', 'Her zaman izin ver'), value: 'always', variant: 'primary' }
                ],
                cancelValue: 'deny'
            });
            toAsk.forEach(k => {
                result[k] = (choice === 'once' || choice === 'always');
                if (choice === 'always') this.set(appId, k, 'allow');
            });
        }

        const denied = kinds.filter(k => !result[k]);
        if (denied.length) {
            showNotification(
                t('perm.denied_title', '🔒 İzin reddedildi'),
                t('perm.denied_msg', '{app} için {kinds} izni verilmedi. Ayarlar > Gizlilik ve Güvenlik\'ten değiştirebilirsin.',
                    { app: this.appName(appId), kinds: denied.map(k => this.kindName(k)).join(', ') }),
                '🔒', true
            );
        }
        return result;
    },

    track: function(appId, kind, opts) {
        opts = opts || {};
        const entry = {
            id: ++this._seq, appId, kind, since: Date.now(),
            stream: opts.stream || null,
            stop: typeof opts.stop === 'function' ? opts.stop : null
        };
        this._active.push(entry);
        this._markUsed(appId, kind);
        this._startPolling();
        this.updateIndicator();
        return () => this.untrack(entry.id);
    },

    untrack: function(id) {
        const i = this._active.findIndex(e => e.id === id);
        if (i >= 0) this._active.splice(i, 1);
        if (!this._active.length) this._stopPolling();
        this.updateIndicator();
        if (document.getElementById('perm-panel')) this.renderPanel();
    },

    getActive: function(appId, kind) {
        return this._active.filter(e => (!appId || e.appId === appId) && (!kind || e.kind === kind));
    },

    stopActive: function(appId, kind) {
        this.getActive(appId, kind).forEach(e => {
            try {
                if (e.stop) e.stop();
                else if (e.stream) e.stream.getTracks().forEach(tr => tr.stop());
            } catch (err) { console.error('İzin kullanımı durdurulamadı:', err); }
            this.untrack(e.id);
        });
    },

    _startPolling: function() {
        if (this._poll) return;
        this._poll = setInterval(() => {
            this._active.slice().forEach(e => {
                if (e.stream) {
                    const tracks = e.stream.getTracks();
                    if (!tracks.length || tracks.every(tr => tr.readyState === 'ended')) this.untrack(e.id);
                }
            });
        }, 1000);
    },
    _stopPolling: function() {
        clearInterval(this._poll);
        this._poll = null;
    },

    updateIndicator: function() {
        const el = document.getElementById('privacy-indicator');
        if (!el) return;
        const cell = document.getElementById('privacy-indicator-cell') || el;
        const kinds = [...new Set(this._active.map(e => e.kind))];
        if (!kinds.length) { cell.style.display = 'none'; el.innerHTML = ''; return; }
        cell.style.display = '';
        el.innerHTML = TrayIcons.shield;
        const list = this._active.map(e => `${this.appName(e.appId)} (${this.kindName(e.kind)})`).join(', ');
        el.title = t('perm.indicator_title', 'Kullanımda: {list}', { list });
    },

    _relative: function(date) {
        if (!date) return t('perm.never_used', 'Hiç kullanılmadı');
        const diff = Math.round((date.getTime() - Date.now()) / 1000), abs = Math.abs(diff);
        let when;
        try {
            const rtf = new Intl.RelativeTimeFormat(getCurrentLocale(), { numeric: 'auto' });
            when = abs < 60 ? rtf.format(0, 'second')
                : abs < 3600 ? rtf.format(Math.round(diff / 60), 'minute')
                : abs < 86400 ? rtf.format(Math.round(diff / 3600), 'hour')
                : rtf.format(Math.round(diff / 86400), 'day');
        } catch (e) { when = date.toLocaleString(getCurrentLocale()); }
        return t('perm.last_used', 'Son kullanım: {when}', { when });
    },

    renderPanelHtml: function() {
        const esc = Security.escapeHtml;
        const cards = Object.keys(this.APPS).map(appId => {
            const app = this.APPS[appId];
            const rows = app.kinds.map(kind => {
                const cur = this.get(appId, kind);
                const active = this.getActive(appId, kind).length > 0;
                const opt = (v, label) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
                return `
                    <div class="perm-row">
                        <div class="perm-row-main">
                            <span class="perm-kind">${this.KINDS[kind].icon} ${esc(this.kindName(kind))}</span>
                            <span class="perm-sub">${active
                                ? `<span class="perm-live">● ${esc(t('perm.in_use', 'Şu an kullanılıyor'))}</span>`
                                : esc(this._relative(this.lastUsed(appId, kind)))}</span>
                        </div>
                        ${active ? `<button class="perm-stop" data-perm-stop="${esc(appId)}|${esc(kind)}">${esc(t('perm.stop', 'Durdur'))}</button>` : ''}
                        <select class="perm-select" data-perm-app="${esc(appId)}" data-perm-kind="${esc(kind)}">
                            ${opt('ask', t('perm.ask', 'Sor'))}${opt('allow', t('perm.allow', 'İzin ver'))}${opt('deny', t('perm.deny', 'Reddet'))}
                        </select>
                    </div>`;
            }).join('');
            return `<div class="perm-card"><div class="perm-card-title">${(typeof app.icon === 'string' && /^data:image\/(png|jpeg|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(app.icon)) ? `<img src="${app.icon}" alt="" style="width:16px;height:16px;vertical-align:middle">` : esc(app.icon)} ${esc(this.appName(appId))}</div>${rows}</div>`;
        }).join('');
        return `
            <div class="settings-section" id="perm-panel">
                <h4>${IconSettings.render('lock', {size:16})} ${esc(t('perm.title', 'Uygulama İzinleri'))}</h4>
                <p style="color:#888;font-size:12px;">${esc(t('perm.desc', 'Kamera, mikrofon ve ekran paylaşımını kullanan uygulamalar. BerkeOS izni burada yönetilir; tarayıcı ayrıca kendi iznini de ister.'))}</p>
                <div class="perm-cards">${cards}</div>
                ${this._logHtml(esc)}
                <button class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:10px;" data-perm-reset="1">↺ ${esc(t('perm.reset_all', 'Tüm izinleri sıfırla'))}</button>
            </div>`;
    },

    _logHtml: function(esc) {
        const log = this._readLog().slice(-60).reverse();
        const evTxt = { use: tl('l.app_permissions.used'), allow: tl('l.app_permissions.allowed'), deny: tl('l.app_permissions.denied'), ask: tl('l.app_permissions.set_to_ask') };
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        const rows = log.map(r => `<div style="display:flex;gap:8px;font-size:12px;padding:2px 0;border-bottom:1px solid rgba(255,255,255,.06)"><span style="opacity:.55;min-width:112px">${esc(new Date(r.t).toLocaleString(loc, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))}</span><span>${esc(this.appName(r.a))} · ${esc(this.kindName(r.k))} · <b>${esc(evTxt[r.e] || r.e)}</b></span></div>`).join('');
        return `<details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px">📜 ${esc(tl('l.app_permissions.permission_log'))} (${log.length})</summary><div style="max-height:200px;overflow:auto;margin-top:6px">${rows || `<div style="opacity:.6;font-size:12px">${esc(tl('l.app_permissions.no_entries'))}</div>`}</div><button class="btn-secondary" style="padding:4px 10px;font-size:11px;margin-top:6px" data-perm-clearlog="1">${esc(tl('l.app_permissions.clear_log'))}</button></details>`;
    },

    renderPanel: function() {
        const host = document.getElementById('perm-panel');
        if (!host) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = this.renderPanelHtml();
        host.replaceWith(tmp.firstElementChild);
    },

    wirePanel: function(root) {
        if (!root || root._permWired) return;
        root._permWired = true;
        root.addEventListener('change', e => {
            const sel = e.target.closest('.perm-select');
            if (!sel) return;
            this.set(sel.dataset.permApp, sel.dataset.permKind, sel.value);
            this.renderPanel();
        });
        root.addEventListener('click', e => {
            const stop = e.target.closest('[data-perm-stop]');
            if (stop) {
                const [appId, kind] = stop.dataset.permStop.split('|');
                this.stopActive(appId, kind);
                this.renderPanel();
                return;
            }
            if (e.target.closest('[data-perm-clearlog]')) { this.clearLog(); this.renderPanel(); return; }
            if (e.target.closest('[data-perm-reset]')) {
                this.resetAll();
                this.renderPanel();
            }
        });
    }
};
