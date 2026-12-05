
        function setupWallpaperEditor(win) {
            renderWallpaperEditor(win);
        }

        function renderWallpaperEditor(win) {
            const body = win.querySelector('.window-body');
            const savedUrl = localStorage.getItem(wpKey('wallpaper_url')) || '';
            const filters = JSON.parse(localStorage.getItem(wpKey('wallpaper_filters')) || '{"blur":0,"brightness":100,"contrast":100,"hue":0}');

            body.innerHTML = `
                <div style="padding:16px;color:#fff;height:100%;overflow:auto;">
                    <div style="margin-bottom:16px;">
                        <label>${t('wallpaperedit.url_label', 'Görsel URL:')}</label>
                        <input type="text" id="wp-url" value="${savedUrl}" placeholder="https://..." style="width:100%;padding:8px;background:rgba(255,255,255,0.1);border:none;border-radius:4px;color:#fff;margin-top:4px;">
                    </div>
                    
                    <div style="display:grid;gap:12px;">
                        ${['blur', 'brightness', 'contrast', 'hue'].map(f => `
                            <div>
                                <label style="display:flex;justify-content:space-between;">
                                    ${f.charAt(0).toUpperCase() + f.slice(1)}
                                    <span id="val-${f}">${filters[f]}</span>
                                </label>
                                <input type="range" id="wp-${f}" min="${f === 'blur' ? 0 : 0}" max="${f === 'blur' ? 20 : 200}" value="${filters[f]}" style="width:100%;">
                            </div>
                        `).join('')}
                    </div>

                    <button onclick="applyWallpaperSettings()" style="margin-top:20px;width:100%;padding:10px;background:#00D4FF;border:none;border-radius:4px;color:#000;font-weight:bold;cursor:pointer;">${t('wallpaperedit.apply_btn', 'Duvar Kağıdı Yap')}</button>
                </div>
            `;

            ['blur', 'brightness', 'contrast', 'hue'].forEach(f => {
                const el = document.getElementById(`wp-${f}`);
                el.oninput = () => {
                    document.getElementById(`val-${f}`).textContent = el.value;
                };
            });
        }

        function applyWallpaperSettings() {
            const url = document.getElementById('wp-url').value;
            const filters = {
                blur: document.getElementById('wp-blur').value,
                brightness: document.getElementById('wp-brightness').value,
                contrast: document.getElementById('wp-contrast').value,
                hue: document.getElementById('wp-hue').value
            };

            localStorage.setItem(wpKey('wallpaper_url'), url);
            localStorage.setItem(wpKey('wallpaper_filters'), JSON.stringify(filters));
            
            const bg = document.getElementById('bg-container');
            if (bg) {
                bg.style.backgroundImage = `url("${url}")`;
                bg.style.filter = `blur(${filters.blur}px) brightness(${filters.brightness}%) contrast(${filters.contrast}%) hue-rotate(${filters.hue}deg)`;
            }
            showNotification(t('wallpaperedit.applied_title', '🖼️ Uygulandı'), t('wallpaperedit.applied_msg', 'Duvar kağıdı ayarları güncellendi.'), '🖼️', true);
        }
