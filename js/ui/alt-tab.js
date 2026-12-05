
const AltTabSwitcher = {
    open: false,
    items: [],
    index: 0,
    overlayEl: null,
    DEF_COMBO: 'Alt+X',
    _holdMods: ['Alt'],

    tx: function (key, fallback) { return (typeof t === 'function') ? t('altab.' + key, fallback) : fallback; },

    collectWindows: function () {
        const wins = Array.from(document.querySelectorAll('#window-container .window'))
            .filter(w => {
                if (w.style.display === 'none' && w._vdWasVisible) return false;
                const owner = (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.ownerOf(w.dataset.app) : null;
                if (owner !== null && typeof VirtualDesktops !== 'undefined' && owner !== VirtualDesktops.activeId) return false;
                return true;
            })
            .sort((a, b) => (parseInt(b.style.zIndex) || 0) - (parseInt(a.style.zIndex) || 0));
        return wins.map(win => {
            const appId = win.dataset.app;
            const app = (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(a => a.id === appId) : null;
            const titleEl = win.querySelector('.win-title-text');
            const name = (titleEl && titleEl.textContent) || (app && app.name) || appId;
            const icon = (app && app.icon) || '📱';
            return { appId, name, icon, win, minimized: win.classList.contains('minimized') };
        });
    },

    thumb: function (item, boxW, boxH) {
        const w = item.win;
        const holder = document.createElement('div');
        holder.className = 'alt-tab-thumb';
        try {
            const r = w.getBoundingClientRect();
            const ww = Math.max(w.offsetWidth || r.width || 600, 200);
            const wh = Math.max(w.offsetHeight || r.height || 400, 150);
            const clone = w.cloneNode(true);
            clone.removeAttribute('id');
            clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
            clone.querySelectorAll('iframe, video, audio, webview, embed, object').forEach(n => {
                const ph = document.createElement('div');
                ph.style.cssText = 'width:100%;height:100%;min-height:80px;background:rgba(255,255,255,.04)';
                n.replaceWith(ph);
            });
            clone.querySelectorAll('canvas').forEach(c => {
                try {
                    const src = w.querySelectorAll('canvas');
                    const idx = Array.from(clone.querySelectorAll('canvas')).indexOf(c);
                    const o = src[idx];
                    if (o && o.width && o.height) {
                        const cp = document.createElement('canvas'); cp.width = o.width; cp.height = o.height;
                        cp.getContext('2d').drawImage(o, 0, 0);
                        cp.style.cssText = c.style.cssText + ';width:' + (o.style.width || o.offsetWidth + 'px') + ';height:' + (o.style.height || o.offsetHeight + 'px');
                        c.replaceWith(cp);
                    }
                } catch (e) {  }
            });
            clone.classList.remove('minimized', 'focused', 'active');
            clone.style.cssText = `position:absolute;left:0;top:0;width:${ww}px;height:${wh}px;margin:0;display:flex;opacity:1;visibility:visible;` +
                `transform:scale(${Math.min(boxW / ww, boxH / wh)});transform-origin:0 0;pointer-events:none;animation:none;transition:none;`;
            holder.appendChild(clone);
        } catch (e) {  }
        if (!holder.firstChild) holder.innerHTML = `<div class="alt-tab-thumb-fallback">${appIconHtml(item.appId, item.icon, 56)}</div>`;
        return holder;
    },

    show: function (startBack) {
        try { if (window.LazyCss) LazyCss.ensure('taskview'); } catch (e) {  }
        this.items = this.collectWindows();
        if (this.items.length === 0) return;
        const n = this.items.length;
        this.index = n > 1 ? (startBack ? n - 1 : 1) : 0;
        this.open = true;
        this.build();
    },

    build: function () {
        if (!this.overlayEl) {
            this.overlayEl = document.createElement('div');
            this.overlayEl.id = 'alt-tab-overlay';
            document.body.appendChild(this.overlayEl);
            this.overlayEl.addEventListener('wheel', (e) => { if (!this.open) return; e.preventDefault(); this.step(e.deltaY > 0 ? 1 : -1); }, { passive: false });
            this.overlayEl.addEventListener('mousedown', (e) => { if (e.target === this.overlayEl) this.close(); });
        }
        const el = this.overlayEl;
        const n = this.items.length;
        const availW = Math.floor(window.innerWidth * 0.94) - 40, availH = Math.floor(window.innerHeight * 0.78) - 40;
        const GAP = 14, EXTRA = 24;
        let bw = 120;
        for (let w = 240; w >= 120; w -= 10) {
            const cols = Math.max(1, Math.floor((availW + GAP) / (w + EXTRA + GAP)));
            const rows = Math.ceil(n / cols);
            const cardH = Math.round(w * 0.62) + 62;
            if (rows * cardH + (rows - 1) * GAP <= availH) { bw = w; break; }
        }
        const bh = Math.round(bw * 0.62);
        el.innerHTML = '';
        const panel = document.createElement('div');
        panel.className = 'alt-tab-panel';
        this.items.forEach((item, i) => {
            const card = document.createElement('div');
            card.className = 'alt-tab-item' + (i === this.index ? ' selected' : '') + (item.minimized ? ' is-min' : '');
            card.dataset.index = i;
            card.style.width = (bw + 24) + 'px';
            const head = document.createElement('div');
            head.className = 'alt-tab-head';
            head.innerHTML = `<span class="alt-tab-icon">${appIconHtml(item.appId, item.icon, 18)}</span><span class="alt-tab-label"></span><button class="alt-tab-close" title="${Security.escapeHtml(this.tx('close', 'Kapat'))}">✕</button>`;
            head.querySelector('.alt-tab-label').textContent = item.name;
            const box = document.createElement('div');
            box.className = 'alt-tab-box';
            box.style.width = bw + 'px'; box.style.height = bh + 'px';
            box.appendChild(this.thumb(item, bw, bh));
            if (item.minimized) {
                const tag = document.createElement('span');
                tag.className = 'alt-tab-mintag';
                tag.textContent = this.tx('minimized', 'Küçültülmüş');
                box.appendChild(tag);
            }
            card.append(head, box);
            card.addEventListener('mouseenter', () => this.select(i));
            card.addEventListener('click', (e) => {
                if (e.target.closest('.alt-tab-close')) { e.stopPropagation(); this.closeItem(i); return; }
                this.index = i; this.confirm();
            });
            panel.appendChild(card);
        });
        const hint = document.createElement('div');
        hint.className = 'alt-tab-hint';
        hint.textContent = this.tx('hint', 'Alt basılıyken X / Tab: gez · Enter: seç · Esc: iptal · Del: pencereyi kapat');
        const wrap = document.createElement('div');
        wrap.className = 'alt-tab-wrap';
        wrap.append(panel, hint);
        el.appendChild(wrap);
        el.classList.add('active');
        this.scrollToSelected();
    },

    select: function (i) {
        if (!this.open || i === this.index) return;
        this.index = i;
        this.paintSelection();
    },

    paintSelection: function () {
        if (!this.overlayEl) return;
        this.overlayEl.querySelectorAll('.alt-tab-item').forEach((c, i) => c.classList.toggle('selected', i === this.index));
        this.scrollToSelected();
    },

    scrollToSelected: function () {
        const c = this.overlayEl && this.overlayEl.querySelector('.alt-tab-item.selected');
        if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });
    },

    step: function (direction) {
        if (!this.open || this.items.length === 0) return;
        this.index = (this.index + direction + this.items.length) % this.items.length;
        this.paintSelection();
    },

    stepRow: function (dir) {
        if (!this.open || !this.overlayEl) return;
        const cards = Array.from(this.overlayEl.querySelectorAll('.alt-tab-item'));
        if (cards.length < 2) return;
        const top0 = cards[0].offsetTop;
        const cols = Math.max(1, cards.filter(c => c.offsetTop === top0).length);
        const n = cards.length;
        let j = this.index + dir * cols;
        if (j < 0 || j >= n) {
            const col = this.index % cols;
            j = dir > 0 ? col : Math.floor((n - 1 - col) / cols) * cols + col;
            if (j >= n) j = n - 1;
        }
        this.index = j;
        this.paintSelection();
    },

    closeItem: function (i) {
        const item = this.items[i];
        if (!item) return;
        try { if (typeof closeWindow === 'function') closeWindow(item.win); } catch (e) {  }
        this.items.splice(i, 1);
        if (this.items.length === 0) { this.close(); return; }
        this.index = Math.min(this.index, this.items.length - 1);
        this.build();
    },

    confirm: function () {
        if (!this.open) return;
        const item = this.items[this.index];
        this.close();
        if (!item) return;
        const win = item.win;
        if (win.classList.contains('minimized')) {
            win.classList.remove('minimized');
            win.style.display = 'flex';
        } else if (win.style.display === 'none') {
            win.style.display = 'flex';
            win.classList.add('active');
        }
        bringToFront(win);
        const tb = document.querySelector(`.taskbar-app[data-app="${item.appId}"]`);
        if (tb) tb.classList.add('active');
        if (typeof updateDock === 'function') updateDock();
    },

    close: function () {
        this.open = false;
        this.items = [];
        if (this.overlayEl) this.overlayEl.classList.remove('active');
    },

    combo: function () {
        try { if (window.ShortcutManager && ShortcutManager.ACTIONS.switcher) return ShortcutManager.comboOf('switcher') || ''; } catch (e) {  }
        return this.DEF_COMBO;
    },

    comboFromEvent: function (e) {
        if (window.ShortcutManager) return ShortcutManager.fromEvent(e);
        const k = e.key; if (['Control', 'Shift', 'Alt', 'Meta'].includes(k)) return '';
        const p = []; if (e.ctrlKey) p.push('Ctrl'); if (e.altKey) p.push('Alt'); if (e.shiftKey) p.push('Shift'); if (e.metaKey) p.push('Meta');
        p.push(k.length === 1 ? k.toUpperCase() : k); return p.join('+');
    },

    matches: function (e) {
        const c = this.combo(); if (!c) return false;
        const strip = s => s.split('+').filter(x => x !== 'Shift').join('+');
        const now = strip(this.comboFromEvent(e));
        return !!now && now === strip(c);
    },

    holdMods: function () {
        const c = this.combo() || this.DEF_COMBO;
        const m = c.split('+').filter(x => ['Ctrl', 'Alt', 'Meta'].includes(x));
        return m.length ? m : ['Alt'];
    }
};
window.AltTabSwitcher = AltTabSwitcher;

(function registerAction() {
    const reg = () => {
        if (!window.ShortcutManager || ShortcutManager.ACTIONS.switcher) return !!window.ShortcutManager;
        ShortcutManager.ACTIONS.switcher = {
            label: () => AltTabSwitcher.tx('action', 'Pencere geçişi'),
            def: AltTabSwitcher.DEF_COMBO,
            native: true,
            fn: () => {}
        };
        return true;
    };
    if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 40) clearInterval(t); }, 500); }
})();

function _altTabBlocked() {
    return !!(document.getElementById('lock-screen-overlay') || (typeof ScreenSaver !== 'undefined' && ScreenSaver.isActive && ScreenSaver.isActive()));
}

document.addEventListener('keydown', function (e) {
    const S = AltTabSwitcher;
    if (S.open) {
        if (e.key === 'Escape') { e.preventDefault(); S.close(); return; }
        if (e.key === 'Enter') { e.preventDefault(); S.confirm(); return; }
        if (e.key === 'Delete') { e.preventDefault(); S.closeItem(S.index); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); S.step(1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); S.step(-1); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.stepRow(e.key === 'ArrowDown' ? 1 : -1); return; }
        if (e.key === 'Tab') { e.preventDefault(); S.step(e.shiftKey ? -1 : 1); return; }
        if (S.matches(e)) { e.preventDefault(); S.step(e.shiftKey ? -1 : 1); return; }
        return;
    }
    if (_altTabBlocked()) return;
    if (S.matches(e)) {
        e.preventDefault();
        S._holdMods = S.holdMods();
        S.show(e.shiftKey);
        return;
    }
    if (e.key === 'Tab' && e.altKey) {
        e.preventDefault();
        S._holdMods = ['Alt'];
        S.show(e.shiftKey);
    }
});

document.addEventListener('keyup', function (e) {
    const S = AltTabSwitcher;
    if (!S.open) return;
    const map = { Alt: 'Alt', Control: 'Ctrl', Meta: 'Meta' };
    if (map[e.key] && S._holdMods.includes(map[e.key])) S.confirm();
});

window.addEventListener('blur', function () {
    if (AltTabSwitcher.open) AltTabSwitcher.close();
});
