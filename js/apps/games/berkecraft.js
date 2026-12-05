const BerkeCraft = {
    URL: 'games/berkecraft/index.html',
    _listener: null, _iframe: null,

    _post: function (msg) {
        const f = this._iframe;
        if (f && f.contentWindow) {
            const target = (location.protocol !== 'file:' && location.origin && location.origin !== 'null') ? location.origin : '*';
            try { f.contentWindow.postMessage(Object.assign({ src: 'berkeos' }, msg), target); } catch (e) {}
        }
    },

    open: function (win, body) {
        body = body || win.querySelector('.window-body');
        if (!body) return;
        this.teardown();
        body.style.padding = '0';
        body.style.overflow = 'hidden';
        body.style.position = 'relative';
        body.innerHTML = '<div class="bc-loading" style="display:flex;align-items:center;justify-content:center;height:100%;color:#fff;font:700 15px monospace;background:#1d1a15;">⛏️ BerkeCraft…</div>';

        const iframe = document.createElement('iframe');
        iframe.title = 'BerkeCraft';
        iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000;';
        iframe.setAttribute('allow', 'fullscreen; autoplay');
        iframe.addEventListener('load', () => {
            const ph = body.querySelector('.bc-loading'); if (ph) ph.remove();
            try { iframe.contentWindow.focus(); } catch (e) {}
        });
        this._iframe = iframe;

        this._listener = (e) => {
            if (!(e.origin === location.origin || (location.protocol === 'file:' && e.origin === 'null')) || !e.data || e.data.src !== 'berkecraft') return;
            if (e.source !== iframe.contentWindow) return;
            if (!document.body.contains(iframe)) { this.teardown(); return; }
            if (e.data.type === 'ready') this._post({ type: 'lang', lang: (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr' });
            else if (e.data.type === 'quit') { const c = win.querySelector('.btn-close'); if (c) c.click(); }
        };
        window.addEventListener('message', this._listener);
        win.addEventListener('mousedown', () => { try { iframe.contentWindow.focus(); } catch (e) {} });

        iframe.src = this.URL + '?lang=' + encodeURIComponent((typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr');
        body.appendChild(iframe);
    },

    teardown: function () {
        if (this._listener) window.removeEventListener('message', this._listener);
        if (this._iframe) { try { this._iframe.src = 'about:blank'; } catch (e) {} }
        this._listener = null; this._iframe = null;
    }
};
if (typeof window !== 'undefined') window.BerkeCraft = BerkeCraft;
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('berkecraft', { setup: (win, body) => BerkeCraft.open(win, body), teardown: () => BerkeCraft.teardown() });
}
