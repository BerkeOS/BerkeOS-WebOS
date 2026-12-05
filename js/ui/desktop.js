
        function initParticles() {
            const c = document.getElementById('particles');
            for (let i = 0; i < 60; i++) {
                const p = document.createElement('div');
                p.className = 'particle';
                p.style.left = Math.random() * 100 + '%';
                p.style.animationDuration = (Math.random() * 20 + 10) + 's';
                p.style.animationDelay = (Math.random() * 20) + 's';
                p.style.width = p.style.height = (Math.random() * 3 + 1) + 'px';
                c.appendChild(p);
            }
        }

        function updateBattery() {
            const lvl = hardware.battery.level;
            const fill = document.getElementById('battery-fill');
            fill.style.width = lvl + '%';
            fill.style.background = lvl <= 20 ? '#e53935' : '#ffffff';
            document.getElementById('battery-text').textContent = lvl + '%';
        }

        const WALLPAPER_MAX_WIDTH = 1920;

        function wpKey(name) {
            return (typeof SystemUsers !== 'undefined' ? SystemUsers.prefix() : '') + 'berkeos_' + name;
        }

        function applyWallpaperImage(url, persist = true) {
            if (!Security.isSafeWallpaperSource(url)) {
                showNotification(t('bg.warn_title', '⚠️ Arka Plan'), t('desktop.invalid_image', 'Geçersiz görsel — güvenlik nedeniyle uygulanmadı.'), '⚠️');
                return false;
            }
            const bg = document.getElementById('bg-container');
            bg.style.background = 'none';
            bg.style.backgroundImage = `url("${url}")`;
            applyWallpaperFit(localStorage.getItem(wpKey('wallpaper_fit')) || 'cover', false);
            if (persist) {
                if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.capturePin({ url: url })) return true;
                if (typeof VideoWallpaper !== 'undefined') VideoWallpaper.stop();
                if (typeof LiveWallpaper !== 'undefined' && (LiveWallpaper.mode === 'galaxy' || LiveWallpaper.mode === 'hexells')) LiveWallpaper.setMode('off');
                localStorage.setItem(wpKey('wallpaper_url'), url);
                localStorage.removeItem(wpKey('wallpaper_solid'));
            }
            return true;
        }

        function applyWallpaperFit(fit, persist = true) {
            const bg = document.getElementById('bg-container');
            if (!bg) return;
            if (fit === 'contain') {
                bg.style.backgroundSize = 'contain';
                bg.style.backgroundRepeat = 'no-repeat';
            } else if (fit === 'center') {
                bg.style.backgroundSize = 'auto';
                bg.style.backgroundRepeat = 'no-repeat';
            } else {
                bg.style.backgroundSize = 'cover';
                bg.style.backgroundRepeat = 'no-repeat';
            }
            bg.style.backgroundPosition = 'center';
            if (persist) localStorage.setItem(wpKey('wallpaper_fit'), fit);
        }

        const AiWallpaperPalettes = [
            { id: 'sea', keys: ['deniz','sea','ocean','sahil','wave','dalga'], gradient: 'linear-gradient(160deg,#021024,#0a3d62,#3282b8,#bbe1fa)' },
            { id: 'sunset', keys: ['gün batımı','sunset','akşam','turuncu','orange'], gradient: 'linear-gradient(160deg,#1a1a3e,#6d2e46,#e8590c,#ffb26b)' },
            { id: 'forest', keys: ['orman','forest','yeşil','green','doğa','nature'], gradient: 'linear-gradient(160deg,#04140a,#0b3d20,#1f7a3f,#8fd19e)' },
            { id: 'space', keys: ['uzay','space','galaksi','galaxy','yıldız','star'], gradient: 'linear-gradient(160deg,#000000,#160029,#3d0a5c,#7a2ea8)' },
            { id: 'mountain', keys: ['dağ','mountain','kar','snow','buz','ice'], gradient: 'linear-gradient(160deg,#0d1b2a,#1b2b3a,#5c7a99,#e0f2ff)' },
            { id: 'desert', keys: ['çöl','desert','kum','sand'], gradient: 'linear-gradient(160deg,#2b1400,#7a3b12,#c97b2e,#f2c675)' },
            { id: 'night', keys: ['gece','night','karanlık','dark'], gradient: 'linear-gradient(160deg,#000000,#0a0a1a,#1a1a3e,#2d1b4e)' }
        ];

        async function applyApodWallpaper() {
            const status = document.getElementById('apod-status');
            if (status) { status.textContent = '🔄 ' + t('apod.fetching', 'NASA\'dan bugünün fotoğrafı alınıyor...'); status.style.color = '#888'; }
            try {
                const data = await APODWallpaper.apply();
                if (status) {
                    status.innerHTML = `✅ <b>${Security.escapeHtml(data.title)}</b> — ${t('apod.applied', 'duvar kağıdı olarak uygulandı.')}`;
                    status.style.color = '#4CD97B';
                }
                if (typeof showNotification === 'function') {
                    showNotification('🚀 NASA APOD', data.title, '🌌', true);
                }
            } catch (e) {
                if (status) { status.textContent = '❌ ' + (e.message || String(e)); status.style.color = '#ff8a94'; }
            }
        }

        async function applyMuseumWallpaper() {
            const status = document.getElementById('museum-status');
            const sourceSel = document.getElementById('museum-source-select');
            const source = sourceSel ? sourceSel.value : MuseumWallpaper.getSource();
            MuseumWallpaper.setSource(source);
            const sourceName = source === 'met' ? 'The Met' : 'Art Institute of Chicago';
            if (status) { status.textContent = '🔄 ' + t('museum.fetching', '{source}\'tan rastgele bir eser alınıyor...', { source: sourceName }); status.style.color = '#888'; }
            try {
                const data = await MuseumWallpaper.apply(source);
                const who = data.artist ? `${data.title} — ${data.artist}` : data.title;
                if (status) {
                    status.innerHTML = `✅ <b>${Security.escapeHtml(who)}</b> — ${t('museum.applied', 'duvar kağıdı olarak uygulandı.')}`;
                    status.style.color = '#4CD97B';
                }
                if (typeof showNotification === 'function') {
                    showNotification('🏛️ ' + sourceName, who, '🖼️', true);
                }
            } catch (e) {
                if (status) { status.textContent = '❌ ' + (e.message || String(e)); status.style.color = '#ff8a94'; }
            }
        }

        async function applyWikipediaWallpaper() {
            const status = document.getElementById('wikiwall-status');
            const btn = document.getElementById('wikiwall-btn');
            if (btn) btn.disabled = true;
            if (status) { status.textContent = '🔄 ' + t('wikiwall.fetching', 'Vikipedi\'den rastgele bir fotoğraf alınıyor...'); status.style.color = '#888'; }
            try {
                const data = await WikiWallpaper.apply();
                if (status) {
                    status.innerHTML = `✅ <b>${Security.escapeHtml(data.title)}</b>${data.desc ? ' — ' + Security.escapeHtml(data.desc) : ''} — ${t('wikiwall.applied', 'duvar kağıdı olarak uygulandı.')}`;
                    status.style.color = '#4CD97B';
                }
                if (typeof showNotification === 'function') showNotification('🌍 ' + t('wikiwall.notif_title', 'Vikipedi Fotoğrafı'), data.title, '🖼️', true);
            } catch (e) {
                if (status) { status.textContent = '❌ ' + (e.message || String(e)); status.style.color = '#ff8a94'; }
            } finally { if (btn) btn.disabled = false; }
        }

        function _wikiStatus(html, color) {
            const el = document.getElementById('wikiwall-status');
            if (el) { el.innerHTML = html; el.style.color = color || '#888'; }
        }
        function wikiSetCategory(c) {
            if (typeof WikiWallpaper !== 'undefined') WikiWallpaper.setCat(c);
        }
        function wikiSearch(q) {
            const box = document.getElementById('wikiwall-results'); if (!box || typeof WikiWallpaper === 'undefined') return;
            if (!String(q || '').trim()) { box.innerHTML = ''; return; }
            const r = WikiWallpaper.search(q);
            if (!r.length) { box.innerHTML = `<span style="font-size:12px;color:#777;">${Security.escapeHtml(t('wikiwall.search_none', 'Eşleşen yer yok'))}</span>`; return; }
            box.innerHTML = r.map(x => `<button onclick="wikiApplyPlace(${x.i})" style="padding:6px 11px;font-size:12px;color:#ddd;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);border-radius:999px;cursor:pointer;">${Security.escapeHtml(x.label)}</button>`).join('');
        }
        async function wikiApplyPlace(i) {
            let label = ''; try { label = WikiWallpaper._label(i); } catch (e) {}
            _wikiStatus('🔄 ' + Security.escapeHtml(t('wikiwall.fetching_place', '{name} fotoğrafı alınıyor...', { name: label })), '#888');
            try {
                const data = await WikiWallpaper.applyPlace(i);
                _wikiStatus(`✅ <b>${Security.escapeHtml(data.title)}</b>${data.desc ? ' — ' + Security.escapeHtml(data.desc) : ''} — ${Security.escapeHtml(t('wikiwall.applied', 'duvar kağıdı olarak uygulandı.'))}`, '#4CD97B');
                if (typeof showNotification === 'function') showNotification('🌍 ' + t('wikiwall.notif_title', 'Vikipedi Fotoğrafı'), data.title, '🖼️', true);
            } catch (e) { _wikiStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }

        function _unsStatus(html, color) {
            const el = document.getElementById('unsplash-status');
            if (el) { el.innerHTML = html; el.style.color = color || '#888'; }
        }
        function unsplashSaveKey() {
            const inp = document.getElementById('unsplash-key');
            try {
                const has = UnsplashWallpaper.setKey(inp ? inp.value : '');
                _unsStatus(has ? '✅ ' + Security.escapeHtml(t('unsplash.key_saved', 'Anahtar kaydedildi.')) : Security.escapeHtml(t('unsplash.key_removed', 'Anahtar silindi.')), has ? '#4CD97B' : '#888');
            } catch (e) { _unsStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }
        async function unsplashSearch() {
            const q = (document.getElementById('unsplash-q') || {}).value || '';
            const box = document.getElementById('unsplash-results'), btn = document.getElementById('unsplash-btn');
            if (String(q).trim().length < 2) return;
            const kEl = document.getElementById('unsplash-key');
            if (kEl && kEl.value.trim() && kEl.value.trim() !== UnsplashWallpaper.getKey()) { try { UnsplashWallpaper.setKey(kEl.value); } catch (e) { _unsStatus('❌ ' + Security.escapeHtml(e.message), '#ff8a94'); return; } }
            if (btn) btn.disabled = true;
            _unsStatus('🔄 ' + Security.escapeHtml(t('unsplash.searching', 'Unsplash\'ta aranıyor...')), '#888');
            try {
                const r = await UnsplashWallpaper.search(q);
                if (!r.length) { if (box) box.innerHTML = ''; _unsStatus(Security.escapeHtml(t('unsplash.no_result', 'Sonuç bulunamadı.')), '#888'); return; }
                _unsStatus('', '#888');
                box.innerHTML = r.map((x, i) => `
                    <div style="background:rgba(255,255,255,0.04);border-radius:10px;overflow:hidden;cursor:pointer;" onclick="unsplashApply(${i})" title="${Security.escapeHtml(x.alt || '')}">
                        <div style="height:90px;background-color:#111;background-size:cover;background-position:center;background-image:url('${Security.escapeHtml(x.thumb)}');"></div>
                        <div style="padding:5px 8px;font-size:11px;color:#aaa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${Security.escapeHtml(x.name || '')}</div>
                    </div>`).join('');
            } catch (e) { _unsStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
            finally { if (btn) btn.disabled = false; }
        }
        async function unsplashApply(i) {
            _unsStatus('🔄 ' + Security.escapeHtml(t('unsplash.applying', 'Uygulanıyor...')), '#888');
            try {
                const m = await UnsplashWallpaper.apply(i);
                const who = m.userUrl ? `<a href="${Security.escapeHtml(m.userUrl)}" target="_blank" rel="noopener noreferrer" style="color:#7fc4ff;">${Security.escapeHtml(m.name)}</a>` : Security.escapeHtml(m.name);
                const us = m.page ? `<a href="${Security.escapeHtml(m.page)}" target="_blank" rel="noopener noreferrer" style="color:#7fc4ff;">Unsplash</a>` : 'Unsplash';
                _unsStatus(`✅ ${Security.escapeHtml(t('unsplash.photo_by', 'Fotoğraf:'))} ${who} — ${us} — ${Security.escapeHtml(t('wikiwall.applied', 'duvar kağıdı olarak uygulandı.'))}`, '#4CD97B');
            } catch (e) { _unsStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }
        async function wikiSaveWallpaper() {
            try {
                const name = await WikiWallpaper.saveCurrent();
                _wikiStatus('✅ ' + Security.escapeHtml(t('wikiwall.saved', 'Resimler klasörüne kaydedildi: {name}', { name })), '#4CD97B');
                if (typeof showNotification === 'function') showNotification('💾 ' + t('wikiwall.notif_title', 'Vikipedi Fotoğrafı'), name, '🖼️', true);
            } catch (e) { _wikiStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }
        async function renderWikiHistory() {
            const box = document.getElementById('wikiwall-hist');
            if (!box || typeof LockCover === 'undefined') return;
            const list = await LockCover.getHistory();
            WikiWallpaper._hist = list;
            if (!list.length) {
                box.innerHTML = `<div style="grid-column:1/-1;color:#666;font-size:12px;">${Security.escapeHtml(t('settings.wikiwall_hist_empty', 'Henüz kayıtlı fotoğraf yok. Kilit ekranında fotoğraf gösterildikçe burada birikir.'))}</div>`;
                return;
            }
            const btn = 'flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 4px;font-size:11px;color:#ddd;background:rgba(255,255,255,0.06);border:none;border-radius:6px;cursor:pointer;';
            box.innerHTML = list.map((x, i) => `
                <div style="background:rgba(255,255,255,0.04);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;">
                    <div style="height:84px;background-color:#111;background-size:cover;background-position:center;background-image:url('${x.thumb}');"></div>
                    <div style="padding:6px 8px 4px;font-size:12px;color:#eee;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${Security.escapeHtml(x.title || '')}">${Security.escapeHtml(x.title || '')}</div>
                    <div style="padding:0 8px 6px;font-size:11px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${Security.escapeHtml(x.desc || '')}</div>
                    <div style="display:flex;gap:4px;padding:0 6px 6px;margin-top:auto;">
                        <button style="${btn}" onclick="wikiHistApply(${i})" title="${Security.escapeHtml(t('settings.wikiwall_hist_apply', 'Duvar kağıdı yap'))}">${IconSettings.render('image', { size: 13 })}</button>
                        <button style="${btn}" onclick="wikiHistOpen(${i})" title="${Security.escapeHtml(t('settings.wikiwall_hist_open', "Vikipedi'de aç"))}">${IconSettings.render('globe', { size: 13 })}</button>
                        <button style="${btn}" onclick="wikiHistSave(${i})" title="${Security.escapeHtml(t('settings.wikiwall_hist_save', 'Resimler klasörüne kaydet'))}">${IconSettings.render('save', { size: 13 })}</button>
                    </div>
                </div>`).join('');
        }
        async function wikiHistApply(i) {
            try {
                const x = await WikiWallpaper.applyFromHistory(i);
                _wikiStatus(`✅ <b>${Security.escapeHtml(x.title)}</b> — ${Security.escapeHtml(t('wikiwall.applied', 'duvar kağıdı olarak uygulandı.'))}`, '#4CD97B');
            } catch (e) { _wikiStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }
        function wikiHistOpen(i) { WikiWallpaper.openHistoryPage(i); }
        async function wikiHistSave(i) {
            try {
                const name = await WikiWallpaper.saveFromHistory(i);
                _wikiStatus('✅ ' + Security.escapeHtml(t('wikiwall.saved', 'Resimler klasörüne kaydedildi: {name}', { name })), '#4CD97B');
            } catch (e) { _wikiStatus('❌ ' + Security.escapeHtml(e.message || String(e)), '#ff8a94'); }
        }

        function generateAiWallpaper() {
            const input = document.getElementById('ai-wallpaper-prompt');
            const status = document.getElementById('ai-wallpaper-status');
            const prompt = (input?.value || '').trim().slice(0, 300);
            if (!prompt) {
                if (status) { status.textContent = t('desktop.write_description_first', '⚠️ Önce bir açıklama yaz.'); status.style.color = '#FFD700'; }
                return;
            }
            if (status) { status.textContent = t('desktop.generating_ai_image', '⏳ Gerçek AI ile görsel üretiliyor... (birkaç saniye sürebilir)'); status.style.color = '#FFD700'; }

            const seed = Math.floor(Math.random() * 1000000);
            const encodedPrompt = encodeURIComponent(prompt + ', desktop wallpaper, cinematic, high detail, 4k');
            const ownKeys = ImageApiKeyManager.getAll();

            const applyFallbackGradient = (reason) => {
                const lower = prompt.toLowerCase();
                let match = AiWallpaperPalettes.find(p => p.keys.some(k => lower.includes(k)));
                if (!match) match = AiWallpaperPalettes[Math.floor(Math.random() * AiWallpaperPalettes.length)];
                applySolidBackground(match.gradient);
                if (status) { status.textContent = reason; status.style.color = '#FF6B35'; }
            };

            const applySuccess = (url) => {
                if (!applyWallpaperImage(url)) {
                    applyFallbackGradient(t('desktop.wp_invalid_url', '⚠️ Geçersiz görsel adresi — renk paleti uygulandı.'));
                    return;
                }
                if (status) {
                    status.textContent = t('desktop.ai_image_applied', null, {prompt});
                    status.style.color = '#00FF88';
                }
                showNotification(t('desktop.ai_wallpaper_title', '🪄 AI Duvar Kağıdı'), t('desktop.ai_generated_applied', 'Yapay zeka ile üretilen görsel uygulandı.'), '🖼️');
            };

            const tryFreeEndpoint = () => {
                const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1920&height=1080&seed=${seed}&nologo=true`;
                const img = new Image();
                img.onload = () => applySuccess(url);
                img.onerror = () => applyFallbackGradient(t('desktop.wp_gen_failed', '⚠️ Görsel üretilemedi (internet yok?) — yaklaşık renk paleti uygulandı.'));
                img.src = url;
            };

            if (ownKeys.length > 0) {
                let attempt = 0;
                const tryWithKey = () => {
                    const key = ImageApiKeyManager.getActive();
                    const url = `https://gen.pollinations.ai/image/${encodedPrompt}?key=${encodeURIComponent(key)}&model=flux&width=1920&height=1080&seed=${seed}&nologo=true`;
                    const img = new Image();
                    img.onload = () => applySuccess(url);
                    img.onerror = () => {
                        attempt++;
                        const rotated = ImageApiKeyManager.rotate();
                        if (rotated && attempt < ownKeys.length) {
                            if (status) status.textContent = `🔄 Anahtar ${attempt + 1}/${ownKeys.length} deneniyor...`;
                            tryWithKey();
                        } else {
                            ImageApiKeyManager.resetRotation();
                            tryFreeEndpoint();
                        }
                    };
                    img.src = url;
                };
                tryWithKey();
            } else {
                tryFreeEndpoint();
            }
        }

        function applySolidBackground(cssBackground, persist = true) {
            const bg = document.getElementById('bg-container');
            bg.style.backgroundImage = 'none';
            bg.style.background = cssBackground;
            if (persist) {
                if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.capturePin({ solid: cssBackground })) return;
                if (typeof VideoWallpaper !== 'undefined') VideoWallpaper.stop();
                if (typeof LiveWallpaper !== 'undefined' && (LiveWallpaper.mode === 'galaxy' || LiveWallpaper.mode === 'hexells')) LiveWallpaper.setMode('off');
                localStorage.setItem(wpKey('wallpaper_solid'), cssBackground);
                localStorage.removeItem(wpKey('wallpaper_url'));
            }
        }

        function pickWallpaperPhoto() {
            let input = document.getElementById('wallpaper-file-input');
            if (!input) {
                input = document.createElement('input');
                input.type = 'file';
                input.id = 'wallpaper-file-input';
                input.accept = 'image/*';
                input.style.display = 'none';
                document.body.appendChild(input);
            }
            input.value = '';
            input.onchange = () => {
                const file = input.files && input.files[0];
                if (!file) return;
                if (!file.type.startsWith('image/')) {
                    showNotification(t('bg.warn_title', '⚠️ Arka Plan'), t('gameinstaller.select_image_file', 'Lütfen bir görsel dosyası seç.'), '⚠️');
                    return;
                }
                if (file.size > 20 * 1024 * 1024) {
                    showNotification(t('bg.warn_title', '⚠️ Arka Plan'), t('desktop.image_too_large_20', 'Görsel çok büyük (maks. 20 MB).'), '⚠️');
                    return;
                }
                const reader = new FileReader();
                reader.onerror = () => showNotification(t('bg.error_title', '❌ Arka Plan'), t('gameinstaller.file_read_failed', 'Dosya okunamadı.'), '❌');
                reader.onload = () => {
                    const img = new Image();
                    img.onerror = () => showNotification(t('bg.error_title', '❌ Arka Plan'), t('gameinstaller.image_open_failed', 'Görsel açılamadı.'), '❌');
                    img.onload = () => {
                        const scale = Math.min(1, WALLPAPER_MAX_WIDTH / img.width);
                        const w = Math.max(1, Math.round(img.width * scale));
                        const h = Math.max(1, Math.round(img.height * scale));
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                        if (applyWallpaperImage(dataUrl)) {
                            showNotification(t('bg.title', '🖼️ Arka Plan'), t('desktop.photo_wallpaper_set', 'Fotoğraf duvar kağıdı olarak ayarlandı.'), '🖼️', true);
                            const statusEl = document.getElementById('ai-wallpaper-status');
                            if (statusEl) { statusEl.textContent = t('desktop.own_photo_applied', '✅ Kendi fotoğrafın uygulandı.'); statusEl.style.color = '#00FF88'; }
                        }
                    };
                    img.src = reader.result;
                };
                reader.readAsDataURL(file);
            };
            input.click();
        }

        function quickWallpaperMode(label) {
            if (label === 'AI') {
                document.getElementById('ai-wallpaper-prompt')?.focus();
                return;
            }
            if (label === t('settings.wallpaper_mode_photo', 'Fotoğraf')) {
                pickWallpaperPhoto();
                return;
            }
            if (label === t('settings.wallpaper_mode_solid', 'Katı Renk')) {
                const colors = ['#0d6efd','#00D4FF','#FF6B35','#7a2ea8','#0b3d20'];
                applySolidBackground(colors[Math.floor(Math.random() * colors.length)]);
                showNotification(t('bg.title', '🖼️ Arka Plan'), t('desktop.mode_applied', null, {label}), '🖼️', true);
                return;
            }
            if (label === t('settings.wallpaper_mode_video', 'Video')) {
                if (typeof VideoWallpaper !== 'undefined') VideoWallpaper.uiPickFile();
                return;
            }
            if (label === 'Spotlight' || label === 'Slayt') {
                showNotification(t('bg.title', '🖼️ Arka Plan'), t('desktop.mode_not_added', null, {label}), '🚧');
                return;
            }
            const random = AiWallpaperPalettes[Math.floor(Math.random() * AiWallpaperPalettes.length)];
            applySolidBackground(random.gradient);
            showNotification(t('bg.title', '🖼️ Arka Plan'), t('desktop.mode_applied', null, {label}), '🖼️', true);
        }

        (function() {
            const BASE_CELL_W = 96, BASE_CELL_H = 120, PAD = 12;
            const _savedIconSize = parseInt(localStorage.getItem('berkeos_icon_size')) || 42;
            const _savedScale = _savedIconSize / 42;
            let CELL_W = Math.round(BASE_CELL_W * _savedScale);
            let CELL_H = Math.round(BASE_CELL_H * _savedScale);

            function colsAvailable() {
                const el = document.getElementById('desktop-icons');
                const w = (el && el.clientWidth) || window.innerWidth || 1024;
                return Math.max(1, Math.floor((w - PAD) / CELL_W));
            }
            function rowsAvailable() {
                const el = document.getElementById('desktop-icons');
                const h = (el && el.clientHeight) || window.innerHeight || 720;
                return Math.max(1, Math.floor((h - PAD) / CELL_H));
            }

            function loadPositions() {
                try {
                    return JSON.parse(localStorage.getItem('berkeos_icon_positions') || '{}');
                } catch (e) { return {}; }
            }
            function savePositions(pos) {
                localStorage.setItem('berkeos_icon_positions', JSON.stringify(pos));
            }

            function initDesktopIcons() {
                const container = document.getElementById('desktop-icons');
                if (!container || container._initialized) return;
                container._initialized = true;

                const blockNativeImgDrag = (e) => {
                    const t = e.target;
                    if (t && t.tagName === 'IMG' && t.closest && t.closest('#desktop-icons, .desktop-icon')) {
                        e.preventDefault();
                    }
                };
                document.addEventListener('dragstart', blockNativeImgDrag, true);
                const markImgs = () => container.querySelectorAll('.desktop-icon img').forEach(im => { im.draggable = false; });
                markImgs();
                new MutationObserver(markImgs).observe(container, { childList: true, subtree: true });

                const icons = Array.from(container.querySelectorAll('.desktop-icon'));
                const positions = loadPositions();
                const rows = Math.max(6, rowsAvailable());
                const used = new Set();
                let nextIndex = 0;

                function nextFreeCell() {
                    while (true) {
                        const col = Math.floor(nextIndex / rows);
                        const row = nextIndex % rows;
                        nextIndex++;
                        const x = PAD + col * CELL_W;
                        const y = PAD + row * CELL_H;
                        const key = x + ',' + y;
                        if (!used.has(key)) return { x, y };
                    }
                }

                const assigned = {};
                icons.forEach((icon) => {
                    const appId = icon.dataset.app;
                    const saved = positions[appId];
                    if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.y)) return;
                    const key = saved.x + ',' + saved.y;
                    if (used.has(key)) return;
                    used.add(key);
                    assigned[appId] = { x: saved.x, y: saved.y };
                });
                const presentIds = new Set(icons.map(i => i.dataset.app));
                Object.keys(positions).forEach(id => {
                    if (presentIds.has(id)) return;
                    const sp = positions[id];
                    if (sp && Number.isFinite(sp.x) && Number.isFinite(sp.y)) used.add(sp.x + ',' + sp.y);
                });
                icons.forEach((icon) => {
                    const appId = icon.dataset.app;
                    let cell = assigned[appId];
                    if (!cell) {
                        cell = nextFreeCell();
                        used.add(cell.x + ',' + cell.y);
                    }
                    positions[appId] = { x: cell.x, y: cell.y };
                    icon.style.left = cell.x + 'px';
                    icon.style.top = cell.y + 'px';
                });
                savePositions(positions);

                setupIconDrag(container, icons);
                setupRectSelect(container);
            }

            function clearSelection(container) {
                container.querySelectorAll('.desktop-icon.selected').forEach(el => el.classList.remove('selected'));
            }

            function setupIconDrag(container, icons) {
                function pointFromEvent(e) {
                    if (e.touches && e.touches.length) {
                        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
                    }
                    if (e.changedTouches && e.changedTouches.length) {
                        return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
                    }
                    return { x: e.clientX, y: e.clientY };
                }

                icons.forEach(icon => {
                    let startX, startY, moved = false;
                    let group = [];
                    let longPressTimer = null;

                    function onStart(e) {
                        const isTouch = e.type === 'touchstart';
                        if (!isTouch && e.button !== 0) return;
                        if (isTouch && e.touches.length > 1) return;
                        e.stopPropagation();

                        if (!isTouch && (e.ctrlKey || e.metaKey)) {
                            icon.classList.toggle('selected');
                            return;
                        }

                        if (!icon.classList.contains('selected')) {
                            clearSelection(container);
                            icon.classList.add('selected');
                        }

                        moved = false;
                        const p = pointFromEvent(e);
                        startX = p.x;
                        startY = p.y;
                        group = Array.from(container.querySelectorAll('.desktop-icon.selected')).map(el => ({
                            el,
                            startLeft: parseFloat(el.style.left) || 0,
                            startTop: parseFloat(el.style.top) || 0
                        }));

                        function onMove(ev) {
                            const pm = pointFromEvent(ev);
                            const dx = pm.x - startX;
                            const dy = pm.y - startY;
                            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                                moved = true;
                                if (ev.type === 'touchmove') ev.preventDefault();
                            }
                            group.forEach(g => {
                                g.el.classList.add('dragging');
                                g.el.style.left = (g.startLeft + dx) + 'px';
                                g.el.style.top = (g.startTop + dy) + 'px';
                            });
                            if (moved && group.some(g => g.el.dataset.vfs)) {
                                const tg = dropTarget(pm);
                                container.querySelectorAll('.desktop-icon.drop-target').forEach(el => {
                                    if (!tg || el !== tg.el) el.classList.remove('drop-target');
                                });
                                if (tg && tg.el) tg.el.classList.add('drop-target');
                                document.querySelectorAll('.exg-drop-hover').forEach(el => { if (!tg || el !== tg.hover) el.classList.remove('exg-drop-hover'); });
                                if (tg && tg.hover) tg.hover.classList.add('exg-drop-hover');
                            }
                        }

                        function dropTarget(pt) {
                            const inRect = (el) => { const r = el.getBoundingClientRect(); return pt.x >= r.left - 4 && pt.x <= r.right + 4 && pt.y >= r.top - 4 && pt.y <= r.bottom + 4; };
                            const b = container.querySelector('.desktop-icon[data-app="recyclebin"]');
                            if (b && inRect(b)) return { kind: 'bin', el: b };
                            const groupEls = new Set(group.map(g => g.el));
                            const dd = window.DesktopFiles && window.DesktopFiles.dir();
                            if (dd) {
                                const hit = Array.from(container.querySelectorAll('.desktop-icon[data-vfs]')).find(el => {
                                    if (groupEls.has(el)) return false;
                                    const n = dd.children[el.dataset.vfs];
                                    return n && n.type === 'folder' && inRect(el);
                                });
                                if (hit) return { kind: 'folder', el: hit, name: hit.dataset.vfs };
                            }
                            if (document.elementsFromPoint) {
                                const stack = document.elementsFromPoint(pt.x, pt.y);
                                const win = stack.find(n => n.classList && n.classList.contains('window') && n.dataset.app === 'explorer');
                                if (win) {
                                    const q = stack.map(n => n.closest && n.closest('[data-drop-qa],[data-drop-trash],[data-drop-path]')).find(Boolean);
                                    if (q && win.contains(q)) {
                                        if (q.hasAttribute('data-drop-qa')) return { kind: 'xqa', el: null, hover: q, key: q.getAttribute('data-drop-qa') };
                                        if (q.hasAttribute('data-drop-trash')) return { kind: 'xtrash', el: null, hover: q };
                                        let pa = null; try { pa = JSON.parse(q.getAttribute('data-drop-path')); } catch (e) {}
                                        if (pa) return { kind: 'xpath', el: null, hover: q, path: pa };
                                    }
                                    const row = stack.map(n => n.closest && n.closest('[data-explorer-name]')).find(Boolean);
                                    return { kind: 'explorer', el: null, hover: (row && row.dataset.explorerName) ? row : null, name: row ? row.dataset.explorerName : null };
                                }
                            }
                            return null;
                        }

                        function onUp(ev) {
                            document.removeEventListener('mousemove', onMove);
                            document.removeEventListener('mouseup', onUp);
                            document.removeEventListener('touchmove', onMove);
                            document.removeEventListener('touchend', onUp);
                            document.removeEventListener('touchcancel', onUp);

                            const binEl = container.querySelector('.desktop-icon[data-app="recyclebin"]');
                            if (binEl) binEl.classList.remove('drop-target');
                            container.querySelectorAll('.desktop-icon.drop-target').forEach(el => el.classList.remove('drop-target'));
                            document.querySelectorAll('.exg-drop-hover').forEach(el => el.classList.remove('exg-drop-hover'));
                            const tgt = (moved && ev.type !== 'touchcancel') ? dropTarget(pointFromEvent(ev)) : null;
                            const dropNames = group.filter(g => g.el.dataset.vfs).map(g => g.el.dataset.vfs);
                            if (tgt && dropNames.length && window.DesktopFiles) {
                                group.forEach(g => {
                                    g.el.classList.remove('dragging');
                                    g.el.style.left = g.startLeft + 'px';
                                    g.el.style.top = g.startTop + 'px';
                                });
                                const clickBlock = (ce) => { ce.stopPropagation(); ce.preventDefault(); };
                                icon.addEventListener('click', clickBlock, { capture: true, once: true });
                                if (tgt.kind === 'bin') window.DesktopFiles.trashMany(dropNames);
                                else if (tgt.kind === 'folder') window.DesktopFiles.moveInto(dropNames, window.DesktopFiles.dir().children[tgt.name], tgt.name);
                                else if (tgt.kind === 'explorer') window.DesktopFiles.moveToExplorer(dropNames, tgt.name);
                                else if (tgt.kind === 'xqa') window.DesktopFiles.moveToQuick(dropNames, tgt.key);
                                else if (tgt.kind === 'xtrash') window.DesktopFiles.trashMany(dropNames);
                                else if (tgt.kind === 'xpath') window.DesktopFiles.moveToPath(dropNames, tgt.path, tgt.path[tgt.path.length - 1]);
                                return;
                            }

                            const positions = loadPositions();
                            const rect = container.getBoundingClientRect();
                            const groupApps = new Set(group.map(g => g.el.dataset.app));
                            const occupied = new Set(
                                Array.from(container.querySelectorAll('.desktop-icon'))
                                    .filter(el => !groupApps.has(el.dataset.app))
                                    .map(el => (parseFloat(el.style.left) || 0) + ',' + (parseFloat(el.style.top) || 0))
                            );
                            function nearestFreeCell(x, y) {
                                if (!occupied.has(x + ',' + y)) return { x, y };
                                for (let radius = 1; radius < 100; radius++) {
                                    for (let dc = -radius; dc <= radius; dc++) {
                                        for (let dr = -radius; dr <= radius; dr++) {
                                            if (Math.max(Math.abs(dc), Math.abs(dr)) !== radius) continue;
                                            const nx = Math.max(PAD, x + dc * CELL_W);
                                            const ny = Math.max(PAD, y + dr * CELL_H);
                                            const key = nx + ',' + ny;
                                            if (!occupied.has(key)) return { x: nx, y: ny };
                                        }
                                    }
                                }
                                return { x, y };
                            }
                            group.forEach(g => {
                                g.el.classList.remove('dragging');
                                let left = parseFloat(g.el.style.left) || 0;
                                let top = parseFloat(g.el.style.top) || 0;
                                left = Math.max(PAD, Math.round((left - PAD) / CELL_W) * CELL_W + PAD);
                                top = Math.max(PAD, Math.round((top - PAD) / CELL_H) * CELL_H + PAD);
                                left = Math.min(left, rect.width - CELL_W);
                                top = Math.min(top, rect.height - CELL_H);
                                const free = nearestFreeCell(left, top);
                                left = free.x; top = free.y;
                                occupied.add(left + ',' + top);
                                g.el.style.left = left + 'px';
                                g.el.style.top = top + 'px';
                                positions[g.el.dataset.app] = { x: left, y: top };
                            });
                            savePositions(positions);

                            if (moved) {
                                const clickBlocker = (ce) => { ce.stopPropagation(); ce.preventDefault(); };
                                icon.addEventListener('click', clickBlocker, { capture: true, once: true });
                            }
                        }

                        document.addEventListener('mousemove', onMove);
                        document.addEventListener('mouseup', onUp);
                        document.addEventListener('touchmove', onMove, { passive: false });
                        document.addEventListener('touchend', onUp);
                        document.addEventListener('touchcancel', onUp);
                    }

                    icon.addEventListener('mousedown', onStart);
                    icon.addEventListener('touchstart', onStart, { passive: true });
                });
            }

            function setupRectSelect(container) {
                const box = document.getElementById('desktop-select-box');
                let startX, startY, active = false;
                let rafId = null;
                let pendingRect = null;

                function applyPendingRect() {
                    rafId = null;
                    if (!pendingRect) return;
                    const { left, top, w, h } = pendingRect;
                    box.style.left = left + 'px';
                    box.style.top = top + 'px';
                    box.style.width = w + 'px';
                    box.style.height = h + 'px';

                    const selRect = { left, top, right: left + w, bottom: top + h };
                    container.querySelectorAll('.desktop-icon').forEach(icon => {
                        const iLeft = parseFloat(icon.style.left) || 0;
                        const iTop = parseFloat(icon.style.top) || 0;
                        const iRect = { left: iLeft, top: iTop, right: iLeft + CELL_W, bottom: iTop + CELL_H };
                        const intersects = !(iRect.left > selRect.right || iRect.right < selRect.left ||
                            iRect.top > selRect.bottom || iRect.bottom < selRect.top);
                        icon.classList.toggle('selected', intersects);
                    });
                }

                container.addEventListener('pointerdown', (e) => {
                    if (e.target !== container) return;
                    if (e.button !== 0) return;
                    if (active) return;

                    active = true;
                    try { container.setPointerCapture(e.pointerId); } catch (err) {}

                    const cachedRect = container.getBoundingClientRect();

                    startX = e.clientX - cachedRect.left;
                    startY = e.clientY - cachedRect.top;
                    box.style.left = startX + 'px';
                    box.style.top = startY + 'px';
                    box.style.width = '0px';
                    box.style.height = '0px';
                    box.style.display = 'block';
                    if (!e.ctrlKey && !e.metaKey) clearSelection(container);

                    function onMove(ev) {
                        if (!active) return;
                        const curX = ev.clientX - cachedRect.left;
                        const curY = ev.clientY - cachedRect.top;
                        pendingRect = {
                            left: Math.min(startX, curX),
                            top: Math.min(startY, curY),
                            w: Math.abs(curX - startX),
                            h: Math.abs(curY - startY)
                        };
                        if (rafId === null) rafId = requestAnimationFrame(applyPendingRect);
                    }

                    function onUp(ev) {
                        active = false;
                        box.style.display = 'none';
                        pendingRect = null;
                        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
                        try { container.releasePointerCapture(e.pointerId); } catch (err) {}
                        container.removeEventListener('pointermove', onMove);
                        container.removeEventListener('pointerup', onUp);
                        container.removeEventListener('pointercancel', onUp);
                    }

                    container.addEventListener('pointermove', onMove);
                    container.addEventListener('pointerup', onUp);
                    container.addEventListener('pointercancel', onUp);
                });

                document.addEventListener('pointerup', () => {
                    if (!active) return;
                    active = false;
                    box.style.display = 'none';
                    pendingRect = null;
                    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
                });
                document.addEventListener('pointercancel', () => {
                    if (!active) return;
                    active = false;
                    box.style.display = 'none';
                    pendingRect = null;
                    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
                });
            }

            function placeNewDesktopIcon(iconEl) {
                const container = document.getElementById('desktop-icons');
                if (!container || !iconEl) return;
                const positions = loadPositions();
                const myApp = iconEl.dataset.app;
                const savedPos = positions[myApp];
                if (savedPos && Number.isFinite(savedPos.x) && Number.isFinite(savedPos.y)) {
                    const takenByOther = Array.from(container.querySelectorAll('.desktop-icon')).some(el =>
                        el !== iconEl &&
                        (parseFloat(el.style.left) || 0) === savedPos.x &&
                        (parseFloat(el.style.top) || 0) === savedPos.y);
                    if (!takenByOther) {
                        iconEl.style.left = savedPos.x + 'px';
                        iconEl.style.top = savedPos.y + 'px';
                        setupIconDrag(container, [iconEl]);
                        return;
                    }
                }
                const occupied = new Set(Object.entries(positions)
                    .filter(([id]) => id !== myApp)
                    .map(([, p]) => `${p.x},${p.y}`));
                const rows = Math.max(6, rowsAvailable());
                let placed = false;
                const maxCols = Math.max(colsAvailable(), 1) + 200;
                for (let col = 0; col < maxCols && !placed; col++) {
                    for (let row = 0; row < rows && !placed; row++) {
                        const x = PAD + col * CELL_W;
                        const y = PAD + row * CELL_H;
                        if (!occupied.has(`${x},${y}`)) {
                            iconEl.style.left = x + 'px';
                            iconEl.style.top = y + 'px';
                            positions[iconEl.dataset.app] = { x, y };
                            placed = true;
                        }
                    }
                }
                savePositions(positions);
                setupIconDrag(container, [iconEl]);
            }

            function regridIcons(newCellW, newCellH) {
                const container = document.getElementById('desktop-icons');
                if (!container) { CELL_W = newCellW; CELL_H = newCellH; return; }

                const oldCellW = CELL_W, oldCellH = CELL_H;
                if (newCellW === oldCellW && newCellH === oldCellH) return;

                const positions = loadPositions();
                const icons = Array.from(container.querySelectorAll('.desktop-icon'));

                icons.forEach(icon => {
                    const appId = icon.dataset.app;
                    const saved = positions[appId];
                    const oldLeft = saved ? saved.x : (parseFloat(icon.style.left) || PAD);
                    const oldTop = saved ? saved.y : (parseFloat(icon.style.top) || PAD);
                    const col = Math.round((oldLeft - PAD) / oldCellW);
                    const row = Math.round((oldTop - PAD) / oldCellH);
                    const x = PAD + col * newCellW;
                    const y = PAD + row * newCellH;
                    icon.style.left = x + 'px';
                    icon.style.top = y + 'px';
                    positions[appId] = { x, y };
                });

                CELL_W = newCellW;
                CELL_H = newCellH;
                savePositions(positions);
            }

            function setDesktopIconScale(scale) {
                const newCellW = Math.round(BASE_CELL_W * scale);
                const newCellH = Math.round(BASE_CELL_H * scale);
                regridIcons(newCellW, newCellH);
            }

            window.forgetDesktopIconPosition = function (appId) {
                const pos = loadPositions();
                if (pos[appId]) { delete pos[appId]; savePositions(pos); }
            };

            function arrangeDesktopIcons(mode) {
                const container = document.getElementById('desktop-icons');
                if (!container) return 0;
                const icons = Array.from(container.querySelectorAll('.desktop-icon'))
                    .filter(el => el.style.display !== 'none' && !el.hidden);
                if (!icons.length) return 0;
                const rows = Math.max(1, rowsAvailable());
                const cols = Math.max(1, colsAvailable());
                const cellXY = (idx) => ({ x: PAD + Math.floor(idx / rows) * CELL_W, y: PAD + (idx % rows) * CELL_H });
                const labelOf = (el) => ((el.querySelector('.label') || {}).textContent || el.dataset.app || '').trim();
                const cmp = new Intl.Collator(document.documentElement.lang || undefined, { numeric: true, sensitivity: 'base' }).compare;

                const nodeOf = (el) => {
                    if (!el.dataset.vfs || typeof DesktopFiles === 'undefined') return null;
                    const d = DesktopFiles.dir();
                    return d && d.children[el.dataset.vfs] || null;
                };
                const domIndex = new Map(icons.map((el, i) => [el, i]));
                const info = new Map(icons.map(el => {
                    const node = nodeOf(el);
                    let group = 0, ext = '', time = null;
                    if (node) {
                        group = node.type === 'folder' ? 1 : 2;
                        ext = group === 2 ? (el.dataset.vfs.split('.').pop() || '').toLowerCase() : '';
                        const ts = Date.parse(node.modified || node.created || '');
                        time = Number.isFinite(ts) ? ts : null;
                    }
                    return [el, { group, ext, time }];
                }));

                let ordered;
                if (mode === 'grid') {
                    const totalCells = Math.max(icons.length, rows * cols);
                    const used = new Set();
                    const pos = icons.map(el => ({ el, x: parseFloat(el.style.left) || PAD, y: parseFloat(el.style.top) || PAD }))
                        .sort((a, b) => (a.x - b.x) || (a.y - b.y));
                    const positions = loadPositions();
                    pos.forEach(p => {
                        const wantCol = Math.max(0, Math.round((p.x - PAD) / CELL_W));
                        const wantRow = Math.min(rows - 1, Math.max(0, Math.round((p.y - PAD) / CELL_H)));
                        let best = -1, bestD = Infinity;
                        for (let i = 0; i < totalCells + 400; i++) {
                            if (used.has(i)) continue;
                            const c = Math.floor(i / rows), r = i % rows;
                            const dd = (c - wantCol) * (c - wantCol) * 1.0 + (r - wantRow) * (r - wantRow);
                            if (dd < bestD) { bestD = dd; best = i; }
                            if (dd === 0) break;
                        }
                        used.add(best);
                        const xy = cellXY(best);
                        p.el.style.left = xy.x + 'px'; p.el.style.top = xy.y + 'px';
                        positions[p.el.dataset.app] = xy;
                    });
                    savePositions(positions);
                    flashArrange(container);
                    return icons.length;
                }

                ordered = icons.slice().sort((a, b) => {
                    const A = info.get(a), B = info.get(b);
                    if (mode === 'type') {
                        if (A.group !== B.group) return A.group - B.group;
                        if (A.ext !== B.ext) return cmp(A.ext, B.ext);
                    } else if (mode === 'date') {
                        if ((A.time === null) !== (B.time === null)) return A.time === null ? -1 : 1;
                        if (A.time !== null && A.time !== B.time) return A.time - B.time;
                        if (A.time === null) return domIndex.get(a) - domIndex.get(b);
                    }
                    return cmp(labelOf(a), labelOf(b));
                });

                const positions = loadPositions();
                ordered.forEach((el, i) => {
                    const xy = cellXY(i);
                    el.style.left = xy.x + 'px'; el.style.top = xy.y + 'px';
                    positions[el.dataset.app] = xy;
                });
                savePositions(positions);
                flashArrange(container);
                return ordered.length;
            }
            function flashArrange(container) {
                container.classList.add('icons-arranging');
                clearTimeout(container._arrT);
                container._arrT = setTimeout(() => container.classList.remove('icons-arranging'), 380);
            }
            window.arrangeDesktopIcons = arrangeDesktopIcons;

            window.compactDesktopIcons = function () {
                const container = document.getElementById('desktop-icons');
                if (!container) return 0;
                const icons = Array.from(container.querySelectorAll('.desktop-icon'))
                    .filter(el => el.style.display !== 'none' && !el.hidden);
                const rows = Math.max(1, rowsAvailable());
                const positions = {};
                icons.forEach((el, i) => {
                    const xy = { x: PAD + Math.floor(i / rows) * CELL_W, y: PAD + (i % rows) * CELL_H };
                    el.style.left = xy.x + 'px'; el.style.top = xy.y + 'px';
                    positions[el.dataset.app] = xy;
                });
                savePositions(positions);
                return icons.length;
            };
            window.initDesktopIcons = initDesktopIcons;
            window.placeNewDesktopIcon = placeNewDesktopIcon;
            window.setDesktopIconScale = setDesktopIconScale;
        })();

        function hexToRgb(hex) {
            hex = hex.replace('#', '');
            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
            const num = parseInt(hex, 16);
            return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
        }

        function applyDesktopAppearance(opts) {
            const iconSize = opts.iconSize ?? (parseInt(localStorage.getItem('berkeos_icon_size')) || 42);
            const taskbarOpacity = opts.taskbarOpacity ?? (parseInt(localStorage.getItem('berkeos_taskbar_opacity')) || 40);
            const taskbarColor = opts.taskbarColor ?? (localStorage.getItem('berkeos_taskbar_color') || '#0A1928');
            const taskbarBlur = opts.taskbarBlur ?? (parseInt(localStorage.getItem('berkeos_taskbar_blur')) || 16);

            const rgb = hexToRgb(taskbarColor);
            const root = document.documentElement.style;

            const scale = iconSize / 42;
            root.setProperty('--icon-img-size', iconSize + 'px');
            root.setProperty('--icon-cell-w', Math.round(75 * scale) + 'px');
            root.setProperty('--icon-cell-h', Math.round(110 * scale) + 'px');
            root.setProperty('--icon-label-size', Math.max(8, Math.round(11 * scale)) + 'px');
            if (window.setDesktopIconScale) window.setDesktopIconScale(scale);

            root.setProperty('--taskbar-bg', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${taskbarOpacity / 100})`);
            root.setProperty('--taskbar-blur', taskbarBlur + 'px');
            root.setProperty('--taskbar-panel', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${Math.min(0.97, 0.5 + taskbarOpacity / 200).toFixed(2)})`);
            root.setProperty('--taskbar-glow', `rgba(${Math.min(255, rgb.r + 120)}, ${Math.min(255, rgb.g + 120)}, ${Math.min(255, rgb.b + 120)}, 0.3)`);

            localStorage.setItem('berkeos_icon_size', iconSize);
            localStorage.setItem('berkeos_taskbar_opacity', taskbarOpacity);
            localStorage.setItem('berkeos_taskbar_color', taskbarColor);
            localStorage.setItem('berkeos_taskbar_blur', taskbarBlur);
        }

        function loadDesktopAppearance() {
            applyDesktopAppearance({});
            applyWidgetVisibility();
            applyStartMenuAppearance({});
            applyMusicWidgetAppearance({});
            applySelectionBoxAppearance({});
            applyClockWidgetAppearance({});
            applyWeatherWidgetAppearance({});
        }

        function applySelectionBoxAppearance(opts) {
            opts = opts || {};
            const accent = opts.accent ?? (localStorage.getItem('berkeos_selbox_accent') || '#00AAFF');
            const opacity = opts.opacity ?? (parseInt(localStorage.getItem('berkeos_selbox_opacity')) ?? 15);
            const blur = opts.blur ?? (parseInt(localStorage.getItem('berkeos_selbox_blur')) || 0);

            const rgb = hexToRgb(accent);
            const root = document.documentElement.style;
            root.setProperty('--sel-accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
            root.setProperty('--sel-opacity', (Math.max(5, Math.min(50, opacity)) / 100).toFixed(2));
            root.setProperty('--sel-blur', Math.max(0, Math.min(40, blur)) + 'px');

            localStorage.setItem('berkeos_selbox_accent', accent);
            localStorage.setItem('berkeos_selbox_opacity', opacity);
            localStorage.setItem('berkeos_selbox_blur', blur);
        }

        function applyMusicWidgetAppearance(opts) {
            opts = opts || {};
            const accent  = opts.accent  ?? (localStorage.getItem('berkeos_musicwidget_accent') || '#20243A');
            const opacity = opts.opacity ?? (parseInt(localStorage.getItem('berkeos_musicwidget_opacity')) ?? 62);
            const blur    = opts.blur    ?? (parseInt(localStorage.getItem('berkeos_musicwidget_blur')) || 24);
            const radius  = opts.radius  ?? (parseInt(localStorage.getItem('berkeos_musicwidget_radius')) || 18);
            const width   = opts.width   ?? (parseInt(localStorage.getItem('berkeos_musicwidget_width')) || 200);
            const cover1  = opts.cover1  ?? (localStorage.getItem('berkeos_musicwidget_cover1') || '#ff8a4c');
            const cover2  = opts.cover2  ?? (localStorage.getItem('berkeos_musicwidget_cover2') || '#d1274f');
            const cover3  = opts.cover3  ?? (localStorage.getItem('berkeos_musicwidget_cover3') || '#5c1466');

            const rgb = hexToRgb(accent);
            const root = document.documentElement.style;
            root.setProperty('--mw-accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
            root.setProperty('--mw-opacity', (opacity / 100).toFixed(2));
            root.setProperty('--mw-blur', blur + 'px');
            root.setProperty('--mw-radius', radius + 'px');
            root.setProperty('--mw-width', width + 'px');
            root.setProperty('--mw-cover-1', cover1);
            root.setProperty('--mw-cover-2', cover2);
            root.setProperty('--mw-cover-3', cover3);

            localStorage.setItem('berkeos_musicwidget_accent', accent);
            localStorage.setItem('berkeos_musicwidget_opacity', opacity);
            localStorage.setItem('berkeos_musicwidget_blur', blur);
            localStorage.setItem('berkeos_musicwidget_radius', radius);
            localStorage.setItem('berkeos_musicwidget_width', width);
            localStorage.setItem('berkeos_musicwidget_cover1', cover1);
            localStorage.setItem('berkeos_musicwidget_cover2', cover2);
            localStorage.setItem('berkeos_musicwidget_cover3', cover3);
        }

        function applyClockWidgetAppearance(opts) {
            opts = opts || {};
            const accent  = opts.accent  ?? (localStorage.getItem('berkeos_clockwidget_accent') || '#000000');
            const opacity = opts.opacity ?? (parseInt(localStorage.getItem('berkeos_clockwidget_opacity')) ?? 0);
            const blur    = opts.blur    ?? (parseInt(localStorage.getItem('berkeos_clockwidget_blur')) || 0);
            const radius  = opts.radius  ?? (parseInt(localStorage.getItem('berkeos_clockwidget_radius')) || 14);
            const textColor = opts.textColor ?? (localStorage.getItem('berkeos_clockwidget_textcolor') || '#ffffff');
            const dateColor = opts.dateColor ?? (localStorage.getItem('berkeos_clockwidget_datecolor') || '#d9d9d9');
            const font      = opts.font      ?? (localStorage.getItem('berkeos_clockwidget_font') || 'default');
            const timeSize  = opts.timeSize  ?? (parseInt(localStorage.getItem('berkeos_clockwidget_timesize')) || 46);
            const timeWeight= opts.timeWeight?? (parseInt(localStorage.getItem('berkeos_clockwidget_timeweight')) || 300);

            const rgb = hexToRgb(accent);
            const root = document.documentElement.style;
            root.setProperty('--cw-accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
            root.setProperty('--cw-opacity', (opacity / 100).toFixed(2));
            root.setProperty('--cw-blur', blur + 'px');
            root.setProperty('--cw-radius', radius + 'px');
            root.setProperty('--cw-text-color', textColor);
            root.setProperty('--cw-date-color', dateColor);
            root.setProperty('--cw-font', WIDGET_FONTS[font] || WIDGET_FONTS.default);
            root.setProperty('--cw-time-size', timeSize + 'px');
            root.setProperty('--cw-time-weight', timeWeight);

            localStorage.setItem('berkeos_clockwidget_accent', accent);
            localStorage.setItem('berkeos_clockwidget_opacity', opacity);
            localStorage.setItem('berkeos_clockwidget_blur', blur);
            localStorage.setItem('berkeos_clockwidget_radius', radius);
            localStorage.setItem('berkeos_clockwidget_textcolor', textColor);
            localStorage.setItem('berkeos_clockwidget_datecolor', dateColor);
            localStorage.setItem('berkeos_clockwidget_font', font);
            localStorage.setItem('berkeos_clockwidget_timesize', timeSize);
            localStorage.setItem('berkeos_clockwidget_timeweight', timeWeight);
        }

        const WIDGET_FONTS = {
            default:   `-apple-system, "Segoe UI", sans-serif`,
            mono:      `"Courier New", ui-monospace, monospace`,
            serif:     `Georgia, "Times New Roman", serif`,
            rounded:   `"Trebuchet MS", Verdana, sans-serif`,
            condensed: `"Arial Narrow", "Segoe UI", sans-serif`,
            bold:      `"Arial Black", Impact, sans-serif`,
            elegant:   `"Segoe Script", "Brush Script MT", cursive`
        };

        function applyWeatherWidgetAppearance(opts) {
            opts = opts || {};
            const accent  = opts.accent  ?? (localStorage.getItem('berkeos_weatherwidget_accent') || '#000000');
            const opacity = opts.opacity ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_opacity')) ?? 25);
            const blur    = opts.blur    ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_blur')) || 0);
            const radius  = opts.radius  ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_radius')) || 10);
            const width   = opts.width   ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_width')) || 220);
            const textColor = opts.textColor ?? (localStorage.getItem('berkeos_weatherwidget_textcolor') || '#ffffff');
            const condColor = opts.condColor ?? (localStorage.getItem('berkeos_weatherwidget_condcolor') || '#cccccc');
            const font      = opts.font      ?? (localStorage.getItem('berkeos_weatherwidget_font') || 'default');
            const tempSize  = opts.tempSize  ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_tempsize')) || 22);
            const iconSize  = opts.iconSize  ?? (parseInt(localStorage.getItem('berkeos_weatherwidget_iconsize')) || 34);

            const rgb = hexToRgb(accent);
            const root = document.documentElement.style;
            root.setProperty('--ww-accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
            root.setProperty('--ww-opacity', (opacity / 100).toFixed(2));
            root.setProperty('--ww-blur', blur + 'px');
            root.setProperty('--ww-radius', radius + 'px');
            root.setProperty('--ww-width', width + 'px');
            root.setProperty('--ww-text-color', textColor);
            root.setProperty('--ww-cond-color', condColor);
            root.setProperty('--ww-font', WIDGET_FONTS[font] || WIDGET_FONTS.default);
            root.setProperty('--ww-temp-size', tempSize + 'px');
            root.setProperty('--ww-icon-size', iconSize + 'px');

            localStorage.setItem('berkeos_weatherwidget_accent', accent);
            localStorage.setItem('berkeos_weatherwidget_opacity', opacity);
            localStorage.setItem('berkeos_weatherwidget_blur', blur);
            localStorage.setItem('berkeos_weatherwidget_radius', radius);
            localStorage.setItem('berkeos_weatherwidget_width', width);
            localStorage.setItem('berkeos_weatherwidget_textcolor', textColor);
            localStorage.setItem('berkeos_weatherwidget_condcolor', condColor);
            localStorage.setItem('berkeos_weatherwidget_font', font);
            localStorage.setItem('berkeos_weatherwidget_tempsize', tempSize);
            localStorage.setItem('berkeos_weatherwidget_iconsize', iconSize);
        }

        function applyStartMenuAppearance(opts) {
            opts = opts || {};
            const accent  = opts.accent  ?? (localStorage.getItem('berkeos_startmenu_accent') || '#00D4FF');
            const opacity = opts.opacity ?? (parseInt(localStorage.getItem('berkeos_startmenu_opacity')) || 78);
            const blur    = opts.blur    ?? (parseInt(localStorage.getItem('berkeos_startmenu_blur')) || 42);
            const radius  = opts.radius  ?? (parseInt(localStorage.getItem('berkeos_startmenu_radius')) || 22);
            const columns = opts.columns ?? (parseInt(localStorage.getItem('berkeos_startmenu_columns')) || 2);
            const compact = (opts.compact !== undefined) ? opts.compact : (localStorage.getItem('berkeos_startmenu_compact') === 'true');

            const rgb = hexToRgb(accent);
            const root = document.documentElement.style;
            root.setProperty('--sm-accent', accent);
            root.setProperty('--sm-accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
            root.setProperty('--sm-opacity', (opacity / 100).toFixed(2));
            root.setProperty('--sm-blur', blur + 'px');
            root.setProperty('--sm-radius', radius + 'px');
            root.setProperty('--sm-columns', columns);

            const menu = document.getElementById('start-menu');
            if (menu) menu.classList.toggle('sm-compact', !!compact);

            localStorage.setItem('berkeos_startmenu_accent', accent);
            localStorage.setItem('berkeos_startmenu_opacity', opacity);
            localStorage.setItem('berkeos_startmenu_blur', blur);
            localStorage.setItem('berkeos_startmenu_radius', radius);
            localStorage.setItem('berkeos_startmenu_columns', columns);
            localStorage.setItem('berkeos_startmenu_compact', !!compact);
        }

        function addAppDesktopIcon(app) {
            const container = document.getElementById('desktop-icons');
            if (!container || document.querySelector(`.desktop-icon[data-app="${app.id}"]`)) return;
            const div = document.createElement('div');
            div.className = 'desktop-icon';
            div.dataset.app = app.id;
            div.setAttribute('onclick', app.id === 'recyclebin' ? 'openRecycleBin()' : `openApp('${app.id}')`);
            let iconHtml;
            if (app.id === 'recyclebin') {
                let full = false;
                try { full = !!(typeof VirtualFS !== 'undefined' && VirtualFS.trash && VirtualFS.trash.length > 0); } catch (e) {}
                iconHtml = `<img class="icon" src="assets/icons/apps/${full ? 'recyclebin-full' : 'recyclebin-empty'}.webp" alt="">`;
            } else if (app.icon && app.icon.startsWith('data:image')) {
                iconHtml = `<img class="icon" src="${Security.escapeHtml(app.icon)}" alt="">`;
            } else if (typeof AppIcons !== 'undefined' && AppIcons.has(app.id)) {
                iconHtml = `<img class="icon" src="${AppIcons.src(app.id)}" alt="">`;
            } else {
                iconHtml = `<span class="icon">${app.icon}</span>`;
            }
            div.innerHTML = `${iconHtml}<span class="label">${app.name}</span>`;
            container.appendChild(div);
            if (typeof window.placeNewDesktopIcon === 'function') {
                window.placeNewDesktopIcon(div);
            }
        }

        function removeAppDesktopIcon(appId, forgetPos) {
            const icon = document.querySelector(`.desktop-icon[data-app="${appId}"]`);
            if (icon) icon.remove();
            if (forgetPos && typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition(appId);
        }

        function applyWidgetVisibility() {
            const musicOn = localStorage.getItem('berkeos_widget_music_visible') !== 'false';
            const clockOn = localStorage.getItem('berkeos_widget_clock_visible') !== 'false';
            const musicEl = document.getElementById('widget-music-card');
            const clockEl = document.getElementById('widget-clock-block');
            if (musicEl) musicEl.style.display = musicOn ? '' : 'none';
            if (clockEl) clockEl.style.display = clockOn ? '' : 'none';
        }

        function toggleWidgetVisibility(which, visible) {
            localStorage.setItem(`berkeos_widget_${which}_visible`, visible ? 'true' : 'false');
            if (which === 'weather' && visible && typeof WeatherService !== 'undefined') WeatherService.activate();
            applyWidgetVisibility();
        }
