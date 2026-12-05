
const PaintState = { openedFilename: null, openedDirPath: [], pendingImage: null };

const PE = {
    root: null, doc: null, view: null, ov: null,
    tool: 'brush', color: '#000000', size: 8, opacity: 100, tol: 32, filled: false,
    zoom: 1, auto: true, hist: [], redo: [], sel: null, clip: null, drag: null, snap: null, stroke: null, nid: 0
};
const PE_PALETTE = ['#000000', '#FFFFFF', '#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00D4FF', '#007AFF', '#5856D6', '#AF52DE', '#A0522D', '#8E8E93'];
const PE_BLENDS = [['source-over', 'l.paint.normal'], ['multiply', 'l.paint.multiply'], ['screen', 'l.paint.screen'], ['overlay', 'l.paint.overlay'], ['darken', 'l.paint.darken'], ['lighten', 'l.paint.lighten']];
const PE_ICONS = {
    move: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
    rsel: '<rect x="4" y="5" width="16" height="14" stroke-dasharray="3 3"/>',
    esel: '<ellipse cx="12" cy="12" rx="9" ry="6.5" stroke-dasharray="3 3"/>',
    lasso: '<path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-3-.4"/><circle cx="5" cy="16" r="2"/>',
    wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9h.01M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/>',
    brush: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    line: '<path d="M5 19 19 5"/>',
    rect: '<rect x="4" y="5" width="16" height="14" rx="1"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
    fill: '<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
    picker: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
    text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
    redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
    rotl: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    rotr: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    fliph: '<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M12 20v2M12 14v2M12 8v2M12 2v2"/>',
    flipv: '<path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3M21 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3M4 12H2M10 12H8M16 12h-2M22 12h-2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    merge: '<path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/>'
};
const PE_TOOLS = [
    ['move', 'l.paint.move', 'V'], ['rsel', 'l.paint.rectangle_select', 'M'], ['esel', 'l.paint.ellipse_select', ''],
    ['lasso', 'l.paint.lasso', 'L'], ['wand', 'l.paint.magic_wand', 'W'], ['brush', 'l.paint.brush', 'B'],
    ['eraser', 'l.paint.eraser', 'E'], ['line', 'l.paint.line', ''], ['rect', 'l.paint.rectangle', 'R'],
    ['ellipse', 'l.paint.ellipse', ''], ['fill', 'l.paint.fill', 'G'], ['picker', 'l.paint.eyedropper', 'I'], ['text', 'l.paint.text', 'T']
];

const peIcon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PE_ICONS[n] || ''}</svg>`;
const peCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d', { willReadFrequently: true }); return c; };
const peG = (c) => c.getContext('2d');
const peCopy = (c) => { const n = peCanvas(c.width, c.height); peG(n).drawImage(c, 0, 0); return n; };
const peLayer = () => PE.doc.layers[PE.doc.active];
const peClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const peHex = (h) => { const v = h.replace('#', ''); return [parseInt(v.substr(0, 2), 16), parseInt(v.substr(2, 2), 16), parseInt(v.substr(4, 2), 16)]; };
const peAlive = () => !!(PE.root && document.body.contains(PE.root));

function peInjectStyle() {
    if (document.getElementById('pe-style')) return;
    const s = document.createElement('style'); s.id = 'pe-style';
    s.textContent = `
.pe{display:flex;flex-direction:column;height:100%;background:#1a1a1a;color:#ddd;font-size:12px;outline:none;position:relative;user-select:none}
.pe button{font-family:inherit}
.pe-top{display:flex;align-items:center;gap:4px;padding:6px 8px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.07);flex-wrap:wrap}
.pe-b{padding:5px 9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:6px;color:#ccc;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:5px}
.pe-b:hover{background:rgba(255,255,255,.12)}.pe-b[disabled]{opacity:.35;cursor:default}
.pe-b.pri{background:rgba(0,212,255,.15);color:#00D4FF;border-color:rgba(0,212,255,.35)}
.pe-sep{width:1px;height:20px;background:rgba(255,255,255,.1);margin:0 3px}
.pe-main{flex:1;min-height:0;display:flex}
.pe-tools{display:flex;flex-direction:column;gap:3px;padding:6px;background:rgba(255,255,255,.03);border-right:1px solid rgba(255,255,255,.07);overflow:auto}
.pe-t{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:7px;border:1px solid transparent;background:transparent;color:#bbb;cursor:pointer}
.pe-t:hover{background:rgba(255,255,255,.08)}.pe-t.on{background:rgba(0,212,255,.2);border-color:rgba(0,212,255,.45);color:#00D4FF}
.pe-scroll{flex:1;min-width:0;overflow:auto;background:#222;padding:18px;position:relative}
.pe-wrap{position:relative;margin:0 auto;box-shadow:0 8px 30px rgba(0,0,0,.5);background-color:#fff;background-image:linear-gradient(45deg,#ccc 25%,transparent 25%,transparent 75%,#ccc 75%),linear-gradient(45deg,#ccc 25%,transparent 25%,transparent 75%,#ccc 75%);background-size:16px 16px;background-position:0 0,8px 8px}
.pe-wrap canvas{position:absolute;left:0;top:0}
.pe-ov{touch-action:none;cursor:crosshair}
.pe-side{width:226px;flex:none;overflow:auto;background:rgba(255,255,255,.03);border-left:1px solid rgba(255,255,255,.07);padding:8px;display:flex;flex-direction:column;gap:10px}
.pe-sec h4{margin:0 0 5px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#888;font-weight:600}
.pe-sw{display:flex;flex-wrap:wrap;gap:3px;align-items:center}
.pe-sw i{width:17px;height:17px;border-radius:4px;border:1px solid rgba(255,255,255,.2);cursor:pointer}
.pe-row{display:flex;align-items:center;gap:6px;margin:3px 0}.pe-row span{width:62px;color:#999;flex:none}.pe-row input[type=range]{flex:1;min-width:0}.pe-row b{width:28px;text-align:right;font-weight:500;color:#aaa}
.pe-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}.pe-grid .pe-b{justify-content:center;padding:5px 4px}
.pe-layers{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}
.pe-l{display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:6px;background:rgba(255,255,255,.04);border:1px solid transparent;cursor:pointer}
.pe-l.on{background:rgba(0,212,255,.14);border-color:rgba(0,212,255,.4)}
.pe-l .eye{width:18px;height:18px;border-radius:4px;border:1px solid #666;display:flex;align-items:center;justify-content:center;font-size:11px;flex:none}
.pe-l .eye.v{background:#00D4FF;color:#000;border-color:#00D4FF}.pe-l .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pe-status{display:flex;gap:14px;padding:4px 10px;background:rgba(0,0,0,.35);border-top:1px solid rgba(255,255,255,.07);color:#888;font-size:11px}
.pe-modal{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:50}
.pe-dlg{background:#2a2a2e;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:16px;min-width:270px;max-width:92%;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.pe-dlg h3{margin:0 0 10px;font-size:14px;color:#fff}.pe-dbtns{display:flex;gap:6px;justify-content:flex-end;margin-top:14px}
.pe-dlg input[type=text],.pe-dlg input[type=number],.pe-dlg select{background:#1a1a1a;color:#eee;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:5px 7px;font-size:12px;width:100%;box-sizing:border-box}
@media(max-width:700px){.pe-side{width:170px}}`;
    document.head.appendChild(s);
}

function setupPaint(win) {
    const body = win.querySelector('.window-body');
    LiteTabs.mount(body, 'paint', [
        { id: 'paint', label: tl('l.paint.photo_editor'), mount: (h) => paintRender(h) },
        { id: 'whiteboard', label: tl('l.paint.whiteboard'),
          mount: (h) => { h.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;opacity:.75;">⏳</div>'; LazyLoader.ensure('whiteboard').then(() => { h.innerHTML = ''; Whiteboard.render(h); }); },
          teardown: () => { if (typeof Whiteboard !== 'undefined' && Whiteboard.host) Whiteboard.teardown(); } }
    ]);
}

function paintOpenFile(filename, dirPath, dataUrl) {
    PaintState.openedFilename = filename;
    PaintState.openedDirPath = dirPath.slice();
    PaintState.pendingImage = dataUrl;
    openApp('paint');
    setTimeout(() => {
        const win = document.querySelector('.window[data-app="paint"]');
        if (win) setupPaint(win);
    }, 150);
}

function paintRender(host) {
    peInjectStyle();
    host.innerHTML = `
<div class="pe" tabindex="0">
  <div class="pe-top">
    <button class="pe-b" data-act="new">${tl('l.paint.new')}</button>
    <button class="pe-b" data-act="open">${tl('l.paint.open')}</button>
    <button class="pe-b" data-act="openlayer">${tl('l.paint.add_as_layer')}</button>
    ${PaintState.openedFilename ? `<button class="pe-b pri" data-act="save">${tl('l.paint.save')}</button>` : ''}
    <button class="pe-b pri" data-act="export">${tl('l.paint.export_png_jpg')}</button>
    <span class="pe-sep"></span>
    <button class="pe-b" data-act="undo" title="Ctrl+Z">${peIcon('undo', 15)}</button>
    <button class="pe-b" data-act="redo" title="Ctrl+Y">${peIcon('redo', 15)}</button>
    <span class="pe-sep"></span>
    <button class="pe-b" data-act="resize">${tl('l.paint.resize')}</button>
    <button class="pe-b" data-act="rotl" title="${tl('l.paint.rotate_left')}">${peIcon('rotl', 15)}</button>
    <button class="pe-b" data-act="rotr" title="${tl('l.paint.rotate_right')}">${peIcon('rotr', 15)}</button>
    <button class="pe-b" data-act="fliph" title="${tl('l.paint.flip_horizontal')}">${peIcon('fliph', 15)}</button>
    <button class="pe-b" data-act="flipv" title="${tl('l.paint.flip_vertical')}">${peIcon('flipv', 15)}</button>
    <button class="pe-b" data-act="crop">${tl('l.paint.crop_to_selection')}</button>
    <span class="pe-sep"></span>
    <button class="pe-b" data-act="zout">−</button><span data-s="zoomtxt" style="min-width:42px;text-align:center">100%</span><button class="pe-b" data-act="zin">+</button>
    <button class="pe-b" data-act="zfit">${tl('l.paint.fit')}</button>
    <input type="file" accept="image/*" style="display:none" data-file="open">
    <input type="file" accept="image/*" style="display:none" data-file="layer">
  </div>
  <div class="pe-main">
    <div class="pe-tools">${PE_TOOLS.map(t => `<button class="pe-t" data-tool="${t[0]}" title="${tl(t[1])}${t[2] ? ' (' + t[2] + ')' : ''}">${peIcon(t[0])}</button>`).join('')}</div>
    <div class="pe-scroll" data-s="scroll"><div class="pe-wrap" data-s="wrap"><canvas class="pe-view"></canvas><canvas class="pe-ov"></canvas></div></div>
    <div class="pe-side">
      <div class="pe-sec"><h4>${tl('l.paint.color')}</h4>
        <div class="pe-sw"><input type="color" data-in="color" value="${PE.color}" style="width:30px;height:24px;border:none;background:none;padding:0;cursor:pointer">
        ${PE_PALETTE.map(c => `<i data-act="swatch" data-c="${c}" style="background:${c}"></i>`).join('')}</div></div>
      <div class="pe-sec"><h4>${tl('l.paint.tool_options')}</h4>
        <label class="pe-row"><span>${tl('l.paint.size')}</span><input type="range" data-in="size" min="1" max="200" value="${PE.size}"><b data-v="size">${PE.size}</b></label>
        <label class="pe-row"><span>${tl('l.paint.opacity')}</span><input type="range" data-in="opacity" min="1" max="100" value="${PE.opacity}"><b data-v="opacity">${PE.opacity}</b></label>
        <label class="pe-row"><span>${tl('l.paint.tolerance')}</span><input type="range" data-in="tol" min="0" max="128" value="${PE.tol}"><b data-v="tol">${PE.tol}</b></label>
        <label class="pe-row"><span>${tl('l.paint.shape')}</span><input type="checkbox" data-in="filled" ${PE.filled ? 'checked' : ''}> ${tl('l.paint.filled')}</label></div>
      <div class="pe-sec"><h4>${tl('l.paint.edit')}</h4><div class="pe-grid">
        <button class="pe-b" data-act="selall">${tl('l.paint.select_all')}</button><button class="pe-b" data-act="desel">${tl('l.paint.deselect')}</button>
        <button class="pe-b" data-act="invsel">${tl('l.paint.invert')}</button><button class="pe-b" data-act="delsel">${tl('l.paint.delete')}</button>
        <button class="pe-b" data-act="copy">${tl('l.paint.copy')}</button><button class="pe-b" data-act="cut">${tl('l.paint.cut')}</button>
        <button class="pe-b" data-act="paste" style="grid-column:span 2">${tl('l.paint.paste')}</button></div></div>
      <div class="pe-sec"><h4>${tl('l.paint.filters')}</h4><div class="pe-grid">
        <button class="pe-b" data-flt="adjust">${tl('l.paint.adjust')}</button><button class="pe-b" data-flt="blur">${tl('l.paint.blur')}</button>
        <button class="pe-b" data-flt="gray">${tl('l.paint.grayscale')}</button><button class="pe-b" data-flt="sepia">${tl('l.paint.sepia')}</button>
        <button class="pe-b" data-flt="invert">${tl('l.paint.invert_2')}</button><button class="pe-b" data-flt="vintage">Vintage</button>
        <button class="pe-b" data-flt="sharpen">${tl('l.paint.sharpen')}</button><button class="pe-b" data-flt="emboss">${tl('l.paint.emboss')}</button>
        <button class="pe-b" data-flt="edge">${tl('l.paint.edges')}</button><button class="pe-b" data-flt="pixelate">${tl('l.paint.pixelate')}</button>
        <button class="pe-b" data-flt="vignette">${tl('l.paint.vignette')}</button><button class="pe-b" data-flt="posterize">Posterize</button></div></div>
      <div class="pe-sec"><h4>${tl('l.paint.layers')}</h4>
        <div class="pe-layers" data-s="layers"></div>
        <label class="pe-row"><span>${tl('l.paint.opacity')}</span><input type="range" data-in="lopacity" min="0" max="100" value="100"><b data-v="lopacity">100</b></label>
        <label class="pe-row"><span>${tl('l.paint.blend')}</span><select data-in="lblend" style="flex:1;min-width:0;background:#1a1a1a;color:#eee;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:3px">${PE_BLENDS.map(b => `<option value="${b[0]}">${tl(b[1])}</option>`).join('')}</select></label>
        <div class="pe-grid" style="grid-template-columns:repeat(3,1fr)">
          <button class="pe-b" data-act="ladd" title="${tl('l.paint.new_layer')}">${peIcon('plus', 15)}</button><button class="pe-b" data-act="ldup" title="${tl('l.paint.duplicate')}">${peIcon('copy', 15)}</button><button class="pe-b" data-act="ldel" title="${tl('l.paint.delete')}">${peIcon('trash', 15)}</button>
          <button class="pe-b" data-act="lup" title="${tl('l.paint.up')}">${peIcon('up', 15)}</button><button class="pe-b" data-act="ldown" title="${tl('l.paint.down')}">${peIcon('down', 15)}</button><button class="pe-b" data-act="lmerge" title="${tl('l.paint.merge_down')}">${peIcon('merge', 15)}</button></div></div>
    </div>
  </div>
  <div class="pe-status"><span data-s="pos">0, 0</span><span data-s="size"></span><span data-s="tool"></span></div>
</div>`;

    const root = host.querySelector('.pe');
    PE.root = root;
    PE.view = root.querySelector('.pe-view');
    PE.ov = root.querySelector('.pe-ov');
    PE.view.getContext('2d', { willReadFrequently: true });
    peBind(root);

    if (PaintState.pendingImage) {
        const src = PaintState.pendingImage; PaintState.pendingImage = null;
        if (!PE.doc) peNewDoc(900, 600, '#ffffff'); else peAttachDoc(true);
        peLoadImage(src, 'doc');
    } else if (!PE.doc) {
        peNewDoc(900, 600, '#ffffff');
    } else {
        peAttachDoc(true);
    }
    peSetTool(PE.tool);
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => { if (PE.auto && peAlive() && PE.root === root) peFit(); }).observe(root.querySelector('[data-s="scroll"]'));
    }
}

function peMakeLayer(name, w, h) {
    return { id: ++PE.nid, name, visible: true, opacity: 1, blend: 'source-over', c: peCanvas(w, h) };
}
function peNewDoc(w, h, bg) {
    const d = { w, h, active: 0, layers: [] };
    const l = peMakeLayer(tl('l.paint.background'), w, h);
    if (bg) { const g = peG(l.c); g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    d.layers.push(l);
    PE.doc = d; PE.sel = null; PE.hist = []; PE.redo = [];
    peAttachDoc(true);
}
function peAttachDoc(fit) {
    if (!PE.view || !PE.doc) return;
    const d = PE.doc;
    PE.view.width = PE.ov.width = d.w; PE.view.height = PE.ov.height = d.h;
    if (fit) { PE.auto = true; peFit(); } else peApplyZoom();
    peRefresh();
}
function peApplyZoom() {
    if (!PE.root || !PE.doc) return;
    const d = PE.doc, z = PE.zoom, wrap = PE.root.querySelector('[data-s="wrap"]');
    if (!wrap) return;
    wrap.style.width = Math.round(d.w * z) + 'px'; wrap.style.height = Math.round(d.h * z) + 'px';
    [PE.view, PE.ov].forEach(c => { c.style.width = wrap.style.width; c.style.height = wrap.style.height; });
    const zt = PE.root.querySelector('[data-s="zoomtxt"]'); if (zt) zt.textContent = Math.round(z * 100) + '%';
    peOverlay();
}
function peFit(n) {
    n = n || 0;
    if (!PE.root || !PE.doc) return;
    const sc = PE.root.querySelector('[data-s="scroll"]');
    if ((!peAlive() || sc.clientWidth < 60) && n < 10) { setTimeout(() => peFit(n + 1), 80); }
    const aw = Math.max(100, sc.clientWidth - 40), ah = Math.max(100, sc.clientHeight - 40);
    PE.zoom = peClamp(Math.min(aw / PE.doc.w, ah / PE.doc.h, 1), 0.05, 8);
    PE.auto = true;
    peApplyZoom();
}
function peSetZoom(z) { PE.auto = false; PE.zoom = peClamp(z, 0.05, 16); peApplyZoom(); }
function peRefresh() { peRender(); peLayersUI(); peOverlay(); peUpdBtns(); peStatus(); }
function peRender() {
    if (!PE.view || !PE.doc) return;
    const g = peG(PE.view); g.clearRect(0, 0, PE.view.width, PE.view.height);
    for (const l of PE.doc.layers) {
        if (!l.visible) continue;
        g.globalAlpha = l.opacity; g.globalCompositeOperation = l.blend; g.drawImage(l.c, 0, 0);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function peFlatten(bg) {
    const d = PE.doc, c = peCanvas(d.w, d.h), g = peG(c);
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, d.w, d.h); }
    for (const l of d.layers) { if (!l.visible) continue; g.globalAlpha = l.opacity; g.globalCompositeOperation = l.blend; g.drawImage(l.c, 0, 0); }
    return c;
}
function peStatus() {
    if (!peAlive() || !PE.doc) return;
    const q = (k) => PE.root.querySelector(`[data-s="${k}"]`);
    q('size').textContent = `${PE.doc.w} × ${PE.doc.h} px`;
    const t = PE_TOOLS.find(x => x[0] === PE.tool); q('tool').textContent = t ? tl(t[1]) : '';
}
function peUpdBtns() {
    if (!peAlive()) return;
    const u = PE.root.querySelector('[data-act="undo"]'), r = PE.root.querySelector('[data-act="redo"]');
    if (u) u.disabled = !PE.hist.length;
    if (r) r.disabled = !PE.redo.length;
}

function peSnap() {
    const d = PE.doc;
    return { w: d.w, h: d.h, active: d.active, sel: PE.sel ? peCopy(PE.sel.mask) : null,
        layers: d.layers.map(l => ({ id: l.id, name: l.name, visible: l.visible, opacity: l.opacity, blend: l.blend, c: peCopy(l.c) })) };
}
function pushUndo() {
    PE.hist.push(peSnap()); if (PE.hist.length > 25) PE.hist.shift();
    PE.redo = []; peUpdBtns();
}
function peRestore(s) {
    PE.doc = { w: s.w, h: s.h, active: s.active, layers: s.layers.map(x => Object.assign({}, x)) };
    PE.sel = null;
    if (s.sel) { const bb = peBBox(s.sel); if (bb) PE.sel = { mask: s.sel, tint: peTint(s.sel), bbox: bb }; }
    const sizeChanged = PE.view.width !== s.w || PE.view.height !== s.h;
    peAttachDoc(sizeChanged);
}
function peUndo() { if (!PE.hist.length) return; PE.redo.push(peSnap()); peRestore(PE.hist.pop()); }
function peRedo() { if (!PE.redo.length) return; PE.hist.push(peSnap()); peRestore(PE.redo.pop()); }

function peBBox(m) {
    const w = m.width, h = m.height, d = peG(m).getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function peTint(m) {
    const t = peCopy(m), g = peG(t);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(0,140,255,0.28)'; g.fillRect(0, 0, t.width, t.height);
    return t;
}
function peSetSel(m, add) {
    if (add && PE.sel) { const u = peCopy(PE.sel.mask); peG(u).drawImage(m, 0, 0); m = u; }
    const bb = peBBox(m);
    PE.sel = bb ? { mask: m, tint: peTint(m), bbox: bb } : null;
    peOverlay();
}
function peClip(src) {
    if (!PE.sel) return src;
    const t = peCopy(src), g = peG(t);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(PE.sel.mask, 0, 0);
    return t;
}
function peOverlay(extra) {
    if (!PE.ov || !PE.doc) return;
    const g = peG(PE.ov); g.clearRect(0, 0, PE.ov.width, PE.ov.height);
    const px = 1 / PE.zoom;
    if (PE.sel) {
        g.drawImage(PE.sel.tint, 0, 0);
        const b = PE.sel.bbox; g.lineWidth = px;
        g.strokeStyle = '#fff'; g.setLineDash([]); g.strokeRect(b.x + .5 * px, b.y + .5 * px, b.w - px, b.h - px);
        g.strokeStyle = '#000'; g.setLineDash([5 * px, 5 * px]); g.strokeRect(b.x + .5 * px, b.y + .5 * px, b.w - px, b.h - px); g.setLineDash([]);
    }
    if (extra) extra(g, px);
}
function peMaskFromFlood(m, w, h) {
    const c = peCanvas(w, h), g = peG(c), img = g.createImageData(w, h), d = img.data;
    for (let p = 0; p < w * h; p++) if (m[p]) d[p * 4 + 3] = 255;
    g.putImageData(img, 0, 0); return c;
}
function peFlood(img, sx, sy, tol) {
    const w = img.width, h = img.height, d = img.data, m = new Uint8Array(w * h), seen = new Uint8Array(w * h);
    const i0 = (sy * w + sx) * 4, r = d[i0], g = d[i0 + 1], b = d[i0 + 2], a = d[i0 + 3];
    const stack = [sx + sy * w]; seen[stack[0]] = 1;
    while (stack.length) {
        const p = stack.pop(), i = p * 4;
        if (Math.abs(d[i] - r) > tol || Math.abs(d[i + 1] - g) > tol || Math.abs(d[i + 2] - b) > tol || Math.abs(d[i + 3] - a) > tol) continue;
        m[p] = 1;
        const x = p % w, y = (p / w) | 0;
        if (x > 0 && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
        if (x < w - 1 && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
        if (y > 0 && !seen[p - w]) { seen[p - w] = 1; stack.push(p - w); }
        if (y < h - 1 && !seen[p + w]) { seen[p + w] = 1; stack.push(p + w); }
    }
    return m;
}

function peSetTool(t) {
    PE.tool = t;
    if (!peAlive()) return;
    PE.root.querySelectorAll('.pe-t').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    PE.ov.style.cursor = t === 'move' ? 'move' : (t === 'text' ? 'text' : 'crosshair');
    peStatus();
}
function pePos(e) {
    const r = PE.ov.getBoundingClientRect();
    return { x: (e.clientX - r.left) * PE.doc.w / r.width, y: (e.clientY - r.top) * PE.doc.h / r.height };
}
function peBeginStroke() {
    const l = peLayer(); PE.snap = peCopy(l.c); PE.stroke = peCanvas(l.c.width, l.c.height);
}
function peApplyStroke(erase) {
    const l = peLayer(), g = peG(l.c);
    g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, l.c.width, l.c.height); g.drawImage(PE.snap, 0, 0);
    g.globalAlpha = PE.opacity / 100; g.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    g.drawImage(peClip(PE.stroke), 0, 0); g.restore();
    peRender();
}
function peEndStroke() { PE.snap = null; PE.stroke = null; }
function peDrawShape(g, t, a, b, shift) {
    let x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
    if (shift) {
        if (t === 'line') { const ang = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(ang) * len; y2 = y1 + Math.sin(ang) * len; }
        else { const s = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); x2 = x1 + (x2 < x1 ? -s : s); y2 = y1 + (y2 < y1 ? -s : s); }
    }
    g.lineWidth = PE.size; g.strokeStyle = PE.color; g.fillStyle = PE.color; g.lineJoin = 'round'; g.lineCap = 'round';
    if (t === 'line') { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    else if (t === 'rect') {
        const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
        if (PE.filled) g.fillRect(x, y, w, h); else g.strokeRect(x, y, w, h);
    } else {
        const rx = Math.abs(x2 - x1) / 2, ry = Math.abs(y2 - y1) / 2;
        g.beginPath(); g.ellipse(Math.min(x1, x2) + rx, Math.min(y1, y2) + ry, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2);
        if (PE.filled) g.fill(); else g.stroke();
    }
}
function peDown(e) {
    if (!PE.doc || (e.pointerType === 'mouse' && e.button !== 0)) return;
    PE.root.focus({ preventScroll: true });
    const p = pePos(e), t = PE.tool;
    const nonDraw = ['picker', 'rsel', 'esel', 'lasso', 'wand'];
    if (!nonDraw.includes(t) && !peLayer().visible) { peNotify(tl('l.paint.the_active_layer_is_hidden')); return; }
    try { PE.ov.setPointerCapture(e.pointerId); } catch (_) { }
    PE.drag = { t, start: p, last: p, pts: [p], shift: e.shiftKey };
    if (t === 'brush' || t === 'eraser') {
        pushUndo(); peBeginStroke();
        const g = peG(PE.stroke); g.fillStyle = PE.color; g.beginPath(); g.arc(p.x, p.y, PE.size / 2, 0, Math.PI * 2); g.fill();
        peApplyStroke(t === 'eraser');
    } else if (t === 'line' || t === 'rect' || t === 'ellipse') {
        pushUndo(); peBeginStroke();
    } else if (t === 'fill') {
        PE.drag = null; peFillAt(p);
    } else if (t === 'picker') {
        PE.drag = null;
        const x = Math.floor(p.x), y = Math.floor(p.y);
        if (x >= 0 && y >= 0 && x < PE.doc.w && y < PE.doc.h) {
            const d = peG(PE.view).getImageData(x, y, 1, 1).data;
            peSetColor('#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''));
        }
    } else if (t === 'text') {
        PE.drag = null; peTextAt(p);
    } else if (t === 'wand') {
        PE.drag = null;
        const x = Math.floor(p.x), y = Math.floor(p.y);
        if (x >= 0 && y >= 0 && x < PE.doc.w && y < PE.doc.h) {
            const img = peG(PE.view).getImageData(0, 0, PE.doc.w, PE.doc.h);
            peSetSel(peMaskFromFlood(peFlood(img, x, y, PE.tol), PE.doc.w, PE.doc.h), e.shiftKey);
        }
    } else if (t === 'move') {
        peBeginMove();
    }
}
function peMove(e) {
    if (!PE.doc) return;
    const p = pePos(e);
    const ps = PE.root && PE.root.querySelector('[data-s="pos"]'); if (ps) ps.textContent = `${Math.floor(p.x)}, ${Math.floor(p.y)}`;
    const dr = PE.drag; if (!dr) return;
    const t = dr.t;
    if (t === 'brush' || t === 'eraser') {
        const g = peG(PE.stroke);
        g.strokeStyle = PE.color; g.lineWidth = PE.size; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(dr.last.x, dr.last.y); g.lineTo(p.x, p.y); g.stroke();
        dr.last = p; peApplyStroke(t === 'eraser');
    } else if (t === 'line' || t === 'rect' || t === 'ellipse') {
        const g = peG(PE.stroke); g.clearRect(0, 0, PE.stroke.width, PE.stroke.height);
        peDrawShape(g, t, dr.start, p, e.shiftKey); peApplyStroke(false);
    } else if (t === 'rsel' || t === 'esel') {
        peOverlay((g, px) => {
            const x = Math.min(dr.start.x, p.x), y = Math.min(dr.start.y, p.y), w = Math.abs(p.x - dr.start.x), h = Math.abs(p.y - dr.start.y);
            g.lineWidth = px; g.strokeStyle = '#fff'; g.setLineDash([]); peSelPath(g, t, x, y, w, h); g.stroke();
            g.strokeStyle = '#000'; g.setLineDash([5 * px, 5 * px]); peSelPath(g, t, x, y, w, h); g.stroke(); g.setLineDash([]);
        });
    } else if (t === 'lasso') {
        dr.pts.push(p);
        peOverlay((g, px) => {
            g.lineWidth = px; g.strokeStyle = '#fff'; g.beginPath(); dr.pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
            g.strokeStyle = '#000'; g.setLineDash([5 * px, 5 * px]); g.stroke(); g.setLineDash([]);
        });
    } else if (t === 'move' && dr.mv) {
        const dx = Math.round(p.x - dr.start.x), dy = Math.round(p.y - dr.start.y), mv = dr.mv, l = peLayer(), g = peG(l.c);
        g.clearRect(0, 0, l.c.width, l.c.height);
        if (mv.base) g.drawImage(mv.base, 0, 0);
        g.drawImage(mv.fl, dx, dy);
        if (PE.sel && mv.mask0) {
            const mg = peG(PE.sel.mask), tg = peG(PE.sel.tint);
            mg.clearRect(0, 0, l.c.width, l.c.height); mg.drawImage(mv.mask0, dx, dy);
            tg.clearRect(0, 0, l.c.width, l.c.height); tg.drawImage(mv.tint0, dx, dy);
            PE.sel.bbox = { x: mv.bb0.x + dx, y: mv.bb0.y + dy, w: mv.bb0.w, h: mv.bb0.h };
        }
        peRender(); peOverlay();
    }
}
function peSelPath(g, t, x, y, w, h) {
    g.beginPath();
    if (t === 'esel') g.ellipse(x + w / 2, y + h / 2, Math.max(.1, w / 2), Math.max(.1, h / 2), 0, 0, Math.PI * 2); else g.rect(x, y, w, h);
}
function peUp(e) {
    const dr = PE.drag; PE.drag = null;
    if (!dr || !PE.doc) return;
    const t = dr.t, p = pePos(e);
    if (t === 'brush' || t === 'eraser' || t === 'line' || t === 'rect' || t === 'ellipse') { peEndStroke(); peLayersUI(); }
    else if (t === 'rsel' || t === 'esel') {
        const x = Math.min(dr.start.x, p.x), y = Math.min(dr.start.y, p.y), w = Math.abs(p.x - dr.start.x), h = Math.abs(p.y - dr.start.y);
        if (w < 2 && h < 2) { if (!dr.shift) PE.sel = null; peOverlay(); return; }
        const m = peCanvas(PE.doc.w, PE.doc.h), g = peG(m); g.fillStyle = '#000'; peSelPath(g, t, x, y, w, h); g.fill();
        peSetSel(m, dr.shift);
    } else if (t === 'lasso') {
        if (dr.pts.length < 3) { if (!dr.shift) PE.sel = null; peOverlay(); return; }
        const m = peCanvas(PE.doc.w, PE.doc.h), g = peG(m); g.fillStyle = '#000'; g.beginPath();
        dr.pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath(); g.fill();
        peSetSel(m, dr.shift);
    } else if (t === 'move') { peLayersUI(); }
}
function peBeginMove() {
    pushUndo();
    const l = peLayer(), mv = {};
    if (PE.sel) {
        mv.fl = peClip(l.c);
        const base = peCopy(l.c), g = peG(base); g.globalCompositeOperation = 'destination-out'; g.drawImage(PE.sel.mask, 0, 0);
        mv.base = base; mv.mask0 = peCopy(PE.sel.mask); mv.tint0 = peCopy(PE.sel.tint); mv.bb0 = Object.assign({}, PE.sel.bbox);
    } else { mv.fl = peCopy(l.c); mv.base = null; }
    PE.drag.mv = mv;
}
function peFillAt(p) {
    const l = peLayer(), w = l.c.width, h = l.c.height, x = Math.floor(p.x), y = Math.floor(p.y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    if (!l.visible) { peNotify(tl('l.paint.the_active_layer_is_hidden')); return; }
    pushUndo();
    const g = peG(l.c), img = g.getImageData(0, 0, w, h), d = img.data, m = peFlood(img, x, y, PE.tol);
    const sm = PE.sel ? peG(PE.sel.mask).getImageData(0, 0, w, h).data : null;
    const c = peHex(PE.color), a = PE.opacity / 100;
    for (let q = 0; q < w * h; q++) {
        if (!m[q] || (sm && !sm[q * 4 + 3])) continue;
        const i = q * 4, da = d[i + 3] / 255, oa = a + da * (1 - a);
        for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * da * (1 - a)) / oa;
        d[i + 3] = oa * 255;
    }
    g.putImageData(img, 0, 0); peRefresh();
}
function peTextAt(p) {
    const txt = prompt(tl('l.paint.text_2'), '');
    if (!txt) return;
    pushUndo(); peBeginStroke();
    const g = peG(PE.stroke), fs = PE.size * 2 + 10;
    g.font = `${fs}px sans-serif`; g.fillStyle = PE.color; g.textBaseline = 'top';
    txt.split('\n').forEach((ln, i) => g.fillText(ln, p.x, p.y + i * fs * 1.2));
    peApplyStroke(false); peEndStroke(); peLayersUI();
}
function peSetColor(c) {
    PE.color = c;
    const i = PE.root && PE.root.querySelector('[data-in="color"]'); if (i) i.value = c;
}

function peLayersUI() {
    if (!peAlive() || !PE.doc) return;
    const box = PE.root.querySelector('[data-s="layers"]'), d = PE.doc;
    box.innerHTML = '';
    for (let i = d.layers.length - 1; i >= 0; i--) {
        const l = d.layers[i], row = document.createElement('div');
        row.className = 'pe-l' + (i === d.active ? ' on' : ''); row.dataset.li = i;
        row.innerHTML = `<span class="eye ${l.visible ? 'v' : ''}" data-eye="${i}">${l.visible ? '✓' : ''}</span><span class="nm"></span>`;
        row.querySelector('.nm').textContent = l.name;
        box.appendChild(row);
    }
    const l = peLayer(), lo = PE.root.querySelector('[data-in="lopacity"]'), lb = PE.root.querySelector('[data-in="lblend"]');
    lo.value = Math.round(l.opacity * 100); PE.root.querySelector('[data-v="lopacity"]').textContent = lo.value; lb.value = l.blend;
}
function peLayerOp(op) {
    const d = PE.doc, i = d.active;
    if (op === 'add') { pushUndo(); d.layers.splice(i + 1, 0, peMakeLayer(tl('l.paint.layer') + (PE.nid + 1), d.w, d.h)); d.active = i + 1; }
    else if (op === 'dup') { pushUndo(); const l = d.layers[i], n = peMakeLayer(l.name + tl('l.paint.copy_2'), d.w, d.h); peG(n.c).drawImage(l.c, 0, 0); n.opacity = l.opacity; n.blend = l.blend; d.layers.splice(i + 1, 0, n); d.active = i + 1; }
    else if (op === 'del') {
        if (d.layers.length < 2) { peNotify(tl('l.paint.at_least_one_layer_must_remain')); return; }
        pushUndo(); d.layers.splice(i, 1); d.active = Math.max(0, i - 1);
    }
    else if (op === 'up') { if (i >= d.layers.length - 1) return; pushUndo(); [d.layers[i], d.layers[i + 1]] = [d.layers[i + 1], d.layers[i]]; d.active = i + 1; }
    else if (op === 'down') { if (i <= 0) return; pushUndo(); [d.layers[i], d.layers[i - 1]] = [d.layers[i - 1], d.layers[i]]; d.active = i - 1; }
    else if (op === 'merge') {
        if (i <= 0) return; pushUndo();
        const up = d.layers[i], lo = d.layers[i - 1], g = peG(lo.c);
        g.save(); g.globalAlpha = up.opacity; g.globalCompositeOperation = up.blend; g.drawImage(up.c, 0, 0); g.restore();
        d.layers.splice(i, 1); d.active = i - 1;
    }
    peRefresh();
}
function peAddLayerFromCanvas(src, name) {
    pushUndo();
    const d = PE.doc;
    let sc = 1; if (src.width > d.w || src.height > d.h) sc = Math.min(d.w / src.width, d.h / src.height);
    const w = Math.round(src.width * sc), h = Math.round(src.height * sc);
    const l = peMakeLayer(name, d.w, d.h), g = peG(l.c); g.imageSmoothingQuality = 'high';
    const ox = PE.sel ? PE.sel.bbox.x : Math.round((d.w - w) / 2), oy = PE.sel ? PE.sel.bbox.y : Math.round((d.h - h) / 2);
    g.drawImage(src, ox, oy, w, h);
    d.layers.splice(d.active + 1, 0, l); d.active++;
    peSetTool('move'); peRefresh();
}

function peLoadImage(src, mode) {
    const img = new Image();
    img.onload = () => {
        let w = img.naturalWidth, h = img.naturalHeight; const mx = 4096;
        if (Math.max(w, h) > mx) { const s = mx / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
        const c = peCanvas(w, h); peG(c).drawImage(img, 0, 0, w, h);
        if (mode === 'doc') {
            const d = { w, h, active: 0, layers: [] }, l = peMakeLayer(tl('l.paint.image'), w, h);
            peG(l.c).drawImage(c, 0, 0); d.layers.push(l);
            PE.doc = d; PE.sel = null; PE.hist = []; PE.redo = [];
            peAttachDoc(true);
        } else if (PE.doc) peAddLayerFromCanvas(c, tl('l.paint.added_image'));
    };
    img.onerror = () => peNotify(tl('l.paint.could_not_open_image'));
    img.src = src;
}
function peReadFile(file, mode) {
    if (!file || !/^image\//.test(file.type)) return;
    const fr = new FileReader(); fr.onload = () => peLoadImage(fr.result, mode); fr.readAsDataURL(file);
}
function peTransformAll(fn, nw, nh) {
    pushUndo();
    const d = PE.doc;
    d.layers.forEach(l => { const n = peCanvas(nw, nh); fn(peG(n), l.c); l.c = n; });
    d.w = nw; d.h = nh; PE.sel = null; peAttachDoc(true);
}
function peRotate(dir) {
    const d = PE.doc, W = d.w, H = d.h;
    peTransformAll((g, c) => { if (dir > 0) { g.translate(H, 0); g.rotate(Math.PI / 2); } else { g.translate(0, W); g.rotate(-Math.PI / 2); } g.drawImage(c, 0, 0); }, H, W);
}
function peFlip(horiz) {
    const d = PE.doc, W = d.w, H = d.h;
    peTransformAll((g, c) => { if (horiz) { g.translate(W, 0); g.scale(-1, 1); } else { g.translate(0, H); g.scale(1, -1); } g.drawImage(c, 0, 0); }, W, H);
}
function peCropSel() {
    if (!PE.sel) { peNotify(tl('l.paint.make_a_selection_first')); return; }
    const b = PE.sel.bbox;
    peTransformAll((g, c) => g.drawImage(c, -b.x, -b.y), b.w, b.h);
}
function peResizeDlg() {
    const d = PE.doc;
    const m = peModal(tl('l.paint.resize_image'),
        `<label class="pe-row"><span>${tl('l.paint.width')}</span><input type="number" min="1" max="8192" data-k="w" value="${d.w}"></label>
         <label class="pe-row"><span>${tl('l.paint.height')}</span><input type="number" min="1" max="8192" data-k="h" value="${d.h}"></label>
         <label class="pe-row"><span></span><input type="checkbox" data-k="lock" checked> ${tl('l.paint.keep_ratio')}</label>`,
        [{ label: tl('l.paint.cancel') }, { label: tl('l.paint.apply'), primary: true, onClick: (el) => {
            const w = peClamp((+el.querySelector('[data-k="w"]').value) | 0, 1, 8192), h = peClamp((+el.querySelector('[data-k="h"]').value) | 0, 1, 8192);
            peTransformAll((g, c) => { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); }, w, h);
        } }]);
    const W = m.el.querySelector('[data-k="w"]'), H = m.el.querySelector('[data-k="h"]'), lock = m.el.querySelector('[data-k="lock"]');
    W.oninput = () => { if (lock.checked) H.value = Math.max(1, Math.round(W.value * d.h / d.w)); };
    H.oninput = () => { if (lock.checked) W.value = Math.max(1, Math.round(H.value * d.w / d.h)); };
}
function peNewDlg() {
    peModal(tl('l.paint.new_document'),
        `<label class="pe-row"><span>${tl('l.paint.width')}</span><input type="number" min="1" max="8192" data-k="w" value="1200"></label>
         <label class="pe-row"><span>${tl('l.paint.height')}</span><input type="number" min="1" max="8192" data-k="h" value="800"></label>
         <label class="pe-row"><span>${tl('l.paint.background')}</span><select data-k="bg"><option value="#ffffff">${tl('l.paint.white')}</option><option value="#000000">${tl('l.paint.black')}</option><option value="">${tl('l.paint.transparent')}</option></select></label>`,
        [{ label: tl('l.paint.cancel') }, { label: tl('l.paint.create'), primary: true, onClick: (el) => {
            const w = peClamp((+el.querySelector('[data-k="w"]').value) | 0, 1, 8192), h = peClamp((+el.querySelector('[data-k="h"]').value) | 0, 1, 8192);
            PaintState.openedFilename = null; peNewDoc(w, h, el.querySelector('[data-k="bg"]').value);
        } }]);
}

function peDataUrl(fmt, q) {
    if (fmt === 'jpg') return peFlatten('#ffffff').toDataURL('image/jpeg', q);
    return peFlatten(null).toDataURL('image/png');
}
function peNotify(msg) { if (typeof showNotification === 'function') showNotification('🖼️', msg, '🖼️'); else alert(msg); }
function peExportDlg() {
    const base = (PaintState.openedFilename || tl('l.paint.drawing')).replace(/\.(png|jpe?g)$/i, '');
    const isJpg = /\.jpe?g$/i.test(PaintState.openedFilename || '');
    const m = peModal(tl('l.paint.export'),
        `<label class="pe-row"><span>${tl('l.paint.name')}</span><input type="text" data-k="n" value="${base.replace(/"/g, '&quot;')}"></label>
         <label class="pe-row"><span>${tl('l.paint.format')}</span><select data-k="f"><option value="png" ${isJpg ? '' : 'selected'}>PNG</option><option value="jpg" ${isJpg ? 'selected' : ''}>JPG</option></select></label>
         <label class="pe-row" data-k="qr"><span>${tl('l.paint.quality')}</span><input type="range" min="10" max="100" value="90" data-k="q"><b>90</b></label>`,
        [{ label: tl('l.paint.cancel') },
         { label: tl('l.paint.save_to_files'), onClick: (el) => { peDoExport(el, false); } },
         { label: tl('l.paint.download'), primary: true, onClick: (el) => { peDoExport(el, true); } }]);
    const f = m.el.querySelector('[data-k="f"]'), q = m.el.querySelector('[data-k="q"]'), qr = m.el.querySelector('[data-k="qr"]');
    const upd = () => { qr.style.display = f.value === 'jpg' ? '' : 'none'; q.nextElementSibling.textContent = q.value; };
    f.onchange = upd; q.oninput = upd; upd();
}
function peDoExport(el, download) {
    const fmt = el.querySelector('[data-k="f"]').value, q = +el.querySelector('[data-k="q"]').value / 100;
    const name = (el.querySelector('[data-k="n"]').value || 'image').replace(/\.(png|jpe?g)$/i, '') + '.' + fmt;
    const url = peDataUrl(fmt, q);
    if (download) {
        const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        return;
    }
    try {
        const dir = VirtualFS.getCurrentDir(), uniq = (dir && typeof archiveUniqueName === 'function') ? archiveUniqueName(dir, name) : name;
        if (VirtualFS.createFile(uniq, url)) { showNotification(tl('l.paint.saved'), uniq, '💾', true); if (typeof renderExplorer === 'function') renderExplorer(); }
        else showNotification('❌', tl('l.paint.could_not_save'), '❌');
    } catch (e) { showNotification('❌', tl('l.paint.could_not_save'), '❌'); }
}
function peSaveOverwrite() {
    const fn = PaintState.openedFilename; if (!fn) return;
    const dir = (typeof explorerResolveDirNode === 'function' ? explorerResolveDirNode(PaintState.openedDirPath) : null) || VirtualFS.getCurrentDir();
    if (!dir || !dir.children[fn]) { peNotify(tl('l.paint.original_file_not_found_use_export')); return; }
    const url = peDataUrl(/\.jpe?g$/i.test(fn) ? 'jpg' : 'png', .92), node = dir.children[fn];
    node.content = url; node.size = VirtualFS.formatSize(url.length); node.modified = new Date().toISOString();
    VirtualFS.scheduleSave();
    showNotification(tl('l.paint.saved'), fn, '💾', true);
    if (typeof renderExplorer === 'function') renderExplorer();
}

function peCopySel(cut) {
    const l = peLayer(); let c;
    if (PE.sel) { const bb = PE.sel.bbox, full = peClip(l.c); c = peCanvas(bb.w, bb.h); peG(c).drawImage(full, -bb.x, -bb.y); }
    else c = peCopy(l.c);
    PE.clip = c;
    try { c.toBlob(b => { if (b && navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).catch(() => { }); }); } catch (_) { }
    if (cut) peDeleteSel();
}
function peDeleteSel() {
    pushUndo();
    const l = peLayer(), g = peG(l.c);
    if (PE.sel) { g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(PE.sel.mask, 0, 0); g.restore(); }
    else g.clearRect(0, 0, l.c.width, l.c.height);
    peRefresh();
}
function pePaste() {
    if (PE.clip) { peAddLayerFromCanvas(PE.clip, tl('l.paint.pasted')); return; }
    if (navigator.clipboard && navigator.clipboard.read) {
        navigator.clipboard.read().then(items => {
            for (const it of items) { const ty = it.types.find(x => x.startsWith('image/')); if (ty) { it.getType(ty).then(b => peReadFile(new File([b], 'p', { type: ty }), 'layer')); return; } }
        }).catch(() => { });
    }
}
function peSelAll() { const m = peCanvas(PE.doc.w, PE.doc.h), g = peG(m); g.fillRect(0, 0, m.width, m.height); peSetSel(m, false); }
function peSelInvert() {
    if (!PE.sel) { peSelAll(); return; }
    const m = peCanvas(PE.doc.w, PE.doc.h), g = peG(m); g.fillRect(0, 0, m.width, m.height);
    g.globalCompositeOperation = 'destination-out'; g.drawImage(PE.sel.mask, 0, 0);
    peSetSel(m, false);
}

const peImg = (c) => peG(c).getImageData(0, 0, c.width, c.height);
const peFromImg = (img) => { const c = peCanvas(img.width, img.height); peG(c).putImageData(img, 0, 0); return c; };
function peMap(c, fn) { const img = peImg(c), d = img.data; for (let i = 0; i < d.length; i += 4) fn(d, i); return peFromImg(img); }
function peConv(c, k, bias) {
    const w = c.width, h = c.height, src = peImg(c), s = src.data, out = peG(c).createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
            const xx = peClamp(x + i, 0, w - 1), yy = peClamp(y + j, 0, h - 1), q = (yy * w + xx) * 4, kv = k[(j + 1) * 3 + i + 1];
            r += s[q] * kv; g += s[q + 1] * kv; b += s[q + 2] * kv;
        }
        const p = (y * w + x) * 4; o[p] = r + bias; o[p + 1] = g + bias; o[p + 2] = b + bias; o[p + 3] = s[p + 3];
    }
    return peFromImg(out);
}
function peBoxBlurData(data, w, h, r) {
    if (r < 1) return;
    const win = 2 * r + 1, tmp = new Uint8ClampedArray(data.length);
    for (let y = 0; y < h; y++) for (let ch = 0; ch < 4; ch++) {
        const row = y * w * 4 + ch; let sum = 0;
        for (let x = -r; x <= r; x++) sum += data[row + peClamp(x, 0, w - 1) * 4];
        for (let x = 0; x < w; x++) { tmp[row + x * 4] = sum / win; sum += data[row + Math.min(w - 1, x + r + 1) * 4] - data[row + Math.max(0, x - r) * 4]; }
    }
    for (let x = 0; x < w; x++) for (let ch = 0; ch < 4; ch++) {
        const col = x * 4 + ch; let sum = 0;
        for (let y = -r; y <= r; y++) sum += tmp[col + peClamp(y, 0, h - 1) * w * 4];
        for (let y = 0; y < h; y++) { data[col + y * w * 4] = sum / win; sum += tmp[col + Math.min(h - 1, y + r + 1) * w * 4] - tmp[col + Math.max(0, y - r) * w * 4]; }
    }
}
const PEF = {
    adjust(c, p) {
        const img = peImg(c), d = img.data, br = p.br * 2.55, cc = p.ct * 2.55, cf = (259 * (cc + 255)) / (255 * (259 - cc)), sat = 1 + p.sa / 100, wm = p.wm * 0.6;
        const hr = p.hu * Math.PI / 180, cs = Math.cos(hr), sn = Math.sin(hr);
        const m = [.213 + cs * .787 - sn * .213, .715 - cs * .715 - sn * .715, .072 - cs * .072 + sn * .928,
            .213 - cs * .213 + sn * .143, .715 + cs * .285 + sn * .140, .072 - cs * .072 - sn * .283,
            .213 - cs * .213 - sn * .787, .715 - cs * .715 + sn * .715, .072 + cs * .928 + sn * .072];
        for (let i = 0; i < d.length; i += 4) {
            let r = d[i], g = d[i + 1], b = d[i + 2];
            if (p.hu) { const nr = r * m[0] + g * m[1] + b * m[2], ng = r * m[3] + g * m[4] + b * m[5], nb = r * m[6] + g * m[7] + b * m[8]; r = nr; g = ng; b = nb; }
            r += br + wm; g += br; b += br - wm;
            r = cf * (r - 128) + 128; g = cf * (g - 128) + 128; b = cf * (b - 128) + 128;
            if (sat !== 1) { const y = .299 * r + .587 * g + .114 * b; r = y + (r - y) * sat; g = y + (g - y) * sat; b = y + (b - y) * sat; }
            d[i] = r; d[i + 1] = g; d[i + 2] = b;
        }
        let out = peFromImg(img);
        if (p.bl > 0) out = PEF.blur(out, { r: p.bl });
        return out;
    },
    blur(c, p) { const img = peImg(c), r = Math.round(p.r); peBoxBlurData(img.data, c.width, c.height, r); peBoxBlurData(img.data, c.width, c.height, Math.max(1, Math.round(r / 2))); return peFromImg(img); },
    gray: (c) => peMap(c, (d, i) => { const y = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = y; }),
    sepia: (c) => peMap(c, (d, i) => { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = .393 * r + .769 * g + .189 * b; d[i + 1] = .349 * r + .686 * g + .168 * b; d[i + 2] = .272 * r + .534 * g + .131 * b; }),
    invert: (c) => peMap(c, (d, i) => { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }),
    posterize: (c) => peMap(c, (d, i) => { for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] / 255 * 3) / 3 * 255; }),
    sharpen: (c) => peConv(c, [0, -1, 0, -1, 5, -1, 0, -1, 0], 0),
    emboss: (c) => peConv(c, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 128),
    edge: (c) => peConv(c, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0),
    pixelate(c, p) {
        const s = Math.max(2, Math.round(p.s)), sm = peCanvas(Math.ceil(c.width / s), Math.ceil(c.height / s));
        peG(sm).drawImage(c, 0, 0, sm.width, sm.height);
        const out = peCanvas(c.width, c.height), g = peG(out); g.imageSmoothingEnabled = false; g.drawImage(sm, 0, 0, sm.width * s, sm.height * s);
        return out;
    },
    vignette(c) {
        const w = c.width, h = c.height, cx = w / 2, cy = h / 2, md = Math.hypot(cx, cy), img = peImg(c), d = img.data;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const f = 1 - Math.pow(Math.hypot(x - cx, y - cy) / md, 2.2) * .85, i = (y * w + x) * 4;
            d[i] *= f; d[i + 1] *= f; d[i + 2] *= f;
        }
        return peFromImg(img);
    },
    vintage(c) { return PEF.vignette(PEF.adjust(c, { br: 4, ct: -12, sa: -25, hu: 0, wm: 28, bl: 0 })); }
};
function peApplyToLayer(orig, res) {
    const l = peLayer(), g = peG(l.c);
    g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, l.c.width, l.c.height); g.drawImage(orig, 0, 0);
    if (PE.sel) { g.globalCompositeOperation = 'destination-out'; g.drawImage(PE.sel.mask, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(peClip(res), 0, 0); }
    else { g.clearRect(0, 0, l.c.width, l.c.height); g.drawImage(res, 0, 0); }
    g.restore(); peRender();
}
function peRunFilter(name) {
    const l = peLayer(), orig = peCopy(l.c);
    pushUndo(); peApplyToLayer(orig, PEF[name](orig, {})); peLayersUI();
}
function peFilterDlg(title, defs, fn) {
    const l = peLayer(), orig = peCopy(l.c), before = peSnap(), params = {}; let raf = 0;
    defs.forEach(d => params[d.k] = d.val);
    const preview = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => peApplyToLayer(orig, fn(orig, params))); };
    const html = defs.map(d => `<label class="pe-row"><span style="width:80px">${d.label}</span><input type="range" data-k="${d.k}" min="${d.min}" max="${d.max}" value="${d.val}"><b>${d.val}</b></label>`).join('');
    const m = peModal(title, html, [
        { label: tl('l.paint.cancel'), onClick: () => { cancelAnimationFrame(raf); peApplyToLayer(orig, orig); } },
        { label: tl('l.paint.apply'), primary: true, onClick: () => {
            cancelAnimationFrame(raf); peApplyToLayer(orig, fn(orig, params));
            PE.hist.push(before); if (PE.hist.length > 25) PE.hist.shift(); PE.redo = []; peUpdBtns(); peLayersUI();
        } }]);
    m.el.addEventListener('input', (e) => {
        const k = e.target.dataset && e.target.dataset.k; if (!k) return;
        params[k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; preview();
    });
}
function peFilter(name) {
    if (!peLayer().visible) { peNotify(tl('l.paint.the_active_layer_is_hidden')); return; }
    if (name === 'adjust') peFilterDlg(tl('l.paint.adjust_2'), [
        { k: 'br', label: tl('l.paint.brightness'), min: -100, max: 100, val: 0 }, { k: 'ct', label: tl('l.paint.contrast'), min: -100, max: 100, val: 0 },
        { k: 'sa', label: tl('l.paint.saturation'), min: -100, max: 100, val: 0 }, { k: 'hu', label: tl('l.paint.hue'), min: -180, max: 180, val: 0 },
        { k: 'wm', label: tl('l.paint.warmth'), min: -100, max: 100, val: 0 }, { k: 'bl', label: tl('l.paint.blur_2'), min: 0, max: 20, val: 0 }], PEF.adjust);
    else if (name === 'blur') peFilterDlg(tl('l.paint.blur_3'), [{ k: 'r', label: tl('l.paint.radius'), min: 1, max: 30, val: 4 }], PEF.blur);
    else if (name === 'pixelate') peFilterDlg(tl('l.paint.pixelate_2'), [{ k: 's', label: tl('l.paint.block_size'), min: 2, max: 60, val: 8 }], PEF.pixelate);
    else peRunFilter(name);
}

function peModal(title, html, buttons) {
    const el = document.createElement('div'); el.className = 'pe-modal';
    el.innerHTML = `<div class="pe-dlg"><h3></h3><div>${html}</div><div class="pe-dbtns"></div></div>`;
    el.querySelector('h3').textContent = title;
    const bx = el.querySelector('.pe-dbtns');
    buttons.forEach(b => {
        const btn = document.createElement('button'); btn.className = 'pe-b' + (b.primary ? ' pri' : ''); btn.textContent = b.label;
        btn.onclick = () => { if (b.onClick && b.onClick(el) === false) return; el.remove(); };
        bx.appendChild(btn);
    });
    PE.root.appendChild(el);
    return { el, close: () => el.remove() };
}

function peBind(root) {
    PE.ov.addEventListener('pointerdown', peDown);
    PE.ov.addEventListener('pointermove', peMove);
    PE.ov.addEventListener('pointerup', peUp);
    PE.ov.addEventListener('pointercancel', peUp);
    root.querySelector('[data-s="scroll"]').addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return; e.preventDefault(); peSetZoom(PE.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });
    root.addEventListener('click', (e) => {
        if (!PE.doc) return;
        const tb = e.target.closest('[data-tool]'); if (tb) { peSetTool(tb.dataset.tool); return; }
        const fb = e.target.closest('[data-flt]'); if (fb) { peFilter(fb.dataset.flt); return; }
        const eye = e.target.closest('[data-eye]');
        if (eye) { const l = PE.doc.layers[+eye.dataset.eye]; pushUndo(); l.visible = !l.visible; peRefresh(); return; }
        const row = e.target.closest('[data-li]'); if (row) { PE.doc.active = +row.dataset.li; peLayersUI(); return; }
        const a = e.target.closest('[data-act]'); if (!a) return;
        const map = {
            new: peNewDlg, open: () => root.querySelector('[data-file="open"]').click(), openlayer: () => root.querySelector('[data-file="layer"]').click(),
            save: peSaveOverwrite, export: peExportDlg, undo: peUndo, redo: peRedo, resize: peResizeDlg,
            rotl: () => peRotate(-1), rotr: () => peRotate(1), fliph: () => peFlip(true), flipv: () => peFlip(false), crop: peCropSel,
            zin: () => peSetZoom(PE.zoom * 1.25), zout: () => peSetZoom(PE.zoom / 1.25), zfit: () => peFit(),
            swatch: () => peSetColor(a.dataset.c), selall: peSelAll, desel: () => { PE.sel = null; peOverlay(); }, invsel: peSelInvert,
            delsel: peDeleteSel, copy: () => peCopySel(false), cut: () => peCopySel(true), paste: pePaste,
            ladd: () => peLayerOp('add'), ldup: () => peLayerOp('dup'), ldel: () => peLayerOp('del'),
            lup: () => peLayerOp('up'), ldown: () => peLayerOp('down'), lmerge: () => peLayerOp('merge')
        };
        if (map[a.dataset.act]) map[a.dataset.act]();
    });
    root.addEventListener('dblclick', (e) => {
        const row = e.target.closest('[data-li]'); if (!row || !PE.doc) return;
        const l = PE.doc.layers[+row.dataset.li], n = prompt(tl('l.paint.layer_name'), l.name);
        if (n) { l.name = n; peLayersUI(); }
    });
    root.addEventListener('input', (e) => {
        const k = e.target.dataset && e.target.dataset.in; if (!k || !PE.doc) return;
        const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        if (k === 'color') PE.color = v;
        else if (k === 'size' || k === 'opacity' || k === 'tol') { PE[k] = +v; root.querySelector(`[data-v="${k}"]`).textContent = v; }
        else if (k === 'filled') PE.filled = v;
        else if (k === 'lopacity') { peLayer().opacity = v / 100; root.querySelector('[data-v="lopacity"]').textContent = v; peRender(); }
        else if (k === 'lblend') { peLayer().blend = v; peRender(); }
    });
    root.addEventListener('change', (e) => {
        const f = e.target.dataset && e.target.dataset.file;
        if (f && e.target.files && e.target.files[0]) {
            if (f === 'open') PaintState.openedFilename = null;
            peReadFile(e.target.files[0], f === 'open' ? 'doc' : 'layer'); e.target.value = '';
        }
    });
    root.addEventListener('dragover', (e) => e.preventDefault());
    root.addEventListener('drop', (e) => {
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && /^image\//.test(f.type)) { e.preventDefault(); peReadFile(f, 'layer'); }
    });
    root.addEventListener('paste', (e) => {
        if (!PE.doc) return;
        const items = (e.clipboardData && e.clipboardData.items) || [];
        for (const it of items) if (it.type.startsWith('image/')) { e.preventDefault(); peReadFile(it.getAsFile(), 'layer'); return; }
        if (PE.clip) { e.preventDefault(); peAddLayerFromCanvas(PE.clip, tl('l.paint.pasted')); }
    });
    root.addEventListener('keydown', (e) => {
        if (!PE.doc || root.querySelector('.pe-modal')) return;
        const tg = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName) && tg.type !== 'range' && tg.type !== 'checkbox';
        if (typing) return;
        const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) peRedo(); else peUndo(); }
        else if (ctrl && k === 'y') { e.preventDefault(); peRedo(); }
        else if (ctrl && k === 'a') { e.preventDefault(); peSelAll(); }
        else if (ctrl && k === 'd') { e.preventDefault(); PE.sel = null; peOverlay(); }
        else if (ctrl && k === 'c') { e.preventDefault(); peCopySel(false); }
        else if (ctrl && k === 'x') { e.preventDefault(); peCopySel(true); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { if (PE.sel) { e.preventDefault(); peDeleteSel(); } }
        else if (!ctrl && (k === '[' || k === ']')) {
            PE.size = peClamp(PE.size + (k === ']' ? 2 : -2), 1, 200);
            root.querySelector('[data-in="size"]').value = PE.size; root.querySelector('[data-v="size"]').textContent = PE.size;
        }
        else if (!ctrl) { const t = PE_TOOLS.find(x => x[2] && x[2].toLowerCase() === k); if (t) peSetTool(t[0]); }
    });
}

LiteApps.register('paint', { teardown: () => { LiteTabs.teardown('paint'); PE.doc = null; PE.hist = []; PE.redo = []; PE.sel = null; PE.root = null; PE.view = null; PE.ov = null; PaintState.openedFilename = null; } });
