const AnkaGame = {
    frame: null, onMsg: null, watch: null,

    open(win, body) {
        this.close();
        body.style.padding = '0';
        body.style.overflow = 'hidden';
        const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr';
        const frame = document.createElement('iframe');
        frame.title = 'ANKA';
        frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#101624';
        frame.setAttribute('allow', 'fullscreen');
        let shown = true;
        const sync = (force) => {
            const on = !win.classList.contains('minimized') && win.style.display !== 'none';
            if (on === shown && force !== true) return;
            shown = on;
            this.post({ os: 'visible', on });
            if (on && frame.contentWindow) frame.contentWindow.focus();
        };
        frame.addEventListener('load', () => sync(true));
        this.frame = frame;
        this.onMsg = (e) => { if (this.frame && e.source === this.frame.contentWindow && e.data) this.handle(e.data); };
        window.addEventListener('message', this.onMsg);
        this.watch = new MutationObserver(() => sync());
        this.watch.observe(win, { attributes: true, attributeFilter: ['class', 'style'] });
        frame.src = 'games/anka/index.html?lang=' + encodeURIComponent(lang);
        body.replaceChildren(frame);
    },

    post(msg) {
        if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol === 'file:' ? '*' : location.origin);
    },

    handle(d) {
        if (d.anka === 'task' && Number.isInteger(d.i) && d.i >= 0 && d.i < 6) this.pay('t' + d.i, 10);
        else if (d.anka === 'win') {
            this.pay('end', 50);
            if (window.Achievements) Achievements.unlock('anka_uyanis');
        }
    },

    pay(key, amount) {
        const coin = window.BerkeCoin;
        if (!coin) return;
        let paid = [];
        try { paid = JSON.parse(localStorage.getItem('berke_anka')); } catch (e) {}
        if (!Array.isArray(paid)) paid = [];
        if (paid.includes(key)) return;
        coin.add(amount);
        paid.push(key);
        try { localStorage.setItem('berke_anka', JSON.stringify(paid)); } catch (e) {}
    },

    close() {
        if (this.onMsg) window.removeEventListener('message', this.onMsg);
        if (this.watch) this.watch.disconnect();
        if (this.frame) this.frame.remove();
        this.frame = this.onMsg = this.watch = null;
    }
};
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('anka', { setup: (win, body) => AnkaGame.open(win, body), teardown: () => AnkaGame.close() });
}
