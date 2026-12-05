
const ScreenshotStudio = {
    mode: 'monitor',
    delay: 0,
    tool: 'pen', color: '#ff3b3b', size: 4,
    cv: null, ctx: null, undoStack: [], name: '',
    _drag: null, _base: null,

    capture: async function() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
            LiteUI.notify(t('snip.unsupported_title', '❌ Desteklenmiyor'), t('snip.unsupported_msg', 'Bu tarayıcı ekran yakalamayı desteklemiyor.'), '❌');
            return;
        }
        const allowed = await AppPermissions.request('snipping', ['screen']);
        if (!allowed.screen) return;
        let stream;
        try {
            const video = { displaySurface: this.mode };
            const opts = { video, audio: false };
            if (this.mode === 'browser') opts.preferCurrentTab = true;
            stream = await navigator.mediaDevices.getDisplayMedia(opts);
        } catch (e) {
            LiteUI.notify(t('snip.cancelled_title', '❌ İptal edildi'), t('snip.cancelled_msg', null, { error: e.message }), '❌', true);
            return;
        }
        try { AppPermissions.track('snipping', 'screen', { stream }); } catch (e) {}
        this.closeLauncher();
        if (this.delay > 0) await this._countdown(this.delay);
        try {
            const track = stream.getVideoTracks()[0];
            const video = document.createElement('video');
            video.srcObject = stream; video.muted = true;
            await video.play();
            await new Promise(r => setTimeout(r, 300));
            const c = document.createElement('canvas');
            c.width = video.videoWidth; c.height = video.videoHeight;
            c.getContext('2d').drawImage(video, 0, 0);
            track.stop();
            this.edit(c, (typeof MediaKind !== 'undefined') ? MediaKind.friendlyName('Ekran Görüntüsü', 'png') : ('ekran_goruntusu_' + Date.now() + '.png'));
        } catch (e) {
            try { stream.getTracks().forEach(t => t.stop()); } catch (x) {}
            LiteUI.notify(t('snip.cancelled_title', '❌ İptal edildi'), String(e.message || e), '❌', true);
        }
    },
    _countdown: function(sec) {
        return new Promise(res => {
            const el = document.createElement('div');
            el.className = 'ss-countdown';
            document.body.appendChild(el);
            let n = sec;
            const tick = () => { if (n <= 0) { el.remove(); setTimeout(res, 80); return; } el.textContent = n--; setTimeout(tick, 1000); };
            tick();
        });
    },

    openLauncher: function() {
        this.closeLauncher();
        const ov = document.createElement('div');
        ov.id = 'ss-launcher'; ov.className = 'lite-modal-ov';
        const opt = (group, val, label) => `<button class="lite-btn ${this[group] === val ? 'primary' : ''}" data-g="${group}" data-v="${val}">${label}</button>`;
        ov.innerHTML = `<div class="lite-modal" style="width:min(430px,92vw)">
            <div class="lite-modal-title">📸 Screenshot Studio</div>
            <div class="lite-h" style="margin:0">${tl('l.snipping_tool.what_to_capture')}</div>
            <div class="lite-toolbar" style="margin:0">${opt('mode', 'monitor', '🖥️ ' + tl('l.snipping_tool.full_screen'))}${opt('mode', 'window', '🪟 ' + tl('l.snipping_tool.window'))}${opt('mode', 'browser', '🧭 ' + tl('l.snipping_tool.this_tab'))}</div>
            <div class="lite-h" style="margin:0">${tl('l.snipping_tool.delay')}</div>
            <div class="lite-toolbar" style="margin:0">${[0, 3, 5, 10].map(d => opt('delay', d, d ? d + ' ' + tl('l.airdrop.s') : tl('l.snipping_tool.none'))).join('')}</div>
            <div class="lite-modal-msg">${tl('l.snipping_tool.your_browser_will_ask_you_to_pick_th')}</div>
            <div class="lite-modal-btns"><button class="lite-btn" data-x="cancel">${tl('l.berkestudio.cancel')}</button><button class="lite-btn primary" data-x="go">📸 ${tl('l.snipping_tool.capture')}</button></div></div>`;
        ov.addEventListener('click', e => {
            const g = e.target.closest('[data-g]'), x = e.target.closest('[data-x]');
            if (g) { this[g.dataset.g] = g.dataset.g === 'delay' ? Number(g.dataset.v) : g.dataset.v; this.openLauncher(); }
            else if (x) { if (x.dataset.x === 'go') this.capture(); else this.closeLauncher(); }
            else if (e.target === ov) this.closeLauncher();
        });
        document.body.appendChild(ov);
    },
    closeLauncher: function() { const o = document.getElementById('ss-launcher'); if (o) o.remove(); },

    openImage: async function(dataUrl, name) {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); this.edit(c, name || 'resim.png'); };
        img.src = dataUrl;
    },
    edit: function(sourceCanvas, name) {
        this.closeEditor();
        this.name = name; this.undoStack = [];
        const ov = document.createElement('div');
        ov.id = 'ss-editor';
        const tools = [['crop', '✂️', tl('l.snipping_tool.crop')], ['pen', '✏️', tl('l.snipping_tool.pen')], ['arrow', '➡️', tl('l.snipping_tool.arrow')], ['line', '╱', tl('l.snipping_tool.line')], ['rect', '▭', tl('l.snipping_tool.rectangle')], ['text', '🅃', tl('l.berkestudio.text')], ['blur', '▒', tl('l.snipping_tool.blur')]];
        ov.innerHTML = `
            <div class="ss-bar">
                <div class="ss-group">${tools.map(([id, ic, lb]) => `<button class="ss-tool ${this.tool === id ? 'on' : ''}" data-tool="${id}" title="${lb}">${ic}<small>${lb}</small></button>`).join('')}</div>
                <div class="ss-group"><input type="color" id="ss-color" value="${this.color}" title="${tl('l.berkestudio.color')}"><input type="range" id="ss-size" min="1" max="24" value="${this.size}" title="${tl('l.snipping_tool.size')}"></div>
                <div class="ss-group"><button class="lite-btn small" data-act="undo">↶ ${tl('l.solitaire.undo')}</button></div>
                <div style="flex:1"></div>
                <div class="ss-group">
                    <button class="lite-btn small" data-act="ocr" title="${t('ocr.btn_title', 'Görüntüdeki yazıyı kopyalanabilir metne çevir')}">🔤 ${t('ocr.btn', 'Yazıyı Oku')}</button>
                    <button class="lite-btn small" data-act="copy">📋 ${tl('l.airdrop.copy')}</button>
                    <button class="lite-btn small primary" data-act="save">💾 ${tl('l.kanban.save')}</button>
                    <button class="lite-btn small" data-act="download">⬇️</button>
                    <button class="lite-btn small" data-act="share">📡 ${tl('l.berke_remote.share')}</button>
                    <button class="lite-btn small danger" data-act="close">✕</button>
                </div>
            </div>
            <div class="ss-stage"><canvas id="ss-canvas"></canvas></div>
            <div class="ss-hint" id="ss-hint"></div>`;
        document.body.appendChild(ov);
        this.cv = ov.querySelector('#ss-canvas');
        this.cv.width = sourceCanvas.width; this.cv.height = sourceCanvas.height;
        this.ctx = this.cv.getContext('2d');
        this.ctx.drawImage(sourceCanvas, 0, 0);
        this._hint();

        ov.addEventListener('click', e => {
            const tb = e.target.closest('[data-tool]'), ab = e.target.closest('[data-act]');
            if (tb) { this.tool = tb.dataset.tool; ov.querySelectorAll('.ss-tool').forEach(b => b.classList.toggle('on', b.dataset.tool === this.tool)); this._hint(); }
            else if (ab) this.action(ab.dataset.act);
        });
        ov.querySelector('#ss-color').oninput = (e) => { this.color = e.target.value; };
        ov.querySelector('#ss-size').oninput = (e) => { this.size = Number(e.target.value); };
        this.cv.addEventListener('pointerdown', e => this._down(e));
        this.cv.addEventListener('pointermove', e => this._move(e));
        this.cv.addEventListener('pointerup', e => this._up(e));
        this._key = (e) => {
            if (!document.getElementById('ss-editor')) return;
            if (e.key === 'Escape') { const t = document.getElementById('ss-text'); if (t) t.remove(); else this.closeEditor(); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.undo(); }
        };
        document.addEventListener('keydown', this._key);
    },
    closeEditor: function() {
        const o = document.getElementById('ss-editor'); if (o) o.remove();
        if (this._key) { document.removeEventListener('keydown', this._key); this._key = null; }
        this.cv = null; this.ctx = null; this.undoStack = []; this._base = null; this._drag = null;
    },
    _hint: function() {
        const h = document.getElementById('ss-hint'); if (!h) return;
        h.textContent = ({ crop: tl('l.snipping_tool.drag_the_area_to_keep'), pen: tl('l.snipping_tool.freehand'), arrow: tl('l.snipping_tool.drag_to_draw_an_arrow'), line: tl('l.snipping_tool.drag_to_draw_a_line'), rect: tl('l.snipping_tool.drag_to_draw_a_rectangle'), text: tl('l.snipping_tool.click_to_add_text'), blur: tl('l.snipping_tool.drag_the_area_to_hide_pixelated') }[this.tool] || '') + ` · ${this.cv ? this.cv.width + '×' + this.cv.height : ''}`;
    },
    _pt: function(e) {
        const r = this.cv.getBoundingClientRect();
        return { x: (e.clientX - r.left) * this.cv.width / r.width, y: (e.clientY - r.top) * this.cv.height / r.height };
    },
    _snapshot: function() {
        const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
        c.getContext('2d').drawImage(this.cv, 0, 0);
        return c;
    },
    _pushUndo: function() { this.undoStack.push(this._snapshot()); if (this.undoStack.length > 12) this.undoStack.shift(); },
    undo: function() {
        const s = this.undoStack.pop(); if (!s || !this.cv) return;
        this.cv.width = s.width; this.cv.height = s.height;
        this.ctx = this.cv.getContext('2d'); this.ctx.drawImage(s, 0, 0); this._hint();
    },
    _style: function() { const c = this.ctx; c.strokeStyle = this.color; c.fillStyle = this.color; c.lineWidth = this.size * (this.cv.width / 1200 > 1 ? this.cv.width / 1200 : 1); c.lineCap = 'round'; c.lineJoin = 'round'; },

    _down: function(e) {
        if (!this.cv) return;
        e.preventDefault();
        const p = this._pt(e);
        if (this.tool === 'text') { this._textAt(e, p); return; }
        this._pushUndo();
        this._base = this._snapshot();
        this._drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
        this.cv.setPointerCapture(e.pointerId);
        if (this.tool === 'pen') { this._style(); this.ctx.beginPath(); this.ctx.moveTo(p.x, p.y); }
    },
    _move: function(e) {
        if (!this._drag) return;
        const p = this._pt(e), d = this._drag; d.x1 = p.x; d.y1 = p.y;
        const c = this.ctx;
        if (this.tool === 'pen') { c.lineTo(p.x, p.y); c.stroke(); return; }
        c.drawImage(this._base, 0, 0);
        this._shape(d, true);
    },
    _up: function(e) {
        const d = this._drag; if (!d) return;
        this._drag = null;
        const c = this.ctx;
        if (this.tool === 'pen') return;
        c.drawImage(this._base, 0, 0);
        const w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
        if (w < 3 && h < 3) { this.undoStack.pop(); return; }
        if (this.tool === 'crop') { this._applyCrop(d); return; }
        this._shape(d, false);
    },
    _shape: function(d, preview) {
        const c = this.ctx; this._style();
        const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
        switch (this.tool) {
            case 'line': c.beginPath(); c.moveTo(d.x0, d.y0); c.lineTo(d.x1, d.y1); c.stroke(); break;
            case 'rect': c.strokeRect(x, y, w, h); break;
            case 'arrow': {
                const ang = Math.atan2(d.y1 - d.y0, d.x1 - d.x0), head = Math.max(14, c.lineWidth * 4);
                c.beginPath(); c.moveTo(d.x0, d.y0); c.lineTo(d.x1, d.y1); c.stroke();
                c.beginPath(); c.moveTo(d.x1, d.y1);
                c.lineTo(d.x1 - head * Math.cos(ang - Math.PI / 6), d.y1 - head * Math.sin(ang - Math.PI / 6));
                c.lineTo(d.x1 - head * Math.cos(ang + Math.PI / 6), d.y1 - head * Math.sin(ang + Math.PI / 6));
                c.closePath(); c.fill(); break;
            }
            case 'blur': {
                if (preview) { c.save(); c.setLineDash([8, 6]); c.lineWidth = 2; c.strokeStyle = '#fff'; c.strokeRect(x, y, w, h); c.restore(); break; }
                const px = Math.max(6, Math.round(Math.min(w, h) / 10));
                const tmp = document.createElement('canvas');
                tmp.width = Math.max(1, Math.round(w / px)); tmp.height = Math.max(1, Math.round(h / px));
                const tc = tmp.getContext('2d');
                tc.imageSmoothingEnabled = true;
                tc.drawImage(this._base, x, y, w, h, 0, 0, tmp.width, tmp.height);
                c.save(); c.imageSmoothingEnabled = false; c.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h); c.restore();
                break;
            }
            case 'crop': {
                c.save(); c.fillStyle = 'rgba(0,0,0,0.5)';
                c.fillRect(0, 0, this.cv.width, y); c.fillRect(0, y + h, this.cv.width, this.cv.height - y - h);
                c.fillRect(0, y, x, h); c.fillRect(x + w, y, this.cv.width - x - w, h);
                c.strokeStyle = '#00D4FF'; c.lineWidth = 2; c.setLineDash([8, 5]); c.strokeRect(x, y, w, h); c.restore();
                break;
            }
        }
    },
    _applyCrop: function(d) {
        const x = Math.round(Math.min(d.x0, d.x1)), y = Math.round(Math.min(d.y0, d.y1));
        const w = Math.max(1, Math.round(Math.abs(d.x1 - d.x0))), h = Math.max(1, Math.round(Math.abs(d.y1 - d.y0)));
        const base = this._base;
        this.cv.width = w; this.cv.height = h;
        this.ctx = this.cv.getContext('2d');
        this.ctx.drawImage(base, x, y, w, h, 0, 0, w, h);
        this._hint();
    },
    _textAt: function(e, p) {
        const old = document.getElementById('ss-text'); if (old) old.remove();
        const r = this.cv.getBoundingClientRect();
        const inp = document.createElement('input');
        inp.id = 'ss-text'; inp.type = 'text';
        inp.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY - 14}px;z-index:100002;background:rgba(0,0,0,.6);color:${this.color};border:1px dashed #fff;padding:2px 6px;font:${Math.max(14, this.size * 4)}px sans-serif;outline:none;min-width:120px`;
        document.body.appendChild(inp);
        setTimeout(() => inp.focus(), 0);
        let done = false;
        const commit = () => {
            if (done) return; done = true;
            const v = inp.value.trim(); if (inp.parentNode) inp.remove();
            if (!v || !this.cv) return;
            this._pushUndo();
            const scale = this.cv.width / r.width, fs = Math.max(14, this.size * 4) * scale;
            this.ctx.font = `600 ${fs}px sans-serif`; this.ctx.fillStyle = this.color; this.ctx.textBaseline = 'middle';
            this.ctx.lineWidth = fs / 8; this.ctx.strokeStyle = 'rgba(0,0,0,.65)'; this.ctx.lineJoin = 'round';
            this.ctx.strokeText(v, p.x, p.y); this.ctx.fillText(v, p.x, p.y);
        };
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); commit(); } if (ev.key === 'Escape') { ev.stopPropagation(); done = true; if (inp.parentNode) inp.remove(); } });
        inp.addEventListener('blur', () => { commit(); });
    },

    _blob: function() { return new Promise(res => this.cv.toBlob(res, 'image/png')); },
    _validDir: function(p) { try { let n = VirtualFS.root; for (const seg of p) { n = n && n.children && n.children[seg]; } return !!n && n.type === 'folder'; } catch (e) { return false; } },
    _saveToVfs: function() {
        const dataUrl = this.cv.toDataURL('image/png');
        const name = this.name || ((typeof MediaKind !== 'undefined') ? MediaKind.friendlyName('Ekran Görüntüsü', 'png') : ('ekran_goruntusu_' + Date.now() + '.png'));
        const saved = VirtualFS.currentPath.slice();
        let user = 'Berke';
        try { if (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) user = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
        const tryPaths = [['Kullanıcılar', VirtualFS.homeName(), 'Resimler'], ['Kullanıcılar', user, 'Resimler'], ['Kullanıcılar', 'Berke', 'Resimler']];
        let ok = false, where = null;
        for (const p of tryPaths) {
            if (!this._validDir(p)) continue;
            VirtualFS.currentPath = p;
            ok = VirtualFS.createFile(name, dataUrl);
            if (ok) { where = p; break; }
        }
        VirtualFS.currentPath = saved;
        return ok ? { name, path: where, dataUrl } : null;
    },
    action: async function(a) {
        if (!this.cv) return;
        if (a === 'close') return this.closeEditor();
        if (a === 'undo') return this.undo();
        if (a === 'ocr') {
            if (typeof OCRService === 'undefined') { LiteUI.notify('📸', t('ocr.unavailable', 'OCR modülü yüklenemedi.'), '⚠️', true); return; }
            const snap = document.createElement('canvas');
            snap.width = this.cv.width; snap.height = this.cv.height;
            snap.getContext('2d').drawImage(this.cv, 0, 0);
            return OCRService.show(snap, { name: this.name || 'Ekran Görüntüsü' });
        }
        if (a === 'copy') {
            try { const b = await this._blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); LiteUI.notify('📸', tl('l.snipping_tool.copied_to_clipboard'), '📋', true); }
            catch (e) { LiteUI.notify('📸', tl('l.snipping_tool.could_not_copy_browser_permission_ne'), '⚠️', true); }
        } else if (a === 'save') {
            const r = this._saveToVfs();
            if (r) { LiteUI.notify(t('snip.saved_title', '✂️ Ekran Görüntüsü'), tl('l.snipping_tool.saved_to_pictures_name', { name: r.name }), '💾', true); this.name = r.name; }
            else LiteUI.notify('📸', tl('l.snipping_tool.could_not_save_no_pictures_folder_or'), '⚠️');
        } else if (a === 'download') {
            const b = await this._blob(); const url = URL.createObjectURL(b);
            const l = document.createElement('a'); l.href = url; l.download = this.name || 'screenshot.png'; document.body.appendChild(l); l.click(); l.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        } else if (a === 'share') {
            const b = await this._blob();
            const file = new File([b], this.name || 'screenshot.png', { type: 'image/png' });
            const choices = [];
            if (typeof AirDrop !== 'undefined') choices.push('drop');
            if (navigator.canShare && navigator.canShare({ files: [file] })) choices.push('web');
            if (!choices.length) { LiteUI.notify('📸', tl('l.snipping_tool.no_share_options_available'), '⚠️', true); return; }
            if (choices.includes('web') && !choices.includes('drop')) { navigator.share({ files: [file] }).catch(() => {}); return; }
            const r = this._saveToVfs();
            if (!r) { LiteUI.notify('📸', tl('l.snipping_tool.could_not_save_first'), '⚠️'); return; }
            AirDrop.open();
            setTimeout(() => { try { AirDrop.sendVfsItem(r.path, r.name); } catch (e) { console.warn(e); } }, 250);
        }
    }
};
window.ScreenshotStudio = ScreenshotStudio;

async function takeScreenshot() { ScreenshotStudio.openLauncher(); }
