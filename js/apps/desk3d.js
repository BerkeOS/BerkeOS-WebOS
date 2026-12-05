const Desk3D = {
    raf: 0, iv: 0, R: null, ro: null, S: null, sel: 0, focus: null, imgs: {},
    COLS: ['#ff4d6d', '#4dd2ff', '#9dff6b', '#ffb84d', '#c77dff', '#ff7ad9', '#7affd6', '#ffe14d'],
    V: () => (typeof VirtualDesktops !== 'undefined' ? VirtualDesktops : null),

    render: function (body) {
        this.teardown();
        const V = this.V();
        body.innerHTML = `<div style="position:relative;width:100%;height:100%;background:#07020c;overflow:hidden;font:13px system-ui,sans-serif;color:#f3d9ff;touch-action:none">
          <div class="d3-cv" style="position:absolute;inset:0"></div>
          <div style="position:absolute;top:8px;left:0;right:0;text-align:center;opacity:.75;pointer-events:none">${(window.WowT ? WowT("Sürükle: bak · WASD: yürü (Shift: koş) · Ekrana dokun: odaklan, içindeki uygulamaları kullan", "Drag: look · WASD: walk (Shift: run) · Touch a screen: focus and use the apps on it") : "Sürükle: bak · WASD: yürü (Shift: koş) · Ekrana dokun: odaklan, içindeki uygulamaları kullan")}</div>
          <button class="d3-ed" style="position:absolute;top:6px;left:8px;background:rgba(28,11,42,.82);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer;z-index:2">${(window.WowT ? WowT("Düzenle", "Edit") : "Düzenle")}</button>
          <button class="d3-gx" style="position:absolute;top:6px;left:120px;background:rgba(28,11,42,.82);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer;z-index:2">${(window.WowT ? WowT("Grafik", "Graphics") : "Grafik")}</button>
          <button class="d3-on" style="position:absolute;top:6px;left:208px;background:rgba(28,11,42,.82);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer;z-index:2">${(window.WowT ? WowT("Online", "Online") : "Online")}</button>
          <div class="d3-op" style="display:none;position:absolute;left:8px;top:42px;width:250px;max-height:calc(100% - 100px);overflow:auto;background:rgba(20,8,32,.95);border:1px solid #7a3aa8;border-radius:12px;padding:10px;font-size:12px;z-index:3;backdrop-filter:blur(6px)"></div>
          <div class="d3-gp" style="display:none;position:absolute;left:8px;top:42px;width:200px;max-height:calc(100% - 100px);overflow:auto;background:rgba(20,8,32,.94);border:1px solid #7a3aa8;border-radius:12px;padding:8px 10px;font-size:12px;z-index:2;backdrop-filter:blur(6px)"></div>
          <div class="d3-pn" style="display:none;position:absolute;right:8px;top:40px;width:176px;max-height:calc(100% - 100px);overflow:auto;background:rgba(20,8,32,.92);border:1px solid #7a3aa8;border-radius:12px;padding:8px 10px;font-size:12px;z-index:2;backdrop-filter:blur(6px)"></div>
          <div class="d3-bar" style="position:absolute;left:0;right:0;bottom:0;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:8px;z-index:3"></div>
          <div class="d3-live" style="position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;pointer-events:none;display:none;z-index:1"></div></div>`;
        this.body = body; this.host = body.querySelector('.d3-cv'); this.bar = body.querySelector('.d3-bar');
        if (!V || !window.THREE) { this.host.textContent = (window.WowT ? WowT("BerkeOS masaüstü sistemi bulunamadı.", "BerkeOS desktop system not found.") : "BerkeOS masaüstü sistemi bulunamadı."); return; }
        this.sel = Math.max(0, V.desktops.findIndex(d => d.id === V.activeId));
        this.keys = {}; this.pos = new THREE.Vector3(0, 1.7, 0); this.last = 0; this.kd = e => this.key(e, true); this.ku = e => this.key(e, false); this.kb = () => { this.keys = {}; };
        addEventListener('keydown', this.kd, true); addEventListener('keyup', this.ku, true); addEventListener('blur', this.kb);
        this.live = body.querySelector('.d3-live'); this.liveIdx = null; this.liveSaved = [];
        this.pn = body.querySelector('.d3-pn'); this.edit = false; this.loadCfg(); this.gfx = this.loadGfx(); this.initGL(); if (this.gfx >= 4) this.postInit(); this.build(); this.ui(); this.bind();
        this.op = body.querySelector('.d3-op'); const ob = body.querySelector('.d3-on'); ob.onclick = () => { if (window.Online3D) { const o = this.op.style.display === 'block'; this.op.style.display = o ? 'none' : 'block'; if (!o) { if (this.gp) this.gp.style.display = 'none'; Online3D.panel(this.op); } } else this.op.textContent = 'Online modülü yüklenemedi.'; };
        this.live.addEventListener('mousedown', e => this.liveDown(e), true); this.live.addEventListener('touchstart', e => this.liveDown(e), { capture: true, passive: false });
        this.gp = body.querySelector('.d3-gp'); const gb = body.querySelector('.d3-gx'); gb.onclick = () => { const o = this.gp.style.display === 'block'; this.gp.style.display = o ? 'none' : 'block'; if (!o) { this.gfxPanel(); this.op.style.display = 'none'; } };
        const eb = body.querySelector('.d3-ed'); eb.onclick = () => { this.edit = !this.edit; eb.textContent = this.edit ? (window.WowT ? WowT("Kapat", "Close") : "Kapat") : (window.WowT ? WowT("Düzenle", "Edit") : "Düzenle"); if (!this.edit) this.selItem = null; this.selBox(); this.panel(); };
        this.iv = setInterval(() => this.paintAll(), 1500);
        this.loop();
    },

    ui: function () {
        const bar = this.bar; bar.innerHTML = ''; bar.style.pointerEvents = 'none';
        if (this.liveIdx !== null || this.rfocus) { const b = document.createElement('button'); b.textContent = '↩ Ekrandan çık (Esc)'; b.onclick = () => (this.rfocus ? this.exitR() : this.unfocus());
            b.style.cssText = 'pointer-events:auto;background:#ff3fd0;color:#1a0016;border:1px solid #7a3aa8;border-radius:10px;padding:8px 12px;font:inherit;cursor:pointer;backdrop-filter:blur(6px)'; bar.appendChild(b); }
        this.btnPaintAll();
    },
    mkBtns: function (S, g, i, sw, sh, canDel) {
        const T = THREE, y = -(sh / 2 + .15 + .1 + .375), mk = (act, w, x) => {
            const cv = document.createElement('canvas'); cv.width = Math.round(w * 200); cv.height = 150; const tex = new T.CanvasTexture(cv);
            const m = new T.Mesh(new T.PlaneGeometry(w, .75), new T.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(x, y, .09); m.userData = { act: act, idx: i }; g.add(m); S.pick.push(m); return { cv: cv, tex: tex };
        };
        S.btns[i] = canDel ? { go: mk('go', 3.0, -.9), del: mk('del', 1.5, 1.5) } : { go: mk('go', sw, 0) };
    },
    btnPaint: function (i) {
        const b = this.S && this.S.btns && this.S.btns[i], V = this.V(), d = V.desktops[i]; if (!b || !d) return; const col = this.COLS[i % 8];
        const draw = (o, label, fill, txt, size) => {
            const c = o.cv, x = c.getContext('2d'), w = c.width, h = c.height, r = 30, m = 8; x.clearRect(0, 0, w, h);
            x.beginPath(); x.moveTo(m + r, m); x.arcTo(w - m, m, w - m, h - m, r); x.arcTo(w - m, h - m, m, h - m, r); x.arcTo(m, h - m, m, m, r); x.arcTo(m, m, w - m, m, r); x.closePath();
            x.fillStyle = fill; x.fill(); x.lineWidth = 6; x.strokeStyle = col; x.stroke();
            x.fillStyle = txt; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = size; x.font = 'bold ' + f + 'px system-ui, sans-serif';
            while (f > 18 && x.measureText(label).width > w - 40) { f -= 2; x.font = 'bold ' + f + 'px system-ui, sans-serif'; }
            x.fillText(label, w / 2, h / 2 + 4); o.tex.needsUpdate = true;
        }, act = d.id === V.activeId, arm = this.delArm === i;
        draw(b.go, act ? '● Aktif masaüstü' : '➜ Bu masaüstüne geç', act ? col : '#1c0b2a', act ? '#1a0016' : '#f3d9ff', 52);
        if (b.del) draw(b.del, arm ? 'Emin misin?' : '🗑 Sil', arm ? '#ff3a5a' : '#1c0b2a', arm ? '#ffffff' : '#ffb0c0', 46);
    },
    btnPaintAll: function () { if (!this.S || !this.S.btns) return; Object.keys(this.S.btns).forEach(k => this.btnPaint(+k)); },
    btnAct: function (act, i) {
        const V = this.V(), d = V.desktops[i]; if (!d) return;
        if (act === 'go') { V.switchTo(d.id); this.btnPaintAll(); return; }
        if (this.delArm === i) { this.delArm = null; this.delDesktop(i); return; }
        this.delArm = i; this.btnPaintAll(); setTimeout(() => { if (this.delArm === i) { this.delArm = null; this.btnPaintAll(); } }, 3000);
    },
    addDesktop: function () {
        const V = this.V(); if (V.desktops.length >= 8) { if (typeof showNotification === 'function') showNotification('🧊', 'En fazla 8 masaüstü.', '🧊'); return; }
        const d = { id: V.nextId++, name: 'Masaüstü ' + (V.desktops.length + 1) }; V.desktops.push(d); V.persist();
        try { renderVirtualDesktopBar(); } catch (e) {}
        this.sel = V.desktops.length - 1; this.build(); this.ui(); this.pick(this.sel);
    },
    delDesktop: function (i) {
        const V = this.V(), d = V.desktops[i === undefined ? this.sel : i]; if (!d) return;
        V.remove(d.id); try { renderVirtualDesktopBar(); } catch (e) {}
        this.sel = 0; this.build(); this.ui(); this.pick(0);
    },
    pick: function (i) { this.rfocus = false; this.sel = i; this.focus = this.S.screens[i] ? i : null; this.ui(); },

    wallpaper: function (d) {
        const V = this.V(); let src = V.wallpapers && V.wallpapers[d.id];
        if (!src) { const k = n => { try { return localStorage.getItem((typeof wpKey === 'function' ? wpKey(n) : 'berkeos_' + n)); } catch (e) { return null; } };
            src = { url: k('wallpaper_url'), solid: k('wallpaper_solid') }; }
        return src || {};
    },
    paint: function (i) {
        const sc = this.S.screens[i]; if (!sc) return;
        const V = this.V(), d = V.desktops[i], cv = sc.cv, x = cv.getContext('2d'), W = cv.width, H = cv.height, col = this.COLS[i % 8];
        const wp = this.wallpaper(d), act = d.id === V.activeId;
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1b0b33'); g.addColorStop(1, '#3a0f4d');
        x.fillStyle = (wp.solid && /^#|rgb/.test(wp.solid)) ? wp.solid : g; x.fillRect(0, 0, W, H);
        if (wp.url) {
            let im = this.imgs[wp.url];
            if (!im) { im = this.imgs[wp.url] = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => this.paint(i); im.src = wp.url; }
            if (im.complete && im.naturalWidth) { try { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); const w = im.naturalWidth * s, h = im.naturalHeight * s; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); } catch (e) {} }
        }
        const all = Object.keys(V.windowDesktopMap).filter(a => V.windowDesktopMap[a] === d.id && a !== 'desk3d'), live = this.liveIdx === i, apps = live ? [] : all;
        apps.forEach((a, k) => {
            const info = (typeof BerkeDW !== 'undefined' && BerkeDW.apps.find(z => z.id === a)) || { name: a, icon: '📱' };
            let r = null; const el = act && document.querySelector('.window[data-app="' + a + '"]');
            if (el && el.offsetParent) { const b = el.getBoundingClientRect(); const sx = W / innerWidth, sy = H / innerHeight; r = { x: b.left * sx, y: b.top * sy, w: b.width * sx, h: b.height * sy }; }
            if (!r) r = { x: 60 + (k % 5) * 70, y: 50 + (k % 5) * 50, w: W * .42, h: H * .5 };
            x.fillStyle = 'rgba(14,8,26,.88)'; x.fillRect(r.x, r.y, r.w, r.h);
            x.fillStyle = col; x.fillRect(r.x, r.y, r.w, 34);
            x.fillStyle = '#12001a'; x.font = 'bold 22px system-ui'; x.fillText(info.icon + ' ' + info.name, r.x + 10, r.y + 24);
            x.strokeStyle = col; x.lineWidth = 2; x.strokeRect(r.x, r.y, r.w, r.h);
        });
        if (!live && !all.length) { x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '28px system-ui'; x.textAlign = 'center'; x.fillText('Boş masaüstü', W / 2, H / 2); x.textAlign = 'left'; }
        x.fillStyle = 'rgba(8,3,16,.85)'; x.fillRect(0, H - 46, W, 46);
        x.fillStyle = col; x.font = 'bold 26px system-ui'; x.fillText((act ? '● ' : '') + d.name, 16, H - 14);
        x.fillStyle = '#fff'; x.font = '22px system-ui'; x.textAlign = 'right'; x.fillText(all.length + ' pencere', W - 16, H - 14); x.textAlign = 'left';
        sc.tex.needsUpdate = true; if (sc.faceTex) sc.faceTex.needsUpdate = true;
    },
    paintAll: function () { if (this.S) this.S.screens.forEach((s, i) => this.paint(i)); },

    KEY: 'berkeos_desk3d_v1',
    DEF_COLORS: { wallN: '#000000', wallS: '#000000', wallW: '#000000', wallE: '#000000', ceil: '#1d0c2b', floor: '#140919', neon: '#ff00c3', rug: '#2b1d1e' },
    DEFC: { shelf: '#3a1450', books: '#e83a5a', chair: '#5a1a3a', desk: '#b5502a', lamp: '#c01840', plant: '#aa2233', sofa: '#3a2a6a' },
    TYPES: [['shelf', '📚 Kitaplık'], ['books', '📖 Kitap'], ['chair', '🪑 Sandalye'], ['desk', '🖥 Masa'], ['lamp', '💡 Lamba'], ['plant', '🪴 Bitki'], ['sofa', '🛋 Koltuk']],
    BOOKC: [0xe83a5a, 0x3a4ae8, 0xe8a03a, 0x7a3ae8, 0x3ae8a0, 0xe8e83a],
    LIM: 12.2,
    defaults: function () {
        const f = (x, z) => Math.atan2(-x, -z), it = (t, x, z, ry) => ({ t, x, z, ry: ry === undefined ? f(x, z) : ry, s: 1, c: null });
        return [it('shelf', 12, 12), it('shelf', -12, 12), it('shelf', 12, -12), it('shelf', -12, -12),
            it('desk', -5, 4.5, .4), it('chair', -4.57, 5.5, .4 + Math.PI),
            it('lamp', 6.5, 6), it('lamp', -6.5, -6.5),
            it('plant', 6, -4.5), it('plant', -6.5, -1.5), it('plant', 3.5, 6.5),
            it('sofa', 0, 8.2), it('sofa', -8.4, -3), it('sofa', 8.4, -2.2), it('sofa', 0, -8.2),
            it('lamp', 3, 8.6), it('lamp', -3, 8.6), it('lamp', -8.8, -6), it('lamp', 8.8, -5.4), it('lamp', 3, -8.6), it('lamp', -3, -8.6),
            it('plant', -4.2, 8.8), it('plant', 4.4, -8.9), it('plant', -9.2, 3.2), it('plant', 9.3, 2.6), it('plant', -9.6, -9.4), it('plant', 9.6, 9.6), it('plant', 9, -9.4), it('plant', -9, 9.2),
            it('desk', 8, 6.2, -.6), it('chair', 7.2, 6.9, -.6 + Math.PI), it('shelf', 12, 4), it('shelf', -12, -4), it('shelf', -12, 8),
            it('books', -2.4, 6.2), it('books', 4.6, 3.6), it('books', -4.2, -4.8), it('books', 2, -5.6), it('books', -6.8, 7),
            it('chair', 3.4, -6.4), it('chair', -3.6, -6.4), it('chair', -7.2, 1.6)];
    },
    loadCfg: function () {
        let o = null; try { o = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) {}
        const ok = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
        this.cfg = Object.assign({}, this.DEF_COLORS);
        if (o && o.colors && ok(o.colors.wall)) ['wallN', 'wallS', 'wallW', 'wallE', 'ceil'].forEach(k => { this.cfg[k] = o.colors.wall; });
        if (o && o.colors) Object.keys(this.DEF_COLORS).forEach(k => { if (ok(o.colors[k])) this.cfg[k] = o.colors[k]; });
        const known = this.TYPES.map(t => t[0]);
        this.items = (o && Array.isArray(o.items)) ? o.items.filter(i => i && known.indexOf(i.t) >= 0) : this.defaults();
        this.items.forEach((it, i) => { it.id = i + 1; it.x = isFinite(it.x) ? it.x : 0; it.z = isFinite(it.z) ? it.z : 0; it.ry = isFinite(it.ry) ? it.ry : 0; it.s = isFinite(it.s) ? Math.max(.5, Math.min(2.5, it.s)) : 1; it.c = ok(it.c) ? it.c : null; });
        this.nid = this.items.length + 1; this.selItem = null;
    },
    saveCfg: function () {
        try { localStorage.setItem(this.KEY, JSON.stringify({ colors: this.cfg, items: this.items.map(i => ({ t: i.t, x: i.x, z: i.z, ry: i.ry, s: i.s, c: i.c })) })); } catch (e) {}
    },

    mkItem: function (it) {
        const T = THREE, g = new T.Group(), bc = this.BOOKC, M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
        const col = it.c ? new T.Color(it.c).getHex() : null;
        const box = (w, h, d, c, x, y, z, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M(c, o)); m.position.set(x, y, z); g.add(m); return m; };
        let rnd = it.id * 7919 + 13; const rr = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
        switch (it.t) {
            case 'shelf':
                box(3, 3.6, .6, col || 0x3a1450, 0, 1.8, 0);
                for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const h = .45 + rr() * .3, c = bc[(r + k) % 6]; box(.22, h, .4, c, -1.25 + k * .3, .4 + r * .8 + h / 2, .25, { emissive: c, emissiveIntensity: .12 }); }
                break;
            case 'books':
                for (let k = 0; k < 4; k++) { const c = col || bc[(k + 1) % 6], b = box(.6, .08, .42, c, (rr() - .5) * .08, .04 + k * .085, (rr() - .5) * .06, { emissive: c, emissiveIntensity: .15 }); b.rotation.y = (rr() - .5) * .7; }
                break;
            case 'chair': {
                const c = col || 0x5a1a3a; box(.7, .1, .7, c, 0, .8, 0); box(.7, .9, .08, c, 0, 1.3, -.35);
                [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]].forEach(p => box(.06, .8, .06, 0x1a0a10, p[0], .4, p[1])); break;
            }
            case 'desk':
                box(3, .12, 1.4, col || 0xb5502a, 0, 1.15, 0);
                [[-1.4, -.6], [1.4, -.6], [-1.4, .6], [1.4, .6]].forEach(p => box(.1, 1.1, .1, 0x1a0a10, p[0], .55, p[1]));
                box(1.2, .75, .06, 0x111111, 0, 1.6, -.3, { emissive: 0x4dd2ff, emissiveIntensity: .5 }); break;
            case 'lamp': {
                const c = col || 0xc01840, p = new T.Mesh(new T.CylinderGeometry(.03, .03, 2.2), M(0x222222)); p.position.y = 1.1; g.add(p);
                const sh = new T.Mesh(new T.ConeGeometry(.35, .45, 16, 1, true), M(c, { emissive: c, emissiveIntensity: .7, side: T.DoubleSide })); sh.position.y = 2.3; g.add(sh);
                if (this.gfx > 0) { const gs = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex(), color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .75 })); gs.scale.set(2.6, 2.6, 1); gs.position.y = 2.25; g.add(gs); } break;
            }
            case 'plant': {
                const pot = new T.Mesh(new T.CylinderGeometry(.25, .18, .4, 12), M(col || 0xaa2233)); pot.position.y = .2; g.add(pot);
                for (let k = 0; k < 5; k++) { const lf = new T.Mesh(new T.ConeGeometry(.12, .8, 6), M(0x2faa55, { emissive: 0x0a3a1a, emissiveIntensity: .4 })); lf.position.set((rr() - .5) * .25, .75, (rr() - .5) * .25); lf.rotation.set(rr() - .5, 0, rr() - .5); g.add(lf); }
                break;
            }
            case 'sofa': {
                const c = col || 0x3a2a6a; box(2.4, .5, 1, c, 0, .35, 0); box(2.4, .8, .25, c, 0, .9, -.4); box(.25, .7, 1, c, -1.2, .6, 0); box(.25, .7, 1, c, 1.2, .6, 0); break;
            }
        }
        g.position.set(it.x, 0, it.z); g.rotation.y = it.ry; g.scale.setScalar(it.s || 1); g.userData.id = it.id; return g;
    },
    disposeObj: function (o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); }); },
    refreshItems: function () {
        const S = this.S; if (!S) return;
        S.ig.children.slice().forEach(o => { S.ig.remove(o); this.disposeObj(o); });
        this.items.forEach(it => S.ig.add(this.mkItem(it)));
        this.lampLights(); this.selBox();
    },
    syncItem: function (it) {
        const g = this.S && this.S.ig.children.find(o => o.userData.id === it.id); if (!g) return;
        g.position.set(it.x, 0, it.z); g.rotation.y = it.ry; g.scale.setScalar(it.s || 1); this.lampLights();
    },
    lampLights: function () {
        const S = this.S, lamps = this.items.filter(i => i.t === 'lamp').slice(0, 4);
        S.ll.forEach((l, k) => { const it = lamps[k]; if (it) { l.position.set(it.x, 2.6 * (it.s || 1), it.z); l.color.set(it.c || '#c01840'); l.intensity = .8; } else l.intensity = 0; });
    },
    selBox: function () {
        const S = this.S; if (S.box) { S.scene.remove(S.box); S.box.geometry.dispose(); S.box = null; }
        const g = this.selItem && S.ig.children.find(o => o.userData.id === this.selItem);
        if (g && this.edit) { S.box = new THREE.BoxHelper(g, 0xffffff); S.scene.add(S.box); }
    },
    select: function (id) { this.selItem = id; this.selBox(); this.panel(); },
    addItem: function (t) {
        const T = THREE, cam = this.cam, dir = cam.getWorldDirection(new T.Vector3()), p = new T.Vector3(), L = this.LIM;
        let x, z;
        if (new T.Ray(cam.position.clone(), dir).intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) && p.distanceTo(cam.position) < 11) { x = p.x; z = p.z; }
        else { x = cam.position.x + dir.x * 4; z = cam.position.z + dir.z * 4; }
        x = Math.max(-L, Math.min(L, x)); z = Math.max(-L, Math.min(L, z));
        const it = { id: this.nid++, t, x, z, ry: Math.atan2(-x, -z), s: 1, c: null };
        this.items.push(it); this.refreshItems(); this.select(it.id); this.saveCfg();
    },
    applyColors: function () {
        const S = this.S, c = this.cfg; if (!S) return;
        Object.keys(S.walls).forEach(k => S.walls[k].color.set(c[k])); S.ceil.color.set(c.ceil); S.floor.color.set(c.floor); S.neon.color.set(c.neon); S.rug.color.set(c.rug); S.rug.emissive.set(c.rug).multiplyScalar(.5); S.topLight.color.set(c.neon); if (S.grid) S.grid.material.color.set(c.neon); (S.neonGlow || []).forEach(g => g.material.color.set(c.neon));
        const bg = new THREE.Color(c.wallN).multiplyScalar(.3); S.scene.background = bg; S.scene.fog.color.copy(bg);
    },
    panel: function () {
        const p = this.pn; if (!p) return; p.style.display = this.edit ? 'block' : 'none'; if (!this.edit) return; p.innerHTML = '';
        const el = (tag, css, parent) => { const e = document.createElement(tag); if (css) e.style.cssText = css; (parent || p).appendChild(e); return e; };
        const head = t => { const d = el('div', 'font-weight:700;margin:9px 0 4px;color:#ff9be8'); d.textContent = t; };
        const BS = 'background:rgba(60,24,86,.9);color:#f3d9ff;border:1px solid #7a3aa8;border-radius:8px;padding:6px 4px;font:inherit;cursor:pointer';
        const btn = (t, fn, parent, extra) => { const b = el('button', BS + (extra || ''), parent); b.textContent = t; b.onclick = fn; return b; };
        const colRow = (label, val, on, done) => { const r = el('div', 'display:flex;align-items:center;justify-content:space-between;margin:3px 0'); el('span', '', r).textContent = label; const i = el('input', 'width:46px;height:26px;border:0;padding:0;background:none;cursor:pointer', r); i.type = 'color'; i.value = val; i.oninput = () => on(i.value); i.onchange = done; };
        head('🎨 Oda renkleri');
        colRow('Tüm duvarlar', this.cfg.wallN, v => { ['wallN', 'wallS', 'wallW', 'wallE'].forEach(k => { this.cfg[k] = v; }); this.applyColors(); }, () => { this.saveCfg(); this.panel(); });
        [['Ön duvar', 'wallN'], ['Arka duvar', 'wallS'], ['Sol duvar', 'wallW'], ['Sağ duvar', 'wallE'], ['Tavan', 'ceil'], ['Zemin', 'floor'], ['Neon', 'neon'], ['Halı', 'rug']].forEach(a => colRow(a[0], this.cfg[a[1]], v => { this.cfg[a[1]] = v; this.applyColors(); }, () => this.saveCfg()));
        head('➕ Eşya ekle (baktığın yere)');
        const gr = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:4px'); this.TYPES.forEach(t => btn(t[1], () => this.addItem(t[0]), gr));
        const it = this.items.find(i => i.id === this.selItem);
        if (it) {
            const nm = (this.TYPES.find(t => t[0] === it.t) || [0, it.t])[1];
            head('Seçili: ' + nm);
            const row = el('div', 'display:grid;grid-template-columns:repeat(5,1fr);gap:4px');
            const upd = () => { this.syncItem(it); this.saveCfg(); };
            btn('↺', () => { it.ry -= Math.PI / 12; upd(); }, row); btn('↻', () => { it.ry += Math.PI / 12; upd(); }, row);
            btn('−', () => { it.s = Math.max(.5, it.s / 1.12); upd(); }, row); btn('+', () => { it.s = Math.min(2.5, it.s * 1.12); upd(); }, row);
            btn('🗑', () => { this.items = this.items.filter(i => i.id !== it.id); this.selItem = null; this.refreshItems(); this.panel(); this.saveCfg(); }, row);
            colRow('Eşya rengi', it.c || this.DEFC[it.t] || '#888888', v => { it.c = v; this.refreshItems(); }, () => this.saveCfg());
            el('div', 'opacity:.7;margin-top:4px').textContent = 'Eşyayı sürükleyerek taşı.';
        } else el('div', 'opacity:.7;margin-top:8px').textContent = 'Bir eşyaya dokun: seç, sürükle, döndür.';
        btn('↩ Varsayılan oda', () => { this.cfg = Object.assign({}, this.DEF_COLORS); this.items = this.defaults(); this.items.forEach((i, k) => i.id = k + 1); this.nid = this.items.length + 1; this.selItem = null; this.applyColors(); this.refreshItems(); this.panel(); this.saveCfg(); }, p, ';width:100%;margin-top:10px');
    },

    initGL: function () {
        const T = THREE, w = this.host.clientWidth || 800, h = this.host.clientHeight || 500;
        const R = this.R = new T.WebGLRenderer({ antialias: true }); R.setSize(w, h); R.setPixelRatio(Math.min(devicePixelRatio || 1, this.GFX_PR[this.gfx]));
        this.host.appendChild(R.domElement); R.domElement.style.display = 'block';
        this.cam = new T.PerspectiveCamera(65, w / h, .1, 80);
        this.cam.position.set(0, 1.7, 0); this.yaw = 0; this.pitch = -.05; this.look = new T.Vector3(0, 1.7, -3);
        this.ro = new ResizeObserver(() => { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; R.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.post) { this.disposePost(); this.postInit(); } }); this.ro.observe(this.host);
    },
    build: function () {
        const T = THREE, V = this.V(), M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
        this.exitLive();
        if (this.S) this.disposeObj(this.S.scene);
        const scene = new T.Scene(); scene.fog = new T.FogExp2(0x07020c, .018);
        const S = this.S = { scene, screens: [], anim: [], pick: [], ig: new T.Group(), ll: [], btns: {} };
        const add = (m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; scene.add(m); return m; };
        const lite = (c, i, x, y, z, d) => { const l = new T.PointLight(c, i, d || 14); l.position.set(x, y, z); scene.add(l); return l; };
        S.walls = {};
        [['wallN', 0, -13, 0], ['wallS', 0, 13, Math.PI], ['wallW', -13, 0, Math.PI / 2], ['wallE', 13, 0, -Math.PI / 2]].forEach(w => { S.walls[w[0]] = M(0x1d0c2b); const m = new T.Mesh(new T.PlaneGeometry(26, 8), S.walls[w[0]]); m.position.set(w[1], 4, w[2]); m.rotation.y = w[3]; scene.add(m); });
        S.ceil = M(0x1d0c2b); const cl = new T.Mesh(new T.PlaneGeometry(26, 26), S.ceil); cl.rotation.x = Math.PI / 2; cl.position.y = 8; scene.add(cl);
        S.floor = M(0x140919, { roughness: .35, metalness: .3 }); const fl = new T.Mesh(new T.PlaneGeometry(26, 26), S.floor); fl.rotation.x = -Math.PI / 2; scene.add(fl);
        scene.add(new T.AmbientLight(0x553377, .9));
        S.topLight = lite(0xff3fd0, 1.6, 0, 6.5, 0, 34); lite(0x6a3dff, 1.2, -9, 4, -8, 26); lite(0xff7a3d, 1, 9, 3.5, 8, 26); lite(0xffffff, .5, 0, 3, 0, 30);
        S.neon = new T.MeshBasicMaterial({ color: 0xff3fd0, side: T.DoubleSide });
        S.rug = M(0x4a1466, { emissive: 0x2a0a3d, emissiveIntensity: .6 });
        const rug = add(new T.Mesh(new T.CircleGeometry(3, 48), S.rug), 0, .01, 0); rug.rotation.x = -Math.PI / 2;
        const ring = add(new T.Mesh(new T.RingGeometry(2.7, 2.85, 48), S.neon), 0, .02, 0); ring.rotation.x = -Math.PI / 2;
        const rad = 11.2, sw = 4.8, sh = sw * .625;
        for (let i = 0; i < 8; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 4, px = Math.cos(a) * rad, pz = Math.sin(a) * rad, col = this.COLS[i % 8], d = V.desktops[i];
            const fr = new T.Mesh(new T.BoxGeometry(sw + .3, sh + .3, .14), M(0x2a1040, { emissive: col, emissiveIntensity: d ? .25 : .06 }));
            let cv = null, tex = null, pm;
            if (d) { cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; tex = new T.CanvasTexture(cv); pm = new T.MeshBasicMaterial({ map: tex }); }
            else {
                const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 320; const x = c2.getContext('2d');
                x.fillStyle = '#12061c'; x.fillRect(0, 0, 512, 320); x.strokeStyle = col; x.globalAlpha = .6; x.setLineDash([14, 10]); x.lineWidth = 3; x.strokeRect(16, 16, 480, 288);
                x.globalAlpha = 1; x.fillStyle = col; x.font = 'bold 34px system-ui'; x.textAlign = 'center'; x.fillText('＋ Yeni masaüstü', 256, 175);
                pm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c2) });
            }
            const pl = new T.Mesh(new T.PlaneGeometry(sw, sh), pm); pl.position.z = .08;
            const g = new T.Group(); g.add(fr, pl); g.position.set(px, 3.2, pz); g.lookAt(0, 3.2, 0); scene.add(g);
            add(new T.Mesh(new T.BoxGeometry(.12, 1.7, .12), M(0x1a0a10)), px * .995, 1.1, pz * .995);
            if (d) { lite(new T.Color(col).getHex(), .55, px * .8, 3.2, pz * .8, 10); S.screens.push({ cv, tex, pl, fr, g, pos: g.position.clone() }); this.mkBtns(S, g, i, sw, sh, V.desktops.length > 1); }
            else pl.userData.slot = true;
            S.pick.push(pl);
        }
        [[0, 7.95, -12.9, 25.8, 0], [0, 7.95, 12.9, 25.8, 0], [-12.9, 7.95, 0, 25.8, 1], [12.9, 7.95, 0, 25.8, 1]].forEach(c => { const m = add(new T.Mesh(new T.BoxGeometry(c[3], .08, .08), S.neon), c[0], c[1], c[2]); if (c[4]) m.rotation.y = Math.PI / 2; });
        [[0, .05, -12.9, 25.8, 0], [0, .05, 12.9, 25.8, 0], [-12.9, .05, 0, 25.8, 1], [12.9, .05, 0, 25.8, 1]].forEach(c => { const m = add(new T.Mesh(new T.BoxGeometry(c[3], .06, .06), new T.MeshBasicMaterial({ color: 0x6a8dff })), c[0], c[1], c[2]); if (c[4]) m.rotation.y = Math.PI / 2; });
        [[-12.85, 3.2, -7, Math.PI / 2], [12.85, 3.2, 7, -Math.PI / 2]].forEach((p, k) => add(new T.Mesh(new T.BoxGeometry(2.2, 1.5, .1), M(0x2a1040, { emissive: k ? 0x4dd2ff : 0xff7ad9, emissiveIntensity: .35 })), p[0], p[1], p[2], p[3]));
        scene.add(S.ig); for (let k = 0; k < 4; k++) S.ll.push(lite(0xc01840, 0, 0, 2.6, 0, 9));
        this.refreshItems(); this.fx(); this.applyColors(); this.paintAll(); this.btnPaintAll();
        if (window.Online3D) { try { Online3D.attach(this); } catch (e) { console.error('[online3d]', e); } }
    },

    GFX_KEY: 'berkeos_desk3d_gfx',
    GFX: [['Kapalı', 'Efekt yok, en hızlı'], ['Düşük', 'Parlama, ızgara'], ['Orta', 'Toz, tarama çizgisi, ışık huzmesi'], ['Yüksek', 'Kristaller, kitaplar, zemin yansıması'], ['Ultra', 'Bloom, çok parçacık, renkli ışıklar, lens efekti']],
    GFX_PR: [1, 1, 1.5, 2, 2],
    loadGfx: function () { let v = 3; try { const s = localStorage.getItem(this.GFX_KEY); if (s !== null) v = parseInt(s, 10); } catch (e) {} return isFinite(v) ? Math.max(0, Math.min(4, v)) : 3; },
    setGfx: function (l) {
        this.gfx = l; try { localStorage.setItem(this.GFX_KEY, String(l)); } catch (e) {}
        if (!this.R) return;
        this.R.setPixelRatio(Math.min(devicePixelRatio || 1, this.GFX_PR[l]));
        this.R.setSize(this.host.clientWidth || 800, this.host.clientHeight || 500);
        this.disposePost(); if (l >= 4) this.postInit();
        this.build(); this.gfxPanel();
    },
    gfxPanel: function () {
        const p = this.gp; if (!p) return; p.innerHTML = '';
        const h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#ff9be8;margin-bottom:6px'; h.textContent = '✨ Grafik / Efektler'; p.appendChild(h);
        this.GFX.forEach((g, i) => {
            const b = document.createElement('button'), on = i === this.gfx;
            b.style.cssText = 'display:block;width:100%;text-align:left;margin:3px 0;padding:6px 8px;border-radius:8px;font:inherit;cursor:pointer;border:1px solid #7a3aa8;background:' + (on ? '#ff3fd0' : 'rgba(60,24,86,.9)') + ';color:' + (on ? '#1a0016' : '#f3d9ff');
            b.innerHTML = '<b>' + (on ? '● ' : '') + g[0] + '</b><div style="font-size:11px;opacity:.8">' + g[1] + '</div>'; b.onclick = () => this.setGfx(i); p.appendChild(b);
        });
        const n = document.createElement('div'); n.style.cssText = 'opacity:.65;font-size:11px;margin-top:6px'; n.textContent = 'Telefon/eski PC yavşarsa düşür. Ultra güçlü ekran kartı ister.'; p.appendChild(n);
    },
    postInit: function () {
        const T = THREE, R = this.R, sz = R.getDrawingBufferSize(new T.Vector2()), w = Math.max(2, sz.x | 0), h = Math.max(2, sz.y | 0), o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat };
        const ms = T.WebGLMultisampleRenderTarget && R.capabilities.isWebGL2;
        const rt = ms ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); if (ms) rt.samples = 4;
        const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2), a = new T.WebGLRenderTarget(bw, bh, o), b = new T.WebGLRenderTarget(bw, bh, o);
        const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
        const mat = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
        const bright = mat({ t: { value: null } }, 'uniform sampler2D t;varying vec2 vUv;void main(){vec4 c=texture2D(t,vUv);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c.rgb*smoothstep(.55,.95,l),1.);}');
        const blur = mat({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec4 s=texture2D(t,vUv)*.227027;s+=texture2D(t,vUv+d*1.3846)*.316216;s+=texture2D(t,vUv-d*1.3846)*.316216;s+=texture2D(t,vUv+d*3.2308)*.070270;s+=texture2D(t,vUv-d*3.2308)*.070270;gl_FragColor=s;}');
        const comp = mat({ t: { value: null }, b: { value: null }, k: { value: 1.25 } }, 'uniform sampler2D t;uniform sampler2D b;uniform float k;varying vec2 vUv;void main(){vec2 c=vUv-.5;float r=dot(c,c);vec2 o=c*r*.014;vec3 col=vec3(texture2D(t,vUv+o).r,texture2D(t,vUv).g,texture2D(t,vUv-o).b);col+=texture2D(b,vUv).rgb*k;col*=1.-r*.85;gl_FragColor=vec4(col,1.);}');
        const sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), bright); quad.frustumCulled = false; sc.add(quad);
        this.post = { rt, a, b, bw, bh, bright, blur, comp, sc, quad, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    },
    disposePost: function () { const p = this.post; if (!p) return; [p.rt, p.a, p.b].forEach(r => r.dispose()); [p.bright, p.blur, p.comp].forEach(m => m.dispose()); p.quad.geometry.dispose(); this.post = null; },
    draw: function () {
        const R = this.R, p = this.post, S = this.S; if (!p) { R.render(S.scene, this.cam); return; }
        const pass = (m, tex, to) => { p.quad.material = m; m.uniforms.t.value = tex; R.setRenderTarget(to); R.render(p.sc, p.cam); };
        R.setRenderTarget(p.rt); R.render(S.scene, this.cam);
        pass(p.bright, p.rt.texture, p.a);
        for (let k = 0; k < 2; k++) { const sp = 1 + k * .8; p.blur.uniforms.d.value.set(sp / p.bw, 0); pass(p.blur, p.a.texture, p.b); p.blur.uniforms.d.value.set(0, sp / p.bh); pass(p.blur, p.b.texture, p.a); }
        p.comp.uniforms.b.value = p.a.texture; p.quad.material = p.comp; p.comp.uniforms.t.value = p.rt.texture; R.setRenderTarget(null); R.render(p.sc, p.cam);
    },

    glowTex: function () {
        const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    },
    fx: function () {
        const L = this.gfx; if (!L) return;
        const T = THREE, S = this.S, scene = S.scene, anim = S.anim, cols = this.COLS, rr = (a, b) => a + Math.random() * (b - a);
        const add = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; };
        const glow = this.glowTex(), addMat = o => Object.assign({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }, o || {});
        const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
        const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d');
        gx.strokeStyle = 'rgba(255,255,255,.9)'; gx.lineWidth = 3; gx.strokeRect(0, 0, 256, 256); gx.strokeStyle = 'rgba(255,255,255,.25)'; gx.lineWidth = 1; gx.beginPath(); gx.moveTo(128, 0); gx.lineTo(128, 256); gx.moveTo(0, 128); gx.lineTo(256, 128); gx.stroke();
        const gt = new T.CanvasTexture(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(13, 13); gt.anisotropy = 4;
        S.grid = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshBasicMaterial(addMat({ map: gt, color: 0xff3fd0, opacity: .2 }))); S.grid.rotation.x = -Math.PI / 2; add(S.grid, 0, .012, 0);
        const arcs = []; [[1.6, 1.75, 2.2], [2.2, 2.3, 1.6], [3.15, 3.3, 1.1]].forEach((a, k) => { const m = new T.Mesh(new T.RingGeometry(a[0], a[1], 48, 1, 0, a[2]), S.neon); m.rotation.x = -Math.PI / 2; add(m, 0, .03, 0); arcs.push([m, k % 2 ? -1 : 1]); });
        anim.push(t => arcs.forEach((a, k) => { a[0].rotation.z = t * .5 * a[1] * (1 + k * .4); }));
        S.neonGlow = []; [[0, 7.3, -12.85, 0], [0, 7.3, 12.85, Math.PI], [-12.85, 7.3, 0, Math.PI / 2], [12.85, 7.3, 0, -Math.PI / 2]].forEach(p => { const m = new T.Mesh(new T.PlaneGeometry(26, 2.6), new T.MeshBasicMaterial(addMat({ map: glow, color: 0xff3fd0, opacity: .3 }))); add(m, p[0], p[1], p[2]); m.rotation.y = p[3]; S.neonGlow.push(m); });
        anim.push(t => { S.topLight.intensity = 1.6 + .3 * Math.sin(t * 1.3); S.neonGlow.forEach((s, k) => { s.material.opacity = .22 + .1 * Math.sin(t * 1.1 + k); }); });
        const sw = 4.8, sh = sw * .625, mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
        const st = mk(4, 64, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, 2); }); st.wrapS = st.wrapT = T.RepeatWrapping; st.repeat.set(1, 14);
        const glossT = mk(128, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.25)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
        if (L >= 3) { S.floor.transparent = true; S.floor.opacity = L >= 4 ? .68 : .8; S.floor.needsUpdate = true; }
        S.screens.forEach((s, i) => {
            const col = cols[i % 8], c = new T.Color(col);
            const halo = new T.Sprite(new T.SpriteMaterial(addMat({ map: glow, color: c, opacity: .45 }))); halo.scale.set(sw * 2.3, sh * 2.5, 1); halo.position.z = -.12; s.g.add(halo);
            let scan = null, gloss = null;
            if (L >= 2) {
                scan = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial(addMat({ map: st, color: 0xffffff, opacity: .07 }))); scan.position.z = .1; s.g.add(scan);
                gloss = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial(addMat({ map: glossT, color: 0xffffff, opacity: .12 }))); gloss.position.z = .105; s.g.add(gloss);
            }
            const spill = new T.Group(), sm = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(addMat({ map: glow, color: c, opacity: .32 })));
            sm.rotation.x = -Math.PI / 2; sm.scale.set(sw * 1.7, 5, 1); spill.add(sm); spill.position.set(s.pos.x * .83, .02, s.pos.z * .83); spill.lookAt(0, .02, 0); scene.add(spill);
            if (L >= 3) {
                const rg = new T.Group(), rp = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map: s.pl.material.map, color: 0x8a8a8a, side: T.DoubleSide }));
                const rf = new T.Mesh(new T.BoxGeometry(sw + .3, sh + .3, .14), new T.MeshBasicMaterial({ color: c })); rp.position.z = .08; rg.add(rf, rp); rg.position.set(s.pos.x, -3.2, s.pos.z); rg.lookAt(0, -3.2, 0); rg.scale.y = -1; scene.add(rg);
            }
            anim.push(t => {
                const act = this.focus === i, p = .5 + .5 * Math.sin(t * 1.7 + i * 1.3);
                s.fr.material.emissiveIntensity = .22 + .16 * p; halo.material.opacity = (act ? .3 : .38) + .14 * p; sm.material.opacity = .26 + .1 * p;
                if (scan) { st.offset.y = -t * .08; scan.visible = gloss.visible = !act; }
            });
        });
        if (L >= 2) {
            const sp = [[-6, -6, 4], [6, -6, 1], [-6, 6, 7], [6, 6, 0], [0, -8, 2], [0, 8, 5]].slice(0, L >= 3 ? 6 : 3), shafts = sp.map(p => add(new T.Mesh(new T.ConeGeometry(1.6, 7.8, 28, 1, true), new T.MeshBasicMaterial(addMat({ color: cols[p[2]], opacity: .05, side: T.DoubleSide }))), p[0], 3.95, p[1]));
            anim.push(t => shafts.forEach((m, k) => { m.material.opacity = .045 + .02 * Math.sin(t * .9 + k * 1.7); m.rotation.y = t * .1 * (k % 2 ? 1 : -1); m.rotation.z = Math.sin(t * .4 + k) * .03; }));
            const N = [0, 0, 160, 420, 900][L], pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sd = [];
            for (let k = 0; k < N; k++) {
                pos[k * 3] = rr(-12, 12); pos[k * 3 + 1] = rr(.2, 7.6); pos[k * 3 + 2] = rr(-12, 12);
                const c = new T.Color(cols[(Math.random() * 8) | 0]).lerp(new T.Color(0xffffff), .55); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; sd.push([rr(-.05, .05), rr(-.12, -.02), rr(-.05, .05), rr(0, 6.28)]);
            }
            const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('color', new T.BufferAttribute(col, 3));
            const pts = new T.Points(pg, new T.PointsMaterial(addMat({ size: .16, map: glow, vertexColors: true, opacity: .8, sizeAttenuation: true }))); pts.frustumCulled = false; scene.add(pts);
            let lt = 0;
            anim.push(t => {
                const dt = Math.min(.1, (t - lt) || .016); lt = t;
                for (let k = 0; k < N; k++) {
                    const s = sd[k]; pos[k * 3] += (s[0] + Math.sin(t * .4 + s[3]) * .03) * dt * 3; pos[k * 3 + 1] += s[1] * dt * 3; pos[k * 3 + 2] += (s[2] + Math.cos(t * .35 + s[3]) * .03) * dt * 3;
                    if (pos[k * 3 + 1] < .1) pos[k * 3 + 1] = 7.8; if (pos[k * 3] > 12.5) pos[k * 3] = -12.5; else if (pos[k * 3] < -12.5) pos[k * 3] = 12.5; if (pos[k * 3 + 2] > 12.5) pos[k * 3 + 2] = -12.5; else if (pos[k * 3 + 2] < -12.5) pos[k * 3 + 2] = 12.5;
                }
                pg.attributes.position.needsUpdate = true;
            });
        }
        if (L >= 3) {
            const cg = new T.Group(); scene.add(cg); const crys = [], NC = L >= 4 ? 14 : 9;
            for (let k = 0; k < NC; k++) {
                const c = cols[k % 8], m = new T.Mesh(new T.OctahedronGeometry(rr(.14, .3), 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .2, metalness: .5, flatShading: true }));
                const a = k / NC * 6.283, r = rr(4.5, 8); m.position.set(Math.cos(a) * r, rr(1.2, 5.5), Math.sin(a) * r); m.userData = { y: m.position.y, ph: rr(0, 6.28), sp: rr(.4, 1) };
                const hs = new T.Sprite(new T.SpriteMaterial(addMat({ map: glow, color: c, opacity: .5 }))); hs.scale.set(1.3, 1.3, 1); m.add(hs); cg.add(m); crys.push(m);
            }
            anim.push(t => { cg.rotation.y = t * .06; crys.forEach(m => { m.rotation.x = t * m.userData.sp; m.rotation.y = t * m.userData.sp * .7; m.position.y = m.userData.y + Math.sin(t * .8 + m.userData.ph) * .35; }); });
            const bc = this.BOOKC, NB = L >= 4 ? 24 : 16;
            for (let k = 0; k < NB; k++) {
                const a = rr(0, 6.283), r = rr(2.5, 10), c = bc[k % bc.length], b = new T.Mesh(new T.BoxGeometry(.5, .06, .38), M(c, { emissive: c, emissiveIntensity: .12 }));
                const pg2 = new T.Mesh(new T.BoxGeometry(.46, .045, .34), M(0xf2e8d5, { roughness: 1 })); pg2.position.x = .02; b.add(pg2);
                add(b, Math.cos(a) * r, .035 + (k % 3 === 0 ? .06 : 0), Math.sin(a) * r); b.rotation.y = rr(0, 6.28); if (k % 3 === 0) b.rotation.z = rr(-.1, .1);
            }
        }
        if (L >= 4) {
            const ol = [0xff3fd0, 0x4dd2ff].map(c => { const l = new T.PointLight(c, 1.1, 18); scene.add(l); return l; });
            anim.push(t => ol.forEach((l, k) => { const a = t * .25 * (k ? -1 : 1) + k * 3.14; l.position.set(Math.cos(a) * 7, 2.2 + Math.sin(t * .5 + k), Math.sin(a) * 7); }));
            const fl = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .39, s = new T.Sprite(new T.SpriteMaterial(addMat({ map: glow, color: cols[k], opacity: .55 }))); s.scale.set(2.2, 2.2, 1); add(s, Math.cos(a) * 12.4, 7.7, Math.sin(a) * 12.4); fl.push(s); }
            anim.push(t => fl.forEach((s, k) => { s.material.opacity = .4 + .25 * Math.sin(t * 2 + k); }));
        }
    },

    bind: function () {
        const el = this.R.domElement, T = THREE, plane = new T.Plane(new T.Vector3(0, 1, 0), 0), v = new T.Vector3(); let drag = null, moved = 0, mode = null;
        const ray = e => { const rc = new T.Raycaster(), r = el.getBoundingClientRect(); rc.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.cam); return rc; };
        const itemAt = e => { if (!this.edit || !this.S) return null; const h = ray(e).intersectObjects(this.S.ig.children, true)[0]; if (!h) return null; let o = h.object; while (o.parent && o.parent !== this.S.ig) o = o.parent; return this.items.find(i => i.id === o.userData.id) || null; };
        el.onpointerdown = e => { if (this.rfocus && window.Online3D && Online3D.rptr('down', e, ray(e))) { this._rdrag = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} return; } drag = [e.clientX, e.clientY]; moved = 0; mode = null; const it = itemAt(e); if (it) { mode = 'item'; if (this.selItem !== it.id) this.select(it.id); } try { el.setPointerCapture(e.pointerId); } catch (_) {} };
        el.onpointermove = e => { if (this._rdrag) { Online3D.rptr('move', e, ray(e)); return; } if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
            if (mode === 'item') { const it = this.items.find(i => i.id === this.selItem), L = this.LIM; if (it && ray(e).ray.intersectPlane(plane, v)) { it.x = Math.max(-L, Math.min(L, v.x)); it.z = Math.max(-L, Math.min(L, v.z)); this.syncItem(it); } return; }
            if (moved > 8 && this.focus !== null) this.unfocus();
            if (moved > 8 && this.rfocus) this.exitR();
            if (this.focus === null) { this.yaw -= dx * .005; this.pitch = Math.max(-.7, Math.min(.5, this.pitch + dy * .004)); } };
        el.onpointerup = e => { if (this._rdrag) { this._rdrag = false; Online3D.rptr('up', e, ray(e)); return; } const was = mode; drag = null; mode = null; if (was === 'item') { this.saveCfg(); return; } if (moved > 8) return;
            const hit = ray(e).intersectObjects(this.S.pick)[0];
            if (window.Online3D && Online3D.hitRemote(ray(e))) { if (!this.rfocus) this.enterR(); return; }
            if (this.rfocus) { this.exitR(); return; }
            if (!hit) { if (this.selItem) this.select(null); return; }
            if (hit.object.userData.act) { this.btnAct(hit.object.userData.act, hit.object.userData.idx); return; }
            if (hit.object.userData.slot) { this.addDesktop(); return; }
            const i = this.S.screens.findIndex(s => s.pl === hit.object); if (i < 0) return;
            if (this.focus === i) { if (this.liveIdx !== i) { const d = this.V().desktops[i]; this.V().switchTo(d.id); } } else this.pick(i); };
        el.onwheel = e => { e.preventDefault(); if (this.rfocus && Online3D.rptr('wheel', e, ray(e))) return; this.cam.fov = Math.max(35, Math.min(90, this.cam.fov + e.deltaY * .03)); this.cam.updateProjectionMatrix(); };
    },
    persp: function (w, h, p) {
        const x0 = p[0][0], y0 = p[0][1], x1 = p[1][0], y1 = p[1][1], x2 = p[2][0], y2 = p[2][1], x3 = p[3][0], y3 = p[3][1];
        const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1 || 1e-6;
        const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
        this._H = [[a / w, b / h, x0], [d / w, e / h, y0], [g / w, hh / h, 1]];
        return 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',') + ')';
    },
    toLocal: function (cx, cy) {
        const H = this._H, par = this.live.offsetParent || this.live.parentNode, r = par.getBoundingClientRect(), X = cx - r.left, Y = cy - r.top;
        if (!H) return { x: X, y: Y };
        const [a, b, c] = H[0], [d, e, f] = H[1], [g, h, k] = H[2];
        const A = e * k - f * h, B = c * h - b * k, C = b * f - c * e, D = f * g - d * k, E = a * k - c * g, F = c * d - a * f, G = d * h - e * g, Hh = b * g - a * h, I = a * e - b * d;
        const w = G * X + Hh * Y + I || 1e-9; return { x: (A * X + B * Y + C) / w, y: (D * X + E * Y + F) / w };
    },
    liveDown: function (e) {
        if (this.liveIdx === null) return;
        const t0 = e.touches ? e.touches[0] : e; if (!t0 || (e.button && e.button !== 0)) return;
        const tg = e.target; if (!tg || !tg.closest) return;
        const win = tg.closest('.window'); if (!win || !this.live.contains(win) || win.dataset.maximized === 'true') return;
        const handle = tg.closest('.resize-handle'), hdr = !handle && tg.closest('.window-header') && !tg.closest('.window-controls, .st-hdr-search, button, input');
        if (!handle && !hdr) return;
        e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
        let z = 10; [].forEach.call(this.live.querySelectorAll('.window'), w => { z = Math.max(z, parseInt(w.style.zIndex) || 10); w.classList.remove('focused'); });
        win.style.zIndex = z + 1; win.classList.add('focused');
        const st = this.toLocal(t0.clientX, t0.clientY), L0 = win.offsetLeft, T0 = win.offsetTop, W0 = win.offsetWidth, H0 = win.offsetHeight, LW = this.liveW, LH = this.liveH;
        const dir = handle ? ((Array.from(handle.classList).find(c => c.indexOf('resize-') === 0 && c !== 'resize-handle') || '').replace('resize-', '')) : '';
        win.style.transition = 'none'; win.style.transform = 'none'; win.style.userSelect = 'none';
        const mv = ev => {
            const q = ev.touches ? ev.touches[0] : ev; if (!q) return; if (ev.cancelable && ev.type === 'touchmove') ev.preventDefault();
            const c = this.toLocal(q.clientX, q.clientY), dx = c.x - st.x, dy = c.y - st.y;
            if (hdr) { win.style.left = Math.max(-W0 + 120, Math.min(LW - 120, L0 + dx)) + 'px'; win.style.top = Math.max(0, Math.min(LH - 40, T0 + dy)) + 'px'; return; }
            const MW = 320, MH = 200;
            if (dir.indexOf('e') >= 0) win.style.width = Math.max(MW, W0 + dx) + 'px';
            if (dir.indexOf('s') >= 0) win.style.height = Math.max(MH, H0 + dy) + 'px';
            if (dir.indexOf('w') >= 0) { const nw = Math.max(MW, W0 - dx); win.style.width = nw + 'px'; win.style.left = (L0 + W0 - nw) + 'px'; }
            if (dir.indexOf('n') >= 0) { const nh = Math.max(MH, H0 - dy); win.style.height = nh + 'px'; win.style.top = (T0 + H0 - nh) + 'px'; }
        };
        const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); document.removeEventListener('touchmove', mv); document.removeEventListener('touchend', up); document.removeEventListener('touchcancel', up);
            win.style.transition = ''; win.style.userSelect = ''; if (handle && win._saveSize) { try { win._saveSize(); } catch (_) {} } };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); document.addEventListener('touchmove', mv, { passive: false }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
    },
    enterLive: function (i) {
        const V = this.V(), d = V.desktops[i], lv = this.live; if (!d || !lv || this.liveIdx !== null) return;
        this.liveW = innerWidth; this.liveH = innerHeight; lv.style.width = this.liveW + 'px'; lv.style.height = this.liveH + 'px'; lv.style.display = 'block'; lv.style.pointerEvents = 'auto';
        this.liveSaved = [];
        [].slice.call(document.querySelectorAll('.window')).forEach(w => {
            if (w.dataset.app === 'desk3d' || lv.contains(w) || V.ownerOf(w.dataset.app) !== d.id) return;
            if (w.style.display === 'none' && !w._vdWasVisible) return;
            this.liveSaved.push({ w, parent: w.parentNode, next: w.nextSibling });
            w._vdWasVisible = false; if (w.style.display === 'none') w.style.display = 'flex';
            lv.appendChild(w);
        });
        this.liveIdx = i; this.fitLive(); try { this.paint(i); this.ui(); } catch (e) {}
    },
    exitLive: function () {
        if (this.liveIdx === null || !this.live) return;
        const V = this.V(), idx = this.liveIdx; this.liveIdx = null;
        this.liveSaved.forEach(s => {
            const w = s.w; if (!w.isConnected) return;
            if (s.next && s.next.parentNode === s.parent) s.parent.insertBefore(w, s.next); else s.parent.appendChild(w);
            if (V.ownerOf(w.dataset.app) !== V.activeId) { if (w.style.display !== 'none') { w._vdWasVisible = true; w.style.display = 'none'; } }
            else w._vdWasVisible = false;
        });
        this.liveSaved = []; this.live.style.display = 'none'; this.live.style.transform = ''; this.live.style.pointerEvents = 'none';
        try { if (this.S) this.paint(idx); this.ui(); } catch (e) {}
    },
    fitLive: function () {
        const sc = this.S && this.S.screens[this.liveIdx]; if (!sc || !this.R) return;
        const T = THREE, cam = this.cam, el = this.R.domElement, gp = sc.pl.geometry.parameters, hw = gp.width / 2, hh = gp.height / 2, w = el.clientWidth, h = el.clientHeight;
        cam.updateMatrixWorld(true); sc.pl.updateMatrixWorld(true);
        const pts = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(c => { const v = sc.pl.localToWorld(new T.Vector3(c[0], c[1], 0)).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; });
        this.live.style.transform = this.persp(this.liveW, this.liveH, pts);
    },
    enterR: function () {
        if (!window.Online3D || !Online3D.canRemote()) return;
        this.exitLive(); this.focus = null; this.rfocus = true; this.ui(); Online3D.wantCtl();
    },
    exitR: function () {
        if (!this.rfocus) return; this.rfocus = false; this._rdrag = false;
        const w = this.look.clone().sub(this.cam.position); this.yaw = Math.atan2(-w.x, -w.z);
        this.pos.set(this.cam.position.x, 1.7, this.cam.position.z); try { this.ui(); } catch (e) {}
    },
    unfocus: function () {
        this.exitLive();
        const w = this.look.clone().sub(this.cam.position); this.yaw = Math.atan2(-w.x, -w.z);
        this.pos.set(this.cam.position.x, 1.7, this.cam.position.z); this.focus = null;
    },
    key: function (e, down) {
        const k = String(e.key || '').toLowerCase();
        if (this.rfocus) {
            const t = e.target; if (t && ((/^(input|textarea|select)$/i.test(t.tagName)) || t.isContentEditable)) return;
            const win = this.body && this.body.closest('.window'); if (win && !win.classList.contains('focused')) return;
            if (down && k === 'escape') { this.exitR(); return; }
            Online3D.rkey(e, down); e.preventDefault(); e.stopPropagation(); return;
        }
        if (this.liveIdx !== null) { if (down && k === 'escape') this.unfocus(); return; }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].indexOf(k) < 0) return;
        if (!down) { this.keys[k] = false; return; }
        const t = e.target; if (t && ((/^(input|textarea|select)$/i.test(t.tagName) && t.type !== 'color') || t.isContentEditable)) return;
        const win = this.body && this.body.closest('.window'); if (win && !win.classList.contains('focused')) return;
        this.keys[k] = true; if (k !== 'shift') e.preventDefault();
    },
    loop: function () {
        this.raf = requestAnimationFrame(() => this.loop()); if (!this.S || !this.R) return;
        const t = performance.now() / 1000, cam = this.cam, T = THREE;
        const now = performance.now(), dt = Math.min(.25, (now - (this.last || now)) / 1000); this.last = now;
        const K = this.keys || {}, f = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), r = (K.d ? 1 : 0) - (K.a ? 1 : 0), tn = (K.arrowleft ? 1 : 0) - (K.arrowright ? 1 : 0);
        if (f || r || tn) {
            if (this.focus !== null) this.unfocus();
            if (this.rfocus) this.exitR();
            if (tn) this.yaw += tn * 1.8 * dt;
            if (f || r) {
                const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); let mx = fx * f - fz * r, mz = fz * f + fx * r; const ln = Math.hypot(mx, mz) || 1, sp = (K.shift ? 7 : 3.6) * dt, L = this.LIM;
                this.pos.x = Math.max(-L, Math.min(L, this.pos.x + mx / ln * sp)); this.pos.z = Math.max(-L, Math.min(L, this.pos.z + mz / ln * sp));
            }
        }
        let dp, dl;
        if (this.focus !== null && this.S.screens[this.focus]) { const p = this.S.screens[this.focus].pos; const tf = Math.tan(cam.fov * Math.PI / 360), D = Math.max(4.8 * 1.1 / (2 * tf * cam.aspect), 3 * 1.3 / (2 * tf)), k = Math.max(.2, 1 - D / 11.2); dp = new T.Vector3(p.x * k, 3.2, p.z * k); dl = p.clone(); }
        else { dp = this.pos.clone(); dl = new T.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), 1.7 - Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
        const rtg = this.rfocus && window.Online3D ? Online3D.camTarget(cam) : null;
        if (rtg) { cam.position.lerp(rtg.dp, .08); this.look.lerp(rtg.dl, .1); }
        else if (this.focus === null) {
            cam.position.x = dp.x; cam.position.z = dp.z; cam.position.y += (dp.y - cam.position.y) * Math.min(1, dt * 10);
            const want = new T.Vector3(dl.x, dl.y - 1.7, dl.z).normalize();
            let cur = this.look.clone().sub(cam.position); if (cur.lengthSq() < 1e-6) cur.copy(want); cur.normalize();
            if (cur.angleTo(want) < .06) cur.copy(want); else cur.lerp(want, Math.min(1, dt * 9)).normalize();
            this.look.copy(cam.position).add(cur);
        } else { cam.position.lerp(dp, .08); this.look.lerp(dl, .1); }
        cam.lookAt(this.look);
        if (this.liveIdx !== null) { if (this.edit || this.focus !== this.liveIdx) this.exitLive(); else this.fitLive(); }
        else if (this.focus !== null && !this.edit && this.S.screens[this.focus] && cam.position.distanceTo(dp) < .08 && this.look.distanceTo(dl) < .08) this.enterLive(this.focus);
        if (this.S.box) this.S.box.update();
        this.S.anim.forEach(f => f(t)); this.draw();
    },
    teardown: function () {
        try { this.exitLive(); } catch (e) {}
        try { if (window.Online3D) Online3D.detach(); } catch (e) {}
        this.rfocus = false; this._rdrag = false;
        try { this.disposePost(); } catch (e) {}
        cancelAnimationFrame(this.raf); clearInterval(this.iv); if (this.ro) this.ro.disconnect();
        if (this.R) { this.R.dispose(); if (this.R.domElement.parentNode) this.R.domElement.parentNode.removeChild(this.R.domElement); }
        if (this.kd) { removeEventListener('keydown', this.kd, true); removeEventListener('keyup', this.ku, true); removeEventListener('blur', this.kb); this.kd = null; }
        this.R = null; this.S = null; this.ro = null; this.focus = null; this.pn = null; this.gp = null; this.edit = false; this.keys = {};
    }
};
window.Desk3D = Desk3D;
LiteApps.register('desk3d', { setup: (win, body) => Desk3D.render(body), teardown: () => Desk3D.teardown() });
