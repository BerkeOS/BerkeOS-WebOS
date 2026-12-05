
const InstalledGames = {
    list: [],

    async load() {
        const saved = await BerkeDB.get('installed_games');
        this.list = Array.isArray(saved) ? saved : [];
        const migrated = await BerkeDB.get('installed_games_sanitized_v1');
        if (!migrated && this.list.length) {
            this.list.forEach(g => {
                g.name = Security.escapeHtml(g.name);
                g.icon = Security.escapeHtml(g.icon);
                g.description = Security.escapeHtml(g.description);
                g.author = Security.escapeHtml(g.author);
            });
            await this.save();
        }
        if (!migrated) await BerkeDB.set('installed_games_sanitized_v1', true);
    },

    async save() {
        await BerkeDB.set('installed_games', this.list);
    },

    get(id) {
        return this.list.find(g => g.id === id);
    },

    async add(game) {
        this.list.push(game);
        await this.save();
    },

    async remove(id) {
        this.list = this.list.filter(g => g.id !== id);
        await this.save();
        const app = BerkeDW.apps.find(a => a.id === id);
        if (app) BerkeDW.apps = BerkeDW.apps.filter(a => a.id !== id);
        const icon = document.querySelector(`.desktop-icon[data-app="${id}"]`);
        if (icon) icon.remove();
        if (typeof window.forgetDesktopIconPosition === 'function') window.forgetDesktopIconPosition(id);
        const win = document.querySelector(`.window[data-app="${id}"]`);
        if (win) closeWindow(win);
        try { if (typeof renderStartApps === 'function') renderStartApps(); } catch (e) {}
        try {
            ['berkeos_w11_pins', 'berkeos_w11_start_pins', 'berkeos_apple_dock_pins', 'berkeos_tb_pins', 'berkeos_startup_apps'].forEach(base => {
                const k = (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(base) : base;
                const raw = localStorage.getItem(k); if (!raw) return;
                const arr = JSON.parse(raw);
                if (Array.isArray(arr) && arr.includes(id)) localStorage.setItem(k, JSON.stringify(arr.filter(x => x !== id)));
            });
        } catch (e) {}
    },

    async restoreAll() {
        await this.load();
        this.list.forEach(game => {
            if (!BerkeDW.apps.find(a => a.id === game.id)) {
                BerkeDW.apps.push({
                    id: game.id, name: game.name, icon: game.icon,
                    category: 'Oyun', installed: true
                });
            }
            addGameDesktopIcon(game);
        });
    }
};

function addGameDesktopIcon(game) {
    const container = document.getElementById('desktop-icons');
    if (!container || document.querySelector(`.desktop-icon[data-app="${game.id}"]`)) return;
    const div = document.createElement('div');
    div.className = 'desktop-icon';
    div.dataset.app = game.id;
    div.setAttribute('onclick', `openApp('${game.id}')`);
    const iconHtml = (game.icon && game.icon.startsWith('data:image'))
        ? `<img class="icon" src="${Security.escapeHtml(game.icon)}" alt="">`
        : `<span class="icon">${game.icon}</span>`;
    div.innerHTML = `${iconHtml}<span class="label">${game.name}</span>`;
    container.appendChild(div);
    if (typeof window.placeNewDesktopIcon === 'function') {
        window.placeNewDesktopIcon(div);
    }
}

const GameInstaller = {
    step: 1,
    totalSteps: 4,
    data: {
        rawContent: '',
        sourceType: null,
        fileName: '',
        detectedLibs: [],
        wrappedHtml: '',
        name: '',
        icon: '🎮',
        description: '',
        author: '',
        testPassed: false
    },

    KNOWN_LIBS: [
        { key: 'phaser',  test: /\bPhaser\.|new Phaser\b/i, url: 'https://cdn.jsdelivr.net/npm/phaser@3.70.0/dist/phaser.min.js', label: 'Phaser' },
        { key: 'p5',      test: /\bfunction\s+setup\s*\(|\bcreateCanvas\s*\(/,     url: 'https://cdn.jsdelivr.net/npm/p5@1.9.0/lib/p5.min.js', label: 'p5.js' },
        { key: 'pixi',    test: /\bPIXI\./,                                          url: 'https://cdn.jsdelivr.net/npm/pixi.js@7.x/dist/pixi.min.js', label: 'PixiJS' },
        { key: 'three',   test: /\bTHREE\./,                                         url: 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', label: 'Three.js' },
        { key: 'matter',  test: /\bMatter\./,                                        url: 'https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js', label: 'Matter.js' },
        { key: 'konva',   test: /\bKonva\./,                                         url: 'https://cdn.jsdelivr.net/npm/konva@9/konva.min.js', label: 'Konva' },
        { key: 'jquery',  test: /\$\(document\)\.ready|\bjQuery\(/,                  url: 'https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js', label: 'jQuery' }
    ],

    open() {
        this.step = 1;
        this.data = {
            rawContent: '', sourceType: null, fileName: '', detectedLibs: [],
            wrappedHtml: '', name: '', icon: '🎮', description: '', author: '',
            testPassed: false
        };
        document.getElementById('game-installer-modal').classList.add('active');
        this.render();
    },

    close() {
        document.getElementById('game-installer-modal').classList.remove('active');
    },

    next() {
        if (!this.validateStep(this.step)) return;
        if (this.step === 1) this.analyzeContent();
        if (this.step < this.totalSteps) this.step++;
        this.render();
    },

    back() {
        if (this.step > 1) this.step--;
        this.render();
    },

    validateStep(step) {
        if (step === 1 && !this.data.rawContent.trim()) {
            showNotification(t('gameinstaller.missing_content_title', '❌ Eksik içerik'), t('gameinstaller.missing_content_msg', 'Önce bir dosya yükle ya da kod yapıştır.'), '❌');
            return false;
        }
        if (step === 2 && !this.data.name.trim()) {
            showNotification(t('gameinstaller.missing_name_title', '❌ Eksik isim'), t('gameinstaller.missing_name_msg', 'Oyuna bir isim vermelisin.'), '❌');
            return false;
        }
        return true;
    },

    handleFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.data.rawContent = e.target.result;
            this.data.fileName = file.name;
            if (!this.data.name) {
                this.data.name = file.name.replace(/\.(js|html?)$/i, '');
            }
            this.render();
        };
        reader.readAsText(file);
    },

    analyzeContent() {
        const raw = this.data.rawContent;
        const isFullHtml = /<html[\s>]|<!DOCTYPE html/i.test(raw);
        this.data.sourceType = isFullHtml ? 'html' : 'js';

        this.data.detectedLibs = this.KNOWN_LIBS.filter(lib => lib.test.test(raw));

        if (isFullHtml) {
            let html = raw;
            const libsToInject = this.data.detectedLibs
                .filter(lib => !new RegExp(lib.key, 'i').test(html.match(/<head[\s\S]*?<\/head>/i)?.[0] || ''))
                .map(lib => `<script src="${lib.url}"></script>`).join('\n');
            if (libsToInject && /<head[^>]*>/i.test(html)) {
                html = html.replace(/<head([^>]*)>/i, `<head$1>\n${libsToInject}`);
            }
            this.data.wrappedHtml = html;
        } else {
            const libTags = this.data.detectedLibs.map(lib => `    <script src="${lib.url}"></script>`).join('\n');
            this.data.wrappedHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#111;
    display:flex;align-items:center;justify-content:center;font-family:sans-serif;}
  canvas{max-width:100%;max-height:100%;}
</style>
${libTags}
</head>
<body>
<canvas id="gameCanvas" width="800" height="600"></canvas>
<script>
window.onerror = function(msg, src, line) {
  parent.postMessage({ berkeosGameError: true, message: msg + ' (' + ${JSON.stringify(t('gameinstaller.line_word', 'satır'))} + ' ' + line + ')' }, '*');
};
try {
${raw}
} catch (e) {
  parent.postMessage({ berkeosGameError: true, message: e.message }, '*');
}
</script>
</body>
</html>`;
        }
    },

    async runTest() {
        const frame = document.getElementById('gi-preview-frame');
        const statusEl = document.getElementById('gi-test-status');
        if (!frame || !statusEl) return;
        statusEl.textContent = '⏳ Test ediliyor...';
        statusEl.className = 'gi-test-status pending';
        this.data.testPassed = false;

        const handler = (e) => {
            if (e.source !== frame.contentWindow) return;
            if (e.data && e.data.berkeosGameError) {
                statusEl.textContent = '❌ Hata: ' + e.data.message;
                statusEl.className = 'gi-test-status error';
                window.removeEventListener('message', handler);
            }
        };
        window.addEventListener('message', handler);

        frame.srcdoc = window.BerkeSandboxShim ? BerkeSandboxShim.inject(this.data.wrappedHtml) : this.data.wrappedHtml;

        setTimeout(() => {
            window.removeEventListener('message', handler);
            if (statusEl.className.includes('pending')) {
                statusEl.textContent = t('gameinstaller.no_errors', '✅ Hata görülmedi, çalışıyor gibi.');
                statusEl.className = 'gi-test-status ok';
                this.data.testPassed = true;
            }
        }, 1500);
    },

    async install() {
        const slug = 'game_' + this.data.name.toLowerCase()
            .replace(/[^a-z0-9ğüşıöç]+/gi, '_').replace(/^_+|_+$/g, '') + '_' + Date.now().toString(36);

        const game = {
            id: slug,
            name: Security.escapeHtml(this.data.name),
            icon: Security.escapeHtml(this.data.icon),
            description: Security.escapeHtml(this.data.description),
            author: Security.escapeHtml(this.data.author),
            html: this.data.wrappedHtml,
            createdAt: new Date().toISOString()
        };

        await InstalledGames.add(game);
        BerkeDW.apps.push({ id: slug, name: game.name, icon: game.icon, category: 'Oyun', installed: true });
        addGameDesktopIcon(game);

        showNotification(t('gameinstaller.installed_title', '🎮 Kuruldu!'), t('gameinstaller.installed_msg', null, {name: game.name}), '🎮');
        this.close();
    },

    render() {
        const body = document.getElementById('gi-body');
        const stepLabel = document.getElementById('gi-step-label');
        if (!body) return;
        stepLabel.textContent = t('gameinstaller.step_label', null, {step: this.step, total: this.totalSteps});

        if (this.step === 1) body.innerHTML = this.renderStep1();
        else if (this.step === 2) body.innerHTML = this.renderStep2();
        else if (this.step === 3) body.innerHTML = this.renderStep3();
        else body.innerHTML = this.renderStep4();

        const titleEl = document.getElementById('gi-title'); if (titleEl) titleEl.textContent = '🎮 ' + t('gameinstaller.title', 'Oyun Kur');
        const backBtn = document.getElementById('gi-back-btn');
        backBtn.textContent = t('gameinstaller.back_btn', '← Geri');
        const nextBtn = document.getElementById('gi-next-btn');
        backBtn.style.visibility = this.step === 1 ? 'hidden' : 'visible';
        nextBtn.textContent = this.step === this.totalSteps ? '🎮 ' + t('gameinstaller.install_btn', 'Kur') : t('gameinstaller.next_btn', 'İleri →');
        nextBtn.onclick = this.step === this.totalSteps ? () => this.install() : () => this.next();

        if (this.step === 3) this.runTest();
    },

    renderStep1() {
        return `
            <h3>1. ${t('gameinstaller.step1_h', 'Oyun Dosyasını Getir')}</h3>
            <p class="gi-hint">${t('gameinstaller.step1_hint', 'İnternetten bulduğun bir <b>.js</b> veya <b>.html</b> oyun dosyasını yükle, ya da kodu doğrudan aşağıya yapıştır.')}</p>
            <input type="file" id="gi-file-input" accept=".js,.html,.htm" style="margin-bottom:10px;"
                onchange="if(this.files[0]) GameInstaller.handleFile(this.files[0])">
            <textarea id="gi-code-paste" placeholder="${t('gameinstaller.paste_placeholder', '...veya kodu buraya yapıştır')}"
                style="width:100%;height:180px;font-family:monospace;font-size:12px;box-sizing:border-box;"
                oninput="GameInstaller.data.rawContent=this.value">${Security.escapeHtml(this.data.rawContent)}</textarea>
            ${this.data.fileName ? `<p class="gi-hint">📄 ${t('gameinstaller.uploaded', 'Yüklendi:')} ${Security.escapeHtml(this.data.fileName)}</p>` : ''}
        `;
    },

    renderStep2() {
        const libs = this.data.detectedLibs.length
            ? this.data.detectedLibs.map(l => `<span class="gi-lib-tag">${l.label}</span>`).join(' ')
            : `<span class="gi-hint">${t('gameinstaller.no_lib_detected', 'Bilinen bir kütüphane algılanmadı (saf JS/HTML).')}</span>`;
        return `
            <h3>2. ${t('gameinstaller.step2_h', 'Oyun Bilgileri')}</h3>
            <p class="gi-hint">${t('gameinstaller.detected_type', 'Algılanan tür:')} <b>${this.data.sourceType === 'html' ? t('gameinstaller.full_html', 'Tam HTML sayfası') : t('gameinstaller.raw_js', 'Ham JS (otomatik sarmalandı)')}</b></p>
            <p class="gi-hint">${t('gameinstaller.detected_libs', 'Algılanan kütüphaneler:')} ${libs}</p>
            <label>${t('gameinstaller.game_name', 'Oyun Adı')}</label>
            <input type="text" value="${Security.escapeHtml(this.data.name)}" oninput="GameInstaller.data.name=this.value" placeholder="${t('gameinstaller.name_placeholder', 'Örn: Uzay Savaşı')}">
            <label>${t('gameinstaller.icon_label', 'İkon')}</label>
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">
                <div id="gi-icon-preview" style="width:48px;height:48px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:26px;background:rgba(255,255,255,0.05);border-radius:8px;overflow:hidden;">
                    ${this.data.icon && this.data.icon.startsWith('data:image') ? `<img src="${this.data.icon}" style="width:100%;height:100%;object-fit:cover;">` : Security.escapeHtml(this.data.icon || '🎮')}
                </div>
                <input id="gi-icon-emoji-input" type="text" value="${this.data.icon && this.data.icon.startsWith('data:image') ? '' : Security.escapeHtml(this.data.icon)}" maxlength="4" oninput="GameInstaller.setEmojiIcon(this.value)" placeholder="🎮" style="width:70px;">
                <button type="button" onclick="GameInstaller.pickIconImage()" style="padding:8px 12px;font-size:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#ccc;cursor:pointer;">🖼️ ${t('gameinstaller.upload_image', 'Resim Yükle')}</button>
            </div>
            <p class="gi-hint">${t('gameinstaller.emoji_hint', 'Emoji yazabilir ya da kendi resmini yükleyebilirsin (otomatik 128×128\'e kırpılır).')}</p>
            <label>${t('gameinstaller.description_label', 'Açıklama')}</label>
            <textarea oninput="GameInstaller.data.description=this.value" placeholder="${t('gameinstaller.description_placeholder', 'Kısa açıklama (opsiyonel)')}">${Security.escapeHtml(this.data.description)}</textarea>
            <label>${t('gameinstaller.author_label', 'Yazar (opsiyonel)')}</label>
            <input type="text" value="${Security.escapeHtml(this.data.author)}" oninput="GameInstaller.data.author=this.value" placeholder="${t('gameinstaller.author_placeholder', 'Kaynak / yazar')}">
        `;
    },

    setEmojiIcon(value) {
        this.data.icon = value;
        this.updateIconPreview();
    },

    pickIconImage() {
        let input = document.getElementById('gi-icon-file-input');
        if (!input) {
            input = document.createElement('input');
            input.type = 'file';
            input.id = 'gi-icon-file-input';
            input.accept = 'image/*';
            input.style.display = 'none';
            document.body.appendChild(input);
        }
        input.value = '';
        input.onchange = () => {
            const file = input.files && input.files[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
                showNotification(t('gameinstaller.icon_title', '⚠️ İkon'), t('gameinstaller.select_image_file', 'Lütfen bir görsel dosyası seç.'), '⚠️');
                return;
            }
            if (file.size > 8 * 1024 * 1024) {
                showNotification(t('gameinstaller.icon_title', '⚠️ İkon'), t('gameinstaller.image_too_large', 'Görsel çok büyük (maks. 8 MB).'), '⚠️');
                return;
            }
            const reader = new FileReader();
            reader.onerror = () => showNotification(t('gameinstaller.icon_error_title', '❌ İkon'), t('gameinstaller.file_read_failed', 'Dosya okunamadı.'), '❌');
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => showNotification(t('gameinstaller.icon_error_title', '❌ İkon'), t('gameinstaller.image_open_failed', 'Görsel açılamadı.'), '❌');
                img.onload = () => {
                    const size = 128;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const scale = Math.max(size / img.width, size / img.height);
                    const w = img.width * scale, h = img.height * scale;
                    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
                    GameInstaller.data.icon = canvas.toDataURL('image/png');
                    GameInstaller.updateIconPreview();
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        };
        input.click();
    },

    updateIconPreview() {
        const preview = document.getElementById('gi-icon-preview');
        const isImage = this.data.icon && this.data.icon.startsWith('data:image');
        if (preview) {
            preview.innerHTML = isImage
                ? `<img src="${Security.escapeHtml(this.data.icon)}" style="width:100%;height:100%;object-fit:cover;">`
                : Security.escapeHtml(this.data.icon || '🎮');
        }
        const emojiInput = document.getElementById('gi-icon-emoji-input');
        if (emojiInput) emojiInput.value = isImage ? '' : this.data.icon;
    },

    renderStep3() {
        return `
            <h3>3. ${t('gameinstaller.step3_h', 'Test Et')}</h3>
            <p class="gi-hint">${t('gameinstaller.step3_hint', 'Oyun aşağıda korumalı (sandbox) bir alanda çalıştırılıyor. Hata varsa göreceksin.')}</p>
            <div id="gi-test-status" class="gi-test-status pending">⏳ ${t('gameinstaller.testing', 'Test ediliyor...')}</div>
            <iframe id="gi-preview-frame" sandbox="allow-scripts" style="width:100%;height:280px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:#111;"></iframe>
            <p class="gi-hint">${t('gameinstaller.step3_hint2', 'Hata görsen bile devam edip kurabilirsin — bazı oyunlar sadece klavye/mouse olayı geldiğinde çalışır ve önizlemede zararsız hata gösterebilir.')}</p>
        `;
    },

    renderStep4() {
        return `
            <h3>4. ${t('gameinstaller.step4_h', 'Özet')}</h3>
            <div class="gi-summary">
                <div class="gi-summary-icon">${this.data.icon && this.data.icon.startsWith('data:image') ? `<img src="${this.data.icon}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;vertical-align:middle;">` : Security.escapeHtml(this.data.icon)}</div>
                <div>
                    <div class="gi-summary-name">${Security.escapeHtml(this.data.name)}</div>
                    <div class="gi-hint">${Security.escapeHtml(this.data.description) || t('gameinstaller.no_description', 'Açıklama yok')}</div>
                    ${this.data.author ? `<div class="gi-hint">${t('gameinstaller.author_prefix', 'Yazar:')} ${Security.escapeHtml(this.data.author)}</div>` : ''}
                </div>
            </div>
            <p class="gi-hint">${t('gameinstaller.step4_hint', '"Kur" butonuna basınca masaüstüne bir ikon eklenecek ve BerkeDW Market / Başlat menüsü aramasında görünecek.')}</p>
        `;
    }
};


