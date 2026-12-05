(function () {
    'use strict';
    function h(tag, a, kids) {
        const e = document.createElement(tag);
        if (a) for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
        (kids || []).forEach(c => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }

    function parseNames(buf) {
        try {
            const dv = new DataView(buf);
            const tag = dv.getUint32(0);
            if (tag !== 0x00010000 && tag !== 0x4F54544F && tag !== 0x74727565) return null;
            const n = dv.getUint16(4); let off = 0, len = 0;
            for (let i = 0; i < n; i++) {
                const r = 12 + i * 16;
                if (dv.getUint32(r) === 0x6E616D65) { off = dv.getUint32(r + 8); len = dv.getUint32(r + 12); break; }
            }
            if (!off) return null;
            const count = dv.getUint16(off + 2), strOff = off + dv.getUint16(off + 4), out = {};
            for (let i = 0; i < count; i++) {
                const r = off + 6 + i * 12, pid = dv.getUint16(r), id = dv.getUint16(r + 6), l = dv.getUint16(r + 8), o = dv.getUint16(r + 10);
                if (![1, 2, 4, 16].includes(id) || out[id]) continue;
                let s = '';
                if (pid === 3 || pid === 0) for (let k = 0; k < l; k += 2) s += String.fromCharCode(dv.getUint16(strOff + o + k));
                else if (pid === 1) for (let k = 0; k < l; k++) s += String.fromCharCode(dv.getUint8(strOff + o + k));
                else continue;
                out[id] = s;
            }
            return { family: out[16] || out[1] || null, sub: out[2] || null, full: out[4] || null };
        } catch (e) { return null; }
    }
    function dataUrlToBuf(du) {
        const m = /^data:([^,]*);base64,(.*)$/s.exec(du || ''); if (!m) return null;
        const bin = atob(m[2].replace(/\s/g, '')), a = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        return a.buffer;
    }
    function bufToDataUrl(buf) {
        const a = new Uint8Array(buf); let s = '';
        for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
        return 'data:font/ttf;base64,' + btoa(s);
    }

    const CSS = `.fvx{display:flex;flex-direction:column;height:100%;color:#e8eaf0;font-size:13px}
    .fvx-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04)}
    .fvx-bar button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:6px;padding:5px 10px;cursor:pointer}
    .fvx-bar button:hover{background:rgba(255,255,255,.16)} .fvx-bar button:disabled{opacity:.4;cursor:default}
    .fvx-bar label{display:flex;align-items:center;gap:5px;font-size:12px;opacity:.85}
    .fvx-body{flex:1;overflow:auto;padding:14px 18px}
    .fvx-name{font-size:12px;opacity:.75;margin-bottom:8px}
    .fvx-sample{width:100%;min-height:90px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.12);border-radius:8px;color:#fff;padding:10px;outline:0;resize:vertical;box-sizing:border-box}
    .fvx-line{margin:10px 0;line-height:1.3;word-break:break-word}
    .fvx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:4px;margin-top:6px}
    .fvx-grid div{aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);border-radius:6px;font-size:22px;cursor:pointer}
    .fvx-grid div:hover{background:rgba(0,212,255,.25)}
    .fvx-h{margin:16px 0 4px;font-size:12px;opacity:.7;text-transform:uppercase;letter-spacing:.06em}
    .fvx-err{color:#ff9a9a;padding:20px}.fvx-empty{opacity:.65;text-align:center;padding:60px 10px}
    .fvx-inst{margin-top:18px;border-top:1px solid rgba(255,255,255,.1);padding-top:10px}
    .fvx-inst span{display:inline-flex;gap:6px;align-items:center;margin:3px 6px 3px 0;background:rgba(255,255,255,.07);padding:2px 8px;border-radius:12px;font-size:12px}
    .fvx-inst b{cursor:pointer;opacity:.7}`;
    const RANGES = [
        ['A–Z a–z 0–9', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'],
        [tl('l.font_viewer.turkish_latin_1'), 'ğĞıİşŞçÇöÖüÜâîûáéíóúñßàèìòùäëïæøåÿ¿¡«»€£¥©®™°±×÷'],
        [tl('l.font_viewer.punctuation_symbols'), '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~§¶•…–—‘’“”‹›←↑→↓↔✓✗★♥♪']
    ];

    const FontViewer = {
        body: null, state: null, _url: null,
        render(body) {
            if (!document.getElementById('fvx-css')) { const s = document.createElement('style'); s.id = 'fvx-css'; s.textContent = CSS; document.head.appendChild(s); }
            this.body = body; body.textContent = '';
            const root = h('div', { class: 'fvx' }), bar = h('div', { class: 'fvx-bar' });
            const open = h('button', { type: 'button', text: '📂 ' + tl('l.font_viewer.open_font') });
            open.onclick = () => {
                const i = document.createElement('input'); i.type = 'file'; i.accept = '.ttf,.otf,.woff,.woff2';
                i.onchange = () => { const f = i.files[0]; if (!f) return; if (f.size > 15 * 1024 * 1024) { this.err(tl('l.font_viewer.file_too_large_max_15_mb')); return; } const r = new FileReader(); r.onload = () => this.load(f.name, r.result); r.readAsArrayBuffer(f); };
                i.click();
            };
            this.install = h('button', { type: 'button', text: '⬇ ' + tl('l.font_viewer.install'), disabled: true });
            this.install.onclick = () => this.doInstall();
            this.size = h('input', { type: 'range', min: 12, max: 120, value: 40 });
            this.wght = h('input', { type: 'range', min: 100, max: 900, step: 50, value: 400, title: tl('l.font_viewer.only_affects_variable_fonts') });
            this.sizeV = h('span', { text: '40px' }); this.wghtV = h('span', { text: '400' });
            this.size.oninput = this.wght.oninput = () => this.applyStyle();
            bar.append(open, this.install, h('label', null, [tl('l.font_viewer.size'), this.size, this.sizeV]), h('label', null, [tl('l.font_viewer.weight'), this.wght, this.wghtV]));
            this.main = h('div', { class: 'fvx-body' });
            root.append(bar, this.main); body.append(root);
            this.empty(); this.renderInstalled();
        },
        empty() { this.main.textContent = ''; this.main.append(h('div', { class: 'fvx-empty', text: tl('l.font_viewer.open_a_ttf_otf_woff_woff2_file_or_double') })); this.renderInstalled(); },
        err(m) { this.main.textContent = ''; this.main.append(h('div', { class: 'fvx-err', text: '⚠ ' + m })); this.install.disabled = true; this.state = null; },
        async load(name, buf) {
            if (!this.main) return;
            const names = parseNames(buf);
            const base = name.replace(/\.[^.]+$/, '');
            const family = 'BFV_' + Math.random().toString(36).slice(2, 8);
            try {
                if (this._face) { try { document.fonts.delete(this._face); } catch (e) { } }
                const face = new FontFace(family, buf); await face.load(); document.fonts.add(face); this._face = face;
            } catch (e) { this.err(tl('l.font_viewer.could_not_load_this_file_as_a_font') + name); return; }
            this.state = { name, family, display: (names && names.family) || base, names, buf };
            this.install.disabled = false;
            this.draw();
        },
        applyStyle() {
            this.sizeV.textContent = this.size.value + 'px'; this.wghtV.textContent = this.wght.value;
            if (!this.main) return;
            this.main.querySelectorAll('[data-fv]').forEach(e => { e.style.fontSize = this.size.value + 'px'; e.style.fontWeight = this.wght.value; });
        },
        draw() {
            const s = this.state, m = this.main; m.textContent = '';
            const meta = [s.display, s.names && s.names.sub, s.names && s.names.full && s.names.full !== s.display ? s.names.full : null, s.name, (s.buf.byteLength / 1024).toFixed(1) + ' KB'].filter(Boolean).join(' · ');
            m.append(h('div', { class: 'fvx-name', text: meta }));
            const ta = h('textarea', { class: 'fvx-sample', 'data-fv': '1', spellcheck: 'false' }); ta.value = tl('l.font_viewer.the_quick_brown_fox_jumps_over_the_lazy');
            ta.style.fontFamily = '"' + s.family + '"'; m.append(ta);
            const lines = [tl('l.font_viewer.sphinx_of_black_quartz_judge_my_vow'), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz 0123456789'];
            lines.forEach(t => { const d = h('div', { class: 'fvx-line', 'data-fv': '1', text: t }); d.style.fontFamily = '"' + s.family + '"'; m.append(d); });
            RANGES.forEach(([title, chars]) => {
                m.append(h('div', { class: 'fvx-h', text: title }));
                const g = h('div', { class: 'fvx-grid' });
                for (const ch of chars) { const c = h('div', { text: ch, title: 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') }); c.style.fontFamily = '"' + s.family + '"'; c.onclick = () => { ta.value += ch; }; g.append(c); }
                m.append(g);
            });
            m.append(h('div', { class: 'fvx-inst', 'data-inst': '1' }));
            this.applyStyle(); this.renderInstalled();
        },
        renderInstalled() {
            const box = this.main && this.main.querySelector('[data-inst]') || (this.main && this.main.querySelector('.fvx-empty') ? null : null);
            let host = box;
            if (!host && this.main && !this.state) { host = this.main.querySelector('.fvx-inst') || h('div', { class: 'fvx-inst', 'data-inst': '1' }); if (!host.isConnected) this.main.append(host); }
            if (!host) return;
            host.textContent = '';
            const list = (window.FontRegistry && FontRegistry.list) || [];
            host.append(h('div', { class: 'fvx-h', text: tl('l.font_viewer.installed_fonts') + ' (' + list.length + ')' }));
            list.forEach(f => {
                const x = h('b', { text: '✕', title: tl('l.font_viewer.remove') }); x.onclick = async () => { await FontRegistry.remove(f.family); this.renderInstalled(); };
                const n = h('span', null, [h('span', { text: f.family, style: 'background:none;padding:0;font-family:"' + f.family + '"' }), x]); host.append(n);
            });
            if (!list.length) host.append(h('div', { class: 'fvx-name', text: tl('l.font_viewer.no_fonts_installed_yet') }));
        },
        async doInstall() {
            const s = this.state; if (!s) return;
            const fam = await LiteUI.ask({ title: tl('l.font_viewer.install_font'), message: tl('l.font_viewer.css_font_family_name'), input: s.display, okLabel: tl('l.font_viewer.install_2') });
            if (!fam) return;
            try {
                await FontRegistry.install(fam, s.name, bufToDataUrl(s.buf));
                LiteUI.notify('🔤 ' + tl('l.font_viewer.font_installed'), fam, '🔤', true);
            } catch (e) { LiteUI.notify('🔤', tl('l.font_viewer.install_failed') + e.message, '⚠️'); }
            this.renderInstalled();
        },
        teardown() { if (this._face) { try { document.fonts.delete(this._face); } catch (e) { } this._face = null; } this.body = this.main = null; this.state = null; }
    };
    window.FontViewer = FontViewer;
    LiteApps.register('fontviewer', { setup: (win, body) => FontViewer.render(body), teardown: () => FontViewer.teardown() });

    window.fontOpenFile = function (filename, pathSegments, content) {
        const existing = LiteApps.body('fontviewer');
        openApp('fontviewer');
        const apply = () => { const b = dataUrlToBuf(content); if (!b) FontViewer.err(tl('l.font_viewer.could_not_read_file_content')); else FontViewer.load(filename, b); };
        if (existing && FontViewer.main) { apply(); return; }
        let tries = 0; const go = () => { if (FontViewer.main) apply(); else if (++tries < 60) setTimeout(go, 50); }; go();
    };
})();
