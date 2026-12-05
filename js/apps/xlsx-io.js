(function () {
    'use strict';
    const enc = new TextEncoder(), dec = new TextDecoder('utf-8');
    const xe = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const colL = (i) => String.fromCharCode(65 + i);
    const DEF_CW = 92, DEF_RH = 22;
    const NF = { d0: '#,##0', d1: '#,##0.0', d2: '#,##0.00', d3: '#,##0.000', pct: '0.0%', p0: '0%', p2: '0.00%', cur: '#,##0.00\\ [$₺-41F]', usd: '[$$-409]#,##0.00', eur: '[$€-407]\\ #,##0.00', date: 'yyyy\\-mm\\-dd', date2: 'dd\\.mm\\.yyyy', time: 'hh:mm:ss', dt: 'yyyy\\-mm\\-dd\\ hh:mm', sci: '0.00E+00', txt: '@' };
    const BUILTIN_ID = { '#,##0': 3, '#,##0.00': 4, '0%': 9, '0.00%': 10, '0.00E+00': 11, '@': 49, '0': 1, '0.00': 2 };
    const BUILTIN_NF = { 1: 'd0', 2: 'd2', 3: 'd0', 4: 'd2', 9: 'p0', 10: 'p2', 11: 'sci', 14: 'date', 15: 'date', 16: 'date', 17: 'date', 18: 'time', 19: 'time', 20: 'time', 21: 'time', 22: 'dt', 37: 'd0', 38: 'd0', 39: 'd2', 40: 'd2', 49: 'txt' };
    const THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];
    const INDEXED = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF', '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99', '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];
    const hex6 = (c) => String(c || '').replace('#', '').toUpperCase();
    const lum = (h) => { const n = parseInt(hex6(h), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
    function tint(h, t) { const n = parseInt(h, 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const f = (x) => Math.round(t < 0 ? x * (1 + t) : x + (255 - x) * t); r = f(r); g = f(g); b = f(b); return [r, g, b].map(x => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('').toUpperCase(); }
    const tags = (el, n) => el ? Array.prototype.slice.call(el.getElementsByTagNameNS('*', n)) : [];
    const tag1 = (el, n) => { const a = el && el.getElementsByTagNameNS('*', n); return a && a.length ? a[0] : null; };
    const childTags = (el, n) => Array.prototype.filter.call(el ? el.children : [], c => c.localName === n);
    const child1 = (el, n) => childTags(el, n)[0] || null;
    const attr = (el, n) => el ? el.getAttribute(n) : null;
    const parseXml = (u8) => { if (!u8) return null; const d = new DOMParser().parseFromString(dec.decode(u8), 'application/xml'); return d.getElementsByTagName('parsererror').length ? null : d; };
    const colIdx = (s) => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
    const parseRef = (r) => { const m = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(r || ''); return m ? { c: colIdx(m[1]), r: +m[2] } : null; };
    const parseRange = (s) => { const p = String(s).split(':'), a = parseRef(p[0]), b = parseRef(p[1] || p[0]); return a && b ? { c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r) } : null; };
    const pxToEmu = (px) => Math.round(px * 9525);

    class StyleBook {
        constructor() { this.fonts = ['<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>']; this.fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; this.borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>']; this.numFmts = []; this.xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']; this.map = new Map(); }
        idx(list, xml) { let i = list.indexOf(xml); if (i < 0) { i = list.length; list.push(xml); } return i; }
        xf(f) {
            if (!f) return 0; const key = JSON.stringify(f); if (this.map.has(key)) return this.map.get(key);
            let font = 0, fill = 0, border = 0, nf = 0;
            if (f.b || f.i || f.u || f.s || f.fs || f.fg) font = this.idx(this.fonts, `<font>${f.b ? '<b/>' : ''}${f.i ? '<i/>' : ''}${f.s ? '<strike/>' : ''}${f.u ? '<u/>' : ''}<sz val="${f.fs || 11}"/>${f.fg ? `<color rgb="FF${hex6(f.fg)}"/>` : ''}<name val="Calibri"/><family val="2"/></font>`);
            if (f.bg) fill = this.idx(this.fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${hex6(f.bg)}"/><bgColor indexed="64"/></patternFill></fill>`);
            if (f.bd) { const c = `<color rgb="FF${hex6(f.bc || '#555555')}"/>`, s = (ch, n) => f.bd.includes(ch) ? `<${n} style="thin">${c}</${n}>` : `<${n}/>`; border = this.idx(this.borders, `<border>${s('l', 'left')}${s('r', 'right')}${s('t', 'top')}${s('b', 'bottom')}<diagonal/></border>`); }
            if (f.nf && NF[f.nf]) { const code = NF[f.nf]; if (BUILTIN_ID[code] !== undefined) nf = BUILTIN_ID[code]; else { let k = this.numFmts.findIndex(x => x.code === code); if (k < 0) { k = this.numFmts.length; this.numFmts.push({ id: 164 + k, code }); } nf = this.numFmts[k].id; } }
            const al = (f.a || f.wr || f.va) ? `<alignment${f.a ? ` horizontal="${{ l: 'left', c: 'center', r: 'right' }[f.a] || 'general'}"` : ''}${f.va ? ` vertical="${{ t: 'top', m: 'center', b: 'bottom' }[f.va]}"` : ''}${f.wr ? ' wrapText="1"' : ''}/>` : '';
            const xml = `<xf numFmtId="${nf}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0"${nf ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}${border ? ' applyBorder="1"' : ''}${al ? ' applyAlignment="1">' + al + '</xf>' : '/>'}`;
            const id = this.idx(this.xfs, xml); this.map.set(key, id); return id;
        }
        xml() {
            return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${this.numFmts.length ? `<numFmts count="${this.numFmts.length}">${this.numFmts.map(n => `<numFmt numFmtId="${n.id}" formatCode="${xe(n.code)}"/>`).join('')}</numFmts>` : ''}<fonts count="${this.fonts.length}">${this.fonts.join('')}</fonts><fills count="${this.fills.length}">${this.fills.join('')}</fills><borders count="${this.borders.length}">${this.borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${this.xfs.length}">${this.xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
        }
    }

    async function build(book, opts) {
        opts = opts || {}; const sheets = book.sheets, SB = new StyleBook(), strings = [], sidx = new Map(), files = [], ctypes = [];
        const sstr = (s) => { let i = sidx.get(s); if (i === undefined) { i = strings.length; strings.push(s); sidx.set(s, i); } return i; };
        const chartCtx = { n: 0, drawings: 0 };
        const used = {}; const safe = sheets.map(s => { let n = String(s.name || 'Sheet').replace(/[\\/?*\[\]:]/g, '_').slice(0, 31) || 'Sheet', b = n, k = 2; while (used[n.toLowerCase()]) n = b.slice(0, 28) + '_' + (k++); used[n.toLowerCase()] = 1; return n; });
        opts._names = safe;
        sheets.forEach((sh, si) => {
            const keys = new Set(Object.keys(sh.data || {})); Object.keys(sh.fmt || {}).forEach(k => keys.add(k));
            const rowsMap = {}; keys.forEach(k => { const m = /^([A-Z])(\d+)$/.exec(k); if (!m) return; (rowsMap[+m[2]] = rowsMap[+m[2]] || []).push({ c: m[1].charCodeAt(0) - 65, k }); });
            const rowNums = Object.keys(rowsMap).map(Number); Object.keys(sh.rh || {}).forEach(r => { if (!rowsMap[r]) rowNums.push(+r); }); const uniq = Array.from(new Set(rowNums)).sort((a, b) => a - b);
            let sd = '', maxR = 1, maxC = 0;
            uniq.forEach(r => {
                const cells = (rowsMap[r] || []).sort((a, b) => a.c - b.c); let cx = '';
                cells.forEach(({ c, k }) => {
                    const raw = (sh.data || {})[k], f = (sh.fmt || {})[k], s = SB.xf(f), sa = s ? ` s="${s}"` : ''; maxR = Math.max(maxR, r); maxC = Math.max(maxC, c);
                    if (raw === undefined || raw === '') { cx += `<c r="${k}"${sa}/>`; return; }
                    if (raw[0] === '=') {
                        const v = opts.evalCell ? opts.evalCell(si, k) : '', fx = xe(raw.slice(1));
                        if (v && typeof v === 'object' && 'err' in v) cx += `<c r="${k}"${sa} t="e"><f>${fx}</f><v>${xe(v.err)}</v></c>`;
                        else if (typeof v === 'number') cx += `<c r="${k}"${sa}><f>${fx}</f><v>${v}</v></c>`;
                        else if (typeof v === 'boolean') cx += `<c r="${k}"${sa} t="b"><f>${fx}</f><v>${v ? 1 : 0}</v></c>`;
                        else cx += `<c r="${k}"${sa} t="str"><f>${fx}</f><v>${xe(v == null ? '' : v)}</v></c>`;
                        return;
                    }
                    const pv = SSEngine.parseRaw(raw);
                    if (typeof pv === 'number') cx += `<c r="${k}"${sa}><v>${pv}</v></c>`;
                    else if (typeof pv === 'boolean') cx += `<c r="${k}"${sa} t="b"><v>${pv ? 1 : 0}</v></c>`;
                    else cx += `<c r="${k}"${sa} t="s"><v>${sstr(String(raw))}</v></c>`;
                });
                const ht = sh.rh && sh.rh[r] ? ` ht="${(sh.rh[r] * 0.75).toFixed(2)}" customHeight="1"` : '';
                sd += `<row r="${r}"${ht}>${cx}</row>`;
            });
            let cols = ''; const cw = sh.cw || {}; Object.keys(cw).map(Number).sort((a, b) => a - b).forEach(c => { cols += `<col min="${c + 1}" max="${c + 1}" width="${Math.max(1, (cw[c] - 5) / 7).toFixed(2)}" customWidth="1"/>`; });
            const merges = (sh.merges || []).filter(Boolean); let drawing = '', rels = '';
            if (sh.charts && sh.charts.length && XlsxIO._charts) {
                const d = XlsxIO._charts.exportCharts(sh, si, sheets, chartCtx, files, ctypes, opts);
                if (d) { drawing = `<drawing r:id="rIdDr1"/>`; rels = `<Relationship Id="rIdDr1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${d}.xml"/>`; }
            }
            const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${colL(maxC)}${maxR}"/><sheetViews><sheetView workbookViewId="0"${si === (book.active || 0) ? ' tabSelected="1"' : ''}/></sheetViews><sheetFormatPr defaultRowHeight="16.5" customHeight="1" defaultColWidth="12.43"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${sd}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>${drawing}</worksheet>`;
            files.push({ name: `xl/worksheets/sheet${si + 1}.xml`, data: enc.encode(xml) });
            if (rels) files.push({ name: `xl/worksheets/_rels/sheet${si + 1}.xml.rels`, data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`) });
        });
        const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="${book.active || 0}"/></bookViews><sheets>${safe.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
        const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSs" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;
        const sst = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map(s => `<si><t xml:space="preserve">${xe(s)}</t></si>`).join('')}</sst>`;
        const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
        const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${ctypes.join('')}</Types>`;
        const all = [
            { name: '[Content_Types].xml', data: enc.encode(ct) },
            { name: '_rels/.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
            { name: 'docProps/core.xml', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(opts.title || '')}</dc:title><dc:creator>BerkeOS</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`) },
            { name: 'xl/workbook.xml', data: enc.encode(wb) }, { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbRels) },
            { name: 'xl/styles.xml', data: enc.encode(SB.xml()) }, { name: 'xl/sharedStrings.xml', data: enc.encode(sst) }
        ].concat(files);
        return DocIO.zipBuild(all);
    }

    function colorOf(el) {
        if (!el) return null;
        if (el.getAttribute('rgb')) { const h = el.getAttribute('rgb').slice(-6).toUpperCase(); return /^[0-9A-F]{6}$/.test(h) ? h : null; }
        if (el.getAttribute('theme') !== null) { let h = THEME[+el.getAttribute('theme')]; if (!h) return null; const t = parseFloat(el.getAttribute('tint') || '0'); if (t) h = tint(h, t); return h; }
        if (el.getAttribute('indexed') !== null) return INDEXED[+el.getAttribute('indexed')] || null;
        return null;
    }
    function nfFromCode(id, code) {
        if (BUILTIN_NF[id]) return BUILTIN_NF[id]; if (!code) return '';
        const c = code.replace(/\[[^\]]*\]/g, m => /\$|€|₺|TL|£/.test(m) ? m : '').replace(/"[^"]*"/g, '').toLowerCase();
        if (/[ymdh]/.test(c.replace(/\\./g, '')) && !/e\+/.test(c)) {
            const hasD = /y|d(?!\w*e)/.test(c) || /m{1,2}[\\\-./]/.test(c), hasT = /h|s/.test(c.replace(/\\./g, ''));
            if (hasD && hasT) return 'dt'; if (hasT && !hasD) return 'time'; return /d{1,2}[\\.\/]m/.test(c.replace(/\\/g, '')) && !/^y/.test(c.replace(/\\/g, '')) ? 'date2' : 'date';
        }
        if (/e\+0|e\+00/.test(c)) return 'sci'; if (c.includes('%')) return /0\.00/.test(c) ? 'p2' : /0\.0/.test(c) ? 'pct' : 'p0';
        if (/₺|tl|\[\$₺/i.test(code)) return 'cur'; if (/\$/.test(code) && !/\[\$-/.test(code.replace(/\[\$\$/, ''))) return 'usd'; if (/€/.test(code)) return 'eur'; if (/\[\$\$/.test(code)) return 'usd';
        if (c === '@') return 'txt';
        const dm = /0\.(0+)/.exec(c); if (dm) return dm[1].length >= 3 ? 'd3' : dm[1].length === 2 ? 'd2' : 'd1'; if (/#,##0|^0$/.test(c)) return 'd0';
        return '';
    }
    function parseStyles(doc) {
        const out = { xfs: [] }; if (!doc) return out;
        const nf = {}; tags(doc, 'numFmt').forEach(n => { nf[attr(n, 'numFmtId')] = attr(n, 'formatCode'); });
        const fonts = tags(child1(doc.documentElement, 'fonts'), 'font').map(f => ({ b: !!child1(f, 'b') && attr(child1(f, 'b'), 'val') !== '0', i: !!child1(f, 'i') && attr(child1(f, 'i'), 'val') !== '0', u: !!child1(f, 'u') && attr(child1(f, 'u'), 'val') !== 'none', s: !!child1(f, 'strike') && attr(child1(f, 'strike'), 'val') !== '0', sz: child1(f, 'sz') ? parseFloat(attr(child1(f, 'sz'), 'val')) : 0, color: colorOf(child1(f, 'color')) }));
        const fills = tags(child1(doc.documentElement, 'fills'), 'fill').map(f => { const p = child1(f, 'patternFill'); return p && attr(p, 'patternType') === 'solid' ? colorOf(child1(p, 'fgColor')) : null; });
        const borders = tags(child1(doc.documentElement, 'borders'), 'border').map(b => { let s = '', col = null; [['left', 'l'], ['right', 'r'], ['top', 't'], ['bottom', 'b']].forEach(([n, ch]) => { const e = child1(b, n); if (e && attr(e, 'style') && attr(e, 'style') !== 'none') { s += ch; if (!col) col = colorOf(child1(e, 'color')); } }); return { s, col }; });
        const cx = child1(doc.documentElement, 'cellXfs');
        childTags(cx, 'xf').forEach(x => {
            const f = {}, fo = fonts[+attr(x, 'fontId') || 0] || {}, bg = fills[+attr(x, 'fillId') || 0], bo = borders[+attr(x, 'borderId') || 0] || {}, id = +attr(x, 'numFmtId') || 0;
            if (fo.b) f.b = true; if (fo.i) f.i = true; if (fo.u) f.u = true; if (fo.s) f.s = true; if (fo.sz && Math.abs(fo.sz - 11) > 0.4) f.fs = Math.round(fo.sz);
            if (fo.color) { const l = lum(fo.color); if (!(l < 0.15 && !bg)) f.fg = '#' + fo.color.toLowerCase(); }
            if (bg) { f.bg = '#' + bg.toLowerCase(); if (!f.fg) { f.fg = lum(bg) > 0.5 ? '#111111' : '#f2f2f2'; } }
            if (bo.s) { f.bd = bo.s; f.bc = bo.col ? '#' + bo.col.toLowerCase() : '#8a8fa3'; }
            const al = child1(x, 'alignment'); if (al) { const h = attr(al, 'horizontal'); if (h === 'left' || h === 'center' || h === 'right') f.a = h[0]; if (attr(al, 'wrapText') === '1' || attr(al, 'wrapText') === 'true') f.wr = true; const v = attr(al, 'vertical'); if (v === 'top') f.va = 't'; else if (v === 'center') f.va = 'm'; }
            const n = nfFromCode(id, nf[id]); if (n) f.nf = n;
            out.xfs.push(Object.keys(f).length ? f : null);
        });
        return out;
    }
    async function parse(u8) {
        const z = await DocIO.unzip(u8), warnings = [], sheets = [];
        const wbXml = parseXml(await z.get('xl/workbook.xml')); if (!wbXml) throw new Error('Geçersiz .xlsx (workbook.xml yok)');
        const rels = {}; const rx = parseXml(await z.get('xl/_rels/workbook.xml.rels')); tags(rx, 'Relationship').forEach(r => { rels[attr(r, 'Id')] = attr(r, 'Target'); });
        const sst = []; const ss = parseXml(await z.get('xl/sharedStrings.xml')); tags(ss, 'si').forEach(si => { sst.push(tags(si, 't').filter(t => !(t.parentNode && t.parentNode.localName === 'rPh')).map(t => t.textContent).join('')); });
        const st = parseStyles(parseXml(await z.get('xl/styles.xml')));
        const defined = {}; let cut = false;
        for (const sEl of tags(wbXml, 'sheet')) {
            const rid = sEl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sEl.getAttribute('r:id'); let tgt = rels[rid]; if (!tgt) continue;
            tgt = tgt.replace(/^\//, ''); const path = tgt.startsWith('xl/') ? tgt : 'xl/' + tgt;
            const doc = parseXml(await z.get(path)); if (!doc) { warnings.push('Sayfa okunamadı: ' + attr(sEl, 'name')); continue; }
            const rawName = String(attr(sEl, 'name') || 'Sayfa'), sh = { name: rawName.slice(0, 24), __xname: rawName, rows: 30, cols: 12, data: {}, fmt: {}, merges: [], cw: {}, rh: {}, charts: [] };
            let maxR = 0, maxC = 0; const shared = {};
            for (const c of tags(doc, 'c')) {
                const ref = parseRef(attr(c, 'r')); if (!ref) continue;
                if (ref.r > SSEngine.MAXR || ref.c >= SSEngine.MAXC) { cut = true; continue; }
                const k = colL(ref.c) + ref.r, t = attr(c, 't'), vEl = child1(c, 'v'), v = vEl ? vEl.textContent : '', fEl = child1(c, 'f'), s = +attr(c, 's') || 0;
                let raw = '';
                if (fEl) {
                    let ft = fEl.textContent.trim().replace(/_xlfn\.|_xlws\./g, '');
                    if (attr(fEl, 't') === 'shared') { const si = attr(fEl, 'si'); if (ft) { shared[si] = { ft, r: ref.r, c: ref.c }; } else if (shared[si]) ft = SSEngine.shiftFormula('=' + shared[si].ft, ref.r - shared[si].r, ref.c - shared[si].c).slice(1); }
                    raw = ft ? '=' + ft : (t === 's' ? (sst[+v] || '') : v);
                } else if (t === 's') raw = sst[+v] !== undefined ? sst[+v] : '';
                else if (t === 'inlineStr') raw = tags(c, 't').map(x => x.textContent).join('');
                else if (t === 'b') raw = v === '1' ? 'TRUE' : 'FALSE';
                else if (t === 'e' || t === 'str') raw = v; else raw = v;
                if (raw !== '') { sh.data[k] = String(raw); maxR = Math.max(maxR, ref.r); maxC = Math.max(maxC, ref.c); }
                const f = st.xfs[s]; if (f) { sh.fmt[k] = Object.assign({}, f); maxR = Math.max(maxR, ref.r); maxC = Math.max(maxC, ref.c); }
            }
            tags(doc, 'col').forEach(cEl => { const mn = +attr(cEl, 'min') - 1, mx = +attr(cEl, 'max') - 1, w = parseFloat(attr(cEl, 'width')); if (!(w > 0)) return; const px = Math.round(w * 7 + 5); if (Math.abs(px - DEF_CW) > 3) for (let c = mn; c <= Math.min(mx, SSEngine.MAXC - 1); c++) sh.cw[c] = Math.max(24, Math.min(600, px)); });
            tags(doc, 'row').forEach(rEl => { const r = +attr(rEl, 'r'), ht = parseFloat(attr(rEl, 'ht')); if (r && ht && (attr(rEl, 'customHeight') === '1' || attr(rEl, 'customHeight') === 'true')) { const px = Math.round(ht / 0.75); if (Math.abs(px - DEF_RH) > 3 && r <= SSEngine.MAXR) sh.rh[r] = Math.max(14, Math.min(400, px)); } });
            tags(doc, 'mergeCell').forEach(m => { const g = parseRange(attr(m, 'ref')); if (g && g.r2 <= SSEngine.MAXR && g.c2 < SSEngine.MAXC && (g.r1 !== g.r2 || g.c1 !== g.c2)) sh.merges.push(colL(g.c1) + g.r1 + ':' + colL(g.c2) + g.r2); else if (g) cut = true; });
            sh.rows = Math.min(SSEngine.MAXR, Math.max(30, maxR + 5)); sh.cols = Math.min(SSEngine.MAXC, Math.max(12, maxC + 2));
            if (XlsxIO._charts) { try { await XlsxIO._charts.importCharts(z, path, doc, sh); } catch (e) { warnings.push('Grafik okunamadı: ' + sh.name); } }
            sheets.push(sh);
        }
        if (cut) warnings.push(`Desteklenen alan (${SSEngine.MAXC} sütun × ${SSEngine.MAXR} satır) dışındaki hücreler atlandı.`);
        if (!sheets.length) throw new Error('Çalışma sayfası bulunamadı');
        return { sheets, warnings };
    }
    const XlsxIO = { build, parse, NF, colL, parseRange, parseRef, colIdx, xe, enc, dec, parseXml, tags, tag1, childTags, child1, attr, DEF_CW, DEF_RH, pxToEmu };

    const CH_PAL = ['4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '264478', '9E480E', '636363', '997300'];
    const C_NS = 'http://schemas.openxmlformats.org/drawingml/2006/chart', XDR_NS = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
    const quoteSheet = (n) => /^[A-Za-z0-9_]+$/.test(n) ? n : "'" + n.replace(/'/g, "''") + "'";
    const absRef = (nm, c1, r1, c2, r2) => { const a = '$' + colL(c1) + '$' + r1, b = '$' + colL(c2) + '$' + r2; return quoteSheet(nm) + '!' + (a === b ? a : a + ':' + b); };
    function chartXml(ch, si, sheets, opts) {
        const g = parseRange(ch.range); if (!g) return null; const NM = (opts._names && opts._names[si]) || sheets[si].name; const cellV = (c, r) => (opts.evalCell ? opts.evalCell(si, colL(c) + r) : (sheets[si].data[colL(c) + r] || ''));
        const strCache = (cells) => `<c:strCache><c:ptCount val="${cells.length}"/>${cells.map((v, i) => `<c:pt idx="${i}"><c:v>${xe(v === null || v === undefined ? '' : (v && typeof v === 'object' && v.err ? v.err : v))}</c:v></c:pt>`).join('')}</c:strCache>`;
        const numCache = (cells) => `<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${cells.length}"/>${cells.map((v, i) => (typeof v === 'number' ? `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>` : '')).join('')}</c:numCache>`;
        const rows = ch.dir === 'rows', r0 = g.r1 + (rows ? (ch.lbl ? 1 : 0) : (ch.hdr ? 1 : 0)), c0 = g.c1 + (rows ? (ch.hdr ? 1 : 0) : (ch.lbl ? 1 : 0));
        const series = [];
        if (!rows) { for (let c = c0; c <= g.c2; c++) { const vals = []; for (let r = r0; r <= g.r2; r++) vals.push(cellV(c, r)); series.push({ tx: ch.hdr ? { f: absRef(NM, c, g.r1, c, g.r1), v: [cellV(c, g.r1)] } : null, vf: absRef(NM, c, r0, c, g.r2), vals }); } }
        else { for (let r = r0; r <= g.r2; r++) { const vals = []; for (let c = c0; c <= g.c2; c++) vals.push(cellV(c, r)); series.push({ tx: ch.hdr ? { f: absRef(NM, g.c1, r, g.c1, r), v: [cellV(g.c1, r)] } : null, vf: absRef(NM, c0, r, g.c2, r), vals }); } }
        let cats = null; if (ch.lbl) { const v = []; if (!rows) { for (let r = r0; r <= g.r2; r++) v.push(cellV(g.c1, r)); cats = { f: absRef(NM, g.c1, r0, g.c1, g.r2), v }; } else { for (let c = c0; c <= g.c2; c++) v.push(cellV(c, g.r1)); cats = { f: absRef(NM, c0, g.r1, g.c2, g.r1), v }; } }
        const type = ch.type, pie = type === 'pie' || type === 'doughnut', scatter = type === 'scatter';
        const sp = (k) => `<c:spPr><a:solidFill><a:srgbClr val="${CH_PAL[k % CH_PAL.length]}"/></a:solidFill></c:spPr>`, lnSp = (k) => `<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="${CH_PAL[k % CH_PAL.length]}"/></a:solidFill><a:round/></a:ln></c:spPr>`;
        const catXml = cats ? `<c:cat>${cats.v.every(v => typeof v === 'number') && scatter ? `<c:numRef><c:f>${xe(cats.f)}</c:f>${numCache(cats.v)}</c:numRef>` : `<c:strRef><c:f>${xe(cats.f)}</c:f>${strCache(cats.v.map(v => (typeof v === 'number' ? String(v) : v)))}</c:strRef>`}</c:cat>` : '';
        const serList = (pie ? series.slice(0, 1) : series).map((se, k) => {
            const tx = se.tx ? `<c:tx><c:strRef><c:f>${xe(se.tx.f)}</c:f>${strCache(se.tx.v)}</c:strRef></c:tx>` : '', val = `<c:val><c:numRef><c:f>${xe(se.vf)}</c:f>${numCache(se.vals)}</c:numRef></c:val>`;
            if (scatter) { const xv = cats ? catXml.replace('<c:cat>', '<c:xVal>').replace('</c:cat>', '</c:xVal>') : ''; return `<c:ser><c:idx val="${k}"/><c:order val="${k}"/>${tx}<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="6"/>${sp(k)}</c:marker>${xv}${val.replace('<c:val>', '<c:yVal>').replace('</c:val>', '</c:yVal>')}<c:smooth val="0"/></c:ser>`; }
            let dpt = ''; if (pie && cats) dpt = cats.v.map((_, i) => `<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/>${sp(i)}</c:dPt>`).join('');
            const style = type === 'line' ? lnSp(k) + '<c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>' : pie ? '' : sp(k);
            return `<c:ser><c:idx val="${k}"/><c:order val="${k}"/>${tx}${style}${(type === 'column' || type === 'colstack' || type === 'bar') ? '<c:invertIfNegative val="0"/>' : ''}${dpt}${catXml}${val}${type === 'line' ? '<c:smooth val="0"/>' : ''}</c:ser>`;
        }).join('');
        const ax = '<c:axId val="111111"/><c:axId val="222222"/>';
        let plot;
        if (type === 'column' || type === 'colstack' || type === 'bar') plot = `<c:barChart><c:barDir val="${type === 'bar' ? 'bar' : 'col'}"/><c:grouping val="${type === 'colstack' ? 'stacked' : 'clustered'}"/><c:varyColors val="0"/>${serList}<c:gapWidth val="150"/>${type === 'colstack' ? '<c:overlap val="100"/>' : ''}${ax}</c:barChart>`;
        else if (type === 'line') plot = `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${serList}<c:marker val="1"/>${ax}</c:lineChart>`;
        else if (type === 'area') plot = `<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>${serList}${ax}</c:areaChart>`;
        else if (type === 'pie') plot = `<c:pieChart><c:varyColors val="1"/>${serList}<c:firstSliceAng val="0"/></c:pieChart>`;
        else if (type === 'doughnut') plot = `<c:doughnutChart><c:varyColors val="1"/>${serList}<c:firstSliceAng val="0"/><c:holeSize val="55"/></c:doughnutChart>`;
        else plot = `<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${serList}${ax}</c:scatterChart>`;
        let axes = '';
        if (scatter) axes = `<c:valAx><c:axId val="111111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="222222"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx><c:valAx><c:axId val="222222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="111111"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx>`;
        else if (!pie) axes = `<c:catAx><c:axId val="111111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${type === 'bar' ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="222222"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx><c:axId val="222222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${type === 'bar' ? 'b' : 'l'}"/><c:majorGridlines/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="111111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`;
        const title = ch.title ? `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr/></a:pPr><a:r><a:rPr lang="en-US"/><a:t>${xe(ch.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>` : '';
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="${C_NS}" xmlns:a="${NS_A}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>${title}<c:autoTitleDeleted val="${ch.title ? 0 : 1}"/><c:plotArea><c:layout/>${plot}${axes}</c:plotArea>${ch.legend !== false && (pie || series.length > 1) ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : ''}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
    }
    const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
    function exportCharts(sh, si, sheets, cc, files, ctypes, opts) {
        const charts = (sh.charts || []).filter(c => parseRange(c.range)); if (!charts.length) return 0;
        const dn = ++cc.drawings; let anchors = '', rels = '', k = 0;
        const cwf = (c) => (sh.cw && sh.cw[c]) || DEF_CW, rhf = (r) => (sh.rh && sh.rh[r]) || DEF_RH;
        charts.forEach(ch => {
            const xml = chartXml(ch, si, sheets, opts); if (!xml) return; const n = ++cc.n, rid = 'rId' + (++k);
            files.push({ name: `xl/charts/chart${n}.xml`, data: enc.encode(xml) }); ctypes.push(`<Override PartName="/xl/charts/chart${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
            rels += `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${n}.xml"/>`;
            let x = Math.max(0, ch.x - 38), y = Math.max(0, ch.y - 22), col = 0, row = 1; while (x >= cwf(col) && col < 25) { x -= cwf(col); col++; } while (y >= rhf(row) && row < 5000) { y -= rhf(row); row++; }
            anchors += `<xdr:oneCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>${pxToEmu(x)}</xdr:colOff><xdr:row>${row - 1}</xdr:row><xdr:rowOff>${pxToEmu(y)}</xdr:rowOff></xdr:from><xdr:ext cx="${pxToEmu(ch.w)}" cy="${pxToEmu(ch.h)}"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k + 1}" name="Chart ${k}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${C_NS}"><c:chart xmlns:c="${C_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="${rid}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>`;
        });
        if (!k) return 0;
        files.push({ name: `xl/drawings/drawing${dn}.xml`, data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="${XDR_NS}" xmlns:a="${NS_A}">${anchors}</xdr:wsDr>`) });
        files.push({ name: `xl/drawings/_rels/drawing${dn}.xml.rels`, data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`) });
        ctypes.push(`<Override PartName="/xl/drawings/drawing${dn}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
        return dn;
    }
    const normPath = (base, t) => { if (t.startsWith('/')) return t.slice(1); const parts = base.split('/').slice(0, -1); t.split('/').forEach(p => { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }); return parts.join('/'); };
    const relsOf = async (z, path) => { const dir = path.split('/').slice(0, -1).join('/'), name = path.split('/').pop(), doc = parseXml(await z.get((dir ? dir + '/' : '') + '_rels/' + name + '.rels')), m = {}; tags(doc, 'Relationship').forEach(r => { m[attr(r, 'Id')] = attr(r, 'Target'); }); return m; };
    const splitRef = (f) => { const m = /^(?:'((?:[^']|'')+)'|([^!]+))!(.+)$/.exec((f || '').trim()); return m ? { sheet: (m[1] ? m[1].replace(/''/g, "'") : m[2]), range: m[3].replace(/\$/g, '') } : null; };
    async function importCharts(z, sheetPath, doc, sh) {
        const dr = tag1(doc, 'drawing'); if (!dr) return; const rid = dr.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || dr.getAttribute('r:id'); if (!rid) return;
        const srels = await relsOf(z, sheetPath), dpath = srels[rid] && normPath(sheetPath, srels[rid]); if (!dpath) return;
        const ddoc = parseXml(await z.get(dpath)); if (!ddoc) return; const drels = await relsOf(z, dpath);
        const colPx = (c) => { let x = 0; for (let i = 0; i < c; i++) x += (sh.cw[i] || DEF_CW); return x; }, rowPx = (r) => { let y = 0; for (let i = 1; i <= r; i++) y += (sh.rh[i] || DEF_RH); return y; };
        for (const anc of Array.from(ddoc.documentElement.children)) {
            const ref = tag1(anc, 'chart'); if (!ref) continue; const crid = ref.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || ref.getAttribute('r:id'), cpath = drels[crid] && normPath(dpath, drels[crid]); if (!cpath) continue;
            const cdoc = parseXml(await z.get(cpath)); if (!cdoc) continue; const plot = tag1(cdoc, 'plotArea'); if (!plot) continue;
            let type = null, stacked = false, barDir = 'col', node = null;
            for (const c of Array.from(plot.children)) { const n = c.localName; if (/^(bar|bar3D)Chart$/.test(n)) { type = 'column'; node = c; barDir = attr(tag1(c, 'barDir'), 'val') || 'col'; stacked = /stacked|percentStacked/i.test(attr(tag1(c, 'grouping'), 'val') || ''); break; } if (/^(line|line3D)Chart$/.test(n)) { type = 'line'; node = c; break; } if (n === 'areaChart' || n === 'area3DChart') { type = 'area'; node = c; break; } if (n === 'pieChart' || n === 'pie3DChart' || n === 'ofPieChart') { type = 'pie'; node = c; break; } if (n === 'doughnutChart') { type = 'doughnut'; node = c; break; } if (n === 'scatterChart' || n === 'bubbleChart') { type = 'scatter'; node = c; break; } }
            if (!type) continue; if (type === 'column') type = barDir === 'bar' ? 'bar' : (stacked ? 'colstack' : 'column');
            const sers = childTags(node, 'ser'); if (!sers.length) continue; let r1 = 1e9, r2 = 0, c1 = 1e9, c2 = -1, hdr = false, lbl = false, ok = true, vertical = true;
            const grab = (el) => { const f = el && tag1(el, 'f'); const s = f && splitRef(f.textContent); if (!s) return null; const g = parseRange(s.range); if (!g) return null; if (s.sheet !== sh.__xname && s.sheet !== sh.name) { ok = false; return null; } r1 = Math.min(r1, g.r1); r2 = Math.max(r2, g.r2); c1 = Math.min(c1, g.c1); c2 = Math.max(c2, g.c2); return g; };
            sers.forEach((se, i) => { const tx = grab(child1(se, 'tx')), cat = grab(child1(se, 'cat') || child1(se, 'xVal')), val = grab(child1(se, 'val') || child1(se, 'yVal')); if (tx) hdr = true; if (cat) lbl = true; if (i === 0 && val) vertical = val.c1 === val.c2 && val.r2 >= val.r1; });
            if (!ok || r2 < 1 || c2 < 0 || r2 > SSEngine.MAXR || c2 >= SSEngine.MAXC) continue;
            const tt = tag1(cdoc, 'title'), title = tt ? tags(tt, 't').map(t => t.textContent).join('') : '';
            let x = 70, y = 60, w = 480, h = 300; const from = tag1(anc, 'from'), ext = tag1(anc, 'ext');
            if (from) { const col = +(tag1(from, 'col') || { textContent: 0 }).textContent, row = +(tag1(from, 'row') || { textContent: 0 }).textContent, co = +(tag1(from, 'colOff') || { textContent: 0 }).textContent, ro = +(tag1(from, 'rowOff') || { textContent: 0 }).textContent; x = 38 + colPx(col) + co / 9525; y = 22 + rowPx(row) + ro / 9525; }
            if (anc.localName === 'twoCellAnchor') { const to = tag1(anc, 'to'); if (to && from) { const col = +tag1(to, 'col').textContent, row = +tag1(to, 'row').textContent, co = +tag1(to, 'colOff').textContent, ro = +tag1(to, 'rowOff').textContent; w = 38 + colPx(col) + co / 9525 - x; h = 22 + rowPx(row) + ro / 9525 - y; } }
            else if (ext && attr(ext, 'cx')) { w = +attr(ext, 'cx') / 9525; h = +attr(ext, 'cy') / 9525; }
            sh.charts.push({ id: 'ch' + Math.random().toString(36).slice(2, 8), type, range: colL(c1) + r1 + ':' + colL(c2) + r2, title, hdr, lbl, dir: vertical ? 'cols' : 'rows', legend: !!tag1(cdoc, 'legend'), x: Math.round(Math.max(0, x)), y: Math.round(Math.max(0, y)), w: Math.round(Math.max(200, Math.min(1400, w))), h: Math.round(Math.max(140, Math.min(1000, h))) });
            if (sh.charts.length >= 20) break;
        }
    }
    XlsxIO._charts = { exportCharts, importCharts };
    window.XlsxIO = XlsxIO;
})();
