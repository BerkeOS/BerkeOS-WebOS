const Lite6 = {
    get: (k, d) => LiteStore.get('lite6_' + k, d),
    set: (k, v) => LiteStore.set('lite6_' + k, v),
    esc: (s) => LiteUI.esc(s),

    MODS: {
        stage: { g: 'L6Stage', f: 'js/ui/lite6/stage.js' },
        captions: { g: 'L6Captions', f: 'js/ui/lite6/captions.js' },
        miniplayer: { g: 'L6MiniPlayer', f: 'js/ui/lite6/miniplayer.js' }
    },
    run: function (mod, method, arg) {
        const m = this.MODS[mod]; if (!m) return Promise.resolve();
        return Lite4.lazyRun('l6' + mod, [m.f], () => {
            const o = window[m.g];
            if (o && typeof o[method] === 'function') return o[method](arg);
        });
    },

    ai: async function (prompt) {
        if (typeof BerkeAI === 'undefined' || typeof BerkeAI.ask !== 'function') throw new Error('BerkeAI yok');
        const keep = Array.isArray(BerkeAI.conversationHistory) ? BerkeAI.conversationHistory : null;
        const saved = keep ? keep.slice() : null;
        if (keep) keep.length = 0;
        try {
            const r = await BerkeAI.ask(prompt, {});
            if (r && r.success === false) throw new Error(r.message || r.error || 'AI hatası');
            return String((r && (r.reply || r.message)) || '').trim();
        } finally {
            if (keep) { keep.length = 0; saved.forEach(m => keep.push(m)); }
        }
    },

    vfsWrite: function (folder, name, content) {
        try {
            const home = ['Kullanıcılar', VirtualFS.homeName()];
            const prev = VirtualFS.currentPath, prevTrash = VirtualFS.viewingTrash;
            try {
                VirtualFS.viewingTrash = false;
                VirtualFS.currentPath = home;
                const hd = VirtualFS.getCurrentDir();
                if (!hd) return null;
                if (!hd.children[folder]) VirtualFS.createFolder(folder);
                VirtualFS.currentPath = home.concat([folder]);
                const dir = VirtualFS.getCurrentDir();
                let nm = name, i = 2;
                const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
                while (dir.children[nm]) nm = base + ' (' + (i++) + ')' + ext;
                const ok = VirtualFS.createFile(nm, content);
                try { if (VirtualFS.scheduleSave) VirtualFS.scheduleSave(); } catch (e) {}
                return ok === false ? null : nm;
            } finally { VirtualFS.currentPath = prev; VirtualFS.viewingTrash = prevTrash; }
        } catch (e) { console.warn('[Lite6] vfsWrite', e); return null; }
    }
};
window.Lite6 = Lite6;

const SysNotify = {
    enabled: () => !!Lite6.get('sysnotify', false) && ('Notification' in window) && Notification.permission === 'granted',
    enable: async function () {
        if (!('Notification' in window)) { LiteUI.notify('🔔', tl('l.lite6_core.this_browser_does_not_support_system'), '🔔'); return false; }
        let p = Notification.permission;
        if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) { p = 'denied'; } }
        if (p !== 'granted') { Lite6.set('sysnotify', false); return false; }
        Lite6.set('sysnotify', true);
        this.show(tl('l.lite6_core.berkeos_notifications_on'), tl('l.lite6_core.you_will_be_notified_even_when_the_a'), true);
        return true;
    },
    disable: function () { Lite6.set('sysnotify', false); },
    show: function (title, body, force) {
        if (!force && !this.enabled()) return;
        const t = String(title || 'BerkeOS'), b = String(body || '');
        const opts = { body: b, icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png', tag: 'berkeos-' + t.slice(0, 24), renotify: true };
        try {
            const n = new Notification(t, opts);
            n.onclick = () => { try { window.focus(); } catch (e) {} n.close(); };
        } catch (e) {
            try { navigator.serviceWorker.getRegistration().then(r => r && r.showNotification(t, opts)); } catch (e2) {}
        }
    },
    maybe: function (title, message, icon, silent, options) {
        try {
            if (silent || (options && options.silent)) return;
            if (!this.enabled()) return;
            if (!document.hidden && document.hasFocus()) return;
            const urgent = !!(options && (options.urgent || options.critical));
            if (!urgent && typeof NotifDND !== 'undefined' && NotifDND.isActive && NotifDND.isActive()) return;
            const strip = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').slice(0, 220);
            this.show((icon ? icon + ' ' : '') + strip(title), strip(message));
        } catch (e) {}
    }
};
window.SysNotify = SysNotify;
(function () {
    const orig = window.showNotification;
    if (typeof orig !== 'function' || orig._l6) return;
    const wrapped = function (title, message, icon, silent, options) {
        const id = orig.apply(this, arguments);
        SysNotify.maybe(title, message, icon, silent, options);
        return id;
    };
    wrapped._l6 = true;
    window.showNotification = wrapped;
})();

const AutoTheme = {
    cfg: () => Object.assign({ on: false, mode: 'time', dayTheme: 'BerkeAero', nightTheme: 'BerkeDark', dayStart: '07:00', nightStart: '19:00', lat: null, lon: null }, Lite6.get('autotheme', {})),
    save: function (c) { Lite6.set('autotheme', c); },
    _min: (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); return m ? (+m[1]) * 60 + (+m[2]) : 0; },
    sunTimes: function (lat, lon, date) {
        const rad = Math.PI / 180, d = date || new Date();
        const start = new Date(d.getFullYear(), 0, 0), n = Math.floor((d - start) / 86400000);
        const g = (2 * Math.PI / 365) * (n - 1 + (12 - 12) / 24);
        const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
        const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
        const cosH = (Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl))) - Math.tan(lat * rad) * Math.tan(decl);
        if (cosH > 1) return { rise: 12 * 60, set: 12 * 60 };
        if (cosH < -1) return { rise: 0, set: 24 * 60 };
        const ha = Math.acos(cosH) / rad;
        const tz = -d.getTimezoneOffset();
        return { rise: 720 - 4 * (lon + ha) - eqt + tz, set: 720 - 4 * (lon - ha) - eqt + tz };
    },
    isDay: function (c) {
        const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
        let a = this._min(c.dayStart), b = this._min(c.nightStart);
        if (c.mode === 'sun' && c.lat != null && c.lon != null) { const s = this.sunTimes(c.lat, c.lon, now); a = s.rise; b = s.set; }
        return a <= b ? (m >= a && m < b) : (m >= a || m < b);
    },
    tick: function (force) {
        const c = this.cfg(); if (!c.on) return;
        const day = this.isDay(c), period = day ? 'day' : 'night';
        if (!force && Lite6.get('autotheme_last', '') === period) return;
        const name = day ? c.dayTheme : c.nightTheme;
        if (typeof applyTheme === 'function' && typeof Themes !== 'undefined' && Themes[name]) {
            try { applyTheme(name); Lite6.set('autotheme_last', period); } catch (e) { console.warn('[AutoTheme]', e); }
        }
    },
    locate: function () {
        return new Promise((res) => {
            if (!navigator.geolocation) return res(null);
            navigator.geolocation.getCurrentPosition(p => res({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }), () => res(null), { timeout: 10000, maximumAge: 86400000 });
        });
    },
    init: function () {
        setTimeout(() => this.tick(false), 3500);
        setInterval(() => this.tick(false), 60000);
    }
};
window.AutoTheme = AutoTheme;

const FolderStyle = {
    COLORS: [
        { id: 'red', hex: '#ef4444', f: 'hue-rotate(-40deg) saturate(1.7)' },
        { id: 'orange', hex: '#f97316', f: 'hue-rotate(-14deg) saturate(1.5)' },
        { id: 'green', hex: '#22c55e', f: 'hue-rotate(85deg) saturate(1.4)' },
        { id: 'teal', hex: '#14b8a6', f: 'hue-rotate(130deg) saturate(1.4)' },
        { id: 'blue', hex: '#3b82f6', f: 'hue-rotate(172deg) saturate(1.5)' },
        { id: 'purple', hex: '#8b5cf6', f: 'hue-rotate(228deg) saturate(1.4)' },
        { id: 'pink', hex: '#ec4899', f: 'hue-rotate(290deg) saturate(1.5)' },
        { id: 'gray', hex: '#9ca3af', f: 'grayscale(1) brightness(1.15)' }
    ],
    EMOJIS: ['📚', '🎮', '🎵', '🎬', '📷', '💼', '🏠', '⭐', '❤️', '🔒', '🧪', '🎨', '💻', '🚀', '📝', '🧾'],
    sig: (st) => st ? ((st.c || '') + '|' + (st.e || '')) : '',
    _filter: function (id) { const c = this.COLORS.find(x => x.id === id); return c ? c.f : ''; },

    node: function (dirNode, name) { try { return dirNode && dirNode.children && dirNode.children[name]; } catch (e) { return null; } },

    dialog: function (name) {
        const dir = VirtualFS.getCurrentDir(), node = this.node(dir, name);
        if (!node || node.type !== 'folder') return;
        const st = Object.assign({}, node.berkeStyle || {});
        const old = document.getElementById('l6-fs-ov'); if (old) old.remove();
        const ov = document.createElement('div');
        ov.id = 'l6-fs-ov'; ov.className = 'lite-modal-ov';
        const E = Lite6.esc;
        const draw = () => {
            ov.innerHTML = `<div class="lite-modal" style="min-width:300px;max-width:360px" role="dialog" aria-modal="true">
                <div class="lite-modal-title">🎨 ${E(tl('l.lite6_core.customize_folder_2'))}</div>
                <div class="lite-modal-msg" style="margin-bottom:6px">${E(name)}</div>
                <div style="font-size:12px;opacity:.7;margin:6px 0 4px">${E(tl('l.berkestudio.color'))}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">${this.COLORS.map(c => `<span data-c="${c.id}" title="${c.id}" style="width:28px;height:28px;border-radius:50%;background:${c.hex};cursor:pointer;border:3px solid ${st.c === c.id ? '#fff' : 'transparent'};box-shadow:0 2px 8px rgba(0,0,0,.4)"></span>`).join('')}</div>
                <div style="font-size:12px;opacity:.7;margin:12px 0 4px">${E(tl('l.lite6_core.emoji_replaces_the_folder_icon'))}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">${this.EMOJIS.map(e => `<span data-e="${e}" style="width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:19px;cursor:pointer;background:${st.e === e ? 'rgba(0,212,255,.25)' : 'rgba(255,255,255,.07)'}">${e}</span>`).join('')}</div>
                <div class="lite-modal-btns" style="margin-top:16px">
                    <button class="lite-btn" data-r="reset">${E(tl('l.berkestudio.reset'))}</button>
                    <button class="lite-btn primary" data-r="ok">${E(tl('l.lite6_core.ok'))}</button>
                </div></div>`;
        };
        draw();
        ov.addEventListener('click', (ev) => {
            const c = ev.target.closest('[data-c]'), e = ev.target.closest('[data-e]'), r = ev.target.closest('[data-r]');
            if (c) { st.c = (st.c === c.dataset.c) ? undefined : c.dataset.c; draw(); return; }
            if (e) { st.e = (st.e === e.dataset.e) ? undefined : e.dataset.e; draw(); return; }
            if (r && r.dataset.r === 'reset') { delete node.berkeStyle; this._persist(); ov.remove(); return; }
            if (r && r.dataset.r === 'ok') { if (st.c || st.e) node.berkeStyle = { c: st.c, e: st.e }; else delete node.berkeStyle; this._persist(); ov.remove(); return; }
            if (ev.target === ov) ov.remove();
        });
        document.body.appendChild(ov);
    },
    _persist: function () { try { if (VirtualFS.scheduleSave) VirtualFS.scheduleSave(); } catch (e) {} this.decorate(); },

    _apply: function (host, iconEl, st) {
        const sig = this.sig(st);
        if (host.dataset.l6fs === sig) return;
        host.dataset.l6fs = sig;
        if (!iconEl) return;
        if (!iconEl.dataset.l6orig) iconEl.dataset.l6orig = iconEl.innerHTML;
        if (st && st.e) {
            iconEl.innerHTML = `<span style="font-size:1.25em;line-height:1;display:inline-block">${Lite6.esc(st.e)}</span>`;
            iconEl.style.filter = '';
        } else {
            iconEl.innerHTML = iconEl.dataset.l6orig;
            iconEl.style.filter = (st && st.c) ? this._filter(st.c) : '';
        }
    },
    _unescapeJs: (s) => s.replace(/\\(.)/g, '$1'),

    decorate: function () {
        const dir = (typeof VirtualFS !== 'undefined') ? VirtualFS.getCurrentDir() : null;
        if (dir) {
            document.querySelectorAll('[oncontextmenu*="showExplorerContext"][onclick*="\'folder\'"]').forEach(el => {
                const m = /explorerItemClick\(event,\s*'((?:\\.|[^'\\])*)'\s*,\s*'folder'\)/.exec(el.getAttribute('onclick') || '');
                if (!m) return;
                const name = this._unescapeJs(m[1]);
                const node = this.node(dir, name);
                const lab = el.querySelector('.explorer-name-label');
                const iconEl = lab && lab.previousElementSibling;
                if (!iconEl) return;
                this._apply(el, iconEl, node && node.berkeStyle);
            });
        }
        try {
            const dd = (typeof DesktopFiles !== 'undefined') ? DesktopFiles.dir() : null;
            if (dd) document.querySelectorAll('#desktop-icons .desktop-icon[data-vfs]').forEach(el => {
                const node = this.node(dd, el.dataset.vfs);
                if (!node || node.type !== 'folder') return;
                this._apply(el, el.querySelector('.icon'), node.berkeStyle);
            });
        } catch (e) {}
    },
    init: function () {
        let t = 0;
        const sched = () => { if (t) return; t = setTimeout(() => { t = 0; try { this.decorate(); } catch (e) {} }, 120); };
        new MutationObserver((muts) => {
            for (const m of muts) {
                for (const n of m.addedNodes) {
                    if (n.nodeType !== 1) continue;
                    if ((n.closest && n.closest('.window, #desktop-icons')) || (n.matches && n.matches('.window, .desktop-icon'))) { sched(); return; }
                }
            }
        }).observe(document.body, { childList: true, subtree: true });
        sched();
    }
};
window.FolderStyle = FolderStyle;
(function () {
    if (typeof LiteFiles === 'undefined' || typeof LiteFiles.contextItems !== 'function') return;
    const orig = LiteFiles.contextItems.bind(LiteFiles);
    LiteFiles.contextItems = function (filename, type) {
        let h = orig(filename, type);
        if (type === 'folder') {
            const enc = encodeURIComponent(filename);
            h += `<div class="item" onclick="FolderStyle.dialog(decodeURIComponent('${enc}'))"><span class="icon">🎨</span> ${Lite6.esc(tl('l.lite6_core.customize_folder'))}</div>`;
        }
        return h;
    };
})();

(function () {
    if (typeof CommandPalette === 'undefined' || typeof CommandPalette.commands !== 'function' || CommandPalette._l6) return;
    const orig = CommandPalette.commands;
    CommandPalette._l6 = true;
    CommandPalette.commands = function () {
        const c = orig.apply(this, arguments);
        const add = (id, icon, title, keys, run) => c.push({ id: 'cmd:' + id, group: 'commands', icon, title, keys: keys + ' ' + title, run, sub: tl('l.berkestudio.command') });
        add('l6-stage', '🗂️', tl('l.lite6_core.toggle_stage_manager'), 'stage manager asama pencere', () => Lite6.run('stage', 'toggle'));
        add('l6-captions', '💬', tl('l.lite6_core.toggle_live_captions'), 'live caption altyazi ceviri', () => Lite6.run('captions', 'toggle'));
        add('l6-miniplayer', '🎵', tl('l.extras.mini_player'), 'mini player oynatici muzik pip', () => Lite6.run('miniplayer', 'toggle'));
        add('l6-eyedropper', '🎯', tl('l.lite6_core.pick_a_color_from_screen'), 'eyedropper renk color picker', () => Lite6.pickColor());
        return c;
    };
})();

Lite6.pickColor = async function () {
    if (!('EyeDropper' in window)) { LiteUI.notify('🎯', tl('l.lite6_core.this_browser_does_not_support_the_ey')); return null; }
    try {
        const r = await new EyeDropper().open();
        try { await navigator.clipboard.writeText(r.sRGBHex); } catch (e) {}
        LiteUI.notify('🎯', r.sRGBHex.toUpperCase() + ' — ' + tl('l.lite6_core.copied_to_clipboard'));
        return r.sRGBHex;
    } catch (e) { return null; }
};

(function () {
    const A = (id, icon, key, file, cat) => Lite4.defineApp({ id, icon, name: tl(key), category: cat || 'Araç', scripts: ['js/apps/lite6/' + file + '.js'] });
    A('voicerec', '🎙️', 'l.lite6_core.voice_recorder', 'voicerec', 'Medya');
    A('kanban', '🗂️', 'l.lite6_core.to_do_kanban', 'kanban', 'Verimlilik');
    A('minitools', '🧰', 'l.lite6_core.mini_tools', 'minitools', 'Araç');
    A('extras', '✨', 'l.lite6_core.extras', 'extras', 'Sistem');
})();


Lite6.kanbanRemind = function () {
    try {
        const d = Lite6.get('kanban', null); if (!d || !Array.isArray(d.boards)) return;
        let dirty = false; const today = new Date().toDateString();
        d.boards.forEach(b => {
            const done = b.cols && b.cols.length ? b.cols[b.cols.length - 1].id : null;
            (b.cards || []).forEach(c => {
                if (c.col === done || !c.due) return;
                const diff = Math.floor((new Date(c.due + 'T23:59:59') - new Date()) / 86400000);
                const key = diff < 0 ? 'over' : diff === 0 ? 'today' : '';
                if (!key || c.notified === key + ':' + today) return;
                c.notified = key + ':' + today; dirty = true;
                showNotification(key === 'over' ? '⚠️ ' + tl('l.lite6_core.overdue_task') : '📅 ' + tl('l.lite6_core.due_today'), c.title, '🗂️');
            });
        });
        if (dirty) Lite6.set('kanban', d);
    } catch (e) {}
};

(function () {
    const boot = () => {
        try { FolderStyle.init(); } catch (e) { console.warn('[Lite6] FolderStyle', e); }
        try { AutoTheme.init(); } catch (e) { console.warn('[Lite6] AutoTheme', e); }
        setTimeout(() => Lite6.kanbanRemind(), 6000); setInterval(() => Lite6.kanbanRemind(), 300000);
        setTimeout(() => {
            if (Lite6.get('stage_on', false)) Lite6.run('stage', 'enable');
            if (Lite6.get('miniplayer_on', false)) Lite6.run('miniplayer', 'show');
        }, 3000);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
    else setTimeout(boot, 0);
})();
