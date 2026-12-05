
const IdleLock = {
    KEY_MIN: 'berkeos_autolock_min',
    KEY_PW: 'berkeos_lock_require_pw',
    OPTIONS: [0, 1, 2, 5, 10, 15, 30, 60],
    CHECK_MS: 5000,

    _last: Date.now(),
    _timer: null,

    getMinutes: function() {
        const v = parseInt(localStorage.getItem(this.KEY_MIN), 10);
        return this.OPTIONS.includes(v) ? v : 0;
    },
    setMinutes: function(min) {
        const v = this.OPTIONS.includes(Number(min)) ? Number(min) : 0;
        try { localStorage.setItem(this.KEY_MIN, String(v)); } catch (e) {}
        this._last = Date.now();
    },

    getRequirePassword: function() {
        return localStorage.getItem(this.KEY_PW) !== 'false';
    },
    setRequirePassword: function(on) {
        try { localStorage.setItem(this.KEY_PW, on ? 'true' : 'false'); } catch (e) {}
    },

    requiresPassword: function() {
        if (!this.getRequirePassword()) return false;
        if (typeof SystemUsers === 'undefined') return false;
        return SystemUsers.hasPassword(SystemUsers.getActiveUsername());
    },

    _touch: function() { this._last = Date.now(); },

    _desktopReady: function() {
        const tb = document.getElementById('taskbar');
        return localStorage.getItem('berkeos_installed') === 'true' && !!tb && tb.classList.contains('active');
    },

    _busy: function() {
        const playing = Array.from(document.querySelectorAll('video'))
            .some(v => !v.paused && !v.ended && v.readyState > 2);
        if (playing) return true;
        return typeof AppPermissions !== 'undefined' && AppPermissions.getActive().length > 0;
    },

    _tick: function() {
        const min = this.getMinutes();
        if (!min) return;
        if (!this._desktopReady()) return;
        if (document.getElementById('lock-screen-overlay') || document.getElementById('switch-user-overlay')) return;
        if (this._busy()) { this._touch(); return; }
        if (Date.now() - this._last >= min * 60000) {
            this._touch();
            if (typeof lockScreen === 'function') lockScreen({ auto: true });
        }
    },

    start: function() {
        if (this._timer) return;
        ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'pointerdown']
            .forEach(ev => document.addEventListener(ev, () => this._touch(), { passive: true, capture: true }));
        this._timer = setInterval(() => this._tick(), this.CHECK_MS);
    }
};

IdleLock.start();
