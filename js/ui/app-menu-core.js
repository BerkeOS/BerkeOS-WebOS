const AppMenu = {
    PATHS: {
        open:     '<path d="M8 5v14l11-7z"/>',
        show:     '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        hide:     '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9"/><path d="M6.6 6.7C3.8 8.4 2 12 2 12s3.6 6 10 6a9.7 9.7 0 0 0 4-.9"/>',
        pin:      '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
        unpin:    '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/><path d="M4 4l16 16"/>',
        minimize: '<path d="M5 18h14"/>',
        maximize: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
        restore:  '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V7a2 2 0 0 1 2-2h8"/>',
        restart:  '<path d="M20 11A8 8 0 0 0 6 6.3L3 9"/><path d="M4 13a8 8 0 0 0 14 4.7L21 15"/><path d="M3 5v4h4"/><path d="M21 19v-4h-4"/>',
        close:    '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
        top:      '<path d="M12 20V8"/><path d="M7 12l5-5 5 5"/><path d="M5 4h14"/>',
        snapL:    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/><path d="M3 4h9v16H3z" fill="currentColor" fill-opacity=".35"/>',
        snapR:    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/><path d="M12 4h9v16h-9z" fill="currentColor" fill-opacity=".35"/>',
        center:   '<circle cx="12" cy="12" r="3"/><path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/>',
        power:    '<path d="M12 3v9"/><path d="M6.5 6.8a8 8 0 1 0 11 0"/>',
        copy:     '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
        info:     '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
        image:    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
        reset:    '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/>',
        trash:    '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.9 7.9 0 0 0 0-2l2-1.4-2-3.4-2.3.7a8 8 0 0 0-1.7-1L15 3h-6l-.4 2.9a8 8 0 0 0-1.7 1l-2.3-.7-2 3.4 2 1.4a8 8 0 0 0 0 2l-2 1.4 2 3.4 2.3-.7a8 8 0 0 0 1.7 1L9 21h6l.4-2.9a8 8 0 0 0 1.7-1l2.3.7 2-3.4z"/>',
        grid:     '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
        check:    '<path d="M5 12l5 5 9-9"/>'
    },
    MAP: {
        open: 'am_open', show: 'am_show', hide: 'am_hide', pin: 'am_pin', unpin: 'am_unpin', minimize: 'am_min', maximize: 'am_max',
        restore: 'am_restore', top: 'am_top', snapL: 'am_snapL', snapR: 'am_snapR', center: 'am_center', power: 'am_power', grid: 'am_grid',
        move: 'am_move', restart: 'refresh', close: 'x', copy: 'copy', info: 'info', image: 'image', reset: 'undo', trash: 'trash',
        settings: 'settings', check: 'check'
    },
    EMOJI: {
        am_open: '▶️', am_show: '👁️', am_hide: '🙈', am_pin: '📌', am_unpin: '📍', am_min: '➖', am_max: '🔲', am_restore: '🗗',
        am_top: '🔝', am_snapL: '◧', am_snapR: '◨', am_center: '🎯', am_power: '⏻', am_grid: '🪟', am_move: '🔀'
    },
    _registered: false,
    register: function () {
        if (this._registered || typeof IconPacks === 'undefined') return;
        this._registered = true;
        const alias = { am_open: 'open', am_show: 'show', am_hide: 'hide', am_pin: 'pin', am_unpin: 'unpin', am_min: 'minimize', am_max: 'maximize',
            am_restore: 'restore', am_top: 'top', am_snapL: 'snapL', am_snapR: 'snapR', am_center: 'center', am_power: 'power', am_grid: 'grid' };
        this.PATHS.move = '<path d="M4 12h16"/><path d="M16 8l4 4-4 4"/><path d="M8 8l-4 4 4 4"/>';
        alias.am_move = 'move';
        ['lucide', 'tabler'].forEach(pk => { if (IconPacks[pk]) Object.keys(alias).forEach(k => { IconPacks[pk].icons[k] = this.PATHS[alias[k]]; }); });
        if (IconPacks.emoji) Object.assign(IconPacks.emoji.icons, this.EMOJI);
    },
    icon: function (name, px) {
        px = px || 16;
        this.register();
        if (typeof IconSettings !== 'undefined' && this.MAP[name]) {
            const r = IconSettings.render(this.MAP[name], { size: px });
            if (r) return r;
        }
        const p = this.PATHS[name]; if (!p) return '';
        return '<svg class="am-ic" viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="var(--app-icon-color, currentColor)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    },
    _t: function (k, fb) { return (typeof t === 'function') ? t(k, fb) : fb; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    app: function (id) { try { return (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(a => a.id === id) : null; } catch (e) { return null; } },
    win: function (id) { return document.querySelector('.window[data-app="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); },
    isMin: function (w) { return !!w && (w.classList.contains('minimized') || w.style.display === 'none'); },
    isSystem: function (id) { return (typeof AppContextMenu !== 'undefined') ? AppContextMenu.isSystem(id) : false; },

    openOrShow: function (id) {
        const w = this.win(id);
        if (w && this.isMin(w)) { w.classList.remove('minimized'); w.style.display = ''; }
        if (w && typeof bringToFront === 'function') bringToFront(w);
        else if (id === 'recyclebin' && typeof openRecycleBin === 'function') openRecycleBin();
        else openApp(id);
    },
    restartApp: function (id) {
        const w = this.win(id);
        if (w && typeof closeWindow === 'function') closeWindow(w);
        setTimeout(() => openApp(id), 450);
    },
    snap: function (w, side) {
        if (!w) return;
        if (w.dataset.maximized === 'true' && typeof maximizeWindow === 'function') maximizeWindow(w);
        w.classList.remove('minimized'); w.style.display = '';
        const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
        const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
        const W = Math.floor((window.innerWidth - ins.left - ins.right) / 2), H = window.innerHeight - reserved;
        w.style.width = W + 'px'; w.style.height = H + 'px';
        w.style.top = '0px'; w.style.left = (ins.left + (side === 'left' ? 0 : W)) + 'px';
        if (typeof bringToFront === 'function') bringToFront(w);
    },
    center: function (w) {
        if (!w) return;
        if (w.dataset.maximized === 'true' && typeof maximizeWindow === 'function') maximizeWindow(w);
        const r = w.getBoundingClientRect();
        const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
        const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
        w.style.left = Math.max(ins.left, Math.round(ins.left + (window.innerWidth - ins.left - ins.right - r.width) / 2)) + 'px';
        w.style.top = Math.max(0, Math.round((window.innerHeight - reserved - r.height) / 2)) + 'px';
        if (typeof bringToFront === 'function') bringToFront(w);
    },
    toast: function (msg, icon) { try { if (typeof showNotification === 'function') showNotification(this._t('appmenu.properties', 'Özellikler'), msg, icon || 'ℹ️', true); } catch (e) {} },
    copyName: function (id) {
        const a = this.app(id); const name = (a && a.name) || id;
        const done = () => this.toast(this._t('appmenu.copied', 'Kopyalandı') + ': ' + name, '📋');
        try { navigator.clipboard.writeText(name).then(done, done); } catch (e) { done(); }
    },
    properties: function (id) {
        const a = this.app(id) || {}; const T = (k, f) => this._t(k, f);
        const w = this.win(id);
        const lines = [
            T('appmenu.p_name', 'Ad') + ': ' + (a.name || id),
            T('appmenu.p_id', 'Kimlik') + ': ' + id,
            T('appmenu.p_cat', 'Kategori') + ': ' + (a.category || '—'),
            T('appmenu.p_type', 'Tür') + ': ' + (this.isSystem(id) ? T('appmenu.p_system', 'Sistem uygulaması') : T('appmenu.p_user', 'Kullanıcı uygulaması')),
            T('appmenu.p_status', 'Durum') + ': ' + (w ? T('appmenu.p_running', 'Çalışıyor') : T('appmenu.p_closed', 'Kapalı'))
        ];
        if (typeof StartupApps !== 'undefined') lines.push(T('appmenu.p_startup', 'Açılışta başlat') + ': ' + (StartupApps.isEnabled(id) ? T('appmenu.p_yes', 'Evet') : T('appmenu.p_no', 'Hayır')));
        if (window.LiteUI && LiteUI.ask) LiteUI.ask({ title: T('appmenu.properties', 'Özellikler'), message: lines.join('\n'), okLabel: T('appmenu.close', 'Kapat') });
        else alert(lines.join('\n'));
    },

    rows: function (id, opts) {
        opts = opts || {}; const T = (k, f) => this._t(k, f);
        const a = this.app(id) || { name: id, icon: '📱' };
        const w = this.win(id); const min = this.isMin(w); const maxed = !!w && w.dataset.maximized === 'true';
        const R = [{ head: true, id: id, name: a.name, icon: a.icon }];
        R.push({ icon: w ? 'show' : 'open', label: w ? T('appmenu.show', 'Göster') : T('context.app_open', 'Aç'), fn: () => this.openOrShow(id) });
        if (w && window.MultiInstance && MultiInstance.canOpen(id)) R.push({ icon: 'open', label: T('appmenu.new_window', 'Yeni pencerede aç'), fn: () => MultiInstance.open(id) });
        if (opts.pin && opts.pin.length) opts.pin.forEach(r => R.push(r));
        if (w) {
            R.push({ sep: true });
            if (!min) R.push({ icon: 'minimize', label: T('appmenu.minimize', 'Küçült'), fn: () => { if (typeof minimizeWindow === 'function') minimizeWindow(w); } });
            R.push({ icon: maxed ? 'restore' : 'maximize', label: maxed ? T('appmenu.restore', 'Önceki Boyut') : T('appmenu.maximize', 'Büyüt'), fn: () => { w.classList.remove('minimized'); w.style.display = ''; if (typeof maximizeWindow === 'function') maximizeWindow(w); } });
            R.push({ icon: 'snapL', label: T('appmenu.snap_left', 'Sola Yasla'), fn: () => this.snap(w, 'left') });
            R.push({ icon: 'snapR', label: T('appmenu.snap_right', 'Sağa Yasla'), fn: () => this.snap(w, 'right') });
            R.push({ icon: 'center', label: T('appmenu.center', 'Ortala'), fn: () => this.center(w) });
            R.push({ icon: 'top', label: T('appmenu.on_top', 'Her Zaman Üstte'), check: w.dataset.alwaysTop === 'true',
                     fn: () => { w.dataset.alwaysTop = (w.dataset.alwaysTop === 'true') ? 'false' : 'true'; if (typeof bringToFront === 'function') bringToFront(w); } });
            R.push({ icon: 'restart', label: T('appmenu.restart', 'Uygulamayı Yeniden Başlat'), fn: () => this.restartApp(id) });
            R.push({ icon: 'close', label: T('appmenu.close', 'Kapat'), danger: true, fn: () => { if (typeof closeWindow === 'function') closeWindow(w); } });
        }
        if (w && typeof VirtualDesktops !== 'undefined' && VirtualDesktops.desktops.length > 1) {
            const VD = VirtualDesktops, owner = VD.ownerOf(id);
            if (owner !== VD.activeId) R.push({ icon: 'move', label: T('appmenu.bring_here', 'Bu Masaüstüne Getir'), fn: () => VD.moveApp(id, VD.activeId) });
            VD.desktops.filter(d => d.id !== owner && !(owner !== VD.activeId && d.id === VD.activeId)).slice(0, 5).forEach(d => {
                R.push({ icon: 'move', label: T('appmenu.move_to', '{name} Masaüstüne Taşı').replace('{name}', d.name), fn: () => VD.moveApp(id, d.id) });
            });
        }
        R.push({ sep: true });
        if (typeof StartupApps !== 'undefined' && a.installed !== false && id !== 'recyclebin') {
            const on = StartupApps.isEnabled(id);
            R.push({ icon: 'power', label: T('appmenu.startup', 'Açılışta Başlat'), check: on, fn: () => StartupApps.set(id, !on) });
        }
        R.push({ icon: 'copy', label: T('appmenu.copy_name', 'Adı Kopyala'), fn: () => this.copyName(id) });
        R.push({ icon: 'info', label: T('appmenu.properties', 'Özellikler'), fn: () => this.properties(id) });
        if (opts.extra && opts.extra.length) { R.push({ sep: true }); opts.extra.forEach(r => R.push(r)); }
        return R.filter((r, i, arr) => !(r.sep && (i === 0 || arr[i - 1].sep || i === arr.length - 1)));
    },
    headIcon: function (r, px) {
        return (typeof AppIcons !== 'undefined') ? AppIcons.html(r.id, r.icon, px || 16) : this.esc(r.icon);
    }
};
window.AppMenu = AppMenu;
