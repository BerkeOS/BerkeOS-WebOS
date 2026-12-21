(function () {
    const E = s => LiteUI.esc(String(s));
    const tt = (k, d) => (typeof t === 'function' ? t(k, d) : d);

    const WebosStudio = {
        frame: null,
        ready: false,
        onMessage: null,

        notify: function (msg, icon) { LiteUI.notify('WebOS Studio', msg, icon || '🪐'); },

        send: function (cmd) {
            if (!this.frame || !this.frame.contentWindow) return;
            if (!this.ready) { this.notify(tt('webos.notReady', 'WebOS Studio yükleniyor, birkaç saniye bekle.'), '⏳'); return; }
            this.frame.contentWindow.postMessage({ aga: 'studio-cmd', cmd: cmd }, '*');
        },

        setReady: function (on) {
            this.ready = on;
            if (!this.body) return;
            this.body.querySelectorAll('.wos-bar [data-a]').forEach(b => { if (b.dataset.a !== 'reload') b.disabled = !on; });
            const st = this.body.querySelector('.wos-state');
            if (st) st.textContent = on ? '' : tt('webos.loading', 'Yükleniyor…');
        },

        render: function (body) {
            this.body = body;
            this.ready = false;
            body.innerHTML = `<div class="wos-wrap">
                <div class="wos-bar">
                    <span class="wos-title">🪐 WebOS Studio</span>
                    <span class="wos-state"></span>
                    <span class="wos-sp"></span>
                    <button class="lite-btn small" data-a="source">🧩 ${E(tt('webos.source', 'AgaOS kaynağını kodla'))}</button>
                    <button class="lite-btn small" data-a="install">📦 ${E(tt('webos.install', 'BerkeOS\'a uygulama olarak kur'))}</button>
                    <button class="lite-btn small" data-a="zip">⬇ ${E(tt('webos.zip', 'ZIP indir'))}</button>
                    <button class="lite-btn small" data-a="reset">♻ ${E(tt('webos.reset', 'Kaynağı sıfırla'))}</button>
                    <button class="lite-btn small" data-a="reload">↻ ${E(tt('webos.reload', 'Yenile'))}</button>
                </div>
                <iframe class="wos-frame" title="WebOS Studio" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads" referrerpolicy="no-referrer"></iframe>
            </div>`;
            this.frame = body.querySelector('.wos-frame');
            this.setReady(false);
            this.onMessage = e => this.handle(e);
            window.addEventListener('message', this.onMessage);
            this.frame.src = 'apps/webos-studio/index.html?studio=1';
            body.querySelector('.wos-bar').addEventListener('click', e => {
                const b = e.target.closest('[data-a]');
                if (!b || b.disabled) return;
                const a = b.dataset.a;
                if (a === 'reload') { this.setReady(false); this.frame.src = 'apps/webos-studio/index.html?studio=1&r=' + Date.now(); }
                else this.send(a);
            });
        },

        handle: async function (e) {
            const d = e.data;
            if (!this.frame || e.source !== this.frame.contentWindow || !d || d.aga !== 'studio') return;
            if (d.evt === 'ready') { this.setReady(true); return; }
            if (d.evt === 'bko' && d.buf instanceof ArrayBuffer) await this.install(d.buf, d.name);
        },

        install: async function (buf, name) {
            if (typeof AppPackageManager === 'undefined') { this.notify(tt('webos.noPkg', 'Paket yöneticisi bulunamadı.'), '⚠️'); return; }
            try {
                await AppPackageManager.load();
                const parsed = await AppPackageManager.parsePackage(buf);
                const id = parsed.ok ? parsed.manifest.id : null;
                const res = await AppPackageManager.installFromArrayBuffer(buf, { isUpdate: !!id && AppPackageManager.isInstalled(id) });
                if (res && res.ok === false) this.notify((res.errors || []).join(' ') || tt('webos.failed', 'Kurulum başarısız.'), '⚠️');
            } catch (err) {
                this.notify(String(err && err.message || err), '⚠️');
            }
        },

        teardown: function () {
            if (this.onMessage) window.removeEventListener('message', this.onMessage);
            this.onMessage = null;
            this.frame = null;
            this.body = null;
            this.ready = false;
        }
    };

    window.WebosStudio = WebosStudio;
    try {
        if (!localStorage.getItem('berkeos_win_webosstudio')) {
            localStorage.setItem('berkeos_win_webosstudio', JSON.stringify({ width: 1180, height: 740, left: 60, top: 30 }));
        }
    } catch (e) {}
    LiteApps.register('webosstudio', {
        setup: (win, body) => WebosStudio.render(body),
        teardown: () => WebosStudio.teardown()
    });
})();
