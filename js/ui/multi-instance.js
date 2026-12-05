const MultiInstance = {
    _n: {},
    NO: ['recyclebin', 'airdrop', 'diskcleanup', 'berkepet', 'camera', 'screenrecorder'],
    base: function (id) { return String(id).split('~')[0]; },
    canOpen: function (id) {
        const b = this.base(id);
        return this.NO.indexOf(b) === -1 && typeof BerkeDW !== 'undefined' && !!BerkeDW.apps.find(a => a.id === b);
    },
    open: function (id) {
        const b = this.base(id);
        const app = BerkeDW.apps.find(a => a.id === b);
        if (!app || !this.canOpen(b)) return;
        const n = this._n[b] = (this._n[b] || 1) + 1;
        const vid = b + '~' + n;
        const vapp = Object.assign({}, app, { id: vid, name: app.name + ' (' + n + ')' });
        BerkeDW.apps.push(vapp);
        try { if (window.AppIcons && AppIcons.files && AppIcons.files[b]) AppIcons.files[vid] = AppIcons.files[b]; } catch (e) { }
        let frame = null;
        LiteApps.register(vid, {
            setup: (win, body) => {
                body.style.position = 'relative';
                frame = document.createElement('iframe');
                frame.title = vapp.name;
                frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;color-scheme:normal;';
                frame.setAttribute('allowtransparency', 'true');
                frame.setAttribute('allow', 'fullscreen; autoplay; clipboard-read; clipboard-write');
                frame.src = location.pathname + '?embed=' + encodeURIComponent(b) + '&i=' + Date.now();
                body.appendChild(frame);
                win.addEventListener('mousedown', () => { try { frame.contentWindow.focus(); } catch (e) { } });
            },
            teardown: () => { if (frame) { try { frame.src = 'about:blank'; } catch (e) { } frame = null; } }
        });
        openApp(vid);
        setTimeout(() => {
            const w = document.querySelector('#window-container .window[data-app="' + vid + '"]'); if (!w) return;
            try {
                const d = JSON.parse(localStorage.getItem('berkeos_win_' + b) || 'null');
                if (d && d.width && d.height) {
                    w.style.width = Math.min(d.width, innerWidth - 40) + 'px'; w.style.height = Math.min(d.height, innerHeight - 120) + 'px';
                    w.style.left = Math.max(0, Math.min((d.left || 100) + 32 * (n - 1), innerWidth - 400)) + 'px';
                    w.style.top = Math.max(30, Math.min((d.top || 100) + 32 * (n - 1), innerHeight - 300)) + 'px';
                }
            } catch (e) { }
        }, 60);
        const c = document.getElementById('window-container');
        const mo = new MutationObserver(() => {
            if (document.querySelector('#window-container .window[data-app="' + vid + '"]')) return;
            mo.disconnect();
            const i = BerkeDW.apps.findIndex(a => a.id === vid); if (i > -1) BerkeDW.apps.splice(i, 1);
            try { delete LiteApps._reg[vid]; localStorage.removeItem('berkeos_win_' + vid); if (AppIcons.files) delete AppIcons.files[vid]; } catch (e) { }
        });
        mo.observe(c, { childList: true });
    }
};
window.MultiInstance = MultiInstance;
