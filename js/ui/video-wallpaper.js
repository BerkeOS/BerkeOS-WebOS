
        const VideoWallpaper = {
            DB_NAME: 'berkeos_videowp',
            STORE: 'files',
            MAX_BYTES: 200 * 1024 * 1024,
            TIMEOUT_MS: 12000,
            video: null,
            _objectUrl: null,
            _hidden: false,

            _key: function(n) { return wpKey('wallpaper_video_' + n); },
            getKind: function() { return localStorage.getItem(this._key('kind')) || ''; },
            isActive: function() { return !!this.video; },

            _db: function() {
                return new Promise((resolve, reject) => {
                    const req = indexedDB.open(this.DB_NAME, 1);
                    req.onupgradeneeded = () => req.result.createObjectStore(this.STORE);
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => reject(req.error);
                });
            },
            _put: async function(id, blob) {
                const db = await this._db();
                return new Promise((resolve, reject) => {
                    const tx = db.transaction(this.STORE, 'readwrite');
                    tx.objectStore(this.STORE).put(blob, id);
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => reject(tx.error);
                });
            },
            _get: async function(id) {
                const db = await this._db();
                return new Promise((resolve, reject) => {
                    const r = db.transaction(this.STORE).objectStore(this.STORE).get(id);
                    r.onsuccess = () => resolve(r.result || null);
                    r.onerror = () => reject(r.error);
                });
            },
            _del: async function(id) {
                try {
                    const db = await this._db();
                    db.transaction(this.STORE, 'readwrite').objectStore(this.STORE).delete(id);
                } catch (e) {}
            },

            _mount: function(src) {
                const bg = document.getElementById('bg-container');
                if (!bg) return false;
                this._unmount();
                const v = document.createElement('video');
                v.id = 'video-wallpaper';
                v.src = src;
                v.muted = true;
                v.loop = true;
                v.autoplay = true;
                v.playsInline = true;
                v.setAttribute('playsinline', '');
                v.setAttribute('aria-hidden', 'true');
                v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;';
                if (this._hidden) v.style.display = 'none';
                bg.insertBefore(v, bg.firstChild);
                const p = v.play();
                if (p && p.catch) p.catch(() => {});
                this.video = v;
                if (!this._visHooked) {
                    this._visHooked = true;
                    document.addEventListener('visibilitychange', () => {
                        if (!this.video) return;
                        if (document.hidden) this.video.pause();
                        else { const q = this.video.play(); if (q && q.catch) q.catch(() => {}); }
                    });
                }
                return true;
            },
            _unmount: function() {
                if (this.video) { try { this.video.pause(); } catch (e) {} this.video.remove(); this.video = null; }
                if (this._objectUrl) { URL.revokeObjectURL(this._objectUrl); this._objectUrl = null; }
            },

            _waitReady: function(v) {
                return new Promise((resolve, reject) => {
                    if (v.readyState >= 2) return resolve();
                    const to = setTimeout(() => reject(new Error(t('videowp.load_failed', 'Video yüklenemedi.'))), this.TIMEOUT_MS);
                    v.addEventListener('loadeddata', () => { clearTimeout(to); resolve(); }, { once: true });
                    v.addEventListener('error', () => { clearTimeout(to); reject(new Error(t('videowp.load_failed', 'Video yüklenemedi.'))); }, { once: true });
                });
            },

            _afterApply: function() {
                localStorage.removeItem(wpKey('wallpaper_url'));
                localStorage.removeItem(wpKey('wallpaper_solid'));
                if (typeof LiveWallpaper !== 'undefined' && (LiveWallpaper.mode === 'galaxy' || LiveWallpaper.mode === 'hexells')) LiveWallpaper.setMode('off');
                const bg = document.getElementById('bg-container');
                if (bg) { bg.style.backgroundImage = 'none'; }
            },

            applyFile: async function(file) {
                if (!file || !/^video\//i.test(file.type)) throw new Error(t('videowp.not_video', 'Lütfen bir video dosyası seç.'));
                if (file.size > this.MAX_BYTES) throw new Error(t('videowp.too_big', 'Video çok büyük (maks. 200 MB).'));
                await this._put('current', file);
                const url = URL.createObjectURL(file);
                this._mount(url);
                this._objectUrl = url;
                try { await this._waitReady(this.video); }
                catch (e) { this._unmount(); this._del('current'); throw e; }
                localStorage.setItem(this._key('kind'), 'file');
                localStorage.removeItem(this._key('src'));
                this._afterApply();
                return { title: file.name };
            },

            applyUrl: async function(url) {
                url = String(url || '').trim();
                if (!/^https:\/\/[^\s]+$/i.test(url)) throw new Error(t('videowp.bad_url', 'Geçerli bir https:// video adresi gir.'));
                this._mount(url);
                try { await this._waitReady(this.video); }
                catch (e) { this._unmount(); throw e; }
                localStorage.setItem(this._key('kind'), 'url');
                localStorage.setItem(this._key('src'), url);
                this._afterApply();
                return { title: url };
            },

            _fetchJson: async function(url) {
                const c = new AbortController();
                const timer = setTimeout(() => c.abort(), this.TIMEOUT_MS);
                try {
                    const res = await fetch(url, { signal: c.signal });
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return await res.json();
                } finally { clearTimeout(timer); }
            },

            applyNasa: async function(query) {
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('apod')) {
                    throw new Error(t('videowp.blocked', 'Güvenlik Duvarı bu isteği engelledi (Ayarlar → Güvenlik).'));
                }
                const q = String(query || '').trim() || 'earth from space';
                const search = await this._fetchJson('https://images-api.nasa.gov/search?media_type=video&q=' + encodeURIComponent(q));
                const items = (search.collection && search.collection.items) || [];
                if (!items.length) throw new Error(t('videowp.nasa_none', 'NASA\'da bu aramayla video bulunamadı.'));
                const pool = items.slice(0, 20).sort(() => Math.random() - 0.5).slice(0, 4);
                for (const it of pool) {
                    try {
                        const manifestUrl = it.href;
                        if (!manifestUrl) continue;
                        const files = await this._fetchJson(String(manifestUrl).replace(/^http:\/\//i, 'https://'));
                        const mp4s = (Array.isArray(files) ? files : []).map(u => String(u).replace(/^http:\/\//i, 'https://')).filter(u => /^https:\/\/.+\.mp4$/i.test(u));
                        const pick = mp4s.find(u => /~medium|~mobile/i.test(u)) || mp4s.find(u => !/~orig/i.test(u)) || mp4s[0];
                        if (!pick) continue;
                        const encoded = encodeURI(decodeURI(pick));
                        await this.applyUrl(encoded);
                        localStorage.setItem(this._key('kind'), 'nasa');
                        const meta = (it.data && it.data[0]) || {};
                        return { title: meta.title || q, nasaId: meta.nasa_id || '' };
                    } catch (e) {  }
                }
                throw new Error(t('videowp.nasa_none', 'NASA\'da bu aramayla video bulunamadı.'));
            },

            snapshot: function(w, h) {
                const v = this.video;
                if (!v) return null;
                try {
                    if (v.readyState >= 2 && v.videoWidth > 0) {
                        w = w || 320; h = h || 180;
                        const c = this._snapCanvas || (this._snapCanvas = document.createElement('canvas'));
                        c.width = w; c.height = h;
                        const ctx = c.getContext('2d');
                        const vr = v.videoWidth / v.videoHeight, cr = w / h;
                        let sw = v.videoWidth, sh = v.videoHeight, sx = 0, sy = 0;
                        if (vr > cr) { sw = sh * cr; sx = (v.videoWidth - sw) / 2; } else { sh = sw / cr; sy = (v.videoHeight - sh) / 2; }
                        ctx.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
                        this._lastSnap = c.toDataURL('image/jpeg', 0.7);
                    }
                } catch (e) {  }
                return this._lastSnap || null;
            },

            setHidden: function(h) {
                this._hidden = !!h;
                if (!this.video) return;
                this.video.style.display = h ? 'none' : '';
                if (h) this.video.pause(); else { const q = this.video.play(); if (q && q.catch) q.catch(() => {}); }
            },

            stop: function(keepFile) {
                this._unmount();
                localStorage.removeItem(this._key('kind'));
                localStorage.removeItem(this._key('src'));
                if (!keepFile) this._del('current');
            },

            restore: async function() {
                const kind = this.getKind();
                if (!kind) return;
                try {
                    if (kind === 'file') {
                        const blob = await this._get('current');
                        if (!blob) { localStorage.removeItem(this._key('kind')); return; }
                        const url = URL.createObjectURL(blob);
                        this._mount(url);
                        this._objectUrl = url;
                    } else {
                        const src = localStorage.getItem(this._key('src'));
                        if (src && /^https:/i.test(src)) this._mount(src);
                    }
                } catch (e) {  }
            },

            pickFile: function(onDone) {
                let input = document.getElementById('video-wallpaper-input');
                if (!input) {
                    input = document.createElement('input');
                    input.type = 'file';
                    input.id = 'video-wallpaper-input';
                    input.accept = 'video/mp4,video/webm,video/ogg,video/*';
                    input.style.display = 'none';
                    document.body.appendChild(input);
                }
                input.value = '';
                input.onchange = () => { const f = input.files && input.files[0]; if (f) onDone(f); };
                input.click();
            },

            _status: function(msg, ok) {
                const el = document.getElementById('video-wallpaper-status');
                if (!el) return;
                el.textContent = msg;
                el.style.color = ok === true ? '#00FF88' : (ok === false ? '#ff6b6b' : '#888');
            },
            uiPickFile: function() {
                this.pickFile(async (f) => {
                    this._status(t('videowp.loading', 'Yükleniyor…'));
                    try { const r = await this.applyFile(f); this._status('✅ ' + r.title, true); }
                    catch (e) { this._status('⚠️ ' + e.message, false); }
                });
            },
            uiApplyUrl: async function() {
                const el = document.getElementById('video-wallpaper-url');
                this._status(t('videowp.loading', 'Yükleniyor…'));
                try { const r = await this.applyUrl(el ? el.value : ''); this._status('✅ ' + r.title, true); }
                catch (e) { this._status('⚠️ ' + e.message, false); }
            },
            uiApplyNasa: async function() {
                const el = document.getElementById('video-wallpaper-nasa-q');
                this._status(t('videowp.searching', 'NASA\'da aranıyor…'));
                try { const r = await this.applyNasa(el ? el.value : ''); this._status('✅ ' + r.title, true); }
                catch (e) { this._status('⚠️ ' + e.message, false); }
            },
            uiStop: function() {
                this.stop();
                this._status(t('videowp.stopped', 'Video duvar kağıdı kapatıldı.'));
            },

            renderSettings: function() {
                const inp = 'padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);color:#fff;font-size:12.5px;';
                return `<div class="settings-section" id="video-wallpaper-section">
                    <h4>🎬 ${t('videowp.section_h', 'Video Duvar Kağıdı')}</h4>
                    <div style="color:#888;font-size:11.5px;margin:6px 0 10px;">${t('videowp.desc', 'Arka planda sessiz, döngülü video oynar. Pil/performans için sekme gizliyken durur.')}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                        <button onclick="VideoWallpaper.uiPickFile()" class="btn-primary" style="padding:10px 16px;font-size:13px;">📁 ${t('videowp.pick_file', 'Cihazdan Video Seç')}</button>
                        <button onclick="VideoWallpaper.uiStop()" style="padding:10px 16px;font-size:13px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);border-radius:8px;color:#ddd;cursor:pointer;">⏹ ${t('videowp.stop', 'Durdur')}</button>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                        <input id="video-wallpaper-url" type="url" placeholder="https://.../video.mp4" style="${inp}flex:1;min-width:180px;">
                        <button onclick="VideoWallpaper.uiApplyUrl()" class="btn-primary" style="padding:10px 16px;font-size:13px;">🔗 ${t('videowp.apply_url', 'Adresten Uygula')}</button>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <input id="video-wallpaper-nasa-q" type="text" value="earth from space" style="${inp}flex:1;min-width:180px;">
                        <button onclick="VideoWallpaper.uiApplyNasa()" class="btn-primary" style="padding:10px 16px;font-size:13px;">🚀 ${t('videowp.apply_nasa', 'NASA Videosu Uygula')}</button>
                    </div>
                    <div id="video-wallpaper-status" style="margin-top:8px;font-size:12px;color:#888;">${this.isActive() ? '▶️ ' + t('videowp.active', 'Video duvar kağıdı açık') : t('videowp.status_default', 'Henüz uygulanmadı')}</div>
                </div>`;
            }
        };

        window.VideoWallpaper = VideoWallpaper;
