'use strict';
const BASE = new URL('./s/', self.registration.scope).pathname;
const ID_RE = /^bp-[a-z0-9]{8,40}$/;
const TIMEOUT = 45000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
    const u = new URL(e.request.url);
    if (u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return;
    e.respondWith(handle(e.request, u));
});

function text(msg, status) {
    return new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function ask(client, msg) {
    return new Promise((resolve, reject) => {
        const ch = new MessageChannel();
        const t = setTimeout(() => reject(new Error('timeout')), TIMEOUT);
        ch.port1.onmessage = (ev) => { clearTimeout(t); ev.data && ev.data.ok ? resolve(ev.data) : reject(new Error('notmine')); };
        try { client.postMessage(msg, [ch.port2]); } catch (err) { clearTimeout(t); reject(err); }
    });
}

async function handle(req, u) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return text('Method not allowed', 405);
    const rest = u.pathname.slice(BASE.length);
    const i = rest.indexOf('/');
    const id = i < 0 ? rest : rest.slice(0, i);
    if (!ID_RE.test(id)) return text('Bad site id', 400);
    if (i < 0) return Response.redirect(new URL(u.pathname + '/' + u.search, u.origin).href, 302);
    const path = rest.slice(i + 1);

    const all = await self.clients.matchAll({ type: 'window' });
    const viewers = all.filter((c) => { try { return new URL(c.url).pathname.endsWith('/viewer.html'); } catch (e) { return false; } });
    if (!viewers.length) return text('P2P viewer is not open.', 503);

    let r;
    try { r = await Promise.any(viewers.map((c) => ask(c, { t: 'fetch', site: id, path }))); }
    catch (e) { return text('Publisher not reachable.', 504); }

    const headers = { 'Content-Type': String(r.mime || 'application/octet-stream'), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    const status = Number(r.status) || 502;
    if (status !== 200 || !r.body) return new Response(status === 404 ? 'Not found' : 'Error', { status, headers: Object.assign(headers, { 'Content-Type': 'text/plain; charset=utf-8' }) });

    const total = r.body.byteLength;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
    if (range && (range[1] || range[2])) {
        let a = range[1] ? parseInt(range[1], 10) : Math.max(0, total - parseInt(range[2], 10));
        let b = range[1] && range[2] ? parseInt(range[2], 10) : total - 1;
        b = Math.min(b, total - 1);
        if (a > b || a >= total) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
        headers['Content-Range'] = 'bytes ' + a + '-' + b + '/' + total;
        headers['Content-Length'] = String(b - a + 1);
        return new Response(req.method === 'HEAD' ? null : r.body.slice(a, b + 1), { status: 206, headers });
    }
    headers['Content-Length'] = String(total);
    return new Response(req.method === 'HEAD' ? null : r.body, { status: 200, headers });
}
