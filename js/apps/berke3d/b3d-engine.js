(function () {
    'use strict';
    const B = window.B3D = window.B3D || {};
    const T = THREE, V3 = T.Vector3, DEG = Math.PI / 180;
    const C_X = 0xff4d6d, C_Y = 0x7bd88f, C_Z = 0x4d9cff;

    B.WORLDS = {
        studio: { n: 'Stüdyo', top: '#3a3f55', hor: '#9aa1b8', gnd: '#262a38', soft: 1 },
        day: { n: 'Gün', top: '#4a90e2', hor: '#d6ecff', gnd: '#8a8f86', soft: 0 },
        sunset: { n: 'Gün batımı', top: '#2b2f6b', hor: '#ff9a5a', gnd: '#2a1f2a', soft: 0 },
        night: { n: 'Gece', top: '#04060f', hor: '#1b2450', gnd: '#05060a', soft: 0 },
        neutral: { n: 'Nötr gri', top: '#6b6b6b', hor: '#8a8a8a', gnd: '#555555', soft: 0 },
        neon: { n: 'Neon', top: '#10002b', hor: '#c1128a', gnd: '#08001a', soft: 0 },
        space: { n: 'Uzay', top: '#000004', hor: '#0a0a24', gnd: '#000004', soft: 0 },
        mint: { n: 'Nane', top: '#d8fff0', hor: '#ffffff', gnd: '#b9e6d4', soft: 1 }
    };
    B.MATS = {
        'Varsayılan': { color: '#c9ccd6', metalness: 0, roughness: .55 },
        'Altın': { color: '#ffc94a', metalness: 1, roughness: .22 }, 'Gümüş': { color: '#dfe3ea', metalness: 1, roughness: .18 }, 'Bakır': { color: '#e0805a', metalness: 1, roughness: .3 },
        'Krom': { color: '#ffffff', metalness: 1, roughness: .02 }, 'Plastik': { color: '#ff4466', metalness: 0, roughness: .35, clearcoat: .6 },
        'Kauçuk': { color: '#2b2b30', metalness: 0, roughness: .95 }, 'Cam': { type: 'physical', color: '#ffffff', metalness: 0, roughness: .02, transmission: 1, ior: 1.5, opacity: 1 },
        'Buz': { type: 'physical', color: '#bfe8ff', metalness: 0, roughness: .12, transmission: .9, ior: 1.31 }, 'Neon': { color: '#111111', emissive: '#00f0ff', emissiveIntensity: 2.5, roughness: .5 },
        'Lav': { color: '#220800', emissive: '#ff4a00', emissiveIntensity: 1.8, roughness: .8, tex: { emissiveMap: { gen: 'clouds', c1: '#000000', c2: '#ffffff' } } }, 'Toon': { type: 'toon', color: '#ff9a3c' },
        'Hologram': { color: '#38e8ff', emissive: '#38e8ff', emissiveIntensity: .8, opacity: .45, wire: true, roughness: .2 }, 'Ten': { color: '#e8b49c', roughness: .5, clearcoat: .15 },
        'Mermer': { color: '#ffffff', roughness: .15, clearcoat: .5, tex: { map: { gen: 'marble', c1: '#f3f3f3', c2: '#7a8190' } } }, 'Ahşap': { color: '#ffffff', roughness: .65, tex: { map: { gen: 'wood', c1: '#8a5a2b', c2: '#4b2d12' } } },
        'Tuğla': { color: '#ffffff', roughness: .9, tex: { map: { gen: 'bricks', c1: '#a8452e', c2: '#d9d2c3' }, bumpMap: { gen: 'bricks', c1: '#ffffff', c2: '#000000' } } },
        'Karbon': { color: '#ffffff', roughness: .3, metalness: .2, clearcoat: 1, tex: { map: { gen: 'carbon', c1: '#101114', c2: '#2a2c33' } } },
        'Dama': { color: '#ffffff', roughness: .6, tex: { map: { gen: 'checker', c1: '#f0f0f0', c2: '#1d1d22' } } }, 'Mat beyaz': { color: '#f4f4f4', roughness: 1 }, 'Işıksız (Unlit)': { type: 'basic', color: '#ffffff' }
    };
    B.PATTERNS = { checker: 'Dama', grid: 'Izgara', stripes: 'Çizgi', dots: 'Nokta', noise: 'Gürültü', clouds: 'Bulut', marble: 'Mermer', wood: 'Ahşap', bricks: 'Tuğla', hex: 'Altıgen', voronoi: 'Voronoi', carbon: 'Karbon', gradient: 'Gradyan', wave: 'Dalga' };

    function hex2rgb(h) { const c = new T.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; }
    B.patternCanvas = function (gen, c1, c2, S) {
        S = S || 256; const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); const A = hex2rgb(c1 || '#ffffff'), Bc = hex2rgb(c2 || '#000000');
        const mix = (t) => [A[0] + (Bc[0] - A[0]) * t, A[1] + (Bc[1] - A[1]) * t, A[2] + (Bc[2] - A[2]) * t];
        const px = (fn) => { const im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const t = Math.min(1, Math.max(0, fn(i / S, j / S))), m = mix(t), o = (j * S + i) * 4; im.data[o] = m[0]; im.data[o + 1] = m[1]; im.data[o + 2] = m[2]; im.data[o + 3] = 255; } x.putImageData(im, 0, 0); };
        const col = (a) => 'rgb(' + a.map(Math.round).join(',') + ')';
        switch (gen) {
            case 'checker': px((u, v) => ((Math.floor(u * 8) + Math.floor(v * 8)) & 1)); break;
            case 'grid': px((u, v) => { const f = (a) => Math.abs((a * 8) % 1 - .5) > .46 ? 1 : 0; return Math.max(f(u), f(v)); }); break;
            case 'stripes': px((u) => (Math.floor(u * 10) & 1)); break;
            case 'dots': px((u, v) => Math.hypot((u * 8) % 1 - .5, (v * 8) % 1 - .5) < .3 ? 1 : 0); break;
            case 'noise': px((u, v) => B.noise(u * 64, v * 64, 0, 3)); break;
            case 'clouds': px((u, v) => B.fbm(u * 6, v * 6, 0, 5, 5) * 1.5 - .15); break;
            case 'marble': px((u, v) => .5 + .5 * Math.sin((u * 6 + B.fbm(u * 5, v * 5, 0, 2, 5) * 8) * Math.PI)); break;
            case 'wood': px((u, v) => { const d = Math.hypot(u - .5 + B.noise(u * 4, v * 4, 0, 7) * .1, (v - .5) * .12); return .5 + .5 * Math.sin(d * 90 + B.noise(u * 10, v * 40, 1, 2) * 4); }); break;
            case 'bricks': px((u, v) => { const r = Math.floor(v * 8), uu = (u * 4 + (r & 1) * .5) % 1, vv = (v * 8) % 1; return (uu < .06 || vv < .1) ? 1 : 0; }); break;
            case 'hex': px((u, v) => { const s = 6, a = u * s, b = v * s * 1.1547, r = Math.floor(b), o = (r & 1) ? .5 : 0, d = Math.hypot((a + o) % 1 - .5, (b % 1 - .5) * .87); return d > .42 ? 1 : 0; }); break;
            case 'voronoi': px((u, v) => { const s = 7, a = u * s, b = v * s, ia = Math.floor(a), ib = Math.floor(b); let d = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const h1 = Math.abs(Math.sin((((ia + i) % s + s) % s) * 127.1 + (((ib + j) % s + s) % s) * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin((((ia + i) % s + s) % s) * 269.5 + (((ib + j) % s + s) % s) * 183.3) * 43758.5) % 1; d = Math.min(d, Math.hypot(a - (ia + i + h1), b - (ib + j + h2))); } return d; }); break;
            case 'carbon': px((u, v) => { const a = Math.floor(u * 16), b = Math.floor(v * 16), f = ((a + b) & 1) ? (u * 16 % 1) : (v * 16 % 1); return .3 + .7 * f; }); break;
            case 'gradient': px((u, v) => v); break;
            case 'wave': px((u, v) => .5 + .5 * Math.sin((u * 8 + Math.sin(v * 12) * .6) * Math.PI * 2)); break;
            default: x.fillStyle = col(A); x.fillRect(0, 0, S, S);
        }
        return cv;
    };

    B.Engine = function (host, opt) {
        opt = opt || {};
        const E = { host, mode: 'object', tool: 'select', gizmo: 'move', selected: [], active: null, shading: 'material', frame: 1, fps: 30, fStart: 1, fEnd: 120, playing: false, loop: true, autoKey: false, snap: false, snapStep: .25, snapRot: 15, orient: 'global', pivot: 'median', prop: { on: false, r: 1 }, symX: false, lastEdit: 0, rulers: [], cursor: new V3(), clip: null, selMode: 'vertex' };
        const L = {}; E.on = (e, f) => (L[e] = L[e] || []).push(f); E.emit = (e, d) => (L[e] || []).forEach(f => { try { f(d); } catch (x) { console.error('B3D', e, x); } });
        let idc = 0, matc = 0; E.nextId = () => ++idc; E.setIdBase = n => { idc = Math.max(idc, n); };
        E.mats = new Map();
        E.ov = { grid: true, axes: true, helpers: true, outline: true, stats: true, wire: false, xray: false, bbox: false, names: false, floor: false, cursor: true, normals: false };
        E.world = { preset: 'studio', bg: 'sky', color: '#20232e', top: '#3a3f55', hor: '#9aa1b8', gnd: '#262a38', envInt: 1, exposure: 1, tone: 'aces', fog: false, fogColor: '#9aa1b8', fogDen: .02, shadowFloor: false, rot: 0 };
        E.render = { w: 1920, h: 1080, ss: 1, fmt: 'png', transparent: false, bloom: 0, vig: 0, grain: 0, bright: 1, contrast: 1, sat: 1, hue: 0, pixel: 0, shadows: true };

        const cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:0';
        const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
        renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.outputEncoding = T.sRGBEncoding; E.renderer = renderer; E.canvas = cv;
        host.appendChild(cv);
        const scene = new T.Scene(); E.scene = scene; const content = new T.Group(); content.name = 'content'; scene.add(content); E.content = content;
        const helpers = new T.Group(); scene.add(helpers); E.helpers = helpers;
        const ovScene = new T.Scene(); E.ovScene = ovScene;
        const vpLights = new T.Group(); scene.add(vpLights);
        const hemi = new T.HemisphereLight(0xffffff, 0x4a4f66, .85), head = new T.DirectionalLight(0xffffff, .9); vpLights.add(hemi, head); vpLights.add(head.target);
        const persp = new T.PerspectiveCamera(50, 1, .05, 3000), ortho = new T.OrthographicCamera(-5, 5, 5, -5, -2000, 3000); E.persp = persp; E.ortho = ortho;
        const view = E.view = { target: new V3(0, .5, 0), dist: 7, yaw: -.6, pitch: .45, ortho: false, fov: 50 }; let vcam = persp;
        E.vcam = () => vcam;
        const ray = new T.Raycaster(); ray.params.Line = { threshold: .05 }; ray.params.Points = { threshold: 8 };
        const tmpV = new V3(), tmpV2 = new V3(), tmpQ = new T.Quaternion(), tmpM = new T.Matrix4();

        const gridMat = new T.ShaderMaterial({
            transparent: true, depthWrite: false, side: T.DoubleSide, extensions: { derivatives: true },
            uniforms: { uStep: { value: 1 }, uFade: { value: 60 }, uCol: { value: new T.Color(0x8890b0) } },
            vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
            fragmentShader: 'varying vec3 vP; uniform float uStep,uFade; uniform vec3 uCol;\nfloat gl(vec2 c){ vec2 g = abs(fract(c-0.5)-0.5)/fwidth(c); return 1.0-min(min(g.x,g.y),1.0);} \nvoid main(){ vec2 c = vP.xz/uStep; float a = gl(c)*0.28 + gl(c/10.0)*0.38; vec2 fw = fwidth(vP.xz); float ax = 1.0-min(abs(vP.z)/max(fw.y,1e-5)*0.6,1.0), az = 1.0-min(abs(vP.x)/max(fw.x,1e-5)*0.6,1.0); float d = length(vP.xz-cameraPosition.xz); float f = 1.0-smoothstep(uFade*0.25,uFade,d); vec3 col = uCol; float al = a; if(ax>0.0){col = mix(col,vec3(1.0,0.3,0.42),ax); al=max(al,ax*0.9);} if(az>0.0){col = mix(col,vec3(0.3,0.61,1.0),az); al=max(al,az*0.9);} gl_FragColor = vec4(col, al*f); if(gl_FragColor.a<0.01) discard; }'
        });
        const gridMesh = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), gridMat); gridMesh.renderOrder = -1; gridMesh.userData.helper = true; helpers.add(gridMesh); E.gridMat = gridMat;
        const floorShadow = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .35 })); floorShadow.receiveShadow = true; floorShadow.visible = false; floorShadow.userData.helper = true; helpers.add(floorShadow);
        const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: new T.Color() }, h: { value: new T.Color() }, g: { value: new T.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }', fragmentShader: 'varying vec3 d; uniform vec3 t,h,g; void main(){ float y = d.y; vec3 c = y>0.0 ? mix(h,t,pow(y,0.6)) : mix(h,g,pow(-y,0.5)); gl_FragColor = vec4(c,1.0); }' });
        const sky = new T.Mesh(new T.SphereGeometry(1500, 24, 16), skyMat); sky.renderOrder = -10; sky.userData.helper = true; sky.frustumCulled = false; scene.add(sky);
        const cursorObj = new T.Group(); { const m = new T.LineBasicMaterial({ color: 0xff3b3b, depthTest: false, transparent: true }), r = new T.LineLoop(new T.RingGeometry(.16, .17, 32).rotateX(Math.PI / 2), m); const g = new T.BufferGeometry().setFromPoints([new V3(-.3, 0, 0), new V3(-.1, 0, 0), new V3(.1, 0, 0), new V3(.3, 0, 0), new V3(0, -.3, 0), new V3(0, -.1, 0), new V3(0, .1, 0), new V3(0, .3, 0), new V3(0, 0, -.3), new V3(0, 0, -.1), new V3(0, 0, .1), new V3(0, 0, .3)]); cursorObj.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })), r); cursorObj.renderOrder = 999; cursorObj.traverse(o => o.renderOrder = 999); }
        ovScene.add(cursorObj);

        const texCache = new Map();
        function getTex(sp) {
            if (!sp) return null; const key = sp.url ? 'u' + sp.url.length + sp.url.slice(-40) : [sp.gen, sp.c1, sp.c2].join('|'); let t = texCache.get(key);
            if (t) return t;
            if (sp.url) { const img = new Image(); img.src = sp.url; t = new T.Texture(img); img.onload = () => { t.needsUpdate = true; }; }
            else t = new T.CanvasTexture(B.patternCanvas(sp.gen, sp.c1, sp.c2, 256));
            t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; texCache.set(key, t); return t;
        }
        const TYPES = { standard: T.MeshStandardMaterial, physical: T.MeshPhysicalMaterial, toon: T.MeshToonMaterial, phong: T.MeshPhongMaterial, lambert: T.MeshLambertMaterial, basic: T.MeshBasicMaterial };
        E.matTypes = { standard: 'PBR Standart', physical: 'PBR Fiziksel (cam/vernik)', toon: 'Toon (çizgi film)', phong: 'Phong', lambert: 'Lambert', basic: 'Işıksız (Unlit)' };
        E.defSpec = () => ({ type: 'standard', color: '#c9ccd6', emissive: '#000000', emissiveIntensity: 1, metalness: 0, roughness: .55, opacity: 1, double: false, flat: false, wire: false, clearcoat: 0, clearcoatRoughness: .1, transmission: 0, ior: 1.5, bump: .5, envMapIntensity: 1, rep: [1, 1], rot: 0, off: [0, 0], tex: {}, name: 'Malzeme' });
        function applySpec(m) {
            const s = m.userData.s; if (!s) return;
            const set = (k, v) => { if (k in m) m[k] = v; };
            m.color.set(s.color); if (m.emissive) m.emissive.set(s.emissive); set('emissiveIntensity', s.emissiveIntensity); set('metalness', s.metalness); set('roughness', s.roughness);
            set('clearcoat', s.clearcoat); set('clearcoatRoughness', s.clearcoatRoughness); set('transmission', s.transmission); set('ior', s.ior); set('envMapIntensity', s.envMapIntensity);
            m.opacity = s.opacity; m.transparent = s.opacity < .999 || s.transmission > 0 && false; m.side = s.double ? T.DoubleSide : T.FrontSide; m.flatShading = !!s.flat; m.name = s.name;
            m.userData.userWire = !!s.wire; if (m.isMeshPhysicalMaterial && s.transmission > 0) m.transparent = false;
            const tx = s.tex || {}; const slot = (k, key) => { if (!(k in m)) return; const t = tx[k] ? getTex(tx[k]) : null; if (m[k] !== t) { m[k] = t; m.needsUpdate = true; } if (t) { t.repeat.set(s.rep[0], s.rep[1]); t.offset.set(s.off[0], s.off[1]); t.rotation = s.rot * DEG; if (k === 'map' || k === 'emissiveMap') t.encoding = T.sRGBEncoding; } };
            ['map', 'bumpMap', 'roughnessMap', 'emissiveMap', 'metalnessMap'].forEach(k => slot(k)); if ('bumpScale' in m) m.bumpScale = s.bump * 2; if (m.roughnessMap && 'roughness' in m) m.roughness = Math.max(.01, s.roughness);
            E.effMat(m); m.needsUpdate = true;
        }
        E.effMat = m => { m.wireframe = !!m.userData.userWire || E.shading === 'wire'; };
        E.makeMat = function (spec, id) {
            const s = Object.assign(E.defSpec(), spec || {}); s.tex = JSON.parse(JSON.stringify(s.tex || {})); const M = TYPES[s.type] || T.MeshStandardMaterial; const m = new M();
            if (s.type === 'toon') { const gv = new Uint8Array([60, 130, 200, 255]), gt = new T.DataTexture(gv, gv.length, 1, T.LuminanceFormat); gt.minFilter = gt.magFilter = T.NearestFilter; gt.needsUpdate = true; m.gradientMap = gt; }
            m.userData.s = s; m.userData.id = id || ++matc; matc = Math.max(matc, m.userData.id); E.mats.set(m.userData.id, m); applySpec(m); return m;
        };
        E.refreshMat = m => { applySpec(m); E.emit('mat', m); };
        E.setMatType = function (m, type) {
            const s = m.userData.s; s.type = type; const n = E.makeMat(s, null); const id = m.userData.id; E.mats.delete(n.userData.id); n.userData.id = id; E.mats.set(id, n);
            content.traverse(o => { if (o.isMesh && o.material === m) o.material = n; }); m.dispose(); E.emit('mat', n); return n;
        };
        E.matUsers = m => { let c = 0; content.traverse(o => { if (o.isMesh && o.material === m) c++; }); return c; };
        E.defaultMat = () => { for (const m of E.mats.values()) if (m.userData.s.name === 'Varsayılan') return m; return E.makeMat(Object.assign({}, B.MATS['Varsayılan'], { name: 'Varsayılan' })); };
        E.newMatFrom = (name, extra) => { const base = B.MATS[name] || {}; const sp = JSON.parse(JSON.stringify(base)); sp.name = name; return E.makeMat(Object.assign(sp, extra || {})); };

        let pmrem = new T.PMREMGenerator(renderer), envRT = null;
        function testEnv() { try { const rt = new T.WebGLRenderTarget(8, 8), sc = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 10); cam.position.z = 3; sc.add(new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .3, envMap: envRT.texture }))); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sc, cam); const px = new Uint8Array(8 * 8 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 8, 8, px); renderer.setRenderTarget(null); rt.dispose(); let m = 0; for (let i = 0; i < px.length; i += 4) m = Math.max(m, px[i], px[i + 1], px[i + 2]); return m > 8; } catch (e) { renderer.setRenderTarget(null); return false; } }
        const wHemi = new T.HemisphereLight(0xffffff, 0x333344, .9); wHemi.visible = false; scene.add(wHemi);
        E.rebuildEnv = function () {
            const w = E.world, es = new T.Scene(), mat = new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: new T.Color(w.top) }, h: { value: new T.Color(w.hor) }, g: { value: new T.Color(w.gnd) } }, vertexShader: skyMat.vertexShader, fragmentShader: skyMat.fragmentShader });
            es.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), mat));
            if (B.WORLDS[w.preset] && B.WORLDS[w.preset].soft || w.softboxes) { const bm = new T.MeshBasicMaterial({ color: 0xffffff }); [[0, 25, 10, 20, 20], [-30, 8, 5, 8, 22], [32, 12, -8, 10, 24]].forEach((s, i) => { const p = new T.Mesh(new T.PlaneGeometry(s[3], s[4]), bm.clone()); p.material.color.setScalar(i === 0 ? 4 : 2.5); p.position.set(s[0], s[1], s[2]); p.lookAt(0, 0, 0); es.add(p); }); }
            if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, .02); es.traverse(o => { if (o.geometry) o.geometry.dispose(); }); E.envOK = testEnv(); E.applyWorld(); E.setShading(E.shading);
        };
        E.applyWorld = function () {
            const w = E.world; skyMat.uniforms.t.value.set(w.top); skyMat.uniforms.h.value.set(w.hor); skyMat.uniforms.g.value.set(w.gnd);
            sky.visible = w.bg === 'sky'; if (w.bg === 'color') scene.background = new T.Color(w.color); else scene.background = null;
            const tm = { aces: T.ACESFilmicToneMapping, filmic: T.CineonToneMapping, reinhard: T.ReinhardToneMapping, linear: T.LinearToneMapping, none: T.NoToneMapping }; renderer.toneMapping = tm[w.tone] || T.NoToneMapping; renderer.toneMappingExposure = w.exposure;
            scene.fog = w.fog ? new T.FogExp2(new T.Color(w.fogColor), w.fogDen) : null; floorShadow.visible = !!w.shadowFloor;
            const useEnv = (E.shading === 'material' || E.shading === 'render') && E.envOK !== false; scene.environment = useEnv && envRT ? envRT.texture : null; E.envOn = useEnv; wHemi.color.set(w.top).lerp(new T.Color(w.hor), .5); wHemi.groundColor.set(w.gnd); wHemi.intensity = .95 * w.envInt; wHemi.visible = E.shading === 'render' && E.envOK === false;
            content.traverse(o => { if (o.isMesh && o.material) { o.material.envMapIntensity = (o.material.userData.s ? o.material.userData.s.envMapIntensity : 1) * w.envInt; } });
            E.effAll();
        };
        E.effAll = () => { E.mats.forEach(m => { E.effMat(m); if (E.ov.xray) { m.transparent = true; m.opacity = Math.min(m.userData.s.opacity, .4); m.depthWrite = false; } else { m.transparent = m.userData.s.opacity < .999; m.opacity = m.userData.s.opacity; m.depthWrite = true; } m.needsUpdate = true; }); };
        E.setShading = function (s) {
            E.shading = s; const solid = s === 'solid' || s === 'wire', rend = s === 'render';
            vpLights.visible = !rend; hemi.intensity = solid ? .85 : (E.envOK === false ? .9 : .32); head.visible = solid || E.envOK === false; head.intensity = solid ? .9 : .55; content.traverse(o => { if (o.isLight) o.visible = rend && !o.userData.off && !o.userData.hid; });
            renderer.shadowMap.enabled = rend; E.applyWorld(); E.emit('shading', s);
        };

        function baseUD(o, kind, name) { o.userData.id = E.nextId(); o.userData.kind = kind; o.name = name; o.userData.locked = false; return o.userData; }
        E.addToScene = function (o, parent, noSelect) { (parent || content).add(o); if (!noSelect) E.select([o]); E.emit('tree'); return o; };
        E.meshOf = function (name, p, u, matObj, extra) {
            const m = new T.Mesh(new T.BufferGeometry(), matObj || E.defaultMat()); const ud = baseUD(m, 'mesh', name); ud.base = { p, u: u || null }; ud.mods = []; ud.smooth = 40; ud.uvs = 1; ud.prim = null; ud.cast = true; ud.recv = true; ud.tracks = {}; ud.phys = { t: 'none', rest: .5, fric: .5 }; Object.assign(ud, extra || {});
            m.castShadow = true; m.receiveShadow = true; E.rebuild(m); return m;
        };
        E.addPrim = function (type, params, name, at) {
            const r = B.makePrim(type, params), def = B.PRIMS[type]; const nm = E.uniqueName(name || def.name);
            const m = E.meshOf(nm, r.p, r.u, null, { prim: { type, params: r.params } });
            if (['cube', 'sphere', 'icosphere', 'capsule', 'cylinder', 'cone', 'torus', 'pyramid', 'tetra', 'octa', 'dodeca', 'torusknot', 'crystal', 'rock', 'gear', 'star', 'heart', 'text', 'tower', 'helix', 'arrow', 'tree', 'arc'].includes(type)) m.position.y = 0;
            m.position.copy(at || E.cursor); if (!at) { const bb = B.bbox(r.p); if (bb.mn[1] < -1e-3 && !['plane', 'circle', 'ring', 'terrain'].includes(type)) m.position.y += 0; }
            E.addToScene(m); E.pushUndo('Ekle: ' + nm); return m;
        };
        E.uniqueName = function (n) { const names = new Set(); content.traverse(o => names.add(o.name)); if (!names.has(n)) return n; let i = 1; const b = n.replace(/\.\d+$/, ''); while (names.has(b + '.' + String(i).padStart(3, '0'))) i++; return b + '.' + String(i).padStart(3, '0'); };
        E.addEmpty = function (kind, name) { const o = new T.Group(); baseUD(o, kind || 'empty', E.uniqueName(name || (kind === 'group' ? 'Grup' : 'Boş'))); o.userData.tracks = {}; if (kind !== 'group') { const g = new T.BufferGeometry().setFromPoints([new V3(-.5, 0, 0), new V3(.5, 0, 0), new V3(0, -.5, 0), new V3(0, .5, 0), new V3(0, 0, -.5), new V3(0, 0, .5)]); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xaab4ff })); l.userData.helper = true; o.add(l); addPick(o, .5); } o.position.copy(E.cursor); return o; };
        function addPick(o, r) { const p = new T.Mesh(new T.SphereGeometry(r, 8, 6), new T.MeshBasicMaterial({ visible: false })); p.userData.helper = true; p.userData.pick = true; o.add(p); }
        E.LIGHTS = { point: 'Nokta ışığı', sun: 'Güneş', spot: 'Spot', hemi: 'Hemisfer', ambient: 'Ortam' };
        E.addLight = function (kind, spec, noAdd) {
            let l; const s = Object.assign({ color: '#ffffff', intensity: kind === 'sun' ? 2.5 : kind === 'ambient' ? .4 : kind === 'hemi' ? .8 : 30, dist: 0, decay: 2, angle: 40, pen: .3, shadow: true }, spec || {});
            if (kind === 'point') l = new T.PointLight(); else if (kind === 'sun') l = new T.DirectionalLight(); else if (kind === 'spot') l = new T.SpotLight(); else if (kind === 'hemi') l = new T.HemisphereLight(); else l = new T.AmbientLight();
            baseUD(l, 'light', E.uniqueName(E.LIGHTS[kind])); l.userData.lk = kind; l.userData.ls = s; l.userData.tracks = {}; E.applyLight(l);
            const lm = new T.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .9 }); let g;
            if (kind === 'point') { g = new T.EdgesGeometry(new T.IcosahedronGeometry(.18, 1)); }
            else if (kind === 'sun') { const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pts.push(new V3(Math.cos(a) * .22, Math.sin(a) * .22, 0), new V3(Math.cos(a) * .36, Math.sin(a) * .36, 0)); } pts.push(new V3(0, 0, 0), new V3(0, 0, -1.4)); g = new T.BufferGeometry().setFromPoints(pts); }
            else if (kind === 'spot') { const pts = []; const r = Math.tan(s.angle * DEG * .5); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pts.push(new V3(0, 0, 0), new V3(Math.cos(a) * r, Math.sin(a) * r, -1)); } g = new T.BufferGeometry().setFromPoints(pts); }
            else { g = new T.EdgesGeometry(new T.SphereGeometry(.22, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2)); if (kind === 'ambient') g = new T.EdgesGeometry(new T.OctahedronGeometry(.2)); }
            const h = new T.LineSegments(g, lm); h.userData.helper = true; h.userData.lh = true; l.add(h); addPick(l, .3);
            l.position.copy(E.cursor); if (kind !== 'ambient' && kind !== 'hemi') l.position.y += 3; if (kind === 'sun') { l.position.set(4, 6, 3); l.lookAt(0, 0, 0); } if (kind === 'spot') l.lookAt(0, 0, 0);
            if (kind === 'sun' || kind === 'spot') { l.target.position.set(0, 0, -1); l.add(l.target); }
            if (!noAdd) { E.addToScene(l); E.pushUndo('Işık ekle'); } return l;
        };
        E.applyLight = function (l) {
            const s = l.userData.ls; l.color.set(s.color); l.intensity = s.intensity; if ('distance' in l) l.distance = s.dist; if ('decay' in l) l.decay = s.decay; if (l.isSpotLight) { l.angle = s.angle * DEG / 2; l.penumbra = s.pen; }
            if (l.isHemisphereLight) l.groundColor.set(s.ground || '#4a4f66');
            if (l.shadow && !l.isHemisphereLight && !l.isAmbientLight) { l.castShadow = !!s.shadow; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0004; l.shadow.normalBias = .02; if (l.isDirectionalLight) { const c = l.shadow.camera; c.left = c.bottom = -12; c.right = c.top = 12; c.near = .5; c.far = 60; c.updateProjectionMatrix(); } if (l.isSpotLight || l.isPointLight) { l.shadow.camera.near = .2; l.shadow.camera.far = 80; } }
            l.userData.off = !!s.off; l.visible = E.shading === 'render' && !s.off && !l.userData.hid;
        };
        E.addCamera = function (spec) {
            const c = new T.PerspectiveCamera(50, E.render.w / E.render.h, .1, 1000); baseUD(c, 'camera', E.uniqueName('Kamera')); c.userData.tracks = {}; c.userData.cs = Object.assign({ fov: 50, near: .1, far: 1000, ortho: false, size: 6 }, spec || {});
            const pts = [new V3(0, 0, 0), new V3(-.4, -.25, -.7), new V3(0, 0, 0), new V3(.4, -.25, -.7), new V3(0, 0, 0), new V3(-.4, .25, -.7), new V3(0, 0, 0), new V3(.4, .25, -.7), new V3(-.4, -.25, -.7), new V3(.4, -.25, -.7), new V3(.4, -.25, -.7), new V3(.4, .25, -.7), new V3(.4, .25, -.7), new V3(-.4, .25, -.7), new V3(-.4, .25, -.7), new V3(-.4, -.25, -.7), new V3(-.15, .3, -.7), new V3(0, .42, -.7), new V3(0, .42, -.7), new V3(.15, .3, -.7)];
            const h = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xcfd6ff })); h.userData.helper = true; c.add(h); addPick(c, .35);
            c.position.copy(view.target).add(new V3(0, 0, 0)); c.position.set(5, 4, 7); c.lookAt(0, .5, 0); E.addToScene(c); E.pushUndo('Kamera ekle'); if (!E.activeCam) E.activeCam = c; return c;
        };

        E.rebuild = function (m, raw) {
            const ud = m.userData; if (ud.kind !== 'mesh') return; let p = ud.base.p, u = ud.base.u, topo = false;
            if (!raw && ud.mods && ud.mods.length) { const r = B.evalMods(p, ud.mods); p = r.p; if (r.topo || r.p.length !== ud.base.p.length) { u = null; topo = true; } }
            const old = m.geometry; m.geometry = B.build(p, u && u.length === p.length / 3 * 2 ? u : null, ud.smooth, ud.uvs || 1); if (old) old.dispose();
            ud.dirtyOutline = true; ud.dirtyWire = true; ud.gv = (ud.gv || 0) + 1; E.dirty = true;
        };
        E.setBase = function (m, p, u, keepPrim) { const ud = m.userData; ud.base = { p, u: u || null }; if (!keepPrim) ud.prim = null; E.rebuild(m); };
        E.regenPrim = function (m) { const ud = m.userData; if (!ud.prim) return; const r = B.makePrim(ud.prim.type, ud.prim.params); ud.base = { p: r.p, u: r.u }; ud.prim.params = r.params; E.rebuild(m); };
        E.triCount = () => { let t = 0, v = 0, o = 0; content.traverse(m => { if (m.isMesh && !m.userData.helper && m.userData.kind === 'mesh') { o++; const n = m.geometry.attributes.position ? m.geometry.attributes.position.count : 0; v += n; t += n / 3; } }); return { tris: t, verts: v, objs: o }; };
        E.all = function (filter) { const r = []; content.traverse(o => { if (o !== content && o.userData.id && (!filter || filter(o))) r.push(o); }); return r; };
        E.byId = id => { let f = null; content.traverse(o => { if (o.userData.id === id) f = o; }); return f; };

        const outlineMat = (c) => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, transparent: true, uniforms: { col: { value: new T.Color(c) }, px: { value: 2.2 }, vp: { value: new T.Vector2(800, 600) } }, vertexShader: 'attribute vec3 sn; uniform vec2 vp; uniform float px; void main(){ vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); vec3 n = normalize(normalMatrix*sn); vec2 d = normalize((projectionMatrix*vec4(n,0.0)).xy+1e-6); p.xy += d*px*2.0/vp*p.w; gl_Position = p; }', fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }' });
        const OUT_SEL = outlineMat(0xff8a1f), OUT_ACT = outlineMat(0xffd23f); E.outMats = [OUT_SEL, OUT_ACT];
        function ensureOutline(m) {
            let ol = m.userData.ol; const act = E.active === m;
            if (!ol) { ol = new T.Mesh(new T.BufferGeometry(), act ? OUT_ACT : OUT_SEL); ol.userData.helper = true; ol.userData.overlay = true; ol.renderOrder = 2; ol.frustumCulled = false; m.add(ol); m.userData.ol = ol; m.userData.dirtyOutline = true; }
            ol.material = act ? OUT_ACT : OUT_SEL;
            if (m.userData.dirtyOutline) { const g = m.geometry, p = g.attributes.position.array, w = B.weld(p), sn = B.normals(p, true, w), og = new T.BufferGeometry(); og.setAttribute('position', g.attributes.position); og.setAttribute('sn', new T.BufferAttribute(sn, 3)); ol.geometry.dispose(); ol.geometry = og; m.userData.dirtyOutline = false; }
            ol.visible = true;
        }
        function clearOutline(m) { if (m.userData.ol) m.userData.ol.visible = false; if (m.userData.bx) m.userData.bx.visible = false; }
        E.refreshSelVis = function () {
            content.traverse(o => { if (o.userData.ol) o.userData.ol.visible = false; if (o.userData.lh) { } });
            E.selected.forEach(o => { if (o.isMesh && E.ov.outline && o.userData.kind === 'mesh' && E.mode !== 'edit') ensureOutline(o); });
            content.traverse(o => { if (o.userData.lh || (o.children && o.userData.kind && ['light', 'camera', 'empty'].includes(o.userData.kind))) { const sel = E.selected.includes(o); o.children.forEach(c => { if (c.userData.helper && c.material && c.material.color && !c.userData.pick) { c.material.color.set(sel ? (E.active === o ? 0xffd23f : 0xff8a1f) : (o.userData.kind === 'light' ? 0xffe08a : o.userData.kind === 'camera' ? 0xcfd6ff : 0xaab4ff)); c.visible = E.ov.helpers; } }); } });
            E.emit('select');
        };
        E.select = function (list, add) {
            list = (list || []).filter(Boolean);
            if (!add) E.selected = []; list.forEach(o => { const i = E.selected.indexOf(o); if (i < 0) E.selected.push(o); });
            E.active = list.length ? list[list.length - 1] : (add ? E.active : null); if (!E.selected.includes(E.active)) E.active = E.selected[E.selected.length - 1] || null;
            E.refreshSelVis(); E.dirty = true;
        };
        E.toggleSel = function (o) { const i = E.selected.indexOf(o); if (i >= 0) { E.selected.splice(i, 1); if (E.active === o) E.active = E.selected[E.selected.length - 1] || null; E.refreshSelVis(); } else E.select([o], true); };
        E.roots = () => E.selected.filter(o => { let p = o.parent; while (p && p !== content) { if (E.selected.includes(p)) return false; p = p.parent; } return true; });
        E.isLocked = o => { let p = o; while (p && p !== content) { if (p.userData.locked) return true; p = p.parent; } return false; };
        E.isHidden = o => { let p = o; while (p && p !== content) { if (!p.visible) return true; p = p.parent; } return false; };

        const f2b = ta => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
        const b2f = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Float32Array(u.buffer); };
        E.ser = function (file) {
            const enc = ta => ta ? (file ? f2b(ta) : ta) : null;
            const node = o => {
                const ud = o.userData, n = { id: ud.id, name: o.name, kind: ud.kind, pos: o.position.toArray(), rot: [o.rotation.x, o.rotation.y, o.rotation.z], scl: o.scale.toArray(), vis: ud.kind === 'light' ? !ud.hid : o.visible, lock: !!ud.locked, tracks: ud.tracks, ch: [] };
                if (ud.kind === 'mesh') { n.mat = o.material.userData.id; n.p = enc(ud.base.p); n.u = enc(ud.base.u); n.mods = ud.mods; n.smooth = ud.smooth; n.uvs = ud.uvs; n.prim = ud.prim; n.cast = o.castShadow; n.recv = o.receiveShadow; n.phys = ud.phys; if (ud.line) n.line = true; }
                else if (ud.kind === 'light') { n.lk = ud.lk; n.ls = ud.ls; } else if (ud.kind === 'camera') n.cs = ud.cs;
                o.children.forEach(c => { if (c.userData.id) n.ch.push(node(c)); }); return n;
            };
            const mats = []; E.mats.forEach(m => mats.push({ id: m.userData.id, s: m.userData.s }));
            const d = { v: 1, idc, matc, mats, objs: content.children.filter(c => c.userData.id).map(node), world: E.world, render: E.render, anim: { fps: E.fps, fStart: E.fStart, fEnd: E.fEnd, frame: E.frame }, view: { t: view.target.toArray(), dist: view.dist, yaw: view.yaw, pitch: view.pitch, ortho: view.ortho, fov: view.fov }, cursor: E.cursor.toArray(), cam: E.activeCam ? E.activeCam.userData.id : 0, sel: E.selected.map(o => o.userData.id), rulers: E.rulers.map(r => [r.a.toArray(), r.b.toArray()]), grid: E.gridMat.uniforms.uStep.value };
            return d;
        };
        E.clearScene = function () { E.exitModes(true); E.selected = []; E.active = null; while (content.children.length) { const c = content.children[0]; content.remove(c); c.traverse(o => { if (o.geometry && !o.userData.helper) o.geometry.dispose(); }); } E.mats.forEach(m => m.dispose()); E.mats.clear(); E.activeCam = null; };
        E.load = function (d, o2) {
            o2 = o2 || {}; E.clearScene(); const dec = x => x ? (typeof x === 'string' ? b2f(x) : x) : null; idc = d.idc || 0; matc = d.matc || 0;
            (d.mats || []).forEach(m => E.makeMat(JSON.parse(JSON.stringify(m.s)), m.id));
            const mk = (n, parent) => {
                let o;
                if (n.kind === 'mesh') { const mt = E.mats.get(n.mat) || E.defaultMat(); o = E.meshOf(n.name, dec(n.p), dec(n.u), mt, { mods: n.mods || [], smooth: n.smooth == null ? 40 : n.smooth, uvs: n.uvs || 1, prim: n.prim || null, phys: n.phys || { t: 'none', rest: .5, fric: .5 } }); o.castShadow = n.cast !== false; o.receiveShadow = n.recv !== false; }
                else if (n.kind === 'light') { o = E.addLight(n.lk, n.ls, true); o.name = n.name; }
                else if (n.kind === 'camera') { o = E.addCamera.call(null, n.cs); }
                else o = E.addEmpty(n.kind, n.name);
                o.userData.id = n.id; o.name = n.name; o.position.fromArray(n.pos); o.rotation.set(n.rot[0], n.rot[1], n.rot[2]); o.scale.fromArray(n.scl); o.visible = n.vis !== false; o.userData.hid = n.vis === false; o.userData.locked = !!n.lock; o.userData.tracks = n.tracks || {}; o.userData.kind = n.kind;
                if (n.kind === 'mesh') E.rebuild(o); (parent || content).add(o); (n.ch || []).forEach(c => mk(c, o)); return o;
            };
            (d.objs || []).forEach(n => mk(n)); if (d.world) Object.assign(E.world, d.world); if (d.render && !o2.keepRender) Object.assign(E.render, d.render);
            if (d.anim) { E.fps = d.anim.fps; E.fStart = d.anim.fStart; E.fEnd = d.anim.fEnd; E.frame = d.anim.frame; } if (d.cursor) E.cursor.fromArray(d.cursor);
            if (d.view && !o2.keepView) { view.target.fromArray(d.view.t); view.dist = d.view.dist; view.yaw = d.view.yaw; view.pitch = d.view.pitch; view.ortho = d.view.ortho; view.fov = d.view.fov; }
            E.activeCam = d.cam ? E.byId(d.cam) : null; E.rulers = (d.rulers || []).map(r => ({ a: new V3().fromArray(r[0]), b: new V3().fromArray(r[1]) })); if (d.grid) E.gridMat.uniforms.uStep.value = d.grid;
            E.rebuildEnv(); E.setShading(E.shading); E.select((d.sel || []).map(i => E.byId(i)).filter(Boolean)); E.emit('tree'); E.emit('world'); E.emit('anim'); E.dirty = true;
        };
        E.hist = []; E.hi = -1; let histLock = false;
        E.pushUndo = function (label) {
            if (histLock) return; E.exitModesKeep && 0; const snap = E.ser(false); snap.label = label || '';
            E.hist = E.hist.slice(0, E.hi + 1); E.hist.push(snap); if (E.hist.length > 60) E.hist.shift(); E.hi = E.hist.length - 1; E.changed = true; E.emit('hist'); E.emit('tree');
        };
        E.undo = function () { if (E.hi <= 0) return; E.exitModes(true); histLock = true; E.hi--; E.load(E.hist[E.hi], { keepView: true, keepRender: true }); histLock = false; E.emit('hist'); E.changed = true; };
        E.redo = function () { if (E.hi >= E.hist.length - 1) return; E.exitModes(true); histLock = true; E.hi++; E.load(E.hist[E.hi], { keepView: true, keepRender: true }); histLock = false; E.emit('hist'); E.changed = true; };

        function updateCam() {
            const v = view, dir = tmpV.set(Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), Math.cos(v.yaw) * Math.cos(v.pitch));
            const cam = v.ortho ? ortho : persp; vcam = cam; cam.position.copy(v.target).addScaledVector(dir, v.dist); cam.up.set(0, 1, 0); cam.lookAt(v.target);
            const r = E.vpRect; const asp = r ? r.w / Math.max(1, r.h) : 1;
            if (v.ortho) { const h = v.dist * Math.tan(v.fov * DEG / 2); ortho.left = -h * asp; ortho.right = h * asp; ortho.top = h; ortho.bottom = -h; ortho.updateProjectionMatrix(); }
            else { persp.fov = v.fov; persp.aspect = asp; persp.updateProjectionMatrix(); }
            cam.updateMatrixWorld();
        }
        E.viewCam = function () {
            if (E.camView) { const c = E.camView, cs = c.userData.cs; c.fov = cs.fov; c.near = cs.near; c.far = cs.far; c.aspect = E.render.w / E.render.h; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; }
            return vcam;
        };
        E.setView = function (name, ortho) {
            const P = Math.PI, t = { front: [0, 0], back: [P, 0], right: [P / 2, 0], left: [-P / 2, 0], top: [view.yaw, P / 2 - .0005], bottom: [view.yaw, -P / 2 + .0005], iso: [-.7, .6] }[name]; if (!t) return;
            E.camView = null; const from = { y: view.yaw, p: view.pitch }; let dy = t[0] - from.y; while (dy > P) dy -= 2 * P; while (dy < -P) dy += 2 * P; const t0 = performance.now();
            if (name !== 'iso') { view.ortho = ortho !== false; view.autoOrtho = true; } else { view.ortho = false; }
            const step = () => { const k = Math.min(1, (performance.now() - t0) / 220), e = 1 - Math.pow(1 - k, 3); view.yaw = from.y + dy * e; view.pitch = from.p + (t[1] - from.p) * e; E.dirty = true; if (k < 1) requestAnimationFrame(step); E.emit('view'); }; step();
        };
        E.toggleOrtho = () => { view.ortho = !view.ortho; view.autoOrtho = false; E.dirty = true; E.emit('view'); };
        E.focus = function (list) {
            const objs = list || (E.selected.length ? E.selected : E.all(o => o.userData.kind !== 'empty' || true)); const bb = new T.Box3(); let any = false;
            if (E.mode === 'edit' && E.em && E.em.vs.size) { const o = E.em.o; E.em.vs.forEach(id => { tmpV.fromArray(E.em.w.pos, id * 3).applyMatrix4(o.matrixWorld); bb.expandByPoint(tmpV); any = true; }); }
            else objs.forEach(o => { if (!o.userData.helper) { o.updateWorldMatrix(true, true); const b = new T.Box3(); o.traverse(m => { if (m.isMesh && !m.userData.helper && m.userData.kind === 'mesh') { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); if (b.isEmpty()) b.expandByPoint(o.getWorldPosition(new V3())).expandByScalar(.5); bb.union(b); any = true; } });
            if (!any) { bb.set(new V3(-2, 0, -2), new V3(2, 2, 2)); } const c = bb.getCenter(new V3()), r = Math.max(.3, bb.getSize(new V3()).length() / 2);
            const t0 = performance.now(), a = view.target.clone(), d0 = view.dist, d1 = r / Math.sin(Math.min(view.fov, 80) * DEG / 2) * 1.05; const step = () => { const k = Math.min(1, (performance.now() - t0) / 240), e = 1 - Math.pow(1 - k, 3); view.target.lerpVectors(a, c, e); view.dist = d0 + (d1 - d0) * e; E.dirty = true; if (k < 1) requestAnimationFrame(step); }; step();
        };
        E.orbit = (dx, dy) => { if (E.camView) { camNav('o', dx, dy); return; } view.yaw -= dx * .006; view.pitch = Math.max(-1.5707, Math.min(1.5707, view.pitch + dy * .006)); if (view.autoOrtho && view.ortho) { view.ortho = false; view.autoOrtho = false; E.emit('view'); } E.dirty = true; };
        E.pan = (dx, dy) => { if (E.camView) { camNav('p', dx, dy); return; } const cam = vcam, h = view.ortho ? view.dist * Math.tan(view.fov * DEG / 2) * 2 : 2 * view.dist * Math.tan(view.fov * DEG / 2), k = h / (E.vpRect ? E.vpRect.h : 600); const r = tmpV.setFromMatrixColumn(cam.matrixWorld, 0), u = tmpV2.setFromMatrixColumn(cam.matrixWorld, 1); view.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); E.dirty = true; };
        E.zoom = f => { if (E.camView) { camNav('z', f); return; } view.dist = Math.max(.05, Math.min(1500, view.dist * f)); E.dirty = true; };
        function camNav(k, a, b) { const c = E.camView; c.updateWorldMatrix(true, false); const fwd = new V3(0, 0, -1).applyQuaternion(c.getWorldQuaternion(new T.Quaternion())), q = c.quaternion; if (k === 'z') c.position.addScaledVector(fwd, (1 - a) * 5); else if (k === 'p') { const r = new V3().setFromMatrixColumn(c.matrixWorld, 0), u = new V3().setFromMatrixColumn(c.matrixWorld, 1); c.position.addScaledVector(r, -a * .01).addScaledVector(u, b * .01); } else { const piv = c.position.clone().addScaledVector(fwd, 6), off = c.position.clone().sub(piv); off.applyAxisAngle(new V3(0, 1, 0), -a * .006); const rt = new V3().setFromMatrixColumn(c.matrixWorld, 0); off.applyAxisAngle(rt, -b * .006); c.position.copy(piv).add(off); c.lookAt(piv); } E.camMoved = true; E.dirty = true; }
        E.setCamView = function (c) { E.camView = c || null; if (c) E.activeCam = c; E.dirty = true; E.emit('view'); };

        E.rect = () => cv.getBoundingClientRect();
        E.ndc = (cx, cy) => { const r = E.rect(), f = E.frameRect ? E.frameRect() : { x: 0, y: 0, w: r.width, h: r.height }; return new T.Vector2(((cx - r.left - f.x) / f.w) * 2 - 1, -((cy - r.top - f.y) / f.h) * 2 + 1); };
        E.setRay = function (cx, cy) { const c = E.viewCam(); ray.setFromCamera(E.ndc(cx, cy), c); return ray.ray; };
        E.screenOf = function (wp, out) { const c = E.viewCam(), r = E.rect(), f = E.frameRect ? E.frameRect() : { x: 0, y: 0, w: r.width, h: r.height }; const v = tmpV2.copy(wp).project(c); out = out || new T.Vector2(); out.set((v.x + 1) / 2 * f.w + f.x, (1 - v.y) / 2 * f.h + f.y); out.z = v.z; return out; };
        E.pickables = function () { const a = []; content.traverse(o => { if (o === content) return; if (o.userData.pick) { const p = o.parent; if (E.ov.helpers && p.visible && !E.isLocked(p) && !E.isHidden(p)) a.push(o); } else if (o.isMesh && !o.userData.helper && o.userData.kind === 'mesh' && !E.isHidden(o) && !E.isLocked(o)) a.push(o); }); return a; };
        E.pick = function (cx, cy) {
            E.setRay(cx, cy); const hits = ray.intersectObjects(E.pickables(), false); if (!hits.length) return null;
            let h = hits[0]; const obj = h.object.userData.pick ? h.object.parent : h.object; return { obj, point: h.point, dist: h.distance, face: h.face, fi: h.faceIndex, hit: h };
        };
        E.groundHit = function (cx, cy, y) { E.setRay(cx, cy); const pl = new T.Plane(new V3(0, 1, 0), -(y || 0)), p = new V3(); return ray.ray.intersectPlane(pl, p) ? p : null; };
        E.surfaceHit = function (cx, cy) { const h = E.pick(cx, cy); if (h && h.obj.isMesh) return h.point; return E.groundHit(cx, cy, E.cursor.y) || E.cursor.clone(); };
        E.selectAll = function () { E.select(E.all(o => !E.isHidden(o) && !E.isLocked(o))); };
        E.boxSelect = function (x0, y0, x1, y1, add) {
            const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1), r = E.rect(), res = [], s = new T.Vector2();
            E.all(o => !E.isHidden(o) && !E.isLocked(o)).forEach(o => { const bb = new T.Box3(); let has = false; o.traverse(m => { if (m.isMesh && !m.userData.helper && m.userData.kind === 'mesh') { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); has = true; } }); const c = has ? bb.getCenter(new V3()) : o.getWorldPosition(new V3()); E.screenOf(c, s); const sx = s.x + r.left, sy = s.y + r.top; if (s.z < 1 && sx >= xa && sx <= xb && sy >= ya && sy <= yb) res.push(o); });
            E.select(res, add);
        };

        E.getPivot = function () {
            const p = new V3();
            if (E.mode === 'edit' && E.em) { let n = 0; E.em.vs.forEach(id => { p.add(tmpV.fromArray(E.em.w.pos, id * 3).applyMatrix4(E.em.o.matrixWorld)); n++; }); return n ? p.divideScalar(n) : E.em.o.getWorldPosition(p); }
            if (E.pivot === 'cursor') return E.cursor.clone();
            const r = E.roots(); if (!r.length) return p;
            if (E.pivot === 'active' && E.active) return E.active.getWorldPosition(p);
            r.forEach(o => p.add(o.getWorldPosition(tmpV))); return p.divideScalar(r.length);
        };
        E.getOrient = function () {
            if (E.orient === 'local') { const o = E.mode === 'edit' && E.em ? E.em.o : E.active; if (o) return o.getWorldQuaternion(new T.Quaternion()); }
            if (E.orient === 'view') return E.viewCam().getWorldQuaternion(new T.Quaternion());
            return new T.Quaternion();
        };
        E.hasTarget = () => (E.mode === 'edit' && E.em && E.em.vs.size > 0) || (E.mode === 'object' && E.roots().length > 0);

        const gz = { grp: new T.Group(), picks: [], mode: null, hover: null };
        ovScene.add(gz.grp);
        const gmat = (c, o) => new T.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: o || .95, side: T.DoubleSide });
        const AX = { x: [new V3(1, 0, 0), C_X], y: [new V3(0, 1, 0), C_Y], z: [new V3(0, 0, 1), C_Z] };
        function gpart(geo, color, id, pick, qd) { const m = new T.Mesh(geo, gmat(color)); m.userData.axis = id; m.userData.col = color; m.renderOrder = 1000; if (pick) { m.material.visible = false; gz.picks.push(m); } else { m.userData.vis = true; } gz.grp.add(m); return m; }
        function buildGizmo(mode) {
            gz.mode = mode; while (gz.grp.children.length) { const c = gz.grp.children[0]; gz.grp.remove(c); c.geometry.dispose(); } gz.picks = [];
            const orient = (m, a) => { m.quaternion.setFromUnitVectors(new V3(0, 1, 0), a); return m; };
            for (const k in AX) {
                const a = AX[k][0], c = AX[k][1];
                if (mode === 'move' || mode === 'scale') {
                    const sh = orient(gpart(new T.CylinderGeometry(.022, .022, .8, 8), c, k), a); sh.position.copy(a).multiplyScalar(.4);
                    const hd = mode === 'move' ? orient(gpart(new T.ConeGeometry(.08, .24, 14), c, k), a) : orient(gpart(new T.BoxGeometry(.14, .14, .14), c, k), a); hd.position.copy(a).multiplyScalar(mode === 'move' ? .92 : .95);
                    const pk = orient(gpart(new T.CylinderGeometry(.11, .11, 1.15, 6), c, k, true), a); pk.position.copy(a).multiplyScalar(.58);
                }
                if (mode === 'rotate') {
                    const r = gpart(new T.TorusGeometry(1, .013, 6, 72), c, k); const pk = gpart(new T.TorusGeometry(1, .085, 6, 40), c, k, true);
                    [r, pk].forEach(t => { if (k === 'x') t.rotation.y = Math.PI / 2; if (k === 'y') t.rotation.x = Math.PI / 2; });
                }
            }
            if (mode === 'move') { [['xy', 'z'], ['yz', 'x'], ['xz', 'y']].forEach(pq => { const [pl, nrm] = pq; const col = AX[nrm][1]; const q = gpart(new T.PlaneGeometry(.22, .22), col, pl); q.material.opacity = .45; const pk = gpart(new T.PlaneGeometry(.3, .3), col, pl, true); [q, pk].forEach(t => { if (pl === 'xy') t.position.set(.42, .42, 0); if (pl === 'yz') { t.rotation.y = Math.PI / 2; t.position.set(0, .42, .42); } if (pl === 'xz') { t.rotation.x = Math.PI / 2; t.position.set(.42, 0, .42); } }); }); gpart(new T.SphereGeometry(.07, 12, 8), 0xffffff, 'c'); gpart(new T.SphereGeometry(.14, 8, 6), 0xffffff, 'c', true); }
            if (mode === 'scale') { gpart(new T.BoxGeometry(.2, .2, .2), 0xdddddd, 'c'); gpart(new T.BoxGeometry(.3, .3, .3), 0xdddddd, 'c', true); }
            if (mode === 'rotate') { const t = gpart(new T.TorusGeometry(1.2, .01, 6, 72), 0xffffff, 'v'); t.userData.view = true; const pk = gpart(new T.TorusGeometry(1.2, .08, 6, 40), 0xffffff, 'v', true); pk.userData.view = true; }
        }
        function updateGizmo() {
            const show = E.gizmoOn && ['move', 'rotate', 'scale'].includes(E.gizmo) && E.hasTarget() && !E.camView && E.mode !== 'sculpt' && !E.modal;
            gz.grp.visible = !!show; if (!show) return; if (gz.mode !== E.gizmo) buildGizmo(E.gizmo);
            const piv = E.getPivot(), c = E.viewCam(); gz.grp.position.copy(piv);
            const k = c.isOrthographicCamera ? (c.top - c.bottom) / (c.zoom || 1) * .17 : piv.distanceTo(c.position) * 2 * Math.tan((c.fov || 50) * DEG / 2) * .115;
            gz.grp.scale.setScalar(k); gz.grp.quaternion.copy(E.getOrient());
            gz.grp.children.forEach(m => { if (m.userData.view) { m.quaternion.copy(gz.grp.quaternion).invert().multiply(c.getWorldQuaternion(tmpQ)); } const hov = gz.hover === m.userData.axis || (E.drag && E.drag.axis === m.userData.axis); if (m.userData.vis) { m.material.color.set(hov ? 0xffee55 : m.userData.col); m.material.opacity = hov ? 1 : (m.userData.axis.length === 2 ? .45 : .92); } });
            gz.grp.updateMatrixWorld(true);
        }
        E.gizmoOn = true;
        E.gizmoHit = function (cx, cy) { if (!gz.grp.visible) return null; E.setRay(cx, cy); const h = ray.intersectObjects(gz.picks, false); return h.length ? h[0].object.userData.axis : null; };
        E.gizmoHover = function (cx, cy) { const a = E.gizmoHit(cx, cy); if (a !== gz.hover) { gz.hover = a; E.dirty = true; } return a; };
        const axisVec = (id) => { const q = gz.grp.quaternion; return AX[id][0].clone().applyQuaternion(q); };
        function lineParam(O, d, r) { const w0 = tmpV.copy(O).sub(r.origin), b = d.dot(r.direction), dd = d.dot(w0), e = r.direction.dot(w0), den = 1 - b * b; if (Math.abs(den) < 1e-4) return null; return (b * e - dd) / den; }
        function planeHit(O, n, r) { const pl = new T.Plane().setFromNormalAndCoplanarPoint(n, O), p = new V3(); return r.intersectPlane(pl, p) ? p : null; }

        E.beginGizmo = function (axis, cx, cy) {
            const piv = E.getPivot(), r = E.setRay(cx, cy).clone(), mode = E.gizmo, d = { axis, mode, piv, q: gz.grp.quaternion.clone(), cx, cy, ray0: r };
            const cam = E.viewCam(); d.camDir = cam.getWorldDirection(new V3()).negate();
            if (mode === 'move') {
                if (axis.length === 1) { d.dir = axisVec(axis); d.t0 = lineParam(piv, d.dir, r); }
                else if (axis === 'c') { d.nrm = d.camDir.clone(); d.p0 = planeHit(piv, d.nrm, r); }
                else { const n = axisVec(axis === 'xy' ? 'z' : axis === 'yz' ? 'x' : 'y'); d.nrm = n; d.p0 = planeHit(piv, n, r); }
                if (d.t0 === null && axis.length === 1) return false; if (axis.length > 1 && !d.p0) return false;
            } else if (mode === 'rotate') {
                d.dir = axis === 'v' ? d.camDir.clone() : axisVec(axis); d.p0 = planeHit(piv, d.dir, r); if (!d.p0) return false; d.v0 = d.p0.clone().sub(piv).normalize();
            } else { d.s0 = E.screenOf(piv).clone(); d.m0 = new T.Vector2(cx - E.rect().left, cy - E.rect().top); d.dist0 = Math.max(12, d.m0.distanceTo(d.s0)); if (axis.length === 1) { d.dir = axisVec(axis); d.t0 = lineParam(piv, d.dir, r); if (d.t0 === null || Math.abs(d.t0) < 1e-3) d.t0 = (d.t0 < 0 ? -1 : 1) * .3; } }
            beginTargets(d); E.drag = d; return true;
        };
        function beginTargets(d) {
            if (E.mode === 'edit') { const em = E.em, o = em.o; o.updateWorldMatrix(true, false); d.edit = true; d.items = []; em.vs.forEach(id => d.items.push({ id, p: new V3().fromArray(em.w.pos, id * 3).applyMatrix4(o.matrixWorld), w: 1 })); if (E.prop.on) { const sel = d.items.map(i => i.p), set = new Set(em.vs); const cen = sel.reduce((a, b) => a.add(b), new V3()).divideScalar(sel.length || 1); for (let id = 0; id < em.w.n; id++) { if (set.has(id)) continue; const p = new V3().fromArray(em.w.pos, id * 3).applyMatrix4(o.matrixWorld); let dm = Infinity; if (sel.length <= 80) { for (const s of sel) dm = Math.min(dm, s.distanceTo(p)); } else dm = cen.distanceTo(p); if (dm < E.prop.r) { const t = 1 - dm / E.prop.r; d.items.push({ id, p, w: t * t * (3 - 2 * t) }); } } } d.inv = new T.Matrix4().copy(o.matrixWorld).invert(); }
            else { d.items = E.roots().map(o => { o.updateWorldMatrix(true, false); const pos = new V3(), q = new T.Quaternion(), s = new V3(); o.matrixWorld.decompose(pos, q, s); return { o, pos, q, s, loc: { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() } }; }); }
        }
        function snapV(x, st) { return E.snapOn() ? Math.round(x / st) * st : x; }
        E.snapOn = () => E.snap !== E.shiftDown;
        E.moveGizmo = function (cx, cy) {
            const d = E.drag; if (!d) return; const r = E.setRay(cx, cy); let desc;
            if (d.mode === 'move') {
                let v = new V3();
                if (d.axis.length === 1) { const t = lineParam(d.piv, d.dir, r); if (t === null) return; v.copy(d.dir).multiplyScalar(snapV(t - d.t0, E.snapStep)); }
                else { const p = planeHit(d.piv, d.nrm, r); if (!p) return; v.copy(p).sub(d.p0); if (E.snapOn()) { if (d.axis === 'c') { v.set(snapV(v.x, E.snapStep), snapV(v.y, E.snapStep), snapV(v.z, E.snapStep)); } else { const ax = d.axis === 'xy' ? ['x', 'y'] : d.axis === 'yz' ? ['y', 'z'] : ['x', 'z']; ax.forEach(a => { const dv = axisVec(a); const l = v.dot(dv); v.addScaledVector(dv, snapV(l, E.snapStep) - l); }); } } }
                desc = { k: 't', v };
            } else if (d.mode === 'rotate') {
                const p = planeHit(d.piv, d.dir, r); if (!p) return; const v1 = p.sub(d.piv).normalize(); let a = Math.atan2(d.v0.clone().cross(v1).dot(d.dir), d.v0.dot(v1)); if (E.snapOn()) a = Math.round(a / (E.snapRot * DEG)) * E.snapRot * DEG; desc = { k: 'r', axis: d.dir, ang: a }; d.lastAng = a;
            } else {
                const f = new V3(1, 1, 1); if (d.axis.length === 1) { const t = lineParam(d.piv, d.dir, r); if (t === null) return; let k = t / d.t0; if (E.snapOn()) k = Math.round(k / .1) * .1; k = Math.max(-50, Math.min(50, k)); f[d.axis] = k; } else { const m = new T.Vector2(cx - E.rect().left, cy - E.rect().top); let k = m.distanceTo(d.s0) / d.dist0; if (E.snapOn()) k = Math.round(k / .1) * .1; f.setScalar(Math.max(.001, k)); }
                desc = { k: 's', f, q: d.q };
            }
            E.applyDesc(desc, d); d.desc = desc; E.emit('drag', desc);
        };
        E.applyDesc = function (desc, d) {
            const piv = d.piv;
            if (d.edit) {
                const em = E.em, o = em.o, q = new T.Quaternion(), qi = d.q ? d.q.clone().invert() : new T.Quaternion(); if (desc.k === 'r') q.setFromAxisAngle(desc.axis, desc.ang);
                d.items.forEach(it => { let p = it.p.clone(); const t = new V3(); if (desc.k === 't') t.copy(desc.v); else if (desc.k === 'r') { t.copy(p).sub(piv).applyQuaternion(q).add(piv).sub(p); } else { const rel = p.clone().sub(piv).applyQuaternion(qi).multiply(desc.f).applyQuaternion(d.q).add(piv); t.copy(rel).sub(p); } p.addScaledVector(t, it.w); p.applyMatrix4(d.inv); setVert(em, it.id, p); if (E.symX) { const mid = mirrorId(em, it.id); if (mid >= 0 && mid !== it.id) { const pm = new V3(-p.x, p.y, p.z); setVert(em, mid, pm); } } });
                emCommitGeo(em, true); return;
            }
            d.items.forEach(it => {
                const o = it.o; let pos = it.pos.clone(), q = it.q.clone(), s = it.s.clone(); const pv = E.pivot === 'individual' ? it.pos : piv;
                if (desc.k === 't') pos.add(desc.v);
                else if (desc.k === 'r') { const rq = new T.Quaternion().setFromAxisAngle(desc.axis, desc.ang); pos = it.pos.clone().sub(pv).applyQuaternion(rq).add(pv); q = rq.multiply(it.q); }
                else { const qi = desc.q.clone().invert(); pos = it.pos.clone().sub(pv).applyQuaternion(qi).multiply(desc.f).applyQuaternion(desc.q).add(pv); const mq = it.q.clone().invert().multiply(desc.q), ax = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)].map(a => a.applyQuaternion(mq)); const f = [0, 1, 2].map(i => Math.sqrt(ax[0].getComponent(i) ** 2 * desc.f.x ** 2 + ax[1].getComponent(i) ** 2 * desc.f.y ** 2 + ax[2].getComponent(i) ** 2 * desc.f.z ** 2)); const sign = [desc.f.x, desc.f.y, desc.f.z]; s = new V3(it.s.x * f[0], it.s.y * f[1], it.s.z * f[2]); if (desc.f.x < 0 && Math.abs(ax[0].x) > .9) s.x *= -1; if (desc.f.y < 0 && Math.abs(ax[1].y) > .9) s.y *= -1; if (desc.f.z < 0 && Math.abs(ax[2].z) > .9) s.z *= -1; }
                const wm = new T.Matrix4().compose(pos, q, s), par = o.parent; if (par) { par.updateWorldMatrix(true, false); wm.premultiply(tmpM.copy(par.matrixWorld).invert()); }
                wm.decompose(o.position, o.quaternion, o.scale);
            });
            E.dirty = true;
        };
        E.endGizmo = function (cancel) {
            const d = E.drag; if (!d) return; E.drag = null;
            if (cancel) { if (d.edit) { emRestore(); } else d.items.forEach(it => { it.o.position.copy(it.loc.p); it.o.quaternion.copy(it.loc.q); it.o.scale.copy(it.loc.s); }); E.dirty = true; return; }
            if (!d.desc) return;
            if (d.edit) { emCommitGeo(E.em, false); E.pushUndo('Düzenle'); } else { if (E.autoKey) E.roots().forEach(o => E.key(o, ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'])); E.pushUndo({ move: 'Taşı', rotate: 'Döndür', scale: 'Ölçekle' }[d.mode]); }
            E.emit('xform');
        };

        E.startModal = function (kind, opt) {
            if (!E.hasTarget() || E.modal) return false; opt = opt || {}; const piv = E.getPivot(), d = { axis: opt.axis || null, piv, q: new T.Quaternion(), mode: kind === 'g' ? 'move' : kind === 'r' ? 'rotate' : 'scale', num: '', local: false, lock: opt.vec || null };
            const cam = E.viewCam(); d.camDir = cam.getWorldDirection(new V3()).negate(); d.s0 = E.screenOf(piv).clone(); d.m0 = E.lastMouse ? new T.Vector2(E.lastMouse.x - E.rect().left, E.lastMouse.y - E.rect().top) : d.s0.clone().add(new T.Vector2(60, 0)); d.dist0 = Math.max(20, d.m0.distanceTo(d.s0)); d.p0 = planeHit(piv, d.camDir, E.setRay(E.lastMouse ? E.lastMouse.x : 0, E.lastMouse ? E.lastMouse.y : 0).clone()) || piv.clone(); d.ang0 = Math.atan2(d.m0.y - d.s0.y, d.m0.x - d.s0.x); d.kind = kind; d.modal = true; beginTargets(d); E.modal = d; E.emit('modal', d); return true;
        };
        E.modalMove = function (cx, cy) {
            const d = E.modal; if (!d) return; E.lastMouse = { x: cx, y: cy }; const m = new T.Vector2(cx - E.rect().left, cy - E.rect().top), num = d.num !== '' && !isNaN(parseFloat(d.num)) ? parseFloat(d.num) : null; let desc;
            const base = d.local ? E.getOrient0() : new T.Quaternion(); const ax = d.axis ? AX[d.axis][0].clone().applyQuaternion(base) : null;
            if (d.kind === 'g') {
                let v; if (d.lock) { const r = E.setRay(cx, cy); const t = lineParam(d.piv, d.lock, r); v = d.lock.clone().multiplyScalar(num !== null ? num : (t || 0) - (d.t0 === undefined ? (d.t0 = t || 0) : d.t0)); }
                else if (ax) { const r = E.setRay(cx, cy).clone(); const t = lineParam(d.piv, ax, r); if (d.t0 === undefined) d.t0 = t || 0; v = ax.clone().multiplyScalar(num !== null ? num : snapV((t || 0) - d.t0, E.snapStep)); }
                else { const p = planeHit(d.piv, d.camDir, E.setRay(cx, cy).clone()) || d.p0; v = p.clone().sub(d.p0); if (E.snapOn()) v.set(snapV(v.x, E.snapStep), snapV(v.y, E.snapStep), snapV(v.z, E.snapStep)); if (num !== null) v.setLength(num); }
                desc = { k: 't', v };
            } else if (d.kind === 'r') {
                let a = Math.atan2(m.y - d.s0.y, m.x - d.s0.x) - d.ang0; if (num !== null) a = num * DEG; else if (E.snapOn()) a = Math.round(a / (E.snapRot * DEG)) * E.snapRot * DEG; const axis = ax ? ax : d.camDir.clone(); const sg = ax ? (ax.dot(d.camDir) > 0 ? -1 : 1) : -1; desc = { k: 'r', axis, ang: a * sg }; d.lastAng = desc.ang;
            } else {
                let k = m.distanceTo(d.s0) / d.dist0; if (num !== null) k = num; else if (E.snapOn()) k = Math.round(k / .1) * .1; const f = new V3(1, 1, 1); if (d.axis) f[d.axis] = k; else f.setScalar(k); desc = { k: 's', f, q: base.clone() };
            }
            d.desc = desc; E.applyDesc(desc, d); E.emit('modal', d);
        };
        E.getOrient0 = () => { const o = E.mode === 'edit' && E.em ? E.em.o : E.active; return o ? o.getWorldQuaternion(new T.Quaternion()) : new T.Quaternion(); };
        E.modalKey = function (e) {
            const d = E.modal; if (!d) return false; const k = e.key;
            if (k === 'Escape') { E.endModal(true); return true; } if (k === 'Enter') { E.endModal(false); return true; }
            if (/^[xyzXYZ]$/.test(k)) { const a = k.toLowerCase(); if (d.axis === a) d.local = !d.local; else { d.axis = a; d.local = false; } d.lock = null; d.t0 = undefined; E.applyDescReset(d); E.modalMove(E.lastMouse.x, E.lastMouse.y); return true; }
            if (/^[0-9.\-]$/.test(k)) { d.num += k; E.modalMove(E.lastMouse.x, E.lastMouse.y); return true; } if (k === 'Backspace') { d.num = d.num.slice(0, -1); E.modalMove(E.lastMouse.x, E.lastMouse.y); return true; }
            return true;
        };
        E.applyDescReset = function (d) { if (d.edit) emRestore(); else d.items.forEach(it => { it.o.position.copy(it.loc.p); it.o.quaternion.copy(it.loc.q); it.o.scale.copy(it.loc.s); }); };
        E.endModal = function (cancel) {
            const d = E.modal; if (!d) return; E.modal = null; if (cancel || !d.desc) { E.applyDescReset(d); if (d.edit) emCommitGeo(E.em, false); E.dirty = true; E.emit('modal', null); return; }
            if (d.edit) { emCommitGeo(E.em, false); E.pushUndo('Düzenle'); } else { if (E.autoKey) E.roots().forEach(o => E.key(o, ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'])); E.pushUndo({ g: 'Taşı', r: 'Döndür', s: 'Ölçekle' }[d.kind]); }
            E.emit('modal', null); E.emit('xform');
        };

        E.deleteSel = function () { const r = E.roots(); if (!r.length) return; r.forEach(o => { if (o.parent) o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.userData.helper) m.geometry.dispose(); }); if (E.activeCam === o) E.activeCam = null; if (E.camView === o) E.camView = null; }); E.select([]); E.emit('tree'); E.pushUndo('Sil'); };
        E.cloneObj = function (o, deep) {
            let c;
            if (o.userData.kind === 'mesh') { const ud = o.userData; c = E.meshOf(E.uniqueName(o.name), ud.base.p, ud.base.u, o.material, { mods: JSON.parse(JSON.stringify(ud.mods)), smooth: ud.smooth, uvs: ud.uvs, prim: ud.prim ? JSON.parse(JSON.stringify(ud.prim)) : null, phys: Object.assign({}, ud.phys) }); }
            else if (o.userData.kind === 'light') { c = E.addLight(o.userData.lk, JSON.parse(JSON.stringify(o.userData.ls)), true); c.name = E.uniqueName(o.name); }
            else if (o.userData.kind === 'camera') { const saved = E.activeCam; c = E.addCamera(JSON.parse(JSON.stringify(o.userData.cs))); E.activeCam = saved; E.hist.pop(); E.hi--; c.parent.remove(c); c.name = E.uniqueName(o.name); }
            else c = E.addEmpty(o.userData.kind, E.uniqueName(o.name));
            c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.visible = o.visible; c.userData.tracks = JSON.parse(JSON.stringify(o.userData.tracks || {})); c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow;
            o.children.forEach(ch => { if (ch.userData.id && deep !== false) { const cc = E.cloneObj(ch); c.add(cc); } }); return c;
        };
        E.duplicate = function () { const r = E.roots(); if (!r.length) return []; const nw = r.map(o => { const c = E.cloneObj(o); (o.parent || content).add(c); return c; }); E.select(nw); E.emit('tree'); E.pushUndo('Çoğalt'); return nw; };
        E.copy = function () { E.clip = E.roots().map(o => { E.exitModesKeep; return { o }; }); E.clipSnap = E.roots().map(o => o); };
        E.paste = function () { if (!E.clipSnap || !E.clipSnap.length) return; const nw = E.clipSnap.filter(o => o.parent).map(o => { const c = E.cloneObj(o); content.add(c); c.position.add(new V3(.3, 0, .3)); return c; }); E.select(nw); E.emit('tree'); E.pushUndo('Yapıştır'); };
        E.group = function () { const r = E.roots(); if (!r.length) return; const g = E.addEmpty('group'); g.position.copy(E.getPivot()); content.add(g); g.updateMatrixWorld(true); r.forEach(o => { g.attach(o); }); E.select([g]); E.emit('tree'); E.pushUndo('Grupla'); };
        E.ungroup = function () { E.roots().forEach(o => { if (o.userData.kind === 'group' || o.userData.kind === 'empty') { const kids = o.children.filter(c => c.userData.id); kids.forEach(k => content.attach(k)); content.remove(o); } else if (o.parent !== content) content.attach(o); }); E.select([]); E.emit('tree'); E.pushUndo('Gruptan çıkar'); };
        E.parentTo = function (child, par) { if (!par || child === par) return; let p = par; while (p) { if (p === child) return; p = p.parent; } par.updateWorldMatrix(true, false); par.attach(child); E.emit('tree'); };
        E.parentSel = function () { if (E.selected.length < 2 || !E.active) return; E.roots().filter(o => o !== E.active).forEach(o => E.parentTo(o, E.active)); E.pushUndo('Ebeveyn yap'); };
        E.setVisible = (o, v) => { o.userData.hid = !v; o.visible = v; E.emit('tree'); E.dirty = true; };
        E.hideSel = function (inv) { const keep = new Set(E.selected); E.all().forEach(o => { if (inv ? !keep.has(o) : keep.has(o)) { o.visible = false; o.userData.hid = true; } }); E.select([]); E.emit('tree'); E.pushUndo('Gizle'); };
        E.showAll = function () { E.all().forEach(o => { o.visible = true; o.userData.hid = false; }); E.setShading(E.shading); E.emit('tree'); E.pushUndo('Hepsini göster'); };
        E.invertSel = function () { const s = new Set(E.selected); E.select(E.all(o => !s.has(o) && !E.isHidden(o) && !E.isLocked(o))); };
        E.rename = (o, n) => { o.name = n; E.emit('tree'); };
        E.origin = function (mode) {
            E.roots().forEach(o => { if (o.userData.kind !== 'mesh') return; o.updateWorldMatrix(true, false); const p = o.userData.base.p, bb = B.bbox(p); let c = new V3((bb.mn[0] + bb.mx[0]) / 2, (bb.mn[1] + bb.mx[1]) / 2, (bb.mn[2] + bb.mx[2]) / 2); if (mode === 'bottom') c.y = bb.mn[1]; if (mode === 'cursor') c = o.worldToLocal(E.cursor.clone()); const np = Float32Array.from(p); for (let i = 0; i < np.length; i += 3) { np[i] -= c.x; np[i + 1] -= c.y; np[i + 2] -= c.z; } const wc = o.localToWorld(c.clone()); E.setBase(o, np, o.userData.base.u, true); o.position.copy(o.parent ? o.parent.worldToLocal(wc) : wc); o.children.forEach(ch => { if (ch.userData.id) ch.position.sub(c); }); });
            E.pushUndo('Orijin'); E.dirty = true;
        };
        E.applyTransform = function () { E.roots().forEach(o => { if (o.userData.kind !== 'mesh') return; o.updateWorldMatrix(true, false); const M = new T.Matrix4().compose(new V3(), o.quaternion, o.scale), p = Float32Array.from(o.userData.base.p), v = new V3(); for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z; } o.userData.mods.forEach(m => { }); E.setBase(o, p, null); o.quaternion.identity(); o.scale.set(1, 1, 1); }); E.pushUndo('Dönüşümü uygula'); E.dirty = true; };
        E.dropToGround = function () { E.roots().forEach(o => { const b = new T.Box3().setFromObject(o); if (!b.isEmpty()) o.position.y -= b.min.y - (o.parent ? 0 : 0); }); E.pushUndo('Yere oturt'); E.dirty = true; };
        E.centerSel = function () { E.roots().forEach(o => { o.position.set(0, o.position.y, 0); }); E.pushUndo('Ortala'); E.dirty = true; };
        E.mirrorObj = function (ax) { E.roots().forEach(o => { o.scale[ax] *= -1; }); E.pushUndo('Aynala'); E.dirty = true; };
        E.align = function (ax, mode) { const r = E.roots(); if (r.length < 2) return; const bs = r.map(o => new T.Box3().setFromObject(o)); const v = mode === 'min' ? Math.min(...bs.map(b => b.min[ax])) : mode === 'max' ? Math.max(...bs.map(b => b.max[ax])) : bs.reduce((a, b) => a + (b.min[ax] + b.max[ax]) / 2, 0) / bs.length; r.forEach((o, i) => { const b = bs[i], cur = mode === 'min' ? b.min[ax] : mode === 'max' ? b.max[ax] : (b.min[ax] + b.max[ax]) / 2; o.position[ax] += v - cur; }); E.pushUndo('Hizala'); E.dirty = true; };
        E.distribute = function (ax) { const r = E.roots().slice().sort((a, b) => a.position[ax] - b.position[ax]); if (r.length < 3) return; const a = r[0].position[ax], b = r[r.length - 1].position[ax]; r.forEach((o, i) => o.position[ax] = a + (b - a) * i / (r.length - 1)); E.pushUndo('Dağıt'); E.dirty = true; };
        E.setMaterial = function (objs, m) { objs.forEach(o => o.traverse(x => { if (x.isMesh && x.userData.kind === 'mesh') x.material = m; })); E.emit('mat', m); E.pushUndo('Malzeme'); E.dirty = true; };
        E.joinSel = function () { const ms = E.roots().filter(o => o.userData.kind === 'mesh'); if (ms.length < 2) return; const act = E.active && E.active.userData.kind === 'mesh' ? E.active : ms[0]; act.updateWorldMatrix(true, false); const inv = new T.Matrix4().copy(act.matrixWorld).invert(), arr = []; ms.forEach(o => { o.updateWorldMatrix(true, false); const M = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), v = new V3(), g = o === act ? o.userData.base.p : o.userData.base.p; const mm = o === act ? new T.Matrix4() : M; for (let i = 0; i < g.length; i += 3) { v.set(g[i], g[i + 1], g[i + 2]).applyMatrix4(mm); arr.push(v.x, v.y, v.z); } }); ms.forEach(o => { if (o !== act) o.parent.remove(o); }); E.setBase(act, Float32Array.from(arr), null); E.select([act]); E.emit('tree'); E.pushUndo('Birleştir'); };
        E.boolean = function (op) { const a = E.active, b = E.selected.find(o => o !== a && o.userData.kind === 'mesh'); if (!a || !b || a.userData.kind !== 'mesh') return false; const w = o => { o.updateWorldMatrix(true, false); const g = o.geometry.attributes.position.array, out = new Float32Array(g.length), v = new V3(); for (let i = 0; i < g.length; i += 3) { v.set(g[i], g[i + 1], g[i + 2]).applyMatrix4(o.matrixWorld); out.set([v.x, v.y, v.z], i); } return out; }; const res = B.csg(op, w(a), w(b)); if (!res.length) return false; const m = E.meshOf(E.uniqueName(a.name + '_' + op), res, null, a.material); content.add(m); E.origin2(m); [a, b].forEach(o => o.parent.remove(o)); E.select([m]); E.emit('tree'); E.pushUndo('Boolean'); return true; };
        E.origin2 = function (m) { const p = m.userData.base.p, bb = B.bbox(p), c = [(bb.mn[0] + bb.mx[0]) / 2, (bb.mn[1] + bb.mx[1]) / 2, (bb.mn[2] + bb.mx[2]) / 2]; const q = Float32Array.from(p); for (let i = 0; i < q.length; i += 3) { q[i] -= c[0]; q[i + 1] -= c[1]; q[i + 2] -= c[2]; } m.position.set(c[0], c[1], c[2]); E.setBase(m, q, null); };
        E.separateParts = function () { const o = E.active; if (!o || o.userData.kind !== 'mesh') return; const p = o.userData.base.p, w = B.weld(p), nt = p.length / 9, par = Array.from({ length: w.n }, (_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }; for (let t = 0; t < nt; t++) { const a = find(w.ids[t * 3]), b = find(w.ids[t * 3 + 1]), c = find(w.ids[t * 3 + 2]); par[b] = a; par[c] = a; } const groups = new Map(); for (let t = 0; t < nt; t++) { const r = find(w.ids[t * 3]); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(t); } if (groups.size < 2) return; const res = []; groups.forEach(ts => { const arr = []; ts.forEach(t => arr.push(...p.subarray(t * 9, t * 9 + 9))); const m = E.meshOf(E.uniqueName(o.name), Float32Array.from(arr), null, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); (o.parent || content).add(m); res.push(m); }); o.parent.remove(o); E.select(res); E.emit('tree'); E.pushUndo('Parçalara ayır'); };

        function links(s) { const n = s.w.n, N = s.w.ids.length; s.head = new Int32Array(n).fill(-1); s.nxt = new Int32Array(N).fill(-1); for (let i = N - 1; i >= 0; i--) { const id = s.w.ids[i]; s.nxt[i] = s.head[id]; s.head[id] = i; } s.mm = null; s.et = null; }
        function setVert(s, id, v) { s.w.pos[id * 3] = v.x; s.w.pos[id * 3 + 1] = v.y; s.w.pos[id * 3 + 2] = v.z; for (let i = s.head[id]; i >= 0; i = s.nxt[i]) { s.p[i * 3] = v.x; s.p[i * 3 + 1] = v.y; s.p[i * 3 + 2] = v.z; } }
        function mirrorId(s, id) { if (!s.mm) { s.mm = new Int32Array(s.w.n).fill(-1); const m = new Map(); for (let i = 0; i < s.w.n; i++) m.set(B.keyOf(s.w.pos[i * 3], s.w.pos[i * 3 + 1], s.w.pos[i * 3 + 2]), i); for (let i = 0; i < s.w.n; i++) { const k = m.get(B.keyOf(-s.w.pos[i * 3], s.w.pos[i * 3 + 1], s.w.pos[i * 3 + 2])); if (k !== undefined) s.mm[i] = k; } } return s.mm[id]; }
        function edgeTris(s) { if (s.et) return s.et; const m = new Map(), ids = s.w.ids; for (let t = 0; t < ids.length / 3; t++) for (let k = 0; k < 3; k++) { const a = ids[t * 3 + k], b = ids[t * 3 + (k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; let e = m.get(key); if (!e) m.set(key, e = []); e.push(t); } return s.et = m; }
        function emGeo(em, full) {
            const g = em.o.geometry, ud = em.o.userData;
            if (full || !g.attributes.position || g.attributes.position.count !== em.p.length / 3) { const old = g; em.o.geometry = B.build(em.p, em.u && em.u.length === em.p.length / 3 * 2 ? em.u : null, ud.smooth, ud.uvs); old.dispose(); }
            else { g.attributes.position.array.set(em.p); g.attributes.position.needsUpdate = true; g.attributes.normal.array.set(B.normals(em.p, ud.smooth, em.w)); g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); }
            ud.dirtyOutline = true;
        }
        let emThrottle = 0;
        function emCommitGeo(em, live) { if (live) { const t = performance.now(); if (em.p.length > 9 * 30000 && t - emThrottle < 60) { emOverlayPos(em); return; } emThrottle = t; } emGeo(em, false); emOverlayPos(em); if (!live) { em.cW = Float32Array.from(em.w.pos); em.cP = Float32Array.from(em.p); em.changed = true; } E.dirty = true; }
        function emRestore() { const em = E.em; if (!em) return; em.w.pos.set(em.cW); em.p.set(em.cP); emGeo(em, false); emOverlayPos(em); E.dirty = true; }
        function emOverlayBuild(em) {
            if (em.grp) { em.o.remove(em.grp); em.grp.traverse(x => x.geometry && x.geometry.dispose()); }
            const grp = new T.Group(); grp.userData.helper = true; grp.userData.overlay = true; const n = em.w.n;
            const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(em.w.pos, 3)); pg.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
            em.pts = new T.Points(pg, new T.PointsMaterial({ size: E.touch ? 11 : 8, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true })); em.pts.renderOrder = 20; em.pts.frustumCulled = false;
            const es = edgeTris(em), ec = es.size, la = new Float32Array(ec * 6), lc = new Float32Array(ec * 6); em.ea = new Int32Array(ec * 2); let i = 0; es.forEach((_, key) => { const [a, b] = key.split('_').map(Number); em.ea[i * 2] = a; em.ea[i * 2 + 1] = b; i++; });
            const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(la, 3)); lg.setAttribute('color', new T.BufferAttribute(lc, 3));
            em.lines = new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: .85 })); em.lines.renderOrder = 15; em.lines.frustumCulled = false;
            em.fm = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: .38, depthTest: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); em.fm.renderOrder = 10; em.fm.frustumCulled = false;
            grp.add(em.fm, em.lines, em.pts); em.o.add(grp); em.grp = grp; emOverlayPos(em); emOverlayCol(em);
        }
        function emOverlayPos(em) {
            if (!em.lines) return; const la = em.lines.geometry.attributes.position.array, P = em.w.pos; for (let i = 0; i < em.ea.length / 2; i++) { const a = em.ea[i * 2], b = em.ea[i * 2 + 1]; la[i * 6] = P[a * 3]; la[i * 6 + 1] = P[a * 3 + 1]; la[i * 6 + 2] = P[a * 3 + 2]; la[i * 6 + 3] = P[b * 3]; la[i * 6 + 4] = P[b * 3 + 1]; la[i * 6 + 5] = P[b * 3 + 2]; }
            em.lines.geometry.attributes.position.needsUpdate = true; em.pts.geometry.attributes.position.needsUpdate = true; em.pts.geometry.computeBoundingSphere(); em.lines.geometry.computeBoundingSphere(); em.faceDirty = true;
            if (em.faceDirty) { const ts = emSelTris(em), fp = new Float32Array(ts.length * 9); ts.forEach((t, k) => fp.set(em.p.subarray(t * 9, t * 9 + 9), k * 9)); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); em.fm.geometry.dispose(); em.fm.geometry = fg; em.faceDirty = false; }
        }
        function emOverlayCol(em) {
            const pc = em.pts.geometry.attributes.color.array, n = em.w.n; for (let i = 0; i < n; i++) { const s = em.vs.has(i); pc[i * 3] = s ? 1 : .72; pc[i * 3 + 1] = s ? .6 : .8; pc[i * 3 + 2] = s ? .1 : 1; } em.pts.geometry.attributes.color.needsUpdate = true;
            const lc = em.lines.geometry.attributes.color.array; for (let i = 0; i < em.ea.length / 2; i++) { const s = em.vs.has(em.ea[i * 2]) && em.vs.has(em.ea[i * 2 + 1]); const c = s ? [1, .66, .15] : [.32, .38, .62]; for (let k = 0; k < 2; k++) lc.set(c, i * 6 + k * 3); } em.lines.geometry.attributes.color.needsUpdate = true;
            em.pts.visible = E.selMode !== 'face'; em.faceDirty = true; emOverlayPos(em); E.dirty = true;
        }
        function emSelTris(em) { const r = [], ids = em.w.ids, vs = em.vs; if (!vs.size) return r; for (let t = 0; t < ids.length / 3; t++) if (vs.has(ids[t * 3]) && vs.has(ids[t * 3 + 1]) && vs.has(ids[t * 3 + 2])) r.push(t); return r; }
        E.enterEdit = function (o) {
            o = o || E.active; if (!o || o.userData.kind !== 'mesh') return false; E.exitModes(true); const ud = o.userData;
            const p = Float32Array.from(ud.base.p), em = { o, p, u: ud.base.u ? Float32Array.from(ud.base.u) : null, w: B.weld(p), vs: new Set(), changed: false }; links(em); em.cW = Float32Array.from(em.w.pos); em.cP = Float32Array.from(em.p);
            E.em = em; E.mode = 'edit'; E.select([o]); emGeo(em, true); emOverlayBuild(em); E.refreshSelVis(); E.emit('mode', 'edit'); E.dirty = true; return true;
        };
        E.exitEdit = function (commit) {
            const em = E.em; if (!em) return; E.em = null; E.mode = 'object'; em.o.remove(em.grp); em.grp.traverse(x => x.geometry && x.geometry.dispose()); const ud = em.o.userData;
            if (commit && em.changed) { ud.base = { p: em.p, u: em.u }; if (em.topo) ud.prim = null; } E.rebuild(em.o); E.refreshSelVis(); E.emit('mode', 'object'); if (commit && em.changed) E.pushUndo('Mesh düzenle'); E.dirty = true;
        };
        E.exitModes = function (commit) { if (E.em) E.exitEdit(commit); if (E.sc) E.exitSculpt(commit); E.modal = null; E.drag = null; };
        E.setMode = function (m) { if (m === E.mode) return; if (m === 'object') E.exitModes(true); else if (m === 'edit') { if (!E.enterEdit()) return; } else if (m === 'sculpt') { if (!E.enterSculpt()) return; } E.emit('mode', E.mode); };
        E.setSelMode = m => { E.selMode = m; const em = E.em; if (em) { if (m === 'face') { const ts = emSelTris(em); const nv = new Set(); ts.forEach(t => { for (let k = 0; k < 3; k++) nv.add(em.w.ids[t * 3 + k]); }); em.vs = nv; } emOverlayCol(em); } E.emit('selmode', m); };
        function quadOf(em, t) {
            const es = edgeTris(em), ids = em.w.ids, nrm = tt => { const o = tt * 9, p = em.p, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
            const n0 = nrm(t); let best = null, bl = -1;
            for (let k = 0; k < 3; k++) { const a = ids[t * 3 + k], b = ids[t * 3 + (k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a, nb = (es.get(key) || []).find(x => x !== t); if (nb === undefined) continue; const n1 = nrm(nb); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < .9995) continue; const u = new Set([ids[t * 3], ids[t * 3 + 1], ids[t * 3 + 2], ids[nb * 3], ids[nb * 3 + 1], ids[nb * 3 + 2]]); if (u.size !== 4) continue; const l = Math.hypot(em.w.pos[a * 3] - em.w.pos[b * 3], em.w.pos[a * 3 + 1] - em.w.pos[b * 3 + 1], em.w.pos[a * 3 + 2] - em.w.pos[b * 3 + 2]); if (l > bl) { bl = l; best = nb; } }
            return best === null ? [t] : [t, best];
        }
        E.emPick = function (cx, cy, add) {
            const em = E.em; if (!em) return; const r = E.rect(), mw = em.o.matrixWorld, s = new T.Vector2(), mx = cx - r.left, my = cy - r.top, th = E.touch ? 26 : 14; let found = null;
            if (E.selMode === 'vertex') { let bd = th; for (let i = 0; i < em.w.n; i++) { tmpV.fromArray(em.w.pos, i * 3).applyMatrix4(mw); E.screenOf(tmpV, s); if (s.z > 1) continue; const d = Math.hypot(s.x - mx, s.y - my); if (d < bd) { bd = d; found = [i]; } } }
            else if (E.selMode === 'edge') { let bd = th; const a = new T.Vector2(), b = new T.Vector2(); for (let i = 0; i < em.ea.length / 2; i++) { E.screenOf(tmpV.fromArray(em.w.pos, em.ea[i * 2] * 3).applyMatrix4(mw), a); E.screenOf(tmpV.fromArray(em.w.pos, em.ea[i * 2 + 1] * 3).applyMatrix4(mw), b); if (a.z > 1 || b.z > 1) continue; const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1; let t = ((mx - a.x) * dx + (my - a.y) * dy) / l2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(a.x + dx * t - mx, a.y + dy * t - my); if (d < bd) { bd = d; found = [em.ea[i * 2], em.ea[i * 2 + 1]]; } } }
            else { E.setRay(cx, cy); const h = ray.intersectObject(em.o, false); if (h.length && h[0].faceIndex !== undefined) { const ts = quadOf(em, h[0].faceIndex); found = []; ts.forEach(t => { for (let k = 0; k < 3; k++) found.push(em.w.ids[t * 3 + k]); }); } }
            if (!add) em.vs = new Set(); if (found) { const all = found.every(i => em.vs.has(i)); found.forEach(i => { if (add && all) em.vs.delete(i); else em.vs.add(i); }); } emOverlayCol(em); E.emit('emsel');
        };
        E.emBox = function (x0, y0, x1, y1, add) {
            const em = E.em; if (!em) return; const r = E.rect(), xa = Math.min(x0, x1) - r.left, xb = Math.max(x0, x1) - r.left, ya = Math.min(y0, y1) - r.top, yb = Math.max(y0, y1) - r.top, s = new T.Vector2(); if (!add) em.vs = new Set(); const mw = em.o.matrixWorld;
            const inside = new Uint8Array(em.w.n); for (let i = 0; i < em.w.n; i++) { E.screenOf(tmpV.fromArray(em.w.pos, i * 3).applyMatrix4(mw), s); inside[i] = s.z < 1 && s.x >= xa && s.x <= xb && s.y >= ya && s.y <= yb ? 1 : 0; }
            if (E.selMode === 'face') { for (let t = 0; t < em.w.ids.length / 3; t++) { const a = em.w.ids[t * 3], b = em.w.ids[t * 3 + 1], c = em.w.ids[t * 3 + 2]; if (inside[a] && inside[b] && inside[c]) { em.vs.add(a); em.vs.add(b); em.vs.add(c); } } } else for (let i = 0; i < em.w.n; i++) if (inside[i]) em.vs.add(i);
            emOverlayCol(em); E.emit('emsel');
        };
        E.emSel = function (what) { const em = E.em; if (!em) return; if (what === 'all') for (let i = 0; i < em.w.n; i++) em.vs.add(i); else if (what === 'none') em.vs.clear(); else if (what === 'inv') { const n = new Set(); for (let i = 0; i < em.w.n; i++) if (!em.vs.has(i)) n.add(i); em.vs = n; } else if (what === 'grow') { const n = new Set(em.vs); for (let t = 0; t < em.w.ids.length / 3; t++) { const a = em.w.ids[t * 3], b = em.w.ids[t * 3 + 1], c = em.w.ids[t * 3 + 2]; if (em.vs.has(a) || em.vs.has(b) || em.vs.has(c)) { n.add(a); n.add(b); n.add(c); } } em.vs = n; } else if (what === 'linked') { const n = new Set(em.vs); let ch = true; while (ch) { ch = false; for (let t = 0; t < em.w.ids.length / 3; t++) { const a = em.w.ids[t * 3], b = em.w.ids[t * 3 + 1], c = em.w.ids[t * 3 + 2]; if ((n.has(a) || n.has(b) || n.has(c)) && !(n.has(a) && n.has(b) && n.has(c))) { n.add(a); n.add(b); n.add(c); ch = true; } } } em.vs = n; } emOverlayCol(em); E.emit('emsel'); };
        function emTopo(newP, selTris) {
            const em = E.em; em.p = newP; em.u = null; em.w = B.weld(newP); links(em); em.vs = new Set(); (selTris || []).forEach(t => { for (let k = 0; k < 3; k++) em.vs.add(em.w.ids[t * 3 + k]); }); em.topo = true; em.changed = true; emGeo(em, true); emOverlayBuild(em); emOverlayCol(em); em.cW = Float32Array.from(em.w.pos); em.cP = Float32Array.from(em.p); E.emit('emsel'); E.dirty = true; E.pushUndoEdit();
        }
        E.pushUndoEdit = function () { const em = E.em; if (!em) return;  const ud = em.o.userData, ob = ud.base; ud.base = { p: Float32Array.from(em.p), u: em.u }; E.pushUndoRaw('Mesh düzenle'); ud.base = ob; };
        E.pushUndoRaw = function (label) { const keep = E.mode; E.pushUndo(label); };
        E.emExtrude = function (dist) { const em = E.em; if (!em) return; const ts = emSelTris(em); if (!ts.length) return; const r = B.extrude(em.p, ts, 0, 0); emTopo(r.p, r.sel);  const nrm = new V3(); r.sel.forEach(t => { const o = t * 9, p = r.p, a = new V3(p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]), b = new V3(p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]); nrm.add(a.cross(b)); }); nrm.transformDirection(em.o.matrixWorld).normalize(); if (dist === undefined) E.startModal('g', { vec: nrm.lengthSq() ? nrm : null }); else { E.startModal('g', { vec: nrm }); E.modal.num = String(dist); E.modalMove(E.lastMouse ? E.lastMouse.x : 0, E.lastMouse ? E.lastMouse.y : 0); E.endModal(false); } };
        E.emInset = function (amt) { const em = E.em; if (!em) return; const ts = emSelTris(em); if (!ts.length) return; const r = B.extrude(em.p, ts, 0, amt == null ? .25 : amt); emTopo(r.p, r.sel); };
        E.emDelete = function () { const em = E.em; if (!em) return; let ts = emSelTris(em); if (!ts.length && em.vs.size) { ts = []; for (let t = 0; t < em.w.ids.length / 3; t++) if (em.vs.has(em.w.ids[t * 3]) || em.vs.has(em.w.ids[t * 3 + 1]) || em.vs.has(em.w.ids[t * 3 + 2])) ts.push(t); } if (!ts.length) return; emTopo(B.deleteTris(em.p, ts), []); };
        E.emSubdivide = function () { const em = E.em; if (!em) return; const ts = emSelTris(em); if (!ts.length) { emTopo(B.subdivide(em.p), []); return; } emTopo(B.subdivideSel(em.p, ts), []); };
        E.emFlip = function () { const em = E.em; if (!em) return; const ts = emSelTris(em); emTopo(B.flipTris(em.p, ts.length ? ts : null), ts); };
        E.emMerge = function (d) { const em = E.em; if (!em) return; emTopo(B.mergeByDist(em.p, d || .01), []); };
        E.emSmooth = function (it) { const em = E.em; if (!em) return; const np = B.smooth(em.p, it || 2, .5, -.53, em.vs.size ? em.vs : null); for (let i = 0; i < em.w.n; i++) setVert(em, i, tmpV.fromArray(np, em.head[i] * 3)); emCommitGeo(em, false); E.pushUndoEdit(); };
        E.emSeparate = function () { const em = E.em; if (!em) return; const ts = emSelTris(em); if (!ts.length) return; const arr = []; ts.forEach(t => arr.push(...em.p.subarray(t * 9, t * 9 + 9))); const o = em.o, m = E.meshOf(E.uniqueName(o.name), Float32Array.from(arr), null, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); (o.parent || content).add(m); emTopo(B.deleteTris(em.p, ts), []); E.emit('tree'); };
        E.emSetShade = function (a) { const em = E.em || null; const o = E.active; if (!o) return; o.userData.smooth = a; if (em) emGeo(em, true); else E.rebuild(o); E.pushUndo('Gölgelendirme'); };

        E.sc = null; E.brush = { type: 'draw', r: .45, str: .5, inv: false, falloff: 'smooth', sym: false };
        E.BRUSHES = { draw: 'Çiz', clay: 'Kil', inflate: 'Şişir', smooth: 'Yumuşat', flatten: 'Düzleştir', pinch: 'Sıkıştır', crease: 'Çatlak', grab: 'Tut / Çek' };
        E.enterSculpt = function (o) {
            o = o || E.active; if (!o || o.userData.kind !== 'mesh') return false; E.exitModes(true); const ud = o.userData; let p = Float32Array.from(ud.base.p);
            if (p.length / 9 < 2500) { for (let i = 0; i < 4 && p.length / 9 < 6000; i++) p = B.smooth(B.subdivide(p), 1, .3, -.32); ud.base = { p, u: null }; ud.prim = null; }
            const sc = { o, p, u: ud.base.u && ud.base.u.length === p.length / 3 * 2 ? Float32Array.from(ud.base.u) : null, w: B.weld(p), changed: false }; links(sc); const N = sc.w.n, cnt = new Int32Array(N + 1), pairs = []; for (let t = 0; t < sc.w.ids.length; t += 3) for (let k = 0; k < 3; k++) { const a = sc.w.ids[t + k], b = sc.w.ids[t + (k + 1) % 3]; pairs.push(a, b, b, a); } for (let i = 0; i < pairs.length; i += 2) cnt[pairs[i] + 1]++; for (let i = 0; i < N; i++) cnt[i + 1] += cnt[i]; const f = Int32Array.from(cnt), adj = new Int32Array(pairs.length / 2); for (let i = 0; i < pairs.length; i += 2) adj[f[pairs[i]]++] = pairs[i + 1]; sc.cnt = cnt; sc.adj = adj;
            E.sc = sc; E.mode = 'sculpt'; E.select([o]); const old = o.geometry; o.geometry = B.build(sc.p, sc.u, ud.smooth, ud.uvs); old.dispose(); if (!E.brushRing) { E.brushRing = new T.Mesh(new T.RingGeometry(.96, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthTest: false, side: T.DoubleSide })); E.brushRing.renderOrder = 30; E.brushRing.userData.helper = true; scene.add(E.brushRing); } E.brushRing.visible = false; E.refreshSelVis(); E.emit('mode', 'sculpt'); E.dirty = true; return true;
        };
        E.exitSculpt = function (commit) { const sc = E.sc; if (!sc) return; E.sc = null; E.mode = 'object'; if (E.brushRing) E.brushRing.visible = false; const ud = sc.o.userData; if (commit && sc.changed) { ud.base = { p: sc.p, u: sc.u }; ud.prim = null; } E.rebuild(sc.o); E.refreshSelVis(); E.emit('mode', 'object'); if (commit && sc.changed) E.pushUndo('Heykel'); E.dirty = true; };
        E.sculptSubdivide = function () { const sc = E.sc; if (!sc) return; const o = sc.o; E.exitSculpt(true); const p = B.smooth(B.subdivide(o.userData.base.p), 1, .3, -.32); o.userData.base = { p, u: null }; o.userData.prim = null; E.rebuild(o); E.enterSculpt(o); E.pushUndo('Alt böl'); };
        let scNormTime = 0;
        function scRefreshNormals(force) { const sc = E.sc, t = performance.now(); if (!force && t - scNormTime < 45) return; scNormTime = t; const g = sc.o.geometry; g.attributes.position.array.set(sc.p); g.attributes.position.needsUpdate = true; g.attributes.normal.array.set(B.normals(sc.p, sc.o.userData.smooth, sc.w)); g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); sc.o.userData.dirtyOutline = true; E.dirty = true; }
        function fall(d, r) { const t = 1 - d / r; if (t <= 0) return 0; return E.brush.falloff === 'linear' ? t : E.brush.falloff === 'sharp' ? t * t * t : t * t * (3 - 2 * t); }
        function dab(H, N, str, rl) {
            const sc = E.sc, b = E.brush, P = sc.w.pos, n = sc.w.n, sgn = b.inv ? -1 : 1, v = new V3(), nn = new V3(), r2 = rl * rl; const idx = [], wts = [];
            for (let i = 0; i < n; i++) { const dx = P[i * 3] - H.x, dy = P[i * 3 + 1] - H.y, dz = P[i * 3 + 2] - H.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r2) { idx.push(i); wts.push(fall(Math.sqrt(d2), rl)); } }
            if (!idx.length) return; let vn = null; if (b.type === 'inflate' || b.type === 'crease') vn = B.normals(sc.p, true, sc.w);
            const out = []; idx.forEach((id, k) => {
                const w = wts[k] * str; v.fromArray(P, id * 3);
                switch (b.type) {
                    case 'draw': v.addScaledVector(N, w * rl * .12 * sgn); break;
                    case 'clay': { v.addScaledVector(N, w * rl * .08 * sgn); const d = v.clone().sub(H).dot(N); v.addScaledVector(N, -d * w * .3); break; }
                    case 'inflate': nn.set(vn[sc.head[id] * 3], vn[sc.head[id] * 3 + 1], vn[sc.head[id] * 3 + 2]); v.addScaledVector(nn, w * rl * .12 * sgn); break;
                    case 'smooth': { let x = 0, y = 0, z = 0; const c = sc.cnt[id + 1] - sc.cnt[id]; if (!c) break; for (let q = sc.cnt[id]; q < sc.cnt[id + 1]; q++) { const j = sc.adj[q]; x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; } v.x += (x / c - v.x) * w * .7; v.y += (y / c - v.y) * w * .7; v.z += (z / c - v.z) * w * .7; break; }
                    case 'flatten': { const d = v.clone().sub(H).dot(N); v.addScaledVector(N, -d * w * .6); break; }
                    case 'pinch': { const t = H.clone().sub(v); t.addScaledVector(N, -t.dot(N)); v.addScaledVector(t, w * .25 * sgn); break; }
                    case 'crease': { const t = H.clone().sub(v); t.addScaledVector(N, -t.dot(N)); v.addScaledVector(t, w * .2).addScaledVector(N, -w * rl * .08 * sgn); break; }
                }
                out.push([id, v.clone()]);
            }); out.forEach(o => setVert(sc, o[0], o[1])); sc.changed = true;
        }
        E.sculptHit = function (cx, cy) { const sc = E.sc; if (!sc) return null; E.setRay(cx, cy); const h = ray.intersectObject(sc.o, false); if (!h.length) { if (E.brushRing) E.brushRing.visible = false; return null; } const o = sc.o, H = o.worldToLocal(h[0].point.clone()), fnl = h[0].face.normal.clone(); const hh = h[0]; if (E.brushRing) { const sca = o.scale.x; E.brushRing.visible = true; E.brushRing.position.copy(h[0].point); E.brushRing.scale.setScalar(E.brush.r); const nw = fnl.clone().transformDirection(o.matrixWorld); E.brushRing.quaternion.setFromUnitVectors(new V3(0, 0, 1), nw); E.brushRing.position.addScaledVector(nw, .003); E.dirty = true; } return { H, N: fnl, wp: h[0].point }; };
        E.sculptStart = function (cx, cy) {
            const h = E.sculptHit(cx, cy); if (!h) return false; const sc = E.sc, rl = E.brush.r / ((sc.o.scale.x + sc.o.scale.y + sc.o.scale.z) / 3); sc.stroke = { last: h.H.clone(), rl, hits: 0, wp0: h.wp.clone() };
            if (E.brush.type === 'grab') { const st = sc.stroke; st.grab = []; const P = sc.w.pos; for (let i = 0; i < sc.w.n; i++) { const d = Math.hypot(P[i * 3] - h.H.x, P[i * 3 + 1] - h.H.y, P[i * 3 + 2] - h.H.z); if (d < rl) st.grab.push([i, new V3().fromArray(P, i * 3), fall(d, rl)]); } st.plane = new T.Plane().setFromNormalAndCoplanarPoint(E.viewCam().getWorldDirection(new V3()).negate(), h.wp); } else { dab(h.H, h.N.clone(), E.brush.str, rl); if (E.brush.sym) dab(new V3(-h.H.x, h.H.y, h.H.z), new V3(-h.N.x, h.N.y, h.N.z), E.brush.str, rl); scRefreshNormals(true); }
            return true;
        };
        E.sculptMove = function (cx, cy) {
            const sc = E.sc; if (!sc) return; const st = sc.stroke;
            if (!st) { E.sculptHit(cx, cy); return; }
            if (st.grab) { const r = E.setRay(cx, cy), p = new V3(); if (!r.intersectPlane(st.plane, p)) return; const dl = sc.o.worldToLocal(p.clone()).sub(sc.o.worldToLocal(st.wp0.clone())); st.grab.forEach(g => { const v = g[1].clone().addScaledVector(dl, g[2] * E.brush.str * 1.6); setVert(sc, g[0], v); if (E.brush.sym) { const m = mirrorId(sc, g[0]); if (m >= 0 && m !== g[0]) setVert(sc, m, new V3(-v.x, v.y, v.z)); } }); sc.changed = true; scRefreshNormals(); return; }
            const h = E.sculptHit(cx, cy); if (!h) return; const step = st.rl * .22; if (h.H.distanceTo(st.last) < step) return; const dir = h.H.clone().sub(st.last), n = Math.min(6, Math.floor(dir.length() / step)); for (let i = 1; i <= n; i++) { const hp = st.last.clone().addScaledVector(dir, i / n); dab(hp, h.N.clone(), E.brush.str, st.rl); if (E.brush.sym) dab(new V3(-hp.x, hp.y, hp.z), new V3(-h.N.x, h.N.y, h.N.z), E.brush.str, st.rl); } st.last.copy(h.H); scRefreshNormals();
        };
        E.sculptEnd = function () { const sc = E.sc; if (!sc || !sc.stroke) return; sc.stroke = null; scRefreshNormals(true); const ud = sc.o.userData, ob = ud.base; ud.base = { p: Float32Array.from(sc.p), u: sc.u }; E.pushUndo('Heykel fırçası'); ud.base = ob; };

        E.draw = { r: .04, color: '#ffd166', smooth: true, mode: 'surface' }; let drawPts = null, drawLine = null;
        E.drawStart = function (cx, cy) { drawPts = []; const p = E.drawPoint(cx, cy); if (p) drawPts.push(p); if (!drawLine) { drawLine = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffd166 })); drawLine.frustumCulled = false; drawLine.userData.helper = true; scene.add(drawLine); } drawLine.visible = true; };
        E.drawPoint = function (cx, cy) { if (E.draw.mode === 'surface') { const h = E.pick(cx, cy); if (h && h.obj.isMesh) { const n = h.face ? h.face.normal.clone().transformDirection(h.obj.matrixWorld) : new V3(0, 1, 0); return h.point.clone().addScaledVector(n, E.draw.r * .6); } } const g = E.groundHit(cx, cy, E.cursor.y); if (g) return g; return null; };
        E.drawMove = function (cx, cy) { if (!drawPts) return; const p = E.drawPoint(cx, cy); if (!p) return; const l = drawPts[drawPts.length - 1]; if (l && l.distanceTo(p) < E.draw.r * .8) return; drawPts.push(p); drawLine.geometry.dispose(); drawLine.geometry = new T.BufferGeometry().setFromPoints(drawPts); E.dirty = true; };
        E.drawEnd = function () {
            if (!drawPts) return; const pts = drawPts; drawPts = null; if (drawLine) drawLine.visible = false; if (pts.length < 2) return;
            const cu = new T.CatmullRomCurve3(E.draw.smooth ? pts : pts, false, 'catmullrom', .3), g = new T.TubeGeometry(cu, Math.min(400, pts.length * 3), E.draw.r, 8, false), s = B.toSoup(g); g.dispose();
            const mt = E.makeMat({ color: E.draw.color, roughness: .4, name: 'Kalem' }); const m = E.meshOf(E.uniqueName('Çizgi'), s.p, null, mt); E.origin2(m); E.addToScene(m); E.pushUndo('Çizim');
        };
        E.measurePt = null;
        E.measureClick = function (cx, cy) { const p = E.surfaceHit(cx, cy); if (!p) return; if (!E.measurePt) { E.measurePt = p.clone(); } else { E.rulers.push({ a: E.measurePt.clone(), b: p.clone() }); E.measurePt = null; E.emit('rulers'); E.pushUndo('Ölçü'); } E.dirty = true; };
        E.placeCursor = function (cx, cy) { const p = E.surfaceHit(cx, cy); if (p) { E.cursor.copy(p); E.dirty = true; E.emit('cursor'); } };

        E.CH = { px: 'Konum X', py: 'Konum Y', pz: 'Konum Z', rx: 'Dönme X', ry: 'Dönme Y', rz: 'Dönme Z', sx: 'Ölçek X', sy: 'Ölçek Y', sz: 'Ölçek Z', op: 'Opaklık', cr: 'Renk R', cg: 'Renk G', cb: 'Renk B', li: 'Işık şiddeti', fov: 'FOV' };
        const chGet = (o, c) => { switch (c) { case 'px': return o.position.x; case 'py': return o.position.y; case 'pz': return o.position.z; case 'rx': return o.rotation.x / DEG; case 'ry': return o.rotation.y / DEG; case 'rz': return o.rotation.z / DEG; case 'sx': return o.scale.x; case 'sy': return o.scale.y; case 'sz': return o.scale.z; case 'op': return o.material ? o.material.userData.s.opacity : 1; case 'cr': return o.material ? new T.Color(o.material.userData.s.color).r : 0; case 'cg': return o.material ? new T.Color(o.material.userData.s.color).g : 0; case 'cb': return o.material ? new T.Color(o.material.userData.s.color).b : 0; case 'li': return o.userData.ls ? o.userData.ls.intensity : 0; case 'fov': return o.userData.cs ? o.userData.cs.fov : 50; } return 0; };
        const chSet = (o, c, v) => { switch (c) { case 'px': o.position.x = v; break; case 'py': o.position.y = v; break; case 'pz': o.position.z = v; break; case 'rx': o.rotation.x = v * DEG; break; case 'ry': o.rotation.y = v * DEG; break; case 'rz': o.rotation.z = v * DEG; break; case 'sx': o.scale.x = v; break; case 'sy': o.scale.y = v; break; case 'sz': o.scale.z = v; break; case 'op': if (o.material) { o.material.userData.s.opacity = Math.max(0, Math.min(1, v)); E.dirty = true; o.material.opacity = o.material.userData.s.opacity; o.material.transparent = o.material.opacity < .999; } break; case 'cr': case 'cg': case 'cb': if (o.material) { const col = new T.Color(o.material.userData.s.color); col[{ cr: 'r', cg: 'g', cb: 'b' }[c]] = Math.max(0, Math.min(1, v)); o.material.userData.s.color = '#' + col.getHexString(); o.material.color.copy(col); } break; case 'li': if (o.userData.ls) { o.userData.ls.intensity = v; o.intensity = v; } break; case 'fov': if (o.userData.cs) o.userData.cs.fov = v; break; } };
        const ease = (t, e) => e === 'step' ? 0 : e === 'lin' ? t : e === 'in' ? t * t : e === 'out' ? 1 - (1 - t) * (1 - t) : t * t * (3 - 2 * t);
        E.interp = function (keys, f) { if (!keys.length) return null; if (f <= keys[0][0]) return keys[0][1]; const L = keys[keys.length - 1]; if (f >= L[0]) return L[1]; for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (f >= a[0] && f <= b[0]) return a[1] + (b[1] - a[1]) * ease((f - a[0]) / (b[0] - a[0]), a[2]); } return L[1]; };
        E.key = function (o, chans, frame, e) { frame = frame == null ? E.frame : frame; const tr = o.userData.tracks = o.userData.tracks || {}; chans.forEach(c => { if (c === 'op' || c === 'cr' || c === 'cg' || c === 'cb') { if (!o.material) return; } if (c === 'li' && !o.userData.ls) return; if (c === 'fov' && !o.userData.cs) return; const k = tr[c] = tr[c] || [], v = chGet(o, c), i = k.findIndex(x => x[0] === frame); if (i >= 0) k[i] = [frame, v, e || k[i][2] || 'smooth']; else { k.push([frame, v, e || 'smooth']); k.sort((a, b) => a[0] - b[0]); } }); E.emit('anim'); };
        E.keyAll = function () { E.roots().forEach(o => E.key(o, ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'])); E.pushUndo('Anahtar kare'); };
        E.delKey = function (o, c, frame) { const k = o.userData.tracks && o.userData.tracks[c]; if (!k) return; const i = k.findIndex(x => x[0] === frame); if (i >= 0) k.splice(i, 1); if (!k.length) delete o.userData.tracks[c]; E.emit('anim'); };
        E.delKeysAt = function (frame) { E.selected.forEach(o => { for (const c in (o.userData.tracks || {})) E.delKey(o, c, frame); }); E.pushUndo('Anahtar sil'); E.emit('anim'); };
        E.clearAnim = function (list) { (list || E.selected).forEach(o => { o.userData.tracks = {}; }); E.pushUndo('Animasyonu temizle'); E.emit('anim'); };
        E.evalAnim = function (f) { content.traverse(o => { const tr = o.userData.tracks; if (!tr) return; for (const c in tr) { const v = E.interp(tr[c], f); if (v !== null) chSet(o, c, v); } }); E.dirty = true; };
        E.setFrame = function (f) { E.frame = Math.round(Math.max(E.fStart - 0, Math.min(E.fEnd, f))); E.evalAnim(E.frame); E.emit('frame#'); };
        E.setFrameFree = function (f) { E.frame = Math.max(0, Math.round(f)); E.evalAnim(E.frame); E.emit('frame#'); };
        E.hasAnim = () => { let a = false; content.traverse(o => { if (o.userData.tracks && Object.keys(o.userData.tracks).length) a = true; }); return a; };
        E.play = function () { if (E.playing) return; E.playing = true; E.pacc = 0; E.emit('play', true); };
        E.pause = function () { E.playing = false; E.emit('play', false); };
        E.animPreset = function (kind, list) {
            const a = E.fStart, z = E.fEnd, m = Math.round((a + z) / 2), q = Math.round(a + (z - a) / 4), q3 = Math.round(a + 3 * (z - a) / 4); list = list || E.roots(); if (!list.length) return;
            list.forEach(o => {
                const tr = o.userData.tracks = o.userData.tracks || {}, put = (c, arr, e) => { tr[c] = arr.map(x => [x[0], x[1], e || 'smooth']); }, p = o.position, r0 = o.rotation, s = o.scale;
                if (kind === 'spin') put('ry', [[a, r0.y / DEG], [z, r0.y / DEG + 360]], 'lin');
                else if (kind === 'float') { put('py', [[a, p.y], [q, p.y + .35], [m, p.y], [q3, p.y - .15], [z, p.y]]); }
                else if (kind === 'pulse') { put('sx', [[a, s.x], [m, s.x * 1.2], [z, s.x]]); put('sy', [[a, s.y], [m, s.y * 1.2], [z, s.y]]); put('sz', [[a, s.z], [m, s.z * 1.2], [z, s.z]]); }
                else if (kind === 'bounce') { put('py', [[a, p.y], [q, p.y + 1.2, 'out'], [m, p.y, 'in'], [q3, p.y + .6, 'out'], [z, p.y, 'in']]); }
                else if (kind === 'sway') put('rz', [[a, -12], [m, 12], [z, -12]]);
                else if (kind === 'orbit') { const R = Math.hypot(p.x, p.z) || 3, a0 = Math.atan2(p.x, p.z), N = 8, xs = [], zs = [], ys = []; for (let i = 0; i <= N; i++) { const fr = Math.round(a + (z - a) * i / N), an = a0 + i / N * Math.PI * 2; xs.push([fr, Math.sin(an) * R]); zs.push([fr, Math.cos(an) * R]); ys.push([fr, (a0 + i / N * Math.PI * 2) / DEG]); } put('px', xs, 'lin'); put('pz', zs, 'lin'); if (o.userData.kind === 'camera') put('ry', ys, 'lin'); }
                else if (kind === 'swing') put('ry', [[a, -35], [m, 35], [z, -35]]);
                else if (kind === 'pop') { put('sx', [[a, .001], [Math.round(a + (z - a) * .2), s.x * 1.15], [Math.round(a + (z - a) * .35), s.x]], 'out'); put('sy', [[a, .001], [Math.round(a + (z - a) * .2), s.y * 1.15], [Math.round(a + (z - a) * .35), s.y]], 'out'); put('sz', [[a, .001], [Math.round(a + (z - a) * .2), s.z * 1.15], [Math.round(a + (z - a) * .35), s.z]], 'out'); }
            });
            E.pushUndo('Animasyon: ' + kind); E.emit('anim'); E.evalAnim(E.frame);
        };

        E.phys = { g: 9.8, ground: true, running: false, items: [] };
        E.physStart = function () {
            const items = []; content.traverse(o => { if (o.userData.kind === 'mesh' && o.userData.phys && o.userData.phys.t !== 'none') { const b = new T.Box3().setFromObject(o), sz = b.getSize(new V3()); items.push({ o, t: o.userData.phys.t, rest: o.userData.phys.rest, fric: o.userData.phys.fric, v: new V3(), r: Math.max(.05, (sz.x + sz.y + sz.z) / 6), box: b, p0: o.position.clone(), q0: o.quaternion.clone() }); } });
            if (!items.length) return false; E.phys.items = items; E.phys.running = true; E.emit('phys', true); return true;
        };
        E.physStop = function (reset) { E.phys.running = false; if (reset) E.phys.items.forEach(it => { it.o.position.copy(it.p0); it.o.quaternion.copy(it.q0); }); E.phys.items = []; E.emit('phys', false); E.dirty = true; };
        function physStep(dt) {
            const P = E.phys, steps = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / steps, dyn = P.items.filter(i => i.t === 'dyn'), st = P.items.filter(i => i.t === 'static');
            for (let s = 0; s < steps; s++) {
                dyn.forEach(it => {
                    const wp = it.o.getWorldPosition(new V3()); it.v.y -= P.g * h; wp.addScaledVector(it.v, h);
                    if (P.ground && wp.y - it.r < 0) { wp.y = it.r; if (it.v.y < 0) it.v.y = Math.abs(it.v.y) < .6 ? 0 : -it.v.y * it.rest; const k = Math.max(0, 1 - it.fric * h * 3); it.v.x *= k; it.v.z *= k; }
                    st.forEach(sb => { sb.box.setFromObject(sb.o); const b = sb.box, c = new V3(Math.max(b.min.x, Math.min(wp.x, b.max.x)), Math.max(b.min.y, Math.min(wp.y, b.max.y)), Math.max(b.min.z, Math.min(wp.z, b.max.z))), d = wp.distanceTo(c); if (d < it.r && d > 1e-5) { const n = wp.clone().sub(c).normalize(); wp.addScaledVector(n, it.r - d); const vn = it.v.dot(n); if (vn < 0) it.v.addScaledVector(n, -(1 + it.rest) * vn); } else if (d <= 1e-5) { wp.y = b.max.y + it.r; if (it.v.y < 0) it.v.y *= -it.rest; } });
                    const vh = new V3(it.v.x, 0, it.v.z), sp = vh.length(); if (sp > .01) { const ax = new V3(0, 1, 0).cross(vh).normalize(), q = new T.Quaternion().setFromAxisAngle(ax, sp * h / it.r); it.o.quaternion.premultiply(q); }
                    it.o.position.copy(it.o.parent ? it.o.parent.worldToLocal(wp) : wp); it.o.updateMatrixWorld(true);
                });
                for (let i = 0; i < dyn.length; i++) for (let j = i + 1; j < dyn.length; j++) { const a = dyn[i], b = dyn[j], pa = a.o.getWorldPosition(new V3()), pb = b.o.getWorldPosition(new V3()), d = pa.distanceTo(pb), mr = a.r + b.r; if (d < mr && d > 1e-5) { const n = pb.clone().sub(pa).normalize(), ov = (mr - d) / 2; pa.addScaledVector(n, -ov); pb.addScaledVector(n, ov); const rv = b.v.clone().sub(a.v).dot(n); if (rv < 0) { const jv = -(1 + Math.min(a.rest, b.rest)) * rv / 2; a.v.addScaledVector(n, -jv); b.v.addScaledVector(n, jv); } a.o.position.copy(a.o.parent ? a.o.parent.worldToLocal(pa) : pa); b.o.position.copy(b.o.parent ? b.o.parent.worldToLocal(pb) : pb); } }
            }
            E.dirty = true;
        }

        function ensureWire(m) { let w = m.userData.wo; if (!w) { w = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 })); w.userData.helper = true; w.userData.overlay = true; m.add(w); m.userData.wo = w; m.userData.dirtyWire = true; } if (m.userData.dirtyWire) { w.geometry.dispose(); w.geometry = new T.EdgesGeometry(m.geometry, 22); m.userData.dirtyWire = false; } w.visible = true; w.material.color.set(E.shading === 'render' || E.shading === 'material' ? 0x000000 : 0x111111); }
        function ensureBox(m) { let w = m.userData.bx; const b = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (!w) { w = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x9ad0ff, transparent: true, opacity: .7 })); w.userData.helper = true; w.userData.overlay = true; m.add(w); m.userData.bx = w; } if (m.userData.bxv !== m.userData.gv) { const s = b.getSize(new V3()), c = b.getCenter(new V3()); w.geometry.dispose(); w.geometry = new T.EdgesGeometry(new T.BoxGeometry(s.x, s.y, s.z)); w.position.copy(c); m.userData.bxv = m.userData.gv; } w.visible = true; }
        function applyOverlays() {
            gridMesh.visible = E.ov.grid; cursorObj.visible = E.ov.cursor && !E.renderMode; cursorObj.position.copy(E.cursor);
            content.traverse(o => { if (o.userData.kind === 'mesh' && !E.isHidden(o)) { if (E.ov.wire && !E.renderMode && E.mode !== 'edit') ensureWire(o); else if (o.userData.wo) o.userData.wo.visible = false; if (E.ov.bbox && !E.renderMode && E.selected.includes(o)) ensureBox(o); else if (o.userData.bx) o.userData.bx.visible = false; } if (['light', 'camera', 'empty'].includes(o.userData.kind)) o.children.forEach(c => { if (c.userData.helper && !c.userData.pick) c.visible = E.ov.helpers && !E.renderMode; }); });
        }
        function lightHelperScale() { content.traverse(o => { if (o.userData.kind === 'light' && o.userData.lk === 'spot') { } }); }

        E.frameRect = null; let W = 0, H = 0, lastT = performance.now(), fpsAcc = 0, fpsN = 0; E.fpsNow = 60;
        function renderView() {
            const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const pr = Math.min(window.devicePixelRatio || 1, 2);
            if (w !== W || h !== H || renderer.getPixelRatio() !== pr) { W = w; H = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); E.dirty = true; }
            E.vpRect = { w, h }; updateCam(); head.position.copy(vcam.position); head.target.position.copy(view.target); head.target.updateMatrixWorld();
            const cam = E.viewCam(); let fx = 0, fy = 0, fw = w, fh = h;
            if (E.camView) { const asp = E.render.w / E.render.h, ca = w / h; if (ca > asp) { fh = h; fw = h * asp; } else { fw = w; fh = w / asp; } fw *= .94; fh *= .94; fx = (w - fw) / 2; fy = (h - fh) / 2; E.frameRect = () => ({ x: fx, y: fy, w: fw, h: fh }); } else E.frameRect = null;
            const dm = view.dist; gridMat.uniforms.uFade.value = Math.max(30, dm * 9); const st = dm < 2 ? .1 : dm < 15 ? 1 : dm < 150 ? 10 : 100; if (!E.customGrid) gridMat.uniforms.uStep.value = st / (st >= 10 && false ? 1 : 1) * (dm < 2 ? 1 : 1) * (E.gridMul || 1);
            sky.position.copy(cam.position); floorShadow.position.set(cam.position.x, 0, cam.position.z); OUT_SEL.uniforms.vp.value.set(w, h); OUT_ACT.uniforms.vp.value.set(w, h); applyOverlays();
            renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.setClearColor(0x000000, 0); renderer.clear();
            if (E.camView) { renderer.setViewport(fx, h - fy - fh, fw, fh); renderer.setScissor(fx, h - fy - fh, fw, fh); renderer.setScissorTest(true); }
            renderer.render(scene, cam); renderer.clearDepth(); gz.grp.visible && updateGizmo(); renderer.render(ovScene, cam); renderer.setScissorTest(false);
            E.emit('frame');
        }
        function tick(now) {
            if (E.destroyed) return; const dt = Math.min(.1, (now - lastT) / 1000); lastT = now; fpsAcc += dt; fpsN++; if (fpsAcc > .5) { E.fpsNow = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
            if (E.playing) { E.pacc = (E.pacc || 0) + dt * E.fps; const adv = Math.floor(E.pacc); if (adv > 0) { E.pacc -= adv; let f = E.frame + adv; if (f > E.fEnd) { if (E.loop) f = E.fStart + (f - E.fEnd - 1) % Math.max(1, E.fEnd - E.fStart + 1); else { f = E.fEnd; E.pause(); } } E.frame = f; E.evalAnim(f); E.emit('frame#'); } E.dirty = true; }
            if (E.phys.running) physStep(dt); updateGizmo();
            if (E.dirty && !E.renderBusy) { E.dirty = false; renderView(); } requestAnimationFrame(tick);
        }

        const ptrs = new Map(); let gest = null, lpTimer = 0;
        cv.addEventListener('contextmenu', e => e.preventDefault());
        cv.addEventListener('pointerdown', e => {
            cv.setPointerCapture(e.pointerId); E.touch = e.pointerType === 'touch'; E.lastMouse = { x: e.clientX, y: e.clientY }; E.shiftDown = e.shiftKey; E.emit('focus');
            if (E.modal) { if (e.button === 0) E.endModal(false); else E.endModal(true); return; }
            ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearTimeout(lpTimer);
            if (ptrs.size === 2) { if (E.drag) E.endGizmo(true); if (E.sc && E.sc.stroke) E.sculptEnd(); drawCancel(); const a = [...ptrs.values()]; gest = { t: 'two', d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 }; return; }
            if (ptrs.size > 2) return; const x = e.clientX, y = e.clientY, add = e.shiftKey || E.multiSel;
            if (e.button === 1 || e.button === 2 || (e.button === 0 && e.altKey)) { gest = { t: 'nav', mode: e.shiftKey ? 'pan' : e.ctrlKey ? 'zoom' : 'orbit', x, y, moved: false, btn: e.button }; return; }
            if (E.navMode && e.pointerType !== 'mouse') { gest = { t: 'nav', mode: E.navMode, x, y }; return; }
            if (E.mode === 'sculpt') { if (E.sculptStart(x, y)) { gest = { t: 'sculpt' }; } else gest = e.pointerType === 'mouse' ? null : { t: 'nav', mode: 'orbit', x, y }; return; }
            if (E.tool === 'draw') { E.drawStart(x, y); gest = { t: 'draw' }; return; }
            const ga = E.tool !== 'measure' && E.tool !== 'cursor' ? E.gizmoHit(x, y) : null;
            if (ga && E.beginGizmo(ga, x, y)) { gest = { t: 'gizmo' }; return; }
            gest = { t: 'press', x, y, add, moved: false, box: E.boxTool || e.pointerType === 'mouse', rc: false };
            if (e.pointerType === 'touch') lpTimer = setTimeout(() => { if (gest && gest.t === 'press' && !gest.moved) { gest.long = true; E.emit('context', { x, y }); } }, 560);
        });
        const drawCancel = () => { if (E.tool === 'draw') { E.drawEnd(); } };
        cv.addEventListener('pointermove', e => {
            E.lastMouse = { x: e.clientX, y: e.clientY }; E.shiftDown = e.shiftKey;
            if (E.modal) { E.modalMove(e.clientX, e.clientY); return; }
            const p = ptrs.get(e.pointerId); const prev = p ? { x: p.x, y: p.y } : null; if (p) { p.x = e.clientX; p.y = e.clientY; }
            if (!gest) { if (e.pointerType === 'mouse') { if (E.mode === 'sculpt') E.sculptMove(e.clientX, e.clientY); else if (E.tool !== 'draw') E.gizmoHover(e.clientX, e.clientY); } return; }
            if (gest.t === 'two') { const a = [...ptrs.values()]; if (a.length < 2) return; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), cx = (a[0].x + a[1].x) / 2, cy = (a[0].y + a[1].y) / 2; E.zoom(gest.d / Math.max(10, d)); E.pan(cx - gest.cx, cy - gest.cy); gest.d = d; gest.cx = cx; gest.cy = cy; return; }
            if (gest.t === 'gizmo') { E.moveGizmo(e.clientX, e.clientY); return; }
            if (gest.t === 'sculpt') { E.sculptMove(e.clientX, e.clientY); return; }
            if (gest.t === 'draw') { E.drawMove(e.clientX, e.clientY); return; }
            if (gest.t === 'nav') { const dx = e.clientX - gest.x, dy = e.clientY - gest.y; gest.x = e.clientX; gest.y = e.clientY; if (gest.mode === 'orbit') E.orbit(dx, dy); else if (gest.mode === 'pan') E.pan(dx, dy); else E.zoom(Math.exp(dy * .01)); return; }
            if (gest.t === 'press') {
                if (!gest.moved && Math.hypot(e.clientX - gest.x, e.clientY - gest.y) > 5) { gest.moved = true; clearTimeout(lpTimer); if (!gest.box && e.pointerType !== 'mouse') { gest = { t: 'nav', mode: 'orbit', x: e.clientX, y: e.clientY }; return; } }
                if (gest.moved) E.emit('boxsel', { x0: gest.x, y0: gest.y, x1: e.clientX, y1: e.clientY });
            }
        });
        const up = e => {
            clearTimeout(lpTimer); ptrs.delete(e.pointerId); const g = gest; if (ptrs.size === 1 && g && g.t === 'two') { gest = { t: 'nav', mode: 'none', x: 0, y: 0 }; return; } if (ptrs.size > 0) return; gest = null; if (!g) return;
            if (g.t === 'gizmo') { E.endGizmo(false); return; } if (g.t === 'sculpt') { E.sculptEnd(); return; } if (g.t === 'draw') { E.drawEnd(); return; }
            if (g.t === 'nav') { if (g.btn === 2 && !g.moved0) { } return; }
            if (g.t === 'press' && !g.long) {
                E.emit('boxsel', null); const x = e.clientX, y = e.clientY;
                if (E.tool === 'measure') { if (!g.moved) E.measureClick(x, y); return; } if (E.tool === 'cursor') { if (!g.moved) E.placeCursor(x, y); return; }
                if (g.moved) { if (E.mode === 'edit') E.emBox(g.x, g.y, x, y, g.add); else if (E.mode === 'object') E.boxSelect(g.x, g.y, x, y, g.add); return; }
                if (E.mode === 'edit') { E.emPick(x, y, g.add); return; }
                const h = E.pick(x, y); if (h) { if (g.add) E.toggleSel(h.obj); else E.select([h.obj]); } else if (!g.add) E.select([]);
            }
        };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (gest && gest.t === 'gizmo') E.endGizmo(true); if (gest && gest.t === 'sculpt') E.sculptEnd(); gest = null; E.emit('boxsel', null); });
        cv.addEventListener('mouseup', e => { if (e.button === 2 && gest && gest.t === 'nav' && gest.btn === 2 && !gest.moved) { } });
        cv.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012)); if (e.shiftKey) E.pan(-e.deltaX || -e.deltaY * .5, 0); else E.zoom(f); }, { passive: false });
        cv.addEventListener('dblclick', e => { if (E.mode === 'object') { const h = E.pick(e.clientX, e.clientY); if (h) E.focus([h.obj]); } });
        let rcMoved = false; cv.addEventListener('pointerdown', e => { if (e.button === 2) { rcMoved = false; E._rc = { x: e.clientX, y: e.clientY }; } }); cv.addEventListener('pointerup', e => { if (e.button === 2 && E._rc && Math.hypot(e.clientX - E._rc.x, e.clientY - E._rc.y) < 5) E.emit('context', { x: e.clientX, y: e.clientY }); E._rc = null; });

        E.postFx = function (src, o) {
            const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
            x.filter = 'brightness(' + o.bright + ') contrast(' + o.contrast + ') saturate(' + o.sat + ') hue-rotate(' + o.hue + 'deg)'; x.drawImage(src, 0, 0); x.filter = 'none';
            if (o.pixel > 0) { const k = Math.max(2, Math.round(o.pixel)), t = document.createElement('canvas'); t.width = Math.ceil(w / k); t.height = Math.ceil(h / k); const tx = t.getContext('2d'); tx.drawImage(c, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, h); x.drawImage(t, 0, 0, t.width, t.height, 0, 0, t.width * k, t.height * k); x.imageSmoothingEnabled = true; }
            if (o.bloom > 0) { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = Math.min(1, o.bloom); x.filter = 'blur(' + Math.round(w * .012) + 'px) brightness(1.1) contrast(1.6)'; x.drawImage(c, 0, 0); x.filter = 'blur(' + Math.round(w * .035) + 'px) contrast(1.5)'; x.globalAlpha = Math.min(1, o.bloom) * .7; x.drawImage(c, 0, 0); x.restore(); }
            if (o.vig > 0) { const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.hypot(w, h) * .55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + Math.min(.95, o.vig) + ')'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
            if (o.grain > 0) { const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'), im = gx.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 * o.grain * .35; } gx.putImageData(im, 0, 0); x.save(); x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(gc, 'repeat'); x.fillRect(0, 0, w, h); x.restore(); }
            return c;
        };
        E.renderImage = function (o) {
            o = Object.assign({}, E.render, o || {}); const prevShading = E.shading, prevSize = [W, H]; E.renderBusy = true; E.renderMode = true; const cam = o.useView ? null : (E.activeCam || null); let cm; if (!cam) updateCam();
            const oldBg = scene.background, skyVis = sky.visible, gridVis = gridMesh.visible, oc = renderer.getClearColor(new T.Color()), oca = renderer.getClearAlpha();
            E.setShading('render'); applyOverlays(); gridMesh.visible = false; cursorObj.visible = false; content.traverse(x => { if (x.userData.ol) x.userData.ol.visible = false; if (x.userData.bx) x.userData.bx.visible = false; if (x.userData.wo) x.userData.wo.visible = false; });
            if (cam) { cam.aspect = o.w / o.h; cam.fov = cam.userData.cs.fov; cam.near = cam.userData.cs.near; cam.far = cam.userData.cs.far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cm = cam; } else { cm = vcam.clone(); if (cm.isPerspectiveCamera) { cm.aspect = o.w / o.h; cm.updateProjectionMatrix(); } else { const hh = (cm.top - cm.bottom) / 2; cm.left = -hh * o.w / o.h; cm.right = hh * o.w / o.h; cm.updateProjectionMatrix(); } }
            if (o.transparent) { sky.visible = false; scene.background = null; floorShadow.visible = E.world.shadowFloor; }
            renderer.setPixelRatio(1); renderer.setSize(o.w * o.ss, o.h * o.ss, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, o.w * o.ss, o.h * o.ss); renderer.setClearColor(0x000000, 0); renderer.clear(); sky.position.copy(cm.position); renderer.render(scene, cm);
            const out = document.createElement('canvas'); out.width = o.w; out.height = o.h; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; if (!o.transparent && o.fmt === 'jpg') { x.fillStyle = '#000'; x.fillRect(0, 0, o.w, o.h); } x.drawImage(cv, 0, 0, o.w, o.h);
            let res = out; if (o.bloom || o.vig || o.grain || o.bright !== 1 || o.contrast !== 1 || o.sat !== 1 || o.hue || o.pixel) res = E.postFx(out, o);
            sky.visible = skyVis; scene.background = oldBg; gridMesh.visible = gridVis; E.renderMode = false; renderer.setClearColor(oc, oca); E.setShading(prevShading); W = 0; H = 0; E.renderBusy = false; E.dirty = true; return res;
        };
        E.recordVideo = function (o, onProg) {
            return new Promise((resolve, reject) => {
                if (!window.MediaRecorder) return reject(new Error('MediaRecorder yok')); o = Object.assign({ from: E.fStart, to: E.fEnd, w: 960, h: 540 }, E.render, o || {}); const w = Math.min(o.w, 1920) & ~1, h = Math.min(o.h, 1080) & ~1; const cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; const cx = cvs.getContext('2d'), stream = cvs.captureStream(E.fps), mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)), rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 }), chunks = []; rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data); rec.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' })); const was = E.frame; E.pause(); let f = o.from; rec.start();
                const step = () => { if (E.stopRec || f > o.to) { rec.stop(); E.setFrameFree(was); E.stopRec = false; return; } E.frame = f; E.evalAnim(f); o.onFrame && o.onFrame(f); const im = E.renderImage({ w, h, ss: 1, transparent: false, useView: o.useView }); cx.drawImage(im, 0, 0); onProg && onProg((f - o.from) / Math.max(1, o.to - o.from)); f++; setTimeout(step, 1000 / E.fps); }; step();
            });
        };
        E.thumb = function () { try { const im = E.renderImage({ w: 320, h: 180, ss: 1, transparent: false, bloom: 0, vig: 0, grain: 0, bright: 1, contrast: 1, sat: 1, hue: 0, pixel: 0 }); return im.toDataURL('image/jpeg', .7); } catch (e) { return ''; } };

        E.importMeshes = function (list, name) {
            const objs = []; list.forEach(it => { const p = it.p; if (!p || !p.length) return; const m = E.meshOf(E.uniqueName(it.name || name || 'İçe aktarılan'), p, it.u, it.mat || null, { smooth: 35 }); objs.push(m); });
            if (!objs.length) return []; const bb = new T.Box3(); objs.forEach(m => { const b = B.bbox(m.userData.base.p); bb.expandByPoint(new V3(...b.mn)); bb.expandByPoint(new V3(...b.mx)); }); const sz = bb.getSize(new V3()).length(), c = bb.getCenter(new V3()); const k = sz > 40 ? 8 / sz : sz < .05 ? 1 / sz : 1;
            let root; if (objs.length > 1) { root = E.addEmpty('group', name || 'İçe aktarma'); content.add(root); objs.forEach(o => root.add(o)); root.scale.setScalar(k); root.position.set(-c.x * k, -bb.min.y * k, -c.z * k); } else { root = objs[0]; content.add(root); root.scale.setScalar(k); root.position.set(-c.x * k, -bb.min.y * k, -c.z * k); }
            E.select([root]); E.emit('tree'); E.pushUndo('İçe aktar'); E.focus([root]); return [root];
        };
        E.importGLTF = function (gl, name) {
            const root = E.addEmpty('group', name || 'glTF'); const nodes = gl.json.nodes || [], scn = (gl.json.scenes || [{ nodes: [] }])[gl.json.scene || 0].nodes || [];
            const mk = (i, par) => { const n = nodes[i], g = E.addEmpty('group', n.name || 'Düğüm'); if (n.matrix) new T.Matrix4().fromArray(n.matrix).decompose(g.position, g.quaternion, g.scale); else { if (n.translation) g.position.fromArray(n.translation); if (n.rotation) g.quaternion.fromArray(n.rotation); if (n.scale) g.scale.fromArray(n.scale); } par.add(g); if (n.mesh != null) { const prims = gl.meshes[n.mesh]; prims.forEach((pr, k) => { let mt = pr.mat ? E.makeMat({ color: '#' + pr.mat.color.getHexString(), metalness: pr.mat.metalness, roughness: pr.mat.roughness, emissive: '#' + pr.mat.emissive.getHexString(), opacity: pr.mat.opacity, double: pr.mat.side === T.DoubleSide, name: pr.mat.name }) : null; const m = E.meshOf(E.uniqueName(n.name || pr.name || 'Mesh'), pr.p, pr.u, mt, { smooth: 40 }); (prims.length === 1 ? g : g).add(m); }); } (n.children || []).forEach(c => mk(c, g)); };
            scn.forEach(i => mk(i, root)); content.add(root); const bb = new T.Box3().setFromObject(root), sz = bb.getSize(new V3()).length(); if (sz > 40 || sz < .05) root.scale.setScalar(sz > 40 ? 8 / sz : 1 / sz); root.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(root); root.position.y -= b2.min.y; E.select([root]); E.emit('tree'); E.pushUndo('glTF içe aktar'); E.focus([root]); return root;
        };

        E.destroy = function () { E.destroyed = true; E.exitModes(false); renderer.dispose(); if (envRT) envRT.dispose(); pmrem.dispose(); cv.remove(); };
        E.init = function () { E.rebuildEnv(); E.setShading('material'); E.pushUndo('Başlangıç'); requestAnimationFrame(tick); E.dirty = true; };
        E.tickOnce = () => { renderView(); };
        return E;
    };
})();
