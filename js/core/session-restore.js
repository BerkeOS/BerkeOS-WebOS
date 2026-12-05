
const SessionRestore = {
    DB_KEY: 'session_state',
    LAST_BOOT_KEY: 'session_state_last_boot',
    SETTING_KEY: 'berkeos_session_restore_enabled',
    CLEAN_KEY: 'berkeos_session_clean',
    saveTimer: null,
    restoring: false,
    lastCrash: false,

    isEnabled: function() {
        return localStorage.getItem(this.SETTING_KEY) !== 'false';
    },

    setEnabled: function(enabled) {
        localStorage.setItem(this.SETTING_KEY, enabled ? 'true' : 'false');
        if (!enabled) BerkeDB.delete(this.DB_KEY);
    },

    TAB_APPS: {
        notepad: () => (typeof NotepadTabs !== 'undefined' ? NotepadTabs : null),
        codeeditor: () => (typeof CodeEditorTabs !== 'undefined' ? CodeEditorTabs : null),
        explorer: () => (typeof ExplorerTabs !== 'undefined' ? ExplorerTabs : null),
        browser: () => (typeof BrowserTabs !== 'undefined' ? BrowserTabs : null)
    },

    RENDERERS: {
        notepad: () => { if (typeof renderNotepad === 'function') renderNotepad(); },
        codeeditor: () => { if (typeof renderCodeEditor === 'function') renderCodeEditor(); },
        explorer: () => {
            if (typeof ExplorerTabs !== 'undefined') ExplorerTabs.syncFromActive();
            if (typeof renderExplorer === 'function') renderExplorer();
        },
        browser: () => { if (typeof renderBrowserUI === 'function') renderBrowserUI(); }
    },

    scheduleSave: function() {
        if (this.restoring || !this.isEnabled()) return;
        clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(() => this.saveNow(), 700);
    },

    readVfsFile: function(folderPath, filename) {
        try {
            let node = VirtualFS.root;
            for (const seg of (folderPath || [])) {
                node = node && node.children && node.children[seg];
            }
            const f = node && node.children && node.children[filename];
            return (f && f.type === 'file' && typeof f.content === 'string') ? f.content : null;
        } catch (e) { return null; }
    },

    pathExists: function(pathArr) {
        try {
            let node = VirtualFS.root;
            for (const seg of (pathArr || [])) {
                node = node && node.children && node.children[seg];
                if (!node) return false;
            }
            return !!node && node.type === 'folder';
        } catch (e) { return false; }
    },

    captureState: function() {
        const container = document.getElementById('window-container');
        if (!container) return null;

        const wins = Array.from(container.querySelectorAll('.window'))
            .filter(w => !w.classList.contains('closing') && String(w.dataset.app).indexOf('~') === -1)
            .sort((a, b) => (parseInt(a.style.zIndex) || 0) - (parseInt(b.style.zIndex) || 0));

        const windows = wins.map(win => {
            const appId = win.dataset.app;
            const maximized = win.dataset.maximized === 'true';
            const normal = maximized
                ? {
                    left: win.dataset.prevLeft || win.style.left,
                    top: win.dataset.prevTop || win.style.top,
                    width: win.dataset.prevWidth || win.style.width,
                    height: win.dataset.prevHeight || win.style.height
                }
                : { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
            return {
                appId,
                left: normal.left, top: normal.top, width: normal.width, height: normal.height,
                minimized: win.classList.contains('minimized'),
                maximized,
                desktopId: (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.ownerOf(appId) : 1
            };
        });

        if (typeof ExplorerTabs !== 'undefined' && ExplorerTabs.syncToActive) { try { ExplorerTabs.syncToActive(); } catch (e) {} }
        const tabStates = {};
        Object.keys(this.TAB_APPS).forEach(appId => {
            const state = this.TAB_APPS[appId]();
            if (state && state.tabs && state.tabs.length) {
                try {
                    tabStates[appId] = JSON.parse(JSON.stringify({
                        tabs: state.tabs, activeId: state.activeId, nextId: state.nextId
                    }));
                } catch (e) {  }
            }
        });

        return {
            windows,
            tabStates,
            cwd: (typeof VirtualFS !== 'undefined' && VirtualFS.currentPath) ? VirtualFS.currentPath.slice() : null,
            activeDesktopId: (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.activeId : 1,
            savedAt: Date.now()
        };
    },

    saveNow: async function() {
        if (window.__BERKE_EMBED) return;
        if (this.restoring || !this.isEnabled()) return;
        const state = this.captureState();
        if (!state) return;
        await BerkeDB.set(this.DB_KEY, state);
    },

    hydrateTabs: function(tabStates) {
        ['notepad', 'codeeditor'].forEach(appId => {
            const ts = tabStates && tabStates[appId];
            if (!ts) return;
            ts.tabs.forEach(tab => {
                if (tab.filename && tab.folderPath && tab.__ref) {
                    const c = this.readVfsFile(tab.folderPath, tab.filename);
                    if (c !== null) { tab.content = c; tab.dirty = false; }
                    delete tab.__ref;
                }
            });
        });
        return tabStates;
    },

    applyState: async function(state, opts) {
        opts = opts || {};
        if (!state || !Array.isArray(state.windows)) return 0;
        const container = document.getElementById('window-container');
        if (!container) return 0;

        this.restoring = true;
        let restoredCount = 0;
        try {
            const wanted = new Set(state.windows.map(w => w.appId));
            if (opts.closeOthers) {
                Array.from(container.querySelectorAll('.window')).forEach(win => {
                    if (!wanted.has(win.dataset.app)) closeWindow(win);
                });
            }

            if (Array.isArray(state.cwd) && state.cwd.length && this.pathExists(state.cwd)) {
                VirtualFS.currentPath = state.cwd.slice();
            }

            state.windows.forEach(w => {
                if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.desktops.some(d => d.id === w.desktopId)) {
                    VirtualDesktops.windowDesktopMap[w.appId] = w.desktopId;
                }
            });

            state.windows.forEach(w => {
                const known = BerkeDW.apps.some(a => a.id === w.appId);
                const isInstalledGame = typeof InstalledGames !== 'undefined' && InstalledGames.get(w.appId);
                if (!known && !isInstalledGame) return;

                openApp(w.appId);
                const win = container.querySelector(`.window[data-app="${CSS.escape(w.appId)}"]`);
                if (!win) return;

                if (win.dataset.maximized === 'true' && !w.maximized) { try { maximizeWindow(win); } catch (e) {} }
                if (win.classList.contains('minimized') && !w.minimized) win.classList.remove('minimized');

                const vw = window.innerWidth, vh = window.innerHeight;
                const clampPx = (v, max, fallback) => {
                    const n = parseInt(v);
                    return isFinite(n) ? Math.max(0, Math.min(n, max)) + 'px' : fallback;
                };
                win.style.left = clampPx(w.left, vw - 120, win.style.left);
                win.style.top = clampPx(w.top, vh - 100, win.style.top);
                win.style.width = clampPx(w.width, vw, win.style.width);
                win.style.height = clampPx(w.height, vh, win.style.height);

                if (w.maximized && win.dataset.maximized !== 'true') maximizeWindow(win);
                if (w.minimized) minimizeWindow(win);
                bringToFront(win);
                restoredCount++;
            });

            if (state.tabStates) {
                this.hydrateTabs(state.tabStates);
                for (const appId of Object.keys(this.TAB_APPS)) {
                    const saved = state.tabStates[appId];
                    if (!saved) continue;
                    if (!document.querySelector(`.window[data-app="${appId}"]`)) continue;
                    if (typeof LazyLoader !== 'undefined') {
                        try { await LazyLoader.ensure(appId); } catch (e) { continue; }
                    }
                    const singleton = this.TAB_APPS[appId]();
                    if (!singleton) continue;
                    Object.assign(singleton, saved);
                    this.RENDERERS[appId]();
                }
            }

            if (typeof VirtualDesktops !== 'undefined' && VirtualDesktops.desktops.some(d => d.id === state.activeDesktopId)) {
                VirtualDesktops.activeId = state.activeDesktopId;
                VirtualDesktops.applyVisibility();
                if (typeof renderVirtualDesktopBar === 'function') renderVirtualDesktopBar();
            }

            updateDock();

            if (restoredCount > 0 && !opts.silent) {
                LiteUI.notify(
                    this.lastCrash
                        ? tl('l.session_restore.restored_after_unexpected_shutdown')
                        : tl('l.session_restore.session_restored'),
                    tl('l.session_restore.restoredcount_windows_reopened_where_you', { restoredcount: restoredCount }),
                    '🔄'
                );
            }
        } finally {
            this.restoring = false;
        }
        return restoredCount;
    },

    restore: async function() {
        const flag = localStorage.getItem(this.CLEAN_KEY);
        this.lastCrash = (flag === 'false');
        try { localStorage.setItem(this.CLEAN_KEY, 'false'); } catch (e) {}

        if (!this.isEnabled()) return;
        const state = await BerkeDB.get(this.DB_KEY);
        if (!state || !Array.isArray(state.windows) || state.windows.length === 0) return;

        try { await BerkeDB.set(this.LAST_BOOT_KEY, state); } catch (e) {}

        await this.applyState(state);
    },

    restoreLastBoot: async function() {
        const state = await BerkeDB.get(this.LAST_BOOT_KEY);
        if (!state) {
            LiteUI.notify(tl('l.session_restore.session'),
                tl('l.session_restore.no_saved_session_to_restore'), '🔄');
            return 0;
        }
        return this.applyState(state);
    },

    observeAndAutosave: function() {
        const container = document.getElementById('window-container');
        if (!container) return;
        const observer = new MutationObserver(() => this.scheduleSave());
        observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        setInterval(() => this.scheduleSave(), 15000);
    }
};

window.addEventListener('pagehide', () => {
    try { localStorage.setItem(SessionRestore.CLEAN_KEY, 'true'); } catch (e) {}
    try { SessionRestore.saveNow(); } catch (e) {}
});

document.addEventListener('DOMContentLoaded', () => {
    if (typeof VirtualDesktops === 'undefined') return;
    ['switchTo', 'add', 'remove'].forEach(fn => {
        const original = VirtualDesktops[fn];
        VirtualDesktops[fn] = function(...args) {
            const result = original.apply(VirtualDesktops, args);
            SessionRestore.scheduleSave();
            return result;
        };
    });
});
