
const FrutigerGame = {
    URL: 'games/frutiger/frutiger.html',
    _listener: null,
    _coinListener: null,
    _iframe: null,

    _post: function(msg) {
        const f = this._iframe;
        if (f && f.contentWindow) {
            const target = (location.protocol !== 'file:' && location.origin && location.origin !== 'null') ? location.origin : '*';
            try { f.contentWindow.postMessage(Object.assign({ src: 'berkeos' }, msg), target); } catch (e) {}
        }
    },

    open: function(win) {
        const body = win.querySelector('.window-body');
        if (!body) return;
        this.teardown();

        body.style.padding = '0';
        body.style.overflow = 'hidden';
        body.innerHTML = `<div class="frutiger-loading" style="display:flex;align-items:center;justify-content:center;height:100%;color:#0d4a63;font-size:14px;background:linear-gradient(160deg,#7be3ff,#1d9be0);">🍃 ${t('frutiger.loading', 'Yükleniyor…')}</div>`;

        const iframe = document.createElement('iframe');
        iframe.title = t('frutiger.name', 'Frutiger Oyunu');
        iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#8fd8ff;';
        iframe.setAttribute('allow', 'fullscreen');
        iframe.addEventListener('load', () => {
            const ph = body.querySelector('.frutiger-loading');
            if (ph) ph.remove();
            try { iframe.contentWindow.focus(); } catch (e) {}
        });
        this._iframe = iframe;

        this._listener = (e) => {
            if (!(e.origin === location.origin || (location.protocol === 'file:' && e.origin === 'null')) || !e.data || e.data.src !== 'frutiger') return;
            if (e.source !== iframe.contentWindow) return;
            if (!document.body.contains(iframe)) { this.teardown(); return; }
            if (e.data.type === 'ready') {
                this._post({ type: 'lang', lang: getCurrentLang() });
                this._post({ type: 'balance', balance: BerkeCoin.get() });
            } else if (e.data.type === 'earn') {
                const n = Math.min(1000, Math.max(0, parseInt(e.data.amount, 10) || 0));
                if (n > 0) BerkeCoin.add(n);
            } else if (e.data.type === 'spend') {
                const n = Math.min(100000, Math.max(0, parseInt(e.data.amount, 10) || 0));
                if (n > 0) BerkeCoin.spend(n);
                this._post({ type: 'balance', balance: BerkeCoin.get() });
            }
        };
        window.addEventListener('message', this._listener);

        this._coinListener = (e) => this._post({ type: 'balance', balance: e.detail.balance });
        window.addEventListener('berkecoin:change', this._coinListener);

        win.addEventListener('mousedown', () => { try { iframe.contentWindow.focus(); } catch (e) {} });

        iframe.src = this.URL + '?lang=' + encodeURIComponent(getCurrentLang());
        body.appendChild(iframe);
    },

    teardown: function() {
        if (this._listener) window.removeEventListener('message', this._listener);
        if (this._coinListener) window.removeEventListener('berkecoin:change', this._coinListener);
        this._listener = null;
        this._coinListener = null;
        this._iframe = null;
    }
};

function setupFrutiger(win) { FrutigerGame.open(win); }
function frutigerTeardown() { FrutigerGame.teardown(); }
