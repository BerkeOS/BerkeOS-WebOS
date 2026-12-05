(function () {
    'use strict';
    const lang = () => { try { return (typeof getCurrentLang === 'function' && getCurrentLang()) || 'tr'; } catch (e) { return 'tr'; } };
    const T = (tr, en) => { const l = lang(); if (l === 'tr') return tr; if (l === 'en') return en; return (window.WowT ? window.WowT(tr, en) : en); };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const store = {
        get: (k, d) => { try { const v = LiteStore.get('lite7_' + k, d); return v == null ? d : v; } catch (e) { return d; } },
        set: (k, v) => { try { LiteStore.set('lite7_' + k, v); } catch (e) { } }
    };
    const notify = (icon, msg) => { try { if (typeof LiteUI !== 'undefined' && LiteUI.notify) LiteUI.notify(icon, msg, icon, true); else if (typeof showNotification === 'function') showNotification(icon, msg, icon, true); } catch (e) { } };
    const lc = (s) => String(s || '').toLocaleLowerCase('tr');

    const L7 = window.Lite7 = {
        get: store.get, set: store.set, T, esc,

        modal: function (title, html, buttons) {
            const ov = document.createElement('div');
            ov.className = 'lite-modal-ov';
            ov.innerHTML = `<div class="lite-modal" role="dialog" aria-modal="true" style="min-width:min(380px,92vw);max-width:min(520px,94vw)">
                <div class="lite-modal-title">${title}</div><div class="l7-body">${html}</div>
                <div class="lite-modal-btns">${(buttons || []).map((b, i) => `<button class="lite-btn${b.primary ? ' primary' : ''}" data-b="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
            document.body.appendChild(ov);
            const close = () => ov.remove();
            ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
            ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
            ov.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { const b = buttons[+el.dataset.b]; if (!b.keep) close(); if (b.fn) b.fn(ov); });
            const f = ov.querySelector('.lite-btn.primary, .lite-btn'); if (f) f.focus();
            return { ov, close };
        },

        EXT: {
            image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'],
            pdf: ['pdf'], doc: ['doc', 'docx', 'txt', 'md', 'odt', 'rtf'], sheet: ['xls', 'xlsx', 'csv'],
            slide: ['ppt', 'pptx'], video: ['mp4', 'webm', 'mkv', 'mov', 'avi'], audio: ['mp3', 'wav', 'ogg', 'flac', 'm4a'],
            archive: ['zip', 'rar', '7z', 'tar', 'gz'], code: ['js', 'ts', 'html', 'css', 'py', 'json', 'java', 'c', 'cpp']
        },
        CATS: [['Resimler', 'image'], ['Belgeler', 'pdf'], ['Belgeler', 'doc'], ['Belgeler', 'slide'], ['Tablolar', 'sheet'], ['Videolar', 'video'], ['Müzik', 'audio'], ['Arşivler', 'archive'], ['Kodlar', 'code']],
        catOf: function (name) {
            const ext = String(name).includes('.') ? name.split('.').pop().toLowerCase() : '';
            for (const [folder, k] of this.CATS) if (this.EXT[k].includes(ext)) return folder;
            return 'Diğer';
        },
        home: function () { return ['Kullanıcılar', (VirtualFS.homeName && VirtualFS.homeName()) || '']; },
        node: function (path) { let n = VirtualFS.root; for (const s of path) { n = n && n.children && n.children[s]; } return n; },
        walk: function (path, out, depth) {
            out = out || []; depth = depth || 0;
            const n = this.node(path); if (!n || n.type !== 'folder' || depth > 6 || out.length > 4000) return out;
            Object.keys(n.children || {}).forEach(k => {
                const c = n.children[k];
                if (c.type === 'folder') { if (k !== 'Çöp Kutusu') this.walk(path.concat(k), out, depth + 1); }
                else out.push({ dirPath: path, name: k, node: c, time: Date.parse(c.modified || c.created || '') || 0 });
            });
            return out;
        },
        findFolder: function (word) {
            const home = this.home(), hn = this.node(home); if (!hn) return null;
            const w = lc(word).slice(0, 6);
            const hit = Object.keys(hn.children || {}).find(k => hn.children[k].type === 'folder' && lc(k).startsWith(w));
            return hit ? home.concat(hit) : null;
        },
        openFile: function (dirPath, name) {
            const prev = VirtualFS.currentPath.slice();
            VirtualFS.currentPath = dirPath.slice();
            try { if (typeof explorerOpenFile === 'function') explorerOpenFile(name); } catch (e) { console.warn(e); }
            setTimeout(() => { try { VirtualFS.currentPath = prev; } catch (e) { } }, 700);
        },
        refreshExplorer: function () { try { if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer(); } catch (e) { } },
        ai: async function (prompt) {
            if (typeof Lite6 === 'undefined' || !Lite6.ai) throw new Error('no-ai');
            return await Lite6.ai(prompt);
        },
        json: function (text, open, close) {
            const a = String(text || '').indexOf(open), b = String(text || '').lastIndexOf(close);
            if (a < 0 || b <= a) return null;
            try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
        },

        OPEN_RX: /(\baç\b|\bac\b|aç$|\bbul\b|\bgöster\b|\bopen\b|\bfind\b|\bshow\b)/i,
        ORG_RX: /(düzenle|toparla|sırala|organize|tidy|temizle)/i,
        looksAgentic: function (q) {
            q = String(q || '').trim();
            if (q.length < 6 || /^[>?]/.test(q) || /^(ai|in|tag)\s*:/i.test(q)) return false;
            return this.OPEN_RX.test(q) || this.ORG_RX.test(q);
        },
        parseDate: function (ql) {
            const d0 = new Date(); d0.setHours(0, 0, 0, 0); const day = 864e5, t0 = d0.getTime();
            if (/dünkü|dün\b|yesterday/.test(ql)) return [t0 - day, t0];
            if (/bugünkü|bugün|today/.test(ql)) return [t0, t0 + day];
            if (/geçen hafta|last week/.test(ql)) return [t0 - 7 * day, t0 + day];
            if (/bu hafta|this week/.test(ql)) return [t0 - 6 * day, t0 + day];
            return null;
        },
        parseTypes: function (ql) {
            const m = [];
            const has = (re, k) => { if (re.test(ql)) m.push(...this.EXT[k]); };
            has(/pdf/, 'pdf'); has(/resim|fotoğraf|foto\b|görsel|image|photo/, 'image'); has(/belge|doküman|document|word/, 'doc');
            has(/tablo|excel|sheet|csv/, 'sheet'); has(/sunum|slayt|presentation|slide/, 'slide'); has(/video/, 'video');
            has(/müzik|şarkı|ses\b|music|audio/, 'audio'); has(/arşiv|zip/, 'archive');
            return m;
        },
        screenContext: function () {
            const wins = Array.from(document.querySelectorAll('.window')).map(w => (w.querySelector('.window-title') || {}).textContent || w.dataset.app).filter(Boolean).map(s => s.trim()).slice(0, 12);
            let sel = []; try { sel = Array.from(ExplorerSelection.names || []).slice(0, 10); } catch (e) { }
            let cwd = ''; try { cwd = VirtualFS.currentPath.join('/'); } catch (e) { }
            return { wins, sel, cwd };
        },
        agent: function (q) {
            const ql = lc(q);
            if (this.ORG_RX.test(ql)) {
                const fw = (ql.match(/indirilen|download|masaüst|belge|resim|video|müzik/) || [])[0];
                const path = fw ? this.findFolder(fw.startsWith('download') ? 'indiril' : fw) : null;
                if (path) return this.organize(path);
            }
            if (this.OPEN_RX.test(ql)) {
                const exts = this.parseTypes(ql), range = this.parseDate(ql);
                if (exts.length || range) {
                    let files = this.walk(this.home());
                    if (exts.length) files = files.filter(f => exts.includes(f.name.split('.').pop().toLowerCase()));
                    if (range) files = files.filter(f => f.time >= range[0] && f.time < range[1]);
                    files.sort((a, b) => b.time - a.time);
                    if (files.length === 1) { notify('🤖', files[0].name); return this.openFile(files[0].dirPath, files[0].name); }
                    if (files.length > 1) return this.pick(files.slice(0, 8), q);
                    notify('🤖', T('Eşleşen dosya bulunamadı; BerkeAI\'ya soruyorum.', 'No matching file; asking BerkeAI.'));
                }
            }
            const c = this.screenContext();
            const ctx = `\n\n[${T('Bağlam', 'Context')}] ${T('Açık pencereler', 'Open windows')}: ${c.wins.join(', ') || '-'}; ${T('Gezgin yolu', 'Explorer path')}: ${c.cwd || '-'}; ${T('Seçili dosyalar', 'Selected files')}: ${c.sel.join(', ') || '-'}`;
            try { if (typeof LiteUI !== 'undefined' && LiteUI.askAI) LiteUI.askAI(q + ctx); } catch (e) { }
        },
        pick: function (files, q) {
            const list = files.map((f, i) => `<label style="display:flex;gap:8px;align-items:center;padding:6px 4px;font-size:13px;cursor:pointer"><input type="radio" name="l7pick" value="${i}" ${i ? '' : 'checked'}> <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span><span style="color:#999;font-size:11px">${esc(f.dirPath.slice(-1)[0])} · ${f.time ? new Date(f.time).toLocaleDateString() : ''}</span></label>`).join('');
            this.modal('🤖 ' + esc(q), list, [
                { label: T('Aç', 'Open'), primary: true, fn: (ov) => { const r = ov.querySelector('input:checked'); if (r) this.openFile(files[+r.value].dirPath, files[+r.value].name); } },
                { label: T('İptal', 'Cancel') }]);
        },
        organize: function (path) {
            const n = this.node(path); if (!n) return;
            const plan = {}; let count = 0;
            Object.keys(n.children || {}).forEach(k => { if (n.children[k].type === 'file') { const c = this.catOf(k); (plan[c] = plan[c] || []).push(k); count++; } });
            if (!count) return notify('🤖', T('Düzenlenecek dosya yok.', 'Nothing to organize.'));
            const rows = Object.keys(plan).map(c => `<div style="padding:3px 0;font-size:13px">📁 <b>${esc(c)}</b> ← ${plan[c].length} ${T('dosya', 'files')} <span style="color:#999">(${esc(plan[c].slice(0, 3).join(', '))}${plan[c].length > 3 ? '…' : ''})</span></div>`).join('');
            this.modal('🤖 ' + esc(path.slice(-1)[0]) + ' — ' + T('düzenle', 'organize'), rows + `<div style="color:#999;font-size:11px;margin-top:8px">${T('Ctrl+Z ile geri alınabilir.', 'Can be undone with Ctrl+Z.')}</div>`, [
                {
                    label: T('Düzenle', 'Organize'), primary: true, fn: () => {
                        const prev = VirtualFS.currentPath.slice();
                        try {
                            VirtualFS.beginBatch();
                            VirtualFS.currentPath = path.slice();
                            Object.keys(plan).forEach(c => {
                                const cur = VirtualFS.getCurrentDir();
                                if (!cur.children[c]) VirtualFS.createFolder(c);
                                plan[c].forEach(f => { try { VirtualFS.moveItem(f, c + '/' + f); } catch (e) { console.warn(e); } });
                            });
                        } finally { try { VirtualFS.endBatch(); } catch (e) { } VirtualFS.currentPath = prev; }
                        try { VirtualFS.scheduleSave(); } catch (e) { }
                        this.refreshExplorer(); notify('🤖', T(count + ' dosya düzenlendi.', count + ' files organized.'));
                    }
                }, { label: T('İptal', 'Cancel') }]);
        },

        night: {
            cfg: function () { return Object.assign({ on: false, strength: 30, auto: false, from: '20:00', to: '07:00' }, store.get('night', {})); },
            active: function () {
                const c = this.cfg(); if (c.on) return true; if (!c.auto) return false;
                const m = (s) => { const p = String(s).split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
                const now = new Date(), cur = now.getHours() * 60 + now.getMinutes(), a = m(c.from), b = m(c.to);
                return a <= b ? (cur >= a && cur < b) : (cur >= a || cur < b);
            },
            apply: function () {
                let el = document.getElementById('l7-night');
                if (!this.active()) { if (el) el.remove(); return; }
                if (!el) { el = document.createElement('div'); el.id = 'l7-night'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483000;mix-blend-mode:multiply;transition:background .6s'; document.body.appendChild(el); }
                const s = Math.max(5, Math.min(70, +this.cfg().strength || 30)) / 100;
                el.style.background = `rgba(255,${Math.round(190 - 70 * s)},${Math.round(120 - 90 * s)},${(0.25 + s * 0.65).toFixed(2)})`;
            },
            set: function (patch) { store.set('night', Object.assign(this.cfg(), patch)); this.apply(); }
        },
        sticky: {
            MODS: { Control: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Meta: 'Win' },
            st: {}, on: false, badge: null,
            enable: function (v) {
                this.on = !!v; store.set('sticky', this.on);
                if (!this.on) { this.st = {}; this.paint(); }
                if (this.on && !this._bound) { this._bound = true; window.addEventListener('keydown', e => this.onKey(e), true); }
            },
            paint: function () {
                const act = Object.keys(this.st).filter(k => this.st[k]);
                if (!act.length) { if (this.badge) { this.badge.remove(); this.badge = null; } return; }
                if (!this.badge) { this.badge = document.createElement('div'); this.badge.style.cssText = 'position:fixed;left:14px;bottom:62px;z-index:2147483001;background:rgba(20,20,28,.92);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:6px 10px;font:600 12px system-ui;pointer-events:none'; document.body.appendChild(this.badge); }
                this.badge.textContent = '⌨ ' + act.map(k => this.MODS[k] + (this.st[k] === 'lock' ? ' 🔒' : '')).join(' + ');
            },
            onKey: function (e) {
                if (!this.on || e.__l7 || !e.isTrusted) return;
                if (this.MODS[e.key]) {
                    if (e.repeat) return;
                    const s = this.st[e.key]; this.st[e.key] = !s ? 'once' : (s === 'once' ? 'lock' : null);
                    this.paint(); return;
                }
                const act = Object.keys(this.st).filter(k => this.st[k]); if (!act.length) return;
                const flag = { Control: 'ctrlKey', Shift: 'shiftKey', Alt: 'altKey', Meta: 'metaKey' };
                const extra = act.filter(k => !e[flag[k]]);
                if (extra.length) {
                    const t = e.target, editable = t && (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName));
                    e.stopImmediatePropagation(); e.preventDefault();
                    if (editable && e.key.length === 1 && extra.length === 1 && extra[0] === 'Shift') { try { document.execCommand('insertText', false, e.key.toUpperCase()); } catch (er) { } }
                    else {
                        const init = { key: e.key, code: e.code, bubbles: true, cancelable: true, composed: true, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey };
                        extra.forEach(k => init[flag[k]] = true);
                        const ne = new KeyboardEvent('keydown', init); ne.__l7 = true; (t || document).dispatchEvent(ne);
                    }
                }
                act.forEach(k => { if (this.st[k] === 'once') this.st[k] = null; });
                this.paint();
            }
        },
        reader: {
            on: false, timer: 0,
            textOf: function (el) {
                if (!el || !el.closest) return '';
                const t = el.closest('button,a,[role],input,select,textarea,label,.window-title,[title],[aria-label],h1,h2,h3,li,td,th') || el;
                let s = t.getAttribute('aria-label') || t.getAttribute('title') || t.getAttribute('alt') || '';
                if (!s && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) s = (t.labels && t.labels[0] && t.labels[0].textContent) || t.placeholder || t.value || t.type || '';
                if (!s) s = (t.innerText || t.textContent || '').trim();
                return s.replace(/\s+/g, ' ').slice(0, 160);
            },
            say: function (s) {
                if (!s || !('speechSynthesis' in window)) return;
                try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = ({ tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' })[lang()] || 'tr-TR'; speechSynthesis.speak(u); } catch (e) { }
            },
            enable: function (v) {
                this.on = !!v; store.set('reader', this.on);
                if (!this.on) { try { speechSynthesis.cancel(); } catch (e) { } }
                if (this.on && !this._bound) {
                    this._bound = true;
                    document.addEventListener('focusin', e => { if (this.on) this.say(this.textOf(e.target)); });
                    document.addEventListener('mouseover', e => { if (!this.on) return; clearTimeout(this.timer); const t = e.target; this.timer = setTimeout(() => this.say(this.textOf(t)), 650); }, { passive: true });
                    document.addEventListener('mouseout', () => clearTimeout(this.timer), { passive: true });
                }
            }
        },

        bar: {
            el: null, raf: 0, frames: [], rec: null,
            toggle: function () { this.el ? this.close() : this.open(); },
            open: function () {
                if (this.el) return;
                const el = this.el = document.createElement('div');
                el.id = 'l7-gamebar';
                el.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483600;background:rgba(18,20,30,.94);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:14px;padding:10px 14px;min-width:320px;max-width:94vw;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui;backdrop-filter:blur(12px)';
                el.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><b style="flex:1">🎮 ${T('Oyun Çubuğu', 'Game Bar')}</b><button data-a="x" style="background:none;border:0;color:#aaa;cursor:pointer;font-size:15px">✕</button></div>
                    <div style="display:flex;gap:14px;font-variant-numeric:tabular-nums;margin-bottom:8px"><span>FPS <b id="l7-fps">–</b></span><span>${T('Kare yükü', 'Frame load')} <b id="l7-load">–</b></span><span>${T('Bellek', 'Memory')} <b id="l7-mem">–</b></span></div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="lite-btn" data-a="shot">📸 ${T('Ekran görüntüsü', 'Screenshot')}</button><button class="lite-btn" data-a="rec" id="l7-rec">⏺ ${T('Kaydı başlat', 'Start recording')}</button></div>
                    <div style="font-size:12px;color:#bbb" id="l7-ach"></div>`;
                document.body.appendChild(el);
                el.onclick = (e) => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'x') this.close(); else if (k === 'shot') this.shot(); else if (k === 'rec') this.recToggle(); };
                this.ach(); this.loop();
            },
            close: function () { cancelAnimationFrame(this.raf); this.raf = 0; if (this.rec) this.recToggle(); if (this.el) this.el.remove(); this.el = null; },
            loop: function () {
                let last = performance.now(), acc = 0, n = 0, worst = 0;
                const tick = (now) => {
                    if (!this.el) return;
                    const dt = now - last; last = now; acc += dt; n++; worst = Math.max(worst, dt);
                    if (acc >= 500) {
                        const fps = Math.round(n * 1000 / acc), avg = acc / n;
                        const f = document.getElementById('l7-fps'), l = document.getElementById('l7-load'), m = document.getElementById('l7-mem');
                        if (f) f.textContent = fps; if (l) l.textContent = Math.min(100, Math.round(avg / 16.7 * 50)) + '%';
                        if (m) m.textContent = (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '–');
                        acc = 0; n = 0; worst = 0;
                    }
                    this.raf = requestAnimationFrame(tick);
                };
                this.raf = requestAnimationFrame(tick);
            },
            ach: function () {
                const box = document.getElementById('l7-ach'); if (!box || typeof Achievements === 'undefined') return;
                const got = Achievements.all(), ids = Object.keys(Achievements.DEFS);
                const done = ids.filter(i => got[i]).sort((a, b) => String(got[b].at).localeCompare(String(got[a].at))).slice(0, 4);
                box.innerHTML = `🏆 ${esc(Achievements.summary())} ${T('başarım', 'achievements')}` + (done.length ? ' · ' + done.map(i => esc(Achievements.DEFS[i].icon + ' ' + Achievements.name(i))).join(' · ') : '');
            },
            _save: function (name, blob, folder) {
                const fr = new FileReader();
                fr.onload = () => { const nm = Lite6 && Lite6.vfsWrite ? Lite6.vfsWrite(folder, name, fr.result) : null; notify(nm ? '✅' : '⚠️', nm ? (folder + '/' + nm) : T('Kaydedilemedi', 'Could not save')); };
                fr.readAsDataURL(blob);
            },
            stamp: () => new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19),
            shot: async function () {
                try {
                    const s = await navigator.mediaDevices.getDisplayMedia({ video: true, preferCurrentTab: true });
                    const v = document.createElement('video'); v.srcObject = s; v.muted = true; await v.play();
                    await new Promise(r => setTimeout(r, 250));
                    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
                    s.getTracks().forEach(t => t.stop());
                    c.toBlob(b => b && this._save('Oyun-' + this.stamp() + '.png', b, 'Resimler'), 'image/png');
                } catch (e) { notify('⚠️', T('Ekran yakalama izni verilmedi.', 'Screen capture was not allowed.')); }
            },
            recToggle: async function () {
                const btn = document.getElementById('l7-rec');
                if (this.rec) { try { this.rec.stop(); } catch (e) { } this.rec = null; if (btn) btn.textContent = '⏺ ' + T('Kaydı başlat', 'Start recording'); return; }
                try {
                    const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true, preferCurrentTab: true });
                    const mr = new MediaRecorder(s), chunks = []; let size = 0;
                    mr.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); size += e.data.size; if (size > 60 * 1048576) { try { mr.stop(); } catch (er) { } } } };
                    mr.onstop = () => { s.getTracks().forEach(t => t.stop()); const b = new Blob(chunks, { type: 'video/webm' }); this.rec = null; const bt = document.getElementById('l7-rec'); if (bt) bt.textContent = '⏺ ' + T('Kaydı başlat', 'Start recording'); this._save('Oyun-' + this.stamp() + '.webm', b, 'Videolar'); };
                    s.getVideoTracks()[0].addEventListener('ended', () => { try { mr.stop(); } catch (e) { } });
                    mr.start(1000); this.rec = mr; if (btn) btn.textContent = '⏹ ' + T('Kaydı durdur (60 MB sınır)', 'Stop (60 MB limit)');
                } catch (e) { notify('⚠️', T('Kayıt başlatılamadı.', 'Could not start recording.')); }
            }
        },

        quicknote: {
            toggle: function () { const e = document.getElementById('l7-qn'); if (e) { this.close(); } else this.open(); },
            open: function () {
                if (document.getElementById('l7-qn')) return;
                const el = document.createElement('div'); el.id = 'l7-qn';
                el.style.cssText = 'position:fixed;right:18px;bottom:64px;width:270px;z-index:2147483600;background:#FFF59D;color:#222;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:8px;font:13px system-ui';
                el.innerHTML = `<textarea style="width:100%;height:130px;border:0;background:transparent;resize:none;outline:none;font:14px 'Segoe Print','Bradley Hand',cursive;color:#222" placeholder="${esc(T('Hızlı not… (Ctrl+Enter kaydeder)', 'Quick note… (Ctrl+Enter saves)'))}">${esc(store.get('qn_draft', ''))}</textarea>
                    <div style="display:flex;gap:6px;justify-content:flex-end"><button data-a="open" style="border:0;background:rgba(0,0,0,.1);border-radius:6px;padding:4px 8px;cursor:pointer">${T('Notlar', 'Notes')}</button><button data-a="save" style="border:0;background:#222;color:#fff;border-radius:6px;padding:4px 10px;cursor:pointer">${T('Kaydet', 'Save')}</button></div>`;
                document.body.appendChild(el);
                const ta = el.querySelector('textarea'); ta.focus();
                ta.oninput = () => store.set('qn_draft', ta.value);
                ta.onkeydown = (e) => { if (e.key === 'Escape') { this.close(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { this.save(); } e.stopPropagation(); };
                el.onclick = (e) => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'save') this.save(); else { this.save(true); try { openApp('stickynotes'); } catch (er) { } } };
            },
            close: function () { const e = document.getElementById('l7-qn'); if (e) e.remove(); },
            save: async function (silent) {
                const e = document.getElementById('l7-qn'); const ta = e && e.querySelector('textarea'); const text = ta ? ta.value.trim() : '';
                if (!text) { this.close(); return; }
                try {
                    if (typeof StickyNotes === 'undefined' && typeof LazyLoader !== 'undefined') await LazyLoader.loadScript('js/apps/sticky-notes.js');
                    if (typeof StickyNotes === 'undefined') throw new Error('no-sticky');
                    const notes = StickyNotes.load();
                    notes.unshift(StickyNotes._norm({ text, color: StickyNotes.colors[0] }));
                    StickyNotes.save(notes);
                    store.set('qn_draft', '');
                    try { document.dispatchEvent(new CustomEvent('sticky-notes-changed', { detail: { source: 'quicknote' } })); } catch (er) { }
                    if (document.querySelector('.window[data-app="stickynotes"]') && typeof renderStickyNotes === 'function') renderStickyNotes();
                    if (!silent) notify('📝', T('Not Yapışkan Notlar\'a eklendi.', 'Note added to Sticky Notes.'));
                } catch (er) { console.warn(er); notify('', T('Yapışkan Notlar yüklenemedi; taslak saklandı.', 'Sticky Notes unavailable; draft kept.')); return; }
                this.close();
            }
        },

        localNames: function (name, d) {
            const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
            const date = new Date().toISOString().slice(0, 10);
            const words = (s) => String(s || '').replace(/^#+\s*/gm, '').split(/\n/).map(x => x.trim()).filter(Boolean)[0] || '';
            const slug = (s) => s.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
            const first = d && d.text ? slug(words(d.text)) : '';
            const out = [];
            if (first) out.push(first + ext, first + ' ' + date + ext);
            const base = slug(name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')); if (base) out.push(base + ' ' + date + ext);
            return Array.from(new Set(out)).slice(0, 5);
        },
        suggestName: async function (filename) {
            const dirPath = VirtualFS.currentPath.slice();
            const d = (typeof LiteFiles !== 'undefined' && LiteFiles._readNode) ? LiteFiles._readNode(dirPath, filename) : null;
            const ext = filename.includes('.') ? '.' + filename.split('.').pop() : '';
            const m = this.modal('✨ ' + esc(T('Ad öner', 'Suggest a name')), `<div style="color:#999;font-size:13px">${esc(T('Öneriler hazırlanıyor…', 'Preparing suggestions…'))}</div>`, [{ label: T('İptal', 'Cancel') }]);
            let names = [];
            try {
                const body = d && d.text ? '\n\n```\n' + d.text.slice(0, 2500) + '\n```' : '';
                const r = await this.ai(`${T('"' + filename + '" dosyası için içeriğine bakarak 5 kısa, anlamlı dosya adı öner. Uzantı "' + ext + '" kalsın. Yalnızca JSON dizi döndür: ["ad1","ad2",...].', 'Suggest 5 short meaningful file names for "' + filename + '" based on its content. Keep the extension "' + ext + '". Return only a JSON array: ["n1","n2",...].')}${body}`);
                const arr = this.json(r, '[', ']'); if (Array.isArray(arr)) names = arr.map(String);
            } catch (e) { }
            names = names.map(s => s.replace(/[\\/:*?"<>|]/g, '').trim()).filter(Boolean).map(s => (ext && !s.toLowerCase().endsWith(ext.toLowerCase()) ? s + ext : s));
            if (!names.length) names = this.localNames(filename, d);
            if (!m.ov.isConnected) return;
            const b = m.ov.querySelector('.l7-body');
            b.innerHTML = names.map((n, i) => `<label style="display:flex;gap:8px;align-items:center;padding:5px 2px;font-size:13px;cursor:pointer"><input type="radio" name="l7nm" value="${esc(n)}" ${i ? '' : 'checked'}> ${esc(n)}</label>`).join('') +
                `<input id="l7-custom" placeholder="${esc(T('Ya da kendin yaz…', 'Or type your own…'))}" style="width:100%;margin-top:8px;padding:6px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:7px;color:inherit">`;
            const btns = m.ov.querySelector('.lite-modal-btns');
            const ok = document.createElement('button'); ok.className = 'lite-btn primary'; ok.textContent = T('Yeniden adlandır', 'Rename');
            ok.onclick = () => {
                const custom = (m.ov.querySelector('#l7-custom').value || '').trim().replace(/[\\/:*?"<>|]/g, '');
                const sel = m.ov.querySelector('input[name="l7nm"]:checked');
                let nn = custom || (sel && sel.value); if (!nn || nn === filename) { m.close(); return; }
                const prev = VirtualFS.currentPath.slice();
                try {
                    VirtualFS.currentPath = dirPath; const dir = VirtualFS.getCurrentDir();
                    const dot = nn.lastIndexOf('.'), base = dot > 0 ? nn.slice(0, dot) : nn, ex = dot > 0 ? nn.slice(dot) : ''; let i = 2;
                    while (dir.children[nn]) nn = base + ' (' + (i++) + ')' + ex;
                    if (VirtualFS.moveItem(filename, nn) === false) notify('⚠️', T('Yeniden adlandırılamadı.', 'Rename failed.'));
                    else { try { VirtualFS.scheduleSave(); } catch (e) { } }
                } finally { VirtualFS.currentPath = prev; }
                m.close(); this.refreshExplorer();
            };
            btns.insertBefore(ok, btns.firstChild);
        },

        COLORS: ['#4f8cff', '#ff7a59', '#35c28a', '#c77dff', '#ffc233', '#ff5d8f', '#27c4d8'],
        tabsOrganize: async function () {
            if (typeof BrowserTabs === 'undefined' || BrowserTabs.tabs.length < 2) return notify('🗂️', T('Düzenlenecek yeterli sekme yok.', 'Not enough tabs.'));
            const tabs = BrowserTabs.tabs, host = (u) => { try { return new URL(u).hostname.replace('www.', ''); } catch (e) { return u; } };
            notify('🗂️', T('Sekmeler düzenleniyor…', 'Organizing tabs…'));
            let groups = null;
            try {
                const lines = tabs.map(t => `${t.id}|${t.title}|${host(t.url)}`).join('\n');
                const r = await this.ai(T('Aşağıdaki tarayıcı sekmelerini konuya göre en fazla 5 gruba ayır. Yalnızca JSON döndür: {"groups":[{"name":"kısa ad","ids":[1,2]}]}\n', 'Group these browser tabs by topic into at most 5 groups. Return only JSON: {"groups":[{"name":"short name","ids":[1,2]}]}\n') + lines);
                const j = this.json(r, '{', '}'); if (j && Array.isArray(j.groups)) groups = j.groups;
            } catch (e) { }
            if (!groups) { const by = {}; tabs.forEach(t => { const h = t.url === 'about:home' ? T('Yeni', 'New') : host(t.url).split('.').slice(-2, -1)[0] || host(t.url); (by[h] = by[h] || []).push(t.id); }); groups = Object.keys(by).map(n => ({ name: n, ids: by[n] })); }
            const order = []; let ci = 0;
            groups.forEach(g => {
                const ids = (g.ids || []).map(Number), col = this.COLORS[ci++ % this.COLORS.length];
                tabs.forEach(t => { if (ids.includes(t.id) && !t._g) { t.group = { name: String(g.name || '').slice(0, 24), color: col }; t._g = 1; order.push(t); } });
            });
            tabs.forEach(t => { delete t._g; if (!order.includes(t)) order.push(t); });
            BrowserTabs.tabs.splice(0, tabs.length, ...order);
            try { renderBrowserUI(); } catch (e) { }
        },

        clip: {
            on: () => !!store.get('clip', false),
            conn: () => (typeof AirDrop !== 'undefined' && AirDrop.conn && AirDrop.conn.state === 'open') ? AirDrop : null,
            _remote: false,
            install: function () {
                if (typeof ClipboardHistory !== 'undefined' && !ClipboardHistory._l7) {
                    const orig = ClipboardHistory.add.bind(ClipboardHistory);
                    ClipboardHistory.add = (text) => {
                        const r = orig(text);
                        try { const ad = this.conn(); if (this.on() && !this._remote && ad && typeof text === 'string' && text.trim()) ad._send({ t: 'clip', text: text.slice(0, 20000) }); } catch (e) { }
                        return r;
                    };
                    ClipboardHistory._l7 = true;
                }
                if (typeof AirDrop !== 'undefined' && !AirDrop._l7clip) {
                    const om = AirDrop._onMessage.bind(AirDrop);
                    AirDrop._onMessage = (c, data) => {
                        if (typeof data === 'string' && data.indexOf('"t":"clip"') > -1) {
                            try {
                                const m = JSON.parse(data);
                                if (m && m.t === 'clip') {
                                    if (!this.on() || typeof m.text !== 'string') return;
                                    this._remote = true; try { ClipboardHistory.add(m.text.slice(0, 20000)); } finally { this._remote = false; }
                                    try { navigator.clipboard.writeText(m.text).catch(() => { }); } catch (e) { }
                                    notify('📋', (c.peer && c.peer.name ? c.peer.name + ': ' : '') + m.text.slice(0, 60));
                                    return;
                                }
                            } catch (e) { }
                        }
                        return om(c, data);
                    };
                    AirDrop._l7clip = true;
                }
            }
        },

        hook: function () {
            try {
                if (typeof HotCorners !== 'undefined' && !HotCorners._l7) {
                    HotCorners._l7 = true;
                    HotCorners.ACTIONS.push(['quicknote', () => T('Hızlı Not', 'Quick Note')], ['gamebar', () => T('Oyun Çubuğu', 'Game Bar')]);
                    const run = HotCorners.run.bind(HotCorners);
                    HotCorners.run = (a) => { if (a === 'quicknote') return L7.quicknote.toggle(); if (a === 'gamebar') return L7.bar.toggle(); return run(a); };
                }
            } catch (e) { }
            try {
                if (typeof CommandPalette !== 'undefined' && !CommandPalette._l7) {
                    CommandPalette._l7 = true;
                    const ob = CommandPalette.build.bind(CommandPalette);
                    CommandPalette.build = function (raw) {
                        const out = ob(raw);
                        try { if (store.get('agent', true) && L7.looksAgentic(raw)) out.unshift({ id: 'l7:agent', group: 'ai', icon: '🤖', title: T('BerkeAI ajanı: ', 'BerkeAI agent: ') + String(raw).trim(), sub: T('Dosya ve ekran bağlamıyla yapar', 'Uses file and screen context'), run: () => L7.agent(String(raw).trim()) }); } catch (e) { }
                        return out;
                    };
                    const oc = CommandPalette.commands.bind(CommandPalette);
                    CommandPalette.commands = function () {
                        const c = oc(), add = (id, icon, title, keys, run) => c.push({ id: 'cmd:l7_' + id, group: 'commands', icon, title, keys: keys + ' ' + title, run, sub: T('Komut', 'Command') });
                        add('qn', '📝', T('Hızlı Not', 'Quick Note'), 'not note hızlı quick', () => L7.quicknote.toggle());
                        add('bar', '🎮', T('Oyun Çubuğu', 'Game Bar'), 'oyun game bar fps kayıt', () => L7.bar.toggle());
                        add('night', '🌙', T('Gece Işığı aç/kapat', 'Toggle Night Light'), 'gece ışığı night light mavi ışık', () => L7.night.set({ on: !L7.night.cfg().on }));
                        add('tabs', '🗂️', T('Tarayıcı sekmelerini düzenle', 'Organize browser tabs'), 'sekme tab düzenle grup', () => L7.tabsOrganize());
                        return c;
                    };
                }
            } catch (e) { }
            try {
                if (typeof LiteFiles !== 'undefined' && !LiteFiles._l7) {
                    LiteFiles._l7 = true;
                    const oc = LiteFiles.contextItems.bind(LiteFiles), oa = LiteFiles.act.bind(LiteFiles);
                    LiteFiles.contextItems = function (filename, type) {
                        const base = oc(filename, type);
                        if (type === 'folder') return base;
                        const enc = encodeURIComponent(filename);
                        return base + `<div class="item" onclick="LiteFiles.act('l7name', decodeURIComponent('${enc}'), event)"><span class="icon" data-icon="brain"></span> ✨ ${esc(T('Ad öner', 'Suggest a name'))}</div>`;
                    };
                    LiteFiles.act = function (a, f, ev) { if (a === 'l7name') { this._menuClose(); return L7.suggestName(f); } return oa(a, f, ev); };
                }
            } catch (e) { }
            try {
                if (typeof window.browserTabBarHtml === 'function' && !window.browserTabBarHtml._l7) {
                    const ob = window.browserTabBarHtml;
                    window.browserTabBarHtml = function () {
                        let h = ob.apply(this, arguments);
                        try {
                            h = h.replace(/(<div class="bw-tab [^"]*")([^>]*?)(onclick="BrowserTabs\.switchTo\((\d+)\)")/g, (m, a, b, c, id) => {
                                const t = BrowserTabs.tabs.find(x => String(x.id) === id);
                                return t && t.group ? `${a}${b}style="border-top:3px solid ${t.group.color}" data-l7g="${esc(t.group.name)}" ${c}` : m;
                            });
                            h = h.replace('<button class="bw-new"', `<button class="bw-new" onclick="Lite7.tabsOrganize()" title="${esc(T('Sekmeleri düzenle', 'Organize tabs'))}" aria-label="${esc(T('Sekmeleri düzenle', 'Organize tabs'))}" style="margin-right:2px">🗂️</button><button class="bw-new"`);
                        } catch (e) { }
                        return h;
                    };
                    window.browserTabBarHtml._l7 = true;
                    try { if (document.querySelector('.window[data-app="browser"]') && typeof renderBrowserUI === 'function') renderBrowserUI(); } catch (e) { }
                }
            } catch (e) { }
            try {
                if (typeof AccessApp !== 'undefined' && !AccessApp._l7) {
                    AccessApp._l7 = true; const o = AccessApp.render.bind(AccessApp);
                    AccessApp.render = function (body) { o(body); L7.accessCards(body); };
                    if (AccessApp.host && AccessApp.host.isConnected) AccessApp.render(AccessApp.host);
                }
                if (typeof ExtrasApp !== 'undefined' && !ExtrasApp._l7) {
                    ExtrasApp._l7 = true; const o = ExtrasApp.render.bind(ExtrasApp);
                    ExtrasApp.render = function (body) { o(body); L7.extrasCards(body); };
                    if (ExtrasApp.host && ExtrasApp.host.isConnected) ExtrasApp.render(ExtrasApp.host);
                }
            } catch (e) { }
            this.clip.install();
        },
        switchHtml: (k, on, label, desc) => `<label class="l4-card l4-row" style="cursor:pointer"><div class="l4-grow"><b>${label}</b><div class="l4-mut">${desc}</div></div><input type="checkbox" data-l7="${k}" ${on ? 'checked' : ''}></label>`,
        accessCards: function (body) {
            const n = this.night.cfg(), root = body.querySelector('.l4') || body;
            const d = document.createElement('div');
            d.innerHTML = `<h3 style="margin-top:14px">🌙 ${esc(T('Gece Işığı · Yapışkan Tuşlar · Ekran Okuyucu', 'Night Light · Sticky Keys · Screen Reader'))}</h3>` +
                this.switchHtml('night', n.on, '🌙 ' + esc(T('Gece Işığı', 'Night Light')), esc(T('Ekranı sıcak tona çevirir (mavi ışığı azaltır).', 'Warms the screen colors (less blue light).'))) +
                `<div class="l4-card l4-row"><span class="l4-grow">${esc(T('Yoğunluk', 'Strength'))}</span><input type="range" data-l7="nstr" min="5" max="70" value="${n.strength}"></div>` +
                `<div class="l4-card l4-row"><label class="l4-grow" style="cursor:pointer"><input type="checkbox" data-l7="nauto" ${n.auto ? 'checked' : ''}> ${esc(T('Otomatik', 'Schedule'))}</label><input type="time" data-l7="nfrom" value="${esc(n.from)}"> → <input type="time" data-l7="nto" value="${esc(n.to)}"></div>` +
                this.switchHtml('sticky', this.sticky.on, '⌨️ ' + esc(T('Yapışkan Tuşlar', 'Sticky Keys')), esc(T('Ctrl/Shift/Alt/Win\'e bir kez bas, sonraki tuşa uygulanır; iki kez basınca kilitlenir.', 'Tap Ctrl/Shift/Alt/Win once to apply it to the next key; twice to lock.'))) +
                this.switchHtml('reader', this.reader.on, '🗣️ ' + esc(T('Ekran Okuyucu', 'Screen Reader')), esc(T('Odaklanılan ya da üzerinde bekleyilen öğeyi sesli okur (tarayıcının ses motoru).', 'Reads the focused or hovered item aloud (browser speech engine).')));
            root.appendChild(d); this.bindCards(d);
        },
        extrasCards: function (body) {
            const root = body.querySelector('.l4') || body, d = document.createElement('div');
            d.innerHTML = `<h3 style="margin-top:14px">🧩 Lite 7</h3>` +
                this.switchHtml('agent', store.get('agent', true), '🤖 ' + esc(T('BerkeAI ajanı (komut paleti)', 'BerkeAI agent (command palette)')), esc(T('"dünkü PDF\'i aç", "indirilenleri düzenle" gibi cümleleri dosya ve ekran bağlamıyla yapar.', 'Handles phrases like "open yesterday\'s PDF" or "organize downloads".'))) +
                this.switchHtml('clip', store.get('clip', false), '📋 ' + esc(T('Cihazlar arası ortak pano', 'Shared clipboard')), esc(T('BerkeDrop bağlantısı açıkken kopyalanan metin bağlı cihaza da gider ve oradaki panoya eklenir. Her iki cihazda da açın.', 'While a BerkeDrop link is open, copied text also goes to the connected device. Turn on both sides.'))) +
                `<div class="l4-card l4-row"><div class="l4-grow"><b>🎮 ${esc(T('Oyun Çubuğu', 'Game Bar'))}</b><div class="l4-mut">Alt+G · ${esc(T('ya da sıcak köşe', 'or hot corner'))}</div></div><button data-l7="bar">${esc(T('Aç', 'Open'))}</button></div>` +
                `<div class="l4-card l4-row"><div class="l4-grow"><b>📝 ${esc(T('Hızlı Not', 'Quick Note'))}</b><div class="l4-mut">Alt+N · ${esc(T('ya da sıcak köşe (Sıcak Köşeler ayarından)', 'or hot corner (in Hot Corners settings)'))}</div></div><button data-l7="qn">${esc(T('Aç', 'Open'))}</button></div>`;
            root.appendChild(d); this.bindCards(d);
        },
        bindCards: function (d) {
            d.querySelectorAll('[data-l7]').forEach(el => {
                const k = el.dataset.l7, on = () => { };
                const h = () => {
                    const v = el.type === 'checkbox' ? el.checked : el.value;
                    if (k === 'night') this.night.set({ on: v }); else if (k === 'nstr') this.night.set({ strength: +v });
                    else if (k === 'nauto') this.night.set({ auto: v }); else if (k === 'nfrom') this.night.set({ from: v }); else if (k === 'nto') this.night.set({ to: v });
                    else if (k === 'sticky') this.sticky.enable(v); else if (k === 'reader') this.reader.enable(v);
                    else if (k === 'agent') store.set('agent', v); else if (k === 'clip') { store.set('clip', v); if (v) this.clip.install(); }
                    else if (k === 'bar') this.bar.toggle(); else if (k === 'qn') this.quicknote.toggle();
                };
                el.addEventListener(el.tagName === 'BUTTON' ? 'click' : (el.type === 'range' ? 'input' : 'change'), h);
            });
        },

        init: function () {
            if (this._inited) return; this._inited = true;
            this.hook();
            let tries = 0; const iv = setInterval(() => { this.hook(); if (++tries > 90) clearInterval(iv); }, 1500);
            this.night.apply(); setInterval(() => this.night.apply(), 60000);
            if (store.get('sticky', false)) this.sticky.enable(true);
            if (store.get('reader', false)) this.reader.enable(true);
            window.addEventListener('keydown', (e) => {
                if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                if (typeof e.getModifierState === 'function' && e.getModifierState('AltGraph')) return;
                const k = String(e.key).toLowerCase();
                const desktop = document.getElementById('desktop');
                if (!desktop || !desktop.classList.contains('active') || document.getElementById('lock-screen-overlay')) return;
                if (k === 'g' && store.get('gamebar', true)) { e.preventDefault(); this.bar.toggle(); }
                else if (k === 'n') { e.preventDefault(); this.quicknote.toggle(); }
            });
        }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => L7.init()); else L7.init();
})();
