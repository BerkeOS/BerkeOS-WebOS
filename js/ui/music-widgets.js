(function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const host = () => document.getElementById('desktop-widgets');
    const reduced = () => document.documentElement.classList.contains('lite-reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const fmt = (s) => { if (!isFinite(s) || s < 0) s = 0; return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
    const storeKey = () => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key('berkeos_music_widgets') : 'berkeos_music_widgets';

    const I = {
        prev: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
        next: '<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
        play: '<svg class="i-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
        pause: '<svg class="i-pause" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
        vol: '<svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:currentColor"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        note: '<svg class="mw-note" viewBox="0 0 24 24"><path d="M9 18V6l11-2v12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" /><circle cx="17.5" cy="16" r="3"/></svg>'
    };
    const S_PREV = () => tl('l.music_widgets.previous');
    const S_NEXT = () => tl('l.music_widgets.next');
    const S_PLAY = () => tl('l.music_widgets.play_pause');
    const btn = (act, extra) => '<button class="mw-b mw-b-' + act + '" data-mw-act="' + act + '" title="' + esc(act === 'prev' ? S_PREV() : act === 'next' ? S_NEXT() : S_PLAY()) + '" ' + (extra || '') + '>' + (act === 'toggle' ? I.play + I.pause : I[act]) + '</button>';
    const cover = (cls) => '<div class="mw-cover ' + (cls || '') + '" data-mw="cover" data-mw-act="open">' + I.note + '</div>';
    const mq = (name, cls) => '<div class="mw-mq ' + (cls || 'mw-title') + '"><span data-mw="' + name + '"></span></div>';
    const seek = (cls) => '<div class="mw-seek ' + (cls || '') + '" data-mw-seek><div class="mw-seek-fill" data-mw="bar"></div><i class="mw-knob"></i></div>';

    function readState() {
        const s = { has: false, title: '', artist: '', playing: false, cur: 0, dur: 0, key: '', url: '', src: 'music', audio: null, vol: 1 };
        let amp = null;
        try { amp = window.MusicBridge && MusicBridge.nowPlaying(); } catch (e) {}
        if (amp) {
            const w = window.Webamp; s.src = 'amp'; s.has = true; s.title = amp.title || ''; s.artist = amp.sub || 'BerkeAmp'; s.playing = !!amp.playing; s.audio = w && w.audio;
            const t = w && w.list && w.list[w.idx];
            if (t) { s.url = t.url || ''; s.key = 'amp:' + (t.vfs || t.url || t.name); }
        } else if (typeof MusicState !== 'undefined') {
            const tr = MusicState.playlist[MusicState.index], a = MusicState.audioEl;
            if (tr) {
                s.has = true; s.title = (typeof musicDisplayName === 'function') ? musicDisplayName(tr.name) : String(tr.name).replace(/\.[^.]+$/, '');
                s.artist = tl('l.music_widgets.berkeos_music'); s.url = tr.content || '';
                s.key = 'm:' + (tr.dirPath || []).join('/') + '/' + tr.name;
            }
            s.audio = a; s.playing = !!(MusicState.playing && a && !a.paused);
        }
        if (s.audio) { s.cur = s.audio.currentTime || 0; s.dur = isFinite(s.audio.duration) ? s.audio.duration : 0; s.vol = s.audio.volume; }
        return s;
    }

    const u8 = (str) => { const b = atob(str), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
    const ss = (b, p) => ((b[p] & 127) << 21) | ((b[p + 1] & 127) << 14) | ((b[p + 2] & 127) << 7) | (b[p + 3] & 127);
    const u32 = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
    function id3Size(h) { if (!h || h.length < 10 || h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33) return 0; return ss(h, 6) + 10 + ((h[5] & 0x10) ? 10 : 0); }
    function decText(b, enc) {
        try {
            if (enc === 1) {
                if (b.length >= 2 && b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b.subarray(2));
                if (b.length >= 2 && b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b.subarray(2));
                return new TextDecoder('utf-16le').decode(b);
            }
            if (enc === 2) return new TextDecoder('utf-16be').decode(b);
            return new TextDecoder(enc === 3 ? 'utf-8' : 'windows-1252').decode(b);
        } catch (e) { return ''; }
    }
    const clean = (s) => String(s || '').replace(/\u0000+$/, '').replace(/\u0000/g, ' / ').trim();
    function parsePic(b, d0, d1, v2) {
        const enc = b[d0]; let p = d0 + 1;
        if (v2) p += 3; else { while (p < d1 && b[p] !== 0) p++; p++; }
        p++;
        if (enc === 1 || enc === 2) { while (p + 1 < d1 && !(b[p] === 0 && b[p + 1] === 0)) p += 2; p += 2; } else { while (p < d1 && b[p] !== 0) p++; p++; }
        if (p >= d1) return null;
        const d = b.subarray(p, d1); let mime = null;
        if (d[0] === 0xFF && d[1] === 0xD8) mime = 'image/jpeg'; else if (d[0] === 0x89 && d[1] === 0x50) mime = 'image/png';
        else if (d[0] === 0x47 && d[1] === 0x49) mime = 'image/gif'; else if (d[0] === 0x52 && d[1] === 0x49) mime = 'image/webp';
        return mime ? { data: d, mime: mime } : null;
    }
    function parseID3(b) {
        const out = { title: '', artist: '', album: '', pic: null };
        if (!id3Size(b)) return null;
        const ver = b[3]; let p = 10; const end = Math.min(b.length, id3Size(b));
        if (ver < 2 || ver > 4) return out;
        if (b[5] & 0x40) p += (ver === 4 ? ss(b, p) : u32(b, p) + 4);
        const v2 = ver === 2, hdr = v2 ? 6 : 10;
        while (p + hdr <= end) {
            const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], v2 ? 0 : b[p + 3]).replace(/\u0000/g, '');
            const fsz = v2 ? ((b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5]) : (ver === 4 ? ss(b, p + 4) : u32(b, p + 4));
            if (!/^[A-Z0-9]{3,4}$/.test(id) || fsz <= 0) break;
            const d0 = p + hdr, d1 = d0 + fsz; if (d1 > b.length) break;
            const txt = () => clean(decText(b.subarray(d0 + 1, d1), b[d0]));
            if (id === 'TIT2' || id === 'TT2') out.title = txt();
            else if (id === 'TPE1' || id === 'TP1') out.artist = txt();
            else if (id === 'TALB' || id === 'TAL') out.album = txt();
            else if ((id === 'APIC' || id === 'PIC') && !out.pic) out.pic = parsePic(b, d0, d1, v2);
            p = d1;
        }
        return out;
    }
    async function readHead(url) {
        if (!url) return null;
        const CAP = 8 * 1024 * 1024;
        if (url.slice(0, 5) === 'data:') {
            const c = url.indexOf(','); if (c < 0 || url.slice(0, c).slice(-7) !== ';base64') return null;
            const total = id3Size(u8(url.substr(c + 1, 16))); if (!total) return null;
            return u8(url.substr(c + 1, Math.ceil(Math.min(total, CAP) / 3) * 4));
        }
        if (url.slice(0, 5) === 'blob:') {
            const blob = await (await fetch(url)).blob();
            const total = id3Size(new Uint8Array(await blob.slice(0, 10).arrayBuffer())); if (!total) return null;
            return new Uint8Array(await blob.slice(0, Math.min(total, CAP)).arrayBuffer());
        }
        return null;
    }
    function pal(h, s) {
        s = Math.max(48, Math.min(88, s));
        return { c1: 'hsl(' + h + ' ' + s + '% 60%)', c2: 'hsl(' + ((h + 40) % 360) + ' ' + s + '% 47%)', c3: 'hsl(' + ((h + 325) % 360) + ' ' + Math.round(s * 0.8) + '% 22%)' };
    }
    function hashColors(str) { let h = 7; str = String(str || 'berke'); for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return pal(h % 360, 70); }
    function palette(url) {
        return new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => {
                try {
                    const c = document.createElement('canvas'); c.width = c.height = 24;
                    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 24);
                    const d = x.getImageData(0, 0, 24, 24).data; let R = 0, G = 0, B = 0, W = 0;
                    for (let i = 0; i < d.length; i += 4) {
                        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), sat = mx ? (mx - mn) / mx : 0, w = 0.04 + sat * sat * (mx / 255);
                        R += d[i] * w; G += d[i + 1] * w; B += d[i + 2] * w; W += w;
                    }
                    const r = R / W / 255, g = G / W / 255, b = B / W / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
                    let h = 0; if (dl) { if (mx === r) h = ((g - b) / dl) % 6; else if (mx === g) h = (b - r) / dl + 2; else h = (r - g) / dl + 4; }
                    h = Math.round(((h * 60) + 360) % 360);
                    res(pal(h, Math.round((mx ? dl / mx : 0) * 100 + 25)));
                } catch (e) { rej(e); }
            };
            im.onerror = rej; im.src = url;
        });
    }
    const Meta = {
        cache: new Map(), pending: new Set(), fb: {},
        fallback(s) { const k = s.title || ''; return this.fb[k] || (this.fb[k] = { title: '', artist: '', art: '', c: hashColors(k) }); },
        get(s) {
            if (!s.key) return null;
            const c = this.cache.get(s.key); if (c) return c;
            if (!this.pending.has(s.key)) {
                this.pending.add(s.key);
                this.load(s).then(m => {
                    this.cache.set(s.key, m);
                    if (this.cache.size > 8) { const k = this.cache.keys().next().value, o = this.cache.get(k); if (o && o.art) URL.revokeObjectURL(o.art); this.cache.delete(k); }
                    this.pending.delete(s.key); MW.sync(true);
                });
            }
            return null;
        },
        async load(s) {
            const out = { title: '', artist: '', album: '', art: '', c: null };
            try {
                const t = parseID3(await readHead(s.url));
                if (t) { out.title = t.title; out.artist = t.artist; out.album = t.album; if (t.pic) out.art = URL.createObjectURL(new Blob([t.pic.data], { type: t.pic.mime })); }
            } catch (e) {}
            if (out.art) { try { out.c = await palette(out.art); } catch (e) {} }
            if (!out.c) out.c = hashColors(out.title || s.title);
            return out;
        }
    };

    function makeViz() {
        const N = 32;
        return {
            n: N, out: new Float32Array(N), peak: new Float32Array(N), bass: 0, buf: null, real: false,
            tryEnable() {
                try {
                    if (MusicState.analyser || typeof musicSetupAudioGraph !== 'function') return;
                    if (!(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
                    if (musicSetupAudioGraph() && MusicState.audioCtx) MusicState.audioCtx.resume().catch(() => {});
                } catch (e) {}
            },
            frame(s, now, forceSynth) {
                const o = this.out; let tgt = null; this.real = false;
                if (!forceSynth && s.src === 'music' && s.playing && typeof MusicState !== 'undefined') {
                    if (!MusicState.analyser) this.tryEnable();
                    const an = MusicState.analyser;
                    if (an && MusicState.audioCtx && MusicState.audioCtx.state === 'running') {
                        if (!this.buf || this.buf.length !== an.frequencyBinCount) this.buf = new Uint8Array(an.frequencyBinCount);
                        an.getByteFrequencyData(this.buf);
                        const Ln = this.buf.length; tgt = new Float32Array(N);
                        for (let i = 0; i < N; i++) {
                            const pos = Math.pow(i / (N - 1), 1.45) * (Ln * 0.78), a = Math.floor(pos), f = pos - a;
                            const v = (this.buf[a] * (1 - f) + this.buf[Math.min(Ln - 1, a + 1)] * f) / 255;
                            tgt[i] = Math.min(1, Math.pow(v, 1.2) * (0.8 + 0.7 * i / N) * 1.15);
                        }
                        this.real = true;
                    }
                }
                const t = now / 1000, playing = forceSynth || s.playing;
                for (let i = 0; i < N; i++) {
                    let g;
                    if (tgt) g = tgt[i];
                    else if (playing) g = Math.max(0.05, Math.min(1, (0.34 + 0.3 * Math.sin(t * 2.3 + i * 0.55) * Math.sin(t * 0.8 + i * 0.23) + 0.2 * Math.sin(t * 5.1 + i * 1.3)) * (1 - i / N * 0.45)));
                    else g = 0.03;
                    o[i] += (g - o[i]) * (g > o[i] ? 0.6 : 0.16);
                    this.peak[i] = Math.max(o[i], this.peak[i] - 0.012);
                }
                this.bass = (o[0] + o[1] + o[2]) / 3;
            }
        };
    }

    function fit(cv) { const r = cv.getBoundingClientRect(); return r; }
    function seeded(str) { let h = 2166136261 >>> 0; str = String(str || 'x'); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9E3779B9) >>> 0; return (h >>> 8) / 16777216; }; }
    const col = (en, v) => getComputedStyle(en.el).getPropertyValue(v).trim() || '#8b7bff';

    const V = {};
    const def = (id, o) => { o.id = id; V[id] = o; };

    def('aurora', {
        w: 330, h: 196,
        name: () => 'Aurora', desc: () => tl('l.music_widgets.glass_card_tinted_by_the_album_colours'),
        html: () => '<div class="mw-bgart" data-mw="bgart"></div><div class="mw-row">' + cover() + '<div class="mw-meta"><div class="mw-kick" data-mw="kick"></div>' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div></div>' +
            seek() + '<div class="mw-times"><span data-mw="cur">0:00</span><span data-mw="left">-0:00</span></div>' +
            '<div class="mw-ctl"><div class="mw-vwrap">' + I.vol + '<input class="mw-vol" type="range" min="0" max="1" step="0.01" value="1" data-mw-act="vol" data-mw="vol" aria-label="' + esc(tl('l.music_widgets.volume')) + '"></div><div class="mw-ctl-c">' + btn('prev') + btn('toggle') + btn('next') + '</div><span></span></div>'
    });

    def('spectrum', {
        w: 300, h: 178,
        name: () => tl('l.music_widgets.spectrum'), desc: () => tl('l.music_widgets.live_audio_spectrum_with_reflection'),
        html: () => '<div class="mw-row">' + cover('round') + '<div class="mw-meta">' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div><div class="mw-ctl-c">' + btn('prev') + btn('toggle') + btn('next') + '</div></div>' +
            '<canvas class="mw-cv" width="560" height="152" data-mw="cv"></canvas>' + seek('thin'),
        frame(en, s, viz) {
            const cv = en.refs.cv, x = cv.getContext('2d'), W = cv.width, H = cv.height, n = 36, pitch = W / n, bw = pitch * 0.62, base = H * 0.7;
            x.clearRect(0, 0, W, H);
            const g = x.createLinearGradient(0, base - H * 0.68, 0, base); g.addColorStop(0, col(en, '--c1')); g.addColorStop(1, col(en, '--c2'));
            for (let i = 0; i < n; i++) {
                const f = i / (n - 1) * (viz.n - 1), a = Math.floor(f), b = Math.min(viz.n - 1, a + 1), k = f - a;
                const v = viz.out[a] * (1 - k) + viz.out[b] * k, pk = viz.peak[a] * (1 - k) + viz.peak[b] * k;
                const hh = Math.max(4, v * H * 0.68), px = i * pitch + (pitch - bw) / 2;
                x.fillStyle = g; x.beginPath(); x.roundRect(px, base - hh, bw, hh, bw / 2); x.fill();
                x.globalAlpha = 0.22; const rh = Math.min(H * 0.26, hh * 0.45); x.beginPath(); x.roundRect(px, base + 3, bw, rh, bw / 2); x.fill(); x.globalAlpha = 1;
                x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(px, base - pk * H * 0.68 - 5, bw, 2.4);
            }
        }
    });

    def('vinyl', {
        w: 350, h: 164,
        name: () => tl('l.music_widgets.vinyl'), desc: () => tl('l.music_widgets.spinning_record_with_a_moving_tonearm'),
        html: () => '<div class="mw-deck"><div class="mw-rec">' + cover('round') + '</div><div class="mw-arm"><i></i></div></div>' +
            '<div class="mw-vmeta"><div class="mw-kick" data-mw="kick"></div>' + mq('title') + '<div class="mw-artist" data-mw="artist"></div>' + seek('thin') +
            '<div class="mw-times"><span data-mw="cur">0:00</span><span data-mw="dur">0:00</span></div><div class="mw-ctl-c">' + btn('prev') + btn('toggle') + btn('next') + '</div></div>'
    });

    def('capsule', {
        w: 290, h: 72,
        name: () => tl('l.music_widgets.capsule'), desc: () => tl('l.music_widgets.mini_pill_with_a_progress_ring'),
        html: () => '<div class="mw-ringwrap"><svg viewBox="0 0 52 52"><circle class="trk" cx="26" cy="26" r="24" pathLength="100"/><circle class="prg" data-mw="prg" cx="26" cy="26" r="24" pathLength="100"/></svg>' + cover('round') + '</div>' +
            '<div class="mw-meta">' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div><div class="mw-ctl-c">' + btn('toggle') + btn('next') + '</div>'
    });

    def('radial', {
        w: 250, h: 318,
        name: () => tl('l.music_widgets.radial'), desc: () => tl('l.music_widgets.pulsing_light_ring_around_the_cover'),
        html: () => '<div class="mw-stage"><canvas width="436" height="436" data-mw="cv"></canvas>' + cover('round') + '</div><div class="mw-meta">' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div>' +
            '<div class="mw-ctl-c">' + btn('prev') + btn('toggle') + btn('next') + '</div>',
        frame(en, s, viz) {
            const cv = en.refs.cv, x = cv.getContext('2d'), C = 218, R0 = 132, nb = 64, ratio = s.dur ? s.cur / s.dur : 0;
            x.clearRect(0, 0, 436, 436); x.lineCap = 'round';
            const c1 = col(en, '--c1'), c2 = col(en, '--c2');
            for (let i = 0; i < nb; i++) {
                const m = i < nb / 2 ? i : nb - 1 - i, v = viz.out[Math.min(viz.n - 1, Math.floor(m / (nb / 2) * (viz.n - 1)))], ang = (i / nb) * Math.PI * 2 - Math.PI / 2, len = 6 + v * 64;
                x.strokeStyle = i % 2 ? c1 : c2; x.lineWidth = 5; x.globalAlpha = 0.45 + v * 0.55;
                x.beginPath(); x.moveTo(C + Math.cos(ang) * R0, C + Math.sin(ang) * R0); x.lineTo(C + Math.cos(ang) * (R0 + len), C + Math.sin(ang) * (R0 + len)); x.stroke();
            }
            x.globalAlpha = 0.18; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(C, C, 119, 0, Math.PI * 2); x.stroke();
            x.globalAlpha = 1; x.strokeStyle = '#fff'; x.beginPath(); x.arc(C, C, 119, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2); x.stroke();
            const ea = -Math.PI / 2 + ratio * Math.PI * 2; x.fillStyle = '#fff'; x.beginPath(); x.arc(C + Math.cos(ea) * 119, C + Math.sin(ea) * 119, 5, 0, Math.PI * 2); x.fill();
            en.refs.cover.style.transform = 'scale(' + (1 + viz.bass * 0.07).toFixed(3) + ')';
        }
    });

    def('cassette', {
        w: 310, h: 232,
        name: () => tl('l.music_widgets.cassette'), desc: () => tl('l.music_widgets.retro_cassette_with_spinning_reels'),
        html: () => '<div class="mw-cas"><div class="mw-cas-label">' + mq('title', 'mw-title') + '<div class="mw-artist" data-mw="artist"></div></div>' +
            '<div class="mw-cas-win"><div class="mw-reel"><i class="mw-tape tl"></i><b class="mw-hub"></b></div><div class="mw-cnt" data-mw="cur">0:00</div><div class="mw-reel"><i class="mw-tape tr"></i><b class="mw-hub"></b></div></div>' +
            '<div class="mw-cas-foot"><span></span><span></span></div></div><div class="mw-keys">' + btn('prev') + btn('toggle') + btn('next') + '</div>'
    });

    def('wave', {
        w: 370, h: 140,
        name: () => tl('l.music_widgets.waveform'), desc: () => tl('l.music_widgets.click_the_waveform_to_scrub_the_song'),
        html: () => '<div class="mw-row">' + cover() + '<div class="mw-meta">' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div><div class="mw-ctl-c">' + btn('prev') + btn('toggle') + btn('next') + '</div></div>' +
            '<canvas class="mw-wv" width="680" height="108" data-mw="cv" data-mw-seek></canvas><div class="mw-times"><span data-mw="cur">0:00</span><span data-mw="dur">0:00</span></div>',
        frame(en, s, viz) {
            const cv = en.refs.cv, x = cv.getContext('2d'), W = cv.width, H = cv.height, n = 72, pitch = W / n, bw = pitch * 0.55, ratio = s.dur ? s.cur / s.dur : 0;
            if (en._wk !== s.key + '|' + s.title) { en._wk = s.key + '|' + s.title; const r = seeded(en._wk); let p = 0.5; en._wf = Array.from({ length: n }, () => { p = Math.max(0.12, Math.min(1, p + (r() - 0.5) * 0.7)); return 0.2 + p * 0.8; }); }
            x.clearRect(0, 0, W, H); const c1 = col(en, '--c1'), c2 = col(en, '--c2'), cur = Math.floor(ratio * n);
            for (let i = 0; i < n; i++) {
                let h = en._wf[i] * H * 0.9; if (s.playing && Math.abs(i - cur) < 4) h *= 1 + viz.bass * 0.35 * (1 - Math.abs(i - cur) / 4);
                h = Math.min(H, h); x.fillStyle = i <= cur ? (i % 2 ? c1 : c2) : 'rgba(255,255,255,.22)';
                x.beginPath(); x.roundRect(i * pitch + (pitch - bw) / 2, (H - h) / 2, bw, h, bw / 2); x.fill();
            }
        }
    });

    def('queue', {
        w: 330, h: 300,
        name: () => tl('l.music_widgets.up_next'), desc: () => tl('l.music_widgets.your_playlist_click_to_play'),
        html: () => '<div class="mw-row">' + cover() + '<div class="mw-meta"><div class="mw-kick" data-mw="kick"></div>' + mq('title') + '<div class="mw-artist" data-mw="artist"></div></div>' + btn('toggle') + '</div>' + seek('thin') + '<div class="mw-q-list" data-mw="list"></div>',
        update(en, s) {
            let items = [], cur = -1;
            if (en.demo) { items = ['Midnight Drive', 'Neon Rain', 'Slow Orbit', 'Glass Hours', 'Afterglow']; cur = 0; }
            else if (s.src === 'amp' && window.Webamp && Webamp.list) { items = Webamp.list.map(t => (Webamp._title ? Webamp._title(t) : t.name)); cur = Webamp.idx; }
            else if (typeof MusicState !== 'undefined') { items = MusicState.playlist.map(t => (typeof musicDisplayName === 'function' ? musicDisplayName(t.name) : t.name)); cur = MusicState.index; }
            const start = Math.max(0, Math.min(cur - 1, items.length - 5)), sig = s.src + '|' + cur + '|' + items.length + '|' + start + '|' + items.slice(start, start + 5).join('¦');
            if (en._qs === sig) return; en._qs = sig;
            en.refs.list.innerHTML = items.length ? items.slice(start, start + 5).map((t, k) => { const i = start + k; return '<div class="mw-q-item' + (i === cur ? ' cur' : '') + '" data-mw-act="q" data-i="' + i + '"><span class="mw-q-n">' + (i === cur ? '<span class="mw-q-eq"><i></i><i></i><i></i></span>' : (i + 1)) + '</span><span class="mw-q-t">' + esc(t) + '</span></div>'; }).join('')
                : '<div class="mw-q-empty" data-mw-act="open">' + esc(tl('l.music_widgets.playlist_is_empty_tap_to_add_music')) + '</div>';
        }
    });
    const ORDER = ['aurora', 'spectrum', 'vinyl', 'capsule', 'radial', 'cassette', 'wave', 'queue'];

    const MW = {
        live: new Map(), st: readState(), last: 0,
        list() { try { const a = JSON.parse(localStorage.getItem(storeKey()) || '[]'); return Array.isArray(a) ? a.filter(i => V[i]) : []; } catch (e) { return []; } },
        save(a) { try { localStorage.setItem(storeKey(), JSON.stringify(a)); } catch (e) {} },
        build(id, demo) {
            const v = V[id], el = document.createElement('div');
            el.className = 'mw2 mw-' + id; if (!demo) el.id = 'mw-' + id;
            el.innerHTML = '<div class="mw-in">' + v.html() + '</div>' + (demo ? '' : '<button class="mw-x" data-mw-act="remove" title="' + esc(tl('l.music_widgets.remove')) + '">✕</button>');
            const refs = {}; el.querySelectorAll('[data-mw]').forEach(n => { refs[n.dataset.mw] = n; });
            return { el: el, refs: refs, v: v, id: id, demo: !!demo };
        },
        add(id) {
            if (!V[id] || this.live.has(id) || !host()) return;
            const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en);
            const a = this.list(); if (a.indexOf(id) < 0) { a.push(id); this.save(a); }
            this.sync(true); this.place(en);
        },
        remove(id) {
            const en = this.live.get(id); if (!en) return;
            en.el.remove(); this.live.delete(id); this.save(this.list().filter(i => i !== id));
            try { WidgetDnD.forget && WidgetDnD.forget('mw-' + id); } catch (e) {}
            if (Gallery.el) Gallery.render();
        },
        place(en) {
            try {
                if (!window.WidgetDnD || !WidgetDnD.setPos) return;
                const W = innerWidth, H = innerHeight, w = en.el.offsetWidth || en.v.w, h = Math.max(en.el.offsetHeight, en.v.h * 0.9);
                const rects = [].slice.call(document.querySelectorAll('#desktop-widgets > *, .desktop-icon, #taskbar, #apple-dock')).filter(e => e !== en.el).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
                const hit = (x, y) => rects.some(r => x < r.right + 12 && x + w > r.left - 12 && y < r.bottom + 12 && y + h > r.top - 12);
                for (let y = 40; y + h < H - 90; y += 24) for (let x = W - w - 24; x >= 24; x -= 24) if (!hit(x, y)) return WidgetDnD.setPos('mw-' + en.id, x / W, y / H);
                { const k = (this.live.size % 6) * 32; WidgetDnD.setPos('mw-' + en.id, Math.max(0, W - w - 24 - k) / W, (60 + k) / H); }
            } catch (e) {}
        },
        init() {
            this.list().forEach(id => { if (!this.live.has(id) && host()) { const en = this.build(id, false); host().appendChild(en.el); this.live.set(id, en); } });
            this.sync(true);
        },
        sync(force) {
            const now = performance.now(); if (!force && now - this.last < 120) return; this.last = now;
            const s = readState(); this.st = s; const m = Meta.get(s) || Meta.fallback(s);
            this.live.forEach(en => apply(en, s, m));
            if (Gallery.el) Gallery.tick(now, true);
            Engine.kick(); if (!Engine.raf) this.paint(now);
        },
        paint(now) { const s = this.st; this.live.forEach(en => { if (en.v.frame) { try { en.v.frame(en, s, Viz, now); } catch (e) {} } }); },
        openGallery() { Gallery.open(); }
    };
    const Viz = makeViz(), DemoViz = makeViz();

    function setText(n, t) { if (n && n.textContent !== t) { n.textContent = t; return true; } return false; }
    function marquee(en) {
        requestAnimationFrame(() => en.el.querySelectorAll('.mw-mq').forEach(m => {
            const sp = m.firstElementChild, d = sp.scrollWidth - m.clientWidth;
            if (d > 4) { m.style.setProperty('--mq-d', d + 'px'); m.style.setProperty('--mq-t', (d / 26 + 4).toFixed(1) + 's'); m.classList.add('on'); } else m.classList.remove('on');
        }));
    }
    function apply(en, s, m) {
        const el = en.el, r = en.refs;
        el.classList.toggle('is-playing', !!s.playing); el.classList.toggle('is-empty', !s.has);
        const title = (m && m.title) || s.title || tl('l.music_widgets.playlist_is_empty');
        const artist = (m && m.artist) || (s.has ? s.artist : tl('l.music_widgets.add_a_song'));
        const ch = setText(r.title, title) | setText(r.artist, artist);
        setText(r.kick, s.src === 'amp' ? 'BERKEAMP' : tl('l.music_widgets.now_playing'));
        if (ch) marquee(en);
        const c = m && m.c; if (c && en._pal !== c.c1 + c.c2) { en._pal = c.c1 + c.c2; el.style.setProperty('--c1', c.c1); el.style.setProperty('--c2', c.c2); el.style.setProperty('--c3', c.c3); }
        const art = (m && m.art) || ''; if (en._art !== art) { en._art = art; const u = art ? 'url("' + art + '")' : ''; if (r.cover) r.cover.style.backgroundImage = u; if (r.bgart) r.bgart.style.backgroundImage = u; el.classList.toggle('has-art', !!art); }
        if (r.vol && s.audio && document.activeElement !== r.vol) { r.vol.value = s.vol; r.vol.style.setProperty('--v', (s.vol * 100) + '%'); }
        progress(en, s); if (en.v.update) en.v.update(en, s);
    }
    function progress(en, s) {
        const p = s.dur ? Math.min(1, s.cur / s.dur) : 0, r = en.refs;
        if (Math.abs((en._p || 0) - p) > 0.0004 || en._p === undefined) { en._p = p; en.el.style.setProperty('--p', p.toFixed(4)); if (r.bar) r.bar.style.width = (p * 100).toFixed(2) + '%'; if (r.prg) r.prg.style.strokeDashoffset = (100 - p * 100).toFixed(2); }
        setText(r.cur, fmt(s.cur)); setText(r.dur, fmt(s.dur)); setText(r.left, '-' + fmt(s.dur - s.cur));
    }

    const Engine = {
        raf: 0, last: 0,
        want() { return document.visibilityState !== 'hidden' && !reduced() && (Gallery.el || (MW.live.size && MW.st.playing)); },
        kick() { if (!this.raf && this.want()) this.raf = requestAnimationFrame(t => this.tick(t)); },
        tick(now) {
            this.raf = 0; if (!this.want()) { MW.paint(now); return; }
            if (now - this.last >= 32) {
                this.last = now; const s = MW.st; if (s.audio) { s.cur = s.audio.currentTime || 0; s.dur = isFinite(s.audio.duration) ? s.audio.duration : 0; }
                Viz.frame(s, now); MW.live.forEach(en => { progress(en, s); if (en.v.frame) { try { en.v.frame(en, s, Viz, now); } catch (e) {} } });
                if (Gallery.el) Gallery.tick(now);
            }
            this.raf = requestAnimationFrame(t => this.tick(t));
        }
    };

    function act(e) {
        const h = host(); if (!h) return;
        const rx = e.target.closest && e.target.closest('.mw-x'); if (rx) { const rr = rx.closest('.mw2'); if (rr && h.contains(rr)) { e.stopPropagation(); e.preventDefault(); MW.remove(rr.id.slice(3)); return; } }
        if (h.classList.contains('edit-mode')) return;
        const t = e.target.closest('[data-mw-act]'); if (!t || !h.contains(t) || t.dataset.mwAct === 'vol') return;
        const root = t.closest('.mw2'), a = t.dataset.mwAct, s = readState(); e.stopPropagation();
        if (a === 'remove') { MW.remove(root.id.slice(3)); return; }
        const open = () => { try { openApp(s.src === 'amp' ? 'webamp' : 'music'); } catch (x) {} };
        const empty = !s.has && !(typeof MusicState !== 'undefined' && MusicState.playlist.length);
        if (a === 'open') open();
        else if (a === 'toggle') { if (empty) open(); else if (typeof musicToggle === 'function') musicToggle(); }
        else if (a === 'prev' && typeof musicPrev === 'function') musicPrev();
        else if (a === 'next' && typeof musicNext === 'function') musicNext();
        else if (a === 'q') { const i = +t.dataset.i; if (s.src === 'amp' && window.Webamp) Webamp.play(i); else if (typeof musicPlayIndex === 'function') musicPlayIndex(i); }
        setTimeout(() => MW.sync(true), 90);
    }
    function onRemoveDown(e) { if (e.target.closest && e.target.closest('.mw-x')) e.stopPropagation(); }
    function seekDown(e) {
        const h = host(); if (!h || h.classList.contains('edit-mode') || e.button > 0) return;
        const sk = e.target.closest('[data-mw-seek]'); if (!sk || !h.contains(sk)) return;
        const s = readState(), a = s.audio; if (!a || !isFinite(a.duration) || !a.duration) return;
        e.preventDefault(); e.stopPropagation(); const root = sk.closest('.mw2'); root.classList.add('seeking');
        const go = (ev) => { const r = sk.getBoundingClientRect(); a.currentTime = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * a.duration; MW.st.cur = a.currentTime; MW.live.forEach(en => progress(en, MW.st)); MW.paint(performance.now()); };
        const up = () => { sk.removeEventListener('pointermove', go); sk.removeEventListener('pointerup', up); sk.removeEventListener('pointercancel', up); root.classList.remove('seeking'); try { sk.releasePointerCapture(e.pointerId); } catch (x) {} };
        try { sk.setPointerCapture(e.pointerId); } catch (x) {}
        sk.addEventListener('pointermove', go); sk.addEventListener('pointerup', up); sk.addEventListener('pointercancel', up); go(e);
    }
    function volInput(e) {
        const t = e.target; if (!t.matches || !t.matches('[data-mw-act="vol"]')) return;
        const a = readState().audio || (typeof musicGetAudioEl === 'function' ? musicGetAudioEl() : null);
        if (a) a.volume = parseFloat(t.value); t.style.setProperty('--v', (t.value * 100) + '%');
    }

    const Gallery = {
        el: null, page: 0, added: false, demos: [], demoT0: 0,
        size() { return innerWidth <= 560 ? 2 : 4; },
        open() {
            if (this.el) return; this.page = 0;
            const b = document.createElement('div'); b.className = 'mwg-back'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
            b.innerHTML = '<div class="mwg"><div class="mwg-head"><button class="mwg-ic" data-g="close" title="' + esc(tl('l.music_widgets.close')) + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><h3>' + esc(tl('l.music_widgets.music_widgets')) + '</h3><span class="mwg-count" data-g="count"></span></div><div class="mwg-grid" data-g="grid"></div><div class="mwg-pager"><button class="mwg-ic" data-g="prev" aria-label="prev"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><span data-g="pg"></span><button class="mwg-ic" data-g="next" aria-label="next"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="mwg-note">' + esc(tl('l.music_widgets.previews_use_sample_data_added_widgets_c')) + '</div></div>';
            document.body.appendChild(b); this.el = b; this.demoT0 = performance.now();
            b.addEventListener('click', (e) => {
                if (e.target === b) return this.close();
                const g = e.target.closest('[data-g]'); if (!g) return; const k = g.dataset.g, pages = Math.ceil(ORDER.length / this.size());
                if (k === 'close') this.close(); else if (k === 'prev') { this.page = (this.page - 1 + pages) % pages; this.render(); } else if (k === 'next') { this.page = (this.page + 1) % pages; this.render(); }
                else if (k === 'toggle') { const id = g.dataset.id; if (MW.live.has(id)) MW.remove(id); else { MW.add(id); this.added = true; } this.render(); }
            });
            this._key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } else if (e.key === 'ArrowRight') b.querySelector('[data-g=next]').click(); else if (e.key === 'ArrowLeft') b.querySelector('[data-g=prev]').click(); };
            document.addEventListener('keydown', this._key, true); this.render(); b.querySelector('[data-g=close]').focus(); Engine.kick();
        },
        close() { if (!this.el) return; document.removeEventListener('keydown', this._key, true); this.el.remove(); this.el = null; this.demos = []; },
        isOpen() { return !!this.el; },
        render() {
            const b = this.el; if (!b) return; const sz = this.size(), pages = Math.ceil(ORDER.length / sz); this.page = Math.min(this.page, pages - 1);
            const ids = ORDER.slice(this.page * sz, this.page * sz + sz), grid = b.querySelector('[data-g=grid]'); grid.innerHTML = ''; this.demos = [];
            const hues = [250, 330, 18, 160, 200, 40, 285, 120];
            ids.forEach(id => {
                const v = V[id], on = MW.live.has(id), tile = document.createElement('div'); tile.className = 'mwg-tile';
                tile.innerHTML = '<div class="mwg-prev"></div><div class="mwg-foot"><div class="mwg-name">' + esc(v.name()) + '<small>' + esc(v.desc()) + '</small></div><button class="mwg-add' + (on ? ' on' : '') + '" data-g="toggle" data-id="' + id + '">' + esc(on ? tl('l.music_widgets.remove') : tl('l.music_widgets.add')) + '</button></div>';
                const en = MW.build(id, true), pv = tile.querySelector('.mwg-prev'); pv.appendChild(en.el); grid.appendChild(tile);
                const p = pal(hues[ORDER.indexOf(id) % hues.length], 70); en.el.style.setProperty('--c1', p.c1); en.el.style.setProperty('--c2', p.c2); en.el.style.setProperty('--c3', p.c3);
                const sc = Math.min((pv.clientWidth - 24) / v.w, (pv.clientHeight - 20) / (en.el.offsetHeight || v.h), 1); en.el.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
                this.demos.push(en);
            });
            b.querySelector('[data-g=pg]').textContent = (this.page + 1) + ' / ' + pages;
            b.querySelector('[data-g=count]').textContent = MW.live.size ? (MW.live.size + ' ' + tl('l.music_widgets.active')) : '';
            this.tick(performance.now(), true);
        },
        tick(now, force) {
            const t = ((now - this.demoT0) / 1000), dur = 212, d = { has: true, title: 'Midnight Drive', artist: 'Berke Orchestra', playing: true, cur: (t * 1.0 + 38) % dur, dur: dur, src: 'music', key: 'demo', audio: null, vol: 0.8 };
            DemoViz.frame(d, now, true);
            this.demos.forEach(en => {
                if (!en._init) { en._init = true; apply(en, d, { title: '', artist: '', art: '', c: null }); }
                en.el.classList.add('is-playing'); en.el.classList.remove('is-empty'); progress(en, d);
                if (en.v.update) en.v.update(en, d);
                if (en.v.frame) en.v.frame(en, d, DemoViz, now);
            });
        }
    };

    function boot() {
        const h = host(); if (!h) return;
        h.addEventListener('click', act, true); h.addEventListener('pointerdown', onRemoveDown, true); h.addEventListener('pointerdown', seekDown, true); h.addEventListener('input', volInput);
        let tries = 0; const wrap = setInterval(() => {
            if (window.musicSyncWidget && !window.musicSyncWidget._mw) {
                const o = window.musicSyncWidget; window.musicSyncWidget = function () { const r = o.apply(this, arguments); try { MW.sync(); } catch (e) {} return r; }; window.musicSyncWidget._mw = true; clearInterval(wrap);
            } else if (++tries > 60) clearInterval(wrap);
        }, 500);
        setInterval(() => { if (MW.live.size && document.visibilityState !== 'hidden') MW.sync(); }, 1000);
        document.addEventListener('visibilitychange', () => { Engine.kick(); });
        const o = window.widgetAddAction;
        window.widgetAddAction = function (kind) {
            if (kind === 'widgets') { MW.openGallery(); return; }
            return o && o.apply(this, arguments);
        };
        try {
            if (window.WidgetBoard && WidgetBoard._musicHtml) {
                const om = WidgetBoard._musicHtml;
                WidgetBoard._musicHtml = function () { return om.call(this).replace(/<\/div>\s*$/, '<button class="mw-board-more" onclick="MusicWidgets.openGallery()">🎨 ' + esc(tl('l.music_widgets.new_music_widgets')) + '</button></div>'); };
            }
        } catch (e) {}
        MW.init(); setTimeout(() => MW.sync(true), 1500);
    }
    window.MusicWidgets = MW;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
