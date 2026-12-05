
function L(tr, en, de, fr) {
    const lang = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
    if (lang === 'de') return de || en || tr;
    if (lang === 'fr') return fr || en || tr;
    if (lang === 'en') return en || tr;
    return tr;
}
window.L = L;

const LiteUI = {
    esc: function(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    notify: function(title, msg, icon, silent, opts) {
        if (typeof showNotification === 'function') return showNotification(title, msg, icon || '✨', !!silent, opts || {});
    },
    fmtSize: function(bytes) {
        if (!isFinite(bytes)) return '—';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
        return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
    },
    fmtTime: function(ts) {
        try { return new Date(ts).toLocaleString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR'); }
        catch (e) { return String(ts); }
    },
    uid: function(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },
    ask: function(opts) {
        return new Promise(resolve => {
            const ov = document.createElement('div');
            ov.className = 'lite-modal-ov';
            ov.innerHTML = `
                <div class="lite-modal" role="dialog" aria-modal="true">
                    <div class="lite-modal-title">${LiteUI.esc(opts.title || '')}</div>
                    ${opts.message ? `<div class="lite-modal-msg">${LiteUI.esc(opts.message)}</div>` : ''}
                    ${opts.input !== undefined ? `<input class="lite-input" type="text" value="${LiteUI.esc(opts.input)}" placeholder="${LiteUI.esc(opts.placeholder || '')}">` : ''}
                    <div class="lite-modal-btns">
                        <button class="lite-btn" data-r="cancel">${tl('l.lite2_core.cancel')}</button>
                        <button class="lite-btn primary" data-r="ok">${LiteUI.esc(opts.okLabel || tl('l.lite2_core.ok'))}</button>
                    </div>
                </div>`;
            document.body.appendChild(ov);
            const input = ov.querySelector('input');
            const done = (ok) => {
                const val = input ? input.value.trim() : true;
                ov.remove();
                resolve(ok ? (input ? val : true) : null);
            };
            ov.addEventListener('click', e => {
                const r = e.target.closest('[data-r]');
                if (r) done(r.dataset.r === 'ok');
                else if (e.target === ov) done(false);
            });
            ov.addEventListener('keydown', e => {
                if (e.key === 'Enter') done(true);
                if (e.key === 'Escape') done(false);
            });
            (input || ov.querySelector('[data-r="ok"]')).focus();
            if (input) input.select();
        });
    }
};
window.LiteUI = LiteUI;

const LiteStore = {
    key: function(k) { return (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(k) : k; },
    get: function(k, def) {
        try {
            const raw = localStorage.getItem(this.key(k));
            return raw == null ? def : JSON.parse(raw);
        } catch (e) { return def; }
    },
    set: function(k, v) {
        try { localStorage.setItem(this.key(k), JSON.stringify(v)); return true; }
        catch (e) { return false; }
    }
};
window.LiteStore = LiteStore;

const LiteApps = {
    _reg: {},
    register: function(id, def) { this._reg[id] = def; },
    has: function(id) { return !!this._reg[id]; },
    setup: function(id, win) {
        const d = this._reg[id];
        if (d && d.setup) {
            const body = win.querySelector('.window-body');
            if (body) { body.style.padding = '0'; body.style.overflow = 'hidden'; }
            try { d.setup(win, body); } catch (e) { console.error('LiteApps setup hatası:', id, e); }
            if (body && this.GAME_FIT.indexOf(id) !== -1) this._gameFit(body);
        }
    },
    GAME_FIT: ['battleship', 'connect4', 'dama', 'hangman', 'mafia', 'memory', 'reversi', 'rps', 'tavla', 'tombala', 'wordle', 'xox'],
    gameFit: function(body) { if (body) this._gameFit(body); },
    _gameFit: function(body) {
        if (body._gzStop) return;
        body.classList.add('gz-body');
        let raf = 0;
        const fit = () => {
            raf = 0;
            const root = body.firstElementChild;
            if (!body.isConnected || !root || !body.clientWidth || !body.clientHeight) return;
            const cs = getComputedStyle(body);
            const availW = body.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
            const availH = body.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
            body.style.setProperty('--gz', '1');
            const kids = Array.from(root.children).filter(k => k.offsetParent !== null || k.getClientRects().length);
            let z = 1;
            if (kids.length) {
                let top = Infinity, bottom = -Infinity, w = 0;
                for (const k of kids) { const r = k.getBoundingClientRect(); top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); w = Math.max(w, r.width); }
                const needH = Math.max((bottom - top) + 44, root.scrollHeight > root.clientHeight + 1 ? root.scrollHeight : 0) + 6;
                const needW = Math.max(w + 40, root.scrollWidth > root.clientWidth + 1 ? root.scrollWidth : 0);
                z = Math.min(availW / needW, availH / needH);
            }
            z = Math.max(0.7, Math.min(2.4, Math.floor(z * 20) / 20));
            body.style.setProperty('--gz', String(z));
            for (let k = 0; k < 8 && z > 0.7 && (root.scrollHeight > root.clientHeight + 1 || root.scrollWidth > root.clientWidth + 1); k++) {
                z = Math.max(0.7, Math.round((z - 0.05) * 20) / 20);
                body.style.setProperty('--gz', String(z));
            }
        };
        const sched = () => { if (!raf) raf = requestAnimationFrame(fit); };
        const ro = new ResizeObserver(sched); ro.observe(body);
        const mo = new MutationObserver(sched); mo.observe(body, { childList: true, subtree: true });
        body._gzStop = () => { ro.disconnect(); mo.disconnect(); if (raf) cancelAnimationFrame(raf); body.classList.remove('gz-body'); body.style.removeProperty('--gz'); body._gzStop = null; };
        sched();
    },
    teardown: function(id) {
        const d = this._reg[id];
        const gb = document.querySelector(`.window[data-app="${id}"] .window-body`);
        if (gb && gb._gzStop) gb._gzStop();
        if (d && d.teardown) { try { d.teardown(); } catch (e) { console.error('LiteApps teardown hatası:', id, e); } }
    },
    body: function(id) {
        const w = document.querySelector(`.window[data-app="${id}"] .window-body`);
        return w || document.querySelector(`[data-embed-app="${id}"] .window-body`) || null;
    }
};
window.LiteApps = LiteApps;

const LiteTabs = {
    _inst: {},
    mount: function (body, id, tabs) {
        if (!body) return null;
        this.teardown(id);
        body.style.padding = '0';
        body.innerHTML = '<div style="height:100%;display:flex;flex-direction:column;"><div class="lt-bar" style="display:flex;gap:6px;padding:6px 8px;background:rgba(0,0,0,.4);border-bottom:1px solid rgba(255,255,255,.08);flex:none;"></div><div class="lt-host" style="flex:1;min-height:0;position:relative;overflow:hidden;"></div></div>';
        const bar = body.querySelector('.lt-bar'), host = body.querySelector('.lt-host');
        const panes = {};
        const inst = {
            cur: null, tabs: tabs,
            select: function (tid) {
                const tb = tabs.find(x => x.id === tid) || tabs[0];
                inst.cur = tb.id;
                tabs.forEach(x => {
                    if (panes[x.id]) panes[x.id].style.display = (x.id === tb.id) ? '' : 'none';
                });
                if (!panes[tb.id]) {
                    const pn = document.createElement('div'); pn.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
                    host.appendChild(pn); panes[tb.id] = pn;
                    try { tb.mount(pn); } catch (e) { console.error('LiteTabs sekme hatası:', id, tb.id, e); pn.textContent = '' + e.message; }
                }
                bar.querySelectorAll('button').forEach(b => {
                    const on = b.dataset.tab === tb.id;
                    b.style.background = on ? 'var(--accent-color,#00D4FF)' : 'rgba(255,255,255,.12)';
                    b.style.color = on ? '#000' : '#fff';
                });
            },
            teardown: function () {
                tabs.forEach(x => { if (panes[x.id] && x.teardown) { try { x.teardown(); } catch (e) { console.error('LiteTabs teardown hatası:', id, x.id, e); } } });
            }
        };
        tabs.forEach(x => {
            const b = document.createElement('button'); b.dataset.tab = x.id; b.textContent = x.label;
            b.style.cssText = 'padding:5px 12px;border:0;border-radius:8px;cursor:pointer;font-size:12.5px;';
            b.onclick = () => inst.select(x.id);
            bar.appendChild(b);
        });
        this._inst[id] = inst;
        let initial = tabs[0].id;
        const pend = window.__pendingTab;
        if (pend && tabs.some(x => x.id === pend)) { initial = pend; window.__pendingTab = null; }
        inst.select(initial);
        return inst;
    },
    teardown: function (id) { const i = this._inst[id]; if (i) { i.teardown(); delete this._inst[id]; } }
};
window.LiteTabs = LiteTabs;


const LiteDB = {
    key: function(k) { return LiteStore.key('lite2_' + k); },
    get: async function(k, def) {
        try {
            const v = await BerkeDB.get(this.key(k));
            return v == null ? def : v;
        } catch (e) { return def; }
    },
    set: async function(k, v) {
        try { return await BerkeDB.set(this.key(k), v); } catch (e) { return false; }
    }
};
window.LiteDB = LiteDB;

const LiteSys = {
    KEY: 'berkeos_lite_sys',
    state: { brightness: 100, night: false, nightLevel: 50, reduceMotion: false, volume: 80, vpn: false, proxy: false, appVol: {}, sink: '' },
    _media: new Set(), _ctxs: new Set(),

    load: function() {
        try {
            const raw = JSON.parse(localStorage.getItem(LiteStore.key(this.KEY)) || 'null');
            if (raw && typeof raw === 'object') {
                const s = this.state;
                if (typeof raw.brightness === 'number') s.brightness = Math.max(25, Math.min(100, raw.brightness));
                if (typeof raw.nightLevel === 'number') s.nightLevel = Math.max(0, Math.min(100, raw.nightLevel));
                if (typeof raw.volume === 'number') s.volume = Math.max(0, Math.min(100, raw.volume));
                if (raw.appVol && typeof raw.appVol === 'object') s.appVol = raw.appVol;
                if (typeof raw.sink === 'string') s.sink = raw.sink;
                s.night = !!raw.night; s.reduceMotion = !!raw.reduceMotion; s.vpn = !!raw.vpn; s.proxy = !!raw.proxy;
            }
        } catch (e) {  }
    },
    save: function() { try { localStorage.setItem(LiteStore.key(this.KEY), JSON.stringify(this.state)); } catch (e) {} },

    _overlay: function(id, z) {
        let el = document.getElementById(id);
        if (!el) {
            el = document.createElement('div');
            el.id = id;
            el.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:${z};transition:background .25s;`;
            document.body.appendChild(el);
        }
        return el;
    },
    apply: function() {
        const s = this.state;
        const b = this._overlay('lite-brightness-ov', 2147483000);
        b.style.background = `rgba(0,0,0,${((100 - s.brightness) / 100).toFixed(3)})`;
        const n = this._overlay('lite-night-ov', 2147482900);
        n.style.mixBlendMode = 'multiply';
        n.style.background = s.night ? `rgba(255,${Math.round(190 - s.nightLevel * 0.9)},${Math.round(120 - s.nightLevel * 0.9)},${(0.25 + s.nightLevel / 100 * 0.5).toFixed(2)})` : 'transparent';
        document.documentElement.classList.toggle('lite-reduce-motion', !!s.reduceMotion || document.documentElement.hasAttribute('data-as-reduce-motion'));
        this._applyVolumeAll();
    },

    set: function(key, value) {
        const s = this.state;
        switch (key) {
            case 'brightness': s.brightness = Math.max(25, Math.min(100, Number(value) || 100)); break;
            case 'night': s.night = !!value; break;
            case 'nightLevel': s.nightLevel = Math.max(0, Math.min(100, Number(value) || 0)); break;
            case 'reduceMotion': s.reduceMotion = !!value; break;
            case 'volume': s.volume = Math.max(0, Math.min(100, Number(value) || 0)); break;
            case 'vpn': s.vpn = !!value; break;
            case 'proxy': s.proxy = !!value; break;
            default: return;
        }
        this.save();
        this.apply();
        document.dispatchEvent(new CustomEvent('lite-sys-change', { detail: { key, value: s[key] } }));
    },

    _appMult: function(el) {
        try {
            const w = el.closest && el.closest('.window'), id = w && w.dataset.app;
            const m = id && this.state.appVol && this.state.appVol[id];
            return (typeof m === 'number') ? m / 100 : 1;
        } catch (e) { return 1; }
    },
    _applyVolumeAll: function() {
        this._media.forEach(ref => {
            const el = ref.deref && ref.deref();
            if (!el) { this._media.delete(ref); return; }
            try { el.volume = el.volume; } catch (e) {}
        });
        const g = this.state.volume / 100;
        this._ctxs.forEach(ref => {
            const c = ref.deref && ref.deref();
            if (!c || !c.__liteMaster) { this._ctxs.delete(ref); return; }
            try { c.__liteMaster.gain.setTargetAtTime(g, c.currentTime, 0.02); } catch (e) {}
        });
        document.querySelectorAll('iframe[src*="youtube"]').forEach(f => {
            try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [this.state.volume] }), '*'); } catch (e) {}
        });
    },
    setSink: function(id) {
        this.state.sink = id || ''; this.save();
        this._media.forEach(ref => { const el = ref.deref && ref.deref(); if (el && el.setSinkId) el.setSinkId(this.state.sink).catch(() => {}); });
        this._ctxs.forEach(ref => { const c = ref.deref && ref.deref(); if (c && c.setSinkId) c.setSinkId(this.state.sink).catch(() => {}); });
    },
    activeApps: function() {
        const out = {};
        this._media.forEach(ref => {
            const el = ref.deref && ref.deref();
            if (!el || el.paused || el.ended || el.muted) return;
            const w = el.closest && el.closest('.window'), id = (w && w.dataset.app) || '_sys';
            const nm = w ? ((w.querySelector('.win-title-text') || {}).textContent || id) : tl('l.lite2_core.system');
            out[id] = { id: id, name: nm.trim(), vol: (typeof this.state.appVol[id] === 'number') ? this.state.appVol[id] : 100 };
        });
        this._ctxs.forEach(ref => {
            const c = ref.deref && ref.deref();
            if (c && c.state === 'running' && !out._fx && !out._sys) out._fx = { id: '_fx', name: tl('l.lite2_core.system_sounds'), vol: null };
        });
        return Object.values(out);
    },
    setAppVol: function(id, v) {
        this.state.appVol[id] = Math.max(0, Math.min(100, Number(v) || 0)); this.save(); this._applyVolumeAll();
    },
    hookWindow: function(w) {
        const self = this;
        try {
            const HME = w.HTMLMediaElement;
            if (!HME || HME.prototype.__liteHooked) return;
            const d = Object.getOwnPropertyDescriptor(HME.prototype, 'volume');
            if (!d || !d.set) return;
            HME.prototype.__liteHooked = true;
            Object.defineProperty(HME.prototype, 'volume', {
                configurable: true, enumerable: d.enumerable,
                get: function() { return this.__liteBase !== undefined ? this.__liteBase : d.get.call(this); },
                set: function(v) {
                    const base = Math.max(0, Math.min(1, Number(v)));
                    if (!isFinite(base)) return d.set.call(this, v);
                    if (this.__liteBase === undefined && typeof WeakRef !== 'undefined') self._media.add(new WeakRef(this));
                    this.__liteBase = base;
                    const f = this.__liteWA ? 1 : (self.state.volume / 100 * self._appMult(this));
                    d.set.call(this, Math.max(0, Math.min(1, base * f)));
                    if (self.state.sink && this.setSinkId && this.__liteSink !== self.state.sink) { this.__liteSink = self.state.sink; this.setSinkId(self.state.sink).catch(() => {}); }
                }
            });
            const origPlay = HME.prototype.play;
            HME.prototype.play = function() {
                try { this.volume = this.volume; } catch (e) {}
                return origPlay.apply(this, arguments);
            };
            const BAC = w.BaseAudioContext;
            if (BAC) {
                const dd = Object.getOwnPropertyDescriptor(BAC.prototype, 'destination');
                if (dd && dd.get) Object.defineProperty(BAC.prototype, 'destination', {
                    configurable: true, enumerable: dd.enumerable,
                    get: function() {
                        if (w.OfflineAudioContext && this instanceof w.OfflineAudioContext) return dd.get.call(this);
                        if (!this.__liteMaster) {
                            const g = this.createGain();
                            g.gain.value = self.state.volume / 100;
                            g.connect(dd.get.call(this));
                            this.__liteMaster = g;
                            if (typeof WeakRef !== 'undefined') self._ctxs.add(new WeakRef(this));
                            if (self.state.sink && this.setSinkId) this.setSinkId(self.state.sink).catch(() => {});
                        }
                        return this.__liteMaster;
                    }
                });
                const mk = w.AudioContext && w.AudioContext.prototype.createMediaElementSource;
                if (mk) w.AudioContext.prototype.createMediaElementSource = function(el) {
                    try { el.__liteWA = true; el.volume = el.volume; } catch (e) {}
                    return mk.apply(this, arguments);
                };
            }
        } catch (e) {}
    },
    installVolumeHook: function() {
        if (this._hooked || typeof HTMLMediaElement === 'undefined') return;
        this._hooked = true;
        this.hookWindow(window);
        const hookFrame = (f) => {
            const go = () => { try { if (f.contentWindow && f.contentWindow.document) this.hookWindow(f.contentWindow); } catch (e) {} };
            go(); f.addEventListener('load', go);
        };
        const start = () => {
            document.querySelectorAll('iframe').forEach(hookFrame);
            new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
                if (n.nodeType !== 1) return;
                if (n.tagName === 'IFRAME') hookFrame(n); else if (n.querySelectorAll) n.querySelectorAll('iframe').forEach(hookFrame);
            }))).observe(document.documentElement, { childList: true, subtree: true });
        };
        if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
    },

    init: function() {
        this.load();
        this.installVolumeHook();
        const go = () => this.apply();
        if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    }
};
window.LiteSys = LiteSys;
LiteSys.init();
document.addEventListener('DOMContentLoaded', () => setTimeout(() => { LiteSys.load(); LiteSys.apply(); }, 2500));

LiteUI.askAI = function(prompt) {
    if (typeof askBerkeAI === 'function') return askBerkeAI(prompt);
    const widget = document.getElementById('ai-widget');
    if (widget && (widget.style.display === 'none' || getComputedStyle(widget).display === 'none') && typeof toggleAI === 'function') toggleAI();
    const input = document.getElementById('ai-input');
    if (!input || typeof sendAIMessage !== 'function') return false;
    input.value = prompt;
    sendAIMessage();
    return true;
};

LiteUI.calc = function(expr) {
    const s = String(expr).replace(/\s+/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/');
    if (!s || !/^[0-9+\-*/%^().]+$/.test(s) || !/[0-9]/.test(s) || !/[+\-*/%^]/.test(s.replace(/^-/, ''))) return null;
    let i = 0;
    const peek = () => s[i];
    function num() {
        let neg = false;
        while (peek() === '+' || peek() === '-') { if (peek() === '-') neg = !neg; i++; }
        let v;
        if (peek() === '(') { i++; v = add(); if (peek() !== ')') throw 0; i++; }
        else { const m = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i)); if (!m) throw 0; v = parseFloat(m[0]); i += m[0].length; }
        return neg ? -v : v;
    }
    function pow() { let b = num(); if (peek() === '^') { i++; return Math.pow(b, pow()); } return b; }
    function mul() { let v = pow(); while (peek() === '*' || peek() === '/' || peek() === '%') { const o = s[i++]; const r = pow(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; }
    function add() { let v = mul(); while (peek() === '+' || peek() === '-') { const o = s[i++]; const r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    try { const v = add(); if (i !== s.length || !isFinite(v)) return null; return Math.round(v * 1e10) / 1e10; }
    catch (e) { return null; }
};

const LiteBoot = {
    _fns: [], _ran: false,
    onReady: function(fn) { if (this._ran) { try { fn(); } catch (e) { console.error(e); } } else this._fns.push(fn); },
    run: function() {
        if (this._ran) return;
        this._ran = true;
        LiteSys.load(); LiteSys.apply();
        this._fns.forEach(fn => { try { fn(); } catch (e) { console.error('LiteBoot hatası:', e); } });
    }
};
window.LiteBoot = LiteBoot;
