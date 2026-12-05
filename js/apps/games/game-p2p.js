const GameP2P = (function () {
    const ID_RE = /^[a-z0-9]{6}$/;
    const MAX_MSG = 20000;

    function rng(seed) {
        let a = (seed >>> 0) || 1;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function newSeed() {
        try { return crypto.getRandomValues(new Uint32Array(1))[0] || 1; } catch (e) { return (Math.random() * 4294967295) >>> 0 || 1; }
    }
    function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    function attach(gameId, container, hooks) {
        hooks = hooks || {};
        if (container && getComputedStyle(container).position === 'static') container.style.position = 'relative';

        const s = {
            game: gameId, container, role: null, code: '', seed: 0,
            state: 'idle',
            error: '', peer: null, conn: null, ov: null, _alive: null, _gone: false,

            get online() { return this.state === 'connected'; },

            label: function () {
                if (this.state === 'connected') return '🌐 ' + this.code + ' · ' + tl('l.device_peripherals.connected_2');
                if (this.state === 'wait') return '🌐 ' + this.code + ' · ' + tl('l.game_p2p.waiting_for_opponent');
                if (this.state === 'connecting') return '🌐 ⏳';
                return '';
            },

            _set: function (st, err) {
                this.state = st; this.error = err || '';
                if (this.ov) this._draw();
                try { hooks.onState && hooks.onState(this); } catch (e) { console.error(e); }
            },

            send: function (obj) {
                if (!this.conn || !this.conn.open) return false;
                try {
                    const o = Object.assign({}, obj, { g: gameId });
                    if (JSON.stringify(o).length > MAX_MSG) return false;
                    this.conn.send(o); return true;
                } catch (e) { return false; }
            },

            _ok: function () {
                if (typeof Lite4 === 'undefined' || !Lite4.p2p) { this._set('idle', tl('l.game_p2p.p2p_module_not_loaded')); return false; }
                if (!Lite4.p2p.allowed()) { this._set('idle', tl('l.game_p2p.firewall_blocks_network')); return false; }
                return true;
            },

            _wire: function (c) {
                c.on('open', () => {
                    this.conn = c;
                    this._set('connected');
                    if (this.role === 'host') {
                        this.seed = newSeed();
                        this.send({ t: 'start', seed: this.seed });
                        try { hooks.onStart && hooks.onStart({ role: 'host', seed: this.seed, session: this }); } catch (e) { console.error(e); }
                    }
                    setTimeout(() => { if (this.ov && this.state === 'connected') this._closeOv(); }, 900);
                });
                c.on('data', (m) => this._onData(m));
                c.on('close', () => {
                    if (this.conn === c || !this.conn) {
                        const was = this.state === 'connected';
                        this.conn = null;
                        if (this.role === 'host' && was) { this._set('wait'); }
                        else this._set('closed', tl('l.game_p2p.disconnected'));
                        if (was) { try { hooks.onEnd && hooks.onEnd(this); } catch (e) { console.error(e); } }
                    }
                });
                c.on('error', () => {  });
            },

            _onData: function (m) {
                if (!m || typeof m !== 'object' || m.g !== gameId || typeof m.t !== 'string') return;
                if (m.t === 'start') {
                    if (this.role !== 'guest') return;
                    const seed = Number(m.seed);
                    if (!Number.isFinite(seed)) return;
                    this.seed = seed >>> 0;
                    try { hooks.onStart && hooks.onStart({ role: 'guest', seed: this.seed, session: this }); } catch (e) { console.error(e); }
                    return;
                }
                if (m.t === 'rematch') { if (this.role === 'host') this.restart(); return; }
                try { hooks.onMsg && hooks.onMsg(m, this); } catch (e) { console.error(e); }
            },

            create: async function () {
                if (!this._ok()) return;
                this._teardownNet(); this.role = 'host';
                for (let attempt = 0; attempt < 3; attempt++) {
                    this.code = Lite4.p2p.code();
                    this._set('connecting');
                    try {
                        const peer = await Lite4.p2p.make('berkeos-game-' + gameId + '-' + this.code);
                        this.peer = peer;
                        const res = await new Promise((resolve) => {
                            peer.on('open', () => resolve('open'));
                            peer.on('error', (e) => resolve(e && e.type === 'unavailable-id' ? 'taken' : 'err:' + ((e && (e.type || e.message)) || '?')));
                            setTimeout(() => resolve('err:timeout'), 15000);
                        });
                        if (res === 'taken') { try { peer.destroy(); } catch (e) {} this.peer = null; continue; }
                        if (res !== 'open') { this._teardownNet(); this.role = null; this._set('idle', '❌ ' + res.slice(4)); return; }
                        peer.on('connection', (c) => {
                            if (this.conn) { c.on('open', () => { try { c.close(); } catch (e) {} }); return; }
                            this._wire(c);
                        });
                        peer.on('disconnected', () => { if (!peer.destroyed) { try { peer.reconnect(); } catch (e) {} } });
                        peer.on('error', (e) => { if (this.state !== 'connected') this._set('wait', '❌ ' + ((e && (e.type || e.message)) || '?')); });
                        this._set('wait');
                        return;
                    } catch (e) { this._teardownNet(); this.role = null; this._set('idle', '❌ PeerJS: ' + (e && e.message)); return; }
                }
                this._teardownNet(); this.role = null; this._set('idle', '❌ ' + tl('l.game_p2p.could_not_create_a_room_code'));
            },

            join: async function (code) {
                code = String(code || '').trim().toLowerCase();
                if (!ID_RE.test(code)) { this._set('idle', tl('l.game_p2p.code_must_be_6_characters')); return; }
                if (!this._ok()) return;
                this._teardownNet(); this.role = 'guest'; this.code = code;
                this._set('connecting');
                try {
                    const peer = await Lite4.p2p.make();
                    this.peer = peer;
                    peer.on('error', (e) => {
                        if (this.state === 'connected') return;
                        const t = e && e.type;
                        const msg = t === 'peer-unavailable' ? tl('l.game_p2p.room_not_found') : '❌ ' + (t || (e && e.message) || '?');
                        this._teardownNet(); this.role = null; this._set('idle', msg);
                    });
                    peer.on('open', () => {
                        const c = peer.connect('berkeos-game-' + gameId + '-' + code, { reliable: true });
                        this._wire(c);
                        setTimeout(() => { if (this.state === 'connecting') { this._teardownNet(); this.role = null; this._set('idle', tl('l.game_p2p.could_not_connect_timeout')); } }, 20000);
                    });
                } catch (e) { this._teardownNet(); this.role = null; this._set('idle', '❌ PeerJS: ' + (e && e.message)); }
            },

            restart: function () {
                if (!this.online) return;
                if (this.role === 'host') {
                    this.seed = newSeed();
                    this.send({ t: 'start', seed: this.seed });
                    try { hooks.onStart && hooks.onStart({ role: 'host', seed: this.seed, session: this }); } catch (e) { console.error(e); }
                } else this.send({ t: 'rematch' });
            },

            _teardownNet: function () {
                try { if (this.conn) this.conn.close(); } catch (e) {}
                try { if (this.peer) this.peer.destroy(); } catch (e) {}
                this.conn = null; this.peer = null;
            },

            leave: function () {
                const was = this.state === 'connected';
                this._teardownNet();
                this.role = null; this.code = ''; this.state = 'idle'; this.error = '';
                if (this.ov) this._draw();
                if (was) { try { hooks.onEnd && hooks.onEnd(this); } catch (e) { console.error(e); } }
                try { hooks.onState && hooks.onState(this); } catch (e) { console.error(e); }
            },

            destroy: function () {
                this._gone = true; clearInterval(this._alive);
                this._teardownNet(); this._closeOv();
                this.state = 'idle'; this.role = null;
            },

            open: function () { if (!this.ov) this._mkOv(); this._draw(); },
            _closeOv: function () { if (this.ov) { this.ov.remove(); this.ov = null; } },
            _mkOv: function () {
                const ov = document.createElement('div');
                ov.className = 'gp2p-ov';
                const hd = this.container.querySelector('.window-header');
                const top = hd ? (hd.offsetTop + hd.offsetHeight) : 0;
                ov.style.cssText = 'position:absolute;top:' + top + 'px;left:0;right:0;bottom:0;z-index:60;background:rgba(5,8,18,.82);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;';
                ov.addEventListener('mousedown', (e) => e.stopPropagation());
                ov.addEventListener('keydown', (e) => e.stopPropagation());
                this.container.appendChild(ov);
                this.ov = ov;
            },
            _draw: function () {
                const ov = this.ov; if (!ov) return;
                const btn = 'padding:8px 14px;border:0;border-radius:9px;cursor:pointer;font:600 13px system-ui;background:rgba(255,255,255,.14);color:#fff;';
                const pri = 'padding:8px 14px;border:0;border-radius:9px;cursor:pointer;font:700 13px system-ui;background:#00D4FF;color:#04202a;';
                let body = '';
                if (this.state === 'idle' || this.state === 'closed') {
                    body = `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                        <button class="gp-create" style="${pri}">🏠 ${esc(tl('l.game_p2p.create_room'))}</button></div>
                        <div style="opacity:.6;font-size:12px;">${esc(tl('l.game_p2p.or'))}</div>
                        <div style="display:flex;gap:8px;justify-content:center;">
                        <input class="gp-code" maxlength="6" placeholder="${esc(tl('l.game_p2p.room_code'))}" style="width:120px;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);color:#fff;font:600 14px ui-monospace,Consolas,monospace;text-transform:lowercase;text-align:center;">
                        <button class="gp-join" style="${btn}">${esc(tl('l.airdrop.join'))}</button></div>`;
                } else if (this.state === 'wait') {
                    body = `<div style="opacity:.7;font-size:12px;">${esc(tl('l.game_p2p.room_code'))}</div>
                        <div style="font:700 30px ui-monospace,Consolas,monospace;letter-spacing:4px;">${esc(this.code)}</div>
                        <div style="opacity:.75;font-size:12.5px;">${esc(tl('l.game_p2p.send_the_code_to_your_friend_the_gam'))}</div>
                        <div style="display:flex;gap:8px;justify-content:center;"><button class="gp-copy" style="${btn}">📋 ${esc(tl('l.airdrop.copy'))}</button><button class="gp-leave" style="${btn}">${esc(tl('l.airdrop.cancel'))}</button></div>`;
                } else if (this.state === 'connecting') {
                    body = `<div style="font-size:26px;">⏳</div><div style="opacity:.8;font-size:13px;">${esc(tl('l.device_peripherals.connecting'))}</div>
                        <button class="gp-leave" style="${btn}">${esc(tl('l.airdrop.cancel'))}</button>`;
                } else if (this.state === 'connected') {
                    body = `<div style="font-size:26px;">✅</div><div style="font-size:13px;">${esc(tl('l.game_p2p.connected_room'))} <b>${esc(this.code)}</b></div>
                        <div style="display:flex;gap:8px;justify-content:center;"><button class="gp-leave" style="${btn}">${esc(tl('l.game_p2p.leave_room'))}</button></div>`;
                }
                const err = this.error ? `<div style="color:#ff9a9a;font-size:12.5px;">${esc(this.error)}</div>` : '';
                ov.innerHTML = `<div style="min-width:250px;max-width:340px;padding:18px 20px;border-radius:16px;background:#12182b;border:1px solid rgba(255,255,255,.14);color:#fff;font:13px system-ui,sans-serif;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);">
                    <b style="font-size:16px;">🌐 ${esc(tl('l.game_p2p.play_online'))}</b>${body}${err}
                    <button class="gp-close" style="${btn}background:transparent;opacity:.7;font-weight:500;">${esc(tl('l.airdrop.close'))}</button></div>`;
                const q = (c) => ov.querySelector(c);
                if (q('.gp-create')) q('.gp-create').onclick = () => this.create();
                if (q('.gp-join')) q('.gp-join').onclick = () => this.join(q('.gp-code').value);
                if (q('.gp-code')) q('.gp-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.join(e.target.value); });
                if (q('.gp-leave')) q('.gp-leave').onclick = () => this.leave();
                if (q('.gp-close')) q('.gp-close').onclick = () => this._closeOv();
                if (q('.gp-copy')) q('.gp-copy').onclick = () => { try { navigator.clipboard.writeText(this.code); } catch (e) {} };
            }
        };

        s._alive = setInterval(() => { if (!document.body.contains(container)) s.destroy(); }, 3000);
        return s;
    }

    function ensure(holder, key, gameId, container, hooks) {
        if (holder[key] && !holder[key]._gone && holder[key].container === container) return holder[key];
        if (holder[key]) { try { holder[key].destroy(); } catch (e) {} }
        holder[key] = attach(gameId, container, hooks);
        return holder[key];
    }

    return { attach, ensure, rng, newSeed };
})();
window.GameP2P = GameP2P;
