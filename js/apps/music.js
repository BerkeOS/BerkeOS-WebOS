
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
            vizRAF: null
        };

        function musicLoadPlaylistMeta() {
            try {
                return JSON.parse(localStorage.getItem(musicPlaylistKey()) || '[]');
            } catch (e) {
                return [];
            }
        }

        function musicSavePlaylistMeta() {
            const meta = MusicState.playlist.map(t => ({ name: t.name, dirPath: t.dirPath }));
            localStorage.setItem(musicPlaylistKey(), JSON.stringify(meta));
        }

        function musicRebuildPlaylistFromMeta() {
            const meta = musicLoadPlaylistMeta();
            const rebuilt = [];
            meta.forEach(m => {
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
                MusicState.audioEl.addEventListener('ended', () => musicNext());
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
                analyser.fftSize = 64;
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
                if (!canvas) { MusicState.vizRAF = null; return; }
                MusicState.vizRAF = requestAnimationFrame(draw);
                const c2d = canvas.getContext('2d');
                analyser.getByteFrequencyData(dataArray);
                c2d.clearRect(0, 0, canvas.width, canvas.height);
                const barGap = 2;
                const barWidth = (canvas.width / bufferLength) - barGap;
                let x = 0;
                for (let i = 0; i < bufferLength; i++) {
                    const v = dataArray[i] / 255;
                    const barHeight = Math.max(2, v * canvas.height);
                    c2d.fillStyle = `hsl(${195 - v * 150}, 90%, 55%)`;
                    c2d.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                    x += barWidth + barGap;
                }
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

        function musicDrawIdleBars() {
            const canvas = document.getElementById('music-visualizer-canvas');
            if (!canvas) return;
            const c2d = canvas.getContext('2d');
            c2d.clearRect(0, 0, canvas.width, canvas.height);
            c2d.fillStyle = 'rgba(255,255,255,0.08)';
            c2d.fillRect(0, canvas.height - 2, canvas.width, 2);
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

        function setupMusic(win) {
            musicRebuildPlaylistFromMeta();
            renderMusic();
        }

        function renderMusic() {
            musicSyncWidget();
            const win = document.querySelector('.window[data-app="music"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const track = MusicState.playlist[MusicState.index];

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;padding:20px;background:rgba(0,0,0,0.3);overflow-y:auto;">
                    <div style="text-align:center;font-size:48px;margin-bottom:12px;">🎵</div>
                    <div style="text-align:center;font-size:18px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" id="music-title">${track ? Security.escapeHtml(musicDisplayName(track.name)) : t('music.playlist_empty', 'Çalma listesi boş')}</div>
                    <div style="text-align:center;color:#888;font-size:13px;" id="music-artist">${track ? Security.escapeHtml('C:\\BerkeOS\\' + track.dirPath.join('\\')) : t('music.add_song_start', 'Bir şarkı ekleyerek başla')}</div>
                    <canvas id="music-visualizer-canvas" width="440" height="56" style="width:100%;height:56px;margin-top:14px;border-radius:6px;background:rgba(0,0,0,0.25);"></canvas>
                    <div style="margin:16px 0;display:flex;justify-content:center;align-items:center;gap:20px;font-size:28px;">
                        <button onclick="musicPrev()" style="background:none;border:none;color:#fff;cursor:pointer;font-size:24px;">⏮</button>
                        <button onclick="musicToggle()" id="music-play-btn" class="play-circle-btn" title="${t('music.play_pause', 'Oynat/Duraklat')}"><span class="play-shape"></span></button>
                        <button onclick="musicNext()" style="background:none;border:none;color:#fff;cursor:pointer;font-size:24px;">⏭</button>
                        <input type="range" min="0" max="1" step="0.01" value="1" oninput="musicSetVolume(this.value)" title="${t('music.volume', 'Ses')}" style="width:60px;margin-left:8px;">
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;">
                        <span style="color:#666;font-size:12px;" id="music-time">0:00</span>
                        <div onclick="musicSeek(event)" id="music-progress-track" style="flex:1;height:4px;background:rgba(255,255,255,0.1);border-radius:4px;cursor:pointer;">
                            <div id="music-progress" style="width:0%;height:100%;background:linear-gradient(90deg,#00D4FF,#FF6B35);border-radius:4px;"></div>
                        </div>
                        <span style="color:#666;font-size:12px;" id="music-duration">0:00</span>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;margin-bottom:6px;">
                        <span style="color:#aaa;font-size:12px;font-weight:600;">📃 ${t('music.playlist', 'Çalma Listesi')} (${MusicState.playlist.length})</span>
                        <span style="display:flex;gap:6px;"><button onclick="MusicBridge.toAmp(true)" title="${t('music.to_amp', 'Çalma listesini Berkeamp\'e gönder')}" style="padding:5px 10px;background:rgba(255,179,0,0.15);border:1px solid rgba(255,179,0,0.25);border-radius:6px;color:#ffb300;cursor:pointer;font-size:11.5px;">🎧 Berkeamp</button><button onclick="musicUploadFiles()" style="padding:5px 10px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">+ ${t('music.add_music', 'Müzik Ekle')}</button></span>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:4px;">
                        ${MusicState.playlist.length === 0
                            ? `<div style="color:#555;font-size:12px;text-align:center;padding:20px 0;">${t('music.empty_hint', 'Henüz şarkı yok — "+ Müzik Ekle" ile kendi dosyalarını yükle, ya da Explorer\'dan bir ses dosyasına çift tıkla.')}</div>`
                            : MusicState.playlist.map((t, i) => `
                                <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;background:${i === MusicState.index ? 'rgba(0,212,255,0.1)' : 'transparent'};">
                                    <span onclick="musicPlayIndex(${i})" style="flex:1;min-width:0;cursor:pointer;color:${i === MusicState.index ? '#00D4FF' : '#ccc'};font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i === MusicState.index && MusicState.playing ? '▶ ' : ''}${Security.escapeHtml(musicDisplayName(t.name))}</span>
                                    <span onclick="musicMove(${i}, -1)" style="cursor:pointer;color:#666;font-size:12px;">▲</span>
                                    <span onclick="musicMove(${i}, 1)" style="cursor:pointer;color:#666;font-size:12px;">▼</span>
                                    <span onclick="musicRemoveFromPlaylist(${i})" style="cursor:pointer;color:#666;font-size:13px;">✕</span>
                                </div>
                            `).join('')}
                    </div>
                </div>
            `;

            const audio = musicGetAudioEl();
            if (track) {
                if (audio.src !== track.content) audio.src = track.content;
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
            
            if (!track.content.startsWith('data:audio/')) {
                showNotification(t('music.format_error_title', '❌ Format Hatası'), t('music.format_error_msg', 'Desteklenmeyen ses formatı.'), '❌', true);
                return;
            }

            if (audio.src !== track.content) audio.src = track.content;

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
            audio.src = MusicState.playlist[i].content;
            audio.play().catch(() => showNotification(t('music.title_short', '❌ Müzik'), t('music.play_failed', 'Ses dosyası oynatılamadı.'), '❌'));
            MusicState.playing = true;
            renderMusic();
        }

        window.musicNext = function() {
            if (window.MusicBridge && MusicBridge.delegate('next')) return;
            if (!MusicState.playlist.length) return;
            const nextIndex = (MusicState.index + 1) % MusicState.playlist.length;
            musicPlayIndex(nextIndex);
        }

        window.musicPrev = function() {
            if (window.MusicBridge && MusicBridge.delegate('prev')) return;
            if (!MusicState.playlist.length) return;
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
