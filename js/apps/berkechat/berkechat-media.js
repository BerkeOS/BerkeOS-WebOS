Object.assign(BerkeChat, {
    ensurePermApp: function() {
        if (typeof AppPermissions !== 'undefined' && !AppPermissions.APPS[this.APP_ID]) {
            AppPermissions.registerDynamicApp(this.APP_ID, 'BerkeChat', '💬', ['microphone', 'camera']);
        }
    },
    askDevices: async function(kinds) {
        this.ensurePermApp();
        if (typeof AppPermissions === 'undefined') return true;
        const r = await AppPermissions.request(this.APP_ID, kinds);
        return kinds.every(k => r[k]);
    },
    trackStream: function(stream, stopFn) {
        const offs = [];
        if (typeof AppPermissions === 'undefined') return () => {};
        if (stream.getAudioTracks().length) offs.push(AppPermissions.track(this.APP_ID, 'microphone', { stream, stop: stopFn }));
        if (stream.getVideoTracks().length) offs.push(AppPermissions.track(this.APP_ID, 'camera', { stream, stop: stopFn }));
        return () => offs.forEach(f => { try { f(); } catch (e) {} });
    },

    pickImageFile: function(file) {
        const s = this.s, L_ = BerkeChatLogic;
        if (!file) return;
        if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) return this.ui.toast(this.tx('onlyImage'));
        if (file.size > L_.LIMITS.image) return this.ui.toast(this.tx('imgMax'));
        const reader = new FileReader();
        reader.onload = () => {
            if (this.s !== s) return;
            const url = L_.safeImageUrl(reader.result);
            if (!url) return this.ui.toast(this.tx('onlyImage'));
            s.pendingImage = { dataUrl: url };
            this.ui.showImagePreview(url);
        };
        reader.readAsDataURL(file);
    },
    cancelImage: function() {
        this.s.pendingImage = null;
        this.ui.showImagePreview(null);
    },
    sendPendingImage: function() {
        const s = this.s;
        if (!s.pendingImage) return false;
        const id = this.newId(), dataUrl = s.pendingImage.dataUrl;
        this.addMessage({ id, from: 'me', mine: true, kind: 'image', dataUrl, name: s.profile.name, avatar: s.profile.avatar, time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
        this.broadcast({ type: 'image', id, dataUrl });
        this.cancelImage();
        return true;
    },

    toggleRecording: async function() {
        if (this.s.rec) return this.stopRecording(true);
        await this.startRecording();
    },
    startRecording: async function() {
        const s = this.s, L_ = BerkeChatLogic;
        if (s.rec || s.recStarting) return;
        if (!window.MediaRecorder || !navigator.mediaDevices) return this.ui.toast(this.tx('micNeeded'));
        s.recStarting = true;
        try {
            if (!await this.askDevices(['microphone'])) return this.ui.toast(this.tx('micNeeded'));
            let stream;
            try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
            catch (e) { return this.ui.toast(this.tx('micNeeded')); }
            if (this.s !== s) { stream.getTracks().forEach(t => t.stop()); return; }
            const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
            const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
            const rec = { recorder, chunks: [], start: Date.now(), stream, timer: null, untrack: null };
            rec.untrack = this.trackStream(stream, () => this.cancelRecording());
            recorder.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
            recorder.start();
            s.rec = rec;
            this.ui.setRecording(true);
            rec.timer = setInterval(() => {
                const sec = Math.floor((Date.now() - rec.start) / 1000);
                this.ui.setRecTime(sec);
                if (sec >= L_.LIMITS.voiceSec) this.stopRecording(true);
            }, 250);
        } finally { s.recStarting = false; }
    },
    stopRecording: function(sendIt) {
        const s = this.s; if (!s || !s.rec) return;
        const rec = s.rec; s.rec = null;
        clearInterval(rec.timer);
        const duration = Math.round((Date.now() - rec.start) / 1000);
        const finish = () => {
            rec.stream.getTracks().forEach(t => t.stop());
            if (rec.untrack) rec.untrack();
            this.ui.setRecording(false);
            if (!sendIt || !rec.chunks.length || duration < 1 || this.s !== s) return;
            const blob = new Blob(rec.chunks, { type: rec.recorder.mimeType || 'audio/webm' });
            const reader = new FileReader();
            reader.onload = () => {
                if (this.s !== s) return;
                const url = BerkeChatLogic.safeAudioUrl(reader.result);
                if (!url) return this.ui.toast(this.tx('micNeeded'));
                const id = this.newId(), dur = BerkeChatLogic.cleanDuration(duration);
                this.addMessage({ id, from: 'me', mine: true, kind: 'voice', dataUrl: url, duration: dur, name: s.profile.name, avatar: s.profile.avatar, time: this.timeNow(), ts: Date.now(), reactions: {}, status: 'sent' });
                this.broadcast({ type: 'voice', id, dataUrl: url, duration: dur });
            };
            reader.readAsDataURL(blob);
        };
        rec.recorder.onstop = finish;
        try { if (rec.recorder.state !== 'inactive') rec.recorder.stop(); else finish(); }
        catch (e) { finish(); }
    },
    cancelRecording: function() { this.stopRecording(false); },

    callButton: function(type) {
        const s = this.s;
        const ids = Object.keys(s.conns).filter(id => s.members[id] && s.members[id].name && s.conns[id].open);
        if (!ids.length) return this.ui.toast(this.tx('nobodyToCall'));
        if (ids.length === 1) return this.startCall(ids[0], type);
        this.ui.openSide(true);
        this.ui.toast(this.tx('pickMember'));
    },
    startCall: async function(peerId, type) {
        const s = this.s;
        if (!s || !s.peer || s.call || s.callStarting || !s.conns[peerId]) return;
        if (type === 'screen') return this.startScreenShare(peerId);
        type = type === 'video' ? 'video' : 'voice';
        s.callStarting = true;
        try {
            const kinds = type === 'video' ? ['microphone', 'camera'] : ['microphone'];
            if (!await this.askDevices(kinds)) return this.ui.toast(this.tx(type === 'video' ? 'camNeeded' : 'micNeeded'));
            let stream;
            try { stream = await navigator.mediaDevices.getUserMedia(type === 'video' ? { audio: true, video: { width: 640, height: 480 } } : { audio: true }); }
            catch (e) { return this.ui.toast(this.tx(type === 'video' ? 'camNeeded' : 'micNeeded')); }
            if (this.s !== s || s.call) { stream.getTracks().forEach(t => t.stop()); return; }
            s.localStream = stream; s.muted = false; s.camOn = true;
            s.untrackCall = this.trackStream(stream, () => this.endCall());
            const call = s.peer.call(peerId, stream, { metadata: { type } });
            s.call = { peerId, call, type };
            this.attachCall(call);
            this.ui.showCall(s.members[peerId], type, true);
        } finally { s.callStarting = false; }
    },
    onIncomingCall: async function(call) {
        const s = this.s;
        if (!s || !s.members[call.peer] || !s.conns[call.peer] || s.call || s.incoming) { try { call.close(); } catch (e) {} return; }
        const mt = call.metadata && call.metadata.type;
        const type = (mt === 'video' || mt === 'screen') ? mt : 'voice';
        const mem = s.members[call.peer];
        const dlg = this.ui.incomingDialog(mem, type);
        s.incoming = { call, dlg };
        call.on('close', () => { if (s.incoming && s.incoming.call === call) { s.incoming = null; dlg.close(false); } });
        const ok = await dlg.promise;
        if (s.incoming && s.incoming.call === call) s.incoming = null;
        if (this.s !== s || !ok || s.call) { try { call.close(); } catch (e) {} return; }
        const kinds = type === 'video' ? ['microphone', 'camera'] : ['microphone'];
        if (!await this.askDevices(kinds)) { try { call.close(); } catch (e) {} return this.ui.toast(this.tx('micNeeded')); }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia(type === 'video' ? { audio: true, video: { width: 640, height: 480 } } : { audio: true }); }
        catch (e) { this.ui.toast(this.tx(type === 'video' ? 'camNeeded' : 'micNeeded')); try { call.close(); } catch (e2) {} return; }
        if (this.s !== s || s.call) { stream.getTracks().forEach(t => t.stop()); try { call.close(); } catch (e) {} return; }
        s.localStream = stream; s.muted = false; s.camOn = true;
        s.untrackCall = this.trackStream(stream, () => this.endCall());
        call.answer(stream);
        s.call = { peerId: call.peer, call, type };
        this.attachCall(call);
        this.ui.showCall(mem, type, false);
    },
    SCREEN_SYSTEM_AUDIO: false,
    SCREEN_CONSTRAINTS: { width: { max: 1280 }, height: { max: 720 }, frameRate: { max: 15 } },

    startScreenShare: async function(peerId) {
        const s = this.s;
        if (!s || !s.peer || s.call || s.callStarting || !s.conns[peerId]) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return this.ui.toast(this.tx('screenUnsupported'));
        if (!window.isSecureContext) return this.ui.toast(this.tx('screenSecure'));
        s.callStarting = true;
        let display = null, mic = null;
        try {
            try {
                display = await navigator.mediaDevices.getDisplayMedia({ video: this.SCREEN_CONSTRAINTS, audio: !!this.SCREEN_SYSTEM_AUDIO });
            } catch (e) {
                return this.ui.toast(this.tx(e && e.name === 'NotAllowedError' ? 'screenCancelled' : 'screenFail'));
            }
            try {
                if (await this.askDevices(['microphone'])) mic = await navigator.mediaDevices.getUserMedia({ audio: true });
            } catch (e) { mic = null; }
            if (!mic) this.ui.toast(this.tx('screenNoMic'));
            if (this.s !== s || s.call) {
                display.getTracks().forEach(t => t.stop()); if (mic) mic.getTracks().forEach(t => t.stop());
                return;
            }
            const tracks = display.getVideoTracks().slice();
            const sysAudio = display.getAudioTracks();
            if (mic && sysAudio.length && (window.AudioContext || window.webkitAudioContext)) {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                const dest = ctx.createMediaStreamDestination();
                ctx.createMediaStreamSource(new MediaStream([mic.getAudioTracks()[0]])).connect(dest);
                ctx.createMediaStreamSource(new MediaStream([sysAudio[0]])).connect(dest);
                s.audioCtx = ctx;
                tracks.push(dest.stream.getAudioTracks()[0]);
            } else if (mic) {
                tracks.push(mic.getAudioTracks()[0]);
            } else if (sysAudio.length) {
                tracks.push(sysAudio[0]);
            }
            const stream = new MediaStream(tracks);
            s.localStream = stream; s.muted = false; s.camOn = true; s.screenOn = true;
            s.untrackCall = mic ? this.trackStream(mic, () => this.endCall()) : null;
            const vt = display.getVideoTracks()[0];
            if (vt) vt.addEventListener('ended', () => { if (this.s === s && s.call && s.call.type === 'screen') this.endCall(); });
            const call = s.peer.call(peerId, stream, { metadata: { type: 'screen' } });
            s.call = { peerId, call, type: 'screen' };
            this.attachCall(call);
            this.ui.showCall(s.members[peerId], 'screen', true);
        } catch (e) {
            console.warn('BerkeChat screen share error:', e && e.name);
            if (display) display.getTracks().forEach(t => t.stop()); if (mic) mic.getTracks().forEach(t => t.stop());
            this.ui.toast(this.tx('screenFail'));
        } finally { s.callStarting = false; }
    },
    toggleScreenShare: function() {
        const s = this.s; if (!s || !s.localStream || !s.call || s.call.type !== 'screen') return;
        s.screenOn = !(s.screenOn !== false);
        s.localStream.getVideoTracks().forEach(t => { t.enabled = s.screenOn; });
        this.ui.updateCallButtons();
        this.ui.toast(this.tx(s.screenOn ? 'screenResumed' : 'screenPaused'));
    },
    attachCall: function(call) {
        const s = this.s;
        call.on('stream', remote => { if (this.s === s && s.call && s.call.call === call) { s.remoteStream = remote; this.ui.setRemoteStream(remote, s.call.type); } });
        call.on('close', () => { if (this.s === s && s.call && s.call.call === call) this.endCall(); });
        call.on('error', err => { console.warn('BerkeChat call error:', err && err.type); if (this.s === s && s.call && s.call.call === call) this.endCall(); });
    },
    endCall: function(silent) {
        const s = this.s; if (!s) return;
        if (s.callRec) { try { this.stopCallRecording(); } catch (e) {} }
        s.remoteStream = null;
        if (s.incoming) { try { s.incoming.dlg.close(false); s.incoming.call.close(); } catch (e) {} s.incoming = null; }
        const c = s.call; s.call = null;
        if (c && c.call) { try { c.call.close(); } catch (e) {} }
        if (s.localStream) { s.localStream.getTracks().forEach(t => t.stop()); s.localStream = null; }
        if (s.untrackCall) { s.untrackCall(); s.untrackCall = null; }
        if (s.audioCtx) { try { s.audioCtx.close(); } catch (e) {} s.audioCtx = null; }
        s.muted = false; s.camOn = true; s.screenOn = true;
        this.ui.hideCall();
    },
    REC_MAX_SEC: 300,
    REC_WARN_SEC: 270,

    toggleCallRecording: function() {
        const s = this.s; if (!s) return;
        if (s.callRec) return this.stopCallRecording();
        return this.startCallRecording();
    },
    startCallRecording: async function() {
        const s = this.s;
        if (!s || !s.call || !s.localStream) return this.ui.toast(this.tx('recNoCall'));
        if (s.callRec) return;
        if (typeof MediaRecorder === 'undefined') return this.ui.toast(this.tx('recUnsupported'));
        const type = s.call.type, local = s.localStream, remote = s.remoteStream;
        let ctx = null, drawT = null;
        try {
            const audioTracks = [];
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) {
                ctx = new AC();
                const dest = ctx.createMediaStreamDestination();
                [local, remote].forEach(st => {
                    if (st && st.getAudioTracks().length) {
                        try { ctx.createMediaStreamSource(new MediaStream([st.getAudioTracks()[0]])).connect(dest); } catch (e) {}
                    }
                });
                if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
                audioTracks.push(...dest.stream.getAudioTracks());
            } else {
                const st = (remote && remote.getAudioTracks().length) ? remote : local;
                audioTracks.push(...st.getAudioTracks());
            }
            const rHas = !!(remote && remote.getVideoTracks().length), lHas = local.getVideoTracks().length > 0;
            const video = type !== 'voice' && (rHas || lHas);
            const tracks = audioTracks.slice();
            if (video) {
                const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
                const c2 = cv.getContext('2d');
                const rv = this.ui.el.remoteVideo, lv = this.ui.el.localVideo;
                const mainEl = rHas ? rv : lv;
                const pipEl = (rHas && lHas && type === 'video') ? lv : null;
                const fit = (el, x, y, w, h) => {
                    const vw = el.videoWidth, vh = el.videoHeight; if (!vw || !vh) return;
                    const k = Math.min(w / vw, h / vh), dw = vw * k, dh = vh * k;
                    c2.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
                };
                drawT = setInterval(() => {
                    c2.fillStyle = '#000'; c2.fillRect(0, 0, cv.width, cv.height);
                    try { fit(mainEl, 0, 0, cv.width, cv.height); if (pipEl) fit(pipEl, cv.width - 336, cv.height - 196, 320, 180); } catch (e) {}
                }, 66);
                tracks.unshift(...cv.captureStream(15).getVideoTracks());
            }
            if (!tracks.length) throw new Error('no-tracks');
            const mixed = new MediaStream(tracks);
            const cands = video ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['audio/webm;codecs=opus', 'audio/webm'];
            const mime = cands.find(m => MediaRecorder.isTypeSupported(m));
            const opts = mime ? { mimeType: mime } : {};
            if (video) opts.videoBitsPerSecond = 800000;
            const recorder = new MediaRecorder(mixed, opts);
            const rec = { recorder, chunks: [], ctx, drawT, start: Date.now(), video, timer: null, warned: false, s };
            recorder.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
            recorder.start(1000);
            s.callRec = rec;
            rec.timer = setInterval(() => {
                const sec = Math.floor((Date.now() - rec.start) / 1000);
                this.ui.setCallRec(true, sec);
                if (sec >= this.REC_WARN_SEC && !rec.warned) { rec.warned = true; this.ui.toast(this.tx('recWarn')); }
                if (sec >= this.REC_MAX_SEC) { this.ui.toast(this.tx('recAutoStop')); this.stopCallRecording(); }
            }, 500);
            this.ui.setCallRec(true, 0);
            this.broadcast({ type: 'recording-notice', name: s.profile.name, on: true });
            this.addSys(this.tx('recStarted'));
        } catch (e) {
            console.warn('BerkeChat call recording error:', e && e.message);
            if (drawT) clearInterval(drawT);
            if (ctx) { try { ctx.close(); } catch (e2) {} }
            this.ui.toast(this.tx('recFail'));
        }
    },
    stopCallRecording: function() {
        const s = this.s; if (!s || !s.callRec) return;
        const rec = s.callRec; s.callRec = null;
        clearInterval(rec.timer); clearInterval(rec.drawT);
        this.broadcast({ type: 'recording-notice', name: s.profile.name, on: false });
        this.addSys(this.tx('recStopped'));
        this.ui.setCallRec(false);
        const finish = () => {
            if (rec.ctx) { try { rec.ctx.close(); } catch (e) {} }
            if (!rec.chunks.length) return;
            const blob = new Blob(rec.chunks, { type: rec.video ? 'video/webm' : 'audio/webm' });
            this.saveCallRecording(blob, rec);
        };
        rec.recorder.onstop = finish;
        try { if (rec.recorder.state !== 'inactive') rec.recorder.stop(); else finish(); }
        catch (e) { finish(); }
    },
    saveCallRecording: function(blob, rec) {
        const s = rec.s;
        const pad = n => String(n).padStart(2, '0'), d = new Date();
        const who = ((s.profile && s.profile.name) || 'kullanici').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 20) || 'kullanici';
        const fname = `gorusme_${who}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.webm`;
        const reader = new FileReader();
        reader.onload = () => {
            let savedPath = null;
            try { savedPath = this.saveRecordingToVfs(fname, reader.result, (s.profile && s.profile.name) || 'Kullanıcı'); } catch (e) { savedPath = null; }
            const alive = (this.s === s) && this.ui.root;
            if (savedPath && alive) {
                LiteUI.ask({ title: this.tx('recReady'), message: this.tx('recSavedAsk', { path: savedPath }), okLabel: this.tx('recDownload') })
                    .then(ok => { if (ok) this.downloadBlob(blob, fname); });
            } else if (alive) {
                LiteUI.ask({ title: this.tx('recReady'), message: this.tx('recDownloadAsk'), okLabel: this.tx('recDownload') })
                    .then(ok => { if (ok) this.downloadBlob(blob, fname); });
            } else if (!savedPath) {
                this.downloadBlob(blob, fname);
            }
        };
        reader.readAsDataURL(blob);
    },
    saveRecordingToVfs: function(fname, dataUrl, userName) {
        if (typeof VirtualFS === 'undefined' || !VirtualFS.root || dataUrl.length > 64 * 1024 * 1024) return null;
        if (typeof VirtualFS._canWrite === 'function' && !VirtualFS._canWrite()) return null;
        const safe = (typeof Security !== 'undefined' && Security.sanitizeName) ? Security.sanitizeName(userName) : userName;
        const parts = ['Kullanıcılar', (()=>{ let w = safe || 'Kullanıcı'; try { if (typeof VirtualFS.homeName === 'function' && (w === 'Berke' || (typeof SystemUsers !== 'undefined' && w === SystemUsers.getActiveUsername()))) w = VirtualFS.homeName(); } catch (e) {} return w; })(), 'Kayıtlar'];
        let node = VirtualFS.root;
        parts.forEach(p => {
            if (!node.children[p]) {
                node.children[p] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
            }
            node = node.children[p];
        });
        node.children[fname] = {
            type: 'file', content: dataUrl, size: VirtualFS.formatSize(dataUrl.length),
            created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--'
        };
        VirtualFS.scheduleSave();
        return 'C:\\BerkeOS\\' + parts.join('\\') + '\\' + fname;
    },
    downloadBlob: function(blob, fname) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = fname; a.style.display = 'none';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
    toggleMute: function() {
        const s = this.s; if (!s.localStream) return;
        s.muted = !s.muted;
        s.localStream.getAudioTracks().forEach(t => { t.enabled = !s.muted; });
        this.ui.updateCallButtons();
    },
    toggleCamera: function() {
        const s = this.s; if (!s.localStream) return;
        s.camOn = !s.camOn;
        s.localStream.getVideoTracks().forEach(t => { t.enabled = s.camOn; });
        this.ui.updateCallButtons();
    }
});
