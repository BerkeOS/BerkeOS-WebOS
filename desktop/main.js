const { app, BrowserWindow, Menu, session, desktopCapturer, shell } = require('electron');
const path = require('path');
const { createServer, listen } = require('./static-server');

const START_PORT = 47821;
let win = null, server = null, origin = '';

const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'berkeos') : path.join(__dirname, '..');

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
    app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
    app.whenReady().then(start).catch((e) => { console.error(e); app.quit(); });
}

async function start() {
    server = createServer(ROOT);
    try { require(path.join(ROOT, 'proxy', 'server.js')).start(); } catch (e) { console.error('BerkeProxy başlatılamadı:', e.message); }
    const port = await listen(server, START_PORT, 8);
    origin = `http://127.0.0.1:${port}`;

    const ALLOWED = new Set(['media', 'display-capture', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen', 'midi', 'window-management', 'speaker-selection']);
    const ses = session.defaultSession;
    ses.setPermissionRequestHandler((wc, permission, cb, details) => cb(ALLOWED.has(permission) && String(details.requestingUrl || '').startsWith(origin)));
    ses.setPermissionCheckHandler((wc, permission, requestingOrigin) => ALLOWED.has(permission) && String(requestingOrigin || '').startsWith(origin));

    ses.setDisplayMediaRequestHandler((request, callback) => {
        desktopCapturer.getSources({ types: ['window', 'screen'] }).then((sources) => {
            const mine = win && sources.find((s) => s.id === win.getMediaSourceId());
            const pick = mine || sources[0];
            if (pick) callback({ video: pick }); else callback({});
        }).catch(() => callback({}));
    }, { useSystemPicker: true });

    createWindow();
}

function createWindow() {
    win = new BrowserWindow({
        width: 1366, height: 820, minWidth: 720, minHeight: 480,
        backgroundColor: '#05070f', title: 'BerkeOS', autoHideMenuBar: true,
        icon: path.join(__dirname, 'build', 'icon.png'),
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false }
    });
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);

    win.loadURL(origin + '/index.html');
    win.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https?:\/\//i.test(url) && !url.startsWith(origin)) shell.openExternal(url);
        return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origin)) { e.preventDefault(); if (/^https?:\/\//i.test(url)) shell.openExternal(url); } });
    win.on('closed', () => { win = null; });
}

app.on('window-all-closed', () => { if (server) { try { server.close(); } catch (e) {  } } app.quit(); });
app.on('activate', () => { if (!win && origin) createWindow(); });
