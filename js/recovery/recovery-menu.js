
        window.RecoveryMenu = {
            openReason: 'manual',

            _hiddenWindows: [],

            open: function(reason = 'manual') {
                this.openReason = reason;
                this._hiddenWindows = [];
                document.querySelectorAll('.window').forEach(w => {
                    if (w.style.display !== 'none') {
                        this._hiddenWindows.push(w);
                        w.style.display = 'none';
                    }
                });
                const startMenu = document.getElementById('start-menu');
                if (startMenu) startMenu.classList.remove('active');
                const scr = document.getElementById('recovery-screen');
                scr.classList.remove('re-leaving');
                scr.classList.add('active');
                this._initUI();
                UpdateLog.seedIfEmpty();
                BackupManager.maybeAutoBackup();
                this.renderMain();
                this._playBoot();
                this._startStars();
            },

            close: function() {
                const scr = document.getElementById('recovery-screen');
                this._stopStars();
                if (!scr.classList.contains('active')) return;
                scr.classList.add('re-leaving');
                clearTimeout(this._leaveT);
                this._leaveT = setTimeout(() => { scr.classList.remove('active', 're-leaving'); }, 420);
            },

            _bootT: null,
            _playBoot: function() {
                const scr = document.getElementById('recovery-screen');
                const box = document.getElementById('re-boot');
                const log = document.getElementById('re-boot-log');
                const fill = document.getElementById('re-boot-fill');
                if (!scr || !box || !log || !fill) return;
                clearTimeout(this._bootT);
                const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
                const ok = t('recovery.boot_ok', 'OK');
                const skip = box.querySelector('.re-boot-skip');
                if (skip) skip.textContent = t('recovery.boot_skip', 'Enter / tıkla: atla');
                const lines = [
                    [t('recovery.boot_start', 'BerkeRE v{v} başlatılıyor').replace('{v}', (typeof CONFIG !== 'undefined' && CONFIG.version) || '7'), ''],
                    [t('recovery.boot_disk', 'Sanal disk bağlanıyor'), ok],
                    [t('recovery.boot_scan', 'Kritik sistem yolları taranıyor'), ok],
                    [t('recovery.boot_backup', 'Yedek noktaları okunuyor'), ok],
                    [t('recovery.boot_tools', 'Kurtarma araçları yükleniyor'), ok]
                ];
                log.textContent = ''; fill.style.width = '0%';
                scr.classList.add('re-booting');
                box.classList.remove('done');
                if (reduce) { scr.classList.remove('re-booting'); return; }
                let i = 0, finished = false;
                const finish = () => {
                    if (finished) return; finished = true;
                    clearTimeout(this._bootT);
                    fill.style.width = '100%';
                    box.classList.add('done');
                    scr.classList.remove('re-scanning'); void scr.offsetWidth; scr.classList.add('re-flash', 're-scanning');
                    setTimeout(() => { scr.classList.remove('re-booting'); }, 260);
                    setTimeout(() => { scr.classList.remove('re-flash', 're-scanning'); }, 1200);
                    box.removeEventListener('click', finish);
                    document.removeEventListener('keydown', onKey, true);
                };
                const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
                box.addEventListener('click', finish);
                document.addEventListener('keydown', onKey, true);
                const step = () => {
                    if (finished) return;
                    if (i >= lines.length) { this._bootT = setTimeout(finish, 280); return; }
                    const [txt, ok] = lines[i++];
                    const row = document.createElement('div');
                    const a = document.createElement('span'); a.textContent = txt;
                    row.appendChild(a);
                    if (ok) { const b = document.createElement('em'); b.textContent = ok; row.appendChild(b); }
                    log.appendChild(row);
                    fill.style.width = Math.round(i / lines.length * 100) + '%';
                    this._bootT = setTimeout(step, 150 + Math.random() * 160);
                };
                step();
            },

            _raf: 0,
            _startStars: function() {
                const c = document.getElementById('re-stars');
                if (!c || this._raf) return;
                if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                const ctx = c.getContext('2d');
                const fit = () => { c.width = c.clientWidth; c.height = c.clientHeight; };
                fit(); this._onResize = fit; window.addEventListener('resize', fit);
                const N = 70, P = [];
                for (let k = 0; k < N; k++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + .3, v: Math.random() * .00018 + .00004, a: Math.random() * .5 + .2 });
                const draw = () => {
                    const scr = document.getElementById('recovery-screen');
                    if (!scr || !scr.classList.contains('active')) { this._raf = 0; return; }
                    ctx.clearRect(0, 0, c.width, c.height);
                    const cs = getComputedStyle(scr).getPropertyValue('--re-accent').trim() || '#00D4FF';
                    ctx.fillStyle = cs;
                    for (const p of P) {
                        p.y -= p.v; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
                        ctx.globalAlpha = p.a;
                        ctx.beginPath(); ctx.arc(p.x * c.width, p.y * c.height, p.r, 0, 6.283); ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                    this._raf = requestAnimationFrame(draw);
                };
                this._raf = requestAnimationFrame(draw);
            },
            _stopStars: function() {
                if (this._raf) cancelAnimationFrame(this._raf);
                this._raf = 0;
                if (this._onResize) { window.removeEventListener('resize', this._onResize); this._onResize = null; }
            },

            _statusStrip: function() {
                const cores = navigator.hardwareConcurrency || '—';
                const mem = navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '—';
                const chip = (ic, lab, id, val) => `<div class="re-chip"><span class="re-chip-ic">${ic}</span><div><small>${lab}</small><b id="${id}">${val}</b></div></div>`;
                setTimeout(() => {
                    const clk = document.getElementById('re-st-time');
                    if (clk) { const tick = () => { const e = document.getElementById('re-st-time'); if (e) e.textContent = new Date().toLocaleTimeString(); else clearInterval(iv); }; var iv = setInterval(tick, 1000); tick(); }
                    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(r => {
                        const e = document.getElementById('re-st-disk');
                        if (e && r.quota) e.textContent = Math.round(r.usage / r.quota * 100) + '% · ' + (r.usage / 1048576).toFixed(0) + ' MB';
                    }).catch(() => {});
                }, 0);
                return `<div class="re-status">${chip('🧠', t('taskmgr.cpu', 'İşlemci'), 're-st-cpu', cores + ' ' + t('recovery.vcpu', 'vCPU'))}${chip('💾', t('taskmgr.memory', 'Bellek'), 're-st-mem', mem)}${chip('🗄️', t('recovery.storage_label', 'Depolama'), 're-st-disk', '…')}${chip('🕒', t('recovery.system_clock', 'Sistem Saati'), 're-st-time', '—')}</div>`;
            },

            _panel: function() {
                return document.getElementById('recovery-panel');
            },

            _uiReady: false,

            _initUI: function() {
                const panel = this._panel();
                const screen = document.getElementById('recovery-screen');
                if (!panel || !screen) return;

                const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
                setText('re-brand-sub', t('recovery.env_title', 'BerkeOS Kurtarma Ortamı'));
                setText('re-key-hint', t('recovery.key_hint', 'Geri / Masaüstüne dön'));
                const back = document.getElementById('re-back');
                if (back) back.querySelector('span').textContent = t('common.back', 'Geri');
                const ver = (typeof CONFIG !== 'undefined' && CONFIG.version) ? `BerkeOS v${CONFIG.version} · BerkeRE` : 'BerkeRE';
                setText('re-footer-ver', ver);

                const badge = document.getElementById('re-badge');
                if (badge) {
                    const map = {
                        manual:   ['', t('recovery.badge_manual', 'Manuel açıldı')],
                        shutdown: ['warn', t('recovery.badge_shutdown', 'Sistem kapalı')],
                        destroy:  ['bad', t('recovery.badge_crash', 'Sistem hatası')]
                    };
                    const [cls, text] = map[this.openReason] || map.manual;
                    badge.className = 're-badge' + (cls ? ' ' + cls : '');
                    badge.textContent = text;
                }

                if (this._uiReady) return;
                this._uiReady = true;

                this._observer = new MutationObserver(() => this._decorate());
                this._observer.observe(panel, { childList: true });
                this._decorate();

                document.addEventListener('keydown', (e) => {
                    if (!screen.classList.contains('active')) return;
                    const inMain = !!panel.querySelector('[data-re-main]');
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        if (!inMain) this.renderMain();
                        else if (this.openReason === 'manual') this.returnToDesktop();
                        return;
                    }
                    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('re-option')) {
                        e.preventDefault();
                        e.target.click();
                    }
                });
            },

            _decorate: function() {
                const panel = this._panel();
                const screen = document.getElementById('recovery-screen');
                if (!panel) return;
                if (this._observer) this._observer.disconnect();

                const h1 = panel.querySelector('h1');
                if (h1 && !h1.querySelector('.re-h-icon')) {
                    const txt = h1.textContent.trim();
                    const m = txt.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u);
                    if (m) {
                        h1.textContent = '';
                        const ic = document.createElement('span');
                        ic.className = 're-h-icon'; ic.textContent = m[1];
                        const tt = document.createElement('span');
                        tt.textContent = m[2];
                        h1.append(ic, tt);
                    }
                }

                const danger = !!panel.querySelector('.re-btn.danger');
                if (danger) { panel.dataset.tone = 'danger'; screen.dataset.tone = 'danger'; }
                else { delete panel.dataset.tone; delete screen.dataset.tone; }

                const inMain = !!panel.querySelector('[data-re-main]');
                const back = document.getElementById('re-back');
                if (back) back.hidden = inMain;

                panel.querySelectorAll('.re-option').forEach(o => {
                    o.setAttribute('tabindex', '0');
                    o.setAttribute('role', 'button');
                });
                const first = panel.querySelector('.re-option--hero');
                if (inMain && first && document.activeElement === document.body) {  }

                if (this._observer) this._observer.observe(panel, { childList: true });
            },

            renderMain: function() {
                const reasonText = {
                    shutdown: t('recovery.reason_shutdown', 'Sistem kapatıldı. Buradan kurtarma seçeneklerine ulaşabilir ya da masaüstüne dönebilirsiniz.'),
                    manual: t('recovery.reason_manual', 'Bir seçenek belirleyin.'),
                    destroy: t('recovery.reason_destroy', 'Kritik bir sistem dosyası eksik. Sistem Onarımı\'nı çalıştırıp BerkeOS\'u yeniden başlatın.')
                };
                const restart = (this.openReason === 'shutdown' || this.openReason === 'destroy');
                this._panel().innerHTML = `
                    <h1>${t('recovery.pick_option', 'Seçenek belirleyin')}</h1>
                    <div class="re-sub">${reasonText[this.openReason] || reasonText.manual}</div>
                    ${this._statusStrip()}
                    <div class="re-grid" data-re-main>
                        <div class="re-option re-option--hero" onclick="RecoveryMenu.returnToDesktop()">
                            <div class="re-icon">${restart ? '🔁' : '🏠'}</div>
                            <div class="re-text"><b>${restart ? t('recovery.restart_title', 'BerkeOS\'u Yeniden Başlat') : t('recovery.return_title', 'Masaüstüne Dön')}</b><span>${restart ? t('recovery.restart_desc', 'Sistemi normal şekilde başlat') : t('recovery.return_desc', 'Kaldığın yerden devam et')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="amber" onclick="RecoveryMenu.renderRepair()">
                            <div class="re-icon">🔧</div>
                            <div class="re-text"><b>${t('recovery.repair_title', 'Sistem Onarımı')}</b><span>${t('recovery.repair_desc', 'Bozuk kritik dosyaları düzeltir')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="teal" onclick="RecoveryMenu.renderDiagnostics()">
                            <div class="re-icon">🩺</div>
                            <div class="re-text"><b>${t('recovery.diag_title', 'Sistem Tanılaması')}</b><span>${t('recovery.diag_desc', 'Depolama, performans, güvenlik ve arayüz raporu')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="red" onclick="RecoveryMenu.renderResetChoice()">
                            <div class="re-icon">🔄</div>
                            <div class="re-text"><b>${t('recovery.reset_title', 'BerkeOS\'u Sıfırla')}</b><span>${t('recovery.reset_desc', 'Dosyaları tut veya her şeyi sil')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="violet" onclick="RecoveryMenu.renderRestorePoints()">
                            <div class="re-icon">⏪</div>
                            <div class="re-text"><b>${t('recovery.restore_title', 'Sistem Geri Yükleme')}</b><span>${t('recovery.restore_desc', 'Eski bir yedekten dön')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="green" onclick="RecoveryMenu.renderTerminal()">
                            <div class="re-icon">⌨️</div>
                            <div class="re-text"><b>${t('recovery.terminal_title', 'Kurtarma Terminali')}</b><span>${t('recovery.terminal_desc', 'Gelişmiş kullanıcılar için')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="slate" onclick="RecoveryMenu.renderBios()">
                            <div class="re-icon">🖥️</div>
                            <div class="re-text"><b>${t('recovery.bios_title', 'Sanal BIOS/UEFI')}</b><span>${t('recovery.bios_desc', 'Donanım ayarlarını görüntüle')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="orange" onclick="RecoveryMenu.renderUndoUpdates()">
                            <div class="re-icon">📦</div>
                            <div class="re-text"><b>${t('recovery.undo_title', 'Son Güncellemeleri Kaldır')}</b><span>${t('recovery.undo_desc', 'Son değişiklikleri geri al')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" data-tone="blue" onclick="RecoveryMenu.renderSafeMode()">
                            <div class="re-icon">🛡️</div>
                            <div class="re-text"><b>${t('recovery.safemode_title', 'Güvenli Mod\'da Başlat')}</b><span>${t('recovery.safemode_desc', 'Sadece temel modüllerle aç')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                    </div>
                `;
            },

            renderRepair: function() {
                this._panel().innerHTML = `
                    <h1>🔧 ${t('recovery.repair_title', 'Sistem Onarımı')}</h1>
                    <div class="re-sub">${t('recovery.repair_sub', 'Kritik sistem yollarını (Windows\\system32, Program Files\\BerkeOS\\config.json) tarar ve eksikse yeniden oluşturur. Kullanıcı dosyalarınıza dokunulmaz.')}</div>
                    <div id="re-repair-result"></div>
                    <div class="re-back-row">
                        <button class="re-btn primary" onclick="RecoveryMenu.runRepair()">${t('recovery.start_repair', 'Onarımı Başlat')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            runRepair: function() {
                const before = JSON.stringify(VirtualFS.brokenFeatures);
                SystemRepair.restoreCriticalPaths();
                const after = JSON.stringify(VirtualFS.brokenFeatures);
                const changed = before !== after;
                document.getElementById('re-repair-result').innerHTML = `
                    <div class="re-toast">✅ ${t('recovery.repair_done', 'Onarım tamamlandı.')} ${changed ? t('recovery.repair_recreated', 'Eksik kritik dosyalar yeniden oluşturuldu.') : t('recovery.repair_healthy', 'Kritik dosyalarda bozulma bulunamadı, sistem zaten sağlıklıydı.')}</div>
                `;
            },

            renderDiagnostics: function() {
                this._panel().innerHTML = `<h1>🩺 ${t('recovery.diag_title', 'Sistem Tanılaması')}</h1><div class="re-sub">${t('recovery.scanning', 'Taranıyor…')}</div>`;
                this.runDiagnostics();
            },

            _measureFPS: function() {
                return new Promise(resolve => {
                    let frames = 0;
                    const start = performance.now();
                    function tick(now) {
                        frames++;
                        if (now - start < 500) {
                            requestAnimationFrame(tick);
                        } else {
                            resolve(Math.max(1, Math.round(frames / ((now - start) / 1000))));
                        }
                    }
                    requestAnimationFrame(tick);
                });
            },

            runDiagnostics: async function() {
                let lsBytes = 0;
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    lsBytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
                }
                const lsLimitMB = 5;
                const lsUsedMB = (lsBytes / (1024 * 1024)).toFixed(2);
                const lsPercent = Math.min(100, Math.round((lsBytes / (lsLimitMB * 1024 * 1024)) * 100));

                let fileCount = 0, folderCount = 0;
                const walk = (node) => {
                    if (!node || node.type !== 'folder' || !node.children) return;
                    for (const child of Object.values(node.children)) {
                        if (child.type === 'folder') { folderCount++; walk(child); }
                        else fileCount++;
                    }
                };
                walk(VirtualFS.root);

                const fps = await this._measureFPS();
                const memInfo = performance.memory
                    ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MB / ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
                    : t('recovery.not_measurable', 'Bu tarayıcıda ölçülemiyor');
                const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
                const loadMs = nav ? Math.round(nav.loadEventEnd) : (performance.timing ? (performance.timing.loadEventEnd - performance.timing.navigationStart) : null);

                const hasCSP = !!document.querySelector('meta[http-equiv="Content-Security-Policy"]');
                const isHttps = location.protocol === 'https:' || location.hostname === 'localhost';
                const hasApiKeyEnc = !!localStorage.getItem('berkeos_groq_api_keys_enc') || !!localStorage.getItem('berkeos_image_api_keys_enc') || !!localStorage.getItem('berkeos_youtube_api_key_enc');

                const openWindows = document.querySelectorAll('.window').length;
                const theme = (typeof BerkeOS !== 'undefined' && BerkeOS.store?.theme) || t('recovery.unknown', 'Bilinmiyor');
                const hasWallpaper = !!(localStorage.getItem(wpKey('wallpaper_url')) || localStorage.getItem(wpKey('wallpaper_solid')));

                this._panel().innerHTML = `
                    <h1>🩺 ${t('recovery.diag_title', 'Sistem Tanılaması')}</h1>
                    <div class="re-sub">${t('recovery.scan_complete', 'Tarama tamamlandı.')}</div>
                    <div class="re-diag-grid">
                        <div class="re-diag-card">
                            <h3>💾 ${t('recovery.storage_h', 'Depolama')}</h3>
                            <div class="re-diag-row"><span>${t('recovery.localstorage_usage', 'localStorage kullanımı')}</span><span>${lsUsedMB} MB / ~${lsLimitMB} MB (%${lsPercent})</span></div>
                            <div class="re-meter ${lsPercent >= 90 ? 'bad' : lsPercent >= 70 ? 'warn' : ''}"><i style="width:${Math.max(2, lsPercent)}%"></i></div>
                            <div class="re-diag-row"><span>${t('recovery.file_count', 'Dosya sayısı')}</span><span>${fileCount}</span></div>
                            <div class="re-diag-row"><span>${t('recovery.folder_count', 'Klasör sayısı')}</span><span>${folderCount}</span></div>
                        </div>
                        <div class="re-diag-card">
                            <h3>⚡ ${t('recovery.performance_h', 'Performans')}</h3>
                            <div class="re-diag-row"><span>FPS</span><span>${fps}</span></div>
                            <div class="re-diag-row"><span>${t('recovery.memory_label', 'Bellek')}</span><span>${memInfo}</span></div>
                            ${loadMs !== null ? `<div class="re-diag-row"><span>${t('recovery.load_time', 'Sayfa yükleme süresi')}</span><span>${loadMs} ms</span></div>` : ''}
                        </div>
                        <div class="re-diag-card">
                            <h3>🛡️ ${t('recovery.security_h', 'Güvenlik')}</h3>
                            <div class="re-diag-row"><span>CSP</span><span>${hasCSP ? '✅ Aktif' : '❌ Yok'}</span></div>
                            <div class="re-diag-row"><span>${t('recovery.connection', 'Bağlantı')}</span><span>${isHttps ? '✅ ' + t('recovery.secure', 'Güvenli') : '⚠️ ' + t('recovery.insecure', 'Güvensiz')}</span></div>
                            <div class="re-diag-row"><span>${t('recovery.api_keys', 'API anahtarları')}</span><span>${hasApiKeyEnc ? '✅ ' + t('recovery.encrypted_saved', 'Şifreli kayıtlı') : t('recovery.no_saved_key', 'Kayıtlı anahtar yok')}</span></div>
                        </div>
                        <div class="re-diag-card">
                            <h3>🖥️ ${t('recovery.ui_h', 'Arayüz')}</h3>
                            <div class="re-diag-row"><span>${t('recovery.open_windows', 'Açık pencere')}</span><span>${openWindows}</span></div>
                            <div class="re-diag-row"><span>Tema</span><span>${Security.escapeHtml(String(theme))}</span></div>
                            <div class="re-diag-row"><span>${t('settings.wallpaper', 'Duvar kağıdı')}</span><span>${hasWallpaper ? '✅ ' + t('recovery.custom_set', 'Özel ayarlı') : t('common.default', 'Varsayılan')}</span></div>
                        </div>
                    </div>
                    <div class="re-back-row">
                        <button class="re-btn" onclick="RecoveryMenu.renderDiagnostics()">🔄 ${t('recovery.rescan', 'Yeniden Tara')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            renderResetChoice: function() {
                this._panel().innerHTML = `
                    <h1>🔄 ${t('recovery.reset_title', "BerkeOS'u Sıfırla")}</h1>
                    <div class="re-sub">${t('recovery.reset_sub', 'Sıfırlama şeklini seçin.')}</div>
                    <div class="re-grid" style="grid-template-columns: 1fr;">
                        <div class="re-option" onclick="RecoveryMenu.renderResetConfirm(true)">
                            <div class="re-icon">📁</div>
                            <div class="re-text"><b>${t('recovery.keep_files_title', 'Dosyalarımı Koru')}</b><span>${t('recovery.keep_files_desc', 'Sadece sistem dosyaları sıfırlanır, kullanıcı dosyaları kalır')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                        <div class="re-option" onclick="RecoveryMenu.renderResetConfirm(false)">
                            <div class="re-icon">🗑️</div>
                            <div class="re-text"><b>${t('recovery.remove_all_title', 'Her Şeyi Kaldır')}</b><span>${t('recovery.remove_all_desc', 'Fabrika ayarlarına dön, tüm veriler silinir')}</span></div>
                            <div class="re-arrow">›</div>
                        </div>
                    </div>
                    <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                `;
            },

            renderResetConfirm: function(keepFiles) {
                this._panel().innerHTML = `
                    <h1>⚠️ ${t('recovery.are_you_sure', 'Emin misiniz?')}</h1>
                    <div class="re-sub">${keepFiles
                        ? t('recovery.reset_keep_msg', 'Sistem dosyaları (Windows, Program Files) yeniden oluşturulacak. Kullanıcılar klasörünüz korunacak.')
                        : t('recovery.reset_all_msg', 'Bu işlem GERİ ALINAMAZ. Tüm dosyalar, ayarlar ve kullanıcı verileri silinecek ve BerkeOS fabrika ayarlarına dönecek.')}</div>
                    <div class="re-back-row">
                        <button class="re-btn danger" onclick="RecoveryMenu.doReset(${keepFiles})">${t('recovery.yes_reset', 'Evet, Sıfırla')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderResetChoice()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            doReset: async function(keepFiles) {
                this._panel().innerHTML = `<h1>${t('recovery.resetting', 'Sıfırlanıyor…')}</h1><div class="re-sub">${t('recovery.wait_reload', 'Lütfen bekleyin, sayfa yeniden başlatılacak.')}</div>`;
                if (keepFiles) {
                    if (VirtualFS.root.children['Windows']) delete VirtualFS.root.children['Windows'];
                    if (VirtualFS.root.children['Program Files']) delete VirtualFS.root.children['Program Files'];
                    SystemRepair.restoreCriticalPaths();
                    await VirtualFS.save();
                    setTimeout(() => location.reload(), 1200);
                } else {
                    await VirtualFS.factoryReset();
                }
            },

            renderRestorePoints: async function() {
                this._panel().innerHTML = `<h1>⏪ ${t('recovery.restore_title', 'Sistem Geri Yükleme')}</h1><div class="re-sub">${t('recovery.loading_backups', 'Yedekler yükleniyor…')}</div>`;
                const index = (await BackupManager.listIndex()).slice().reverse();
                if (!index.length) {
                    this._panel().innerHTML = `
                        <h1>⏪ ${t('recovery.restore_title', 'Sistem Geri Yükleme')}</h1>
                        <div class="re-empty">${t('recovery.no_backups', 'Henüz kayıtlı bir yedek yok. Otomatik yedekler her gün ilk açılışta oluşturulur.')}</div>
                        <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                    `;
                    return;
                }
                const items = index.map(b => `
                    <div class="re-list-item">
                        <div>
                            <div>${Security.escapeHtml(b.label)}</div>
                            <div class="re-li-meta">${Security.escapeHtml(new Date(b.date).toLocaleString(getCurrentLocale()))}${b.type === 'manual' ? ' · ' + t('rp.type_manual', 'Manuel') : b.type === 'pre-action' ? ' · ' + t('rp.type_pre', 'Güvenlik') : ''}</div>
                        </div>
                        <button class="re-btn primary" onclick="RecoveryMenu.confirmRestore('${b.id}')">${t('recovery.restore_btn', 'Geri Yükle')}</button>
                    </div>
                `).join('');
                this._panel().innerHTML = `
                    <h1>⏪ ${t('recovery.restore_title', 'Sistem Geri Yükleme')}</h1>
                    <div class="re-sub">${t('recovery.pick_backup', 'Bir yedek seçin. Seçilen tarihten sonraki değişiklikler kaybolur.')}</div>
                    <div class="re-list">${items}</div>
                    <div class="re-back-row">
                        <button class="re-btn" onclick="RecoveryMenu.manualBackup()">+ ${t('recovery.backup_now', 'Şimdi Yedek Al')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            manualBackup: async function() {
                await BackupManager.create(t('recovery.manual_backup_name', 'Manuel Yedek'), 'manual');
                this.renderRestorePoints();
            },

            confirmRestore: function(id) {
                this._panel().innerHTML = `
                    <h1>⚠️ ${t('recovery.confirm_restore_title', 'Bu yedeğe dönülsün mü?')}</h1>
                    <div class="re-sub">${t('recovery.confirm_restore_sub', 'Bu tarihten sonra yapılan tüm değişiklikler kaybolacak. Bu işlem geri alınamaz.')}</div>
                    <div class="re-back-row">
                        <button class="re-btn danger" onclick="RecoveryMenu.doRestore('${id}')">${t('recovery.yes_restore', 'Evet, Geri Yükle')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderRestorePoints()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            doRestore: async function(id) {
                this._panel().innerHTML = `<h1>${t('recovery.restoring', 'Geri yükleniyor…')}</h1><div class="re-sub">${t('recovery.please_wait', 'Lütfen bekleyin.')}</div>`;
                const ok = await BackupManager.restore(id);
                if (ok) {
                    setTimeout(() => location.reload(), 1000);
                } else {
                    this._panel().innerHTML = `<h1>❌ ${t('common.error_h', 'Hata')}</h1><div class="re-sub">${t('recovery.backup_not_found', 'Yedek bulunamadı.')}</div><div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderRestorePoints()">← ${t('common.back', 'Geri')}</button></div>`;
                }
            },

            renderTerminal: function() {
                this._panel().innerHTML = `
                    <h1>⌨️ ${t('recovery.terminal_title', 'Kurtarma Terminali')}</h1>
                    <div class="re-sub">${t('recovery.terminal_sub', 'Sadece <b>restore</b>, <b>dir</b>, <b>cd</b>, <b>exit</b> komutları çalışır.')}</div>
                    <div class="re-term-window">
                        <div class="re-term-bar"><i></i><i></i><i></i><span>BerkeRE — C:\\BerkeRE</span></div>
                        <div class="re-terminal" id="re-term-out">${t('recovery.terminal_banner', 'BerkeRE Kurtarma Terminali v1.0')}
${t('recovery.terminal_commands', 'Komutlar: restore, dir, cd &lt;klasör&gt;, exit')}
&gt; </div>
                        <div class="re-terminal-input-row">
                            <span>C:\\BerkeRE&gt;</span>
                            <input id="re-term-input" type="text" autocomplete="off" spellcheck="false" onkeydown="if(event.key==='Enter') RecoveryMenu.termExec()">
                        </div>
                    </div>
                    <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                `;
                this._termPath = ['BerkeOS'];
                setTimeout(() => document.getElementById('re-term-input').focus(), 50);
            },

            _termPath: ['BerkeOS'],

            termExec: function() {
                const input = document.getElementById('re-term-input');
                const out = document.getElementById('re-term-out');
                const raw = input.value;
                const cmd = raw.trim();
                input.value = '';
                out.textContent += raw + '\n';

                const [op, ...args] = cmd.split(' ');
                if (op === 'exit') {
                    this.renderMain();
                    return;
                } else if (op === 'restore') {
                    SystemRepair.restoreCriticalPaths();
                    out.textContent += '✅ ' + t('recovery.critical_repaired', 'Kritik sistem dosyaları onarıldı.') + '\n';
                } else if (op === 'dir') {
                    let node = VirtualFS.root;
                    for (const part of this._termPath.slice(1)) node = node.children[part];
                    const entries = node && node.children ? Object.keys(node.children) : [];
                    out.textContent += entries.length ? entries.map(e => '  ' + e).join('\n') + '\n' : '  (' + t('recovery.empty_paren', 'boş') + ')\n';
                } else if (op === 'cd') {
                    const target = args.join(' ');
                    if (!target || target === '.') {
                    } else if (target === '..') {
                        if (this._termPath.length > 1) this._termPath.pop();
                    } else {
                        let node = VirtualFS.root;
                        for (const part of this._termPath.slice(1)) node = node.children[part];
                        if (node && node.children && node.children[target] && node.children[target].type === 'folder') {
                            this._termPath.push(target);
                        } else {
                            out.textContent += t('recovery.not_found_term', null, {target}) + '\n';
                        }
                    }
                } else if (cmd === '') {
                } else {
                    out.textContent += t('recovery.unknown_cmd', null, {op}) + '\n';
                }
                out.textContent += `\nC:\\BerkeRE\\${this._termPath.slice(1).join('\\')}> `;
                out.scrollTop = out.scrollHeight;
            },

            renderBios: function() {
                this._panel().innerHTML = `
                    <h1>🖥️ ${t('recovery.bios_title', 'Sanal BIOS/UEFI')}</h1>
                    <div class="re-sub">${t('recovery.bios_sub', 'Salt okunur donanım bilgisi (BerkeOS Sanal BIOS v1.0).')}</div>
                    <div class="re-bios-grid">
                        <div class="re-bios-item"><label>${t('taskmgr.cpu', 'İşlemci')}</label><div class="re-bios-val">${hardware.cpu.model}</div></div>
                        <div class="re-bios-item"><label>${t('recovery.fan_speed', 'Fan Hızı')}</label><div class="re-bios-val">${1800 + Math.floor(Math.random()*400)} RPM</div></div>
                        <div class="re-bios-item"><label>${t('taskmgr.memory', 'Bellek')}</label><div class="re-bios-val">${hardware.ram.total} GB ${hardware.ram.speed}</div></div>
                        <div class="re-bios-item"><label>${t('recovery.storage_label', 'Depolama')}</label><div class="re-bios-val">${hardware.storage.total} GB ${hardware.storage.type}</div></div>
                        <div class="re-bios-item"><label>${t('recovery.system_clock', 'Sistem Saati')}</label><div class="re-bios-val">${new Date().toLocaleString(getCurrentLocale())}</div></div>
                        <div class="re-bios-item"><label>${t('recovery.boot_order', 'Boot Sırası')}</label><div class="re-bios-val">${t('recovery.boot_order_val', 'Sanal Disk → BerkeRE')}</div></div>
                    </div>
                    <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                `;
            },

            renderUndoUpdates: async function() {
                const log = (await UpdateLog.list()).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
                if (!log.length) {
                    this._panel().innerHTML = `
                        <h1>📦 ${t('recovery.undo_title', 'Son Güncellemeleri Kaldır')}</h1>
                        <div class="re-empty">${t('recovery.no_updates', 'Kaldırılacak güncelleme kaydı yok.')}</div>
                        <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                    `;
                    return;
                }
                const items = log.map(u => `
                    <div class="re-list-item">
                        <div><div>${UpdateManager.locTitle(u.title)}</div><div class="re-li-meta">${new Date(u.date).toLocaleDateString(getCurrentLocale())}</div></div>
                    </div>
                `).join('');
                this._panel().innerHTML = `
                    <h1>📦 ${t('recovery.undo_title', 'Son Güncellemeleri Kaldır')}</h1>
                    <div class="re-sub">${t('recovery.undo_sub', 'Son 3 güncelleme (varsayılan) listelenir. Kaldırmak istediğiniz sayıyı seçin.')}</div>
                    <div class="re-list">${items}</div>
                    <div class="re-back-row">
                        <button class="re-btn danger" onclick="RecoveryMenu.doUndoUpdates(${Math.min(3, log.length)})">${t('recovery.undo_n', null, {n: Math.min(3, log.length)})}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            doUndoUpdates: async function(count) {
                const removed = await UpdateLog.undoLast(count);
                this._panel().innerHTML = `
                    <h1>✅ ${t('common.completed', 'Tamamlandı')}</h1>
                    <div class="re-sub">${t('recovery.updates_removed', null, {count: removed.length, list: removed.map(r => UpdateManager.locTitle(r.title)).join(', ')})}</div>
                    <div class="re-back-row"><button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button></div>
                `;
            },

            renderSafeMode: function() {
                this._panel().innerHTML = `
                    <h1>🛡️ ${t('recovery.safemode_title', "Güvenli Mod'da Başlat")}</h1>
                    <div class="re-sub">${t('recovery.safemode_sub', 'BerkeOS\'u AI asistanı, widget\'lar ve ekstra modüller devre dışıyken, sadece temel masaüstü ve dosya sistemiyle açar. Sorun giderme için kullanışlıdır. Masaüstünden istediğiniz zaman kapatabilirsiniz.')}</div>
                    <div class="re-back-row">
                        <button class="re-btn primary" onclick="RecoveryMenu.enterSafeMode()">${t('recovery.start_safemode', 'Güvenli Modda Başlat')}</button>
                        <button class="re-btn" onclick="RecoveryMenu.renderMain()">← ${t('common.back', 'Geri')}</button>
                    </div>
                `;
            },

            enterSafeMode: async function() {
                await BerkeDB.set('safe_mode', true);
                this._panel().innerHTML = `<h1>${t('recovery.starting', 'Başlatılıyor…')}</h1><div class="re-sub">${t('recovery.restarting_safemode', 'Güvenli modda yeniden başlatılıyor.')}</div>`;
                setTimeout(() => location.reload(), 900);
            },

            returnToDesktop: function() {
                if (this.openReason === 'shutdown' || this.openReason === 'destroy') {
                    this._panel().innerHTML = `<h1>${t('recovery.rebooting', 'Yeniden başlatılıyor…')}</h1><div class="re-sub">${t('recovery.please_wait', 'Lütfen bekleyin.')}</div>`;
                    setTimeout(() => location.reload(), 900);
                    return;
                }
                this.close();
                this._hiddenWindows.forEach(w => { w.style.display = ''; });
                this._hiddenWindows = [];
                showNotification(t('recovery.desktop_title', '🔙 Masaüstü'), t('recovery.returned_desktop', 'BerkeOS masaüstüne dönüldü.'), '🔙');
            }
        };
