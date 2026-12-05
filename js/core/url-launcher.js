
const URLLauncher = {
    run: function() {
        try {
            const params = new URLSearchParams(window.location.search);
            const appId = params.get('app');
            const fileParam = params.get('file');

            if (!appId && !fileParam) return;

            if (fileParam) {
                this._openFileParam(fileParam, appId);
            } else if (appId) {
                let resolvedId = appId;
                if (typeof BerkeDW !== 'undefined' && !BerkeDW.apps.find(a => a.id === appId) &&
                    typeof AppPackageManager !== 'undefined') {
                    resolvedId = AppPackageManager.getAppForUrlScheme(appId) || appId;
                }
                if (typeof openApp === 'function') openApp(resolvedId);
            }
        } catch (e) {
            console.warn('URLLauncher hata:', e);
        }
    },

    _openFileParam: function(fileParam, appId) {
        if (typeof VirtualFS === 'undefined') return;

        const cleanPath = fileParam.replace(/^[\\/]+/, '');
        const segments = cleanPath.split(/[\\/]+/).filter(Boolean);
        const filename = segments.pop();
        if (!filename) return;

        let found = null;
        if (segments.length > 0) {
            const savedPath = VirtualFS.currentPath.slice();
            VirtualFS.currentPath = segments;
            const dir = VirtualFS.getCurrentDir();
            if (dir && dir.type === 'folder' && dir.children[filename]) {
                found = { parent: dir, path: segments.slice() };
            } else {
                VirtualFS.currentPath = savedPath;
            }
        } else {
            found = VirtualFS._locateWithPath(filename, VirtualFS.root, []);
            if (found) VirtualFS.currentPath = found.path.slice();
        }

        if (!found) {
            if (typeof showNotification === 'function') {
                showNotification(t('urllauncher.not_found_title', '🔗 Dosya Bulunamadı'),
                    t('urllauncher.not_found_desc', null, {name: filename}) || (filename + ' bulunamadı.'), '🔗');
            }
            if (appId && typeof openApp === 'function') openApp(appId);
            return;
        }

        if (typeof renderExplorer === 'function') {
        }

        if (typeof explorerOpenFile === 'function') {
            explorerOpenFile(filename);
        }
    },

    buildShareLink: function(appId, filename) {
        const url = new URL(window.location.href);
        url.search = '';
        if (appId) url.searchParams.set('app', appId);
        if (filename) url.searchParams.set('file', filename);
        return url.toString();
    }
};

window.URLLauncher = URLLauncher;
