(function () {
    'use strict';
    if (typeof window === 'undefined' && typeof module === 'undefined') return;

    const WIN = 0.05, MIN_SIL = 0.5, PAD = 0.12;

    function findSilences(data, sr, from, to, opt) {
        opt = opt || {}; const win = opt.win || WIN, minSil = opt.minSil || MIN_SIL, pad = opt.pad == null ? PAD : opt.pad;
        const a0 = Math.max(0, Math.floor(from * sr)), a1 = Math.min(data.length, Math.floor(to * sr)), step = Math.max(1, Math.floor(win * sr));
        const rms = []; let peak = 0;
        for (let i = a0; i + step <= a1; i += step) { let s = 0; for (let j = 0; j < step; j++) s += data[i + j] * data[i + j]; const r = Math.sqrt(s / step); rms.push(r); if (r > peak) peak = r; }
        if (!rms.length || peak < 1e-4) return [];
        const thr = Math.max(peak * 0.08, 0.004), out = []; let runStart = -1;
        const flush = (endIdx) => {
            if (runStart < 0) return;
            const s = from + runStart * win, e = from + endIdx * win;
            if (e - s >= minSil) { const ps = s + pad, pe = e - pad; if (pe - ps > 0.15) out.push([ps, pe]); }
            runStart = -1;
        };
        rms.forEach((r, i) => { if (r < thr) { if (runStart < 0) runStart = i; } else flush(i); });
        flush(rms.length);
        return out;
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = { findSilences };
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const note = (m, i) => { try { BerkeStudio.notify(i || '🔇', m, true); } catch (e) { if (typeof showNotification === 'function') showNotification('BerkeStudio', m, i || '🔇', true); } };

    async function autoCutSilence() {
        const B = window.BerkeStudio; if (!B || !B.seq) return;
        const c = B.seq.clips.find(x => x.id === B.selectedClipId);
        if (!c || (c.kind !== 'video' && c.kind !== 'audio')) { note(T('Önce bir video/ses klibi seç', 'Select a video/audio clip first'), '✂️'); return; }
        if (c.speed && c.speed !== 1) { note(T('Hız ≠ 1 olan kliplerde desteklenmiyor', 'Not supported for speed ≠ 1'), '⚠️'); return; }
        const m = B.media.find(x => x.id === c.mediaId); if (!m || !m.file) { note(T('Medya dosyası bulunamadı', 'Media file not found'), '⚠️'); return; }
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { note('AudioContext yok', '⚠️'); return; }
        note(T('Ses analiz ediliyor…', 'Analyzing audio…'), '⏳');
        let sil, actx;
        try {
            actx = new AC(); const audio = await actx.decodeAudioData(await m.file.arrayBuffer());
            sil = findSilences(audio.getChannelData(0), audio.sampleRate, c.inPoint, c.outPoint);
        } catch (e) { note(T('Ses çözülemedi (ses kanalı yok olabilir)', 'Could not decode audio (maybe no audio track)'), '⚠️'); return; }
        finally { try { actx && actx.close(); } catch (e) { } }
        if (!sil.length) { note(T('Kesilecek sessizlik bulunamadı', 'No silence found'), 'ℹ️'); return; }
        const toTl = s => c.start + (s - c.inPoint);
        let cut = 0, saved = 0;
        for (let k = sil.length - 1; k >= 0; k--) {
            const a = toTl(sil[k][0]), b = toTl(sil[k][1]);
            const cur = B.seq.clips.find(x => x.id === c.id); if (!cur) break;
            if (b < cur.start + cur.duration - 0.05) { const r = B._splitCore(cur, b); if (!r.ok) continue; }
            const base = B.seq.clips.find(x => x.id === c.id);
            const r2 = B._splitCore(base, a); if (!r2.ok) continue;
            const mid = r2.right; if (!mid) continue;
            B.rippleDeleteClip(mid.id); cut++; saved += (b - a);
        }
        try { B._renderTimeline(); B._renderProgram(); } catch (e) { }
        note(cut ? (cut + T(' sessiz bölüm kesildi, ', ' silent parts cut, ') + saved.toFixed(1) + T(' sn kazanıldı (Ctrl+Z ile geri al)', 's saved (Ctrl+Z to undo)')) : T('Kesim yapılamadı (klip kilitli olabilir)', 'No cut made (clip may be locked)'), cut ? '✅' : '⚠️');
    }

    window.StudioSilenceCut = { run: autoCutSilence, findSilences };

    setInterval(() => {
        const sp = document.getElementById('bks-split');
        if (!sp || document.getElementById('bks-silence')) return;
        const b = document.createElement('button'); b.id = 'bks-silence'; b.className = sp.className; b.type = 'button';
        b.textContent = '🔇 ' + T('Sessizleri kes', 'Cut silences'); b.title = T('Seçili klipteki sessiz aralıkları otomatik kes', 'Auto-cut silent gaps in the selected clip');
        b.onclick = autoCutSilence; sp.insertAdjacentElement('afterend', b);
    }, 2000);

    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._ssc) return; CommandPalette._ssc = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () { const c = oc(); c.push({ id: 'cmd:studiosilence', group: 'commands', icon: '🔇', title: T('BerkeStudio: sessizlikleri otomatik kes', 'BerkeStudio: auto-cut silences'), keys: 'studio sessiz kes silence cut video montaj', run: () => autoCutSilence(), sub: T('Seçili klipteki boşlukları siler', 'Removes gaps in the selected clip') }); return c; };
    })();
})();
