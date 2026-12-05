(function () {
    'use strict';
    const T = (k, fb) => (typeof t === 'function' ? t(k, fb) : fb);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const TEXT_EXT = /^(txt|md|log|js|json|html|css|py|csv|xml|yml|yaml|ini|cfg|ts|sh|bat)$/;

    const QuickPeek = {
        el: null, ref: null, _kd: null,
        node(ref) {
            try {
                const dir = VirtualFS.getDirByPath((ref.dirPath || []).join('/'));
                return dir && dir.children ? dir.children[ref.name] : null;
            } catch (e) { return null; }
        },
        toggle(ref) { if (this.el) this.close(); else this.open(ref); },
        close() {
            if (!this.el) return;
            this.el.querySelectorAll('video,audio').forEach(m => { try { m.pause(); } catch (e) {  } });
            this.el.remove(); this.el = null; this.ref = null;
            if (this._kd) { document.removeEventListener('keydown', this._kd, true); this._kd = null; }
            const inp = document.getElementById('cmdpal-input'); if (inp && window.CommandPalette && CommandPalette.open) inp.focus();
        },
        openFile() {
            const ref = this.ref; this.close(); if (!ref) return;
            try {
                if (window.CommandPalette) CommandPalette.close();
                VirtualFS.viewingTrash = false;
                if (ref.type === 'folder') { VirtualFS.currentPath = (ref.dirPath || []).concat(ref.name); openApp('explorer'); setTimeout(() => { if (typeof renderExplorer === 'function') renderExplorer(); }, 150); }
                else { VirtualFS.currentPath = (ref.dirPath || []).slice(); explorerOpenFile(ref.name); }
            } catch (e) {  }
        },
        open(ref) {
            const node = this.node(ref); if (!node) return;
            this.close(); this.ref = ref;
            const name = ref.name, ext = (name.split('.').pop() || '').toLowerCase();
            const content = typeof node.content === 'string' ? node.content : '';
            let inner = '', meta = '';
            if (node.type !== 'file') {
                const kids = node.children ? Object.keys(node.children) : [];
                meta = kids.length + ' ' + T('qpeek.items', 'öğe');
                inner = `<div style="font-size:56px;text-align:center;">📁</div><div style="margin-top:8px;columns:2;font-size:12.5px;opacity:.85;">${kids.slice(0, 16).map(k => '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + (node.children[k].type === 'folder' ? '📁 ' : '📄 ') + esc(k) + '</div>').join('')}${kids.length > 16 ? '<div>…</div>' : ''}</div>`;
            } else {
                const kind = (typeof MediaKind !== 'undefined') ? MediaKind.kindOf(name, content) : '';
                meta = ext.toUpperCase() + ' · ' + (content.length / 1024).toFixed(1) + ' KB';
                if (kind === 'image' && /^data:image\//.test(content)) inner = `<img src="${esc(content)}" alt="" style="max-width:100%;max-height:56vh;object-fit:contain;border-radius:8px;display:block;margin:0 auto;">`;
                else if (kind === 'video' && /^data:video\//.test(content)) inner = `<video src="${esc(content)}" controls style="max-width:100%;max-height:56vh;border-radius:8px;display:block;margin:0 auto;"></video>`;
                else if (kind === 'audio' && /^data:audio\//.test(content)) inner = `<div style="font-size:56px;text-align:center;">🎵</div><audio src="${esc(content)}" controls style="width:100%;margin-top:10px;"></audio>`;
                else if (!content.startsWith('data:') && TEXT_EXT.test(ext)) inner = `<pre style="margin:0;max-height:56vh;overflow:auto;background:rgba(255,255,255,.05);border-radius:8px;padding:10px;white-space:pre-wrap;word-break:break-word;font:12px ui-monospace,Consolas,monospace;">${esc(content.slice(0, 8000))}${content.length > 8000 ? '\n…' : ''}</pre>`;
                else inner = `<div style="font-size:56px;text-align:center;">📄</div><div style="text-align:center;opacity:.7;margin-top:6px;">${esc(T('qpeek.no_preview', 'Bu tür için önizleme yok'))}</div>`;
            }
            if (node.modified) { try { meta += ' · ' + new Date(node.modified).toLocaleString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined); } catch (e) {  } }
            const ov = document.createElement('div');
            ov.id = 'qpeek-ov';
            ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);';
            ov.innerHTML = `
                <div role="dialog" aria-modal="true" style="width:min(640px,92vw);max-height:84vh;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:rgba(18,22,32,.96);border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 70px rgba(0,0,0,.6);color:#eee;font:13px system-ui,sans-serif;">
                    <div style="display:flex;align-items:baseline;gap:10px;"><b style="flex:1;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(name)}</b><span style="opacity:.6;font-size:11.5px;white-space:nowrap;">${esc(meta)}</span></div>
                    <div style="overflow:auto;min-height:0;">${inner}</div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="flex:1;opacity:.55;font-size:11.5px;">Esc / Space / ⇧↵ ${esc(T('qpeek.close', 'kapat'))} · ↵ ${esc(T('qpeek.open', 'aç'))}</span>
                        <button id="qpeek-open" style="padding:6px 14px;border:0;border-radius:8px;background:#00D4FF;color:#04202a;font-weight:700;cursor:pointer;">${esc(T('qpeek.open_btn', 'Aç'))}</button>
                        <button id="qpeek-close" style="padding:6px 14px;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:transparent;color:#ddd;cursor:pointer;">${esc(T('qpeek.close_btn', 'Kapat'))}</button>
                    </div>
                </div>`;
            ov.addEventListener('mousedown', e => { if (e.target === ov) this.close(); });
            ov.querySelector('#qpeek-open').onclick = () => this.openFile();
            ov.querySelector('#qpeek-close').onclick = () => this.close();
            document.body.appendChild(ov); this.el = ov;
            this._kd = (e) => {
                if (e.key === 'Escape' || (e.key === ' ' && !(e.target && /^(audio|video)$/i.test(e.target.tagName))) || (e.key === 'Enter' && e.shiftKey) || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); this.close(); }
                else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.openFile(); }
            };
            document.addEventListener('keydown', this._kd, true);
        }
    };
    window.QuickPeek = QuickPeek;
})();
