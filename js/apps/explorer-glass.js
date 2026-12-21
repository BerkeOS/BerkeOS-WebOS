(function () {
    'use strict';

    const esc = (s) => Security.escapeHtml(String(s == null ? '' : s));
    const jsa = (s) => Security.jsArg(s);
    const T = (k, f) => (typeof t === 'function' ? t(k, f) : f);

    const G = window.ExplorerGlass = { sort: 'name', sideOpen: false, detailsOn: true };

    const svg = (d, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const I = {
        back: svg('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>', 18),
        home: svg('<path d="m3 11 9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>', 17),
        chev: svg('<path d="m9 6 6 6-6 6"/>', 14),
        chevUp: svg('<path d="m6 15 6-6 6 6"/>', 18),
        refresh: svg('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>', 16),
        copyPath: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', 16),
        termHere: svg('<path d="m5 8 4 4-4 4"/><path d="M12 17h7"/>', 16),
        plus: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', 17),
        plusBig: svg('<path d="M12 5v14M5 12h14"/>', 18),
        paste: svg('<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/>', 18),
        sort: svg('<path d="m7 4-3 3 3 3"/><path d="M4 7h9"/><path d="m17 20 3-3-3-3"/><path d="M20 17h-9"/>', 18),
        list: svg('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>', 18),
        image: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="m21 15-5-5L5 21"/>', 18),
        search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', 17),
        close: svg('<path d="M18 6 6 18M6 6l12 12"/>', 15),
        share: svg('<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>', 15),
        props: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', 15),
        trash: svg('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/>', 21),
        pc: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', 21),
        file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>', 40),
        upload: svg('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>', 17),
        dl: svg('<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>', 14),
        trashSm: svg('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/>', 14)
    };

    const QA = [
        { key: 'Masaüstü', cls: 'c-desk' },
        { key: 'Belgelerim', cls: 'c-docs' },
        { key: 'İndirilenler', cls: 'c-down' },
        { key: 'Resimler', cls: 'c-gal', img: true },
        { key: 'Müzik', cls: 'c-mus' },
        { key: 'Videolar', cls: 'c-vid' }
    ];

    const lang = () => (document.documentElement.lang || navigator.language || 'tr');
    const GLYPH = {
        'c-desk': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
        'c-docs': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M9 13h6M9 17h6"/>',
        'c-down': '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
        'c-gal': '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>',
        'c-mus': '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
        'c-vid': '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>'
    };
    const qaIcon = (q, size) => `<span class="exg-fi ${q.cls}" style="width:${size}px;height:${size}px">${IconSettings.render('folder', { photo: true, size: size })}<svg class="exg-gl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${GLYPH[q.cls]}</svg></span>`;

    function homePath() { return ['Kullanıcılar', VirtualFS.homeName()]; }
    function samePath(a, b) { return a.length === b.length && a.every((x, i) => x === b[i]); }
    function qaActive(q) { return samePath(VirtualFS.currentPath, homePath().concat(q.key)); }

    function leaveReal() {
        try {
            if (typeof ExplorerRealState !== 'undefined' && ExplorerRealState.active) {
                ExplorerRealState = { active: false, mountName: null, handleStack: [], nameStack: [] };
            }
        } catch (e) {}
    }
    function nav(path) {
        leaveReal();
        try { if (window.ExplorerExtras && ExplorerExtras.exitModes) ExplorerExtras.exitModes(); } catch (e) {}
        VirtualFS.viewingTrash = false;
        VirtualFS.currentPath = path.slice();
        explorerHistory.push(VirtualFS.getPathString());
        explorerHistoryIndex = explorerHistory.length - 1;
        renderExplorer();
    }
    window.explorerGlassHome = () => nav([]);
    window.explorerGlassGoTo = (idx) => nav(VirtualFS.currentPath.slice(0, idx + 1));
    window.explorerGlassSort = () => { G.sort = G.sort === 'name' ? 'date' : G.sort === 'date' ? 'size' : 'name'; renderExplorer(); };
    window.explorerGlassToggleSide = () => { G.sideOpen = !G.sideOpen; renderExplorer(); };
    window.explorerGlassToggleDetails = () => { G.detailsOn = !G.detailsOn; renderExplorer(); };

    function tabLabel(tab) {
        const active = tab.id === ExplorerTabs.activeId;
        const viewingTrash = active ? VirtualFS.viewingTrash : tab.viewingTrash;
        const path = active ? VirtualFS.currentPath : tab.path;
        if (active && typeof ExplorerRealState !== 'undefined' && ExplorerRealState.active) return ExplorerRealState.nameStack[ExplorerRealState.nameStack.length - 1] || ExplorerRealState.mountName;
        if (viewingTrash) return T('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', '');
        if (!path.length) return T('explorer.home', 'Ana Sayfa');
        return explorerFolderLabel(path[path.length - 1]);
    }
    function tabIcon(tab) {
        const active = tab.id === ExplorerTabs.activeId;
        const path = active ? VirtualFS.currentPath : tab.path;
        if (active && typeof ExplorerRealState !== 'undefined' && ExplorerRealState.active) return `<span class="exg-ti-home" style="color:#4b6482"><span class="exg-ei">🖴</span></span>`;
        if (active ? VirtualFS.viewingTrash : tab.viewingTrash) return `<span class="exg-ti-home" style="color:#4b6482">${I.trash.replace('width="21" height="21"', 'width="17" height="17"')}</span>`;
        if (!path.length) return `<span class="exg-ti-home">${I.home}</span>`;
        const q = QA.find(x => x.key === path[path.length - 1]);
        return q ? qaIcon(q, 20) : IconSettings.render('folder', { photo: true, size: 18 });
    }
    function tabBarHtml() {
        ExplorerTabs.init();
        const tabs = ExplorerTabs.tabs.map(tb => `
            <div class="exg-tab ${tb.id === ExplorerTabs.activeId ? 'active' : ''}" onclick="ExplorerTabs.switchTo(${tb.id})"
                 ondragover="explorerTabDragOver(event, ${tb.id})" ondragleave="explorerTabDragLeave(event)" ondrop="explorerTabDrop(event, ${tb.id})">
                ${tabIcon(tb)}<span class="exg-tl">${esc(tabLabel(tb))}</span>
                <span class="exg-x" onclick="event.stopPropagation(); explorerCloseTab(${tb.id})">${I.close}</span>
            </div>`).join('');
        return `<div class="exg-tabbar">${tabs}<div class="exg-tabnew" onclick="explorerNewTab()">${I.plusBig}</div></div>`;
    }

    function searchHtml() {
        return `<div class="exg-search"><input id="explorer-search-box" placeholder="${esc(T('explorer.search_gallery', 'Ara'))}" value="${esc(explorerSearchQuery)}" oninput="explorerSearchInput(this.value, this.selectionStart)">${I.search}</div>`;
    }
    function crumbHtml(path) {
        const p = VirtualFS.currentPath;
        let start = 0;
        if (p.length > 2 && p[0] === 'Kullanıcılar' && p[1] === VirtualFS.homeName()) start = 2;
        let h = `<span class="exg-cr exg-cr-home" onclick="explorerGlassHome()">${I.home}</span>`;
        for (let i = start; i < p.length; i++) {
            const last = i === p.length - 1;
            h += `<span class="exg-sep">${I.chev}</span><span class="exg-cr ${last ? 'last' : ''}" onclick="explorerGlassGoTo(${i})">${esc(explorerFolderLabel(p[i]))}</span>`;
        }
        if (p.length) h += `<span class="exg-sep">${I.chev}</span>`;
        return `<div class="exg-crumb" title="${esc(T('explorer.path_edit_hint', 'Yol yazmak için boş alana tıkla  (cmd yazarsan Terminal açılır)'))}" onclick="explorerPathEdit(event)">${h}<input id="explorer-path" type="hidden" value="${esc(path)}"><span class="exg-grow"></span><button class="exg-ib flat" title="${esc(T('explorer.copy_path', 'Yolu kopyala'))}" onclick="explorerCopyPath()">${I.copyPath}</button><button class="exg-ib flat" title="${esc(T('explorer.open_terminal_here', 'Terminal\'i burada aç'))}" onclick="explorerOpenTerminalHere()">${I.termHere}</button><button class="exg-ib flat" title="${esc(T('explorer.refresh', 'Yenile'))}" onclick="renderExplorer()">${I.refresh}</button></div>`;
    }
    function toolbarHtml(path, isHome) {
        if (isHome) {
            return `<div class="exg-homehead"><h1>${esc(T('explorer.home', 'Ana Sayfa'))}</h1>${searchHtml()}</div>`;
        }
        const canPaste = VirtualFS.hasClipboard();
        return `<div class="exg-bar">
            <button class="exg-round" title="${esc(T('explorer.back', 'Geri'))}" onclick="explorerBack()">${I.back}</button>
            ${crumbHtml(path)}
            <button class="exg-pillbtn" onclick="showExplorerEmptyContext(event)">${I.plus}<span>${esc(T('explorer.new', 'Yeni'))}</span></button>
            <button class="exg-ib ${canPaste ? '' : 'dim'}" title="${esc(T('explorer.paste', 'Yapıştır'))}" onclick="explorerContextAction('paste', null)">${I.paste}</button>
            <button class="exg-ib" title="${esc(T('explorer.sort', 'Sırala'))}: ${G.sort}" onclick="explorerGlassSort()">${I.sort}</button>
            <button class="exg-ib ${G.sideOpen ? 'on' : ''}" title="${esc(T('explorer.sidebar', 'Kenar çubuğu'))}" onclick="explorerGlassToggleSide()">${I.list}</button>
            <button class="exg-ib ${G.detailsOn ? 'on' : ''}" title="${esc(T('explorer.details', 'Ayrıntılar'))}" onclick="explorerGlassToggleDetails()">${I.image}</button>
            ${searchHtml()}
        </div>`;
    }

    function nodeOf(dirRef, name) { return dirRef && dirRef.children && dirRef.children[name]; }
    function sortItems(items, dirRef) {
        const val = (it) => {
            const n = nodeOf(dirRef, it.name) || {};
            if (G.sort === 'date') return -(Date.parse(n.modified || '') || 0);
            if (G.sort === 'size') return -(typeof n.content === 'string' ? n.content.length : 0);
            return 0;
        };
        return items.slice().sort((a, b) => {
            if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
            const d = val(a) - val(b);
            return d || a.name.localeCompare(b.name, lang(), { numeric: true });
        });
    }
    function itemAttrs(item) {
        const n = jsa(item.name);
        return `data-explorer-name="${esc(item.name)}" draggable="true"
            onclick="explorerGlassClick(event, '${n}', '${item.type}')" ondblclick="explorerGlassDbl('${n}', '${item.type}')"
            oncontextmenu="showExplorerContext(event, '${n}', '${item.type}')"
            ondragstart="explorerRowDragStart(event, '${n}')" ondragover="explorerRowDragOver(event, '${item.type}')"
            ondragleave="explorerRowDragLeave(event)" ondrop="explorerRowDrop(event, '${n}', '${item.type}')"`;
    }
    function fileSvg(name) { return (window.BerkeFileIcons ? BerkeFileIcons.svg(name) : I.file); }
    function bigIcon(item, dirRef) {
        if (item.type === 'folder') return IconSettings.render('folder', { photo: true, size: 84 });
        const data = (nodeOf(dirRef, item.name) || {}).content;
        if (isImageFile(item.name, data) && typeof data === 'string' && data.startsWith('data:image')) {
            return `<img class="exg-tthumb" src="${esc(data)}" alt="" draggable="false">`;
        }
        if (isVideoFile(item.name, data)) {
            const key = VirtualFS.getPathString() + '/' + item.name;
            try {
                if (typeof _videoThumbCache !== 'undefined') {
                    const c = _videoThumbCache.get(key);
                    if (c) return `<img class="exg-tthumb" src="${esc(c)}" alt="" draggable="false">`;
                    if (!_videoThumbCache.has(key) && typeof data === 'string' && data.startsWith('data:video')) explorerRequestVideoThumb(key, data);
                }
            } catch (e) {}
            return '<span class="exg-emoji">🎬</span>';
        }
        return `<span class="exg-fileico">${fileSvg(item.name)}</span>`;
    }
    function tileHtml(item, dirRef) {
        const sel = ExplorerSelection.has(item.name) ? ' sel' : '';
        const chips = typeof LiteFiles !== 'undefined' ? LiteFiles.chips(item) : '';
        return `<div class="exg-tile${sel}" ${itemAttrs(item)}><div class="exg-ti">${bigIcon(item, dirRef)}</div><span class="exg-tn explorer-name-label">${esc(item.name)}</span>${chips}</div>`;
    }
    function photoHtml(item, dirRef) {
        const sel = ExplorerSelection.has(item.name) ? ' sel' : '';
        const data = (nodeOf(dirRef, item.name) || {}).content;
        return `<div class="exg-photo${sel}" title="${esc(item.name)}" ${itemAttrs(item)}><img src="${esc(data)}" alt="" draggable="false" loading="lazy"><span class="exg-pn explorer-name-label">${esc(item.name)}</span></div>`;
    }
    function monthKey(n) { const d = new Date((n && n.modified) || 0); return isNaN(d) ? '0000-00' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
    function monthLabel(key) {
        const [y, m] = key.split('-').map(Number);
        if (!y) return '—';
        const name = new Date(y, m - 1, 1).toLocaleString(lang(), { month: 'long' });
        return y === new Date().getFullYear() ? name : name + ' ' + y;
    }

    function isDesktopFolder() {
        const p = VirtualFS.currentPath || [];
        return p.length === 3 && p[2] === 'Masaüstü';
    }
    function desktopAppEls() {
        return Array.from(document.querySelectorAll('#desktop-icons .desktop-icon[data-app]')).filter(el => !el.dataset.vfs);
    }
    function desktopAppsHtml() {
        if (!isDesktopFolder()) return '';
        return desktopAppEls().map(el => {
            const id = el.dataset.app;
            const label = ((el.querySelector('.label') || {}).textContent || id).trim();
            const ic = el.querySelector('.icon');
            const hidden = el.hidden || el.style.display === 'none';
            return `<div class="exg-tile exg-appicon${hidden ? ' dim' : ''}" data-app-id="${esc(id)}" title="${esc(label)}"
                ondblclick="explorerDesktopAppOpen('${jsa(id)}')" oncontextmenu="explorerDesktopAppMenu(event, '${jsa(id)}')">
                <div class="exg-ti">${ic ? ic.outerHTML : '<span class="exg-emoji">🧩</span>'}</div><span class="exg-tn explorer-name-label">${esc(label)}</span></div>`;
        }).join('');
    }
    window.explorerDesktopAppOpen = function (id) {
        if (typeof openApp === 'function') openApp(id);
    };
    window.explorerDesktopAppMenu = function (e, id) {
        e.preventDefault(); e.stopPropagation();
        const el = desktopAppEls().find(x => x.dataset.app === id);
        if (!el || typeof AppContextMenu === 'undefined') return;
        AppContextMenu.open(el, e.clientX, e.clientY);
        const refresh = () => setTimeout(() => { if (isDesktopFolder() && typeof renderExplorer === 'function') renderExplorer(); }, 700);
        setTimeout(() => document.addEventListener('click', refresh, { once: true }), 20);
    };

    function folderContentHtml(items, dirRef) {
        const apps = desktopAppsHtml();
        if (!items.length) return apps
            ? `<div class="exg-grid">${apps}</div>`
            : `<div class="exg-empty">${esc(T('explorer.empty_folder', '📭 Bu klasör boş — dosya sürükleyip bırakabilirsiniz'))}</div>`;
        const sorted = sortItems(items, dirRef);
        const isImg = (it) => it.type === 'file' && isImageFile(it.name, (nodeOf(dirRef, it.name) || {}).content) &&
            typeof (nodeOf(dirRef, it.name) || {}).content === 'string' && nodeOf(dirRef, it.name).content.startsWith('data:image');
        const imgs = sorted.filter(isImg);
        const gallery = imgs.length > 0 && imgs.length >= sorted.length / 2;
        if (!gallery) return `<div class="exg-grid">${apps}${sorted.map(it => tileHtml(it, dirRef)).join('')}</div>`;

        const others = sorted.filter(it => !isImg(it));
        const groups = {};
        imgs.forEach(it => { (groups[monthKey(nodeOf(dirRef, it.name))] = groups[monthKey(nodeOf(dirRef, it.name))] || []).push(it); });
        const keys = Object.keys(groups).sort().reverse();
        return (apps || others.length ? `<div class="exg-grid">${apps}${others.map(it => tileHtml(it, dirRef)).join('')}</div>` : '') +
            `<div class="exg-months">${keys.map(k => `<section class="exg-month"><h3>${esc(monthLabel(k))}</h3><div class="exg-photos">${groups[k].map(it => photoHtml(it, dirRef)).join('')}</div></section>`).join('')}</div>`;
    }

    function homeContentHtml() {
        const root = VirtualFS.root.children || {};
        const tiles = QA.map(q => `
            <div class="exg-qtile ${q.cls}" data-drop-qa="${esc(q.key)}" onclick="explorerQuickAccess('${jsa(q.key)}')"><div class="exg-qi">${qaIcon(q, 52)}</div><span>${esc(explorerFolderLabel(q.key))}</span></div>`).join('');
        const drives = Object.keys(root).map(name => {
            const n = root[name]; const cnt = n && n.children ? Object.keys(n.children).length : 0;
            return `<div class="exg-drive" data-drop-path="${esc(JSON.stringify([name]))}" onclick="explorerCd('${jsa(name)}')"><div class="exg-dh">${IconSettings.render('folder', { photo: true, size: 26 })}<b>${esc(explorerFolderLabel(name))}</b></div><small>${cnt} ${esc(T('explorer.items_unit', 'öğe'))}</small></div>`;
        }).join('');
        return `
            <section class="exg-panel"><header onclick="this.parentElement.classList.toggle('closed')"><h3>${esc(T('explorer.quick_access_plain', 'Hızlı erişim'))}</h3>${I.chevUp}</header><div class="exg-qgrid">${tiles}</div></section>
            <section class="exg-panel"><header onclick="this.parentElement.classList.toggle('closed')"><h3>${esc(T('explorer.drives', 'Sürücüler'))}</h3>${I.chevUp}</header>
                <div class="exg-drives">
                    <div class="exg-drive static"><div class="exg-dh"><span class="exg-dico">${I.pc}</span><b>${esc(T('explorer.local_disk', 'Yerel Disk (C:)'))}</b></div><div class="exg-bar2"><i id="exg-disk-bar"></i></div><small id="exg-disk-txt">…</small></div>
                    ${drives}
                </div></section>`;
    }

    function sidebarHtml() {
        const row = (icon, label, act, extra) => `<div class="exg-srow" ${extra || ''} onclick="${act}"><span>${icon}</span>${esc(label)}</div>`;
        return `<aside class="exg-side">
            <div class="exg-sh">${esc(T('explorer.quick_access', '📌 Hızlı Erişim').replace(/^📌\s*/, ''))}</div>
            ${QA.map(q => row(qaIcon(q, 16), explorerFolderLabel(q.key), `explorerQuickAccess('${jsa(q.key)}')`, `data-drop-qa="${esc(q.key)}"`)).join('')}
            ${row(IconSettings.render('trash', { size: 15 }), T('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', '') + (VirtualFS.trash.length ? ` (${VirtualFS.trash.length})` : ''), 'explorerOpenTrash()', 'data-drop-trash="1"')}
            <div class="exg-sh">${esc(T('explorer.this_computer', '💻 Bu Bilgisayar').replace(/^💻\s*/, ''))}</div>
            ${Object.keys(VirtualFS.root.children).map(f => row(IconSettings.render('folder', { photo: true, size: 16 }), explorerFolderLabel(f), `explorerCd('${jsa(f)}')`, `data-drop-path="${esc(JSON.stringify([f]))}"`)).join('')}
            ${explorerRealFsSidebarHtml()}
        </aside>`;
    }

    function detailInner(name, dirRef) {
        const node = nodeOf(dirRef, name);
        if (!node) return '';
        const isFolder = node.type === 'folder';
        const data = node.content;
        const isImg = !isFolder && isImageFile(name, data) && typeof data === 'string' && data.startsWith('data:image');
        const ext = isFolder ? T('explorer.prop_folder', 'Klasör') : ((name.includes('.') ? name.split('.').pop() : '') || T('explorer.prop_file', 'Dosya')).toUpperCase();
        const prev = isImg ? `<img src="${esc(data)}" alt="" draggable="false">` : `<div class="exg-dpi">${isFolder ? IconSettings.render('folder', { photo: true, size: 84 }) : bigIcon({ name, type: 'file' }, dirRef)}</div>`;
        const d = node.modified ? new Date(node.modified) : null;
        const date = d && !isNaN(d) ? d.toLocaleString(lang(), { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
        return `
            <div class="exg-dprev">${prev}</div>
            <div class="exg-dname">${isImg ? '<span class="exg-dbadge">' + svg('<rect x="4" y="3" width="16" height="18" rx="2"/>', 14) + '</span>' : ''}<b>${esc(isFolder || !name.includes('.') ? name : name.replace(/\.[^.]+$/, ''))}</b></div>
            ${isFolder ? '' : `<button class="exg-pill" onclick="explorerGlassShare('${jsa(name)}')">${I.share}<span>${esc(T('explorer.share', 'Paylaş'))}</span></button>`}
            <div class="exg-hr"></div>
            <h4>${esc(T('explorer.details', 'Ayrıntılar'))}</h4>
            <dl>
                <div><dt>${esc(T('explorer.prop_type', 'Tür'))}</dt><dd>${esc(ext)}</dd></div>
                <div><dt>${esc(T('explorer.col_size', 'Boyut'))}</dt><dd>${esc(node.size || '0 B')}</dd></div>
                ${isImg ? `<div><dt>${esc(T('explorer.resolution', 'Çözünürlük'))}</dt><dd id="exg-res">…</dd></div>` : ''}
                <div><dt>${esc(T('explorer.prop_modified', 'Değiştirilme tarihi'))}</dt><dd>${esc(date)}</dd></div>
            </dl>
            <button class="exg-pill" onclick="showExplorerProperties('${jsa(name)}')">${I.props}<span>${esc(T('explorer.properties', 'Özellikler'))}</span></button>`;
    }
    function currentDetail(dirRef) {
        if (!G.detailsOn || ExplorerSelection.names.size !== 1) return '';
        return detailInner(Array.from(ExplorerSelection.names)[0], dirRef);
    }
    function fillResolution(root) {
        const el = root.querySelector('#exg-res'); if (!el) return;
        const img = root.querySelector('.exg-dprev img'); if (!img) return;
        const set = () => { el.textContent = img.naturalWidth ? img.naturalWidth + ' x ' + img.naturalHeight : '—'; };
        if (img.complete) set(); else img.onload = set;
    }

    window.explorerGlassClick = function (e, name, type) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || type === 'folder') return explorerItemClick(e, name, type);
        ExplorerSelection.sync();
        ExplorerSelection.names = new Set([name]);
        ExplorerSelection.anchor = name;
        const body = document.querySelector('.window[data-app="explorer"] .window-body');
        if (!body) return;
        body.querySelectorAll('[data-explorer-name]').forEach(el => el.classList.toggle('sel', el.getAttribute('data-explorer-name') === name));
        const det = body.querySelector('.exg-detail');
        if (det) {
            const html = currentDetail(VirtualFS.getCurrentDir());
            det.innerHTML = html; det.classList.toggle('on', !!html);
            fillResolution(det);
        }
    };
    window.explorerGlassDbl = function (name, type) {
        if (type === 'folder') return;
        ExplorerSelection.clear();
        explorerOpenFile(name);
    };
    window.explorerGlassShare = async function (name) {
        const node = nodeOf(VirtualFS.getCurrentDir(), name);
        if (!node || node.type !== 'file') return;
        const content = typeof node.content === 'string' ? node.content : '';
        let blob;
        try { blob = /^data:/.test(content) ? await (await fetch(content)).blob() : new Blob([content], { type: 'text/plain' }); }
        catch (e) { blob = new Blob([content], { type: 'text/plain' }); }
        try {
            const file = new File([blob], name, { type: blob.type });
            if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };

    function dockHtml() {
        const btn = (icon, title, act, active, cls, extra) => `<button class="exg-dk ${cls || ''} ${active ? 'active' : ''}" title="${esc(title)}" onclick="${act}" ${extra || ''}>${icon}</button>`;
        const qa = QA.map(q => btn(qaIcon(q, 28), explorerFolderLabel(q.key), `explorerQuickAccess('${jsa(q.key)}')`, qaActive(q), '', `data-drop-qa="${esc(q.key)}"`)).join('');
        return `<nav class="exg-dock">${qa}<i class="exg-dsep"></i>
            ${btn(I.pc, T('explorer.home', 'Ana Sayfa'), 'explorerGlassHome()', !VirtualFS.currentPath.length && !VirtualFS.viewingTrash && !(typeof ExplorerRealState !== 'undefined' && ExplorerRealState.active))}
            ${btn(I.trash, T('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', ''), 'explorerOpenTrash()', VirtualFS.viewingTrash, '', 'data-drop-trash="1"')}
            ${btn(I.plusBig, T('explorer.new_tab', 'Yeni sekme'), 'explorerNewTab()', false, 'green')}
        </nav>`;
    }

    window.explorerGlassHtml = function (ctx) {
        const { items, dirRef, path } = ctx;
        const isHome = !VirtualFS.currentPath.length;
        ExplorerSelection.sync();
        const detail = isHome ? '' : currentDetail(dirRef);
        return `
        <div class="exg ${G.sideOpen ? 'side-open' : ''}">
            ${tabBarHtml()}
            ${toolbarHtml(path, isHome)}
            <div class="exg-main">
                ${sidebarHtml()}
                <div class="exg-content ${isHome ? 'is-home' : ''}" id="explorer-drop-target" oncontextmenu="showExplorerEmptyContext(event)">
                    ${isHome ? homeContentHtml() : folderContentHtml(items, dirRef)}
                </div>
                <aside class="exg-detail ${detail ? 'on' : ''}">${detail}</aside>
            </div>
            <div class="exg-status">${items.length} ${esc(T('explorer.items_unit', 'öğe'))}${ExplorerSelection.names.size ? ' · ' + ExplorerSelection.names.size + ' ' + esc(T('explorer.selected_unit', 'seçili')) : ''}</div>
            ${dockHtml()}
        </div>`;
    };


    window.explorerGlassTrashHtml = function () {
        const items = VirtualFS.trash.slice().reverse();
        const trashName = T('explorer.trash', 'Çöp Kutusu').replace('🗑️ ', '');
        const policy = typeof TrashPolicy !== 'undefined' ? `
            <label class="exg-pillbtn exg-policy" title="${esc(tl('l.explorer_glass.items_in_the_recycle_bin_are_permanently'))}">
                <span>🧹 ${esc(tl('l.explorer_glass.auto_delete'))}</span>
                <select onchange="explorerSetTrashRetention(this.value)">${TrashPolicy.OPTIONS.map(d => `<option value="${d}" ${TrashPolicy.days === d ? 'selected' : ''}>${esc(TrashPolicy.label(d))}</option>`).join('')}</select>
            </label>` : '';
        const rows = items.length === 0
            ? `<div class="exg-empty">${esc(T('explorer.trash_empty', '🗑️ Çöp kutusu boş'))}</div>`
            : `<div class="exg-trash">${items.map(it => {
                const left = (typeof TrashPolicy !== 'undefined' && TrashPolicy.leftLabel(it)) ? ' • ' + TrashPolicy.leftLabel(it) : '';
                const isF = it.data && it.data.type === 'folder';
                return `<div class="exg-trow">
                    <div class="exg-tri">${isF ? IconSettings.render('folder', { photo: true, size: 40 }) : `<span class="exg-fileico small">${fileSvg(it.name)}</span>`}</div>
                    <div class="exg-trm"><b>${esc(it.name)}</b><small>${esc(T('explorer.deleted_at', 'Silinme'))}: ${esc(new Date(it.deletedAt).toLocaleString(getCurrentLocale()))} • ${esc(T('explorer.location', 'Konum'))}: C:\\BerkeOS\\${esc((it.originalPath || []).join('\\'))}${esc(left)}</small></div>
                    <button class="exg-pill" onclick="explorerRestoreFromTrash('${jsa(it.id)}')">${esc(T('explorer.restore', 'Geri Yükle'))}</button>
                    <button class="exg-pill danger" onclick="explorerPermanentDelete('${jsa(it.id)}')">${esc(T('explorer.delete_forever', 'Kalıcı Sil'))}</button>
                </div>`;
            }).join('')}</div>`;
        return `
        <div class="exg">
            ${tabBarHtml()}
            <div class="exg-bar">
                <button class="exg-round" title="${esc(T('explorer.back', 'Geri'))}" onclick="explorerGlassHome()">${I.back}</button>
                <div class="exg-crumb"><span class="exg-cr exg-cr-home" onclick="explorerGlassHome()">${I.home}</span><span class="exg-sep">${I.chev}</span><span class="exg-cr last">${esc(trashName)}</span><span class="exg-sep">${I.chev}</span><span class="exg-grow"></span></div>
                ${policy}
                <button class="exg-pillbtn danger" onclick="explorerEmptyTrash()">${I.trash.replace('width="21" height="21"', 'width="16" height="16"')}<span>${esc(T('explorer.empty_trash_btn', 'Boşalt'))}</span></button>
            </div>
            <div class="exg-main"><div class="exg-content" id="explorer-trash-area">${rows}</div></div>
            <div class="exg-status">${items.length} ${esc(T('explorer.items_unit', 'öğe'))}</div>
            ${dockHtml()}
        </div>`;
    };


    window.explorerGlassSearchHtml = function (query, results) {
        const rows = results.length === 0
            ? `<div class="exg-empty">${esc(T('explorer.no_results', '🔍 Sonuç bulunamadı'))}</div>`
            : `<div class="exg-trash">${results.map((r, i) => {
                const dirRef = explorerResolveDirNode(r.dirPath);
                const icon = r.type === 'folder'
                    ? IconSettings.render('folder', { photo: true, size: 40 })
                    : (() => { const d = (nodeOf(dirRef, r.name) || {}).content; return (isImageFile(r.name, d) && typeof d === 'string' && d.startsWith('data:image'))
                        ? `<img class="exg-sthumb" src="${esc(d)}" alt="" draggable="false">` : `<span class="exg-fileico small">${fileSvg(r.name)}</span>`; })();
                return `<div class="exg-trow clickable" onclick="explorerSearchResultClick(${i})">
                    <div class="exg-tri">${icon}</div>
                    <div class="exg-trm"><b>${esc(r.name)}</b><small>${esc(r.pathString)}</small></div>
                </div>`;
            }).join('')}</div>`;
        return `
        <div class="exg">
            ${tabBarHtml()}
            <div class="exg-bar">
                <button class="exg-round" title="${esc(T('explorer.back', 'Geri'))}" onclick="explorerSearchInput('')">${I.back}</button>
                <div class="exg-crumb"><span class="exg-cr exg-cr-home" onclick="explorerSearchInput('')">${I.home}</span><span class="exg-sep">${I.chev}</span><span class="exg-cr last">${esc(T('explorer.search_title', 'Arama'))}</span><span class="exg-grow"></span></div>
                <div class="exg-search wide"><input id="explorer-search-box" placeholder="${esc(T('explorer.search_placeholder_full', '🔍 Dosya/klasör ara...'))}" value="${esc(query)}" oninput="explorerSearchInput(this.value, this.selectionStart)" autofocus>${I.search}</div>
            </div>
            <div class="exg-main"><div class="exg-content" id="explorer-search-area">
                <div class="exg-count">${t('explorer.search_results_count', null, { query: esc(query), count: results.length })}</div>
                ${rows}
            </div></div>
            <div class="exg-status">${results.length} ${esc(T('explorer.items_unit', 'öğe'))}</div>
            ${dockHtml()}
        </div>`;
    };


    (function () {
        try {
            let cur = VirtualFS.currentPath;
            Object.defineProperty(VirtualFS, 'currentPath', {
                configurable: true, enumerable: true,
                get() { return cur; },
                set(v) { cur = v; G.pathSetAt = performance.now(); }
            });
        } catch (e) { return; }
        const orig = window.openApp;
        if (typeof orig !== 'function') return;
        window.openApp = function (appId) {
            if (appId === 'explorer' && !document.querySelector('.window[data-app="explorer"]') &&
                performance.now() - (G.pathSetAt || 0) > 80) {
                VirtualFS.viewingTrash = false;
                VirtualFS.currentPath = [];
                try {
                    if (ExplorerTabs.tabs.length) ExplorerTabs.syncToActive();
                    explorerHistory = [VirtualFS.getPathString()];
                    explorerHistoryIndex = 0;
                    ExplorerSelection.clear();
                } catch (e) {}
            }
            return orig.apply(this, arguments);
        };
    })();


    const P = {
        brain: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>',
        film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
        doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
        file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
        archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        drive: '<rect x="3" y="12" width="18" height="8" rx="2"/><path d="m5 12 2-7h10l2 7M7 16h.01M11 16h.01"/>',
        music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
        folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        pc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
        inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        brush: '<path d="M14 4l6 6-8 8-6-6z"/><path d="M4 20l4-4"/>',
        pin: '<path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>'
    };
    const EMO = { '🧠': 'brain', '🕒': 'clock', '🖼': 'image', '🎬': 'film', '📄': 'doc', '📃': 'file', '🗜': 'archive', '➕': 'plus',
        '🖴': 'drive', '💾': 'drive', '🎵': 'music', '📁': 'folder', '💻': 'pc', '📭': 'inbox', '🗑': 'trash', '🔍': 'search', '🧹': 'brush', '📌': 'pin' };
    const EMO_RE = new RegExp('(' + Object.keys(EMO).join('|') + ')\\uFE0F?', 'g');
    const EMO_TEST = new RegExp('(' + Object.keys(EMO).join('|') + ')');
    const SKIP = /^(INPUT|TEXTAREA|SCRIPT|STYLE|OPTION|SELECT|NOSCRIPT)$/;

    function iconize(root) {
        if (!root) return;
        const nodes = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => (n.parentElement && !SKIP.test(n.parentElement.tagName) && EMO_TEST.test(n.nodeValue)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
        });
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(n => {
            const frag = document.createDocumentFragment();
            const text = n.nodeValue; let last = 0, m;
            EMO_RE.lastIndex = 0;
            while ((m = EMO_RE.exec(text))) {
                if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
                const sp = document.createElement('span');
                sp.className = 'exg-ei';
                sp.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[EMO[m[1]]]}</svg>`;
                frag.appendChild(sp);
                last = m.index + m[0].length;
            }
            if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
            n.parentNode.replaceChild(frag, n);
        });
    }
    G.iconize = iconize;
    const watched = new WeakSet();
    function watch(body) {
        if (watched.has(body)) return;
        watched.add(body);
        let raf = 0;
        new MutationObserver(() => {
            if (raf) return;
            raf = requestAnimationFrame(() => { raf = 0; const e = body.querySelector('.exg'); if (e) iconize(e); });
        }).observe(body, { childList: true, subtree: true });
    }


    window.explorerGlassRealTo = function (idx) {
        const st = ExplorerRealState;
        st.handleStack = st.handleStack.slice(0, idx + 1);
        st.nameStack = st.nameStack.slice(0, idx + 1);
        renderExplorer();
    };
    window.explorerGlassRealHtml = function (ctx) {
        const { entries, sizes } = ctx;
        const st = ExplorerRealState;
        const sorted = entries.slice().sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'directory' ? -1 : 1) || a.name.localeCompare(b.name, lang(), { numeric: true }));
        let crumb = `<span class="exg-cr exg-cr-home" onclick="explorerRealBackToVfs()">${I.home}</span>`;
        st.nameStack.forEach((n, i) => {
            const last = i === st.nameStack.length - 1;
            crumb += `<span class="exg-sep">${I.chev}</span><span class="exg-cr ${last ? 'last' : ''}" onclick="explorerGlassRealTo(${i})">${i === 0 ? '🖴 ' : ''}${esc(n)}</span>`;
        });
        const tiles = sorted.map(e => {
            const n = jsa(e.name), isDir = e.kind === 'directory';
            const ext = (e.name.includes('.') ? e.name.split('.').pop() : '').slice(0, 4).toUpperCase();
            const ico = isDir ? IconSettings.render('folder', { photo: true, size: 84 }) : `<span class="exg-fileico">${fileSvg(e.name)}</span>`;
            return `<div class="exg-tile" data-real-entry="${esc(e.name)}" onclick="explorerRealOpenEntry({name:'${n}',kind:'${e.kind}'})">
                <div class="exg-tact">
                    ${isDir ? '' : `<button title="${esc(T('explorer.real_download', 'İndir'))}" onclick="event.stopPropagation();explorerRealDownloadEntry({kind:'file',handle:REAL_ENTRY_HANDLES['${n}']})">${I.dl}</button>`}
                    <button class="del" title="${esc(T('common.delete', 'Sil'))}" onclick="event.stopPropagation();explorerRealDelete({name:'${n}'})">${I.trashSm}</button>
                </div>
                <div class="exg-ti">${ico}</div><span class="exg-tn explorer-name-label">${esc(e.name)}</span>${sizes[e.name] ? `<small class="exg-tsz">${esc(sizes[e.name])}</small>` : ''}
            </div>`;
        }).join('');
        const body = entries.length
            ? `<div class="exg-grid">${tiles}</div>`
            : `<div class="exg-empty">${esc(T('explorer.empty_folder', '📭 Bu klasör boş'))}</div>`;
        return `
        <div class="exg">
            ${tabBarHtml()}
            <div class="exg-bar">
                <button class="exg-round" title="${esc(T('explorer.back', 'Geri'))}" onclick="${st.handleStack.length > 1 ? 'explorerRealUp()' : 'explorerRealBackToVfs()'}">${I.back}</button>
                <div class="exg-crumb">${crumb}<span class="exg-sep">${I.chev}</span><span class="exg-grow"></span><button class="exg-ib flat" title="${esc(T('explorer.refresh', 'Yenile'))}" onclick="renderExplorer()">${I.refresh}</button></div>
                <button class="exg-pillbtn" onclick="explorerRealNewFolder()">${I.plus}<span>${esc(T('explorer.folder_short', 'Klasör'))}</span></button>
                <button class="exg-pillbtn" onclick="explorerRealNewFile()">${I.plus}<span>${esc(T('explorer.file_short', 'Dosya'))}</span></button>
                <button class="exg-pillbtn" onclick="explorerRealUploadFile()">${I.upload}<span>${esc(T('explorer.real_upload', 'Yükle'))}</span></button>
            </div>
            <div class="exg-main"><div class="exg-content" id="explorer-real-area">${body}</div></div>
            <div class="exg-status">${entries.length} ${esc(T('explorer.items_unit', 'öğe'))} · 🖴 ${esc(T('explorer.real_live_short', 'Gerçek diskten okunuyor — değişiklikler gerçektir'))}</div>
            ${dockHtml()}
        </div>`;
    };

    ['explorerQuickAccess', 'explorerOpenTrash', 'explorerCd', 'explorerBack', 'explorerForward', 'explorerUp'].forEach(name => {
        const f = window[name];
        if (typeof f !== 'function') return;
        window[name] = function () { leaveReal(); return f.apply(this, arguments); };
    });


    function updateTone() {
        try {
            const cs = getComputedStyle(document.documentElement);
            const m = (cs.getPropertyValue('--window-bg-color') || '').match(/[\d.]+/g);
            if (!m || m.length < 3) return;
            const [r, g, b] = m.slice(0, 3).map(Number);
            const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            const tone = lum > 0.55 ? 'light' : 'dark';
            if (document.documentElement.dataset.winTone !== tone) document.documentElement.dataset.winTone = tone;
        } catch (e) {}
    }
    updateTone();
    try { new MutationObserver(updateTone).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] }); } catch (e) {}

    const HIST_KEY = 'berkeos_exp_pathhist';
    function histGet() { try { const a = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function histAdd(txt) {
        txt = String(txt || '').trim(); if (!txt) return;
        try { const a = histGet().filter(x => x !== txt); a.unshift(txt); localStorage.setItem(HIST_KEY, JSON.stringify(a.slice(0, 12))); } catch (e) {}
    }
    function displayPath(parts) {
        const home = homePath();
        if (parts.length >= 2 && parts[0] === home[0] && parts[1] === home[1]) return '~' + parts.slice(2).map(x => '\\' + x).join('');
        return 'C:\\BerkeOS' + parts.map(x => '\\' + x).join('');
    }
    function resolvePathInput(input, base, allowFile) {
        let str = String(input || '').trim().replace(/\//g, '\\').replace(/^"+|"+$/g, '');
        if (!str || str === '.') return base.slice();
        let parts;
        const abs = str.replace(/^[A-Za-z]:\\?BerkeOS\\?/i, '');
        if (abs !== str || /^[A-Za-z]:\\?$/.test(str)) { parts = []; str = abs.replace(/^[A-Za-z]:\\?$/, ''); }
        else if (str[0] === '~') { parts = homePath(); str = str.slice(1); }
        else if (str[0] === '\\') { parts = []; }
        else parts = base.slice();
        const segs = str.split('\\').filter(Boolean);
        let node = VirtualFS.root;
        for (const n of parts) { node = node && node.children && node.children[n]; }
        if (!node) return null;
        for (let i = 0; i < segs.length; i++) {
            const seg = segs[i];
            if (seg === '.') continue;
            if (seg === '..') {
                if (parts.length) { parts.pop(); node = VirtualFS.root; for (const n of parts) node = node.children[n]; }
                continue;
            }
            const kids = node.children || {};
            let key = Object.prototype.hasOwnProperty.call(kids, seg) ? seg : null;
            if (!key) {
                const low = seg.toLocaleLowerCase('tr');
                key = Object.keys(kids).find(k => k.toLocaleLowerCase('tr') === low || String(explorerFolderLabel(k)).toLocaleLowerCase('tr') === low) || null;
            }
            if (!key || !kids[key]) return null;
            if (!kids[key].children) {
                if (allowFile && i === segs.length - 1) return { parts: parts.slice(), file: key };
                return null;
            }
            parts.push(key); node = kids[key];
        }
        return allowFile ? { parts: parts, file: null } : parts;
    }
    function openTerminalHere() {
        const locked = typeof ADVANCED_ONLY_APPS !== 'undefined' && ADVANCED_ONLY_APPS.includes('terminal')
            && typeof isAdvancedMode === 'function' && !isAdvancedMode();
        if (locked) { openApp('terminal'); return; }
        const dir = VirtualFS.getPathString();
        VirtualFS.viewingTrash = false;
        openApp('terminal');
        let tries = 0;
        const go = () => {
            if (typeof BerkeCMD !== 'undefined' && document.getElementById('terminal-input')) {
                BerkeCMD.currentDir = VirtualFS.getPathString();
                if (BerkeCMD.updatePrompt) BerkeCMD.updatePrompt();
                BerkeCMD.print('📂 ' + dir, 'info');
                const inp = document.getElementById('terminal-input'); if (inp) inp.focus();
            } else if (tries++ < 25) setTimeout(go, 200);
        };
        setTimeout(go, 250);
    }
    function copyCurrentPath() {
        const txt = VirtualFS.getPathString();
        const done = () => { try { if (typeof showNotification === 'function') showNotification(T('explorer.path_copied', 'Yol kopyalandı'), txt, '📋', true); } catch (e) {} };
        try { navigator.clipboard.writeText(txt).then(done, done); } catch (e) { done(); }
    }
    window.explorerOpenTerminalHere = openTerminalHere;
    window.explorerCopyPath = copyCurrentPath;

    window.explorerPathGo = function (text) {
        const raw = String(text || '').trim();
        if (!raw) return true;
        const m = raw.match(/^(cmd|terminal|powershell|bash|terminal\.exe|cmd\.exe)(?:\s+(.+))?$/i);
        if (m) {
            if (m[2]) {
                const target = resolvePathInput(m[2], VirtualFS.currentPath);
                if (!target) return false;
                nav(target);
            }
            openTerminalHere();
            return true;
        }
        const aiCmd = window.BerkeAIPhotoSearch && window.BerkeAIPhotoSearch.isCommand(raw);
        if (aiCmd) { window.BerkeAIPhotoSearch.run(aiCmd[1] || ''); return true; }
        if (/^(copy|kopyala|cp)$/i.test(raw)) { copyCurrentPath(); return true; }
        if (/^(home|ev)$/i.test(raw)) { nav(homePath()); histAdd('~'); return true; }
        const r = resolvePathInput(raw, VirtualFS.currentPath, true);
        if (!r) return false;
        nav(r.parts);
        if (r.file) setTimeout(() => { try { explorerOpenFile(r.file); } catch (e) {} }, 60);
        histAdd(displayPath(r.parts) + (r.file ? '\\' + r.file : ''));
        return true;
    };

    function pathSuggestions(v) {
        const out = [];
        const raw = String(v || '');
        if (!raw.trim()) {
            histGet().forEach(h => out.push({ text: h, label: h, kind: 'hist' }));
            out.push({ text: 'cmd', label: 'cmd', hint: T('explorer.sg_cmd', 'Terminal\'i burada aç'), kind: 'cmd' });
            out.push({ text: 'copy', label: 'copy', hint: T('explorer.sg_copy', 'Yolu kopyala'), kind: 'cmd' });
            if (window.BerkeAIPhotoSearch) out.push({ text: 'berkeai ', label: 'berkeai', hint: T('psearch.sg_hint', 'Fotoğraflarda yapay zeka ile ara'), kind: 'ai' });
            return out.slice(0, 9);
        }
        const low = raw.trim().toLocaleLowerCase('tr');
        if (window.BerkeAIPhotoSearch && /^berkeai\s+\S/i.test(raw)) {
            return [{ text: raw, label: raw, hint: T('psearch.sg_run', 'Fotoğraflarda ara (Enter)'), kind: 'ai-run' }];
        }
        if (window.BerkeAIPhotoSearch && !/[\\/~.]/.test(raw) && 'berkeai'.startsWith(low) && low !== 'berkeai') {
            out.push({ text: 'berkeai ', label: 'berkeai', hint: T('psearch.sg_hint', 'Fotoğraflarda yapay zeka ile ara'), kind: 'ai' });
        }
        if (!/[\\/~.]/.test(raw)) {
            [['cmd', T('explorer.sg_cmd', 'Terminal\'i burada aç')], ['copy', T('explorer.sg_copy', 'Yolu kopyala')], ['home', T('explorer.sg_home', 'Ana klasör')]]
                .forEach(c => { if (c[0].startsWith(low) && c[0] !== low) out.push({ text: c[0], label: c[0], hint: c[1], kind: 'cmd' }); });
        }
        const cut = Math.max(raw.lastIndexOf('\\'), raw.lastIndexOf('/'));
        const dirPart = cut >= 0 ? raw.slice(0, cut + 1) : '';
        const prefix = (cut >= 0 ? raw.slice(cut + 1) : raw).toLocaleLowerCase('tr');
        const folder = resolvePathInput(dirPart || '.', VirtualFS.currentPath);
        if (folder) {
            let node = VirtualFS.root;
            for (const n of folder) node = node && node.children && node.children[n];
            const kids = (node && node.children) || {};
            const names = Object.keys(kids).filter(k => {
                if (k.startsWith('.')) return false;
                return !prefix || k.toLocaleLowerCase('tr').startsWith(prefix) || String(explorerFolderLabel(k)).toLocaleLowerCase('tr').startsWith(prefix);
            });
            const isDir = (k) => !!(kids[k] && kids[k].children);
            names.sort((a, b) => (isDir(b) - isDir(a)) || a.localeCompare(b, 'tr'));
            names.slice(0, 9).forEach(k => out.push({ text: dirPart + k + (isDir(k) ? '\\' : ''), label: k + (isDir(k) ? '\\' : ''), kind: isDir(k) ? 'dir' : 'file' }));
        }
        return out.slice(0, 9);
    }
    const SG_ICON = { dir: '📁', file: '📄', hist: '🕘', cmd: '⌨️', ai: '✦', 'ai-run': '✦' };

    window.explorerPathEdit = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('.exg-cr, .exg-ib, input, .exg-sg')) return;
        const box = (e && e.currentTarget) || document.querySelector('.exg-crumb');
        if (!box || box.querySelector('#exg-pathedit')) return;
        box.classList.add('editing');
        box.innerHTML = `<input id="exg-pathedit" class="exg-pathedit" spellcheck="false" autocomplete="off" value="${esc(displayPath(VirtualFS.currentPath))}" placeholder="${esc(T('explorer.path_placeholder', 'Yol yaz…  veya  cmd'))}"><div class="exg-sg" style="display:none"></div>`;
        const inp = box.querySelector('#exg-pathedit');
        const sg = box.querySelector('.exg-sg');
        let closed = false, items = [], sel = -1;
        const restore = () => { if (closed) return; closed = true; renderExplorer(); };
        const go = (txt) => {
            closed = true;
            if (window.explorerPathGo(txt)) { renderExplorer(); return; }
            closed = false;
            inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad');
            inp.title = T('explorer.path_not_found', 'Böyle bir klasör bulunamadı');
        };
        const draw = (typed) => {
            items = pathSuggestions(typed);
            sel = -1;
            if (!items.length) { sg.style.display = 'none'; sg.innerHTML = ''; return; }
            sg.style.display = '';
            sg.innerHTML = items.map((it, i) =>
                `<div class="exg-sgi" data-i="${i}"><span class="exg-sgic">${SG_ICON[it.kind] || ''}</span><span class="exg-sgt">${esc(it.label)}</span>${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</div>`).join('');
        };
        const mark = () => sg.querySelectorAll('.exg-sgi').forEach((el, i) => el.classList.toggle('on', i === sel));
        sg.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            const el = ev.target.closest('.exg-sgi'); if (!el) return;
            const it = items[+el.dataset.i]; if (!it) return;
            if (it.kind === 'dir' || it.kind === 'ai') { inp.value = it.text; inp.focus(); draw(inp.value); }
            else go(it.text);
        });
        inp.focus(); inp.select();
        draw('');
        let typedOnce = false;
        inp.addEventListener('input', () => { typedOnce = true; inp.classList.remove('bad'); draw(inp.value); });
        inp.addEventListener('keydown', (ev) => {
            ev.stopPropagation();
            if (ev.key === 'Escape') { restore(); }
            else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
                ev.preventDefault();
                if (!items.length) return;
                sel = ev.key === 'ArrowDown' ? (sel + 1) % items.length : (sel <= 0 ? items.length - 1 : sel - 1);
                mark();
            }
            else if (ev.key === 'Tab') {
                ev.preventDefault();
                const it = items[sel >= 0 ? sel : 0];
                if (!it) return;
                inp.value = it.text;
                if (it.kind === 'dir' || it.kind === 'hist' || it.kind === 'file' || it.kind === 'cmd') draw(inp.value);
            }
            else if (ev.key === 'Enter') {
                ev.preventDefault();
                const it = sel >= 0 ? items[sel] : null;
                if (it && it.kind === 'ai') { inp.value = it.text; draw(inp.value); }
                else if (it && it.kind === 'dir') { inp.value = it.text; draw(inp.value); if (ev.shiftKey) go(inp.value); else go(inp.value); }
                else go(it ? it.text : inp.value);
            }
        });
        inp.addEventListener('blur', () => setTimeout(restore, 150));
    };
    if (!window.__exgPathHotkey) {
        window.__exgPathHotkey = true;
        document.addEventListener('keydown', (ev) => {
            if (!(ev.ctrlKey && !ev.shiftKey && !ev.altKey && (ev.key === 'l' || ev.key === 'L'))) return;
            const ae = document.activeElement;
            if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) || (ae && ae.isContentEditable)) return;
            const box = document.querySelector('.window[data-app="explorer"] .exg-crumb') || document.querySelector('.exg-crumb');
            if (!box) return;
            ev.preventDefault();
            window.explorerPathEdit({ target: box, currentTarget: box });
        });
    }

    window.explorerGlassAfter = function (body) {
        watch(body);
        iconize(body.querySelector('.exg'));
        fillResolution(body);
        const bar = body.querySelector('#exg-disk-bar');
        if (bar && navigator.storage && navigator.storage.estimate) {
            navigator.storage.estimate().then(est => {
                const q = est.quota || 0, u = est.usage || 0;
                if (!q) return;
                const gb = (n) => (n / 1073741824 >= 1 ? (n / 1073741824).toFixed(2) + ' GB' : (n / 1048576).toFixed(1) + ' MB');
                bar.style.width = Math.max(3, Math.min(100, u / q * 100)) + '%';
                const txt = body.querySelector('#exg-disk-txt');
                if (txt) txt.textContent = gb(q - u) + ' ' + T('explorer.free_of', 'boş /') + ' ' + gb(q);
            }).catch(() => {});
        }
    };
})();
