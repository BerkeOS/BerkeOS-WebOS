
const HexellsWallpaper = {
    PALETTES: ['neon', 'ocean', 'fire', 'mono'],
    _running: false, _raf: null, canvas: null, gl: null,
    _w: 0, _h: 0, _cols: 0, _rows: 0, _tex: [null, null], _fbo: [null, null], _cur: 0,
    _prog: null, _simProg: null, _vao: null, _last: 0, _acc: 0, _t0: 0,
    _ptr: { x: 0, y: 0, on: 0, big: 0 }, _seedT: 0, _wired: false, _h2: null, _lost: false, _rz: null,

    _key: function (n) { return (typeof wpKey === 'function') ? wpKey('hexells_' + n) : 'berkeos_hexells_' + n; },
    _get: function (n, d) { try { const v = localStorage.getItem(this._key(n)); return v == null ? d : v; } catch (e) { return d; } },
    _set: function (n, v) { try { localStorage.setItem(this._key(n), String(v)); } catch (e) {} },
    getSize: function () { return Math.min(48, Math.max(10, +this._get('size', 20) || 20)); },
    getSpeed: function () { return Math.min(4, Math.max(0.3, +this._get('speed', 1) || 1)); },
    getPalette: function () { const p = this._get('palette', 'neon'); return this.PALETTES.indexOf(p) >= 0 ? p : 'neon'; },
    isInteractive: function () { return this._get('interactive', '1') !== '0'; },
    setSize: function (v) { v = Math.min(48, Math.max(10, Math.round(+v) || 20)); this._set('size', v); if (this._running) { this._layout(true); } return v; },
    setSpeed: function (v) { v = Math.min(4, Math.max(0.3, +v || 1)); this._set('speed', v); return v; },
    setPalette: function (p) { if (this.PALETTES.indexOf(p) >= 0) this._set('palette', p); },
    setInteractive: function (on) { this._set('interactive', on ? '1' : '0'); },
    isRunning: function () { return this._running; },

    start: function () {
        if (this._running) { this._schedule(); return true; }
        try { if (!this._create()) { this.destroy(); return false; } }
        catch (e) { console.error('Hexells başlatılamadı:', e); this.destroy(); return false; }
        this._running = true; this._t0 = performance.now(); this._last = 0;
        this._bind(); this._schedule();
        return true;
    },

    _create: function () {
        const bg = document.getElementById('bg-container');
        const c = document.createElement('canvas');
        c.id = 'hexells-wallpaper-canvas';
        c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;';
        const gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
        if (!gl) return false;
        if (!gl.getExtension('EXT_color_buffer_float')) return false;
        if (bg && bg.parentNode) bg.parentNode.insertBefore(c, bg.nextSibling); else document.body.prepend(c);
        this.canvas = c; this.gl = gl;
        if (!this._setupGL()) return false;
        this._layout(true);
        if (this._badFbo) return false;
        return true;
    },

    _compile: function (type, src) {
        const gl = this.gl, s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('Hexells shader:', gl.getShaderInfoLog(s)); gl.deleteShader(s); return null; }
        return s;
    },
    _program: function (vs, fs) {
        const gl = this.gl, v = this._compile(gl.VERTEX_SHADER, vs), f = this._compile(gl.FRAGMENT_SHADER, fs);
        if (!v || !f) return null;
        const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
        gl.deleteShader(v); gl.deleteShader(f);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('Hexells link:', gl.getProgramInfoLog(p)); return null; }
        return p;
    },

    _setupGL: function () {
        const gl = this.gl;
        const VS = '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.0-1.0, 0.0, 1.0); }';
        const SIM = '#version 300 es\nprecision highp float; precision highp int;\n' +
            'uniform sampler2D u_s; uniform ivec2 u_n; uniform float u_F; uniform float u_k; uniform float u_cell; uniform vec4 u_seed;\n' +
            'out vec4 o;\n' +
            'vec2 at(ivec2 c){ c.x=(c.x+u_n.x)%u_n.x; c.y=(c.y+u_n.y)%u_n.y; return texelFetch(u_s,c,0).rg; }\n' +
            'void main(){\n' +
            '  ivec2 c = ivec2(gl_FragCoord.xy); int odd = c.y & 1;\n' +
            '  ivec2 ne = odd==1 ? ivec2(1,-1) : ivec2(0,-1);\n' +
            '  ivec2 nw = odd==1 ? ivec2(0,-1) : ivec2(-1,-1);\n' +
            '  ivec2 se = odd==1 ? ivec2(1,1)  : ivec2(0,1);\n' +
            '  ivec2 sw = odd==1 ? ivec2(0,1)  : ivec2(-1,1);\n' +
            '  vec2 s0 = texelFetch(u_s,c,0).rg;\n' +
            '  vec2 sum = at(c+ivec2(1,0))+at(c+ivec2(-1,0))+at(c+ne)+at(c+nw)+at(c+se)+at(c+sw);\n' +
            '  vec2 lap = sum/6.0 - s0;\n' +
            '  float r = s0.x*s0.y*s0.y;\n' +
            '  float du = lap.x - r + u_F*(1.0-s0.x);\n' +
            '  float dv = 0.5*lap.y + r - (u_F+u_k)*s0.y;\n' +
            '  vec2 n = clamp(s0 + vec2(du,dv), 0.0, 1.0);\n' +
            '  if (u_seed.w > 0.5) {\n' +
            '    vec2 cen = u_cell*vec2(1.7320508*(float(c.x)+0.5*float(odd)), 1.5*float(c.y));\n' +
            '    if (distance(cen, u_seed.xy) < u_seed.z) n = vec2(0.5, 0.25);\n' +
            '  }\n' +
            '  o = vec4(n, 0.0, 1.0);\n' +
            '}';
        const REN = '#version 300 es\nprecision highp float; precision highp int;\n' +
            'uniform sampler2D u_s; uniform vec2 u_res; uniform float u_cell; uniform ivec2 u_n; uniform float u_t; uniform int u_pal;\n' +
            'out vec4 o;\n' +
            'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\n' +
            'vec3 pal(float t){\n' +
            '  if (u_pal==1) return 0.5+0.5*cos(6.28318*(vec3(0.9,0.9,1.0)*t+vec3(0.55,0.62,0.72)));\n' +
            '  if (u_pal==2) return clamp(vec3(1.6*t, 1.6*t*t*1.1, 0.35*t*t*t*t), 0.0, 1.0);\n' +
            '  if (u_pal==3) return vec3(0.15+0.85*t);\n' +
            '  return 0.5+0.5*cos(6.28318*(t*0.85+vec3(0.0,0.33,0.67)+u_t*0.02));\n' +
            '}\n' +
            'void main(){\n' +
            '  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);\n' +
            '  float S = u_cell;\n' +
            '  vec2 ax = vec2((0.57735027*p.x - p.y/3.0)/S, (0.66666667*p.y)/S);\n' +
            '  vec3 cu = vec3(ax.x, -ax.x-ax.y, ax.y); vec3 rc = floor(cu+0.5); vec3 d = abs(rc-cu);\n' +
            '  if (d.x>d.y && d.x>d.z) rc.x = -rc.y-rc.z; else if (d.y>d.z) rc.y = -rc.x-rc.z; else rc.z = -rc.x-rc.y;\n' +
            '  float q = rc.x, r = rc.z;\n' +
            '  vec2 cen = S*vec2(1.7320508*(q+r*0.5), 1.5*r);\n' +
            '  vec2 a = abs(p-cen);\n' +
            '  float e = max(a.x, dot(a, vec2(0.5,0.8660254))) / (S*0.8660254);\n' +
            '  float col = q + (r - mod(r,2.0))*0.5;\n' +
            '  ivec2 ci = ivec2(int(col), int(r));\n' +
            '  ci = ivec2(((ci.x % u_n.x)+u_n.x)%u_n.x, ((ci.y % u_n.y)+u_n.y)%u_n.y);\n' +
            '  vec2 s = texelFetch(u_s, ci, 0).rg;\n' +
            '  float t = clamp(s.y*3.2, 0.0, 1.0);\n' +
            '  float sh = 0.92 + 0.08*sin(u_t*1.3 + h21(vec2(ci))*6.2831);\n' +
            '  vec3 base = vec3(0.012,0.016,0.035) + vec3(0.015,0.02,0.04)*(1.0-s.x);\n' +
            '  vec3 c = mix(base, pal(t*0.9+0.1)*(0.25+0.95*pow(t,0.8))*sh, smoothstep(0.02,0.18,t));\n' +
            '  c += pal(t)*0.18*smoothstep(0.35,1.0,t)*smoothstep(0.6,1.0,e);\n' +
            '  c *= mix(1.0, 0.12, smoothstep(0.84, 0.97, e));\n' +
            '  o = vec4(c, 1.0);\n' +
            '}';
        this._simProg = this._program(VS, SIM);
        this._prog = this._program(VS, REN);
        if (!this._simProg || !this._prog) return false;
        const S = this._simProg, R = this._prog;
        this._ls = { s: gl.getUniformLocation(S, 'u_s'), n: gl.getUniformLocation(S, 'u_n'), F: gl.getUniformLocation(S, 'u_F'), k: gl.getUniformLocation(S, 'u_k'), cell: gl.getUniformLocation(S, 'u_cell'), seed: gl.getUniformLocation(S, 'u_seed') };
        this._lr = { s: gl.getUniformLocation(R, 'u_s'), res: gl.getUniformLocation(R, 'u_res'), cell: gl.getUniformLocation(R, 'u_cell'), n: gl.getUniformLocation(R, 'u_n'), t: gl.getUniformLocation(R, 'u_t'), pal: gl.getUniformLocation(R, 'u_pal') };
        this._vao = gl.createVertexArray();
        return true;
    },

    _layout: function (reseed) {
        const gl = this.gl, c = this.canvas; if (!gl || !c) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(2, Math.round(window.innerWidth * dpr)), h = Math.max(2, Math.round(window.innerHeight * dpr));
        c.width = w; c.height = h; this._w = w; this._h = h; this._dpr = dpr;
        this._cell = this.getSize() * dpr;
        let cols = Math.ceil(w / (this._cell * 1.7320508)) + 3, rows = Math.ceil(h / (this._cell * 1.5)) + 3;
        if (rows % 2) rows++;
        const changed = cols !== this._cols || rows !== this._rows || !this._tex[0];
        this._cols = cols; this._rows = rows;
        if (changed || reseed) this._initState();
    },

    _initState: function () {
        const gl = this.gl, nC = this._cols, nR = this._rows;
        const data = new Float32Array(nC * nR * 4);
        for (let i = 0; i < nC * nR; i++) { data[i * 4] = 1; data[i * 4 + 1] = 0; data[i * 4 + 3] = 1; }
        const blobs = Math.max(4, Math.round(nC * nR / 600));
        const cen = (c, r) => [1.7320508 * (c + 0.5 * (r & 1)), 1.5 * r];
        for (let b = 0; b < blobs; b++) {
            const cx = Math.floor(Math.random() * nC), cy = Math.floor(Math.random() * nR), a = cen(cx, cy);
            for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
                const cc = cx + dx, rr = cy + dy, q = cen(cc, rr);
                if (Math.hypot(a[0] - q[0], a[1] - q[1]) >= 4.5) continue;
                const x = ((cc % nC) + nC) % nC, y = ((rr % nR) + nR) % nR, k = (y * nC + x) * 4;
                data[k] = 0.5; data[k + 1] = 0.25;
            }
        }
        for (let i = 0; i < 2; i++) {
            if (this._tex[i]) gl.deleteTexture(this._tex[i]);
            if (this._fbo[i]) gl.deleteFramebuffer(this._fbo[i]);
            const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, nC, nR, 0, gl.RGBA, gl.FLOAT, i === 0 ? data : null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this._badFbo = true; }
            this._tex[i] = tx; this._fbo[i] = fb;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this._cur = 0;
    },

    _bind: function () {
        if (this._wired) return;
        const h = {
            move: (e) => { if (!this.isInteractive()) return; this._ptr.x = e.clientX * this._dpr; this._ptr.y = e.clientY * this._dpr; this._ptr.on = 1; },
            down: (e) => { if (!this.isInteractive()) return; this._ptr.x = e.clientX * this._dpr; this._ptr.y = e.clientY * this._dpr; this._ptr.on = 1; this._ptr.big = 1; },
            rz: () => { clearTimeout(this._rz); this._rz = setTimeout(() => { if (this._running) this._layout(false); }, 150); },
            vis: () => { if (!document.hidden) { this._last = 0; this._schedule(); } },
            lost: (e) => { e.preventDefault(); this._lost = true; },
            rest: () => { this._lost = false; try { this._tex = [null, null]; this._fbo = [null, null]; if (this._setupGL()) { this._layout(true); this._schedule(); } } catch (err) { this.destroy(); } }
        };
        window.addEventListener('pointermove', h.move, { passive: true });
        window.addEventListener('pointerdown', h.down, { passive: true });
        window.addEventListener('resize', h.rz);
        document.addEventListener('visibilitychange', h.vis);
        this.canvas.addEventListener('webglcontextlost', h.lost);
        this.canvas.addEventListener('webglcontextrestored', h.rest);
        this._h2 = h; this._wired = true;
    },
    _unbind: function () {
        const h = this._h2; if (!h) return;
        window.removeEventListener('pointermove', h.move); window.removeEventListener('pointerdown', h.down); window.removeEventListener('resize', h.rz);
        document.removeEventListener('visibilitychange', h.vis);
        if (this.canvas) { this.canvas.removeEventListener('webglcontextlost', h.lost); this.canvas.removeEventListener('webglcontextrestored', h.rest); }
        clearTimeout(this._rz);
        this._h2 = null; this._wired = false;
    },

    _schedule: function () {
        if (!this._running || this._lost || document.hidden || this._raf !== null) return;
        if (typeof LiveWallpaper !== 'undefined' && LiveWallpaper.pauseReason && LiveWallpaper.pauseReason()) {
            if (!this._pz) this._pz = setTimeout(() => { this._pz = null; this._schedule(); }, 500);
            return;
        }
        this._raf = requestAnimationFrame((t) => { this._raf = null; this._frame(t); });
    },

    _step: function (seed, F, k) {
        const gl = this.gl, src = this._cur, dst = 1 - src;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._fbo[dst]);
        gl.viewport(0, 0, this._cols, this._rows);
        gl.useProgram(this._simProg);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._tex[src]);
        gl.uniform1i(this._ls.s, 0); gl.uniform2i(this._ls.n, this._cols, this._rows);
        gl.uniform1f(this._ls.F, F); gl.uniform1f(this._ls.k, k); gl.uniform1f(this._ls.cell, this._cell);
        gl.uniform4f(this._ls.seed, seed[0], seed[1], seed[2], seed[3]);
        gl.bindVertexArray(this._vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        this._cur = dst;
    },

    _frame: function (now) {
        if (!this._running || !this.gl || this._lost) return;
        const gl = this.gl;
        if (window.PerfGuard && PerfGuard.isSaver() && this._last && now - this._last < 30) { this._schedule(); return; }
        if (!this._last) this._last = now;
        const dt = Math.min(0.1, (now - this._last) / 1000); this._last = now;
        const t = (now - this._t0) / 1000;
        this._acc += dt * 150 * this.getSpeed();
        let steps = Math.min(8, Math.floor(this._acc)); this._acc -= steps; if (this._acc > 8) this._acc = 0;
        const F = 0.035 + 0.002 * Math.sin(t * 0.045), k = 0.0635 + 0.001 * Math.sin(t * 0.031 + 1.0);
        let seed = [0, 0, 0, 0];
        const P = this._ptr;
        if (P.on) { seed = [P.x, P.y, this._cell * (P.big ? 6 : 3.4), 1]; P.on = 0; P.big = 0; }
        else if (t - this._seedT > 2.5) { this._seedT = t; seed = [Math.random() * this._w, Math.random() * this._h, this._cell * 4.5, 1]; }
        for (let i = 0; i < steps; i++) { this._step(i === 0 ? seed : [0, 0, 0, 0], F, k); }
        if (steps === 0 && seed[3]) this._step(seed, F, k);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this._w, this._h);
        gl.useProgram(this._prog);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._tex[this._cur]);
        gl.uniform1i(this._lr.s, 0); gl.uniform2f(this._lr.res, this._w, this._h); gl.uniform1f(this._lr.cell, this._cell);
        gl.uniform2i(this._lr.n, this._cols, this._rows); gl.uniform1f(this._lr.t, t); gl.uniform1i(this._lr.pal, this.PALETTES.indexOf(this.getPalette()));
        gl.bindVertexArray(this._vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        this._schedule();
    },

    destroy: function () {
        this._running = false;
        if (this._raf !== null) { cancelAnimationFrame(this._raf); this._raf = null; }
        this._unbind();
        const gl = this.gl;
        if (gl) {
            try {
                this._tex.forEach(t => t && gl.deleteTexture(t)); this._fbo.forEach(f => f && gl.deleteFramebuffer(f));
                if (this._prog) gl.deleteProgram(this._prog); if (this._simProg) gl.deleteProgram(this._simProg);
                if (this._vao) gl.deleteVertexArray(this._vao);
                const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
            } catch (e) {}
        }
        if (this.canvas) this.canvas.remove();
        this.canvas = null; this.gl = null; this._prog = null; this._simProg = null; this._vao = null;
        this._tex = [null, null]; this._fbo = [null, null]; this._cols = 0; this._rows = 0; this._lost = false; this._last = 0; this._acc = 0; this._badFbo = false;
    },

    renderSettings: function () {
        const E = (s) => (typeof LiteUI !== 'undefined' ? LiteUI.esc(s) : s);
        const names = { neon: 'Neon', ocean: tl('l.hexells_wallpaper.ocean'), fire: tl('l.hexells_wallpaper.fire'), mono: tl('l.hexells_wallpaper.mono') };
        const cur = this.getPalette();
        const row = 'display:flex;justify-content:space-between;font-size:13px;color:#ccc;margin-top:12px;';
        return `<div class="settings-section" id="hexells-section">
            <h4>⬢ ${E(tl('l.hexells_wallpaper.hexells_shader_wallpaper'))}</h4>
            <div style="color:#888;font-size:11.5px;line-height:1.5;">${E(tl('l.hexells_wallpaper.self_organizing_cell_patterns_on_a_h'))}</div>
            <div style="${row}"><span>${E(tl('l.hexells_wallpaper.cell_size'))}</span><span id="hx-size-v" style="color:#00D4FF;">${this.getSize()} px</span></div>
            <input type="range" min="10" max="48" value="${this.getSize()}" style="width:100%;" oninput="document.getElementById('hx-size-v').textContent = HexellsWallpaper.setSize(this.value) + ' px'">
            <div style="${row}"><span>${E(tl('l.hexells_wallpaper.speed'))}</span><span id="hx-spd-v" style="color:#00D4FF;">${this.getSpeed().toFixed(1)}×</span></div>
            <input type="range" min="0.3" max="4" step="0.1" value="${this.getSpeed()}" style="width:100%;" oninput="document.getElementById('hx-spd-v').textContent = HexellsWallpaper.setSpeed(this.value).toFixed(1) + '×'">
            <label style="display:block;font-size:13px;color:#ccc;margin-top:12px;">${E(tl('l.hexells_wallpaper.palette'))}
                <select style="margin-left:8px;padding:5px 8px;background:rgba(255,255,255,0.05);color:#ddd;border:1px solid rgba(255,255,255,0.1);border-radius:6px;" onchange="HexellsWallpaper.setPalette(this.value)">${this.PALETTES.map(p => `<option value="${p}" ${p === cur ? 'selected' : ''}>${E(names[p])}</option>`).join('')}</select></label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-top:12px;"><input type="checkbox" ${this.isInteractive() ? 'checked' : ''} onchange="HexellsWallpaper.setInteractive(this.checked)"> ${E(tl('l.hexells_wallpaper.mouse_touch_plants_cells'))}</label>
        </div>`;
    }
};
window.HexellsWallpaper = HexellsWallpaper;
