(function () {
    'use strict';
    const LIMIT = 12000;
    const MENU_ID = 'ai-ctx-menu';

    const AIContextMenu = {
        LIMIT: LIMIT,

        getSelection: function (target) {
            const el = document.activeElement;
            if (el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|url|tel|email)?$/i.test(el.type || '')))) {
                if (el.type === 'password') return null;
                try {
                    if (typeof el.selectionStart === 'number' && el.selectionEnd > el.selectionStart) {
                        if (!target || target === el || el.contains(target)) {
                            return { text: el.value.slice(el.selectionStart, el.selectionEnd), editable: true, field: el };
                        }
                    }
                } catch (e) {  }
            }
            const sel = window.getSelection && window.getSelection();
            if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
            const text = sel.toString();
            if (!text || !text.trim()) return null;
            const anchor = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
            if (anchor && anchor.closest && anchor.closest('input[type="password"]')) return null;
            const editable = !!(anchor && anchor.closest && anchor.closest('[contenteditable="true"], [contenteditable=""]'));
            return { text: text, editable: editable, range: sel.getRangeAt(0) };
        },
        _hitSelection: function (info, e) {
            if (info.field) return true;
            try {
                const rects = info.range.getClientRects();
                for (const r of rects) {
                    if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6) return true;
                }
            } catch (err) {  }
            return false;
        },
        windowText: function (win) {
            const body = win && win.querySelector('.window-body');
            if (!body) return '';
            const clone = body.cloneNode(true);
            clone.querySelectorAll('script,style,svg,canvas,noscript,.resize-handle').forEach(n => n.remove());
            const live = body.querySelectorAll('textarea, input[type="text"]');
            const cl = clone.querySelectorAll('textarea, input[type="text"]');
            let extra = '';
            live.forEach((n, i) => { if (n.value && n.value.trim() && cl[i]) extra += n.value + '\n'; });
            let txt = (body.innerText || clone.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
            if (extra && txt.indexOf(extra.trim().slice(0, 40)) < 0) txt += '\n\n' + extra.trim();
            return txt;
        },
        _clip: function (s) {
            s = String(s || '');
            return s.length > LIMIT ? s.slice(0, LIMIT) + '\n…[' + tl('l.ai_context_actions.truncated') + ']' : s;
        },
        _langName: function () {
            const lang = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
            return { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'français' }[lang] || 'Türkçe';
        },

        buildPrompt: function (action, text, label) {
            const fence = '```';
            const body = `${fence}\n${this._clip(text)}\n${fence}`;
            const ln = this._langName();
            const what = label ? `“${label}”` : '';
            const P = {
                explain: tl('l.ai_context_actions.explain_the_following_text_in_clear_plai'),
                summarize: tl('l.ai_context_actions.summarize_the_following_text_briefly_bul'),
                translate: tl('l.ai_context_actions.translate_the_following_text_into_ln_if', { ln }),
                window_explain: tl('l.ai_context_actions.below_is_the_visible_text_of_the_what_wi', { what }),
                window_summarize: tl('l.ai_context_actions.below_is_the_visible_text_of_the_what_wi_2', { what })
            };
            return (P[action] || P.explain) + '\n\n' + body;
        },
        send: function (action, text, label) {
            if (!text || !String(text).trim()) {
                LiteUI.notify('🧠', tl('l.ai_context_actions.no_text_to_send'), '⚠️', true);
                return false;
            }
            const ok = LiteUI.askAI(this.buildPrompt(action, text, label));
            if (!ok) LiteUI.notify('🧠', tl('l.ai_context_actions.could_not_open_berkeai'), '⚠️');
            return ok;
        },

        close: function () { const m = document.getElementById(MENU_ID); if (m) m.remove(); },
        _open: function (x, y, items) {
            this.close();
            const m = document.createElement('div');
            m.id = MENU_ID;
            m.className = 'desktop-file-menu';
            m.style.cssText = 'position:fixed;z-index:2147483200;min-width:200px;padding:6px;border-radius:12px;background:rgba(var(--window-bg-color,24,26,36),var(--window-opacity,.97));backdrop-filter:blur(var(--window-blur,20px)) saturate(1.4);-webkit-backdrop-filter:blur(var(--window-blur,20px)) saturate(1.4);border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 36px rgba(0,0,0,.5);color:#e8eaf0;font:13px system-ui,sans-serif;user-select:none;';
            items.forEach(it => {
                if (it === '-') { const d = document.createElement('div'); d.style.cssText = 'height:1px;background:rgba(255,255,255,.1);margin:4px 2px;'; m.appendChild(d); return; }
                const b = document.createElement('div');
                b.textContent = it.label;
                b.style.cssText = 'padding:8px 12px;border-radius:8px;cursor:pointer;white-space:nowrap;';
                b.onmouseenter = () => { b.style.background = 'rgba(255,255,255,.1)'; };
                b.onmouseleave = () => { b.style.background = ''; };
                b.onmousedown = (ev) => ev.preventDefault();
                b.onclick = () => { try { it.run(); } finally { AIContextMenu.close(); } };
                m.appendChild(b);
            });
            document.body.appendChild(m);
            m.style.left = Math.max(4, Math.min(x, window.innerWidth - m.offsetWidth - 8)) + 'px';
            m.style.top = Math.max(4, Math.min(y, window.innerHeight - m.offsetHeight - 8)) + 'px';
        },

        selectionItems: function (info) {
            const text = info.text;
            const items = [
                { label: '💡 ' + tl('l.ai_context_actions.explain_ai'), run: () => AIContextMenu.send('explain', text) },
                { label: '📝 ' + tl('l.ai_context_actions.summarize_ai'), run: () => AIContextMenu.send('summarize', text) },
                { label: '🌐 ' + tl('l.ai_context_actions.translate_ai'), run: () => AIContextMenu.send('translate', text) },
                '-'
            ];
            if (info.editable) {
                items.push({ label: '✂️ ' + tl('l.ai_context_actions.cut'), run: () => AIContextMenu._exec('cut', info) });
            }
            items.push({ label: '📋 ' + tl('l.ai_context_actions.copy'), run: () => AIContextMenu._exec('copy', info) });
            if (info.editable) {
                items.push({ label: '📥 ' + tl('l.ai_context_actions.paste'), run: () => AIContextMenu._paste(info) });
            }
            return items;
        },
        _exec: function (cmd, info) {
            try {
                if (info.field) info.field.focus();
                const ok = document.execCommand(cmd);
                if (!ok && cmd === 'copy' && navigator.clipboard) navigator.clipboard.writeText(info.text).catch(() => {});
            } catch (e) {
                if (cmd === 'copy' && navigator.clipboard) navigator.clipboard.writeText(info.text).catch(() => {});
            }
        },
        _paste: function (info) {
            if (!navigator.clipboard || !navigator.clipboard.readText) return;
            navigator.clipboard.readText().then(txt => {
                if (info.field) info.field.focus();
                document.execCommand('insertText', false, txt);
            }).catch(() => LiteUI.notify('📋', tl('l.ai_context_actions.clipboard_access_was_denied'), '⚠️', true));
        },

        windowItems: function (win) {
            const name = (win.querySelector('.win-title-text') || {}).textContent || win.dataset.app || '';
            const items = [
                { label: '💡 ' + tl('l.ai_context_actions.explain_this_window_ai'), run: () => AIContextMenu.send('window_explain', AIContextMenu.windowText(win), name) },
                { label: '📝 ' + tl('l.ai_context_actions.summarize_this_window_ai'), run: () => AIContextMenu.send('window_summarize', AIContextMenu.windowText(win), name) },
                '-'
            ];
            const click = (sel) => () => { const b = win.querySelector(sel); if (b) b.click(); };
            items.push({ label: '─ ' + tl('l.ai_context_actions.minimize'), run: click('.btn-minimize') });
            items.push({ label: '□ ' + tl('l.ai_context_actions.maximize_restore'), run: click('.btn-maximize') });
            items.push({ label: '✕ ' + tl('l.ai_context_actions.close'), run: click('.btn-close') });
            return items;
        },

        fileItems: function (name) {
            if (typeof LiteFiles === 'undefined' || typeof DesktopFiles === 'undefined') return [];
            const path = DesktopFiles.path();
            return [
                { label: '💡 ' + tl('l.ai_context_actions.explain_ai'), run: () => LiteFiles._askPrompt('explain', path, [name]) },
                { label: '📝 ' + tl('l.ai_context_actions.summarize_ai'), run: () => LiteFiles._askPrompt('summarize', path, [name]) }
            ];
        },

        init: function () {
            if (this._inited) return;
            this._inited = true;
            document.addEventListener('contextmenu', (e) => {
                const t = e.target;
                if (!t || !t.closest) return;
                if (t.closest('#' + MENU_ID)) { e.preventDefault(); return; }
                const own = t.closest('.bc-msg');
                const hdr = t.closest('.window-header');
                if (hdr && !t.closest('.window-controls')) {
                    const win = hdr.closest('.window');
                    if (win) {
                        e.preventDefault(); e.stopPropagation();
                        const cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('active');
                        AIContextMenu._open(e.clientX, e.clientY, AIContextMenu.windowItems(win));
                        return;
                    }
                }
                if (own) { AIContextMenu.close(); return; }
                const info = AIContextMenu.getSelection(t);
                if (info && AIContextMenu._hitSelection(info, e)) {
                    e.preventDefault(); e.stopPropagation();
                    const cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('active');
                    AIContextMenu._open(e.clientX, e.clientY, AIContextMenu.selectionItems(info));
                    return;
                }
                AIContextMenu.close();
            }, true);
            document.addEventListener('mousedown', (e) => { const m = document.getElementById(MENU_ID); if (m && !m.contains(e.target)) AIContextMenu.close(); }, true);
            document.addEventListener('keydown', (e) => { if (e.key === 'Escape') AIContextMenu.close(); });
            window.addEventListener('blur', () => AIContextMenu.close());
            window.addEventListener('resize', () => AIContextMenu.close());
        }
    };
    window.AIContextMenu = AIContextMenu;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => AIContextMenu.init());
    else AIContextMenu.init();
})();
