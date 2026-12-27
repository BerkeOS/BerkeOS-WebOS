const GuvercinGame = {
    frame: null, watch: null,

    open(win, body) {
        this.close();
        body.style.padding = '0';
        body.style.overflow = 'hidden';
        const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr';
        const frame = document.createElement('iframe');
        frame.title = 'Güvercin Avı 3D';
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
        this.watch = new MutationObserver(() => sync());
        this.watch.observe(win, { attributes: true, attributeFilter: ['class', 'style'] });
        frame.src = 'games/guvercin/index.html?lang=' + encodeURIComponent(lang);
        body.replaceChildren(frame);
    },

    post(msg) {
        if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage(msg, location.protocol === 'file:' ? '*' : location.origin);
    },

    close() {
        if (this.watch) this.watch.disconnect();
        if (this.frame) this.frame.remove();
        this.frame = this.watch = null;
    }
};
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('guvercin', { setup: (win, body) => GuvercinGame.open(win, body), teardown: () => GuvercinGame.close() });
}
