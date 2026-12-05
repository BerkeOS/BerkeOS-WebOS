
        const ClipboardHistory = {
            items: [],
            max: 15,
            load: function() {
                try { this.items = JSON.parse(localStorage.getItem('berkeos_clipboard_history') || '[]'); }
                catch (e) { this.items = []; }
            },
            add: function(text) {
                if (!text || !text.trim()) return;
                text = text.trim();
                this.items = this.items.filter(i => i.text !== text);
                this.items.unshift({ id: 'cb_' + Date.now() + Math.random().toString(36).slice(2, 6), text, time: new Date().toISOString() });
                if (this.items.length > this.max) this.items.length = this.max;
                localStorage.setItem('berkeos_clipboard_history', JSON.stringify(this.items));
            },
            remove: function(id) {
                this.items = this.items.filter(i => i.id !== id);
                localStorage.setItem('berkeos_clipboard_history', JSON.stringify(this.items));
            },
            clear: function() {
                this.items = [];
                localStorage.removeItem('berkeos_clipboard_history');
            }
        };

        function toggleClipboardPanel() {
            const existing = document.getElementById('clipboard-panel');
            if (existing) { existing.remove(); return; }
            const popup = document.createElement('div');
            popup.id = 'clipboard-panel';
            popup.className = 'glass';
            popup.style.cssText = 'position:fixed;bottom:56px;right:16px;width:320px;max-height:420px;overflow-y:auto;z-index:9998;border-radius:12px;padding:12px;';
            renderClipboardPanel(popup);
            document.body.appendChild(popup);
            setTimeout(() => {
                document.addEventListener('click', function closeCb(e) {
                    if (!popup.contains(e.target) && e.target.id !== 'clipboard-icon') {
                        popup.remove();
                        document.removeEventListener('click', closeCb);
                    }
                });
            }, 10);
        }

        function renderClipboardPanel(popup) {
            const items = ClipboardHistory.items;
            popup.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <b style="font-size:13px;color:#fff;">${IconSettings.render('clipboard',{size:14})} ${t('clipboard.title', 'Pano Geçmişi')}</b>
                    <span style="cursor:pointer;color:#888;font-size:11px;" onclick="ClipboardHistory.clear(); document.getElementById('clipboard-panel').remove();">${t('common.clear', 'Temizle')}</span>
                </div>
                ${items.length === 0 ? `<div style="color:#666;font-size:12px;text-align:center;padding:20px;">${t('clipboard.empty', 'Pano geçmişi boş')}</div>` :
                items.map(i => `
                    <div style="padding:8px;background:rgba(255,255,255,0.04);border-radius:8px;margin-bottom:6px;font-size:12px;color:#ddd;display:flex;justify-content:space-between;gap:8px;align-items:center;">
                        <span style="cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;" onclick="clipboardCopyBack('${i.id}')">${(i.text || '').replace(/</g, '&lt;').slice(0, 80)}</span>
                        <span style="cursor:pointer;color:#888;flex-shrink:0;" onclick="ClipboardHistory.remove('${i.id}'); renderClipboardPanel(document.getElementById('clipboard-panel'));">✕</span>
                    </div>
                `).join('')}
            `;
        }

        function clipboardCopyBack(id) {
            const item = ClipboardHistory.items.find(i => i.id === id);
            if (!item) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(item.text).catch(() => {});
            }
            showNotification(t('clipboard.copied_title', '📋 Kopyalandı'), t('clipboard.copied_msg', 'Öğe panoya kopyalandı.'), '📋', true);
        }
