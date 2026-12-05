(function () {
    'use strict';
    const B = window.B3D = window.B3D || {};
    const { esc, tt, $ } = B.UI; const T = THREE, V3 = T.Vector3, DEG = Math.PI / 180;
    const fmt = x => Math.round(x * 10000) / 10000;
    const KIND_ICO = { mesh: '▣', light: '💡', camera: '🎥', empty: '✚', group: '📁' };
    const PRESETS_RES = { '1920×1080 (FHD)': [1920, 1080], '1280×720 (HD)': [1280, 720], '3840×2160 (4K)': [3840, 2160], '1080×1080 (Kare)': [1080, 1080], '1080×1920 (Dikey 9:16)': [1080, 1920], '2048×2048': [2048, 2048], '800×600': [800, 600] };

    const DB = {
        db: null, open() { return this.db || (this.db = new Promise((res, rej) => { try { const r = indexedDB.open('berke3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } })); },
        async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('p', mode), s = t.objectStore('p'), r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); },
        put(o) { return this.tx('readwrite', s => s.put(o)); }, get(id) { return this.tx('readonly', s => s.get(id)); }, del(id) { return this.tx('readwrite', s => s.delete(id)); }, all() { return this.tx('readonly', s => s.getAll()); }
    };

    B.mount = function (body) {
        B.injectCSS(); body.innerHTML = ''; body.style.overflow = 'hidden';
        const prefs = (() => { try { return JSON.parse(localStorage.getItem('berke3d_prefs') || '{}'); } catch (e) { return {}; } })(); const savePrefs = () => { try { localStorage.setItem('berke3d_prefs', JSON.stringify(prefs)); } catch (e) { } };
        const root = $('div', 'b3'); root.tabIndex = 0; root.dataset.th = prefs.theme || 'aurora'; body.appendChild(root);
        root.innerHTML = `<div class="b3-top"><div class="b3-logo"><i>◈</i><span>Berke 3D</span></div><button class="b3-b ic b3-mn-btn" id="b3-hm">☰</button><div class="b3-menus" id="b3-menus"></div><div class="b3-ws" id="b3-ws"></div><button class="b3-b ic" id="b3-undo" title="Ctrl+Z">↶</button><button class="b3-b ic" id="b3-redo" title="Ctrl+Shift+Z">↷</button><button class="b3-b ic" id="b3-pal" title="Ctrl+K">⌕</button><button class="b3-b ic b3-mn-btn" id="b3-rp" title="Panel">▤</button></div>
<div class="b3-body"><div class="b3-vp" id="b3-vp"><div class="b3-cvh" id="b3-cvh"></div><div class="b3-vig" id="b3-vig" style="display:none"></div><canvas class="b3-ov2" id="b3-ov2"></canvas>
<div class="b3-rail b3-card" id="b3-rail"></div><div class="b3-hdr" id="b3-hdr"></div><div class="b3-nav b3-card" id="b3-nav"></div><canvas class="b3-axis" id="b3-axis" width="184" height="184"></canvas><div class="b3-info" id="b3-info"></div><div class="b3-modal" id="b3-modal"></div><div class="b3-box" id="b3-box"></div></div>
<div class="b3-right" id="b3-right"><div class="b3-card b3-out"><div class="b3-ph"><span>Sahne</span><input id="b3-ofilter" placeholder="ara…"><button class="b3-b sm" id="b3-ogrp" title="Boş grup">＋📁</button><button class="b3-b sm dg" id="b3-odel">🗑</button></div><div class="b3-tree" id="b3-tree"></div></div><div class="b3-card b3-props"><div class="b3-pt" id="b3-pt"></div><div class="b3-pb" id="b3-pb"></div></div></div></div>
<div class="b3-card b3-tm" id="b3-tm"><div class="b3-tmh" id="b3-tmh"></div><div class="b3-tmc" id="b3-tmc"><canvas id="b3-tmcv"></canvas></div></div><div class="b3-st" id="b3-st"></div>`;
        const q = id => root.querySelector('#' + id);
        const vp = q('b3-vp'), cvh = q('b3-cvh');
        const E = B.Engine(cvh); root.E = E; E.touch = false;
        const ui = { tab: prefs.tab || 'obj', ws: prefs.ws || 'layout', tlOpen: prefs.tlOpen !== false, compact: false, rightOpen: false, tlH: 150 };
        const toast = (m, ms) => { const t = $('div', 'b3-toast', esc(m)); root.appendChild(t); setTimeout(() => t.remove(), ms || 2200); };
        E.toast = toast;

        const row = (label, ctl) => { const r = $('div', 'b3-r'); if (label) r.innerHTML = `<label title="${esc(label)}">${esc(label)}</label>`; else r.style.gridTemplateColumns = '1fr'; r.appendChild(ctl); return r; };
        const numI = (v, step, cb, commit, min, max) => { const i = $('input'); i.type = 'number'; i.step = step || .01; if (min != null) i.min = min; if (max != null) i.max = max; i.value = fmt(v); i.oninput = () => { const x = parseFloat(i.value); if (!isNaN(x)) cb(x, i); }; i.onchange = () => { commit && commit(); }; i.onfocus = () => i.select(); return i; };
        const slider = (v, min, max, step, cb, commit) => { const w = $('div', 'b3-sl'), r = $('input'), n = numI(v, step, x => { r.value = x; cb(x); }, commit); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = v; r.oninput = () => { n.value = fmt(+r.value); cb(+r.value); }; r.onchange = () => commit && commit(); w.append(r, n); w.sync = x => { r.value = x; n.value = fmt(x); }; return w; };
        const colorI = (v, cb, commit) => { const i = $('input'); i.type = 'color'; i.value = v; i.oninput = () => cb(i.value); i.onchange = () => commit && commit(); return i; };
        const chk = (label, v, cb) => { const l = $('label', 'b3-chk'), i = $('input'); i.type = 'checkbox'; i.checked = !!v; i.onchange = () => cb(i.checked); l.append(i, document.createTextNode(label)); return l; };
        const sel = (opts, v, cb) => { const s = $('select'); opts.forEach(o => { const op = $('option'); op.value = o[0]; op.textContent = o[1]; if (String(o[0]) === String(v)) op.selected = true; s.appendChild(op); }); s.onchange = () => cb(s.value); return s; };
        const seg = (opts, v, cb) => { const d = $('div', 'b3-seg'); opts.forEach(o => { const b = $('button', String(o[0]) === String(v) ? 'on' : '', o[1]); b.onclick = () => { [...d.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); cb(o[0]); }; d.appendChild(b); }); return d; };
        const btn = (label, cb, cls, title) => { const b = $('button', 'b3-b ' + (cls || ''), label); b.onclick = cb; if (title) b.title = title; return b; };
        const h4 = t => $('h4', '', esc(t)); const hint = t => $('div', 'b3-hint', t);
        const v3 = (get, set, commit, step) => { const d = $('div', 'b3-v3'); ['x', 'y', 'z'].forEach((a, i) => { const n = numI(get()[i], step, x => set(i, x), commit); n.dataset.ax = a; d.appendChild(n); }); return d; };

        let pops = [];
        const closePops = () => { pops.forEach(p => p.remove()); pops = []; root.querySelectorAll('.b3-mn.on').forEach(x => x.classList.remove('on')); };
        function popup(items, x, y, depth) {
            depth = depth || 0; if (!depth) closePops(); const p = $('div', 'b3-pop'); root.appendChild(p); pops.push(p);
            items.forEach(it => {
                if (it === '-') { p.appendChild($('div', 'b3-sep')); return; } if (it.h) { p.appendChild($('div', 'b3-mh', esc(it.h))); return; }
                if (it.hide) return; const d = $('div', 'b3-mi' + (it.off ? ' off' : '') + (it.chk ? ' chk' : ''), `<span class="ic">${it.ic || ''}</span><span>${esc(tt(it.t))}</span>${it.sub ? '<span class="k">▸</span>' : it.k ? `<span class="k">${esc(it.k)}</span>` : ''}`);
                if (it.chk === 2) d.classList.remove('chk'); if (it.on) d.classList.add('chk');
                const openSub = () => { while (pops.length > depth + 1) pops.pop().remove(); const r = d.getBoundingClientRect(), rr = root.getBoundingClientRect(); popup(it.sub, r.right - rr.left - 4, r.top - rr.top - 4, depth + 1); };
                d.onpointerenter = () => { if (it.sub) openSub(); else while (pops.length > depth + 1) pops.pop().remove(); };
                d.onclick = e => { e.stopPropagation(); if (it.sub) { openSub(); return; } closePops(); setTimeout(() => it.f && it.f(), 0); };
                p.appendChild(d);
            });
            const rr = root.getBoundingClientRect(); const W = root.clientWidth, H = root.clientHeight; p.style.left = Math.max(4, Math.min(x, W - p.offsetWidth - 6)) + 'px'; p.style.top = Math.max(4, Math.min(y, H - p.offsetHeight - 6)) + 'px'; return p;
        }
        root.addEventListener('pointerdown', e => { if (pops.length && !e.target.closest('.b3-pop') && !e.target.closest('.b3-mn')) closePops(); }, true);
        const openAt = (el, items) => { const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(); popup(items, r.left - rr.left, r.bottom - rr.top + 2); };
        function dialog(title, content, buttons, wide) {
            const d = $('div', 'b3-dlg'); d.innerHTML = `<div class="b3-card" ${wide ? 'style="width:min(980px,100%)"' : ''}><div class="dh"><span>${esc(title)}</span><button class="b3-b sm">✕</button></div><div class="db"></div><div class="df"></div></div>`;
            const db = d.querySelector('.db'), df = d.querySelector('.df'); (typeof content === 'string' ? (db.innerHTML = content) : db.appendChild(content)); (buttons || []).forEach(b => df.appendChild(btn(b[0], () => { if (b[1]() !== false) d.remove(); }, b[2])));
            d.querySelector('.dh button').onclick = () => d.remove(); d.addEventListener('pointerdown', e => { if (e.target === d) d.remove(); }); root.appendChild(d); return d;
        }
        const askText = (title, val, cb) => { const i = $('input', 'b3-in'); i.value = val || ''; i.style.height = '34px'; const d = dialog(title, i, [['Tamam', () => { cb(i.value); }, 'on'], ['İptal', () => { }]]); setTimeout(() => { i.focus(); i.select(); }, 30); i.onkeydown = e => { if (e.key === 'Enter') { cb(i.value); d.remove(); } e.stopPropagation(); }; };
        const askNum = (title, val, cb, step) => { const i = numI(val, step || .1, () => { }); i.style.height = '34px'; const d = dialog(title, i, [['Tamam', () => { cb(parseFloat(i.value)); }, 'on'], ['İptal', () => { }]]); setTimeout(() => { i.focus(); i.select(); }, 30); i.onkeydown = e => { if (e.key === 'Enter') { cb(parseFloat(i.value)); d.remove(); } e.stopPropagation(); }; };

        const needMesh = () => { const o = E.active; if (!o || o.userData.kind !== 'mesh') { toast('Önce bir mesh nesnesi seç'); return null; } return o; };
        const objMode = () => { if (E.mode !== 'object') E.setMode('object'); };
        const addP = (type, params) => { objMode(); return E.addPrim(type, params); };
        const addMod = (o, t) => { o = o || needMesh(); if (!o) return; o.userData.mods.push(Object.assign({ t }, JSON.parse(JSON.stringify(B.MODS[t].def)))); E.rebuild(o); E.pushUndo('Modifier: ' + B.MODS[t].name); schedProps(); };
        const doBool = op => { if (E.selected.length < 2) { toast('İki mesh seç (ikincisi aktif olmalı: A − B için önce A, sonra B... aktif = A)'); return; } if (!E.boolean(op)) toast('Boolean başarısız (mesh\'ler kapalı olmalı)'); };
        function newScene(tpl) { E.clearScene(); E.hist = []; E.hi = -1; E.frame = 1; E.fStart = 1; E.fEnd = 120; E.rulers = []; B.TEMPLATES[tpl || 'default'](E); E.rebuildEnv(); E.setShading(E.shading); E.pushUndo('Yeni sahne'); E.emit('tree'); E.emit('world'); E.emit('anim'); E.setView('iso'); setTimeout(() => E.focus(E.all()), 300); currentName = null; }
        let currentName = null;
        const saveProject = async (name, asNew) => {
            try { name = name || currentName; if (!name || asNew) { askText('Proje adı', name || 'Projem', n => saveProject(n)); return; } currentName = name; const d = E.ser(true); await DB.put({ id: 'p:' + name, name, time: Date.now(), thumb: E.thumb(), data: d }); E.changed = false; toast('Kaydedildi: ' + name); } catch (e) { toast('Kaydetme hatası: ' + e.message, 3500); }
        };
        const openProjects = async () => {
            let list = []; try { list = (await DB.all()).filter(p => p.id.startsWith('p:')).sort((a, b) => b.time - a.time); } catch (e) { }
            const w = $('div', 'b3-proj'); if (!list.length) w.innerHTML = '<div class="b3-hint">Henüz kayıtlı proje yok. Dosya → Kaydet.</div>';
            let dlg; list.forEach(p => { const c = $('div', 'b3-pj', `<img src="${p.thumb || ''}"><div class="n">${esc(p.name)}</div><div class="a"></div>`); const a = c.querySelector('.a'); a.append(btn('Aç', () => { E.load(JSON.parse(JSON.stringify(p.data))); E.hist = []; E.hi = -1; E.pushUndo('Aç'); currentName = p.name; dlg.remove(); setTimeout(() => E.focus(E.all()), 200); }, 'sm on'), btn('Sil', async () => { await DB.del(p.id); c.remove(); }, 'sm dg')); w.appendChild(c); }); dlg = dialog('Projeler', w, [['Kapat', () => { }]], true);
        };
        const exportFile = async kind => {
            const objs = E.selected.length && kind !== 'json' ? E.roots() : E.all(o => o.parent === E.content), nm = (currentName || 'berke3d_sahne').replace(/\s+/g, '_');
            if (kind !== 'json' && !objs.length) { toast('Dışa aktarılacak nesne yok'); return; }
            if (kind === 'json') B.download(nm + '.b3d.json', JSON.stringify(E.ser(true)), 'application/json');
            else if (kind === 'obj') { const r = B.toOBJ(objs, nm); B.download(nm + '.obj', r.obj, 'text/plain'); B.download(nm + '.mtl', r.mtl, 'text/plain'); }
            else if (kind === 'stl') B.download(nm + '.stl', B.toSTL(objs)); else if (kind === 'ply') B.download(nm + '.ply', B.toPLY(objs), 'text/plain');
            else if (kind === 'glb') B.download(nm + '.glb', B.toGLTF(objs, true)); else if (kind === 'gltf') B.download(nm + '.gltf', B.toGLTF(objs, false), 'model/gltf+json');
            toast('Dışa aktarıldı (' + kind.toUpperCase() + ')');
        };
        const pickFile = (accept, cb, multi) => { const i = $('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multi; i.onchange = () => { [...i.files].forEach(cb); }; i.click(); };
        const importFile = f => {
            const ext = B.sniff(f.name), nm = f.name.replace(/\.[^.]+$/, '');
            const rd = (m, fn) => { const r = new FileReader(); r.onload = () => { try { fn(r.result); } catch (e) { console.error(e); toast('İçe aktarma hatası: ' + e.message, 3500); } }; m === 'text' ? r.readAsText(f) : r.readAsArrayBuffer(f); };
            if (ext === 'obj') rd('text', t => E.importMeshes(B.parseOBJ(t), nm)); else if (ext === 'stl') rd('buf', b => E.importMeshes(B.parseSTL(b), nm)); else if (ext === 'ply') rd('text', t => E.importMeshes(B.parsePLY(t), nm));
            else if (ext === 'glb') rd('buf', b => E.importGLTF(B.parseGLTF(b, false), nm)); else if (ext === 'gltf') rd('buf', b => E.importGLTF(B.parseGLTF(b, true), nm));
            else if (ext === 'json') rd('text', t => { E.load(JSON.parse(t)); E.hist = []; E.hi = -1; E.pushUndo('İçe aktar'); setTimeout(() => E.focus(E.all()), 200); }); else toast('Desteklenmeyen biçim: .' + ext);
        };
        const imageFromFile = (f, cb) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => cb(im, r.result); im.src = r.result; }; r.readAsDataURL(f); };
        const addImagePlane = (im, url) => { const asp = im.height / im.width, w = 3; const g = new T.PlaneGeometry(w, w * asp); g.rotateX(0); const s = B.toSoup(g); const m = E.makeMat({ type: 'basic', color: '#ffffff', double: true, name: 'Referans', tex: { map: { url } } }); const o = E.meshOf(E.uniqueName('Referans görsel'), s.p, s.u, m); o.position.set(0, w * asp / 2, 0); E.addToScene(o); E.pushUndo('Görsel referansı'); };
        const scatter = () => { const src = E.active; if (!src || src.userData.kind !== 'mesh') { toast('Önce çoğaltılacak mesh\'i seç'); return; } const n = 30, R = 6, out = []; for (let i = 0; i < n; i++) { const c = E.cloneObj(src); E.content.add(c); const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * R; c.position.set(Math.cos(a) * r, src.position.y, Math.sin(a) * r); c.rotation.y = Math.random() * 6.28; const s = .6 + Math.random() * .8; c.scale.multiplyScalar(s); out.push(c); } E.select(out); E.emit('tree'); E.pushUndo('Dağılım'); };
        const city = () => { const parts = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { if (Math.random() < .25) continue; const h = .4 + Math.pow(Math.random(), 2.2) * 5, w = .55 + Math.random() * .25; const g = new T.BoxGeometry(w, h, w); parts.push({ g, m: new T.Matrix4().makeTranslation(i * 1.2, h / 2, j * 1.2) }); } const m = E.meshOf(E.uniqueName('Şehir'), B.merge(parts), null, null, { smooth: 0 }); E.addToScene(m); E.pushUndo('Şehir'); };
        const reliefFromImage = (im) => { const g = B.relief(im, 4, 1, 96), s = B.toSoup(g); const o = E.meshOf(E.uniqueName('Kabartma'), s.p, s.u, null, { smooth: 60 }); E.addToScene(o); E.pushUndo('Kabartma'); };
        const textureFromImage = (im, url) => { const o = E.active; if (!o || o.userData.kind !== 'mesh') { toast('Önce bir mesh seç'); return; } const m = o.material, s = m.userData.s; s.tex = s.tex || {}; s.tex.map = { url }; E.refreshMat(m); E.pushUndo('Doku'); };
        const bgFromImage = (im, url) => { E.world.bgImage = url; toast('Arka plan görseli sahneye atandı'); };

        B.ctx = { root, E, q, ui, row, numI, slider, colorI, chk, sel, seg, btn, h4, hint, v3, popup, openAt, closePops, dialog, askText, askNum, toast, needMesh, objMode, addP, addMod, doBool, newScene, saveProject, openProjects, exportFile, pickFile, importFile, imageFromFile, addImagePlane, scatter, city, reliefFromImage, textureFromImage, prefs, savePrefs, DB, fmt, KIND_ICO, PRESETS_RES, vp, cvh, setName: n => currentName = n, getName: () => currentName };
        let schedP = 0; function schedProps() { if (schedP) return; schedP = requestAnimationFrame(() => { schedP = 0; B.ctx.refreshProps && B.ctx.refreshProps(); B.ctx.refreshTree && B.ctx.refreshTree(); }); } B.ctx.schedProps = schedProps; B.ctx.menus = () => ({});
        B.buildMenus && B.buildMenus(B.ctx); B.buildPanels && B.buildPanels(B.ctx); B.buildView && B.buildView(B.ctx); B.buildTimeline && B.buildTimeline(B.ctx); B.ctx.start && B.ctx.start();
                return {
            destroy() { try { B.ctx.cleanup && B.ctx.cleanup(); E.pause(); E.destroy(); } catch (e) { console.warn(e); } root.remove(); },
            root, E
        };
    };
})();
