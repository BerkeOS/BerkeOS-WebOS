(function () {
    'use strict';
    if (typeof window === 'undefined' || window.BerkeBeat) return;

    const STEPS = 16, KEY = 'berkeos_beat_pat';
    const TRACKS = [
        { id: 'kick', name: 'Kick', color: '#ff5470' }, { id: 'snare', name: 'Snare', color: '#ffb142' },
        { id: 'hat', name: 'Hi-Hat', color: '#f9ed69' }, { id: 'clap', name: 'Clap', color: '#7bed9f' },
        { id: 'bass', name: 'Bas', color: '#70a1ff' }, { id: 'lead', name: 'Lead', color: '#c56cf0' }
    ];
    const BASS = [43, 43, 46, 41], LEAD = [67, 70, 72, 74, 75, 72, 70, 67];
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);

    function defaults() {
        const z = () => new Array(STEPS).fill(0);
        const p = { kick: z(), snare: z(), hat: z(), clap: z(), bass: z(), lead: z(), bpm: 120, swing: 0, mute: {} };
        [0, 4, 8, 12].forEach(i => p.kick[i] = 1); [4, 12].forEach(i => p.snare[i] = 1);
        for (let i = 0; i < STEPS; i += 2) p.hat[i] = 1; [0, 3, 8, 11].forEach(i => p.bass[i] = 1);
        return p;
    }
    function load() { try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p && p.kick && p.kick.length === STEPS) return Object.assign(defaults(), p); } catch (e) { } return defaults(); }
    function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }

    function noiseBuf(ctx) { const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
    function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function voice(ctx, out, nb, id, t, step) {
        const g = ctx.createGain(); g.connect(out);
        if (id === 'kick') {
            const o = ctx.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
            env(g, t, 0.003, 0.28, 1); o.connect(g); o.start(t); o.stop(t + 0.35);
        } else if (id === 'snare' || id === 'clap' || id === 'hat') {
            const s = ctx.createBufferSource(); s.buffer = nb; const f = ctx.createBiquadFilter();
            f.type = id === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = id === 'hat' ? 7000 : id === 'clap' ? 1500 : 2200;
            env(g, t, 0.002, id === 'hat' ? 0.05 : id === 'clap' ? 0.14 : 0.16, id === 'hat' ? 0.35 : 0.7);
            s.connect(f); f.connect(g); s.start(t); s.stop(t + 0.3);
            if (id === 'snare') { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 190; env(og, t, 0.002, 0.1, 0.4); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.15); }
        } else if (id === 'bass') {
            const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(BASS[(step >> 2) % BASS.length]);
            const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.25);
            env(g, t, 0.005, 0.26, 0.55); o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.32);
        } else if (id === 'lead') {
            const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = mtof(LEAD[step % LEAD.length]);
            const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
            env(g, t, 0.01, 0.16, 0.18); o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.22);
        }
    }

    function writeWav(buf) {
        const ch = buf.numberOfChannels, n = buf.length, len = n * ch * 2, ab = new ArrayBuffer(44 + len), v = new DataView(ab);
        const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        w(0, 'RIFF'); v.setUint32(4, 36 + len, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
        v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len, true);
        let o = 44; const d = []; for (let c = 0; c < ch; c++) d.push(buf.getChannelData(c));
        for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, d[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7FFF, true); o += 2; }
        return new Blob([ab], { type: 'audio/wav' });
    }

    function stepTime(p, i, spb) { return i * spb + ((i % 2) ? spb * 0.5 * (p.swing / 100) : 0); }

    async function exportWav(p) {
        const spb = 60 / p.bpm / 4, loops = 2, dur = spb * STEPS * loops + 0.6;
        const ctx = new OfflineAudioContext(2, Math.ceil(44100 * dur), 44100), out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
        const nb = noiseBuf(ctx);
        for (let l = 0; l < loops; l++) for (let i = 0; i < STEPS; i++) TRACKS.forEach(tr => { if (p[tr.id][i] && !p.mute[tr.id]) voice(ctx, out, nb, tr.id, l * spb * STEPS + stepTime(p, i, spb), i); });
        return writeWav(await ctx.startRendering());
    }

    const B = { p: load(), ctx: null, out: null, nb: null, playing: false, step: 0, timer: 0, next: 0, ui: null };

    function ensureCtx() {
        if (!B.ctx) { const AC = window.AudioContext || window.webkitAudioContext; B.ctx = new AC(); B.out = B.ctx.createGain(); B.out.gain.value = 0.8; B.out.connect(B.ctx.destination); B.nb = noiseBuf(B.ctx); }
        if (B.ctx.state === 'suspended') B.ctx.resume();
    }
    function tick() {
        const spb = 60 / B.p.bpm / 4;
        while (B.next < B.ctx.currentTime + 0.12) {
            const i = B.step, t = B.next + ((i % 2) ? spb * 0.5 * (B.p.swing / 100) : 0);
            TRACKS.forEach(tr => { if (B.p[tr.id][i] && !B.p.mute[tr.id]) voice(B.ctx, B.out, B.nb, tr.id, Math.max(t, B.ctx.currentTime), i); });
            const at = i, delay = Math.max(0, (t - B.ctx.currentTime) * 1000); setTimeout(() => paintPlayhead(at), delay);
            B.next += spb; B.step = (B.step + 1) % STEPS;
        }
    }
    function play() { ensureCtx(); if (B.playing) return; B.playing = true; B.step = 0; B.next = B.ctx.currentTime + 0.05; B.timer = setInterval(tick, 25); paintBtn(); }
    function stop() { B.playing = false; clearInterval(B.timer); paintPlayhead(-1); paintBtn(); }

    function paintPlayhead(i) { if (!B.ui) return; B.ui.querySelectorAll('.bb-cell.ph').forEach(c => c.classList.remove('ph')); if (i >= 0) B.ui.querySelectorAll('.bb-cell[data-s="' + i + '"]').forEach(c => c.classList.add('ph')); }
    function paintBtn() { if (!B.ui) return; const b = B.ui.querySelector('#bb-play'); if (b) b.textContent = B.playing ? '⏹ ' + T('Durdur', 'Stop') : '▶ ' + T('Çal', 'Play'); }

    function render(body) {
        B.ui = body;
        const rows = TRACKS.map(tr => `<div class="bb-row"><button class="bb-m${B.p.mute[tr.id] ? ' off' : ''}" data-m="${tr.id}" title="mute">${tr.name}</button>` +
            B.p[tr.id].map((v, i) => `<div class="bb-cell${v ? ' on' : ''}${i % 4 === 0 ? ' q' : ''}" data-t="${tr.id}" data-s="${i}" style="--c:${tr.color}"></div>`).join('') + '</div>').join('');
        body.innerHTML = `<style>
.bb{height:100%;background:linear-gradient(160deg,#12141f,#1b1030);color:#eef;padding:14px;display:flex;flex-direction:column;gap:12px;font-size:13px;overflow:auto}
.bb-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.bb button{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.15);color:inherit;border-radius:9px;padding:6px 12px;cursor:pointer;font:inherit}
.bb button:hover{background:rgba(255,255,255,.18)}
.bb #bb-play{background:var(--accent-color,#00D4FF);color:#00131a;font-weight:800;border:0;min-width:92px}
.bb input[type=range]{accent-color:var(--accent-color,#00D4FF)}
.bb-grid{display:flex;flex-direction:column;gap:6px}
.bb-row{display:flex;gap:4px;align-items:center}
.bb-m{width:74px;text-align:left;flex:0 0 auto}.bb-m.off{opacity:.4;text-decoration:line-through}
.bb-cell{flex:1;min-width:14px;height:36px;border-radius:6px;background:rgba(255,255,255,.07);cursor:pointer;border:1px solid rgba(255,255,255,.06)}
.bb-cell.q{background:rgba(255,255,255,.12)}
.bb-cell.on{background:var(--c);box-shadow:0 0 12px var(--c)}
.bb-cell.ph{outline:2px solid #fff;outline-offset:-2px}
.bb-note{opacity:.55;font-size:11.5px}
</style><div class="bb">
<div class="bb-bar"><button id="bb-play">▶ ${T('Çal', 'Play')}</button>
<label>BPM <input id="bb-bpm" type="range" min="60" max="200" value="${B.p.bpm}"> <b id="bb-bpmv">${B.p.bpm}</b></label>
<label>Swing <input id="bb-sw" type="range" min="0" max="60" value="${B.p.swing}"> </label>
<button id="bb-rnd">🎲 ${T('Rastgele', 'Random')}</button><button id="bb-clr">🧹 ${T('Temizle', 'Clear')}</button><button id="bb-wav">💾 WAV</button></div>
<div class="bb-grid">${rows}</div>
<div class="bb-note">${T('Hücrelere tıkla, kanal adına tıklayıp sessize al. Boşluk = çal/durdur. Desen otomatik kaydedilir.', 'Click cells, click a track name to mute. Space = play/stop. Pattern autosaves.')}</div></div>`;
        const $ = s => body.querySelector(s);
        body.querySelectorAll('.bb-cell').forEach(c => c.onclick = () => {
            const t = c.dataset.t, s = +c.dataset.s; B.p[t][s] = B.p[t][s] ? 0 : 1; c.classList.toggle('on', !!B.p[t][s]); save(B.p);
            if (B.p[t][s]) { ensureCtx(); voice(B.ctx, B.out, B.nb, t, B.ctx.currentTime, s); }
        });
        body.querySelectorAll('.bb-m').forEach(b => b.onclick = () => { B.p.mute[b.dataset.m] = !B.p.mute[b.dataset.m]; b.classList.toggle('off', !!B.p.mute[b.dataset.m]); save(B.p); });
        $('#bb-play').onclick = () => B.playing ? stop() : play();
        $('#bb-bpm').oninput = e => { B.p.bpm = +e.target.value; $('#bb-bpmv').textContent = B.p.bpm; save(B.p); };
        $('#bb-sw').oninput = e => { B.p.swing = +e.target.value; save(B.p); };
        $('#bb-clr').onclick = () => { TRACKS.forEach(t => B.p[t.id].fill(0)); save(B.p); render(body); };
        $('#bb-rnd').onclick = () => { TRACKS.forEach(t => { const d = t.id === 'hat' ? 0.5 : t.id === 'kick' ? 0.3 : 0.2; B.p[t.id] = B.p[t.id].map((_, i) => (Math.random() < d + (i % 4 === 0 && t.id === 'kick' ? 0.5 : 0)) ? 1 : 0); }); save(B.p); render(body); };
        $('#bb-wav').onclick = async () => {
            try { const blob = await exportWav(B.p), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'berkebeat.wav'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
            catch (e) { if (typeof showNotification === 'function') showNotification('BerkeBeat', String(e.message || e), '⚠️'); }
        };
        paintBtn();
    }
    const onKey = e => { if (B.ui && B.ui.isConnected && e.code === 'Space' && !/input|textarea|select/i.test((e.target.tagName || '')) && B.ui.closest('.window.active')) { e.preventDefault(); B.playing ? stop() : play(); } };
    document.addEventListener('keydown', onKey);

    window.BerkeBeat = { render, play, stop, exportWav, state: B };

    let tries = 0;
    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { if (tries++ < 60) setTimeout(reg, 400); return; }
        if (BerkeDW.apps.some(a => a.id === 'berkebeat')) return;
        BerkeDW.apps.push({ id: 'berkebeat', name: 'BerkeBeat', icon: '🥁', category: 'Medya', installed: true });
        LiteApps.register('berkebeat', { setup: (win, body) => render(body), teardown: () => { stop(); B.ui = null; } });
    })();
    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._bb) return; CommandPalette._bb = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () { const c = oc(); c.push({ id: 'cmd:berkebeat', group: 'commands', icon: '🥁', title: 'BerkeBeat', keys: 'beat müzik yap sekansör drum davul daw ritim', run: () => openApp('berkebeat'), sub: T('Mini müzik stüdyosu', 'Mini music studio') }); return c; };
    })();
})();
