
        const VideoPlayer = {
            dirPath: [],
            list: [],
            index: -1
        };

        function videoPlayerOpenFile(filename, dirPath, dataUrl) {
            openApp('videoplayer');
            setTimeout(() => {
                const dir = explorerResolveDirNode(dirPath) || VirtualFS.getCurrentDir();
                const siblings = dir && dir.children
                    ? Object.entries(dir.children)
                        .filter(([name, node]) => node.type === 'file' && isVideoFile(name, node.content))
                        .map(([name, node]) => ({ name, content: node.content || '' }))
                    : [{ name: filename, content: dataUrl }];

                VideoPlayer.dirPath = dirPath.slice();
                VideoPlayer.list = siblings.length ? siblings : [{ name: filename, content: dataUrl }];
                VideoPlayer.index = Math.max(0, VideoPlayer.list.findIndex(f => f.name === filename));
                renderVideoPlayer();
            }, 150);
        }

        function setupVideoPlayer(win) {
            renderVideoPlayer();
        }

        function videoPlayerCurrent() {
            return VideoPlayer.list[VideoPlayer.index] || null;
        }

        function videoPlayerNav(delta) {
            if (!VideoPlayer.list.length) return;
            VideoPlayer.index = (VideoPlayer.index + delta + VideoPlayer.list.length) % VideoPlayer.list.length;
            renderVideoPlayer();
        }

        function videoPlayerJump(index) {
            VideoPlayer.index = index;
            renderVideoPlayer();
        }

        function videoPlayerSetSpeed(rate) {
            const video = document.getElementById('vp-video');
            if (video) video.playbackRate = parseFloat(rate);
        }

        function videoPlayerDeleteCurrent() {
            const cur = videoPlayerCurrent();
            if (!cur) return;
            if (!confirm(t('viewer.move_trash_confirm', null, {name: cur.name}))) return;
            VirtualFS.moveToTrash(cur.name);
            showNotification(t('explorer.moved_to_trash', '🗑️ Çöp Kutusuna Taşındı'), t('viewer.moved_to_trash_msg', null, {name: cur.name}), '🗑️', true);
            VideoPlayer.list.splice(VideoPlayer.index, 1);
            if (VideoPlayer.index >= VideoPlayer.list.length) VideoPlayer.index = VideoPlayer.list.length - 1;
            renderVideoPlayer();
        }

        function videoPlayerPip() {
            const v = document.getElementById('vp-video'); if (!v) return;
            if (document.pictureInPictureElement) { document.exitPictureInPicture().catch(() => {}); return; }
            v.requestPictureInPicture().catch(() => showNotification('⧉ PiP', tl('l.video_player.could_not_start_picture_in_picture'), '⚠️'));
        }
        function videoPlayerMediaSession() {
            if (!('mediaSession' in navigator)) return;
            const v = document.getElementById('vp-video'), cur = videoPlayerCurrent && videoPlayerCurrent(); if (!v || !cur) return;
            const ms = navigator.mediaSession;
            try { ms.metadata = new MediaMetadata({ title: String(cur.name || '').replace(/\.[^.]+$/, ''), artist: t('video.berkeos_video', 'BerkeOS Video') }); } catch (e) {}
            const set = (k, fn) => { try { ms.setActionHandler(k, fn); } catch (e) {} };
            set('play', () => v.play()); set('pause', () => v.pause());
            set('previoustrack', () => videoPlayerNav(-1)); set('nexttrack', () => videoPlayerNav(1));
            set('seekbackward', (d) => { v.currentTime = Math.max(0, v.currentTime - (d.seekOffset || 10)); });
            set('seekforward', (d) => { v.currentTime = Math.min(v.duration || 1e9, v.currentTime + (d.seekOffset || 10)); });
        }

        function renderVideoPlayer() {
            setTimeout(videoPlayerMediaSession, 80);
            const win = document.querySelector('.window[data-app="videoplayer"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const cur = videoPlayerCurrent();

            if (!cur) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#666;gap:10px;background:#0a0a0a;">
                        <span style="font-size:48px;">🎬</span>
                        <span>${t('videoplayer.empty', 'Henüz açık bir video yok')}</span>
                        <span style="font-size:12px;color:#444;">${t('videoplayer.empty_hint', 'Dosya Gezgini\'nden bir videoya çift tıklayarak açabilirsin')}</span>
                    </div>
                `;
                return;
            }

            const total = VideoPlayer.list.length;
            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:#0a0a0a;">
                    <div style="display:flex;align-items:center;gap:6px;padding:8px 12px;background:rgba(255,255,255,0.03);border-bottom:1px solid rgba(255,255,255,0.06);flex-wrap:wrap;">
                        <button onclick="videoPlayerNav(-1)" title="${t('viewer.prev_short', 'Önceki')}" style="${pvBtnStyle()}">◀</button>
                        <button onclick="videoPlayerNav(1)" title="${t('viewer.next_short', 'Sonraki')}" style="${pvBtnStyle()}">▶</button>
                        <span style="color:#666;font-size:12px;padding:0 6px;">${VideoPlayer.index + 1}/${total}</span>
                        <div style="width:1px;height:20px;background:rgba(255,255,255,0.08);margin:0 4px;"></div>
                        <span style="color:#888;font-size:12px;">${t('videoplayer.speed', 'Hız:')}</span>
                        <select onchange="videoPlayerSetSpeed(this.value)" style="padding:4px 8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;font-size:12px;">
                            <option value="0.5">0.5x</option>
                            <option value="1" selected>1x</option>
                            <option value="1.5">1.5x</option>
                            <option value="2">2x</option>
                        </select>
                        <div style="flex:1;"></div>
                        ${(document.pictureInPictureEnabled) ? `<button onclick="videoPlayerPip()" title="Picture-in-Picture" style="${pvBtnStyle()}">⧉ PiP</button>` : ''}
                        <button onclick="videoPlayerDeleteCurrent()" title="${t('viewer.delete_trash_short', 'Çöp kutusuna taşı')}" style="${pvBtnStyle('rgba(255,0,0,0.12)', '#FF6B6B')}">${IconSettings.render('trash',{size:15})}</button>
                    </div>
                    <div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                        <video id="vp-video" src="${Security.escapeHtml(cur.content)}" controls
                               style="max-width:92%;max-height:92%;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,0.6);"
                               onended="VideoPlayer.list.length > 1 && videoPlayerNav(1)"
                               onerror="showNotification(t('videoplayer.error_title', '❌ Video Hatası'), t('videoplayer.error_msg', 'Video yüklenemedi veya format desteklenmiyor.'), '❌', true)"></video>
                    </div>
                    <div style="padding:6px 12px;background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.06);color:#888;font-size:12px;display:flex;justify-content:space-between;align-items:center;">
                        <span>${Security.escapeHtml(cur.name)}</span>
                        ${total > 1 ? `<div style="display:flex;gap:6px;overflow-x:auto;max-width:60%;">${VideoPlayer.list.map((f, i) => `
                            <span onclick="videoPlayerJump(${i})" title="${Security.escapeHtml(f.name)}"
                                  style="padding:2px 8px;border-radius:6px;cursor:pointer;font-size:11px;white-space:nowrap;${i === VideoPlayer.index ? 'background:rgba(0,212,255,0.15);color:#00D4FF;' : 'color:#666;'}">🎬 ${Security.escapeHtml(f.name)}</span>
                        `).join('')}</div>` : ''}
                    </div>
                </div>
            `;
        }
