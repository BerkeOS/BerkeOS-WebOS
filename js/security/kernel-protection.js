
        function handleCriticalFileConsequence(feature) {
            switch (feature) {
                case 'kernel':
                    simulateKernelPanic(t('kernel.panic_kernel', 'kernel.bin bulunamadı. Sistem çekirdeği yüklenemiyor.'));
                    break;
                case 'hal':
                    simulateKernelPanic(t('kernel.panic_hal', 'hal.dll bulunamadı. Donanım iletişimi koptu.'));
                    break;
                case 'display':
                    simulateGUICrash();
                    break;
                case 'network':
                    showNotification(t('kernel.network_error_title', '📡 Ağ Hatası'), t('kernel.network_error_msg', 'network.drv eksik — internet bağlantısı ve tarayıcı çalışmayabilir.'), '📡');
                    break;
                case 'audio':
                    showNotification(t('kernel.audio_error_title', '🔇 Ses Hatası'), t('kernel.audio_error_msg', 'audio.drv eksik — müzik ve sesler çalışmayabilir.'), '🔇');
                    break;
                case 'input':
                    showNotification(t('kernel.input_error_title', '⌨️ Giriş Hatası'), t('kernel.input_error_msg', 'input.drv eksik — bazı klavye/fare olayları algılanamayabilir.'), '⌨️');
                    break;
            }
        }

        function simulateKernelPanic(reason, opts) {
            opts = opts || {};
            if (document.getElementById('kernel-panic-overlay')) return;
            const overlay = document.createElement('div');
            overlay.id = 'kernel-panic-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;'
                + 'font-family:"Segoe UI","Inter",system-ui,sans-serif;color:#eef2f7;overflow:hidden;'
                + 'background:radial-gradient(ellipse at 20% 15%,rgba(255,71,87,0.22),transparent 55%),radial-gradient(ellipse at 85% 90%,rgba(0,120,255,0.22),transparent 55%),#070910;';
            const ver = (typeof CONFIG !== 'undefined' && CONFIG.version) ? CONFIG.version : '';
            const code = opts.code || (/hal/i.test(String(reason)) ? 'HAL_INITIALIZATION_FAILED' : 'KERNEL_IMAGE_NOT_FOUND');
            overlay.innerHTML = `
                <div style="width:min(560px,100%);background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);border-radius:20px;padding:32px 30px 24px;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);box-shadow:0 20px 60px rgba(0,0,0,0.55);">
                    <div style="display:flex;align-items:center;gap:16px;">
                        <div style="width:54px;height:54px;border-radius:16px;background:rgba(255,71,87,0.16);border:1px solid rgba(255,71,87,0.45);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#FF6B7A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.8 19.7a1 1 0 0 0 .9 1.5h16.6a1 1 0 0 0 .9-1.5L12 3.5z"/><path d="M12 10v4.2"/><path d="M12 17.2h.01"/></svg>
                        </div>
                        <div>
                            <div style="font-size:22px;font-weight:700;letter-spacing:.3px;">${t('kernel.panic_title', 'Sistem Çöktü')}</div>
                            <div style="font-size:12.5px;color:#94a0b3;margin-top:2px;">KERNEL PANIC${ver ? ' • BerkeOS v' + ver : ''}</div>
                        </div>
                    </div>
                    <div style="margin-top:22px;font-size:14.5px;line-height:1.55;color:#d6dbe6;">${reason}</div>
                    <div style="margin-top:14px;padding:10px 14px;border-radius:10px;background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.08);font:12.5px 'Courier New',monospace;color:#ff9aa5;">${t('kernel.stop_code', 'Durdurma kodu')}: ${code}</div>
                    <div style="margin-top:22px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                        <button id="kernel-panic-recover" style="background:linear-gradient(135deg,#00D4FF,#7c5cff);color:#fff;border:0;border-radius:12px;padding:11px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;">${t('kernel.open_recovery', 'Kurtarma Ortamını Aç')}</button>
                        <span style="font-size:12.5px;color:#94a0b3;">${t('kernel.recovery_hint', 'Kurtarma için')} <kbd style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.18);border-radius:6px;padding:2px 7px;font-family:inherit;color:#00D4FF;">Ctrl+Shift+K</kbd> ${t('kernel.recovery_hint2', 'tuşlarına basın.')}</span>
                    </div>
                    <div id="kernel-panic-count" style="margin-top:16px;font-size:12.5px;color:#94a0b3;min-height:18px;"></div>
                </div>
            `;
            document.body.appendChild(overlay);

            let left = 8, timer = null;
            const countEl = overlay.querySelector('#kernel-panic-count');
            const goRecovery = () => {
                if (timer) { clearInterval(timer); timer = null; }
                try { overlay.remove(); } catch (e) {}
                try { RecoveryMenu.open('destroy'); } catch (e) { console.error(e); }
            };
            const tick = () => {
                if (!document.body.contains(overlay)) { clearInterval(timer); timer = null; return; }
                if (countEl) countEl.textContent = t('kernel.auto_recovery', 'BerkeRE {s} sn içinde açılıyor…', { s: left });
                if (left <= 0) goRecovery(); else left--;
            };
            const btn = overlay.querySelector('#kernel-panic-recover');
            if (btn) btn.addEventListener('click', goRecovery);
            timer = setInterval(tick, 1000);
            tick();
        }

        function simulateGUICrash() {
            simulateKernelPanic(
                t('kernel.panic_display', 'display.drv bulunamadı. Grafik arayüz yüklenemiyor.'),
                { code: 'DISPLAY_DRIVER_NOT_FOUND' }
            );
        }
