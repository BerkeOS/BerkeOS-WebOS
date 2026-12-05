const AppContextMenu = {
    ICON_KEY: 'berkeos_custom_icons',
    SYSTEM_IDS: ['explorer', 'terminal', 'settings', 'browser', 'dw', 'recyclebin'],
    NO_HIDE_IDS: ['dw', 'settings', 'recyclebin'],
    menu: null,
    fileInput: null,

    isSystem: function (id) {
        if (this.SYSTEM_IDS.indexOf(id) >= 0) return true;
        try {
            if (typeof AppPackageManager !== 'undefined' && Array.isArray(AppPackageManager.PROTECTED_APP_IDS) &&
                AppPackageManager.PROTECTED_APP_IDS.indexOf(id) >= 0) return true;
        } catch (e) {}
        return false;
    },

    loadIcons: function () {
        try { return JSON.parse(localStorage.getItem(this.ICON_KEY) || '{}') || {}; } catch (e) { return {}; }
    },
    saveIcons: function (map) {
        try { localStorage.setItem(this.ICON_KEY, JSON.stringify(map)); return true; } catch (e) { return false; }
    },

    applyIcon: function (el) {
        if (!el || !el.dataset || !el.dataset.app || el.dataset.vfs) return;
        const id = el.dataset.app;
        if (id === 'recyclebin') return;
        const custom = this.loadIcons()[id];
        if (!custom || el.dataset.customIcon === custom) return;
        const old = el.querySelector('.icon');
        if (!old) return;
        if (!el.dataset.origIcon) el.dataset.origIcon = old.outerHTML;
        const img = document.createElement('img');
        img.className = 'icon';
        img.alt = '';
        img.draggable = false;
        img.src = custom;
        old.replaceWith(img);
        el.dataset.customIcon = custom;
    },

    resetIconEl: function (el) {
        if (!el || !el.dataset.origIcon) return;
        const cur = el.querySelector('.icon');
        const tpl = document.createElement('template');
        tpl.innerHTML = el.dataset.origIcon.trim();
        const orig = tpl.content.firstElementChild;
        if (cur && orig) cur.replaceWith(orig);
        delete el.dataset.customIcon;
        delete el.dataset.origIcon;
    },

    applyAll: function () {
        document.querySelectorAll('#desktop-icons .desktop-icon[data-app]').forEach(el => this.applyIcon(el));
    },

    close: function () {
        if (this.menu) { this.menu.remove(); this.menu = null; }
    },

    findApp: function (id) {
        try { return (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(a => a.id === id) : null; } catch (e) { return null; }
    },

    open: function (el, x, y) {
        this.close();
        const id = el.dataset.app;
        const app = this.findApp(id);
        const name = (el.querySelector('.label') || {}).textContent || (app && app.name) || id;
        const hasCustom = !!this.loadIcons()[id];

        const m = document.createElement('div');
        m.id = 'app-context-menu';
        m.className = 'app-ctx-menu';
        m.addEventListener('contextmenu', ev => ev.preventDefault());

        const extra = [];
        if (id !== 'recyclebin') {
            if (app && app.installed && this.NO_HIDE_IDS.indexOf(id) < 0) {
                extra.push({ icon: 'hide', label: t('context.app_hide', 'Gizle'), fn: () => BerkeDW.toggleVisibility(id) });
            }
            extra.push({ icon: 'image', label: t('context.app_change_icon', 'Simgeyi Değiştir...'), fn: () => this.pickIcon(el) });
            if (hasCustom) extra.push({ icon: 'reset', label: t('context.app_reset_icon', 'Varsayılan Simge'), fn: () => this.resetIcon(el) });
        }
        if (app && !this.isSystem(id)) extra.push({ icon: 'trash', label: t('context.app_delete', 'Sil'), danger: true, fn: () => this.remove(id, name) });
        const rows = (typeof AppMenu !== 'undefined') ? AppMenu.rows(id, { extra: extra }) : extra;
        rows.forEach(r => {
            if (r.sep) { const d = document.createElement('div'); d.className = 'divider'; m.appendChild(d); return; }
            if (r.head) {
                const h = document.createElement('div'); h.className = 'am-head';
                h.innerHTML = '<span class="am-hic">' + AppMenu.headIcon(r, 18) + '</span><span></span>';
                h.lastChild.textContent = name; m.appendChild(h); return;
            }
            const b = document.createElement('div');
            b.className = 'item' + (r.danger ? ' danger' : '');
            b.innerHTML = '<span class="icon">' + AppMenu.icon(r.icon, 16) + '</span><span class="lbl"></span>' + (r.check ? '<span class="am-chk">' + AppMenu.icon('check', 14) + '</span>' : '');
            b.querySelector('.lbl').textContent = r.label;
            b.onclick = () => { this.close(); try { r.fn(); } catch (e) { console.error(e); } };
            m.appendChild(b);
        });

        if (window.CtxMenuCfg) {
            try { CtxMenuCfg.appendCustoms(m, () => this.close()); } catch (e) { console.warn(e); }
        }
        document.body.appendChild(m);
        if (window.CtxMenuCfg) { try { CtxMenuCfg.styleMenu(m); } catch (e) {} }
        const pad = 8;
        m.style.left = Math.max(pad, Math.min(x, window.innerWidth - m.offsetWidth - pad)) + 'px';
        m.style.top = Math.max(pad, Math.min(y, window.innerHeight - m.offsetHeight - pad)) + 'px';
        this.menu = m;
    },

    ask: function (title, message, okLabel) {
        if (window.LiteUI && LiteUI.ask) return LiteUI.ask({ title: title, message: message, okLabel: okLabel });
        return Promise.resolve(confirm(message));
    },

    remove: async function (id, name) {
        const app = this.findApp(id);
        if (!app || this.isSystem(id)) return;
        if (BerkeDW.isCustomGame && BerkeDW.isCustomGame(id)) { BerkeDW.uninstall(id); return; }
        const ok = await this.ask(
            t('context.app_delete_title', 'Uygulamayı sil'),
            t('context.app_delete_confirm', '"{name}" silinsin mi?', { name: name }),
            t('context.app_delete', 'Sil'));
        if (!ok) return;
        if (app.isPackage && typeof AppPackageManager !== 'undefined') {
            const r = await AppPackageManager.uninstallPackage(id);
            if (r && !r.ok && typeof showNotification === 'function') {
                showNotification(t('common.error', '❌ Hata'), (r.errors || []).join(' '), '❌');
            }
        } else {
            BerkeDW.uninstall(id);
        }
        const icon = document.querySelector('.desktop-icon[data-app="' + id + '"]');
        if (icon) icon.remove();
        if (typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition(id);
        const map = this.loadIcons();
        if (map[id]) { delete map[id]; this.saveIcons(map); }
    },

    pickIcon: function (el) {
        if (!this.fileInput) {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.style.display = 'none';
            document.body.appendChild(inp);
            this.fileInput = inp;
        }
        const inp = this.fileInput;
        inp.value = '';
        inp.onchange = () => {
            const file = inp.files && inp.files[0];
            if (!file) return;
            this.setIconFromFile(el, file);
        };
        inp.click();
    },

    setIconFromFile: function (el, file) {
        const notify = (title, msg, ic, ok) => { if (typeof showNotification === 'function') showNotification(title, msg, ic, ok); };
        if (!/^image\//.test(file.type)) {
            notify(t('common.error', '❌ Hata'), t('context.app_icon_invalid', 'Lütfen bir görsel dosyası seçin.'), '❌');
            return;
        }
        if (file.size > 8 * 1024 * 1024) {
            notify(t('common.error', '❌ Hata'), t('context.app_icon_too_big', 'Görsel çok büyük (en fazla 8 MB).'), '❌');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const im = new Image();
            im.onload = () => {
                const S = 128;
                const c = document.createElement('canvas');
                c.width = S; c.height = S;
                const ctx = c.getContext('2d');
                const r = Math.min(S / im.width, S / im.height);
                const w = Math.round(im.width * r), h = Math.round(im.height * r);
                ctx.drawImage(im, Math.round((S - w) / 2), Math.round((S - h) / 2), w, h);
                const url = c.toDataURL('image/png');
                const map = this.loadIcons();
                map[el.dataset.app] = url;
                if (!this.saveIcons(map)) {
                    notify(t('common.error', '❌ Hata'), t('context.app_icon_save_failed', 'Simge kaydedilemedi (depolama dolu).'), '❌');
                    return;
                }
                this.applyIcon(el);
                notify(t('context.app_icon_title', '🖼️ Simge'), t('context.app_icon_changed', 'Simge değiştirildi.'), '🖼️', true);
            };
            im.onerror = () => notify(t('common.error', '❌ Hata'), t('context.app_icon_invalid', 'Lütfen bir görsel dosyası seçin.'), '❌');
            im.src = reader.result;
        };
        reader.readAsDataURL(file);
    },

    resetIcon: function (el) {
        const map = this.loadIcons();
        delete map[el.dataset.app];
        this.saveIcons(map);
        this.resetIconEl(el);
        if (typeof showNotification === 'function') {
            showNotification(t('context.app_icon_title', '🖼️ Simge'), t('context.app_icon_reset', 'Varsayılan simge geri yüklendi.'), '🖼️', true);
        }
    },

    init: function () {
        if (this._inited) return;
        this._inited = true;

        document.addEventListener('contextmenu', (e) => {
            const el = e.target.closest && e.target.closest('#desktop-icons .desktop-icon[data-app]');
            if (!el || el.dataset.vfs) { if (!e.target.closest || !e.target.closest('#app-context-menu')) this.close(); return; }
            e.preventDefault();
            e.stopPropagation();
            const cm = document.getElementById('context-menu');
            if (cm) cm.classList.remove('active');
            if (!el.classList.contains('selected')) {
                document.querySelectorAll('#desktop-icons .desktop-icon.selected').forEach(n => n.classList.remove('selected'));
                el.classList.add('selected');
            }
            this.open(el, e.clientX, e.clientY);
        }, true);

        document.addEventListener('mousedown', (e) => {
            if (this.menu && !this.menu.contains(e.target)) this.close();
        }, true);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
        window.addEventListener('blur', () => this.close());
        window.addEventListener('resize', () => this.close());

        const container = document.getElementById('desktop-icons');
        if (container && window.MutationObserver) {
            new MutationObserver((muts) => {
                muts.forEach(m => m.addedNodes.forEach(n => {
                    if (n.nodeType === 1 && n.classList && n.classList.contains('desktop-icon')) this.applyIcon(n);
                }));
            }).observe(container, { childList: true });
        }
        this.applyAll();
    }
};
window.AppContextMenu = AppContextMenu;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => AppContextMenu.init());
else AppContextMenu.init();
window.addEventListener('load', () => { setTimeout(() => AppContextMenu.applyAll(), 900); });
