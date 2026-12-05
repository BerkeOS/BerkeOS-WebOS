(function () {
    'use strict';
    const W = 1280, H = 720;

    const S = {
        new: 'l.presentation.new', open: 'l.presentation.open', save: 'l.presentation.save',
        saveas: 'l.presentation.saveas', export: 'l.presentation.export',
        exp_html: 'l.presentation.exp_html',
        exp_pdf: 'l.presentation.exp_pdf', exp_png: 'l.presentation.exp_png',
        addslide: 'l.presentation.addslide', dup: 'l.presentation.dup', del: 'l.presentation.del',
        up: 'l.presentation.up', down: 'l.presentation.down',
        text: 'l.presentation.text', shape: 'l.presentation.shape', image: 'l.presentation.image',
        present: 'l.presentation.present', present_cur: 'l.presentation.present_cur',
        theme: 'l.presentation.theme', undo: 'l.presentation.undo', redo: 'l.presentation.redo',
        l_title: 'l.presentation.l_title', l_content: 'l.presentation.l_content',
        l_two: 'l.presentation.l_two', l_section: 'l.presentation.l_section',
        l_stats: 'l.presentation.l_stats', l_image: 'l.presentation.l_image',
        l_quote: 'l.presentation.l_quote', l_thanks: 'l.presentation.l_thanks', l_blank: 'l.presentation.l_blank',
        s_rect: 'l.presentation.s_rect', s_round: 'l.presentation.s_round',
        s_ellipse: 'l.presentation.s_ellipse', s_triangle: 'l.presentation.s_triangle',
        s_diamond: 'l.presentation.s_diamond', s_arrow: 'l.presentation.s_arrow',
        s_star: 'l.presentation.s_star', s_line: 'l.presentation.s_line',
        th_light: 'l.presentation.th_light', th_dark: 'l.presentation.th_dark', th_ocean: 'l.presentation.th_ocean',
        th_sunset: 'l.presentation.th_sunset', th_forest: 'l.presentation.th_forest',
        th_corporate: 'l.presentation.th_corporate', th_neon: 'l.presentation.th_neon', th_paper: 'l.presentation.th_paper',
        ph_title: 'l.presentation.ph_title',
        ph_sub: 'l.presentation.ph_sub',
        ph_heading: 'l.presentation.ph_heading',
        ph_bullets: 'l.presentation.ph_bullets',
        ph_col1: 'l.presentation.ph_col1',
        ph_col2: 'l.presentation.ph_col2',
        ph_sec: 'l.presentation.ph_sec', ph_secsub: 'l.presentation.ph_secsub',
        ph_l1: 'l.presentation.ph_l1', ph_l2: 'l.presentation.ph_l2',
        ph_l3: 'l.presentation.ph_l3',
        ph_image: 'l.presentation.ph_image',
        ph_quote: 'l.presentation.ph_quote',
        ph_author: 'l.presentation.ph_author', ph_thanks: 'l.presentation.ph_thanks',
        ph_thanks_sub: 'l.presentation.ph_thanks_sub', ph_text: 'l.presentation.ph_text',
        tpl_title: 'l.presentation.tpl_title', tpl_blank: 'l.presentation.tpl_blank',
        tpl_pick: 'l.presentation.tpl_pick', cancel: 'l.presentation.cancel',
        untitled: 'l.presentation.untitled',
        notes: 'l.presentation.notes',
        bg: 'l.presentation.bg', reset: 'l.presentation.reset',
        trans: 'l.presentation.trans', tr_none: 'l.presentation.tr_none', tr_fade: 'l.presentation.tr_fade',
        tr_slide: 'l.presentation.tr_slide', tr_zoom: 'l.presentation.tr_zoom', apply_all: 'l.presentation.apply_all',
        pos: 'l.presentation.pos', font: 'l.presentation.font',
        th_font: 'l.presentation.th_font', bd_font: 'l.presentation.bd_font',
        size: 'l.presentation.size', color: 'l.presentation.color', fill: 'l.presentation.fill',
        nofill: 'l.presentation.nofill', stroke: 'l.presentation.stroke', width: 'l.presentation.width',
        opacity: 'l.presentation.opacity', rot: 'l.presentation.rot', lineh: 'l.presentation.lineh',
        fit: 'l.presentation.fit', contain: 'l.presentation.contain', cover: 'l.presentation.cover',
        front: 'l.presentation.front', back: 'l.presentation.back',
        align: 'l.presentation.align', tshape: 'l.presentation.tshape',
        txtalign: 'l.presentation.txtalign', saved: 'l.presentation.saved',
        savefail: 'l.presentation.savefail',
        fname: 'l.presentation.fname', notfound: 'l.presentation.notfound',
        badfile: 'l.presentation.badfile',
        slide: 'l.presentation.slide', multi: 'l.presentation.multi',
        hint: 'l.presentation.hint',
        end: 'l.presentation.end', pngfail: 'l.presentation.pngfail',
        bold: 'l.presentation.bold', italic: 'l.presentation.italic', underline: 'l.presentation.underline'
    };
    const T = (k) => { const a = S[k]; return a ? tl(a) : k; };
    const note = (a, b, i) => { try { if (typeof showNotification === 'function') showNotification(a, b || '', i || '📽️', true); } catch (e) { } };

    const SANS = "'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif", ROUND = "'Trebuchet MS','Segoe UI',sans-serif", MONO = "'Courier New',Consolas,monospace";
    const THEMES = {
        light: { bg: '#ffffff', text: '#1f2937', muted: '#6b7280', accent: '#2563eb', card: '#e5e7eb', tf: SANS, bf: SANS, ta: 'left', deco: 'bar' },
        dark: { bg: 'linear-gradient(135deg,#0f172a,#1e293b)', text: '#f1f5f9', muted: '#94a3b8', accent: '#38bdf8', card: '#1e293b', tf: SANS, bf: SANS, ta: 'left', deco: 'bar' },
        ocean: { bg: 'linear-gradient(135deg,#0c4a6e,#0e7490 60%,#14b8a6)', text: '#ffffff', muted: '#cffafe', accent: '#fde047', card: 'rgba(255,255,255,.16)', tf: ROUND, bf: SANS, ta: 'center', deco: 'bar' },
        sunset: { bg: 'linear-gradient(135deg,#7c2d12,#be185d 55%,#f97316)', text: '#ffffff', muted: '#fed7aa', accent: '#fde68a', card: 'rgba(255,255,255,.16)', tf: ROUND, bf: SANS, ta: 'center', deco: 'bar' },
        forest: { bg: '#f0fdf4', text: '#14532d', muted: '#4d7c5a', accent: '#16a34a', card: '#dcfce7', tf: SERIF, bf: SANS, ta: 'left', deco: 'band' },
        corporate: { bg: '#ffffff', text: '#0f172a', muted: '#64748b', accent: '#1d4ed8', card: '#eff6ff', tf: SANS, bf: SANS, ta: 'left', deco: 'band' },
        neon: { bg: '#09090b', text: '#fafafa', muted: '#a1a1aa', accent: '#22d3ee', card: '#18181b', tf: MONO, bf: SANS, ta: 'center', deco: 'bar' },
        paper: { bg: '#fdf6e3', text: '#3b2f1e', muted: '#8a7a5c', accent: '#b45309', card: '#f3e8c8', tf: SERIF, bf: SERIF, ta: 'left', deco: 'bar' }
    };
    const THEME_IDS = Object.keys(THEMES);
    const FONTS = ['Arial', 'Georgia', 'Times New Roman', 'Verdana', 'Trebuchet MS', 'Courier New', 'Comic Sans MS', 'Impact'];
    const GRADS = ['linear-gradient(135deg,#0f172a,#1e3a8a)', 'linear-gradient(135deg,#7c2d12,#f97316)', 'linear-gradient(135deg,#14532d,#4ade80)', 'linear-gradient(135deg,#581c87,#ec4899)', 'linear-gradient(135deg,#111827,#6b7280)', 'linear-gradient(135deg,#fef3c7,#fde68a)'];
    const LAYOUTS = ['title', 'content', 'two', 'section', 'stats', 'image', 'quote', 'thanks', 'blank'];
    const SHAPES = ['rect', 'round', 'ellipse', 'triangle', 'diamond', 'arrow', 'star', 'line'];
    const TEMPLATES = [
        { id: 'blank', th: 'light', n: 'tpl_blank', sl: ['title'] },
        { id: 'dark', th: 'dark', n: 'th_dark', sl: ['title', 'content', 'two', 'stats', 'quote', 'thanks'] },
        { id: 'light', th: 'light', n: 'th_light', sl: ['title', 'content', 'image', 'section', 'thanks'] },
        { id: 'ocean', th: 'ocean', n: 'th_ocean', sl: ['title', 'content', 'stats', 'quote', 'thanks'] },
        { id: 'sunset', th: 'sunset', n: 'th_sunset', sl: ['title', 'section', 'content', 'image', 'thanks'] },
        { id: 'forest', th: 'forest', n: 'th_forest', sl: ['title', 'content', 'two', 'stats', 'thanks'] },
        { id: 'corporate', th: 'corporate', n: 'th_corporate', sl: ['title', 'content', 'stats', 'two', 'section', 'thanks'] },
        { id: 'neon', th: 'neon', n: 'th_neon', sl: ['title', 'content', 'stats', 'quote', 'thanks'] },
        { id: 'paper', th: 'paper', n: 'th_paper', sl: ['title', 'content', 'quote', 'image', 'thanks'] }
    ];

    let uidn = 0;
    const nid = () => 'e' + (++uidn).toString(36) + Math.random().toString(36).slice(2, 6);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
    const theme = (d) => THEMES[d.theme] || THEMES.light;
    const rc = (d, v) => (typeof v === 'string' && v[0] === '@') ? (theme(d)[v.slice(1)] || '#000000') : v;
    const fontFam = (d, f) => f === '@title' ? theme(d).tf : (!f || f === '@body') ? theme(d).bf : "'" + f + "',sans-serif";
    const hexOf = (c) => { c = String(c || ''); if (/^#[0-9a-f]{6}$/i.test(c)) return c; if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return '#000000'; };
    const ICONS = {
        undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
        al: '<path d="M3 6h18M3 12h12M3 18h16"/>', ac: '<path d="M3 6h18M6 12h12M4 18h16"/>', ar: '<path d="M3 6h18M9 12h12M5 18h16"/>',
        vt: '<path d="M4 4h16M9 9h6v11H9z"/>', vm: '<path d="M4 12h16M9 6h6v12H9z"/>', vb: '<path d="M4 20h16M9 4h6v11H9z"/>',
        play: '<path d="M6 4l14 8-14 8z" fill="currentColor"/>', prev: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>',
        notes: '<path d="M4 4h16v12H8l-4 4z"/>', fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
        plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
        up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
        img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'
    };
    const ico = (n, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;

    const TX = (o) => Object.assign({ id: nid(), type: 'text', x: 80, y: 60, w: 600, h: 100, text: '', size: 30, color: '@text', font: '@body', bold: false, italic: false, underline: false, align: 'left', valign: 'top', lh: 1.25, opacity: 1, rot: 0 }, o);
    const SH = (o) => Object.assign({ id: nid(), type: 'shape', shape: 'rect', x: 0, y: 0, w: 100, h: 100, fill: '@accent', stroke: 'none', sw: 0, opacity: 1, rot: 0, text: '', size: 28, color: '#ffffff', font: '@body', bold: false, italic: false, underline: false, align: 'center', valign: 'middle', lh: 1.2 }, o);
    const IM = (o) => Object.assign({ id: nid(), type: 'image', src: '', x: 100, y: 100, w: 400, h: 300, fit: 'contain', opacity: 1, rot: 0 }, o);

    function layoutEls(d, layout) {
        const t = theme(d), ta = t.ta, cx = ta === 'center', out = [];
        if (t.deco === 'band') out.push(SH({ x: 0, y: 0, w: 24, h: H, fill: '@accent' }));
        const bar = (x, y) => { if (t.deco === 'bar') out.push(SH({ x, y, w: 120, h: 8, fill: '@accent' })); };
        const head = () => { out.push(TX({ x: 80, y: 50, w: 1120, h: 100, text: T('ph_heading'), size: 52, bold: true, font: '@title', align: ta, valign: 'middle' })); bar(cx ? 580 : 80, 156); };
        if (layout === 'title') {
            out.push(TX({ x: 100, y: 200, w: 1080, h: 190, text: T('ph_title'), size: 80, bold: true, font: '@title', align: ta, valign: 'bottom', lh: 1.1 }));
            bar(cx ? 580 : 100, 410);
            out.push(TX({ x: 100, y: 440, w: 1080, h: 90, text: T('ph_sub'), size: 34, color: '@muted', align: ta }));
        } else if (layout === 'content') {
            head(); out.push(TX({ x: 80, y: 190, w: 1120, h: 470, text: T('ph_bullets'), size: 34, lh: 1.5 }));
        } else if (layout === 'two') {
            head(); out.push(TX({ x: 80, y: 190, w: 540, h: 470, text: T('ph_col1'), size: 30, lh: 1.5 }), TX({ x: 660, y: 190, w: 540, h: 470, text: T('ph_col2'), size: 30, lh: 1.5 }));
        } else if (layout === 'section') {
            out.push(TX({ x: 100, y: 240, w: 1080, h: 150, text: T('ph_sec'), size: 76, bold: true, font: '@title', align: ta, valign: 'bottom' }));
            bar(cx ? 580 : 100, 408); out.push(TX({ x: 100, y: 440, w: 1080, h: 80, text: T('ph_secsub'), size: 32, color: '@muted', align: ta }));
        } else if (layout === 'stats') {
            head();
            ['120+', '24', '38%'].forEach((n, i) => {
                const x = 80 + i * 380;
                out.push(SH({ x, y: 210, w: 360, h: 330, shape: 'round', fill: '@card' }));
                out.push(TX({ x, y: 250, w: 360, h: 140, text: n, size: 100, bold: true, color: '@accent', font: '@title', align: 'center', valign: 'middle' }));
                out.push(TX({ x: x + 20, y: 400, w: 320, h: 100, text: T('ph_l' + (i + 1)), size: 30, color: '@muted', align: 'center' }));
            });
        } else if (layout === 'image') {
            head(); out.push(TX({ x: 80, y: 190, w: 540, h: 470, text: T('ph_bullets'), size: 30, lh: 1.5 }));
            out.push(SH({ x: 660, y: 190, w: 540, h: 470, shape: 'round', fill: '@card', text: T('ph_image'), color: '@muted', size: 30 }));
        } else if (layout === 'quote') {
            out.push(TX({ x: 120, y: 40, w: 300, h: 240, text: '“', size: 260, color: '@accent', font: '@title', opacity: 0.6, lh: 1 }));
            out.push(TX({ x: 140, y: 200, w: 1000, h: 280, text: T('ph_quote'), size: 56, italic: true, font: '@title', align: 'center', valign: 'middle', lh: 1.3 }));
            out.push(TX({ x: 140, y: 500, w: 1000, h: 60, text: T('ph_author'), size: 30, color: '@accent', align: 'center' }));
        } else if (layout === 'thanks') {
            out.push(TX({ x: 100, y: 230, w: 1080, h: 160, text: T('ph_thanks'), size: 96, bold: true, font: '@title', align: 'center', valign: 'bottom' }));
            bar(580, 410); out.push(TX({ x: 100, y: 440, w: 1080, h: 80, text: T('ph_thanks_sub'), size: 34, color: '@muted', align: 'center' }));
        }
        return out;
    }
    const mkSlide = (d, layout) => ({ id: nid(), bg: '@bg', notes: '', tr: 'fade', els: layoutEls(d, layout) });
    function buildDeck(tplId) {
        const tp = TEMPLATES.find(x => x.id === tplId) || TEMPLATES[0];
        const d = { format: 'berkeos-slides', v: 1, title: T('untitled'), theme: tp.th, assets: {}, slides: [] };
        d.slides = tp.sl.map(l => mkSlide(d, l));
        return d;
    }

    const SLIDE_CSS = `.pz-slide{position:relative;width:1280px;height:720px;overflow:hidden;box-sizing:border-box}
.pz-el{position:absolute;box-sizing:border-box}
.pz-tx{width:100%;height:100%;display:flex;flex-direction:column;white-space:pre-wrap;word-break:break-word;box-sizing:border-box}
.pz-el svg{position:absolute;left:0;top:0;overflow:visible}`;
    function textCss(d, e) {
        return `font-family:${fontFam(d, e.font)};font-size:${e.size}px;color:${rc(d, e.color)};font-weight:${e.bold ? 700 : 400};font-style:${e.italic ? 'italic' : 'normal'};text-decoration:${e.underline ? 'underline' : 'none'};text-align:${e.align};line-height:${e.lh};justify-content:${e.valign === 'middle' ? 'center' : e.valign === 'bottom' ? 'flex-end' : 'flex-start'};`;
    }
    function shapeSVG(d, e) {
        const w = e.w, h = e.h, sw = e.sw || 0, p = sw / 2, f = e.fill === 'none' ? 'none' : rc(d, e.fill), s = (e.stroke === 'none' || !sw) ? 'none' : rc(d, e.stroke);
        const at = `fill="${esc(f)}" stroke="${esc(s)}" stroke-width="${sw}" stroke-linejoin="round"`;
        let g = '';
        if (e.shape === 'rect') g = `<rect x="${p}" y="${p}" width="${Math.max(0, w - sw)}" height="${Math.max(0, h - sw)}" ${at}/>`;
        else if (e.shape === 'round') { const r = Math.min(w, h) * 0.18; g = `<rect x="${p}" y="${p}" width="${Math.max(0, w - sw)}" height="${Math.max(0, h - sw)}" rx="${r}" ry="${r}" ${at}/>`; }
        else if (e.shape === 'ellipse') g = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${Math.max(0, w / 2 - p)}" ry="${Math.max(0, h / 2 - p)}" ${at}/>`;
        else if (e.shape === 'triangle') g = `<polygon points="${w / 2},${p} ${p},${h - p} ${w - p},${h - p}" ${at}/>`;
        else if (e.shape === 'diamond') g = `<polygon points="${w / 2},${p} ${w - p},${h / 2} ${w / 2},${h - p} ${p},${h / 2}" ${at}/>`;
        else if (e.shape === 'arrow') { const P = [[0, 30], [60, 30], [60, 0], [100, 50], [60, 100], [60, 70], [0, 70]].map(q => (q[0] * w / 100) + ',' + (q[1] * h / 100)).join(' '); g = `<polygon points="${P}" ${at}/>`; }
        else if (e.shape === 'star') { const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 50, a = -Math.PI / 2 + i * Math.PI / 5; pts.push((w * (50 + r * Math.cos(a)) / 100).toFixed(1) + ',' + (h * (50 + r * Math.sin(a)) / 100).toFixed(1)); } g = `<polygon points="${pts.join(' ')}" ${at}/>`; }
        else if (e.shape === 'line') g = `<line x1="${p}" y1="${h / 2}" x2="${w - p}" y2="${h / 2}" stroke="${esc(f)}" stroke-width="${Math.max(1, sw || h)}" stroke-linecap="round"/>`;
        return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${g}</svg>`;
    }
    function elHTML(d, e) {
        let st = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;opacity:${e.opacity == null ? 1 : e.opacity};`;
        if (e.rot) st += `transform:rotate(${e.rot}deg);`;
        let inner = '';
        if (e.type === 'text') inner = `<div class="pz-tx" style="${esc(textCss(d, e))}">${esc(e.text)}</div>`;
        else if (e.type === 'shape') inner = shapeSVG(d, e) + (e.text ? `<div class="pz-tx" style="position:relative;padding:14px;${esc(textCss(d, e))}">${esc(e.text)}</div>` : '');
        else if (e.type === 'image') inner = `<img src="${esc(d.assets[e.src] || e.src)}" alt="" style="width:100%;height:100%;object-fit:${e.fit === 'cover' ? 'cover' : 'contain'};display:block;pointer-events:none;-webkit-user-drag:none" />`;
        return `<div class="pz-el" data-eid="${e.id}" data-t="${e.type}" style="${esc(st)}">${inner}</div>`;
    }
    function slideHTML(d, s) {
        const bg = (s.bg && s.bg !== '@bg') ? s.bg : theme(d).bg;
        return `<div class="pz-slide" style="background:${esc(bg)}">${s.els.map(e => elHTML(d, e)).join('')}</div>`;
    }

    function makePlayer(root, opt) {
        opt = opt || {};
        const stage = root.querySelector('.pz-pstage'), secs = [].slice.call(root.querySelectorAll('.pz-sec'));
        const cnt = root.querySelector('.pz-pcnt'), nt = root.querySelector('.pz-pnotes'), ctl = root.querySelector('.pz-pctl');
        let i = -1, cur = null, idle = 0, black = false, notesOn = false;
        function fit() { const k = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = 'translate(-50%,-50%) scale(' + k + ')'; }
        function show(n, dir) {
            if (n < 0 || n >= secs.length || n === i) return;
            const old = cur, el = secs[n], tr = el.getAttribute('data-tr') || 'fade';
            dir = dir || (n > i ? 1 : -1);
            secs.forEach(function (s) { if (s !== old) s.style.display = 'none'; });
            el.style.display = 'block'; i = n; cur = el;
            if (old && old !== el) {
                if (tr === 'none' || !el.animate) old.style.display = 'none';
                else {
                    let a, b;
                    if (tr === 'slide') { a = [{ transform: 'translateX(' + (dir * 100) + '%)' }, { transform: 'none' }]; b = [{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (-dir * 30) + '%)', opacity: 0 }]; }
                    else if (tr === 'zoom') { a = [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }]; b = [{ opacity: 1 }, { opacity: 0 }]; }
                    else { a = [{ opacity: 0 }, { opacity: 1 }]; b = [{ opacity: 1 }, { opacity: 0 }]; }
                    el.animate(a, { duration: 450, easing: 'ease' });
                    const oa = old.animate(b, { duration: 450, easing: 'ease' });
                    oa.onfinish = function () { if (cur !== old) old.style.display = 'none'; };
                }
            }
            cnt.textContent = (n + 1) + ' / ' + secs.length;
            nt.textContent = el.getAttribute('data-n') || '';
            nt.style.display = (notesOn && nt.textContent) ? 'block' : 'none';
        }
        function next() { if (i < secs.length - 1) show(i + 1, 1); else if (opt.onEnd) opt.onEnd(); }
        function prev() { if (i > 0) show(i - 1, -1); }
        function fs() { try { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen(); } catch (e) { } }
        function wake() { root.classList.remove('pz-idle'); clearTimeout(idle); idle = setTimeout(function () { root.classList.add('pz-idle'); }, 2600); }
        function key(e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const k = e.key; let used = true;
            if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') next();
            else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') prev();
            else if (k === 'Home') show(0, -1); else if (k === 'End') show(secs.length - 1, 1);
            else if (k === 'Escape') { if (opt.onExit) opt.onExit(); }
            else if (k === 'f' || k === 'F') fs();
            else if (k === 'n' || k === 'N') { notesOn = !notesOn; nt.style.display = (notesOn && nt.textContent) ? 'block' : 'none'; }
            else if (k === 'b' || k === 'B' || k === '.') { black = !black; stage.style.visibility = black ? 'hidden' : 'visible'; }
            else used = false;
            if (used) { e.preventDefault(); e.stopPropagation(); }
            wake();
        }
        let sx = 0, sy = 0, moved = false;
        root.addEventListener('pointerdown', function (e) { if (e.target.closest('.pz-pctl')) return; sx = e.clientX; sy = e.clientY; moved = false; });
        root.addEventListener('pointerup', function (e) {
            if (e.target.closest('.pz-pctl')) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); }
            else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && e.button === 0) next();
        });
        root.addEventListener('contextmenu', function (e) { e.preventDefault(); prev(); });
        root.addEventListener('pointermove', wake);
        ctl.addEventListener('click', function (e) {
            const b = e.target.closest('[data-pa]'); if (!b) return; e.stopPropagation();
            const a = b.getAttribute('data-pa');
            if (a === 'next') next(); else if (a === 'prev') prev(); else if (a === 'fs') fs();
            else if (a === 'notes') { notesOn = !notesOn; nt.style.display = (notesOn && nt.textContent) ? 'block' : 'none'; }
            else if (a === 'exit') { if (opt.onExit) opt.onExit(); else if (document.fullscreenElement) document.exitFullscreen(); }
        });
        document.addEventListener('keydown', key, true);
        window.addEventListener('resize', fit);
        fit(); wake(); show(Math.max(0, Math.min(secs.length - 1, opt.start || 0)), 1);
        return { destroy: function () { document.removeEventListener('keydown', key, true); window.removeEventListener('resize', fit); clearTimeout(idle); }, fit: fit, go: show };
    }
    const PLAYER_CSS = `.pz-pres{position:fixed;inset:0;background:#000;overflow:hidden;z-index:2147483000;user-select:none;cursor:default}
.pz-pres.pz-idle{cursor:none}
.pz-pstage{position:absolute;left:50%;top:50%;width:1280px;height:720px;overflow:hidden;transform-origin:center center}
.pz-sec{position:absolute;inset:0;display:none}
.pz-pnotes{position:absolute;left:0;right:0;bottom:0;padding:14px 24px 64px;background:rgba(0,0,0,.78);color:#fff;font:18px/1.45 'Segoe UI',Arial,sans-serif;display:none;white-space:pre-wrap;max-height:35%;overflow:auto}
.pz-pctl{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px 10px;border-radius:12px;background:rgba(20,20,24,.82);color:#fff;font:13px 'Segoe UI',Arial,sans-serif;transition:opacity .3s}
.pz-pres.pz-idle .pz-pctl{opacity:0;pointer-events:none}
.pz-pctl button{width:34px;height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.pz-pctl button:hover{background:rgba(255,255,255,.22)}.pz-pcnt{min-width:58px;text-align:center}`;

    const EDITOR_CSS = `.pz{display:flex;flex-direction:column;height:100%;background:#17171b;color:#dcdde2;font-size:12px;outline:none;position:relative;user-select:none}
.pz *{box-sizing:border-box}.pz button,.pz select,.pz input,.pz textarea{font-family:inherit;font-size:12px}
.pz-bar{display:flex;align-items:center;gap:4px;padding:6px 8px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.07);flex-wrap:wrap}
.pz-b{padding:5px 9px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);border-radius:6px;color:#d6d8de;cursor:pointer;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.pz-b:hover{background:rgba(255,255,255,.14)}.pz-b[disabled]{opacity:.35;cursor:default}.pz-b.on{background:rgba(0,212,255,.22);color:#00d4ff;border-color:rgba(0,212,255,.4)}
.pz-b.pri{background:rgba(0,212,255,.16);color:#00d4ff;border-color:rgba(0,212,255,.38)}
.pz-sep{width:1px;height:20px;background:rgba(255,255,255,.1);margin:0 3px}
.pz select,.pz input[type=text],.pz input[type=number]{background:#101013;color:#e5e6ea;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:4px 6px}
.pz-ti{width:170px}
.pz-main{flex:1;min-height:0;display:flex}
.pz-thumbs{width:190px;flex:none;overflow:auto;padding:8px;background:rgba(255,255,255,.03);border-right:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:8px}
.pz-th{display:flex;gap:6px;align-items:flex-start;padding:4px;border-radius:8px;border:2px solid transparent;cursor:pointer}
.pz-th.on{border-color:#00d4ff;background:rgba(0,212,255,.08)}.pz-th.over{border-top-color:#f59e0b}
.pz-th .n{width:14px;text-align:right;color:#8a8d98;padding-top:2px}
.pz-thv{width:150px;height:84.4px;overflow:hidden;position:relative;border-radius:4px;box-shadow:0 1px 6px rgba(0,0,0,.5);flex:none}
.pz-thin{position:absolute;left:0;top:0;width:1280px;height:720px;transform:scale(.1172);transform-origin:0 0;pointer-events:none}
.pz-center{flex:1;min-width:0;display:flex;flex-direction:column}
.pz-stagebox{flex:1;min-height:0;position:relative;overflow:hidden;background:#222228}
.pz-stagewrap{position:absolute}
.pz-stage{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;box-shadow:0 10px 40px rgba(0,0,0,.55);touch-action:none;background:#fff}
.pz-host{position:absolute;inset:0}.pz-ovl{position:absolute;inset:0;pointer-events:none}
.pz-sb{position:absolute;border:solid #3b82f6;pointer-events:none}
.pz-h{position:absolute;background:#fff;border:solid #3b82f6;border-radius:2px;pointer-events:auto}
.pz-h[data-h=nw],.pz-h[data-h=se]{cursor:nwse-resize}.pz-h[data-h=ne],.pz-h[data-h=sw]{cursor:nesw-resize}.pz-h[data-h=n],.pz-h[data-h=s]{cursor:ns-resize}.pz-h[data-h=e],.pz-h[data-h=w]{cursor:ew-resize}
.pz-h.pz-rot{border-radius:50%;cursor:grab;background:#3b82f6}
.pz-g{position:absolute;background:#f43f5e;pointer-events:none}
.pz-mq{position:absolute;border:1px dashed #3b82f6;background:rgba(59,130,246,.12);pointer-events:none}
.pz-edit{position:absolute;pointer-events:auto;background:transparent;border:0;outline:2px solid #3b82f6;resize:none;margin:0;padding:0;overflow:hidden;white-space:pre-wrap;word-break:break-word;display:block}
.pz-notes{height:70px;flex:none;border-top:1px solid rgba(255,255,255,.07);padding:6px 8px;background:rgba(255,255,255,.03)}
.pz-notes textarea{width:100%;height:100%;resize:none;background:#101013;color:#dcdde2;border:1px solid rgba(255,255,255,.12);border-radius:6px;padding:6px;user-select:text}
.pz-props{width:238px;flex:none;overflow:auto;padding:8px;background:rgba(255,255,255,.03);border-left:1px solid rgba(255,255,255,.07)}
.pz-props h4{margin:10px 0 5px;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#8a8d98;font-weight:600}.pz-props h4:first-child{margin-top:0}
.pz-r{display:flex;align-items:center;gap:6px;margin:4px 0}.pz-r>span{width:70px;color:#9a9da8;flex:none}.pz-r input[type=number],.pz-r select{flex:1;min-width:0}.pz-r input[type=range]{flex:1;min-width:0}.pz-r input[type=color]{width:34px;height:24px;padding:0;border:0;background:none;cursor:pointer}
.pz-g2{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.pz-g2 .pz-b{justify-content:center;padding:5px 2px}
.pz-g3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.pz-g3 .pz-b{justify-content:center;padding:5px 2px}
.pz-sw{display:flex;flex-wrap:wrap;gap:4px}.pz-sw i{width:26px;height:16px;border-radius:4px;border:1px solid rgba(255,255,255,.25);cursor:pointer}
.pz-status{display:flex;gap:14px;padding:4px 10px;background:rgba(0,0,0,.35);border-top:1px solid rgba(255,255,255,.07);color:#8a8d98;font-size:11px}
.pz-modal{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:50}
.pz-dlg{background:#2a2a30;border:1px solid rgba(255,255,255,.13);border-radius:12px;padding:16px;max-width:94%;max-height:92%;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.pz-dlg h3{margin:0 0 4px;font-size:15px;color:#fff}.pz-dlg p{margin:0 0 12px;color:#9a9da8}
.pz-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.pz-card{cursor:pointer;border-radius:10px;padding:6px;border:2px solid transparent;background:rgba(255,255,255,.04);text-align:center}
.pz-card:hover{border-color:#00d4ff}.pz-card .pv{width:210px;height:118px;position:relative;overflow:hidden;border-radius:6px;margin:0 auto 6px}
.pz-card .pv>div{position:absolute;left:0;top:0;width:1280px;height:720px;transform:scale(.164);transform-origin:0 0}
.pz-dbtn{display:flex;justify-content:flex-end;margin-top:12px}
@media(max-width:760px){.pz-props{width:170px}.pz-thumbs{width:150px}.pz-cards{grid-template-columns:repeat(2,1fr)}}`;

    const P = { deck: null, cur: 0, sel: [], undo: [], redo: [], k: 1, root: null, stage: null, host: null, ovl: null, box: null, wrap: null, drag: null, editing: null, clip: null, file: null, dir: [], pending: null, guides: [], marq: null, focus: 'stage', player: null, thTimer: 0, saveTimer: 0, ro: null };
    const slide = () => P.deck.slides[P.cur];
    const findEl = (id) => slide().els.find(e => e.id === id);
    const selEls = () => P.sel.map(findEl).filter(Boolean);
    const alive = () => !!(P.root && document.body.contains(P.root));

    function injectStyle() {
        if (document.getElementById('pz-style')) return;
        const s = document.createElement('style'); s.id = 'pz-style'; s.textContent = EDITOR_CSS + SLIDE_CSS + PLAYER_CSS; document.head.appendChild(s);
    }

    const snap = () => JSON.stringify({ s: P.deck.slides, t: P.deck.theme, ti: P.deck.title });
    function commit() {
        const s = snap();
        if (P.undo.length && P.undo[P.undo.length - 1] === s) return;
        P.undo.push(s); if (P.undo.length > 80) P.undo.shift(); P.redo = [];
        updBtns(); scheduleSave();
    }
    function restore(str) {
        const o = JSON.parse(str); P.deck.slides = o.s; P.deck.theme = o.t; P.deck.title = o.ti;
        P.cur = clamp(P.cur, 0, P.deck.slides.length - 1);
        P.sel = P.sel.filter(id => !!findEl(id));
        renderAll();
    }
    function doUndo() { if (P.undo.length < 2) return; P.redo.push(P.undo.pop()); restore(P.undo[P.undo.length - 1]); scheduleSave(); }
    function doRedo() { if (!P.redo.length) return; const s = P.redo.pop(); P.undo.push(s); restore(s); scheduleSave(); }
    function scheduleSave() {
        clearTimeout(P.saveTimer);
        P.saveTimer = setTimeout(() => { try { if (typeof LiteStore !== 'undefined' && P.deck) LiteStore.set('presentation_autosave', { t: Date.now(), file: P.file, dir: P.dir, deck: P.deck }); } catch (e) { } }, 900);
    }
    function updBtns() {
        if (!alive()) return;
        const u = P.root.querySelector('[data-a="undo"]'), r = P.root.querySelector('[data-a="redo"]');
        if (u) u.disabled = P.undo.length < 2; if (r) r.disabled = !P.redo.length;
    }
    function setDeck(deck, file, dir) {
        P.deck = deck; P.cur = 0; P.sel = []; P.file = file || null; P.dir = dir || []; P.undo = [snap()]; P.redo = []; P.editing = null;
        if (alive()) { P.root.querySelector('[data-s="title"]').value = deck.title || ''; renderAll(); }
    }

    function render(body) {
        injectStyle();
        body.innerHTML = `<div class="pz" tabindex="0">
  <div class="pz-bar">
    <input type="text" class="pz-ti" data-s="title" />
    <button class="pz-b" data-a="new">${T('new')}</button><button class="pz-b" data-a="open">${T('open')}</button>
    <button class="pz-b pri" data-a="save">${T('save')}</button><button class="pz-b" data-a="saveas">${T('saveas')}</button>
    <select data-s="export"><option value="">${T('export')}…</option><option value="html">${T('exp_html')}</option><option value="pdf">${T('exp_pdf')}</option><option value="png">${T('exp_png')}</option></select>
    <span class="pz-sep"></span>
    <button class="pz-b" data-a="undo" title="${T('undo')} (Ctrl+Z)">${ico('undo')}</button><button class="pz-b" data-a="redo" title="${T('redo')} (Ctrl+Y)">${ico('redo')}</button>
    <span class="pz-sep"></span>
    <select data-s="addslide"><option value="">${T('addslide')}</option>${LAYOUTS.map(l => `<option value="${l}">${T('l_' + l)}</option>`).join('')}</select>
    <button class="pz-b" data-a="sdup" title="${T('dup')}">${ico('copy')}</button><button class="pz-b" data-a="sdel" title="${T('del')}">${ico('trash')}</button>
    <button class="pz-b" data-a="sup" title="${T('up')}">${ico('up')}</button><button class="pz-b" data-a="sdown" title="${T('down')}">${ico('down')}</button>
    <span class="pz-sep"></span>
    <button class="pz-b" data-a="addtext">${ico('text')} ${T('text')}</button>
    <select data-s="addshape"><option value="">${T('shape')}</option>${SHAPES.map(s => `<option value="${s}">${T('s_' + s)}</option>`).join('')}</select>
    <button class="pz-b" data-a="addimg">${ico('img')} ${T('image')}</button>
    <span class="pz-sep"></span>
    <button class="pz-b pri" data-a="presentcur" title="Shift+F5">${ico('play', 14)} ${T('present_cur')}</button><button class="pz-b pri" data-a="present" title="F5">${ico('play', 14)} ${T('present')}</button>
    <input type="file" accept=".bslide,.json,application/json" style="display:none" data-f="open" /><input type="file" accept="image/*" style="display:none" data-f="img" />
  </div>
  <div class="pz-main">
    <div class="pz-thumbs" data-s="thumbs"></div>
    <div class="pz-center"><div class="pz-stagebox" data-s="box"><div class="pz-stagewrap" data-s="wrap"><div class="pz-stage" data-s="stage"><div class="pz-host" data-s="host"></div><div class="pz-ovl" data-s="ovl"></div></div></div></div>
      <div class="pz-notes"><textarea data-s="notes" placeholder="${esc(T('notes'))}"></textarea></div></div>
    <div class="pz-props" data-s="props"></div>
  </div>
  <div class="pz-status"><span data-s="st1"></span><span>${T('hint')}</span></div>
</div>`;
        const q = (n) => body.querySelector(`[data-s="${n}"]`);
        P.root = body.querySelector('.pz'); P.box = q('box'); P.wrap = q('wrap'); P.stage = q('stage'); P.host = q('host'); P.ovl = q('ovl');
        bind(P.root);
        if (P.ro) { try { P.ro.disconnect(); } catch (e) { } }
        if (typeof ResizeObserver !== 'undefined') { P.ro = new ResizeObserver(() => { if (alive()) fitStage(); }); P.ro.observe(P.box); }
        if (P.pending) { const p = P.pending; P.pending = null; loadText(p.content, p.filename, p.dir); }
        else if (!P.deck) {
            let auto = null; try { auto = LiteStore.get('presentation_autosave', null); } catch (e) { }
            if (auto && auto.deck && auto.deck.slides && auto.deck.slides.length) setDeck(auto.deck, auto.file, auto.dir);
            else { setDeck(buildDeck('dark')); templateDialog(true); }
        } else renderAll();
        P.root.querySelector('[data-s="title"]').value = P.deck.title || '';
    }

    function fitStage() {
        if (!P.box) return;
        const bw = P.box.clientWidth, bh = P.box.clientHeight; if (!bw || !bh) return;
        const k = Math.max(0.1, Math.min((bw - 40) / W, (bh - 40) / H)); P.k = k;
        P.stage.style.transform = `scale(${k})`;
        P.wrap.style.width = Math.round(W * k) + 'px'; P.wrap.style.height = Math.round(H * k) + 'px';
        P.wrap.style.left = Math.round((bw - W * k) / 2) + 'px'; P.wrap.style.top = Math.round((bh - H * k) / 2) + 'px';
        renderOverlay();
    }
    function renderAll() {
        if (!alive() || !P.deck) return;
        P.root.querySelector('[data-s="notes"]').value = slide().notes || '';
        renderStage(); renderThumbs(); renderProps(); updBtns();
        P.root.querySelector('[data-s="st1"]').textContent = `${T('slide')} ${P.cur + 1} / ${P.deck.slides.length}`;
        fitStage();
    }
    function renderStage() {
        if (!P.host) return;
        const s = slide(), bg = (s.bg && s.bg !== '@bg') ? s.bg : theme(P.deck).bg;
        P.stage.style.background = bg;
        P.host.innerHTML = s.els.map(e => elHTML(P.deck, e)).join('');
        renderOverlay();
    }
    function renderThumbs(now) {
        if (!now) { clearTimeout(P.thTimer); P.thTimer = setTimeout(() => renderThumbs(true), 140); return; }
        if (!alive()) return;
        const box = P.root.querySelector('[data-s="thumbs"]'); const sc = box.scrollTop;
        box.innerHTML = P.deck.slides.map((s, i) => `<div class="pz-th${i === P.cur ? ' on' : ''}" data-i="${i}" draggable="true"><span class="n">${i + 1}</span><div class="pz-thv"><div class="pz-thin">${slideHTML(P.deck, s)}</div></div></div>`).join('');
        box.scrollTop = sc;
        const st = P.root.querySelector('[data-s="st1"]'); if (st) st.textContent = `${T('slide')} ${P.cur + 1} / ${P.deck.slides.length}`;
    }
    function bbox(els) {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        els.forEach(e => { x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + e.w); y1 = Math.max(y1, e.y + e.h); });
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    const HANDLES = [['nw', 0, 0], ['n', .5, 0], ['ne', 1, 0], ['e', 1, .5], ['se', 1, 1], ['s', .5, 1], ['sw', 0, 1], ['w', 0, .5]];
    function renderOverlay() {
        if (!P.ovl) return;
        const k = P.k, hs = 10 / k, els = selEls(); let h = '';
        els.forEach(e => {
            h += `<div class="pz-sb" style="left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;transform:rotate(${e.rot || 0}deg);border-width:${2 / k}px">`;
            if (els.length === 1 && !P.editing) {
                HANDLES.forEach(a => { h += `<i class="pz-h" data-h="${a[0]}" style="left:${a[1] * 100}%;top:${a[2] * 100}%;width:${hs}px;height:${hs}px;margin:${-hs / 2}px 0 0 ${-hs / 2}px;border-width:${1.5 / k}px"></i>`; });
                h += `<i class="pz-h pz-rot" data-h="rot" style="left:50%;top:${-34 / k}px;width:${hs}px;height:${hs}px;margin:${-hs / 2}px 0 0 ${-hs / 2}px;border-width:${1.5 / k}px"></i>`;
            }
            h += '</div>';
        });
        P.guides.forEach(g => { h += g.v != null ? `<div class="pz-g" style="left:${g.v}px;top:0;width:${1.5 / k}px;height:${H}px"></div>` : `<div class="pz-g" style="top:${g.h}px;left:0;height:${1.5 / k}px;width:${W}px"></div>`; });
        if (P.marq) { const m = P.marq; h += `<div class="pz-mq" style="left:${Math.min(m.x0, m.x1)}px;top:${Math.min(m.y0, m.y1)}px;width:${Math.abs(m.x1 - m.x0)}px;height:${Math.abs(m.y1 - m.y0)}px;border-width:${1 / k}px"></div>`; }
        P.ovl.innerHTML = h;
    }
    function syncEl(e) {
        const n = P.host.querySelector(`[data-eid="${e.id}"]`);
        if (n) n.outerHTML = elHTML(P.deck, e);
    }

    const row = (label, html) => `<div class="pz-r"><span>${label}</span>${html}</div>`;
    const numIn = (k, v, step) => `<input type="number" data-p="${k}" value="${Math.round(v * 100) / 100}" step="${step || 1}" />`;
    function renderProps() {
        if (!alive()) return;
        const box = P.root.querySelector('[data-s="props"]'), els = selEls(), d = P.deck; let h = '';
        if (!els.length) {
            const s = slide();
            h += `<h4>${T('theme')}</h4>` + row(T('theme'), `<select data-p="theme">${THEME_IDS.map(id => `<option value="${id}"${d.theme === id ? ' selected' : ''}>${T('th_' + id)}</option>`).join('')}</select>`);
            h += `<h4>${T('bg')}</h4>` + row(T('color'), `<input type="color" data-p="bgc" value="${hexOf((s.bg && s.bg !== '@bg' && s.bg[0] === '#') ? s.bg : '#ffffff')}" />`);
            h += `<div class="pz-sw">${GRADS.map((g, i) => `<i data-a="bgp" data-v="${i}" style="background:${g}"></i>`).join('')}</div>`;
            h += `<div style="margin-top:6px"><button class="pz-b" data-a="bgreset">${T('reset')}</button></div>`;
            h += `<h4>${T('trans')}</h4>` + row(T('trans'), `<select data-p="tr">${['none', 'fade', 'slide', 'zoom'].map(v => `<option value="${v}"${(s.tr || 'fade') === v ? ' selected' : ''}>${T('tr_' + v)}</option>`).join('')}</select>`);
            h += `<div style="margin-top:6px"><button class="pz-b" data-a="trall">${T('apply_all')}</button></div>`;
        } else {
            const e = els[0], single = els.length === 1, hasText = els.some(x => x.type !== 'image'), isShape = els.some(x => x.type === 'shape'), isImg = els.every(x => x.type === 'image');
            if (!single) h += `<div style="color:#9a9da8;margin-bottom:6px">${T('multi')} (${els.length})</div>`;
            if (single) {
                h += `<h4>${T('pos')}</h4><div class="pz-g2" style="grid-template-columns:1fr 1fr"><div class="pz-r"><span style="width:14px">X</span>${numIn('x', e.x)}</div><div class="pz-r"><span style="width:14px">Y</span>${numIn('y', e.y)}</div><div class="pz-r"><span style="width:14px">W</span>${numIn('w', e.w)}</div><div class="pz-r"><span style="width:14px">H</span>${numIn('h', e.h)}</div></div>`;
                h += row(T('rot'), numIn('rot', e.rot || 0));
            }
            h += row(T('opacity'), `<input type="range" data-p="opacity" min="5" max="100" value="${Math.round((e.opacity == null ? 1 : e.opacity) * 100)}" />`);
            if (hasText) {
                h += `<h4>${T('text')}</h4>`;
                h += row(T('font'), `<select data-p="font"><option value="@title"${e.font === '@title' ? ' selected' : ''}>${T('th_font')}</option><option value="@body"${(e.font === '@body' || !e.font) ? ' selected' : ''}>${T('bd_font')}</option>${FONTS.map(f => `<option value="${f}"${e.font === f ? ' selected' : ''}>${f}</option>`).join('')}</select>`);
                h += row(T('size'), numIn('size', e.size || 30)) + row(T('color'), `<input type="color" data-p="color" value="${hexOf(rc(d, e.color))}" />`) + row(T('lineh'), numIn('lh', e.lh || 1.25, 0.05));
                h += `<div class="pz-g2"><button class="pz-b${e.bold ? ' on' : ''}" data-a="bold" title="${T('bold')}"><b>B</b></button><button class="pz-b${e.italic ? ' on' : ''}" data-a="italic" title="${T('italic')}"><i>I</i></button><button class="pz-b${e.underline ? ' on' : ''}" data-a="underline" title="${T('underline')}"><u>U</u></button><span></span></div>`;
                h += `<h4>${T('txtalign')}</h4><div class="pz-g2">` + ['left', 'center', 'right'].map((a, i) => `<button class="pz-b${e.align === a ? ' on' : ''}" data-a="ta" data-v="${a}">${ico(['al', 'ac', 'ar'][i])}</button>`).join('') + '<span></span>' + ['top', 'middle', 'bottom'].map((a, i) => `<button class="pz-b${e.valign === a ? ' on' : ''}" data-a="va" data-v="${a}">${ico(['vt', 'vm', 'vb'][i])}</button>`).join('') + '</div>';
            }
            if (isShape) {
                h += `<h4>${T('tshape')}</h4>`;
                if (single) h += row(T('tshape'), `<select data-p="shape">${SHAPES.map(s => `<option value="${s}"${e.shape === s ? ' selected' : ''}>${T('s_' + s)}</option>`).join('')}</select>`);
                h += row(T('fill'), `<input type="color" data-p="fill" value="${hexOf(rc(d, e.fill === 'none' ? '#cccccc' : e.fill))}" /><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-p="nofill"${e.fill === 'none' ? ' checked' : ''} />${T('nofill')}</label>`);
                h += row(T('stroke'), `<input type="color" data-p="stroke" value="${hexOf(rc(d, e.stroke === 'none' ? '#000000' : e.stroke))}" />`) + row(T('width'), numIn('sw', e.sw || 0));
            }
            if (isImg) h += row(T('fit'), `<select data-p="fit"><option value="contain"${e.fit !== 'cover' ? ' selected' : ''}>${T('contain')}</option><option value="cover"${e.fit === 'cover' ? ' selected' : ''}>${T('cover')}</option></select>`);
            h += `<h4>${T('align')}</h4><div class="pz-g3">` + [['l', 'al'], ['c', 'ac'], ['r', 'ar'], ['t', 'vt'], ['m', 'vm'], ['b', 'vb']].map(a => `<button class="pz-b" data-a="ealign" data-v="${a[0]}">${ico(a[1])}</button>`).join('') + '</div>';
            h += `<div class="pz-g2" style="margin-top:8px;grid-template-columns:1fr 1fr"><button class="pz-b" data-a="front">${T('front')}</button><button class="pz-b" data-a="back">${T('back')}</button><button class="pz-b" data-a="edup">${ico('copy')} ${T('dup')}</button><button class="pz-b" data-a="edel">${ico('trash')} ${T('del')}</button></div>`;
        }
        box.innerHTML = h;
    }

    function setSel(ids) { P.sel = ids; renderOverlay(); renderProps(); }
    function addEl(e) { slide().els.push(e); P.sel = [e.id]; commit(); renderStage(); renderThumbs(); renderProps(); }
    function addText() { addEl(TX({ x: 340, y: 300, w: 600, h: 90, text: T('ph_text'), size: 40, align: 'center', valign: 'middle' })); }
    function addShape(type) {
        const line = type === 'line';
        addEl(SH({ shape: type, x: line ? 380 : 440, y: line ? 350 : 260, w: line ? 520 : 400, h: line ? 12 : (type === 'arrow' ? 200 : 200), sw: line ? 8 : 0, fill: '@accent' }));
    }
    function addImageFile(file) {
        if (!file || !/^image\//.test(file.type)) return;
        const fr = new FileReader();
        fr.onload = () => {
            const img = new Image();
            img.onload = () => {
                let w = img.naturalWidth, h = img.naturalHeight; const mx = 1600;
                if (Math.max(w, h) > mx) { const s = mx / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
                const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
                const url = c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
                const aid = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); P.deck.assets[aid] = url;
                const sc = Math.min(800 / w, 500 / h, 1), ew = Math.round(w * sc), eh = Math.round(h * sc);
                addEl(IM({ src: aid, x: Math.round((W - ew) / 2), y: Math.round((H - eh) / 2), w: ew, h: eh }));
            };
            img.src = fr.result;
        };
        fr.readAsDataURL(file);
    }
    function addSlide(layout) {
        const s = mkSlide(P.deck, layout); P.deck.slides.splice(P.cur + 1, 0, s); P.cur++; P.sel = []; commit(); renderAll();
    }
    function slideOp(op) {
        const sl = P.deck.slides, i = P.cur;
        if (op === 'dup') { const c = JSON.parse(JSON.stringify(sl[i])); c.id = nid(); c.els.forEach(e => e.id = nid()); sl.splice(i + 1, 0, c); P.cur = i + 1; }
        else if (op === 'del') { if (sl.length < 2) return; sl.splice(i, 1); P.cur = Math.min(i, sl.length - 1); }
        else if (op === 'up') { if (i < 1) return; [sl[i], sl[i - 1]] = [sl[i - 1], sl[i]]; P.cur = i - 1; }
        else if (op === 'down') { if (i >= sl.length - 1) return; [sl[i], sl[i + 1]] = [sl[i + 1], sl[i]]; P.cur = i + 1; }
        P.sel = []; commit(); renderAll();
    }
    function gotoSlide(i) { i = clamp(i, 0, P.deck.slides.length - 1); if (i === P.cur) return; P.cur = i; P.sel = []; renderAll(); }
    function delEls() { const ids = P.sel.slice(); if (!ids.length) return; slide().els = slide().els.filter(e => !ids.includes(e.id)); P.sel = []; commit(); renderStage(); renderThumbs(); renderProps(); }
    function dupEls() {
        const src = selEls(); if (!src.length) return;
        const cp = src.map(e => Object.assign(JSON.parse(JSON.stringify(e)), { id: nid(), x: e.x + 24, y: e.y + 24 }));
        slide().els.push(...cp); P.sel = cp.map(e => e.id); commit(); renderStage(); renderThumbs(); renderProps();
    }
    function copyEls() { const s = selEls(); if (s.length) P.clip = JSON.stringify(s); }
    function pasteEls() {
        if (!P.clip) return;
        const cp = JSON.parse(P.clip).map(e => Object.assign(e, { id: nid(), x: e.x + 24, y: e.y + 24 }));
        P.clip = JSON.stringify(cp); slide().els.push(...cp); P.sel = cp.map(e => e.id); commit(); renderStage(); renderThumbs(); renderProps();
    }
    function order(front) {
        const els = slide().els, ids = P.sel; const mv = els.filter(e => ids.includes(e.id)), rest = els.filter(e => !ids.includes(e.id));
        slide().els = front ? rest.concat(mv) : mv.concat(rest); commit(); renderStage(); renderThumbs();
    }
    function alignEls(v) {
        const els = selEls(); if (!els.length) return;
        const b = els.length === 1 ? { x: 0, y: 0, w: W, h: H } : bbox(els);
        els.forEach(e => {
            if (v === 'l') e.x = b.x; else if (v === 'c') e.x = b.x + (b.w - e.w) / 2; else if (v === 'r') e.x = b.x + b.w - e.w;
            else if (v === 't') e.y = b.y; else if (v === 'm') e.y = b.y + (b.h - e.h) / 2; else if (v === 'b') e.y = b.y + b.h - e.h;
            e.x = Math.round(e.x); e.y = Math.round(e.y);
        });
        commit(); renderStage(); renderThumbs(); renderProps();
    }
    function setProp(k, v, finalize) {
        const els = selEls(), d = P.deck;
        if (!els.length) {
            const s = slide();
            if (k === 'theme') d.theme = v; else if (k === 'bgc') s.bg = v; else if (k === 'tr') s.tr = v;
            if (finalize) { commit(); renderAll(); } else { renderStage(); renderThumbs(); }
            return;
        }
        const single = ['x', 'y', 'w', 'h', 'rot', 'shape'];
        els.forEach(e => {
            if (single.includes(k) && els.length > 1) return;
            if (['x', 'y', 'w', 'h', 'rot', 'size', 'sw', 'lh'].includes(k)) {
                let n = num(v, e[k]); if (k === 'w' || k === 'h') n = Math.max(8, n); if (k === 'size') n = clamp(n, 6, 400); if (k === 'sw') n = clamp(n, 0, 60); if (k === 'lh') n = clamp(n, 0.6, 4); e[k] = n;
                if (k === 'sw' && e.type === 'shape' && n > 0 && e.stroke === 'none') e.stroke = '@text';
            }
            else if (k === 'opacity') e.opacity = clamp(num(v, 100), 5, 100) / 100;
            else if (k === 'nofill') e.fill = v ? 'none' : '@accent';
            else if (['font', 'color', 'fill', 'stroke', 'shape', 'fit', 'align', 'valign'].includes(k)) e[k] = v;
        });
        els.forEach(syncEl); renderOverlay();
        if (finalize) { commit(); renderThumbs(); renderProps(); } else renderThumbs();
    }
    function toggleFmt(k) { const els = selEls(); if (!els.length) return; const nv = !els[0][k]; els.forEach(e => { e[k] = nv; syncEl(e); }); commit(); renderThumbs(); renderProps(); }

    function startEdit(e) {
        if (!e || e.type === 'image' || P.editing) return;
        P.editing = e.id; renderOverlay();
        const n = P.host.querySelector(`[data-eid="${e.id}"] .pz-tx`); if (n) n.style.opacity = 0;
        const ta = document.createElement('textarea'); ta.className = 'pz-edit'; ta.value = e.text || '';
        const pad = e.type === 'shape' ? 14 : 0;
        ta.style.cssText = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;padding:${pad}px;transform:rotate(${e.rot || 0}deg);${textCss(P.deck, e).replace(/justify-content:[^;]*;/, '')}`;
        ta.style.outlineWidth = (2 / P.k) + 'px';
        if (e.valign !== 'top') { ta.style.paddingTop = Math.max(pad, (e.h - (e.size * e.lh * Math.max(1, (e.text || '').split('\n').length))) / (e.valign === 'middle' ? 2 : 1)) + 'px'; }
        P.ovl.appendChild(ta); ta.focus(); ta.select();
        let done = false;
        const finish = (ok) => {
            if (done) return; done = true;
            if (ok && ta.value !== e.text) { e.text = ta.value; commit(); }
            P.editing = null; ta.remove(); renderStage(); renderThumbs(); renderProps();
        };
        ta.addEventListener('blur', () => finish(true));
        ta.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); finish(false); } });
        ta.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    }

    function pt(ev) { const r = P.stage.getBoundingClientRect(); return { x: (ev.clientX - r.left) / P.k, y: (ev.clientY - r.top) / P.k }; }
    function snapMove(dx, dy, ob, ids) {
        const th = 7 / P.k; P.guides = [];
        const xs = [0, W / 2, W], ys = [0, H / 2, H];
        slide().els.forEach(o => { if (ids.includes(o.id)) return; xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
        const mx = [ob.x + dx, ob.x + ob.w / 2 + dx, ob.x + ob.w + dx], my = [ob.y + dy, ob.y + ob.h / 2 + dy, ob.y + ob.h + dy];
        let bx = null, by = null;
        mx.forEach(m => xs.forEach(x => { const df = x - m; if (Math.abs(df) < th && (bx === null || Math.abs(df) < Math.abs(bx.df))) bx = { df, x }; }));
        my.forEach(m => ys.forEach(y => { const df = y - m; if (Math.abs(df) < th && (by === null || Math.abs(df) < Math.abs(by.df))) by = { df, y }; }));
        if (bx) { dx += bx.df; P.guides.push({ v: bx.x }); } if (by) { dy += by.df; P.guides.push({ h: by.y }); }
        return [dx, dy];
    }
    function hitTest(p) {
        const els = slide().els;
        for (let i = els.length - 1; i >= 0; i--) {
            const e = els[i], a = (e.rot || 0) * Math.PI / 180, dx = p.x - (e.x + e.w / 2), dy = p.y - (e.y + e.h / 2);
            const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
            if (Math.abs(lx) <= e.w / 2 && Math.abs(ly) <= e.h / 2) return e;
        }
        return null;
    }
    function onDown(ev) {
        if (P.editing || !P.deck || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
        P.root.focus({ preventScroll: true }); P.focus = 'stage';
        const p = pt(ev), hh = ev.target.closest('[data-h]');
        try { P.stage.setPointerCapture(ev.pointerId); } catch (e) { }
        if (hh && selEls().length === 1) { const e = selEls()[0]; P.drag = { t: hh.dataset.h === 'rot' ? 'rot' : 'rs', h: hh.dataset.h, p0: p, o: Object.assign({}, e), e, moved: false }; return; }
        const el = ev.target.closest('.pz-el');
        if (el) {
            const id = el.dataset.eid;
            if (ev.shiftKey) { P.sel = P.sel.includes(id) ? P.sel.filter(x => x !== id) : P.sel.concat(id); } else if (!P.sel.includes(id)) P.sel = [id];
            renderOverlay(); renderProps();
            const els = selEls(); if (!els.length) return;
            P.drag = { t: 'mv', p0: p, orig: Object.fromEntries(els.map(e => [e.id, { x: e.x, y: e.y }])), bb: bbox(els), moved: false };
            return;
        }
        if (!ev.shiftKey) P.sel = [];
        P.drag = { t: 'mq', p0: p, base: ev.shiftKey ? P.sel.slice() : [] };
        P.marq = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; renderOverlay(); renderProps();
    }
    function onMove(ev) {
        const dr = P.drag; if (!dr) return;
        const p = pt(ev);
        if (dr.t === 'mv') {
            let dx = p.x - dr.p0.x, dy = p.y - dr.p0.y;
            if (!dr.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
            dr.moved = true;
            if (ev.altKey) P.guides = []; else[dx, dy] = snapMove(dx, dy, dr.bb, P.sel);
            selEls().forEach(e => { const o = dr.orig[e.id]; e.x = Math.round(o.x + dx); e.y = Math.round(o.y + dy); const n = P.host.querySelector(`[data-eid="${e.id}"]`); if (n) { n.style.left = e.x + 'px'; n.style.top = e.y + 'px'; } });
            renderOverlay();
        } else if (dr.t === 'rs') {
            const e = dr.e, o = dr.o, a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
            const dx = p.x - dr.p0.x, dy = p.y - dr.p0.y, lx = dx * c + dy * s, ly = -dx * s + dy * c, h = dr.h;
            let dw = h.includes('e') ? lx : h.includes('w') ? -lx : 0, dh = h.includes('s') ? ly : h.includes('n') ? -ly : 0;
            if (ev.shiftKey && h.length === 2) { const r = o.w / o.h; if (Math.abs(dw) / o.w > Math.abs(dh) / o.h) dh = dw / r; else dw = dh * r; }
            let nw = Math.max(10, o.w + dw), nh = Math.max(10, o.h + dh); dw = nw - o.w; dh = nh - o.h;
            const cl = [h.includes('e') ? dw / 2 : h.includes('w') ? -dw / 2 : 0, h.includes('s') ? dh / 2 : h.includes('n') ? -dh / 2 : 0];
            const ws = [cl[0] * c - cl[1] * s, cl[0] * s + cl[1] * c], ccx = o.x + o.w / 2 + ws[0], ccy = o.y + o.h / 2 + ws[1];
            e.w = Math.round(nw); e.h = Math.round(nh); e.x = Math.round(ccx - e.w / 2); e.y = Math.round(ccy - e.h / 2); dr.moved = true;
            syncEl(e); renderOverlay();
        } else if (dr.t === 'rot') {
            const e = dr.e, cx = e.x + e.w / 2, cy = e.y + e.h / 2; let ang = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
            if (ev.shiftKey) ang = Math.round(ang / 15) * 15; ang = Math.round(((ang % 360) + 360) % 360); e.rot = ang > 180 ? ang - 360 : ang; dr.moved = true; syncEl(e); renderOverlay();
        } else if (dr.t === 'mq') {
            P.marq.x1 = p.x; P.marq.y1 = p.y;
            const x0 = Math.min(P.marq.x0, p.x), x1 = Math.max(P.marq.x0, p.x), y0 = Math.min(P.marq.y0, p.y), y1 = Math.max(P.marq.y0, p.y);
            const hit = slide().els.filter(e => e.x < x1 && e.x + e.w > x0 && e.y < y1 && e.y + e.h > y0).map(e => e.id);
            P.sel = Array.from(new Set(dr.base.concat(hit))); renderOverlay();
        }
    }
    function onUp() {
        const dr = P.drag; P.drag = null; P.guides = []; if (!dr) return;
        if (dr.t === 'mq') { P.marq = null; renderOverlay(); renderProps(); return; }
        if (dr.moved) { commit(); renderStage(); renderThumbs(); renderProps(); } else renderOverlay();
    }

    function serialize() { return JSON.stringify({ format: 'berkeos-slides', v: 1, title: P.deck.title, theme: P.deck.theme, assets: P.deck.assets, slides: P.deck.slides }); }
    function loadText(text, filename, dir) {
        let o; try { o = JSON.parse(text); } catch (e) { o = null; }
        if (!o || o.format !== 'berkeos-slides' || !Array.isArray(o.slides) || !o.slides.length) { note('📽️', T('badfile'), '⚠️'); return false; }
        const deck = { format: o.format, v: 1, title: o.title || filename || T('untitled'), theme: THEMES[o.theme] ? o.theme : 'light', assets: o.assets || {}, slides: o.slides };
        deck.slides.forEach(s => { s.els = Array.isArray(s.els) ? s.els : []; s.els.forEach(e => { if (!e.id) e.id = nid(); }); if (!s.id) s.id = nid(); });
        setDeck(deck, filename, dir); return true;
    }
    function saveAs() {
        let name = prompt(T('fname'), P.file || ((P.deck.title || 'Sunum').replace(/[\\/:*?"<>|]/g, '') + '.bslide')); if (!name) return;
        if (!/\.bslide$/i.test(name)) name += '.bslide';
        try {
            const dir = VirtualFS.getCurrentDir(), un = (dir && typeof archiveUniqueName === 'function') ? archiveUniqueName(dir, name) : name;
            if (VirtualFS.createFile(un, serialize())) { P.file = un; P.dir = VirtualFS.currentPath.slice(); note(T('saved'), un, '💾'); if (typeof renderExplorer === 'function') renderExplorer(); }
            else note('❌', T('savefail'), '❌');
        } catch (e) { note('❌', T('savefail'), '❌'); }
    }
    function saveFile() {
        if (!P.file) { saveAs(); return; }
        try {
            const dir = (typeof explorerResolveDirNode === 'function' ? explorerResolveDirNode(P.dir) : null) || VirtualFS.getCurrentDir();
            if (!dir || !dir.children[P.file]) { note('❌', T('notfound'), '❌'); return; }
            const txt = serialize(), n = dir.children[P.file]; n.content = txt; n.size = VirtualFS.formatSize(txt.length); n.modified = new Date().toISOString();
            VirtualFS.scheduleSave(); note(T('saved'), P.file, '💾'); if (typeof renderExplorer === 'function') renderExplorer();
        } catch (e) { note('❌', T('savefail'), '❌'); }
    }
    function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    const safeName = () => (P.deck.title || 'Sunum').replace(/[\\/:*?"<>|]/g, '').trim() || 'Sunum';
    function playerMarkup(d) {
        const secs = d.slides.map(s => `<div class="pz-sec" data-tr="${esc(s.tr || 'fade')}" data-n="${esc(s.notes || '')}">${slideHTML(d, s)}</div>`).join('');
        return `<div class="pz-pstage">${secs}</div><div class="pz-pnotes"></div><div class="pz-pctl"><button data-pa="prev">${ico('prev', 18)}</button><span class="pz-pcnt"></span><button data-pa="next">${ico('next', 18)}</button><button data-pa="notes">${ico('notes', 16)}</button><button data-pa="fs">${ico('fs', 16)}</button><button data-pa="exit">${ico('x', 16)}</button></div>`;
    }
    function exportHTML() {
        const d = P.deck;
        const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.title)}</title><style>html,body{margin:0;background:#000;height:100%}${SLIDE_CSS}${PLAYER_CSS}.pz-pres{z-index:1}</style></head><body><div id="pz-root" class="pz-pres">${playerMarkup(d)}</div><script>(${makePlayer.toString()})(document.getElementById('pz-root'),{start:0});</script></body></html>`;
        download(new Blob([html], { type: 'text/html' }), safeName() + '.html');
    }
    function exportPDF() {
        const d = P.deck;
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>@page{size:1280px 720px;margin:0}html,body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}${SLIDE_CSS}.pg{width:1280px;height:720px;overflow:hidden;page-break-after:always;break-after:page}</style></head><body>${d.slides.map(s => `<div class="pg">${slideHTML(d, s)}</div>`).join('')}</body></html>`;
        const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
        fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { note('📽️', T('savefail'), '⚠️'); } setTimeout(() => fr.remove(), 60000); };
        fr.srcdoc = html; document.body.appendChild(fr);
    }
    function exportPNG() {
        const d = P.deck, s = slide();
        const html = `<div xmlns="http://www.w3.org/1999/xhtml"><style>${SLIDE_CSS}</style>${slideHTML(d, s)}</div>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`;
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0); c.toBlob(b => { if (b) download(b, safeName() + '-' + (P.cur + 1) + '.png'); else note('📽️', T('pngfail'), '⚠️'); }, 'image/png'); };
        img.onerror = () => note('📽️', T('pngfail'), '⚠️');
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function present(start) {
        if (P.player) return;
        const ov = document.createElement('div'); ov.className = 'pz-pres'; ov.innerHTML = playerMarkup(P.deck);
        document.body.appendChild(ov);
        const exit = () => {
            if (!P.player) return; const pl = P.player; P.player = null; pl.destroy();
            document.removeEventListener('fullscreenchange', onFs); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
            ov.remove(); if (alive()) { P.root.focus({ preventScroll: true }); renderAll(); }
        };
        const onFs = () => { if (!document.fullscreenElement) exit(); };
        P.player = makePlayer(ov, { start, onExit: exit, onEnd: exit });
        document.addEventListener('fullscreenchange', onFs);
        try { const r = ov.requestFullscreen && ov.requestFullscreen(); if (r && r.catch) r.catch(() => { }); } catch (e) { }
        P.player.fit();
    }

    function modal(html) {
        const el = document.createElement('div'); el.className = 'pz-modal'; el.innerHTML = `<div class="pz-dlg">${html}</div>`; P.root.appendChild(el); return el;
    }
    function templateDialog(first) {
        const cards = TEMPLATES.map(tp => { const d = buildDeck(tp.id); return `<div class="pz-card" data-tpl="${tp.id}"><div class="pv"><div>${slideHTML(d, d.slides[0])}</div></div><div>${T(tp.n)}</div></div>`; }).join('');
        const m = modal(`<h3>${T('tpl_title')}</h3><p>${T('tpl_pick')}</p><div class="pz-cards">${cards}</div>${first ? '' : `<div class="pz-dbtn"><button class="pz-b" data-x="1">${T('cancel')}</button></div>`}`);
        m.addEventListener('click', (e) => {
            const c = e.target.closest('[data-tpl]');
            if (c) { setDeck(buildDeck(c.dataset.tpl)); m.remove(); P.root.focus({ preventScroll: true }); return; }
            if (e.target.closest('[data-x]')) m.remove();
        });
    }

    function bind(root) {
        P.stage.addEventListener('pointerdown', onDown); P.stage.addEventListener('pointermove', onMove);
        P.stage.addEventListener('pointerup', onUp); P.stage.addEventListener('pointercancel', onUp);
        P.stage.addEventListener('dblclick', (ev) => { const e = hitTest(pt(ev)); if (e) { setSel([e.id]); startEdit(e); } });
        const acts = {
            new: () => templateDialog(false), open: () => root.querySelector('[data-f="open"]').click(), save: saveFile, saveas: saveAs,
            undo: doUndo, redo: doRedo, sdup: () => slideOp('dup'), sdel: () => slideOp('del'), sup: () => slideOp('up'), sdown: () => slideOp('down'),
            addtext: addText, addimg: () => root.querySelector('[data-f="img"]').click(), present: () => present(0), presentcur: () => present(P.cur),
            bold: () => toggleFmt('bold'), italic: () => toggleFmt('italic'), underline: () => toggleFmt('underline'),
            front: () => order(true), back: () => order(false), edup: dupEls, edel: delEls,
            bgreset: () => { slide().bg = '@bg'; commit(); renderAll(); },
            trall: () => { P.deck.slides.forEach(s => s.tr = slide().tr || 'fade'); commit(); }
        };
        root.addEventListener('click', (ev) => {
            if (!P.deck) return;
            const a = ev.target.closest('[data-a]');
            if (a) {
                const k = a.dataset.a, v = a.dataset.v;
                if (acts[k]) acts[k](); else if (k === 'ta' || k === 'va') { selEls().forEach(e => { e[k === 'ta' ? 'align' : 'valign'] = v; syncEl(e); }); commit(); renderThumbs(); renderProps(); }
                else if (k === 'ealign') alignEls(v); else if (k === 'bgp') { slide().bg = GRADS[+v]; commit(); renderAll(); }
                return;
            }
            const th = ev.target.closest('.pz-th'); if (th) { P.focus = 'thumbs'; gotoSlide(+th.dataset.i); }
        });
        root.addEventListener('change', (ev) => {
            const t = ev.target, s = t.dataset && t.dataset.s;
            if (s === 'addslide' && t.value) { addSlide(t.value); t.value = ''; return; }
            if (s === 'addshape' && t.value) { addShape(t.value); t.value = ''; return; }
            if (s === 'export' && t.value) { const v = t.value; t.value = ''; if (v === 'html') exportHTML(); else if (v === 'pdf') exportPDF(); else if (v === 'png') exportPNG(); return; }
            if (s === 'title') { P.deck.title = t.value; commit(); return; }
            if (s === 'notes') { slide().notes = t.value; commit(); return; }
            const f = t.dataset && t.dataset.f;
            if (f && t.files && t.files[0]) {
                if (f === 'img') addImageFile(t.files[0]);
                else { const fr = new FileReader(); const nm = t.files[0].name; fr.onload = () => loadText(fr.result, nm, []); fr.readAsText(t.files[0]); }
                t.value = ''; return;
            }
            const k = t.dataset && t.dataset.p; if (k) setProp(k, t.type === 'checkbox' ? t.checked : t.value, true);
        });
        root.addEventListener('input', (ev) => {
            const t = ev.target, k = t.dataset && t.dataset.p;
            if (k && t.tagName !== 'SELECT' && t.type !== 'checkbox') setProp(k, t.value, false);
            else if (t.dataset && t.dataset.s === 'notes') { slide().notes = t.value; }
        });
        const thumbs = root.querySelector('[data-s="thumbs"]'); let dragI = -1;
        thumbs.addEventListener('dragstart', (e) => { const th = e.target.closest('.pz-th'); if (!th) return; dragI = +th.dataset.i; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'slide'); } catch (x) { } });
        thumbs.addEventListener('dragover', (e) => { if (dragI < 0) return; e.preventDefault(); thumbs.querySelectorAll('.over').forEach(n => n.classList.remove('over')); const th = e.target.closest('.pz-th'); if (th) th.classList.add('over'); });
        thumbs.addEventListener('drop', (e) => {
            if (dragI < 0) return; e.preventDefault(); const th = e.target.closest('.pz-th'); const to = th ? +th.dataset.i : P.deck.slides.length - 1;
            if (to !== dragI) { const [m] = P.deck.slides.splice(dragI, 1); P.deck.slides.splice(to, 0, m); P.cur = to; commit(); renderAll(); }
            dragI = -1;
        });
        thumbs.addEventListener('dragend', () => { dragI = -1; thumbs.querySelectorAll('.over').forEach(n => n.classList.remove('over')); });
        P.box.addEventListener('pointerdown', (ev) => { if (ev.target === P.box || ev.target === P.wrap) { P.root.focus({ preventScroll: true }); if (P.sel.length) setSel([]); } });
        P.box.addEventListener('dragover', (e) => e.preventDefault());
        P.box.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f && /^image\//.test(f.type)) { e.preventDefault(); addImageFile(f); } });
        root.addEventListener('paste', (e) => {
            if (P.editing || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            const items = (e.clipboardData && e.clipboardData.items) || [];
            for (const it of items) if (it.type.startsWith('image/')) { e.preventDefault(); addImageFile(it.getAsFile()); return; }
        });
        root.addEventListener('keydown', (e) => {
            if (!P.deck || P.player || P.editing || root.querySelector('.pz-modal')) return;
            const tg = e.target; if (/^(TEXTAREA|SELECT)$/.test(tg.tagName) || (tg.tagName === 'INPUT' && !['range', 'checkbox', 'color'].includes(tg.type))) return;
            const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
            if (e.key === 'F5') { e.preventDefault(); present(e.shiftKey ? P.cur : 0); }
            else if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
            else if (ctrl && k === 'y') { e.preventDefault(); doRedo(); }
            else if (ctrl && k === 's') { e.preventDefault(); saveFile(); }
            else if (ctrl && k === 'd') { e.preventDefault(); dupEls(); }
            else if (ctrl && k === 'c') { copyEls(); }
            else if (ctrl && k === 'x') { copyEls(); delEls(); }
            else if (ctrl && k === 'v') { if (P.clip) { e.preventDefault(); pasteEls(); } }
            else if (ctrl && k === 'a') { e.preventDefault(); setSel(slide().els.map(x => x.id)); }
            else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (P.sel.length) delEls(); else if (P.focus === 'thumbs') slideOp('del'); }
            else if (e.key === 'Escape') { setSel([]); }
            else if (e.key === 'Enter') { const els = selEls(); if (els.length === 1) { e.preventDefault(); startEdit(els[0]); } }
            else if (e.key === 'PageDown' || (!P.sel.length && e.key === 'ArrowDown') || (!P.sel.length && e.key === 'ArrowRight')) { e.preventDefault(); gotoSlide(P.cur + 1); }
            else if (e.key === 'PageUp' || (!P.sel.length && e.key === 'ArrowUp') || (!P.sel.length && e.key === 'ArrowLeft')) { e.preventDefault(); gotoSlide(P.cur - 1); }
            else if (P.sel.length && e.key.startsWith('Arrow')) {
                e.preventDefault(); const st = e.shiftKey ? 10 : 1;
                selEls().forEach(x => { if (e.key === 'ArrowLeft') x.x -= st; else if (e.key === 'ArrowRight') x.x += st; else if (e.key === 'ArrowUp') x.y -= st; else x.y += st; });
                renderStage(); clearTimeout(P.nudge); P.nudge = setTimeout(() => { commit(); renderThumbs(); renderProps(); }, 300);
            }
        });
    }

    function teardown() {
        if (P.player) { try { P.player.destroy(); } catch (e) { } P.player = null; document.querySelectorAll('.pz-pres').forEach(n => n.remove()); }
        if (P.ro) { try { P.ro.disconnect(); } catch (e) { } P.ro = null; }
        clearTimeout(P.thTimer); clearTimeout(P.nudge);
        try { if (P.deck && typeof LiteStore !== 'undefined') LiteStore.set('presentation_autosave', { t: Date.now(), file: P.file, dir: P.dir, deck: P.deck }); } catch (e) { }
        P.root = P.stage = P.host = P.ovl = P.box = P.wrap = null; P.deck = null; P.editing = null; P.drag = null;
    }
    LiteApps.register('presentation', { setup: (win, body) => render(body), teardown });
    window.presentationOpenFile = function (filename, dirPath, content) {
        P.pending = { filename, dir: (dirPath || []).slice(), content };
        const win = document.querySelector('.window[data-app="presentation"]');
        openApp('presentation');
        if (win && alive()) { const p = P.pending; P.pending = null; loadText(p.content, p.filename, p.dir); }
    };
    window.PresentationApp = { P, buildDeck, slideHTML, THEMES, TEMPLATES, LAYOUTS, makePlayer, present, serialize, loadText, exportHTML, playerMarkup };
})();
