
const VirtualKeyboard = {
    KEY_LAYOUT: 'berkeos_vk_layout',
    KEY_AUTO: 'berkeos_vk_auto',
    el: null, _target: null, _shift: false, _caps: false, _layout: null, _lastSel: null,

    LAYOUTS: {
        tr: [
            { n: '"1234567890*-'.split(''), s: 'é!\'^+%&/()=?_'.split('') },
            { n: 'qwertyuıopğü'.split(''), s: null },
            { n: 'asdfghjklşi'.split(''), s: null },
            { n: 'zxcvbnmöç.'.split(''), s: 'ZXCVBNMÖÇ:'.split('') }
        ],
        en: [
            { n: '`1234567890-='.split(''), s: '~!@#$%^&*()_+'.split('') },
            { n: 'qwertyuiop[]'.split(''), s: 'QWERTYUIOP{}'.split('') },
            { n: "asdfghjkl;'".split(''), s: 'ASDFGHJKL:"'.split('') },
            { n: 'zxcvbnm,./'.split(''), s: 'ZXCVBNM<>?'.split('') }
        ],
        de: [
            { n: '^1234567890ß´'.split(''), s: '°!"§$%&/()=?`'.split('') },
            { n: 'qwertzuiopü+'.split(''), s: 'QWERTZUIOPÜ*'.split('') },
            { n: 'asdfghjklöä'.split(''), s: 'ASDFGHJKLÖÄ'.split('') },
            { n: 'yxcvbnm,.-'.split(''), s: 'YXCVBNM;:_'.split('') }
        ],
        fr: [
            { n: '²&é"\'(-è_çà)='.split(''), s: '1234567890°+'.split('') },
            { n: 'azertyuiop^$'.split(''), s: 'AZERTYUIOP¨£'.split('') },
            { n: 'qsdfghjklmù'.split(''), s: 'QSDFGHJKLM%'.split('') },
            { n: 'wxcvbn,;:!'.split(''), s: 'WXCVBN?.'.split('').concat(['/', '§']) }
        ]
    },

    getLayout: function() {
        if (this._layout) return this._layout;
        let l = null;
        try { l = localStorage.getItem(this.KEY_LAYOUT); } catch (e) {}
        if (!this.LAYOUTS[l]) {
            const loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : 'tr-TR';
            l = loc.slice(0, 2);
            if (!this.LAYOUTS[l]) l = 'en';
        }
        this._layout = l;
        return l;
    },
    setLayout: function(l) {
        if (!this.LAYOUTS[l]) return;
        this._layout = l;
        try { localStorage.setItem(this.KEY_LAYOUT, l); } catch (e) {}
        this.render();
    },
    getAuto: function() { try { return localStorage.getItem(this.KEY_AUTO) === 'true'; } catch (e) { return false; } },
    setAuto: function(v) { try { localStorage.setItem(this.KEY_AUTO, v ? 'true' : 'false'); } catch (e) {} },

    isOpen: function() { return !!this.el; },
    toggle: function() { this.isOpen() ? this.close() : this.open(); },

    open: function() {
        if (this.el) return;
        const el = document.createElement('div');
        el.id = 'vk-panel';
        el.className = 'glass';
        document.body.appendChild(el);
        this.el = el;
        this.render();
        document.getElementById('vk-tray-icon')?.classList.add('active');
        document.body.classList.add('vk-open');
    },
    close: function() {
        if (!this.el) return;
        this.el.remove(); this.el = null;
        document.getElementById('vk-tray-icon')?.classList.remove('active');
        document.body.classList.remove('vk-open');
    },

    _rows: function() {
        const lay = this.LAYOUTS[this.getLayout()];
        const up = this._shift !== this._caps;
        const tr = this.getLayout() === 'tr';
        return lay.map((row, ri) => row.n.map((ch, i) => {
            if (this._shift && row.s && row.s[i] != null) return { n: ch, v: row.s[i] };
            const isLetter = ch.toLowerCase() !== ch.toUpperCase();
            if (isLetter) return { n: ch, v: up ? (tr ? ch.toLocaleUpperCase('tr') : ch.toUpperCase()) : ch };
            return { n: ch, v: (this._shift && row.s && row.s[i] != null) ? row.s[i] : ch };
        }));
    },

    render: function() {
        if (!this.el) return;
        const E = (s) => LiteUI.esc(String(s));
        const rows = this._rows();
        const key = (v, cls, act) => `<button type="button" class="vk-key ${cls || ''}" data-vk="${act || 'ch'}" data-v="${E(v)}">${E(v === ' ' ? '' : v)}</button>`;
        const layNames = { tr: 'TR', en: 'EN', de: 'DE', fr: 'FR' };
        let html = `<div class="vk-head" id="vk-head">
            <span>⌨ ${tl('l.virtual_keyboard.on_screen_keyboard')}</span>
            <span class="vk-head-r">
                <button type="button" class="vk-mini" data-vk="layout" title="${E(tl('l.virtual_keyboard.layout'))}">🌐 ${layNames[this.getLayout()]}</button>
                <button type="button" class="vk-mini ${this.getAuto() ? 'on' : ''}" data-vk="auto" title="${E(tl('l.virtual_keyboard.auto_open_on_touch_devices'))}">🖐 ${this.getAuto() ? tl('l.virtual_keyboard.auto_on') : tl('l.virtual_keyboard.auto_off')}</button>
                <button type="button" class="vk-mini" data-vk="close" title="${E(tl('l.airdrop.close'))}">✕</button>
            </span></div><div class="vk-body">`;
        rows.forEach((r, ri) => {
            html += '<div class="vk-row">';
            if (ri === 0) {  }
            if (ri === 3) html += key('⇧', 'wide ' + (this._shift ? 'on' : ''), 'shift');
            if (ri === 2) html += key('⇪', 'wide ' + (this._caps ? 'on' : ''), 'caps');
            r.forEach(k => { html += key(k.v, '', 'ch'); });
            if (ri === 0) html += key('⌫', 'wide', 'bs');
            if (ri === 1) html += key('⇥', 'wide', 'tab');
            if (ri === 2) html += key('⏎', 'wide', 'enter');
            if (ri === 3) html += key('⇧', 'wide ' + (this._shift ? 'on' : ''), 'shift');
            html += '</div>';
        });
        html += `<div class="vk-row">
            ${key('@', '', 'ch')}${key('◀', 'wide', 'left')}${key(' ', 'space', 'space')}${key('▶', 'wide', 'right')}${key('.com', 'wide', 'dotcom')}
        </div></div>`;
        this.el.innerHTML = html;
        this._bind();
    },

    _bind: function() {
        const el = this.el;
        ['mousedown', 'pointerdown', 'touchstart'].forEach(ev => el.addEventListener(ev, (e) => { if (!e.target.closest('#vk-head') || e.target.closest('button')) e.preventDefault(); }, { passive: false }));
        el.onclick = (e) => {
            const b = e.target.closest('[data-vk]');
            if (!b) return;
            this._press(b.dataset.vk, b.dataset.v);
        };
        const head = el.querySelector('#vk-head');
        if (head) head.ondblclick = () => { el.classList.toggle('top'); };
    },

    _editable: function() {
        let t = this._target;
        if (!t || !document.contains(t)) t = document.activeElement;
        if (!t) return null;
        if (t.closest && t.closest('#vk-panel')) t = this._target;
        return t && this._isEditable(t) ? t : null;
    },
    _isEditable: function(n) {
        if (!n || !n.tagName) return false;
        if (n.isContentEditable) return true;
        if (n.tagName === 'TEXTAREA') return !n.readOnly && !n.disabled;
        if (n.tagName === 'INPUT') {
            const ty = (n.type || 'text').toLowerCase();
            return ['text', 'search', 'url', 'tel', 'email', 'password', 'number', ''].includes(ty) && !n.readOnly && !n.disabled;
        }
        return false;
    },

    _insert: function(text) {
        const t = this._editable();
        if (!t) return;
        t.focus();
        if (t.isContentEditable) { document.execCommand('insertText', false, text); return; }
        try {
            const s = t.selectionStart, e = t.selectionEnd;
            if (s == null) { t.value += text; }
            else { t.setRangeText(text, s, e, 'end'); }
        } catch (err) { t.value += text; }
        t.dispatchEvent(new Event('input', { bubbles: true }));
    },
    _backspace: function() {
        const t = this._editable();
        if (!t) return;
        t.focus();
        if (t.isContentEditable) { document.execCommand('delete'); return; }
        try {
            let s = t.selectionStart, e = t.selectionEnd;
            if (s == null) { t.value = t.value.slice(0, -1); }
            else {
                if (s === e && s > 0) s -= 1;
                t.setRangeText('', s, e, 'end');
            }
        } catch (err) { t.value = t.value.slice(0, -1); }
        t.dispatchEvent(new Event('input', { bubbles: true }));
    },
    _move: function(dir) {
        const t = this._editable();
        if (!t) return;
        t.focus();
        if (t.isContentEditable) { const sel = getSelection(); if (sel && sel.modify) sel.modify('move', dir < 0 ? 'backward' : 'forward', 'character'); return; }
        try { const p = Math.max(0, Math.min(t.value.length, (t.selectionStart || 0) + dir)); t.setSelectionRange(p, p); } catch (e) {}
    },
    _enter: function() {
        const t = this._editable();
        if (!t) return;
        t.focus();
        if (t.isContentEditable || t.tagName === 'TEXTAREA') { this._insert('\n'); return; }
        const init = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
        const kd = new KeyboardEvent('keydown', init);
        if (t.dispatchEvent(kd)) {
            t.dispatchEvent(new KeyboardEvent('keypress', init));
            if (t.form && typeof t.form.requestSubmit === 'function') { try { t.form.requestSubmit(); } catch (e) {} }
        }
        t.dispatchEvent(new KeyboardEvent('keyup', init));
    },

    _press: function(act, v) {
        switch (act) {
            case 'ch': this._insert(v); if (this._shift) { this._shift = false; this.render(); } return;
            case 'space': this._insert(' '); return;
            case 'dotcom': this._insert('.com'); return;
            case 'bs': this._backspace(); return;
            case 'enter': this._enter(); return;
            case 'tab': this._insert('\t'); return;
            case 'left': this._move(-1); return;
            case 'right': this._move(1); return;
            case 'shift': this._shift = !this._shift; this.render(); return;
            case 'caps': this._caps = !this._caps; this.render(); return;
            case 'layout': {
                const order = ['tr', 'en', 'de', 'fr'];
                this.setLayout(order[(order.indexOf(this.getLayout()) + 1) % order.length]); return;
            }
            case 'auto': this.setAuto(!this.getAuto()); this.render(); return;
            case 'close': this.close(); return;
        }
    }
};
window.VirtualKeyboard = VirtualKeyboard;

document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t.closest && t.closest('#vk-panel')) return;
    if (VirtualKeyboard._isEditable(t)) {
        VirtualKeyboard._target = t;
        if (VirtualKeyboard.getAuto() && window.matchMedia && matchMedia('(pointer: coarse)').matches
            && localStorage.getItem('berkeos_installed') === 'true') VirtualKeyboard.open();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && (e.key === 'k' || e.key === 'K')) {
        if (window.ShortcutManager && ShortcutManager.isRebound('vkeyboard')) return;
        const d = document.getElementById('desktop');
        if (d && d.classList.contains('active')) { e.preventDefault(); VirtualKeyboard.toggle(); }
    }
});
