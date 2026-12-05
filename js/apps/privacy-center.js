function setupPrivacyCenter(win) {
    const body = win.querySelector('.window-body');
    body.style.padding = '0';
    body.innerHTML = `
        <div class="settings-content" id="privacy-center-content" style="padding:16px;overflow-y:auto;height:100%;box-sizing:border-box;">
            <p style="color:#888;font-size:12px;margin:0 0 12px;">${t('privacy.intro', 'Kamera, mikrofon, ekran ve konum izinleri buradan yönetilir. Bu, Ayarlar > Gizlilik ve Güvenlik ile AYNI izin kaydını kullanır.')}</p>
            ${(typeof AppPermissions !== 'undefined') ? AppPermissions.renderPanelHtml() : ''}
            <div class="settings-section" id="privacy-storage-section" style="margin-top:16px;"></div>
        </div>
    `;
    if (typeof AppPermissions !== 'undefined') {
        AppPermissions.wirePanel(document.getElementById('privacy-center-content'));
    }
    renderPrivacyStorageSection();
}

async function renderPrivacyStorageSection() {
    const host = document.getElementById('privacy-storage-section');
    if (!host || typeof AppPackageManager === 'undefined') return;
    const apps = await AppPackageManager.getInstalledApps();
    const esc = Security.escapeHtml;
    if (!apps.length) {
        host.innerHTML = `
            <h4>${IconSettings.render('save', {size:16})} ${t('privacy.storage_h', 'Depolama / Dosyalar')}</h4>
            <p class="gi-hint" style="color:#888;">${t('privacy.storage_empty', 'Kurulu bir uygulama paketi (.bko) yok.')}</p>`;
        return;
    }
    const rows = apps.map(entry => {
        const m = entry.manifest;
        const perms = (m.permissions || []).length ? esc(m.permissions.join(', ')) : t('pkg.no_permissions', 'İzin istemiyor');
        const types = (m.fileTypes || []).length ? esc(m.fileTypes.join(', ')) : '-';
        const schemes = (m.urlSchemes || []).length ? esc(m.urlSchemes.join(', ')) : '-';
        return `
            <div class="perm-card">
                <div class="perm-card-title">📦 ${esc(m.name)} <span style="opacity:0.6;font-weight:400;">v${esc(m.version)}</span></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('privacy.declared_perms', 'Beyan edilen izinler')}</span><span class="perm-sub">${perms}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('privacy.file_access', 'Dosya erişimi (kendi klasörü)')}</span><span class="perm-sub">/Applications/${esc(m.id)}/</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('privacy.file_types', 'İlişkilendirdiği türler')}</span><span class="perm-sub">${types}</span></div></div>
                <div class="perm-row"><div class="perm-row-main"><span class="perm-kind">${t('privacy.url_schemes', 'URL şemaları')}</span><span class="perm-sub">${schemes}</span></div></div>
            </div>`;
    }).join('');
    host.innerHTML = `
        <h4>${IconSettings.render('save', {size:16})} ${t('privacy.storage_h', 'Depolama / Dosyalar')}</h4>
        <p style="color:#888;font-size:12px;">${t('privacy.storage_desc', 'Uygulama paketleri sadece kendi klasörlerine yazabilir; sandbox içinde çalışırlar ve doğrudan dosya sistemine erişemezler.')}</p>
        <div class="perm-cards">${rows}</div>`;
}
