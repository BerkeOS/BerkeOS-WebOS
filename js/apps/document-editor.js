(function () {
    'use strict';
    const S = {
        new: 'l.document_editor.new', open: 'l.document_editor.open',
        save: 'l.document_editor.save', saveas: 'l.document_editor.saveas',
        export: 'l.document_editor.export', pdf: 'l.document_editor.pdf',
        pdf_tip: 'l.document_editor.pdf_tip',
        find: 'l.document_editor.find', p: 'l.document_editor.p',
        h1: 'l.document_editor.h1', h2: 'l.document_editor.h2', h3: 'l.document_editor.h3',
        h4: 'l.document_editor.h4', h5: 'l.document_editor.h5', h6: 'l.document_editor.h6',
        blockquote: 'l.document_editor.blockquote', pre: 'l.document_editor.pre',
        bold: 'l.document_editor.bold', italic: 'l.document_editor.italic',
        underline: 'l.document_editor.underline', strike: 'l.document_editor.strike',
        sub: 'l.document_editor.sub', sup: 'l.document_editor.sup',
        color: 'l.document_editor.color', hl: 'l.document_editor.hl',
        al: 'l.document_editor.al', ac: 'l.document_editor.ac', ar: 'l.document_editor.ar', aj: 'l.document_editor.aj',
        ul: 'l.document_editor.ul', ol: 'l.document_editor.ol',
        outdent: 'l.document_editor.outdent', indent: 'l.document_editor.indent',
        link: 'l.document_editor.link', table: 'l.document_editor.table',
        image: 'l.document_editor.image', hr: 'l.document_editor.hr',
        pagebreak: 'l.document_editor.pagebreak', clear: 'l.document_editor.clear',
        undo: 'l.document_editor.undo', redo: 'l.document_editor.redo', zoom: 'l.document_editor.zoom',
        untitled: 'l.document_editor.untitled', start: 'l.document_editor.start',
        words: 'l.document_editor.words', chars: 'l.document_editor.chars', pages: 'l.document_editor.pages',
        t_title: 'l.document_editor.t_title', rows: 'l.document_editor.rows', cols: 'l.document_editor.cols',
        t_head: 'l.document_editor.t_head',
        insert: 'l.document_editor.insert', cancel: 'l.document_editor.cancel', apply: 'l.document_editor.apply',
        r_above: 'l.document_editor.r_above', r_below: 'l.document_editor.r_below',
        c_left: 'l.document_editor.c_left', c_right: 'l.document_editor.c_right',
        r_del: 'l.document_editor.r_del', c_del: 'l.document_editor.c_del',
        t_del: 'l.document_editor.t_del', c_bg: 'l.document_editor.c_bg',
        t_hdr: 'l.document_editor.t_hdr', c_merge: 'l.document_editor.c_merge',
        table_tools: 'l.document_editor.table_tools', img_tools: 'l.document_editor.img_tools', width: 'l.document_editor.width',
        a_inline: 'l.document_editor.a_inline', a_left: 'l.document_editor.a_left', a_center: 'l.document_editor.a_center', a_right: 'l.document_editor.a_right', del: 'l.document_editor.del',
        saved: 'l.document_editor.saved', savefail: 'l.document_editor.savefail',
        notfound: 'l.document_editor.notfound',
        name: 'l.document_editor.name', format: 'l.document_editor.format', to_files: 'l.document_editor.to_files', download: 'l.document_editor.download',
        f_bdoc: 'l.document_editor.f_bdoc', f_docx: 'l.document_editor.f_docx',
        f_html: 'l.document_editor.f_html', f_txt: 'l.document_editor.f_txt',
        docx_note: 'l.document_editor.docx_note',
        imp_ok: 'l.document_editor.imp_ok', imp_fail: 'l.document_editor.imp_fail',
        pdf_empty: 'l.document_editor.pdf_empty',
        pdf_info: 'l.document_editor.pdf_info',
        find_ph: 'l.document_editor.find_ph', repl_ph: 'l.document_editor.repl_ph', next: 'l.document_editor.next',
        replace: 'l.document_editor.replace', replace_all: 'l.document_editor.replace_all', match_case: 'l.document_editor.match_case',
        replaced: 'l.document_editor.replaced', link_prompt: 'l.document_editor.link_prompt',
        link_bad: 'l.document_editor.link_bad',
        fname: 'l.document_editor.fname', font_theme: 'l.document_editor.font_theme', size: 'l.document_editor.size'
    };
    const T = (k) => { const a = S[k]; return a ? tl(a) : k; };
    const note = (a, b, i) => { try { if (typeof showNotification === 'function') showNotification(a, b || '', i || '📄', true); } catch (e) { } };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const ICON = {
        undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
        al: '<path d="M3 6h18M3 12h12M3 18h16"/>', ac: '<path d="M3 6h18M6 12h12M4 18h16"/>', ar: '<path d="M3 6h18M9 12h12M5 18h16"/>', aj: '<path d="M3 6h18M3 12h18M3 18h18"/>',
        ul: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>', ol: '<path d="M10 6h11M10 12h11M10 18h11M4 6h1v4M4 10h2M4 14h2l-2 2.5h2"/>',
        outdent: '<path d="M21 6H11M21 12H11M21 18H11M7 8l-4 4 4 4"/>', indent: '<path d="M21 6H11M21 12H11M21 18H11M3 8l4 4-4 4"/>',
        link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
        table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
        hr: '<path d="M3 12h18"/>', pb: '<path d="M4 8V4h16v4M4 16v4h16v-4"/><path d="M2 12h3M9 12h2M14 12h2M19 12h3" stroke-dasharray="1 1"/>', clear: '<path d="M4 7V4h16v3M9 20h6M12 4v6"/><path d="m4 20 16-12"/>',
        find: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
    };
    const ico = (n, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n] || ''}</svg>`;

    const OK_TAGS = new Set('P DIV SPAN BR B STRONG I EM U S STRIKE DEL SUB SUP A UL OL LI H1 H2 H3 H4 H5 H6 BLOCKQUOTE PRE CODE TABLE THEAD TBODY TFOOT TR TD TH COL COLGROUP CAPTION IMG HR FONT MARK SMALL BIG CENTER FIGURE FIGCAPTION'.split(' '));
    const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'TITLE', 'HEAD', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'SVG', 'MATH', 'VIDEO', 'AUDIO', 'CANVAS', 'NOSCRIPT', 'TEMPLATE']);
    function cleanStyle(st) {
        return String(st).split(';').map(x => x.trim()).filter(x => {
            if (!x) return false; const i = x.indexOf(':'); if (i < 0) return false; const k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).toLowerCase();
            if (/url\(|expression|javascript|behavior|@import|\\/.test(v)) return false;
            return /^(color|background-color|font-family|font-size|font-weight|font-style|text-decoration|text-decoration-line|text-align|vertical-align|width|height|max-width|margin|margin-left|margin-right|margin-top|margin-bottom|padding|border|border-collapse|border-top|border-bottom|border-left|border-right|line-height|display|min-width|text-indent|list-style-type)$/.test(k);
        }).join(';');
    }
    function sanitizeInto(src, dst) {
        for (const n of Array.prototype.slice.call(src.childNodes)) {
            if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); continue; }
            if (n.nodeType !== 1) continue;
            const tag = n.tagName.toUpperCase();
            if (DROP_TAGS.has(tag)) continue;
            if (!OK_TAGS.has(tag)) { sanitizeInto(n, dst); continue; }
            const e = document.createElement(tag.toLowerCase());
            const st = n.getAttribute('style'); if (st) { const c = cleanStyle(st); if (c) e.setAttribute('style', c); }
            if (tag === 'A') { const h = (n.getAttribute('href') || '').trim(); if (/^(https?:|mailto:|#)/i.test(h)) { e.setAttribute('href', h); e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener noreferrer'); } }
            else if (tag === 'IMG') { const s = (n.getAttribute('src') || '').trim(); if (/^data:image\/(png|jpe?g|gif|webp|bmp);/i.test(s) || /^https?:/i.test(s)) e.setAttribute('src', s); else continue; ['alt', 'width', 'height'].forEach(a => { if (n.getAttribute(a)) e.setAttribute(a, n.getAttribute(a)); }); if (n.dataset && n.dataset.align) e.setAttribute('data-align', n.dataset.align); }
            else if (tag === 'TD' || tag === 'TH') { ['colspan', 'rowspan'].forEach(a => { const v = parseInt(n.getAttribute(a), 10); if (v > 1 && v < 100) e.setAttribute(a, v); }); }
            else if (tag === 'FONT') { ['color', 'face', 'size'].forEach(a => { if (n.getAttribute(a)) e.setAttribute(a, n.getAttribute(a)); }); }
            else if (tag === 'DIV' && /pagebreak/.test(n.className || '')) { e.className = 'pagebreak'; e.setAttribute('contenteditable', 'false'); }
            const al = n.getAttribute('align'); if (al && /^(left|right|center|justify)$/i.test(al) && !e.style.textAlign) e.style.textAlign = al.toLowerCase();
            sanitizeInto(n, e); dst.appendChild(e);
        }
    }
    function sanitizeHtml(html) {
        const doc = new DOMParser().parseFromString('<!doctype html><body>' + html, 'text/html'), out = document.createElement('div');
        sanitizeInto(doc.body, out); return out.innerHTML;
    }
    const textToHtml = (t) => t.replace(/\r\n?/g, '\n').split(/\n{2,}/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') || '<p><br></p>';

    const DOC_CSS = `.de-doc{font-family:'Segoe UI',Calibri,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;word-wrap:break-word}
.de-doc p{margin:0 0 .75em}.de-doc h1,.de-doc h2,.de-doc h3,.de-doc h4,.de-doc h5,.de-doc h6{line-height:1.25;margin:1em 0 .4em;color:#1f3864;font-weight:700}
.de-doc h1{font-size:2em}.de-doc h2{font-size:1.6em;color:#2f5496}.de-doc h3{font-size:1.35em;color:#2f5496}.de-doc h4{font-size:1.15em}.de-doc h5{font-size:1.05em}.de-doc h6{font-size:1em;font-style:italic}
.de-doc blockquote{margin:0 0 .75em;padding:.3em 1em;border-left:4px solid #c3cbe0;color:#555;font-style:italic;background:#f7f8fb}
.de-doc pre{background:#f2f2f2;padding:.7em 1em;border-radius:4px;font-family:Consolas,'Courier New',monospace;font-size:.9em;white-space:pre-wrap;margin:0 0 .75em}
.de-doc ul,.de-doc ol{margin:0 0 .75em;padding-left:2em}.de-doc li{margin:.15em 0}
.de-doc table{border-collapse:collapse;margin:.3em 0 .9em;max-width:100%}.de-doc td,.de-doc th{border:1px solid #999;padding:6px 8px;vertical-align:top;min-width:36px}.de-doc th{background:#eef1f7;font-weight:700;text-align:left}
.de-doc td p,.de-doc th p{margin:0}.de-doc img{max-width:100%;height:auto}.de-doc a{color:#0563c1;text-decoration:underline}
.de-doc hr{border:0;border-top:1px solid #999;margin:1em 0}.de-doc .pagebreak{height:0;border-top:2px dashed #b9c0d4;margin:1.4em 0;position:relative;page-break-after:always;break-after:page}
.de-doc .pagebreak::after{content:attr(data-label);position:absolute;top:-9px;left:50%;transform:translateX(-50%);background:#fff;color:#8a93ad;font-size:10px;padding:0 8px;font-family:sans-serif}`;
    const EDITOR_CSS = `.de{display:flex;flex-direction:column;height:100%;background:#2a2a2e;color:#dcdde2;font-size:12px;outline:none;position:relative}
.de *{box-sizing:border-box}.de button,.de select,.de input{font-family:inherit;font-size:12px}
.de-tb{display:flex;align-items:center;gap:3px;padding:5px 8px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.07);flex-wrap:wrap}
.de-b{padding:4px 8px;min-width:28px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);border-radius:6px;color:#d6d8de;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}
.de-b:hover{background:rgba(255,255,255,.15)}.de-b.on{background:rgba(0,212,255,.22);color:#00d4ff;border-color:rgba(0,212,255,.4)}.de-b.pri{background:rgba(0,212,255,.16);color:#00d4ff;border-color:rgba(0,212,255,.38)}.de-b[disabled]{opacity:.4}
.de-sep{width:1px;height:20px;background:rgba(255,255,255,.1);margin:0 3px}
.de select,.de input[type=text],.de input[type=number]{background:#17171b;color:#e5e6ea;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:4px 6px}
.de input[type=color]{width:26px;height:24px;padding:0;border:0;background:none;cursor:pointer}
.de-ctx{display:none;background:rgba(0,212,255,.07);border-bottom:1px solid rgba(0,212,255,.2)}.de-ctx.on{display:flex}
.de-ctx .lbl{color:#00d4ff;font-weight:600;margin-right:4px}
.de-find{display:none;align-items:center;gap:6px;padding:5px 8px;background:rgba(255,255,255,.05);border-bottom:1px solid rgba(255,255,255,.07);flex-wrap:wrap}.de-find.on{display:flex}
.de-scroll{flex:1;overflow:auto;background:#525257;padding:24px;position:relative}
.de-wrap{position:relative;width:794px;margin:0 auto}
.de-sheet{width:794px;min-height:1123px;background:#fff;box-shadow:0 6px 30px rgba(0,0,0,.45);padding:76px 84px;outline:none;color:#1a1a1a;background-image:repeating-linear-gradient(to bottom,#fff 0,#fff 1122px,#c8c8cf 1122px,#c8c8cf 1123px)}
.de-sheet img.de-sel{outline:2px solid #3b82f6;outline-offset:1px}
.de-sheet td.de-cur,.de-sheet th.de-cur{box-shadow:inset 0 0 0 2px rgba(59,130,246,.55)}
.de-handle{position:absolute;width:12px;height:12px;background:#3b82f6;border:2px solid #fff;border-radius:3px;cursor:nwse-resize;display:none;z-index:5}
.de-status{display:flex;justify-content:space-between;gap:12px;padding:4px 12px;background:rgba(0,0,0,.25);border-top:1px solid rgba(255,255,255,.07);color:#8a8d98;font-size:11px}
.de-modal{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:50}
.de-dlg{background:#2f2f35;border:1px solid rgba(255,255,255,.13);border-radius:12px;padding:16px;min-width:280px;max-width:92%;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.de-dlg h3{margin:0 0 10px;font-size:14px;color:#fff}.de-r{display:flex;align-items:center;gap:8px;margin:6px 0}.de-r>span{width:78px;color:#9a9da8}.de-r input[type=text],.de-r input[type=number],.de-r select{flex:1;min-width:0}
.de-dbt{display:flex;gap:6px;justify-content:flex-end;margin-top:14px}.de-hint{color:#9a9da8;font-size:11px;margin-top:8px;line-height:1.4}
@media print{.de-tb,.de-find,.de-status,.de-ctx{display:none}}`;

    const DE = { root: null, canvas: null, file: null, dir: [], fmt: 'bdoc', pending: null, range: null, img: null, zoom: 1, loading: false, title: '' };
    const alive = () => !!(DE.root && document.body.contains(DE.root));
    function injectStyle() { if (document.getElementById('de-style')) return; const s = document.createElement('style'); s.id = 'de-style'; s.textContent = DOC_CSS + EDITOR_CSS; document.head.appendChild(s); }

    window.documentEditorOpenFile = function (filename, dirPath, content) {
        const open = !!document.querySelector('.window[data-app="documenteditor"]');
        DE.pending = { filename, dir: (dirPath || []).slice(), content };
        openApp('documenteditor');
        if (open) setTimeout(() => { const w = document.querySelector('.window[data-app="documenteditor"]'); if (w) window.setupDocumentEditor(w); }, 50);
    };
    window.setupDocumentEditor = function (win) {
        injectStyle();
        const body = win.querySelector('.window-body');
        body.innerHTML = `<div class="de" tabindex="0">
  <div class="de-tb" data-s="file">
    <button class="de-b" data-a="new">${T('new')}</button><button class="de-b" data-a="open">${T('open')}</button>
    <button class="de-b pri" data-a="save">${T('save')}</button><button class="de-b" data-a="saveas">${T('saveas')}</button>
    <button class="de-b" data-a="export">${T('export')}…</button><button class="de-b" data-a="pdf" title="${esc(T('pdf_tip'))}">${T('pdf')}</button>
    <span class="de-sep"></span><button class="de-b" data-a="find" title="Ctrl+F">${ico('find', 15)} ${T('find')}</button>
    <span style="flex:1"></span>
    <button class="de-b" data-a="zout" title="${T('zoom')}">${ico('minus', 14)}</button><span data-s="zoomtxt" style="min-width:38px;text-align:center">100%</span><button class="de-b" data-a="zin" title="${T('zoom')}">${ico('plus', 14)}</button>
    <input type="file" style="display:none" data-f="open" accept=".docx,.pdf,.html,.htm,.txt,.md,.bdoc" /><input type="file" style="display:none" data-f="img" accept="image/*" />
  </div>
  <div class="de-tb" data-s="fmt">
    <select data-c="block" title="${tl('l.document_editor.style')}">${['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre'].map(v => `<option value="${v}">${T(v)}</option>`).join('')}</select>
    <select data-c="font" title="${T('font_theme')}">${['Segoe UI', 'Calibri', 'Arial', 'Georgia', 'Times New Roman', 'Verdana', 'Trebuchet MS', 'Courier New', 'Consolas', 'Comic Sans MS'].map(f => `<option value="${f}">${f}</option>`).join('')}</select>
    <button class="de-b" data-a="sizedn" title="${T('size')} −">${ico('minus', 12)}</button><select data-c="size" style="width:58px">${[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72].map(n => `<option value="${n}"${n === 15 ? '' : ''}>${n}</option>`).join('')}<option value="15" selected>15</option></select><button class="de-b" data-a="sizeup" title="${T('size')} +">${ico('plus', 12)}</button>
    <span class="de-sep"></span>
    <button class="de-b" data-cmd="bold" title="${esc(T('bold'))}"><b>B</b></button><button class="de-b" data-cmd="italic" title="${esc(T('italic'))}"><i>I</i></button><button class="de-b" data-cmd="underline" title="${esc(T('underline'))}"><u>U</u></button><button class="de-b" data-cmd="strikeThrough" title="${T('strike')}"><s>S</s></button>
    <button class="de-b" data-cmd="subscript" title="${T('sub')}">x<sub style="font-size:9px">2</sub></button><button class="de-b" data-cmd="superscript" title="${T('sup')}">x<sup style="font-size:9px">2</sup></button>
    <input type="color" data-c="color" value="#000000" title="${T('color')}" /><input type="color" data-c="hilite" value="#ffff00" title="${T('hl')}" />
    <span class="de-sep"></span>
    <button class="de-b" data-cmd="justifyLeft" title="${T('al')}">${ico('al')}</button><button class="de-b" data-cmd="justifyCenter" title="${T('ac')}">${ico('ac')}</button><button class="de-b" data-cmd="justifyRight" title="${T('ar')}">${ico('ar')}</button><button class="de-b" data-cmd="justifyFull" title="${T('aj')}">${ico('aj')}</button>
    <span class="de-sep"></span>
    <button class="de-b" data-cmd="insertUnorderedList" title="${T('ul')}">${ico('ul')}</button><button class="de-b" data-cmd="insertOrderedList" title="${T('ol')}">${ico('ol')}</button>
    <button class="de-b" data-cmd="outdent" title="${T('outdent')}">${ico('outdent')}</button><button class="de-b" data-cmd="indent" title="${T('indent')}">${ico('indent')}</button>
    <span class="de-sep"></span>
    <button class="de-b" data-a="link" title="${esc(T('link'))}">${ico('link')}</button><button class="de-b" data-a="table" title="${T('table')}">${ico('table')}</button><button class="de-b" data-a="image" title="${T('image')}">${ico('img')}</button>
    <button class="de-b" data-a="hr" title="${T('hr')}">${ico('hr')}</button><button class="de-b" data-a="pagebreak" title="${T('pagebreak')}">${ico('pb')}</button><button class="de-b" data-a="clear" title="${T('clear')}">${ico('clear')}</button>
    <span class="de-sep"></span>
    <button class="de-b" data-cmd="undo" title="${T('undo')} (Ctrl+Z)">${ico('undo')}</button><button class="de-b" data-cmd="redo" title="${T('redo')} (Ctrl+Y)">${ico('redo')}</button>
  </div>
  <div class="de-tb de-ctx" data-s="ctxtable"><span class="lbl">${T('table_tools')}</span>
    <button class="de-b" data-a="t_rowa">${T('r_above')}</button><button class="de-b" data-a="t_rowb">${T('r_below')}</button><button class="de-b" data-a="t_coll">${T('c_left')}</button><button class="de-b" data-a="t_colr">${T('c_right')}</button>
    <button class="de-b" data-a="t_rowd">${T('r_del')}</button><button class="de-b" data-a="t_cold">${T('c_del')}</button><button class="de-b" data-a="t_merge">${T('c_merge')}</button><button class="de-b" data-a="t_hdr">${T('t_hdr')}</button>
    <label style="display:inline-flex;align-items:center;gap:4px">${T('c_bg')} <input type="color" data-c="cellbg" value="#eef1f7" /></label><button class="de-b" data-a="t_del">${ico('trash', 14)} ${T('t_del')}</button></div>
  <div class="de-tb de-ctx" data-s="ctximg"><span class="lbl">${T('img_tools')}</span>
    ${[25, 50, 75, 100].map(p => `<button class="de-b" data-a="i_pct" data-v="${p}">${p}%</button>`).join('')}
    <label style="display:inline-flex;align-items:center;gap:4px">${T('width')} <input type="number" data-c="imgw" min="16" max="1600" style="width:70px" /> px</label>
    <button class="de-b" data-a="i_al" data-v="">${T('a_inline')}</button><button class="de-b" data-a="i_al" data-v="left">${T('a_left')}</button><button class="de-b" data-a="i_al" data-v="center">${T('a_center')}</button><button class="de-b" data-a="i_al" data-v="right">${T('a_right')}</button>
    <button class="de-b" data-a="i_del">${ico('trash', 14)} ${T('del')}</button></div>
  <div class="de-find" data-s="findbar"><input type="text" data-c="findq" placeholder="${esc(T('find_ph'))}" style="width:170px" /><input type="text" data-c="findr" placeholder="${esc(T('repl_ph'))}" style="width:170px" />
    <button class="de-b" data-a="f_next">${T('next')}</button><button class="de-b" data-a="f_rep">${T('replace')}</button><button class="de-b" data-a="f_all">${T('replace_all')}</button>
    <label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" data-c="findcase" />${T('match_case')}</label><span data-s="findinfo" style="color:#9a9da8"></span><span style="flex:1"></span><button class="de-b" data-a="f_close">${ico('x', 14)}</button></div>
  <div class="de-scroll" data-s="scroll"><div class="de-wrap" data-s="wrap"><div class="de-sheet de-doc" data-s="sheet" contenteditable="true" spellcheck="false"></div><div class="de-handle" data-s="handle"></div></div></div>
  <div class="de-status"><span data-s="name"></span><span data-s="count"></span></div>
</div>`;
        const root = body.querySelector('.de'); DE.root = root; DE.canvas = root.querySelector('[data-s="sheet"]');
        try { document.execCommand('styleWithCSS', false, true); } catch (e) { }
        bind(root);
        if (DE.pending) {
            const p = DE.pending; DE.pending = null; DE.file = p.filename; DE.dir = p.dir; loadContent(p.filename, p.content);
        } else { DE.file = null; DE.dir = []; DE.fmt = 'bdoc'; setHtml(`<p>${esc(T('start'))}</p>`); }
        updateName(); updateCount(); syncUI();
    };
    window.documentEditorSaveAs = () => saveDialog();
    window.documentEditorSaveOverwrite = () => saveOverwrite();

    function setHtml(html) { DE.canvas.innerHTML = html || '<p><br></p>'; DE.img = null; hideHandle(); updateCount(); }
    function updateName() { if (!alive()) return; DE.root.querySelector('[data-s="name"]').textContent = DE.file || DE.title || T('untitled'); }
    function updateCount() {
        if (!alive()) return; const t = DE.canvas.innerText.trim(), w = t ? t.split(/\s+/).length : 0, pg = Math.max(1, Math.ceil(DE.canvas.offsetHeight / 1123));
        DE.root.querySelector('[data-s="count"]').textContent = `${w} ${T('words')} · ${t.length} ${T('chars')} · ≈ ${pg} ${T('pages')}`;
    }
    const q = (s) => DE.root.querySelector(s);

    const extOf = (n) => ((n || '').split('.').pop() || '').toLowerCase();
    const isDataUrl = (c) => typeof c === 'string' && /^data:[^,]*,/.test(c);
    async function loadContent(name, content) {
        const ext = extOf(name); DE.fmt = ext === 'docx' ? 'docx' : ext === 'html' || ext === 'htm' ? 'html' : ext === 'txt' || ext === 'md' ? 'txt' : 'bdoc';
        try {
            if (ext === 'docx') {
                const u8 = isDataUrl(content) ? DocIO.dataUrlToU8(content).bytes : new TextEncoder().encode(content || '');
                setHtml(sanitizeHtml(await DocIO.docxToHtml(u8)));
            } else if (ext === 'pdf') {
                const u8 = isDataUrl(content) ? DocIO.dataUrlToU8(content).bytes : null; if (!u8) throw new Error('pdf');
                const h = await DocIO.pdfToHtml(u8); if (!h) { note('⚠️', T('pdf_empty'), '⚠️'); setHtml(`<p>${esc(T('start'))}</p>`); } else { setHtml(sanitizeHtml(h)); note('📄', T('pdf_info'), '📄'); }
                DE.file = null; DE.fmt = 'bdoc'; DE.title = name.replace(/\.pdf$/i, '');
            } else {
                let txt = isDataUrl(content) ? new TextDecoder().decode(DocIO.dataUrlToU8(content).bytes) : (content || '');
                setHtml(ext === 'txt' || ext === 'md' ? textToHtml(txt) : (txt ? sanitizeHtml(txt) : `<p>${esc(T('start'))}</p>`));
            }
        } catch (e) { console.warn(e); note('', T('imp_fail') + ': ' + (e && e.message ? e.message : ''), ''); setHtml(`<p>${esc(T('start'))}</p>`); }
        updateName(); updateCount(); syncUI();
    }
    async function importLocal(file) {
        const name = file.name, ext = extOf(name);
        if (ext === 'docx' || ext === 'pdf') { const buf = new Uint8Array(await file.arrayBuffer()); DE.file = null; DE.dir = []; await loadContent(name, DocIO.u8ToDataUrl(buf, 'application/octet-stream')); if (ext === 'docx') DE.title = name.replace(/\.docx$/i, ''); }
        else { const txt = await file.text(); DE.file = null; DE.dir = []; await loadContent(name, txt); DE.title = name.replace(/\.[^.]+$/, ''); DE.fmt = 'bdoc'; }
        updateName(); note('📄', `${T('imp_ok')}: ${name}`, '📄');
    }

    function currentTitle() { return (DE.file || DE.title || T('untitled')).replace(/\.[^.]+$/, ''); }
    function fullHtml() {
        return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(currentTitle())}</title><style>body{margin:0;background:#fff}.de-doc{max-width:794px;margin:0 auto;padding:40px 60px}${DOC_CSS.replace(/\.de-doc \.pagebreak::after\{[^}]*\}/, '')}@page{size:A4;margin:18mm}@media print{.de-doc{max-width:none;padding:0}.pagebreak{border:0!important;margin:0!important}}</style></head><body><div class="de-doc">${cleanForExport()}</div></body></html>`;
    }
    function cleanForExport() {
        const c = DE.canvas.cloneNode(true); c.querySelectorAll('.de-sel').forEach(i => i.classList.remove('de-sel')); c.querySelectorAll('.de-cur').forEach(i => i.classList.remove('de-cur'));
        c.querySelectorAll('[class=""]').forEach(e => e.removeAttribute('class')); return c.innerHTML;
    }
    async function buildOutput(fmt) {
        if (fmt === 'docx') { const u8 = await DocIO.exportDocx(cleanClone(), { title: currentTitle() }); return { data: DocIO.u8ToDataUrl(u8, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', binary: u8 }; }
        if (fmt === 'html') { const h = fullHtml(); return { data: h, mime: 'text/html' }; }
        if (fmt === 'txt') { const t = DE.canvas.innerText.replace(/\n{3,}/g, '\n\n'); return { data: t, mime: 'text/plain' }; }
        return { data: cleanForExport(), mime: 'text/html' };
    }
    function cleanClone() { const d = document.createElement('div'); d.innerHTML = cleanForExport(); return d; }
    function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    function modal(html, buttons) {
        const el = document.createElement('div'); el.className = 'de-modal'; el.innerHTML = `<div class="de-dlg">${html}<div class="de-dbt"></div></div>`;
        const bx = el.querySelector('.de-dbt');
        buttons.forEach(b => { const x = document.createElement('button'); x.className = 'de-b' + (b.primary ? ' pri' : ''); x.textContent = b.label; x.onclick = async () => { if (b.onClick && (await b.onClick(el)) === false) return; el.remove(); }; bx.appendChild(x); });
        DE.root.appendChild(el); const f = el.querySelector('input,select'); if (f) f.focus(); return el;
    }
    function saveDialog() {
        const base = currentTitle().replace(/"/g, '&quot;'), f0 = DE.fmt;
        const m = modal(`<h3>${T('export')}</h3><label class="de-r"><span>${T('name')}</span><input type="text" data-k="n" value="${base}" /></label>
          <label class="de-r"><span>${T('format')}</span><select data-k="f">${['bdoc', 'docx', 'html', 'txt'].map(f => `<option value="${f}"${f === f0 ? ' selected' : ''}>${T('f_' + f)}</option>`).join('')}</select></label>
          <div class="de-hint" data-k="hint"></div>`,
            [{ label: T('cancel') }, { label: T('to_files'), onClick: (el) => doSave(el, false) }, { label: T('download'), primary: true, onClick: (el) => doSave(el, true) }]);
        const f = m.querySelector('[data-k="f"]'), h = m.querySelector('[data-k="hint"]'); const u = () => { h.textContent = f.value === 'docx' ? T('docx_note') : ''; }; f.onchange = u; u();
    }
    async function doSave(el, dl) {
        const fmt = el.querySelector('[data-k="f"]').value, name = ((el.querySelector('[data-k="n"]').value || 'Belge').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '')) + '.' + fmt;
        try {
            const out = await buildOutput(fmt);
            if (dl) { download(out.binary ? new Blob([out.binary], { type: out.mime }) : new Blob([out.data], { type: out.mime + ';charset=utf-8' }), name); return; }
            const dir = VirtualFS.getCurrentDir(), un = (dir && typeof archiveUniqueName === 'function') ? archiveUniqueName(dir, name) : name;
            if (VirtualFS.createFile(un, out.data)) { DE.file = un; DE.dir = VirtualFS.currentPath.slice(); DE.fmt = fmt; note(T('saved'), un, '💾'); updateName(); const b = q('[data-a="save"]'); if (b) b.style.display = ''; if (typeof renderExplorer === 'function') renderExplorer(); }
            else note('❌', T('savefail'), '❌');
        } catch (e) { console.warn(e); note('', T('savefail'), ''); }
    }
    async function saveOverwrite() {
        if (!alive()) return; if (!DE.file) { saveDialog(); return; }
        try {
            const dir = (typeof explorerResolveDirNode === 'function' ? explorerResolveDirNode(DE.dir) : null) || VirtualFS.getCurrentDir();
            if (!dir || !dir.children[DE.file]) { note('❌', T('notfound'), '❌'); return; }
            const out = await buildOutput(DE.fmt), n = dir.children[DE.file]; n.content = out.data; n.size = VirtualFS.formatSize(String(out.data).length); n.modified = new Date().toISOString();
            VirtualFS.scheduleSave(); note(T('saved'), DE.file, '💾'); if (typeof renderExplorer === 'function') renderExplorer();
        } catch (e) { console.warn(e); note('', T('savefail'), ''); }
    }
    function printPdf() {
        const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
        fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { note('⚠️', T('savefail'), '⚠️'); } setTimeout(() => fr.remove(), 60000); };
        fr.srcdoc = fullHtml(); document.body.appendChild(fr);
    }

    function saveRange() { const s = getSelection(); if (s.rangeCount && DE.canvas && DE.canvas.contains(s.anchorNode)) DE.range = s.getRangeAt(0).cloneRange(); }
    function restoreRange() { if (!DE.range) return; DE.canvas.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(DE.range); }
    function cmd(c, v) { restoreRange(); try { document.execCommand('styleWithCSS', false, true); } catch (e) { } document.execCommand(c, false, v === undefined ? null : v); saveRange(); updateCount(); syncUI(); }
    function applyFontSize(px) {
        restoreRange(); try { document.execCommand('styleWithCSS', false, false); } catch (e) { }
        document.execCommand('fontSize', false, '7');
        DE.canvas.querySelectorAll('font[size="7"]').forEach(f => { const s = document.createElement('span'); s.style.fontSize = px + 'px'; while (f.firstChild) s.appendChild(f.firstChild); f.replaceWith(s); });
        try { document.execCommand('styleWithCSS', false, true); } catch (e) { } saveRange(); syncUI();
    }
    function curSize() { const s = getSelection(); if (!s.anchorNode) return 15; const el = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement; return el && DE.canvas.contains(el) ? Math.round(parseFloat(getComputedStyle(el).fontSize)) || 15 : 15; }
    function insertHtml(html) { restoreRange(); document.execCommand('insertHTML', false, html); saveRange(); updateCount(); syncUI(); }
    function cellOf(node) { let n = node; while (n && n !== DE.canvas) { if (n.nodeType === 1 && (n.tagName === 'TD' || n.tagName === 'TH')) return n; n = n.parentNode; } return null; }
    function curCell() { const s = getSelection(); if (s.anchorNode && DE.canvas.contains(s.anchorNode)) return cellOf(s.anchorNode); return DE.range ? cellOf(DE.range.startContainer) : null; }

    function syncUI() {
        if (!alive()) return; const sel = getSelection(); const inside = sel.anchorNode && DE.canvas.contains(sel.anchorNode);
        if (inside) {
            try {
                let b = (document.queryCommandValue('formatBlock') || 'p').toLowerCase().replace(/[<>]/g, ''); if (!/^(p|h[1-6]|blockquote|pre)$/.test(b)) b = 'p';
                q('[data-c="block"]').value = b;
                let ff = (document.queryCommandValue('fontName') || '').replace(/["']/g, '').split(',')[0].trim(); const fs = q('[data-c="font"]'); if ([...fs.options].some(o => o.value === ff)) fs.value = ff;
                const sz = curSize(), ss = q('[data-c="size"]'); if (![...ss.options].some(o => +o.value === sz)) { const o = document.createElement('option'); o.value = sz; o.textContent = sz; ss.appendChild(o); } ss.value = sz;
                DE.root.querySelectorAll('[data-cmd]').forEach(bn => { const c = bn.dataset.cmd; if (/^(bold|italic|underline|strikeThrough|subscript|superscript|justify.*|insert.*List)$/.test(c)) bn.classList.toggle('on', !!document.queryCommandState(c)); });
            } catch (e) { }
        }
        DE.canvas.querySelectorAll('.de-cur').forEach(x => x.classList.remove('de-cur'));
        const cell = inside ? cellOf(sel.anchorNode) : null; if (cell) cell.classList.add('de-cur');
        q('[data-s="ctxtable"]').classList.toggle('on', !!cell); q('[data-s="ctximg"]').classList.toggle('on', !!DE.img);
        if (DE.img) { q('[data-c="imgw"]').value = Math.round(DE.img.getBoundingClientRect().width / DE.zoom); placeHandle(); }
    }
    function selectImg(img) {
        if (DE.img) DE.img.classList.remove('de-sel'); DE.img = img || null;
        if (DE.img) { DE.img.classList.add('de-sel'); placeHandle(); } else hideHandle(); syncUI();
    }
    function placeHandle() {
        const h = q('[data-s="handle"]'); if (!DE.img || !h) return; const w = q('[data-s="wrap"]').getBoundingClientRect(), r = DE.img.getBoundingClientRect();
        h.style.display = 'block'; h.style.left = (r.right - w.left - 7) + 'px'; h.style.top = (r.bottom - w.top - 7) + 'px';
    }
    function hideHandle() { const h = DE.root && q('[data-s="handle"]'); if (h) h.style.display = 'none'; }
    function setZoom(z) { DE.zoom = clamp(z, 0.5, 2); const wrap = q('[data-s="wrap"]'); wrap.style.zoom = DE.zoom; q('[data-s="zoomtxt"]').textContent = Math.round(DE.zoom * 100) + '%'; placeHandle(); }

    const CELL_CSS = 'border:1px solid #999;padding:6px 8px;vertical-align:top;min-width:40px';
    function tableHtml(r, c, hdr) {
        let h = '<table style="border-collapse:collapse;width:100%"><tbody>';
        for (let i = 0; i < r; i++) { h += '<tr>'; for (let j = 0; j < c; j++) h += (hdr && i === 0) ? `<th style="${CELL_CSS};background-color:#eef1f7;text-align:left"><br></th>` : `<td style="${CELL_CSS}"><br></td>`; h += '</tr>'; }
        return h + '</tbody></table><p><br></p>';
    }
    function tableDialog() {
        saveRange();
        modal(`<h3>${T('t_title')}</h3><label class="de-r"><span>${T('rows')}</span><input type="number" data-k="r" min="1" max="50" value="3" /></label><label class="de-r"><span>${T('cols')}</span><input type="number" data-k="c" min="1" max="12" value="3" /></label>
          <label class="de-r"><span></span><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="h" checked />${T('t_head')}</label></label>`,
            [{ label: T('cancel') }, { label: T('insert'), primary: true, onClick: (el) => { insertHtml(tableHtml(clamp(+el.querySelector('[data-k="r"]').value | 0, 1, 50), clamp(+el.querySelector('[data-k="c"]').value | 0, 1, 12), el.querySelector('[data-k="h"]').checked)); } }]);
    }
    function colIndex(cell) { let i = 0; for (const c of cell.parentElement.cells) { if (c === cell) return i; i += c.colSpan; } return i; }
    function newCell(tag) { const c = document.createElement(tag || 'td'); c.setAttribute('style', CELL_CSS); c.innerHTML = '<br>'; return c; }
    function focusCell(row) { const c = row && row.cells[0]; if (!c) return; const r = document.createRange(); r.selectNodeContents(c); r.collapse(true); DE.canvas.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); saveRange(); }
    function tableOp(op, val) {
        const cell = curCell(); if (!cell) return; const row = cell.parentElement, tbl = cell.closest('table'), ri = row.rowIndex;
        if (op === 'rowa' || op === 'rowb') {
            const nr = tbl.insertRow(op === 'rowa' ? ri : ri + 1); let n = 0; for (const c of row.cells) n += c.colSpan; for (let i = 0; i < n; i++) nr.appendChild(newCell('td'));
        } else if (op === 'coll' || op === 'colr') {
            const ci = colIndex(cell) + (op === 'colr' ? cell.colSpan : 0);
            for (const r of tbl.rows) { let idx = 0, ref = null; for (const c of r.cells) { if (idx >= ci) { ref = c; break; } idx += c.colSpan; } const nc = newCell(r.cells[0] && r.cells[0].tagName === 'TH' && r.rowIndex === 0 ? 'th' : 'td'); if (nc.tagName === 'TH') nc.style.backgroundColor = '#eef1f7'; r.insertBefore(nc, ref); }
        } else if (op === 'rowd') { if (tbl.rows.length <= 1) tbl.remove(); else { tbl.deleteRow(ri); focusCell(tbl.rows[Math.min(ri, tbl.rows.length - 1)]); } }
        else if (op === 'cold') { const ci = colIndex(cell); for (const r of Array.prototype.slice.call(tbl.rows)) { let idx = 0; for (const c of Array.prototype.slice.call(r.cells)) { if (idx <= ci && ci < idx + c.colSpan) { if (c.colSpan > 1) c.colSpan--; else c.remove(); break; } idx += c.colSpan; } } if (!tbl.querySelector('td,th')) tbl.remove(); else focusCell(tbl.rows[Math.min(ri, tbl.rows.length - 1)]); }
        else if (op === 'del') tbl.remove();
        else if (op === 'merge') { const nx = cell.nextElementSibling; if (nx) { if (nx.textContent.trim()) { cell.appendChild(document.createElement('br')); while (nx.firstChild) cell.appendChild(nx.firstChild); } cell.colSpan = cell.colSpan + nx.colSpan; nx.remove(); } }
        else if (op === 'hdr') { const first = tbl.rows[0], toTh = first.cells[0].tagName !== 'TH'; Array.prototype.slice.call(first.cells).forEach(c => { const n = document.createElement(toTh ? 'th' : 'td'); n.setAttribute('style', c.getAttribute('style') || CELL_CSS); if (toTh && !n.style.backgroundColor) n.style.backgroundColor = '#eef1f7'; if (!toTh) n.style.backgroundColor = ''; if (c.colSpan > 1) n.colSpan = c.colSpan; while (c.firstChild) n.appendChild(c.firstChild); first.replaceChild(n, c); }); }
        else if (op === 'bg') { cell.style.backgroundColor = val; }
        updateCount(); syncUI();
    }

    function loadImageFile(file) {
        if (!file || !/^image\//.test(file.type)) return; const fr = new FileReader();
        fr.onload = () => {
            const im = new Image(); im.onload = () => {
                let w = im.naturalWidth, h = im.naturalHeight; const mx = 1600; if (Math.max(w, h) > mx) { const s = mx / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
                const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
                const url = c.toDataURL(file.type === 'image/png' || file.type === 'image/gif' ? 'image/png' : 'image/jpeg', 0.9);
                insertHtml(`<img src="${url}" style="max-width:100%;width:${Math.min(w, 600)}px;height:auto" alt="">`);
            }; im.src = fr.result;
        }; fr.readAsDataURL(file);
    }
    function alignImg(a) {
        if (!DE.img) return; const i = DE.img; i.removeAttribute('data-align');
        i.style.display = a ? 'block' : ''; i.style.marginLeft = a === 'center' || a === 'right' ? 'auto' : ''; i.style.marginRight = a === 'center' ? 'auto' : ''; if (a) i.setAttribute('data-align', a);
        placeHandle(); syncUI();
    }

    function findInfo(msg) { const el = q('[data-s="findinfo"]'); if (el) el.textContent = msg || ''; }
    function textNodes() { const w = document.createTreeWalker(DE.canvas, NodeFilter.SHOW_TEXT), a = []; let n; while ((n = w.nextNode())) a.push(n); return a; }
    function findNext() {
        const qv = q('[data-c="findq"]').value; if (!qv) return false; const cs = q('[data-c="findcase"]').checked; DE.canvas.focus({ preventScroll: true });
        const ok = window.find ? window.find(qv, cs, false, true, false, false, false) : false; if (!ok) findInfo('0'); else findInfo(''); saveRange(); return ok;
    }
    function replaceOne() {
        const qv = q('[data-c="findq"]').value, rv = q('[data-c="findr"]').value, cs = q('[data-c="findcase"]').checked, s = getSelection();
        if (qv && s.rangeCount && DE.canvas.contains(s.anchorNode) && (cs ? s.toString() === qv : s.toString().toLowerCase() === qv.toLowerCase())) document.execCommand('insertText', false, rv);
        findNext();
    }
    function replaceAll() {
        const qv = q('[data-c="findq"]').value, rv = q('[data-c="findr"]').value, cs = q('[data-c="findcase"]').checked; if (!qv) return;
        const re = new RegExp(qv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs ? 'g' : 'gi'); let n = 0;
        textNodes().forEach(t => { const v = t.nodeValue, r = v.replace(re, () => { n++; return rv; }); if (r !== v) t.nodeValue = r; });
        findInfo(`${n} ${T('replaced')}`); updateCount();
    }

    function bind(root) {
        const canvas = DE.canvas;
        root.addEventListener('mousedown', (e) => { if (e.target.closest('button[data-cmd],button[data-a]') && !e.target.closest('[data-s="findbar"]')) e.preventDefault(); });
        document.addEventListener('selectionchange', () => { if (!alive()) return; const s = getSelection(); if (s.anchorNode && canvas.contains(s.anchorNode)) { saveRange(); syncUI(); } });
        canvas.addEventListener('input', () => { updateCount(); if (DE.img && !canvas.contains(DE.img)) selectImg(null); else placeHandle(); });
        canvas.addEventListener('click', (e) => { if (e.target.tagName === 'IMG' && canvas.contains(e.target)) selectImg(e.target); else if (DE.img) selectImg(null); });
        canvas.addEventListener('keydown', (e) => {
            const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
            if (ctrl && k === 's') { e.preventDefault(); saveOverwrite(); }
            else if (ctrl && k === 'f') { e.preventDefault(); toggleFind(true); }
            else if (ctrl && k === 'k') { e.preventDefault(); linkDialog(); }
            else if (e.key === 'Tab') {
                const cell = curCell();
                if (cell) { e.preventDefault(); const cells = Array.prototype.slice.call(cell.closest('table').querySelectorAll('td,th')), i = cells.indexOf(cell), nx = e.shiftKey ? cells[i - 1] : cells[i + 1]; if (nx) { const r = document.createRange(); r.selectNodeContents(nx); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else if (!e.shiftKey) { tableOp('rowb'); const nc = cell.parentElement.nextElementSibling && cell.parentElement.nextElementSibling.cells[0]; if (nc) { const r = document.createRange(); r.selectNodeContents(nc); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } } }
                else { e.preventDefault(); document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;'); }
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && DE.img && canvas.contains(DE.img) && getSelection().isCollapsed === false && false) { }
        });
        canvas.addEventListener('paste', (e) => {
            const cd = e.clipboardData; if (!cd) return;
            for (const it of cd.items || []) if (it.type.startsWith('image/')) { e.preventDefault(); loadImageFile(it.getAsFile()); return; }
            const html = cd.getData('text/html');
            if (html) { e.preventDefault(); document.execCommand('insertHTML', false, sanitizeHtml(html)); updateCount(); }
        });
        canvas.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f && /^image\//.test(f.type)) { e.preventDefault(); saveRange(); loadImageFile(f); } });
        const h = q('[data-s="handle"]');
        h.addEventListener('pointerdown', (e) => {
            if (!DE.img) return; e.preventDefault(); h.setPointerCapture(e.pointerId); const img = DE.img, x0 = e.clientX, w0 = img.getBoundingClientRect().width / DE.zoom;
            const mv = (ev) => { img.style.width = clamp(Math.round(w0 + (ev.clientX - x0) / DE.zoom), 16, 1600) + 'px'; img.style.height = 'auto'; img.removeAttribute('width'); img.removeAttribute('height'); placeHandle(); q('[data-c="imgw"]').value = Math.round(img.getBoundingClientRect().width / DE.zoom); };
            const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); updateCount(); }; h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
        });
        q('[data-s="scroll"]').addEventListener('scroll', placeHandle);
        q('[data-s="scroll"]').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); setZoom(DE.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); } }, { passive: false });
        root.addEventListener('click', (e) => {
            const cm = e.target.closest('[data-cmd]'); if (cm) { cmd(cm.dataset.cmd); return; }
            const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a, v = a.dataset.v;
            const acts = {
                new: () => { DE.file = null; DE.dir = []; DE.fmt = 'bdoc'; DE.title = ''; setHtml(`<p>${esc(T('start'))}</p>`); updateName(); canvas.focus(); },
                open: () => q('[data-f="open"]').click(), save: saveOverwrite, saveas: saveDialog, export: saveDialog, pdf: printPdf, find: () => toggleFind(true),
                zin: () => setZoom(DE.zoom * 1.1), zout: () => setZoom(DE.zoom / 1.1),
                sizeup: () => applyFontSize(curSize() + (curSize() >= 24 ? 4 : 2)), sizedn: () => applyFontSize(Math.max(6, curSize() - (curSize() > 24 ? 4 : 2))),
                link: linkDialog, table: tableDialog, image: () => { saveRange(); q('[data-f="img"]').click(); }, hr: () => insertHtml('<hr><p><br></p>'),
                pagebreak: () => insertHtml('<div class="pagebreak" contenteditable="false" data-label="' + esc(T('pagebreak')) + '"></div><p><br></p>'),
                clear: () => { cmd('removeFormat'); cmd('formatBlock', 'p'); },
                t_rowa: () => tableOp('rowa'), t_rowb: () => tableOp('rowb'), t_coll: () => tableOp('coll'), t_colr: () => tableOp('colr'), t_rowd: () => tableOp('rowd'), t_cold: () => tableOp('cold'), t_merge: () => tableOp('merge'), t_hdr: () => tableOp('hdr'), t_del: () => tableOp('del'),
                i_pct: () => { if (DE.img) { DE.img.style.width = v + '%'; DE.img.style.height = 'auto'; placeHandle(); syncUI(); } }, i_al: () => alignImg(v), i_del: () => { if (DE.img) { DE.img.remove(); selectImg(null); updateCount(); } },
                f_next: findNext, f_rep: replaceOne, f_all: replaceAll, f_close: () => toggleFind(false)
            };
            if (acts[k]) acts[k]();
        });
        root.addEventListener('change', (e) => {
            const t = e.target, c = t.dataset && t.dataset.c, f = t.dataset && t.dataset.f;
            if (f && t.files && t.files[0]) { if (f === 'open') importLocal(t.files[0]); else loadImageFile(t.files[0]); t.value = ''; return; }
            if (c === 'block') cmd('formatBlock', t.value); else if (c === 'font') cmd('fontName', t.value); else if (c === 'size') applyFontSize(+t.value);
            else if (c === 'color') cmd('foreColor', t.value); else if (c === 'hilite') cmd('hiliteColor', t.value); else if (c === 'cellbg') tableOp('bg', t.value);
            else if (c === 'imgw' && DE.img) { DE.img.style.width = clamp(+t.value || 100, 16, 1600) + 'px'; DE.img.style.height = 'auto'; placeHandle(); }
        });
        root.addEventListener('keydown', (e) => { const c = e.target.dataset && e.target.dataset.c; if (e.key === 'Enter' && (c === 'findq' || c === 'findr')) { e.preventDefault(); findNext(); } else if (e.key === 'Escape' && q('[data-s="findbar"]').classList.contains('on')) toggleFind(false); });
    }
    function toggleFind(on) { const b = q('[data-s="findbar"]'); b.classList.toggle('on', on); if (on) { const i = q('[data-c="findq"]'), s = getSelection(); if (s.toString() && s.toString().length < 80) i.value = s.toString(); i.focus(); i.select(); } else DE.canvas.focus(); }
    function linkDialog() {
        saveRange(); const sel = DE.range ? DE.range.toString() : '';
        modal(`<h3>${T('link')}</h3><label class="de-r"><span>URL</span><input type="text" data-k="u" value="https://" /></label>${sel ? '' : `<label class="de-r"><span>${T('text')}</span><input type="text" data-k="t" /></label>`}`,
            [{ label: T('cancel') }, { label: T('apply'), primary: true, onClick: (el) => {
                const u = el.querySelector('[data-k="u"]').value.trim(); if (!/^(https?:\/\/|mailto:)/i.test(u)) { note('⚠️', T('link_bad'), '⚠️'); return false; }
                if (sel) cmd('createLink', u); else { const t = el.querySelector('[data-k="t"]'); insertHtml(`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc((t && t.value) || u)}</a>`); }
            } }]);
    }
    S.text = ['Metin', 'Text', 'Text', 'Texte'];
})();
