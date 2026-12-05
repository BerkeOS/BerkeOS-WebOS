'use strict';
const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ALLOW_PRIVATE = process.env.ALLOW_PRIVATE === '1';
const MAX_REWRITE = 12 * 1024 * 1024;
const TIMEOUT = 30000;
const P = '/p/';

function isPrivateIp(ip) {
    if (net.isIPv6(ip)) {
        const l = ip.toLowerCase();
        if (l === '::1' || l === '::' || l.startsWith('fe80') || l.startsWith('fc') || l.startsWith('fd')) return true;
        const m = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
        return m ? isPrivateIp(m[1]) : false;
    }
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}
function safeLookup(hostname, opts, cb) {
    if (typeof opts === 'function') { cb = opts; opts = {}; }
    dns.lookup(hostname, opts, (err, address, family) => {
        if (err) return cb(err);
        const list = Array.isArray(address) ? address : [{ address, family }];
        if (!ALLOW_PRIVATE && list.some(a => isPrivateIp(a.address))) {
            const e = new Error('Özel/yerel ağ adresi engellendi'); e.code = 'EBLOCKED'; return cb(e);
        }
        if (Array.isArray(address)) cb(null, address); else cb(null, address, family);
    });
}

const jar = new Map();
function jarSet(host, setCookie) {
    for (const line of [].concat(setCookie || [])) {
        const parts = line.split(';');
        const eq = parts[0].indexOf('=');
        if (eq < 1) continue;
        const c = { name: parts[0].slice(0, eq).trim(), value: parts[0].slice(eq + 1).trim(), domain: host, path: '/', secure: false, exp: 0 };
        for (const a of parts.slice(1)) {
            const i = a.indexOf('='), k = (i < 0 ? a : a.slice(0, i)).trim().toLowerCase(), v = i < 0 ? '' : a.slice(i + 1).trim();
            if (k === 'domain' && v) c.domain = v.replace(/^\./, '').toLowerCase();
            else if (k === 'path' && v) c.path = v;
            else if (k === 'secure') c.secure = true;
            else if (k === 'max-age') c.exp = Date.now() + (parseInt(v, 10) || 0) * 1000 || 1;
            else if (k === 'expires' && !c.exp) { const t = Date.parse(v); if (t) c.exp = t; }
        }
        if (host !== c.domain && !host.endsWith('.' + c.domain)) continue;
        let m = jar.get(c.domain); if (!m) jar.set(c.domain, m = new Map());
        const key = c.name + '|' + c.path;
        if (c.exp && c.exp <= Date.now()) m.delete(key); else if (m.size < 200) m.set(key, c);
    }
}
function jarGet(u) {
    const out = [], now = Date.now();
    for (const [d, m] of jar) {
        if (u.hostname !== d && !u.hostname.endsWith('.' + d)) continue;
        for (const [k, c] of m) {
            if (c.exp && c.exp <= now) { m.delete(k); continue; }
            if (c.secure && u.protocol !== 'https:') continue;
            if (!u.pathname.startsWith(c.path)) continue;
            out.push(c.name + '=' + c.value);
        }
    }
    return out.join('; ');
}

const SKIP = /^(#|javascript:|data:|blob:|mailto:|tel:|about:|sms:|file:|chrome:)/i;
function toProxy(raw, base) {
    raw = String(raw).trim();
    if (!raw || SKIP.test(raw)) return null;
    try {
        const u = new URL(raw, base);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
        return P + u.href;
    } catch (e) { return null; }
}
function parseTarget(reqUrl) {
    let rest = reqUrl.slice(P.length);
    if (/^https?%3A/i.test(rest)) { try { rest = decodeURIComponent(rest); } catch (e) { return null; } }
    const nested = rest.match(/^https?:\/+[^/?#]+\/p\/(https?:\/\/.+)$/i);
    if (nested) rest = nested[1];
    const m = rest.match(/^(https?):\/+(.+)$/i);
    if (!m) return null;
    try { return new URL(m[1].toLowerCase() + '://' + m[2]); } catch (e) { return null; }
}
function targetFromReferer(ref) {
    try {
        const r = new URL(ref);
        if (!r.pathname.startsWith(P)) return null;
        const t = parseTarget(r.pathname + r.search);
        return t;
    } catch (e) { return null; }
}

function rewriteCss(css, base) {
    return css
        .replace(/url\(\s*(['"]?)([^'")]*?)\1\s*\)/gi, (m, q, u) => { const p = toProxy(u, base); return p ? 'url(' + q + p + q + ')' : m; })
        .replace(/@import\s+(['"])([^'"]+)\1/gi, (m, q, u) => { const p = toProxy(u, base); return p ? '@import ' + q + p + q : m; });
}
function rewriteSrcset(v, base) {
    return v.split(',').map(part => {
        const s = part.trim(); if (!s) return s;
        const i = s.search(/\s/);
        const u = i < 0 ? s : s.slice(0, i), d = i < 0 ? '' : s.slice(i);
        return (toProxy(u, base) || u) + d;
    }).join(', ');
}
const URL_ATTRS = /^(href|src|action|poster|formaction|data|background|manifest|ping|data-src|data-href|data-url|data-lazy-src)$/i;
const ATTR_RE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
function rewriteTag(name, attrs, base) {
    const lname = name.toLowerCase();
    if (lname === 'meta') {
        const he = /http-equiv\s*=\s*["']?([\w-]+)/i.exec(attrs);
        if (he) {
            const h = he[1].toLowerCase();
            if (h === 'content-security-policy' || h === 'content-security-policy-report-only' || h === 'x-frame-options') return null;
            if (h === 'referrer-policy') return null;
            if (h === 'refresh') {
                return '<meta' + attrs.replace(/(content\s*=\s*["']?\s*\d+\s*;\s*url\s*=\s*)([^"'>]+)/i, (m, a, u) => a + (toProxy(u.trim(), base) || u)) + '>';
            }
        }
        if (/\bname\s*=\s*["']?referrer/i.test(attrs)) return null;
        if (/\bcharset\s*=/i.test(attrs) && !/http-equiv/i.test(attrs)) return '';
        if (/http-equiv\s*=\s*["']?content-type/i.test(attrs)) return '';
    }
    const out = attrs.replace(ATTR_RE, (full, an, dq, sq, uq) => {
        const l = an.toLowerCase(), val = dq !== undefined ? dq : sq !== undefined ? sq : uq;
        if (val === undefined) return full;
        const q = dq !== undefined ? '"' : sq !== undefined ? "'" : '"';
        if (l === 'integrity' || l === 'nonce') return '';
        if (l === 'target' && /^_(top|parent)$/i.test(val)) return 'target="_self"';
        if (URL_ATTRS.test(l)) {
            if (l === 'data' && lname !== 'object') return full;
            const p = toProxy(val.replace(/&amp;/g, '&'), base);
            return p ? an + '=' + q + p.replace(/&/g, '&amp;') + q : full;
        }
        if (l === 'srcset' || l === 'data-srcset') return an + '=' + q + rewriteSrcset(val, base) + q;
        if (l === 'style') return an + '=' + q + rewriteCss(val, base) + q;
        return full;
    });
    return '<' + name + out + '>';
}
const SHIM_TAG = '<script src="/__shim.js"></script>';
function rewriteHtml(html, pageUrl) {
    let base = pageUrl.href;
    const bm = /<base\b[^>]*\bhref\s*=\s*["']?([^"'>\s]+)/i.exec(html);
    if (bm) { try { base = new URL(bm[1], pageUrl).href; } catch (e) { } }
    html = html.replace(/<base\b[^>]*>/gi, '');
    html = html.replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<!--[\s\S]*?-->|<([a-zA-Z][a-zA-Z0-9:-]*)((?:\s[^<>]*)?)\/?>/g,
        (m, blk, battrs, body, tag, attrs) => {
            if (blk) {
                const open = rewriteTag(blk, battrs, base);
                const inner = blk.toLowerCase() === 'style' ? rewriteCss(body, base) : body;
                return (open === null ? '' : open) + inner + '</' + blk + '>';
            }
            if (!tag) return m;
            const r = rewriteTag(tag, attrs, base);
            const selfClose = /\/\s*>$/.test(m) && !/\/\s*$/.test(attrs) ? ' /' : '';
            return r === null ? '' : (selfClose && r.endsWith('>') ? r.slice(0, -1) + ' />' : r);
        });
    const head = '<meta charset="utf-8"><script>window.__BP=' + JSON.stringify({ u: pageUrl.href, b: base }).replace(/</g, '\\u003c') + '</script>' + SHIM_TAG;
    if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, m => m + head);
    if (/<html\b[^>]*>/i.test(html)) return html.replace(/<html\b[^>]*>/i, m => m + '<head>' + head + '</head>');
    return head + html;
}
function decodeBody(buf, ct) {
    let cs = (/charset\s*=\s*["']?([\w-]+)/i.exec(ct) || [])[1];
    if (!cs) cs = (/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(buf.subarray(0, 4096).toString('latin1')) || [])[1];
    try { return new TextDecoder(cs || 'utf-8').decode(buf); } catch (e) { return buf.toString('utf8'); }
}
function inflate(buf, enc) {
    return new Promise((res, rej) => {
        const cb = (e, r) => e ? rej(e) : res(r);
        if (enc === 'gzip' || enc === 'x-gzip') zlib.gunzip(buf, cb);
        else if (enc === 'deflate') zlib.inflate(buf, (e, r) => e ? zlib.inflateRaw(buf, cb) : res(r));
        else if (enc === 'br') zlib.brotliDecompress(buf, cb);
        else if (!enc || enc === 'identity') res(buf);
        else rej(new Error('Desteklenmeyen kodlama: ' + enc));
    });
}

const SHIM = `(function(){
if(window.__bpShim)return;window.__bpShim=1;
var O=location.origin,P='/p/';
function real(){try{var s=location.href.slice(O.length);if(s.indexOf(P)===0){s=s.slice(P.length);return s.replace(/^(https?):\\/+/,'$1://');}}catch(e){}return (window.__BP&&__BP.u)||''}
function tp(u){
 if(u==null)return u;var s=String(u).trim();
 if(!s||/^(#|javascript:|data:|blob:|mailto:|tel:|about:|sms:)/i.test(s))return u;
 try{var a=new URL(s,real());
  if(a.protocol!=='http:'&&a.protocol!=='https:')return u;
  if(a.origin===O){if(a.pathname.indexOf(P)===0||a.pathname.indexOf('/__')===0)return a.href;
   var r=new URL(real());a=new URL(a.pathname+a.search+a.hash,r.origin);}
  return O+P+a.href;}catch(e){return u}
}
var f=window.fetch;if(f)window.fetch=function(i,o){
 try{
  if(typeof i==='string'||i instanceof URL)i=tp(i);
  else if(i&&i.url){
   var nu=tp(i.url),q=i;
   if(nu!==i.url){
    // new Request(url, requestNesnesi) gövdeyi AKIŞ (stream) olarak taşır; Chrome akışlı yüklemeyi yalnızca HTTP/2'de yapar
    // (http://localhost → ERR_ALPN_NEGOTIATION_FAILED). Bu yüzden gövde önce tamponlanır.
    var nb=(q.method==='GET'||q.method==='HEAD'),self=this;
    return (nb?Promise.resolve(undefined):q.arrayBuffer()).then(function(b){
     var init={method:q.method,headers:q.headers,mode:q.mode==='navigate'?'same-origin':q.mode,credentials:q.credentials,cache:q.cache,redirect:q.redirect,referrerPolicy:q.referrerPolicy,signal:q.signal,keepalive:q.keepalive};
     if(b!==undefined)init.body=b;
     return f.call(self,new Request(nu,init),o)});
   }
  }
 }catch(e){}
 return f.call(this,i,o)};
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){arguments[1]=tp(u);return xo.apply(this,arguments)};
if(navigator.sendBeacon){var sb=navigator.sendBeacon;navigator.sendBeacon=function(u,d){return sb.call(navigator,tp(u),d)}}
var wo=window.open;window.open=function(u){if(u)arguments[0]=tp(u);return wo.apply(window,arguments)};
var sa=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(n,v){var l=String(n).toLowerCase();if(l==='src'||l==='href'||l==='action'||l==='poster'||l==='data')v=tp(v);else if(l==='integrity')return;return sa.call(this,n,v)};
function pp(C,p){try{var d=Object.getOwnPropertyDescriptor(C.prototype,p);if(!d||!d.set)return;Object.defineProperty(C.prototype,p,{get:d.get,set:function(v){d.set.call(this,tp(v))},configurable:true,enumerable:d.enumerable})}catch(e){}}
[['HTMLScriptElement','src'],['HTMLImageElement','src'],['HTMLIFrameElement','src'],['HTMLMediaElement','src'],['HTMLSourceElement','src'],['HTMLEmbedElement','src'],['HTMLInputElement','src'],['HTMLLinkElement','href'],['HTMLAnchorElement','href'],['HTMLAreaElement','href'],['HTMLFormElement','action'],['HTMLObjectElement','data']].forEach(function(x){if(window[x[0]])pp(window[x[0]],x[1])});
function hp(n){var o=history[n];history[n]=function(s,t,u){if(u!=null&&u!=='')arguments[2]=tp(u);var r=o.apply(this,arguments);note();return r}}
hp('pushState');hp('replaceState');
if(navigator.serviceWorker)try{navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})}).catch(function(){});navigator.serviceWorker.register=function(){return Promise.reject(new Error('Service Worker proxy içinde kapalı'))}}catch(e){}
function note(){try{if(parent!==window)parent.postMessage({berkeproxy:1,url:real(),title:document.title},'*')}catch(e){}}
addEventListener('DOMContentLoaded',note);addEventListener('load',note);addEventListener('popstate',note);addEventListener('hashchange',note);
new MutationObserver(function(){clearTimeout(window.__bpT);window.__bpT=setTimeout(note,300)}).observe(document.documentElement,{childList:true,subtree:true,characterData:false});
})();`;

const STRIP_RES = new Set(['x-frame-options', 'content-security-policy', 'content-security-policy-report-only', 'cross-origin-opener-policy',
    'cross-origin-embedder-policy', 'cross-origin-resource-policy', 'strict-transport-security', 'public-key-pins', 'report-to', 'nel',
    'permissions-policy', 'referrer-policy', 'origin-agent-cluster', 'content-length', 'transfer-encoding', 'trailer', 'connection', 'keep-alive', 'set-cookie', 'alt-svc', 'clear-site-data']);
const DROP_REQ = new Set(['host', 'connection', 'content-length', 'accept-encoding', 'cookie', 'referer', 'origin', 'upgrade-insecure-requests',
    'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'te', 'keep-alive', 'proxy-connection']);

function text(res, code, msg) {
    res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('<!doctype html><meta charset="utf-8"><body style="font:15px system-ui;background:#111;color:#ddd;padding:32px"><h3>BerkeProxy</h3><p>' +
        String(msg).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])) + '</p>');
}
function hostOk(h) { return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(h || ''); }

function proxy(req, res, target) {
    const bare = target.hostname.replace(/^\[|\]$/g, '');
    if (!ALLOW_PRIVATE && net.isIP(bare) && isPrivateIp(bare)) return text(res, 403, 'Özel/yerel ağ adresi engellendi (ALLOW_PRIVATE=1 ile açılır)');
    const lib = target.protocol === 'https:' ? https : http;
    const h = {};
    for (const k in req.headers) if (!DROP_REQ.has(k) && !k.startsWith('sec-fetch-') && k !== 'sec-websocket-key') h[k] = req.headers[k];
    h['accept-encoding'] = 'gzip, deflate, br';
    h.host = target.host;
    const ck = jarGet(target); if (ck) h.cookie = ck;
    if (req.headers.referer) { const rt = targetFromReferer(req.headers.referer); h.referer = rt ? rt.href : target.origin + '/'; }
    if (req.headers.origin) h.origin = target.origin;
    else if (req.method !== 'GET' && req.method !== 'HEAD') h.origin = target.origin;
    const up = lib.request({ protocol: target.protocol, hostname: target.hostname.replace(/^\[|\]$/g, ''), port: target.port || undefined,
        path: target.pathname + target.search, method: req.method, headers: h, lookup: safeLookup, timeout: TIMEOUT, family: parseInt(process.env.IP_FAMILY, 10) || undefined, maxHeaderSize: 512 * 1024,
        rejectUnauthorized: true }, async (ur) => {
        try {
            if (ur.headers['set-cookie']) jarSet(target.hostname, ur.headers['set-cookie']);
            const out = {};
            for (const k in ur.headers) if (!STRIP_RES.has(k)) out[k] = ur.headers[k];
            if (ur.headers.location) { const l = toProxy(ur.headers.location, target); if (l) out.location = l; }
            if (out['access-control-allow-origin']) out['access-control-allow-origin'] = '*';
            const ct = String(ur.headers['content-type'] || '');
            const isHtml = /^text\/html|application\/xhtml/i.test(ct), isCss = /^text\/css/i.test(ct);
            const len = parseInt(ur.headers['content-length'], 10);
            if ((isHtml || isCss) && ur.statusCode !== 206 && req.method !== 'HEAD' && !(len > MAX_REWRITE)) {
                const chunks = []; let size = 0;
                for await (const c of ur) { size += c.length; if (size > MAX_REWRITE) throw new Error('Sayfa çok büyük'); chunks.push(c); }
                const buf = await inflate(Buffer.concat(chunks), String(ur.headers['content-encoding'] || '').toLowerCase());
                let body = decodeBody(buf, ct);
                try { body = isHtml ? rewriteHtml(body, target) : rewriteCss(body, target); }
                catch (re) {
                    console.error('[yeniden yazma hatası]', target.href, re.message);
                    if (isHtml) body = '<meta charset="utf-8"><script>window.__BP=' + JSON.stringify({ u: target.href, b: target.href }) + '</script>' + SHIM_TAG + body;
                }
                const bb = Buffer.from(body, 'utf8');
                delete out['content-encoding']; delete out.etag; delete out['last-modified'];
                out['content-type'] = (isHtml ? 'text/html' : 'text/css') + '; charset=utf-8';
                out['content-length'] = bb.length;
                out['cache-control'] = 'no-store';
                if (isHtml && /^(document|iframe)$/.test(String(req.headers['sec-fetch-dest'] || 'iframe'))) lastTarget = target;
                res.writeHead(ur.statusCode, out); res.end(bb);
            } else {
                res.writeHead(ur.statusCode, out);
                ur.pipe(res);
            }
        } catch (e) { console.error('[502 içerik]', target.href, e.message); if (!res.headersSent) text(res, 502, 'İçerik işlenemedi: ' + e.message); else res.destroy(); }
    });
    up.on('timeout', () => up.destroy(new Error('Zaman aşımı')));
    up.on('error', (e) => { console.error('[502 bağlantı]', target.href, e.code || e.message); if (!res.headersSent) text(res, e.code === 'EBLOCKED' ? 403 : 502, e.code === 'EBLOCKED' ? e.message + ' (ALLOW_PRIVATE=1 ile açılır)' : 'Siteye bağlanılamadı: ' + (e.code || e.message)); else res.destroy(); });
    res.on('close', () => up.destroy());
    req.pipe(up);
}

let lastTarget = null;
const INDEX = path.join(__dirname, 'index.html');
const server = http.createServer({ maxHeaderSize: 256 * 1024 }, (req, res) => {
    if (!hostOk(req.headers.host)) return text(res, 403, 'Geçersiz Host');
    const url = req.url || '/';
    if (url === '/__ping') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
        return res.end('{"ok":true,"name":"BerkeProxy"}');
    }
    if (url === '/__shim.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'max-age=300' }); return res.end(SHIM); }
    if (url === '/' || url.startsWith('/?') || url === '/index.html') {
        return fs.readFile(INDEX, (e, d) => { if (e) return text(res, 500, 'index.html bulunamadı'); res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(d); });
    }
    if (url === '/favicon.ico' && !req.headers.referer) { res.writeHead(204); return res.end(); }
    if (!url.startsWith(P) && (req.method === 'GET' || req.method === 'HEAD')) {
        const OS_ROOT = path.resolve(__dirname, '..');
        let rel = ''; try { rel = decodeURIComponent(url.split('?')[0].split('#')[0]); } catch (e) { }
        if (rel && rel !== '/' && !rel.startsWith('/proxy/') && !rel.startsWith('/desktop/')) {
            if (rel.endsWith('/')) rel += 'index.html';
            const f = path.resolve(OS_ROOT, '.' + rel);
            if (f.startsWith(OS_ROOT + path.sep)) {
                return fs.stat(f, (err, st) => {
                    if (err || !st.isFile()) return serveProxy();
                    const ext = path.extname(f).toLowerCase();
                    const MT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8' };
                    res.writeHead(200, { 'Content-Type': MT[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
                    if (req.method === 'HEAD') return res.end();
                    fs.createReadStream(f).pipe(res);
                });
            }
        }
    }
    return serveProxy();
    function serveProxy() {
    let target;
    if (url.startsWith(P)) {
        target = parseTarget(url);
        if (!target) return text(res, 400, 'Geçersiz adres. Örnek: /p/https://example.com/');
    } else {
        const rt = (req.headers.referer && targetFromReferer(req.headers.referer)) || lastTarget;
        if (rt) { try { target = new URL(url, rt.origin); } catch (e) { } }
    }
    if (!target) return text(res, 404, 'Bulunamadı');
    proxy(req, res, target);
    }
});
server.headersTimeout = 20000;
server.on('clientError', (e, s) => { try { s.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch (x) { } });

function start(opts) {
    opts = opts || {};
    const port = opts.port || PORT;
    return new Promise((resolve) => {
        server.once('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'BerkeProxy: port ' + port + ' meşgul (zaten çalışıyor olabilir).' : e.message); resolve(false); });
        server.listen(port, HOST, () => { console.log('BerkeProxy hazır http://localhost:' + port + '   (örnek: /p/https://example.com/)'); resolve(true); });
    });
}
module.exports = { start };

if (require.main === module) {
    process.on('uncaughtException', (e) => console.error('Hata:', e.message));
    start().then((ok) => {
        if (!ok) process.exit(1);
        const osPort = process.env.OS_PORT === undefined ? 8080 : parseInt(process.env.OS_PORT, 10);
        const root = path.join(__dirname, '..');
        if (!osPort || !fs.existsSync(path.join(root, 'index.html')) || !fs.existsSync(path.join(root, 'desktop', 'static-server.js'))) return;
        try {
            const ss = require(path.join(root, 'desktop', 'static-server.js')).createServer(root);
            ss.on('error', (e) => console.error('BerkeOS sunucusu başlamadı (' + (e.code || e.message) + '). OS_PORT=8081 dene; proxy yine de çalışıyor.'));
            ss.listen(osPort, '127.0.0.1', () => console.log('BerkeOS http://localhost:' + osPort + '   (bu adresi tarayıcıda aç)'));
        } catch (e) { }
    });
}
