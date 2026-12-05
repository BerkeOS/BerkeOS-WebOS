const Handoff = {
    host: null, peer: null, conn: null, mode: null,
    live: null,
    LIVE_DENY: ['terminal', 'settings', 'handoff', 'collab'],

    render: function (body) {
        this.host = body;
        const pre = Lite4._handoffCode || '';
        body.innerHTML = `<div class="l4"><div class="l4-row"><h3>📲 ${tl('l.handoff.handoff')}</h3></div>
          <div class="l4-mut">${tl('l.handoff.continue_your_open_windows_on_anothe')}</div>
          <div class="l4-row"><label class="l4-row" title="${tl('l.handoff.connection_stays_open_open_apps_and')}"><input type="checkbox" class="ho-live"> 🔄 ${tl('l.handoff.live_sync')}</label><span class="l4-grow"></span><button class="pri ho-send">📤 ${tl('l.handoff.send_from_this_device')}</button></div>
          <div class="l4-card l4-row"><input class="ho-code" maxlength="6" value="${LiteUI.esc(pre.replace('berkeos-handoff-', ''))}" placeholder="${tl('l.handoff.code')}" style="width:130px"><button class="ho-recv">📥 ${tl('l.handoff.receive')}</button></div>
          <div class="ho-qr" style="display:none;text-align:center"><canvas></canvas><div class="ho-link l4-mut" style="word-break:break-all;user-select:all"></div><div class="ho-big" style="font:700 26px ui-monospace,monospace;letter-spacing:.2em"></div></div>
          <div class="ho-lv l4-card l4-row" style="display:none"><span class="ho-lv-t l4-grow"></span><button class="dng ho-lv-stop">⏹ ${tl('l.handoff.stop')}</button></div>
          <div class="ho-st l4-mut"></div></div>`;
        const q = s => body.querySelector(s);
        q('.ho-send').onclick = () => this.send();
        q('.ho-recv').onclick = () => this.receive(q('.ho-code').value.trim().toLowerCase());
        q('.ho-lv-stop').onclick = () => this.liveStop(false);
        this.liveUi();
        if (/^[a-z0-9]{6}$/.test(pre.replace('berkeos-handoff-', ''))) { q('.ho-code').value = pre.replace('berkeos-handoff-', ''); }
    },
    st: function (m) { const e = this.host && this.host.querySelector('.ho-st'); if (e) e.textContent = m || ''; },
    payload: function () {
        const c = Workspaces.captureWorkspace();
        if (!c || !c.state.windows.length) return null;
        if (c.wallpaper && c.wallpaper.url && c.wallpaper.url.length > 1.5 * 1024 * 1024) c.wallpaper.url = null;
        return { v: 1, ws: c };
    },
    send: async function () {
        if (!Lite4.p2p.allowed()) { this.st(tl('l.game_p2p.firewall_blocks_network')); return; }
        const data = this.payload();
        const lv = this.host && this.host.querySelector('.ho-live'); if (data) data.live = !!(lv && lv.checked);
        if (!data) { this.st(tl('l.handoff.no_open_windows_to_send')); return; }
        this.liveStop(true); this.close(); this.st('⏳');
        const code = Lite4.p2p.code();
        try {
            this.peer = await Lite4.p2p.make('berkeos-handoff-' + code);
            this.peer.on('open', () => {
                const url = location.origin + location.pathname + '?handoff=' + code;
                const box = this.host.querySelector('.ho-qr'); box.style.display = 'block';
                try { QRCode.draw(box.querySelector('canvas'), url, { ecc: 'M', scale: 5, margin: 2 }); } catch (e) {}
                box.querySelector('.ho-link').textContent = url; box.querySelector('.ho-big').textContent = code.toUpperCase();
                this.st(tl('l.handoff.scan_the_qr_on_the_other_device_or_t'));
            });
            this.peer.on('connection', c => {
                if (this.live) { try { c.close(); } catch (e) {} return; }
                c.on('open', () => {
                    c.send(data); Lite4.count('handoff');
                    if (data.live) { this.liveStart(c, this.peer, 'sender'); this.st('🔄 ' + tl('l.handoff.live_sync_is_on')); }
                    else { this.st('✅ ' + tl('l.handoff.sent')); setTimeout(() => this.close(), 3000); }
                });
            });
            this.peer.on('error', e => this.st('❌ ' + (e.type || e.message)));
        } catch (e) { this.st('❌ PeerJS: ' + e.message); }
    },
    receive: async function (code) {
        const raw = code.replace('berkeos-handoff-', '');
        if (!/^[a-z0-9]{6}$/.test(raw)) { this.st(tl('l.game_p2p.code_must_be_6_characters')); return; }
        if (!Lite4.p2p.allowed()) { this.st('Firewall'); return; }
        this.liveStop(true); this.close(); this.st('⏳');
        try {
            this.peer = await Lite4.p2p.make();
            this.peer.on('open', () => {
                const c = this.peer.connect('berkeos-handoff-' + raw, { reliable: true });
                c.on('data', d => this.onData(c, d));
                setTimeout(() => { if (!c.open && this.peer) this.st(tl('l.handoff.could_not_reach_sender')); }, 15000);
            });
            this.peer.on('error', e => this.st('❌ ' + (e.type || e.message)));
        } catch (e) { this.st('❌ PeerJS: ' + e.message); }
    },
    apply: async function (d, c) {
        try {
            if (!d || d.v !== 1 || !d.ws || !d.ws.state || !Array.isArray(d.ws.state.windows)) throw new Error('payload');
            const n = d.ws.state.windows.length;
            if (!confirm((d.live ? '🔄 ' + tl('l.handoff.live_sync_will_start_both_devices_wi') + '\n\n' : '') + tl('l.handoff.n_windows_received_close_current_windows', { n }))) { this.st(tl('l.handoff.cancelled')); if (c) { try { c.close(); } catch (e) {} } return; }
            const wp = d.ws.wallpaper || {};
            if (typeof wp.url === 'string' && /^data:image\//.test(wp.url) && typeof applyWallpaperImage === 'function') applyWallpaperImage(wp.url, true);
            if (d.ws.theme && typeof applyTheme === 'function' && typeof Themes !== 'undefined' && Themes[d.ws.theme]) applyTheme(d.ws.theme);
            await SessionRestore.applyState(JSON.parse(JSON.stringify(d.ws.state)), { closeOthers: true, silent: true });
            this.st('✅ ' + tl('l.handoff.layout_restored'));
            Lite4.count('handoff');
            if (d.live && c) { this.liveStart(c, this.peer, 'receiver'); try { c.send({ t: 'ready' }); } catch (e) {} this.st('🔄 ' + tl('l.handoff.live_sync_is_on')); }
            else this.close();
        } catch (e) { this.st('❌ ' + (e.message || e)); }
    },
    close: function () { if (this.live) return; try { if (this.peer) this.peer.destroy(); } catch (e) {} this.peer = null; },
    teardown: function () { this.close(); this.host = null; },

    onData: function (c, d) {
        if (d && d.t === 'sync') return this.applySync(d);
        if (d && d.t === 'ready') { if (this.live) this.live.sig = null; return; }
        return this.apply(d, c);
    },
    snap: function () {
        const apps = {};
        document.querySelectorAll('#window-container .window[data-app]').forEach(w => { const id = w.dataset.app; if (!this.LIVE_DENY.includes(id)) apps[id] = (apps[id] || 0) + 1; });
        let theme = 'BerkeDark';
        try { theme = (BerkeOS.store && BerkeOS.store.theme) || localStorage.getItem('berkeos_theme') || 'BerkeDark'; } catch (e) {}
        return { t: 'sync', apps: apps, theme: theme };
    },
    liveStart: function (conn, peer, role) {
        this.liveStop(true);
        const l = this.live = { conn: conn, peer: peer, role: role, sig: role === 'receiver' ? JSON.stringify(this.snap()) : null, quiet: 0, timer: null };
        this.peer = peer;
        if (role === 'sender') conn.on('data', d => { if (d && (d.t === 'sync' || d.t === 'ready')) this.onData(conn, d); });
        conn.on('close', () => { if (this.live === l) this.liveStop(false); });
        conn.on('error', () => { if (this.live === l) this.liveStop(false); });
        l.timer = setInterval(() => this.liveTick(), 2000);
        const qr = this.host && this.host.querySelector('.ho-qr'); if (qr) qr.style.display = 'none';
        this.liveUi();
    },
    liveStop: function (quiet) {
        const l = this.live; if (!l) return;
        this.live = null; clearInterval(l.timer);
        try { l.conn.close(); } catch (e) {}
        try { l.peer.destroy(); } catch (e) {}
        if (this.peer === l.peer) this.peer = null;
        if (!quiet) { try { LiteUI.notify('📲 Handoff', tl('l.handoff.live_sync_stopped'), '📲'); } catch (e) {} }
        this.liveUi();
    },
    liveTick: function () {
        const l = this.live; if (!l || !l.conn.open || Date.now() < l.quiet) return;
        const m = this.snap(), sig = JSON.stringify(m);
        if (sig === l.sig) return;
        l.sig = sig; try { l.conn.send(m); } catch (e) {}
    },
    applySync: function (m) {
        const l = this.live; if (!l || !m || !m.apps || typeof m.apps !== 'object') return;
        if (l.role === 'sender' && Date.now() > l.quiet && JSON.stringify(this.snap()) !== l.sig) return;
        l.quiet = Date.now() + 3000;
        const want = {};
        Object.keys(m.apps).slice(0, 40).forEach(id => { if (/^[a-zA-Z0-9_.-]{1,48}$/.test(id) && !this.LIVE_DENY.includes(id)) want[id] = Math.min(3, Math.max(0, m.apps[id] | 0)); });
        const have = this.snap().apps;
        Object.keys(have).forEach(id => {
            let extra = have[id] - (want[id] || 0);
            if (extra <= 0) return;
            const wins = Array.from(document.querySelectorAll('#window-container .window[data-app="' + id + '"]'));
            while (extra-- > 0 && wins.length) { try { closeWindow(wins.pop()); } catch (e) {} }
        });
        Object.keys(want).forEach(id => { let miss = want[id] - (have[id] || 0); while (miss-- > 0) { try { openApp(id); } catch (e) {} } });
        try {
            const cur = (BerkeOS.store && BerkeOS.store.theme) || localStorage.getItem('berkeos_theme');
            if (typeof m.theme === 'string' && cur !== m.theme && typeof Themes !== 'undefined' && Themes[m.theme] && typeof applyTheme === 'function') applyTheme(m.theme);
        } catch (e) {}
        setTimeout(() => { if (this.live === l) l.sig = JSON.stringify(this.snap()); }, 1500);
    },
    liveUi: function () {
        const e = this.host && this.host.querySelector('.ho-lv'); if (!e) return;
        const l = this.live;
        e.style.display = l ? 'flex' : 'none';
        if (l) e.querySelector('.ho-lv-t').textContent = '🔄 ' + tl('l.handoff.live_sync_on') + ' · ' + (l.role === 'sender' ? tl('l.handoff.sender') : tl('l.handoff.receiver'));
    }
};
LiteApps.register('handoff', { setup: (win, body) => Handoff.render(body), teardown: () => Handoff.teardown() });
