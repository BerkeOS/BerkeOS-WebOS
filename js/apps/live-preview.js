
const LivePreviewState = {
    messageHandler: null,
    lastSnapshot: null,
    consoleLines: 0,
    MAX_CONSOLE_LINES: 300
};

const LIVE_PREVIEW_LANGS = ['html', 'js', 'css'];

function isExternalAssetUrl(url) {
    return /^(https?:)?\/\//i.test(url) || /^(data|blob):/i.test(url);
}

function escapeClosingTag(code, tagName) {
    if (typeof code !== 'string') return code;
    const re = new RegExp('</' + tagName, 'gi');
    return code.replace(re, '<\\/' + tagName);
}

function resolveVfsRelativePath(folderPath, relPath) {
    if (!folderPath || typeof VirtualFS === 'undefined') return null;
    if (isExternalAssetUrl(relPath) || relPath.startsWith('/')) return null;

    const segments = folderPath.slice();
    const parts = relPath.split('/').filter(p => p !== '' && p !== '.');
    for (const part of parts) {
        if (part === '..') segments.pop();
        else segments.push(part);
    }
    const filename = segments.pop();
    if (!filename) return null;

    let node = VirtualFS.root;
    for (const seg of segments) {
        if (!node || !node.children || !node.children[seg]) return null;
        node = node.children[seg];
    }
    if (!node || !node.children || !node.children[filename]) return null;
    const fileNode = node.children[filename];
    if (fileNode.type !== 'file') return null;
    return fileNode.content || '';
}

function getConsoleBridgeScript() {
    return [
        '(function () {',
        '  function safeStringify(v) {',
        '    if (v instanceof Error) return (v.name || "Error") + ": " + v.message;',
        '    if (typeof v === "string") return v;',
        '    try { return JSON.stringify(v); } catch (e) { try { return String(v); } catch (e2) { return "[unserializable]"; } }',
        '  }',
        '  function send(level, args) {',
        '    try {',
        '      window.parent.postMessage({',
        '        __bkLivePreview: true,',
        '        level: level,',
        '        args: Array.prototype.map.call(args, safeStringify)',
        '      }, "*");',
        '    } catch (e) { /* postMessage asla önizlemeyi çökertmesin */ }',
        '  }',
        '  ["log", "warn", "error", "info"].forEach(function (level) {',
        '    var orig = console[level] ? console[level].bind(console) : function () {};',
        '    console[level] = function () {',
        '      orig.apply(console, arguments);',
        '      send(level, arguments);',
        '    };',
        '  });',
        '  window.addEventListener("error", function (e) {',
        '    send("error", [(e.message || ' + JSON.stringify(t('livepreview.unknown_error', 'Bilinmeyen hata')) + ') + ' + JSON.stringify(' (' + t('livepreview.line', 'satır') + ' ') + ' + (e.lineno || "?") + ")"]);',
        '  });',
        '  window.addEventListener("unhandledrejection", function (e) {',
        '    var reason = e.reason && e.reason.message ? e.reason.message : String(e.reason);',
        '    send("error", [' + JSON.stringify(t('livepreview.unhandled_rejection', 'Yakalanmamış Promise reddi:') + ' ') + ' + reason]);',
        '  });',
        '})();'
    ].join('\n');
}

function buildHtmlPreviewDoc(snapshot) {
    let doc;
    try {
        const parser = new DOMParser();
        doc = parser.parseFromString(snapshot.content, 'text/html');
    } catch (e) {
        return `<!DOCTYPE html><html><body style="font-family:monospace;color:#FF6B7A;background:#1a1a1a;padding:20px;">${t('livepreview.html_parse_failed', 'HTML ayrıştırılamadı:')} ${(e.message || '').replace(/</g, '&lt;')}</body></html>`;
    }

    doc.querySelectorAll('script[src]').forEach(scriptEl => {
        const src = scriptEl.getAttribute('src');
        const newScript = doc.createElement('script');
        if (isExternalAssetUrl(src)) {
            newScript.src = src;
        } else {
            const content = resolveVfsRelativePath(snapshot.folderPath, src);
            if (content !== null) {
                newScript.textContent = escapeClosingTag(content, 'script');
            } else {
                newScript.textContent = `console.error(${JSON.stringify(t('livepreview.file_not_found', 'Dosya bulunamadı:') + ' ' + src)});`;
            }
        }
        scriptEl.replaceWith(newScript);
    });

    doc.querySelectorAll('link[rel="stylesheet"][href]').forEach(linkEl => {
        const href = linkEl.getAttribute('href');
        if (isExternalAssetUrl(href)) return;
        const content = resolveVfsRelativePath(snapshot.folderPath, href);
        const styleEl = doc.createElement('style');
        styleEl.textContent = content !== null ? escapeClosingTag(content, 'style') : `/* ${t('livepreview.not_found', 'bulunamadı:')} ${href} */`;
        linkEl.replaceWith(styleEl);
    });

    const bridge = doc.createElement('script');
    bridge.textContent = getConsoleBridgeScript();
    (doc.head || doc.documentElement).prepend(bridge);

    return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
}

function buildJsPreviewDoc(snapshot) {
    const escaped = escapeClosingTag(snapshot.content, 'script');
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
    body { background:#0e0e0e; color:#e6e6e6; font-family:'Courier New',monospace; padding:16px; margin:0; }
</style>
</head>
<body>
<div id="app"></div>
<script>${getConsoleBridgeScript()}</script>
<script>
try {
${escaped}
} catch (e) {
    console.error(e && e.message ? e.message : String(e));
}
</script>
</body>
</html>`;
}

function buildCssPreviewDoc(snapshot) {
    const escapedCss = escapeClosingTag(snapshot.content, 'style');
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>${escapedCss}</style>
</head>
<body>
<script>${getConsoleBridgeScript()}</script>
<div style="font-family:sans-serif;padding:24px;">
    <h1>${t('livepreview.sample_h1', 'Başlık 1')}</h1>
    <h2>${t('livepreview.sample_h2', 'Alt Başlık')}</h2>
    <p>${t('livepreview.sample_p', 'Bu bir örnek paragraftır — CSS değişikliklerini burada canlı görebilirsin.')}</p>
    <button>${t('livepreview.sample_btn', 'Örnek Buton')}</button>
    <ul><li>${t('livepreview.sample_li', 'Liste öğesi')} 1</li><li>${t('livepreview.sample_li', 'Liste öğesi')} 2</li></ul>
    <a href="#">${t('livepreview.sample_link', 'Örnek bağlantı')}</a>
    <div class="box" style="margin-top:12px;">${t('livepreview.sample_box', '.box sınıfı için örnek kutu')}</div>
</div>
</body>
</html>`;
}

function buildLivePreviewDoc(snapshot) {
    try {
        if (snapshot.lang === 'html') return buildHtmlPreviewDoc(snapshot);
        if (snapshot.lang === 'js') return buildJsPreviewDoc(snapshot);
        if (snapshot.lang === 'css') return buildCssPreviewDoc(snapshot);
    } catch (e) {
        return `<!DOCTYPE html><html><body style="font-family:monospace;color:#FF6B7A;background:#1a1a1a;padding:20px;">
            <h3>⚠️ ${t('livepreview.build_failed', 'Önizleme oluşturulamadı')}</h3>
            <p>${(e.message || String(e)).replace(/</g, '&lt;')}</p>
        </body></html>`;
    }
    return `<!DOCTYPE html><html><body style="font-family:monospace;color:#888;background:#1a1a1a;padding:20px;">${t('livepreview.unsupported_type', 'Bu dosya türü için canlı önizleme desteklenmiyor.')}</body></html>`;
}

function setupLivePreview(win) {
    const body = win.querySelector('.window-body');
    body.style.padding = '0';
    body.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;background:#111;">
            <div style="display:flex;gap:8px;padding:6px 10px;background:rgba(0,0,0,0.3);align-items:center;">
                <button onclick="livePreviewRefresh()" title="${t('livepreview.refresh_title', 'Editördeki en güncel içerikle yeniden çalıştır')}" style="padding:4px 12px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11.5px;">🔄 ${t('livepreview.refresh', 'Yenile')}</button>
                <span id="lp-filename" style="color:#888;font-size:11.5px;flex:1;"></span>
                <button id="lp-console-toggle" onclick="livePreviewToggleConsole()" style="padding:4px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;cursor:pointer;font-size:11.5px;">🖥️ ${t('livepreview.console', 'Konsol')}</button>
            </div>
            <div style="flex:1;position:relative;min-height:0;background:#fff;">
                <iframe id="lp-iframe" sandbox="allow-scripts allow-forms allow-popups allow-modals" style="width:100%;height:100%;border:0;display:block;"></iframe>
            </div>
            <div id="lp-console-panel" style="height:150px;display:flex;flex-direction:column;background:#0c0c0c;border-top:1px solid rgba(255,255,255,0.08);">
                <div style="display:flex;align-items:center;gap:8px;padding:4px 10px;background:rgba(255,255,255,0.03);">
                    <span style="color:#888;font-size:10.5px;flex:1;">${t('livepreview.console_label', 'DAHİLİ KONSOL')}</span>
                    <button onclick="livePreviewClearConsole()" style="padding:2px 8px;background:transparent;border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#888;cursor:pointer;font-size:10px;">🗑️ ${t('livepreview.clear', 'Temizle')}</button>
                </div>
                <div id="lp-console-output" style="flex:1;overflow-y:auto;padding:6px 10px;font-family:'Courier New',monospace;font-size:11.5px;line-height:1.5;"></div>
            </div>
        </div>
    `;

    const handler = (e) => {
        const iframe = win.querySelector('#lp-iframe');
        if (!iframe || e.source !== iframe.contentWindow) return;
        const data = e.data;
        if (!data || !data.__bkLivePreview) return;
        appendConsoleLine(win, data.level, data.args);
    };
    window.addEventListener('message', handler);
    LivePreviewState.messageHandler = handler;

    win._livePreviewCleanup = () => {
        window.removeEventListener('message', handler);
        LivePreviewState.messageHandler = null;
        const iframe = win.querySelector('#lp-iframe');
        if (iframe) {
            iframe.srcdoc = '';
            iframe.src = 'about:blank';
        }
        LivePreviewState.consoleLines = 0;
    };
}

function appendConsoleLine(win, level, args) {
    const out = win.querySelector('#lp-console-output');
    if (!out) return;

    const colors = { log: '#ccc', info: '#00D4FF', warn: '#FFC107', error: '#FF6B7A' };
    const icons = { log: '›', info: 'ℹ️', warn: '⚠️', error: '❌' };
    const line = document.createElement('div');
    line.style.color = colors[level] || '#ccc';
    line.style.whiteSpace = 'pre-wrap';
    line.style.wordBreak = 'break-word';
    line.textContent = `${icons[level] || '›'} ${args.join(' ')}`;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;

    LivePreviewState.consoleLines++;
    if (LivePreviewState.consoleLines > LivePreviewState.MAX_CONSOLE_LINES) {
        if (out.firstChild) out.removeChild(out.firstChild);
        LivePreviewState.consoleLines--;
    }
}

function lpRoot() { return document.querySelector('.window[data-app="livepreview"], [data-embed-app="livepreview"]'); }

function livePreviewClearConsole() {
    const win = lpRoot();
    const out = win && win.querySelector('#lp-console-output');
    if (out) { out.innerHTML = ''; LivePreviewState.consoleLines = 0; }
}

function livePreviewToggleConsole() {
    const win = lpRoot();
    const panel = win && win.querySelector('#lp-console-panel');
    if (!panel) return;
    const collapsed = panel.style.display === 'none';
    panel.style.display = collapsed ? 'flex' : 'none';
}

function livePreviewRefresh() {
    if (!LivePreviewState.lastSnapshot) return;
    let snapshot = LivePreviewState.lastSnapshot;
    if (typeof CodeEditorTabs !== 'undefined') {
        const match = CodeEditorTabs.tabs.find(t =>
            t.filename === snapshot.filename &&
            JSON.stringify(t.folderPath) === JSON.stringify(snapshot.folderPath)
        );
        if (match) snapshot = { filename: match.filename, folderPath: match.folderPath ? match.folderPath.slice() : null, content: match.content, lang: match.lang };
    }
    renderLivePreview(snapshot);
}

function renderLivePreview(snapshot) {
    const win = lpRoot();
    if (!win) return;

    LivePreviewState.lastSnapshot = snapshot;

    const titleEl = win.querySelector('.win-title-text');
    const displayName = snapshot.filename || t('livepreview.unsaved', 'Kaydedilmemiş dosya');
    if (titleEl) titleEl.textContent = `${t('livepreview.title_prefix', 'Canlı Önizleme')} - ${displayName}`;
    const nameEl = win.querySelector('#lp-filename');
    if (nameEl) nameEl.textContent = displayName;

    livePreviewClearConsole();

    const iframe = win.querySelector('#lp-iframe');
    if (!iframe) return;
    const html = buildLivePreviewDoc(snapshot);
    iframe.srcdoc = html;
}

function codeEditorRunPreview() {
    const tab = (typeof CodeEditorTabs !== 'undefined') ? CodeEditorTabs.getActive() : null;
    if (!tab) return;
    if (!LIVE_PREVIEW_LANGS.includes(tab.lang)) {
        showNotification(t('common.error', '❌ Hata'), t('livepreview.unsupported_lang', 'Canlı Önizleme sadece HTML, JS ve CSS dosyaları için kullanılabilir.'), '❌');
        return;
    }

    const snapshot = { filename: tab.filename, folderPath: tab.folderPath ? tab.folderPath.slice() : null, content: tab.content, lang: tab.lang };
    const inst = (typeof LiteTabs !== 'undefined') ? LiteTabs._inst.codeeditor : null;
    if (inst) { inst.select('preview'); renderLivePreview(snapshot); return; }
    openApp('livepreview');
    setTimeout(() => renderLivePreview(snapshot), 150);
}
