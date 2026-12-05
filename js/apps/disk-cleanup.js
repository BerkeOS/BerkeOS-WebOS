
        function openDiskCleanupWizard() {
            const overlay = document.createElement('div');
            overlay.id = 'disk-cleanup-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:99995;display:flex;align-items:center;justify-content:center;';
            overlay.innerHTML = `
                <div class="glass" style="width:380px;padding:24px;border-radius:16px;text-align:center;">
                    <div style="font-size:36px;margin-bottom:8px;">🧹</div>
                    <div style="font-size:16px;color:#fff;font-weight:600;margin-bottom:6px;">${t('diskcleanup.title', 'Disk Temizlik Sihirbazı')}</div>
                    <div style="font-size:12.5px;color:#9aa4b2;margin-bottom:16px;" id="dcw-status">${t('diskcleanup.scanning', 'Geçici dosyalar ve çöp kutusu taranıyor…')}</div>
                    <div style="height:8px;background:rgba(255,255,255,0.08);border-radius:6px;overflow:hidden;margin-bottom:16px;">
                        <div id="dcw-bar" style="height:100%;width:0%;background:#00D4FF;transition:width 0.4s;"></div>
                    </div>
                    <button id="dcw-close" onclick="document.getElementById('disk-cleanup-overlay').remove()" style="padding:8px 20px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#fff;cursor:pointer;display:none;">${t('common.close', 'Kapat')}</button>
                </div>
            `;
            document.body.appendChild(overlay);
            if (typeof BackupManager !== 'undefined' && VirtualFS.trash && VirtualFS.trash.length) {
                BackupManager.beforeRiskyAction(t('rp.pre_cleanup', 'Disk temizliği öncesi'));
            }
            const bar = document.getElementById('dcw-bar');
            const status = document.getElementById('dcw-status');
            let progress = 0;
            const steps = [
                t('diskcleanup.step_temp', 'Geçici dosyalar taranıyor…'),
                t('diskcleanup.step_cache', 'Önbellek analiz ediliyor…'),
                t('diskcleanup.step_trash', 'Çöp kutusu kontrol ediliyor…'),
                t('diskcleanup.step_defrag', 'Disk birleştiriliyor (simülasyon)…'),
                t('diskcleanup.step_finish', 'Tamamlanıyor…')
            ];
            let stepIdx = 0;
            const interval = setInterval(() => {
                progress += 20;
                bar.style.width = progress + '%';
                if (stepIdx < steps.length) status.textContent = steps[stepIdx++];
                if (progress >= 100) {
                    clearInterval(interval);
                    const trashCount = VirtualFS.trash.length;
                    VirtualFS.emptyTrash();
                    const freedMB = (trashCount * 3 + Math.random() * 40).toFixed(1);
                    status.textContent = `✅ ${t('diskcleanup.done', null, {mb: freedMB})}`;
                    document.getElementById('dcw-close').style.display = 'inline-block';
                    if (document.querySelector('.window[data-app="explorer"]')) renderExplorer();
                }
            }, 550);
        }
