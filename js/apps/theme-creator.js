
const ThemeCreator = {
    settings: {
        blur: 10,
        opacity: 0.8,
        accentColor: '#00D4FF'
    },

    init: function() {
        const saved = localStorage.getItem('berkeos_theme_custom');
        if (saved) {
            this.settings = JSON.parse(saved);
            this.apply();
        }
    },

    apply: function() {
        const root = document.documentElement;
        root.style.setProperty('--window-blur', `${this.settings.blur}px`);
        root.style.setProperty('--window-opacity', this.settings.opacity);
        root.style.setProperty('--accent-color', this.settings.accentColor);
        localStorage.setItem('berkeos_theme_custom', JSON.stringify(this.settings));
    },

    export: function() {
        const data = JSON.stringify(this.settings);
        const blob = new Blob([data], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'berkeos-theme.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    import: function(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.settings = JSON.parse(e.target.result);
            this.apply();
            if (this._rerender) this._rerender();
            showNotification(t('themecreator.loaded_title', '✅ Tema Yüklendi'), t('themecreator.loaded_msg', 'Özel tema başarıyla uygulandı.'), '✅', true);
        };
        reader.readAsText(file);
    }
};

function setupThemeCreator(win) {
    renderThemeCreator(win);
}

function renderThemeCreator(win) {
    ThemeCreator._rerender = () => renderThemeCreator(win);
    const body = win.querySelector('.window-body');
    body.innerHTML = `
        <div style="padding:20px;color:#fff;display:flex;flex-direction:column;gap:15px;">
            <h3>🎨 ${t('appname.themecreator', 'Tema Oluşturucu')}</h3>
            
            <div>
                <label>${t('themecreator.blur_label', 'Bulanıklık (Blur):')} <span id="blur-val">${ThemeCreator.settings.blur}px</span></label>
                <input type="range" min="0" max="30" value="${ThemeCreator.settings.blur}" oninput="updateThemeProp('blur', this.value)" style="width:100%">
            </div>

            <div>
                <label>${t('themecreator.opacity_label', 'Şeffaflık (Opacity):')} <span id="op-val">${ThemeCreator.settings.opacity}</span></label>
                <input type="range" min="0.1" max="1" step="0.1" value="${ThemeCreator.settings.opacity}" oninput="updateThemeProp('opacity', this.value)" style="width:100%">
            </div>

            <div>
                <label>${t('themecreator.accent_label', 'Vurgu Rengi:')}</label>
                <input type="color" value="${ThemeCreator.settings.accentColor}" onchange="updateThemeProp('accentColor', this.value)" style="width:100%;height:40px;border:none;">
            </div>

            <div style="display:flex;gap:10px;margin-top:10px;">
                <button onclick="ThemeCreator.export()" style="flex:1;padding:8px;background:rgba(255,255,255,0.1);border:none;border-radius:4px;color:#fff;cursor:pointer;">📥 ${t('themecreator.export_btn', 'Dışa Aktar')}</button>
                <input type="file" id="theme-import" style="display:none" onchange="ThemeCreator.import(this.files[0])">
                <button onclick="document.getElementById('theme-import').click()" style="flex:1;padding:8px;background:rgba(255,255,255,0.1);border:none;border-radius:4px;color:#fff;cursor:pointer;">📤 ${t('themecreator.import_btn', 'İçe Aktar')}</button>
            </div>
        </div>
    `;
}

function updateThemeProp(prop, value) {
    ThemeCreator.settings[prop] = value;
    if (prop === 'blur') document.getElementById('blur-val').textContent = value + 'px';
    if (prop === 'opacity') document.getElementById('op-val').textContent = value;
    ThemeCreator.apply();
}
