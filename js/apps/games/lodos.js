const LodosGame = {
    frame: null, onMsg: null, watch: null,
    GOALS: [[1000, 10], [3000, 20], [5000, 50]],

    open(win, body) {
        this.close();
        body.style.padding = '0';
        body.style.overflow = 'hidden';
        const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr';
        const frame = document.createElement('iframe');
        frame.title = 'Lodos Postası';
        frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#112233';
        frame.setAttribute('allow', 'fullscreen; autoplay');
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
        frame.src = 'games/lodos/index.html?lang=' + encodeURIComponent(lang);
        body.replaceChildren(frame);
    },

    post(msg) {
        if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol === 'file:' ? '*' : location.origin);
    },

    handle(d) {
        if (d.lodos !== 'score' || !Number.isFinite(d.score)) return;
        for (const [goal, amount] of this.GOALS) if (d.score >= goal) this.pay('s' + goal, amount);
        if (d.score >= 5000 && window.Achievements) Achievements.unlock('lodos_postaci');
    },

    pay(key, amount) {
        const coin = window.BerkeCoin;
        if (!coin) return;
        let paid = [];
        try { paid = JSON.parse(localStorage.getItem('berke_lodos')); } catch (e) {}
        if (!Array.isArray(paid)) paid = [];
        if (paid.includes(key)) return;
        coin.add(amount);
        paid.push(key);
        try { localStorage.setItem('berke_lodos', JSON.stringify(paid)); } catch (e) {}
    },

    close() {
        if (this.onMsg) window.removeEventListener('message', this.onMsg);
        if (this.watch) this.watch.disconnect();
        if (this.frame) this.frame.remove();
        this.frame = this.onMsg = this.watch = null;
    }
};
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('lodos', { setup: (win, body) => LodosGame.open(win, body), teardown: () => LodosGame.close() });
}
