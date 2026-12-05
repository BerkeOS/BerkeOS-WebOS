const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
    '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
    '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json'
};

function createServer(root) {
    const base = path.resolve(root);
    return http.createServer((req, res) => {
        let rel;
        try { rel = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]); } catch (e) { res.writeHead(400); res.end('Bad request'); return; }
        if (rel.endsWith('/')) rel += 'index.html';
        const file = path.resolve(base, '.' + rel);
        if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
        fs.stat(file, (err, st) => {
            if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
            const ext = path.extname(file).toLowerCase();
            const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size, 'X-Content-Type-Options': 'nosniff' };
            if (ext === '.html' || path.basename(file) === 'service-worker.js') headers['Cache-Control'] = 'no-cache';
            res.writeHead(200, headers);
            if (req.method === 'HEAD') { res.end(); return; }
            fs.createReadStream(file).pipe(res);
        });
    });
}

function listen(server, startPort, tries) {
    return new Promise((resolve, reject) => {
        let port = startPort, left = tries;
        const attempt = () => {
            server.once('error', (e) => { if (e.code === 'EADDRINUSE' && left-- > 0) { port++; attempt(); } else reject(e); });
            server.listen(port, '127.0.0.1', () => resolve(port));
        };
        attempt();
    });
}

module.exports = { createServer, listen, MIME };
