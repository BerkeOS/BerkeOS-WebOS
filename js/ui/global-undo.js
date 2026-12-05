(function () {
    'use strict';

    const FILE_APPS = ['explorer'];

    function isEditable(el) {
        if (!el || el === document.body) return false;
        const tag = (el.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
        if (el.isContentEditable) return true;
        return !!(el.closest && el.closest('.cm-editor, [contenteditable="true"]'));
    }

    function refreshViews() {
        try {
            if (document.querySelector('.window[data-app="explorer"]') && typeof ExplorerSelection !== 'undefined') ExplorerSelection.clear();
            if (document.querySelector('.window[data-app="explorer"]') && typeof renderExplorer === 'function') renderExplorer();
            if (typeof DesktopFiles !== 'undefined' && DesktopFiles.refresh) DesktopFiles.refresh();
        } catch (e) { console.warn('GlobalUndo.refresh:', e); }
    }

    function toast(title, msg, icon) {
        if (typeof showNotification === 'function') showNotification(title, msg, icon, true);
    }

    const GlobalUndo = {
        undo: function () {
            if (typeof VirtualFS === 'undefined') return false;
            if (VirtualFS.undo()) {
                refreshViews();
                toast(t('explorer.undo_done', '↩️ Geri Alındı'), t('explorer.undo_done_msg', 'Son dosya işlemi geri alındı.'), '↩️');
                return true;
            }
            toast(t('explorer.undo_empty', '↩️ Geri Alınacak İşlem Yok'), t('explorer.undo_empty_msg', 'Geri alınacak bir dosya işlemi yok.'), '↩️');
            return false;
        },
        redo: function () {
            if (typeof VirtualFS === 'undefined') return false;
            if (VirtualFS.redo()) {
                refreshViews();
                toast(t('explorer.redo_done', '↪️ Yinelendi'), t('explorer.redo_done_msg', 'Geri alınan dosya işlemi yeniden uygulandı.'), '↪️');
                return true;
            }
            toast(t('explorer.redo_empty', '↪️ Yinelenecek İşlem Yok'), t('explorer.redo_empty_msg', 'Yinelenecek bir dosya işlemi yok.'), '↪️');
            return false;
        },
        notifAction: function () {
            return { label: t('globalundo.undo', 'Geri al'), onClick: () => GlobalUndo.undo() };
        }
    };
    window.GlobalUndo = GlobalUndo;

    function fileContextActive() {
        let top = null, topZ = -Infinity;
        document.querySelectorAll('#window-container .window.active:not(.minimized)').forEach(w => {
            const z = parseInt(w.style.zIndex || getComputedStyle(w).zIndex, 10) || 0;
            if (z >= topZ) { topZ = z; top = w; }
        });
        return !top || FILE_APPS.indexOf(top.dataset.app) !== -1;
    }

    document.addEventListener('keydown', function (e) {
        if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey) return;
        const k = (e.key || '').toLowerCase();
        const isUndo = k === 'z' && !e.shiftKey;
        const isRedo = k === 'y' || (k === 'z' && e.shiftKey);
        if (!isUndo && !isRedo) return;
        if (isEditable(e.target) || isEditable(document.activeElement)) return;
        if (!fileContextActive()) return;
        if (document.querySelector('.lock-screen.active, #lock-screen.active, #login-screen.active')) return;
        e.preventDefault();
        isUndo ? GlobalUndo.undo() : GlobalUndo.redo();
    });
})();
