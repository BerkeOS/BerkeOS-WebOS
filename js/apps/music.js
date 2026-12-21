
        const MUSIC_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'flac', 'aac', 'weba', 'ogg'];
        window.isAudioFile = function(name) {
            const ext = (name.split('.').pop() || '').toLowerCase();
            return MUSIC_AUDIO_EXTENSIONS.includes(ext);
        }

        function musicPlaylistKey() {
            return (typeof SystemUsers !== 'undefined') ? SystemUsers.key('berkeos_music_playlist_meta') : 'berkeos_music_playlist_meta';
        }

        const MusicState = {
            playlist: [],
            index: -1,
            playing: false,
            audioEl: null,
            audioCtx: null,
            analyser: null,
            vizRAF: null,
            favs: new Set(),
            favsLoaded: false,
            view: 'home',
            query: '',
            shuffle: false,
            repeat: false
        };

        function musicLoadPlaylistMeta() {
            try {
                return JSON.parse(localStorage.getItem(musicPlaylistKey()) || '[]');
            } catch (e) {
                return [];
            }
        }

        function musicSavePlaylistMeta() {
            const meta = MusicState.playlist.map(t => ({ name: t.name, dirPath: t.dirPath, url: t.url }));
            localStorage.setItem(musicPlaylistKey(), JSON.stringify(meta));
        }

        function musicRebuildPlaylistFromMeta() {
            const meta = musicLoadPlaylistMeta();
            const rebuilt = [];
            meta.forEach(m => {
                if (m.url) { rebuilt.push({ name: m.name, dirPath: [], url: m.url, content: m.url }); return; }
                const dir = explorerResolveDirNode(m.dirPath);
                const node = dir?.children?.[m.name];
                if (node && node.type === 'file' && node.content) {
                    rebuilt.push({ name: m.name, dirPath: m.dirPath, content: node.content });
                }
            });
            MusicState.playlist = rebuilt;
            if (MusicState.index >= rebuilt.length) MusicState.index = rebuilt.length ? 0 : -1;
        }

        function musicGetAudioEl() {
            if (!MusicState.audioEl) {
                MusicState.audioEl = new Audio();
                MusicState.audioEl.addEventListener('timeupdate', musicUpdateProgress);
                MusicState.audioEl.addEventListener('loadedmetadata', musicUpdateProgress);
                MusicState.audioEl.addEventListener('ended', () => musicNext(true));
                if (window.MusicBridge) MusicBridge.watch(MusicState.audioEl, 'music');
                if ('mediaSession' in navigator) {
                    const ms = navigator.mediaSession, a = MusicState.audioEl;
                    const upd = () => {
                        const tr = MusicState.playlist[MusicState.index];
                        if (!tr) return;
                        try { ms.metadata = new MediaMetadata({ title: String(tr.name || '').replace(/\.[^.]+$/, ''), artist: t('music.berkeos_music', 'BerkeOS Müzik'), album: tr.dirPath || '' }); } catch (e) {}
                    };
                    a.addEventListener('play', () => { upd(); ms.playbackState = 'playing'; });
                    a.addEventListener('pause', () => { ms.playbackState = 'paused'; });
                    a.addEventListener('loadedmetadata', upd);
                    const set = (k, fn) => { try { ms.setActionHandler(k, fn); } catch (e) {} };
                    set('play', () => { if (a.paused) musicToggle(); });
                    set('pause', () => { if (!a.paused) musicToggle(); });
                    set('previoustrack', () => musicPrev());
                    set('nexttrack', () => musicNext());
                    set('seekto', (d) => { if (d.seekTime != null) a.currentTime = d.seekTime; });
                    set('seekbackward', (d) => { a.currentTime = Math.max(0, a.currentTime - (d.seekOffset || 10)); });
                    set('seekforward', (d) => { a.currentTime = Math.min(a.duration || 1e9, a.currentTime + (d.seekOffset || 10)); });
                }
            }
            return MusicState.audioEl;
        }

        function musicSetupAudioGraph() {
            if (MusicState.analyser) return true;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return false;
                const audio = musicGetAudioEl();
                const ctx = new AudioCtx();
                const source = ctx.createMediaElementSource(audio);
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 256;
                analyser.smoothingTimeConstant = 0.75;
                source.connect(analyser);
                analyser.connect(ctx.destination);
                MusicState.audioCtx = ctx;
                MusicState.analyser = analyser;
                return true;
            } catch (e) {
                console.warn('Görselleştirici kurulamadı:', e);
                return false;
            }
        }

        function musicStartVisualizer() {
            if (!musicSetupAudioGraph()) return;
            if (MusicState.audioCtx.state === 'suspended') MusicState.audioCtx.resume().catch(() => {});
            if (MusicState.vizRAF) return;

            const analyser = MusicState.analyser;
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const draw = () => {
                const canvas = document.getElementById('music-visualizer-canvas');
                if (!canvas || (window.MusicPlus && !MusicPlus.cfg.viz)) { MusicState.vizRAF = null; return; }
                MusicState.vizRAF = requestAnimationFrame(draw);
                analyser.getByteFrequencyData(dataArray);
                musicDrawWave(canvas, dataArray);
            };
            draw();
        }

        function musicStopVisualizer() {
            if (MusicState.vizRAF) {
                cancelAnimationFrame(MusicState.vizRAF);
                MusicState.vizRAF = null;
            }
            musicDrawIdleBars();
        }

        function musicDrawWave(canvas, data) {
            const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, N = 96, step = W / N, mid = H / 2;
            c.clearRect(0, 0, W, H);
            const g = c.createLinearGradient(0, 0, W, 0);
            g.addColorStop(0, '#6d28d9'); g.addColorStop(.5, '#c084fc'); g.addColorStop(1, '#6d28d9');
            c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = 3;
            c.shadowColor = 'rgba(168,85,247,.9)'; c.shadowBlur = 14;
            for (let i = 0; i < N; i++) {
                const p = Math.abs((i + .5) / N * 2 - 1);
                const env = .25 + .75 * Math.pow(1 - p, 1.4);
                let amp;
                if (data) { const bi = Math.min(data.length - 1, Math.floor(p * data.length * .75)); amp = Math.max(.04, (data[bi] / 255) * env * 1.15); }
                else amp = .04 + .09 * env * (.5 + .5 * Math.sin(i * 1.7));
                const h = Math.min(1, amp) * H * .95, x = i * step + step / 2;
                c.beginPath(); c.moveTo(x, mid - h / 2); c.lineTo(x, mid + h / 2); c.stroke();
            }
        }

        function musicDrawIdleBars() {
            const canvas = document.getElementById('music-visualizer-canvas');
            if (canvas) musicDrawWave(canvas, null);
        }

        window.musicAddTrack = function(name, dirPath, content, autoplay) {
            let i = MusicState.playlist.findIndex(t => t.name === name && JSON.stringify(t.dirPath) === JSON.stringify(dirPath));
            if (i === -1) {
                MusicState.playlist.push({ name, dirPath, content });
                i = MusicState.playlist.length - 1;
                musicSavePlaylistMeta();
            }
            if (autoplay) musicPlayIndex(i); else renderMusic();
            return i;
        };

        window.musicOpenFile = function(filename, dirPath, content) {
            openApp('music');
            const existingIndex = MusicState.playlist.findIndex(
                t => t.name === filename && JSON.stringify(t.dirPath) === JSON.stringify(dirPath)
            );
            if (existingIndex !== -1) {
                musicPlayIndex(existingIndex);
            } else {
                MusicState.playlist.push({ name: filename, dirPath, content });
                musicSavePlaylistMeta();
                musicPlayIndex(MusicState.playlist.length - 1);
            }
            renderMusic();
        };

        function musicThumbStyle(name) {
            if (window.MusicPlus) return MusicPlus.coverStyle(name);
            let h = 7;
            for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
            const a = h % 360, b = (a + 50 + (h % 60)) % 360;
            return `background:linear-gradient(135deg,hsl(${a} 72% 52%),hsl(${b} 78% 36%))`;
        }
        function musicFavsKey() {
            return (typeof SystemUsers !== 'undefined') ? SystemUsers.key('berkeos_music_favs') : 'berkeos_music_favs';
        }
        function musicLoadFavs() {
            try { MusicState.favs = new Set(JSON.parse(localStorage.getItem(musicFavsKey()) || '[]')); } catch (e) { MusicState.favs = new Set(); }
            MusicState.favsLoaded = true;
        }
        window.musicToggleFav = function(i) {
            const idx = (typeof i === 'number') ? i : MusicState.index;
            const tr = MusicState.playlist[idx];
            if (!tr) return;
            const k = (tr.dirPath || []).join('/') + '/' + tr.name;
            if (!MusicState.favsLoaded) musicLoadFavs();
            if (MusicState.favs.has(k)) MusicState.favs.delete(k); else MusicState.favs.add(k);
            try { localStorage.setItem(musicFavsKey(), JSON.stringify(Array.from(MusicState.favs))); } catch (e) {}
            renderMusic();
        };
        window.musicSetView = function(v) { MusicState.view = v; renderMusic(); };
        window.musicApplyQuery = function() {
            const q = (MusicState.query || '').trim().toLowerCase();
            document.querySelectorAll('.mp [data-n]').forEach(el => { el.style.display = (!q || el.dataset.n.includes(q)) ? '' : 'none'; });
        };
        window.musicSetQuery = function(v) {
            MusicState.query = v || '';
            if (MusicState.query.trim() && MusicState.view === 'home') { MusicState.view = 'library'; MusicState.focusSearch = true; renderMusic(); return; }
            musicApplyQuery();
        };

        function setupMusic(win) {
            musicRebuildPlaylistFromMeta();
            renderMusic();
        }

        function musicSetSrc(audio, track) {
            if (audio.getAttribute('src') === track.content) return;
            if (track.url) audio.crossOrigin = 'anonymous'; else audio.removeAttribute('crossorigin');
            audio.src = track.content;
        }

        function renderMusic() {
            musicSyncWidget();
            const win = document.querySelector('.window[data-app="music"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const track = MusicState.playlist[MusicState.index];

            if (!MusicState.favsLoaded) musicLoadFavs();
            const S = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${d}</svg>`;
            const IC = {
                note: S('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
                home: S('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
                lib: S('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M3 10h6"/>'),
                search: S('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
                plus: S('<path d="M12 5v14M5 12h14"/>'),
                amp: S('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/>'),
                clock: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
                heart: S('<path d="M12 20s-7-4.6-9.3-9A5.2 5.2 0 0 1 12 6.3 5.2 5.2 0 0 1 21.3 11C19 15.4 12 20 12 20z"/>'),
                heartf: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.6-4.9-10-9.7A5.7 5.7 0 0 1 12 6.1a5.7 5.7 0 0 1 10 5.2C19.6 16.1 12 21 12 21z"/></svg>`,
                prev: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 5v14L8 12z"/><rect x="5" y="5" width="2.6" height="14" rx="1"/></svg>`,
                next: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5v14l10-7z"/><rect x="16.4" y="5" width="2.6" height="14" rx="1"/></svg>`,
                play: `<svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 8 4.8z"/></svg>`,
                pause: `<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.6" height="16" rx="1.5"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.5"/></svg>`,
                vol: S('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
                shuf: S('<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
                rep: S('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'),
                del: S('<path d="M18 6L6 18M6 6l12 12"/>')
            };
            const esc = (x) => Security.escapeHtml(String(x == null ? '' : x));
            const favKey = (tr) => (tr.dirPath || []).join('/') + '/' + tr.name;
            const isFav = (tr) => !!tr && MusicState.favs.has(favKey(tr));
            const folderOf = (tr) => (tr && tr.dirPath && tr.dirPath.length) ? tr.dirPath[tr.dirPath.length - 1] : 'BerkeOS';
            const thumb = (tr) => `<span class="mp-th" style="${musicThumbStyle(tr ? tr.name : '')}">${IC.note}</span>`;
            const live = MusicState.playing;
            const view = MusicState.view || 'home';
            const all = MusicState.playlist.map((tr, i) => ({ tr, i }));
            const favCount = all.filter(x => isFav(x.tr)).length;
            let items = all;
            if (view === 'favs') items = all.filter(x => isFav(x.tr));
            if (view === 'recent') items = all.slice().reverse().slice(0, 30);
            const viewTitle = { library: t('music.library', 'Kitaplık'), favs: t('music.favorites', 'Favorilerim'), recent: t('music.recent', 'Son Eklenenler') }[view] || '';
            const cls = (i) => (i === MusicState.index ? ' on' : '') + (i === MusicState.index && live ? ' live' : '');
            const eq = '<span class="mp-eq"><i></i><i></i><i></i></span>';

            const queue = all.map(({ tr, i }) => `
                <div class="mp-qrow${cls(i)}" data-n="${esc(musicDisplayName(tr.name).toLowerCase())}" onclick="musicPlayIndex(${i})">
                    ${thumb(tr)}<span class="mp-qt"><b>${esc(musicDisplayName(tr.name))}</b><small>${esc(folderOf(tr))}</small></span>${eq}
                    <button class="mp-qx" onclick="event.stopPropagation();musicRemoveFromPlaylist(${i})">${IC.del}</button>
                </div>`).join('');

            const emptyBox = (msg) => `<div class="mp-empty">${IC.note}<div>${msg}</div></div>`;
            const emptyHint = t('music.empty_hint', 'Henüz şarkı yok — "+ Müzik Ekle" ile kendi dosyalarını yükle, ya da Explorer\'dan bir ses dosyasına çift tıkla.');

            let center = window.MusicPlus ? MusicPlus.view(view) : null;
            if (center) {  }
            else if (view === 'home') {
                center = `
                    <div class="mp-stage"><canvas id="music-visualizer-canvas" width="900" height="260"></canvas></div>
                    <div class="mp-info">
                        <div class="mp-it">
                            <div class="mp-title" id="music-title">${track ? esc(musicDisplayName(track.name)) : t('music.playlist_empty', 'Çalma listesi boş')}</div>
                            <div class="mp-sub" id="music-artist">${track ? esc(folderOf(track)) : t('music.add_song_start', 'Bir şarkı ekleyerek başla')}</div>
                        </div>
                        ${track ? `<button class="mp-heart${isFav(track) ? ' on' : ''}" onclick="musicToggleFav()" title="${t('music.favorites', 'Favorilerim')}">${isFav(track) ? IC.heartf : IC.heart}</button>` : ''}
                    </div>
                    <div class="mp-seek">
                        <div class="mp-track" id="music-progress-track" onclick="musicSeek(event)"><div id="music-progress" style="width:0%"></div></div>
                        <div class="mp-times"><span id="music-time">0:00</span><span id="music-duration">0:00</span></div>
                    </div>
                    <div class="mp-ctl">
                        <button class="mp-ib${MusicState.shuffle ? ' on' : ''}" onclick="musicToggleShuffle()" title="${t('music.shuffle', 'Karışık')}">${IC.shuf}</button>
                        <button class="mp-ib" onclick="musicPrev()" title="${t('music.prev', 'Önceki')}">${IC.prev}</button>
                        <button class="mp-play" onclick="musicToggle()" id="music-play-btn" title="${t('music.play_pause', 'Oynat/Duraklat')}">${IC.play}${IC.pause}</button>
                        <button class="mp-ib" onclick="musicNext()" title="${t('music.next', 'Sonraki')}">${IC.next}</button>
                        <button class="mp-ib${MusicState.repeat ? ' on' : ''}" onclick="musicToggleRepeat()" title="${t('music.repeat', 'Tekrarla')}">${IC.rep}</button>
                    </div>`;
            } else {
                const rows = items.map(({ tr, i }, k) => `
                    <div class="mp-lrow${cls(i)}" data-n="${esc(musicDisplayName(tr.name).toLowerCase())}" onclick="musicPlayIndex(${i})">
                        <span class="mp-n">${k + 1}</span>${thumb(tr)}
                        <span class="mp-qt"><b>${esc(musicDisplayName(tr.name))}</b><small>${esc(folderOf(tr))}</small></span>${eq}
                        <button class="mp-rh${isFav(tr) ? ' on' : ''}" onclick="event.stopPropagation();musicToggleFav(${i})">${isFav(tr) ? IC.heartf : IC.heart}</button>
                        <button class="mp-qx mx-add" title="+" onclick="event.stopPropagation();MusicPlus.pick(${i},this)">${IC.plus}</button>
                        <button class="mp-qx" onclick="event.stopPropagation();musicRemoveFromPlaylist(${i})">${IC.del}</button>
                    </div>`).join('');
                center = `
                    <div class="mp-lib">
                        <div class="mp-libh"><h2>${viewTitle}</h2><span>${items.length} ${t('music.songs', 'şarkı')}</span>
                            ${items.length ? `<button class="mp-pill primary" onclick="musicPlayIndex(${items[0].i})">${IC.play}${t('music.play_all', 'Tümünü Çal')}</button>` : ''}
                            <button class="mp-pill" onclick="musicUploadFiles()">${IC.plus}${t('music.add_music', 'Müzik Ekle')}</button>
                        </div>
                        <div class="mp-scroll">${items.length ? rows : emptyBox(all.length ? t('music.no_results', 'Bu listede şarkı yok.') : emptyHint)}</div>
                    </div>`;
            }

            const navBtn = (v, icon, label) => `<button class="mp-nav${view === v ? ' on' : ''}" onclick="musicSetView('${v}')">${icon}<span>${label}</span></button>`;
            const scrolls = Array.from(body.querySelectorAll('.mp-scroll')).map(el => el.scrollTop);

            body.innerHTML = `
                <div class="mpw"><div class="mp${live ? ' is-playing' : ''}">
                    <aside class="mp-sb">
                        <div class="mp-brand"><span class="mp-logo">${IC.note}</span><b>${t('music.title_short2', 'Müzik')}</b></div>
                        ${navBtn('home', IC.home, t('music.home', 'Ana Sayfa'))}
                        ${navBtn('library', IC.lib, t('music.library', 'Kitaplık'))}
                        <div class="mp-sep"></div>
                        ${window.MusicPlus ? MusicPlus.nav(view) : ''}
                        <div class="mp-sh"><span>${t('music.your_lists', 'Çalma Listelerin')}</span><button class="mp-plus" onclick="MusicPlus.newList()" title="+">${IC.plus}</button></div>
                        ${window.MusicPlus ? MusicPlus.lists(view) : ''}
                        <button class="mp-nav${view === 'favs' ? ' on' : ''}" onclick="musicSetView('favs')"><span class="mp-tile fav">${IC.heartf}</span><span>${t('music.favorites', 'Favorilerim')}</span><small>${favCount}</small></button>
                        <button class="mp-nav${view === 'recent' ? ' on' : ''}" onclick="musicSetView('recent')"><span class="mp-tile rec">${IC.clock}</span><span>${t('music.recent', 'Son Eklenenler')}</span><small>${Math.min(all.length, 30)}</small></button>
                        <div class="mp-sp"></div>
                        <button class="mp-nav" onclick="MusicBridge.toAmp(true)" title="${t('music.to_amp', 'Çalma listesini Berkeamp\'e gönder')}">${IC.amp}<span>Berkeamp</span></button>
                    </aside>
                    <section class="mp-main">
                        <label class="mp-search">${IC.search}<input id="music-search" type="text" autocomplete="off" placeholder="${t('music.search', 'Şarkı ara…')}" value="${esc(MusicState.query)}" oninput="musicSetQuery(this.value)"></label>
                        ${center}
                    </section>
                    <aside class="mp-side">
                        <h3>${t('music.queue', 'Şimdi Çalınanlar')}</h3>
                        <div class="mp-scroll">${all.length ? queue : emptyBox(emptyHint)}</div>
                    </aside>
                    <footer class="mp-bar">
                        ${thumb(track)}
                        <span class="mp-qt"><b>${track ? esc(musicDisplayName(track.name)) : t('music.playlist_empty', 'Çalma listesi boş')}</b><small>${track ? esc(folderOf(track)) : t('music.add_song_start', 'Bir şarkı ekleyerek başla')}</small></span>
                        ${track ? `<button class="mp-rh${isFav(track) ? ' on' : ''}" onclick="musicToggleFav()">${isFav(track) ? IC.heartf : IC.heart}</button>` : ''}
                        <span class="mp-bsp"></span>
                        <label class="mp-vol" title="${t('music.volume', 'Ses')}">${IC.vol}<input type="range" min="0" max="1" step="0.01" value="${MusicState.audioEl ? MusicState.audioEl.volume : 1}" oninput="musicSetVolume(this.value)"></label>
                        <button class="mp-ib" onclick="musicUploadFiles()" title="${t('music.add_music', 'Müzik Ekle')}">${IC.plus}</button>
                    </footer>
                </div></div>
            `;
            Array.from(body.querySelectorAll('.mp-scroll')).forEach((el, k) => { if (scrolls[k]) el.scrollTop = scrolls[k]; });
            musicApplyQuery();
            if (MusicState.focusSearch) {
                MusicState.focusSearch = false;
                const inp = document.getElementById('music-search');
                if (inp) { inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} }
            }

            const audio = musicGetAudioEl();
            if (track) {
                musicSetSrc(audio, track);
            }
            musicUpdateProgress();
            const playBtn = document.getElementById('music-play-btn');
            if (playBtn) playBtn.classList.toggle('playing', MusicState.playing && !audio.paused);

            if (MusicState.playing && !audio.paused) {
                musicStartVisualizer();
            } else {
                musicStopVisualizer();
            }
        }

        window.musicCurrentTrack = function() {
            const t = MusicState.playlist[MusicState.index];
            return (t && typeof t.content === 'string') ? { name: t.name, content: t.content, playing: !!(MusicState.audioEl && !MusicState.audioEl.paused) } : null;
        };

        window.musicDisplayName = function(filename) {
            return filename.replace(/\.[^.]+$/, '');
        }

        window.formatTime = function(seconds) {
            if (!isFinite(seconds) || seconds < 0) seconds = 0;
            const m = Math.floor(seconds / 60);
            const s = Math.floor(seconds % 60);
            return `${m}:${s.toString().padStart(2, '0')}`;
        }

        window.musicSyncWidget = function() {
            const track = MusicState.playlist[MusicState.index];
            const audio = MusicState.audioEl;
            const wCard = document.getElementById('widget-music-card');
            const wTitle = document.getElementById('widget-music-title2');
            const wArtist = document.getElementById('widget-music-artist2');
            const wPlayBtn = document.getElementById('widget-music-play-btn');
            const amp = window.MusicBridge && MusicBridge.nowPlaying();
            const isPlaying = amp ? amp.playing : (MusicState.playing && !!audio && !audio.paused);
            if (wTitle) wTitle.textContent = amp ? amp.title : (track ? musicDisplayName(track.name) : t('music.playlist_empty', 'Çalma listesi boş'));
            if (wArtist) wArtist.textContent = amp ? amp.sub : (track ? t('music.berkeos_music', 'BerkeOS Müzik') : t('music.add_song_short', 'Bir şarkı ekle'));
            if (wPlayBtn) wPlayBtn.classList.toggle('playing', isPlaying);
            if (wCard) wCard.classList.toggle('playing', isPlaying);
        }

        window.musicUpdateProgress = function() {
            const audio = MusicState.audioEl;
            const timeEl = document.getElementById('music-time');
            const durEl = document.getElementById('music-duration');
            const progEl = document.getElementById('music-progress');
            const wProgFill = document.getElementById('widget-music-progress-fill');
            if (audio && timeEl) timeEl.textContent = formatTime(audio.currentTime);
            if (audio && durEl) durEl.textContent = formatTime(audio.duration);
            if (audio && progEl && audio.duration) progEl.style.width = (audio.currentTime / audio.duration * 100) + '%';
            if (wProgFill) wProgFill.style.width = (audio && audio.duration ? (audio.currentTime / audio.duration * 100) : 0) + '%';
            musicSyncWidget();
        }

        window.musicSeek = function(e) {
            const audio = MusicState.audioEl;
            if (!audio || !audio.duration) return;
            const track = document.getElementById('music-progress-track');
            const rect = track.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            audio.currentTime = ratio * audio.duration;
            musicUpdateProgress();
        }

        window.musicSetVolume = function(v) {
            const audio = musicGetAudioEl();
            audio.volume = parseFloat(v);
        }

        window.musicToggle = function() {
            if (window.MusicBridge && MusicBridge.delegate('toggle')) return;
            if (!MusicState.playlist.length) return;
            if (MusicState.index === -1) MusicState.index = 0;
            const audio = musicGetAudioEl();
            const track = MusicState.playlist[MusicState.index];
            if (!track) return;
            
            if (!track.url && !track.content.startsWith('data:audio/')) {
                showNotification(t('music.format_error_title', '❌ Format Hatası'), t('music.format_error_msg', 'Desteklenmeyen ses formatı.'), '❌', true);
                return;
            }

            musicSetSrc(audio, track);

            if (audio.paused) {
                audio.play().then(() => {
                    MusicState.playing = true;
                    renderMusic();
                }).catch(error => {
                    console.error('Audio playback failed:', error);
                    showNotification(t('music.error_title', '❌ Müzik Hatası'), t('music.playback_blocked', 'Oynatma engellendi.'), '❌', true);
                    MusicState.playing = false;
                    renderMusic();
                });
            } else {
                audio.pause();
                MusicState.playing = false;
                renderMusic();
            }
        }

        window.musicPlayIndex = function(i) {
            if (i < 0 || i >= MusicState.playlist.length) return;
            MusicState.index = i;
            const audio = musicGetAudioEl();
            musicSetSrc(audio, MusicState.playlist[i]);
            if (window.MusicPlus) audio.playbackRate = MusicPlus.cfg.rate;
            audio.play().catch(() => showNotification(t('music.title_short', '❌ Müzik'), t('music.play_failed', 'Ses dosyası oynatılamadı.'), '❌'));
            MusicState.playing = true;
            renderMusic();
        }

        window.musicNext = function(auto) {
            if (window.MusicBridge && MusicBridge.delegate('next')) return;
            if (!MusicState.playlist.length) return;
            if (auto === true && MusicState.repeat) { musicPlayIndex(MusicState.index); return; }
            if (window.MusicPlus) {
                if (auto === true && !MusicPlus.cfg.autoNext) { MusicState.playing = false; renderMusic(); return; }
                if (MusicPlus.step(1)) return;
            }
            const len = MusicState.playlist.length;
            let n = (MusicState.index + 1) % len;
            if (MusicState.shuffle && len > 1) { do { n = Math.floor(Math.random() * len); } while (n === MusicState.index); }
            musicPlayIndex(n);
        }

        window.musicToggleShuffle = function() { MusicState.shuffle = !MusicState.shuffle; renderMusic(); }
        window.musicToggleRepeat = function() { MusicState.repeat = !MusicState.repeat; renderMusic(); }

        window.musicPrev = function() {
            if (window.MusicBridge && MusicBridge.delegate('prev')) return;
            if (!MusicState.playlist.length) return;
            if (MusicState.audioEl && MusicState.audioEl.currentTime > 3) { MusicState.audioEl.currentTime = 0; return; }
            if (window.MusicPlus && MusicPlus.step(-1)) return;
            const prevIndex = (MusicState.index - 1 + MusicState.playlist.length) % MusicState.playlist.length;
            musicPlayIndex(prevIndex);
        }

        window.musicMove = function(i, dir) {
            const j = i + dir;
            if (j < 0 || j >= MusicState.playlist.length) return;
            [MusicState.playlist[i], MusicState.playlist[j]] = [MusicState.playlist[j], MusicState.playlist[i]];
            if (MusicState.index === i) MusicState.index = j;
            else if (MusicState.index === j) MusicState.index = i;
            musicSavePlaylistMeta();
            renderMusic();
        }

        window.musicRemoveFromPlaylist = function(i) {
            const wasPlaying = i === MusicState.index;
            MusicState.playlist.splice(i, 1);
            if (wasPlaying) {
                const audio = MusicState.audioEl;
                if (audio) audio.pause();
                MusicState.playing = false;
                MusicState.index = -1;
            } else if (MusicState.index > i) {
                MusicState.index--;
            }
            musicSavePlaylistMeta();
            renderMusic();
        }

        window.musicUploadFiles = function() {
            let input = document.getElementById('music-file-input');
            if (!input) {
                input = document.createElement('input');
                input.type = 'file';
                input.id = 'music-file-input';
                input.accept = 'audio/*';
                input.multiple = true;
                input.style.display = 'none';
                document.body.appendChild(input);
            }
            input.value = '';
            input.onchange = () => {
                const files = Array.from(input.files || []);
                if (!files.length) return;
                const dir = VirtualFS.getCurrentDir();
                let addedCount = 0;

                files.forEach(file => {
                    if (!file.type.startsWith('audio/')) return;
                    if (file.size > 40 * 1024 * 1024) {
                        showNotification(t('music.warn_title', '⚠️ Müzik'), t('music.too_large', null, {name: file.name}), '⚠️');
                        return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                        const uniqueName = dir ? archiveUniqueName(dir, file.name) : file.name;
                        if (VirtualFS.createFile(uniqueName, reader.result)) {
                            musicAddTrack(uniqueName, VirtualFS.currentPath.slice(), reader.result, false);
                            addedCount++;
                            if (addedCount === files.length) {
                                showNotification(t('music.added_title', '🎵 Eklendi'), t('music.added_msg', null, {count: addedCount}), '🎵', true);
                            }
                        }
                    };
                    reader.readAsDataURL(file);
                });
            };
            input.click();
        }

        window.musicRebuildPlaylistFromMeta = musicRebuildPlaylistFromMeta;
        window.setupMusic = setupMusic;
        window.isAudioFile = isAudioFile;
        window.renderMusic = renderMusic;
