const VoiceRecApp = {
    host: null, st: null, MAX_SEC: 30 * 60,
    S: function () { return this.st || (this.st = { rec: null, stream: null, chunks: [], t0: 0, acc: 0, paused: false, tick: 0, ctx: null, an: null, raf: 0, sr: null, text: '', player: null }); },
    list: () => Lite6.get('voicerecs', []),
    saveList: (l) => Lite6.set('voicerecs', l.slice(0, 200)),
    fmt: (s) => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); },

    render: function (body) {
        this.host = body;
        const E = Lite6.esc;
        body.innerHTML = `<div class="l4 vr">
            <div class="l4-row"><h3>🎙️ ${E(tl('l.extras.voice_recorder'))}</h3></div>
            <div class="l4-card" style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px">
                <canvas class="vr-meter" width="420" height="54" style="width:100%;max-width:420px;height:54px;border-radius:10px;background:rgba(0,0,0,.3)"></canvas>
                <div class="vr-time" style="font-size:38px;font-weight:300;letter-spacing:2px;font-variant-numeric:tabular-nums">00:00</div>
                <div class="l4-row" style="justify-content:center">
                    <button class="vr-rec" style="width:64px;height:64px;border-radius:50%;background:#ef4444;font-size:26px;padding:0;box-shadow:0 8px 24px rgba(239,68,68,.45)" title="${E(tl('l.voicerec.start_stop_recording'))}">●</button>
                    <button class="vr-pause" style="width:46px;height:46px;border-radius:50%;padding:0;font-size:18px" disabled title="${E(tl('l.voicerec.pause_resume'))}">⏸</button>
                </div>
                <label class="l4-row l4-mut" style="gap:6px"><input type="checkbox" class="vr-live" ${Lite6.get('vr_live', false) ? 'checked' : ''}> ${E(tl('l.voicerec.live_transcribe_speech'))}</label>
                <div class="vr-msg l4-mut" style="min-height:16px;text-align:center"></div>
                <div class="vr-live-text l4-mut" style="max-height:70px;overflow:auto;width:100%;display:none"></div>
            </div>
            <div class="l4-row"><b>${E(tl('l.voicerec.my_recordings'))}</b><span class="l4-grow"></span>
                <span class="l4-mut">${E(tl('l.voicerec.folder_ses_kaytlar'))}</span></div>
            <div class="vr-list l4-grow" style="overflow:auto"></div></div>`;
        const q = (s) => body.querySelector(s);
        q('.vr-rec').onclick = () => (this.S().rec ? this.stop() : this.start());
        q('.vr-pause').onclick = () => this.togglePause();
        q('.vr-live').onchange = (e) => Lite6.set('vr_live', e.target.checked);
        body.addEventListener('click', (e) => this.onList(e));
        this.drawList();
        this.idleMeter();
    },
    msg: function (t) { const m = this.host && this.host.querySelector('.vr-msg'); if (m) m.textContent = t || ''; },

    start: async function () {
        const s = this.S();
        if (!navigator.mediaDevices || !window.MediaRecorder) { this.msg(tl('l.voicerec.this_browser_does_not_support_audio')); return; }
        try { s.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
        catch (e) { this.msg(tl('l.voicerec.microphone_permission_was_denied')); return; }
        s.chunks = []; s.acc = 0; s.paused = false; s.text = '';
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
        s.rec = new MediaRecorder(s.stream, mime ? { mimeType: mime } : undefined);
        s.mime = s.rec.mimeType || 'audio/webm';
        s.rec.ondataavailable = (e) => { if (e.data && e.data.size) s.chunks.push(e.data); };
        s.rec.onstop = () => this.finish();
        s.rec.start(1000);
        s.t0 = Date.now();
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            s.ctx = new AC(); const src = s.ctx.createMediaStreamSource(s.stream);
            s.an = s.ctx.createAnalyser(); s.an.fftSize = 512; src.connect(s.an);
            this.meter();
        } catch (e) {}
        const SRc = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SRc && this.host.querySelector('.vr-live').checked) {
            try {
                const sr = new SRc(); s.sr = sr; sr.continuous = true; sr.interimResults = true;
                sr.lang = ({ tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' })[(typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr')] || 'tr-TR';
                const box = this.host.querySelector('.vr-live-text'); box.style.display = 'block'; box.textContent = '';
                sr.onresult = (ev) => {
                    let it = '';
                    for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) s.text += (s.text ? ' ' : '') + r[0].transcript.trim(); else it += r[0].transcript; }
                    box.textContent = s.text + (it ? ' ' + it : ''); box.scrollTop = box.scrollHeight;
                };
                sr.onend = () => { if (s.sr === sr && s.rec && !s.paused) { try { sr.start(); } catch (e) {} } };
                sr.start();
            } catch (e) { s.sr = null; }
        }
        s.tick = setInterval(() => this.tickUi(), 250);
        const b = this.host.querySelector('.vr-rec'); b.textContent = '■'; b.style.background = '#374151';
        this.host.querySelector('.vr-pause').disabled = false;
        this.msg(tl('l.voicerec.recording'));
        try { Lite4.count('voice_rec'); } catch (e) {}
    },
    elapsed: function () { const s = this.S(); return s.acc + (s.paused || !s.t0 ? 0 : (Date.now() - s.t0) / 1000); },
    tickUi: function () {
        const t = this.host && this.host.querySelector('.vr-time'); if (!t) return;
        const e = this.elapsed(); t.textContent = this.fmt(e);
        if (e >= this.MAX_SEC) this.stop();
    },
    togglePause: function () {
        const s = this.S(); if (!s.rec) return;
        const btn = this.host.querySelector('.vr-pause');
        if (!s.paused) { s.rec.pause(); s.acc += (Date.now() - s.t0) / 1000; s.paused = true; btn.textContent = '▶'; if (s.sr) { try { s.sr.stop(); } catch (e) {} } this.msg(tl('l.voicerec.paused')); }
        else { s.rec.resume(); s.t0 = Date.now(); s.paused = false; btn.textContent = '⏸'; if (s.sr) { try { s.sr.start(); } catch (e) {} } this.msg(tl('l.voicerec.recording')); }
    },
    stop: function () {
        const s = this.S(); if (!s.rec) return;
        s.acc = this.elapsed(); s.dur = s.acc;
        try { if (s.sr) { const sr = s.sr; s.sr = null; sr.onend = null; sr.stop(); } } catch (e) {}
        try { s.rec.stop(); } catch (e) {}
    },
    finish: function () {
        const s = this.S();
        clearInterval(s.tick); cancelAnimationFrame(s.raf);
        try { s.stream && s.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        try { s.ctx && s.ctx.close(); } catch (e) {}
        const blob = new Blob(s.chunks, { type: (s.mime || 'audio/webm').split(';')[0] });
        const dur = s.dur || s.acc, text = s.text;
        s.rec = null; s.stream = null; s.ctx = null; s.an = null; s.t0 = 0; s.paused = false;
        if (this.host) {
            const b = this.host.querySelector('.vr-rec'); if (b) { b.textContent = '●'; b.style.background = '#ef4444'; }
            const p = this.host.querySelector('.vr-pause'); if (p) { p.disabled = true; p.textContent = '⏸'; }
            const t = this.host.querySelector('.vr-time'); if (t) t.textContent = '00:00';
            this.idleMeter();
        }
        if (!blob.size) { this.msg(tl('l.voicerec.the_recording_is_empty')); return; }
        const fr = new FileReader();
        fr.onload = () => {
            const d = new Date(), pad = (n) => String(n).padStart(2, '0');
            const base = tl('l.voicerec.voice_recording') + ' ' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + '.' + pad(d.getMinutes());
            const ext = /ogg/.test(blob.type) ? 'ogg' : /mp4/.test(blob.type) ? 'm4a' : 'webm';
            let data = String(fr.result);
            data = 'data:' + blob.type + ';base64,' + data.split(',')[1];
            const file = Lite6.vfsWrite('Ses Kayıtları', base + '.' + ext, data);
            if (!file) { this.msg(tl('l.voicerec.could_not_save_storage_may_be_full')); return; }
            let txtFile = null;
            if (text) txtFile = Lite6.vfsWrite('Ses Kayıtları', base + '.txt', text);
            const l = this.list(); l.unshift({ id: LiteUI.uid('vr'), name: file, txt: txtFile, dur, t: Date.now(), size: blob.size, text: (text || '').slice(0, 20000) });
            this.saveList(l);
            this.msg('✓ ' + tl('l.voicerec.saved') + file);
            this.drawList();
        };
        fr.readAsDataURL(blob);
    },

    meter: function () {
        const s = this.S(), cv = this.host && this.host.querySelector('.vr-meter'); if (!cv || !s.an) return;
        const g = cv.getContext('2d'), buf = new Uint8Array(s.an.fftSize);
        const loop = () => {
            if (!s.an) return;
            s.an.getByteTimeDomainData(buf);
            g.clearRect(0, 0, cv.width, cv.height);
            const bars = 56, step = Math.floor(buf.length / bars);
            for (let i = 0; i < bars; i++) {
                let m = 0; for (let j = 0; j < step; j++) m = Math.max(m, Math.abs(buf[i * step + j] - 128));
                const h = Math.max(3, (m / 128) * cv.height * 1.4), x = i * (cv.width / bars);
                g.fillStyle = s.paused ? '#6b7280' : '#ef4444'; g.fillRect(x + 1, (cv.height - h) / 2, cv.width / bars - 3, h);
            }
            s.raf = requestAnimationFrame(loop);
        };
        loop();
    },
    idleMeter: function () {
        const cv = this.host && this.host.querySelector('.vr-meter'); if (!cv) return;
        const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.18)';
        for (let i = 0; i < 56; i++) g.fillRect(i * (cv.width / 56) + 1, cv.height / 2 - 1.5, cv.width / 56 - 3, 3);
    },

    drawList: function () {
        const box = this.host && this.host.querySelector('.vr-list'); if (!box) return;
        const l = this.list(), E = Lite6.esc;
        if (!l.length) { box.innerHTML = `<div class="l4-mut" style="text-align:center;padding:18px">${E(tl('l.voicerec.no_recordings_yet_press_the_red_butt'))}</div>`; return; }
        box.innerHTML = l.map(r => `<div class="l4-card" data-id="${r.id}" style="margin-bottom:8px">
            <div class="l4-row"><span style="font-size:18px">🎙️</span><div class="l4-grow"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(r.name)}</div>
                <div class="l4-mut">${E(LiteUI.fmtTime(r.t))} · ${this.fmt(r.dur)} · ${E(LiteUI.fmtSize(r.size))}</div></div>
                <button data-a="play" title="${E(tl('l.voicerec.play'))}">▶</button>
                ${r.text ? `<button data-a="sum" title="${E(tl('l.voicerec.summarize_with_berkeai'))}">🧠</button>` : ''}
                <button data-a="dl" title="${E(tl('l.berkeoyun.download'))}">⬇</button>
                <button class="dng" data-a="del" title="${E(tl('l.berkestudio.delete'))}">🗑</button></div>
            <div class="vr-ex" style="margin-top:8px"></div></div>`).join('');
    },
    fileData: function (name) {
        try {
            const home = ['Kullanıcılar', VirtualFS.homeName(), 'Ses Kayıtları'];
            const prev = VirtualFS.currentPath; VirtualFS.currentPath = home;
            try { const d = VirtualFS.getCurrentDir(); const n = d && d.children && d.children[name]; return n ? n.content : null; } finally { VirtualFS.currentPath = prev; }
        } catch (e) { return null; }
    },
    onList: function (e) {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const card = b.closest('[data-id]'); if (!card) return;
        const r = this.list().find(x => x.id === card.dataset.id); if (!r) return;
        const ex = card.querySelector('.vr-ex'), a = b.dataset.a;
        if (a === 'play') {
            const data = this.fileData(r.name);
            if (!data) { ex.textContent = tl('l.voicerec.file_not_found_maybe_deleted_in_expl'); return; }
            const s = this.S(); if (s.player) { try { s.player.pause(); } catch (er) {} }
            ex.innerHTML = '<audio controls style="width:100%"></audio>';
            const au = ex.querySelector('audio'); au.src = data; au.play().catch(() => {}); s.player = au;
        } else if (a === 'dl') {
            const data = this.fileData(r.name); if (!data) return;
            const link = document.createElement('a'); link.href = data; link.download = r.name; document.body.appendChild(link); link.click(); link.remove();
        } else if (a === 'sum') {
            ex.textContent = '🧠 …';
            Lite6.ai('Aşağıdaki konuşma metnini, metnin kendi dilinde, kısa maddeler halinde özetle. Sadece özeti yaz:\n\n' + r.text)
                .then(t => { ex.innerHTML = `<div class="l4-card" style="white-space:pre-wrap">${Lite6.esc(t)}</div>`; })
                .catch(er => { ex.textContent = tl('l.voicerec.could_not_summarize') + (er.message || er); });
        } else if (a === 'del') {
            if (!confirm(tl('l.voicerec.delete_this_recording'))) return;
            try {
                const prev = VirtualFS.currentPath; VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Ses Kayıtları'];
                try { VirtualFS.deleteItem(r.name); if (r.txt) VirtualFS.deleteItem(r.txt); } finally { VirtualFS.currentPath = prev; }
                if (VirtualFS.scheduleSave) VirtualFS.scheduleSave();
            } catch (er) {}
            this.saveList(this.list().filter(x => x.id !== r.id)); this.drawList();
        }
    },
    teardown: function () {
        const s = this.st;
        if (s) {
            try { if (s.sr) { s.sr.onend = null; s.sr.stop(); } } catch (e) {}
            try { if (s.rec && s.rec.state !== 'inactive') { s.rec.onstop = null; s.rec.stop(); } } catch (e) {}
            try { s.stream && s.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
            try { s.ctx && s.ctx.close(); } catch (e) {}
            clearInterval(s.tick); cancelAnimationFrame(s.raf);
            try { s.player && s.player.pause(); } catch (e) {}
        }
        this.st = null; this.host = null;
    }
};
LiteApps.register('voicerec', { setup: (win, body) => VoiceRecApp.render(body), teardown: () => VoiceRecApp.teardown() });
