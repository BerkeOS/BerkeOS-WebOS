
        const PhotoViewer = {
            dirPath: [],
            list: [],
            index: -1,
            zoom: 1,
            rotation: 0
        };

        function photoViewerOpenFile(filename, dirPath, dataUrl) {
            openApp('photoviewer');
            setTimeout(() => {
                const dir = explorerResolveDirNode(dirPath) || VirtualFS.getCurrentDir();
                const siblings = dir && dir.children
                    ? Object.entries(dir.children)
                        .filter(([name, node]) => node.type === 'file' && isImageFile(name, node.content))
                        .map(([name, node]) => ({ name, content: node.content || '' }))
                    : [{ name: filename, content: dataUrl }];

                PhotoViewer.dirPath = dirPath.slice();
                PhotoViewer.list = siblings.length ? siblings : [{ name: filename, content: dataUrl }];
                PhotoViewer.index = Math.max(0, PhotoViewer.list.findIndex(f => f.name === filename));
                PhotoViewer.zoom = 1;
                PhotoViewer.rotation = 0;
                renderPhotoViewer();
            }, 150);
        }

        function setupPhotoViewer(win) {
            renderPhotoViewer();
        }

        function photoViewerCurrent() {
            return PhotoViewer.list[PhotoViewer.index] || null;
        }

        function photoViewerNav(delta) {
            if (!PhotoViewer.list.length) return;
            PhotoViewer.index = (PhotoViewer.index + delta + PhotoViewer.list.length) % PhotoViewer.list.length;
            PhotoViewer.zoom = 1;
            PhotoViewer.rotation = 0;
            renderPhotoViewer();
        }

        function photoViewerZoom(delta) {
            PhotoViewer.zoom = Math.max(0.2, Math.min(5, PhotoViewer.zoom + delta));
            renderPhotoViewer();
        }

        function photoViewerResetZoom() {
            PhotoViewer.zoom = 1;
            renderPhotoViewer();
        }

        function photoViewerRotate(deg) {
            PhotoViewer.rotation = (PhotoViewer.rotation + deg + 360) % 360;
            renderPhotoViewer();
        }

        function photoViewerSetWallpaper() {
            const cur = photoViewerCurrent();
            if (!cur) return;
            if (typeof applyWallpaperImage === 'function' && applyWallpaperImage(cur.content)) {
                showNotification(t('bg.title', '🖼️ Arka Plan'), t('photoviewer.set_wallpaper_msg', null, {name: cur.name}), '🖼️', true);
            }
        }

        function photoViewerDeleteCurrent() {
            const cur = photoViewerCurrent();
            if (!cur) return;
            if (!confirm(t('viewer.move_trash_confirm', null, {name: cur.name}))) return;
            VirtualFS.moveToTrash(cur.name);
            showNotification(t('explorer.moved_to_trash', '🗑️ Çöp Kutusuna Taşındı'), t('viewer.moved_to_trash_msg', null, {name: cur.name}), '🗑️', true);
            PhotoViewer.list.splice(PhotoViewer.index, 1);
            if (PhotoViewer.index >= PhotoViewer.list.length) PhotoViewer.index = PhotoViewer.list.length - 1;
            PhotoViewer.zoom = 1;
            PhotoViewer.rotation = 0;
            renderPhotoViewer();
        }

        function renderPhotoViewer() {
            const win = document.querySelector('.window[data-app="photoviewer"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const cur = photoViewerCurrent();

            if (!cur) {
                body.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#666;gap:10px;background:#0a0a0a;">
                        <span style="font-size:48px;">🖼️</span>
                        <span>${t('photoviewer.empty', 'Henüz açık bir fotoğraf yok')}</span>
                        <span style="font-size:12px;color:#444;">${t('photoviewer.empty_hint', 'Dosya Gezgini\'nden bir resme çift tıklayarak açabilirsin')}</span>
                    </div>
                `;
                return;
            }

            const total = PhotoViewer.list.length;
            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;background:#0a0a0a;" tabindex="0" id="pv-root">
                    <div style="display:flex;align-items:center;gap:6px;padding:8px 12px;background:rgba(255,255,255,0.03);border-bottom:1px solid rgba(255,255,255,0.06);flex-wrap:wrap;">
                        <button onclick="photoViewerNav(-1)" title="${t('viewer.prev', 'Önceki (◀)')}" style="${pvBtnStyle()}">◀</button>
                        <button onclick="photoViewerNav(1)" title="${t('viewer.next', 'Sonraki (▶)')}" style="${pvBtnStyle()}">▶</button>
                        <span style="color:#666;font-size:12px;padding:0 6px;">${PhotoViewer.index + 1}/${total}</span>
                        <div style="width:1px;height:20px;background:rgba(255,255,255,0.08);margin:0 4px;"></div>
                        <button onclick="photoViewerZoom(-0.2)" title="${t('viewer.zoom_out', 'Uzaklaştır (-)')}" style="${pvBtnStyle()}">➖</button>
                        <span style="color:#888;font-size:12px;min-width:42px;text-align:center;">${Math.round(PhotoViewer.zoom * 100)}%</span>
                        <button onclick="photoViewerZoom(0.2)" title="${t('viewer.zoom_in', 'Yakınlaştır (+)')}" style="${pvBtnStyle()}">➕</button>
                        <button onclick="photoViewerResetZoom()" title="${t('viewer.reset_zoom', 'Sıfırla (Esc)')}" style="${pvBtnStyle()}">↺%</button>
                        <div style="width:1px;height:20px;background:rgba(255,255,255,0.08);margin:0 4px;"></div>
                        <button onclick="photoViewerRotate(-90)" title="${t('viewer.rotate_left', 'Sola döndür')}" style="${pvBtnStyle()}">⟲</button>
                        <button onclick="photoViewerRotate(90)" title="${t('viewer.rotate_right', 'Sağa döndür')}" style="${pvBtnStyle()}">⟳</button>
                        <div style="flex:1;"></div>
                        <button onclick="photoViewerSetWallpaper()" title="${t('photoviewer.make_wallpaper', 'Duvar kağıdı yap')}" style="${pvBtnStyle()}">🖥️ ${t('photoviewer.wallpaper_btn', 'Duvar Kağıdı')}</button>
                        <button onclick="photoViewerDeleteCurrent()" title="${t('viewer.delete_trash', 'Çöp kutusuna taşı (Delete)')}" style="${pvBtnStyle('rgba(255,0,0,0.12)', '#FF6B6B')}">🗑️</button>
                    </div>
                    <div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;">
                        <img src="${Security.escapeHtml(cur.content)}" alt="${Security.escapeHtml(cur.name)}"
                             style="max-width:92%;max-height:92%;transform:scale(${PhotoViewer.zoom}) rotate(${PhotoViewer.rotation}deg);transition:transform 0.15s ease;box-shadow:0 10px 40px rgba(0,0,0,0.6);border-radius:4px;">
                    </div>
                    <div style="padding:6px 12px;background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.06);color:#888;font-size:12px;display:flex;justify-content:space-between;align-items:center;">
                        <span>${Security.escapeHtml(cur.name)}</span>
                        ${total > 1 ? `<div style="display:flex;gap:4px;overflow-x:auto;max-width:50%;">${photoViewerFilmstrip()}</div>` : ''}
                    </div>
                </div>
            `;

            const root = document.getElementById('pv-root');
            if (root) {
                root.focus();
                root.onkeydown = (e) => {
                    if (e.key === 'ArrowLeft') photoViewerNav(-1);
                    else if (e.key === 'ArrowRight') photoViewerNav(1);
                    else if (e.key === '+' || e.key === '=') photoViewerZoom(0.2);
                    else if (e.key === '-') photoViewerZoom(-0.2);
                    else if (e.key === 'Escape') photoViewerResetZoom();
                    else if (e.key === 'Delete') photoViewerDeleteCurrent();
                    else return;
                    e.preventDefault();
                };
            }
        }

        function pvBtnStyle(bg = 'rgba(255,255,255,0.06)', color = '#ccc') {
            return `padding:5px 10px;background:${bg};border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:${color};cursor:pointer;font-size:13px;`;
        }

        function photoViewerFilmstrip() {
            return PhotoViewer.list.map((f, i) => `
                <img src="${Security.escapeHtml(f.content)}" onclick="photoViewerJump(${i})" title="${Security.escapeHtml(f.name)}"
                     style="width:28px;height:28px;object-fit:cover;border-radius:4px;cursor:pointer;flex-shrink:0;${i === PhotoViewer.index ? 'outline:2px solid #00D4FF;' : 'opacity:0.6;'}">
            `).join('');
        }

        function photoViewerJump(index) {
            PhotoViewer.index = index;
            PhotoViewer.zoom = 1;
            PhotoViewer.rotation = 0;
            renderPhotoViewer();
        }
