const Menubar = (function () {
    'use strict';

    const LS = 'berkeos_menubar';
    const BASE_H = 34;
    const barH = () => Math.round(BASE_H * (M.cfg.size || 100) / 100);
    const DEFAULTS = { enabled: false, color: '#000000', opacity: 0, blur: 8, size: 100, seconds: false, date: true, status: true };
    const PRESETS = ['#0b0f1a', '#000000', '#1c1c1e', '#0a1928', '#2b1055', '#0f3d3e', '#ffffff'];

    const M = { cfg: Object.assign({}, DEFAULTS), el: null, open: null, clockT: null, watchT: null, shown: false, obs: null, raf: 0, lastApp: null, battery: null, wired: false };

    const $ = (id) => document.getElementById(id);
    const tr = (k, f) => (typeof t === 'function') ? t(k, f) : f;
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s)) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clamp = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
    const call = (fn, ...a) => { try { if (typeof fn === 'function') return fn(...a); } catch (e) { console.warn('Menubar:', e); } };

    function load() {
        try {
            const c = JSON.parse(localStorage.getItem(LS) || 'null');
            if (c && typeof c === 'object') M.cfg = Object.assign({}, DEFAULTS, c);
        } catch (e) {}
        sanitize();
    }
    function sanitize() {
        const c = M.cfg;
        c.enabled = c.enabled === true;
        c.color = /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : DEFAULTS.color;
        c.opacity = clamp(c.opacity, 0, 100, DEFAULTS.opacity);
        c.blur = clamp(c.blur, 0, 60, DEFAULTS.blur);
        c.size = Math.round(clamp(c.size, 50, 200, DEFAULTS.size));
        c.seconds = c.seconds === true;
        c.date = c.date !== false;
        c.status = c.status !== false;
    }
    function save() { try { localStorage.setItem(LS, JSON.stringify(M.cfg)); } catch (e) {} }

    const ic = (p, s) => `<svg viewBox="0 0 24 24" width="${s || 15}" height="${s || 15}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const ICON = {
        cpu: ic('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M9 2v2M9 20v2M2 15h2M2 9h2M20 15h2M20 9h2"/>'),
        battery: ic('<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 11v2M10 11v2"/>', 17),
        wifi: ic('<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M12 20h.01"/>'),
        volume: ic('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>'),
        bell: ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
        check: ic('<polyline points="20 6 9 17 4 12"/>', 12)
    };

    function focusedWin() {
        const all = Array.from(document.querySelectorAll('#window-container .window, .window'));
        const vis = all.filter(w => w.style.display !== 'none' && !w.classList.contains('minimized'));
        return vis.find(w => w.classList.contains('focused')) || vis.slice().sort((a, b) => (parseInt(b.style.zIndex) || 0) - (parseInt(a.style.zIndex) || 0))[0] || null;
    }
    function appName(win) {
        if (!win) return 'BerkeOS';
        const el = win.querySelector('.win-title-text');
        return (el && el.textContent.trim()) || 'BerkeOS';
    }
    function openWindows() {
        return Array.from(document.querySelectorAll('.window')).filter(w => w.dataset.app);
    }
    function luminance(hex) {
        const n = parseInt(hex.slice(1), 16);
        const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
    }
    function rgba(hex, a) {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }

    function sysAct(a) {
        const sm = $('start-menu');
        if (sm && !sm.classList.contains('active')) call(window.toggleStartMenu);
        call(window.systemAction, a);
    }

    function editCtx() {
        const a = document.activeElement;
        const editable = !!a && (a.isContentEditable || (/^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.readOnly && !a.disabled));
        let sel = '';
        try {
            if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && typeof a.selectionStart === 'number') sel = a.value.slice(a.selectionStart, a.selectionEnd);
            else sel = String(window.getSelection ? window.getSelection() : '');
        } catch (e) {}
        return { editable, hasSel: sel.length > 0, el: a };
    }
    const widgetsOn = () => { try { return localStorage.getItem('berkeos_widgets_enabled') !== 'false'; } catch (e) { return true; } };
    function setWidgets(on) {
        try { localStorage.setItem('berkeos_widgets_enabled', on ? 'true' : 'false'); } catch (e) {}
        const b = $('desktop-widgets'); if (b) b.classList.toggle('hidden-board', !on);
        if (on && window.BerkeWidgetDefaults) { try { BerkeWidgetDefaults.apply(); } catch (e) {} }
    }
    const iconsHidden = () => { const c = $('desktop-icons'); return !!c && c.style.visibility === 'hidden'; };
    function setIcons(show) { const c = $('desktop-icons'); if (c) c.style.visibility = show ? '' : 'hidden'; }
    function newDesktopItem(kind) {
        if (typeof DesktopFiles === 'undefined') return;
        const nm = prompt(kind === 'folder' ? tr('explorer.folder_name_prompt', 'Klasör adı:') : tr('explorer.file_name_prompt', 'Dosya adı:'));
        if (!nm) return;
        const ok = kind === 'folder' ? DesktopFiles.createFolder(nm) : DesktopFiles.createFile(nm, tr('context.new_file_content', 'Yeni dosya'));
        if (ok) { call(() => DesktopFiles.refresh()); if (document.querySelector('.window[data-app="explorer"]')) call(window.renderExplorer); }
    }
    function snap(w, zone) { if (w && window.SnapLayouts) call(() => SnapLayouts.placeWindow(w, zone)); }
    function restoreWin(x) {
        if (x.classList.contains('minimized')) { x.classList.remove('minimized'); x.style.display = 'flex'; }
        const tb = document.querySelector(`.taskbar-app[data-app="${x.dataset.app}"]`); if (tb) tb.classList.add('active');
    }

    function cycleWin(dir) {
        const list = openWindows();
        if (list.length < 2) return;
        const cur = focusedWin();
        const i = Math.max(0, list.indexOf(cur));
        const n = list[(i + dir + list.length) % list.length];
        restoreWin(n); call(window.bringToFront, n);
    }
    function nextDesktop() {
        try {
            if (typeof VirtualDesktops === 'undefined') return;
            const V = VirtualDesktops, i = V.desktops.findIndex(d => d.id === V.activeId);
            const n = V.desktops[(i + 1) % V.desktops.length];
            if (n && n.id !== V.activeId) V.switchTo(n.id);
        } catch (e) {}
    }
    function shiftTheme(dir) {
        try { const th = Object.keys(Themes), i = th.indexOf(BerkeOS.store.theme); applyTheme(th[(i + dir + th.length) % th.length], true); } catch (e) {}
    }
    const focusOn = () => { try { return typeof FocusMode !== 'undefined' && FocusMode.isActive(); } catch (e) { return false; } };
    const magOn = () => { try { return typeof isMagnifierOn === 'function' && isMagnifierOn(); } catch (e) { return false; } };

    function defs() {
        const w = focusedWin();
        const hasWin = !!w;
        const maxed = hasWin && w.dataset.maximized === 'true';
        const ec = editCtx();
        const open = (id) => () => call(window.openApp, id);
        const wins = openWindows();
        const winItems = wins.map(x => ({
            l: appName(x), check: x === w,
            fn: () => { restoreWin(x); call(window.bringToFront, x); }
        }));
        const anyMin = wins.some(x => x.classList.contains('minimized'));
        const exec = (cmd) => () => { try { document.execCommand(cmd); } catch (e) {} };
        const paste = () => {
            if (!navigator.clipboard || !navigator.clipboard.readText) return;
            navigator.clipboard.readText().then(txt => { if (ec.el && ec.el.focus) ec.el.focus(); document.execCommand('insertText', false, txt); }).catch(() => {});
        };
        const undoRedo = (redo) => () => {
            if (ec.editable) exec(redo ? 'redo' : 'undo')();
            else if (window.GlobalUndo && GlobalUndo[redo ? 'redo' : 'undo']) call(() => GlobalUndo[redo ? 'redo' : 'undo']());
        };
        return {
            file: [
                { l: tr('menubar.new_window', 'Yeni Pencere'), fn: open('explorer') },
                { l: tr('menubar.open_terminal', 'Yeni Terminal'), fn: open('terminal') },
                { l: tr('menubar.new_folder', 'Yeni Klasör'), fn: () => newDesktopItem('folder') },
                { l: tr('menubar.new_file', 'Yeni Dosya'), fn: () => newDesktopItem('file') },
                { l: tr('menubar.new_note', 'Yeni Not'), fn: open('notepad') },
                { sep: true },
                { l: tr('menubar.open_trash', 'Çöp Kutusunu Aç'), fn: () => call(() => openRecycleBin()) },
                { l: tr('menubar.screenshot', 'Ekran Görüntüsü Al…'), fn: () => call(() => takeScreenshot()) },
                { sep: true },
                { l: tr('menubar.close_window', 'Pencereyi Kapat'), off: !hasWin, fn: () => call(window.closeWindow, w) },
                { l: tr('menubar.close_all', 'Tüm Pencereleri Kapat'), off: !wins.length, fn: () => wins.slice().forEach(x => call(window.closeWindow, x)) },
                { sep: true },
                { l: tr('menubar.print', 'Yazdır…'), k: 'Ctrl+P', fn: () => window.print() }
            ],
            edit: [
                { l: tr('menubar.undo', 'Geri Al'), k: 'Ctrl+Z', fn: undoRedo(false) },
                { l: tr('menubar.redo', 'Yinele'), k: 'Ctrl+Y', fn: undoRedo(true) },
                { sep: true },
                { l: tr('menubar.cut', 'Kes'), k: 'Ctrl+X', off: !(ec.editable && ec.hasSel), fn: exec('cut') },
                { l: tr('menubar.copy', 'Kopyala'), k: 'Ctrl+C', off: !ec.hasSel, fn: exec('copy') },
                { l: tr('menubar.paste', 'Yapıştır'), k: 'Ctrl+V', off: !ec.editable, fn: paste },
                { l: tr('menubar.delete', 'Sil'), off: !(ec.editable && ec.hasSel), fn: exec('delete') },
                { l: tr('menubar.select_all', 'Tümünü Seç'), k: 'Ctrl+A', fn: exec('selectAll') },
                { sep: true },
                { l: tr('menubar.find', 'Bul…'), fn: () => call(() => CommandPalette.toggle()) },
                { l: tr('menubar.clipboard_hist', 'Pano Geçmişi'), fn: () => setTimeout(() => call(() => toggleClipboardPanel()), 0) },
                { l: tr('menubar.magnifier', 'Büyüteç'), check: magOn(), fn: () => call(() => toggleMagnifier()) }
            ],
            view: [
                { l: tr('menubar.fullscreen', 'Tam Ekran'), k: 'F11', check: !!document.fullscreenElement, fn: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } },
                { l: tr('menubar.show_desktop', 'Masaüstünü Göster'), fn: () => openWindows().forEach(x => call(window.minimizeWindow, x)) },
                { l: tr('menubar.start_menu', 'Başlat Menüsü'), fn: () => setTimeout(() => call(window.toggleStartMenu), 0) },
                { sep: true },
                { l: tr('menubar.show_icons', 'Masaüstü Simgeleri'), check: !iconsHidden(), fn: () => setIcons(iconsHidden()) },
                { l: tr('menubar.sort_name', 'Simgeleri Ada Göre Sırala'), fn: () => call(window.arrangeDesktopIcons, 'name') },
                { l: tr('menubar.sort_type', 'Simgeleri Türe Göre Sırala'), fn: () => call(window.arrangeDesktopIcons, 'type') },
                { l: tr('menubar.align_grid', 'Simgeleri Izgaraya Hizala'), fn: () => call(window.arrangeDesktopIcons, 'grid') },
                { sep: true },
                { l: tr('menubar.show_widgets', 'Widget\'lar'), check: widgetsOn(), fn: () => setWidgets(!widgetsOn()) },
                { l: tr('menubar.edit_widgets', 'Widget\'ları Düzenle'), fn: () => call(window.toggleWidgetEdit) },
                { l: tr('menubar.next_theme', 'Sonraki Tema'), fn: () => { try { const th = Object.keys(Themes), i = th.indexOf(BerkeOS.store.theme); applyTheme(th[(i + 1) % th.length], true); } catch (e) {} } },
                { l: tr('menubar.prev_theme', 'Önceki Tema'), fn: () => shiftTheme(-1) },
                { sep: true },
                { l: tr('menubar.task_view', 'Görev Görünümü'), fn: () => setTimeout(() => call(() => toggleTaskView(null)), 0) },
                { l: tr('menubar.focus_mode', 'Odak Modu (25 dk)'), check: focusOn(), fn: () => call(() => FocusMode.toggle(25)) },
                { l: tr('menubar.screensaver', 'Ekran Koruyucuyu Başlat'), fn: () => call(() => ScreenSaver.show()) },
                { sep: true },
                { l: tr('menubar.hide_menubar', 'Menübar\'ı Gizle'), fn: () => api.set({ enabled: false }) }
            ],
            go: [
                { l: tr('menubar.go_files', 'Dosyalar'), fn: open('explorer') },
                { l: tr('menubar.go_browser', 'Tarayıcı'), fn: open('browser') },
                { l: tr('menubar.go_music', 'Müzik'), fn: open('music') },
                { l: tr('menubar.go_terminal', 'Terminal'), fn: open('terminal') },
                { l: tr('menubar.go_calc', 'Hesap Makinesi'), fn: open('calculator') },
                { l: tr('menubar.go_taskmgr', 'Görev Yöneticisi'), fn: open('taskmgr') },
                { l: tr('menubar.go_notes', 'Not Defteri'), fn: open('notepad') },
                { l: tr('menubar.go_calendar', 'Takvim'), fn: open('calendar') },
                { l: tr('menubar.go_weather', 'Hava Durumu'), fn: open('weather') },
                { l: tr('menubar.go_paint', 'Paint'), fn: open('paint') },
                { l: tr('menubar.go_recorder', 'Ekran Kaydedici'), fn: open('screenrecorder') },
                { l: tr('menubar.go_ai', 'BerkeAI'), fn: open('berkeai') },
                { l: tr('menubar.open_trash', 'Çöp Kutusunu Aç'), fn: () => call(() => openRecycleBin()) },
                { sep: true },
                { l: tr('menubar.go_settings', 'Ayarlar'), fn: open('settings') },
                { l: tr('menubar.go_personal', 'Kişiselleştirme'), fn: () => { call(window.openApp, 'settings'); setTimeout(() => call(window.switchSettingsTab, 'personalization'), 250); } }
            ],
            window: [
                { l: tr('menubar.minimize', 'Küçült'), off: !hasWin, fn: () => call(window.minimizeWindow, w) },
                { l: maxed ? tr('menubar.restore', 'Geri Yükle') : tr('menubar.maximize', 'Büyüt'), off: !hasWin, fn: () => call(window.maximizeWindow, w) },
                { sep: true },
                { l: tr('menubar.snap_left', 'Sola Yasla'), off: !hasWin, fn: () => snap(w, 'left') },
                { l: tr('menubar.snap_right', 'Sağa Yasla'), off: !hasWin, fn: () => snap(w, 'right') },
                { l: tr('menubar.snap_tl', 'Sol Üst Çeyrek'), off: !hasWin, fn: () => snap(w, 'tl') },
                { l: tr('menubar.snap_br', 'Sağ Alt Çeyrek'), off: !hasWin, fn: () => snap(w, 'br') },
                { l: tr('menubar.snap_tr', 'Sağ Üst Çeyrek'), off: !hasWin, fn: () => snap(w, 'tr') },
                { l: tr('menubar.snap_bl', 'Sol Alt Çeyrek'), off: !hasWin, fn: () => snap(w, 'bl') },
                { l: tr('menubar.snap_lthird', 'Sol Üçte Bir'), off: !hasWin, fn: () => snap(w, 'left-third') },
                { l: tr('menubar.snap_rthird', 'Sağ Üçte Bir'), off: !hasWin, fn: () => snap(w, 'right-third') },
                { sep: true },
                { l: tr('menubar.min_all', 'Tümünü Küçült'), off: !wins.length, fn: () => wins.forEach(x => call(window.minimizeWindow, x)) },
                { l: tr('menubar.restore_all', 'Tümünü Geri Getir'), off: !anyMin, fn: () => wins.forEach(restoreWin) },
                { sep: true },
                { l: tr('menubar.next_window', 'Sonraki Pencere'), off: wins.length < 2, fn: () => cycleWin(1) },
                { l: tr('menubar.prev_window', 'Önceki Pencere'), off: wins.length < 2, fn: () => cycleWin(-1) },
                { l: tr('menubar.new_desktop', 'Yeni Sanal Masaüstü'), fn: () => call(() => VirtualDesktops.add()) },
                { l: tr('menubar.next_desktop', 'Sonraki Masaüstü'), fn: nextDesktop },
                { sep: true }
            ].concat(winItems.length ? winItems : [{ l: tr('menubar.no_windows', 'Açık pencere yok'), off: true }]),
            help: [
                { l: tr('menubar.search', 'Ara…'), fn: () => call(() => CommandPalette.toggle()) },
                { l: tr('menubar.shortcuts', 'Kısayollar ve Görünüm'), fn: open('lite3settings') },
                { l: tr('menubar.help_repair', 'Onarım Asistanı'), fn: open('repairassistant') },
                { l: tr('menubar.help_netdiag', 'Ağ Tanılama'), fn: open('netdiag') },
                { l: tr('menubar.help_device', 'Aygıt Merkezi'), fn: open('devicecenter') },
                { l: tr('menubar.help_devtools', 'Geliştirici Araçları'), fn: open('devtools') },
                { sep: true },
                { l: tr('menubar.menubar_settings', 'Menübar Ayarları'), fn: () => { call(window.openApp, 'settings'); setTimeout(() => { call(window.switchSettingsTab, 'personalization'); setTimeout(() => { const h = document.querySelector('#mb-sec-main > h4'); if (h) { if (h.parentElement.classList.contains('collapsed')) h.click(); h.scrollIntoView({ block: 'start' }); } }, 120); }, 250); } },
                { l: tr('menubar.about', 'BerkeOS Hakkında'), fn: () => { call(window.openApp, 'settings'); setTimeout(() => call(window.switchSettingsTab, 'home'), 250); } }
            ],
            logo: [
                { l: tr('menubar.about', 'BerkeOS Hakkında'), fn: () => { call(window.openApp, 'settings'); setTimeout(() => call(window.switchSettingsTab, 'home'), 250); } },
                { sep: true },
                { l: tr('menubar.go_settings', 'Ayarlar'), fn: open('settings') },
                { l: tr('menubar.start_menu', 'Başlat Menüsü'), fn: () => setTimeout(() => call(window.toggleStartMenu), 0) },
                { sep: true },
                { l: tr('menubar.lock', 'Ekranı Kilitle'), fn: () => call(window.lockScreen) },
                { l: tr('menubar.sleep', 'Uyku'), fn: () => sysAct('sleep') },
                { l: tr('menubar.restart', 'Yeniden Başlat'), fn: () => sysAct('reboot') },
                { l: tr('menubar.shutdown', 'Kapat'), fn: () => sysAct('shutdown') }
            ]
        };
    }
    const MENUS = ['file', 'edit', 'view', 'go', 'window', 'help'];

    function build() {
        if (M.el) return;
        const bar = document.createElement('div');
        bar.id = 'berke-menubar';
        bar.setAttribute('role', 'menubar');
        bar.innerHTML = `
            <div class="mb-left">
                <button class="mb-item mb-logo" data-menu="logo" aria-label="BerkeOS"><img src="assets/icons/logo.webp" alt="" draggable="false"></button>
                <span class="mb-item mb-app" id="mb-app">BerkeOS</span>
                <span class="mb-menus" id="mb-menus"></span>
            </div>
            <div class="mb-right" id="mb-right"></div>`;
        document.body.appendChild(bar);
        M.el = bar;

        bar.addEventListener('mousedown', (e) => {
            e.preventDefault();
            M.pre = {};
            PANEL_SEL.split(', ').forEach(sel => { M.pre[sel] = !!document.querySelector(sel); });
        }, true);
        bar.addEventListener('click', (e) => {
            const it = e.target.closest('[data-menu]');
            if (it) { e.stopPropagation(); toggleMenu(it.dataset.menu, it); return; }
            const act = e.target.closest('[data-act]');
            if (act) { e.stopPropagation(); closeMenu(); action(act.dataset.act, act); }
        });
        bar.addEventListener('mouseover', (e) => {
            const it = e.target.closest('[data-menu]');
            if (it && M.open && M.open.name !== it.dataset.menu) { openMenu(it.dataset.menu, it); if (M.open) M.open.byHover = true; }
        });
        bar.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
        document.addEventListener('mousedown', (e) => { if (M.open && !e.target.closest('#berke-menubar') && !e.target.closest('.mb-drop')) closeMenu(); }, true);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
        window.addEventListener('blur', closeMenu);

        $('mb-menus').innerHTML = MENUS.map(k => `<button class="mb-item" data-menu="${k}"></button>`).join('');
        renderLabels();
        renderRight();
        bar.addEventListener('pointerenter', warm, { once: true });
        setTimeout(warm, 800);
    }

    function renderLabels() {
        if (!M.el) return;
        const names = { file: tr('menubar.m_file', 'Dosya'), edit: tr('menubar.m_edit', 'Düzenle'), view: tr('menubar.m_view', 'Görünüm'), go: tr('menubar.m_go', 'Git'), window: tr('menubar.m_window', 'Pencere'), help: tr('menubar.m_help', 'Yardım') };
        M.el.querySelectorAll('#mb-menus [data-menu]').forEach(b => { b.textContent = names[b.dataset.menu]; });
        updateApp(true);
    }

    function renderRight() {
        const r = $('mb-right'); if (!r) return;
        const c = M.cfg;
        const st = c.status ? `
            <button class="mb-item mb-ico" data-act="sysmon" title="${esc(tr('menubar.t_sysmon', 'Sistem İzleyici'))}">${ICON.cpu}</button>
            <button class="mb-item mb-ico mb-batt" data-act="battery" id="mb-batt" title="${esc(tr('menubar.t_battery', 'Pil'))}">${ICON.battery}<span id="mb-batt-pct"></span></button>
            <button class="mb-item mb-ico" data-act="wifi" title="${esc(tr('menubar.t_wifi', 'Ağ'))}">${ICON.wifi}</button>
            <button class="mb-item mb-ico" data-act="volume" title="${esc(tr('menubar.t_volume', 'Ses'))}">${ICON.volume}</button>
            <button class="mb-item mb-ico mb-bell" data-act="notif" title="${esc(tr('menubar.t_notif', 'Bildirimler'))}">${ICON.bell}<i class="mb-dot" id="mb-dot"></i></button>` : '';
        r.innerHTML = `${st}<button class="mb-item mb-clock" data-act="clock" id="mb-clock"></button>`;
        updateClock();
        updateBattery();
    }

    const PANEL_SEL = '.volume-slider, .calendar-popup, .net-panel, .notif-panel';
    function closePanels() {
        document.querySelectorAll('.volume-slider, .calendar-popup').forEach(e => e.remove());
        if (window.NetworkPanel && NetworkPanel._panel) call(() => NetworkPanel.close());
        if (document.querySelector('.notif-panel')) call(window.closeNotificationPanel);
    }
    function skin(p) {
        if (!M.el) return;
        const bg = M.el.style.getPropertyValue('--mb-bg'), bl = M.el.style.getPropertyValue('--mb-blur'), fg = M.el.style.getPropertyValue('--mb-fg');
        if (bg) p.style.setProperty('--pp-bg', bg);
        if (bl) p.style.setProperty('--pp-blur', bl);
        if (fg) p.style.setProperty('color', fg);
        p.style.setProperty('--pp-stroke', M.el.classList.contains('mb-light') ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)');
    }
    function placePanel(sel, anchor) {
        const p = document.querySelector(sel); if (!p) return;
        p.classList.add('mb-top');
        if (sel === '.volume-slider' || sel === '.calendar-popup') skin(p);
        else if (M.el) {
            p.style.setProperty('background', M.el.style.getPropertyValue('--mb-bg'), 'important');
            p.style.setProperty('backdrop-filter', 'blur(' + M.el.style.getPropertyValue('--mb-blur') + ') saturate(1.6)', 'important');
            p.style.setProperty('-webkit-backdrop-filter', 'blur(' + M.el.style.getPropertyValue('--mb-blur') + ') saturate(1.6)', 'important');
        }
        const bar = M.el.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
        const w = p.offsetWidth, vw = window.innerWidth;
        const left = Math.max(8, Math.min(ar.right - w, vw - w - 8));
        const set = (k, v) => p.style.setProperty(k, v, 'important');
        set('top', (bar.bottom + 8) + 'px'); set('bottom', 'auto');
        set('left', left + 'px'); set('right', 'auto');
        set('max-height', 'calc(100vh - ' + (bar.bottom + 16) + 'px)');
    }
    function openPanel(sel, anchor, fn) {
        const was = (M.pre && sel in M.pre) ? M.pre[sel] : !!document.querySelector(sel);
        M.pre = null;
        closePanels();
        if (was) return;
        call(fn);
        setTimeout(() => placePanel(sel, anchor), 0);
    }
    function action(a, anchor) {
        switch (a) {
            case 'sysmon': call(window.openApp, 'taskmgr'); break;
            case 'wifi': openPanel('.net-panel', anchor, () => NetworkPanel.open()); break;
            case 'volume': openPanel('.volume-slider', anchor, window.toggleVolume); break;
            case 'notif': openPanel('.notif-panel', anchor, window.showNotificationPanel); break;
            case 'clock': openPanel('.calendar-popup', anchor, window.toggleCalendar); break;
            case 'battery': call(window.toggleBatteryPanel, anchor); break;
        }
    }

    function toggleMenu(name, anchor) {
        if (M.open && M.open.name === name) { if (M.open.byHover) M.open.byHover = false; else closeMenu(); }
        else openMenu(name, anchor);
    }
    function dropEl() {
        if (M.drop && M.drop.isConnected) return M.drop;
        const d = document.createElement('div');
        d.className = 'mb-drop';
        d.setAttribute('role', 'menu');
        d.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
        d.addEventListener('click', (e) => {
            const row = e.target.closest('.mb-row'); if (!row || row.classList.contains('off') || !M.items) return;
            const it = M.items[+row.dataset.i]; closeMenu();
            if (it && it.fn) setTimeout(() => call(it.fn), 0);
        });
        document.body.appendChild(d);
        M.drop = d;
        return d;
    }
    function warm() {
        if (M.warmed || !M.el) return;
        M.warmed = true;
        const d = dropEl();
        d.innerHTML = '<div class="mb-row"><span class="mb-chk"></span><span class="mb-lbl">BerkeOS</span><span class="mb-key"></span></div>';
        d.style.left = '8px'; d.style.top = (M.el.getBoundingClientRect().bottom + 2) + 'px';
        d.classList.add('mb-warm');
        requestAnimationFrame(() => requestAnimationFrame(() => { d.classList.remove('mb-warm'); if (!M.open) d.innerHTML = ''; }));
    }
    function openMenu(name, anchor) {
        const items = defs()[name]; if (!items) return;
        const switching = !!M.open;
        if (M.open) M.open.anchor.classList.remove('open');
        const d = dropEl();
        d.classList.remove('mb-warm');
        d.innerHTML = items.map((it, i) => it.sep ? '<div class="mb-sep"></div>' :
            `<div class="mb-row${it.off ? ' off' : ''}" role="menuitem" data-i="${i}"><span class="mb-chk">${it.check ? ICON.check : ''}</span><span class="mb-lbl">${esc(it.l)}</span><span class="mb-key">${esc(it.k || '')}</span></div>`).join('');
        M.items = items;
        d.classList.remove('mb-anim');
        d.classList.add('mb-show');
        const ar = anchor.getBoundingClientRect();
        const dw = d.offsetWidth;
        d.style.left = Math.max(6, Math.min(ar.left, window.innerWidth - dw - 6)) + 'px';
        const top = M.el.getBoundingClientRect().bottom + 2;
        d.style.top = top + 'px';
        d.style.maxHeight = Math.max(160, window.innerHeight - top - 12) + 'px';
        d.scrollTop = 0;
        if (!switching) { void d.offsetWidth; d.classList.add('mb-anim'); }
        anchor.classList.add('open');
        M.open = { name, el: d, anchor };
    }
    function closeMenu() {
        if (!M.open) return;
        M.open.el.classList.remove('mb-show', 'mb-anim');
        M.open.anchor.classList.remove('open'); M.open = null;
    }

    function updateApp(force) {
        const lab = $('mb-app'); if (!lab) return;
        const n = appName(focusedWin());
        if (force || n !== M.lastApp) { M.lastApp = n; lab.textContent = n; }
    }
    function updateClock() {
        const c = $('mb-clock'); if (!c) return;
        const d = new Date();
        const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
        let s = '';
        try {
            if (M.cfg.date) s += d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/,/g, '') + '  ';
            s += d.toLocaleTimeString(loc, M.cfg.seconds ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { hour: '2-digit', minute: '2-digit' });
        } catch (e) { s = d.toLocaleTimeString(); }
        if (c.textContent !== s) c.textContent = s;
    }
    function battSvg(level, charging) {
        const lit = level <= 0 ? 0 : Math.min(4, Math.ceil(level / 25));
        const low = level < 20;
        const col = low ? '#ff4757' : (charging ? '#3ddc84' : 'currentColor');
        let bars = '';
        for (let i = 0; i < 4; i++) bars += '<rect x="' + (4.2 + i * 3.3) + '" y="9.2" width="2.4" height="5.6" rx=".6" fill="' + col + '"' + (i < lit ? '' : ' opacity=".18"') + '/>';
        return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/>' + bars + '</svg>';
    }
    function updateBattery() {
        const el = $('mb-batt'); if (!el) return;
        const b = (typeof hardware !== 'undefined' && hardware.battery) ? hardware.battery : null;
        if (!b) { el.style.display = 'none'; return; }
        el.style.display = '';
        const p = Math.round(b.level);
        const key = Math.min(4, Math.ceil(Math.max(p, 0) / 25)) + '|' + (p < 20) + '|' + (!!b.charging);
        if (el.dataset.bk !== key) {
            el.dataset.bk = key;
            const old = el.querySelector('svg');
            const tmp = document.createElement('span'); tmp.innerHTML = battSvg(p, !!b.charging);
            if (old) old.replaceWith(tmp.firstChild); else el.insertBefore(tmp.firstChild, el.firstChild);
            el.style.color = p < 20 ? '#ff4757' : '';
        }
        const pct = $('mb-batt-pct'); if (pct && pct.textContent !== p + '%') pct.textContent = p + '%';
        el.title = tr('menubar.t_battery', 'Pil') + ': ' + p + '%' + (b.charging ? ' ⚡' : '');
    }
    function updateBadge() {
        const dot = $('mb-dot'); if (!dot) return;
        const b = $('notif-badge');
        dot.style.display = (b && b.style.display !== 'none' && parseInt(b.textContent) > 0) ? 'block' : 'none';
    }
    function startLoops() {
        stopLoops();
        const tick = () => { updateClock(); updateBadge(); updateBattery(); };
        tick();
        M.clockT = setInterval(() => { if (!document.hidden) tick(); }, M.cfg.seconds ? 1000 : 5000);
        M.watchT = setInterval(() => { if (document.hidden) return; refreshVisibility(); if (M.shown) updateApp(false); }, 700);
    }
    function stopLoops() { clearInterval(M.clockT); clearInterval(M.watchT); M.clockT = M.watchT = null; }

    const OVERLAYS = ['boot-screen', 'recovery-screen', 'setup-screen', 'lock-screen-overlay', 'switch-user-overlay', 'screensaver-overlay', 'sleep-overlay', 'lc-cover'];
    const isVisible = (el) => {
        if (!el) return false;
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.02;
    };
    function shouldShow() {
        if (!M.cfg.enabled) return false;
        const d = $('desktop');
        if (!d || !d.classList.contains('active') || getComputedStyle(d).display === 'none') return false;
        return !OVERLAYS.some(id => isVisible($(id)));
    }
    function refreshVisibility() {
        const on = shouldShow();
        if (on === M.shown) return;
        M.shown = on;
        const root = document.documentElement;
        root.classList.toggle('mb-on', on);
        root.style.setProperty('--mb-h', on ? barH() + 'px' : '0px');
        if (!on) closeMenu();
        if (on) { updateClock(); updateApp(true); }
        document.querySelectorAll('.window[data-maximized="true"]').forEach(w => call(window.applyMaximizedGeometry, w));
    }
    function scheduleRefresh() {
        if (M.raf) return;
        M.raf = requestAnimationFrame(() => { M.raf = 0; refreshVisibility(); });
    }
    function watchVisibility() {
        if (M.obs) return;
        M.obs = new MutationObserver((list) => {
            if (list.some(m => { const n = m.target.nodeType === 1 ? m.target : m.target.parentElement; return !n || !n.closest('.window, #berke-menubar, .mb-drop'); })) scheduleRefresh();
        });
        M.obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }

    function apply() {
        const c = M.cfg;
        if (c.enabled) {
            build();
            const op = c.opacity / 100;
            const light = luminance(c.color) > 0.55 && op >= 0.4;
            M.el.style.setProperty('--mb-bg', rgba(c.color, op));
            M.el.style.setProperty('--mb-blur', c.blur + 'px');
            document.documentElement.style.setProperty('--mb-s', c.size / 100);
            M.el.style.setProperty('--mb-fg', light ? 'rgba(10,10,12,.92)' : 'rgba(255,255,255,.94)');
            M.el.style.setProperty('--mb-hover', light ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.16)');
            M.el.classList.toggle('mb-light', light);
            renderRight();
            startLoops();
            watchVisibility();
        } else {
            closeMenu();
            stopLoops();
            if (M.obs) { M.obs.disconnect(); M.obs = null; }
        }
        M.shown = null;
        refreshVisibility();
        if (M.shown === null) M.shown = false;
    }

    function renderSettings() {
        const c = M.cfg;
        const sw = (id, on, label, desc) => `
            <label class="mb-set-row">
                <span class="mb-set-txt"><b>${esc(label)}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</span>
                <span class="mb-switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></span>
            </label>`;
        return `
            <div class="settings-section" id="mb-sec-main">
                <h4 data-keys="menubar menu bar menü çubuğu renk color blur opaklık opacity bulanıklık">${IconSettings.render('layout', { size: 16 })} ${esc(tr('menubar.sec_main', 'Menübar'))}</h4>
                <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(tr('menubar.desc', 'Ekranın üstünde macOS tarzı menü çubuğu. Varsayılan olarak kapalıdır.'))}</div>
                ${sw('mb-set-enabled', c.enabled, tr('menubar.enable', 'Menübar\'ı etkinleştir'), tr('menubar.enable_desc', 'Üstte Dosya, Düzenle, Görünüm menüleri ile saat ve sistem simgeleri gösterilir.'))}
                ${sw('mb-set-date', c.date, tr('menubar.show_date', 'Tarihi göster'), '')}
                ${sw('mb-set-seconds', c.seconds, tr('menubar.show_seconds', 'Saniyeyi göster'), '')}
                ${sw('mb-set-status', c.status, tr('menubar.show_status', 'Sistem simgelerini göster'), tr('menubar.show_status_desc', 'Pil, Wi-Fi, ses, bildirimler ve sistem izleyici.'))}

                <div class="mb-preview" id="mb-preview" style="margin-top:14px"><span class="mb-pv-logo"></span><b>BerkeOS</b><span>${esc(tr('menubar.m_file', 'Dosya'))}</span><span>${esc(tr('menubar.m_edit', 'Düzenle'))}</span><span>${esc(tr('menubar.m_view', 'Görünüm'))}</span><em id="mb-pv-clock"></em></div>

                <div class="appearance-row">
                    <label>🎨 ${esc(tr('menubar.color', 'Renk'))} <span id="mb-set-color-val">${c.color.toUpperCase()}</span></label>
                    <div class="mb-color-line">
                        <input type="color" id="mb-set-color" value="${c.color}">
                        <div class="mb-presets">${PRESETS.map(p => `<button type="button" class="mb-preset${p.toLowerCase() === c.color.toLowerCase() ? ' on' : ''}" data-color="${p}" style="background:${p}" title="${p}"></button>`).join('')}</div>
                    </div>
                </div>
                <div class="appearance-row">
                    <label>💧 ${esc(tr('menubar.blur', 'Bulanıklık (Blur)'))} <span id="mb-set-blur-val">${c.blur}px</span></label>
                    <input type="range" id="mb-set-blur" min="0" max="60" step="1" value="${c.blur}">
                </div>
                <div class="appearance-row">
                    <label>🌫️ ${esc(tr('menubar.opacity', 'Opaklık'))} <span id="mb-set-opacity-val">${c.opacity}%</span></label>
                    <input type="range" id="mb-set-opacity" min="0" max="100" step="1" value="${c.opacity}">
                </div>
                <div class="appearance-row">
                    <label>📏 ${esc(tr('menubar.size', 'Boyut'))} <span id="mb-set-size-val">${c.size}%</span></label>
                    <input type="range" id="mb-set-size" min="50" max="200" step="5" value="${c.size}">
                </div>
                <button type="button" id="mb-set-reset" class="btn-secondary" style="padding:8px 16px;font-size:12px;margin-top:6px;">↺ ${esc(tr('settings.reset_default', 'Varsayılana Döndür'))}</button>
            </div>`;
    }

    function wireSettings() {
        const g = (id) => document.getElementById(id);
        const live = () => {
            const c = M.cfg, pv = g('mb-preview'); if (!pv) return;
            const light = luminance(c.color) > 0.55 && c.opacity >= 40;
            pv.style.setProperty('--pv-bg', rgba(c.color, c.opacity / 100));
            pv.style.setProperty('--pv-blur', c.blur + 'px');
            pv.style.setProperty('--pv-fg', light ? 'rgba(10,10,12,.92)' : 'rgba(255,255,255,.94)');
            const ck = g('mb-pv-clock'); if (ck) ck.textContent = new Date().toLocaleTimeString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined, { hour: '2-digit', minute: '2-digit' });
        };
        const sync = () => {
            const c = M.cfg;
            const v = (id, txt) => { const e = g(id); if (e) e.textContent = txt; };
            v('mb-set-color-val', c.color.toUpperCase()); v('mb-set-blur-val', c.blur + 'px'); v('mb-set-opacity-val', c.opacity + '%'); v('mb-set-size-val', c.size + '%');
            const cp = g('mb-set-color'); if (cp) cp.value = c.color;
            const bl = g('mb-set-blur'); if (bl) bl.value = c.blur;
            const op = g('mb-set-opacity'); if (op) op.value = c.opacity;
            const sz = g('mb-set-size'); if (sz) sz.value = c.size;
            document.querySelectorAll('.mb-preset').forEach(b => b.classList.toggle('on', b.dataset.color.toLowerCase() === c.color.toLowerCase()));
            live();
        };
        const chk = (id, key) => g(id) && g(id).addEventListener('change', e => api.set({ [key]: e.target.checked }));
        chk('mb-set-enabled', 'enabled'); chk('mb-set-date', 'date'); chk('mb-set-seconds', 'seconds'); chk('mb-set-status', 'status');
        g('mb-set-color') && g('mb-set-color').addEventListener('input', e => { api.set({ color: e.target.value }, true); sync(); });
        g('mb-set-blur') && g('mb-set-blur').addEventListener('input', e => { api.set({ blur: +e.target.value }, true); sync(); });
        g('mb-set-opacity') && g('mb-set-opacity').addEventListener('input', e => { api.set({ opacity: +e.target.value }, true); sync(); });
        g('mb-set-size') && g('mb-set-size').addEventListener('input', e => { api.set({ size: +e.target.value }, true); sync(); });
        document.querySelectorAll('.mb-preset').forEach(b => b.addEventListener('click', () => { api.set({ color: b.dataset.color }, true); sync(); }));
        g('mb-set-reset') && g('mb-set-reset').addEventListener('click', () => {
            api.set({ color: DEFAULTS.color, opacity: DEFAULTS.opacity, blur: DEFAULTS.blur, size: DEFAULTS.size, seconds: DEFAULTS.seconds, date: DEFAULTS.date, status: DEFAULTS.status }, true);
            ['mb-set-date', 'mb-set-seconds', 'mb-set-status'].forEach(id => { const e = g(id); if (e) e.checked = DEFAULTS[{ 'mb-set-date': 'date', 'mb-set-seconds': 'seconds', 'mb-set-status': 'status' }[id]]; });
            sync();
        });
        sync();
    }

    function syncPosButtons() {
        const cur = window.TaskbarPos ? TaskbarPos.current() : 'bottom';
        const block = M.cfg.enabled;
        document.querySelectorAll('button[data-tbpos]').forEach(b => {
            const p = b.dataset.tbpos;
            if (p === 'top') {
                b.disabled = block;
                b.style.opacity = block ? '.4' : '';
                b.style.cursor = block ? 'not-allowed' : '';
                b.title = block ? tr('settings.altbar_pos_top_blocked', 'Menübar açıkken üst konum kullanılamaz') : '';
                if (block) b.removeAttribute('onclick'); else b.setAttribute('onclick', "TaskbarPos.pick('top')");
            }
            const on = cur === p;
            b.style.borderColor = on ? '#00D4FF' : ''; b.style.color = on ? '#00D4FF' : ''; b.style.background = on ? 'rgba(0,212,255,0.12)' : '';
        });
    }

    const api = {
        get: () => Object.assign({}, M.cfg),
        isEnabled: () => M.cfg.enabled,
        height: () => M.shown ? barH() : 0,
        set(patch, quiet) {
            const wasOn = M.cfg.enabled;
            Object.assign(M.cfg, patch || {});
            sanitize();
            save();
            if (M.cfg.enabled && !wasOn && window.TaskbarPos) {
                try {
                    const stored = JSON.parse(localStorage.getItem('berkeos.settings.taskbar') || '{}');
                    if (stored && stored.position === 'top') TaskbarPos.set('bottom');
                } catch (e) {}
                if (TaskbarPos.current() === 'top') TaskbarPos.apply('bottom');
            }
            apply();
            syncPosButtons();
        },
        renderSettings, wireSettings, skin,
        refreshLanguage: renderLabels
    };
    function init() {
        load();
        window.getMenubarHeight = api.height;
        apply();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    window.addEventListener('berkeos:lang', renderLabels);

    return api;
})();
window.Menubar = Menubar;
