
        const ScreenRecorderApp = {
            stream: null,
            recorder: null,
            recordedChunks: [],
            recording: false,
            recordStartTs: 0,
            recordTimerInterval: null
        };

        function isScreenRecordAvailable() {
            return window.isSecureContext && !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && typeof MediaRecorder !== 'undefined';
        }

        function setupScreenRecorderApp(win) {
            renderScreenRecorderApp();
        }

        function renderScreenRecorderApp() {
            const win = document.querySelector('.window[data-app="screenrecorder"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            body.style.padding = '0';

            if (!isScreenRecordAvailable()) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;padding:24px;text-align:center;color:#ccc;background:#000;">
                        <span style="font-size:44px;">🖥️</span>
                        <h3 style="color:#fff;margin:0;">${t('camera.unavailable_h', 'Kamera/Mikrofon kullanılamıyor')}</h3>
                        <p style="max-width:380px;font-size:13px;color:#999;line-height:1.5;">${t('screenrec.unavailable_p', 'Ekran kaydı sadece https:// veya localhost üzerinden çalışır. Bu sayfayı file:// yerine bir local server ile aç (npx serve, Live Server).')}</p>
                    </div>`;
                return;
            }

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:#000;">
                    <div style="flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#111;">
                        <video id="screenrec-preview" autoplay muted style="width:100%;height:100%;object-fit:contain;display:${ScreenRecorderApp.stream ? 'block' : 'none'};"></video>
                        ${!ScreenRecorderApp.stream ? `
                            <div style="text-align:center;color:#888;padding:20px;max-width:340px;">
                                <span style="font-size:44px;">🖥️</span>
                                <h4 style="color:#ccc;margin:10px 0 4px;">${t('screenrec.h', 'Ekran Kaydedici')}</h4>
                                <p style="font-size:12.5px;color:#888;line-height:1.5;">${t('screenrec.desc', 'Tarayıcının gerçek ekran paylaşım API üzerinden çalışır (getDisplayMedia). Kaydettiğin sekmeyi/pencereyi/ekranı seçmen istenecek.')}</p>
                            </div>` : ''}
                        <div id="screenrec-badge" style="display:${ScreenRecorderApp.recording ? 'flex' : 'none'};position:absolute;top:10px;left:10px;align-items:center;gap:6px;background:rgba(255,0,0,0.8);padding:4px 10px;border-radius:20px;font-size:11px;color:#fff;">
                            ● <span id="screenrec-time">00:00</span> ${t('screenrec.recording', 'Kaydediliyor...')}
                        </div>
                    </div>
                    <div style="padding:12px;background:rgba(255,255,255,0.04);display:flex;justify-content:center;">
                        ${!ScreenRecorderApp.recording
                            ? `<button onclick="screenRecStart()" class="btn-primary" style="padding:9px 22px;font-size:13px;">🔴 ${t('screenrec.start', 'Kaydı Başlat')}</button>`
                            : `<button onclick="screenRecStop()" style="padding:9px 22px;font-size:13px;background:rgba(255,0,0,0.3);border:1px solid rgba(255,0,0,0.5);border-radius:8px;color:#fff;cursor:pointer;">⏹️ ${t('screenrec.stop', 'Kaydı Durdur')}</button>`
                        }
                    </div>
                </div>
            `;

            if (ScreenRecorderApp.stream) {
                const videoEl = document.getElementById('screenrec-preview');
                if (videoEl) videoEl.srcObject = ScreenRecorderApp.stream;
            }
        }

        async function screenRecStart() {
            const allowed = await AppPermissions.request('screenrecorder', ['screen']);
            if (!allowed.screen) return;
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
                ScreenRecorderApp.stream = stream;
                AppPermissions.track('screenrecorder', 'screen', { stream, stop: screenRecStop });

                stream.getVideoTracks()[0].addEventListener('ended', () => {
                    if (ScreenRecorderApp.recording) screenRecStop();
                });

                ScreenRecorderApp.recordedChunks = [];
                try {
                    ScreenRecorderApp.recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
                } catch (e) {
                    try { ScreenRecorderApp.recorder = new MediaRecorder(stream, { mimeType: 'video/webm' }); }
                    catch (e2) { ScreenRecorderApp.recorder = new MediaRecorder(stream); }
                }
                ScreenRecorderApp.recorder.ondataavailable = (e) => { if (e.data.size > 0) ScreenRecorderApp.recordedChunks.push(e.data); };
                ScreenRecorderApp.recorder.onstop = () => screenRecSaveRecording();
                ScreenRecorderApp.recorder.start();
                ScreenRecorderApp.recording = true;
                ScreenRecorderApp.recordStartTs = Date.now();
                clearInterval(ScreenRecorderApp.recordTimerInterval);
                ScreenRecorderApp.recordTimerInterval = setInterval(screenRecUpdateTime, 500);
                renderScreenRecorderApp();
            } catch (e) {
                showNotification(t('common.error', '❌ Hata'), t('screenrec.permission_denied', 'Ekran paylaşımı reddedildi veya iptal edildi.'), '❌');
            }
        }

        function screenRecUpdateTime() {
            const el = document.getElementById('screenrec-time');
            if (!el) return;
            const s = Math.floor((Date.now() - ScreenRecorderApp.recordStartTs) / 1000);
            el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        }

        function screenRecStop() {
            if (ScreenRecorderApp.recorder && ScreenRecorderApp.recorder.state !== 'inactive') {
                ScreenRecorderApp.recorder.stop();
            }
            if (ScreenRecorderApp.stream) {
                ScreenRecorderApp.stream.getTracks().forEach(tr => tr.stop());
                ScreenRecorderApp.stream = null;
            }
            ScreenRecorderApp.recording = false;
            clearInterval(ScreenRecorderApp.recordTimerInterval);
            ScreenRecorderApp.recordTimerInterval = null;
            renderScreenRecorderApp();
        }

        function screenRecSaveRecording() {
            const blob = new Blob(ScreenRecorderApp.recordedChunks, { type: 'video/webm' });
            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = reader.result;
                const dir = MediaKind.userFolder('Videolar');
                const name = MediaKind.uniqueIn(dir, MediaKind.friendlyName('Ekran Kaydı', 'webm'));
                dir.children[name] = {
                    type: 'file', content: dataUrl, size: VirtualFS.formatSize(dataUrl.length),
                    created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--'
                };
                VirtualFS.scheduleSave();
                showNotification(t('screenrec.saved_title', '🎬 Kayıt Tamamlandı'), t('screenrec.saved_desc', null, { name }), '🎬');
            };
            reader.readAsDataURL(blob);
        }
