(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const CS = 16, H = 96;

  const M = {
    perspective: (fov, asp, n, f) => {
      const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
      o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
    },
    lookAt: (e, c, u) => {
      let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
      let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      const o = new Float32Array(16);
      o[0] = xx; o[1] = yx; o[2] = zx; o[4] = xy; o[5] = yy; o[6] = zy; o[8] = xz; o[9] = yz; o[10] = zz;
      o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
      return o;
    },
    mul: (a, b) => {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    invert: (m) => {
      const o = new Float32Array(16), a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7], a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return o; d = 1 / d;
      o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
      o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
      o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
      o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
      return o;
    }
  };
  BC.M4 = M;

  const VS_TERRAIN = `
attribute vec3 a_pos; attribute vec2 a_uv; attribute vec3 a_l;
uniform mat4 u_vp; uniform vec3 u_off; uniform vec3 u_cam;
varying vec2 v_uv; varying vec3 v_l; varying float v_dist;
void main(){
  vec3 wp = a_pos + u_off;
  gl_Position = u_vp * vec4(wp, 1.0);
  v_uv = a_uv; v_l = a_l; v_dist = length(wp - u_cam);
}`;
  const FS_TERRAIN = `
precision mediump float;
uniform sampler2D u_tex; uniform float u_day; uniform float u_minL; uniform vec3 u_fogC; uniform float u_fogN; uniform float u_fogF;
uniform float u_mode; uniform float u_time; uniform float u_alpha;
varying vec2 v_uv; varying vec3 v_l; varying float v_dist;
void main(){
  vec4 t = texture2D(u_tex, v_uv);
  if (u_mode < 0.5 && t.a < 0.5) discard;
  float sky = v_l.y * mix(0.12, 1.0, u_day);
  float l = max(max(sky, v_l.z), u_minL);
  vec3 nt = mix(vec3(0.62, 0.74, 1.22), vec3(1.0), u_day);
  vec3 tint = mix(nt, vec3(1.08, 0.96, 0.8), clamp(v_l.z * 0.9, 0.0, 1.0));
  vec3 col = t.rgb * v_l.x * l * tint;
  float a = 1.0;
  if (u_mode > 0.5) { a = t.a * u_alpha; col *= 0.94 + 0.06 * sin(u_time * 2.0 + v_uv.x * 90.0 + v_uv.y * 70.0); }
  float f = clamp((v_dist - u_fogN) / (u_fogF - u_fogN), 0.0, 1.0);
  col = mix(col, u_fogC, f);
  gl_FragColor = vec4(col, a);
}`;
  const VS_SKY = `
attribute vec2 a_p; uniform mat4 u_inv; varying vec3 v_dir;
void main(){ vec4 w = u_inv * vec4(a_p, 1.0, 1.0); v_dir = w.xyz / w.w; gl_Position = vec4(a_p, 0.9999, 1.0); }`;
  const FS_SKY = `
precision mediump float;
uniform vec3 u_zen; uniform vec3 u_hor; uniform vec3 u_sunDir; uniform vec3 u_sunR; uniform vec3 u_sunU;
uniform vec3 u_moonDir; uniform vec3 u_moonR; uniform vec3 u_moonU; uniform float u_sunset; uniform float u_night; uniform float u_time; uniform float u_rot;
uniform vec3 u_fogC; uniform float u_under;
varying vec3 v_dir;
float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 d = normalize(v_dir);
  float h = d.y;
  vec3 col = mix(u_hor, u_zen, pow(clamp(h, 0.0, 1.0), 0.55));
  if (h < 0.0) col = mix(u_hor, u_hor * 0.75, clamp(-h * 5.0, 0.0, 1.0));
  vec3 fd = normalize(vec3(d.x, 0.0, d.z) + vec3(0.0001));
  vec3 sd = normalize(vec3(u_sunDir.x, 0.0, u_sunDir.z));
  float sg = max(dot(fd, sd), 0.0);
  col += vec3(1.0, 0.45, 0.14) * pow(sg, 5.0) * u_sunset * pow(clamp(1.0 - abs(h), 0.0, 1.0), 4.0) * 0.75;
  float ds = dot(d, u_sunDir);
  if (ds > 0.0) {
    vec2 p = vec2(dot(d, u_sunR), dot(d, u_sunU)) / ds;
    float s = max(abs(p.x), abs(p.y));
    col += vec3(1.0, 0.82, 0.45) * exp(-length(p) * 4.5) * 0.5 * smoothstep(-0.25, 0.15, u_sunDir.y);
    if (s < 0.07) col = vec3(1.0, 0.96, 0.75);
  }
  float dm = dot(d, u_moonDir);
  if (dm > 0.0) {
    vec2 p = vec2(dot(d, u_moonR), dot(d, u_moonU)) / dm;
    float s = max(abs(p.x), abs(p.y));
    col += vec3(0.45, 0.55, 0.9) * exp(-length(p) * 7.0) * 0.14;
    if (s < 0.05) {
      vec2 c = floor((p + 0.05) / 0.025);
      float n = hash2(c);
      col = mix(vec3(0.86, 0.88, 0.93), vec3(0.6, 0.64, 0.72), step(0.8, n) * 0.85);
    }
  }
  if (u_night > 0.01 && h > -0.1) {
    float c = cos(u_rot), s = sin(u_rot);
    vec3 r = vec3(c * d.x + s * d.y, -s * d.x + c * d.y, d.z);
    vec3 q = r * 110.0, fq = fract(q) - 0.5, iq = floor(q);
    float rr = hash3(iq);
    if (rr > 0.9965 && dot(fq, fq) < 0.09) col += vec3(0.9, 0.95, 1.0) * (0.55 + 0.45 * sin(u_time * 2.4 + rr * 90.0)) * u_night * smoothstep(-0.05, 0.18, h);
  }
  col = mix(col, u_fogC, u_under);
  gl_FragColor = vec4(col, 1.0);
}`;
  const VS_CLOUD = `
attribute vec2 a_p; uniform mat4 u_vp; uniform vec3 u_cam; uniform float u_y;
varying vec2 v_xz; varying float v_d;
void main(){ vec2 w = a_p * 700.0 + u_cam.xz; v_xz = w; v_d = length(a_p) * 700.0; gl_Position = u_vp * vec4(w.x, u_y, w.y, 1.0); }`;
  const FS_CLOUD = `
precision mediump float;
uniform vec2 u_wind; uniform float u_day; uniform vec3 u_fogC; uniform float u_sunset;
varying vec2 v_xz; varying float v_d;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 p = v_xz + u_wind;
  vec2 cell = (floor(p / 12.0) + 0.5) * 12.0;
  float n = vn(cell / 150.0) * 0.62 + vn(cell / 55.0 + 9.0) * 0.38;
  if (n < 0.56) discard;
  float edge = fract(p.x / 12.0) < 0.5 ? 0.0 : 0.0;
  vec3 lit = mix(vec3(0.07, 0.085, 0.14), vec3(1.0), u_day);
  lit = mix(lit, vec3(1.0, 0.72, 0.55), u_sunset * 0.5 * u_day);
  float a = 0.86 * (1.0 - smoothstep(280.0, 640.0, v_d));
  gl_FragColor = vec4(mix(lit, u_fogC, 0.18), a);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs, attrs, unis) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    const u = {}; unis.forEach(n => { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }

  function Renderer(canvas) {
    const opts = { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false };
    const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) throw new Error('getContext(webgl) = null');
    this.gl = gl; this.canvas = canvas;
    this.uint = (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) || !!gl.getExtension('OES_element_index_uint');

    this.T = program(gl, VS_TERRAIN, FS_TERRAIN, ['a_pos', 'a_uv', 'a_l'],
      ['u_vp', 'u_off', 'u_cam', 'u_tex', 'u_day', 'u_minL', 'u_fogC', 'u_fogN', 'u_fogF', 'u_mode', 'u_time', 'u_alpha']);
    this.S = program(gl, VS_SKY, FS_SKY, ['a_p'],
      ['u_inv', 'u_zen', 'u_hor', 'u_sunDir', 'u_sunR', 'u_sunU', 'u_moonDir', 'u_moonR', 'u_moonU', 'u_sunset', 'u_night', 'u_time', 'u_rot', 'u_fogC', 'u_under']);
    this.C = program(gl, VS_CLOUD, FS_CLOUD, ['a_p'], ['u_vp', 'u_cam', 'u_y', 'u_wind', 'u_day', 'u_fogC', 'u_sunset']);

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, BC.atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.triBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.triBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);

    this.dynV = gl.createBuffer(); this.dynI = gl.createBuffer();
    this.vp = M.perspective(1, 1, 0.1, 100); this.view = M.lookAt([0, 0, 0], [0, 0, -1], [0, 1, 0]);
    this.planes = new Float32Array(24);
    this.cam = [0, 0, 0];
    this.visible = 0;
    this.time = 0;
    this.cloudsOn = true;
    this.cloudWind = [0, 0];
    this.resize();
  }
  const RP = Renderer.prototype;

  RP.resize = function () {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.scale || 1);
    const w = Math.max(2, Math.floor(c.clientWidth * dpr)), h = Math.max(2, Math.floor(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.w = w; this.h = h;
  };

  RP.setCamera = function (pos, yaw, pitch, fov, near, far) {
    this.cam = pos;
    const cp = Math.cos(pitch), f = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
    this.fwd = f;
    this.view = M.lookAt(pos, [pos[0] + f[0], pos[1] + f[1], pos[2] + f[2]], [0, 1, 0]);
    this.proj = M.perspective(fov, this.w / this.h, near || 0.08, far || 500);
    this.vp = M.mul(this.proj, this.view);
    const vr = M.lookAt([0, 0, 0], f, [0, 1, 0]);
    this.invSky = M.invert(M.mul(this.proj, vr));
    const m = this.vp, p = this.planes;
    const rows = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
    for (let i = 0; i < 6; i++) {
      const r = rows[i][0], s = rows[i][1];
      for (let k = 0; k < 4; k++) p[i * 4 + k] = m[k * 4 + 3] + s * m[k * 4 + r];
      const l = Math.hypot(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); for (let k = 0; k < 4; k++) p[i * 4 + k] /= l;
    }
  };
  RP.inFrustum = function (x0, y0, z0, x1, y1, z1) {
    const p = this.planes;
    for (let i = 0; i < 6; i++) {
      const a = p[i * 4], b = p[i * 4 + 1], c = p[i * 4 + 2], d = p[i * 4 + 3];
      if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + d < 0) return false;
    }
    return true;
  };

  function mkBuf(gl, target, data) {
    const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b;
  }
  RP.freeChunk = function (ch) {
    const gl = this.gl, m = ch.mesh; if (!m) return;
    ['o', 'w'].forEach(k => { if (m[k]) { gl.deleteBuffer(m[k].vbo); gl.deleteBuffer(m[k].ibo); } });
    ch.mesh = null;
  };
  RP.uploadChunk = function (ch, data) {
    const gl = this.gl; this.freeChunk(ch);
    const mesh = { o: null, w: null };
    ['o', 'w'].forEach(k => {
      const d = data[k]; if (!d.n) return;
      mesh[k] = { vbo: mkBuf(gl, gl.ARRAY_BUFFER, d.v), ibo: mkBuf(gl, gl.ELEMENT_ARRAY_BUFFER, this.uint ? d.i : new Uint16Array(d.i)), n: d.n };
    });
    ch.mesh = mesh;
  };

  RP.bindLayout = function () {
    const gl = this.gl;
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
  };

  RP.drawDyn = function (buf, mode) {
    if (!buf || !buf.ni) return;
    const gl = this.gl, T = this.T;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dynV); gl.bufferData(gl.ARRAY_BUFFER, buf.v.subarray(0, buf.nv * 8), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.dynI);
    const idx = this.uint ? buf.i.subarray(0, buf.ni) : new Uint16Array(buf.i.subarray(0, buf.ni));
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.DYNAMIC_DRAW);
    this.bindLayout();
    gl.uniform3f(T.u.u_off, 0, 0, 0);
    gl.drawElements(mode || gl.TRIANGLES, buf.ni, this.uint ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
  };

  RP.render = function (world, sc) {
    const gl = this.gl, T = this.T, S = this.S, s = sc.sky, cam = this.cam;
    this.time += sc.dt || 0.016;
    this.resize();
    gl.viewport(0, 0, this.w, this.h);
    const fc = sc.under ? sc.underColor : s.fog;
    gl.clearColor(fc[0], fc[1], fc[2], 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(S.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.triBuf);
    gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(S.u.u_inv, false, this.invSky);
    gl.uniform3fv(S.u.u_zen, s.zenith); gl.uniform3fv(S.u.u_hor, s.horizon);
    gl.uniform3fv(S.u.u_sunDir, s.sunDir); gl.uniform3fv(S.u.u_sunR, s.sunRight); gl.uniform3fv(S.u.u_sunU, s.sunUp);
    gl.uniform3fv(S.u.u_moonDir, s.moonDir); gl.uniform3fv(S.u.u_moonR, s.moonRight); gl.uniform3fv(S.u.u_moonU, s.moonUp);
    gl.uniform1f(S.u.u_sunset, s.sunset); gl.uniform1f(S.u.u_night, s.night); gl.uniform1f(S.u.u_time, this.time); gl.uniform1f(S.u.u_rot, s.angle);
    gl.uniform3fv(S.u.u_fogC, fc); gl.uniform1f(S.u.u_under, sc.under ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

    if (this.cloudsOn && !sc.under) {
      const C = this.C;
      gl.useProgram(C.p);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.cloudWind[0] += (sc.dt || 0.016) * 1.6;
      gl.uniformMatrix4fv(C.u.u_vp, false, this.vp); gl.uniform3fv(C.u.u_cam, cam); gl.uniform1f(C.u.u_y, 118);
      gl.uniform2f(C.u.u_wind, this.cloudWind[0], 0); gl.uniform1f(C.u.u_day, s.day); gl.uniform3fv(C.u.u_fogC, fc); gl.uniform1f(C.u.u_sunset, s.sunset);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }

    gl.useProgram(T.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(T.u.u_tex, 0);
    gl.uniformMatrix4fv(T.u.u_vp, false, this.vp); gl.uniform3fv(T.u.u_cam, cam);
    gl.uniform1f(T.u.u_day, s.day); gl.uniform1f(T.u.u_minL, sc.minL);
    gl.uniform3fv(T.u.u_fogC, fc); gl.uniform1f(T.u.u_fogN, sc.fogN); gl.uniform1f(T.u.u_fogF, sc.fogF);
    gl.uniform1f(T.u.u_time, this.time); gl.uniform1f(T.u.u_alpha, 1);
    gl.uniform1f(T.u.u_mode, 0);
    const vis = [];
    for (const ch of world.chunks.values()) {
      if (!ch.mesh) continue;
      const x0 = ch.cx * CS, z0 = ch.cz * CS;
      if (!this.inFrustum(x0, 0, z0, x0 + CS, H, z0 + CS)) continue;
      vis.push(ch);
    }
    this.visible = vis.length;
    const idxType = this.uint ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    for (let i = 0; i < vis.length; i++) {
      const ch = vis[i], m = ch.mesh.o; if (!m) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
      this.bindLayout();
      gl.uniform3f(T.u.u_off, 0, 0, 0);
      gl.drawElements(gl.TRIANGLES, m.n, idxType, 0);
    }

    if (sc.dyn) this.drawDyn(sc.dyn);
    if (sc.lines && sc.lines.ni) this.drawDyn(sc.lines, gl.LINES);

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(T.u.u_mode, 1); gl.uniform1f(T.u.u_alpha, 1);
    vis.sort((a, b) => ((b.cx * CS + 8 - cam[0]) ** 2 + (b.cz * CS + 8 - cam[2]) ** 2) - ((a.cx * CS + 8 - cam[0]) ** 2 + (a.cz * CS + 8 - cam[2]) ** 2));
    for (let i = 0; i < vis.length; i++) {
      const m = vis[i].mesh.w; if (!m) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
      this.bindLayout();
      gl.uniform3f(T.u.u_off, 0, 0, 0);
      gl.drawElements(gl.TRIANGLES, m.n, idxType, 0);
    }
    if (sc.overlay && sc.overlay.ni) this.drawDyn(sc.overlay);
    gl.depthMask(true); gl.disable(gl.BLEND);

    if (sc.hand && sc.hand.ni) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(T.u.u_vp, false, sc.handVP);
      gl.uniform3fv(T.u.u_cam, [0, 0, 0]); gl.uniform1f(T.u.u_mode, 0);
      gl.uniform1f(T.u.u_fogN, 1e5); gl.uniform1f(T.u.u_fogF, 2e5);
      this.drawDyn(sc.hand);
    }
  };

  BC.Renderer = Renderer;
})();
