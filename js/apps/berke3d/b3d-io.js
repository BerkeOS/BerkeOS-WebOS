(function () {
    'use strict';
    const B = window.B3D = window.B3D || {};
    B.download = function (name, data, mime) {
        const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    };
    B.worldMeshes = function (objs) {
        const T = THREE, out = [], v = new T.Vector3(), nm = new T.Matrix3();
        objs.forEach(o => o.traverse(m => {
            if (!m.isMesh || m.userData.helper || m.userData.overlay || !m.geometry.attributes.position) return;
            m.updateWorldMatrix(true, false); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
            const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, n = pa.count;
            const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), u = new Float32Array(n * 2); nm.getNormalMatrix(m.matrixWorld);
            for (let i = 0; i < n; i++) {
                v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); p.set([v.x, v.y, v.z], i * 3);
                if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nn.set([v.x, v.y, v.z], i * 3); }
                if (ua) u.set([ua.getX(i), ua.getY(i)], i * 2);
            }
            out.push({ name: m.name || 'Mesh', mesh: m, p, n: nn, u });
        }));
        return out;
    };
    B.toOBJ = function (objs, name) {
        let s = '# BerkeOS 3D Stüdyo\nmtllib ' + name + '.mtl\n', mtl = '', off = 1, uo = 1; const seen = new Set();
        B.worldMeshes(objs).forEach(m => {
            const mat = m.mesh.material, mn = (mat.name || 'mat').replace(/\s+/g, '_') + '_' + mat.id;
            if (!seen.has(mn)) { seen.add(mn); const c = mat.color || { r: .8, g: .8, b: .8 }; mtl += 'newmtl ' + mn + '\nKd ' + c.r.toFixed(4) + ' ' + c.g.toFixed(4) + ' ' + c.b.toFixed(4) + '\nNs ' + ((1 - (mat.roughness == null ? .5 : mat.roughness)) * 200).toFixed(1) + '\nd ' + (mat.opacity == null ? 1 : mat.opacity) + '\n\n'; }
            s += 'o ' + m.name.replace(/\s+/g, '_') + '\nusemtl ' + mn + '\n';
            const n = m.p.length / 3;
            for (let i = 0; i < n; i++) s += 'v ' + m.p[i * 3].toFixed(5) + ' ' + m.p[i * 3 + 1].toFixed(5) + ' ' + m.p[i * 3 + 2].toFixed(5) + '\n';
            for (let i = 0; i < n; i++) s += 'vt ' + m.u[i * 2].toFixed(5) + ' ' + m.u[i * 2 + 1].toFixed(5) + '\n';
            for (let i = 0; i < n; i++) s += 'vn ' + m.n[i * 3].toFixed(4) + ' ' + m.n[i * 3 + 1].toFixed(4) + ' ' + m.n[i * 3 + 2].toFixed(4) + '\n';
            for (let i = 0; i < n; i += 3) { const a = off + i, b = a + 1, c = a + 2; s += 'f ' + a + '/' + a + '/' + a + ' ' + b + '/' + b + '/' + b + ' ' + c + '/' + c + '/' + c + '\n'; }
            off += n;
        });
        return { obj: s, mtl };
    };
    B.toSTL = function (objs) {
        const ms = B.worldMeshes(objs); let nt = 0; ms.forEach(m => nt += m.p.length / 9);
        const buf = new ArrayBuffer(84 + nt * 50), dv = new DataView(buf); dv.setUint32(80, nt, true); let o = 84;
        ms.forEach(m => { for (let t = 0; t < m.p.length / 9; t++) { const i = t * 9, ax = m.p[i + 3] - m.p[i], ay = m.p[i + 4] - m.p[i + 1], az = m.p[i + 5] - m.p[i + 2], bx = m.p[i + 6] - m.p[i], by = m.p[i + 7] - m.p[i + 1], bz = m.p[i + 8] - m.p[i + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; [nx / l, ny / l, nz / l].forEach((v, k) => dv.setFloat32(o + k * 4, v, true)); for (let k = 0; k < 9; k++) dv.setFloat32(o + 12 + k * 4, m.p[i + k], true); o += 50; } });
        return buf;
    };
    B.toPLY = function (objs) {
        const ms = B.worldMeshes(objs); let nv = 0; ms.forEach(m => nv += m.p.length / 3);
        let s = 'ply\nformat ascii 1.0\nelement vertex ' + nv + '\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nelement face ' + nv / 3 + '\nproperty list uchar int vertex_indices\nend_header\n', f = '', off = 0;
        ms.forEach(m => { const n = m.p.length / 3; for (let i = 0; i < n; i++) s += m.p[i * 3] + ' ' + m.p[i * 3 + 1] + ' ' + m.p[i * 3 + 2] + ' ' + m.n[i * 3] + ' ' + m.n[i * 3 + 1] + ' ' + m.n[i * 3 + 2] + '\n'; for (let i = 0; i < n; i += 3) f += '3 ' + (off + i) + ' ' + (off + i + 1) + ' ' + (off + i + 2) + '\n'; off += n; });
        return s + f;
    };
    B.toGLTF = function (objs, glb) {
        const chunks = [], J = { asset: { version: '2.0', generator: 'BerkeOS 3D Stüdyo' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], images: [], textures: [] };
        let blen = 0; const matIdx = new Map();
        const addView = (ta, target) => { const bytes = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - bytes.length % 4) % 4; const arr = new Uint8Array(bytes.length + pad); arr.set(bytes); chunks.push(arr); J.bufferViews.push({ buffer: 0, byteOffset: blen, byteLength: bytes.length, target }); blen += arr.length; return J.bufferViews.length - 1; };
        const addAcc = (ta, type, ct, target, minmax) => { const a = { bufferView: addView(ta, target), componentType: ct, count: ta.length / ({ VEC3: 3, VEC2: 2 }[type]), type }; if (minmax) { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < ta.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], ta[i + k]); mx[k] = Math.max(mx[k], ta[i + k]); } a.min = mn; a.max = mx; } J.accessors.push(a); return J.accessors.length - 1; };
        const tex = t => { if (!t || !t.image) return undefined; let uri; try { const c = document.createElement('canvas'); c.width = t.image.width || 256; c.height = t.image.height || 256; c.getContext('2d').drawImage(t.image, 0, 0); uri = c.toDataURL('image/png'); } catch (e) { return undefined; } J.images.push({ uri }); J.textures.push({ source: J.images.length - 1 }); return { index: J.textures.length - 1 }; };
        const mat = m => { if (matIdx.has(m)) return matIdx.get(m); const c = m.color || { r: 1, g: 1, b: 1 }, e = m.emissive || { r: 0, g: 0, b: 0 }; const g = { name: m.name || 'Material', pbrMetallicRoughness: { baseColorFactor: [c.r, c.g, c.b, m.opacity == null ? 1 : m.opacity], metallicFactor: m.metalness || 0, roughnessFactor: m.roughness == null ? .6 : m.roughness }, emissiveFactor: [e.r * (m.emissiveIntensity || 1), e.g * (m.emissiveIntensity || 1), e.b * (m.emissiveIntensity || 1)], doubleSided: m.side === THREE.DoubleSide }; if (m.transparent && m.opacity < 1) g.alphaMode = 'BLEND'; const bt = tex(m.map); if (bt) g.pbrMetallicRoughness.baseColorTexture = bt; J.materials.push(g); matIdx.set(m, J.materials.length - 1); return J.materials.length - 1; };
        const walk = (o, parent) => {
            if (o.userData.helper || o.userData.overlay) return -1;
            const nd = { name: o.name || 'Node', translation: o.position.toArray(), rotation: o.quaternion.toArray(), scale: o.scale.toArray() };
            if (o.isMesh && o.geometry.attributes.position) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, at = { POSITION: addAcc(Float32Array.from(g.attributes.position.array), 'VEC3', 5126, 34962, true) }; if (g.attributes.normal) at.NORMAL = addAcc(Float32Array.from(g.attributes.normal.array), 'VEC3', 5126, 34962); if (g.attributes.uv) at.TEXCOORD_0 = addAcc(Float32Array.from(g.attributes.uv.array), 'VEC2', 5126, 34962); J.meshes.push({ name: nd.name, primitives: [{ attributes: at, material: mat(o.material), mode: 4 }] }); nd.mesh = J.meshes.length - 1; }
            const idx = J.nodes.push(nd) - 1; const ch = []; o.children.forEach(c => { const i = walk(c); if (i >= 0) ch.push(i); }); if (ch.length) nd.children = ch; return idx;
        };
        objs.forEach(o => { const i = walk(o); if (i >= 0) J.scenes[0].nodes.push(i); });
        if (!J.images.length) { delete J.images; delete J.textures; } if (!J.materials.length) delete J.materials; if (!J.meshes.length) delete J.meshes;
        const bin = new Uint8Array(blen); let o = 0; chunks.forEach(c => { bin.set(c, o); o += c.length; });
        if (!glb) { let s = ''; for (let i = 0; i < bin.length; i += 8192) s += String.fromCharCode.apply(null, bin.subarray(i, i + 8192)); J.buffers.push({ byteLength: blen, uri: 'data:application/octet-stream;base64,' + btoa(s) }); return JSON.stringify(J); }
        J.buffers.push({ byteLength: blen });
        let js = new TextEncoder().encode(JSON.stringify(J)); const jp = (4 - js.length % 4) % 4; const jj = new Uint8Array(js.length + jp).fill(32); jj.set(js);
        const total = 12 + 8 + jj.length + 8 + bin.length, out = new ArrayBuffer(total), dv = new DataView(out);
        dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true); dv.setUint32(12, jj.length, true); dv.setUint32(16, 0x4E4F534A, true); new Uint8Array(out, 20, jj.length).set(jj);
        const bo = 20 + jj.length; dv.setUint32(bo, bin.length, true); dv.setUint32(bo + 4, 0x004E4942, true); new Uint8Array(out, bo + 8, bin.length).set(bin); return out;
    };

    B.parseOBJ = function (txt) {
        const v = [], vt = [], res = [], groups = {}; let cur = null, name = 'OBJ';
        const get = n => groups[n] || (groups[n] = { name: n, p: [], u: [], hasU: false });
        cur = get(name);
        txt.split(/\r?\n/).forEach(l => {
            const a = l.trim().split(/\s+/);
            if (a[0] === 'v') v.push([+a[1], +a[2], +a[3]]); else if (a[0] === 'vt') vt.push([+a[1], +a[2]]);
            else if (a[0] === 'o' || a[0] === 'g') { name = a.slice(1).join(' ') || name; cur = get(name); }
            else if (a[0] === 'f') {
                const idx = a.slice(1).map(s => { const q = s.split('/'); const vi = +q[0], ti = q[1] ? +q[1] : 0; return [vi < 0 ? v.length + vi : vi - 1, ti ? (ti < 0 ? vt.length + ti : ti - 1) : -1]; });
                for (let i = 2; i < idx.length; i++) for (const k of [0, i - 1, i]) { const q = idx[k]; cur.p.push(...v[q[0]]); if (q[1] >= 0 && vt[q[1]]) { cur.u.push(...vt[q[1]]); cur.hasU = true; } else cur.u.push(0, 0); }
            }
        });
        for (const k in groups) if (groups[k].p.length) res.push({ name: groups[k].name, p: Float32Array.from(groups[k].p), u: groups[k].hasU ? Float32Array.from(groups[k].u) : null });
        return res;
    };
    B.parseSTL = function (buf) {
        const dv = new DataView(buf), nt = dv.getUint32(80, true);
        if (84 + nt * 50 === buf.byteLength) { const p = new Float32Array(nt * 9); for (let t = 0; t < nt; t++) for (let k = 0; k < 9; k++) p[t * 9 + k] = dv.getFloat32(84 + t * 50 + 12 + k * 4, true); return [{ name: 'STL', p, u: null }]; }
        const txt = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, a = []; let m; while ((m = re.exec(txt))) a.push(+m[1], +m[2], +m[3]);
        return [{ name: 'STL', p: Float32Array.from(a), u: null }];
    };
    B.parsePLY = function (txt) {
        const lines = txt.split(/\r?\n/); let i = 0, nv = 0, nf = 0; for (; i < lines.length; i++) { const l = lines[i]; if (l.startsWith('element vertex')) nv = +l.split(' ')[2]; if (l.startsWith('element face')) nf = +l.split(' ')[2]; if (l.trim() === 'end_header') { i++; break; } }
        const v = []; for (let k = 0; k < nv; k++) { const a = lines[i++].trim().split(/\s+/).map(Number); v.push(a); } const p = [];
        for (let k = 0; k < nf; k++) { const a = lines[i++].trim().split(/\s+/).map(Number), n = a[0]; for (let j = 2; j < n; j++) for (const q of [1, j, j + 1]) p.push(v[a[q]][0], v[a[q]][1], v[a[q]][2]); }
        return [{ name: 'PLY', p: Float32Array.from(p), u: null }];
    };
    B.parseGLTF = function (buf, isText) {
        let json, bin;
        if (isText) json = JSON.parse(new TextDecoder().decode(buf));
        else { const dv = new DataView(buf); let o = 12; while (o < buf.byteLength) { const len = dv.getUint32(o, true), ty = dv.getUint32(o + 4, true); if (ty === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, len))); else if (ty === 0x004E4942) bin = buf.slice(o + 8, o + 8 + len); o += 8 + len; } }
        const bufs = (json.buffers || []).map((b, i) => { if (b.uri && b.uri.startsWith('data:')) { const s = atob(b.uri.split(',')[1]), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u.buffer; } return bin; });
        const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
        const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = NC[a.type], C = CT[a.componentType], src = bufs[bv.buffer], off = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride ? bv.byteStride / C.BYTES_PER_ELEMENT : n; const out = new Float32Array(a.count * n); const arr = new C(src, off - (off % C.BYTES_PER_ELEMENT) === off ? off : off, Math.max(0, Math.floor((src.byteLength - off) / C.BYTES_PER_ELEMENT))); for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = arr[k * stride + c]; return { d: out, n }; };
        const mats = (json.materials || []).map(m => { const pb = m.pbrMetallicRoughness || {}, c = pb.baseColorFactor || [1, 1, 1, 1], mm = new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0], c[1], c[2]), metalness: pb.metallicFactor == null ? 1 : pb.metallicFactor, roughness: pb.roughnessFactor == null ? 1 : pb.roughnessFactor, name: m.name || 'Material' }); if (m.emissiveFactor) mm.emissive = new THREE.Color(...m.emissiveFactor); if (c[3] < 1 || m.alphaMode === 'BLEND') { mm.transparent = true; mm.opacity = c[3]; } if (m.doubleSided) mm.side = THREE.DoubleSide; return mm; });
        const meshes = (json.meshes || []).map(me => me.primitives.filter(pr => (pr.mode == null || pr.mode === 4) && pr.attributes.POSITION != null).map(pr => {
            let P = acc(pr.attributes.POSITION).d, N = pr.attributes.NORMAL != null ? acc(pr.attributes.NORMAL).d : null, U = pr.attributes.TEXCOORD_0 != null ? acc(pr.attributes.TEXCOORD_0).d : null;
            let ix = pr.indices != null ? acc(pr.indices).d : null; const n = ix ? ix.length : P.length / 3, p = new Float32Array(n * 3), u = U ? new Float32Array(n * 2) : null;
            for (let i = 0; i < n; i++) { const k = ix ? ix[i] : i; p.set(P.subarray(k * 3, k * 3 + 3), i * 3); if (u) u.set(U.subarray(k * 2, k * 2 + 2), i * 2); }
            return { p, u, mat: pr.material != null ? mats[pr.material] : null, name: me.name };
        }));
        return { json, meshes, mats };
    };
    B.sniff = function (name) { const e = (name.split('.').pop() || '').toLowerCase(); return e; };
})();
