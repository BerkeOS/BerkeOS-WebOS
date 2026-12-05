
const FocusMode = {
    KEY: 'berkeos_focus_mode',
    state: { until: 0, hideWidgets: true },
    _pomodoro: false,
    _endTimer: null,
    _tick: null,
    _loaded: false,

    _load: function () {
        if (this._loaded) return;
        this._loaded = true;
        const raw = (typeof LiteStore !== 'undefined') ? LiteStore.get(this.KEY, null) : null;
        if (raw && typeof raw === 'object') {
            const u = Number(raw.until);
            this.state.until = (isFinite(u) && u > Date.now()) ? u : 0;
            if (typeof raw.hideWidgets === 'boolean') this.state.hideWidgets = raw.hideWidgets;
        }
    },
    _save: function () {
        if (typeof LiteStore !== 'undefined') LiteStore.set(this.KEY, this.state);
    },

    init: function () {
        this._load();
        this._arm();
        this._sync();
    },

    isActive: function () {
        this._load();
        return this._pomodoro || this.state.until > Date.now();
    },
    remainingMs: function () {
        this._load();
        const r = this.state.until - Date.now();
        return r > 0 ? r : null;
    },
    reasonText: function () {
        const r = this.remainingMs();
        if (this._pomodoro && r == null) return tl('l.focus_mode.focus_mode_pomodoro');
        if (r != null) return tl('l.focus_mode.focus_mode') + ' · ' + this.fmt(r);
        return tl('l.focus_mode.focus_mode');
    },
    fmt: function (ms) {
        const s = Math.max(0, Math.ceil(ms / 1000));
        const m = Math.floor(s / 60), ss = s % 60;
        return String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
    },

    start: function (minutes) {
        this._load();
        const m = Math.max(1, Math.min(480, Math.round(Number(minutes) || 25)));
        this.state.until = Date.now() + m * 60000;
        this._save();
        this._arm();
        this._sync();
        if (typeof showNotification === 'function') {
            showNotification(
                '🎯 ' + tl('l.focus_mode.focus_mode_on'),
                tl('l.focus_mode.notifications_are_muted_for_m_minutes', { m }),
                '🎯', true, { urgent: true }
            );
        }
    },

    stop: function (naturalEnd) {
        this._load();
        const wasActive = this.isActive();
        this.state.until = 0;
        this._pomodoro = false;
        this._save();
        this._arm();
        this._sync();
        if (wasActive && naturalEnd && typeof showNotification === 'function') {
            showNotification(
                '🎯 ' + tl('l.focus_mode.focus_session_finished'),
                tl('l.focus_mode.focus_mode_is_off_notifications_are'),
                '🎯', false, { urgent: true }
            );
        }
    },

    toggle: function (defaultMinutes) {
        if (this.isActive()) this.stop(); else this.start(defaultMinutes || 25);
    },

    setPomodoro: function (on) {
        this._load();
        on = !!on;
        if (this._pomodoro === on) return;
        this._pomodoro = on;
        this._sync();
    },

    setHideWidgets: function (on) {
        this._load();
        this.state.hideWidgets = !!on;
        this._save();
        this._sync();
    },

    _arm: function () {
        clearTimeout(this._endTimer);
        clearInterval(this._tick);
        this._endTimer = null; this._tick = null;
        const r = this.state.until - Date.now();
        if (r <= 0) { if (this.state.until) { this.state.until = 0; this._save(); } return; }
        this._endTimer = setTimeout(() => {
            this._endTimer = null;
            if (this.state.until && this.state.until <= Date.now() + 500) this.stop(true);
            else this._arm();
        }, r + 50);
        this._tick = setInterval(() => this._emit(), 1000);
    },

    _sync: function () {
        const on = this.isActive();
        document.body.classList.toggle('focus-mode', on);
        document.body.classList.toggle('focus-hide-widgets', on && this.state.hideWidgets);
        try { if (typeof updateNotifBell === 'function') updateNotifBell(); } catch (e) {}
        try { if (document.querySelector('.notif-panel') && typeof renderNotificationPanel === 'function') renderNotificationPanel(); } catch (e) {}
        this._emit();
    },
    _emit: function () {
        document.dispatchEvent(new CustomEvent('focus-mode-change', { detail: { active: this.isActive() } }));
    }
};
window.FocusMode = FocusMode;

document.addEventListener('DOMContentLoaded', () => { setTimeout(() => FocusMode.init(), 2400); });
