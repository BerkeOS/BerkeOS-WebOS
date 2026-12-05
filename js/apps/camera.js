
        const CameraApp = {
            stream: null,
            audioCtx: null,
            analyser: null,
            meterRaf: null,
            recorder: null,
            recordedChunks: [],
            recording: false,
            recordStartTs: 0,
            recordTimerInterval: null
        };

        function isSecureContextForMedia() {
            return window.isSecureContext && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        }

        function setupCameraApp(win) {
            renderCameraApp();
        }

        function renderCameraApp() {
            const win = document.querySelector('.window[data-app="camera"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            body.style.padding = '0';
            body.style.background = '#000';

            if (!isSecureContextForMedia()) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;padding:24px;text-align:center;color:#ccc;">
                        <span style="font-size:44px;">📷</span>
                        <h3 style="color:#fff;margin:0;">${t('camera.unavailable_h', 'Kamera/Mikrofon kullanılamıyor')}</h3>
                        <p style="max-width:380px;font-size:13px;color:#999;line-height:1.5;">${t('camera.unavailable_p', 'Tarayıcı güvenlik politikası gereği kamera/mikrofon sadece https:// veya localhost üzerinden çalışır. Bu sayfayı file:// yerine bir local server ile aç (npx serve, Live Server).')}</p>
                    </div>`;
                return;
            }

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;">
                    <div style="flex:1;position:relative;background:#111;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                        <video id="camera-preview" autoplay playsinline muted style="width:100%;height:100%;object-fit:contain;display:${CameraApp.stream ? 'block' : 'none'};"></video>
                        <canvas id="camera-canvas" style="display:none;"></canvas>
                        ${!CameraApp.stream ? `
                            <div style="text-align:center;color:#888;">
                                <span style="font-size:44px;">📷</span>
                                <p style="font-size:13px;margin-top:10px;">${t('camera.start_prompt', 'Kameraya erişmek için başlat.')}</p>
                            </div>` : ''}
                        <div id="camera-rec-badge" style="display:${CameraApp.recording ? 'flex' : 'none'};position:absolute;top:10px;left:10px;align-items:center;gap:6px;background:rgba(255,0,0,0.8);padding:4px 10px;border-radius:20px;font-size:11px;color:#fff;">
                            ● <span id="camera-rec-time">00:00</span>
                        </div>
                    </div>
                    <div style="padding:10px;background:rgba(255,255,255,0.04);display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        ${!CameraApp.stream
                            ? `<button onclick="cameraStart()" class="btn-primary" style="padding:8px 16px;font-size:12.5px;">▶️ ${t('camera.start', 'Kamerayı Başlat')}</button>`
                            : `<button onclick="cameraStop()" class="btn-secondary" style="padding:8px 16px;font-size:12.5px;">⏹️ ${t('camera.stop', 'Durdur')}</button>
                               <button onclick="cameraCapturePhoto()" style="padding:8px 16px;font-size:12.5px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.3);border-radius:8px;color:#00D4FF;cursor:pointer;">📸 ${t('camera.capture', 'Fotoğraf Çek')}</button>
                               ${!CameraApp.recording
                                    ? `<button onclick="cameraStartRecording()" style="padding:8px 16px;font-size:12.5px;background:rgba(255,0,0,0.12);border:1px solid rgba(255,0,0,0.25);border-radius:8px;color:#FF4757;cursor:pointer;">🎙️ ${t('camera.record', 'Kayda Başla')}</button>`
                                    : `<button onclick="cameraStopRecording()" style="padding:8px 16px;font-size:12.5px;background:rgba(255,0,0,0.3);border:1px solid rgba(255,0,0,0.5);border-radius:8px;color:#fff;cursor:pointer;">⏹️ ${t('camera.stop_recording', 'Kaydı Durdur')}</button>`
                               }`
                        }
                        <div style="flex:1;"></div>
                        <div style="display:flex;align-items:center;gap:6px;min-width:90px;">
                            <span style="font-size:14px;">🎤</span>
                            <div style="flex:1;height:6px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;">
                                <div id="camera-mic-meter" style="height:100%;width:0%;background:#00D4FF;transition:width 0.05s;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            if (CameraApp.stream) {
                const videoEl = document.getElementById('camera-preview');
                if (videoEl) videoEl.srcObject = CameraApp.stream;
            }
        }

        async function cameraStart() {
            const allowed = await AppPermissions.request('camera', ['camera', 'microphone']);
            if (!allowed.camera && !allowed.microphone) return;
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: !!allowed.camera, audio: !!allowed.microphone });
                CameraApp.stream = stream;
                if (stream.getVideoTracks().length) AppPermissions.track('camera', 'camera', { stream, stop: cameraStop });
                if (stream.getAudioTracks().length) AppPermissions.track('camera', 'microphone', { stream, stop: cameraStop });
                renderCameraApp();
                cameraSetupMicMeter(stream);
            } catch (e) {
                showNotification(t('common.error', '❌ Hata'), t('camera.permission_denied', null, { msg: e.message }), '❌');
            }
        }

        function cameraSetupMicMeter(stream) {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                CameraApp.audioCtx = new AudioCtx();
                const source = CameraApp.audioCtx.createMediaStreamSource(stream);
                CameraApp.analyser = CameraApp.audioCtx.createAnalyser();
                CameraApp.analyser.fftSize = 256;
                source.connect(CameraApp.analyser);
                const data = new Uint8Array(CameraApp.analyser.frequencyBinCount);
                function tick() {
                    if (!document.querySelector('.window[data-app="camera"]') || !CameraApp.stream) {
                        if (CameraApp.meterRaf) cancelAnimationFrame(CameraApp.meterRaf);
                        CameraApp.meterRaf = null;
                        return;
                    }
                    CameraApp.analyser.getByteFrequencyData(data);
                    const avg = data.reduce((a, b) => a + b, 0) / data.length;
                    const pct = Math.min(100, Math.round((avg / 128) * 100));
                    const meter = document.getElementById('camera-mic-meter');
                    if (meter) meter.style.width = pct + '%';
                    CameraApp.meterRaf = requestAnimationFrame(tick);
                }
                tick();
            } catch (e) {  }
        }

        function cameraStop() {
            if (CameraApp.recording) cameraStopRecording();
            if (CameraApp.stream) {
                CameraApp.stream.getTracks().forEach(tr => tr.stop());
                CameraApp.stream = null;
            }
            if (CameraApp.meterRaf) { cancelAnimationFrame(CameraApp.meterRaf); CameraApp.meterRaf = null; }
            if (CameraApp.audioCtx) { CameraApp.audioCtx.close(); CameraApp.audioCtx = null; }
            renderCameraApp();
        }

        function cameraCapturePhoto() {
            const video = document.getElementById('camera-preview');
            const canvas = document.getElementById('camera-canvas');
            if (!video || !canvas || !video.videoWidth) return;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');

            const dir = MediaKind.userFolder('Resimler');
            const name = MediaKind.uniqueIn(dir, MediaKind.friendlyName('Kamera Fotoğrafı', 'png'));
            dir.children[name] = {
                type: 'file', content: dataUrl, size: VirtualFS.formatSize(dataUrl.length),
                created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--'
            };
            VirtualFS.scheduleSave();
            showNotification(t('camera.photo_saved_title', '📸 Kaydedildi'), t('camera.photo_saved_desc', null, { name }), '📸');
        }

        function cameraStartRecording() {
            if (!CameraApp.stream) return;
            CameraApp.recordedChunks = [];
            try {
                CameraApp.recorder = new MediaRecorder(CameraApp.stream, { mimeType: 'video/webm' });
            } catch (e) {
                CameraApp.recorder = new MediaRecorder(CameraApp.stream);
            }
            CameraApp.recorder.ondataavailable = (e) => { if (e.data.size > 0) CameraApp.recordedChunks.push(e.data); };
            CameraApp.recorder.onstop = () => cameraSaveRecording();
            CameraApp.recorder.start();
            CameraApp.recording = true;
            CameraApp.recordStartTs = Date.now();
            clearInterval(CameraApp.recordTimerInterval);
            CameraApp.recordTimerInterval = setInterval(cameraUpdateRecTime, 500);
            renderCameraApp();
        }

        function cameraUpdateRecTime() {
            const el = document.getElementById('camera-rec-time');
            if (!el) return;
            const s = Math.floor((Date.now() - CameraApp.recordStartTs) / 1000);
            el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        }

        function cameraStopRecording() {
            if (CameraApp.recorder && CameraApp.recorder.state !== 'inactive') {
                CameraApp.recorder.stop();
            }
            CameraApp.recording = false;
            clearInterval(CameraApp.recordTimerInterval);
            CameraApp.recordTimerInterval = null;
            renderCameraApp();
        }

        function cameraSaveRecording() {
            const blob = new Blob(CameraApp.recordedChunks, { type: 'video/webm' });
            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = reader.result;
                const dir = MediaKind.userFolder('Videolar');
                const name = MediaKind.uniqueIn(dir, MediaKind.friendlyName('Kamera Kaydı', 'webm'));
                dir.children[name] = {
                    type: 'file', content: dataUrl, size: VirtualFS.formatSize(dataUrl.length),
                    created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--'
                };
                VirtualFS.scheduleSave();
                showNotification(t('camera.recording_saved_title', '🎬 Kaydedildi'), t('camera.recording_saved_desc', null, { name }), '🎬');
            };
            reader.readAsDataURL(blob);
        }
