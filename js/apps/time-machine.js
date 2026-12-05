
        let TimeMachineState = { index: [], selected: 'now' };

        function setupTimeMachine(win) {
            renderTimeMachine();
        }

        async function renderTimeMachine() {
            const win = document.querySelector('.window[data-app="timemachine"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            if (!body.querySelector('.tmachine-wrap')) {
                body.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#888;font-size:13px;">⏳ ${t('tmachine.loading', 'Zaman çizelgesi yükleniyor...')}</div>`;
            }

            const index = (await BackupManager.listIndex()).slice().sort((a, b) => new Date(a.date) - new Date(b.date));
            TimeMachineState.index = index;

            const win2 = document.querySelector('.window[data-app="timemachine"]');
            if (!win2) return;
            const body2 = win2.querySelector('.window-body');

            body2.innerHTML = `
                <div class="tmachine-wrap">
                    <div class="tmachine-header">
                        <div class="tmachine-title">🌌 ${t('tmachine.title', 'Zaman Makinesi')}</div>
                        <button class="tmachine-snap-btn" onclick="timeMachineCreatePoint()">＋ ${t('tmachine.snapshot_now', 'Şimdiki Anı Kaydet')}</button>
                    </div>
                    <div class="tmachine-sub">${t('tmachine.desc', 'Bir noktaya tıkla, o andaki dosya sistemine göz at, istersen o ana geri dön.')}</div>
                    <div class="tmachine-timeline" id="tm-timeline">
                        ${index.length === 0 ? `<div class="tmachine-empty">${t('tmachine.empty', 'Henüz geçmiş bir nokta yok — ilk noktayı yukarıdan oluşturabilirsin.')}</div>` : ''}
                        ${index.map((e, i) => timeMachinePointHtml(e, i)).join('')}
                        <div class="tmachine-point tmachine-now" data-tmidx="now" onclick="timeMachineSelect('now')">
                            <div class="tmachine-dot tmachine-dot-now"></div>
                            <div class="tmachine-label">${t('tmachine.now', 'Şimdi')}</div>
                        </div>
                    </div>
                    <div class="tmachine-detail" id="tm-detail"></div>
                </div>
            `;

            timeMachineSelect('now');
        }

        function timeMachinePointHtml(entry, idx) {
            const typeIcon = { auto: '🔄', manual: '📍', 'pre-action': '🛡️' }[entry.type] || '📍';
            const d = new Date(entry.date);
            const shortDate = d.toLocaleDateString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR', { day: '2-digit', month: 'short' });
            return `
                <div class="tmachine-point" data-tmidx="${idx}" onclick="timeMachineSelect(${idx})">
                    <div class="tmachine-dot">${typeIcon}</div>
                    <div class="tmachine-label">${shortDate}</div>
                </div>
            `;
        }

        function _tmFormatSize(bytes) {
            if (!bytes) return '';
            return bytes < 1048576 ? (bytes / 1024).toFixed(0) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB';
        }

        function _tmCountFiles(node) {
            if (!node || node.type !== 'folder' || !node.children) return { files: 0, folders: 0 };
            let files = 0, folders = 0;
            Object.values(node.children).forEach(child => {
                if (child.type === 'folder') {
                    folders++;
                    const sub = _tmCountFiles(child);
                    files += sub.files;
                    folders += sub.folders;
                } else {
                    files++;
                }
            });
            return { files, folders };
        }

        async function timeMachineSelect(idx) {
            TimeMachineState.selected = idx;
            document.querySelectorAll('#tm-timeline .tmachine-point').forEach(p => p.classList.remove('active'));
            const activeEl = document.querySelector(`#tm-timeline .tmachine-point[data-tmidx="${idx}"]`);
            if (activeEl) activeEl.classList.add('active');

            const detail = document.getElementById('tm-detail');
            if (!detail) return;

            if (idx === 'now') {
                const counts = _tmCountFiles(VirtualFS.root);
                detail.innerHTML = `
                    <div class="tmachine-detail-card tmachine-detail-now">
                        <div class="tmachine-detail-title">✨ ${t('tmachine.now_title', 'Şu anki durum')}</div>
                        <div class="tmachine-detail-meta">${t('tmachine.now_desc', 'Canlı dosya sistemi — değişiklikler burada anlık yansır.')}</div>
                        <div class="tmachine-detail-stats">📄 ${counts.files} ${t('tmachine.files', 'dosya')} · 📁 ${counts.folders} ${t('tmachine.folders', 'klasör')}</div>
                    </div>
                `;
                return;
            }

            const entry = TimeMachineState.index[idx];
            if (!entry) return;
            detail.innerHTML = `<div class="tmachine-detail-card"><div class="tmachine-detail-meta">⏳ ${t('tmachine.loading_snapshot', 'Nokta inceleniyor...')}</div></div>`;

            const snapshot = await BerkeDB.get(entry.id);
            if (TimeMachineState.selected !== idx) return;

            const typeLabel = { auto: t('rp.type_auto', 'Otomatik'), manual: t('rp.type_manual', 'Manuel'), 'pre-action': t('rp.type_pre', 'Güvenlik') }[entry.type] || t('rp.type_auto', 'Otomatik');
            const counts = snapshot && snapshot.root ? _tmCountFiles(snapshot.root) : { files: 0, folders: 0 };

            detail.innerHTML = `
                <div class="tmachine-detail-card">
                    <div class="tmachine-detail-title">${Security.escapeHtml(entry.label)}</div>
                    <div class="tmachine-detail-meta">
                        <span class="tmachine-badge tmachine-badge-${entry.type}">${Security.escapeHtml(typeLabel)}</span>
                        ${new Date(entry.date).toLocaleString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR')} ${entry.size ? '· ' + _tmFormatSize(entry.size) : ''}
                    </div>
                    <div class="tmachine-detail-stats">📄 ${counts.files} ${t('tmachine.files', 'dosya')} · 📁 ${counts.folders} ${t('tmachine.folders', 'klasör')}</div>
                    <div class="tmachine-detail-actions">
                        <button class="tmachine-restore-btn" onclick="restoreFromPoint('${entry.id}')">↩️ ${t('tmachine.restore', 'Bu Ana Dön')}</button>
                        <button class="tmachine-del-btn" onclick="timeMachineDeletePoint('${entry.id}')" title="${t('rp.delete', 'Sil')}">🗑️</button>
                    </div>
                </div>
            `;
        }

        async function timeMachineCreatePoint() {
            const name = prompt(t('tmachine.snapshot_prompt', 'Nokta için bir ad ver (isteğe bağlı):'), t('tmachine.snapshot_default_name', 'Zaman Makinesi Noktası'));
            if (name === null) return;
            await BackupManager.create(name || t('tmachine.snapshot_default_name', 'Zaman Makinesi Noktası'), 'manual');
            showNotification(t('tmachine.title', '🌌 Zaman Makinesi'), t('tmachine.snapshot_created', 'Şu anki durum zaman çizelgesine eklendi.'), '🌌', true);
            renderTimeMachine();
        }

        async function timeMachineDeletePoint(id) {
            const ok = await osDialog({
                icon: '🗑️',
                title: t('rp.delete_title', 'Bu nokta silinsin mi?'),
                buttons: [
                    { label: t('rp.cancel', 'Vazgeç'), value: false },
                    { label: t('rp.delete', 'Sil'), value: true, variant: 'danger' }
                ],
                cancelValue: false
            });
            if (!ok) return;
            await BackupManager.remove(id);
            renderTimeMachine();
            if (document.getElementById('rp-list')) refreshRestorePointList();
        }
