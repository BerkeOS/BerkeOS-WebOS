(function () {
    'use strict';
    const enc = new TextEncoder(), dec = new TextDecoder('utf-8');
    const NS = {
        w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        a: 'http://schemas.openxmlformats.org/drawingml/2006/main', wp: 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
        pic: 'http://schemas.openxmlformats.org/drawingml/2006/picture'
    };

    function b64ToU8(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    function u8ToB64(u8) { let s = ''; const C = 0x8000; for (let i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
    function dataUrlToU8(url) {
        const i = url.indexOf(','), meta = url.slice(5, i), body = url.slice(i + 1);
        return { mime: meta.split(';')[0].toLowerCase(), bytes: /;base64/i.test(meta) ? b64ToU8(body) : enc.encode(decodeURIComponent(body)) };
    }
    const u8ToDataUrl = (u8, mime) => 'data:' + mime + ';base64,' + u8ToB64(u8);
    const latin1 = (u8) => { let s = ''; const C = 0x8000; for (let i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return s; };
    const strToU8Latin1 = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const xe = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
    async function pipeAll(u8, stream) {
        const w = stream.writable.getWriter(); w.write(u8).catch(() => { }); w.close().catch(() => { });
        return new Uint8Array(await new Response(stream.readable).arrayBuffer());
    }
    const deflateRaw = (u8) => pipeAll(u8, new CompressionStream('deflate-raw'));
    const inflateRaw = (u8) => pipeAll(u8, new DecompressionStream('deflate-raw'));
    const inflateZlib = (u8) => pipeAll(u8, new DecompressionStream('deflate'));
    async function zipBuild(files) {
        const parts = [], cd = []; let off = 0; const now = new Date();
        const dtime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), ddate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
        for (const f of files) {
            const nameB = enc.encode(f.name), crc = crc32(f.data); let data = f.data, method = 0;
            if (typeof CompressionStream !== 'undefined' && f.data.length > 120 && !f.store) { try { const c = await deflateRaw(f.data); if (c.length < f.data.length) { data = c; method = 8; } } catch (e) { } }
            const lh = new Uint8Array(30 + nameB.length), v = new DataView(lh.buffer);
            v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, method, true); v.setUint16(10, dtime, true); v.setUint16(12, ddate, true);
            v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, f.data.length, true); v.setUint16(26, nameB.length, true); lh.set(nameB, 30);
            parts.push(lh, data);
            const ch = new Uint8Array(46 + nameB.length), c = new DataView(ch.buffer);
            c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true); c.setUint16(12, dtime, true); c.setUint16(14, ddate, true);
            c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, nameB.length, true); c.setUint32(42, off, true); ch.set(nameB, 46);
            cd.push(ch); off += lh.length + data.length;
        }
        const cdSize = cd.reduce((a, b) => a + b.length, 0), end = new Uint8Array(22), e = new DataView(end.buffer);
        e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
        const all = parts.concat(cd, [end]), out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
        all.forEach(b => { out.set(b, p); p += b.length; });
        return out;
    }
    async function unzip(u8) {
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = -1;
        for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
        if (e < 0) throw new Error('zip');
        const n = dv.getUint16(e + 10, true), map = {}; let p = dv.getUint32(e + 16, true);
        for (let i = 0; i < n; i++) {
            if (dv.getUint32(p, true) !== 0x02014b50) break;
            const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
            map[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, csize, lo }; p += 46 + nl + xl + cl;
        }
        return {
            names: Object.keys(map),
            async get(name) {
                const m = map[name]; if (!m) return null;
                const start = m.lo + 30 + dv.getUint16(m.lo + 26, true) + dv.getUint16(m.lo + 28, true), raw = u8.subarray(start, start + m.csize);
                return m.method === 0 ? raw.slice() : await inflateRaw(raw);
            }
        };
    }

    const isBlockTag = (t) => /^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|PRE|HR|FIGURE|SECTION|ARTICLE|CENTER|LI|TBODY|THEAD|TFOOT|TR)$/.test(t);
    function resolveColor(c) {
        if (!c) return null; c = String(c).trim().toLowerCase(); if (!c || c === 'transparent' || c === 'inherit' || c === 'initial') return null;
        let m = c.match(/^#([0-9a-f]{6})$/); if (m) return m[1].toUpperCase();
        m = c.match(/^#([0-9a-f]{3})$/); if (m) return (m[1][0] + m[1][0] + m[1][1] + m[1][1] + m[1][2] + m[1][2]).toUpperCase();
        let s = c;
        if (!/^rgba?\(/.test(c)) { const el = document.createElement('span'); el.style.color = c; document.body.appendChild(el); s = getComputedStyle(el).color; el.remove(); }
        m = s.match(/^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\)/); if (!m) return null;
        if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
        return [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
    }
    const FONT_PX = [10, 13, 16, 18, 24, 32, 48];
    function mergeFmt(f, n) {
        const o = Object.assign({}, f), t = n.tagName, s = n.style || {};
        if (t === 'B' || t === 'STRONG') o.b = true; if (t === 'I' || t === 'EM') o.i = true; if (t === 'U') o.u = true;
        if (t === 'S' || t === 'STRIKE' || t === 'DEL') o.s = true; if (t === 'SUB') o.sub = true; if (t === 'SUP') o.sup = true;
        if (t === 'CODE' || t === 'KBD' || t === 'TT') o.font = 'Consolas'; if (t === 'MARK') o.hl = 'FFFF00';
        if (t === 'FONT') {
            const c = resolveColor(n.getAttribute('color')); if (c) o.color = c;
            const face = n.getAttribute('face'); if (face) o.font = face.split(',')[0].replace(/["']/g, '').trim();
            const sz = parseInt(n.getAttribute('size'), 10); if (sz >= 1 && sz <= 7) o.px = FONT_PX[sz - 1];
        }
        if (s.color) { const c = resolveColor(s.color); if (c) o.color = c; }
        if (s.backgroundColor) { const c = resolveColor(s.backgroundColor); if (c) o.hl = c; }
        if (s.fontFamily) o.font = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (s.fontSize) { const m = s.fontSize.match(/^([\d.]+)(px|pt)$/); if (m) o.px = m[2] === 'pt' ? parseFloat(m[1]) * 4 / 3 : parseFloat(m[1]); }
        if (s.fontWeight && (s.fontWeight === 'bold' || parseInt(s.fontWeight, 10) >= 600)) o.b = true;
        if (s.fontStyle === 'italic') o.i = true;
        const td = (s.textDecorationLine || s.textDecoration || ''); if (/underline/.test(td)) o.u = true; if (/line-through/.test(td)) o.s = true;
        if (s.verticalAlign === 'sub') o.sub = true; if (s.verticalAlign === 'super') o.sup = true;
        return o;
    }
    function rPr(f) {
        let x = '';
        if (f.link) x += '<w:rStyle w:val="Hyperlink"/>';
        if (f.font) x += `<w:rFonts w:ascii="${xe(f.font)}" w:hAnsi="${xe(f.font)}" w:cs="${xe(f.font)}" w:eastAsia="${xe(f.font)}"/>`;
        if (f.b) x += '<w:b/><w:bCs/>'; if (f.i) x += '<w:i/><w:iCs/>'; if (f.s) x += '<w:strike/>';
        if (f.color && !f.link) x += `<w:color w:val="${f.color}"/>`;
        if (f.px) { const hp = Math.max(2, Math.round(f.px * 1.5)); x += `<w:sz w:val="${hp}"/><w:szCs w:val="${hp}"/>`; }
        if (f.u && !f.link) x += '<w:u w:val="single"/>';
        if (f.hl) x += `<w:shd w:val="clear" w:color="auto" w:fill="${f.hl}"/>`;
        if (f.sup) x += '<w:vertAlign w:val="superscript"/>'; else if (f.sub) x += '<w:vertAlign w:val="subscript"/>';
        return x ? '<w:rPr>' + x + '</w:rPr>' : '';
    }
    const runXml = (t, f) => {
        if (f.pre && /\n/.test(t)) return t.split('\n').map((ln, i) => (i ? '<w:r><w:br/></w:r>' : '') + (ln ? `<w:r>${rPr(f)}<w:t xml:space="preserve">${xe(ln)}</w:t></w:r>` : '')).join('');
        return `<w:r>${rPr(f)}<w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
    };
    const alignOf = (n) => { const a = (n.style && n.style.textAlign) || n.getAttribute('align') || (n.dataset && n.dataset.align) || ''; return { center: 'center', right: 'right', justify: 'both', left: 'left' }[a] || ''; };
    const paraXml = (runs, o) => {
        o = o || {}; let p = '';
        if (o.style) p += `<w:pStyle w:val="${o.style}"/>`;
        if (o.num) p += `<w:numPr><w:ilvl w:val="${o.num.lvl}"/><w:numId w:val="${o.num.id}"/></w:numPr>`;
        if (o.hr) p += '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="999999"/></w:pBdr>';
        if (o.ind) p += `<w:ind w:left="${o.ind}"/>`;
        if (o.jc) p += `<w:jc w:val="${o.jc}"/>`;
        return `<w:p>${p ? '<w:pPr>' + p + '</w:pPr>' : ''}${runs}</w:p>`;
    };
    function buildCtx(imgs) { return { rels: [], media: [], nums: [], imgs, nid: 100, doc: 1 }; }
    function imageRun(img, ctx) {
        const info = ctx.imgs.get(img); if (!info) return '';
        const id = 'rIdImg' + (++ctx.nid), name = 'image' + (ctx.media.length + 1) + '.' + info.ext;
        ctx.media.push({ name: 'word/media/' + name, data: info.bytes }); ctx.rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
        const cx = Math.round(info.w * 9525), cy = Math.round(info.h * 9525), n = ctx.doc++;
        return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}" descr="${xe(img.getAttribute('alt') || '')}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="${NS.a}" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="${NS.a}"><a:graphicData uri="${NS.pic}"><pic:pic xmlns:pic="${NS.pic}"><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    }
    function inlineNode(n, f, ctx) {
        if (n.nodeType === 3) { const t = n.nodeValue.replace(/[\r\n\t]+/g, f.pre ? '\n' : ' '); return t ? runXml(t, f) : ''; }
        if (n.nodeType !== 1) return '';
        const t = n.tagName;
        if (t === 'BR') return '<w:r><w:br/></w:r>';
        if (t === 'IMG') return imageRun(n, ctx);
        if (t === 'A') {
            const href = n.getAttribute('href') || '', inner = inlineRuns(n, Object.assign({}, mergeFmt(f, n), { link: !!href }), ctx);
            if (!/^(https?:|mailto:)/i.test(href)) return inner;
            const id = 'rIdLnk' + (++ctx.nid); ctx.rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xe(href)}" TargetMode="External"/>`);
            return `<w:hyperlink r:id="${id}" w:history="1">${inner}</w:hyperlink>`;
        }
        return inlineRuns(n, mergeFmt(f, n), ctx);
    }
    const inlineRuns = (p, f, ctx) => Array.prototype.map.call(p.childNodes, c => inlineNode(c, f, ctx)).join('');
    function bodyXml(parent, ctx, base) {
        let out = '', buf = [];
        const flush = () => {
            if (!buf.length) return;
            if (buf.some(n => n.nodeType === 1 || (n.nodeValue || '').trim())) out += paraXml(buf.map(n => inlineNode(n, base, ctx)).join(''), {});
            buf = [];
        };
        for (const n of parent.childNodes) { if (n.nodeType === 1 && (isBlockTag(n.tagName) || /pagebreak/.test(n.className || ''))) { flush(); out += blockXml(n, ctx, base); } else buf.push(n); }
        flush(); return out;
    }
    const hasBlock = (n) => Array.prototype.some.call(n.children, c => isBlockTag(c.tagName));
    function blockXml(n, ctx, base) {
        const t = n.tagName, jc = alignOf(n);
        if (/pagebreak/.test(n.className || '')) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        if (/^H[1-6]$/.test(t)) return paraXml(inlineRuns(n, base, ctx), { style: 'Heading' + t[1], jc });
        if (t === 'HR') return paraXml('', { hr: true });
        if (t === 'PRE') return paraXml(inlineRuns(n, Object.assign({}, base, { pre: true }), ctx), { style: 'CodeBlock' });
        if (t === 'BLOCKQUOTE') return hasBlock(n) ? Array.prototype.map.call(n.children, c => isBlockTag(c.tagName) ? paraXml(inlineRuns(c, base, ctx), { style: 'Quote', jc: alignOf(c) }) : '').join('') : paraXml(inlineRuns(n, base, ctx), { style: 'Quote', jc });
        if (t === 'UL' || t === 'OL') return listXml(n, ctx, base, 0, null);
        if (t === 'TABLE') return tableXml(n, ctx, base);
        if (t === 'IMG') return paraXml(imageRun(n, ctx), { jc });
        if (t === 'LI') return paraXml(inlineRuns(n, base, ctx), {});
        if (t === 'P' || (t === 'DIV' && !hasBlock(n))) {
            if (!n.childNodes.length) return paraXml('', { jc });
            const only = n.childNodes.length === 1 && n.firstChild.nodeType === 1 && n.firstChild.tagName === 'IMG';
            return paraXml(inlineRuns(n, base, ctx), { jc: jc || (only ? alignOf(n.firstChild) : '') });
        }
        return bodyXml(n, ctx, base);
    }
    function listXml(list, ctx, base, lvl, parentNum) {
        const ordered = list.tagName === 'OL'; let numId = 1;
        if (ordered) { if (parentNum && parentNum.ordered) numId = parentNum.id; else { numId = 2 + ctx.nums.length; ctx.nums.push(numId); } }
        let out = '';
        for (const li of list.children) {
            if (li.tagName !== 'LI') continue;
            const inline = [], nested = [];
            for (const c of li.childNodes) { if (c.nodeType === 1 && (c.tagName === 'UL' || c.tagName === 'OL')) nested.push(c); else inline.push(c); }
            const flat = []; inline.forEach(c => { if (c.nodeType === 1 && /^(P|DIV)$/.test(c.tagName)) { if (flat.length) flat.push(document.createElement('br')); Array.prototype.forEach.call(c.childNodes, x => flat.push(x)); } else flat.push(c); });
            out += paraXml(flat.map(c => inlineNode(c, base, ctx)).join(''), { style: 'ListParagraph', num: { id: numId, lvl: Math.min(lvl, 8) }, jc: alignOf(li) });
            nested.forEach(nl => { out += listXml(nl, ctx, base, lvl + 1, { id: numId, ordered }); });
        }
        return out;
    }
    function tableXml(tbl, ctx, base) {
        const rows = Array.prototype.slice.call(tbl.rows); if (!rows.length) return '';
        const span = (c, k) => Math.max(1, parseInt(c.getAttribute(k), 10) || 1);
        const left = []; let ncols = 0;
        rows.forEach(r => { let col = 0; const cells = Array.prototype.slice.call(r.cells); let ci = 0; while (ci < cells.length || left.some(x => x > 0 && false)) { while (left[col] > 0) col++; if (ci >= cells.length) break; const c = cells[ci++], cs = span(c, 'colspan'), rs = span(c, 'rowspan'); for (let k = 0; k < cs; k++) left[col + k] = rs; col += cs; } ncols = Math.max(ncols, col); for (let k = 0; k < left.length; k++) if (left[k] > 0) left[k]--; });
        const colW = Math.floor(9026 / Math.max(1, ncols)); const lf = [], org = [];
        let xml = `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:left w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:right w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="999999"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + colW + '"/>'.repeat(Math.max(1, ncols))}</w:tblGrid>`;
        rows.forEach(r => {
            let col = 0, ci = 0, rx = ''; const cells = Array.prototype.slice.call(r.cells);
            const contCell = (cs) => `<w:tc><w:tcPr><w:tcW w:w="${colW * cs}" w:type="dxa"/>${cs > 1 ? `<w:gridSpan w:val="${cs}"/>` : ''}<w:vMerge/></w:tcPr><w:p/></w:tc>`;
            while (col < ncols) {
                if (lf[col] > 0) { const cs = org[col] || 1; rx += contCell(cs); lf[col]--; for (let k = 1; k < cs; k++) lf[col + k]--; col += cs; continue; }
                if (ci >= cells.length) break;
                const c = cells[ci++], cs = Math.min(span(c, 'colspan'), ncols - col), rs = span(c, 'rowspan'), th = c.tagName === 'TH';
                const bg = resolveColor(c.style && c.style.backgroundColor);
                let inner = bodyXml(c, ctx, th ? Object.assign({}, base, { b: true }) : base); if (!inner) inner = '<w:p/>';
                rx += `<w:tc><w:tcPr><w:tcW w:w="${colW * cs}" w:type="dxa"/>${cs > 1 ? `<w:gridSpan w:val="${cs}"/>` : ''}${rs > 1 ? '<w:vMerge w:val="restart"/>' : ''}${bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${bg}"/>` : ''}</w:tcPr>${inner}</w:tc>`;
                for (let k = 0; k < cs; k++) { lf[col + k] = rs - 1; org[col + k] = cs; } col += cs;
            }
            xml += `<w:tr>${rx}</w:tr>`;
        });
        return xml + '</w:tbl><w:p/>';
    }
    async function prepImages(root) {
        const map = new Map(), list = Array.prototype.slice.call(root.querySelectorAll('img'));
        for (const img of list) {
            const src = img.getAttribute('src') || ''; if (!/^data:image\//i.test(src)) continue;
            try {
                let { mime, bytes } = dataUrlToU8(src), ext = mime === 'image/png' ? 'png' : (mime === 'image/jpeg' || mime === 'image/jpg') ? 'jpeg' : mime === 'image/gif' ? 'gif' : '';
                const im = new Image(); im.src = src; await (im.decode ? im.decode() : new Promise(r => { im.onload = r; im.onerror = r; }));
                const nw = im.naturalWidth || 200, nh = im.naturalHeight || 150;
                if (!ext) { const c = document.createElement('canvas'); c.width = nw; c.height = nh; c.getContext('2d').drawImage(im, 0, 0); bytes = dataUrlToU8(c.toDataURL('image/png')).bytes; ext = 'png'; }
                let w = nw, st = img.style, aw = parseFloat(img.getAttribute('width'));
                if (st.width && /px$/.test(st.width)) w = parseFloat(st.width); else if (st.width && /%$/.test(st.width)) w = 600 * parseFloat(st.width) / 100; else if (aw) w = aw;
                w = clamp(w, 8, 600); map.set(img, { bytes, ext, w, h: w * nh / nw });
            } catch (e) { }
        }
        return map;
    }
    const W_HEAD = `xmlns:w="${NS.w}" xmlns:r="${NS.r}" xmlns:wp="${NS.wp}" xmlns:a="${NS.a}" xmlns:pic="${NS.pic}"`;
    function stylesXml() {
        const H = [[40, '1F3864'], [32, '2F5496'], [28, '2F5496'], [24, '1F3864'], [22, '2F5496'], [22, '1F3864']];
        let h = ''; H.forEach((x, i) => { h += `<w:style w:type="paragraph" w:styleId="Heading${i + 1}"><w:name w:val="heading ${i + 1}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="${i ? 200 : 280}" w:after="80"/><w:outlineLvl w:val="${i}"/></w:pPr><w:rPr><w:b/>${i === 5 ? '<w:i/>' : ''}<w:color w:val="${x[1]}"/><w:sz w:val="${x[0]}"/><w:szCs w:val="${x[0]}"/></w:rPr></w:style>`; });
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${NS.w}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="39"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:left w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:right w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
${h}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="29"/><w:qFormat/><w:pPr><w:ind w:left="720" w:right="720"/></w:pPr><w:rPr><w:i/><w:color w:val="595959"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/><w:contextualSpacing/></w:pPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="CodeBlock"><w:name w:val="Code Block"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:after="120" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`;
    }
    function numberingXml(nums) {
        const bullets = ['•', 'o', '▪', '•', 'o', '▪', '•', 'o', '▪'], fmts = ['decimal', 'lowerLetter', 'lowerRoman'];
        let a0 = '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>', a1 = '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>';
        for (let i = 0; i < 9; i++) {
            const ind = `<w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr>`;
            a0 += `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${bullets[i]}"/><w:lvlJc w:val="left"/>${ind}<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:hint="default"/></w:rPr></w:lvl>`;
            a1 += `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmts[i % 3]}"/><w:lvlText w:val="%${i + 1}."/><w:lvlJc w:val="left"/>${ind}</w:lvl>`;
        }
        let n = '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';
        nums.forEach(id => { n += `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`; });
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="${NS.w}">${a0}</w:abstractNum>${a1}</w:abstractNum>${n}</w:numbering>`;
    }
    async function exportDocx(root, meta) {
        meta = meta || {};
        const imgs = await prepImages(root), ctx = buildCtx(imgs), body = bodyXml(root, ctx, {});
        const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W_HEAD}><w:body>${body || '<w:p/>'}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
        const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>${ctx.rels.join('')}</Relationships>`;
        const exts = new Set(ctx.media.map(m => m.name.split('.').pop()));
        const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...exts].map(e => `<Default Extension="${e}" ContentType="image/${e}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
        const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
        const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(meta.title || '')}</dc:title><dc:creator>${xe(meta.author || 'BerkeOS')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
        const files = [
            { name: '[Content_Types].xml', data: enc.encode(ct) },
            { name: '_rels/.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
            { name: 'docProps/core.xml', data: enc.encode(core) },
            { name: 'word/document.xml', data: enc.encode(doc) },
            { name: 'word/_rels/document.xml.rels', data: enc.encode(rels) },
            { name: 'word/styles.xml', data: enc.encode(stylesXml()) },
            { name: 'word/numbering.xml', data: enc.encode(numberingXml(ctx.nums)) },
            { name: 'word/settings.xml', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="${NS.w}"><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`) }
        ].concat(ctx.media.map(m => ({ name: m.name, data: m.data, store: true })));
        return zipBuild(files);
    }

    const kids = (el, ln) => Array.prototype.filter.call(el.children, c => c.localName === ln);
    const kid = (el, ln) => { if (!el) return null; for (const c of el.children) if (c.localName === ln) return c; return null; };
    const wv = (el) => el ? (el.getAttribute('w:val') !== null ? el.getAttribute('w:val') : el.getAttributeNS(NS.w, 'val')) : null;
    const wa = (el, n) => el ? (el.getAttribute('w:' + n) !== null ? el.getAttribute('w:' + n) : el.getAttributeNS(NS.w, n)) : null;
    const onOff = (el) => { if (!el) return false; const v = wv(el); return !(v === '0' || v === 'false' || v === 'off'); };
    const HL = { yellow: '#ffff00', green: '#00ff00', cyan: '#00ffff', magenta: '#ff00ff', blue: '#0000ff', red: '#ff0000', darkBlue: '#000080', darkCyan: '#008080', darkGreen: '#008000', darkMagenta: '#800080', darkRed: '#800000', darkYellow: '#808000', darkGray: '#808080', lightGray: '#c0c0c0', black: '#000000' };
    function parseXml(u8) { if (!u8) return null; const d = new DOMParser().parseFromString(dec.decode(u8), 'application/xml'); return d.getElementsByTagName('parsererror').length ? null : d; }
    function parseStyles(xml) {
        const out = {}; if (!xml) return out;
        Array.prototype.forEach.call(xml.getElementsByTagNameNS(NS.w, 'style'), s => {
            const id = wa(s, 'styleId'), pPr = kid(s, 'pPr'), rp = kid(s, 'rPr'), np = pPr && kid(pPr, 'numPr');
            out[id] = { id, type: wa(s, 'type'), name: (wv(kid(s, 'name')) || '').toLowerCase(), basedOn: wv(kid(s, 'basedOn')), rPr: rp, jc: pPr && wv(kid(pPr, 'jc')), outline: pPr && kid(pPr, 'outlineLvl') ? parseInt(wv(kid(pPr, 'outlineLvl')), 10) : null, numId: np && kid(np, 'numId') ? wv(kid(np, 'numId')) : null, ilvl: np && kid(np, 'ilvl') ? parseInt(wv(kid(np, 'ilvl')), 10) : null };
        });
        return out;
    }
    function parseNumbering(xml) {
        const abs = {}, nums = {}; if (!xml) return { fmt: () => 'bullet' };
        Array.prototype.forEach.call(xml.getElementsByTagNameNS(NS.w, 'abstractNum'), a => { const lv = {}; kids(a, 'lvl').forEach(l => { lv[wa(l, 'ilvl')] = wv(kid(l, 'numFmt')) || 'decimal'; }); abs[wa(a, 'abstractNumId')] = lv; });
        Array.prototype.forEach.call(xml.getElementsByTagNameNS(NS.w, 'num'), n => { nums[wa(n, 'numId')] = wv(kid(n, 'abstractNumId')); });
        return { fmt: (numId, lvl) => { const a = abs[nums[numId]]; return (a && a[String(lvl)]) || 'decimal'; } };
    }
    function styleChain(st, id) { const ch = []; let g = 0; while (id && st[id] && g++ < 12) { ch.push(st[id]); id = st[id].basedOn; } return ch; }
    function headingLevel(st, styleId, pPr) {
        for (const s of styleChain(st, styleId)) { const m = s.name.match(/^heading (\d)/) || (s.id || '').match(/^Heading(\d)/i); if (m) return +m[1]; if (s.name === 'title') return 1; if (s.name === 'subtitle') return 2; if (s.outline !== null && s.outline >= 0 && s.outline < 6) return s.outline + 1; }
        const ol = pPr && kid(pPr, 'outlineLvl'); if (ol) { const n = parseInt(wv(ol), 10); if (n >= 0 && n < 6) return n + 1; }
        return 0;
    }
    function runFmt(rp, st, rStyle) {
        const f = {};
        const apply = (r) => {
            if (!r) return;
            if (kid(r, 'b')) f.b = onOff(kid(r, 'b')); if (kid(r, 'i')) f.i = onOff(kid(r, 'i'));
            const u = kid(r, 'u'); if (u) f.u = wv(u) !== 'none'; if (kid(r, 'strike')) f.s = onOff(kid(r, 'strike'));
            const c = kid(r, 'color'); if (c && wv(c) && wv(c) !== 'auto') f.color = '#' + wv(c);
            const hl = kid(r, 'highlight'); if (hl && HL[wv(hl)]) f.hl = HL[wv(hl)];
            const sh = kid(r, 'shd'); if (sh && wa(sh, 'fill') && wa(sh, 'fill') !== 'auto') f.hl = '#' + wa(sh, 'fill');
            const sz = kid(r, 'sz'); if (sz && parseInt(wv(sz), 10) > 0) f.size = parseInt(wv(sz), 10) / 2;
            const rf = kid(r, 'rFonts'); if (rf) { const n = wa(rf, 'ascii') || wa(rf, 'hAnsi'); if (n) f.font = n; }
            const va = kid(r, 'vertAlign'); if (va) { f.sup = wv(va) === 'superscript'; f.sub = wv(va) === 'subscript'; }
        };
        if (rStyle) styleChain(st, rStyle).reverse().forEach(s => apply(s.rPr));
        apply(rp); return f;
    }
    function wrapRun(text, f, base) {
        let node = document.createTextNode(text);
        const wrap = (tag) => { const e = document.createElement(tag); e.appendChild(node); node = e; };
        if (f.b) wrap('b'); if (f.i) wrap('i'); if (f.u) wrap('u'); if (f.s) wrap('s'); if (f.sup) wrap('sup'); else if (f.sub) wrap('sub');
        const css = [];
        if (f.color) css.push('color:' + f.color); if (f.hl) css.push('background-color:' + f.hl);
        if (f.font && f.font !== base.font) css.push("font-family:'" + f.font.replace(/['"\\]/g, '') + "'");
        if (f.size && Math.abs(f.size - 11) > 0.01) css.push('font-size:' + (f.size * 4 / 3).toFixed(1) + 'px');
        if (css.length) { const sp = document.createElement('span'); sp.setAttribute('style', css.join(';')); sp.appendChild(node); node = sp; }
        return node;
    }
    async function docxToHtml(u8) {
        const z = await unzip(u8), docB = await z.get('word/document.xml');
        if (!docB) throw new Error('Geçersiz .docx');
        const xml = parseXml(docB); if (!xml) throw new Error('document.xml okunamadı');
        const relsXml = parseXml(await z.get('word/_rels/document.xml.rels')), rels = {}, media = {};
        if (relsXml) for (const r of Array.prototype.slice.call(relsXml.getElementsByTagName('Relationship'))) {
            const id = r.getAttribute('Id'), type = r.getAttribute('Type') || '', tgt = r.getAttribute('Target') || '';
            if (/\/hyperlink$/.test(type)) rels[id] = tgt;
            else if (/\/image$/.test(type)) {
                const path = tgt.replace(/^\//, '').startsWith('word/') ? tgt.replace(/^\//, '') : 'word/' + tgt.replace(/^\.\//, ''), bytes = await z.get(path);
                if (bytes) { const ext = (path.split('.').pop() || '').toLowerCase(), mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' }[ext]; if (mime && mime !== 'image/svg+xml') media[id] = u8ToDataUrl(bytes, mime); }
            }
        }
        const st = parseStyles(parseXml(await z.get('word/styles.xml'))), numb = parseNumbering(parseXml(await z.get('word/numbering.xml')));
        const body = xml.getElementsByTagNameNS(NS.w, 'body')[0]; if (!body) throw new Error('Gövde bulunamadı');
        const C = { st, numb, rels, media };
        const out = document.createElement('div'); convBlocks(body, out, C);
        return out.innerHTML;
    }
    function convBlocks(src, dst, C) {
        const saved = C.stack; C.stack = [];
        const walk = (node) => {
            for (const ch of node.children) {
                const ln = ch.localName;
                if (ln === 'p') convP(ch, dst, C);
                else if (ln === 'tbl') { C.stack = []; convTbl(ch, dst, C); }
                else if (ln === 'sdt') { const c = kid(ch, 'sdtContent'); if (c) walk(c); }
                else if (ln === 'AlternateContent' || ln === 'ins' || ln === 'customXml') walk(ch);
            }
        };
        walk(src); C.stack = saved;
    }
    function convRuns(node, holder, C, flags) {
        for (const ch of node.children) {
            const ln = ch.localName;
            if (ln === 'r') convRun(ch, holder, C, flags);
            else if (ln === 'hyperlink') {
                const rid = ch.getAttributeNS(NS.r, 'id') || ch.getAttribute('r:id'), anchor = wa(ch, 'anchor'), href = rid ? C.rels[rid] : (anchor ? '#' + anchor : '');
                if (href && /^(https?:|mailto:|#)/i.test(href)) { const a = document.createElement('a'); a.setAttribute('href', href); if (!href.startsWith('#')) a.setAttribute('target', '_blank'); convRuns(ch, a, C, flags); holder.appendChild(a); } else convRuns(ch, holder, C, flags);
            }
            else if (ln === 'ins' || ln === 'smartTag' || ln === 'fldSimple' || ln === 'customXml') convRuns(ch, holder, C, flags);
            else if (ln === 'sdt') { const c = kid(ch, 'sdtContent'); if (c) convRuns(c, holder, C, flags); }
            else if (ln === 'AlternateContent') { const c = kid(ch, 'Choice') || kid(ch, 'Fallback'); if (c) convRuns(c, holder, C, flags); }
        }
    }
    function convRun(r, holder, C, flags) {
        const rp = kid(r, 'rPr'), rs = rp && wv(kid(rp, 'rStyle')), f = runFmt(rp, C.st, rs), base = { font: null };
        let text = '';
        const flush = () => { if (text) { holder.appendChild(wrapRun(text, f, base)); text = ''; } };
        const walk = (el) => {
            for (const c of el.children) {
                const ln = c.localName;
                if (ln === 't') text += c.textContent; else if (ln === 'tab') text += '\u00a0\u00a0\u00a0\u00a0'; else if (ln === 'noBreakHyphen') text += '-'; else if (ln === 'softHyphen') { }
                else if (ln === 'br' || ln === 'cr') { if (wa(c, 'type') === 'page') { flush(); flags.pageBreak = true; } else { flush(); holder.appendChild(document.createElement('br')); } }
                else if (ln === 'drawing' || ln === 'pict') { flush(); convDrawing(c, holder, C); }
                else if (ln === 'AlternateContent') { const x = kid(c, 'Choice') || kid(c, 'Fallback'); if (x) walk(x); }
                else if (ln === 'Choice' || ln === 'Fallback') walk(c);
            }
        };
        walk(r); flush();
    }
    function convDrawing(d, holder, C) {
        const blip = d.getElementsByTagNameNS(NS.a, 'blip')[0]; if (!blip) return;
        const rid = blip.getAttributeNS(NS.r, 'embed') || blip.getAttribute('r:embed'), src = rid && C.media[rid]; if (!src) return;
        const img = document.createElement('img'); img.setAttribute('src', src);
        const ext = d.getElementsByTagNameNS(NS.wp, 'extent')[0];
        if (ext) { const cx = parseInt(ext.getAttribute('cx'), 10), cy = parseInt(ext.getAttribute('cy'), 10); if (cx > 0 && cy > 0) { const w = Math.round(cx / 9525); img.setAttribute('style', `width:${w}px;max-width:100%;height:auto`); } }
        const dp = d.getElementsByTagNameNS(NS.wp, 'docPr')[0]; if (dp && dp.getAttribute('descr')) img.setAttribute('alt', dp.getAttribute('descr'));
        holder.appendChild(img);
    }
    function convP(p, dst, C) {
        const pPr = kid(p, 'pPr'), styleId = pPr && wv(kid(pPr, 'pStyle')), chain = styleChain(C.st, styleId);
        let level = headingLevel(C.st, styleId, pPr), quote = chain.some(s => s.name === 'quote' || s.name === 'intense quote');
        let numId = null, ilvl = 0;
        const np = pPr && kid(pPr, 'numPr');
        if (np) { if (kid(np, 'numId')) numId = wv(kid(np, 'numId')); if (kid(np, 'ilvl')) ilvl = parseInt(wv(kid(np, 'ilvl')), 10) || 0; }
        if (numId === null) for (const s of chain) if (s.numId !== null) { numId = s.numId; if (np === null || !kid(np, 'ilvl')) ilvl = s.ilvl || 0; break; }
        const jc = (pPr && wv(kid(pPr, 'jc'))) || (chain.find(s => s.jc) || {}).jc;
        const holder = document.createElement('div'), flags = {};
        const pb = pPr && kid(pPr, 'pageBreakBefore'); if (pb && onOff(pb)) { C.stack = []; dst.appendChild(pbEl()); }
        const fakeBase = level ? null : chain.slice().reverse().map(s => s.rPr).filter(Boolean);
        convRuns(p, holder, C, flags);
        if (fakeBase && fakeBase.length && !level) { const f = {}; fakeBase.forEach(r => Object.assign(f, runFmt(r, C.st, null))); if (f.b || f.i || f.color) { const w = document.createElement('span'); const css = []; if (f.b) css.push('font-weight:700'); if (f.i) css.push('font-style:italic'); if (f.color) css.push('color:' + f.color); w.setAttribute('style', css.join(';')); while (holder.firstChild) w.appendChild(holder.firstChild); if (w.firstChild) holder.appendChild(w); } }
        const pb2 = pPr && kid(pPr, 'pBdr'); if (pb2 && kid(pb2, 'bottom') && !holder.textContent.trim() && !holder.querySelector('img')) { C.stack = []; dst.appendChild(document.createElement('hr')); if (flags.pageBreak) dst.appendChild(pbEl()); return; }
        const align = { center: 'center', right: 'right', both: 'justify', left: 'left', start: 'left', end: 'right' }[jc];
        const isEmpty = !holder.textContent.trim() && !holder.querySelector('img');
        if (level) {
            C.stack = []; const h = document.createElement('h' + Math.min(6, level)); while (holder.firstChild) h.appendChild(holder.firstChild); if (align) h.style.textAlign = align; if (!h.textContent.trim() && !h.querySelector('img')) h.innerHTML = '<br>'; dst.appendChild(h);
        } else if (numId !== null && numId !== '0' && !isEmpty) {
            const type = C.numb.fmt(numId, ilvl) === 'bullet' ? 'ul' : 'ol', stack = C.stack;
            while (stack.length > ilvl + 1) stack.pop();
            if (stack.length === ilvl + 1 && (stack[ilvl].type !== type || stack[ilvl].numId !== numId)) stack.pop();
            while (stack.length < ilvl + 1) {
                const el = document.createElement(type);
                if (!stack.length) dst.appendChild(el); else { const top = stack[stack.length - 1].el; let li = top.lastElementChild; if (!li) { li = document.createElement('li'); top.appendChild(li); } li.appendChild(el); }
                stack.push({ el, type, numId });
            }
            const li = document.createElement('li'); while (holder.firstChild) li.appendChild(holder.firstChild); if (align) li.style.textAlign = align; stack[stack.length - 1].el.appendChild(li);
        } else {
            C.stack = []; const el = document.createElement(quote ? 'blockquote' : 'p');
            while (holder.firstChild) el.appendChild(holder.firstChild); if (align) el.style.textAlign = align; if (isEmpty) el.innerHTML = '<br>'; dst.appendChild(el);
        }
        if (flags.pageBreak) { C.stack = []; dst.appendChild(pbEl()); }
    }
    function pbEl() { const d = document.createElement('div'); d.className = 'pagebreak'; d.setAttribute('contenteditable', 'false'); return d; }
    function convTbl(tbl, dst, C) {
        const t = document.createElement('table'); t.setAttribute('style', 'border-collapse:collapse;width:100%');
        const origin = {}; let hdrRows = true;
        kids(tbl, 'tr').forEach((tr, ri) => {
            const row = document.createElement('tr'), trPr = kid(tr, 'trPr'), isHdr = !!(trPr && kid(trPr, 'tblHeader')); let col = 0;
            if (!isHdr) hdrRows = false;
            for (const tc of kids(tr, 'tc')) {
                const tcPr = kid(tc, 'tcPr'), gs = tcPr && kid(tcPr, 'gridSpan') ? parseInt(wv(kid(tcPr, 'gridSpan')), 10) || 1 : 1, vm = tcPr && kid(tcPr, 'vMerge');
                if (vm && wv(vm) !== 'restart') { const o = origin[col]; if (o) o.setAttribute('rowspan', (parseInt(o.getAttribute('rowspan'), 10) || 1) + 1); col += gs; continue; }
                const cell = document.createElement(isHdr ? 'th' : 'td'); const css = ['border:1px solid #bbb', 'padding:6px 8px', 'vertical-align:top'];
                const sh = tcPr && kid(tcPr, 'shd'); if (sh && wa(sh, 'fill') && wa(sh, 'fill') !== 'auto') css.push('background-color:#' + wa(sh, 'fill'));
                cell.setAttribute('style', css.join(';')); if (gs > 1) cell.setAttribute('colspan', gs);
                convBlocks(tc, cell, C); if (!cell.childNodes.length) cell.innerHTML = '<br>';
                row.appendChild(cell); for (let k = 0; k < gs; k++) origin[col + k] = cell; col += gs;
            }
            t.appendChild(row);
        });
        dst.appendChild(t); const sp = document.createElement('p'); sp.innerHTML = '<br>'; dst.appendChild(sp);
    }

    class Ref { constructor(id) { this.id = id; } }
    class PStr { constructor(v) { this.v = v; } }
    class Op { constructor(v) { this.v = v; } }
    class PdfParser {
        constructor(s, p) { this.s = s; this.p = p || 0; }
        ws() { const s = this.s; for (; ;) { const c = s.charCodeAt(this.p); if (c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32) this.p++; else if (c === 37) { while (this.p < s.length && s.charCodeAt(this.p) !== 10 && s.charCodeAt(this.p) !== 13) this.p++; } else break; } }
        read() {
            this.ws(); const s = this.s, c = s[this.p]; if (c === undefined) return undefined;
            if (c === '/') { let q = ++this.p; while (q < s.length && !/[\0\t\n\f\r ()<>\[\]{}\/%]/.test(s[q])) q++; const n = s.slice(this.p, q).replace(/#([0-9a-fA-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))); this.p = q; return '/' + n; }
            if (c === '[') { this.p++; const a = []; for (; ;) { this.ws(); if (s[this.p] === ']') { this.p++; break; } if (this.p >= s.length) break; const v = this.read(); if (v === undefined) break; a.push(v); } return a; }
            if (c === '<' && s[this.p + 1] === '<') { this.p += 2; const d = {}; for (; ;) { this.ws(); if (s[this.p] === '>' && s[this.p + 1] === '>') { this.p += 2; break; } if (this.p >= s.length) break; const k = this.read(); if (typeof k !== 'string' || k[0] !== '/') { if (k === undefined) break; continue; } d[k] = this.read(); } return d; }
            if (c === '<') { const e = s.indexOf('>', this.p); const h = s.slice(this.p + 1, e).replace(/[^0-9a-fA-F]/g, ''); this.p = e + 1; let r = ''; for (let i = 0; i < h.length; i += 2) r += String.fromCharCode(parseInt(h.substr(i, 2).padEnd(2, '0'), 16)); return new PStr(r); }
            if (c === '(') {
                let depth = 1, r = ''; this.p++;
                while (this.p < s.length && depth) {
                    const ch = s[this.p++];
                    if (ch === '\\') { const n = s[this.p++]; if (n === 'n') r += '\n'; else if (n === 'r') r += '\r'; else if (n === 't') r += '\t'; else if (n === 'b') r += '\b'; else if (n === 'f') r += '\f'; else if (/[0-7]/.test(n)) { let o = n; for (let k = 0; k < 2 && /[0-7]/.test(s[this.p]); k++) o += s[this.p++]; r += String.fromCharCode(parseInt(o, 8) & 255); } else if (n === '\r') { if (s[this.p] === '\n') this.p++; } else if (n !== '\n') r += n; }
                    else if (ch === '(') { depth++; r += ch; } else if (ch === ')') { depth--; if (depth) r += ch; } else r += ch;
                }
                return new PStr(r);
            }
            const m = /^[+-]?(\d+\.?\d*|\.\d+)/.exec(s.substr(this.p, 24));
            if (m) {
                const n = parseFloat(m[0]);
                if (/^\d+$/.test(m[0])) { const rm = /^(\d+)\s+(\d+)\s+R(?![A-Za-z0-9])/.exec(s.substr(this.p, 40)); if (rm) { this.p += rm[0].length; return new Ref(+rm[1]); } }
                this.p += m[0].length; return n;
            }
            let q = this.p; while (q < s.length && !/[\0\t\n\f\r ()<>\[\]{}\/%]/.test(s[q])) q++;
            if (q === this.p) { this.p++; return new Op(c); }
            const w = s.slice(this.p, q); this.p = q;
            return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : new Op(w);
        }
    }
    function ascii85(u8) {
        const s = latin1(u8).replace(/\s+/g, '').replace(/^<~/, ''), end = s.indexOf('~>'), t = end >= 0 ? s.slice(0, end) : s, out = []; let grp = [];
        for (const ch of t) { if (ch === 'z' && !grp.length) { out.push(0, 0, 0, 0); continue; } grp.push(ch.charCodeAt(0) - 33); if (grp.length === 5) { let v = 0; grp.forEach(x => v = v * 85 + x); out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); grp = []; } }
        if (grp.length > 1) { const n = grp.length; while (grp.length < 5) grp.push(84); let v = 0; grp.forEach(x => v = v * 85 + x); const b = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; for (let i = 0; i < n - 1; i++) out.push(b[i]); }
        return new Uint8Array(out);
    }
    function pngPredict(data, columns, colors, bpc) {
        const bpp = Math.max(1, (colors * bpc) >> 3), rowLen = (columns * colors * bpc + 7) >> 3, rows = Math.floor(data.length / (rowLen + 1)), out = new Uint8Array(rows * rowLen);
        for (let r = 0; r < rows; r++) {
            const ft = data[r * (rowLen + 1)], src = r * (rowLen + 1) + 1, dst = r * rowLen, prev = dst - rowLen;
            for (let i = 0; i < rowLen; i++) {
                const x = data[src + i], a = i >= bpp ? out[dst + i - bpp] : 0, b = r ? out[prev + i] : 0, c = (r && i >= bpp) ? out[prev + i - bpp] : 0; let v;
                if (ft === 0) v = x; else if (ft === 1) v = x + a; else if (ft === 2) v = x + b; else if (ft === 3) v = x + ((a + b) >> 1);
                else { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
                out[dst + i] = v & 255;
            }
        }
        return out;
    }
    const CP1252 = { 0x80: 0x20AC, 0x82: 0x201A, 0x83: 0x0192, 0x84: 0x201E, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02C6, 0x89: 0x2030, 0x8A: 0x0160, 0x8B: 0x2039, 0x8C: 0x0152, 0x8E: 0x017D, 0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201C, 0x94: 0x201D, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x02DC, 0x99: 0x2122, 0x9A: 0x0161, 0x9B: 0x203A, 0x9C: 0x0153, 0x9E: 0x017E, 0x9F: 0x0178 };
    const GLYPH = { space: ' ', period: '.', comma: ',', hyphen: '-', minus: '-', endash: '–', emdash: '—', colon: ':', semicolon: ';', exclam: '!', question: '?', quotesingle: "'", quotedbl: '"', parenleft: '(', parenright: ')', slash: '/', underscore: '_', plus: '+', equal: '=', percent: '%', ampersand: '&', asterisk: '*', at: '@', numbersign: '#', bullet: '•', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', Gbreve: 'Ğ', gbreve: 'ğ', Scedilla: 'Ş', scedilla: 'ş', Idotaccent: 'İ', dotlessi: 'ı', Ccedilla: 'Ç', ccedilla: 'ç', Odieresis: 'Ö', odieresis: 'ö', Udieresis: 'Ü', udieresis: 'ü', quoteright: '’', quoteleft: '‘', quotedblleft: '“', quotedblright: '”', fi: 'fi', fl: 'fl' };
    const glyphChar = (n) => { n = n.replace(/^\//, ''); if (GLYPH[n] !== undefined) return GLYPH[n]; if (n.length === 1) return n; let m = /^uni([0-9A-Fa-f]{4})$/.exec(n); if (m) return String.fromCharCode(parseInt(m[1], 16)); m = /^u([0-9A-Fa-f]{4,6})$/.exec(n); if (m) return String.fromCodePoint(parseInt(m[1], 16)); return ''; };
    const hexU = (h) => { let r = ''; if (h.length <= 2) return String.fromCharCode(parseInt(h || '0', 16)); for (let i = 0; i + 4 <= h.length; i += 4) r += String.fromCharCode(parseInt(h.substr(i, 4), 16)); return r; };
    function parseCMap(text) {
        const map = {}; let bytes = 1;
        const cs = /begincodespacerange([\s\S]*?)endcodespacerange/.exec(text); if (cs) { const h = /<([0-9a-fA-F]+)>/.exec(cs[1]); if (h) bytes = Math.max(1, Math.ceil(h[1].length / 2)); }
        let m, re = /beginbfchar([\s\S]*?)endbfchar/g;
        while ((m = re.exec(text))) { const r = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g; let x; while ((x = r.exec(m[1]))) map[parseInt(x[1], 16)] = hexU(x[2]); }
        re = /beginbfrange([\s\S]*?)endbfrange/g;
        while ((m = re.exec(text))) {
            const r = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g; let x;
            while ((x = r.exec(m[1]))) {
                const lo = parseInt(x[1], 16), hi = parseInt(x[2], 16);
                if (x[3][0] === '[') { const arr = x[3].match(/<([0-9a-fA-F]*)>/g) || []; arr.forEach((d, i) => { if (lo + i <= hi) map[lo + i] = hexU(d.slice(1, -1)); }); }
                else { const base = hexU(x[3].slice(1, -1)); for (let c = lo; c <= hi && c - lo < 65536; c++) map[c] = base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + (c - lo)); }
            }
        }
        return { map, bytes };
    }
    async function pdfToHtml(u8, opts) {
        opts = opts || {};
        if (u8.length > 60 * 1024 * 1024) throw new Error('PDF çok büyük');
        const s = latin1(u8);
        if (/\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(s)) throw new Error('Şifreli PDF desteklenmiyor');
        const objs = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
        while ((m = re.exec(s))) {
            const id = +m[1], P = new PdfParser(s, re.lastIndex); let v; try { v = P.read(); } catch (e) { continue; }
            P.ws(); let stream = null;
            if (s.startsWith('stream', P.p)) {
                let st = P.p + 6; if (s[st] === '\r') st++; if (s[st] === '\n') st++;
                let len = v && typeof v === 'object' ? v['/Length'] : null, end = -1;
                if (typeof len === 'number' && /^\s*endstream/.test(s.substr(st + len, 12))) end = st + len;
                if (end < 0) { end = s.indexOf('endstream', st); if (end < 0) end = s.length; if (s[end - 1] === '\n') end--; if (s[end - 1] === '\r') end--; }
                stream = u8.subarray(st, end); re.lastIndex = end;
            }
            objs.set(id, { v, stream, expanded: false });
        }
        const get = (v) => { let g = 0; while (v instanceof Ref && g++ < 20) { const o = objs.get(v.id); v = o ? o.v : undefined; } return v; };
        const decodeStream = async (o) => {
            if (!o || !o.stream) return null; if (o.dec) return o.dec;
            const d = o.v || {}; let data = o.stream, f = get(d['/Filter']), pr = get(d['/DecodeParms'] || d['/DP']);
            const fl = Array.isArray(f) ? f.map(get) : (f ? [f] : []), prs = Array.isArray(pr) ? pr.map(get) : [pr];
            try {
                for (let i = 0; i < fl.length; i++) {
                    const n = fl[i];
                    if (n === '/FlateDecode' || n === '/Fl') {
                        data = await inflateZlib(data); const p = prs[i] && typeof prs[i] === 'object' ? prs[i] : null;
                        if (p && get(p['/Predictor']) >= 10) data = pngPredict(data, get(p['/Columns']) || 1, get(p['/Colors']) || 1, get(p['/BitsPerComponent']) || 8);
                    } else if (n === '/ASCII85Decode' || n === '/A85') data = ascii85(data);
                    else if (n === '/ASCIIHexDecode' || n === '/AHx') data = strToU8Latin1(latin1(data).replace(/[^0-9a-fA-F]/g, '').replace(/(..)/g, (x) => String.fromCharCode(parseInt(x, 16))));
                    else return null;
                }
            } catch (e) { return null; }
            o.dec = data; return data;
        };
        for (const [id, o] of Array.from(objs.entries())) {
            if (o.v && typeof o.v === 'object' && o.v['/Type'] === '/ObjStm') {
                const data = await decodeStream(o); if (!data) continue; const t = latin1(data), N = get(o.v['/N']), first = get(o.v['/First']), hp = new PdfParser(t, 0), pairs = [];
                for (let i = 0; i < N; i++) { const a = hp.read(), b = hp.read(); pairs.push([a, b]); }
                for (const [oid, off] of pairs) { if (!objs.has(oid)) { try { objs.set(oid, { v: new PdfParser(t, first + off).read(), stream: null }); } catch (e) { } } }
            }
        }
        let cat = null; objs.forEach(o => { if (o.v && typeof o.v === 'object' && o.v['/Type'] === '/Catalog') cat = o.v; });
        const pages = []; const seen = new Set();
        const collect = (node, inh) => { const d = get(node); if (!d || typeof d !== 'object' || seen.has(d)) return; seen.add(d); const res = d['/Resources'] !== undefined ? d['/Resources'] : inh; const kidsA = get(d['/Kids']); if (Array.isArray(kidsA)) kidsA.forEach(k => collect(k, res)); else pages.push({ d, res }); };
        if (cat) collect(cat['/Pages'], null); else objs.forEach(o => { if (o.v && typeof o.v === 'object' && o.v['/Type'] === '/Page') pages.push({ d: o.v, res: o.v['/Resources'] }); });
        if (!pages.length) throw new Error('PDF sayfaları bulunamadı');
        const fontCache = new Map();
        const loadFont = async (ref) => {
            const key = ref instanceof Ref ? ref.id : ref; if (fontCache.has(key)) return fontCache.get(key);
            const fd = get(ref) || {}, F = { bytes: 1, map: null, enc: null, widths: null, first: 0, dw: 500, w2: null, name: String(get(fd['/BaseFont']) || '') };
            const tu = fd['/ToUnicode'] instanceof Ref ? objs.get(fd['/ToUnicode'].id) : null;
            if (tu) { const data = await decodeStream(tu); if (data) { const c = parseCMap(latin1(data)); F.map = c.map; F.bytes = c.bytes; } }
            if (get(fd['/Subtype']) === '/Type0') {
                F.bytes = 2; const desc = get(fd['/DescendantFonts']), df = get(Array.isArray(desc) ? desc[0] : desc) || {};
                F.dw = get(df['/DW']) || 1000; F.w2 = {}; const W = get(df['/W']);
                if (Array.isArray(W)) { for (let i = 0; i < W.length;) { const c = get(W[i]), nx = get(W[i + 1]); if (Array.isArray(nx)) { nx.forEach((w, k) => { F.w2[c + k] = get(w); }); i += 2; } else { for (let k = c; k <= nx && k - c < 70000; k++) F.w2[k] = get(W[i + 2]); i += 3; } } }
            } else {
                F.first = get(fd['/FirstChar']) || 0; const w = get(fd['/Widths']); if (Array.isArray(w)) F.widths = w.map(get);
                const e = get(fd['/Encoding']); F.enc = {};
                if (e && typeof e === 'object' && !(e instanceof PStr)) { const diff = get(e['/Differences']); if (Array.isArray(diff)) { let code = 0; diff.forEach(x => { x = get(x); if (typeof x === 'number') code = x; else if (typeof x === 'string') { F.enc[code++] = glyphChar(x); } }); } }
            }
            fontCache.set(key, F); return F;
        };
        const decodeStr = (F, str) => {
            let out = '';
            if (F.bytes === 2) { for (let i = 0; i + 1 < str.length; i += 2) { const c = (str.charCodeAt(i) << 8) | str.charCodeAt(i + 1); out += F.map && F.map[c] !== undefined ? F.map[c] : ''; } return out; }
            for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); out += F.map && F.map[c] !== undefined ? F.map[c] : (F.enc && F.enc[c] !== undefined ? F.enc[c] : String.fromCharCode(CP1252[c] || c)); }
            return out;
        };
        const widthOf = (F, str, size) => {
            let w = 0;
            if (F.bytes === 2) { for (let i = 0; i + 1 < str.length; i += 2) { const c = (str.charCodeAt(i) << 8) | str.charCodeAt(i + 1); w += (F.w2 && F.w2[c] !== undefined ? F.w2[c] : F.dw); } return w / 1000 * size; }
            for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i), x = F.widths ? F.widths[c - F.first] : undefined; w += (typeof x === 'number' ? x : 500); } return w / 1000 * size;
        };
        const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
        const pageChunks = [];
        for (const pg of pages) {
            const res = get(pg.res) || {}, fonts = get(res['/Font']) || {}, F = {};
            for (const k of Object.keys(fonts)) F[k] = await loadFont(fonts[k]);
            let cs = get(pg.d['/Contents']); const parts = [];
            const list = Array.isArray(cs) ? cs : (cs !== undefined ? [pg.d['/Contents']] : []);
            for (const c of list) { const o = c instanceof Ref ? objs.get(c.id) : null; const d = o && await decodeStream(o); if (d) parts.push(latin1(d)); }
            const P = new PdfParser(parts.join('\n'), 0), chunks = [], args = [];
            let ctm = [1, 0, 0, 1, 0, 0], stack = [], tm = [1, 0, 0, 1, 0, 0], tlm = [1, 0, 0, 1, 0, 0], font = null, size = 12, lead = 0, tc = 0, tw = 0, th = 1;
            const show = (str) => {
                if (!font) return; const txt = decodeStr(font, str), trm = mul(tm, ctm), eff = Math.abs(size * Math.hypot(trm[2], trm[3]) || size);
                const adv = widthOf(font, str, size) + (tc + 0) * str.length;
                if (txt) chunks.push({ x: trm[4], y: trm[5], size: eff || size, text: txt, w: Math.abs(adv * Math.hypot(tm[0], tm[1]) * Math.hypot(ctm[0], ctm[1])), name: font.name });
                tm = mul([1, 0, 0, 1, adv * th, 0], tm);
            };
            for (; ;) {
                let t; try { t = P.read(); } catch (e) { break; } if (t === undefined) break;
                if (!(t instanceof Op)) { args.push(t); if (args.length > 60) args.shift(); continue; }
                const op = t.v;
                switch (op) {
                    case 'q': stack.push(ctm.slice()); break; case 'Q': if (stack.length) ctm = stack.pop(); break;
                    case 'cm': if (args.length >= 6) ctm = mul(args.slice(-6), ctm); break;
                    case 'BT': tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
                    case 'Tf': font = F[args[args.length - 2]] || null; size = args[args.length - 1] || 12; break;
                    case 'TL': lead = args[args.length - 1] || 0; break; case 'Tc': tc = args[args.length - 1] || 0; break; case 'Tw': tw = args[args.length - 1] || 0; break;
                    case 'Tz': th = (args[args.length - 1] || 100) / 100; break;
                    case 'Td': case 'TD': { const tx = args[args.length - 2] || 0, ty = args[args.length - 1] || 0; if (op === 'TD') lead = -ty; tlm = mul([1, 0, 0, 1, tx, ty], tlm); tm = tlm.slice(); break; }
                    case 'Tm': if (args.length >= 6) { tm = args.slice(-6); tlm = tm.slice(); } break;
                    case 'T*': tlm = mul([1, 0, 0, 1, 0, -lead], tlm); tm = tlm.slice(); break;
                    case 'Tj': { const a = args[args.length - 1]; if (a instanceof PStr) show(a.v); break; }
                    case "'": { tlm = mul([1, 0, 0, 1, 0, -lead], tlm); tm = tlm.slice(); const a = args[args.length - 1]; if (a instanceof PStr) show(a.v); break; }
                    case '"': { tlm = mul([1, 0, 0, 1, 0, -lead], tlm); tm = tlm.slice(); const a = args[args.length - 1]; if (a instanceof PStr) show(a.v); break; }
                    case 'TJ': { const a = args[args.length - 1]; if (Array.isArray(a)) a.forEach(x => { if (x instanceof PStr) show(x.v); else if (typeof x === 'number') { if (x < -180 && chunks.length) chunks.push({ x: mul(tm, ctm)[4], y: mul(tm, ctm)[5], size, text: ' ', w: 0, space: true }); tm = mul([1, 0, 0, 1, -x / 1000 * size * th, 0], tm); } }); break; }
                    case 'BI': { const e = P.s.indexOf('\nEI', P.p); P.p = e < 0 ? P.s.length : e + 3; break; }
                }
                args.length = 0;
            }
            pageChunks.push(chunks);
        }
        return buildPdfHtml(pageChunks);
    }
    function buildPdfHtml(pageChunks) {
        const out = document.createElement('div'); let any = false;
        const hist = {}; pageChunks.forEach(ch => ch.forEach(c => { if (!c.space) { const k = Math.round(c.size * 2) / 2; hist[k] = (hist[k] || 0) + c.text.length; } }));
        let body = 12, best = 0; Object.keys(hist).forEach(k => { if (hist[k] > best) { best = hist[k]; body = +k; } });
        const extent = (L) => { let a = 1e9, b = -1e9; L.chunks.forEach(c => { if (!c.space) { a = Math.min(a, c.x); b = Math.max(b, c.x + c.w); } }); return [a, b]; };
        const MARK = /^([•●▪■◦·\u2022\-–—*])\s+(.*)$/, NUM = /^(\d{1,3}[.)]|[a-z][.)])\s+(.*)$/;
        pageChunks.forEach((chunks, pi) => {
            const real = chunks.filter(c => !c.space); if (!real.length) return; any = true;
            if (pi > 0 && out.lastChild) { const pb = document.createElement('div'); pb.className = 'pagebreak'; pb.setAttribute('contenteditable', 'false'); out.appendChild(pb); }
            const sorted = chunks.map((c, i) => Object.assign({ i }, c)).sort((a, b) => (Math.abs(b.y - a.y) > Math.min(a.size, b.size) * 0.45) ? b.y - a.y : a.x - b.x);
            let lines = [];
            sorted.forEach(c => { let L = lines[lines.length - 1]; if (!L || Math.abs(L.y - c.y) > Math.min(L.size, c.size) * 0.45) { L = { y: c.y, size: c.size, chunks: [] }; lines.push(L); } L.chunks.push(c); L.size = Math.max(L.size, c.size); });
            lines.forEach((L, i) => {
                const n = L.chunks.reduce((a, c) => a + (c.space ? 0 : c.text.length), 0); if (!n || n > 3) return;
                for (const T of [lines[i - 1], lines[i + 1]]) {
                    if (!T || T.dead) continue; const e = extent(T), x = L.chunks[0].x;
                    if (L.size < T.size * 0.85 && Math.abs(T.y - L.y) <= T.size * 0.9 && x >= e[0] - 2 && x <= e[1] + 2) { T.chunks = T.chunks.concat(L.chunks); L.dead = true; L.chunks = []; return; }
                }
            });
            lines = lines.filter(l => !l.dead);
            lines.forEach(L => {
                L.chunks.sort((a, b) => a.x - b.x); let t = '', prev = null, bold = 0, tot = 0; const sz = {};
                L.chunks.forEach(c => {
                    if (c.space) { if (t && !/\s$/.test(t)) t += ' '; return; }
                    if (prev) { const gap = c.x - (prev.x + prev.w); if (gap > c.size * 0.22 && !/\s$/.test(t) && !/^\s/.test(c.text)) t += ' '; }
                    t += c.text; prev = c; tot += c.text.length; sz[Math.round(c.size * 2) / 2] = (sz[Math.round(c.size * 2) / 2] || 0) + c.text.length;
                    if (/bold|black|heavy/i.test(c.name || '')) bold += c.text.length;
                });
                L.text = t.replace(/\s+/g, ' ').trim(); L.bold = tot && bold / tot > 0.6;
                let bs = 0; Object.keys(sz).forEach(k => { if (sz[k] > bs) { bs = sz[k]; L.dom = +k; } });
                const e = extent(L); L.x0 = e[0]; L.w = e[1] - e[0];
            });
            const ls = lines.filter(l => l.text); if (!ls.length) return;
            const gaps = []; for (let i = 1; i < ls.length; i++) { const g = ls[i - 1].y - ls[i].y; if (g > 0 && Math.abs(ls[i].dom - ls[i - 1].dom) < 0.5) gaps.push(g); }
            gaps.sort((a, b) => a - b); const lead = gaps.length ? gaps[Math.floor(gaps.length * 0.4)] : body * 1.3, maxW = Math.max.apply(null, ls.map(l => l.w)), left = Math.min.apply(null, ls.map(l => l.x0));
            const shortInd = ls.map(l => (l.x0 - left) > body * 1.4 && l.w < maxW * 0.6 && !(l.dom >= body * 1.2));
            let cur = null, list = null;
            ls.forEach((l, i) => {
                const prev = ls[i - 1], gap = prev ? prev.y - l.y : 0, ratio = l.dom / body, full = prev && prev.w >= maxW * 0.8;
                if (ratio >= 1.2 && l.text.length < 140) {
                    cur = null; list = null; const h = document.createElement('h' + (ratio >= 1.8 ? 1 : ratio >= 1.4 ? 2 : 3)); h.textContent = l.text; out.appendChild(h); return;
                }
                let bm = MARK.exec(l.text), nm = !bm && NUM.exec(l.text);
                if (!bm && !nm && cur && cur.tagName === 'LI' && /^o\s+\S/.test(l.text)) bm = [l.text, 'o', l.text.replace(/^o\s+/, '')];
                const indentItem = !bm && !nm && shortInd[i] && (shortInd[i - 1] || shortInd[i + 1]);
                if (bm || nm || indentItem) {
                    cur = null; const type = nm ? 'ol' : 'ul'; if (!list || list.tagName.toLowerCase() !== type) { list = document.createElement(type); out.appendChild(list); }
                    const li = document.createElement('li'); li.textContent = bm ? bm[2] : nm ? nm[2] : l.text; list.appendChild(li); cur = li; return;
                }
                const contLi = cur && cur.tagName === 'LI' && full && gap <= lead * 1.3;
                if (contLi) { cur.textContent += ' ' + l.text; return; }
                const newPara = !cur || cur.tagName === 'LI' || gap > lead * 1.45 || (prev && prev.w < maxW * 0.6 && /[.!?:;]$/.test(prev.text) && l.x0 - left < body);
                if (newPara) {
                    list = null; cur = document.createElement('p');
                    if (l.bold && l.text.length < 120) { const b = document.createElement('b'); b.textContent = l.text; cur.appendChild(b); } else cur.textContent = l.text;
                    out.appendChild(cur);
                } else if (/[a-zA-Zçğıöşü]{3}[-‐]$/.test(cur.textContent) && /^[a-zçğıöşü]/.test(l.text)) cur.textContent = cur.textContent.slice(0, -1) + l.text;
                else cur.textContent += ' ' + l.text;
            });
        });
        if (!any) return '';
        return out.innerHTML;
    }

    window.DocIO = { zipBuild, unzip, crc32, exportDocx, docxToHtml, pdfToHtml, dataUrlToU8, u8ToDataUrl, b64ToU8, u8ToB64 };
})();
