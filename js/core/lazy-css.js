
const LazyCss = {
    base: 'css/lazy/',
    _defs: {},
    _ok: {},
    _mo: null,
    _idleStarted: false,

    register: function (name, opts) {
        opts = opts || {};
        this._defs[name] = {
            href: opts.href || (this.base + name + '.css'),
            trigger: opts.trigger || '',
            idle: !!opts.idle
        };
    },

    href: function (name) {
        const d = this._defs[name];
        if (!d) throw new Error('LazyCss: bilinmeyen parça: ' + name);
        return d.href;
    },
    hrefs: function () {
        return Array.prototype.slice.call(arguments).map((n) => this.href(n));
    },

    isLoaded: function (name) {
        const d = this._defs[name];
        return !!(d && this._ok[d.href]);
    },

    _onLoaded: function (href) { this._ok[href] = true; },

    ensure: function (names) {
        if (!Array.isArray(names)) names = [names];
        const jobs = [];
        names.forEach((n) => {
            const d = this._defs[n];
            if (!d) { console.warn('LazyCss: bilinmeyen parça:', n); return; }
            if (this._ok[d.href]) return;
            jobs.push(LazyLoader.loadCss(d.href));
        });
        return jobs.length ? Promise.all(jobs).then(() => undefined) : Promise.resolve();
    },

    startIdle: function () {
        if (this._idleStarted) return;
        this._idleStarted = true;
        const conn = navigator.connection;
        if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
        const queue = Object.keys(this._defs).filter((n) => this._defs[n].idle && !this.isLoaded(n));
        const idle = window.requestIdleCallback
            ? (fn) => window.requestIdleCallback(fn, { timeout: 4000 })
            : (fn) => setTimeout(fn, 250);
        const next = () => {
            const n = queue.shift();
            if (!n) return;
            this.ensure(n).then(() => idle(next));
        };
        idle(next);
    },

    _watch: function () {
        if (this._mo || typeof MutationObserver === 'undefined') return;
        const self = this;
        const pending = () => Object.keys(self._defs).filter((n) => self._defs[n].trigger && !self.isLoaded(n));
        if (!pending().length) return;
        const test = (el, list) => {
            for (const n of list) {
                const sel = self._defs[n].trigger;
                try { if (el.matches(sel) || el.querySelector(sel)) self.ensure(n); } catch (e) {  }
            }
        };
        this._mo = new MutationObserver((recs) => {
            const list = pending();
            if (!list.length) { self._mo.disconnect(); self._mo = null; return; }
            for (const r of recs) {
                if (r.type === 'attributes') {
                    if (r.target.nodeType === 1) test(r.target, list);
                } else {
                    r.addedNodes.forEach((nd) => { if (nd.nodeType === 1) test(nd, list); });
                }
            }
        });
        this._mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    },

    init: function () {
        this._watch();
        const go = () => setTimeout(() => this.startIdle(), 3000);
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', go, { once: true });
    }
};
window.LazyCss = LazyCss;

LazyCss.register('recovery');
LazyCss.register('settings');
LazyCss.register('tmachine');
LazyCss.register('youtube');
LazyCss.register('terminal');
LazyCss.register('code-extras');
LazyCss.register('setup');
LazyCss.register('ai-widget');
LazyCss.register('airdrop',      { idle: true, trigger: '#airdrop-modal, .ad-box-overlay' });
LazyCss.register('fileversion',  { idle: true, trigger: '#fileversion-modal' });
LazyCss.register('taskview',     { idle: true, trigger: '#vd-flyout, .vd-flyout, #alt-tab-overlay, .vd-card, .vd-add-card' });
LazyCss.register('widget-tools', { idle: true, trigger: '#desktop-widgets, #widget-edit-toolbar, .widget-board' });
LazyCss.register('netpanel',     { idle: true, trigger: '.net-panel' });
LazyCss.register('installer',    { idle: true, trigger: '.gi-modal, #game-installer-modal, .gi-box, .gi-hint' });

LazyCss.init();
