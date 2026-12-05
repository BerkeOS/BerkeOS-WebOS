
let globalSearchLastResults = [];

function renderGlobalFileResults(query) {
    const container = document.getElementById('start-file-list');
    if (!container) return;

    const q = String(query || '').trim();
    if (!q) {
        container.innerHTML = '';
        globalSearchLastResults = [];
        return;
    }

    const results = (typeof VirtualFS !== 'undefined') ? VirtualFS.searchFiles(q) : [];
    globalSearchLastResults = results;

    if (results.length === 0) {
        container.innerHTML = `
            <div class="sfl-header">${IconSettings.render('file',{size:13})} ${t('search.files_header', 'Dosyalar')}</div>
            <div class="sfl-empty">${t('search.no_file_results', 'Eşleşen dosya/klasör yok')}</div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="sfl-header">${IconSettings.render('file',{size:13})} ${t('search.files_header', 'Dosyalar')} (${results.length})</div>
        ${results.slice(0, 8).map((r, i) => `
            <div class="sfl-item" onclick="globalSearchResultClick(${i})">
                <div class="sfl-name">${globalSearchIcon(r)} ${Security.escapeHtml(r.name)}</div>
                <div class="sfl-path">${IconSettings.render('folderOpen',{size:12})} ${Security.escapeHtml(r.pathString)}</div>
            </div>
        `).join('')}
    `;
}

function globalSearchIcon(item) {
    if (item.type === 'folder') return IconSettings.render('folder',{size:14});
    if (typeof BerkeFileIcons !== 'undefined') return BerkeFileIcons.svg(item.name);
    const ext = (item.name.split('.').pop() || '').toLowerCase();
    const map = {
        txt: IconSettings.render('edit',{size:14}), md: IconSettings.render('edit',{size:14}), log: IconSettings.render('edit',{size:14}),
        js: IconSettings.render('terminal',{size:14}), py: IconSettings.render('terminal',{size:14}), json: IconSettings.render('terminal',{size:14}), html: IconSettings.render('terminal',{size:14}), css: IconSettings.render('terminal',{size:14}),
        png: IconSettings.render('image',{size:14}), jpg: IconSettings.render('image',{size:14}), jpeg: IconSettings.render('image',{size:14}), gif: IconSettings.render('image',{size:14}), webp: IconSettings.render('image',{size:14}), svg: IconSettings.render('image',{size:14}),
        mp4: IconSettings.render('video',{size:14}), webm: IconSettings.render('video',{size:14}), mov: IconSettings.render('video',{size:14}),
        mp3: IconSettings.render('music',{size:14}), wav: IconSettings.render('music',{size:14}), m4a: IconSettings.render('music',{size:14}), flac: IconSettings.render('music',{size:14}), aac: IconSettings.render('music',{size:14}),
        zip: IconSettings.render('archive',{size:14}), rar: IconSettings.render('archive',{size:14}), '7z': IconSettings.render('archive',{size:14}), tar: IconSettings.render('archive',{size:14}), gz: IconSettings.render('archive',{size:14}), iso: IconSettings.render('archive',{size:14}),
        bdoc: IconSettings.render('file',{size:14}),
        bslide: IconSettings.render('file',{size:14})
    };
    return map[ext] || IconSettings.render('file',{size:14});
}

function globalSearchResultClick(index) {
    const r = globalSearchLastResults[index];
    if (!r) return;

    toggleStartMenu();
    ['start-search', 'taskbar-search'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    VirtualFS.viewingTrash = false;
    if (r.type === 'folder') {
        VirtualFS.currentPath = r.dirPath.concat(r.name);
        openApp('explorer');
        setTimeout(() => { if (typeof renderExplorer === 'function') renderExplorer(); }, 150);
    } else {
        VirtualFS.currentPath = r.dirPath.slice();
        explorerOpenFile(r.name);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof filterStartMenu !== 'function') return;
    const originalFilterStartMenu = filterStartMenu;
    window.filterStartMenu = function(value) {
        originalFilterStartMenu(value);
        renderGlobalFileResults(value);
    };
});

document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && !e.shiftKey && !e.altKey && e.code === 'Space') {
        e.preventDefault();
        const menu = document.getElementById('start-menu');
        if (!menu.classList.contains('active')) {
            toggleStartMenu();
        }
        const input = document.getElementById('start-search');
        if (input) { input.focus(); input.select(); }
    }
});
